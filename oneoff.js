/* One-off deliveries: for deliveries that aren't a job in Framework. Each gets a DEL number and a docket,
   shows on the schedule with job loads, and goes to every driver's CH Delivery app for photos and a signature. */
(() => {
  const e = App.esc, A = App.actions, st = App.store, S = () => st.s();
  const O = App.OneOff = {};
  const col = () => (st.data.oneoffs = st.data.oneoffs || []);
  O.list = () => col().filter(x => !x.deleted);
  O.get = id => col().find(x => x.id === id);
  O.nextNum = () => { const s = S(); const n = Math.max(App.num(s.delNext) || 1, ...O.list().map(x => App.num(String(x.num).replace(/\D/g, '')) + 1)); return n; };
  O.items = x => (x.lines || []).filter(l => l.desc || App.num(l.qty));
  O.drivers = () => (S().drivers || []).filter(d => !d.deleted && d.active !== false).map(d => d.name);

  /* ---------- the office schedule: job loads and one-offs, a week at a time ---------- */
  O.weekStart = () => App.state.delWeek || (() => { const d = new Date(App.today() + 'T12:00:00'); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); return App.iso(d); })();
  O.schedule = () => {
    const ws = O.weekStart(); const days = Array.from({ length: 7 }, (_, i) => App.addDays(ws, i));
    const jobs = (App.Jobs ? App.Jobs.list() : []);
    const rows = days.map(d => {
      const items = [];
      jobs.forEach(j => (j.job.loads || []).filter(l => l.date === d).forEach(l => items.push({ kind: 'Job', ref: `${st.displayNumber(j)} load ${l.n} of ${j.job.loads.length}`, addr: j.siteAddress || 'No site address', who: j.client.company || j.client.name || '', load: `${(l.frameIds || []).length} items`, drv: l.driver || '', done: l.delivered, signed: l.signed, href: `#/job/${j.id}/frames`, docket: `data-act="oneDocketJob" data-j="${j.id}" data-l="${l.id}"` })));
      O.list().filter(x => x.date === d).forEach(x => items.push({ kind: 'One-off', ref: x.num, addr: x.site || 'No address', who: x.customer || '', load: O.items(x).map(l => `${l.desc}${l.qty ? ' × ' + l.qty : ''}`).join(', '), drv: x.driver || '', done: x.status === 'delivered', signed: x.signed, href: `#/driver/oneoff/${x.id}`, docket: `data-act="oneDocket" data-id="${x.id}"` }));
      return { d, items };
    });
    const all = rows.reduce((t, r) => t + r.items.length, 0);
    return `<div class="page-head"><div><p class="sub" style="margin:0 0 6px">Week of ${App.fmtDate(ws, { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>Deliveries</h1></div>
      <div class="head-actions"><div class="seg">${[['schedule', 'Schedule'], ['driver', 'Driver view']].map(([k, l]) => `<a href="${k === 'schedule' ? '#/driver/schedule' : '#/driver'}" class="${k === 'schedule' ? 'on' : ''}">${l}</a>`).join('')}</div>
      <button class="btn" data-act="delWeek" data-d="-7" aria-label="Previous week">←</button><button class="btn" data-act="delWeek" data-d="0">This week</button><button class="btn" data-act="delWeek" data-d="7" aria-label="Next week">→</button><button class="btn primary" data-act="oneNew">+ New delivery</button></div></div>
      <p class="hint">Job loads and one-off deliveries together. Every driver sees all of them in CH Delivery, so anyone can cover.</p>
      ${all ? rows.filter(r => r.items.length).map(r => `<p class="del-day">${App.fmtDate(r.d, { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()}${r.d === App.today() ? ' · TODAY' : ''}</p>${r.items.map(it => `<div class="del-row card"><span class="tag ${it.kind === 'Job' ? 'blue' : 'warn'}">${it.kind}</span><a href="${it.href}" class="del-main"><b>${e(it.addr)}</b><span class="hint">${e(it.ref)} · ${e(it.who)}</span></a><span class="del-load">${e(it.load)}</span><span>${e(it.drv || '')}</span><span class="tag ${it.done ? 'ok' : ''}">${it.done ? `Delivered${it.signed && it.signed.name ? ', signed' : ''}` : 'To go'}</span><button class="btn small" ${it.docket}>Docket</button></div>`).join('')}`).join('')
        : '<div class="empty"><h2>Nothing booked this week</h2><p>Book job loads on a job\'s Frames and deliveries tab, or add a one-off delivery with + New delivery.</p></div>'}`;
  };
  A.delWeek = el => { const d = Number(el.dataset.d); App.state.delWeek = d ? App.addDays(O.weekStart(), d) : null; App.refresh(); };

  /* ---------- new or edit a one-off delivery ---------- */
  A.oneNew = () => O.form();
  A.oneEdit = el => O.form(O.get(el.dataset.id));
  O.form = (x0, preset) => {
    const x = x0 ? App.clone(x0) : Object.assign({ lines: [{ desc: '', qty: '' }], date: App.today() }, preset || {});
    const ojs = App.OpenJobs ? App.OpenJobs.list().filter(j => j.status !== 'closed') : [];
    if (!x0 && x.openJobId) { const j = App.OpenJobs.get(x.openJobId); if (j) { x.customer = x.customer || `${j.number} ${j.name}`; x.site = x.site || j.site || ''; x.email = x.email || j.clientEmail || ''; } }
    const clients = (st.data.customers || []).filter(c => !c.deleted);
    const lineRow = (l, i) => `<div class="one-line"><input data-l="${i}" data-f="desc" value="${e(l.desc || '')}" placeholder="What it is" aria-label="Item"><input data-l="${i}" data-f="qty" value="${e(l.qty ?? '')}" placeholder="Qty" inputmode="decimal" aria-label="Qty"><input data-l="${i}" data-f="unit" value="${e(l.unit || '')}" placeholder="Unit" aria-label="Unit"><input data-l="${i}" data-f="rate" value="${e(l.rate ?? '')}" placeholder="Sell price" inputmode="decimal" aria-label="Sell price each (optional)"><button class="icon-btn" data-del="${i}" aria-label="Remove line">✕</button></div>`;
    const m = App.modal(x0 ? `Edit ${x0.num}` : 'New delivery', `${ojs.length ? `<div class="grid2">${App.field('Open job (optional)', `<select id="oo-oj"><option value="">Not for an open job</option>${ojs.map(j => App.opt(j.id, `${j.number} ${j.name}`, x.openJobId || '')).join('')}</select>`)}<p class="hint" style="align-self:end">Pick an open job and the lines go onto its running list when the docket is signed. Otherwise just type any job or customer name below.</p></div>` : ''}<div class="grid2">${App.field('Customer', `<input id="oo-cust" value="${e(x.customer || '')}" list="oo-clients" autocomplete="off"><datalist id="oo-clients">${clients.map(c => `<option value="${e(c.company || c.name)}">`).join('')}</datalist>`)}${App.field('Contact name', `<input id="oo-contact" value="${e(x.contact || '')}">`)}
      ${App.field('Phone', `<input id="oo-phone" type="tel" value="${e(x.phone || '')}">`)}${App.field('Email (for the signed docket)', `<input id="oo-email" type="email" value="${e(x.email || '')}">`)}</div>
      ${App.field('Delivery address', `<input id="oo-site" value="${e(x.site || '')}">`)}
      <div class="grid3">${App.field('Date', `<input id="oo-date" type="date" value="${e(x.date || App.today())}">`)}${App.field('Time (optional)', `<input id="oo-time" value="${e(x.time || '')}" placeholder="e.g. Morning">`)}${App.field('Driver (optional)', `<select id="oo-driver"><option value="">Any driver</option>${O.drivers().map(d => App.opt(d, d, x.driver)).join('')}</select>`)}</div>
      <div class="fld"><span>What's on the load <em class="hint">(sell price is optional, used for open jobs)</em></span><div id="oo-lines">${x.lines.map(lineRow).join('')}</div><button class="btn small ghost" id="oo-add" type="button">+ Add a line</button></div>
      ${App.field('Note for the driver (optional)', `<input id="oo-note" value="${e(x.note || '')}" placeholder="e.g. Drop at the back of the section">`)}`,
      { wide: true, actions: `<button class="btn ghost" data-act="closeModal">Cancel</button>${x0 ? `<button class="btn ghost danger-text" id="oo-delete">Delete</button>` : ''}<button class="btn" id="oo-save">Save</button><button class="btn primary" id="oo-print">Save and print docket</button>` });
    const box = m.querySelector('#oo-lines');
    const read = () => { x.lines = [...box.querySelectorAll('.one-line')].map(r => ({ desc: r.querySelector('[data-f="desc"]').value.trim(), qty: r.querySelector('[data-f="qty"]').value.trim(), unit: r.querySelector('[data-f="unit"]').value.trim(), rate: r.querySelector('[data-f="rate"]').value.replace(/[$,]/g, '').trim() })); };
    const ojSel = m.querySelector('#oo-oj'); if (ojSel) ojSel.onchange = () => { const j = App.OpenJobs.get(ojSel.value); if (!j) return; const set = (id, v) => { const el = m.querySelector(id); if (el && !el.value) el.value = v || ''; }; set('#oo-cust', `${j.number} ${j.name}`); set('#oo-site', j.site); set('#oo-email', j.clientEmail); };
    m.querySelector('#oo-add').onclick = () => { read(); x.lines.push({ desc: '', qty: '' }); box.innerHTML = x.lines.map(lineRow).join(''); box.querySelector('.one-line:last-child input').focus(); };
    box.addEventListener('click', ev => { const b = ev.target.closest('[data-del]'); if (!b) return; read(); x.lines.splice(+b.dataset.del, 1); if (!x.lines.length) x.lines.push({ desc: '', qty: '' }); box.innerHTML = x.lines.map(lineRow).join(''); });
    const c = m.querySelector('#oo-cust'); c.onchange = () => { const k = clients.find(z => (z.company || z.name) === c.value); if (!k) return; const set = (id, v) => { const el = m.querySelector(id); if (!el.value) el.value = v || ''; }; set('#oo-contact', k.name); set('#oo-phone', k.phone); set('#oo-email', k.email); };
    const save = () => {
      read(); const g = id => m.querySelector(id).value.trim();
      if (!g('#oo-cust') || !g('#oo-site')) { App.toast('Add the job or customer name, and the delivery address', 'err'); return null; }
      const rec = x0 || { id: App.uid(), num: `DEL-${String(O.nextNum()).padStart(4, '0')}`, status: 'booked', createdAt: Date.now(), createdBy: st.me().name };
      Object.assign(rec, { customer: g('#oo-cust'), contact: g('#oo-contact'), phone: g('#oo-phone'), email: g('#oo-email'), site: g('#oo-site'), date: g('#oo-date') || App.today(), time: g('#oo-time'), driver: m.querySelector('#oo-driver').value, note: g('#oo-note'), lines: x.lines.filter(l => l.desc || l.qty) });
      rec.openJobId = (m.querySelector('#oo-oj') || {}).value || rec.openJobId || '';
      if (!x0) { col().push(rec); S().delNext = App.num(rec.num.replace(/\D/g, '')) + 1; S().updatedAt = Date.now(); st.touch(S()); }
      st.touch(rec); st.save(); App.closeModal(); App.refresh(); return rec;
    };
    m.querySelector('#oo-save').onclick = () => { const r = save(); if (r) App.toast(`${r.num} saved`); };
    m.querySelector('#oo-print').onclick = () => { const r = save(); if (r) O.preview(r); };
    const del = m.querySelector('#oo-delete'); if (del) del.onclick = async () => { if (!(await App.confirm(`Delete ${x0.num}?`, 'It comes off the schedule and the driver app.', 'Delete'))) return; x0.deleted = true; st.touch(x0); st.save(); App.closeModal(); App.refresh(); App.undo(`${x0.num} deleted`, () => { x0.deleted = false; st.touch(x0); }); };
  };

  /* ---------- the docket (blank to sign, or signed with photos) ---------- */
  O.spec = (x, signed) => {
    const D = App.Docs; const s2 = signed || null;
    const card = (l, v) => `<div class="card"><p class="l">${e(l)}</p><p class="v">${e(v || '-')}</p></div>`;
    const flow = [D.blk(`<div class="cards3">${card('Customer', x.customer)}${card('Delivery address', x.site)}${card('Contact', [x.contact, x.phone].filter(Boolean).join(', '))}</div>`),
      D.blk(`${D.h2("What's on the load")}<table class="it-pdf"><thead><tr><th>Item</th><th class="r">Qty</th></tr></thead><tbody data-items>${O.items(x).map(l => `<tr><td>${e(l.desc)}</td><td class="r"><b>${e(l.qty || '')}</b></td></tr>`).join('')}</tbody></table>`)];
    if (x.note) flow.push(D.blk(`<div class="note"><p class="t">Note</p><p>${e(x.note)}</p></div>`));
    flow.push(D.blk(`<div class="note boxed"><p>Please check this delivery and let us know about any shortage or damage within <b>2 working days</b>.</p></div>`));
    if (s2 && s2.photos && s2.photos.length) flow.push(D.blk(`${D.h2('Photos of the drop')}<div class="one-photos">${s2.photos.map(p => `<img src="${p}" alt="Delivery photo">`).join('')}</div>`));
    const behalf = s2 && s2.type === 'driver';
    const bottom = s2 ? `<div class="signed-box"><div><p class="l">${behalf ? 'Signed for the customer by the driver' : 'Received by'}</p><p class="v">${e(behalf ? s2.by : s2.name)}</p><p class="s">${behalf ? `No one on site. Left: ${e(s2.where || 'on site')}. ` : ''}Signed ${App.fmtStamp(s2.at)}${s2.by && !behalf ? `. Delivered by ${e(s2.by)}` : ''}</p></div>${s2.sig ? `<img class="sig" src="${s2.sig}" alt="Signature">` : ''}</div>`
      : `<div class="one-sign">${['Received by (print name)', 'Signature', 'Date and time'].map(t => `<div><span>${t}</span></div>`).join('')}</div>`;
    const meta = [['Date', App.fmtLong(x.date)], ...(x.time ? [['Time', x.time]] : []), ...(x.driver ? [['Driver', x.driver]] : [])];
    return { theme: 'cover', head: D.fullHead('Delivery docket', x.num, meta, s2 ? `<span class="chip dark">${behalf ? 'Left on site' : 'Delivered and signed'}</span>` : ''), run: D.runHead(x.num, x.customer || ''), foot: D.footFull(false), flow, bottom, after: [], number: x.num };
  };
  O.preview = x => App.Docs.preview(`${x.num} delivery docket`, O.spec(x, x.signed && x.signed.sigData ? Object.assign({}, x.signed, { sig: x.signed.sigData, photos: x.signed.photoData || [] }) : null), { pdfName: `${x.num} delivery docket.pdf` });
  A.oneDocket = el => { const x = O.get(el.dataset.id); if (x.signed && x.signed.link) return window.open(x.signed.link, '_blank'); O.preview(x); };
  A.oneDocketJob = el => { const j = st.get(el.dataset.j); const l = j.job.loads.find(z => z.id === el.dataset.l); if (l.signed && l.signed.link) return window.open(l.signed.link, '_blank'); App.cur = j; if (App.Driver && App.Driver.docket) App.Driver.docket(j, l); else location.hash = `#/job/${j.id}/frames`; };

  /* ---------- a one-off's own page (from the schedule) ---------- */
  O.view = id => {
    const x = O.get(id); if (!x || x.deleted) return '<div class="empty"><h2>Delivery not found</h2><a class="btn" href="#/driver/schedule">Back to the schedule</a></div>';
    const s2 = x.signed;
    return `<p class="crumbs"><a href="#/driver/schedule">Deliveries</a></p><div class="page-head"><div><h1>${e(x.num)} <span class="tag ${x.status === 'delivered' ? 'ok' : 'warn'}">${x.status === 'delivered' ? 'Delivered' : 'Booked'}</span></h1><p class="sub">${e(x.customer)} · ${e(x.site)}</p></div>
      <div class="head-actions">${x.status !== 'delivered' ? `<button class="btn" data-act="oneEdit" data-id="${x.id}">Edit</button>` : ''}<button class="btn primary" data-act="oneDocket" data-id="${x.id}">${s2 && s2.link ? 'Open signed docket' : 'Docket'}</button></div></div>
      <section class="card"><div class="grid2"><p><b>Date</b><br>${App.fmtLong(x.date)}${x.time ? ', ' + e(x.time) : ''}</p><p><b>Driver</b><br>${e(x.driver || 'Any driver')}</p><p><b>Contact</b><br>${e([x.contact, x.phone].filter(Boolean).join(', ') || '-')}</p><p><b>Email</b><br>${e(x.email || '-')}</p></div>
        <h3 style="margin-top:12px">What's on the load</h3>${O.items(x).map(l => `<div class="kvr2"><span>${e(l.desc)}</span><b>${e(l.qty || '')}</b></div>`).join('') || '<p class="hint">Nothing listed.</p>'}${x.note ? `<p class="hint" style="margin-top:10px">Note for the driver: ${e(x.note)}</p>` : ''}</section>
      ${s2 ? `<section class="card"><h3>Delivered</h3><p>${s2.type === 'driver' ? `Left on site by ${e(s2.by)} (no one there): ${e(s2.where || '')}` : `Signed for by <b>${e(s2.name)}</b>, delivered by ${e(s2.by || '')}`}, ${App.fmtStamp(s2.at)}.</p>${s2.link ? `<a class="btn small" href="${e(s2.link)}" target="_blank" rel="noopener">Signed docket in Drive</a>` : '<p class="hint">Filing the signed docket…</p>'}</section>` : ''}`;
  };

  /* ---------- coming back from CH Delivery ---------- */
  O.applyLog = list => {
    let changed = false;
    (list || []).filter(r => String(r.jobId).startsWith('oo:')).forEach(r => {
      const x = O.get(String(r.jobId).slice(3)); if (!x || (x.signed && x.signed.recId === r.uid)) return;
      x.status = 'delivered'; x.deliveredAt = r.at;
      if (x.openJobId && App.OpenJobs) App.OpenJobs.fromDocket(x);
      x.signed = { recId: r.uid, name: r.signer.name, type: r.signer.type, where: r.signer.where || '', at: r.at, by: r.driver, sigId: r.sigId, photoIds: r.photoIds || [], folderId: r.folderId, emailState: 'filing' };
      st.touch(x); changed = true;
    });
    if (changed) { st.save(); App.refresh(); }
    setTimeout(O.fileAll, 700);
  };
  const toData = async id => { const b = await App.G.getBlob(id); return App.readFile(b); };
  O.fileAll = async () => {
    if (O.filing || st.mode !== 'drive') return; O.filing = true;
    try {
      for (const x of O.list()) {
        const s2 = x.signed; if (!s2 || s2.emailState !== 'filing') continue;
        if (s2.claim && s2.claim.by !== st.me().email && Date.now() - s2.claim.at < 5 * 60000) continue;
        s2.claim = { by: st.me().email, at: Date.now() }; st.touch(x); st.save();
        try {
          const sig = s2.sigId ? await toData(s2.sigId) : ''; const photos = []; for (const id of (s2.photoIds || []).slice(0, 6)) { try { photos.push(await toData(id)); } catch (er) { /* skip */ } }
          const blob = await App.Docs.toPdf(O.spec(x, Object.assign({}, s2, { sig, photos })));
          const fo = await App.G.folder(`${x.num} ${x.customer || ''}`.trim(), await App.G.folder('One-off', await App.G.folder('Deliveries', st.rootId)));
          const up = await App.G.uploadOrReplace({ name: `${x.num} delivery docket signed.pdf`, parent: fo, blob, mime: 'application/pdf' });
          s2.pdfId = up.id; s2.link = up.webViewLink || `https://drive.google.com/file/d/${up.id}/view`;
          for (const id of (s2.photoIds || [])) { try { await App.G.api(`${App.G.D}/${id}?addParents=${fo}${s2.folderId ? '&removeParents=' + s2.folderId : ''}&supportsAllDrives=true`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}' }); } catch (er) { /* leave it */ } }
          s2.emailState = !x.email ? 'noemail' : (S().driverApp || {}).review === false ? 'auto' : 'review';
          st.touch(x); st.save();
          if (s2.emailState === 'auto') await O.send(x, blob, true);
        } catch (er) { s2.claim = null; st.touch(x); st.save(); console.error(er); }
      }
    } finally { O.filing = false; App.refresh(); }
  };
  O.email = x => { const s2 = x.signed; const first = (x.contact || '').split(' ')[0] || 'there';
    return { to: x.email, subject: `Delivered: ${x.num}`, body: `Hi ${first},\n\nYour delivery (${x.num}) to ${x.site} was dropped off ${s2.type === 'driver' ? `with no one on site. ${s2.by} left it ${s2.where ? s2.where.charAt(0).toLowerCase() + s2.where.slice(1) : 'on site'} and signed for it` : `and signed for by ${s2.name}`}. The signed docket and photos are attached.\n\nPlease check everything within 2 working days and let us know if anything's missing or damaged.\n\nCheers,` }; };
  O.send = async (x, blob, auto) => {
    const s2 = x.signed; const em = O.email(x);
    blob = blob || (s2.pdfId ? await App.G.getBlob(s2.pdfId) : null); if (!blob) return App.toast('The signed docket isn\'t saved yet', 'err');
    const att = [{ name: `${x.num} delivery docket signed.pdf`, mime: 'application/pdf', base64: await App.blobToBase64(blob) }];
    const done = () => { s2.emailState = 'sent'; s2.emailedAt = Date.now(); st.touch(x); st.save(); App.refresh(); };
    if (auto) { try { await App.G.send({ to: em.to, subject: em.subject, html: await App.mail.html(em.body, null, 'docket'), attachments: att }); done(); } catch (er) { s2.emailState = 'review'; st.touch(x); st.save(); } return; }
    App.mail.compose({ title: 'Email the signed docket', kind: 'docket', to: em.to, subject: em.subject, body: em.body, extra: att, onSent: done });
  };
  A.oneReview = async el => { const x = O.get(el.dataset.id); App.toast('Getting the signed docket…'); try { await O.send(x, null, false); } catch (er) { App.toast(er.message, 'err'); } };
  A.oneSkip = el => { const x = O.get(el.dataset.id); x.signed.emailState = 'skipped'; st.touch(x); st.save(); App.refresh(); };
  O.needs = () => O.list().filter(x => x.signed && x.signed.emailState === 'review').map(x => ({ lvl: x.signed.type === 'driver' ? 'amber' : 'blue', t: `${x.num} ${x.signed.type === 'driver' ? 'left on site, signed by ' + x.signed.by : 'delivered, signed by ' + x.signed.name}`, s: `${x.customer}, ${x.site}. Email the signed docket?`, b: 'Review and send', act: 'oneReview', data: { id: x.id } }));
})();
