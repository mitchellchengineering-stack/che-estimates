/* App shell: routing, binding, home, help, start-up */
(() => {
  const e = App.esc, st = App.store, S = () => App.store.s(), A = App.actions;

  const NAV = [
    ['', 'Home', '<path d="M3 11l9-7 9 7v9H3z"/>'],
    ['tracker', 'Estimate tracker', '<path d="M4 6h16M4 12h16M4 18h10"/>'],
    ['jobs', 'Jobs', '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>'],
    ['hr', 'HR', '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 7h5M16 11h5M18 15h3"/>'],
    ['clients', 'Clients', '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21 20c0-2.6-1.6-4.8-4-5.6"/>'],
    ['followups', 'Follow-ups', '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>'],
    ['sales', 'Sales', '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>'],
    ['production', 'Production', '<path d="M3 20V9l6 4V9l6 4V5h6v15z"/>'],
    ['driver', 'Deliveries', '<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'],
    ['framepro', 'CH FramePro', '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>'],
    ['battens', 'Battens', '<path d="M3 6h18M3 12h18M3 18h18"/><path d="M6 4v16M18 4v16" opacity=".5"/>'],
    ['accounts', 'Accounts', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>'],
    ['detailing', 'Detailing', '<path d="M4 4h10l6 6v10H4z"/><path d="M14 4v6h6"/><path d="M8 14h8M8 17h5"/>'],
    ['calendar', 'Calendar', '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
    ['coils', 'Coils', '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>'],
    ['fasteners', 'Fasteners', '<path d="M12 3v14M8 7h8M10 21h4"/>'],
    ['maintenance', 'Maintenance', '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>'],
    ['pricing', 'Pricing', '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'],
    ['dashboard', 'Dashboard', '<path d="M5 20V12M12 20V5M19 20v-9"/>'],
    ['map', 'Map of jobs', '<path d="M12 21s-6-6.2-6-11a6 6 0 0 1 12 0c0 4.8-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>'],
    ['settings', 'Settings', '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'],
    ['help', 'Help', '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"/>']
  ];

  App.route = () => {
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    return { name: parts[0] || '', a: parts[1], b: parts[2] };
  };

  App.renderNav = () => {
    const r = App.route(); const due = st.data ? App.Track.due().length + (App.ManualFU ? App.ManualFU.due().filter(App.ManualFU.mine).length : 0) : 0;
    const sdue = st.data && App.Sales && App.Sales.S.loadedAt && !App.Sales.S.error ? (() => { const x = App.Sales.summary(); return x.overdue.length + x.today.length + App.Sales.waiting().length; })() : 0;
    const active = r.name === 'e' ? 'tracker' : r.name === 'new' ? 'tracker' : r.name === 'job' ? 'production' : ['team', 'timesheets', 'safety'].includes(r.name) ? 'hr' : r.name === 'oj' ? 'jobs' : r.name;
    document.getElementById('nav').innerHTML = NAV.map(([k, l, ic]) => `<a href="#/${k}" class="${active === k ? 'on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><span>${l}</span>${k === 'followups' && due ? `<em class="badge">${due}</em>` : ''}${k === 'sales' && sdue ? `<em class="badge">${sdue}</em>` : ''}</a>`).join('');
    const me = st.data ? st.me() : null;
    document.getElementById('side-foot').innerHTML = me ? `<span class="av" aria-hidden="true">${e((me.name || '?')[0].toUpperCase())}</span><span><b>${e(me.name)}</b><small>${st.mode === 'drive' ? 'Saved to Google Drive' : 'Saving in this browser'}</small></span>` : '';
  };
  App.renderTop = () => {
    const t = document.getElementById('topbar'); if (!st.data) { t.innerHTML = ''; return; }
    const q = (App.state.trk && App.state.trk.search) || '';
    t.innerHTML = `<button class="icon-btn menu-btn" data-act="toggleMenu" aria-label="Menu">☰</button>
      ${App.Care && App.Care.canBack() ? '<button class="back-btn" data-act="goBack" aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Back</button>' : ''}
      <label class="top-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg><span style="position:absolute;left:-9999px">Search everything</span><input id="top-q" type="search" placeholder="Search everything: jobs, clients, battens, coils…" value="" autocomplete="off" data-act-input="topSearch"></label>
      ${App.state.practice ? '<a class="practice-flag" href="#/settings/estimates">Practice mode is on: TEST numbers, kept out of the stats</a>' : ''}
      <div class="top-right">
        <details class="menu new-menu"><summary class="btn small primary" aria-label="Create something new">+ New</summary><div class="menu-pop">
          <a href="#/new/general">General estimate</a><a href="#/new/ft">Frame and truss estimate</a><a href="#/new/items">Itemised estimate (CH Engineering)</a><button data-act="batNew">Batten estimate</button><button data-act="oneNew">One-off delivery</button><button data-act="batNewItems">Itemised estimate (CH Industries)</button>
          <button data-act="mfAdd">Follow-up reminder</button>${App.cur && App.cur.job && App.route().name === 'job' ? '<button data-act="fxEdit">Extra on this job</button>' : ''}
          <button data-act="newGo" data-h="#/safety/incidents" data-a="incNew">Incident or near miss</button><a href="#/clients">Client</a><a href="#/battens/clients">Batten client</a></div></details>
        ${App.state.needsReconnect ? '<button class="btn small primary" data-act="reconnect">Reconnect Google</button>' : ''}
        <span id="sync" class="sync">${st.mode === 'drive' ? 'All saved' : 'This browser only'}</span>
      </div>`;
  };
  App.renderSync = txt => { const s = document.getElementById('sync'); if (s) { s.textContent = txt === 'Saved' ? (st.mode === 'drive' ? 'All saved' : 'Saved in this browser') : txt; s.className = 'sync ' + (txt === 'Not saved' ? 'bad' : txt === 'Saving…' ? 'busy' : ''); } };
  /* search everything: estimates, jobs, batten jobs, clients, sales contacts, coils, incidents, machines, detailing */
  App.searchAll = q => {
    q = q.trim().toLowerCase(); if (q.length < 2) return [];
    const has = (...v) => v.filter(Boolean).join(' ').toLowerCase().includes(q); const out = [];
    const add = (g, t, s, href) => out.push({ g, t, s, href });
    st.live().filter(x => !x.practice || App.state.practice).forEach(x => { if (has(x.number, st.displayNumber(x), x.client.name, x.client.company, x.client.email, x.heading, x.siteAddress, x.clientPo)) add(x.job ? 'Jobs' : 'Estimates', `${st.displayNumber(x)} ${x.client.company || x.client.name || ''}`, [x.heading, x.siteAddress, x.job ? App.stageLabel(x.job.stage) : x.status].filter(Boolean).join(', '), x.job ? `#/job/${x.id}` : `#/e/${x.id}`); });
    (st.data.battens || []).filter(x => !x.deleted).forEach(x => { if (has(x.number, x.client.name, x.client.company, x.lot, x.address)) add('Battens', `${x.number} ${x.client.company || x.client.name || ''}`, [x.lot, x.address, x.status].filter(Boolean).join(', '), x.status === 'accepted' ? `#/battens/job/${x.id}` : `#/battens/e/${x.id}`); });
    (st.data.customers || []).filter(c => !c.deleted && (c.regular || c.batten)).forEach(c => { if (has(c.company, c.name, c.email, c.phone)) add('Clients', c.company || c.name, [c.company ? c.name : '', c.phone, c.batten && !c.regular ? 'batten client' : ''].filter(Boolean).join(', '), c.regular ? `#/clients/${c.id}` : `#/battens/client/${c.id}`); });
    if (App.Sales && App.Sales.S.loadedAt) App.Sales.S.contacts.forEach(c => { const p = App.Sales.primary(c); if (has(c.company, p.name, p.email, p.phone, c.region)) add('Sales contacts', c.company || p.name, [p.name, p.phone, c.region].filter(Boolean).join(', '), `#/sales/c/${c.id}`); });
    if (App.Coil && App.Coil.S.loadedAt) App.Coil.S.coils.forEach(c => { if (has(c.coilId, c.supplier, (c.jobs || []).join(' '))) add('Coils', c.coilId, `${c.width} × ${App.Coil.bmt(c.thickness)}, ${c.status}`, '#/coils'); });
    (st.data.incidents || []).filter(i => !i.deleted).forEach(i => { if (has(i.ref, i.type, i.what, i.who, i.where, i.title)) add('Health and safety', `${i.ref} ${i.type}`, (i.title || i.what || '').slice(0, 60), '#/safety/incidents'); });
    (st.data.assets || []).filter(x => !x.deleted).forEach(x => { if (has(x.name, x.reg)) add('Maintenance', x.name, x.reg || (x.kind === 'vehicle' ? 'Vehicle' : 'Machine'), `#/maintenance/${x.kind === 'vehicle' ? 'vehicles' : 'machines'}`); });
    (st.data.detailing || []).filter(x => !x.deleted).forEach(x => { if (has(x.desc, (x.files || []).map(f => f.name).join(' '))) add('Detailing', x.desc, (x.files || []).map(f => f.label).join(', '), `#/detailing/${x.id}`); });
    return out;
  };
  App.renderSearch = () => {
    const i = document.getElementById('top-q'); let box = document.getElementById('top-res'); if (!i) return;
    const res = App.searchAll(i.value);
    if (!box) { box = document.createElement('div'); box.id = 'top-res'; box.setAttribute('role', 'listbox'); i.closest('.top-search').appendChild(box); }
    if (!i.value.trim() || i.value.trim().length < 2) { box.hidden = true; return; }
    const groups = {}; res.forEach(r => (groups[r.g] = groups[r.g] || []).push(r));
    box.hidden = false;
    box.innerHTML = res.length ? Object.entries(groups).map(([g, list]) => `<div class="tr-g"><p>${e(g)}</p>${list.slice(0, 6).map(r => `<a href="${r.href}" class="tr-i" data-act="searchGo"><b>${e(r.t)}</b><span>${e(r.s || '')}</span></a>`).join('')}${list.length > 6 ? `<span class="hint">and ${list.length - 6} more</span>` : ''}</div>`).join('') : '<p class="hint" style="padding:12px">Nothing found.</p>';
  };
  A.topSearch = App.debounce(() => App.renderSearch(), 180);
  A.newGo = el => { const act = el.dataset.a; location.hash = el.dataset.h; setTimeout(() => A[act] && A[act](), 250); };
  A.searchGo = () => { const i = document.getElementById('top-q'); if (i) i.value = ''; const b = document.getElementById('top-res'); if (b) b.hidden = true; };
  document.addEventListener('keydown', ev => {
    if (ev.target && ev.target.id === 'top-q') {
      if (ev.key === 'Enter') { const f = document.querySelector('#top-res .tr-i'); if (f) { ev.preventDefault(); location.hash = f.getAttribute('href'); A.searchGo(); } }
      if (ev.key === 'Escape') A.searchGo();
      if (ev.key === 'ArrowDown') { const f = document.querySelector('#top-res .tr-i'); if (f) { ev.preventDefault(); f.focus(); } }
    } else if (ev.target && ev.target.classList && ev.target.classList.contains('tr-i') && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) {
      const all = [...document.querySelectorAll('#top-res .tr-i')]; const k = all.indexOf(ev.target) + (ev.key === 'ArrowDown' ? 1 : -1); ev.preventDefault(); if (all[k]) all[k].focus(); else if (k < 0) document.getElementById('top-q').focus();
    }
  });
  document.addEventListener('click', ev => { if (!ev.target.closest || !ev.target.closest('.top-search')) { const b = document.getElementById('top-res'); if (b) b.hidden = true; } });

  App.render = (keepScroll = false) => {
    if (!st.data) return;
    const r = App.route(); const main = document.getElementById('main');
    const y = window.scrollY;
    let html = '', mount = null;
    if (r.name === 'new' && r.a) {
      const est = st.newEstimate(r.a === 'ft' ? 'ft' : r.a === 'items' ? 'items' : 'general', !!App.state.practice);
      if (est.type === 'items') { est.items = [{ desc: '', qty: 1, unit: 'each', rate: '' }]; est.toProduction = true; est.gst = true; est.price = 0; st.touch(est); st.save(); }
      location.replace(`#/e/${est.id}`); return;
    }
    const v = { '': ['home'], e: ['estimate', r.a, r.b], job: ['job', r.a, r.b], tracker: ['tracker'], followups: ['followups'], production: ['production'], calendar: ['calendar'], dashboard: ['dashboard'], map: ['map'], settings: ['settings', r.a], help: ['help'], coils: ['coils', r.a], fasteners: ['fasteners'], sales: ['sales', r.a, r.b], pricing: ['pricing'], detailing: ['detailing', r.a], safety: ['safety', r.a], maintenance: ['maintenance', r.a], clients: ['clients', r.a], battens: ['battens', r.a, r.b], driver: ['driver', r.a, r.b], accounts: ['accounts', r.a, r.b], framepro: ['framepro', r.a], jobs: ['jobs'], timesheets: ['timesheets'], team: ['team', r.a, r.b], new: ['newEst'], hr: ['hr', r.a, r.b], oj: ['oj', r.a] }[r.name] || ['home'];
    if (['tracker', 'followups', 'production', 'calendar', 'dashboard', 'map', 'help', 'home', 'coils', 'fasteners', 'sales', 'detailing', 'safety', 'maintenance', 'clients', 'battens'].includes(v[0])) App.cur = null;
    try { html = App.views[v[0]](...v.slice(1)); mount = App.views[v[0]].mount; }
    catch (er) { console.error(er); html = `<div class="empty"><h2>Something went wrong on this page</h2><p>${e(er.message)}</p><a class="btn" href="#/">Go home</a></div>`; }
    /* CH FramePro: a refresh (from syncing or saving) only redraws the bar above it, so the design you're working on isn't reloaded */
    const fpWrap = keepScroll && v[0] === 'framepro' && App.FP && App.FP.keepFor === (v[1] || '') ? main.querySelector('.fp-wrap') : null;
    if (fpWrap && fpWrap.querySelector('#fp-frame')) {
      const tmp = document.createElement('div'); tmp.innerHTML = html;
      [...main.children].forEach(c => { if (c !== fpWrap) c.remove(); });
      [...tmp.children].forEach(c => { if (!c.classList.contains('fp-wrap')) main.insertBefore(c, fpWrap); });
      mount = null;
    } else main.innerHTML = html;
    if (mount) try { mount(...v.slice(1)); } catch (er) { console.error(er); }
    App.renderNav(); App.renderTop();
    document.body.classList.remove('menu-open');
    if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
    App.state.staleView = false;
    if (App.Reports) { try { App.Reports.addButton(); } catch (er) { console.error(er); } }
    if (App.Backup && !App.state.backupChecked && st.data) { App.state.backupChecked = true; App.Backup.maybe(); }
    if (App.Brief) setTimeout(() => App.Brief.maybe(), 800);
  };
  App.refresh = () => App.render(true);
  /* Re-render after focus has moved, then put the cursor back where the person is typing */
  App.refreshKeepFocus = () => setTimeout(() => {
    const a = document.activeElement;
    const key = a && a.dataset && a.dataset.bind ? `[data-bind="${a.dataset.bind.replace(/"/g, '\\"')}"]` : (a && a.id ? '#' + a.id : null);
    let ss = null; try { ss = a.selectionStart; } catch (er) {}
    App.refresh();
    if (key) { const n = document.querySelector(key); if (n) { n.focus({ preventScroll: true }); try { if (ss != null) n.setSelectionRange(ss, ss); } catch (er) {} } }
  }, 0);

  /* ---------- Binding ---------- */
  const applyBind = (el, isChange) => {
    const target = App.cur; if (!target) return;
    let v;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.type === 'radio') { if (!el.checked) return; v = el.value; }
    else v = el.value;
    if (el.dataset.type === 'num' && typeof v === 'string') v = v.trim() === '' ? '' : (isNaN(+v) ? v : +v);
    App.setPath(target, el.dataset.bind, v);
    if (target === S()) S().updatedAt = Date.now();
    if (App.Est && App.Est.afterBind && target.building) App.Est.afterBind(target, el.dataset.bind, el);
    st.touch(target); st.save();
    if (isChange && (el.dataset.rerender || el.dataset.rerenderBlur)) { App.refreshKeepFocus(); return; }
    if (App.cur && App.cur.workings) {
      App.Est.livePrice(App.cur);
      if (App.state.estTab === 'workings') App.Est.liveWorkings(App.cur);
    }
  };
  document.addEventListener('input', ev => {
    const el = ev.target;
    if (el.dataset.bind && !['checkbox', 'radio'].includes(el.type) && el.tagName !== 'SELECT') applyBind(el, false);
    if (el.dataset.actInput && A[el.dataset.actInput]) A[el.dataset.actInput](el, ev);
  });
  document.addEventListener('change', ev => {
    const el = ev.target;
    if (el.dataset.bind) applyBind(el, true);
    if (el.dataset.actChange && A[el.dataset.actChange]) A[el.dataset.actChange](el, ev);
  });
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]'); if (!el) return;
    if (el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
    const fn = A[el.dataset.act]; if (!fn) return;
    if (el.tagName === 'BUTTON') ev.preventDefault();
    const menu = el.closest('details.menu'); if (menu) menu.removeAttribute('open');
    Promise.resolve(fn(el, ev)).catch(er => { console.error(er); App.toast(er.message, 'err', 6000); });
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && document.getElementById('modal-root').lastElementChild) App.closeModal(); });
  window.addEventListener('hashchange', () => App.render());

  A.toggleMenu = () => document.body.classList.toggle('menu-open');
  A.togglePractice = el => { App.state.practice = el.checked; localStorage.setItem('che-practice', el.checked ? '1' : ''); App.renderTop(); App.refresh(); };
  A.reconnect = async () => { try { await App.G.signIn(''); App.state.needsReconnect = false; App.renderTop(); App.toast('Reconnected'); if (st.pending) st.persist(); } catch (er) { App.toast(er.message, 'err'); } };
  A.startTemplate = el => {
    const t = st.data.templates.find(x => x.id === el.value); if (!t) return;
    const n = st.newEstimate(t.type, !!App.state.practice);
    App.Est.copyFields(t.data, n, false); if (t.type === 'ft' && t.data.ft) n.ft = App.clone(t.data.ft);
    st.log(n, `Started from template "${t.name}"`); st.touch(n); st.save(); location.hash = `#/e/${n.id}`;
  };

  /* ---------- Home ---------- */
  /* Create an estimate: choose General, Full frame and truss, or Itemised (the batten estimate stays in Battens) */
  App.views.newEst = () => {
    const templates = st.data.templates.filter(t => !t.deleted);
    const ic = { general: '<path d="M6 22L24 10l18 12"/><path d="M10 20v20h28V20"/><path d="M16 40V28h16v12M16 32h16M16 36h16"/>', ft: '<path d="M4 22L24 8l20 14"/><path d="M9 19v21h30V19"/><path d="M15 40V27h8v13M29 27h5v5h-5z"/><path d="M14 22l10-7 10 7"/>', items: '<path d="M17 14h22M17 24h22M17 34h22"/><circle cx="10" cy="14" r="1.6"/><circle cx="10" cy="24" r="1.6"/><circle cx="10" cy="34" r="1.6"/>' };
    const card = (k, t, d, x) => `<a class="ne-card" href="#/new/${k}"><span class="ne-top"><span class="ne-ic"><svg viewBox="0 0 48 48" aria-hidden="true">${ic[k]}</svg></span><span class="ne-go" aria-hidden="true">→</span></span><span class="ne-t"><b>${t}</b><span>${d}</span></span><span class="ne-x">${x}</span></a>`;
    return `<div class="home-min"><div class="page-head"><div><p class="sub" style="margin:0 0 6px">${App.state.practice ? 'Practice mode: this will be a TEST estimate' : `Next number ${e(st.numberFor(st.yy(), st.nextSeq(st.yy())))}`}</p><h1>Create an estimate</h1></div></div>
      <p class="ne-q">Choose the kind of estimate.</p>
      <div class="ne-cards">${card('general', 'General', 'Garages, sheds, cabins', 'Steel from Pricing, your workings, and the floor plan and 3D views from CH FramePro.')}${card('ft', 'Full frame and truss', 'Houses and bigger jobs', 'Walls, trusses and floor panels, the specification, and the full estimate.')}${card('items', 'Itemised', 'Lengths, screws, drawings, anything else', 'Lines with qty and rate, from Pricing or the price list.')}</div>
      ${templates.length ? `<div class="ne-tpl"><label for="ne-t">Or start from a template</label><select id="ne-t" data-act-change="startTemplate"><option value="">Choose a template…</option>${templates.map(t => `<option value="${e(t.id)}">${e(t.name)} (${t.type === 'ft' ? 'F&T' : 'General'})</option>`).join('')}</select></div>` : ''}</div>`;
  };
  App.views.home = () => {
    const jobs = App.Jobs.list(); const today = App.today(); const wk = App.weekStart(today);
    const me = st.me(); const hr = new Date().getHours(); const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    const month = today.slice(0, 7);
    const real = st.live().filter(x => !x.practice && x.status !== 'cancelled');
    const sum = a => a.reduce((t, x) => t + st.totals(x).sub, 0);
    const sentM = real.filter(x => x.sentDate && x.sentDate.startsWith(month));
    const wonM = real.filter(x => x.status === 'accepted' && (x.acceptedAt || '').startsWith(month));
    const waiting = real.filter(x => x.status === 'sent' && !x.archived).sort((a, b) => (a.sentDate || '') < (b.sentDate || '') ? -1 : 1);
    const target = App.num(S().production.monthlyTarget);
    const live = jobs.filter(j => !['delivered', 'complete'].includes(j.job.stage));
    const dels = []; jobs.forEach(j => (j.job.loads || []).forEach(l => { if (l.date && !l.delivered && l.date >= today && l.date <= App.addDays(today, 6)) dels.push({ j, l }); }));
    const kgOf = (j, ids) => j.job.frames.filter(f => !ids || ids.includes(f.id)).reduce((a, f) => a + (f.weight || 0) * f.qty, 0);
    const depOut = jobs.filter(j => !j.job.deposit.received && !j.job.deposit.notRequired && STAGE_ORDER(j) <= 6);
    const C = App.Coil; const coilsOn = C && C.ready() && C.S.loadedAt; const cs = coilsOn ? C.summary() : null;
    const F = App.Fast; const fastOn = F && F.ready() && F.S.loadedAt && !F.S.error; const low = fastOn ? F.low() : [];
    const due = App.Track.due();
    const expiring = real.filter(x => x.status === 'sent' && !x.archived && x.expiry >= today && x.expiry <= App.addDays(today, 7));
    const SLs = App.Sales; const salesOn = SLs && SLs.ready() && SLs.S.loadedAt && !SLs.S.error; const ssm = salesOn ? SLs.summary() : null;
    const needs = [];
    if (App.Accept) App.Accept.needs().forEach(a => needs.push(a));
    if (App.ManualFU) App.ManualFU.needs().forEach(a => needs.push(a));
    if (App.Battens) App.Battens.needs().forEach(a => needs.push(a));
    if (App.Finish) App.Finish.needs().forEach(a => needs.push(a));
    if (App.Driver && App.Driver.needs) App.Driver.needs().forEach(a => needs.push(a));
    if (App.Team && App.Team.needs) App.Team.needs().forEach(a => needs.push(a));
    if (App.HR && App.HR.needs) App.HR.needs().forEach(a => needs.push(a));
    if (App.OpenJobs && App.OpenJobs.needs) App.OpenJobs.needs().forEach(a => needs.push(a));
    if (App.OneOff) App.OneOff.needs().forEach(a => needs.push(a));
    if (App.Care && st.data) { const left = App.Care.setupLeft(); const me = S().users.find(u => (u.email || '').toLowerCase() === (st.me().email || '').toLowerCase()); if (left && (!me || me.admin !== false) && !App.Dismiss.is('setup-' + left)) needs.push({ lvl: 'blue', t: `Setup: ${left} thing${left === 1 ? '' : 's'} still to fill in`, s: 'So everything in the app works properly', b: 'Open checklist', href: '#/settings/setup' }); }
    if (SLs) SLs.needs().forEach(a => needs.push(a));
    App.Jobs.attention().forEach(a => needs.push(a));
    if (App.Safety) App.Safety.needs().forEach(x => needs.push(x));
    if (App.Maint) App.Maint.needs().forEach(x => needs.push(x));
    if (low.length) needs.splice(1, 0, { lvl: 'red', t: `${low.length} fastener${low.length === 1 ? '' : 's'} below minimum`, s: low.map(i => i.name).join(', '), b: 'Fasteners', href: '#/fasteners' });
    if (cs) cs.low.forEach(x => needs.push({ lvl: 'amber', t: `${C.bmt(x.t)} BMT coils running low`, s: `${x.n} coil${x.n === 1 ? '' : 's'} left in stock`, b: 'Coils', href: '#/coils' }));
    if (due.length) needs.push({ lvl: 'amber', t: `${due.length} follow-up${due.length === 1 ? '' : 's'} ready to send`, s: due.map(d => `${d.est.number} ${d.est.client.company || d.est.client.name}`).slice(0, 3).join(', '), b: 'Review', href: '#/followups' });
    expiring.forEach(x => needs.push({ lvl: 'blue', t: `${x.number} expires ${App.fmtDate(x.expiry, { weekday: 'long' })}`, s: `${x.client.company || x.client.name}, ${App.money(st.totals(x).sub, 0)}`, b: 'Open', href: `#/e/${x.id}` }));
    const days = []; for (let i = 0; i < 6; i++) days.push(App.addDays(wk, i));
    const rows = App.Jobs.timelineRows(days);
    const kpi = (l, v, sub, dark) => `<div class="statcard ${dark ? 'dark' : ''}"><p class="l">${l}</p><p class="v">${v}</p><p class="s">${sub}</p></div>`;
    const templates = st.data.templates.filter(t => !t.deleted);
    return `<div class="home-min"><div class="page-head"><div><p class="sub" style="margin:0 0 6px;font-weight:700">${greet}, ${e(me.name)}. ${App.fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>Dashboard</h1></div>
      <div class="head-actions"><button class="brief-btn" data-act="briefOpen"><span class="sun" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg></span><span><b>Morning brief</b><em>Your day at a glance</em></span></button></div></div>
    <div class="statcards six figs">
      ${kpi('Quoted this month', App.money(sum(sentM), 0), `${sentM.length} sent, ${App.money(sum(waiting), 0)} waiting`, true)}
      ${kpi('Accepted this month', App.money(sum(wonM), 0), target ? `${Math.round(sum(wonM) / target * 100)}% of ${App.money(target, 0)} target` : `${wonM.length} job${wonM.length === 1 ? '' : 's'} won`)}
      ${kpi('In production', `${live.length} job${live.length === 1 ? '' : 's'}`, `${App.money(live.reduce((t, j) => t + st.totals(j).sub, 0), 0)} of work`)}
      ${salesOn ? kpi('Sales follow-ups due', ssm.today.length + ssm.overdue.length, ssm.overdue.length ? `${ssm.overdue.length} overdue` : 'none overdue') : kpi('Deliveries this week', dels.length, `${new Set(dels.map(d => d.j.id)).size} job(s), ${(dels.reduce((t, d) => t + kgOf(d.j, d.l.frameIds), 0) / 1000).toFixed(1)} t`)}
      ${salesOn ? kpi('Hot leads', ssm.hot.length, `${ssm.newM.length} new this month`) : (App.Money ? kpi('Owed to us', App.money(App.Money.total(), 0), (() => { const o = App.Money.owed(); const ov = o.filter(x => x.overdue).length; return `${o.length} invoice${o.length === 1 ? '' : 's'}${ov ? `, ${ov} overdue` : ''}`; })()) : kpi('Deposits outstanding', App.money(depOut.reduce((t, j) => t + st.totals(j).deposit, 0), 0), `${depOut.length} job${depOut.length === 1 ? '' : 's'}`))}
      ${kpi('Coils in stock', cs ? cs.ins.length : '-', cs ? C.kg(cs.ins.reduce((t, c) => t + c.weight, 0)) : '<a href="#/coils">Sign in to coils</a>')}
    </div>
    <a class="est-band" href="#/new"><svg class="roof" viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 110 L300 18 L600 110" fill="none" stroke="#15171a" stroke-width="14"></path><rect x="420" y="0" width="22" height="46" fill="#15171a"></rect></svg>
      <b>Create an estimate</b><span class="nx">${App.state.practice ? 'Practice mode: this will be a <b>TEST</b> estimate' : `Next number ${e(st.numberFor(st.yy(), st.nextSeq(st.yy())))}`}</span><span class="sp"></span><span class="go">Create an estimate <span aria-hidden="true">→</span></span></a>
    <div class="hub2">
      <section class="card" style="margin:0"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Needs you</h3>${needs.length ? `<span class="tag bad">${needs.length}</span>` : ''}</div>
        ${needs.length ? needs.slice(0, 8).map(App.Track.alertHtml).join('') : '<p class="hint">All caught up. Nothing needs you right now.</p>'}</section>
      <section class="card" style="margin:0"><div class="row" style="justify-content:space-between"><h3 style="margin:0">This week in the factory</h3><a class="more" style="margin:0" href="#/production">Production</a></div>
        <div class="table-scroll" style="margin-top:10px">${App.Jobs.timelineHtml(days, rows)}</div></section>
    </div>
    <div class="snaps four">
      ${App.Sales ? App.Sales.panel() : ''}
      <section class="snap"><h3>Coils<em>${cs ? cs.ins.length + ' in stock' : ''}</em></h3>
        ${cs ? `<div class="gauge-cells">${cs.byT.map(x => `<a class="gcell ${cs.low.includes(x) ? 'low' : ''}" href="#/coils"><span>${C.bmt(x.t)} BMT</span><b>${x.n}</b><span>${C.kg(x.kg)}</span></a>`).join('')}</div>
          <div class="kv-list small"><div><span>Scanned out this month</span><b>${cs.used.length} coil${cs.used.length === 1 ? '' : 's'}, ${C.kg(cs.used.reduce((t, c) => t + c.weight, 0))}</b></div><div><span>Waiting for labels</span><b>${cs.unlabelled.length}</b></div><div><span>On jobs in production</span><b>${cs.onJobs.length} coil${cs.onJobs.length === 1 ? '' : 's'}, ${cs.jobsWith} job${cs.jobsWith === 1 ? '' : 's'}</b></div></div>`
          : `<p class="hint">${C && C.cfg().apiUrl ? (C.S.token ? 'Loading coils…' : 'Sign in to the coil tracker once to see coils here.') : 'Connect the coil tracker in Settings.'}</p><a class="more" href="#/coils">Coils</a>`}</section>
      <section class="snap"><h3>Fasteners<em>${fastOn ? (low.length ? `<span class="tag bad">${low.length} low</span>` : '<span class="tag ok">All OK</span>') : ''}</em></h3>
        ${fastOn ? `${low.slice(0, 5).map(i => `<div class="kvr2"><span>${e(i.name)}</span><span><b class="neg">${i.qty}</b> <span class="hint">min ${i.min}</span></span></div>`).join('') || '<p class="hint">Everything is above its minimum.</p>'}
          <p class="hint" style="margin-top:10px">Live from the stock app, updated ${F.ago()}.${F.S.log[0] ? ` Last: ${e(F.S.log[0].person || '')} ${F.S.log[0].action === 'Sign out' ? 'took' : 'added'} ${F.S.log[0].qty} x ${e(F.S.log[0].item)}, ${e(F.when(F.S.log[0].time))}` : ''}</p>`
          : `<p class="hint">${F && F.S.error ? e(F.S.error) : st.mode === 'drive' ? 'Loading fastener stock…' : 'Connect Google to see fastener stock.'}</p>`}<a class="more" href="#/fasteners">Fasteners</a></section>
      <section class="snap"><h3>Waiting on a reply<em>${App.money(sum(waiting), 0)}</em></h3>
        ${waiting.slice(0, 4).map(x => `<a class="kvr2" href="#/e/${x.id}"><span><b>${e(x.number)}</b> ${e(x.client.company || x.client.name)}<span class="hint" style="display:block">${x.sentDate ? (App.daysBetween(x.sentDate, today) ? `Sent ${App.daysBetween(x.sentDate, today)} day${App.daysBetween(x.sentDate, today) === 1 ? '' : 's'} ago` : 'Sent today') : ''}${x.openedAt ? ', opened' : ''}</span></span><b>${App.money(st.totals(x).sub, 0)}</b></a>`).join('') || '<p class="hint">Nothing waiting.</p>'}<a class="more" href="#/followups">Follow-ups</a></section>
    </div>
</div>`;
  };
  App.views.home.mount = () => {
    const jobs = [];
    if (App.Coil && App.Coil.ready()) jobs.push(App.Coil.load().catch(() => false));
    if (App.Fast && App.Fast.ready()) jobs.push(App.Fast.load().catch(() => false));
    if (App.Sales && App.Sales.ready()) jobs.push(App.Sales.load().catch(() => false));
    if (jobs.length) Promise.all(jobs).then(r => { if (r.some(Boolean) && App.route().name === '') App.refresh(); });
  };
  const STAGE_ORDER = j => App.STAGES.findIndex(s => s.value === j.job.stage);
  A.homeScan = () => { if (App.Coil && App.Coil.ready()) App.Coil.openScan('out'); else location.hash = '#/coils'; };

  App.WHATSNEW = [
    ['57', 'Dec 2026', ['Terms and conditions are back to their normal size on every document (pages with spare space still fill out elsewhere).']],
    ['56', 'Dec 2026', ['Estimates: pictures (uploaded or snapshots) are <b>never zoomed or cropped</b>. The 3D views page holds up to 3, one under another.', 'The floor plan page is now a <b>Drawings</b> page: floor plan with every opening dimensioned, <b>roof plan</b> with overhangs, and <b>front and side elevations</b> with the height at each end and every opening. Open the design in CH FramePro once to make them for an existing estimate.']],
    ['55', 'Dec 2026', ['SOPs shrink their writing to fit their page if you add to them.', 'CH FramePro: detailed black screws (dimple, washer face, hex head, square drive); nog service holes keep clear of studs, including another wall\'s studs at a junction; <b>leave out the first or last truss</b> in a truss zone (centres stay the same); a raked wall can <b>do the truss\'s work</b> with truss style webbing; <b>webbed lintels</b> over every opening except a single internal door in a non load bearing wall; window sills open downward.']],
    ['54', 'Dec 2026', ['PDFs: a <b>bigger logo</b> on page 2 onwards.', 'Pages with spare space now use it, with bigger, easier-to-read writing (SOP training records, estimate terms, contracts, letters, health and safety documents and more). Full pages stay as they were.', 'The <b>watermark</b> is back on SOPs and training records, the training manual, employment agreements and letters, health and safety documents, account applications and supply agreements.']],
    ['53', 'Dec 2026', ['CH FramePro: on raked walls, nogs carry on past the last stud until they meet the top plate (in the 3D model, take-off, fabrication drawings and the wall properties picture), instead of stopping a bay short.']],
    ['52', 'Dec 2026', ['CH FramePro: screws are black in the 3D model, and the wall properties picture shows mono pitch walls correctly (it showed a gable before). Flipping the start keeps a mono wall high at the same end.']],
    ['51', 'Dec 2026', ['CH FramePro: <b>mono pitch walls</b> finish cleanly at the high end (no little drop at the corner).', 'Nogs have a service hole <b>near each end</b> (one if the nog is under 600 mm), instead of one each side of every stud.', '<b>Screws</b> show at every intersection (studs into plates and nogs, K brace and lintel ends), on both faces, with <b>Service holes</b> and <b>Screws</b> buttons to show or hide them.']],
    ['50', 'Dec 2026', ['CH FramePro: walls can rake as a <b>mono pitch</b> as well as a gable (Raking in the wall properties).', 'CH FramePro 3D: <b>nogs run through the studs</b> (the nog web is punched for each stud), <b>studs sit inside the top and bottom plates</b>, nogs and K braces open downward, and <b>32 mm service holes</b> show on every stud at 300, 500 and 2000 mm, beside each stud in the nogs, and wherever a service line crosses a lintel or K brace, always on the centre line of the steel.', 'CH FramePro no longer jumps back to the title block while you work: it stays on your tab when Framework syncs or saves.']],
    ['49', 'Dec 2026', ['Open jobs: every line has a <b>cost, margin % and sell price</b> (change any and the others follow), <b>+ Add a cost</b> for labour, freight and the like, and built-in <b>back-costing</b> showing the profit each month and to date.']],
    ['48', 'Dec 2026', ['<b>Open jobs</b> (Jobs, Open jobs): a running list of everything supplied to big jobs like Pullman, against the agreed total, one month at a time. Collate a month to send it to accounts (worded as a payment claim when a supply agreement is signed). Plans, IFC and detailing are kept in the job\'s folder.', 'Delivery dockets can be for an open job (their lines go onto it when signed) or for anything, just by typing the name. Lines can have a unit and sell price.']],
    ['47', 'Dec 2026', ['The detailing reader now reads <b>FRAMECAD Structure</b> PDFs (the ones with the engineering built in) as well as FRAMECAD Detailer: walls, trusses, floor panels and roof panels, with each frame\'s engineering status, load bearing walls, lintels, and the certifying engineer.']],
    ['46', 'Dec 2026', ['<b>HR</b> tab: People (one file for each person), Contracts, Leave, Timesheets, Training and SOPs, and Health and safety in one place.', '<b>Employment agreements</b>: full time and casual, in the account application style, filled in for each person, emailed to review, and the signed copy saved to their file. Change pay rate makes a signed letter.']],
    ['45', 'Dec 2026', ['A cleaner <b>home page</b>: plain figures, a slim Create an estimate band, and quieter panels.', '<b>Create an estimate</b> opens a page to choose General, Full frame and truss or Itemised (and templates).']],
    ['44', 'Dec 2026', ['Team: <b>Loading and unloading trucks</b> rewritten for A-frames (two people per frame, a spotter watching the load), and a new <b>Ratchet straps and tying down loads</b> SOP.', 'Davin\'s forklift licence is on his file; only Davin drives the forklift.']],
    ['43', 'Dec 2026', ['<b>Team</b> tab: SOPs and training records for every machine and task (edit every word, with versions), a page for each person with their signed copies saved to their Drive folder, a matrix of who can use what, licences, wall covers, the training and SOP manual, and authorised operator lists.', 'People and training has moved from Health and safety into Team.']],
    ['42', 'Dec 2026', ['<b>Print raking angle sheet</b> is now on every batten job, even without raking ceilings ticked, in case it changes on site.', 'The "new version is ready" message only shows when there really is a newer version.']],
    ['41', 'Dec 2026', ['<b>Raking angle sheet</b> for batten jobs with raking ceilings: 4 angles per sheet to draw and measure on site. Prints on its own, and with the measure sheet.', 'The old Axxis and NASH logo files are gone completely.']],
    ['40', 'Dec 2026', ['A <b>coil ID sheet</b> now prints as the last page of the factory checklist, for the machine operator to write down each coil used and hand to their supervisor. Also on its own: Coil ID sheet only.']],
    ['39', 'Dec 2026', ['<b>Leave requests</b> in Timesheets: <b>Apply for annual leave</b> is on the first screen and at the top of the tab (pick your name, enter your PIN); accounts gets an email with Approve and Decline buttons; approved leave goes on the timesheet.', 'Estimate emails: <b>attach as many extra files as you like</b> (PDFs, photos, DWGs, anything), new or from the job folder. New ones are saved to the job folder.', 'Exporting timesheets from Framework now saves the new-style PDF in "Time Sheet Pdf\'s".']],
    ['38', 'Dec 2026', ['The <b>timesheet PDF</b> now combines the old and new: a summary of everyone, then a page per person with the fortnight total, Week 1 and Week 2 tables, decimal hours and colour-coded days.']],
    ['37', 'Dec 2026', ['<b>Timesheets</b> are now a tab in Framework. They still save to the same Google sheet, and the fortnight PDF uses the new style. Send to accounts emails it to your accounts address.']],
    ['36', 'Dec 2026', ['<b>Jobs</b> tab: every job on the go (CH Engineering and CH Industries) with its stage, what\'s next and value. Completed jobs move to Completed, with profit and final invoice status.']],
    ['35', 'Dec 2026', ['<b>Price list</b> (Pricing, Price list): items with sizes, cost and margin; add them to My workings or itemised estimates with + From price list.', '<b>Labour</b> worked out from your machines (Pricing, Labour), with a Labour section in My workings for what makes a job harder. The extra time is priced in.', '<b>In-depth back-costing</b> for CHE jobs: hours allowed against logged by task, steel, other costs, profit, per-hour earnings and a plain-English summary.']],
    ['34', 'Dec 2026', ['<b>Every PDF</b> now has the new minimal style: white headers, headings in the STEEL FRAME ESTIMATE style, thin lines instead of boxes and dark bars, and a quiet footer.']],
    ['33', 'Dec 2026', ['<b>New minimal estimate style</b>: headings in the STEEL FRAME ESTIMATE style, thin lines instead of boxes, no lineal metres, and no Axxis or NASH on any PDF.', 'Set the <b>revision</b> shown on the estimate cover (Draft, Revision A, Final or your own).', '<b>One-off deliveries</b> (Deliveries, + New delivery): a DEL number, a docket, on the schedule with job loads, and in every driver\'s CH Delivery app.', 'CH FramePro: a <b>Grid</b> button on the 3D model to turn the grid off for cleaner snapshots.']],
    ['32', 'Dec 2026', ['<b>CH FramePro</b> is now inside Framework (menu, CH FramePro): concept design for pricing and showing the client. Link it to an estimate, take snapshots, and use the take-off metres in My workings.', '<b>New estimate layout</b> for General, Frame and truss and Itemised estimates: a cover with the main 3D view, the floor plan, more 3D views, then the specification, what\'s included and price, then terms.', 'A <b>Specification</b> card on estimates for stud, nog and truss centres and fixings.']],
    ['31', 'Dec 2026', ['<b>Itemised estimates</b> for anything that isn\'t a building (blank lengths, screws, drawings): Home, Itemised (CH Engineering, CHE number), or Battens, Estimates, + Itemised estimate (CH Industries, CHIB number). Lines with qty, unit and rate, headings, and + From Pricing.']],
    ['30', 'Dec 2026', ['Coils: move a scanned-out coil to the month before or after, from any month, open or closed (Coils, Monthly usage). Undo straight after, and a reminder to re-save that month\'s statements.', 'Wall measure sheet: openings now have their own sheet.']],
    ['29', 'Dec 2026', ['<b>Wall measure sheet</b> (CH Engineering): print one from Production any time, or from a job (More, Wall measure sheet). Blank fields print blank for filling in on site.']],
    ['28', 'Dec 2026', ['<b>Supply agreements</b> in Accounts, for CH Engineering and CH Industries: fill in the job details with a live preview, download or email, and upload the signed copy (scan, photo or PDF). Start one from a job: More, Supply agreement.']],
    ['27', 'Dec 2026', ['The app is now called <b>Framework</b>, with a new welcome screen and loading screen.', 'You stay signed in to Google: the sign-in renews itself in the background, when the computer wakes, and when you come back to the app.', '<b>Accounts</b> tab with CH Engineering and CH Industries account applications.', 'The CH Industries logo on everything batten-related.']],
    ['21', 'Nov 2026', ['<b>Deliveries</b> in the menu: the driver\'s day on a phone, with photos, the client signing on screen, and the signed docket emailed for you to send.', '<b>Compliance</b> tab on every job: PS1, mill certificates, NASH statement, detailing, signed dockets and warranty, bundled into one PDF.', '<b>Undo</b> after deleting or changing something.', '<b>+ New</b> button at the top of every page.', 'This What\'s new list and the How to guides.', 'Easier to use on a phone.']],
    ['20', 'Nov 2026', ['Batten estimates: Accept online, open tracking and follow-ups.', 'Accept online picks up acceptances within a couple of minutes, with a Test button.', 'Search everything from the top bar.', 'Setup checklist in Settings.', 'Mark invoices paid, Owed to us, and overdue reminders.', 'Battens on the Dashboard.']],
    ['19', 'Nov 2026', ['Extras tab on jobs, Job complete, and Send final invoice to CH Accounts.']],
    ['18', 'Nov 2026', ['Batten invoices attach the estimate with extras in red. Raking rates per m². Batten back-costing.']],
    ['17', 'Nov 2026', ['Batten Job complete and Send invoice to CH Accounts.']],
    ['16', 'Nov 2026', ['An ✕ to hide suggestions and warnings.']],
    ['15', 'Nov 2026', ['Back button, new version banner, restore from a backup, archive finished years, Report a problem.']]
  ];
  App.HOWTO = [
    ['Send an estimate', ['Home, pick General or Full frame and truss (or + New at the top).', 'Fill in the client, job and what\'s included, then Workings for the price.', 'Click <b>Email estimate</b>, check the email, and Send. The client gets an Accept button.', 'Follow-ups are drafted for you on the Follow-ups page.']],
    ['When a job is accepted', ['It shows on Needs you (or click Mark accepted on the estimate).', 'Click <b>Email accounts about the deposit</b> on the job.', 'Book the manufacture date, frames and deliveries on the job.', 'Mark the deposit paid when it comes in (Dashboard, Owed to us).']],
    ['Deliver a load (drivers)', ['Open <b>Deliveries</b> on your phone.', 'Tap the load, then Directions.', 'Take photos of the drop, get the client to sign, and tap <b>Mark delivered</b>.', 'Check the email to the client and tap Send.']],
    ['Finish a job and get it invoiced', ['Add any extras on the job\'s Extras tab as they happen.', 'On the Overview, click <b>Job complete</b>.', 'Click <b>Send final invoice to CH Accounts</b>, tick each check, then review and send the email.', 'Mark it paid when the money comes in.']],
    ['Send a compliance pack', ['Open the job, Compliance tab.', 'Upload the PS1 and mill certificates (the rest fills in itself).', 'Click <b>Email to the builder</b>, check it and Send.']],
    ['Battens, from estimate to invoice', ['Battens, + New batten estimate. Tick the options; the price works itself out.', 'Email it. Follow-ups and Accept online work like the main estimates.', 'When accepted: Print measure sheet, attach plans, assign coils.', 'Type the measure into the Machine file and Download CSV.', 'Job complete, then Send invoice to CH Accounts.']],
    ['Report an incident', ['+ New, Incident or near miss.', 'Fill it in, add photos, and answer the notifiable question.', 'Add the corrective actions, and close it when they\'re done.']],
    ['Add a team member', ['Settings, Team, Add a person (their Google email).', 'Pick Admin or Staff. The Drive folder is shared with them.', 'They open the app and sign in with Google.']],
    ['Fix a mistake', ['Use <b>Undo</b> straight after deleting something.', 'Deleted estimates and contacts can be restored in Settings, Google and data, Recently deleted (60 days).', 'For a bigger problem: Settings, Google and data, Restore from a backup.']]
  ];
  App.views.help = () => `<div class="page-head"><div><h1>Help</h1><p class="sub">How the app fits together.${App.Care && App.Care.version ? ` Version ${App.Care.version}.` : ''}</p></div><div class="head-actions"><button class="btn" data-act="reportProblem">Report a problem</button></div></div>
    <div class="help">
    <section class="card"><h3>What's new</h3><div class="whatsnew">${App.WHATSNEW.map(([v, d, items]) => `<details ${v === App.WHATSNEW[0][0] ? 'open' : ''}><summary><b>Version ${v}</b> <span class="hint">${d}</span></summary><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul></details>`).join('')}</div></section>
    <section class="card"><h3>How to…</h3><div class="howto">${App.HOWTO.map(([t, steps]) => `<details><summary><b>${t}</b></summary><ol>${steps.map(s2 => `<li>${s2}</li>`).join('')}</ol></details>`).join('')}</div></section>
    <section class="card"><h3>Making an estimate</h3><ol>
      <li>On the home screen, pick <b>General</b> or <b>Full frame and truss</b>. The number and date fill in automatically.</li>
      <li>Fill in the client, project, sections and gauges, and what's included. Untick delivery if it's not included.</li>
      <li>Switch to <b>My workings</b> to work out the price. Upload the FRAMECAD PDF to fill in the metres, split them across gauges, add other lines, then press <b>Use as the estimate price</b>.</li>
      <li>Check the <b>Preview</b>, then <b>Email estimate</b>. It saves the PDF and workings to Google Drive, emails the client, and marks it sent.</li>
    </ol></section>
    <section class="card"><h3>After it's sent</h3><p>Sent estimates are locked so nothing changes by accident. To change one, use <b>Create revision</b>, which makes Rev 1, Rev 2 and so on. Follow-ups go out one and two weeks after sending, from whoever sent it. You'll see them on the <b>Follow-ups</b> page.</p></section>
    <section class="card"><h3>When it's accepted</h3><p>Mark it accepted and it becomes a job on the <b>Production</b> board. On the job page you can upload the plans and FRAMECAD files, plan deliveries, print the factory checklist and delivery dockets, make purchase orders, create variations, and back-cost the job when it's done.</p></section>
    <section class="card"><h3>Practice mode</h3><p>Switch on <b>Practice</b> at the top to try things out. Practice estimates get TEST numbers, don't use up real numbers, and stay out of the dashboard.</p></section>
    <section class="card"><h3>Where things are saved</h3><p>${st.mode === 'drive' ? 'Everything is saved in the shared "CH Engineering Estimates" folder in Google Drive, with a folder for each year and a folder for each job.' : 'Right now everything is saved in this browser only. Follow the setup guide (README) to connect Google Drive so you and Davin share the same data.'}</p></section>
    </div>`;

  /* ---------- Start-up ---------- */
  const GLOGO = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  const TILES = [['Estimates', 'Quote and follow up'], ['Production', 'From accepted to delivered'], ['Battens', 'Measure to machine file'], ['Deliveries', 'Signed on site'], ['Accounts', 'Applications and invoices'], ['Health and safety', 'Incidents and checks']];
  /* Framework: the welcome screen before signing in */
  const welcome = inner => {
    document.body.classList.remove('ready'); document.body.classList.add('fw');
    document.getElementById('main').innerHTML = `<div class="fw-wrap"><section class="fw-left"><img src="logo.png" alt="CH Engineering, steel framed homes" class="fw-logo">
      <div class="fw-mid"><h1>Frame<span>work</span></h1>${inner}</div>
      <p class="fw-foot">CH Engineering Ltd · CH Industries · Hamilton</p></section>
      <section class="fw-right" aria-hidden="true"><svg class="fw-roof" viewBox="0 0 1200 420"><path d="M0 400 L600 120 L1200 400" fill="none" stroke="#f5c400" stroke-width="38"/><path d="M80 420 L600 190 L1120 420" fill="none" stroke="#fff" stroke-width="16"/><rect x="760" y="70" width="34" height="90" fill="#fff"/></svg>
      <div class="fw-tiles">${TILES.map(([t, d]) => `<div><i></i><b>${t}</b><span>${d}</span></div>`).join('')}</div></section></div>`;
  };
  const signInScreen = (msg = '') => {
    const known = App.G.hint; const name = (localStorage.getItem('che-user-name') || '').split(' ')[0];
    welcome(`<p class="fw-lead">The CH system: estimates, production, battens, deliveries and accounts, all in one place.</p>
      ${msg ? `<p class="fw-err" role="alert">${e(msg)}</p>` : ''}
      <button class="fw-g" id="signin-btn">${GLOGO}${known ? `Continue as ${e(name || known)}` : 'Sign in with Google'}</button>
      ${known ? '<button class="fw-other" id="signin-other">Use a different Google account</button>' : ''}
      <p class="fw-hint">Use your CH Engineering Google account. You'll stay signed in on this computer.</p>`);
    document.getElementById('signin-btn').onclick = async () => { try { await App.G.signIn(known ? '' : 'select_account'); await boot(); } catch (er) { signInScreen(er.message); } };
    const o = document.getElementById('signin-other'); if (o) o.onclick = async () => { try { await App.G.signIn('select_account'); await boot(); } catch (er) { signInScreen(er.message); } };
  };
  const loadingScreen = () => {
    const h = new Date().getHours(); const hi = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const name = ((App.G.user && App.G.user.name) || localStorage.getItem('che-user-name') || '').split(' ')[0];
    document.body.classList.add('fw');
    document.getElementById('main').innerHTML = `<div class="fw-load" role="status"><div class="fw-mark">CH<span>.</span></div><p class="fw-hi">${hi}${name ? ', ' + e(name) : ''}</p><div class="fw-bar"><i></i></div><p class="fw-sub">Getting today's jobs ready…</p></div>`;
  };
  const boot = async () => {
    loadingScreen();
    await st.load();
    const me = st.me();
    if (st.mode === 'drive' && me.unknown && S().users.length) {
      welcome(`<p class="fw-lead">No access</p><p class="fw-err">${e(App.G.user.email)} isn't on the list of people who can use Framework. Ask an admin to add you in Settings, Team.</p><button class="fw-other" onclick="App.G.signOut()">Sign out and use another account</button>`);
      return;
    }
    document.body.classList.remove('fw');
    document.body.classList.add('ready');
    App.render();
    if (st.mode === 'drive') setInterval(() => st.poll(), 45000);
    setInterval(() => App.renderNav(), 60000);
  };
  window.addEventListener('DOMContentLoaded', async () => {
    App.state.practice = !!localStorage.getItem('che-practice');
    try {
      if (App.G.enabled()) {
        await App.G.init();
        if (App.G.signedIn()) { try { await App.G.loadUser(); return await boot(); } catch (er) { /* token stale */ } }
        signInScreen();
      } else await boot();
    } catch (er) { console.error(er); welcome(`<p class="fw-lead">Framework couldn't start.</p><p class="fw-err">${e(er.message)}</p><button class="fw-other" onclick="location.reload()">Try again</button>`); }
  });
})();
