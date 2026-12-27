/* The estimate layout (General, Full frame and truss, Itemised):
   1 cover (STEEL FRAME ESTIMATE, job name, main 3D view, client, CHE number, revision, site; date small at the top)
   2 floor plan and key figures (from CH FramePro)   3 more 3D views (from CH FramePro)
   4 steel and specification, what's included and the price   5 terms and conditions.
   Without a FramePro design, pages 2 and 3 are left out. */
(() => {
  const st = App.store, S = () => st.s();
  const D = App.Docs; const e = D.e;
  const orig = D.estimate.bind(D);
  const snapSrc = x => (App.FP && App.FP.src(x)) || D.imgCache['fp:' + x.t] || null;
  const concept = '<p class="cv-concept">Concept view for pricing only. Not for construction.</p>';
  D.estimate = est => {
    const spec = orig(est); if (!spec || spec.cover === false) return spec;
    const d = est.design || {}; const snaps = (d.snaps || []).filter(x => snapSrc(x));
    const main = snaps.find(x => x.main) || snaps[0];
    const hero = main ? snapSrc(main) : D.imgUrl(est);
    const who = est.client.company || est.client.name || '';
    const title = est.heading || (est.ft && est.ft.projectName) || 'Estimate';
    const rev = (est.revLabel || '').trim() || (est.rev ? `Revision ${est.rev}` : est.status === 'draft' ? 'Draft' : 'Original');
    const kicker = est.type === 'items' ? 'ESTIMATE' : 'STEEL FRAME ESTIMATE';
    /* cover */
    const head = `<div class="pg-head cv-head"><img class="logo" src="logo.png" alt="CH Engineering, steel framed homes"><p class="cv-date">${e(App.fmtLong(est.date))}<br><span>Valid until ${e(App.fmtLong(est.expiry))}</span></p></div>`;
    const cover = `<section class="blk ${hero ? 'cv-full ' : ''}cv-cover"><p class="cv-kick">${kicker}</p><h1 class="cv-title">${e(title)}</h1>
      ${hero ? `<div class="cv-hero"><img src="${hero}" alt="3D view of the frame"></div>` : '<div class="cv-hero none"></div>'}
      <div class="cv-row">${[['Client', who], ['CHE number', st.displayNumber(est)], ['Revision', rev], ['Site', est.siteAddress || '']].map(([l, v]) => `<div><p class="l">${l}</p><p class="v">${e(v || '-')}</p></div>`).join('')}</div>
      ${hero ? `<div class="cv-gap"></div>${main ? concept : ''}` : ''}</section>`;
    const pages = [cover];
    /* drawings: floor plan with the openings dimensioned, roof plan, and front and side elevations (nothing else on the page) */
    if (d.draw && d.draw.plan) {
      const cell = (t, svg, cls) => `<div class="dw-cell ${cls}"><p class="dw-t">${t}</p><div class="dw-svg">${svg}</div></div>`;
      pages.push(`<section class="blk cv-full dw-page">${D.h2('Drawings')}<div class="dw-grid">${cell('Floor plan', d.draw.plan, 'dw-plan')}${cell('Roof plan', d.draw.roof, 'dw-roof')}${cell('Front elevation', d.draw.front, 'dw-elev')}${cell('Side elevation', d.draw.side, 'dw-elev')}</div><p class="dw-note">Concept drawings for pricing only. Dimensions in mm. Not for construction.</p></section>`);
    } else if (d.planSvg) {
      const s = d.stats || {}; const area = s.area || (s.w && s.l ? Math.round(s.w * s.l / 1e5) / 10 : 0);
      const figs = [['Building', s.w && s.l ? `${(s.w / 1000).toFixed(1)} × ${(s.l / 1000).toFixed(1)} m` : ''], ['Floor area', area ? `${area} m²` : ''], ['Stud height', s.studH ? `${(s.studH / 1000).toFixed(2).replace(/0$/, '')} m` : ''],
        ['Roof', [s.roof, s.pitch ? `${Math.round(s.pitch)}°` : ''].filter(Boolean).join(', ')], ['Wall frames', s.walls ? `${s.walls} wall${s.walls === 1 ? '' : 's'}` : ''], ['Trusses', s.trusses ? `${s.trusses}${s.trussCentres ? ` at ${s.trussCentres} crs` : ''}` : '']].filter(x => x[1]);
      pages.push(`<section class="blk cv-full">${D.h2('Floor plan')}<div class="cv-plan">${d.planSvg}</div><div class="cv-figs">${figs.map(([l, v]) => `<div><p class="l">${l}</p><p class="v">${e(v)}</p></div>`).join('')}</div></section>`);
    }
    /* more 3D views */
    /* up to 3, one under another: three take a third each, two take half each, one takes half the page in the middle */
    const views = snaps.filter(x => x.page && x !== main).slice(0, 3);
    if (views.length) pages.push(`<section class="blk cv-full">${D.h2('3D views')}<div class="cv-stack n${views.length}">${views.map(x => `<div><img src="${snapSrc(x)}" alt="3D view"></div>`).join('')}</div>${concept}</section>`);
    /* the details page: what was page 1, without the cards and picture now on the cover */
    let rest = (spec.flow || []).filter(b => !/class="cards3"/.test(b) && !/img3d/.test(b));
    const sp = est.specInfo || {}; const c = est.ft && est.ft.criteria;
    const rows = [];
    if (est.type !== 'items') {
      if (!c || !c.studCentres.v) rows.push(['Stud centres', sp.stud ? `${sp.stud} mm` : '']);
      if (!c || !c.nogCentres.v) rows.push(['Nog centres', sp.nog ? `${sp.nog} mm` : '']);
      rows.push(['Truss centres', sp.truss ? `${sp.truss} mm` : (d.stats && d.stats.trussCentres ? `${d.stats.trussCentres} mm` : '')]);
      rows.push(['Screws and fixings', sp.fixings ?? 'Steel framing screws, brackets and fixings included']);
      if (est.type !== 'ft' && est.building && est.building.width && est.building.depth) rows.push(['Building', `${est.building.width} × ${est.building.depth} m`]);
    }
    rows.push(['Prepared by', est.preparedBy || '']);
    const specBlk = D.blk(`${D.h2(est.type === 'items' ? 'Details' : 'Specification')}<div class="cv-spec">${rows.filter(r => r[1]).map(([l, v]) => `<div><span>${e(l)}</span><b>${e(v)}</b></div>`).join('')}</div>`);
    /* the specification goes straight after the building or steel section */
    const at = rest.findIndex(b => /data-title="(The building|Steel specification)"/.test(b));
    if (at >= 0) rest.splice(at + 1, 0, specBlk); else rest.unshift(specBlk);
    /* minimal header and footer: small logo and the job at the top, company details and page number at the bottom */
    const co = D.co();
    const run = `<div class="pg-run mrun"><img src="logo.png" alt="CH Engineering, steel framed homes"><p class="mjob">${e(st.displayNumber(est))} &#160;·&#160; ${e(title)}</p></div>`;
    const foot = `<div class="pg-foot mfoot"><div class="row"><p>${e(co.name || 'CH Engineering Ltd')} &#160;·&#160; ${e(co.address || '')} &#160;·&#160; ${e(co.phone || '')} &#160;·&#160; ${e(co.email || '')}</p><p class="pgn"><span class="pn"></span> / <span class="pt"></span></p></div><p class="cca">Issued in accordance with the Construction Contracts Act 2002.</p></div>`;
    return Object.assign({}, spec, { head, run, foot, minimal: true, noBar: true, compact: false, balance: true, flow: pages.concat(rest) });
  };
})();
