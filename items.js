/* Itemised estimates: for anything that isn't a building (blank lengths, screws, drawings…).
   One line-item editor shared by CH Engineering estimates (CHE numbers) and CH Industries (CHIB numbers in Battens). */
(() => {
  const e = App.esc, A = App.actions, st = App.store, S = () => st.s();
  const I = App.Items = {};
  I.UNITS = ['each', 'LM', 'm', 'm²', 'box', 'pack', 'length', 'sheet', 'hour', 'day', 'job', 'lot'];
  I.lineTotal = l => App.round(App.num(l.qty) * App.num(l.rate), 2);
  I.subtotal = items => App.round((items || []).filter(l => l.kind !== 'head').reduce((t, l) => t + I.lineTotal(l), 0), 2);
  /* which record is being edited: an estimate (CH Engineering) or a batten estimate (CH Industries) */
  I.target = () => { const r = App.route(); return r.name === 'battens' ? App.state.batCur : App.cur; };
  I.after = x => {
    if (!x) return; x.items = x.items || [];
    if (x.number && st.data.estimates.includes(x)) { x.price = I.subtotal(x.items); st.touch(x); st.save(); }
    else { if (App.Battens) App.Battens.save(x); }
  };

  /* ---------- the editor ---------- */
  I.editor = (x, locked) => {
    const items = x.items = x.items || [];
    const row = (l, i) => l.kind === 'head'
      ? `<tr class="it-head"><td colspan="5"><input data-act-change="itSet" data-i="${i}" data-f="desc" value="${e(l.desc || '')}" placeholder="Heading, e.g. Materials" aria-label="Heading"></td><td class="r nowrap">${mv(i)}<button class="icon-btn" data-act="itDel" data-i="${i}" aria-label="Remove heading">✕</button></td></tr>`
      : `<tr><td><input data-act-change="itSet" data-i="${i}" data-f="desc" value="${e(l.desc || '')}" placeholder="What it is" aria-label="Description"></td>
        <td><input class="r" data-act-change="itSet" data-i="${i}" data-f="qty" value="${e(l.qty ?? '')}" inputmode="decimal" aria-label="Qty"></td>
        <td><input data-act-change="itSet" data-i="${i}" data-f="unit" value="${e(l.unit || 'each')}" list="it-units" aria-label="Unit"></td>
        <td><input class="r" data-act-change="itSet" data-i="${i}" data-f="rate" value="${e(l.rate ?? '')}" inputmode="decimal" aria-label="Rate excl GST"></td>
        <td class="r it-tot">${App.money(I.lineTotal(l))}</td><td class="r nowrap">${mv(i)}<button class="icon-btn" data-act="itDel" data-i="${i}" aria-label="Remove line">✕</button></td></tr>`;
    const mv = i => `<button class="icon-btn" data-act="itMove" data-i="${i}" data-d="-1" aria-label="Move up">↑</button>`;
    return `<fieldset class="it-edit" ${locked ? 'disabled' : ''}><datalist id="it-units">${I.UNITS.map(u => `<option value="${u}">`).join('')}</datalist>
      <div class="table-scroll"><table class="it-table"><thead><tr><th>Description</th><th class="r">Qty</th><th>Unit</th><th class="r">Rate excl GST</th><th class="r">Total</th><th></th></tr></thead>
      <tbody>${items.length ? items.map(row).join('') : '<tr><td colspan="6" class="hint" style="padding:14px 8px">No lines yet. Add one below.</td></tr>'}</tbody></table></div>
      <div class="row-btns"><button class="btn small" data-act="itAdd">+ Add a line</button><button class="btn small ghost" data-act="itAdd" data-k="head">+ Add a heading</button>${App.Pricing && Object.keys(App.Pricing.list()).length ? '<button class="btn small ghost" data-act="itPricing">+ Steel from Pricing</button>' : ''}${App.PriceList ? '<button class="btn small ghost" data-act="plToItems">+ From price list</button>' : ''}</div>
      <p class="it-sum">Subtotal excl GST <b>${App.money(I.subtotal(items))}</b></p></fieldset>`;
  };
  A.itSet = el => { const x = I.target(); const l = x.items[+el.dataset.i]; const f = el.dataset.f; l[f] = ['qty', 'rate'].includes(f) ? (el.value.trim() === '' ? '' : App.num(el.value)) : el.value; I.after(x); App.refresh(); };
  A.itAdd = el => { const x = I.target(); x.items = x.items || []; x.items.push(el.dataset.k === 'head' ? { kind: 'head', desc: '' } : { desc: '', qty: 1, unit: 'each', rate: '' }); I.after(x); App.refresh(); setTimeout(() => { const all = document.querySelectorAll('.it-table input[data-f="desc"]'); if (all.length) all[all.length - 1].focus(); }, 60); };
  A.itDel = el => { const x = I.target(); const gone = x.items.splice(+el.dataset.i, 1)[0]; I.after(x); App.refresh(); App.undo('Line removed', () => { x.items.splice(+el.dataset.i, 0, gone); I.after(x); }); };
  A.itMove = el => { const x = I.target(); const i = +el.dataset.i; if (i < 1) return; [x.items[i - 1], x.items[i]] = [x.items[i], x.items[i - 1]]; I.after(x); App.refresh(); };
  /* pick a steel product from Pricing at its current price per metre */
  A.itPricing = () => {
    const x = I.target(); const list = Object.values(App.Pricing.list());
    const m = App.modal('Add from Pricing', `<p class="hint" style="margin-top:0">Your current sell price per metre, from the Pricing page.</p><div class="it-pick">${list.map(p => { const [sec, g] = p.key.split('|'); return `<button class="btn" data-k="${e(p.key)}"><b>${e(sec.replace('x', ' × '))}, ${e(g)} BMT</b><span>${App.money(p.sell)} per LM</span></button>`; }).join('')}</div>`, {});
    m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const p = App.Pricing.get(b.dataset.k); const [sec, g] = p.key.split('|'); x.items.push({ desc: `${sec.replace('x', ' × ')} ${g} BMT steel section`, qty: 1, unit: 'LM', rate: App.round(p.sell, 2) }); I.after(x); App.closeModal(); App.refresh(); });
  };

  /* ---------- on the PDF ---------- */
  I.table = items => `<table class="it-pdf"><thead><tr><th>Description</th><th class="r">Qty</th><th>Unit</th><th class="r">Rate</th><th class="r">Total</th></tr></thead><tbody data-items>${(items || []).filter(l => l.kind === 'head' ? l.desc : (l.desc || App.num(l.qty) || App.num(l.rate))).map(l => l.kind === 'head'
    ? `<tr class="h"><td colspan="5">${e(l.desc)}</td></tr>`
    : `<tr><td>${e(l.desc || '')}</td><td class="r">${e(l.qty ?? '')}</td><td>${e(l.unit || '')}</td><td class="r">${l.rate === '' || l.rate == null ? '' : App.money(l.rate)}</td><td class="r"><b>${App.money(I.lineTotal(l))}</b></td></tr>`).join('')}</tbody></table>`;
})();

/* ---------- CH Engineering itemised estimates (type 'items') ---------- */
(() => {
  const e = App.esc, A = App.actions, st = App.store, S = () => st.s(); const I = App.Items;
  I.estDetails = (est, locked) => {
    const s = S(); const users = s.users.map(u => u.name); const t = st.totals(est);
    const inp = (p, v, x = '') => `<input data-bind="${p}" value="${e(v ?? '')}" ${x}>`;
    const main = `<fieldset ${locked ? 'disabled' : ''}>
      <section class="card"><div class="row" style="justify-content:space-between;flex-wrap:wrap"><h3 style="margin:0">Client</h3></div>
        ${App.Clients ? App.Clients.pickerHtml(est) : ''}
        <div class="grid2">${App.field('Name', `<input data-bind="client.name" list="cust-list" value="${e(est.client.name)}" data-act-change="pickCustomer" autocomplete="off">`)}${App.field('Company', inp('client.company', est.client.company))}
        ${App.field('Email', inp('client.email', est.client.email, 'type="email"'))}${App.field('Phone', inp('client.phone', est.client.phone, 'type="tel"'))}</div>
        <datalist id="cust-list">${st.data.customers.filter(c => !c.deleted).map(c => `<option value="${e(c.name)}">${e([c.company, c.email].filter(Boolean).join(', '))}</option>`).join('')}</datalist></section>
      <section class="card"><h3>What it's for</h3><div class="grid2">${App.field('Heading', inp('heading', est.heading, 'placeholder="e.g. Blank studs, screws and drawings"'))}${App.field('Site (optional)', inp('siteAddress', est.siteAddress, 'placeholder="e.g. Collect from our yard"'))}
        ${App.field('Prepared by', `<select data-bind="preparedBy">${App.opts(users, est.preparedBy)}</select>`)}${App.field('Estimate date', `<input type="date" data-bind="date" value="${e(est.date)}" data-rerender="1">`)}${App.field('Valid until', `<input type="date" data-bind="expiry" value="${e(est.expiry)}">`)}</div></section>
    </fieldset>
    <section class="card"><h3>Items</h3>${I.editor(est, locked)}</section>
    <fieldset ${locked ? 'disabled' : ''}><section class="card"><h3>Notes on the estimate</h3><textarea data-bind="notes" rows="3">${e(est.notes || '')}</textarea>
      <div class="row" style="flex-wrap:wrap;gap:18px;margin-top:10px"><label class="check"><input type="checkbox" data-bind="toProduction" data-rerender="1" ${est.toProduction !== false ? 'checked' : ''}> Goes to Production when accepted</label><label class="check"><input type="checkbox" data-bind="depositOn" data-rerender="1" ${est.depositOn ? 'checked' : ''}> Deposit required (${s.estimate.depositPct}%)</label></div>
      <p class="hint">Untick Production for things that don't need making, like a box of screws or drawings.</p></section></fieldset>`;
    const side = `<section class="price-panel"><p class="lbl">Total excl GST</p><p class="big">${App.money(t.sub)}</p>${est.depositOn ? `<p class="dep">${s.estimate.depositPct}% deposit ${App.money(t.deposit)}</p>` : ''}
      <p class="gst-lines">GST ${App.money(t.gst)}, total incl GST ${App.money(t.incl)}</p>
      <fieldset ${locked ? 'disabled' : ''}><label class="check"><input type="checkbox" data-bind="gst" data-rerender="1" ${est.gst !== false ? 'checked' : ''}> Show GST and total incl GST</label><label class="check"><input type="checkbox" data-bind="showAcceptance" ${est.showAcceptance ? 'checked' : ''}> Signature lines</label></fieldset>
      <p class="hint" style="margin:8px 0 0">The price is the total of the lines.</p></section>`;
    return `<div class="ed-cols"><div class="ed-main">${main}</div><aside class="ed-side">${side}</aside></div>`;
  };
  /* the PDF: same family as your other estimates, with an items table */
  I.estSpec = est => {
    const D = App.Docs, s = S(); const num = st.displayNumber(est); const who = est.client.company || est.client.name; const t = st.totals(est);
    const card = (l, v) => `<div class="card"><p class="l">${e(l)}</p><p class="v">${e(v || '')}</p></div>`;
    const flow = [D.blk(`<div class="cards3">${card('Client', who)}${card('Job', est.heading)}${card('Site', est.siteAddress)}</div>`), D.blk(`${D.h2('Items')}${I.table(est.items)}`)];
    if (est.notes) flow.push(D.blk(`<div class="note"><p class="t">Notes</p><p>${App.textToHtml(est.notes)}</p></div>`));
    const gst = est.gst !== false;
    const price = `<div class="price"><p class="lbl">Total excl GST</p><p class="big">${App.money(t.sub)}</p>${gst ? `<div class="gstl first"><span>GST 15%</span><b>${App.money(t.gst)}</b></div><div class="gstl"><span>Total incl GST</span><b>${App.money(t.incl)}</b></div>` : ''}${est.depositOn ? `<p class="dep">A ${s.estimate.depositPct}% deposit (${App.money(t.deposit)} + GST) is required before we start.</p>` : ''}</div>`;
    const sign = est.showAcceptance ? `<div class="fsigs" style="margin-top:12px"><div><span>Accepted by (signature)</span></div><div><span>Date</span></div></div>` : '';
    const bottom = `<div class="bottom"><div class="left"><p class="nl">${e(s.estimate.notListed)}</p>${sign}</div>${price}</div>`;
    const tcs = s.tcs.filter(Boolean);
    const after = tcs.length ? [`<section class="blk tcs"><h1 class="h1" data-title="Terms and conditions">Terms and conditions</h1><ol data-items>${tcs.map(x => { const m = x.match(/^([^:]{2,40}):\s*(.*)$/); return `<li>${m ? `<b>${e(m[1])}.</b> ${e(m[2])}` : e(x)}</li>`; }).join('')}</ol></section>`] : [];
    return { itemised: true, head: D.fullHead('Estimate', num, [['Date', App.fmtLong(est.date)], ['Valid until', App.fmtLong(est.expiry)], ['Prepared by', est.preparedBy]]), run: D.runHead(num, [est.heading, who].filter(Boolean).join(', ')), foot: D.footFull(true, true), flow, bottom, after, number: num };
  };
})();
