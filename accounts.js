/* Accounts: account applications for CH Engineering and CH Industries (download, email, keep track),
   and a place for Xero later (nothing behind it yet). */
(() => {
  const e = App.esc, A = App.actions, st = App.store, S = () => st.s();
  const AC = App.Acc = {};
  const col = () => (st.data.accountApps = st.data.accountApps || []);

  /* ---------- the two businesses ---------- */
  AC.cfg = () => { const a = S().accounts = S().accounts || {}; a.che = a.che || {}; a.chi = a.chi || {}; return a; };
  AC.biz = k => {
    const a = AC.cfg(); const c = S().company || {}; const x = a[k] || {};
    const base = { name: c.name || 'CH Engineering Ltd', address: c.address || '8 Wickham Street, Frankton, Hamilton 3024', phone: c.phone || '022 609 0176', email: c.email || 'operations.chengineering@gmail.com', website: c.website || 'www.chengineering.co.nz' };
    if (k === 'chi') return Object.assign({}, base, { name: 'CH Industries', logo: 'logo-industries.png', alt: 'CH Industries, building materials', label: 'CH Industries', work: ['Builder', 'Plasterer or interiors', 'Developer', 'Other'] }, strip(x));
    return Object.assign({}, base, { logo: 'logo.png', alt: 'CH Engineering, steel framed homes', label: 'CH Engineering', work: ['Residential builder', 'Commercial builder', 'Developer', 'Other'] }, strip(x));
  };
  const strip = x => { const o = {}; ['name', 'address', 'phone', 'email', 'website'].forEach(k => { if (x[k]) o[k] = x[k]; }); return o; };
  AC.payText = () => AC.cfg().payText || 'by the 20th of the month following the date of the invoice';
  AC.interest = () => App.num(AC.cfg().interest) || 2.5;
  AC.terms = k => { const t = AC.cfg()[k].terms; return (t && t.length ? t : AC.DEFAULT[k]()).filter(x => x.t || x.d); };
  const fillT = (k, s2) => String(s2).replace(/\{company\}/g, AC.biz(k).name).replace(/\{pay\}/g, AC.payText()).replace(/\{interest\}/g, AC.interest());

  /* ---------- Terms of Trade (editable in Settings, Accounts) ---------- */
  AC.DEFAULT = {
    che: () => [
      { t: 'Definitions', d: '"We", "us" and "our" mean {company}. "You" means the applicant named in the account application, and anyone who orders goods or services on your behalf. "Goods" means light gauge steel wall frames, roof trusses, floor joists and panels, lintels, bracing, fixings and any other goods we supply. "Services" means estimating, engineering, detailing, manufacture, delivery and any other services we provide. "Estimate" includes any quote or estimate we give you.' },
      { t: 'These terms', d: 'These Terms of Trade apply to every order you place with us while your account is open, together with the estimate for that job. If the estimate and these terms differ, the estimate applies for that job. Any terms in your purchase order or other documents do not apply unless we agree to them in writing.' },
      { t: 'Estimates and orders', d: 'Estimates are valid for one month from the date of issue unless stated otherwise. An order is accepted when you sign the estimate, accept it in writing or online, or pay the deposit. We may decline any order.' },
      { t: 'Pricing', d: 'Prices are in New Zealand dollars and exclude GST. Pricing is based on the plans, specifications and information supplied when we estimated. If steel or other costs rise significantly before manufacture, or the plans change, we may adjust the price and will tell you before we proceed.' },
      { t: 'Plans, engineering and detailing', d: 'You are responsible for supplying accurate, current plans. Pricing is subject to the engineer\'s final design, and no allowance is made for thicker gauge steel or larger sections unless stated. Where we provide detailing, you must check and approve it before manufacture. Once approved, the detailing is what we manufacture to, and changes after approval are a variation.' },
      { t: 'Deposits', d: 'A deposit of 25% (or as stated on the estimate) is required before detailing or manufacture begins. Work is not scheduled until the deposit, final plans and approved detailing are received.' },
      { t: 'Payment', d: 'Invoices on account are due {pay}, unless the estimate states otherwise. Payment must be made in full without deduction, retention or set-off. We may require payment before delivery if your account is overdue.' },
      { t: 'Construction Contracts Act', d: 'Payment claims are issued under the Construction Contracts Act 2002. If you dispute a payment claim, you must give us a payment schedule within the time the Act allows, stating the amount you will pay and your reasons. Any amount not disputed in a payment schedule must be paid in full by the due date.' },
      { t: 'Credit limit and account', d: 'Credit is granted at our discretion and up to any limit we set. We may change your limit, put your account on hold or close it at any time, including if payments are overdue or your financial position changes.' },
      { t: 'Variations', d: 'Any change to plans, specifications, quantities or scope after acceptance, including re-detailing, remanufacture or extra deliveries, will be charged as a variation at our current rates. Variations may change the delivery date.' },
      { t: 'Lead times', d: 'Lead times and delivery dates are estimates only and start once the deposit, final plans and approved detailing are received. We are not liable for any loss caused by delay, and delay does not entitle you to cancel.' },
      { t: 'Manufacture and tolerances', d: 'Goods are manufactured to the approved detailing and to the tolerances normal for roll-formed light gauge steel framing. Minor surface marks from manufacture or handling are not a defect.' },
      { t: 'Delivery and site access', d: 'Where delivery is included, it is by our truck and trailer and unloaded by our team. You must provide clear, safe, all-weather access for a truck and trailer and a flat, dry area close to the build. Extra charges apply for restricted access, waiting time, cranage or a return trip. If no one is on site, our driver may leave the goods in a safe place and sign for them on your behalf, with photos.' },
      { t: 'Checking deliveries', d: 'You must check each delivery against the delivery docket and tell us in writing of any shortage or damage within 2 working days. After that the delivery is treated as complete and in good order. A signed delivery docket, including one signed by our driver when no one is on site, is proof of delivery.' },
      { t: 'Risk, storage and handling', d: 'Risk in the goods passes to you on delivery or collection. Frames and trusses must be stored off the ground, kept flat and protected from damage. We are not responsible for damage, loss or theft on site after delivery.' },
      { t: 'Ownership', d: 'Ownership of the goods stays with us until you have paid all money owing to us on any account, even if the goods have been delivered or installed. Until then you hold the goods for us, must keep them identifiable, and must not sell, mortgage or give anyone else rights over them, except as allowed below.' },
      { t: 'Security interest (PPSA)', d: 'These terms create a security interest in all goods we supply to you, now and in the future, and their proceeds, to secure all money you owe us. You agree we may register a financing statement on the Personal Property Securities Register, and you will sign anything we reasonably need to protect our security. To the extent the law allows, you waive your right to receive a verification statement and your rights under sections 114(1)(a), 133 and 134 of the Personal Property Securities Act 1999. You must tell us of any change to your name or details.' },
      { t: 'Installation', d: 'Unless installation is included in the estimate, installation is by others and must follow the plans, detailing, our instructions and NASH standards. We are not responsible for errors, defects or damage caused by installation, modification or cutting of the goods by others.' },
      { t: 'Returns', d: 'Goods are made to order for your job and cannot be returned for credit unless they are faulty or we supplied them in error.' },
      { t: 'Cancellation', d: 'If you cancel an order after detailing, ordering of materials or manufacture has started, you must pay all costs incurred up to cancellation, which may be deducted from the deposit.' },
      { t: 'Warranty', d: 'Steel is covered by the steel manufacturer\'s warranty, which we will pass on to you. We will repair or replace any goods we manufactured that are faulty because of our workmanship, if you tell us in writing within 12 months of delivery. This does not cover damage, poor storage, corrosion from site conditions, or installation by others.' },
      { t: 'Consumer law', d: 'You confirm you are acquiring the goods and services for the purposes of a business. To the extent the law allows, the Consumer Guarantees Act 1993 does not apply, and we both agree to contract out of sections 9, 12A, 13 and 14(1) of the Fair Trading Act 1986.' },
      { t: 'Limit of liability', d: 'To the extent the law allows, we are not liable for any indirect or consequential loss, including loss of profit, delay costs or costs of other trades. Our total liability for any claim is limited to the price of the goods or services the claim relates to.' },
      { t: 'Late payment and default', d: 'Overdue amounts incur interest at {interest}% per month, calculated daily, from the due date until paid. If you do not pay on time, or you become insolvent or breach these terms, we may stop work and supply, put your account on hold, require all money owing to be paid immediately, and recover the goods. You must pay all reasonable costs of recovering money owed, including debt collection and legal costs on a solicitor and client basis.' },
      { t: 'Change of ownership', d: 'You must tell us in writing within 7 days of any change to your business ownership, structure, name or address. Until you do, you remain liable for all orders placed on the account.' },
      { t: 'Health and safety', d: 'You are responsible for site safety while we are on site, including access, hazards and traffic management, and will tell us of any site hazards before delivery. We may refuse to unload if the site is unsafe.' },
      { t: 'Intellectual property', d: 'Detailing, drawings and documents we prepare remain our property. You may use them only for the job they were prepared for.' },
      { t: 'Privacy and credit checks', d: 'You authorise us to collect information about you and any guarantor, including from credit reporting agencies and your trade references, and to use and share it to assess your application, manage your account and recover debts, in line with the Privacy Act 2020. You may ask to see and correct your personal information.' },
      { t: 'Personal guarantee', d: 'Where the applicant is a company or trust, the directors or trustees who sign the guarantee personally guarantee payment of all money owed to us, now and in the future, as principal debtors. The guarantee is joint and several and continues until all money is paid.' },
      { t: 'Force majeure', d: 'We are not liable for failure or delay caused by events beyond our reasonable control, including weather, supply shortages, breakdowns, pandemics or industrial action.' },
      { t: 'Disputes', d: 'Please tell us of any invoice query within 7 days. Undisputed amounts must still be paid by the due date. Nothing in these terms limits either party\'s rights under the Construction Contracts Act 2002.' },
      { t: 'General', d: 'We may update these terms by giving you written notice; the new terms apply to orders placed after the notice. If any part of these terms is unenforceable, the rest still applies. Our not enforcing a term is not a waiver. You may not assign your account without our written consent. These terms are governed by New Zealand law.' }
    ],
    chi: () => [
      { t: 'Definitions', d: '"We", "us" and "our" mean {company}. "You" means the applicant named in the account application, and anyone who orders on your behalf. "Goods" means ceiling battens, perimeter channel, clips, flashings, fixings and other building materials we supply. "Services" means measuring, manufacture, delivery and installation of ceiling battens and any other services we provide.' },
      { t: 'These terms', d: 'These Terms of Trade apply to every order you place with us while your account is open, together with the estimate for that job. If the estimate and these terms differ, the estimate applies for that job. Your own terms do not apply unless we agree to them in writing.' },
      { t: 'Estimates and orders', d: 'Estimates are valid for 30 days unless stated otherwise. An order is accepted when you accept the estimate in writing or online, or give us a purchase order for it. We may decline any order.' },
      { t: 'Pricing', d: 'Prices are in New Zealand dollars and exclude GST. Batten pricing is based on the plans and house area supplied. If the work on site is different from the plans, we may adjust the price, and will tell you before we proceed.' },
      { t: 'Measure', d: 'We measure on site before manufacture, and battens are made to that measure. Changes to the ceiling layout after the measure are charged as a variation.' },
      { t: 'Site readiness', d: 'Before we install, the ceiling framing must be complete, straight and ready, with clear, safe access and power available. If the site is not ready when booked, return visits and waiting time are charged at our current rates.' },
      { t: 'Installation', d: 'Where installation is included, battens are installed level to a laser at the centres stated on the estimate. We are not responsible for defects in framing by others, or for ceiling linings and stopping.' },
      { t: 'Payment', d: 'Invoices on account are due {pay}, unless the estimate states otherwise. Payment must be made in full without deduction, retention or set-off.' },
      { t: 'Construction Contracts Act', d: 'Payment claims are issued under the Construction Contracts Act 2002. If you dispute a payment claim you must give us a payment schedule within the time the Act allows. Amounts not disputed must be paid by the due date.' },
      { t: 'Credit limit and account', d: 'Credit is granted at our discretion and up to any limit we set. We may change your limit, put your account on hold or close it at any time.' },
      { t: 'Variations and extras', d: 'Work outside the estimate, including extra flashings, raking ceilings not shown on the plans, or extra visits, is charged as a variation at our current rates.' },
      { t: 'Delivery and checking', d: 'Check each delivery and tell us in writing of any shortage or damage within 2 working days. A signed delivery docket is proof of delivery.' },
      { t: 'Risk and ownership', d: 'Risk passes to you on delivery. Ownership of the goods stays with us until all money owing on your account is paid, even if the goods have been installed.' },
      { t: 'Security interest (PPSA)', d: 'These terms create a security interest in all goods we supply and their proceeds to secure all money you owe us, and you agree we may register a financing statement on the Personal Property Securities Register. To the extent the law allows, you waive your right to receive a verification statement and your rights under sections 114(1)(a), 133 and 134 of the Personal Property Securities Act 1999.' },
      { t: 'Returns and cancellation', d: 'Battens and flashings are made to measure and cannot be returned. If you cancel after the measure or manufacture, you must pay the costs incurred.' },
      { t: 'Warranty', d: 'Steel is covered by the manufacturer\'s warranty. Our installation is covered by our workmanship warranty for 12 months from installation, if you tell us in writing of any problem.' },
      { t: 'Consumer law', d: 'You confirm you are acquiring the goods and services for business purposes. To the extent the law allows, the Consumer Guarantees Act 1993 does not apply, and we both agree to contract out of sections 9, 12A, 13 and 14(1) of the Fair Trading Act 1986.' },
      { t: 'Limit of liability', d: 'To the extent the law allows, we are not liable for indirect or consequential loss, and our total liability is limited to the price of the goods or services the claim relates to.' },
      { t: 'Late payment and default', d: 'Overdue amounts incur interest at {interest}% per month, calculated daily. If you do not pay on time we may stop work and supply and require all money owing to be paid immediately. You must pay all reasonable costs of recovering money owed, including debt collection and legal costs on a solicitor and client basis.' },
      { t: 'Health and safety', d: 'You are responsible for site safety, including safe access, working at height requirements and site hazards, and will tell us of any hazards before we arrive.' },
      { t: 'Privacy and credit checks', d: 'You authorise us to collect, use and share information about you and any guarantor, including credit checks and trade references, to assess your application, manage your account and recover debts, in line with the Privacy Act 2020.' },
      { t: 'Personal guarantee', d: 'Where the applicant is a company or trust, the directors or trustees who sign the guarantee personally guarantee payment of all money owed to us, as principal debtors, jointly and severally, until all money is paid.' },
      { t: 'General', d: 'We may update these terms by written notice, for orders placed after the notice. If any part is unenforceable the rest still applies. You must tell us of any change in ownership of your business. These terms are governed by New Zealand law.' }
    ]
  };

  /* ---------- the application PDF ---------- */
  AC.spec = k => {
    const D = App.Docs, b = AC.biz(k);
    const box = (l, full) => `<div class="fbox${full ? ' full' : ''}"><span>${e(l)}</span></div>`;
    const grid = items => `<div class="fgrid">${items.map(([l, f]) => box(l, f)).join('')}</div>`;
    const ticks = (l, o) => `<p class="fticks"><b>${e(l)}</b>${o.map(x => `<span><i></i>${e(x)}</span>`).join('')}</p>`;
    const sigs = list => `<div class="fsigs">${list.map(l => `<div><span>${e(l)}</span></div>`).join('')}</div>`;
    const key = [['Payment', `Invoices on account are due ${AC.payText()}, unless your estimate says otherwise.`], k === 'che' ? ['Deposits', 'A 25% deposit is required before detailing or manufacture of frame and truss jobs. The balance is invoiced as the job progresses.'] : ['Measure and site', 'We measure on site before manufacture. The framing must be complete and ready before we install.'], ['Construction Contracts Act', 'Payment claims and invoices are issued under the Construction Contracts Act 2002.'], ['Ownership', `Goods remain the property of ${b.name} until paid for in full, and we may register a security interest (PPSA).`], ['Late payment', `Overdue amounts incur interest of ${AC.interest()}% per month and all reasonable debt recovery costs.`], ['Queries', 'Tell us about any invoice query within 7 days. Undisputed amounts are still due on time.']];
    const head = `<div class="pg-head fhead"><img class="logo" src="${b.logo}" alt="${e(b.alt)}"><div class="tb fco"><b>${e(b.name)}</b><br>${e(b.address)}</div></div>
      <div class="ftitle"><h1>Account application</h1><p>Please complete, sign and return this application to us. We'll let you know once your account is open.</p></div>`;
    const run = `<div class="pg-run"><img src="${b.logo}" alt="${e(b.alt)}"><div class="tb"><p class="num">Account application</p><p class="sub">${e(b.name)}</p></div></div>`;
    const foot = `<div class="pg-foot"><div class="rule"></div><div class="row"><p class="coname"><b>${e(b.name)}</b><br>${e(b.address)}</p><p class="ctr">Applicant initials: __________</p><p class="pgn">Page <span class="pn"></span> of <span class="pt"></span></p></div></div>`;
    const flow = [
      D.blk(`${D.h2('Your business')}${grid([['Legal name (as registered)', 1], ['Trading name'], ['NZBN or company number'], ['GST number'], ['Date trading started'], ['Physical address', 1], ['Postal address', 1], ['Phone'], ['Mobile'], ['Accounts email (for invoices)'], ['Accounts contact name']])}${ticks('Business type:', ['Limited company', 'Sole trader', 'Partnership', 'Trust'])}${ticks('Main work:', b.work)}`),
      D.blk(`${D.h2('Directors, owners or trustees')}${grid([['Full name'], ['Phone'], ['Home address', 1], ['Full name'], ['Phone'], ['Home address', 1]])}`),
      D.blk(`${D.h2('Trade references (suppliers you have an account with)')}${grid([['1. Business name'], ['Phone'], ['2. Business name'], ['Phone'], ['3. Business name'], ['Phone']])}`),
      D.blk(`${D.h2('Your account')}${grid([['Expected monthly spend $'], ['Credit limit requested $']])}${ticks('Do you need a purchase order number on invoices?', ['Yes', 'No'])}`),
      D.blk(`${D.h2('Account terms in short')}<div class="fkey">${key.map(([t, d]) => `<p><b>${e(t)}.</b> ${e(d)}</p>`).join('')}</div><p class="fnote">The full Terms of Trade are attached and form part of this application.</p>`),
      D.blk(`${D.h2('Declaration and credit check authority')}<p class="fpara">I/we apply for a credit account with ${e(b.name)} and confirm the information in this application is true and complete. I/we have read and agree to the Terms of Trade attached, and confirm I am/we are authorised to sign for the applicant. I/we authorise ${e(b.name)} to collect, use and share information about the applicant and the guarantors, including credit checks with credit reporting agencies and the trade references above, to assess this application and manage the account, in line with the Privacy Act 2020.</p>${sigs(['Signed for the applicant', 'Date', 'Print name', 'Position'])}`),
      D.blk(`${D.h2('Personal guarantee (directors or trustees of a company or trust)')}<p class="fpara">In return for ${e(b.name)} opening this account, I/we personally and unconditionally guarantee payment of all money the applicant owes ${e(b.name)}, now and in the future, and agree to be liable as principal debtor. This guarantee continues until all money is paid, is not affected by any time or change of terms given to the applicant, and is joint and several if more than one person signs.</p>${sigs(['Guarantor signature', 'Guarantor signature', 'Print name and date', 'Print name and date', 'Witness signature', 'Witness name, occupation and town'])}`),
      D.blk(`<div class="foffice"><p>OFFICE USE ONLY</p><div>${['Approved by', 'Date', 'Credit limit $', 'Account no.'].map(t => `<span>${t}: ________</span>`).join('')}</div></div>`)
    ];
    const terms = AC.terms(k);
    const after = [`<section class="blk tcs"><h1 class="h1" data-title="Terms of Trade">Terms of Trade</h1><ol data-items>${terms.map(t => `<li>${t.t ? `<b>${e(t.t)}.</b> ` : ''}${e(fillT(k, t.d || ''))}</li>`).join('')}</ol></section>`];
    return { form: true, noBar: true, theme: 'estimate', logo: b.logo, head, run, foot, flow, bottom: '', after, number: 'Account application', fill: true, watermark: true };
  };
  AC.fileName = k => `${AC.biz(k).label} account application.pdf`;
  A.accPdf = async el => { const k = el.dataset.k; App.toast('Making the PDF…'); try { const blob = await App.Docs.toPdf(AC.spec(k)); App.download(AC.fileName(k), blob, 'application/pdf'); if (st.mode === 'drive') { try { await App.G.uploadOrReplace({ name: AC.fileName(k), parent: await App.G.folder('Account applications', await App.G.folder('Accounts', st.rootId)), blob, mime: 'application/pdf' }); } catch (er) { /* the download still worked */ } } } catch (er) { App.toast(er.message, 'err', 6000); } };
  A.accPreview = el => { const k = el.dataset.k; App.Docs.preview(`${AC.biz(k).label} account application`, AC.spec(k), { pdfName: AC.fileName(k) }); };
  A.accEmail = async el => {
    const k = el.dataset.k; const b = AC.biz(k);
    const people = (st.data.customers || []).filter(c => !c.deleted && (c.regular || c.batten) && c.email);
    const m = App.modal(`Send the ${b.label} account application`, `${people.length ? App.field('Client', `<select id="ae-c"><option value="">Someone not in the list (type below)</option>${people.map(c => `<option value="${c.id}">${e(c.company || c.name)}</option>`).join('')}</select>`) : ''}
      <div class="grid2">${App.field('Business name', '<input id="ae-n">')}${App.field('Contact first name', '<input id="ae-f">')}</div>${App.field('Email', '<input id="ae-e" type="email">')}`, { actions: '<button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" id="ae-ok">Next: check the email</button>' });
    const sel = m.querySelector('#ae-c'); if (sel) sel.onchange = () => { const c = people.find(x => x.id === sel.value); if (!c) return; m.querySelector('#ae-n').value = c.company || c.name || ''; m.querySelector('#ae-f').value = (c.name || '').split(' ')[0]; m.querySelector('#ae-e').value = c.email || ''; };
    m.querySelector('#ae-ok').onclick = async () => {
      const name = m.querySelector('#ae-n').value.trim(), first = m.querySelector('#ae-f').value.trim(), to = m.querySelector('#ae-e').value.trim();
      if (!name || !to) return App.toast('Add the business name and email', 'err');
      App.closeModal(); App.toast('Making the PDF…');
      let att; try { att = [{ name: AC.fileName(k), mime: 'application/pdf', base64: await App.blobToBase64(await App.Docs.toPdf(AC.spec(k))) }]; } catch (er) { return App.toast(er.message, 'err'); }
      App.mail.compose({ title: 'Email the account application', kind: 'account', to, subject: `${b.label} account application`, extra: att,
        body: `Hi ${first || 'there'},\n\nThanks for your interest in opening an account with ${b.name}. Please find our account application attached, along with our Terms of Trade.\n\nOnce it's filled in and signed, just reply to this email with a copy (a photo or scan is fine) and we'll get your account set up.\n\nCheers,`,
        onSent: () => { const x = { id: App.uid(), k, name, to, clientId: sel && sel.value || '', sentAt: Date.now(), sentBy: st.me().name, status: 'sent' }; col().push(x); st.touch(x); st.save(); App.refresh(); } });
    };
  };

  /* ---------- the Accounts page ---------- */
  const STAT = { sent: ['Waiting', 'warn'], returned: ['Returned, signed', 'ok'], approved: ['Approved', 'blue'], declined: ['Declined', 'bad'] };
  App.views.accounts = (a, b) => {
    if (a === 'sa' && b && App.Supply) return App.Supply.view(b);
    const apps = col().filter(x => !x.deleted).sort((a, b) => b.sentAt - a.sentAt);
    const card = k => { const b = AC.biz(k); return `<section class="card acc-card"><img src="${b.logo}" alt="${e(b.alt)}" class="acc-logo"><div><h3 style="margin:0">${e(b.label)} account application</h3><p class="hint" style="margin:4px 0 0">${k === 'che' ? 'Steel framing: wall frames, trusses and floor systems. Terms based on your estimate terms.' : 'Building materials and ceiling battens. Terms based on your batten terms.'}</p></div><div class="row-btns"><button class="btn primary" data-act="accPdf" data-k="${k}">Download PDF</button><button class="btn" data-act="accEmail" data-k="${k}">Email to a customer</button><button class="btn ghost" data-act="accPreview" data-k="${k}">Preview</button></div></section>`; };
    return `<div class="page-head"><div><h1>Accounts</h1><p class="sub">Account applications for new customers. Xero comes later.</p></div></div>
      <section class="card acc-xero"><span class="xlogo">xero</span><div style="flex:1"><h3 style="margin:0">Xero</h3><p class="hint" style="margin:4px 0 0">Coming later: link Xero so invoices, payments and what's owed come straight into the app.</p></div><button class="btn" disabled>Connect Xero (coming soon)</button></section>
      <div class="acc-grid">${card('che')}${card('chi')}</div>
      <section class="card"><div class="row" style="justify-content:space-between;flex-wrap:wrap"><h3 style="margin:0">Applications sent</h3><button class="btn small" data-act="accAdd">+ Add one sent another way</button></div>
        ${apps.length ? `<div class="table-scroll"><table class="wtable"><thead><tr><th>Customer</th><th>Form</th><th>Sent</th><th>Status</th><th></th></tr></thead><tbody>${apps.map(x => `<tr><td><b>${e(x.name)}</b><div class="hint">${e(x.to || '')}</div></td><td>${e(AC.biz(x.k).label)}</td><td class="small">${App.fmtShort(App.iso(new Date(x.sentAt)))}</td><td><span class="tag ${STAT[x.status][1]}">${STAT[x.status][0]}${x.status === 'approved' && x.limit ? ', ' + App.money(x.limit, 0) + ' limit' : ''}</span>${x.fileLink ? ` <a class="small" href="${e(x.fileLink)}" target="_blank" rel="noopener">Signed copy</a>` : ''}</td>
          <td class="r nowrap">${x.status === 'sent' ? `<label class="btn small">Returned: upload signed copy<input type="file" accept="application/pdf,image/*" hidden data-act-change="accReturned" data-id="${x.id}"></label>` : ''}${x.status === 'returned' ? `<button class="btn small primary" data-act="accApprove" data-id="${x.id}">Approve</button><button class="btn small ghost" data-act="accDecline" data-id="${x.id}">Decline</button>` : ''}<button class="icon-btn" data-act="accDel" data-id="${x.id}" aria-label="Remove">✕</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">Applications you email from here show up so you can track them.</p>'}</section>
      ${App.Supply ? App.Supply.section() : ''}
      <p class="hint">These are legal documents. Have your lawyer or accountant check the wording before you send them. You can change the terms in Settings, Accounts.</p>`;
  };
  const save = x => { st.touch(x); st.save(); App.refresh(); };
  A.accAdd = () => {
    const m = App.modal('Add an application', `<div class="grid2">${App.field('Business name', '<input id="aa-n">')}${App.field('Email', '<input id="aa-e" type="email">')}</div>${App.field('Form', '<select id="aa-k"><option value="che">CH Engineering</option><option value="chi">CH Industries</option></select>')}`, { actions: '<button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" id="aa-ok">Add</button>' });
    m.querySelector('#aa-ok').onclick = () => { const n = m.querySelector('#aa-n').value.trim(); if (!n) return; const x = { id: App.uid(), k: m.querySelector('#aa-k').value, name: n, to: m.querySelector('#aa-e').value.trim(), sentAt: Date.now(), sentBy: st.me().name, status: 'sent' }; col().push(x); App.closeModal(); save(x); };
  };
  A.accReturned = async el => {
    const x = col().find(z => z.id === el.dataset.id); const f = el.files[0]; if (!f) return;
    if (st.mode === 'drive') { try { const fo = await App.G.folder('Signed applications', await App.G.folder('Accounts', st.rootId)); const up = await App.G.uploadOrReplace({ name: `${x.name} ${AC.biz(x.k).label} account application signed.${(f.name.split('.').pop() || 'pdf')}`, parent: fo, blob: f, mime: f.type }); x.fileLink = up.webViewLink || `https://drive.google.com/file/d/${up.id}/view`; } catch (er) { App.toast('Couldn\'t save the file to Drive: ' + er.message, 'err'); } }
    x.status = 'returned'; x.returnedAt = Date.now(); save(x);
  };
  A.accApprove = el => {
    const x = col().find(z => z.id === el.dataset.id);
    const m = App.modal(`Approve ${x.name}`, `<div class="grid2">${App.field('Credit limit $', '<input id="ap-l" inputmode="decimal">')}${App.field('Account number (optional)', '<input id="ap-n">')}</div>`, { actions: '<button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" id="ap-ok">Approve</button>' });
    m.querySelector('#ap-ok').onclick = () => { x.status = 'approved'; x.limit = App.num(m.querySelector('#ap-l').value); x.accountNo = m.querySelector('#ap-n').value.trim(); x.approvedAt = Date.now(); x.approvedBy = st.me().name;
      const c = x.clientId && (st.data.customers || []).find(z => z.id === x.clientId); if (c) { c.account = { limit: x.limit, no: x.accountNo, approvedAt: x.approvedAt, form: x.k }; st.touch(c); }
      App.closeModal(); save(x); App.toast(`${x.name} approved`); };
  };
  A.accDecline = el => { const x = col().find(z => z.id === el.dataset.id); x.status = 'declined'; save(x); };
  A.accDel = el => { const x = col().find(z => z.id === el.dataset.id); x.deleted = true; save(x); App.undo('Removed', () => { x.deleted = false; st.touch(x); }); };

  /* ---------- Settings, Accounts ---------- */
  App.Set = App.Set || {};
  App.Set.accounts = s => {
    const a = AC.cfg(); const inp = (p, v, x = '') => `<input data-bind="${p}" value="${e(v ?? '')}" ${x}>`;
    const tl = k => { const list = a[k].terms && a[k].terms.length ? a[k].terms : null;
      return `<section class="card"><div class="row" style="justify-content:space-between;flex-wrap:wrap"><h3 style="margin:0">${k === 'che' ? 'CH Engineering' : 'CH Industries'} Terms of Trade</h3>${list ? `<button class="btn small ghost" data-act="accTermsReset" data-k="${k}">Back to the standard wording</button>` : `<button class="btn small" data-act="accTermsEdit" data-k="${k}">Edit the wording</button>`}</div>
        <p class="hint">{company}, {pay} and {interest} are filled in for you.</p>${list ? `<div class="list-ed">${list.map((t, i) => `<div class="row tc-row"><input data-bind="accounts.${k}.terms.${i}.t" value="${e(t.t || '')}" placeholder="Title"><textarea data-bind="accounts.${k}.terms.${i}.d" rows="3">${e(t.d || '')}</textarea><span class="move"><button class="icon-btn" data-act="rowMove" data-path="accounts.${k}.terms" data-i="${i}" data-d="-1" aria-label="Move up">↑</button><button class="icon-btn" data-act="rowMove" data-path="accounts.${k}.terms" data-i="${i}" data-d="1" aria-label="Move down">↓</button></span><button class="icon-btn" data-act="rowDel" data-path="accounts.${k}.terms" data-i="${i}" aria-label="Remove">✕</button></div>`).join('')}<button class="btn small ghost" data-act="rowAdd" data-path="accounts.${k}.terms" data-tpl='{"t":"","d":""}'>Add a term</button></div>` : `<p class="small">${AC.DEFAULT[k]().length} terms, the standard wording.</p>`}</section>`; };
    return `<section class="card"><h3>Account applications</h3><div class="grid2">${App.field('Invoices are due…', inp('accounts.payText', a.payText || AC.payText()))}${App.field('Interest on overdue amounts (% per month)', inp('accounts.interest', a.interest || AC.interest(), 'data-type="num" inputmode="decimal"'))}</div></section>
      <section class="card"><h3>CH Industries details</h3><p class="hint">Leave blank to use the CH Engineering details.</p><div class="grid2">${App.field('Legal name', inp('accounts.chi.name', a.chi.name, 'placeholder="CH Industries"'))}${App.field('Address', inp('accounts.chi.address', a.chi.address))}${App.field('Phone', inp('accounts.chi.phone', a.chi.phone))}${App.field('Email', inp('accounts.chi.email', a.chi.email))}</div></section>
      ${tl('che')}${tl('chi')}`;
  };
  A.accTermsEdit = el => { const k = el.dataset.k; AC.cfg()[k].terms = AC.DEFAULT[k](); S().updatedAt = Date.now(); st.touch(S()); st.save(); App.refresh(); };
  A.accTermsReset = async el => { if (!(await App.confirm('Go back to the standard wording?', 'Your edits to these terms will be replaced.', 'Use the standard wording'))) return; AC.cfg()[el.dataset.k].terms = null; S().updatedAt = Date.now(); st.touch(S()); st.save(); App.refresh(); };
})();
