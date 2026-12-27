/* CH FramePro inside Framework: concept design for pricing and showing the client (not for manufacture).
   A design is linked to an estimate: it saves to the estimate (and its Drive folder), its snapshots go on
   the estimate PDF, and its take-off metres can go into My workings. */
(() => {
  const e = App.esc, A = App.actions, st = App.store, S = () => st.s();
  const FP = App.FP = { cache: {} };
  const frame = () => document.getElementById('fp-frame');
  const bridge = () => { try { return frame() && frame().contentWindow.FPBridge; } catch (er) { return null; } };
  FP.linkable = () => st.live().filter(x => !x.practice || App.state.practice).filter(x => ['general', 'ft', 'items'].includes(x.type)).sort((a, b) => String(b.number).localeCompare(String(a.number))).slice(0, 200);

  /* ---------- the tab ---------- */
  App.views.framepro = id => {
    const est = id && st.get(id); FP.est = est || null;
    return `<div class="page-head fp-head"><div><h1>CH FramePro</h1><p class="sub">Concept design for pricing and showing the client. Not for manufacture or construction.</p></div>
      <div class="head-actions"><label class="fp-link"><span>Estimate</span><select data-act-change="fpLink"><option value="">Not linked to an estimate</option>${FP.linkable().map(x => `<option value="${x.id}" ${est && est.id === x.id ? 'selected' : ''}>${e(st.displayNumber(x))} ${e(x.heading || x.client.company || x.client.name || '')}</option>`).join('')}</select></label>
      ${est ? `<button class="btn primary" data-act="fpSave">Save to ${e(st.displayNumber(est))}</button><a class="btn" href="#/e/${est.id}">Open estimate</a>${est.type !== 'items' ? '<button class="btn ghost" data-act="fpTakeoff">Use take-off in My workings</button>' : ''}` : ''}</div></div>
      ${est ? `<p class="hint fp-status" id="fp-status">${est.design && est.design.savedAt ? `Last saved ${App.fmtStamp(est.design.savedAt)}${est.design.by ? ', ' + e(est.design.by) : ''}. Saves itself every couple of minutes and when you leave.` : 'Saves itself every couple of minutes and when you leave. Take snapshots on the 3D model to use on the estimate.'}</p>` : '<p class="hint fp-status">Pick an estimate above to link this design to it. Unlinked designs stay in FramePro\'s own Library on this computer.</p>'}
      <div class="fp-wrap"><iframe id="fp-frame" title="CH FramePro" src="framepro.html?embed=1&v=${window.APP_VERSION || 1}"></iframe></div>`;
  };
  App.views.framepro.mount = id => {
    const f = frame(); if (!f) return;
    FP.loadedFor = null; FP.keepFor = id || '';
    const go = async () => { const b = bridge(); if (!b) return; if (FP.est && FP.loadedFor !== FP.est.id) { FP.loadedFor = FP.est.id; await FP.loadInto(FP.est); } };
    f.addEventListener('load', () => setTimeout(go, 300));
    clearInterval(FP.timer); FP.timer = setInterval(() => { if (App.route().name === 'framepro' && FP.est) FP.save(true); }, 120000);
  };
  /* leaving the tab saves the design */
  window.addEventListener('hashchange', ev => { if (/#\/framepro/.test(ev.oldURL || '') && FP.est && FP.loadedFor === FP.est.id) FP.save(true); });
  window.addEventListener('beforeunload', () => { if (App.route().name === 'framepro' && FP.est) FP.save(true, true); });
  A.fpLink = el => { if (FP.est && FP.loadedFor === FP.est.id) FP.save(true); location.hash = el.value ? `#/framepro/${el.value}` : '#/framepro'; };
  A.fpOpen = el => { location.hash = `#/framepro/${el.dataset.id || App.cur.id}`; };

  /* ---------- load an estimate's design into FramePro ---------- */
  FP.loadInto = async est => {
    const b = bridge(); if (!b) return;
    const d = est.design || {}; const plan = Object.assign({}, d.plan || {});
    plan.che = st.displayNumber(est); plan.client = est.client.company || est.client.name || '';
    await FP.ensure(est);
    const snaps = (d.snaps || []).map(x => ({ src: FP.src(x), use: x.use !== false, t: x.t })).filter(x => x.src);
    b.load(plan, snaps, 'est-' + est.id); FP.lastKey = FP.key(b);
    if (!d.plan) b.show('model');
  };
  FP.key = b => { try { return JSON.stringify([b.get(), b.snaps().map(x => x.t + ':' + x.use)]); } catch (er) { return ''; } };
  FP.src = x => x.data || FP.cache[x.id] || App.Docs.imgCache['fp:' + x.t] || null;
  /* snapshot pictures live in Drive (the job's FramePro folder); the estimate keeps their ids */
  FP.ensure = async est => {
    const list = (est.design && est.design.snaps) || [];
    for (const x of list) {
      if (FP.src(x)) { App.Docs.imgCache['fp:' + x.t] = FP.src(x); continue; }
      if (x.id && st.mode === 'drive') { try { const u = await App.readFile(await App.G.getBlob(x.id)); FP.cache[x.id] = u; App.Docs.imgCache['fp:' + x.t] = u; } catch (er) { /* skip */ } }
    }
  };
  const toJpeg = (src, w = 1600) => new Promise(res => { const im = new Image(); im.onload = () => { const k = Math.min(1, w / im.width); const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.86)); }; im.onerror = () => res(src); im.src = src; });

  /* ---------- save FramePro's design back to the estimate ---------- */
  FP.save = async (quiet, quick) => {
    const est = FP.est; const b = bridge(); if (!est || !b || FP.loadedFor !== est.id) return;
    const key = FP.key(b); if (quiet && key === FP.lastKey) return;
    if (FP.saving) return; FP.saving = true;
    try {
      const d = est.design = est.design || {}; const old = d.snaps || []; const now = b.snaps();
      const snaps = [];
      for (const x of now) {
        const prev = old.find(o => o.t === x.t);
        if (prev) { snaps.push(Object.assign({}, prev, { use: x.use })); continue; }
        const jpg = quick ? x.src : await toJpeg(x.src);
        const item = { t: x.t, use: x.use };
        if (st.mode === 'drive' && !quick) {
          try { const blob = await (await fetch(jpg)).blob(); const up = await App.G.uploadOrReplace({ name: `${st.displayNumber(est)} FramePro view ${x.t}.jpg`, parent: await st.subFolder(est, 'FramePro'), blob, mime: 'image/jpeg' }); item.id = up.id; FP.cache[up.id] = jpg; }
          catch (er) { item.data = jpg; }
        } else item.data = jpg;
        App.Docs.imgCache['fp:' + x.t] = jpg; snaps.push(item);
      }
      if (!snaps.some(x => x.main) && snaps.length) snaps[0].main = true;
      if (!snaps.some(x => x.page) && snaps.length > 1) snaps.filter(x => !x.main).slice(0, 3).forEach(x => { x.page = true; });
      d.snaps = snaps; d.plan = b.get(); d.stats = b.stats(); d.planSvg = b.plan(); try { d.draw = b.drawings ? b.drawings() : null; } catch (er) { d.draw = null; } d.takeoff = b.takeoff().totals;
      d.savedAt = Date.now(); d.by = st.me().name;
      if (!est.image && !snaps.length) { /* nothing to show yet */ }
      st.touch(est); st.save(); FP.lastKey = key;
      if (st.mode === 'drive' && !quick) { try { await App.G.uploadOrReplace({ name: `${st.displayNumber(est)} FramePro design.json`, parent: await st.subFolder(est, 'FramePro'), blob: new Blob([JSON.stringify(d.plan)], { type: 'application/json' }), mime: 'application/json' }); } catch (er) { /* the estimate still has it */ } }
      const s2 = document.getElementById('fp-status'); if (s2) s2.textContent = `Saved to ${st.displayNumber(est)} ${new Date().toLocaleTimeString('en-NZ', { hour: 'numeric', minute: '2-digit' })}. ${snaps.length} snapshot${snaps.length === 1 ? '' : 's'}.`;
      if (!quiet) App.toast(`Design saved to ${st.displayNumber(est)}`);
    } catch (er) { if (!quiet) App.toast('Couldn\'t save the design: ' + er.message, 'err', 6000); console.error(er); }
    finally { FP.saving = false; }
  };
  A.fpSave = () => FP.save(false);

  /* ---------- take-off into My workings ---------- */
  const DEF = { walls: ['89x41', '0.75'], trusses: ['89x41', '0.95'], panels: ['89x41', '0.75'], floors: ['150x41', '0.95'] };
  const NAMES = { walls: 'Wall frames', trusses: 'Trusses', panels: 'Roof panels', floors: 'Floor panels' };
  A.fpTakeoff = async () => {
    const est = FP.est || App.cur; if (!est) return;
    const b = bridge(); if (b && FP.est) await FP.save(true);
    const t = (est.design && est.design.takeoff) || {}; const groups = Object.keys(NAMES).filter(k => App.num(t[k]) > 0);
    if (!groups.length) return App.toast('There\'s no take-off yet. Draw the walls, trusses or floors in FramePro first.', 'err', 6000);
    const m = App.modal('Use the take-off in My workings', `<p class="hint" style="margin-top:0">Pick the section and gauge for each part. Any earlier FramePro lines in My workings are replaced. You can change the metres afterwards.</p>
      <table class="wtable"><thead><tr><th>Part</th><th class="r">Metres</th><th>Section</th><th>Gauge</th></tr></thead><tbody>${groups.map(k => `<tr><td><b>${NAMES[k]}</b></td><td class="r">${App.num(t[k]).toFixed(1)} m</td><td><select data-g="${k}" class="to-size">${App.SECTIONS.map(x => App.opt(x, x, DEF[k][0])).join('')}</select></td><td><select data-g="${k}" class="to-gauge">${(App.GAUGES[DEF[k][0]] || []).map(x => App.opt(x, x + ' BMT', DEF[k][1])).join('')}</select></td></tr>`).join('')}</tbody></table>`,
      { wide: true, actions: '<button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" id="to-ok">Put in My workings</button>' });
    m.querySelectorAll('.to-size').forEach(sel => sel.onchange = () => { const g = m.querySelector(`.to-gauge[data-g="${sel.dataset.g}"]`); g.innerHTML = (App.GAUGES[sel.value] || []).map(x => App.opt(x, x + ' BMT', '')).join(''); });
    m.querySelector('#to-ok').onclick = () => {
      est.workings = est.workings || {}; est.workings.steel = (est.workings.steel || []).filter(r => !r.fp);
      groups.forEach(k => { const size = m.querySelector(`.to-size[data-g="${k}"]`).value, gauge = m.querySelector(`.to-gauge[data-g="${k}"]`).value; const rr = App.Est.steelRate ? App.Est.steelRate(`${size}|${gauge}`) : {}; est.workings.steel.push({ size, gauge, lm: App.round(App.num(t[k]), 1), rate: rr.rate || '', markupPct: rr.mk, fp: k, note: `FramePro ${NAMES[k].toLowerCase()}` }); });
      est.sections = est.sections || []; groups.forEach(k => { const size = m.querySelector(`.to-size[data-g="${k}"]`).value, gauge = m.querySelector(`.to-gauge[data-g="${k}"]`).value; let s2 = est.sections.find(x => x.size === size); if (!s2) est.sections.push({ size, gauges: [gauge] }); else if (!s2.gauges.includes(gauge)) s2.gauges.push(gauge); });
      st.touch(est); st.save(); App.closeModal(); App.toast('Take-off added to My workings'); location.hash = `#/e/${est.id}/workings`;
    };
  };

  /* ---------- the design card on the estimate page ---------- */
  FP.card = est => FP.coverCard(est) + FP.card2(est);
  /* what the cover shows as the revision: type anything, or leave blank for automatic */
  FP.coverCard = est => { const auto = est.rev ? `Revision ${est.rev}` : est.status === 'draft' ? 'Draft' : 'Original';
    return `<section class="card"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><h3 style="margin:0">Revision on the estimate</h3>
      <span class="row" style="gap:8px"><input data-bind="revLabel" list="rev-opts" value="${e(est.revLabel || '')}" placeholder="Automatic: ${e(auto)}" style="width:220px" aria-label="Revision shown on the estimate"><datalist id="rev-opts">${['Draft', 'Original', 'Issued', 'For approval', 'Revision A', 'Revision B', 'Revision C', 'Revision D', 'Revision E', 'Final'].map(o => `<option value="${o}">`).join('')}</datalist></span></div>
      <p class="hint" style="margin:6px 0 0">Shown on the front cover. Pick one, type your own, or leave it blank to show "${e(auto)}".</p></section>`; };
  FP.card2 = est => {
    const d = est.design; const sp = est.specInfo || {};
    const specCard = est.type === 'items' ? '' : `<section class="card"><h3>Specification on the estimate</h3><p class="hint" style="margin-top:-4px">Shown with the steel on the estimate (page 4). Sections and gauges come from your sections above.</p>
      <div class="grid3">${App.field('Stud centres (mm)', `<input data-bind="specInfo.stud" value="${e(sp.stud ?? (est.ft ? String(est.ft.criteria.studCentres.v || '').replace(/\D/g, '') : '600'))}" inputmode="numeric">`)}${App.field('Nog centres (mm)', `<input data-bind="specInfo.nog" value="${e(sp.nog ?? (est.ft ? String(est.ft.criteria.nogCentres.v || '').replace(/\D/g, '') : '1200'))}" inputmode="numeric">`)}${App.field('Truss centres (mm)', `<input data-bind="specInfo.truss" value="${e(sp.truss ?? (d && d.stats && d.stats.trussCentres ? d.stats.trussCentres : ''))}" inputmode="numeric" placeholder="If trusses">`)}</div>
      ${App.field('Screws and fixings', `<input data-bind="specInfo.fixings" value="${e(sp.fixings ?? 'Steel framing screws, brackets and fixings included')}">`)}</section>`;
    if (!d || !d.plan) return `<section class="card fp-card"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><span><h3 style="margin:0">3D design</h3><span class="hint">Design it in CH FramePro to get a floor plan, 3D views and the metres for this estimate.</span></span><button class="btn primary" data-act="fpOpen" data-id="${est.id}">Design in CH FramePro</button></div></section>${specCard}`;
    const snaps = d.snaps || []; const s = d.stats || {};
    return `<section class="card fp-card"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><h3 style="margin:0">3D design</h3><span class="row"><button class="btn small" data-act="fpOpen" data-id="${est.id}">Open in CH FramePro</button>${est.type !== 'items' ? `<button class="btn small ghost" data-act="fpTakeoff">Use take-off in My workings</button>` : ''}</span></div>
      <p class="hint" style="margin:6px 0 10px">${[s.w && s.l ? `${(s.w / 1000).toFixed(1)} × ${(s.l / 1000).toFixed(1)} m` : '', s.walls ? `${s.walls} walls, ${s.wallLM} LM` : '', s.trusses ? `${s.trusses} trusses` : ''].filter(Boolean).join(' · ')}${d.savedAt ? ` · saved ${App.fmtStamp(d.savedAt)}` : ''}</p>
      ${snaps.length ? `<div class="fp-snaps">${snaps.map((x, i) => `<figure class="${x.main ? 'main' : ''}"><img src="${e(FP.src(x) || '')}" alt="Snapshot ${i + 1}" data-fpimg="${x.t}"><figcaption><label><input type="radio" name="fp-main" data-act-change="fpMain" data-t="${x.t}" ${x.main ? 'checked' : ''}> Front cover</label><label><input type="checkbox" data-act-change="fpPage" data-t="${x.t}" ${x.page ? 'checked' : ''} ${x.main ? 'disabled' : ''}> 3D views page</label></figcaption></figure>`).join('')}</div><p class="hint">Pick the front cover picture, and up to 4 for the 3D views page.</p>` : '<p class="hint">No snapshots yet. In FramePro, open the 3D model and click Snapshot for each view you want.</p>'}</section>${specCard}`;
  };
  A.fpMain = el => { const est = App.cur; est.design.snaps.forEach(x => { x.main = String(x.t) === el.dataset.t; if (x.main) x.page = false; }); st.touch(est); st.save(); App.refresh(); };
  A.fpPage = el => { const est = App.cur; const x = est.design.snaps.find(z => String(z.t) === el.dataset.t); if (el.checked && est.design.snaps.filter(z => z.page).length >= 3) { el.checked = false; return App.toast('Up to 3 pictures on the 3D views page', 'err'); } x.page = el.checked; st.touch(est); st.save(); };
  /* add the card to the estimate page, and fill in the pictures once they've loaded */
  const orig = App.Est.detailsTab;
  App.Est.detailsTab = (est, locked) => orig(est, locked).replace('<div class="ed-main">', '<div class="ed-main">' + FP.card(est));
  FP.fillThumbs = est => FP.ensure(est).then(() => document.querySelectorAll('[data-fpimg]').forEach(im => { const x = (est.design.snaps || []).find(z => String(z.t) === im.dataset.fpimg); if (x && !im.getAttribute('src')) im.src = FP.src(x) || ''; }));
})();
