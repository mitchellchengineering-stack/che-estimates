/* Coil ID sheet: prints with the factory checklist (and on its own). The machine operator writes down
   every coil used on the job, then hands it to their supervisor when the job is finished. */
(() => {
  const D = App.Docs, st = App.store, e = s => D.e(s);
  const CS = App.CoilSheet = {};
  /* coils already scanned to this job in the coil register, if it's loaded */
  CS.known = est => { const C = App.Coil; if (!C || !C.S || !C.S.coils) return []; return C.S.coils.filter(c => (c.jobs || []).some(j => String(j).toUpperCase().includes(String(est.number).toUpperCase()))); };
  CS.section = (est, rows = 14) => {
    const job = est.job || {}; const frames = D.jobFrames(est); const loads = job.loads || [];
    const box = (l, v) => `<div class="mbox"><p class="l">${e(l)}</p><p class="v">${e(v || '')}</p></div>`;
    const steel = D.sectionsChips ? D.sectionsChips(est).join('; ') : '';
    const deliveries = loads.filter(l => l.date).map(l => `${loads.length > 1 ? `Load ${l.n}: ` : ''}${App.fmtDate(l.date, { weekday: 'short', day: 'numeric', month: 'short' })}`).join(', ');
    const known = CS.known(est);
    const pre = known.map((c, i) => `<tr><td>${i + 1}</td><td><b>${e(c.coilId)}</b></td><td>${e(c.supplier || '')}</td><td>${e(c.width || '')}</td><td>${e(c.thickness || '')}</td><td>${c.scannedOutAt ? App.fmtShort(String(c.scannedOutAt).slice(0, 10)) : ''}</td><td></td><td></td></tr>`).join('');
    const blanks = Array.from({ length: Math.max(rows - known.length, 6) }, (_, i) => `<tr><td>${known.length + i + 1}</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`).join('');
    return `<section class="blk coilsheet"><h1 class="h1" data-title="Coil ID sheet">Coil ID sheet</h1>
      <div class="mgrid">${box('Job', `${st.displayNumber(est)}, ${est.client.company || est.client.name || ''}`)}${box('Site', est.siteAddress || est.heading || '')}${box('Steel', steel)}${box('Frames', frames.length ? `${frames.length} types${D.countText ? ', ' + D.countText(frames) : ''}` : '')}${box('Make from', job.manufactureDate ? App.fmtLong(job.manufactureDate) : '')}${box('Delivery', deliveries)}</div>
      <p class="cs-note">Write down every coil you use on this job, as you load it onto the machine. When the job is finished, hand this sheet to your supervisor.${known.length ? ' Coils already scanned to this job are filled in.' : ''}</p>
      <table class="mtable cs-table"><thead><tr><th>#</th><th>Coil ID</th><th>Supplier</th><th>Width (mm)</th><th>BMT</th><th>Date started</th><th>Used for (frames or batch)</th><th>Initials</th></tr></thead><tbody data-items>${pre}${blanks}</tbody></table>
      <div class="cs-sign">${[['Machine operator (name)', ''], ['Signature', ''], ['Date', ''], ['Supervisor checked (name)', ''], ['Signature', ''], ['Date', '']].map(([l]) => `<div><div class="line"></div><span>${e(l)}</span></div>`).join('')}</div></section>`;
  };
  /* the factory checklist gets the coil ID sheet as its last page */
  const orig = D.checklist.bind(D);
  D.checklist = est => { const spec = orig(est); spec.after = (spec.after || []).concat([CS.section(est)]); return spec; };
  /* and on its own, for a spare copy */
  CS.spec = est => ({ theme: 'cover', head: D.fullHead('Coil ID sheet', st.displayNumber(est), []), run: D.runHead(st.displayNumber(est), 'Coil ID sheet'), foot: D.footFull(false),
    flow: [CS.section(est, 18).replace('<h1 class="h1" data-title="Coil ID sheet">Coil ID sheet</h1>', '')], bottom: '', after: [], number: st.displayNumber(est) });
  App.actions.coilSheetPrint = () => { const est = App.cur; App.Docs.preview(`${st.displayNumber(est)} coil ID sheet`, CS.spec(est), { pdfName: `${est.number} Coil ID sheet.pdf` }); };
})();
