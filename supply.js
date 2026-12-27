/* Supply agreements (Accounts): the CH Engineering and CH Industries supply agreement, with only the
   job-specific parts to fill in. Live preview, PDF, email, and the signed copy uploaded back (scan, photo or PDF). */
(() => {
  const e = App.esc, A = App.actions, st = App.store, S = () => st.s();
  const SA = App.Supply = {};
  const col = () => (st.data.supplyAgreements = st.data.supplyAgreements || []);
  const money = n => App.money(App.num(n));
  const long = d => d ? App.fmtLong(d) : '';
  /* our signatories (from the business cards), plus anyone in the team */
  SA.ours = () => {
    const base = [{ name: 'Jamie Hodgson', title: 'Director' }, { name: 'Mitchell Hodgson', title: 'Project Manager' }, { name: 'Davin Barham', title: 'Operations Manager' }];
    const cards = App.Cards && App.Cards.data && App.Cards.data.people ? App.Cards.data.people.map(p => ({ name: `${p.first} ${p.last}`, title: p.title })) : [];
    const all = cards.length ? cards : base; return all.filter((p, i) => all.findIndex(q => q.name === p.name) === i);
  };
  SA.blank = (k, preset = {}) => Object.assign({
    id: App.uid(), k, status: 'draft', createdAt: Date.now(), createdBy: st.me().name, date: App.today(),
    customer: '', clientId: '', attention: '', project: '', stages: '', site: '',
    lines: k === 'chi' ? ['CH Industries 30mm steel ceiling battens (0.55 BMT)', 'Perimeter channel and clips', 'All screws and fixings'] : ['CH Engineering light gauge steel framing', 'All necessary components: brackets, steel framing screws and fixings'],
    included: k === 'chi' ? 'Site measure, supply and installation, and delivery to site' : 'Detailing, and delivery to site', excluded: k === 'chi' ? 'Ceiling linings and stopping' : 'Installation and engineering design',
    price: '', depositPct: k === 'chi' ? 0 : 15, balance: k === 'chi' ? 'Invoiced on completion' : 'Invoiced monthly for goods delivered',
    plansOn: true, plansDate: App.today(), rawOn: k !== 'chi',
    theirName: '', theirTitle: '', ourName: SA.ours()[0].name, ourTitle: SA.ours()[0].title, signed: []
  }, preset);
  SA.get = id => col().find(x => x.id === id);
  SA.list = () => col().filter(x => !x.deleted).sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));

  /* ---------- the PDF (your Pullman Hotel layout, job details filled in) ---------- */
  SA.spec = x => {
    const D = App.Docs; const b = App.Acc.biz(x.k); const ent = b.name; const cust = x.customer || 'the customer';
    const price = App.num(x.price), dep = price * App.num(x.depositPct) / 100;
    const inc = String(x.included || '').toLowerCase();
    const card = (l, v, full) => `<div class="sacard${full ? ' full' : ''}"><span>${e(l)}</span><b>${e(v || '')}</b></div>`;
    const head = `<div class="pg-head fhead"><img class="logo" src="${b.logo}" alt="${e(b.alt)}"><div class="tb fco"><b>${e(ent)}</b><br>${e(b.address)}</div></div>
      <div class="ftitle"><h1>Supply agreement</h1><p>Please read, sign and return this agreement to us to confirm the supply and price below.</p></div>`;
    const run = `<div class="pg-run"><img src="${b.logo}" alt="${e(b.alt)}"><div class="tb"><p class="num">Supply agreement</p><p class="sub">${e(ent)}</p></div></div>`;
    const foot = `<div class="pg-foot"><div class="rule"></div><div class="row"><p class="coname"><b>${e(ent)}</b><br>${e(b.address)}</p><p class="ctr">Initials: __________</p><p class="pgn">Page <span class="pn"></span> of <span class="pt"></span></p></div></div>`;
    const notes = [x.plansOn ? `<div class="sanote"><b>Price based on plans received to date.</b> This price is based on the plans and information we have received for the project up to and including ${e(long(x.plansDate))}. Changes after that date are variations.</div>` : '', x.rawOn ? `<div class="sanote"><b>Raw materials.</b> We are currently purchasing the raw materials for this job specifically, based on this price and scope.</div>` : ''].join('');
    const flow = [
      D.blk(`${D.h2('Parties')}<div class="sagrid">${card('Supplier', ent)}${card('Customer', x.customer)}${card('Attention', x.attention)}${card('Date of agreement', long(x.date))}</div>`),
      D.blk(`${D.h2('Project')}<div class="sagrid">${card('Project', x.project)}${card('Stages covered', x.stages)}${card('Site address', x.site, 1)}</div>`),
      D.blk(`${D.h2('What we are supplying')}<div class="sabox"><ul>${(x.lines || []).filter(Boolean).map(l => `<li>${e(l)}</li>`).join('')}</ul><p>${x.included ? `<b>Included:</b> ${e(x.included)}.` : ''} ${x.excluded ? `<b>Not included:</b> ${e(x.excluded)}.` : ''}</p></div>`),
      D.blk(`${D.h2('Price')}<div class="sagrid">${card('Agreed price (excl. GST)', price ? money(price) : '')}${card('Total including GST (15%)', price ? money(price * 1.15) : '')}${App.num(x.depositPct) ? card(`Deposit (${App.round(x.depositPct, 2)}%)`, price ? `${money(dep)} + GST` : '') : card('Deposit', 'None')}${card('Balance', x.balance)}</div>${notes}`)
    ];
    const pd = x.plansOn ? long(x.plansDate) : '';
    const T = x.k === 'chi' ? [
      ['Payment', `${App.num(x.depositPct) ? `A ${App.round(x.depositPct, 2)}% deposit (${money(dep)} + GST) is payable on signing. ` : ''}Invoices are due ${App.Acc.payText()}. Interest may be charged on late payments. Pay in full, without deduction or set-off.`],
      ['Construction Contracts Act', 'Payment claims are issued under the Construction Contracts Act 2002. Undisputed amounts must be paid by the due date.'],
      ['Measure and variations', `We measure on site before manufacture.${pd ? ` The price is based on plans received up to ${pd}.` : ''} Any later change to plans, layout or scope is a variation, charged at our current rates.`],
      ['Site readiness', 'The ceiling framing must be complete and ready, with clear, safe access, before we start. Return visits or waiting time may be charged.'],
      ['Delivery', 'Check each delivery and tell us in writing of any shortage or damage within 2 working days.'],
      ['Ownership', `Goods remain the property of ${ent} until paid for in full, and we may register a security interest on the PPSR.`],
      ['Warranty', 'The steel manufacturer\'s warranty is passed on to you, and our installation is covered by our workmanship warranty for 12 months.'],
      ['Liability', 'We are not liable for indirect or consequential loss, and our liability is limited to the price of the goods or services the claim relates to. This is a business purchase, so the Consumer Guarantees Act does not apply.'],
      ['Queries', 'Tell us about any invoice query within 7 days. New Zealand law applies.']
    ] : [
      ['Deposit', App.num(x.depositPct) ? `A ${App.round(x.depositPct, 2)}% deposit (${money(dep)} + GST) is payable on signing. Manufacture is scheduled once we have the deposit, final plans and your approved detailing.` : 'No deposit is required. Manufacture is scheduled once we have final plans and your approved detailing.'],
      ['Payment', `${App.num(x.depositPct) ? 'After the deposit, w' : 'W'}e invoice ${String(x.balance || 'monthly for goods delivered').toLowerCase().replace(/^invoiced\s*/, '')}${App.num(x.depositPct) ? ', with the deposit credited proportionately' : ''}. Invoices are due ${App.Acc.payText()}. Interest may be charged on late payments. Pay in full, without deduction or set-off.`],
      ['Construction Contracts Act', 'Payment claims are issued under the Construction Contracts Act 2002. Undisputed amounts must be paid by the due date.'],
      ['Plans and variations', `${pd ? `The price is based on plans received up to ${pd}. ` : ''}Any ${pd ? 'later ' : ''}change to plans, scope or quantities is a variation, charged at our current rates.`],
      ['Detailing and engineering', `${/detailing/.test(inc) ? 'Detailing is included and must be approved by you in writing before manufacture.' : 'Detailing must be approved in writing before manufacture.'} ${/engineering/.test(inc) ? 'Engineering design is included.' : 'Engineering design is not included and is your responsibility.'} Changes after approval are variations.`],
      x.rawOn ? ['Raw materials and cancellation', 'We are buying raw materials for this job specifically. If you cancel, you pay the costs incurred, including materials purchased.'] : ['Cancellation', 'If you cancel after detailing or manufacture has started, you pay the costs incurred.'],
      ['Delivery', `${/deliver/.test(inc) ? 'Delivery to site is included.' : 'Delivery is by arrangement.'} Please provide clear, safe, all-weather access for a truck and trailer, and a flat, dry unloading area. Extra charges apply for restricted access, waiting time, cranage or return trips.${/install/.test(inc) ? '' : ' Installation is not included.'}`],
      ['Checking deliveries', 'Check each delivery and tell us in writing of any shortage or damage within 2 working days.'],
      ['Ownership', `Goods remain the property of ${ent} until paid for in full, and we may register a security interest on the PPSR.`],
      ['Warranty', 'The steel manufacturer\'s warranty is passed on to you. We will repair or replace goods faulty because of our workmanship if you tell us in writing within 12 months. This does not cover installation by others, poor storage or site damage.'],
      ['Liability', 'We are not liable for indirect or consequential loss, and our liability is limited to the price of the goods the claim relates to. This is a business purchase, so the Consumer Guarantees Act does not apply.'],
      ['Queries', 'Tell us about any invoice query within 7 days. New Zealand law applies.']
    ];
    const sig = (l, v) => `<div class="sasig"><b>${e(v || '')}</b><span>${e(l)}</span></div>`;
    const after = [`<section class="blk">${D.h2('Terms in short')}<div class="saterms">${T.map(([t, d]) => `<p><b>${e(t)}.</b> ${e(d)}</p>`).join('')}</div>`
      + `<div class="sadecl">${D.h2('Declaration and acceptance')}<p class="fpara">${e(cust)} agrees to buy, and ${e(ent)} agrees to supply, the goods and services described in this agreement for the price stated, on the terms above. The person signing for ${e(cust)} confirms they are authorised to do so.</p>
        <div class="sasigs"><div><p class="who">Signed for ${e(cust)}</p>${sig('Signature', '')}${sig('Print name', x.theirName)}${sig('Position', x.theirTitle)}${sig('Date', '')}</div><div><p class="who">Signed for ${e(ent)}</p>${sig('Signature', '')}${sig('Print name', x.ourName)}${sig('Position', x.ourTitle)}${sig('Date', '')}</div></div></div></section>`];
    return { form: true, noBar: true, supply: true, theme: 'estimate', logo: b.logo, head, run, foot, flow, bottom: '', after, number: 'Supply agreement', fill: true, watermark: true };
  };
  SA.fileName = x => `Supply agreement - ${(x.project || x.customer || 'draft').replace(/[\\/:*?"<>|]+/g, '-')}.pdf`;
  SA.folder = async () => App.G.folder('Supply agreements', await App.G.folder('Accounts', st.rootId));

  /* ---------- list on the Accounts page ---------- */
  const STAT = { draft: ['Draft', ''], sent: ['Sent', 'warn'], signed: ['Signed', 'ok'] };
  SA.section = () => {
    const list = SA.list();
    return `<section class="card"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><h3 style="margin:0">Supply agreements</h3><span class="row"><button class="btn small primary" data-act="saNew" data-k="che">+ CH Engineering agreement</button><button class="btn small" data-act="saNew" data-k="chi">+ CH Industries agreement</button></span></div>
      ${list.length ? `<div class="table-scroll"><table class="wtable"><thead><tr><th>Project</th><th>Customer</th><th>Business</th><th class="r">Price excl GST</th><th>Status</th><th></th></tr></thead><tbody>${list.map(x => `<tr><td><b>${e(x.project || 'Untitled')}</b><div class="hint">${e(x.site || '')}</div></td><td>${e(x.customer || '')}</td><td>${e(App.Acc.biz(x.k).label)}</td><td class="r">${x.price ? App.money(x.price, 0) : '-'}</td><td><span class="tag ${STAT[x.status][1]}">${STAT[x.status][0]}${x.status === 'sent' && x.sentAt ? ' ' + App.fmtShort(App.iso(new Date(x.sentAt))) : ''}${x.status === 'signed' && x.signedAt ? ' ' + App.fmtShort(App.iso(new Date(x.signedAt))) : ''}</span></td><td class="r"><a class="btn small" href="#/accounts/sa/${x.id}">Open</a></td></tr>`).join('')}</tbody></table></div>`
      : '<p class="hint">No supply agreements yet. Start one above, or from a job (More, Supply agreement).</p>'}
      <p class="hint">Signed copies (a scan, photo or PDF) are saved in Google Drive, Accounts / Supply agreements.</p></section>`;
  };
  A.saNew = el => { const x = SA.blank(el.dataset.k); col().push(x); st.touch(x); st.save(); location.hash = `#/accounts/sa/${x.id}`; };

  /* ---------- the editor, with a live preview ---------- */
  SA.view = id => {
    const x = SA.get(id); if (!x || x.deleted) return '<div class="empty"><h2>Supply agreement not found</h2><a class="btn" href="#/accounts">Back to Accounts</a></div>';
    App.state.saCur = x; const lock = x.status === 'signed';
    const f = (l, k, attrs = '') => App.field(l, `<input data-sa="${k}" value="${e(x[k] ?? '')}" ${attrs}>`);
    const clients = (st.data.customers || []).filter(c => !c.deleted && (c.regular || c.batten));
    const ours = SA.ours(); const p = App.num(x.price);
    return `<div class="page-head"><div><p class="crumbs"><a href="#/accounts">Accounts</a></p><h1>Supply agreement${x.project ? ': ' + e(x.project) : ''}</h1><p class="sub">${e(App.Acc.biz(x.k).label)} <span class="tag ${STAT[x.status][1]}">${STAT[x.status][0]}</span></p></div>
      <div class="head-actions"><details class="menu"><summary class="btn" aria-label="More actions">More</summary><div class="menu-pop"><button data-act="saDup">Duplicate</button>${x.status !== 'draft' ? '<button data-act="saStatus" data-s="draft">Mark as draft again</button>' : ''}<button data-act="saDel" class="danger-text">Delete</button></div></details></div></div>
    ${lock ? `<div class="banner">This agreement is signed, so it's locked. Use More, Mark as draft again if it needs changing.</div>` : ''}
    <div class="sa-cols"><fieldset class="sa-edit" ${lock ? 'disabled' : ''}>
      <section class="card"><h3>Who it's between</h3><div class="grid2">${App.field('Business', `<select data-sa="k"><option value="che" ${x.k === 'che' ? 'selected' : ''}>CH Engineering</option><option value="chi" ${x.k === 'chi' ? 'selected' : ''}>CH Industries</option></select>`)}${f('Date of agreement', 'date', 'type="date"')}
        ${App.field('Customer', `<input data-sa="customer" value="${e(x.customer)}" list="sa-clients" placeholder="Company name"><datalist id="sa-clients">${clients.map(c => `<option value="${e(c.company || c.name)}">`).join('')}</datalist>`)}${f('Attention', 'attention')}</div></section>
      <section class="card"><h3>Project</h3><div class="grid2">${f('Project', 'project')}${f('Stages covered', 'stages')}</div>${f('Site address', 'site')}</section>
      <section class="card"><h3>What we're supplying</h3>${(x.lines || []).map((l, i) => `<div class="row" style="margin-bottom:6px"><input data-sal="${i}" value="${e(l)}" style="flex:1"><button class="icon-btn" data-act="saLineDel" data-i="${i}" aria-label="Remove line">✕</button></div>`).join('')}
        <button class="btn small ghost" data-act="saLineAdd">+ Add a line</button><div class="grid2" style="margin-top:12px">${f('Included', 'included')}${f('Not included', 'excluded')}</div></section>
      <section class="card"><h3>Price</h3><div class="grid2">${f('Agreed price excl GST ($)', 'price', 'inputmode="decimal"')}<div class="fld"><span>Total incl GST</span><p class="sa-calc">${p ? money(p * 1.15) : '-'}</p></div>
        ${App.field(`Deposit %${p && App.num(x.depositPct) ? ` (${money(p * App.num(x.depositPct) / 100)} + GST)` : ''}`, `<input data-sa="depositPct" value="${e(x.depositPct)}" inputmode="decimal">`)}${f('Balance', 'balance')}</div>
        <label class="check"><input type="checkbox" data-sa="plansOn" ${x.plansOn ? 'checked' : ''}> Price based on plans received up to</label>${x.plansOn ? `<input type="date" data-sa="plansDate" value="${e(x.plansDate || '')}" style="max-width:200px;margin:4px 0 8px 28px">` : ''}
        <label class="check"><input type="checkbox" data-sa="rawOn" ${x.rawOn ? 'checked' : ''}> We're buying raw materials for this job</label></section>
      <section class="card"><h3>Signing</h3><div class="grid2">${f('Their signatory', 'theirName')}${f('Their position', 'theirTitle')}
        ${App.field('Our signatory', `<select data-sa="ourName">${ours.map(o => App.opt(o.name, o.name, x.ourName)).join('')}${ours.some(o => o.name === x.ourName) || !x.ourName ? '' : App.opt(x.ourName, x.ourName, x.ourName)}</select>`)}${f('Our position', 'ourTitle')}</div></section>
    </fieldset>
    <aside class="sa-side"><div class="sa-prev" id="sa-prev"><p class="hint" style="padding:20px">Making the preview…</p></div><p class="hint" style="text-align:center;margin:6px 0 10px">Live preview</p>
      <div class="row-btns" style="justify-content:center"><button class="btn primary" data-act="saPdf">Download PDF</button><button class="btn" data-act="saEmail">Email to customer</button></div>
      <section class="card" style="margin-top:14px"><h3>Signed copy</h3>${(x.signed || []).length ? x.signed.map(s2 => `<div class="kvr2"><span>${e(s2.name)}<span class="hint" style="display:block">Uploaded ${App.fmtStamp(s2.at)}${s2.by ? ', ' + e(s2.by) : ''}</span></span>${s2.link ? `<a class="btn small" href="${e(s2.link)}" target="_blank" rel="noopener">Open</a>` : ''}</div>`).join('') : '<p class="hint">When it comes back signed, upload it here: a scan, a photo of each page, or a PDF.</p>'}
        <label class="btn ${x.signed && x.signed.length ? '' : 'primary'}" style="margin-top:8px">Upload the signed copy<input type="file" accept="application/pdf,image/*" multiple hidden data-act-change="saSigned"></label></section></aside></div>`;
  };
  App.views.accounts.mount = (a, b) => { if (a === 'sa' && b) SA.mount(); };
  SA.mount = () => {
    const x = App.state.saCur; const ed = document.querySelector('.sa-edit'); if (!x || !ed) return;
    const go = App.debounce(() => { x.updatedAt = Date.now(); st.touch(x); st.save(); SA.preview(); }, 350);
    ed.addEventListener('input', ev => {
      const t = ev.target;
      if (t.dataset.sal !== undefined) { x.lines[+t.dataset.sal] = t.value; return go(); }
      const k = t.dataset.sa; if (!k) return;
      x[k] = t.type === 'checkbox' ? t.checked : t.value;
      if (k === 'ourName') { const o = SA.ours().find(z => z.name === t.value); if (o) { x.ourTitle = o.title; const ti = ed.querySelector('[data-sa="ourTitle"]'); if (ti) ti.value = o.title; } }
      if (k === 'customer') { const c = (st.data.customers || []).find(z => (z.company || z.name) === t.value); if (c) { x.clientId = c.id; if (!x.attention && c.company) { x.attention = c.name || ''; const at = ed.querySelector('[data-sa="attention"]'); if (at) at.value = x.attention; } } }
      go();
    });
    ed.addEventListener('change', ev => { const k = ev.target.dataset.sa; if (['plansOn', 'k', 'price', 'depositPct'].includes(k)) { x.updatedAt = Date.now(); st.touch(x); st.save(); App.refresh(); } });
    SA.preview();
  };
  SA.preview = async () => {
    const box = document.getElementById('sa-prev'); const x = App.state.saCur; if (!box || !x) return;
    try { box.innerHTML = `<div class="sa-scale">${await App.Docs.pagesHtml(SA.spec(x))}</div>`; } catch (er) { box.innerHTML = `<p class="hint" style="padding:20px">${e(er.message)}</p>`; }
  };
  const cur = () => App.state.saCur; const save = x => { x.updatedAt = Date.now(); st.touch(x); st.save(); App.refresh(); };
  A.saLineAdd = () => { const x = cur(); (x.lines = x.lines || []).push(''); save(x); setTimeout(() => { const all = document.querySelectorAll('[data-sal]'); if (all.length) all[all.length - 1].focus(); }, 50); };
  A.saLineDel = el => { const x = cur(); x.lines.splice(+el.dataset.i, 1); save(x); };
  A.saStatus = el => { const x = cur(); x.status = el.dataset.s; save(x); };
  A.saDup = () => { const o = cur(); const x = Object.assign(App.clone(o), { id: App.uid(), status: 'draft', signed: [], sentAt: null, signedAt: null, createdAt: Date.now(), project: (o.project || '') + ' (copy)' }); col().push(x); st.touch(x); st.save(); location.hash = `#/accounts/sa/${x.id}`; };
  A.saDel = async () => { const x = cur(); if (!(await App.confirm('Delete this supply agreement?', 'Any signed copy stays in Google Drive.', 'Delete'))) return; x.deleted = true; st.touch(x); st.save(); location.hash = '#/accounts'; App.undo('Supply agreement deleted', () => { x.deleted = false; st.touch(x); }); };
  A.saPdf = async () => {
    const x = cur(); App.toast('Making the PDF…');
    try { const blob = await App.Docs.toPdf(SA.spec(x)); App.download(SA.fileName(x), blob, 'application/pdf');
      if (st.mode === 'drive') { try { await App.G.uploadOrReplace({ name: SA.fileName(x), parent: await SA.folder(), blob, mime: 'application/pdf' }); } catch (er) { /* the download still worked */ } } } catch (er) { App.toast(er.message, 'err', 6000); }
  };
  A.saEmail = async () => {
    const x = cur(); const c = x.clientId && (st.data.customers || []).find(z => z.id === x.clientId);
    App.toast('Making the PDF…');
    let att; try { att = [{ name: SA.fileName(x), mime: 'application/pdf', base64: await App.blobToBase64(await App.Docs.toPdf(SA.spec(x))) }]; } catch (er) { return App.toast(er.message, 'err'); }
    const first = (x.attention || '').split(' ')[0] || 'there'; const b = App.Acc.biz(x.k);
    App.mail.compose({ title: 'Email the supply agreement', kind: 'supply', to: (c && c.email) || '', subject: `Supply agreement: ${x.project || b.label}`, extra: att,
      body: `Hi ${first},\n\nPlease find attached our supply agreement for ${x.project || 'the project'}${x.stages ? ` (${x.stages})` : ''}, covering the supply and price we've discussed.\n\nOnce you've read it over, please sign and return it to us (a scan or photo is fine) and we'll get things moving.\n\nCheers,`,
      onSent: () => { x.status = x.status === 'signed' ? 'signed' : 'sent'; x.sentAt = Date.now(); save(x); } });
  };
  /* the signed copy: a scan, a photo of each page, or a PDF */
  A.saSigned = async el => {
    const x = cur(); const files = [...el.files]; if (!files.length) return;
    if (st.mode !== 'drive') return App.toast('Connect Google to save the signed copy', 'err');
    try {
      const fo = await SA.folder(); const base = SA.fileName(x).replace(/\.pdf$/, ' (signed)');
      for (const [i, f] of files.entries()) {
        const ext = (f.name.split('.').pop() || 'pdf').toLowerCase(); const name = files.length > 1 ? `${base} ${i + 1}.${ext}` : `${base}.${ext}`;
        App.toast(`Saving ${f.name}…`);
        const up = await App.G.uploadOrReplace({ name, parent: fo, blob: f, mime: f.type || 'application/octet-stream' });
        (x.signed = x.signed || []).push({ name, id: up.id, link: up.webViewLink || `https://drive.google.com/file/d/${up.id}/view`, at: Date.now(), by: st.me().name });
      }
      x.status = 'signed'; x.signedAt = Date.now(); save(x); App.toast('Signed copy saved. The agreement is marked signed.');
    } catch (er) { App.toast(er.message, 'err', 6000); }
  };

  /* ---------- start from a job ---------- */
  A.saFromJob = () => {
    const est = App.cur; const t = st.totals(est);
    const x = SA.blank('che', { customer: est.client.company || est.client.name || '', clientId: est.clientId || '', attention: est.client.company ? est.client.name || '' : '', project: est.heading || '', site: est.siteAddress || '', price: App.round(t.sub, 2), depositPct: App.num(S().estimate.depositPct) || 15, jobId: est.id, plansDate: App.today() });
    col().push(x); st.touch(x); st.save(); location.hash = `#/accounts/sa/${x.id}`;
  };
  A.saFromBatten = () => {
    const b = App.state.batCur; if (!b) return;
    const x = SA.blank('chi', { customer: b.client.company || b.client.name || '', clientId: b.clientId || '', attention: b.client.company ? b.client.name || '' : '', project: [b.lot, b.address].filter(Boolean).join(', '), site: b.address || '', price: App.round(App.Battens.calc(b).total, 2), battenId: b.id });
    col().push(x); st.touch(x); st.save(); location.hash = `#/accounts/sa/${x.id}`;
  };
})();
