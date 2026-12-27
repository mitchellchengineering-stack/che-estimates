/* HR: everything about our people in one place.
   People (each person's file), Contracts (casual and full time agreements), Leave, Timesheets,
   Training and SOPs (Team) and Health and safety, with one tab bar across them. */
(() => {
  const e = App.esc, A = App.actions, st = App.store, S = () => st.s();
  const HR = App.HR = App.HR || {};
  const col = k => (st.data[k] = st.data[k] || []);
  const live = k => col(k).filter(x => !x.deleted);
  const save = x => { x.updatedAt = Date.now(); st.touch(x); st.save(); };
  const fdate = d => d ? App.fmtShort(String(d).slice(0, 10)) : '';
  HR.MIN_WAGE = 23.95; /* adult minimum wage from 1 April 2026 */
  HR.SIGNERS = [['Jamie Hodgson', 'Director'], ['Mitchell Hodgson', 'Project Manager'], ['Davin Barham', 'Operations Manager']];
  const KIND = { full: 'Full time', casual: 'Casual' };
  const STATUS = { draft: ['Draft', ''], sent: ['Sent to review', 'blue'], signed: ['Signed', 'ok'], ended: ['Ended', ''] };

  /* the tab bar, shown on every HR page (including Timesheets, Training and SOPs, and Health and safety) */
  HR.TABS = [['people', 'People', '#/hr'], ['contracts', 'Contracts', '#/hr/contracts'], ['leave', 'Leave', '#/hr/leave'], ['timesheets', 'Timesheets', '#/timesheets'], ['training', 'Training and SOPs', '#/team'], ['safety', 'Health and safety', '#/safety']];
  HR.bar = on => `<nav class="hr-bar" aria-label="HR">${HR.TABS.map(([k, l, h]) => `<a class="${k === on ? 'on' : ''}" href="${h}">${l}</a>`).join('')}</nav>`;
  const wrap = (name, on) => { const v = App.views[name]; if (!v || v._hr) return; const w = (...a) => HR.bar(on) + v(...a); w.mount = v.mount; w._hr = true; App.views[name] = w; };
  HR.wrapViews = () => { wrap('team', 'training'); wrap('timesheets', 'timesheets'); wrap('safety', 'safety'); };

  /* ---------- data ---------- */
  HR.people = () => live('staff').sort((a, b) => String(a.name).localeCompare(String(b.name)));
  HR.person = id => col('staff').find(x => x.id === id);
  HR.contracts = () => live('contracts').sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  HR.contract = id => col('contracts').find(x => x.id === id);
  HR.current = p => HR.contracts().filter(c => c.personId === p.id && c.status !== 'ended').sort((a, b) => (b.status === 'signed') - (a.status === 'signed') || (b.createdAt - a.createdAt))[0];
  HR.trialEnd = c => (c && c.kind === 'full' && c.data.trial === 'yes' && c.data.start) ? App.addDays(c.data.start, 89) : '';
  HR.dataFor = c => { const p = HR.person(c.personId) || {}; return Object.assign({ name: p.name || '', address: p.address || '', phone: p.phone || '', email: p.email || '' }, c.data, { signer: c.signer || HR.SIGNERS[0][0], signerTitle: (HR.SIGNERS.find(s => s[0] === (c.signer || HR.SIGNERS[0][0])) || HR.SIGNERS[0])[1] }); };
  HR.folder = async p => App.G.folder(p.name, await App.G.folder('Team', st.rootId));

  /* ---------- views ---------- */
  App.views.hr = (tab = '', id = '') => {
    if (App.Team) App.Team.docs();
    if (tab === 'person' && id) return HR.bar('people') + HR.personView(id);
    if (tab === 'contract' && id) return HR.bar('contracts') + HR.editView(id);
    if (tab === 'contracts') return HR.bar('contracts') + HR.contractsView();
    if (tab === 'leave') return HR.bar('leave') + `<div class="page-head"><div><p class="sub" style="margin:0 0 6px">HR</p><h1>Leave</h1><p class="sub">Sign in to the timesheets as an admin. Leave requests open straight away.</p></div><div class="head-actions"><button class="btn primary" data-act="tsLeave">Apply for annual leave</button></div></div><div class="ts-wrap"><iframe id="ts-frame" title="Leave" src="timesheets.html?embed=1&tab=leave"></iframe></div>`;
    return HR.bar('people') + HR.peopleView();
  };
  HR.peopleView = () => {
    const ppl = HR.people();
    return `<div class="page-head"><div><p class="sub" style="margin:0 0 6px">HR</p><h1>People</h1></div><div class="head-actions"><button class="btn primary" data-act="hrPersonEdit">+ Add a person</button></div></div>
      ${ppl.length ? `<section class="card hr-list">${ppl.map(p => { const c = HR.current(p); const g = App.Team ? App.Team.progress(p) : { done: 0, total: 0 }; const te = HR.trialEnd(c);
        return `<a class="hr-row" href="#/hr/person/${p.id}"><span class="tm-av">${e(String(p.name || '?').split(' ').map(w => w[0]).slice(0, 2).join(''))}</span><span><b>${e(p.name)}</b><span class="hint">${e([p.role, c ? KIND[c.kind] : 'No agreement yet', p.started ? 'started ' + fdate(p.started) : ''].filter(Boolean).join(' · '))}</span></span>
          <span>${c ? `<span class="tag ${STATUS[c.status][1]}">${STATUS[c.status][0]}</span>` : '<span class="tag warn">No agreement</span>'}${te && te >= App.today() ? ` <span class="tag warn">Trial ends ${fdate(te)}</span>` : ''}</span><span class="hint">${g.done} of ${g.total} training</span><span class="btn small">Open</span></a>`; }).join('')}</section>`
        : '<div class="empty"><h2>No one yet</h2><p>Add people as they start. Each has their own file and Drive folder.</p></div>'}`;
  };
  HR.personView = id => {
    const p = HR.person(id); if (!p) return '<div class="empty"><h2>Not found</h2></div>';
    const c = HR.current(p); const te = HR.trialEnd(c); const T = App.Team; const g = T ? T.progress(p) : { done: 0, total: 0 };
    const resign = T ? T.units().filter(u => T.status(p, u).k === 'resign').length : 0;
    const kv = rows => rows.filter(r => r[1]).map(([a, b]) => `<div class="hr-kv"><span>${a}</span><b>${b}</b></div>`).join('');
    const docs = [];
    HR.contracts().filter(x => x.personId === p.id).forEach(x => { if (x.fileId) docs.push([`${KIND[x.kind]} employment agreement, signed`, x.signedDate, x.fileId]); (x.letters || []).forEach(l => { if (l.fileId) docs.push([`Pay rate change to $${App.num(l.rate).toFixed(2)} (letter, signed)`, l.signedDate || l.date, l.fileId]); }); });
    live('tsigns').filter(s => s.personId === p.id && s.fileId).forEach(s => { const d = T && T.doc(s.docId); docs.push([`${d ? d.title : 'Document'}${s.machine ? ' (' + s.machine + ')' : ''}, signed`, s.date, s.fileId]); });
    docs.sort((a, b) => String(b[1]).localeCompare(String(a[1])));
    const tk = (p.tickets || []).filter(t => !t.na);
    return `<div class="page-head"><div><p class="sub" style="margin:0 0 6px"><a href="#/hr">HR</a> · People</p><h1>${e(p.name)}</h1><p class="sub">${e([p.role, c ? `${KIND[c.kind].toLowerCase()} employee` : '', p.started ? 'started ' + fdate(p.started) : ''].filter(Boolean).join(' · '))}</p></div>
      <div class="head-actions">${st.mode === 'drive' ? `<button class="btn" data-act="hrFolder" data-id="${p.id}">Drive folder</button>` : ''}<button class="btn" data-act="hrPersonEdit" data-id="${p.id}">Edit details</button></div></div>
      <div class="hr-grid"><section class="card"><h3>Employment agreement</h3>
        ${c ? kv([['Agreement', `${KIND[c.kind]} employment agreement`], ['Status', `<span class="tag ${STATUS[c.status][1]}">${STATUS[c.status][0]}${c.status === 'signed' && c.signedDate ? ' ' + fdate(c.signedDate) : ''}</span>`], ['Hourly rate', c.data.rate ? `$${App.num(c.data.rate).toFixed(2)}` : '<span class="tag warn">Not set</span>'], ['Hours', e(c.data.hours || '')], ['Trial period', te ? `<span class="tag ${te >= App.today() ? 'warn' : ''}">${te >= App.today() ? `Ends ${fdate(te)}: decide by then` : `Ended ${fdate(te)}`}</span>` : ''], ['Notice', c.kind === 'full' ? e(`By them: ${c.data.noticeEmp}. By us: ${c.data.noticeEr}`) : '']])
          + `<div class="row hr-btns"><a class="btn small" href="#/hr/contract/${c.id}">Open</a>${c.fileId ? `<a class="btn small" href="https://drive.google.com/file/d/${e(c.fileId)}/view" target="_blank" rel="noopener">View signed copy</a>` : ''}${c.status === 'signed' ? `<button class="btn small" data-act="hrRate" data-id="${c.id}">Change pay rate</button>` : ''}<button class="btn small" data-act="hrNew" data-p="${p.id}">New agreement</button></div>`
          : `<p class="hint">No agreement yet.</p><div class="row hr-btns"><button class="btn primary small" data-act="hrNew" data-p="${p.id}">New agreement</button></div>`}</section>
        <div class="hr-side"><section class="card"><h3>Training and SOPs</h3><p><b>${g.done} of ${g.total}</b> signed${resign ? ` · ${resign} need signing again` : ''}</p><div class="hr-prog"><i style="width:${g.total ? g.done / g.total * 100 : 0}%"></i></div><a class="btn small" href="#/team/person/${p.id}" style="margin-top:10px">Training record</a></section>
          <section class="card"><h3>Licences</h3>${tk.length ? tk.map(t => `<div class="hr-kv"><span>${e(t.name)}</span><b>${t.expiry ? 'Expires ' + fdate(t.expiry) + ' ' : ''}${T ? T.licTag(t) : ''}</b></div>`).join('') : '<p class="hint">None recorded.</p>'}<a class="btn small" href="#/team/person/${p.id}" style="margin-top:10px">Manage licences</a></section>
          <section class="card"><h3>Leave</h3><p class="hint">Leave requests and approvals are in the Leave tab.</p><a class="btn small" href="#/hr/leave">Leave</a></section></div></div>
      <section class="card"><h3>Documents in ${e(p.name.split(' ')[0])}'s folder</h3>${docs.length ? `<table class="wtable"><tbody>${docs.map(([t, d, f]) => `<tr><td>${e(t)}</td><td>${fdate(d)}</td><td class="r"><a class="btn small" href="https://drive.google.com/file/d/${e(f)}/view" target="_blank" rel="noopener">View</a></td></tr>`).join('')}</tbody></table>` : '<p class="hint">Signed agreements, letters and training records appear here once they\'re recorded.</p>'}</section>`;
  };
  HR.contractsView = () => {
    const cs = HR.contracts();
    return `<div class="page-head"><div><p class="sub" style="margin:0 0 6px">HR</p><h1>Contracts</h1></div><div class="head-actions"><button class="btn primary" data-act="hrNew">+ New agreement</button></div></div>
      ${cs.length ? `<section class="card"><div class="table-scroll"><table class="wtable"><thead><tr><th>Employee</th><th>Agreement</th><th class="r">Rate</th><th>Start</th><th>Status</th><th></th></tr></thead><tbody>${cs.map(c => { const p = HR.person(c.personId) || { name: '(removed)' }; return `<tr><td><b>${e(p.name)}</b></td><td>${KIND[c.kind]}</td><td class="r">${c.data.rate ? '$' + App.num(c.data.rate).toFixed(2) : '-'}</td><td>${fdate(c.data.start)}</td><td><span class="tag ${STATUS[c.status][1]}">${STATUS[c.status][0]}</span></td><td class="r"><a class="btn small" href="#/hr/contract/${c.id}">Open</a></td></tr>`; }).join('')}</tbody></table></div></section>`
        : '<div class="empty"><h2>No agreements yet</h2><p>Make a full time or casual agreement for anyone in People.</p></div>'}`;
  };
  HR.editView = id => {
    const c = HR.contract(id); if (!c) return '<div class="empty"><h2>Not found</h2></div>';
    const p = HR.person(c.personId) || {}; const d = c.data; const locked = c.status === 'signed';
    const f = (l, k, hint = '') => `<label class="fld"><span>${e(l)}${hint ? ` <em class="hint">${e(hint)}</em>` : ''}</span><input data-hrk="${k}" value="${e(d[k] || '')}" ${locked ? 'disabled' : ''}></label>`;
    const low = d.rate && App.num(d.rate) < HR.MIN_WAGE;
    return `<div class="page-head"><div><p class="sub" style="margin:0 0 6px"><a href="#/hr/contracts">Contracts</a></p><h1>${e(p.name || '')}: ${KIND[c.kind].toLowerCase()} agreement</h1><p class="sub"><span class="tag ${STATUS[c.status][1]}">${STATUS[c.status][0]}</span></p></div>
      <div class="head-actions"><button class="btn" data-act="hrPreview" data-id="${c.id}">Preview PDF</button>${locked ? '' : `<button class="btn" data-act="hrEmail" data-id="${c.id}">Email to ${e((p.name || 'them').split(' ')[0])} to review</button>`}<button class="btn primary" data-act="hrSigned" data-id="${c.id}">${locked ? 'Replace signed copy' : 'Record signed copy'}</button></div></div>
      <section class="card hr-edit" data-id="${c.id}">${locked ? '<p class="hint">This agreement is signed, so it can\'t be changed. Use Change pay rate for a rise, or make a new agreement.</p>' : ''}
        <div class="grid2">${f('Position', 'position')}${f('Reports to', 'reportsTo')}<label class="fld"><span>Start date</span><input type="date" data-hrk="start" value="${e(d.start || '')}" ${locked ? 'disabled' : ''}></label>${f('Hourly rate ($ before tax)', 'rate', `minimum wage $${HR.MIN_WAGE.toFixed(2)}`)}</div>
        ${low ? `<p class="tag bad" style="display:inline-block">That's below the adult minimum wage of $${HR.MIN_WAGE.toFixed(2)} an hour.</p>` : ''}
        ${f('Place of work', 'place')}${f(c.kind === 'casual' ? 'Hours' : 'Guaranteed hours and usual days', 'hours')}${f('Pay', 'payFreq')}
        <div class="grid2">${c.kind === 'full' ? `<label class="fld"><span>Trial period</span><select data-hrk="trial" ${locked ? 'disabled' : ''}>${App.opt('yes', '90-day trial period (must be signed before day one)', d.trial)}${App.opt('no', 'No trial period', d.trial)}</select></label>${f('Notice by the employee', 'noticeEmp')}${f('Notice by us', 'noticeEr')}` : f('Notice to cancel a shift', 'shiftCancel')}${f('KiwiSaver', 'kiwisaver')}${f('Tools and PPE', 'tools')}${f('Allowances', 'allowances')}
          <label class="fld"><span>Signed for the company by</span><select data-hrsigner ${locked ? 'disabled' : ''}>${HR.SIGNERS.map(([n, t]) => App.opt(n, `${n}, ${t}`, c.signer || HR.SIGNERS[0][0])).join('')}</select></label></div>
        <p class="hint">Their name, address, phone and email come from their details in People. The terms are the same for everyone on this kind of agreement.</p>
        ${locked ? '' : `<div class="row" style="justify-content:space-between;margin-top:10px"><button class="btn ghost danger-text" data-act="hrDel" data-id="${c.id}">Delete draft</button><button class="btn primary" data-act="hrSave" data-id="${c.id}">Save</button></div>`}</section>`;
  };

  /* ---------- actions ---------- */
  A.hrPersonEdit = el => {
    const p0 = el.dataset.id && HR.person(el.dataset.id); const p = p0 ? App.clone(p0) : { name: '', role: '', started: App.today() };
    const m = App.modal(p0 ? 'Edit details' : 'Add a person', `${App.field('Full name', `<input id="hp-n" value="${e(p.name)}">`)}<div class="grid2">${App.field('Role', `<input id="hp-r" value="${e(p.role || '')}">`)}${App.field('Started', `<input id="hp-s" type="date" value="${e(p.started || '')}">`)}${App.field('Phone', `<input id="hp-p" value="${e(p.phone || '')}">`)}${App.field('Email', `<input id="hp-e" type="email" value="${e(p.email || '')}">`)}</div>${App.field('Home address', `<input id="hp-a" value="${e(p.address || '')}">`)}`,
      { actions: `<button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" id="hp-ok">Save</button>` });
    m.querySelector('#hp-ok').onclick = () => { const n = m.querySelector('#hp-n').value.trim(); if (!n) return App.toast('Add their name', 'err');
      const x = p0 || { id: App.uid(), createdAt: Date.now(), tickets: [] }; Object.assign(x, { name: n, role: m.querySelector('#hp-r').value.trim(), started: m.querySelector('#hp-s').value, phone: m.querySelector('#hp-p').value.trim(), email: m.querySelector('#hp-e').value.trim(), address: m.querySelector('#hp-a').value.trim() });
      if (!p0) col('staff').push(x); save(x); App.closeModal(); if (!p0) location.hash = '#/hr/person/' + x.id; else App.refresh(); };
  };
  A.hrFolder = async el => { try { const id = await HR.folder(HR.person(el.dataset.id)); window.open(`https://drive.google.com/drive/folders/${id}`, '_blank', 'noopener'); } catch (er) { App.toast(er.message, 'err'); } };
  A.hrNew = el => {
    const ppl = HR.people(); if (!ppl.length) return App.toast('Add the person in People first.', 'err');
    const m = App.modal('New agreement', `${App.field('Employee', `<select id="hn-p">${ppl.map(p => App.opt(p.id, p.name, el.dataset.p || '')).join('')}</select>`)}
      <div class="hr-kinds"><label class="hr-kind"><input type="radio" name="hn-k" value="full" checked><b>Full time</b><span>Permanent, guaranteed hours, annual leave, optional 90-day trial</span></label><label class="hr-kind"><input type="radio" name="hn-k" value="casual"><b>Casual</b><span>No guaranteed hours, 8% holiday pay with each pay, work as needed</span></label></div>`,
      { actions: `<button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" id="hn-ok">Create</button>` });
    m.querySelector('#hn-ok').onclick = () => { const kind = m.querySelector('input[name="hn-k"]:checked').value; const pid = m.querySelector('#hn-p').value; const p = HR.person(pid);
      const c = { id: App.uid(), createdAt: Date.now(), personId: pid, kind, status: 'draft', signer: HR.SIGNERS[0][0], data: Object.assign({}, HR.DEFAULTS[kind], { start: p.started || '' }) };
      col('contracts').push(c); save(c); App.closeModal(); location.hash = '#/hr/contract/' + c.id; };
  };
  HR.readEdit = c => { const box = document.querySelector('.hr-edit'); if (!box) return; box.querySelectorAll('[data-hrk]').forEach(i => { c.data[i.dataset.hrk] = i.value.trim(); }); const s = box.querySelector('[data-hrsigner]'); if (s) c.signer = s.value; };
  A.hrSave = el => { const c = HR.contract(el.dataset.id); HR.readEdit(c); save(c); App.toast('Saved'); App.refresh(); };
  A.hrDel = async el => { const c = HR.contract(el.dataset.id); if (!(await App.confirm('Delete this draft?', '', 'Delete'))) return; c.deleted = true; save(c); location.hash = '#/hr/contracts'; };
  HR.fileName = c => { const p = HR.person(c.personId) || {}; return `${p.name || 'Employee'} ${c.kind === 'casual' ? 'casual' : 'employment'} agreement`; };
  A.hrPreview = el => { const c = HR.contract(el.dataset.id); if (c.status !== 'signed') { HR.readEdit(c); save(c); } App.Docs.preview(HR.fileName(c), HR.contractSpec(c.kind, HR.dataFor(c)), { pdfName: HR.fileName(c) + '.pdf' }); };
  A.hrEmail = async el => {
    const c = HR.contract(el.dataset.id); HR.readEdit(c); save(c); const p = HR.person(c.personId) || {};
    if (!p.email) App.toast('Add their email in Edit details so it fills in for you.', 'err', 6000);
    const blob = await App.Docs.toPdf(HR.contractSpec(c.kind, HR.dataFor(c)));
    App.mail.compose({ title: 'Send the agreement to review', kind: 'hr', to: p.email || '', subject: `Your ${c.kind === 'casual' ? 'casual ' : ''}employment agreement with CH Engineering`,
      body: `Hi ${(p.name || '').split(' ')[0]},\n\nPlease find attached your proposed ${c.kind === 'casual' ? 'casual ' : ''}employment agreement. Have a read through, and take the time to get independent advice about it if you'd like to.${c.kind === 'full' && c.data.trial === 'yes' ? ' It includes a 90-day trial period, so it needs to be signed before your first day.' : ''} Let us know if you have any questions.\n\nCheers,`,
      extra: [{ name: HR.fileName(c) + '.pdf', mime: 'application/pdf', base64: await App.blobToBase64(blob) }], onSent: () => { c.status = 'sent'; c.sentAt = Date.now(); save(c); App.refresh(); } });
  };
  A.hrSigned = el => {
    const c = HR.contract(el.dataset.id); if (c.status !== 'signed') { HR.readEdit(c); save(c); } const p = HR.person(c.personId);
    const m = App.modal('Record signed copy', `<p><b>${e(p.name)}</b>: ${KIND[c.kind].toLowerCase()} employment agreement</p>${App.field('Date signed', `<input id="hs-d" type="date" value="${App.today()}">`)}${App.field('Signed copy (scan, photo or PDF)', '<input id="hs-f" type="file" accept="image/*,application/pdf">')}<p class="hint">${st.mode === 'drive' ? `Saved in ${e(p.name)}'s Drive folder.` : 'Connect Google to save the signed copy in Drive.'}</p>`,
      { actions: '<button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" id="hs-ok">Save</button>' });
    m.querySelector('#hs-ok').onclick = async () => {
      const f = m.querySelector('#hs-f').files[0]; c.signedDate = m.querySelector('#hs-d').value || App.today();
      if (f && st.mode === 'drive') { try { App.toast('Saving the signed copy…'); const ext = (f.name.split('.').pop() || 'pdf').toLowerCase(); const up = await App.G.upload({ name: `${HR.fileName(c)}, signed ${c.signedDate}.${ext}`, parent: await HR.folder(p), blob: f, mime: f.type || 'application/octet-stream' }); c.fileId = up.id; } catch (er) { return App.toast('Couldn\'t save the file: ' + er.message, 'err', 6000); } }
      /* only one current agreement: an older signed one is marked ended */
      HR.contracts().filter(x => x.personId === c.personId && x.id !== c.id && x.status === 'signed').forEach(x => { x.status = 'ended'; save(x); });
      c.status = 'signed'; save(c); if (c.data.start && !p.started) { p.started = c.data.start; save(p); }
      App.closeModal(); App.refresh(); App.toast('Recorded');
    };
  };
  /* a pay rise: a short letter, signed and kept on their file */
  HR.rateSpec = (c, rate, date, signer) => {
    const D = App.Docs, p = HR.person(c.personId) || {}, co = HR.CO(); const sg = HR.SIGNERS.find(s => s[0] === signer) || HR.SIGNERS[0];
    return { fill: true, watermark: true, head: D.fullHead('Change to your pay rate', p.name || '', [['Date', App.fmtLong(App.today())]]), run: D.runHead(p.name || '', 'Change to your pay rate'), foot: D.footFull(false), bottom: '', after: [], number: 'Pay rate',
      flow: [D.blk(`<div class="hr-letter"><p>Dear ${e((p.name || '').split(' ')[0])},</p><p>We are pleased to confirm that your hourly rate will change from <b>$${App.num(c.data.rate).toFixed(2)}</b> to <b>$${App.num(rate).toFixed(2)}</b> an hour (before tax), from <b>${App.fmtLong(date)}</b>.</p><p>All other terms of your ${c.kind === 'casual' ? 'casual ' : ''}employment agreement stay the same. This letter forms part of that agreement once signed by both of us.</p><p>Thank you for your work.</p></div>`),
        D.blk(`<div class="hr-letter-sigs">${D.signRow([[`${sg[0]}, ${sg[1]}, for ${co.name}`, '1.5fr'], ['Date', '.7fr']])}${D.signRow([[`${p.name || ''}: I agree to this change`, '1.5fr'], ['Date', '.7fr']])}</div>`)] };
  };
  A.hrRate = el => {
    const c = HR.contract(el.dataset.id); const p = HR.person(c.personId);
    const m = App.modal('Change pay rate', `<p><b>${e(p.name)}</b> is on <b>$${App.num(c.data.rate).toFixed(2)}</b> an hour.</p><div class="grid2">${App.field('New hourly rate ($)', '<input id="hr-r" inputmode="decimal">')}${App.field('From', `<input id="hr-d" type="date" value="${App.today()}">`)}</div>${App.field('Signed for the company by', `<select id="hr-s">${HR.SIGNERS.map(([n, t]) => App.opt(n, `${n}, ${t}`, c.signer)).join('')}</select>`)}${App.field('Signed letter (optional, add it later if you like)', '<input id="hr-f" type="file" accept="image/*,application/pdf">')}`,
      { actions: '<button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn" id="hr-pdf">Print the letter</button><button class="btn primary" id="hr-ok">Save the new rate</button>' });
    const val = () => { const r = App.num(m.querySelector('#hr-r').value); if (!r) { App.toast('Add the new rate', 'err'); return null; } if (r < HR.MIN_WAGE) App.toast(`That's below the minimum wage of $${HR.MIN_WAGE.toFixed(2)}`, 'err', 6000); return r; };
    m.querySelector('#hr-pdf').onclick = () => { const r = val(); if (r) App.Docs.preview(`${p.name} pay rate letter`, HR.rateSpec(c, r, m.querySelector('#hr-d').value || App.today(), m.querySelector('#hr-s').value), { pdfName: `${p.name} pay rate change.pdf` }); };
    m.querySelector('#hr-ok').onclick = async () => { const r = val(); if (!r) return; const l = { rate: r, from: c.data.rate, date: m.querySelector('#hr-d').value || App.today(), signer: m.querySelector('#hr-s').value };
      const f = m.querySelector('#hr-f').files[0]; if (f && st.mode === 'drive') { try { const up = await App.G.upload({ name: `${p.name} pay rate change to ${r.toFixed(2)}, signed.${(f.name.split('.').pop() || 'pdf').toLowerCase()}`, parent: await HR.folder(p), blob: f, mime: f.type }); l.fileId = up.id; l.signedDate = App.today(); } catch (er) { App.toast(er.message, 'err'); } }
      c.letters = (c.letters || []).concat([l]); c.data.rate = String(r); save(c); App.closeModal(); App.refresh(); App.toast('New rate saved'); };
  };
  /* Needs you: trial periods ending soon, and people with no agreement */
  HR.needs = () => { const out = []; HR.people().forEach(p => { const c = HR.current(p); const te = HR.trialEnd(c);
      if (te && c.status === 'signed' && te >= App.today() && te <= App.addDays(App.today(), 21)) out.push({ lvl: 'amber', t: `${p.name}: trial period ends ${fdate(te)}`, s: 'Decide before then. Notice must be given within the 90 days', b: 'Open', href: `#/hr/person/${p.id}` }); }); return out; };
  HR.wrapViews();
})();
