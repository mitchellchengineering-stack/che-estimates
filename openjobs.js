/* Open jobs: big jobs invoiced as you go (like Pullman). A running list of everything supplied, each delivery
   adding its own lines tagged with its docket, one month at a time. Collate a month to send it to accounts;
   it's marked invoiced and the next month starts. Plans, IFC and detailing live in the job's Drive folder. */
(() => {
  const e = App.esc, A = App.actions, st = App.store, S = () => st.s();
  const OJ = App.OpenJobs = {};
  const col = () => (st.data.openjobs = st.data.openjobs || []);
  const save = x => { x.updatedAt = Date.now(); st.touch(x); st.save(); };
  const money = n => App.money(n);
  const mKey = d => String(d || App.today()).slice(0, 7);
  const mName = k => { const [y, m] = k.split('-').map(Number); return new Date(y, m - 1, 15).toLocaleDateString('en-NZ', { month: 'long', year: 'numeric' }); };
  const mNext = k => { const [y, m] = k.split('-').map(Number); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`; };
  const lastDay = k => { const [y, m] = k.split('-').map(Number); return new Date(y, m, 0).getDate(); };
  const TYPES = { delivered: ['Delivered', 'ok'], yard: ['Made, in our yard', 'warn'], service: ['Service', 'blue'], other: ['Other', ''], cost: ['Cost only', 'bad'] };
  const SOLD = l => l.type !== 'cost';
  const FOLDERS = { plans: 'Plans', ifc: 'IFC', detailing: 'Detailing', other: 'Other files' };

  OJ.list = () => col().filter(x => !x.deleted);
  OJ.get = id => col().find(x => x.id === id);
  OJ.value = l => !SOLD(l) ? 0 : l.rate !== '' && l.rate != null && App.num(l.rate) ? App.round(App.num(l.qty) * App.num(l.rate), 2) : App.num(l.value);
  OJ.hasCost = l => (l.cost !== '' && l.cost != null && l.cost !== undefined && String(l.cost) !== '') || (l.costTotal !== '' && l.costTotal != null && String(l.costTotal || '') !== '');
  OJ.cost = l => l.cost !== '' && l.cost != null && String(l.cost) !== '' ? App.round(App.num(l.qty) * App.num(l.cost), 2) : App.num(l.costTotal);
  OJ.margin = (sell, cost) => sell ? (sell - cost) / sell : 0;
  OJ.money3 = (ls) => { const sell = ls.reduce((t, l) => t + OJ.value(l), 0); const cost = ls.reduce((t, l) => t + OJ.cost(l), 0); const missing = ls.filter(l => SOLD(l) && OJ.value(l) && !OJ.hasCost(l)).length; return { sell, cost, profit: sell - cost, margin: OJ.margin(sell, cost), missing }; };
  OJ.lines = (j, month) => (j.lines || []).filter(l => !l.deleted && (!month || l.month === month));
  OJ.current = j => { const done = new Set((j.invoices || []).map(i => i.month)); let k = mKey(App.today()); while (done.has(k)) k = mNext(k); return k; };
  OJ.months = j => { const ks = new Set(OJ.lines(j).map(l => l.month)); (j.invoices || []).forEach(i => ks.add(i.month)); ks.add(OJ.current(j)); return [...ks].sort().reverse(); };
  OJ.invoiceFor = (j, k) => (j.invoices || []).find(i => i.month === k);
  OJ.totals = j => { const ls = OJ.lines(j); const toDate = ls.reduce((t, l) => t + OJ.value(l), 0); const inv = ls.filter(l => l.invoiceId).reduce((t, l) => t + OJ.value(l), 0); const dels = new Set(ls.filter(l => l.docket).map(l => l.docket)).size; const m3 = OJ.money3(ls); return { toDate, inv, open: toDate - inv, dels, pct: App.num(j.agreed) ? toDate / App.num(j.agreed) : 0, cost: m3.cost, profit: m3.profit, margin: m3.margin, missing: m3.missing }; };
  OJ.suggestNum = name => { const code = (String(name || 'JOB').replace(/[^A-Za-z ]/g, '').trim().split(/\s+/)[0] || 'JOB').slice(0, 3).toUpperCase(); let n = 1; while (OJ.list().some(x => x.number === `CHE-${code}-${String(n).padStart(2, '0')}`)) n++; return `CHE-${code}-${String(n).padStart(2, '0')}`; };
  OJ.folder = async j => App.G.folder(`${j.number} ${j.name}`.trim(), await App.G.folder('Open jobs', st.rootId));

  /* ---------- the Jobs tab list ---------- */
  OJ.listHtml = () => {
    const js = OJ.list().filter(j => j.status !== 'closed');
    return `<div class="row" style="justify-content:space-between;margin-bottom:10px"><p class="hint" style="margin:0">Open jobs keep a running list of what you supply, against an agreed total if there is one, and are invoiced month by month.</p><button class="btn primary" data-act="ojNew">+ New open job</button></div>
      ${js.length ? `<div class="jl-list">${js.map(j => { const t = OJ.totals(j); const cur = OJ.current(j); const mt = OJ.lines(j, cur).reduce((s, l) => s + OJ.value(l), 0);
        return `<a class="jl-row card oj-row" href="#/oj/${j.id}"><div class="jl-id"><span class="row" style="gap:8px"><b>${e(j.number)}</b><span class="tag blue">Open job</span></span><span class="jl-site">${e(j.name)}</span><span class="hint">${e(j.client || '')}</span></div>
          <div><span class="hint">${App.num(j.agreed) ? 'Supplied of the agreed total' : 'Supplied to date'}</span><b>${money(t.toDate)}${App.num(j.agreed) ? ` of ${money(j.agreed)}` : ''}</b>${App.num(j.agreed) ? `<div class="jl-prog oj-bar"><i class="on" style="flex:none;width:${Math.min(100, t.pct * 100)}%"></i></div>` : ''}</div>
          <div><span class="hint">${mName(cur)} so far</span><b>${money(mt)}</b></div><div class="r"><span class="hint">Deliveries</span><b>${t.dels}</b></div><span class="btn small">Open</span></a>`; }).join('')}</div>`
        : '<div class="empty"><h2>No open jobs yet</h2><p>Make one for a big job you invoice as you go, like Pullman.</p></div>'}`;
  };

  /* ---------- an open job ---------- */
  App.views.oj = (id) => {
    const j = OJ.get(id); if (!j) return '<div class="empty"><h2>Not found</h2></div>';
    const t = OJ.totals(j); const cur = OJ.current(j); const months = OJ.months(j);
    const view = App.state.ojMonth && (App.state.ojMonth === 'all' || months.includes(App.state.ojMonth)) ? App.state.ojMonth : cur;
    const ls = OJ.lines(j, view === 'all' ? null : view).sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.createdAt || 0) - (a.createdAt || 0));
    const inv = view !== 'all' && OJ.invoiceFor(j, view);
    const mTotal = ls.reduce((s, l) => s + OJ.value(l), 0); const mDels = new Set(ls.filter(l => l.docket).map(l => l.docket)).size;
    const stat = (a, b, c, dark) => `<div class="${dark ? 'dark' : ''}"><span>${a}</span><b class="${a === 'Profit to date' && t.profit < 0 ? 'neg' : a === 'Profit to date' ? 'pos' : ''}">${b}</b><em>${c}</em></div>`;
    /* totals by item: this month and job to date */
    const key = l => String(l.desc || '').trim().toLowerCase();
    const items = {}; OJ.lines(j).filter(SOLD).forEach(l => { const k = key(l); if (!k) return; const it = items[k] = items[k] || { desc: l.desc, unit: l.unit, month: 0, all: 0, dels: new Set(), mDels: [] }; it.all += App.num(l.qty); if (l.docket) it.dels.add(l.docket); if (l.month === cur) { it.month += App.num(l.qty); if (l.docket) it.mDels.push(`${App.num(l.qty)} on ${l.docket}`); } });
    const itemRows = Object.values(items).sort((a, b) => b.all - a.all);
    const today = App.today(); const dueDay = `${cur}-${String(lastDay(cur) - 1).padStart(2, '0')}`;
    return `<div class="page-head"><div><p class="sub" style="margin:0 0 6px"><a href="#/jobs">Jobs</a> · open job</p><h1>${e(j.name)}</h1><p class="sub"><b style="color:var(--ink)">${e(j.number)}</b>${j.client ? ' · ' + e(j.client) : ''}${j.site ? ' · ' + e(j.site) : ''}${j.supplySigned ? ' · <span class="tag ok">Supply agreement signed</span>' : ''}</p></div>
      <div class="head-actions"><button class="btn" data-act="ojStatement" data-id="${j.id}">Statement PDF</button><button class="btn" data-act="ojEdit" data-id="${j.id}">Edit job</button></div></div>
      <div class="oj-stats">${stat('Agreed total', App.num(j.agreed) ? money(j.agreed) : 'None set', 'excl GST')}${stat('Job to date', money(t.toDate), `${App.num(j.agreed) ? App.round(t.pct * 100, 1) + '% · ' : ''}${t.dels} deliver${t.dels === 1 ? 'y' : 'ies'}`)}${stat('Invoiced to date', money(t.inv), `${(j.invoices || []).length} invoice${(j.invoices || []).length === 1 ? '' : 's'}`)}${stat(`${mName(cur)} so far`, money(OJ.lines(j, cur).reduce((s, l) => s + OJ.value(l), 0)), `collate on ${App.fmtDate(dueDay, { day: 'numeric', month: 'short' })}`, true)}${stat('Profit to date', money(t.profit), `${App.pct(t.margin)} margin${t.missing ? ` · ${t.missing} line${t.missing === 1 ? '' : 's'} with no cost` : ''}`)}</div>
      ${App.num(j.agreed) ? `<div class="oj-progress"><div><i class="inv" style="width:${Math.min(100, t.inv / App.num(j.agreed) * 100)}%"></i><i class="open" style="width:${Math.min(100, t.open / App.num(j.agreed) * 100)}%"></i></div><p><span class="k1">Invoiced</span><span class="k2">Supplied, not invoiced</span><span>${money(Math.max(0, App.num(j.agreed) - t.toDate))} left of the agreed total</span></p></div>` : ''}
      <div class="oj-months">${months.map(k => `<button class="${view === k ? 'on' : ''}" data-act="ojMonth" data-k="${k}">${mName(k)}${OJ.invoiceFor(j, k) ? ' · invoiced' : k === cur ? ' (open)' : ''}</button>`).join('')}<button class="${view === 'all' ? 'on' : ''}" data-act="ojMonth" data-k="all">All months</button></div>
      <section class="card oj-lines"><div class="oj-lhead"><div><h3>${view === 'all' ? 'All months' : mName(view)}</h3><p class="hint">${inv ? `Invoiced: sent to accounts ${App.fmtShort(App.iso(new Date(inv.sentAt)))}` : view === 'all' ? '' : 'Open'} · ${ls.length} line${ls.length === 1 ? '' : 's'}, ${mDels} deliver${mDels === 1 ? 'y' : 'ies'} · <b>${money(mTotal)}</b> · profit <b class="${OJ.money3(ls).profit < 0 ? 'neg' : ''}">${money(OJ.money3(ls).profit)}</b> (${App.pct(OJ.money3(ls).margin)})</p></div>
        ${inv || view === 'all' ? '' : `<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" data-act="ojLine" data-id="${j.id}">+ Add a line</button><button class="btn" data-act="ojFromList" data-id="${j.id}">+ From price list</button><button class="btn" data-act="ojLine" data-id="${j.id}" data-cost="1">+ Add a cost</button><button class="btn dark" data-act="ojDocket" data-id="${j.id}">+ Delivery docket</button><button class="btn primary" data-act="ojCollate" data-id="${j.id}">Collate and send to accounts</button></div>`}</div>
        ${ls.length ? `<div class="table-scroll"><table class="wtable oj-table"><thead><tr><th>Date</th><th>Docket</th><th>What</th><th>Type</th><th class="r">Qty</th><th>Unit</th><th class="r">Cost each</th><th class="r">Sell each</th><th class="r">Value</th><th class="r">Margin</th><th></th></tr></thead><tbody>${ls.map(l => { const v = OJ.value(l), c = OJ.cost(l); return `<tr class="${l.type === 'cost' ? 'oj-costrow' : ''}"><td>${App.fmtShort(l.date)}</td><td>${e(l.docket || '')}</td><td><b>${e(l.desc)}</b>${l.note ? `<div class="hint">${e(l.note)}</div>` : ''}</td><td><span class="tag ${TYPES[l.type || 'other'][1]}">${TYPES[l.type || 'other'][0]}</span></td><td class="r">${App.num(l.qty).toLocaleString('en-NZ')}</td><td>${e(l.unit || '')}</td><td class="r">${OJ.hasCost(l) ? (l.cost !== '' && l.cost != null && String(l.cost) !== '' ? money(l.cost) : `<span class="hint">${money(c)} total</span>`) : (SOLD(l) && v ? '<span class="tag warn">No cost</span>' : '')}</td><td class="r">${SOLD(l) && l.rate !== '' && l.rate != null && App.num(l.rate) ? money(l.rate) : ''}</td><td class="r"><b>${SOLD(l) ? money(v) : `<span class="neg">−${money(c)}</span>`}</b></td><td class="r">${SOLD(l) && v && OJ.hasCost(l) ? `<span class="${v - c < 0 ? 'neg' : ''}">${App.pct(OJ.margin(v, c))}</span>` : ''}</td><td class="r">${l.invoiceId ? '<span class="hint">invoiced</span>' : `<button class="icon-btn" data-act="ojLine" data-id="${j.id}" data-l="${l.id}" aria-label="Edit">✎</button>`}</td></tr>`; }).join('')}</tbody></table></div>`
          : `<p class="hint">Nothing yet for ${view === 'all' ? 'this job' : mName(view)}. Delivery dockets add their lines when they're signed. Add detailing, frames made, extras and anything else with + Add a line.</p>`}
        <p class="hint">Every delivery adds its own lines, tagged with its docket, even for the same item. When a month is collated, it's marked invoiced and the next month starts.</p></section>
      <div class="oj-two"><section class="card"><h3>Totals by item</h3>${itemRows.length ? `<table class="wtable"><thead><tr><th>Item</th><th class="r">${mName(cur).split(' ')[0]}</th><th class="r">Job to date</th><th class="r">Deliveries</th></tr></thead><tbody>${itemRows.map(it => `<tr><td><b>${e(it.desc)}</b>${it.mDels.length > 1 ? `<div class="hint">${e(it.mDels.join(' + '))} = ${it.month.toLocaleString('en-NZ')}</div>` : ''}</td><td class="r">${it.month.toLocaleString('en-NZ')}</td><td class="r">${it.all.toLocaleString('en-NZ')}</td><td class="r">${it.dels.size || ''}</td></tr>`).join('')}</tbody></table>` : '<p class="hint">Items appear here as they are supplied.</p>'}</section>
        <section class="card"><h3>Months</h3><table class="wtable"><thead><tr><th>Month</th><th class="r">Deliveries</th><th class="r">Value (excl GST)</th><th>Status</th></tr></thead><tbody>${months.map(k => { const l2 = OJ.lines(j, k); const iv = OJ.invoiceFor(j, k); return `<tr><td><b>${mName(k)}</b></td><td class="r">${new Set(l2.filter(l => l.docket).map(l => l.docket)).size}</td><td class="r">${money(l2.reduce((s, l) => s + OJ.value(l), 0))}</td><td>${iv ? `<span class="tag blue">Invoiced, sent ${App.fmtShort(App.iso(new Date(iv.sentAt)))}</span>` : k === cur ? `<span class="tag warn">Open: collate ${App.fmtDate(dueDay, { day: 'numeric', month: 'short' })}</span>` : '<span class="tag">Not collated</span>'}</td></tr>`; }).join('')}</tbody></table></section></div>
      ${OJ.backHtml(j, cur)}
      <section class="card"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h3 style="margin:0">Plans and files</h3><span class="row" style="gap:8px">${st.mode === 'drive' ? `<button class="btn small" data-act="ojFolder" data-id="${j.id}">Open the job folder</button>` : ''}</span></div>
        <div class="oj-drops">${Object.entries(FOLDERS).map(([k, l]) => `<label class="oj-drop"><b>${l}</b><span>${k === 'detailing' ? 'FRAMECAD Detailer or Structure PDFs are read for you' : k === 'ifc' ? 'IFC models' : k === 'plans' ? 'Architectural and engineering plans' : 'Anything else'}</span><input type="file" multiple hidden data-act-change="ojUpload" data-id="${j.id}" data-k="${k}"></label>`).join('')}</div>
        ${(j.files || []).length ? `<table class="wtable"><tbody>${j.files.slice().sort((a, b) => (b.at || 0) - (a.at || 0)).map(f => `<tr><td><b>${e(f.name)}</b>${f.fc ? `<div class="hint">${e(f.fc.source || 'FRAMECAD')}: ${f.fc.frames} frames, ${App.round(f.fc.totalLM, 1).toLocaleString('en-NZ')} LM (${e(f.fc.summary)})</div>` : ''}</td><td>${e(FOLDERS[f.kind] || 'Other')}</td><td>${f.at ? App.fmtShort(App.iso(new Date(f.at))) : ''}</td><td class="r">${f.driveId ? `<a class="btn small" href="https://drive.google.com/file/d/${e(f.driveId)}/view" target="_blank" rel="noopener">Open</a>` : ''}</td></tr>`).join('')}</tbody></table>` : `<p class="hint">Files are saved in Drive under Open jobs / ${e(j.number)} ${e(j.name)}, in a folder for each kind.</p>`}</section>
      <section class="card"><h3>Delivery dockets</h3>${OJ.dockets(j).length ? `<table class="wtable"><tbody>${OJ.dockets(j).map(x => `<tr><td><b>${e(x.num)}</b></td><td>${App.fmtShort(x.date)}</td><td>${O().items(x).map(l => `${e(l.qty)} ${e(l.unit || '')} ${e(l.desc)}`.trim()).join(', ')}</td><td>${x.status === 'delivered' ? '<span class="tag ok">Delivered</span>' : '<span class="tag">Booked</span>'}</td><td class="r">${x.status !== 'delivered' ? `<button class="btn small" data-act="ojPaper" data-id="${j.id}" data-d="${x.id}">Delivered on a paper docket</button>` : ''}<button class="btn small" data-act="oneEdit" data-id="${x.id}">Open</button></td></tr>`).join('')}</tbody></table>` : '<p class="hint">Dockets made for this job show here. Their lines are added when they are signed.</p>'}</section>`;
  };
  const O = () => App.OneOff;
  /* back-costing: how much we're making, by month and for the job to date */
  OJ.backHtml = (j, cur) => {
    const months = OJ.months(j).slice().reverse(); const all = OJ.money3(OJ.lines(j));
    const costOnly = OJ.lines(j).filter(l => l.type === 'cost'); const byKind = {}; costOnly.forEach(l => { const k = l.desc || 'Other'; byKind[k] = (byKind[k] || 0) + OJ.cost(l); });
    const row = (label, m3, bold) => `<tr class="${bold ? 'tot' : ''}"><td>${label}</td><td class="r">${money(m3.sell)}</td><td class="r">${money(m3.cost)}</td><td class="r"><b class="${m3.profit < 0 ? 'neg' : ''}">${money(m3.profit)}</b></td><td class="r">${m3.sell ? App.pct(m3.margin) : '-'}</td></tr>`;
    return `<section class="card oj-back"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h3 style="margin:0">Back-costing</h3><button class="btn small" data-act="ojBackPdf" data-id="${j.id}">Back-costing PDF</button></div>
      <div class="oj-bstats"><div><span>Supplied (sell)</span><b>${money(all.sell)}</b></div><div><span>Cost</span><b>${money(all.cost)}</b></div><div class="${all.profit < 0 ? 'bad' : 'good'}"><span>Profit</span><b>${money(all.profit)}</b></div><div><span>Margin</span><b>${all.sell ? App.pct(all.margin) : '-'}</b></div></div>
      <div class="table-scroll"><table class="wtable"><thead><tr><th>Month</th><th class="r">Sell</th><th class="r">Cost</th><th class="r">Profit</th><th class="r">Margin</th></tr></thead><tbody>${months.map(k => row(mName(k), OJ.money3(OJ.lines(j, k)))).join('')}${row('Job to date', all, true)}</tbody></table></div>
      ${Object.keys(byKind).length ? `<p class="hint">Costs not sold as a line: ${Object.entries(byKind).map(([k, v]) => `${e(k)} ${money(v)}`).join(' · ')}</p>` : ''}
      ${all.missing ? `<p class="hint"><span class="tag warn">${all.missing} line${all.missing === 1 ? '' : 's'} with no cost</span> Add their cost so the profit is right (✎ on the line).</p>` : '<p class="hint">Profit is supplied value less the cost of every line and every cost entered. Costs never appear on invoices, claims or dockets.</p>'}</section>`;
  };
  OJ.dockets = j => (O() ? O().list().filter(x => x.openJobId === j.id) : []).sort((a, b) => String(b.date).localeCompare(String(a.date)));

  /* ---------- actions ---------- */
  A.ojMonth = el => { App.state.ojMonth = el.dataset.k; App.refresh(); };
  A.ojNew = () => A.ojEdit({ dataset: {} });
  A.ojEdit = el => {
    const j0 = el.dataset.id && OJ.get(el.dataset.id); const j = j0 ? App.clone(j0) : { name: '', number: '', client: '', site: '', agreed: '', supplySigned: false };
    const ags = (st.data.supply || st.data.supplyAgreements || []).filter(a => !a.deleted);
    const m = App.modal(j0 ? 'Edit open job' : 'New open job', `<div class="grid2">${App.field('Job name', `<input id="oj-n" value="${e(j.name)}" placeholder="e.g. Pullman Hotel">`)}${App.field('Job number (must include CHE)', `<input id="oj-num" value="${e(j.number)}" placeholder="e.g. CHE-PUL-01">`)}
      ${App.field('Client', `<input id="oj-c" value="${e(j.client || '')}">`)}${App.field('Client email', `<input id="oj-ce" type="email" value="${e(j.clientEmail || '')}">`)}</div>
      ${App.field('Site', `<input id="oj-s" value="${e(j.site || '')}">`)}<div class="grid2">${App.field('Agreed total, excl GST (blank if none)', `<input id="oj-a" inputmode="decimal" value="${e(j.agreed || '')}">`)}${ags.length ? App.field('Supply agreement (optional)', `<select id="oj-ag"><option value="">None</option>${ags.map(a => App.opt(a.id, a.project || a.title || a.customer || 'Agreement', j.agreementId || '')).join('')}</select>`) : '<div></div>'}</div>
      <label class="check"><input type="checkbox" id="oj-sig" ${j.supplySigned ? 'checked' : ''}> A supply agreement has been signed for this job. Monthly invoices are worded as payment claims under the Construction Contracts Act 2002.</label>
      ${App.field('Notes', `<input id="oj-no" value="${e(j.notes || '')}" placeholder="e.g. Ground and level 1 framing, deflection heads, detailing by us">`)}`,
      { wide: true, actions: `<button class="btn ghost" data-act="closeModal">Cancel</button>${j0 ? '<button class="btn ghost" id="oj-close">' + (j0.status === 'closed' ? 'Reopen' : 'Close the job') + '</button>' : ''}<button class="btn primary" id="oj-ok">${j0 ? 'Save' : 'Create'}</button>` });
    const nm = m.querySelector('#oj-n'), num = m.querySelector('#oj-num');
    nm.oninput = () => { if (!j0 && (!num.dataset.touched)) num.value = nm.value.trim() ? OJ.suggestNum(nm.value) : ''; }; num.oninput = () => { num.dataset.touched = 1; };
    m.querySelector('#oj-ok').onclick = () => {
      const g = id => (m.querySelector(id) || {}).value || ''; const name = g('#oj-n').trim(); let number = g('#oj-num').trim().toUpperCase();
      if (!name) return App.toast('Add the job name', 'err'); if (!number) number = OJ.suggestNum(name);
      if (!/CHE/.test(number)) return App.toast('The job number needs to include CHE, e.g. CHE-PUL-01', 'err');
      if (OJ.list().some(x => x.number === number && (!j0 || x.id !== j0.id))) return App.toast('That job number is already used', 'err');
      const x = j0 || { id: App.uid(), createdAt: Date.now(), status: 'open', lines: [], invoices: [], files: [] };
      Object.assign(x, { name, number, client: g('#oj-c').trim(), clientEmail: g('#oj-ce').trim(), site: g('#oj-s').trim(), agreed: g('#oj-a').replace(/[$,\s]/g, ''), agreementId: g('#oj-ag'), supplySigned: m.querySelector('#oj-sig').checked, notes: g('#oj-no').trim() });
      if (!j0) col().push(x); save(x); App.closeModal(); if (!j0) location.hash = '#/oj/' + x.id; else App.refresh();
    };
    const cl = m.querySelector('#oj-close'); if (cl) cl.onclick = () => { j0.status = j0.status === 'closed' ? 'open' : 'closed'; save(j0); App.closeModal(); App.refresh(); };
  };
  A.ojLine = el => {
    const j = OJ.get(el.dataset.id); const l0 = el.dataset.l && j.lines.find(x => x.id === el.dataset.l);
    const costMode = l0 ? l0.type === 'cost' : !!el.dataset.cost;
    const defM = App.PriceList ? App.PriceList.defMargin() : 30;
    const l = l0 ? App.clone(l0) : costMode ? { date: App.today(), type: 'cost', desc: '', qty: '1', unit: '', cost: '' } : { date: App.today(), type: 'service', desc: '', qty: '1', unit: '', rate: '', value: '', cost: '' };
    const labourRate = App.Labour ? App.round(App.Labour.shopRate(), 2) : '';
    const quick = costMode ? `<div class="row oj-quick">${[['Labour', 'hours', labourRate], ['Freight', 'trips', ''], ['Subcontractor', 'job', ''], ['Materials bought in', 'each', ''], ['Other', '', '']].map(([d, u, c]) => `<button class="btn small" type="button" data-q="${e(d)}" data-u="${e(u)}" data-c="${e(c)}">${e(d)}</button>`).join('')}</div>` : '';
    const m = App.modal(costMode ? (l0 ? 'Edit cost' : 'Add a cost') : (l0 ? 'Edit line' : 'Add a line'), `${quick}${App.field(costMode ? 'What the cost is' : 'What', `<input id="ol-d" value="${e(l.desc)}" placeholder="${costMode ? 'e.g. Labour, level 2 frames' : 'e.g. Detailing, level 2'}">`)}
      <div class="grid3">${costMode ? '<input type="hidden" id="ol-t" value="cost">' + App.field('Date', `<input id="ol-dt" type="date" value="${e(l.date)}">`) : App.field('Type', `<select id="ol-t">${Object.entries(TYPES).filter(([k]) => k !== 'cost').map(([k, v]) => App.opt(k, v[0], l.type)).join('')}</select>`) + App.field('Date', `<input id="ol-dt" type="date" value="${e(l.date)}">`)}${App.field('Docket (optional)', `<input id="ol-k" value="${e(l.docket || '')}">`)}</div>
      <div class="grid2">${App.field('Qty', `<input id="ol-q" inputmode="decimal" value="${e(l.qty)}">`)}${App.field('Unit', `<input id="ol-u" value="${e(l.unit || '')}" placeholder="each, frames, hours, job">`)}</div>
      ${costMode ? App.field(`Cost each (excl GST)${labourRate ? ` <em class="hint">labour is ${money(labourRate)}/h in Pricing</em>` : ''}`, `<input id="ol-c" inputmode="decimal" value="${e(l.cost ?? '')}">`)
        : `<div class="oj-price"><label class="fld"><span>Cost each</span><input id="ol-c" inputmode="decimal" value="${e(l.cost ?? '')}" placeholder="our cost"></label><label class="fld"><span>Margin %</span><input id="ol-m" inputmode="decimal" placeholder="${defM}"></label><label class="fld"><span>Sell each</span><input id="ol-r" inputmode="decimal" value="${e(l.rate ?? '')}"></label></div>
      <p class="hint" id="ol-mk"></p><details class="oj-lump"${App.num(l.value) || App.num(l.costTotal) ? ' open' : ''}><summary>No price each? Enter totals instead</summary><div class="grid2">${App.field('Total value (sell)', `<input id="ol-v" inputmode="decimal" value="${e(l.value ?? '')}">`)}${App.field('Total cost', `<input id="ol-ct" inputmode="decimal" value="${e(l.costTotal ?? '')}">`)}</div></details>`}
      <p class="oj-sum" id="ol-sum"></p>`,
      { actions: `<button class="btn ghost" data-act="closeModal">Cancel</button>${l0 ? '<button class="btn ghost danger-text" id="ol-del">Remove</button>' : ''}<button class="btn primary" id="ol-ok">Save</button>` });
    const $ = id => m.querySelector(id); const n = id => App.num(($(id) || {}).value);
    /* cost + margin → sell, or sell → margin */
    const showM = () => { const c = n('#ol-c'), r = n('#ol-r'); if ($('#ol-m') && c && r) $('#ol-m').value = App.round((r - c) / r * 100, 1); };
    const sum = () => {
      const q = n('#ol-q') || 0;
      if (costMode) { $('#ol-sum').innerHTML = n('#ol-c') ? `Cost: <b>${money(q * n('#ol-c'))}</b>` : ''; return; }
      const c = n('#ol-c'), r = n('#ol-r'); const v = r ? q * r : n('#ol-v'); const ct = c ? q * c : n('#ol-ct');
      $('#ol-mk').textContent = c && r ? `Markup ${App.round((r - c) / c * 100, 1)}% on cost` : '';
      $('#ol-sum').innerHTML = v ? `Value <b>${money(v)}</b>${ct ? ` · cost ${money(ct)} · profit <b class="${v - ct < 0 ? 'neg' : ''}">${money(v - ct)}</b> (${App.pct(OJ.margin(v, ct))})` : ' · <span class="tag warn">add a cost to see the profit</span>'}` : '';
    };
    if (!costMode) {
      showM();
      $('#ol-c').oninput = () => { const c = n('#ol-c'), mg = $('#ol-m').value.trim(); if (c && mg !== '' && App.num(mg) < 100) $('#ol-r').value = App.round(c / (1 - App.num(mg) / 100), 2); else if (c && !$('#ol-r').value) { $('#ol-r').value = App.round(c / (1 - defM / 100), 2); $('#ol-m').value = defM; } else showM(); sum(); };
      $('#ol-m').oninput = () => { const c = n('#ol-c'), mg = App.num($('#ol-m').value); if (c && mg < 100) $('#ol-r').value = App.round(c / (1 - mg / 100), 2); sum(); };
      $('#ol-r').oninput = () => { showM(); sum(); };
      ['#ol-v', '#ol-ct'].forEach(id => $(id).oninput = sum);
    } else $('#ol-c').oninput = sum;
    $('#ol-q').oninput = sum; sum();
    m.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { if (!$('#ol-d').value) $('#ol-d').value = b.dataset.q; $('#ol-u').value = b.dataset.u; if (b.dataset.c) $('#ol-c').value = b.dataset.c; sum(); $('#ol-q').focus(); $('#ol-q').select(); });
    $('#ol-ok').onclick = () => { const g = id => ($(id) || { value: '' }).value.trim(); if (!g('#ol-d')) return App.toast(costMode ? 'Say what the cost is' : 'Say what it was', 'err');
      const x = l0 || { id: App.uid(), createdAt: Date.now() }; const date = g('#ol-dt') || App.today(); const clean = v => v.replace(/[$,]/g, '');
      Object.assign(x, { desc: g('#ol-d'), type: costMode ? 'cost' : g('#ol-t'), date, docket: g('#ol-k'), qty: g('#ol-q') || '1', unit: g('#ol-u'), cost: clean(g('#ol-c')), by: st.me().name });
      if (!costMode) Object.assign(x, { rate: clean(g('#ol-r')), value: clean(g('#ol-v')), costTotal: clean(g('#ol-ct')) });
      x.month = OJ.monthFor(j, date); if (!l0) j.lines.push(x); save(j); App.closeModal(); App.refresh(); };
    const d = $('#ol-del'); if (d) d.onclick = () => { l0.deleted = true; save(j); App.closeModal(); App.refresh(); };
  };
  /* a line dated in a month that's already invoiced goes into the open month */
  OJ.monthFor = (j, date) => { let k = mKey(date); while (OJ.invoiceFor(j, k)) k = mNext(k); return k; };
  A.ojFromList = el => { const j = OJ.get(el.dataset.id); if (!App.PriceList) return; App.PriceList.pick(p => { j.lines.push({ id: App.uid(), createdAt: Date.now(), date: App.today(), month: OJ.monthFor(j, App.today()), type: 'delivered', desc: App.PriceList.label(p.item, p.variant), qty: String(p.qty), unit: p.variant.unit || 'each', rate: String(App.round(App.PriceList.sell(p.cost, p.marginPct), 2)), cost: String(p.cost), value: '', by: st.me().name }); save(j); App.refresh(); }, { label: 'Add to the job' }); };
  A.ojDocket = el => { const j = OJ.get(el.dataset.id); if (O()) O().form(null, { openJobId: j.id }); };
  /* lines from a signed (or paper) docket */
  OJ.fromDocket = x => {
    const j = OJ.get(x.openJobId); if (!j || x.ojAdded) return false;
    const date = x.deliveredAt ? App.iso(new Date(x.deliveredAt)) : (x.date || App.today());
    O().items(x).forEach(l => { const pl = OJ.priceMatch(l.desc); j.lines.push({ id: App.uid(), createdAt: Date.now(), date, month: OJ.monthFor(j, date), type: 'delivered', desc: l.desc, qty: String(l.qty || 1), unit: l.unit || (pl ? pl.unit : ''), rate: l.rate || (pl ? String(pl.sell) : ''), cost: l.cost || (pl ? String(pl.cost) : (OJ.lastCost(j, l.desc) || '')), value: '', docket: x.num, delId: x.id, by: 'Delivery docket' }); });
    x.ojAdded = Date.now(); st.touch(x); save(j); return true;
  };
  /* the cost of an item: from the price list, or the last time it was on this job */
  OJ.priceMatch = desc => { const PL = App.PriceList; if (!PL) return null; const k = String(desc || '').trim().toLowerCase(); for (const it of PL.items().filter(i => !i.deleted)) for (const v of it.variants || []) if (PL.label(it, v).toLowerCase() === k) return { cost: App.num(v.cost), sell: App.round(PL.sell(v.cost, PL.margin(it)), 2), unit: v.unit }; return null; };
  OJ.lastCost = (j, desc) => { const k = String(desc || '').trim().toLowerCase(); const l = OJ.lines(j).filter(x => String(x.desc || '').trim().toLowerCase() === k && x.cost !== '' && x.cost != null && String(x.cost) !== '').sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0]; return l ? l.cost : ''; };
  A.ojPaper = async el => { const j = OJ.get(el.dataset.id); const x = O().get(el.dataset.d); if (!(await App.confirm(`Mark ${x.num} as delivered?`, 'Use this when it was signed on a paper docket. Its lines are added to the job.', 'Mark delivered'))) return; x.status = 'delivered'; x.deliveredAt = Date.now(); OJ.fromDocket(x); st.touch(x); st.save(); App.refresh(); App.toast(`${x.num} added to ${j.name}`); };
  A.ojFolder = async el => { try { const id = await OJ.folder(OJ.get(el.dataset.id)); window.open(`https://drive.google.com/drive/folders/${id}`, '_blank', 'noopener'); } catch (er) { App.toast(er.message, 'err'); } };
  A.ojUpload = async el => {
    const j = OJ.get(el.dataset.id); const kind = el.dataset.k; const files = [...el.files]; el.value = ''; if (!files.length) return;
    if (st.mode !== 'drive') return App.toast('Connect Google to save files to the job folder.', 'err');
    const parent = await App.G.folder(FOLDERS[kind], await OJ.folder(j)); j.files = j.files || [];
    for (const f of files) {
      App.toast(`Saving ${f.name}…`);
      try { const up = await App.G.upload({ name: f.name, parent, blob: f, mime: f.type || 'application/octet-stream' }); const rec = { id: App.uid(), name: f.name, kind, driveId: up.id, size: f.size, at: Date.now() };
        if (kind === 'detailing' && /\.pdf$/i.test(f.name)) { try { const fc = await App.FC.parse(await f.arrayBuffer(), f.name); rec.fc = { source: fc.source, frames: fc.frames.length, totalLM: fc.totalLM, summary: App.FC.summaryText(fc) }; j.frames = (j.frames || []).concat(fc.frames.map(x => Object.assign(x, { file: f.name }))); } catch (er) { /* not readable, still saved */ } }
        j.files.push(rec); save(j); } catch (er) { App.toast(`Couldn't save ${f.name}: ${er.message}`, 'err', 6000); }
    }
    App.refresh(); App.toast('Saved to the job folder');
  };

  /* ---------- collating a month, and the invoice schedule (a payment claim when a supply agreement is signed) ---------- */
  OJ.scheduleSpec = (j, lines, month, extra = {}) => {
    const D = App.Docs; const sub = lines.reduce((s, l) => s + OJ.value(l), 0); const gst = App.round(sub * 0.15, 2); const t = OJ.totals(j);
    const before = (j.invoices || []).reduce((s, i) => s + App.num(i.total), 0); const claim = !!j.supplySigned;
    const due = (() => { const [y, m] = mNext(month).split('-').map(Number); return App.fmtLong(`${y}-${String(m).padStart(2, '0')}-20`); })();
    const ag = j.agreementId && (st.data.supply || st.data.supplyAgreements || []).find(a => a.id === j.agreementId);
    const flow = [];
    if (claim) flow.push(D.blk(`<div class="oj-claim"><b>Payment claim under the Construction Contracts Act 2002</b><p>Construction contract: ${e(ag ? (ag.project || ag.title || 'Supply agreement') : 'Supply agreement')} between CH Engineering Ltd and ${e(j.client || 'the client')}${ag && ag.signedDate ? `, signed ${App.fmtLong(ag.signedDate)}` : ''}. Work: supply of light gauge steel framing and related goods and services for ${e(j.name)}${j.site ? ', ' + e(j.site) : ''}. Period: ${mName(month)}. Claimed amount: <b>${money(sub + gst)}</b> including GST, calculated from the schedule below. Payment is due by <b>${due}</b>.</p></div>`));
    flow.push(D.blk(`${D.h2(`Supplied in ${mName(month)}`)}<table class="dt"><thead><tr><th>Date</th><th>What</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Value</th></tr></thead><tbody data-items>${lines.slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).map(l => `<tr><td>${App.fmtShort(l.date)}</td><td>${e(l.desc)}${l.docket ? ` (${e(l.docket)})` : ''}${l.type === 'yard' ? ' <i>(made, in our yard)</i>' : ''}</td><td class="r">${App.num(l.qty).toLocaleString('en-NZ')} ${e(l.unit || '')}</td><td class="r">${l.rate && App.num(l.rate) ? money(l.rate) : ''}</td><td class="r">${money(OJ.value(l))}</td></tr>`).join('')}</tbody></table>`));
    flow.push(D.blk(`<div class="oj-tot"><div><span>This ${claim ? 'claim' : 'invoice'} (excl GST)</span><b>${money(sub)}</b></div><div><span>GST</span><b>${money(gst)}</b></div><div class="big"><span>Total incl GST</span><b>${money(sub + gst)}</b></div></div>`));
    if (App.num(j.agreed)) flow.push(D.blk(`${D.h2('Progress against the agreed total')}<table class="dt"><tbody>${[['Agreed total (excl GST)', money(j.agreed)], ['Invoiced before this ' + (claim ? 'claim' : 'invoice'), money(before)], ['This ' + (claim ? 'claim' : 'invoice'), money(sub)], ['Invoiced to date', `${money(before + sub)} (${App.round((before + sub) / App.num(j.agreed) * 100, 1)}%)`], ['Left to invoice', money(Math.max(0, App.num(j.agreed) - before - sub))]].map(([a, b]) => `<tr><td>${a}</td><td class="r"><b>${b}</b></td></tr>`).join('')}</tbody></table>`));
    flow.push(D.blk(`<p class="cap">${extra.dockets ? 'Signed delivery dockets are attached. ' : ''}Payment is due by ${due}.</p>`));
    return { head: D.fullHead(claim ? 'Payment claim' : 'Invoice schedule', j.name, [['Job', j.number], ['Period', mName(month)], ['Date', App.fmtLong(App.today())]]), run: D.runHead(j.number, claim ? 'Payment claim' : 'Invoice schedule'), foot: D.footFull(false), bottom: '', after: [], number: j.number, flow };
  };
  A.ojCollate = el => {
    const j = OJ.get(el.dataset.id); const cur = OJ.current(j);
    const pend = OJ.lines(j).filter(l => SOLD(l) && !l.invoiceId && l.month <= cur).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    if (!pend.length) return App.toast(`Nothing to collate for ${mName(cur)} yet.`, 'err');
    const m = App.modal(`Collate ${mName(cur)} for ${e(j.name)}`, `<p>Tick what goes on this ${j.supplySigned ? 'payment claim' : 'invoice'}. Anything you untick (like frames still in the yard) carries into next month.</p>
      <div class="oj-pick">${pend.map(l => `<label class="check"><input type="checkbox" data-l="${l.id}" checked> <span>${App.fmtShort(l.date)} · ${e(l.desc)}${l.docket ? ` (${e(l.docket)})` : ''} · <span class="tag ${TYPES[l.type || 'other'][1]}">${TYPES[l.type || 'other'][0]}</span></span><b>${money(OJ.value(l))}</b></label>`).join('')}</div>
      <div class="oj-tot" id="oc-tot"></div><label class="check"><input type="checkbox" id="oc-dk" checked> Attach the signed delivery dockets</label>
      <p class="hint">The ${j.supplySigned ? 'payment claim' : 'invoice schedule'} goes to accounts for invoicing. ${mName(cur)} is then marked invoiced and ${mName(mNext(cur))} starts.</p>`,
      { wide: true, actions: `<button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn" id="oc-pre">Preview</button><button class="btn primary" id="oc-go">Review the email and send</button>` });
    const chosen = () => pend.filter(l => m.querySelector(`[data-l="${l.id}"]`).checked);
    const tot = () => { const s = chosen().reduce((t, l) => t + OJ.value(l), 0); m.querySelector('#oc-tot').innerHTML = `<div><span>Excl GST</span><b>${money(s)}</b></div><div><span>GST</span><b>${money(s * 0.15)}</b></div><div class="big"><span>Total incl GST</span><b>${money(s * 1.15)}</b></div>`; };
    m.querySelectorAll('[data-l]').forEach(c => c.onchange = tot); tot();
    m.querySelector('#oc-pre').onclick = () => App.Docs.preview(`${j.number} ${mName(cur)}`, OJ.scheduleSpec(j, chosen(), cur, { dockets: m.querySelector('#oc-dk').checked }), { pdfName: `${j.number} ${mName(cur)} ${j.supplySigned ? 'payment claim' : 'invoice schedule'}.pdf` });
    m.querySelector('#oc-go').onclick = async () => {
      const ls = chosen(); if (!ls.length) return App.toast('Tick at least one line', 'err'); const withDk = m.querySelector('#oc-dk').checked;
      const blob = await App.Docs.toPdf(OJ.scheduleSpec(j, ls, cur, { dockets: withDk })); const name = `${j.number} ${mName(cur)} ${j.supplySigned ? 'payment claim' : 'invoice schedule'}.pdf`;
      const att = [{ name, mime: 'application/pdf', base64: await App.blobToBase64(blob) }];
      if (withDk) { for (const id of new Set(ls.map(l => l.delId).filter(Boolean))) { const x = O().get(id); if (x && x.signed && x.signed.pdfId) { try { att.push({ name: `${x.num} delivery docket signed.pdf`, mime: 'application/pdf', base64: await App.blobToBase64(await App.G.getBlob(x.signed.pdfId)) }); } catch (er) { /* skip */ } } } }
      const sub = ls.reduce((t, l) => t + OJ.value(l), 0);
      App.closeModal();
      App.mail.compose({ title: `Send ${mName(cur)} to accounts`, kind: 'oj', to: (S().emails || {}).accountsEmail || '', subject: `${j.number} ${j.name}: ${mName(cur)} ${j.supplySigned ? 'payment claim' : 'invoice'} to make`,
        body: `Hi,\n\nPlease invoice ${j.client || 'the client'} for ${j.name} (${j.number}) for ${mName(cur)}: ${money(sub)} excl GST (${money(sub * 1.15)} incl GST). The ${j.supplySigned ? 'payment claim' : 'schedule'} is attached${withDk ? ', with the signed delivery dockets' : ''}.\n\nCheers,`, extra: att,
        onSent: async () => { const inv = { id: App.uid(), month: cur, sentAt: Date.now(), total: sub, lineIds: ls.map(l => l.id), claim: !!j.supplySigned };
          ls.forEach(l => { l.invoiceId = inv.id; l.month = cur; }); const next = mNext(cur); pend.filter(l => !ls.includes(l)).forEach(l => { l.month = next; });
          /* costs entered for this month stay with it, so its profit is right */
          j.invoices = (j.invoices || []).concat([inv]);
          if (st.mode === 'drive') { try { inv.fileId = (await App.G.upload({ name, parent: await App.G.folder('Invoices', await OJ.folder(j)), blob, mime: 'application/pdf' })).id; } catch (er) { /* fine */ } }
          save(j); App.state.ojMonth = null; App.refresh(); App.toast(`${mName(cur)} sent to accounts`); } });
    };
  };
  A.ojStatement = el => {
    const j = OJ.get(el.dataset.id); const D = App.Docs; const t = OJ.totals(j);
    const rows = OJ.months(j).slice().reverse().map(k => { const l2 = OJ.lines(j, k); const iv = OJ.invoiceFor(j, k); return `<tr><td>${mName(k)}</td><td class="r">${new Set(l2.filter(l => l.docket).map(l => l.docket)).size}</td><td class="r">${money(l2.reduce((s, l) => s + OJ.value(l), 0))}</td><td>${iv ? 'Invoiced' : 'Not invoiced yet'}</td></tr>`; }).join('');
    App.Docs.preview(`${j.number} statement`, { head: D.fullHead('Job statement', j.name, [['Job', j.number], ['Date', App.fmtLong(App.today())]]), run: D.runHead(j.number, 'Job statement'), foot: D.footFull(false), bottom: '', after: [], number: j.number,
      flow: [D.blk(`<div class="stats" style="grid-template-columns:repeat(4,minmax(0,1fr))"><div class="stat"><p class="l">Agreed total</p><p class="v">${App.num(j.agreed) ? money(j.agreed) : '-'}</p></div><div class="stat"><p class="l">Supplied to date</p><p class="v">${money(t.toDate)}</p></div><div class="stat"><p class="l">Invoiced</p><p class="v">${money(t.inv)}</p></div><div class="stat"><p class="l">Deliveries</p><p class="v">${t.dels}</p></div></div>`),
        D.blk(`${D.h2('By month')}<table class="dt"><thead><tr><th>Month</th><th class="r">Deliveries</th><th class="r">Value (excl GST)</th><th>Status</th></tr></thead><tbody data-items>${rows}</tbody></table>`)] }, { pdfName: `${j.number} statement.pdf` });
  };
  A.ojBackPdf = el => {
    const j = OJ.get(el.dataset.id); const D = App.Docs; const all = OJ.money3(OJ.lines(j));
    const rows = OJ.months(j).slice().reverse().map(k => { const m3 = OJ.money3(OJ.lines(j, k)); return `<tr><td>${mName(k)}</td><td class="r">${money(m3.sell)}</td><td class="r">${money(m3.cost)}</td><td class="r">${money(m3.profit)}</td><td class="r">${m3.sell ? App.pct(m3.margin) : '-'}</td></tr>`; }).join('');
    const lines = OJ.lines(j).slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).map(l => { const v = OJ.value(l), c = OJ.cost(l); return `<tr><td>${App.fmtShort(l.date)}</td><td>${e(l.desc)}${l.docket ? ` (${e(l.docket)})` : ''}</td><td class="r">${App.num(l.qty).toLocaleString('en-NZ')} ${e(l.unit || '')}</td><td class="r">${v ? money(v) : ''}</td><td class="r">${OJ.hasCost(l) ? money(c) : 'no cost'}</td><td class="r">${v ? money(v - c) : '−' + money(c)}</td></tr>`; }).join('');
    App.Docs.preview(`${j.number} back-costing`, { head: D.fullHead('Back-costing (internal)', j.name, [['Job', j.number], ['Date', App.fmtLong(App.today())]]), run: D.runHead(j.number, 'Back-costing'), foot: D.footFull(false), bottom: '', after: [], number: j.number,
      flow: [D.blk(`<div class="stats" style="grid-template-columns:repeat(4,minmax(0,1fr))"><div class="stat"><p class="l">Supplied (sell)</p><p class="v">${money(all.sell)}</p></div><div class="stat"><p class="l">Cost</p><p class="v">${money(all.cost)}</p></div><div class="stat"><p class="l">Profit</p><p class="v">${money(all.profit)}</p></div><div class="stat"><p class="l">Margin</p><p class="v">${all.sell ? App.pct(all.margin) : '-'}</p></div></div>`),
        D.blk(`${D.h2('By month')}<table class="dt"><thead><tr><th>Month</th><th class="r">Sell</th><th class="r">Cost</th><th class="r">Profit</th><th class="r">Margin</th></tr></thead><tbody data-items>${rows}</tbody></table>`),
        D.blk(`${D.h2('Every line')}<table class="dt"><thead><tr><th>Date</th><th>What</th><th class="r">Qty</th><th class="r">Sell</th><th class="r">Cost</th><th class="r">Profit</th></tr></thead><tbody data-items>${lines}</tbody></table>`)] }, { pdfName: `${j.number} back-costing.pdf` });
  };
  /* Needs you: on the second-to-last day of the month (and after), collate open jobs with lines waiting */
  OJ.needs = () => OJ.list().filter(j => j.status !== 'closed').map(j => { const cur = OJ.current(j); const due = `${cur}-${String(lastDay(cur) - 1).padStart(2, '0')}`; const pend = OJ.lines(j).filter(l => SOLD(l) && !l.invoiceId && l.month <= cur);
    if (!pend.length || App.today() < due) return null; const v = pend.reduce((s, l) => s + OJ.value(l), 0);
    return { lvl: 'amber', t: `${j.name}: collate ${mName(cur)} and send to accounts`, s: `${money(v)} from ${new Set(pend.filter(l => l.docket).map(l => l.docket)).size} deliveries`, b: 'Collate', href: `#/oj/${j.id}` }; }).filter(Boolean);
})();
