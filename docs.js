/* Printable documents, laid out as real A4 pages.
   Every page gets the same header (full on page 1, running after), footer and one watermark.
   Long lists split across pages and carry on under a running header. */
App.Docs = {
  e: App.esc,
  imgCache: {},
  W: 794, H: 1123,

  async ensureImage(est) {
    if (est.design && App.FP) { try { await App.FP.ensure(est); } catch (er) { /* fine */ } }
    if (!est.image) return null;
    const key = est.image.driveId || est.id;
    if (this.imgCache[key]) return this.imgCache[key];
    if (est.image.data) return (this.imgCache[key] = est.image.data);
    if (est.image.driveId && App.store.mode === 'drive') {
      try { const b = await App.G.getBlob(est.image.driveId); this.imgCache[key] = await App.readFile(b); return this.imgCache[key]; } catch (e) { return null; }
    }
    return null;
  },
  imgUrl(est) { if (!est.image) return null; return est.image.data || this.imgCache[est.image.driveId] || null; },

  /* ---------- building blocks ---------- */
  co() { return App.store.s().company; },
  /* CH Industries (battens and building materials) use their own logo */
  brand(spec, logo) { if (!logo) return spec; spec.logo = logo; ['head', 'run'].forEach(k => { if (spec[k]) spec[k] = spec[k].replace(/src="logo\.png"/g, `src="${logo}"`).replace(/alt="CH Engineering[^"]*"/g, 'alt="CH Industries, building materials"'); }); return spec; },
  fullHead(label, number, meta = [], chips = '') {
    return `<div class="pg-head"><img class="logo" src="logo.png" alt="CH Engineering, steel framed homes">
      <div class="tb">${label ? `<p class="lbl">${this.e(label)}</p>` : ''}<p class="num">${this.e(number)}</p>
      ${meta.length ? `<div class="meta">${meta.filter(m => m[1]).map(m => `<span>${this.e(m[0])}</span><b>${this.e(m[1])}</b>`).join('')}</div>` : ''}
      ${chips ? `<div class="chips end">${chips}</div>` : ''}</div></div>`;
  },
  runHead(number, sub) {
    return `<div class="pg-run"><img src="logo.png" alt="CH Engineering"><div class="tb"><p class="num">${this.e(number)}</p><p class="sub">${this.e(sub)}<span class="cont">continued</span></p></div></div>`;
  },
  /* the footer on every PDF: company details and page number (no partner logos) */
  /* cca = true adds the Construction Contracts Act line (estimates only) */
  footFull(partners = true, cca = false) {
    const c = this.co();
    return `<div class="pg-foot"><div class="rule"></div><div class="row">
      <p class="coname"><b>${this.e(c.name || 'CH Engineering Ltd')}</b><br>${this.e(c.address || '')}</p>
      <p class="ctr">${this.e(c.phone)} &#160;|&#160; ${this.e(c.email)} &#160;|&#160; ${this.e(c.website)}</p>
      <p class="pgn">Page <span class="pn"></span> of <span class="pt"></span></p></div>
      ${cca ? `<p class="cca">${this.e(c.ccaLine)}</p>` : ''}</div>`;
  },
  footSimple(text) {
    return `<div class="pg-foot"><div class="rule"></div><div class="row"><p>${this.e(text)}</p><p class="pgn">Page <span class="pn"></span> of <span class="pt"></span></p></div></div>`;
  },
  h2(t) { return `<h2 class="h2" data-title="${this.e(t)}">${this.e(t)}</h2>`; },
  blk(inner, cls = '') { return `<section class="blk ${cls}">${inner}</section>`; },
  card(l, v, s) { return `<div class="card"><p class="l">${this.e(l)}</p><p class="v">${this.e(v || '')}</p>${s ? `<p class="s">${this.e(s)}</p>` : ''}</div>`; },
  ticks(items, no = false) { return `<div class="ticks" data-items>${items.map(t => `<span class="tick ${no ? 'no' : ''}"><b>${no ? '–' : '✓'}</b>${this.e(t)}</span>`).join('')}</div>`; },
  chip(t) { return `<span class="chip">${this.e(t)}</span>`; },
  darkChip(t) { return `<span class="chip dark">${this.e(t)}</span>`; },
  yellowChip(t) { return `<span class="chip yel">${this.e(t)}</span>`; },
  sectionsChips(est) {
    return (est.sections || []).filter(s => s.size).map(s => `${s.size}${s.gauges && s.gauges.length ? ', ' + s.gauges.join(' and ') + ' BMT' : ''}`);
  },
  signRow(cols, push) { return `<div class="sign${push ? ' push' : ''}" style="grid-template-columns:${cols.map(c => c[1] || '1fr').join(' ')}">${cols.map(c => `<div><div class="line"></div><span>${this.e(c[0])}</span></div>`).join('')}</div>`; },
  shutdownNote() {
    const sd = App.store.s().estimate.shutdown; const t = App.today();
    if (!sd.showFrom || !sd.closedTo || t < sd.showFrom || t > sd.closedTo) return '';
    return this.blk(`<div class="note yel">${this.e(App.fill(sd.message, { closed_from: App.fmtLong(sd.closedFrom), closed_to: App.fmtLong(sd.closedTo), show_from: App.fmtLong(sd.showFrom) }))}</div>`);
  },
  priceBox(est, exChanged) {
    const t = App.store.totals(est); const s = App.store.s();
    const exYard = est.delivery && est.delivery.exYard && !est.delivery.on;
    let top = exYard ? `<p class="exy${exChanged ? ' rv' : ''}">EX YARD</p>` : '';
    if (est.type === 'ft' && t.extras) top += `<div class="sm"><span>Frame and truss${est.delivery && est.delivery.on ? ', delivered' : exYard ? ', ex yard' : ''}</span><span>${App.money(t.price)}</span></div><div class="sm"><span>Additional extras</span><span>${App.money(t.extras)}</span></div><div class="rule"></div>`;
    const gst = est.gst ? `<div class="rule"></div><div class="sm"><span>GST 15%</span><span>${App.money(t.gst)}</span></div><div class="sm big2"><span>Total incl GST</span><span>${App.money(t.incl)}</span></div>` : '';
    return `<div class="price">${top}<p class="lbl">Total excl GST</p><p class="big">${App.money(t.sub)}</p>${gst}
      <p class="dep">${exYard ? `Ex yard: collect from our yard at ${this.e(s.company.address)}. ` : ''}A ${s.estimate.depositPct}% deposit is required before manufacture.${s.estimate.leadTime ? ` Current lead time: ${this.e(s.estimate.leadTime)}.` : ''}</p></div>`;
  },
  joinNice(a) { a = a.map(x => (x || '').trim()).filter(Boolean); if (a.length < 2) return a.join(''); return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; },

  /* ---------- estimate ---------- */
  /* The pieces of an estimate document as plain text, so a revision can be compared with the version before it */
  estParts(est) {
    const s = App.store.s(); const t = App.store.totals(est);
    const deliveryLine = est.delivery && est.delivery.on ? `Delivery to ${est.siteAddress || 'site'}` : null;
    const exYard = !!(est.delivery && est.delivery.exYard && !est.delivery.on);
    const opts = (est.options || []).filter(o => o.desc).map(o => ({ desc: o.desc, price: o.price, key: `${o.desc}|${App.num(o.price)}` }));
    const extras = (est.extras || []).filter(x => x.desc).map(x => ({ desc: x.desc, price: x.price, key: `${x.desc}|${App.num(x.price)}` }));
    const out = { deliveryLine, exYard, deliveryMode: deliveryLine ? 'delivery' : exYard ? 'exyard' : '', siteSub: exYard ? 'Ex yard, collected from our yard' : '', opts, optKeys: opts.map(o => o.key), extras, extraKeys: extras.map(x => x.key), chips: this.sectionsChips(est), total: App.round(t.sub, 2), extrasTotal: App.round(t.extras, 2),
      site: est.siteAddress, heading: est.heading, description: est.description || '', notes: est.notes || '' };
    if (est.type !== 'ft') {
      const b = est.building || {};
      out.client = est.client.name || est.client.company; out.clientSub = est.client.email || est.client.phone; out.company = est.client.company && est.client.name ? est.client.company : '';
      out.stats = [['Size', b.width && b.depth ? `${b.width}m x ${b.depth}m` : ''], ['Stud height', b.studHeight ? b.studHeight + 'm' : ''], ['Roof pitch', b.roofPitch ? b.roofPitch + '°' : ''], ['Floor area', b.floorArea ? b.floorArea + 'm²' : '']].filter(x => x[1]);
      out.statVals = out.stats.map(x => x[0] + ':' + x[1]);
      out.incl = (est.inclusions || []).filter(Boolean); if (deliveryLine) out.incl.push(deliveryLine);
      return out;
    }
    const ft = est.ft || {}; const c = ft.criteria || {}; const scope = ft.scope || {};
    out.who = est.client.company || est.client.name; out.whoSub = est.client.company ? est.client.name : (est.client.email || est.client.phone);
    out.project = ft.projectName || est.heading; out.plans = [ft.plansStage, ft.plansRev ? 'Rev ' + ft.plansRev : ''].filter(Boolean).join(', ') || 'As supplied'; out.plansDate = ft.plansDate ? 'Received ' + App.fmtLong(ft.plansDate) : '';
    const on = k => scope[k] === 'inc';
    const tiles = [];
    if (on('LGS wall framing')) tiles.push('LGS wall frames');
    if (on('LGS roof trusses') || on('LGS roof panels')) tiles.push(on('LGS roof trusses') && on('LGS roof panels') ? 'LGS roof trusses and roof panels' : on('LGS roof trusses') ? 'LGS roof trusses' : 'LGS roof panels');
    if (on('LGS floor joists') || on('LGS floor panels')) tiles.push(on('LGS floor joists') && on('LGS floor panels') ? 'LGS floor joists and floor panels' : on('LGS floor joists') ? 'LGS floor joists' : 'LGS floor panels');
    out.tiles = tiles;
    const STAR = ['LGS wall framing', 'LGS roof trusses', 'LGS roof panels', 'LGS floor joists', 'LGS floor panels'];
    out.critVals = App.CRITERIA.filter(([k]) => c[k] && c[k].v).map(([k]) => k + ':' + c[k].v);
    const custom = (ft.customScope || []).filter(x => x.text);
    out.also = s.ft.scopeItems.filter(i => scope[i] === 'inc' && !STAR.includes(i)).concat(custom.filter(x => x.state === 'inc').map(x => x.text)).concat((est.inclusions || []).filter(Boolean));
    if (deliveryLine) out.also.push(deliveryLine);
    out.exc = s.ft.scopeItems.filter(i => scope[i] === 'exc').concat(custom.filter(x => x.state === 'exc').map(x => x.text));
    if (!deliveryLine) out.exc.push('Delivery');
    (ft.exclusions || []).filter(x => x.on).forEach(x => out.exc.push(x.text));
    out.materialBox = scope['Material box (fixings)'] === 'inc' && ft.materialBox ? ft.materialBox : '';
    out.notes = (est.description ? [est.description] : []).concat((ft.notes || []).filter(Boolean)).concat(est.notes ? [est.notes] : []);
    out.conditions = (ft.conditions || []).filter(Boolean);
    out.lumpLabel = est.extrasLabel || this.joinNice(extras.map(x => x.desc));
    return out;
  },

  estimate(est) {
    if (est.type === 'items' && App.Items) return App.Items.estSpec(est);
    const s = App.store.s(); const st = App.store; const num = st.displayNumber(est);
    const who = est.client.company || est.client.name;
    const meta = [['Date', App.fmtLong(est.date)], ['Valid until', App.fmtLong(est.expiry)], ['Prepared by', est.preparedBy]];
    const img = this.imgUrl(est) ? this.blk(`<div class="img3d"><img src="${this.imgUrl(est)}" alt="3D view of the project"></div>`) : '';
    const notListed = `<p class="nl">${this.e(s.estimate.notListed)}</p>`;
    /* On a revision, anything new or changed since the previous version is shown in red. Removed things simply aren't shown. */
    const prevData = est.rev && s.estimate.revRed !== false && (est.revisions || [])[0] ? est.revisions[0].data : null;
    const L = this.estParts(est); const P = prevData ? this.estParts(prevData) : null;
    const norm = v => String(v ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
    const isNew = (list, t) => !!P && !(P[list] || []).some(x => norm(x) === norm(t));
    const changed = key => !!P && norm(L[key]) !== norm(P[key]);
    const red = (html, on) => on ? `<span class="rv">${html}</span>` : html;
    const card = (l, key, v, sKey, sv) => `<div class="card"><p class="l">${this.e(l)}</p><p class="v">${red(this.e(v || ''), changed(key))}</p>${sv ? `<p class="s">${red(this.e(sv), changed(sKey))}</p>` : ''}</div>`;
    const ass = t => (est.assumed || []).includes(t) ? ' <span class="assumed">Assumed</span>' : '';
    const assNote = items => items.some(t => (est.assumed || []).includes(t)) ? '<p class="ass-note">Lines marked <b>Assumed</b> are based on the plans and information we were given. Please let us know if anything is different.</p>' : '';
    const ticks = (list, items, no) => `<div class="linelist${no ? ' no' : ''}" data-items>${items.map(t => `<div class="li${isNew(list, t) ? ' rv' : ''}">${this.e(t)}${no ? '' : ass(t)}</div>`).join('')}</div>${no ? '' : assNote(items)}`;
    const chips = () => `<div class="chips">${L.chips.map(c => `<span class="chip${isNew('chips', c) ? ' rv' : ''}">${this.e(c)}</span>`).join('')}<span class="chip-note">${this.e(s.estimate.steelSpec)}</span></div>`;
    const optBox = L.opts.length ? `<div class="extras"><p class="t">Optional extras <span>(not included in the total)</span></p>${L.opts.map(o => `<div class="exrow${isNew('optKeys', o.key) ? ' rv' : ''}"><span>${this.e(o.desc)}</span><b>${App.num(o.price) ? App.money(o.price) : 'Price on request'}</b></div>`).join('')}</div>` : '';
    const price = () => { const box = this.priceBox(est, changed('deliveryMode')); return changed('total') ? box.replace('<p class="big">', '<p class="big rv">') : box; };
    const flow = [];
    if (P) flow.push(this.blk('<p class="rv-note">Anything new or changed since the previous version is shown in red.</p>'));
    let bottom;

    if (est.type !== 'ft') {
      flow.push(this.blk(`<div class="cards3">${card('Client', 'client', L.client, 'clientSub', L.clientSub)}${card('Job', 'heading', est.heading, 'company', L.company)}${card('Site', 'site', est.siteAddress, 'siteSub', L.siteSub)}</div>`));
      if (img) flow.push(img);
      if (est.description) flow.push(this.blk(`<p class="desc">${red(App.textToHtml(est.description), changed('description'))}</p>`));
      flow.push(this.blk(`${this.h2('The building')}${L.stats.length ? `<div class="stats" style="grid-template-columns:repeat(${L.stats.length},minmax(0,1fr))">${L.stats.map(x => `<div class="stat"><p class="l">${x[0]}</p><p class="v">${red(this.e(x[1]), isNew('statVals', x[0] + ':' + x[1]))}</p></div>`).join('')}</div>` : ''}
        ${chips()}`));
      if (L.incl.length) flow.push(this.blk(`${this.h2('What\'s included')}<div class="inclist" data-items>${L.incl.map(t => `<div class="inc${isNew('incl', t) ? ' rv' : ''}">${this.e(t)}${ass(t)}</div>`).join('')}</div>${assNote(L.incl)}`));
      /* the notes sit beside the price, so 8 included lines, the notes and the price fit on page 1 */
      const notesBox = est.notes ? `<div class="note"><p class="t">Notes</p><p>${red(App.textToHtml(est.notes), changed('notes'))}</p></div>` : '';
      const sd = this.shutdownNote(); if (sd) flow.push(sd);
      bottom = `<div class="bottom"><div class="left">${notesBox}${optBox}${notListed}</div>${price()}</div>${est.showAcceptance ? this.signRow([['Signed', '2fr'], ['Name', '2fr'], ['Date', '1fr']]) : ''}`;
    } else {
      const ft = est.ft; const c = ft.criteria;
      flow.push(this.blk(`<div class="cards3">${card('Customer', 'who', L.who, 'whoSub', L.whoSub)}${card('Project', 'project', L.project, 'site', est.siteAddress)}${card('Plans', 'plans', L.plans, 'plansDate', L.plansDate)}</div>`));
      if (img) flow.push(img);
      const SUB = 'As per engineer\'s final design and detailing';
      if (L.tiles.length) {
        flow.push(this.blk(`${this.h2('Your frame and truss package')}<div class="stars" style="grid-template-columns:repeat(${L.tiles.length},minmax(0,1fr))">${L.tiles.map(t => `<div class="star"><span class="top"><span class="inc">INCLUDED</span></span><span class="t">${red(t, isNew('tiles', t))}</span><span class="s">${SUB}</span></div>`).join('')}</div>
          <p class="cap">${L.deliveryLine ? 'Delivered to site. ' : L.exYard ? red('Ex yard, collected from our yard. ', changed('deliveryMode')) : ''}Everything else that's included is listed below.</p>`));
      }
      const crit = App.CRITERIA.filter(([k]) => c[k] && c[k].v);
      if (crit.length) flow.push(this.blk(`${this.h2('Frame and truss details')}<div class="kv2" data-items>${crit.map(([k, l]) => `<div class="kvr"><span>${l}</span><b>${red(this.e(c[k].v), isNew('critVals', k + ':' + c[k].v))}${c[k].a ? '<i class="assumed">ASSUMED</i>' : ''}</b></div>`).join('')}</div>`));
      flow.push(this.blk(`${this.h2('Steel specification')}${chips()}`));
      if (L.also.length) flow.push(this.blk(`${this.h2(L.tiles.length ? 'Also included' : 'What\'s included')}${ticks('also', L.also)}`));
      if (L.exc.length) flow.push(this.blk(`${this.h2('Not included')}${ticks('exc', L.exc, true)}`));
      if (L.materialBox) flow.push(this.blk(`<div class="note"><p class="t">Material box includes</p><p>${red(this.e(L.materialBox), changed('materialBox'))}</p></div>`));
      if (L.notes.length) flow.push(this.blk(`${this.h2('Project notes')}<div class="paras" data-items>${L.notes.map(n => `<p${isNew('notes', n) ? ' class="rv"' : ''}>${App.textToHtml(n)}</p>`).join('')}</div>`));
      if (L.conditions.length) flow.push(this.blk(`${this.h2('Conditions')}<div class="paras" data-items>${L.conditions.map(p => `<p${isNew('conditions', p) ? ' class="rv"' : ''}>${this.e(p)}</p>`).join('')}</div>`));
      const sd = this.shutdownNote(); if (sd) flow.push(sd);
      let exBox = '';
      if (L.extras.length) {
        exBox = est.extrasMode === 'itemised'
          ? `<div class="extras"><p class="t">Additional extras</p>${L.extras.map(x => `<div class="exrow${isNew('extraKeys', x.key) ? ' rv' : ''}"><span>${this.e(x.desc)}</span><b>${App.money(x.price)}</b></div>`).join('')}</div>`
          : `<div class="extras lump"><div><p class="t">Additional extras</p><span>${red(this.e(L.lumpLabel), changed('lumpLabel'))}</span></div><b>${red(App.money(App.store.totals(est).extras), changed('extrasTotal'))}</b></div>`;
      }
      bottom = `<div class="bottom"><div class="left">${exBox}${optBox}${notListed}</div>${price()}</div>${est.showAcceptance ? this.signRow([['Signed', '2fr'], ['Name', '2fr'], ['Date', '1fr'], ['PO number', '1fr']]) : ''}`;
    }
    const tcs = s.tcs.filter(Boolean);
    const after = tcs.length ? [`<section class="blk tcs"><h1 class="h1" data-title="Terms and conditions">Terms and conditions</h1><ol data-items>${tcs.map(t => { const m = t.match(/^([^:]{2,40}):\s*(.*)$/); return `<li>${m ? `<b>${this.e(m[1])}.</b> ${this.e(m[2])}` : this.e(t)}</li>`; }).join('')}</ol></section>`] : [];
    return { fill: true,
      compact: est.type !== 'ft', balance: est.type !== 'ft',
      head: this.fullHead(est.type === 'ft' ? 'Frame and truss estimate' : 'Estimate', num, meta),
      run: this.runHead(num, [est.heading || (est.ft && est.ft.projectName), who].filter(Boolean).join(', ')),
      foot: this.footFull(true, true), flow, bottom, after, number: num
    };
  },

  /* ---------- workings ---------- */
  workings(est) {
    const st = App.store; const w = est.workings; const c = st.calc(est); const num = st.displayNumber(est);
    const pct = r => App.round((st.lineMk(r, est) - 1) * 100, 1) + '%';
    const flow = [];
    flow.push(this.blk(`<div class="note red"><p>Internal only. Not for the client.</p></div>`));
    if (w.framecad) flow.push(this.blk(`${this.h2('FRAMECAD detailing')}<p>${this.e(w.framecad.fileName)}: ${App.round(w.framecad.totalLM, 2)} LM, ${App.round(w.framecad.totalKg, 1)} kg, ${this.e(App.FC.summaryText(w.framecad))}</p>`));
    flow.push(this.blk(`${this.h2('Steel')}<table class="dt"><thead><tr><th>Section and gauge</th><th class="r">Metres</th><th class="r">Cost/LM</th><th class="r">Cost</th><th class="r">Markup</th><th class="r">Sell</th></tr></thead><tbody data-items>
      ${(w.steel || []).map(r => `<tr><td>${this.e(r.size)} ${this.e(r.gauge)} BMT</td><td class="r">${App.round(App.num(r.lm), 2)}</td><td class="r">${App.money(r.rate)}</td><td class="r">${App.money(st.steelCost(r))}</td><td class="r">${pct(r)}</td><td class="r">${App.money(st.steelCost(r) * st.lineMk(r, est))}</td></tr>`).join('') || '<tr><td colspan="6">None</td></tr>'}</tbody></table>`));
    flow.push(this.blk(`${this.h2('Other lines')}<table class="dt"><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Unit cost</th><th class="r">Cost</th><th class="r">Markup</th><th class="r">Sell</th></tr></thead><tbody data-items>
      ${(w.lines || []).map(l => `<tr><td>${this.e(l.desc)}${l.bucket !== 'main' ? ` <i>(${l.bucket === 'extra' ? 'extra' : 'option'})</i>` : ''}</td><td class="r">${this.e(l.qty)} ${this.e(l.unit || '')}</td><td class="r">${App.money(l.cost)}</td><td class="r">${App.money(st.lineCost(l))}</td><td class="r">${pct(l)}</td><td class="r">${App.money(st.lineCost(l) * st.lineMk(l, est))}</td></tr>`).join('') || '<tr><td colspan="6">None</td></tr>'}</tbody></table>`));
    if (w.notes) flow.push(this.blk(`${this.h2('Notes')}<div class="paras" data-items>${w.notes.split(/\n{2,}/).map(p => `<p>${App.textToHtml(p)}</p>`).join('')}</div>`));
    if (w.sketch && w.sketch.data) flow.push(this.blk(`${this.h2('Sketch')}<div class="img3d sketch"><img src="${w.sketch.data}" alt="Sketch"></div>`));
    const bottom = `<div class="bottom"><div class="left"></div><div class="price"><div class="sm"><span>Total cost</span><span>${App.money(c.cost)}</span></div><div class="sm"><span>Margin</span><span>${App.pct(c.margin)}</span></div><div class="rule"></div><p class="lbl">Sell from workings</p><p class="big">${App.money(c.sell)}</p><p class="dep">Estimate price: ${App.money(st.totals(est).sub)}</p></div></div>`;
    return { head: this.fullHead('Workings', num, [['Client', est.client.company || est.client.name], ['Job', est.heading], ['Printed', App.fmtLong(App.today())]]), run: this.runHead(num, 'Workings'), foot: this.footFull(), flow, bottom, after: [], number: num + ' workings' };
  },

  /* ---------- jobs ---------- */
  jobFrames(est) { return (est.job && est.job.frames && est.job.frames.length ? est.job.frames : (est.workings.framecad && est.workings.framecad.frames)) || []; },
  ftype(f) { return /wall|joist|truss|roof|panel/i.test(f.group || '') ? f.group : f.category; },
  countText(frames) { const c = {}; frames.forEach(f => c[f.category] = (c[f.category] || 0) + f.qty); return App.FC.CATS.filter(k => c[k]).map(k => `${c[k]} ${k.toLowerCase()}`).join(', '); },
  checklist(est) {
    const job = est.job || {}; const frames = this.jobFrames(est); const loads = job.loads || []; const st = App.store;
    const groups = loads.length > 1
      ? loads.map(l => { const f = frames.filter(x => (l.frameIds || []).includes(x.id)); return { t: `Delivery ${l.n}`, s: this.countText(f), f }; })
      : App.FC.CATS.map(c => ({ t: c, s: '', f: frames.filter(f => f.category === c) })).filter(g => g.f.length);
    const ticks = (job.checklist && job.checklist.ticks) || {};
    const flow = [this.blk(`<div class="cards3">${this.card('Job', `${st.displayNumber(est)}, ${est.client.company || est.client.name}`)}${this.card('Steel', this.sectionsChips(est).join('; '))}${this.card('Frames', `${frames.length} types, ${frames.reduce((t, f) => t + f.qty, 0)} pieces`)}</div>
      <p class="cap">Tick each frame once it's made and checked.${loads.length > 1 ? ' Built in delivery order, so the first load is ready first.' : ''}</p>`)];
    groups.forEach(g => flow.push(this.blk(`<h2 class="h2" data-title="${this.e(g.t)}">${this.e(g.t)}${g.s ? `<span class="hs">${this.e(g.s)}</span>` : ''}</h2><div class="tgrid" data-items>${g.f.map(f => `<div class="tcell"><b>${this.e(f.name)}${f.qty > 1 ? `<i>x${f.qty}</i>` : ''}</b><span class="box">${ticks[f.id] ? '✓' : ''}</span></div>`).join('')}</div>`)));
    if (!frames.length) flow.push(this.blk('<p>No frames yet. Upload the PDF detailing on the job page.</p>'));
    const bottom = this.signRow([['Foreman sign-off, all frames complete and checked', '2fr'], ['Date', '1fr']], true);
    return { head: this.fullHead('', 'Factory checklist', [], job.manufactureDate ? this.darkChip('Make from ' + App.fmtDate(job.manufactureDate, { weekday: 'short', day: 'numeric', month: 'short' })) : ''), run: this.runHead(st.displayNumber(est), 'Factory checklist'), foot: this.footFull(false), theme: 'factory', flow, bottom, after: [], number: st.displayNumber(est) };
  },
  docket(est, load, copy) {
    const st = App.store; const job = est.job || {}; const loads = job.loads || []; const all = this.jobFrames(est);
    const frames = load ? all.filter(f => (load.frameIds || []).includes(f.id)) : all;
    const n = load ? `${load.n} of ${loads.length}` : '1 of 1';
    const date = load && load.date ? load.date : '';
    const chips = this.darkChip('Delivery ' + n) + (copy === 'customer' ? this.yellowChip('Customer copy') : this.chip('Our copy'));
    const head = this.fullHead('', 'Delivery docket', [], chips);
    const run = this.runHead(st.displayNumber(est), `Delivery ${n}, ${copy === 'customer' ? 'customer copy' : 'our copy'}`);
    const kg = frames.reduce((t, f) => t + (f.weight || 0) * f.qty, 0);
    if (copy === 'customer') {
      const counts = {}; frames.forEach(f => counts[f.category] = (counts[f.category] || 0) + f.qty);
      const later = {}; if (load) loads.filter(l => l.n > load.n).forEach(l => all.filter(f => (l.frameIds || []).includes(f.id)).forEach(f => { if (!counts[f.category] && !later[f.category]) later[f.category] = l.n; }));
      const cats = App.FC.CATS.filter(c => counts[c] || later[c]);
      const label = { Walls: 'Wall frames', Joists: 'Joists', 'Floor panels': 'Floor panels', Trusses: 'Trusses', 'Roof panels': 'Roof panels', Other: 'Other' };
      const flow = [
        this.blk(`<div class="cards3">${this.card('Job', st.displayNumber(est))}${this.card('Delivered', date ? App.fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '')}${this.card('For', est.client.company || est.client.name)}</div><p class="site"><b>Site</b> ${this.e(est.siteAddress)}</p>`),
        this.blk(`${this.h2('On this delivery')}<div class="tiles" style="grid-template-columns:repeat(${Math.max(1, Math.min(4, cats.length))},minmax(0,1fr))">${cats.map(c => counts[c] ? `<div class="tile"><p class="n">${counts[c]}</p><p class="t">${label[c]}</p></div>` : `<div class="tile later"><p class="n">0</p><p class="t">${label[c]}</p><p class="s">Coming on delivery ${later[c]}</p></div>`).join('') || '<p>No frames listed</p>'}</div>`),
        this.blk(`${this.h2('Steel')}<div class="chips">${this.sectionsChips(est).map(x => this.chip(x)).join('')}<span class="chip-note">${this.e(App.store.s().estimate.steelSpec)}</span></div>`),
        this.blk(`<div class="note boxed"><p>Please check this delivery and let us know about any shortage or damage within <b>2 working days</b>. Store frames off the ground, flat and covered until they're installed.</p></div>`)
      ];
      return { head, run, foot: this.footFull(), flow, bottom: this.signRow([['Received by (signature)', '2fr'], ['Name', '2fr'], ['Date', '1fr']], true), after: [], number: st.displayNumber(est) };
    }
    const flow = [
      this.blk(`<div class="cards4">${this.card('Job', st.displayNumber(est))}${this.card('Delivery date', date ? App.fmtDate(date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '')}${this.card('Client', est.client.company || est.client.name)}${this.card('Load weight', kg ? Math.round(kg).toLocaleString('en-NZ') + ' kg' : '')}</div><p class="site"><b>Site</b> ${this.e(est.siteAddress)}</p>`),
      this.blk(`<table class="dt docket"><thead><tr><th>Frame</th><th>Type</th><th class="r">Qty</th><th class="c">Loaded</th><th class="c">Unloaded</th></tr></thead><tbody data-items>${frames.map(f => `<tr><td><b>${this.e(f.name)}</b></td><td>${this.e(this.ftype(f))}</td><td class="r">${f.qty}</td><td class="c"><span class="box"></span></td><td class="c"><span class="box"></span></td></tr>`).join('') || '<tr><td colspan="5">No frames listed</td></tr>'}</tbody></table>`)
    ];
    return { head, run, foot: this.footFull(), flow, bottom: this.signRow([['Driver'], ['Received by'], ['Date and time']], true), after: [], number: st.displayNumber(est) };
  },
  po(est, po) {
    const tot = po.lines.reduce((a, l) => a + App.num(l.qty) * App.num(l.cost), 0);
    const flow = [
      this.blk(`<div class="cards3">${this.card('Supplier', po.supplier, po.supplierEmail)}${this.card('Deliver to', po.deliverTo || this.co().address)}${this.card('Required by', po.requiredBy ? App.fmtLong(po.requiredBy) : 'As soon as possible')}</div>`),
      this.blk(`<table class="dt"><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Unit price</th><th class="r">Total</th></tr></thead><tbody data-items>${po.lines.map(l => `<tr><td>${this.e(l.desc)}</td><td class="r">${this.e(l.qty)} ${this.e(l.unit || '')}</td><td class="r">${App.money(l.cost)}</td><td class="r">${App.money(App.num(l.qty) * App.num(l.cost))}</td></tr>`).join('')}</tbody></table>`)
    ];
    if (po.notes) flow.push(this.blk(`<div class="note"><p>${App.textToHtml(po.notes)}</p></div>`));
    return { head: this.fullHead('Purchase order', po.number, [['Date', App.fmtLong(po.date)], ['Job', App.store.displayNumber(est)]]), run: this.runHead(po.number, 'Purchase order'), foot: this.footFull(), flow, bottom: `<div class="bottom"><div class="left"></div><div class="price"><p class="lbl">Total excl GST</p><p class="big">${App.money(tot)}</p></div></div>`, after: [], number: po.number };
  },

  /* ---------- page layout engine ---------- */
  preload() {
    /* load the logos and every font weight the pages use before measuring, so page breaks land in the right place */
    const fonts = document.fonts && document.fonts.load ? ['400', '600', '700', '800'].map(w => document.fonts.load(`${w} 13px Archivo`).catch(() => {})) : [];
    if (!this._pre) this._pre = Promise.all(fonts.concat(['logo.png', 'logo-industries.png'].map(src => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = src; }))));
    return this._pre;
  },
  async paginate(spec) {
    if (Array.isArray(spec)) {
      const all = []; const host = document.createElement('div'); host.className = 'pg-host'; document.body.appendChild(host);
      for (const sp of spec) { const r = await this.paginate(sp); r.pages.forEach(p => { host.appendChild(p); all.push(p); }); r.host.remove(); }
      return { host, pages: all };
    }
    await this.preload();
    try { await document.fonts.ready; } catch (e) {}
    const host = document.createElement('div'); host.className = 'pg-host'; document.body.appendChild(host);
    const pages = [];
    const toEl = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
    const newPage = first => {
      const p = toEl(`<div class="pg${spec.landscape ? ' land' : ''}${spec.theme && spec.theme !== 'estimate' ? ' theme-cover' : ''}${spec.compact ? ' compact' : ''}${spec.batten ? ' batten' : ''}${spec.measure ? ' measure' : ''}${spec.form ? ' form' : ''}${spec.supply ? ' supply' : ''}${spec.minimal !== false ? ' minimal' : ''}${spec.watermark ? ' wm-on' : ''}"><img class="pg-wm" src="${spec.logo || 'logo.png'}" alt="">${spec.noBar || spec.minimal !== false ? '' : '<div class="pg-bar"></div>'}${first ? spec.head : spec.run}<div class="pg-body"></div>${spec.foot}</div>`);
      host.appendChild(p); pages.push(p); return p.querySelector('.pg-body');
    };
    const over = b => b.scrollHeight > b.clientHeight + 1;
    const imgsReady = el => Promise.all([...el.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    const splits = [];
    const flowEls = spec.flow.map(toEl);
    const tmp = document.createElement('div'); tmp.style.display = 'none'; flowEls.forEach(x => tmp.appendChild(x)); host.appendChild(tmp);
    await imgsReady(tmp); tmp.remove();
    let body = newPage(true);
    await imgsReady(host);
    const markCont = el => { const h = el.querySelector('[data-title]'); if (h && !h.dataset.cont) { h.dataset.cont = '1'; h.firstChild.textContent = h.dataset.title + ' (continued)'; } };
    const place = (el, guard = 0) => {
      body.appendChild(el);
      if (!over(body)) return;
      body.removeChild(el);
      const items = el.querySelector('[data-items]');
      const kids = items ? [...items.children] : [];
      if (kids.length > 1 && guard < 60) {
        const wasEmpty = !body.children.length;
        const shell = el.cloneNode(true); const sItems = shell.querySelector('[data-items]'); sItems.innerHTML = '';
        body.appendChild(shell); let moved = 0;
        for (const k of kids) { sItems.appendChild(k); if (over(body)) { sItems.removeChild(k); break; } moved++; }
        /* don't leave a group heading row stranded at the bottom of a page */
        while (moved > 0 && kids[moved - 1].classList && kids[moved - 1].classList.contains('grp')) { sItems.removeChild(kids[moved - 1]); moved--; }
        if (!moved) body.removeChild(shell);
        const rest = kids.slice(moved);
        if (!rest.length) return;
        const next = el.cloneNode(true); const nItems = next.querySelector('[data-items]'); nItems.innerHTML = ''; rest.forEach(r => nItems.appendChild(r));
        if (!moved && wasEmpty) { body.appendChild(next); return; }
        if (moved) { markCont(next); splits.push({ a: sItems, b: nItems, page: pages.length });
          /* numbered lists carry on from where the last page left off */
          if (nItems.tagName === 'OL') nItems.setAttribute('start', (App.num(sItems.getAttribute('start')) || 1) + sItems.children.length); }
        body = newPage(false);
        return place(next, guard + 1);
      }
      if (!body.children.length || guard > 60) { body.appendChild(el); return; }
      body = newPage(false); return place(el, guard + 1);
    };
    /* a document meant to fit its first page (an SOP): if it's grown too long, the writing shrinks (to about three quarters at most) so it still fits */
    if (spec.fitFirst && flowEls[0]) { body.appendChild(flowEls[0]); if (over(body)) this.shrinkFit(body, over); body.removeChild(flowEls[0]); }
    flowEls.forEach(el => place(el));
    if (spec.bottom) {
      const wrap = toEl(`<div class="bottom-wrap">${spec.bottom}</div>`);
      body.appendChild(wrap);
      if (over(body)) {
        body.removeChild(wrap);
        /* keep the last section company on the new page, so the price never sits on a page by itself */
        let last = body.children.length > 1 ? body.lastElementChild : null;
        const prev = body;
        /* General estimates: if the price doesn't fit, share the included lines evenly over the two pages (11 lines go 6 and 5) */
        const li = spec.balance && last && last.querySelector('[data-items]');
        if (li && li.children.length > 1) {
          const kids = [...li.children]; const keep = Math.ceil(kids.length / 2);
          const next = last.cloneNode(true); const nItems = next.querySelector('[data-items]'); nItems.innerHTML = '';
          kids.slice(keep).forEach(k => nItems.appendChild(k)); markCont(next);
          const an = last.querySelector('.ass-note'); if (an) an.remove();
          body = newPage(false); body.appendChild(next); body.appendChild(wrap);
          last = null;
        } else body = newPage(false);
        if (last) { body.appendChild(last); body.appendChild(wrap); if (over(body)) { prev.appendChild(last); } }
        if (!wrap.parentNode) body.appendChild(wrap);
      }
    }
    if (spec.balance) splits.forEach(s2 => {
      const nb = s2.b.closest('.pg-body'); if (!nb) return;
      while (s2.a.children.length > s2.b.children.length + 1) {
        const k = s2.a.lastElementChild; s2.b.insertBefore(k, s2.b.firstChild);
        if (over(nb)) { s2.a.appendChild(k); break; }
      }
    });
    (spec.after || []).forEach(h => { body = newPage(false); place(toEl(h)); });
    pages.forEach((p, i) => { p.querySelectorAll('.pn').forEach(x => x.textContent = i + 1); p.querySelectorAll('.pt').forEach(x => x.textContent = pages.length); });
    await imgsReady(host);
    /* Use spare space: on a page that stands on its own (nothing carried on from or to another page), make the writing bigger until the
       page is full, up to about half as big again. Pages that are already full, or share a list with the next page, stay as they are. */
    if (spec.fill) {
      const shared = new Set(); splits.forEach(s2 => { shared.add(s2.page - 1); shared.add(s2.page); });
      /* terms and conditions keep their own size */
      pages.forEach((p, i) => { if (!shared.has(i) && !p.querySelector('.tcs, .saterms')) this.fillPage(p.querySelector('.pg-body'), over); });
    }
    return { host, pages };
  },
  shrinkFit(b, over) {
    const els = [...b.querySelectorAll('*')].filter(el => !el.closest('svg') && !/^(IMG|INPUT|SELECT|TEXTAREA|BR|CANVAS)$/.test(el.tagName));
    const base = els.map(el => { const cs = getComputedStyle(el); return [parseFloat(cs.fontSize) || 12, /px$/.test(cs.lineHeight) ? parseFloat(cs.lineHeight) : null]; });
    const apply = f => els.forEach((el, i) => { el.style.fontSize = (base[i][0] * f).toFixed(2) + 'px'; if (base[i][1]) el.style.lineHeight = (base[i][1] * f).toFixed(2) + 'px'; });
    let lo = 0.74, hi = 1;
    for (let it = 0; it < 9; it++) { const mid = (lo + hi) / 2; apply(mid); if (over(b)) hi = mid; else lo = mid; }
    apply(lo);
  },
  fillPage(b, over) {
    if (!b || !b.children.length) return;
    const top = () => b.getBoundingClientRect().top;
    const used = () => Math.max(...[...b.children].map(c => c.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(c).marginBottom) || 0))) - top();
    const avail = b.clientHeight;
    if (used() > avail * 0.9) return;
    const els = [b, ...b.querySelectorAll('*')].filter(el => !el.closest('svg') && !/^(IMG|INPUT|SELECT|TEXTAREA|BR|CANVAS)$/.test(el.tagName));
    const base = els.map(el => { const cs = getComputedStyle(el); return [parseFloat(cs.fontSize) || 12, /px$/.test(cs.lineHeight) ? parseFloat(cs.lineHeight) : null]; });
    const apply = f => els.forEach((el, i) => { el.style.fontSize = (base[i][0] * f).toFixed(2) + 'px'; if (base[i][1]) el.style.lineHeight = (base[i][1] * f).toFixed(2) + 'px'; });
    let lo = 1, hi = 1.6;
    for (let it = 0; it < 9; it++) { const mid = (lo + hi) / 2; apply(mid); if (over(b) || used() > avail - 6) hi = mid; else lo = mid; }
    apply(lo);
  },
  /* draw contained or covered pictures at exactly their box shape, so nothing is squashed in the PDF */
  async fixImages(page) {
    for (const img of page.querySelectorAll('img')) {
      const fit = getComputedStyle(img).objectFit; if (fit !== 'contain' && fit !== 'cover') continue;
      if (!img.complete || !img.naturalWidth) continue;
      const bw = img.clientWidth, bh = img.clientHeight; if (!bw || !bh) continue;
      const k = 2, c = document.createElement('canvas'); c.width = bw * k; c.height = bh * k; const ctx = c.getContext('2d');
      const bg = getComputedStyle(img.parentElement).backgroundColor; ctx.fillStyle = bg && bg !== 'rgba(0, 0, 0, 0)' ? bg : '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
      const r = fit === 'contain' ? Math.min(bw / img.naturalWidth, bh / img.naturalHeight) : Math.max(bw / img.naturalWidth, bh / img.naturalHeight);
      const w = img.naturalWidth * r, h = img.naturalHeight * r;
      try { ctx.drawImage(img, (bw - w) / 2 * k, (bh - h) / 2 * k, w * k, h * k); img.src = c.toDataURL('image/jpeg', 0.92); img.style.objectFit = 'fill'; await new Promise(res => { if (img.complete) res(); else img.onload = img.onerror = res; }); } catch (er) { /* leave it */ }
    }
  },
  async pagesHtml(spec) { const { host, pages } = await this.paginate(spec); const html = pages.map(p => p.outerHTML).join(''); host.remove(); return html; },

  async toPdf(spec) {
    await App.loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
    await App.loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    const { host, pages } = await this.paginate(spec);
    try {
      const land = !Array.isArray(spec) && spec.landscape;
      const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: land ? 'landscape' : 'portrait', compress: true });
      for (let i = 0; i < pages.length; i++) {
        const L = pages[i].classList.contains('land'); const w = L ? this.H : this.W, h = L ? this.W : this.H;
        await this.fixImages(pages[i]);
        const canvas = await window.html2canvas(pages[i], { scale: 2, useCORS: true, backgroundColor: '#ffffff', width: w, height: h, windowWidth: w, logging: false });
        if (i) pdf.addPage('a4', L ? 'landscape' : 'portrait');
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, L ? 297 : 210, L ? 210 : 297);
      }
      return pdf.output('blob');
    } finally { host.remove(); }
  },
  async print(spec) {
    const root = document.getElementById('print-root');
    root.innerHTML = await this.pagesHtml(spec);
    document.body.classList.add('printing');
    const done = () => { document.body.classList.remove('printing'); root.innerHTML = ''; window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    await Promise.all([...root.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    setTimeout(() => window.print(), 150);
  },
  async fill(el, spec) {
    if (!el) return;
    el.innerHTML = '<p class="hint pad">Laying out the pages…</p>';
    const html = await this.pagesHtml(spec);
    if (!el.isConnected) return;
    el.innerHTML = `<div class="pg-stack">${html}</div>`;
    const fit = () => { const s = el.querySelector('.pg-stack'); if (!s) return; const wide = s.querySelector('.pg.land') ? this.H : this.W; s.style.zoom = Math.min(1, (el.clientWidth - 24) / wide); };
    fit(); window.addEventListener('resize', fit);
  },
  /* every PDF you download is also saved into the shared Drive folder, e.g. Reports / Fastener reports */
  async saveCopy(blob, name, path) {
    const st = App.store; if (st.mode !== 'drive') return;
    try { let parent = st.rootId; for (const p of path) parent = await App.G.folder(p, parent); await App.G.uploadOrReplace({ name, parent, blob, mime: 'application/pdf' }); App.toast(`A copy is saved in Google Drive: ${path.join(' / ')}`); }
    catch (er) { App.toast('Downloaded, but saving a copy to Drive didn\'t work: ' + er.message, 'err', 6000); }
  },
  preview(title, spec, { pdfName, onDrive } = {}) {
    const m = App.modal(title, `<div class="doc-preview" id="pv-box"></div>`, {
      wide: true,
      actions: `<button class="btn ghost" data-k="print">Print</button><button class="btn ghost" data-k="pdf">Download PDF</button>${onDrive ? '<button class="btn primary" data-k="drive">Save to Drive</button>' : ''}`
    });
    this.fill(m.querySelector('#pv-box'), spec);
    m.querySelector('[data-k=print]').onclick = () => this.print(spec);
    m.querySelector('[data-k=pdf]').onclick = async e => { const b = e.target; b.disabled = true; b.textContent = 'Making PDF…';
      try { const blob = await this.toPdf(spec); App.download(pdfName || 'document.pdf', blob); if (spec.saveTo) this.saveCopy(blob, pdfName || 'document.pdf', spec.saveTo); } catch (er) { App.toast(er.message, 'err'); }
      b.disabled = false; b.textContent = 'Download PDF'; };
    if (onDrive) m.querySelector('[data-k=drive]').onclick = async e => { const b = e.target; b.disabled = true; b.textContent = 'Saving…'; try { await onDrive(); App.toast('Saved to Drive'); } catch (er) { App.toast(er.message, 'err', 6000); } b.disabled = false; b.textContent = 'Save to Drive'; };
    return m;
  }
};
