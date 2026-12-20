/* Wall measure sheet (CH Engineering): print one any time, for a job or for nothing in particular.
   Anything left blank prints blank, ready to fill in on site. */
(() => {
  const e = App.esc, A = App.actions, st = App.store;
  const W = App.WallMS = {};
  const SECTIONS = ['89 × 41, 0.75 BMT', '89 × 41, 0.95 BMT', '75 × 41, 0.75 BMT', '75 × 41, 0.95 BMT', '150 × 41, 0.95 BMT'];
  const last = () => { try { return JSON.parse(localStorage.getItem('che-wallms') || '{}'); } catch (er) { return {}; } };

  W.open = (preset = {}) => {
    const l = last(); const jobs = App.Jobs ? App.Jobs.list() : [];
    const v = Object.assign({ stud: l.stud || '600', nog: l.nog || '1200', section: l.section || SECTIONS[0], lines: l.lines || 40, openings: l.openings !== false, openLines: l.openLines || 20 }, preset);
    const seg = (name, opts, val) => `<div class="seg wm-seg">${opts.map(o => `<label><input type="radio" name="${name}" value="${e(o)}" ${String(val) === String(o) || (o === 'Other' && val && !opts.includes(String(val))) ? 'checked' : ''}><span>${o === '' ? 'Leave blank' : e(o)}</span></label>`).join('')}</div>`;
    const other = (name, val, opts) => `<input class="wm-other" data-for="${name}" placeholder="Other (mm)" value="${opts.includes(String(val)) ? '' : e(val || '')}" ${opts.includes(String(val)) ? 'hidden' : ''}>`;
    const m = App.modal('Wall measure sheet', `<p class="hint" style="margin-top:0">Fill in what you know. Anything left blank prints blank, ready to fill in on site.</p>
      ${jobs.length ? App.field('From a job (optional)', `<select id="wm-job"><option value="">Not for a job</option>${jobs.map(j => `<option value="${j.id}" ${preset.jobId === j.id ? 'selected' : ''}>${e(st.displayNumber(j))} ${e(j.heading || j.client.company || j.client.name || '')}</option>`).join('')}</select>`) : ''}
      <div class="grid2">${App.field('Job or project', `<input id="wm-project" value="${e(v.project || '')}">`)}${App.field('Client', `<input id="wm-client" value="${e(v.client || '')}">`)}</div>
      ${App.field('Site address', `<input id="wm-site" value="${e(v.site || '')}">`)}
      <div class="grid2">${App.field('Level or area', `<input id="wm-level" value="${e(v.level || '')}" placeholder="e.g. Level 1">`)}${App.field('Measured by', `<input id="wm-by" value="${e(v.by || '')}">`)}</div>
      <div class="fld"><span>Stud centres (mm)</span>${seg('wm-stud', ['600', '450', '400', 'Other', ''], v.stud)}${other('wm-stud', v.stud, ['600', '450', '400', ''])}</div>
      <div class="fld"><span>Nog centres (mm)</span>${seg('wm-nog', ['1200', '800', '600', 'Other', ''], v.nog)}${other('wm-nog', v.nog, ['1200', '800', '600', ''])}</div>
      <div class="grid2">${App.field('Section and gauge', `<select id="wm-sec">${SECTIONS.concat(['Other', '']).map(s => `<option value="${e(s)}" ${v.section === s ? 'selected' : ''}>${s === '' ? 'Leave blank' : e(s)}</option>`).join('')}</select><input id="wm-sec-o" placeholder="Section and gauge" hidden style="margin-top:6px">`)}${App.field('Lines on the sheet', `<input id="wm-lines" inputmode="numeric" value="${e(v.lines)}">`)}</div>
      <div class="grid2"><label class="check" style="align-self:end;margin-bottom:10px"><input type="checkbox" id="wm-open" ${v.openings === false ? '' : 'checked'}> Include an openings sheet</label>${App.field('Lines on the openings sheet', `<input id="wm-olines" inputmode="numeric" value="${e(v.openLines || 20)}">`)}</div>
      ${App.field('Notes for the measurer (optional)', `<input id="wm-notes" value="${e(v.notes || '')}" placeholder="e.g. Internal walls only. Measure floor to slab soffit.">`)}`,
      { wide: true, actions: '<button class="btn ghost" id="wm-blank">Print a blank one</button><button class="btn primary" id="wm-ok">Print measure sheet</button>' });
    /* the "Other" boxes */
    m.querySelectorAll('.wm-seg input').forEach(r => r.onchange = () => { const o = m.querySelector(`.wm-other[data-for="${r.name}"]`); o.hidden = r.value !== 'Other'; if (!o.hidden) o.focus(); });
    const secSel = m.querySelector('#wm-sec'); secSel.onchange = () => { m.querySelector('#wm-sec-o').hidden = secSel.value !== 'Other'; };
    const jsel = m.querySelector('#wm-job');
    if (jsel) jsel.onchange = () => { const j = st.get(jsel.value); if (!j) return; m.querySelector('#wm-project').value = j.heading || ''; m.querySelector('#wm-client').value = j.client.company || j.client.name || ''; m.querySelector('#wm-site').value = j.siteAddress || ''; };
    const read = () => {
      const pick = name => { const r = m.querySelector(`input[name="${name}"]:checked`); if (!r) return ''; return r.value === 'Other' ? m.querySelector(`.wm-other[data-for="${name}"]`).value.trim() : r.value; };
      const sec = secSel.value === 'Other' ? m.querySelector('#wm-sec-o').value.trim() : secSel.value;
      return { jobId: jsel ? jsel.value : '', project: m.querySelector('#wm-project').value.trim(), client: m.querySelector('#wm-client').value.trim(), site: m.querySelector('#wm-site').value.trim(), level: m.querySelector('#wm-level').value.trim(), by: m.querySelector('#wm-by').value.trim(),
        stud: pick('wm-stud'), nog: pick('wm-nog'), section: sec, lines: Math.max(5, Math.min(300, App.num(m.querySelector('#wm-lines').value) || 40)), notes: m.querySelector('#wm-notes').value.trim(),
        openings: m.querySelector('#wm-open').checked, openLines: Math.max(5, Math.min(200, App.num(m.querySelector('#wm-olines').value) || 20)) };
    };
    m.querySelector('#wm-ok').onclick = () => { const x = read(); try { localStorage.setItem('che-wallms', JSON.stringify({ stud: x.stud, nog: x.nog, section: x.section, lines: x.lines, openings: x.openings, openLines: x.openLines })); } catch (er) { /* fine */ } App.closeModal(); W.print(x); };
    m.querySelector('#wm-blank').onclick = () => { const n = App.num(m.querySelector('#wm-lines').value) || 40; const r = read(); App.closeModal(); W.print({ lines: n, openings: r.openings, openLines: r.openLines }); };
  };

  W.spec = x => {
    const D = App.Docs; const mm = v => v ? `${v} mm` : '';
    const box = (l, v) => `<div class="mbox"><p class="l">${e(l)}</p><p class="v">${e(v || '')}</p></div>`;
    const tile = (l, v) => `<div class="wm-tile"><p class="l">${e(l)}</p><p class="v">${e(v || '')}</p></div>`;
    const n = Math.max(5, Math.min(300, App.num(x.lines) || 40));
    const flow = [
      D.blk(`<div class="mgrid">${box('Job', x.project)}${box('Client', x.client)}${box('Site', x.site)}${box('Level or area', x.level)}${box('Measured by', x.by)}${box('Date', '')}</div>`),
      D.blk(`<div class="wm-tiles">${tile('Stud centres', mm(x.stud))}${tile('Nog centres', mm(x.nog))}${tile('Section and gauge', x.section)}</div>${x.notes ? `<p class="mplans" style="margin-top:8px">Notes: ${e(x.notes)}</p>` : '<p class="wm-notesline">Notes:</p>'}`),
      D.blk(`<table class="mtable wm-table"><thead><tr><th>Wall name</th><th>Height (mm)</th><th>Length (mm)</th><th>Qty</th><th>Notes</th></tr></thead><tbody data-items>${Array.from({ length: n }, () => '<tr><td></td><td></td><td></td><td></td><td></td></tr>').join('')}</tbody></table>`)
    ];
    const title = x.project || 'Wall measure sheet';
    /* openings (doors, windows) on their own sheet, matched to the wall by its name */
    const on = x.openings !== false; const no = Math.max(5, Math.min(200, App.num(x.openLines) || 20));
    const after = on ? [`<section class="blk"><h1 class="h1" data-title="Openings">Openings</h1><p class="wm-sub">${e([x.project, x.level].filter(Boolean).join(', ') || 'Doors, windows and other openings')}. Use the same wall name as the wall sheet.</p>
      <table class="mtable wm-open"><thead><tr><th>Wall name</th><th>Opening</th><th>Width (mm)</th><th>Height (mm)</th><th>Sill (mm)</th><th>Qty</th><th>Notes</th></tr></thead><tbody data-items>${Array.from({ length: no }, () => '<tr><td></td><td><span class="wm-kinds">Door · Window · Other</span></td><td></td><td></td><td></td><td></td><td></td></tr>').join('')}</tbody></table></section>`] : [];
    return { theme: 'cover', measure: true, head: D.fullHead('Wall measure sheet', x.project || ' ', []), run: D.runHead(title, x.level ? 'Wall measure sheet, ' + x.level : 'Wall measure sheet'), foot: D.footFull(false), flow, bottom: '', after, number: title };
  };
  W.print = x => {
    const j = x.jobId && st.get(x.jobId);
    App.Docs.preview(x.project ? `${x.project} wall measure sheet` : 'Wall measure sheet', W.spec(x), { pdfName: `${x.project ? x.project + ' ' : ''}Wall measure sheet${x.level ? ' ' + x.level : ''}.pdf`.replace(/[\\/:*?"<>|]+/g, '-') });
    if (j) st.log(j, `Wall measure sheet printed${x.level ? ' (' + x.level + ')' : ''}`);
  };
  A.wallMs = () => W.open();
  A.wallMsJob = () => { const j = App.cur; if (!j) return W.open(); W.open({ jobId: j.id, project: j.heading || '', client: j.client.company || j.client.name || '', site: j.siteAddress || '' }); };
})();
