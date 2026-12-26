/* Costing: the price list (things you buy in, with sizes and margins), labour worked out from Pricing,
   a Labour section in My workings, and in-depth back-costing for CHE jobs. */
(() => {
  const e = App.esc, A = App.actions, st = App.store, S = () => st.s();
  const P = () => App.Pricing;
  const money = n => App.money(n), hrs = n => `${App.round(n, 1).toLocaleString('en-NZ')} h`;

  /* =================== PRICE LIST =================== */
  const PL = App.PriceList = {};
  PL.CATS = ['Fixings', 'Boards', 'Ply', 'Brackets', 'Other'];
  PL.items = () => {
    const s = S();
    if (!s.pricelist) { /* move the old simple list across, so nothing is lost */
      s.pricelist = (s.pricing.items || []).map(it => ({ id: it.id || App.uid(), name: it.name || '', category: 'Other', supplier: it.supplier || '', supplierEmail: it.supplierEmail || '', marginPct: '', variants: [{ id: App.uid(), label: '', unit: it.unit || 'ea', cost: it.cost ?? '', updatedAt: Date.now() }] }));
    }
    return s.pricelist;
  };
  PL.defMargin = () => App.num((S().labour || {}).defMargin ?? 30);
  PL.margin = it => it.marginPct === '' || it.marginPct == null ? PL.defMargin() : App.num(it.marginPct);
  PL.sell = (cost, m) => { const c = App.num(cost), p = App.num(m) / 100; return p < 1 ? c / (1 - p) : c; };
  PL.markupOf = m => { const p = App.num(m) / 100; return p < 1 ? App.round(p / (1 - p) * 100, 6) : 0; };
  PL.label = (it, v) => [it.name, v && v.label].filter(Boolean).join(', ');
  PL.view = () => {
    const q = (App.state.plQ || '').toLowerCase(), cat = App.state.plCat || 'All';
    const list = PL.items().filter(it => !it.deleted).filter(it => cat === 'All' || it.category === cat).filter(it => !q || (it.name + ' ' + it.category + ' ' + (it.variants || []).map(v => v.label).join(' ')).toLowerCase().includes(q)).sort((a, b) => (a.category + a.name).localeCompare(b.category + b.name));
    return `<div class="row pl-bar"><input type="search" placeholder="Search the price list" value="${e(App.state.plQ || '')}" data-act-change="plSearch" aria-label="Search the price list"><div class="seg">${['All'].concat(PL.CATS).map(c => `<label><input type="radio" name="plc" value="${c}" data-act-change="plCat" ${c === cat ? 'checked' : ''}><span>${c}</span></label>`).join('')}</div><button class="btn primary" data-act="plEdit">+ Add an item</button></div>
      <p class="hint">Things you buy in and sell on. Each item can have sizes (like 2.4, 2.7 and 3.0 m), a cost and a margin; the sell price works itself out. New items use a ${PL.defMargin()}% margin unless you set one (change the default on the Labour tab).</p>
      ${list.length ? list.map(it => `<section class="card pl-item"><div class="row" style="justify-content:space-between"><span><b>${e(it.name || 'Untitled')}</b> <span class="tag">${e(it.category)}</span>${it.supplier ? ` <span class="hint">from ${e(it.supplier)}</span>` : ''}</span><button class="btn small" data-act="plEdit" data-id="${it.id}">Edit</button></div>
        <table class="wtable"><thead><tr><th>Size or option</th><th>Unit</th><th class="r">Cost excl GST</th><th class="r">Margin</th><th class="r">Sell</th><th>Updated</th></tr></thead><tbody>${(it.variants || []).map(v => `<tr><td>${e(v.label || '-')}</td><td>${e(v.unit || '')}</td><td class="r">${money(v.cost)}</td><td class="r">${App.round(PL.margin(it), 1)}%</td><td class="r"><b>${money(PL.sell(v.cost, PL.margin(it)))}</b></td><td class="hint">${v.updatedAt ? App.fmtShort(App.iso(new Date(v.updatedAt))) : ''}</td></tr>`).join('')}</tbody></table></section>`).join('')
        : `<div class="empty"><h2>${q || cat !== 'All' ? 'Nothing matches' : 'No items yet'}</h2><p>Add things like screws, IBS boards in each height, ply and brackets.</p></div>`}`;
  };
  A.plSearch = el => { App.state.plQ = el.value; App.refresh(); };
  A.plCat = el => { App.state.plCat = el.value; App.refresh(); };
  A.plEdit = el => {
    const it0 = el.dataset.id && PL.items().find(x => x.id === el.dataset.id);
    const it = it0 ? App.clone(it0) : { id: App.uid(), name: '', category: 'Fixings', supplier: '', supplierEmail: '', marginPct: '', variants: [{ id: App.uid(), label: '', unit: 'ea', cost: '' }] };
    const vrow = (v, i) => `<div class="pl-v"><input data-vi="${i}" data-f="label" value="${e(v.label || '')}" placeholder="Size or option, e.g. 2.4 m high" aria-label="Size or option"><input data-vi="${i}" data-f="unit" value="${e(v.unit || '')}" placeholder="Unit" aria-label="Unit"><input data-vi="${i}" data-f="cost" value="${e(v.cost ?? '')}" placeholder="Cost" inputmode="decimal" aria-label="Cost excl GST"><button class="icon-btn" data-vdel="${i}" aria-label="Remove size">✕</button></div>`;
    const m = App.modal(it0 ? 'Edit item' : 'Add an item', `<div class="grid2">${App.field('Name', `<input id="pl-n" value="${e(it.name)}" placeholder="e.g. IBS rigid air barrier board">`)}${App.field('Category', `<select id="pl-c">${PL.CATS.map(c => App.opt(c, c, it.category)).join('')}</select>`)}
      ${App.field('Supplier (optional)', `<input id="pl-s" value="${e(it.supplier || '')}">`)}${App.field(`Margin % (blank = ${PL.defMargin()}%)`, `<input id="pl-m" value="${e(it.marginPct ?? '')}" inputmode="decimal">`)}</div>
      <div class="fld"><span>Sizes or options, each with its unit and cost (excl GST)</span><div id="pl-vs">${it.variants.map(vrow).join('')}</div><button class="btn small ghost" type="button" id="pl-vadd">+ Add a size</button></div>`,
      { wide: true, actions: `<button class="btn ghost" data-act="closeModal">Cancel</button>${it0 ? '<button class="btn ghost danger-text" id="pl-del">Delete</button>' : ''}<button class="btn primary" id="pl-ok">Save</button>` });
    const box = m.querySelector('#pl-vs');
    const read = () => { it.variants = [...box.querySelectorAll('.pl-v')].map((r, i) => { const o = it.variants[i] || { id: App.uid() }; const cost = r.querySelector('[data-f="cost"]').value.trim(); return Object.assign({}, o, { label: r.querySelector('[data-f="label"]').value.trim(), unit: r.querySelector('[data-f="unit"]').value.trim(), cost: cost === '' ? '' : App.num(cost), updatedAt: String(o.cost) !== String(cost === '' ? '' : App.num(cost)) ? Date.now() : o.updatedAt }); }); };
    m.querySelector('#pl-vadd').onclick = () => { read(); it.variants.push({ id: App.uid(), label: '', unit: it.variants[0] ? it.variants[0].unit : 'ea', cost: '' }); box.innerHTML = it.variants.map(vrow).join(''); };
    box.addEventListener('click', ev => { const b = ev.target.closest('[data-vdel]'); if (!b) return; read(); it.variants.splice(+b.dataset.vdel, 1); if (!it.variants.length) it.variants.push({ id: App.uid(), label: '', unit: 'ea', cost: '' }); box.innerHTML = it.variants.map(vrow).join(''); });
    m.querySelector('#pl-ok').onclick = () => {
      read(); it.name = m.querySelector('#pl-n').value.trim(); if (!it.name) return App.toast('Give it a name', 'err');
      it.category = m.querySelector('#pl-c').value; it.supplier = m.querySelector('#pl-s').value.trim(); const mg = m.querySelector('#pl-m').value.trim(); it.marginPct = mg === '' ? '' : App.num(mg);
      const list = PL.items(); const at = list.findIndex(x => x.id === it.id); if (at >= 0) list[at] = it; else list.push(it);
      S().updatedAt = Date.now(); st.touch(S()); st.save(); App.closeModal(); App.refresh();
    };
    const d = m.querySelector('#pl-del'); if (d) d.onclick = async () => { if (!(await App.confirm(`Delete ${it0.name}?`, 'Estimates that already use it keep their lines.', 'Delete'))) return; it0.deleted = true; S().updatedAt = Date.now(); st.touch(S()); st.save(); App.closeModal(); App.refresh(); };
  };
  /* pick an item and size, then add it to My workings or an itemised estimate */
  PL.pick = (onPick, opts = {}) => {
    const list = PL.items().filter(it => !it.deleted && (it.variants || []).length);
    if (!list.length) return App.toast('The price list is empty. Add items on Pricing, Price list.', 'err', 6000);
    let sel = null, vsel = null;
    const m = App.modal('Add from the price list', `<input type="search" id="pp-q" placeholder="Search" aria-label="Search the price list"><div id="pp-list" class="pp-list"></div><div id="pp-go"></div>`, { wide: true });
    const draw = () => {
      const q = m.querySelector('#pp-q').value.toLowerCase();
      m.querySelector('#pp-list').innerHTML = list.filter(it => !q || (it.name + ' ' + it.category + ' ' + it.variants.map(v => v.label).join(' ')).toLowerCase().includes(q)).slice(0, 40).map(it => `<div class="pp-item ${sel === it ? 'on' : ''}"><b>${e(it.name)}</b> <span class="hint">${e(it.category)}</span><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${it.variants.map(v => `<button class="btn small ${sel === it && vsel === v ? 'primary' : ''}" data-i="${it.id}" data-v="${v.id}">${e(v.label || v.unit || 'Add')}<span class="hint" style="margin-left:6px">${money(v.cost)}</span></button>`).join('')}</div></div>`).join('') || '<p class="hint">Nothing matches.</p>';
      m.querySelectorAll('#pp-list [data-v]').forEach(b => b.onclick = () => { sel = list.find(x => x.id === b.dataset.i); vsel = sel.variants.find(x => x.id === b.dataset.v); draw(); go(); });
    };
    const go = () => {
      const mg = PL.margin(sel);
      m.querySelector('#pp-go').innerHTML = `<div class="grid3" style="margin-top:12px">${App.field('Qty', '<input id="pp-qty" inputmode="decimal" value="1">')}${App.field(`Cost each (${e(vsel.unit || 'ea')})`, `<input id="pp-cost" inputmode="decimal" value="${e(vsel.cost)}">`)}${App.field('Margin %', `<input id="pp-mg" inputmode="decimal" value="${e(mg)}">`)}</div><p id="pp-sum" class="hint"></p><div class="row" style="justify-content:flex-end"><button class="btn primary" id="pp-ok">${e(opts.label || 'Add to My workings')}</button></div>`;
      const sum = () => { const q2 = App.num(m.querySelector('#pp-qty').value), c = App.num(m.querySelector('#pp-cost').value), g = App.num(m.querySelector('#pp-mg').value); m.querySelector('#pp-sum').innerHTML = `${q2} × ${e(PL.label(sel, vsel))}: cost <b>${money(q2 * c)}</b>, sell <b>${money(q2 * PL.sell(c, g))}</b>`; };
      ['#pp-qty', '#pp-cost', '#pp-mg'].forEach(s2 => m.querySelector(s2).oninput = sum); sum();
      m.querySelector('#pp-ok').onclick = () => { onPick({ item: sel, variant: vsel, qty: App.num(m.querySelector('#pp-qty').value) || 1, cost: App.num(m.querySelector('#pp-cost').value), marginPct: App.num(m.querySelector('#pp-mg').value) }); App.closeModal(); };
      m.querySelector('#pp-qty').focus(); m.querySelector('#pp-qty').select();
    };
    m.querySelector('#pp-q').oninput = draw; draw(); m.querySelector('#pp-q').focus();
  };
  A.plToWorkings = () => PL.pick(p => { const est = App.cur; est.workings.lines.push({ id: App.uid(), desc: PL.label(p.item, p.variant), qty: p.qty, unit: p.variant.unit || 'ea', cost: p.cost, bucket: 'main', kind: 'bought', supplier: p.item.supplier, supplierEmail: p.item.supplierEmail, libId: p.item.id, varId: p.variant.id, markupPct: PL.markupOf(p.marginPct) }); st.touch(est); st.save(); App.refresh(); App.toast('Added to My workings'); });
  A.plToItems = () => PL.pick(p => { const x = App.Items.target(); x.items = x.items || []; x.items.push({ desc: PL.label(p.item, p.variant), qty: p.qty, unit: p.variant.unit || 'each', rate: App.round(PL.sell(p.cost, p.marginPct), 2) }); App.Items.after(x); App.refresh(); }, { label: 'Add to the estimate' });

  /* =================== LABOUR =================== */
  const L = App.Labour = {};
  const PER = { week: 1, month: 52 / 12, year: 52 };
  L.cfg = () => { const s = S(); s.labour = s.labour || {}; const l = s.labour;
    if (!l.factors) l.factors = [{ id: 'walls', label: 'Harder walls than normal (raking, short walls, lots of openings)', pct: 20 }, { id: 'screws', label: 'Double screwing or extra fixings', pct: 15 }, { id: 'trusses', label: 'Complex trusses (hip, girder, mono, raking)', pct: 25 }, { id: 'tight', label: 'Tight deadline or broken-up deliveries', pct: 10 }, { id: 'small', label: 'Small job set-up', hours: 2 }];
    if (!l.tasks) l.tasks = [{ id: 'roll', label: 'Roll forming', pct: 30 }, { id: 'frames', label: 'Frame assembly', pct: 40 }, { id: 'trusses', label: 'Truss assembly', pct: 15 }, { id: 'deliv', label: 'Loading and delivery', pct: 8 }, { id: 'admin', label: 'Detailing and admin', pct: 7 }];
    if (l.hoursDay == null) l.hoursDay = 8; return l; };
  L.hours = m => App.num(m.hoursPerWeek || 40) * (PER[m.period || 'week'] || 1);
  L.lmPerHour = m => { const ph = App.num(m.operators) * L.hours(m); return ph ? App.num(m.output) / ph : 0; };
  L.rate = m => { const h = L.hours(m); return h && App.num(m.ratePerOperator) ? App.num(m.ratePerOperator) / h : 0; };
  L.machines = () => (P() ? P().machines() : []);
  L.machineFor = key => L.machines().find(m => (m.products || []).includes(key)) || L.machines()[0] || null;
  L.shopRate = () => { const ms = L.machines().filter(m => L.rate(m)); if (!ms.length) return App.num(S().pricing.labourRate) || 0; const w = ms.reduce((t, m) => t + App.num(m.operators || 1), 0); return ms.reduce((t, m) => t + L.rate(m) * App.num(m.operators || 1), 0) / (w || 1); };
  /* what this estimate should take: base from your throughput, plus what makes it harder */
  L.calc = est => {
    const w = est.workings || {}; const lab = w.labour || {}; const c = L.cfg();
    let lm = 0, base = 0, rateW = 0;
    (w.steel || []).forEach(r => { const q = App.num(r.lm); if (!q) return; const m = L.machineFor(`${r.size}|${r.gauge}`); const per = m ? L.lmPerHour(m) : 0; const hr = per ? q / per : q / 50; lm += q; base += hr; rateW += hr * (m && L.rate(m) ? L.rate(m) : L.shopRate()); });
    const rate = base ? rateW / base : L.shopRate();
    const on = c.factors.filter(f => (lab.f || {})[f.id]);
    const pct = on.reduce((t, f) => t + App.num(f.pct), 0) + App.num(lab.adj);
    const fixed = on.reduce((t, f) => t + App.num(f.hours), 0) + App.num(lab.extraHours);
    const extra = base * pct / 100 + fixed; const allowed = base + extra;
    const crew = App.num(lab.crew) || (L.machines()[0] ? App.num(L.machines()[0].operators) : 2) || 2;
    return { lm, base, pct, fixed, extra, allowed, rate, extraCost: extra * rate, crew, days: allowed / crew / (App.num(c.hoursDay) || 8), on };
  };
  /* the extra time for a harder job goes into My workings as a priced line (base labour is already in the price per metre) */
  L.sync = est => {
    const w = est.workings; const k = L.calc(est); const at = w.lines.findIndex(l => l.auto === 'labour');
    if (k.extra > 0.05) {
      const line = { id: at >= 0 ? w.lines[at].id : App.uid(), auto: 'labour', kind: 'labour', desc: `Extra labour for this job (${App.round(k.extra, 1)} h: ${k.on.map(f => f.label.split(' (')[0].toLowerCase()).concat(App.num((w.labour || {}).adj) ? [`${w.labour.adj}% adjustment`] : []).join(', ') || 'extra time'})`, qty: App.round(k.extra, 1), unit: 'hrs', cost: App.round(k.rate, 2), bucket: 'main', markupPct: at >= 0 ? w.lines[at].markupPct : st.defPct(est) };
      if (at >= 0) w.lines[at] = Object.assign(w.lines[at], line); else w.lines.push(line);
    } else if (at >= 0) w.lines.splice(at, 1);
  };
  L.section = (est, locked) => {
    const k = L.calc(est); const lab = (est.workings.labour = est.workings.labour || {}); const c = L.cfg();
    const m0 = L.machines()[0];
    return `<section class="card lab-card"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h3 style="margin:0">Labour</h3><a class="hint" href="#/pricing" data-act="labGo">Rates and allowances in Pricing, Labour</a></div>
      <fieldset ${locked ? 'disabled' : ''} style="border:0;padding:0;margin:0">
      <div class="lab-stats"><div><span>Metres</span><b>${App.round(k.lm, 0).toLocaleString('en-NZ')} LM</b></div><div><span>Normal time</span><b>${hrs(k.base)}</b><em>${m0 && L.lmPerHour(m0) ? `at ${App.round(L.lmPerHour(m0), 0)} LM per person-hour` : 'at 50 LM per person-hour'}</em></div><div><span>Extra for this job</span><b>${k.extra ? '+' + hrs(k.extra) : '-'}</b><em>${k.pct ? App.round(k.pct, 0) + '%' : ''}${k.fixed ? `${k.pct ? ' + ' : ''}${App.round(k.fixed, 1)} h` : ''}</em></div><div class="y"><span>Time to allow</span><b>${hrs(k.allowed)}</b><em>About ${App.round(k.days, 1)} days with ${k.crew}</em></div></div>
      <p class="hint" style="margin:10px 0 6px">What makes this job harder than normal?</p>
      <div class="lab-f">${c.factors.map(f => `<label class="check"><input type="checkbox" data-act-change="labF" data-id="${f.id}" ${(lab.f || {})[f.id] ? 'checked' : ''}> ${e(f.label)} <span class="hint">${f.pct ? `+${f.pct}%` : ''}${f.hours ? `+${f.hours} h` : ''}</span></label>`).join('')}</div>
      <div class="grid3" style="margin-top:8px">${App.field('Your own adjustment (%)', `<input data-act-change="labSet" data-k="adj" value="${e(lab.adj ?? '')}" inputmode="decimal" placeholder="e.g. 10 or -5">`)}${App.field('Extra hours', `<input data-act-change="labSet" data-k="extraHours" value="${e(lab.extraHours ?? '')}" inputmode="decimal">`)}${App.field('Crew size', `<input data-act-change="labSet" data-k="crew" value="${e(lab.crew ?? '')}" inputmode="numeric" placeholder="${k.crew}">`)}</div>
      ${App.field('Why (optional, shows in back-costing)', `<input data-act-change="labSet" data-k="note" value="${e(lab.note || '')}" placeholder="e.g. lots of raking walls on the gable ends">`)}</fieldset>
      <p class="hint">Normal time is already inside your price per metre. ${k.extra ? `The extra ${hrs(k.extra)} is added below as a line at ${money(k.rate)}/h cost (${money(k.extraCost)}), with your markup.` : 'Tick anything that makes this job harder and the extra time is added as a priced line.'}</p></section>`;
  };
  A.labF = el => { const est = App.cur; const lab = est.workings.labour = est.workings.labour || {}; lab.f = lab.f || {}; lab.f[el.dataset.id] = el.checked; L.sync(est); st.touch(est); st.save(); App.refresh(); };
  A.labSet = el => { const est = App.cur; const lab = est.workings.labour = est.workings.labour || {}; const v = el.value.trim(); lab[el.dataset.k] = el.dataset.k === 'note' ? v : (v === '' ? '' : App.num(v)); L.sync(est); st.touch(est); st.save(); App.refresh(); };
  A.labGo = () => { App.state.prView = 'labour'; };
  /* add the Labour section to My workings (General and Frame and truss), and swap the old price list dropdown for the picker */
  if (App.Est && App.Est.workingsTab) {
    const orig = App.Est.workingsTab;
    App.Est.workingsTab = (est, locked) => {
      let h = orig(est, locked);
      h = h.replace(/<section class="card">\s*<h3>Other lines<\/h3>/, m => L.section(est, locked) + m);
      h = h.replace(/\$\{?<select style="width:auto;height:36px" data-act-change="libAdd"[\s\S]*?<\/select>/, '').replace(/<select style="width:auto;height:36px" data-act-change="libAdd"[\s\S]*?<\/select>/, '');
      h = h.replace('<button class="btn small dashed" data-act="lineAdd">+ Add line</button>', `<button class="btn small dashed" data-act="lineAdd">+ Add line</button><button class="btn small dashed" data-act="plToWorkings">+ From price list</button>`);
      return h;
    };
  }

  /* Pricing page: Steel (per machine) | Price list | Labour */
  L.view = () => {
    const c = L.cfg(); const ms = L.machines();
    return `<section class="card"><h3>Your throughput and labour cost</h3><p class="hint">From each machine on the Steel tab: what it makes, the people running it and their cost. Set the hours each person works per week on the machine's Labour section.</p>
      ${ms.length ? `<table class="wtable"><thead><tr><th>Machine</th><th class="r">Makes</th><th class="r">People</th><th class="r">Hours each</th><th class="r">LM per person-hour</th><th class="r">Labour cost per hour</th></tr></thead><tbody>${ms.map(m => `<tr><td><b>${e(m.name)}</b></td><td class="r">${App.num(m.output).toLocaleString('en-NZ')} LM / ${e(m.period || 'week')}</td><td class="r">${e(m.operators || 0)}</td><td class="r">${App.round(L.hours(m), 0)} / ${e(m.period || 'week')}</td><td class="r"><b>${App.round(L.lmPerHour(m), 1)}</b></td><td class="r"><b>${money(L.rate(m))}</b></td></tr>`).join('')}</tbody></table>
        <p class="hint">Example: ${App.num(ms[0].output) ? `a 1,500 LM job on ${e(ms[0].name)} is about ${App.round(1500 / (L.lmPerHour(ms[0]) || 50), 0)} person-hours, roughly ${App.round(1500 / (L.lmPerHour(ms[0]) || 50) / (App.num(ms[0].operators) || 2) / (App.num(c.hoursDay) || 8), 1)} days with ${e(ms[0].operators || 2)} people.` : 'add each machine\'s output to see this.'}</p>` : '<p class="hint">Add a machine on the Steel tab first.</p>'}</section>
      <section class="card"><h3>What makes a job harder</h3><p class="hint">Tick these on a job's My workings. Each adds a percentage of the normal time, or a fixed number of hours.</p>
        <div class="list-ed">${c.factors.map((f, i) => `<div class="row lab-row"><input data-bind="labour.factors.${i}.label" value="${e(f.label)}" aria-label="What makes it harder"><input class="num" data-bind="labour.factors.${i}.pct" data-type="num" value="${e(f.pct ?? '')}" placeholder="%" aria-label="Extra %"><input class="num" data-bind="labour.factors.${i}.hours" data-type="num" value="${e(f.hours ?? '')}" placeholder="hours" aria-label="Extra hours"><button class="icon-btn" data-act="rowDel" data-path="labour.factors" data-i="${i}" aria-label="Remove">✕</button></div>`).join('')}
        <button class="btn small ghost" data-act="rowAdd" data-path="labour.factors" data-tpl='{"id":"","label":"","pct":10}'>+ Add one</button></div></section>
      <section class="card"><h3>How the time splits across tasks</h3><p class="hint">Used to compare allowed against actual hours for each task in back-costing. Should add up to 100%.</p>
        <div class="list-ed">${c.tasks.map((t, i) => `<div class="row lab-row"><input data-bind="labour.tasks.${i}.label" value="${e(t.label)}" aria-label="Task"><input class="num" data-bind="labour.tasks.${i}.pct" data-type="num" value="${e(t.pct)}" aria-label="Share %"><span class="hint">%</span><button class="icon-btn" data-act="rowDel" data-path="labour.tasks" data-i="${i}" aria-label="Remove">✕</button></div>`).join('')}
        <button class="btn small ghost" data-act="rowAdd" data-path="labour.tasks" data-tpl='{"id":"","label":"","pct":0}'>+ Add a task</button><p class="hint">Adds up to ${App.round(c.tasks.reduce((t, x) => t + App.num(x.pct), 0), 1)}%.</p></div></section>
      <section class="card"><h3>Other settings</h3><div class="grid3">${App.field('Hours in a working day', `<input data-bind="labour.hoursDay" data-type="num" value="${e(c.hoursDay)}">`)}${App.field('Default margin for price list items (%)', `<input data-bind="labour.defMargin" data-type="num" value="${e(c.defMargin ?? 30)}">`)}</div></section>`;
  };
  if (App.views.pricing) {
    const origP = App.views.pricing; const mount = origP.mount;
    App.views.pricing = (...a) => {
      L.cfg(); PL.items(); App.cur = S(); const v = App.state.prView || 'steel';
      const seg = `<div class="seg pr-views" style="margin:0 0 16px">${[['steel', 'Steel (per machine)'], ['list', 'Price list'], ['labour', 'Labour']].map(([k, l]) => `<label><input type="radio" name="prv" value="${k}" data-act-change="prView" ${v === k ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
      if (v === 'steel') { const h = origP(...a); const i = h.indexOf('</div></div>'); return i > 0 ? h.slice(0, i + 12) + seg + h.slice(i + 12) : seg + h; }
      const head = `<div class="page-head"><div><p class="sub" style="margin:0 0 6px">${v === 'list' ? 'Things you buy in and sell on' : 'How long jobs take, and what that costs'}</p><h1>Pricing</h1></div></div>`;
      return head + seg + (v === 'list' ? PL.view() : L.view());
    };
    App.views.pricing.mount = (...a) => { if ((App.state.prView || 'steel') === 'steel' && mount) mount(...a); };
  }
  A.prView = el => { App.state.prView = el.value; App.refresh(); };

  /* =================== BACK-COSTING (CHE jobs) =================== */
  const BC = App.BackCost = {};
  BC.get = est => { const b = est.job.backcost = est.job.backcost || { lines: [] }; b.lines = b.lines || []; b.hours = b.hours || []; return b; };
  /* steel split into material, overheads and labour, from Pricing's breakdown per metre */
  BC.steelParts = est => {
    const w = est.workings || {}; let lm = 0, mat = 0, oh = 0, lab = 0, total = 0;
    (w.steel || []).forEach(r => { const q = App.num(r.lm); if (!q) return; const p = P() && P().get(`${r.size}|${r.gauge}`); const rate = App.num(r.rate); lm += q; total += q * rate;
      if (p && p.cost) { const k = rate / p.cost; mat += q * p.steel * k; oh += q * p.oh * k; lab += q * p.lab * k; } else mat += q * rate; });
    return { lm, mat, oh, lab, total, matPer: lm ? mat / lm : 0, ohPer: lm ? oh / lm : 0 };
  };
  BC.calc = est => {
    const b = BC.get(est); const c = L.cfg(); const k = L.calc(est); const sp = BC.steelParts(est);
    const vars = st.live().filter(v => v.parentId === est.id && v.status === 'accepted').reduce((t, v) => t + st.totals(v).sub, 0);
    const sold = st.totals(est).sub + vars;
    const actLM = b.actualLM === '' || b.actualLM == null ? (est.workings && est.workings.framecad && est.workings.framecad.totalLM) || sp.lm : App.num(b.actualLM);
    const tasks = c.tasks.map(t => { const allowed = k.allowed * App.num(t.pct) / 100; const actual = b.hours.filter(h => h.task === (t.id || t.label)).reduce((s2, h) => s2 + App.num(h.people || 1) * App.num(h.hours), 0); return { id: t.id || t.label, label: t.label, allowed, actual }; });
    const loggedOther = b.hours.filter(h => !tasks.some(t => t.id === h.task)).reduce((s2, h) => s2 + App.num(h.people || 1) * App.num(h.hours), 0);
    if (loggedOther) tasks.push({ id: 'other', label: 'Other', allowed: 0, actual: loggedOther });
    const actualHrs = tasks.reduce((t, x) => t + x.actual, 0); const hasHours = b.hours.length > 0;
    const rate = k.rate || L.shopRate();
    const other = b.lines.map(l => ({ desc: l.desc, est: App.num(l.est), actual: l.actual === '' || l.actual == null ? App.num(l.est) : App.num(l.actual), set: !(l.actual === '' || l.actual == null) }));
    const otherEst = other.reduce((t, l) => t + l.est, 0), otherAct = other.reduce((t, l) => t + l.actual, 0);
    const est$ = { steel: sp.mat, oh: sp.oh, labour: k.allowed * rate, other: otherEst };
    const act$ = { steel: actLM * sp.matPer, oh: actLM * sp.ohPer, labour: (hasHours ? actualHrs : k.allowed) * rate, other: otherAct };
    const estCost = est$.steel + est$.oh + est$.labour + est$.other, actual = act$.steel + act$.oh + act$.labour + act$.other;
    return { b, k, sp, sold, vars, actLM, tasks, actualHrs, hasHours, rate, other, est$, act$, estCost, actual, profit: sold - actual, margin: sold ? (sold - actual) / sold : 0, estMargin: sold ? (sold - estCost) / sold : 0, perHour: hasHours && actualHrs ? (sold - act$.steel - act$.oh - act$.other) / actualHrs : 0 };
  };
  /* the dashboard and tracker use these totals */
  if (App.Jobs) App.Jobs.backTotals = est => { const r = BC.calc(est); return { estCost: r.estCost, actual: r.actual, sold: r.sold, profit: r.profit, margin: r.margin, vars: r.vars }; };
  BC.avgPerHour = () => { const done = st.live().filter(x => x.job && x.job.backcost && x.job.backcost.done && (x.job.backcost.hours || []).length); const v = done.map(x => BC.calc(x).perHour).filter(Boolean); return v.length ? v.reduce((t, x) => t + x, 0) / v.length : 0; };
  BC.start = est => {
    const b = BC.get(est); if (b.started) return b; const w = est.workings || {};
    b.lines = (w.lines || []).filter(l => l.bucket !== 'option' && l.auto !== 'labour' && l.kind !== 'labour').map(l => ({ desc: `${l.desc || 'Item'}${l.qty && App.num(l.qty) !== 1 ? ` (${l.qty} ${l.unit || ''})`.replace(/ \)/, ')') : ''}`, est: App.round(st.lineCost(l), 2), actual: '' }));
    b.started = true; return b;
  };
  BC.insights = r => {
    const out = [];
    if (r.hasHours) { const d = r.actualHrs - r.k.allowed; const worst = r.tasks.filter(t => t.allowed).sort((a, b) => (b.actual - b.allowed) - (a.actual - a.allowed))[0];
      out.push(Math.abs(d) < 0.5 ? 'Labour came in right on the time allowed.' : `<b>Labour ran ${hrs(Math.abs(d))} ${d > 0 ? 'over' : 'under'}</b> (${App.round(Math.abs(d) / (r.k.allowed || 1) * 100, 0)}%)${d > 0 && worst && worst.actual > worst.allowed ? `, mostly ${worst.label.toLowerCase()} (+${hrs(worst.actual - worst.allowed)})` : ''}. That ${d > 0 ? 'cost' : 'saved'} ${money(Math.abs(d) * r.rate)}.`);
    } else out.push('No hours logged yet, so labour is counted at the time allowed. Log hours to see the real labour cost.');
    const dl = r.actLM - r.sp.lm; if (r.sp.lm && Math.abs(dl) > 1) out.push(`You made <b>${App.round(Math.abs(dl), 0)} LM ${dl > 0 ? 'more' : 'less'}</b> than estimated (${App.round(Math.abs(dl) / r.sp.lm * 100, 1)}%), ${dl > 0 ? 'costing' : 'saving'} ${money(Math.abs(dl) * (r.sp.matPer + r.sp.ohPer))} in steel and overheads.`);
    r.other.filter(l => l.set && Math.abs(l.actual - l.est) >= 1).sort((a, b) => Math.abs(b.actual - b.est) - Math.abs(a.actual - a.est)).slice(0, 2).forEach(l => out.push(`${e(l.desc)} came in ${money(Math.abs(l.actual - l.est))} ${l.actual > l.est ? 'over' : 'under'}.`));
    if (r.perHour) { const avg = BC.avgPerHour(); out.push(`You earned <b>${money(r.perHour)} per labour hour</b> on this job${avg ? ` (your average is ${money(avg)})` : ''}.`); }
    if (r.vars) out.push(`Variations added ${money(r.vars)}.`);
    out.push(`Margin <b>${App.pct(r.margin)}</b> against ${App.pct(r.estMargin)} estimated.`);
    return out;
  };
  BC.view = est => {
    const b = BC.start(est); const r = BC.calc(est); const k = r.k;
    const strip = [['Sold for', money(r.sold), r.vars ? `Estimate ${money(r.sold - r.vars)} + variations ${money(r.vars)}` : 'Excl GST'], ['Total cost', money(r.actual), `Estimated ${money(r.estCost)}`], ['Hours', r.hasHours ? hrs(r.actualHrs) : '-', `Allowed ${hrs(k.allowed)}${r.hasHours ? `, ${hrs(Math.abs(r.actualHrs - k.allowed))} ${r.actualHrs > k.allowed ? 'over' : 'under'}` : ''}`], ['Profit', money(r.profit), `${App.pct(r.margin)} margin (estimated ${App.pct(r.estMargin)})`]];
    const mx = Math.max(1, ...r.tasks.map(t => Math.max(t.allowed, t.actual)));
    const dif = (a, b2) => { const d = a - b2; return Math.abs(d) < 0.5 ? '<span class="hint">-</span>' : `<span class="${d > 0 ? 'neg' : 'pos'}">${d > 0 ? '+' : '−'}${money(Math.abs(d))}</span>`; };
    const wf = [['Sold', r.sold, 'sold'], ['Steel', -r.act$.steel], ['Overheads', -r.act$.oh], ['Labour', -r.act$.labour], ['Other costs', -r.act$.other], ['Profit', r.profit, 'profit']];
    let run = 0; const scale = 220 / Math.max(1, r.sold);
    const bars = wf.map(([l, v, kind]) => { let top, h; if (kind === 'sold') { h = v * scale; top = 0; run = v; } else if (kind === 'profit') { h = Math.max(0, v) * scale; top = (r.sold - Math.max(0, v)) * scale; } else { h = -v * scale; top = (r.sold - run) * scale; run += v; } return `<div class="bwf"><span class="bwv">${kind ? money(v) : '−' + money(-v)}</span><span class="bwc"><i class="bw-${kind || 'cost'}" style="height:${Math.max(2, h)}px;margin-top:${Math.max(0, top)}px"></i></span><span class="bwl">${l}</span></div>`; }).join('');
    const taskOpts = L.cfg().tasks.map(t => App.opt(t.id || t.label, t.label, '')).join('');
    return `<div class="bc">
      <div class="bc-strip">${strip.map(([a, v, s2], i) => `<div class="${i === 3 ? 'dark' : ''} ${i === 3 && r.profit < 0 ? 'bad' : ''}"><span>${a}</span><b>${v}</b><em>${s2}</em></div>`).join('')}</div>
      <div class="bc-cols"><div class="bc-main">
        <section class="card"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h3 style="margin:0">Labour: allowed against actual</h3><span class="hint">Allowed ${hrs(k.allowed)} from My workings${k.extra ? ` (normal ${hrs(k.base)} + ${hrs(k.extra)} for ${k.on.map(f => f.label.split(' (')[0].toLowerCase()).join(', ') || 'adjustments'})` : ''}, at ${money(r.rate)}/h</span></div>
          ${(est.workings.labour || {}).note ? `<p class="hint">Why: ${e(est.workings.labour.note)}</p>` : ''}
          <div class="bc-legend"><span><i class="a"></i>Allowed</span><span><i class="u"></i>Actual, under</span><span><i class="o"></i>Actual, over</span></div>
          ${r.tasks.map(t => `<div class="bc-bar"><b>${e(t.label)}</b><span class="track"><i class="a" style="width:${t.allowed / mx * 100}%"></i><i class="${t.actual > t.allowed ? 'o' : 'u'}" style="width:${t.actual / mx * 100}%"></i></span><span>${hrs(t.allowed)} → <b>${r.hasHours ? hrs(t.actual) : '-'}</b></span></div>`).join('')}
          <div class="table-scroll"><table class="wtable"><thead><tr><th>Task</th><th class="r">Allowed</th><th class="r">Actual</th><th class="r">Allowed cost</th><th class="r">Actual cost</th><th class="r">Difference</th></tr></thead><tbody>${r.tasks.map(t => `<tr><td><b>${e(t.label)}</b></td><td class="r">${hrs(t.allowed)}</td><td class="r">${r.hasHours ? hrs(t.actual) : '-'}</td><td class="r">${money(t.allowed * r.rate)}</td><td class="r">${r.hasHours ? money(t.actual * r.rate) : '-'}</td><td class="r">${r.hasHours ? dif(t.actual * r.rate, t.allowed * r.rate) : ''}</td></tr>`).join('')}
            <tr class="tot"><td>Total</td><td class="r">${hrs(k.allowed)}</td><td class="r">${r.hasHours ? hrs(r.actualHrs) : '-'}</td><td class="r">${money(k.allowed * r.rate)}</td><td class="r">${r.hasHours ? money(r.actualHrs * r.rate) : '-'}</td><td class="r">${r.hasHours ? dif(r.actualHrs * r.rate, k.allowed * r.rate) : ''}</td></tr></tbody></table></div>
          <h4 style="margin:14px 0 6px">Hours logged</h4>
          ${b.hours.length ? `<div class="table-scroll"><table class="wtable"><thead><tr><th>Date</th><th>Task</th><th class="r">People</th><th class="r">Hours each</th><th class="r">Person-hours</th><th>Note</th><th></th></tr></thead><tbody>${b.hours.map((h, i) => `<tr><td>${App.fmtShort(h.date)}</td><td>${e((L.cfg().tasks.find(t => (t.id || t.label) === h.task) || { label: h.task }).label)}</td><td class="r">${e(h.people || 1)}</td><td class="r">${e(h.hours)}</td><td class="r"><b>${App.round(App.num(h.people || 1) * App.num(h.hours), 1)}</b></td><td class="hint">${e(h.note || '')}</td><td><button class="icon-btn" data-act="bcHourDel" data-i="${i}" aria-label="Remove">✕</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">No hours logged yet.</p>'}
          <div class="bc-log"><input type="date" id="bh-date" value="${App.today()}" aria-label="Date"><select id="bh-task" aria-label="Task">${taskOpts}</select><input id="bh-people" inputmode="numeric" value="2" aria-label="People"><input id="bh-hours" inputmode="decimal" placeholder="Hours each" aria-label="Hours each"><input id="bh-note" placeholder="Note (optional)" aria-label="Note"><button class="btn primary" data-act="bcHourAdd">+ Log hours</button></div></section>
        <section class="card"><h3>Steel</h3><div class="table-scroll"><table class="wtable"><thead><tr><th></th><th class="r">Estimated</th><th class="r">Actual</th><th class="r">Difference</th></tr></thead><tbody>
          <tr><td><b>Metres made</b></td><td class="r">${App.round(r.sp.lm, 0).toLocaleString('en-NZ')} LM</td><td class="r"><input class="num" style="max-width:110px" data-act-change="bcLM" value="${e(b.actualLM ?? '')}" placeholder="${App.round(r.actLM, 0)}" aria-label="Actual metres"></td><td class="r">${r.sp.lm ? `${r.actLM - r.sp.lm >= 0 ? '+' : '−'}${App.round(Math.abs(r.actLM - r.sp.lm), 0)} LM` : ''}</td></tr>
          ${BC.coilsHtml(est)}
          <tr><td><b>Steel</b></td><td class="r">${money(r.est$.steel)}</td><td class="r">${money(r.act$.steel)}</td><td class="r">${dif(r.act$.steel, r.est$.steel)}</td></tr>
          <tr><td><b>Overheads</b></td><td class="r">${money(r.est$.oh)}</td><td class="r">${money(r.act$.oh)}</td><td class="r">${dif(r.act$.oh, r.est$.oh)}</td></tr></tbody></table></div>
          <p class="hint">Actual metres default to the FRAMECAD total if you uploaded it, otherwise the estimate. Steel and overheads per metre come from Pricing.</p></section>
        <section class="card"><h3>Materials, delivery and other costs</h3><div class="table-scroll"><table class="wtable"><thead><tr><th>Item</th><th class="r">Estimated</th><th class="r">Actual</th><th class="r">Difference</th><th></th></tr></thead><tbody>
          ${b.lines.map((l, i) => { const d = (l.actual === '' || l.actual == null) ? null : App.num(l.actual) - App.num(l.est); return `<tr><td><input data-bind="job.backcost.lines.${i}.desc" value="${e(l.desc)}" aria-label="Item"></td><td><input class="num" data-bind="job.backcost.lines.${i}.est" data-type="num" value="${e(l.est)}" data-rerender-blur="1" aria-label="Estimated"></td><td><input class="num" data-bind="job.backcost.lines.${i}.actual" data-type="num" value="${e(l.actual ?? '')}" placeholder="Actual" data-rerender-blur="1" aria-label="Actual"></td><td class="r">${d == null ? '' : `<span class="${d > 0 ? 'neg' : d < 0 ? 'pos' : ''}">${d > 0 ? '+' : d < 0 ? '−' : ''}${money(Math.abs(d))}</span>`}</td><td><button class="icon-btn" data-act="backDel" data-i="${i}" aria-label="Remove">✕</button></td></tr>`; }).join('')}
          </tbody></table></div><button class="btn small ghost" data-act="backAdd">+ Add a cost</button><p class="hint">Blank actual costs count at the estimated cost.</p></section>
      </div><aside class="bc-side">
        <section class="card"><h3>Where the money went</h3><div class="bc-wf">${bars}</div><div class="bc-ins">${BC.insights(r).map(x => `<p>${x}</p>`).join('')}</div></section>
        <section class="card"><label class="check"><input type="checkbox" data-bind="job.backcost.done" data-rerender="1" ${b.done ? 'checked' : ''}> Back-costing finished (shows on the dashboard)</label><button class="btn" data-act="bcPdf" style="margin-top:10px">Download PDF</button></section>
      </aside></div></div>`;
  };
  BC.coilsHtml = est => { const C = App.Coil; if (!C || !C.S || !C.S.coils) return ''; const num = st.displayNumber(est); const used = C.S.coils.filter(c => (c.jobs || []).some(j => String(j).includes(est.number))); if (!used.length) return ''; return `<tr><td><b>Coils used</b></td><td class="r hint">-</td><td class="r">${used.length} coil${used.length === 1 ? '' : 's'}, ${App.round(used.reduce((t, c) => t + App.num(c.weight), 0), 0).toLocaleString('en-NZ')} kg</td><td class="r hint">from the coil register</td></tr>`; };
  if (App.Jobs) App.Jobs.backTabMain = est => BC.view(est);
  A.bcHourAdd = () => { const est = App.cur; const b = BC.get(est); const g = id => document.getElementById(id).value.trim(); const hours = App.num(g('bh-hours')); if (!hours) return App.toast('Add the hours', 'err'); b.hours.push({ id: App.uid(), date: g('bh-date') || App.today(), task: g('bh-task'), people: App.num(g('bh-people')) || 1, hours, note: g('bh-note'), by: st.me().name }); st.touch(est); st.save(); App.refresh(); };
  A.bcHourDel = el => { const est = App.cur; const b = BC.get(est); const gone = b.hours.splice(+el.dataset.i, 1)[0]; st.touch(est); st.save(); App.refresh(); App.undo('Hours removed', () => { b.hours.splice(+el.dataset.i, 0, gone); st.touch(est); }); };
  A.bcLM = el => { const est = App.cur; const b = BC.get(est); b.actualLM = el.value.trim() === '' ? '' : App.num(el.value); st.touch(est); st.save(); App.refresh(); };
  A.bcPdf = () => {
    const est = App.cur; const r = BC.calc(est); const R = App.Reports, D = App.Docs;
    const flow = [D.blk(`<div class="stats" style="grid-template-columns:repeat(4,minmax(0,1fr))">${[['Sold for', money(r.sold)], ['Total cost', money(r.actual)], ['Hours', r.hasHours ? hrs(r.actualHrs) : '-'], ['Profit', `${money(r.profit)} (${App.pct(r.margin)})`]].map(([l, v]) => `<div class="stat"><p class="l">${l}</p><p class="v">${v}</p></div>`).join('')}</div>`),
      D.blk(`${D.h2('Labour')}<table class="dt"><thead><tr><th>Task</th><th class="r">Allowed</th><th class="r">Actual</th><th class="r">Allowed cost</th><th class="r">Actual cost</th></tr></thead><tbody data-items>${r.tasks.map(t => `<tr><td>${e(t.label)}</td><td class="r">${hrs(t.allowed)}</td><td class="r">${r.hasHours ? hrs(t.actual) : '-'}</td><td class="r">${money(t.allowed * r.rate)}</td><td class="r">${r.hasHours ? money(t.actual * r.rate) : '-'}</td></tr>`).join('')}</tbody></table>`),
      D.blk(`${D.h2('Costs')}<table class="dt"><thead><tr><th>Cost</th><th class="r">Estimated</th><th class="r">Actual</th></tr></thead><tbody data-items>${[['Steel', r.est$.steel, r.act$.steel], ['Overheads', r.est$.oh, r.act$.oh], ['Labour', r.est$.labour, r.act$.labour]].concat(r.other.map(l => [l.desc, l.est, l.actual])).map(([l, a, b2]) => `<tr><td>${e(l)}</td><td class="r">${money(a)}</td><td class="r">${money(b2)}</td></tr>`).join('')}</tbody></table>`),
      D.blk(`${D.h2('Summary')}<div class="paras">${BC.insights(r).map(x => `<p>${x}</p>`).join('')}</div>`)];
    R.show(`${st.displayNumber(est)} back-costing`, R.spec('Back-costing', st.displayNumber(est), [['Client', est.client.company || est.client.name]], flow), `${st.displayNumber(est)} back-costing`);
  };
})();
