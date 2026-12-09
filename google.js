/* Google: sign-in, Drive, Gmail, Calendar */
App.G = {
  token: null, expires: 0, user: null, tokenClient: null,
  SCOPES: [
    'openid', 'email', 'profile',
    'https://www.googleapis.com/auth/drive',
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/gmail.settings.basic',
    'https://www.googleapis.com/auth/calendar.events',
    'https://www.googleapis.com/auth/spreadsheets.readonly'
  ].join(' '),
  FOLDER: 'application/vnd.google-apps.folder',

  enabled() { return !!(window.CHE_CONFIG && CHE_CONFIG.GOOGLE_CLIENT_ID); },

  async init() {
    await App.loadScript('https://accounts.google.com/gsi/client');
    let resolver = null;
    this.tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: CHE_CONFIG.GOOGLE_CLIENT_ID, scope: this.SCOPES,
      callback: resp => {
        if (resp.error) { resolver && resolver.rej(new Error(resp.error)); resolver = null; return; }
        this.token = resp.access_token; this.expires = Date.now() + (resp.expires_in - 60) * 1000;
        this.saveToken(); this.schedule();
        if (App.state && App.state.needsReconnect) { App.state.needsReconnect = false; App.renderTop && App.renderTop(); }
        resolver && resolver.res(this.token); resolver = null;
      },
      error_callback: er => { resolver && resolver.rej(new Error(er && er.type === 'popup_closed' ? 'Sign-in was closed before it finished.' : 'Google sign-in didn\'t finish.')); resolver = null; }
    });
    this._req = prompt => new Promise((res, rej) => { resolver = { res, rej }; const o = { prompt }; if (this.hint) o.hint = this.hint; this.tokenClient.requestAccessToken(o); });
    /* the pass is kept on this computer (not just this tab), so closing and reopening the app doesn't ask again */
    let saved = null; try { saved = JSON.parse(localStorage.getItem('che-token') || sessionStorage.getItem('che-token') || 'null'); } catch (e) { /* none */ }
    this.hint = (saved && saved.u) || localStorage.getItem('che-user') || '';
    if (saved && saved.e > Date.now()) { this.token = saved.t; this.expires = saved.e; this.schedule(); }
    this.watch();
  },
  saveToken() { try { localStorage.setItem('che-token', JSON.stringify({ t: this.token, e: this.expires, u: this.hint || '' })); } catch (e) { /* private mode */ } },
  /* ---------- staying signed in ----------
     Google gives the app a 1-hour pass. A few minutes before it runs out, the app quietly asks for a new one.
     If the browser won't allow that on its own, it renews on your next click or key press instead,
     and when the computer wakes up or you come back to the tab. */
  schedule() {
    clearTimeout(this._t); if (!this.token) return;
    const wait = Math.max(5000, this.expires - Date.now() - 5 * 60000);
    this._t = setTimeout(() => this.renew(true), wait);
  },
  async renew(quiet) {
    if (this._renewing || !this.tokenClient) return; this._renewing = true;
    try { await this._req(''); } catch (er) { if (quiet) this.armGesture(); }
    finally { this._renewing = false; }
  },
  armGesture() {
    if (this._armed) return; this._armed = true;
    const go = () => { this._armed = false; document.removeEventListener('pointerdown', go, true); document.removeEventListener('keydown', go, true); if (!this.signedIn() || this.expires - Date.now() < 10 * 60000) this.renew(false); };
    document.addEventListener('pointerdown', go, true); document.addEventListener('keydown', go, true);
  },
  watch() {
    const check = () => { if (!this.token && !this.hint) return; if (!this.signedIn() || this.expires - Date.now() < 10 * 60000) { this.armGesture(); this.renew(true); } };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('focus', check); window.addEventListener('online', check);
    /* a sleeping computer pauses timers, so notice when a lot of time has suddenly passed */
    let last = Date.now(); setInterval(() => { const now = Date.now(); if (now - last > 90000) check(); last = now; }, 30000);
  },
  async signIn(prompt = '') { await this._req(prompt); await this.loadUser(); return this.user; },
  signedIn() { return !!this.token && this.expires > Date.now(); },
  async loadUser() {
    const r = await this.api('https://www.googleapis.com/oauth2/v3/userinfo');
    this.user = { email: (r.email || '').toLowerCase(), name: r.name || r.email };
    this.hint = this.user.email; try { localStorage.setItem('che-user', this.hint); localStorage.setItem('che-user-name', this.user.name || ''); } catch (e) { /* fine */ } this.saveToken();
    return this.user;
  },
  signOut() {
    if (this.token) google.accounts.oauth2.revoke(this.token, () => {});
    this.token = null; sessionStorage.removeItem('che-token'); try { localStorage.removeItem('che-token'); localStorage.removeItem('che-user'); localStorage.removeItem('che-user-name'); } catch (e) { /* fine */ } location.reload();
  },

  async api(url, opts = {}, raw = false) {
    if (!this.signedIn()) { App.state.needsReconnect = true; App.renderTop && App.renderTop(); this.armGesture(); throw new Error('Not signed in to Google. Click "Reconnect Google" at the top.'); }
    const headers = Object.assign({ Authorization: 'Bearer ' + this.token }, opts.headers || {});
    const r = await fetch(url, Object.assign({}, opts, { headers }));
    if (r.status === 401) { this.token = null; App.state.needsReconnect = true; App.renderTop && App.renderTop(); this.armGesture(); throw new Error('Google session expired. Click "Reconnect Google" at the top.'); }
    if (!r.ok) { let msg = r.statusText; try { const j = await r.json(); msg = (j.error && (j.error.message || j.error)) || msg; } catch (e) {} throw new Error('Google: ' + msg); }
    if (raw) return r;
    const ct = r.headers.get('content-type') || '';
    return ct.includes('json') ? r.json() : r.text();
  },

  /* ---------- Drive ---------- */
  D: 'https://www.googleapis.com/drive/v3/files',
  U: 'https://www.googleapis.com/upload/drive/v3/files',
  q(s) { return s.replace(/\\/g, '\\\\').replace(/'/g, "\\'"); },
  async find(name, parent, mime) {
    let q = `name='${this.q(name)}' and trashed=false`;
    if (parent) q += ` and '${parent}' in parents`;
    if (mime) q += ` and mimeType='${mime}'`;
    const r = await this.api(`${this.D}?q=${encodeURIComponent(q)}&fields=files(id,name,mimeType,webViewLink,modifiedTime)&supportsAllDrives=true&includeItemsFromAllDrives=true`);
    return r.files[0] || null;
  },
  async list(parent, extraQ = '') {
    const q = `'${parent}' in parents and trashed=false` + extraQ;
    const r = await this.api(`${this.D}?q=${encodeURIComponent(q)}&fields=files(id,name,mimeType,webViewLink,modifiedTime,size)&pageSize=200&supportsAllDrives=true&includeItemsFromAllDrives=true`);
    return r.files;
  },
  async folder(name, parent) {
    const f = await this.find(name, parent, this.FOLDER);
    if (f) return f.id;
    const r = await this.api(`${this.D}?supportsAllDrives=true`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, mimeType: this.FOLDER, parents: parent ? [parent] : undefined }) });
    return r.id;
  },
  async rename(id, name) { return this.api(`${this.D}/${id}?supportsAllDrives=true`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) }); },
  async upload({ name, parent, blob, fileId, mime }) {
    mime = mime || blob.type || 'application/octet-stream';
    if (fileId) {
      return this.api(`${this.U}/${fileId}?uploadType=media&supportsAllDrives=true&fields=id,name,webViewLink`, { method: 'PATCH', headers: { 'Content-Type': mime }, body: blob });
    }
    const meta = { name, parents: parent ? [parent] : undefined, mimeType: mime };
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
    form.append('file', blob);
    return this.api(`${this.U}?uploadType=multipart&supportsAllDrives=true&fields=id,name,webViewLink`, { method: 'POST', body: form });
  },
  async uploadOrReplace({ name, parent, blob, mime }) {
    const ex = await this.find(name, parent);
    return this.upload({ name, parent, blob, mime, fileId: ex && ex.id });
  },
  async getText(id) { return this.api(`${this.D}/${id}?alt=media&supportsAllDrives=true`, {}, true).then(r => r.text()); },
  async getBlob(id) { return this.api(`${this.D}/${id}?alt=media&supportsAllDrives=true`, {}, true).then(r => r.blob()); },
  async meta(id) { return this.api(`${this.D}/${id}?fields=id,name,modifiedTime,version,webViewLink&supportsAllDrives=true`); },

  /* ---------- Gmail ---------- */
  b64url(str) { return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  async signature() {
    if (this._sig !== undefined) return this._sig;
    try {
      const r = await this.api('https://gmail.googleapis.com/gmail/v1/users/me/settings/sendAs');
      const p = (r.sendAs || []).find(s => s.isPrimary) || (r.sendAs || [])[0];
      this._sig = (p && p.signature) || '';
    } catch (e) { this._sig = ''; }
    return this._sig;
  },
  /* attachments: [{name, mime, base64}] */
  async send({ to, cc, subject, html, attachments = [] }) {
    const boundary = 'che' + App.uid();
    const encSubj = '=?UTF-8?B?' + btoa(unescape(encodeURIComponent(subject))) + '?=';
    let mime = `To: ${to}\r\n` + (cc ? `Cc: ${cc}\r\n` : '') + `Subject: ${encSubj}\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary="${boundary}"\r\n\r\n`;
    mime += `--${boundary}\r\nContent-Type: text/html; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${btoa(unescape(encodeURIComponent(html))).replace(/(.{76})/g, '$1\r\n')}\r\n`;
    attachments.forEach(a => {
      mime += `--${boundary}\r\nContent-Type: ${a.mime}; name="${a.name}"\r\nContent-Disposition: attachment; filename="${a.name}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${a.base64.replace(/(.{76})/g, '$1\r\n')}\r\n`;
    });
    mime += `--${boundary}--`;
    const raw = btoa(unescape(encodeURIComponent(mime))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return this.api('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ raw }) });
  },

  /* ---------- Sharing the shared folder with team members ---------- */
  async share(fileId, email, role = 'writer') {
    return this.api(`${this.D}/${fileId}/permissions?sendNotificationEmail=true&supportsAllDrives=true`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'user', role, emailAddress: email }) });
  },
  async unshare(fileId, email) {
    const r = await this.api(`${this.D}/${fileId}/permissions?fields=permissions(id,emailAddress,role)&supportsAllDrives=true`);
    const p = (r.permissions || []).find(x => (x.emailAddress || '').toLowerCase() === email.toLowerCase() && x.role !== 'owner');
    if (p) await this.api(`${this.D}/${fileId}/permissions/${p.id}?supportsAllDrives=true`, { method: 'DELETE' });
    return !!p;
  },
  async sharedWith(fileId) {
    const r = await this.api(`${this.D}/${fileId}/permissions?fields=permissions(id,emailAddress,role)&supportsAllDrives=true`);
    return (r.permissions || []).map(p => ({ email: (p.emailAddress || '').toLowerCase(), role: p.role }));
  },

  /* ---------- Sheets (read only) ---------- */
  async sheetValues(sheetId, ranges) {
    const q = ranges.map(r => 'ranges=' + encodeURIComponent(r)).join('&');
    const r = await this.api(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values:batchGet?${q}&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING`);
    return (r.valueRanges || []).map(v => v.values || []);
  },

  /* ---------- Calendar ---------- */
  async upsertEvent(calId, eventId, { summary, date, endDate, description, colorId }) {
    const body = { summary, description, start: { date }, end: { date: App.addDays(endDate || date, 1) } };
    if (colorId) body.colorId = colorId;
    const base = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events`;
    if (eventId) {
      try { const r = await this.api(`${base}/${eventId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return r.id; } catch (e) { /* fall through and recreate */ }
    }
    const r = await this.api(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return r.id;
  },
  async deleteEvent(calId, eventId) {
    try { await this.api(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events/${eventId}`, { method: 'DELETE' }, true); } catch (e) {}
  }
};
