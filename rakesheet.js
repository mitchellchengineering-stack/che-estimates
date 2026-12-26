/* Raking angle sheet (Battens): four angles per page, each with a box to draw it in, and the room, angle, qty and length.
   Prints with the measure sheet when the house has raking ceilings, and on its own as the job goes on. */
(() => {
  const D = App.Docs, B = App.Battens, e = s => D.e(s);
  const RK = App.RakeSheet = {};
  RK.block = n => `<div class="rk-row"><div class="rk-draw"><span>${n}. Draw the angle</span></div><div class="rk-fields"><div class="rk-box"><p class="l">Room or where</p></div><div class="rk-two"><div class="rk-box tall"><p class="l">Angle (°)</p></div><div class="rk-box tall"><p class="l">Qty</p></div></div><div class="rk-box"><p class="l">Length (mm)</p></div></div></div>`;
  /* one page per sheet: job details, then four angles */
  RK.pages = (x, sheets = 1) => Array.from({ length: Math.max(1, sheets) }, (_, s) => {
    const j = x.job || {}; const box = (l, v) => `<div class="rk-box"><p class="l">${e(l)}</p><p class="v">${e(v || '')}</p></div>`;
    return `<section class="blk rk-sheet"><div class="rk-top"><h1 class="h1" data-title="Raking angle sheet">Raking angle sheet</h1><span class="rk-of">Sheet ${sheets > 1 ? s + 1 : '___'} of ${sheets > 1 ? sheets : '___'}</span></div>
      <div class="rk-job">${box('Job', x.lot || x.number)}${box('Site', x.address || B.name(x))}${box('Measured by', j.measuredBy)}${box('Date', '')}</div>
      ${[1, 2, 3, 4].map(n => RK.block(s * 4 + n)).join('')}</section>`;
  });
  RK.spec = (x, sheets = 1) => {
    const pages = RK.pages(x, sheets).map(p => p.replace(/<h1 class="h1" data-title="Raking angle sheet">Raking angle sheet<\/h1>/, ''));
    return D.brand({ head: D.fullHead('Raking angle sheet', x.number, []), run: D.runHead(x.number, 'Raking angle sheet'), foot: D.footFull(false), flow: [pages[0]], bottom: '', after: pages.slice(1), number: x.number }, 'logo-industries.png');
  };
  /* the measure sheet gets a raking angle sheet as its last page when the house has raking ceilings */
  const orig = B.measureSpec.bind(B);
  /* with the measure sheet: on by default when raking ceilings is ticked, and you can turn it on or off for any job */
  RK.withMeasure = x => { const w = (x.job || {}).rakeWithMeasure; return w == null ? !!x.raking : !!w; };
  B.measureSpec = x => { const spec = orig(x); if (RK.withMeasure(x)) spec.after = (spec.after || []).concat(RK.pages(x, 1)); return spec; };
  App.actions.rakePdf = el => {
    const x = B.get(el.dataset.id) || App.state.batCur; const n = Math.max(1, Math.min(20, App.num((document.getElementById('rk-n') || {}).value) || 1));
    D.preview(`${x.number} raking angle sheet`, RK.spec(x, n), { pdfName: `${x.number} Raking angle sheet.pdf` });
  };
  App.actions.rakeWith = el => { const x = B.get(el.dataset.id); x.job = x.job || {}; x.job.rakeWithMeasure = el.checked; B.save(x); };
  /* on every batten job, so you can print one if raking turns up on site */
  RK.controls = x => `<div class="rk-ctl"><button class="btn" data-act="rakePdf" data-id="${x.id}">Print raking angle sheet</button><label class="rk-n">Sheets <input id="rk-n" type="number" min="1" max="20" value="1" inputmode="numeric" aria-label="How many sheets (4 angles each)"></label>
    <label class="check"><input type="checkbox" data-act-change="rakeWith" data-id="${x.id}" ${RK.withMeasure(x) ? 'checked' : ''}> Add it to the measure sheet</label><p class="hint">${x.raking ? 'This house has raking ceilings.' : 'No raking ceilings on the estimate, but you can still print one if it changes on site.'} 4 angles per sheet. Print more any time.</p></div>`;
})();
