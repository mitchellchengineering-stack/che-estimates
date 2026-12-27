/* Team: SOPs, training records and sign-offs for each machine and task.
   Documents (edit every word, with versions), People (each person's page, signed copies saved to their Drive folder),
   a matrix of who can use what, licences, and the PDFs: SOP and training record, wall cover, induction checklist,
   PPE issue record, the training and SOP manual, authorised operator lists and each person's training record. */
(() => {
  const e = App.esc, A = App.actions, st = App.store, S = () => st.s();
  const T = App.Team = {};
  const col = k => (st.data[k] = st.data[k] || []);
  const live = k => col(k).filter(x => !x.deleted);
  const save = x => { x.updatedAt = Date.now(); st.touch(x); st.save(); };
  const lines = t => String(t || '').split('\n').map(s => s.trim()).filter(Boolean);
  const fdate = d => d ? App.fmtShort(String(d).slice(0, 10)) : '';
  T.PPE = { glasses: 'Safety glasses', hearing: 'Hearing protection', gloves: 'Gloves', boots: 'Steel-capped boots', hivis: 'Hi-vis', face: 'Face shield', hardhat: 'Hard hat', dust: 'Dust mask' };
  T.trainers = () => (S().team && S().team.trainers) || ['Mitchell', 'Davin', 'Jamie'];
  const GROUPS = ['New starters', 'Machines', 'Tasks and site'];
  const STAT = { competent: ['Competent', 'ok'], supervised: ['Supervised', 'warn'], signed: ['Signed', 'ok'], resign: ['Needs signing again', 'bad'], none: ['Not trained', ''] };

  /* ---------- data ---------- */
  T.docs = () => {
    const d = col('tdocs');
    (window.TEAM_SEED || []).forEach(s => {
      const have = d.find(x => x.id === s.id);
      if (!have) { const x = App.clone(s); x.createdAt = Date.now(); x.history = []; d.push(x); st.touch(x); }
      /* a newer starting version replaces one you haven't edited yet (anything you've edited is left alone) */
      else if (!(have.history || []).length && (have.seedRev || 1) < (s.seedRev || 1)) { const keep = { createdAt: have.createdAt }; Object.keys(have).forEach(k => delete have[k]); Object.assign(have, App.clone(s), keep, { history: [] }); have.updatedAt = Date.now(); st.touch(have); }
    });
    T.seedPeople();
    return d.filter(x => !x.deleted).sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || (a.order || 0) - (b.order || 0) || col('tdocs').indexOf(a) - col('tdocs').indexOf(b));
  };
  T.doc = id => col('tdocs').find(x => x.id === id);
  /* Davin is the only one with a forklift licence: put it on his file (once) */
  T.seedPeople = () => {
    const staff = col('staff'); if (staff.some(x => x.seedForklift)) return;
    let dv = staff.find(x => !x.deleted && /^davin/i.test(String(x.name || '')));
    if (!dv) { dv = { id: 'staff-davin', name: 'Davin Barham', role: 'Operations Manager', tickets: [], createdAt: Date.now() }; if (staff.some(x => x.id === dv.id)) return; staff.push(dv); }
    dv.tickets = dv.tickets || [];
    if (!dv.tickets.some(t => /forklift/i.test(t.name))) dv.tickets.push({ name: 'Forklift (F endorsement)', expiry: '', note: 'The only one with a forklift licence. Upload a photo of the licence here.' });
    dv.seedForklift = true; save(dv);
  };
  /* one line per machine a document applies to (both Howick 90s share an SOP but are signed off separately) */
  T.units = () => T.docs().flatMap(d => (d.applies && d.applies.length ? d.applies : ['']).map(m => ({ key: d.id + '|' + m, doc: d, machine: m, label: m || d.title, short: m || (d.short || d.title.replace(/ \(.*\)/, '').split(',')[0]) })));
  T.people = () => live('staff').sort((a, b) => String(a.name).localeCompare(String(b.name)));
  T.person = id => col('staff').find(x => x.id === id);
  T.signsFor = (pid, docId, machine) => live('tsigns').filter(s => s.personId === pid && s.docId === docId && (s.machine || '') === (machine || '')).sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.createdAt - a.createdAt);
  T.status = (p, u) => {
    const s = T.signsFor(p.id, u.doc.id, u.machine)[0];
    if (!s) return { k: 'none' };
    if (u.doc.resignFrom && (s.version || 1) < u.doc.resignFrom) return { k: 'resign', s };
    return { k: s.status || 'signed', s };
  };
  T.progress = p => { const us = T.units(); const done = us.filter(u => ['competent', 'signed'].includes(T.status(p, u).k)).length; return { done, total: us.length }; };
  const chip = k => `<span class="tag ${STAT[k][1]}">${STAT[k][0]}</span>`;

  /* ---------- views ---------- */
  const tabs = on => `<div class="seg tm-tabs">${[['', 'Documents'], ['people', 'People'], ['matrix', 'Matrix'], ['licences', 'Licences']].map(([k, l]) => `<a class="${on === k ? 'on' : ''}" href="#/team${k ? '/' + k : ''}">${l}</a>`).join('')}</div>`;
  App.views.team = (tab = '', id = '') => {
    T.docs();
    if (tab === 'person' && id) return T.personView(id);
    if (tab === 'doc' && id) return T.editView(id);
    const head = `<div class="page-head"><div><p class="sub" style="margin:0 0 6px">Training, SOPs and sign-offs</p><h1>Team</h1></div><div class="head-actions"><button class="btn" data-act="tmManual">Training and SOP manual (PDF)</button>${tab === 'people' ? '<button class="btn primary" data-act="tmPersonAdd">+ Add a person</button>' : tab === '' ? '<button class="btn primary" data-act="tmDocAdd">+ Add a document</button>' : ''}</div></div>${tabs(tab)}`;
    if (tab === 'people') return head + T.peopleView();
    if (tab === 'matrix') return head + T.matrixView();
    if (tab === 'licences') return head + T.licencesView();
    return head + T.docsView();
  };
  T.docsView = () => {
    const ppl = T.people(); const us = T.units();
    const signed = us.reduce((t, u) => t + ppl.filter(p => ['competent', 'signed'].includes(T.status(p, u).k)).length, 0);
    const resign = us.reduce((t, u) => t + ppl.filter(p => T.status(p, u).k === 'resign').length, 0);
    const stats = [['People', ppl.length, 'Add people as they start'], ['Documents', T.docs().length, `${us.length} to sign each, counting each machine`], ['Signed', `${signed} of ${us.length * ppl.length}`, 'across everyone'], ['Needs signing again', resign, 'an SOP was updated']];
    const row = d => { const n = (d.applies && d.applies.length ? d.applies : ['']).reduce((t, m) => t + ppl.filter(p => ['competent', 'signed'].includes(T.status(p, { doc: d, machine: m }).k)).length, 0); const tot = ppl.length * (d.applies && d.applies.length ? d.applies.length : 1);
      return `<div class="tm-doc"><div><b>${e(d.title)}</b><span class="hint">${e(d.type === 'sop' ? 'SOP and training record' : d.type === 'ppe' ? 'Signed record' : 'Checklist')} · version ${d.version || 1}${d.applies && d.applies.length ? ` · ${e(d.applies.join(', '))}` : ''}</span></div>
        <span class="tag ${tot && n === tot ? 'ok' : 'warn'}">${n} of ${tot} signed</span><span class="row tm-btns"><a class="btn small" href="#/team/doc/${d.id}">Edit</a><button class="btn small" data-act="tmPrintSign" data-id="${d.id}">Print to sign</button>${d.type === 'sop' ? `<button class="btn small" data-act="tmPrintWall" data-id="${d.id}">Print for the wall</button>` : ''}</span></div>`; };
    return `<div class="tm-stats">${stats.map(([a, b, c]) => `<div><span>${a}</span><b>${b}</b><em>${c}</em></div>`).join('')}</div>
      ${GROUPS.map(g => { const ds = T.docs().filter(d => d.group === g); return ds.length ? `<h3 class="tm-group">${e(g)}</h3>${ds.map(row).join('')}` : ''; }).join('')}
      <p class="hint" style="margin-top:14px">These are first drafts. Check each one against how you run your machines and the manufacturers' manuals, and edit any wording with Edit.</p>`;
  };
  T.peopleView = () => {
    const ppl = T.people();
    if (!ppl.length) return `<div class="empty"><h2>No one yet</h2><p>Add people as they start. Each gets their own folder in Drive.</p><button class="btn primary" data-act="tmPersonAdd">+ Add a person</button></div>`;
    return `<section class="card">${ppl.map(p => { const g = T.progress(p); return `<a class="tm-person" href="#/team/person/${p.id}"><span class="tm-av">${e(String(p.name || '?').split(' ').map(w => w[0]).slice(0, 2).join(''))}</span><span><b>${e(p.name)}</b><span class="hint">${e([p.role, p.started ? 'started ' + fdate(p.started) : ''].filter(Boolean).join(' · '))}</span></span><span class="tm-prog"><b>${g.done} of ${g.total} signed</b><i><i style="width:${g.total ? g.done / g.total * 100 : 0}%"></i></i></span><span class="btn small">Open</span></a>`; }).join('')}</section>`;
  };
  T.personView = id => {
    const p = T.person(id); if (!p) return '<div class="empty"><h2>Not found</h2></div>';
    const g = T.progress(p);
    const rows = T.units().map(u => { const s = T.status(p, u); return `<tr><td><b>${e(u.label)}</b>${u.machine ? `<div class="hint">${e(u.doc.title)}</div>` : ''}</td><td>${chip(s.k)}</td><td>${s.s ? `${fdate(s.s.date)}${s.k === 'resign' ? ` (v${s.s.version || 1})` : ''}` : ''}</td><td>${e(s.s ? s.s.trainer || '' : '')}</td>
      <td class="r tm-act">${s.s && s.s.fileId ? `<a class="btn small" href="https://drive.google.com/file/d/${e(s.s.fileId)}/view" target="_blank" rel="noopener">View</a>` : ''}<button class="btn small" data-act="tmPrintSign" data-id="${u.doc.id}" data-m="${e(u.machine)}" data-p="${p.id}">${s.k === 'resign' ? `Print v${u.doc.version} to sign` : 'Print to sign'}</button><button class="btn small ${s.k === 'none' || s.k === 'resign' ? 'primary' : ''}" data-act="tmSignAdd" data-id="${u.doc.id}" data-m="${e(u.machine)}" data-p="${p.id}">${s.s ? 'Record again' : 'Record signed copy'}</button></td></tr>`; }).join('');
    const talks = (st.data.talks || []).filter(t => !t.deleted && (t.attendees || []).includes(p.name)).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 8);
    const tk = (p.tickets || []).filter(t => !t.na);
    return `<div class="page-head"><div><p class="sub" style="margin:0 0 6px"><a href="#/team/people">Team</a></p><h1>${e(p.name)}</h1><p class="sub">${e([p.role, p.started ? 'started ' + fdate(p.started) : '', `${g.done} of ${g.total} signed`].filter(Boolean).join(' · '))}</p></div>
      <div class="head-actions"><button class="btn" data-act="tmPersonEdit" data-id="${p.id}">Edit</button><button class="btn" data-act="tmPersonPdf" data-id="${p.id}">Print training record</button>${st.mode === 'drive' ? `<button class="btn" data-act="tmFolder" data-id="${p.id}">Drive folder</button>` : ''}</div></div>
      <section class="card"><h3>Documents</h3><div class="table-scroll"><table class="wtable"><thead><tr><th>Document</th><th>Status</th><th>Signed</th><th>Trainer</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="hint">Print it, have it signed by them and the trainer, then <b>Record signed copy</b> and add a photo or scan. It's saved in Drive under Team / ${e(p.name)}.</p></section>
      <div class="tm-two"><section class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Licences and tickets</h3><button class="btn small" data-act="tmLicAdd" data-id="${p.id}">+ Add</button></div>
        ${tk.length ? `<table class="wtable"><tbody>${tk.map((t, i) => `<tr><td><b>${e(t.name)}</b>${t.note ? `<div class="hint">${e(t.note)}</div>` : ''}</td><td>${t.expiry ? 'Expires ' + fdate(t.expiry) : 'No expiry'}</td><td>${T.licTag(t)}</td><td class="r">${t.fileId ? `<a class="btn small" href="https://drive.google.com/file/d/${e(t.fileId)}/view" target="_blank" rel="noopener">Card</a>` : ''}<button class="icon-btn" data-act="tmLicAdd" data-id="${p.id}" data-i="${(p.tickets || []).indexOf(t)}" aria-label="Edit">✎</button></td></tr>`).join('')}</tbody></table>` : '<p class="hint">None recorded.</p>'}</section>
      <section class="card"><h3>Toolbox talks attended</h3>${talks.length ? `<table class="wtable"><tbody>${talks.map(t => `<tr><td>${e(t.topic || t.title || 'Toolbox talk')}</td><td class="r">${fdate(t.date)}</td></tr>`).join('')}</tbody></table>` : '<p class="hint">None recorded in Health and safety yet.</p>'}</section></div>`;
  };
  T.licTag = t => { if (!t.expiry) return '<span class="tag ok">OK</span>'; const days = (App.parseDate(t.expiry) - App.parseDate(App.today())) / 86400000; return days < 0 ? '<span class="tag bad">Expired</span>' : days <= 30 ? '<span class="tag warn">Due soon</span>' : '<span class="tag ok">OK</span>'; };
  T.matrixView = () => {
    const ppl = T.people(); const us = T.units();
    if (!ppl.length) return '<div class="empty"><h2>No one yet</h2><p>Add people on the People tab.</p></div>';
    const sym = { competent: ['✓', 'ok'], signed: ['✓', 'ok'], supervised: ['◐', 'warn'], resign: ['!', 'bad'], none: ['–', ''] };
    const machines = [...new Set(us.filter(u => u.machine).map(u => u.machine))];
    return `<section class="card"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h3 style="margin:0">Who can use what</h3><span class="row" style="gap:6px"><select id="tm-opm" aria-label="Machine">${machines.map(m => App.opt(m, m, '')).join('')}</select><button class="btn small" data-act="tmOpList">Print authorised operator list</button></span></div>
      <div class="table-scroll"><table class="tm-matrix"><thead><tr><th>Person</th>${us.map(u => `<th title="${e(u.label)}">${e(u.short)}</th>`).join('')}</tr></thead><tbody>${ppl.map(p => `<tr><td><a href="#/team/person/${p.id}"><b>${e(p.name)}</b></a></td>${us.map(u => { const k = T.status(p, u).k; return `<td><span class="tm-cell ${sym[k][1]}" title="${e(u.label)}: ${STAT[k][0]}">${sym[k][0]}</span></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="hint">✓ Competent or signed &#160; ◐ Trained, still supervised &#160; ! Needs signing again (SOP updated) &#160; – Not trained, not allowed to use it</p></section>`;
  };
  T.licencesView = () => {
    const rows = T.people().flatMap(p => (p.tickets || []).filter(t => !t.na).map(t => ({ p, t }))).sort((a, b) => String(a.t.expiry || '9999').localeCompare(String(b.t.expiry || '9999')));
    return `<section class="card"><h3>Licences and tickets</h3>${rows.length ? `<table class="wtable"><thead><tr><th>Person</th><th>Licence</th><th>Expires</th><th></th></tr></thead><tbody>${rows.map(({ p, t }) => `<tr><td><a href="#/team/person/${p.id}"><b>${e(p.name)}</b></a></td><td>${e(t.name)}${t.note ? `<div class="hint">${e(t.note)}</div>` : ''}</td><td>${t.expiry ? fdate(t.expiry) : 'No expiry'}</td><td>${T.licTag(t)}</td></tr>`).join('')}</tbody></table>` : '<p class="hint">Add licences (forklift, driver licence, first aid…) on each person\'s page.</p>'}<p class="hint">Expiring ones show on Needs you a month before.</p></section>`;
  };

  /* ---------- editing a document (every word), with versions ---------- */
  T.coverOf = (d, m) => { const c = d.cover || {}; const never = (d.sections || []).find(s => /^never/i.test(s.h)); return {
    title: c.title || m || d.title, sub: c.sub != null ? c.sub : (m ? `${d.title}${d.sub ? ' · ' + d.sub : ''}` : d.sub || ''),
    banner: c.banner || (d.group === 'Machines' ? 'Only trained and authorised people may use this machine.' : 'Only do this once you have been shown how to do it safely.'),
    ppe: c.ppe || d.ppe || [], never: c.never != null ? lines(c.never).slice(0, 4) : lines(never && never.text).slice(0, 3),
    emergency: c.emergency || 'Hit the emergency stop. Tell your supervisor. Call 111 if needed.',
    jam: c.jam || (d.group === 'Machines' ? 'Stop it, isolate it, and lock it out.' : 'Stop, make it safe, and tell your supervisor.'), jamH: c.jamH || (d.group === 'Machines' ? 'Before clearing a jam or cleaning' : 'If something goes wrong') }; };
  T.editView = id => {
    const d = T.doc(id); if (!d) return '<div class="empty"><h2>Not found</h2></div>';
    const tab = App.state.tmEditTab || 'sop'; const cv = T.coverOf(d, (d.applies || [])[0] || '');
    const ta = (l, k, v, rows = 3, hint = '') => `<label class="fld"><span>${e(l)}${hint ? ` <em class="hint">${e(hint)}</em>` : ''}</span><textarea data-tm="${k}" rows="${rows}">${e(v || '')}</textarea></label>`;
    const inp = (l, k, v, hint = '') => `<label class="fld"><span>${e(l)}${hint ? ` <em class="hint">${e(hint)}</em>` : ''}</span><input data-tm="${k}" value="${e(v || '')}"></label>`;
    const secs = (d.sections || []).map((s, i) => `<div class="tm-sec"><div class="row" style="gap:8px"><input data-tm="sec.${i}.h" value="${e(s.h)}" aria-label="Section heading" style="font-weight:700"><select data-tm="sec.${i}.kind" aria-label="Style">${[['ul', 'Bullet points'], ['ol', 'Numbered steps'], ['p', 'A paragraph']].map(([k, l]) => App.opt(k, l, s.kind)).join('')}</select><button class="icon-btn" data-act="tmSecDel" data-i="${i}" aria-label="Remove section">✕</button></div><textarea data-tm="sec.${i}.text" rows="${Math.min(9, Math.max(2, lines(s.text).length + 1))}">${e(s.text)}</textarea></div>`).join('');
    const sopTab = `<div class="grid2">${inp('Title', 'title', d.title)}${inp('Under the title', 'sub', d.sub)}</div>
      <div class="grid2">${inp('Applies to (machines, separated by commas)', 'applies', (d.applies || []).join(', '), 'each gets its own sign-off, cover and operator list')}<label class="fld"><span>Group</span><select data-tm="group">${GROUPS.map(g => App.opt(g, g, d.group)).join('')}</select></label></div>
      <p class="hint">One point per line. Numbered steps are numbered for you when printed.</p>${secs}<button class="btn small ghost" data-act="tmSecAdd">+ Add a section</button>`;
    const trTab = d.type === 'sop' ? `${ta('Skills they must show', 'skills', d.skills, 8, 'one per line, each gets Shown, Supervised and Competent boxes')}${ta('Employee declaration', 'declEmp', d.declEmp || T.DECL_EMP, 3)}${ta('Trainer declaration', 'declTr', d.declTr || T.DECL_TR, 2)}${inp('Who can sign as trainer', 'trainers', (d.trainers || T.trainers()).join(', '))}`
      : `${ta('Declaration', 'declEmp', d.declEmp, 3)}${inp('Who can sign', 'trainers', (d.trainers || T.trainers()).join(', '))}`;
    const cvTab = `<div class="grid2">${inp('Big title', 'cv.title', (d.cover || {}).title || '', `blank = the machine name (${cv.title})`)}${inp('Under the title', 'cv.sub', (d.cover || {}).sub != null ? d.cover.sub : '', 'blank = automatic')}</div>${inp('Banner', 'cv.banner', cv.banner)}
      <div class="fld"><span>PPE icons to show</span><div class="tm-ppe">${Object.entries(T.PPE).map(([k, l]) => `<label class="check"><input type="checkbox" data-tm-ppe="${k}" ${cv.ppe.includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}</div></div>
      ${ta('Never (the big rules on the cover)', 'cv.never', cv.never.join('\n'), 4, 'up to 4, one per line')}
      <div class="grid2">${ta('In an emergency', 'cv.emergency', cv.emergency, 2)}<div>${inp('Second box heading', 'cv.jamH', cv.jamH)}${ta('Second box', 'cv.jam', cv.jam, 2)}</div></div>`;
    const t2 = d.type === 'sop' ? [['sop', 'SOP'], ['tr', 'Training record'], ['cv', 'Wall cover']] : [['sop', 'Checklist'], ['tr', 'Declaration']];
    return `<div class="page-head"><div><p class="sub" style="margin:0 0 6px"><a href="#/team">Team</a></p><h1>Edit: ${e(d.title)}</h1><p class="sub">Version ${d.version || 1}${(d.history || []).length ? ` · ${d.history.length} earlier version${d.history.length === 1 ? '' : 's'} kept` : ''}</p></div>
      <div class="head-actions"><button class="btn" data-act="tmPreview" data-id="${d.id}">Preview PDF</button>${d.type === 'sop' ? `<button class="btn" data-act="tmPreviewWall" data-id="${d.id}">Preview wall cover</button>` : ''}</div></div>
      <section class="card tm-edit" data-doc="${d.id}"><div class="seg tm-tabs">${t2.map(([k, l]) => `<a class="${tab === k ? 'on' : ''}" data-act="tmEditTab" data-k="${k}">${l}</a>`).join('')}</div>
        <div class="tm-pane" ${tab === 'sop' ? '' : 'hidden'}>${sopTab}</div><div class="tm-pane" ${tab === 'tr' ? '' : 'hidden'}>${trTab}</div>${d.type === 'sop' ? `<div class="tm-pane" ${tab === 'cv' ? '' : 'hidden'}>${cvTab}</div>` : ''}
        <div class="tm-save"><label class="check"><input type="checkbox" id="tm-resign"> Ask everyone who signed version ${d.version || 1} to sign the new version</label><span class="row" style="gap:8px"><a class="btn ghost" href="#/team">Cancel</a>${d.custom ? `<button class="btn ghost danger-text" data-act="tmDocDel" data-id="${d.id}">Delete</button>` : ''}<button class="btn primary" data-act="tmSave" data-id="${d.id}">Save version ${(d.version || 1) + 1}</button></span></div></section>`;
  };
  T.DECL_EMP = "I have been trained on this and shown this SOP. I understand it and will follow it. I won't do anything I haven't been trained for, and I'll tell my supervisor straight away if I'm unsure or something is unsafe.";
  T.DECL_TR = 'I have trained this person and seen them do the skills ticked above.';
  /* read the edit screen into a copy of the document (all tabs, even hidden ones) */
  T.readEdit = d => {
    const box = document.querySelector('.tm-edit'); const x = App.clone(d); if (!box) return x;
    box.querySelectorAll('[data-tm]').forEach(el => {
      const k = el.dataset.tm, v = el.value;
      if (k.startsWith('sec.')) { const [, i, f] = k.split('.'); x.sections[+i][f] = f === 'text' ? v.replace(/\r/g, '') : v; }
      else if (k.startsWith('cv.')) { x.cover = x.cover || {}; const f = k.slice(3); if (f === 'title' || f === 'sub') { if (v.trim()) x.cover[f] = v.trim(); else delete x.cover[f]; } else x.cover[f] = v.replace(/\r/g, ''); }
      else if (k === 'applies') x.applies = v.split(',').map(s => s.trim()).filter(Boolean);
      else if (k === 'trainers') x.trainers = v.split(',').map(s => s.trim()).filter(Boolean);
      else x[k] = v.replace(/\r/g, '');
    });
    if (x.type === 'sop') { x.cover = x.cover || {}; x.cover.ppe = [...box.querySelectorAll('[data-tm-ppe]')].filter(c => c.checked).map(c => c.dataset.tmPpe); }
    return x;
  };
  A.tmEditTab = el => { const d = T.doc(document.querySelector('.tm-edit').dataset.doc); const x = T.readEdit(d); Object.assign(App.state, { tmDraft: { id: d.id, x }, tmEditTab: el.dataset.k }); document.querySelectorAll('.tm-tabs a').forEach(a => a.classList.toggle('on', a === el)); const panes = document.querySelectorAll('.tm-pane'); const order = ['sop', 'tr', 'cv']; panes.forEach((p, i) => p.hidden = order[i] !== el.dataset.k); };
  A.tmSecAdd = () => { const box = document.querySelector('.tm-edit'); const d = T.doc(box.dataset.doc); const x = T.readEdit(d); x.sections.push({ h: 'New section', kind: 'ul', text: '' }); Object.assign(d, { _draftSections: x.sections }); d.sections = x.sections; App.refresh(); };
  A.tmSecDel = el => { const box = document.querySelector('.tm-edit'); const d = T.doc(box.dataset.doc); const x = T.readEdit(d); x.sections.splice(+el.dataset.i, 1); d.sections = x.sections; App.refresh(); };
  A.tmSave = el => {
    const d = T.doc(el.dataset.id); const x = T.readEdit(d);
    if (!String(x.title || '').trim()) return App.toast('Give it a title', 'err');
    const snap = App.clone(d); delete snap.history;
    const changed = JSON.stringify(Object.assign({}, x, { history: 0, version: 0, updatedAt: 0, resignFrom: 0 })) !== JSON.stringify(Object.assign({}, d, { history: 0, version: 0, updatedAt: 0, resignFrom: 0 }));
    if (!changed) { App.toast('Nothing changed'); location.hash = '#/team'; return; }
    x.history = (d.history || []).concat([{ version: d.version || 1, at: Date.now(), by: st.me().name, snap }]).slice(-20);
    x.version = (d.version || 1) + 1; if (document.getElementById('tm-resign') && document.getElementById('tm-resign').checked) x.resignFrom = x.version;
    Object.keys(d).forEach(k => delete d[k]); Object.assign(d, x); save(d);
    App.toast(`Saved version ${d.version}`); location.hash = '#/team';
  };
  A.tmDocAdd = () => {
    const m = App.modal('Add a document', `${App.field('Title', '<input id="nd-t" placeholder="e.g. Welder">')}${App.field('Group', `<select id="nd-g">${GROUPS.map(g => App.opt(g, g, 'Machines')).join('')}</select>`)}${App.field('Applies to (machines, separated by commas)', '<input id="nd-a" placeholder="e.g. Welder 1">')}`, { actions: '<button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" id="nd-ok">Add and edit</button>' });
    m.querySelector('#nd-ok').onclick = () => { const t = m.querySelector('#nd-t').value.trim(); if (!t) return; const d = { id: 'sop-' + App.uid(), type: 'sop', custom: true, title: t, sub: '', group: m.querySelector('#nd-g').value, applies: m.querySelector('#nd-a').value.split(',').map(s => s.trim()).filter(Boolean), version: 1, history: [], ppe: ['glasses', 'gloves', 'boots'],
      sections: [['What it does', 'p'], ['Hazards', 'ul'], ['PPE (must be worn)', 'p'], ['Before you start', 'ol'], ['Using it', 'ol'], ['Stopping, jams and cleaning', 'ol'], ['Never', 'ul']].map(([h, k]) => ({ h, kind: k, text: '' })), skills: 'Can explain the hazards and PPE\nDoes the checks before starting\nUses it safely\nStops it and makes it safe correctly', createdAt: Date.now() };
      col('tdocs').push(d); save(d); App.closeModal(); location.hash = '#/team/doc/' + d.id; };
  };
  A.tmDocDel = async el => { const d = T.doc(el.dataset.id); if (!(await App.confirm(`Delete ${d.title}?`, 'Signed records for it are kept.', 'Delete'))) return; d.deleted = true; save(d); location.hash = '#/team'; };

  /* ---------- people, sign-offs, licences ---------- */
  A.tmPersonAdd = () => A.tmPersonEdit({ dataset: {} });
  A.tmPersonEdit = el => {
    const p0 = el.dataset.id && T.person(el.dataset.id); const p = p0 ? App.clone(p0) : { name: '', role: '', started: App.today(), tickets: [] };
    const m = App.modal(p0 ? 'Edit person' : 'Add a person', `${App.field('Name', `<input id="tp-n" value="${e(p.name)}">`)}<div class="grid2">${App.field('Role', `<input id="tp-r" value="${e(p.role || '')}" placeholder="e.g. Roll former operator">`)}${App.field('Started', `<input id="tp-s" type="date" value="${e(p.started || '')}">`)}</div>`,
      { actions: `<button class="btn ghost" data-act="closeModal">Cancel</button>${p0 ? '<button class="btn ghost danger-text" id="tp-del">Remove</button>' : ''}<button class="btn primary" id="tp-ok">Save</button>` });
    m.querySelector('#tp-ok').onclick = () => { const n = m.querySelector('#tp-n').value.trim(); if (!n) return App.toast('Add their name', 'err');
      const x = p0 || { id: App.uid(), createdAt: Date.now(), tickets: [] }; Object.assign(x, { name: n, role: m.querySelector('#tp-r').value.trim(), started: m.querySelector('#tp-s').value });
      if (!p0) col('staff').push(x); save(x); App.closeModal(); if (!p0) location.hash = '#/team/person/' + x.id; else App.refresh(); };
    const d = m.querySelector('#tp-del'); if (d) d.onclick = async () => { if (!(await App.confirm(`Remove ${p0.name}?`, 'Their signed records and Drive folder are kept.', 'Remove'))) return; p0.deleted = true; save(p0); App.closeModal(); location.hash = '#/team/people'; };
  };
  T.folder = async p => App.G.folder(p.name, await App.G.folder('Team', st.rootId));
  A.tmFolder = async el => { try { const id = await T.folder(T.person(el.dataset.id)); window.open(`https://drive.google.com/drive/folders/${id}`, '_blank', 'noopener'); } catch (er) { App.toast(er.message, 'err'); } };
  A.tmSignAdd = el => {
    const p = T.person(el.dataset.p); const d = T.doc(el.dataset.id); const mach = el.dataset.m || '';
    const opts = d.type === 'sop' ? [['competent', 'Competent on their own'], ['supervised', 'Trained, supervised only']] : [['signed', 'Signed']];
    const m = App.modal(`Record signed copy`, `<p><b>${e(p.name)}</b>: ${e(d.title)}${mach ? ` (${e(mach)})` : ''}, version ${d.version || 1}</p>
      <div class="grid2">${App.field('Result', `<select id="ts-s">${opts.map(([k, l]) => App.opt(k, l, opts[0][0])).join('')}</select>`)}${App.field('Date signed', `<input id="ts-d" type="date" value="${App.today()}">`)}</div>
      ${App.field('Trainer', `<select id="ts-t">${(d.trainers || T.trainers()).map(n => App.opt(n, n, st.me().name.split(' ')[0])).join('')}</select>`)}
      ${App.field('Signed copy (photo, scan or PDF)', '<input id="ts-f" type="file" accept="image/*,application/pdf">')}<p class="hint">${st.mode === 'drive' ? `Saved in Drive under Team / ${e(p.name)}.` : 'Connect Google to save the signed copy in Drive.'}</p>`,
      { actions: '<button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" id="ts-ok">Save</button>' });
    m.querySelector('#ts-ok').onclick = async () => {
      const f = m.querySelector('#ts-f').files[0]; const rec = { id: App.uid(), createdAt: Date.now(), personId: p.id, docId: d.id, machine: mach, version: d.version || 1, status: m.querySelector('#ts-s').value, date: m.querySelector('#ts-d').value || App.today(), trainer: m.querySelector('#ts-t').value, by: st.me().name };
      if (f && st.mode === 'drive') { try { App.toast('Saving the signed copy…'); const ext = (f.name.split('.').pop() || 'pdf').toLowerCase(); const up = await App.G.upload({ name: `${d.title}${mach ? ' (' + mach + ')' : ''} v${rec.version} signed ${rec.date}.${ext}`, parent: await T.folder(p), blob: f, mime: f.type || 'application/octet-stream' }); rec.fileId = up.id; rec.fileName = f.name; } catch (er) { return App.toast('Couldn\'t save the file: ' + er.message, 'err', 6000); } }
      col('tsigns').push(rec); save(rec); App.closeModal(); App.refresh(); App.toast('Recorded');
    };
  };
  A.tmLicAdd = el => {
    const p = T.person(el.dataset.id); const i = el.dataset.i != null ? +el.dataset.i : -1; const t = i >= 0 ? App.clone(p.tickets[i]) : { name: '', expiry: '', note: '' };
    const m = App.modal(i >= 0 ? 'Edit licence' : 'Add a licence', `${App.field('Licence or ticket', `<input id="tl-n" value="${e(t.name)}" list="tl-l" placeholder="e.g. Forklift (F endorsement)"><datalist id="tl-l">${['Forklift (F endorsement)', 'Driver licence, class 1', 'Driver licence, class 2', 'First aid', 'Working at height', 'HIAB / crane'].map(x => `<option value="${x}">`).join('')}</datalist>`)}
      <div class="grid2">${App.field('Expires (blank if it doesn\'t)', `<input id="tl-e" type="date" value="${e(t.expiry || '')}">`)}${App.field('Number or note', `<input id="tl-o" value="${e(t.note || '')}">`)}</div>${App.field('Photo of the card (optional)', '<input id="tl-f" type="file" accept="image/*,application/pdf">')}`,
      { actions: `<button class="btn ghost" data-act="closeModal">Cancel</button>${i >= 0 ? '<button class="btn ghost danger-text" id="tl-del">Remove</button>' : ''}<button class="btn primary" id="tl-ok">Save</button>` });
    m.querySelector('#tl-ok').onclick = async () => { t.name = m.querySelector('#tl-n').value.trim(); if (!t.name) return; t.expiry = m.querySelector('#tl-e').value; t.note = m.querySelector('#tl-o').value.trim();
      const f = m.querySelector('#tl-f').files[0]; if (f && st.mode === 'drive') { try { const up = await App.G.upload({ name: `${t.name} card.${(f.name.split('.').pop() || 'jpg').toLowerCase()}`, parent: await T.folder(p), blob: f, mime: f.type }); t.fileId = up.id; } catch (er) { App.toast(er.message, 'err'); } }
      p.tickets = p.tickets || []; if (i >= 0) p.tickets[i] = t; else p.tickets.push(t); save(p); App.closeModal(); App.refresh(); };
    const dl = m.querySelector('#tl-del'); if (dl) dl.onclick = () => { p.tickets.splice(i, 1); save(p); App.closeModal(); App.refresh(); };
  };

  /* ---------- PDFs ---------- */
  const D = () => App.Docs;
  T.body = d => {
    const out = []; (d.sections || []).forEach(s => { const ls = s.kind === 'p' ? [String(s.text || '').trim()].filter(Boolean) : lines(s.text); if (!ls.length) return;
      out.push(`<p class="sop-h grp">${e(s.h)}</p>`); ls.forEach((l, i) => out.push(s.kind === 'p' ? `<p class="sop-p">${e(l)}</p>` : `<p class="sop-li ${s.kind}"><span>${s.kind === 'ol' ? (i + 1) + '.' : '•'}</span>${e(l)}</p>`)); });
    return `<section class="blk sop-body"><div data-items>${out.join('')}</div></section>`;
  };
  const sigs = labels => `<div class="sop-sigs">${labels.map(l => `<div><div class="line"></div><span>${e(l)}</span></div>`).join('')}</div>`;
  const boxes = items => `<div class="sop-boxes">${items.map(([l, v]) => `<div><p class="l">${e(l)}</p><p class="v">${e(v || '')}</p></div>`).join('')}</div>`;
  T.trainSection = (d, m, p) => {
    const sk = lines(d.skills);
    return `<section class="blk sop-tr"><h2 class="h2" data-title="Training record">Training record</h2>${boxes([['Employee', p ? p.name : ''], [d.group === 'Machines' ? 'Machine' : 'Task', m || d.title], ['Trainer', '']])}
      <p class="sop-h">What they can do</p><table class="sop-sk"><thead><tr><th>Skill</th><th>Shown</th><th>Supervised</th><th>Competent</th><th>Trainer initials</th></tr></thead><tbody>${sk.map(s => `<tr><td>${e(s)}</td><td>☐</td><td>☐</td><td>☐</td><td></td></tr>`).join('')}</tbody></table>
      <p class="sop-h">Result</p><div class="sop-res"><span>☐ Trained, supervised only</span><span>☐ Competent on their own</span><span>☐ Needs more training</span></div>
      <p class="sop-h">Employee</p><p class="sop-p">${e(d.declEmp || T.DECL_EMP)}</p>${sigs(['Employee name', 'Employee signature', 'Date'])}
      <p class="sop-h">Trainer</p><p class="sop-p">${e(d.declTr || T.DECL_TR)}</p>${sigs([`Trainer name (${(d.trainers || T.trainers()).join(', ')})`, 'Trainer signature', 'Date'])}</section>`;
  };
  T.formSection = (d, p) => {
    if (d.type === 'ppe') { const items = lines((d.sections[0] || {}).text).concat(['Other:', 'Other:']);
      return `<section class="blk sop-tr">${boxes([['Name', p ? p.name : ''], ['Date', '']])}<table class="sop-sk sop-ppe"><thead><tr><th>Item</th><th>Size</th><th>Date issued</th><th>Replaced</th><th>Initials</th></tr></thead><tbody>${items.map(i => `<tr><td>${e(i)}</td><td></td><td></td><td></td><td></td></tr>`).join('')}</tbody></table>
        <p class="sop-h">Signed</p><p class="sop-p">${e(d.declEmp || '')}</p>${sigs(['Employee signature', 'Date', 'Issued by'])}</section>`; }
    const groups = (d.sections || []).map(s => `<p class="sop-h">${e(s.h)}</p>${lines(s.text).map(x => `<div class="sop-chk"><span>☐</span><span>${e(x)}</span><span class="ini"></span></div>`).join('')}`).join('');
    return `<section class="blk sop-tr">${boxes([['Name', p ? p.name : ''], ['Role', p ? p.role : ''], ['Start date', p && p.started ? App.fmtLong(p.started) : '']])}<p class="sop-ini-h">Initials</p>${groups}
      <p class="sop-h">Signed</p><p class="sop-p">${e(d.declEmp || '')}</p>${sigs(['Employee signature', 'Date', `Inducted by (${(d.trainers || T.trainers()).join(', ')})`])}</section>`;
  };
  const base = (d, label, number, sub) => ({ head: D().fullHead(label, number, sub ? [['', sub]] : []), run: D().runHead(number, label), foot: D().footFull(false), bottom: '', after: [], number, fill: true, watermark: true });
  T.signSpec = (d, m, p) => {
    const v = `Version ${d.version || 1}`;
    if (d.type !== 'sop') return Object.assign(base(d, d.type === 'ppe' ? 'PPE issue record' : 'Induction checklist', d.title, v), { flow: [T.formSection(d, p)] });
    return Object.assign(base(d, 'Standard operating procedure', d.title, [m, d.sub, v].filter(Boolean).join(' · ')), { flow: [T.body(d)], after: [T.trainSection(d, m, p)], fitFirst: true });
  };
  T.coverSection = (d, m) => {
    const c = T.coverOf(d, m);
    return `<section class="blk sop-cover"><p class="sc-kick">Standard operating procedure</p><h1 class="sc-title">${e(c.title)}</h1>${c.sub ? `<p class="sc-sub">${e(c.sub)}</p>` : ''}
      <div class="sc-banner"><b>${e(c.banner)}</b><span>Check the authorised operator list. If your name isn't on it, ask ${e((d.trainers || T.trainers()).join(', ').replace(/, ([^,]*)$/, ' or $1'))}.</span></div>
      ${c.ppe.length ? `<p class="sc-h">PPE you must wear</p><div class="sc-ppe">${c.ppe.map(k => `<div><span class="sc-ic">${T.ICON[k] || ''}</span><em>${e(T.PPE[k] || k)}</em></div>`).join('')}</div>` : ''}
      ${c.never.length ? `<p class="sc-h">Never</p>${c.never.map(n => `<p class="sc-never"><b>✕</b>${e(n)}</p>`).join('')}` : ''}
      <div class="sc-spacer"></div><div class="sc-box"><div><p class="sc-h2">In an emergency</p><p>${e(c.emergency)}</p></div><div><p class="sc-h2">${e(c.jamH)}</p><p>${e(c.jam)}</p></div></div>
      <p class="sc-foot">Full SOP on the following pages · Version ${d.version || 1} · Approved by ______________________ &#160; Date __________</p></section>`;
  };
  T.wallSpec = (d, m) => ({ head: `<div class="pg-head sc-head"><img class="logo" src="logo.png" alt="CH Engineering, steel framed homes"></div>`, run: D().runHead(m || d.title, 'Standard operating procedure'), foot: D().footFull(false), bottom: '', number: m || d.title, cls: 'sopwall',
    flow: [T.coverSection(d, m)], after: [T.body(d).replace('<section class="blk sop-body">', `<section class="blk sop-body"><h2 class="h2" data-title="${e(d.title)}">${e(d.title)}${m ? ` · ${e(m)}` : ''}</h2>`)] });
  T.ICON = {
    glasses: '<svg viewBox="0 0 64 64"><path d="M6 26h52"/><rect x="9" y="26" width="19" height="14" rx="6"/><rect x="36" y="26" width="19" height="14" rx="6"/><path d="M28 31c2-2 6-2 8 0"/></svg>',
    hearing: '<svg viewBox="0 0 64 64"><path d="M14 36V28a18 18 0 0 1 36 0v8"/><rect x="8" y="34" width="12" height="18" rx="5"/><rect x="44" y="34" width="12" height="18" rx="5"/></svg>',
    gloves: '<svg viewBox="0 0 64 64"><path d="M20 56V30l-6-8a3 3 0 0 1 5-4l5 6V12a3 3 0 0 1 6 0v12V9a3 3 0 0 1 6 0v15V12a3 3 0 0 1 6 0v14V17a3 3 0 0 1 6 0v21c0 9-5 14-11 18z"/></svg>',
    boots: '<svg viewBox="0 0 64 64"><path d="M18 10h16v24l14 6c5 2 8 5 8 10v4H10V22z"/><path d="M10 48h46"/></svg>',
    hivis: '<svg viewBox="0 0 64 64"><path d="M22 8l10 10 10-10 12 8-6 12v28H16V28l-6-12z"/><path d="M16 40h32M16 48h32"/></svg>',
    face: '<svg viewBox="0 0 64 64"><path d="M12 18h40"/><path d="M14 18v22c0 10 8 16 18 16s18-6 18-16V18"/></svg>',
    hardhat: '<svg viewBox="0 0 64 64"><path d="M10 44h44"/><path d="M14 44v-6a18 18 0 0 1 36 0v6"/><path d="M28 20v-4h8v4"/></svg>',
    dust: '<svg viewBox="0 0 64 64"><path d="M14 26c0-4 8-8 18-8s18 4 18 8v8c0 8-8 14-18 14S14 42 14 34z"/><path d="M14 28H6M50 28h8"/></svg>' };
  T.manualSpec = () => {
    const ds = T.docs();
    const toc = GROUPS.map(g => { const x = ds.filter(d => d.group === g); return x.length ? `<p class="sop-h grp">${e(g)}</p>${x.map(d => `<div class="sop-toc"><span>${e(d.title)}${d.applies && d.applies.length ? ` <em>(${e(d.applies.join(', '))})</em>` : ''}</span><span>Version ${d.version || 1}</span></div>`).join('')}` : ''; }).join('');
    return { fill: true, watermark: true, head: D().fullHead('Training and SOP manual', 'Contents', [['As at', App.fmtLong(App.today())], ['Documents', String(ds.length)]]), run: D().runHead('Training and SOP manual', ''), foot: D().footFull(false), bottom: '', number: 'Manual',
      flow: [`<section class="blk sop-body"><div data-items>${toc}</div><p class="sop-p" style="margin-top:12px">Every SOP has a version number. Older versions are kept in Framework, with who signed them and when.</p></section>`],
      after: ds.filter(d => d.type === 'sop').map(d => T.body(d).replace('<section class="blk sop-body">', `<section class="blk sop-body"><h2 class="h2" data-title="${e(d.title)}">${e(d.title)}<span class="hs">Version ${d.version || 1}</span></h2>`)) };
  };
  T.opSpec = mach => {
    const us = T.units().filter(u => u.machine === mach); const u = us[0]; if (!u) return null;
    const ok = T.people().map(p => ({ p, k: T.status(p, u).k })).filter(x => ['competent', 'supervised'].includes(x.k));
    return { head: `<div class="pg-head sc-head"><img class="logo" src="logo.png" alt="CH Engineering, steel framed homes"><p class="sc-kick" style="margin:6px 0 0">Authorised operators</p></div>`, run: '', foot: D().footFull(false), bottom: '', number: mach,
      flow: [`<section class="blk sop-cover"><h1 class="sc-title">${e(mach)}</h1><p class="sc-sub">${e(u.doc.title)}</p><p class="sc-h" style="margin-top:34px">Only these people may use this machine</p>${ok.length ? ok.map(x => `<div class="op-row"><b>${e(x.p.name)}</b><span class="${x.k}">${x.k === 'competent' ? 'Competent' : 'Supervised only'}</span></div>`).join('') : '<p class="sc-sub">No one has been signed off yet.</p>'}
        <div class="sc-spacer"></div><p class="sc-sub" style="font-size:13px">If your name isn't on this list, don't use this machine. Ask ${e(T.trainers().join(', ').replace(/, ([^,]*)$/, ' or $1'))} about training.</p><p class="sc-foot">Printed ${App.fmtLong(App.today())} from Framework. Put it up at the machine and reprint it when it changes.</p></section>`] };
  };
  T.personSpec = p => {
    const rows = T.units().map(u => ({ u, s: T.status(p, u) }));
    const done = rows.filter(r => r.s.k !== 'none'); const none = rows.filter(r => r.s.k === 'none');
    const tk = (p.tickets || []).filter(t => !t.na); const talks = (st.data.talks || []).filter(t => !t.deleted && (t.attendees || []).includes(p.name));
    return { fill: true, watermark: true, head: D().fullHead('Training record', p.name, [['Role', p.role || ''], ['Started', p.started ? App.fmtLong(p.started) : ''], ['Printed', App.fmtLong(App.today())]]), run: D().runHead(p.name, 'Training record'), foot: D().footFull(false), bottom: '', after: [], number: p.name,
      flow: [D().blk(`${D().h2('Signed documents')}<table class="dt"><thead><tr><th>Document</th><th>Version</th><th>Status</th><th>Signed</th><th>Trainer</th></tr></thead><tbody data-items>${done.map(r => `<tr><td>${e(r.u.label)}</td><td>v${r.s.s.version || 1}</td><td>${STAT[r.s.k][0]}</td><td>${fdate(r.s.s.date)}</td><td>${e(r.s.s.trainer || '')}</td></tr>`).join('') || '<tr><td colspan="5">Nothing signed yet.</td></tr>'}</tbody></table>`),
        D().blk(`${D().h2('Not trained on (not allowed to use)')}<p>${none.map(r => e(r.u.label)).join(', ') || 'Nothing. Trained on everything.'}</p>`),
        D().blk(`${D().h2('Licences')}<p>${tk.map(t => `${e(t.name)}${t.expiry ? ` (expires ${fdate(t.expiry)})` : ''}`).join(' · ') || 'None recorded.'}</p>`),
        D().blk(`${D().h2('Toolbox talks')}<p>${talks.map(t => `${e(t.topic || t.title || 'Toolbox talk')} (${fdate(t.date)})`).join(' · ') || 'None recorded.'}</p><p class="cap">Signed copies of each document are in Drive: Team / ${e(p.name)}.</p>`)] };
  };
  const show = (title, spec, file) => App.Docs.preview(title, spec, { pdfName: file + '.pdf' });
  const pickMachine = (d, then) => {
    if (!d.applies || d.applies.length < 2) return then((d.applies || [])[0] || '');
    const m = App.modal('Which machine?', `<div class="row" style="flex-wrap:wrap;gap:8px">${d.applies.map(a => `<button class="btn" data-m="${e(a)}">${e(a)}</button>`).join('')}</div>`);
    m.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { App.closeModal(); then(b.dataset.m); });
  };
  A.tmPrintSign = el => { const d = T.doc(el.dataset.id); const p = el.dataset.p ? T.person(el.dataset.p) : null; const go = m => show(`${d.title}${m ? ' (' + m + ')' : ''}`, T.signSpec(d, m, p), `${d.title}${m ? ' ' + m : ''}${p ? ' ' + p.name : ''} to sign`); if (el.dataset.m != null && el.dataset.p) go(el.dataset.m); else pickMachine(d, go); };
  A.tmPrintWall = el => { const d = T.doc(el.dataset.id); pickMachine(d, m => show(`${m || d.title} wall copy`, T.wallSpec(d, m), `${m || d.title} SOP for the wall`)); };
  A.tmPreview = el => { const d = T.readEdit(T.doc(el.dataset.id)); pickMachine(d, m => show(`Preview: ${d.title}`, T.signSpec(d, m, null), `${d.title} preview`)); };
  A.tmPreviewWall = el => { const d = T.readEdit(T.doc(el.dataset.id)); pickMachine(d, m => show(`Preview: ${m || d.title}`, T.wallSpec(d, m), `${m || d.title} wall preview`)); };
  A.tmManual = () => show('Training and SOP manual', T.manualSpec(), `Training and SOP manual ${App.today()}`);
  A.tmOpList = () => { const m = (document.getElementById('tm-opm') || {}).value; const s = m && T.opSpec(m); if (s) show(`${m} authorised operators`, s, `${m} authorised operators`); };
  A.tmPersonPdf = el => { const p = T.person(el.dataset.id); show(`${p.name} training record`, T.personSpec(p), `${p.name} training record`); };

  /* Needs you: anyone who needs to sign an updated SOP */
  T.needs = () => { const out = []; T.people().forEach(p => { const n = T.units().filter(u => T.status(p, u).k === 'resign').length; if (n) out.push({ lvl: 'amber', t: `${p.name}: ${n} updated SOP${n === 1 ? '' : 's'} to sign`, s: 'Team', b: 'Open', href: `#/team/person/${p.id}` }); }); return out; };
})();
