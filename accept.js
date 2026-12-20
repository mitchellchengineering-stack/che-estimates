/* Accept online and Variations.
   The estimate email gets an "Accept this estimate" button; a variation email gets "Approve".
   Both go to a page run by the helper script, which saves the client's answer for the app to pick up. */
(() => {
  const e = App.esc, A = App.actions, st = App.store, S = () => st.s();
  const token = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), b => b.toString(16).padStart(2, '0')).join('');
  const AC = App.Accept = {
    url() { const u = (S().emails && S().emails.trackingUrl || '').trim(); return App.helperOk(u) ? u : ''; },
    on() { return !!AC.url() && S().estimate.acceptOnline !== false; },
    battenLink(x) {
      if (!AC.on()) return '';
      if (!x.acceptToken) x.acceptToken = token();
      x.acceptInfo = { total: App.Battens ? App.Battens.calc(x).total : App.num(x.price) }; st.touch(x); st.save();
      return `${AC.url()}?a=accept&e=${encodeURIComponent(x.id)}&t=${x.acceptToken}`;
    },
    link(est) {
      if (!AC.on()) return '';
      if (!est.acceptToken) { est.acceptToken = token(); st.touch(est); st.save(); }
      est.acceptInfo = { depositPct: S().estimate.depositPct };
      return `${AC.url()}?a=accept&e=${encodeURIComponent(est.id)}&t=${est.acceptToken}`;
    },
    varLink(est, v) { if (!AC.url()) return ''; if (!v.token) v.token = token(); return `${AC.url()}?a=var&e=${encodeURIComponent(est.id)}&v=${encodeURIComponent(v.id)}&t=${v.token}`; },
    button(href, label) { return `<p style="margin:22px 0"><a href="${e(href)}" style="display:inline-block;background:#f5c400;color:#15171a;font-family:Arial,sans-serif;font-weight:bold;font-size:15px;padding:13px 24px;border-radius:10px;text-decoration:none">${e(label)}</a></p>`; },
    /* apply what clients did on the page */
    apply(list) {
      let changed = false;
      (list || []).forEach(r => {
        const bx = !st.get(r.estId) && (st.data.battens || []).find(x => x.id === r.estId);
        if (bx && r.type === 'accept') {
          if (bx.onlineAccept && bx.onlineAccept.at === r.at) return; if (bx.status === 'accepted') return;
          bx.status = 'accepted'; bx.acceptedAt = App.iso(new Date(r.at)); bx.clientPo = r.po || ''; bx.job = bx.job || { stage: 'accepted', plans: [], machine: { rows: [], frameset: bx.address || '' }, rooms: 30 };
          bx.onlineAccept = { name: r.name, po: r.po, at: r.at, ack: false }; (bx.activity = bx.activity || []).push({ at: Date.now(), by: r.name, text: `Accepted online. PO/reference: ${r.po || '-'}` }); st.touch(bx); changed = true; return;
        }
        const est = st.get(r.estId); if (!est) return;
        if (r.type === 'accept') {
          if (est.onlineAccept && est.onlineAccept.at === r.at) return;
          if (est.status === 'accepted') return;
          est.status = 'accepted'; est.acceptedAt = App.iso(new Date(r.at)); est.clientPo = r.po || est.clientPo;
          if (est.type !== 'items' || est.toProduction !== false) { est.job = est.job || App.Est.newJob(); est.job.acceptedAt = est.acceptedAt; }
          const t = st.totals(est); Object.assign(est.job.deposit, { amount: App.round(t.deposit, 2), pct: S().estimate.depositPct, mode: 'pct' });
          if (est.workings.framecad && !est.job.frames.length) est.job.frames = App.clone(est.workings.framecad.frames);
          est.onlineAccept = { name: r.name, po: r.po, at: r.at, ack: false };
          st.upsertCustomer(est); st.log(est, `Accepted online by ${r.name}. PO/reference: ${r.po || '-'}`); st.touch(est); changed = true;
        } else if (r.type === 'variation') {
          const v = (est.variations || []).find(x => x.id === r.varId); if (!v || v.respondedAt === r.at) return;
          v.status = r.decision === 'decline' ? 'declined' : 'approved'; v.respondedAt = r.at; v.approvedBy = r.name; v.approvedAt = App.iso(new Date(r.at)); v.online = true; v.ack = false;
          st.log(est, `Variation V${v.n} ${v.status} online by ${r.name}`); st.touch(est); changed = true;
        }
      });
      if (changed) { st.save(); if (App.Sales) App.Sales.syncFromEstimates(); App.refresh && App.refresh(); }
    },
    needs() {
      const out = [];
      (st.data.battens || []).filter(x => !x.deleted && x.onlineAccept && !x.onlineAccept.ack).forEach(x => out.push({ lvl: 'blue', t: `${x.onlineAccept.name} accepted ${x.number} online`, s: `Batten job, PO ${x.onlineAccept.po || '-'}`, b: 'Open job', href: `#/battens/job/${x.id}` }));
      st.live().forEach(x => {
        if (x.onlineAccept && !x.onlineAccept.ack) out.push({ lvl: 'blue', t: `${x.onlineAccept.name} accepted ${st.displayNumber(x)} online`, s: `PO ${x.onlineAccept.po || '-'}. Check the deposit and email accounts`, b: 'Open job', href: `#/job/${x.id}` });
        (x.variations || []).filter(v => v.online && !v.ack && !v.deleted).forEach(v => out.push({ lvl: v.status === 'approved' ? 'blue' : 'amber', t: `${v.approvedBy} ${v.status} V${v.n} on ${st.displayNumber(x)}`, s: v.title, b: 'Open', href: `#/job/${x.id}/variations` }));
      });
      return out;
    }
  };

  /* ---------- the "accepted online" banner on the job ---------- */
  AC.banner = est => {
    const o = est.onlineAccept; if (!o || o.ack) return '';
    return `<div class="banner accept-banner"><span><b>${e(o.name)} accepted this online</b> on ${App.fmtStamp(o.at)}, PO/reference <b>${e(o.po || '-')}</b>. The deposit is set to ${S().estimate.depositPct}%: change it below if this job is different.</span>
      <span class="row-btns" style="margin:0">${S().emails.accountsEmail ? '<button class="btn small primary" data-act="accountsEmail">Email accounts</button>' : ''}${est.client.email ? '<button class="btn small" data-act="acceptThanks">Send thank-you email</button>' : ''}<button class="btn small ghost" data-act="acceptAck">Done</button></span></div>`;
  };
  /* is the helper set up for Accept online? opens its test page */
  A.acceptTest = async () => {
    const raw = (S().emails.trackingUrl || '').trim();
    if (raw && !App.helperOk(raw)) return App.modal('That isn\'t the helper link', `<p>Settings, Emails has <b>${e(raw)}</b> as the helper web app link, so the Accept button was going there instead of to your helper.</p><ol><li>Open the <b>CH Estimates helper</b> at script.google.com.</li><li><b>Deploy &gt; Manage deployments</b>, and copy the <b>Web app URL</b>. It looks like https://script.google.com/macros/s/…/exec</li><li>Paste it into <b>Settings, Emails, Helper web app link</b>, then click Test again.</li></ol>`, {});
    const u = AC.url(); if (!u) return App.toast('Add the helper web app link first (Settings, Emails)', 'err', 6000);
    const dep = (u.match(/\/s\/([^/]+)\/exec/) || [])[1] || '';
    const depLine = dep ? `<p class="hint">The link in Settings, Emails is for deployment <b>…${e(dep.slice(-10))}</b>. In <b>Deploy &gt; Manage deployments</b>, the Deployment ID should end the same way. If it doesn't, copy the Web app URL from there into Settings, Emails.</p>` : '';
    if (!/\/exec(\?|$)/.test(u)) return App.modal('Check the helper link', `<p>The link in Settings, Emails should end in <b>/exec</b>. Copy the <b>Web app URL</b> from Deploy &gt; Manage deployments.</p>`, {});
    App.toast('Checking the helper…');
    try {
      const r = await fetch(`${u}?a=ping&t=${Date.now()}`); const type = r.headers.get('content-type') || ''; const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch (er) { /* not JSON */ }
      if (j && j.acceptOnline) return App.modal('Accept online is ready', `<p>Your helper is set up${j.version ? ` (version ${e(j.version)})` : ''}${j.folder ? ' and can see the app\'s data' : ', but it <b>can\'t find the app\'s data file</b>. Check the FOLDER_ID at the top of the helper'}.</p><p class="hint">When a client accepts, it shows on Needs you within a couple of minutes.</p>`, {});
      const gif = /image\/gif/.test(type) || txt.startsWith('GIF');
      const login = /<html|<!doctype/i.test(txt);
      App.modal(gif ? 'The new code is saved, but not live yet' : login ? 'The helper asked for a sign-in' : 'The helper needs updating',
        gif ? `<p>The link answered with the old helper, so the code you saved hasn't been put live. Saving isn't enough in Apps Script: it has to be deployed as a <b>new version</b>.</p><ol><li>In the helper, click <b>Deploy &gt; Manage deployments</b> (not New deployment).</li><li>Click the <b>pencil</b> on the web app deployment.</li><li>Under <b>Version</b>, pick <b>New version</b>, then <b>Deploy</b>.</li><li>Come back and click Test again.</li></ol>${depLine}`
        : login ? `<p>The link opened a Google sign-in or error page instead of the helper, so clients would see that too.</p><ol><li>In the helper, <b>Deploy &gt; Manage deployments</b>, the pencil.</li><li>Set <b>Execute as: Me</b> and <b>Who has access: Anyone</b> (not "Anyone with a Google account").</li><li><b>Version: New version</b>, <b>Deploy</b>.</li></ol>${depLine}`
        : `<p>The link works, but the helper answered without Accept online.</p><ol><li>Check the helper has only one file with the code in it (an older copy in a second file can win).</li><li>Replace the code with <b>Code-Mitchell.gs</b> and Save.</li><li><b>Deploy &gt; Manage deployments</b>, the pencil, <b>Version: New version</b>, <b>Deploy</b>.</li></ol>${depLine}<p class="hint">What it sent back: ${e(txt.slice(0, 120))}</p>`, {});
    } catch (er) { App.modal('Couldn\'t reach the helper', `<p>The browser couldn't open the helper link. Check the link in Settings, Emails ends in <b>/exec</b>, and that the deployment's <b>Who has access</b> is <b>Anyone</b>.</p>${depLine}<p class="hint">${e(er.message)}</p>`, {}); }
  };
  A.acceptAck = () => { const est = App.cur; est.onlineAccept.ack = true; st.touch(est); st.save(); App.refresh(); };
  A.acceptThanks = () => { const est = App.cur; const t = App.mail.tpl('thanks', est); App.mail.compose({ title: 'Thank-you email', est, kind: 'thanks', to: est.client.email, subject: t.subject, body: t.body, onSent: () => { st.log(est, 'Thank-you email sent'); st.save(); } }); };

  /* ---------- Variations ---------- */
  const V = App.Var = {
    list(est) { return (est.variations || []).filter(v => !v.deleted); },
    approved(est) { return V.list(est).filter(v => v.status === 'approved'); },
    total(est) { return V.approved(est).reduce((t, v) => t + App.num(v.price), 0); },
    cost(est) { return V.approved(est).reduce((t, v) => t + App.num(v.cost), 0); }
  };
  const STATUS = { draft: ['Draft', ''], sent: ['Waiting for the client', 'warn'], approved: ['Approved', 'ok'], declined: ['Declined', 'bad'] };
  V.tab = est => {
    const list = V.list(est); const t = st.totals(est);
    list.filter(v => v.online && !v.ack).forEach(v => { v.ack = true; st.touch(est); });
    if (list.some(v => v.online)) st.save();
    return `<section class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Variations</h3><button class="btn primary" data-act="varEdit">+ Add a variation</button></div>
      <p class="hint">Anything that changes after the job is accepted. Price it, send it to the client to approve, and it's added to the job total.</p>
      ${list.length ? `<div class="table-scroll"><table class="wtable"><thead><tr><th>Variation</th><th>Asked for</th><th class="r">Price excl GST</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.map(v => `<tr><td><b>V${v.n}: ${e(v.title)}</b>${v.desc ? `<div class="hint">${e(v.desc.slice(0, 120))}</div>` : ''}</td><td class="small">${App.fmtShort(App.iso(new Date(v.createdAt)))}${v.askedBy ? ', ' + e(v.askedBy) : ''}</td><td class="r"><b>${App.money(v.price)}</b></td>
        <td><span class="tag ${STATUS[v.status][1]}">${STATUS[v.status][0]}${v.status === 'approved' || v.status === 'declined' ? ` ${App.fmtShort(v.approvedAt)}` : ''}</span>${v.approvedBy ? `<div class="hint">${e(v.approvedBy)}${v.online ? ', online' : ''}</div>` : ''}</td>
        <td class="r nowrap">${v.status === 'draft' || v.status === 'sent' ? `<button class="btn small primary" data-act="varSend" data-id="${v.id}">${v.status === 'sent' ? 'Email again' : 'Send to client'}</button><button class="btn small" data-act="varMark" data-id="${v.id}">Mark approved</button>` : ''}${v.status === 'approved' && S().emails.accountsEmail ? `<button class="btn small" data-act="varAccounts" data-id="${v.id}">Email accounts</button>` : ''}<button class="btn small" data-act="varPdf" data-id="${v.id}">PDF</button><button class="btn small ghost" data-act="varEdit" data-id="${v.id}">Edit</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">No variations on this job.</p>'}
      <div class="var-tot"><span>Original price <b>${App.money(t.sub)}</b> + approved variations <b>${App.money(V.total(est))}</b></span><b>Job total ${App.money(t.sub + V.total(est))} excl GST</b></div></section>`;
  };
  const cur = () => App.cur; const vById = id => (cur().variations || []).find(v => v.id === id);
  A.varEdit = el => {
    const est = cur(); const v = el.dataset.id ? vById(el.dataset.id) : null;
    const m = App.modal(v ? `V${v.n}: ${v.title}` : 'Add a variation', `${App.field('What\'s changing (short)', `<input id="vr-t" value="${e(v ? v.title : '')}" placeholder="e.g. Raise stud height to 2.7 m">`)}
      ${App.field('Details', `<textarea id="vr-d" rows="4" placeholder="What's changing and why">${e(v ? v.desc || '' : '')}</textarea>`)}
      <div class="grid3">${App.field('Price to the client (excl GST)', `<input id="vr-p" inputmode="decimal" value="${e(v ? v.price : '')}">`)}${App.field('Extra cost to you (optional)', `<input id="vr-c" inputmode="decimal" value="${e(v ? v.cost || '' : '')}">`)}${App.field('Who asked for it', `<input id="vr-a" value="${e(v ? v.askedBy || '' : '')}">`)}</div>
      ${App.field('Effect on delivery (optional)', `<input id="vr-del" value="${e(v ? v.delivery || '' : '')}" placeholder="e.g. Adds 2 days">`)}`,
      { wide: true, actions: `${v ? '<button class="btn ghost danger" id="vr-x">Remove</button>' : ''}<button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" id="vr-ok">Save</button>` });
    m.querySelector('#vr-ok').onclick = () => {
      const g = id => m.querySelector(id).value.trim(); if (!g('#vr-t')) return App.toast('Say what\'s changing', 'err');
      const o = v || { id: App.uid(), n: (est.variations || []).filter(x => !x.deleted).length + 1, status: 'draft', createdAt: Date.now(), by: st.me().name };
      Object.assign(o, { title: g('#vr-t'), desc: g('#vr-d'), price: App.num(g('#vr-p')), cost: App.num(g('#vr-c')), askedBy: g('#vr-a'), delivery: g('#vr-del') });
      if (!v) { est.variations = est.variations || []; est.variations.push(o); st.log(est, `Variation V${o.n} added: ${o.title}`); }
      st.touch(est); st.save(); App.closeModal(); App.refresh();
    };
    if (v) m.querySelector('#vr-x').onclick = async () => { if (!(await App.confirm(`Remove V${v.n}?`, '', 'Remove'))) return; v.deleted = true; st.touch(est); st.save(); App.closeModal(); App.refresh(); };
  };
  V.spec = (est, v) => {
    const R = App.Reports, D = App.Docs; const gst = App.num(v.price) * 0.15;
    const flow = [D.blk(R.stats([['Price excl GST', App.money(v.price), ''], ['GST', App.money(gst), ''], ['Total incl GST', App.money(App.num(v.price) + gst), '']])),
      R.section('What\'s changing', `<div class="note"><p><b>${e(v.title)}</b></p><p>${App.textToHtml(v.desc || '')}</p></div>`)];
    if (v.delivery) flow.push(R.section('Effect on delivery', `<div class="note"><p>${e(v.delivery)}</p></div>`));
    const others = V.approved(est).filter(x => x.id !== v.id).reduce((t, x) => t + App.num(x.price), 0);
    flow.push(R.section('Job total', R.table(['', 'Excl GST'], [['Original price', App.money(st.totals(est).sub)], ['Other approved variations', App.money(others)], ['This variation', App.money(v.price)], ['<b>Job total with this variation</b>', `<b>${App.money(st.totals(est).sub + others + App.num(v.price))}</b>`]], [1])));
    flow.push(D.blk(v.status === 'approved' ? `<div class="note"><p><b>Approved</b> by ${e(v.approvedBy || '')} on ${App.fmtLong(v.approvedAt)}${v.online ? ' (online)' : ''}.</p></div>` : D.signRow([['Approved by', '2fr'], ['Signed', '2fr'], ['Date', '1fr']])));
    return R.spec('Variation', `V${v.n} to ${st.displayNumber(est)}`, [['Client', est.client.company || est.client.name], ['Site', est.siteAddress || '']], flow, 'estimate');
  };
  A.varPdf = el => { const est = cur(); const v = vById(el.dataset.id); App.Reports.show(`Variation V${v.n}`, V.spec(est, v), `${st.displayNumber(est)} Variation V${v.n}`); };
  A.varSend = async el => {
    const est = cur(); const v = vById(el.dataset.id); if (!est.client.email) return App.toast('Add the client\'s email on the estimate first', 'err');
    const link = AC.varLink(est, v); st.touch(est); st.save();
    App.toast('Making the variation PDF…');
    let extra = [];
    try { const blob = await App.Docs.toPdf(V.spec(est, v)); extra = [{ name: `${st.displayNumber(est)} Variation V${v.n}.pdf`, mime: 'application/pdf', base64: await App.blobToBase64(blob) }]; } catch (er) {}
    const first = (est.client.name || '').split(' ')[0] || 'there';
    const body = `Hi ${first},\n\nAs discussed, here's variation V${v.n} to ${st.displayNumber(est)} (${est.heading || ''}): ${v.title}.\n\nThe price for this change is ${App.money(v.price)} excl GST.${v.delivery ? ' ' + v.delivery + '.' : ''} The details are in the attached PDF.\n\n${link ? 'You can approve it online with the button below, or just reply to this email.' : 'Just reply to this email to approve it.'}\n\nCheers,`;
    App.mail.compose({ title: `Send V${v.n} to the client`, est, kind: 'variation', to: est.client.email, subject: `Variation V${v.n} to ${st.displayNumber(est)}: ${v.title}`, body, extra, buttonLink: link, buttonLabel: 'Approve this variation',
      onSent: () => { v.status = 'sent'; v.sentAt = Date.now(); st.log(est, `Variation V${v.n} sent to the client`); st.touch(est); st.save(); App.refresh(); } });
  };
  A.varMark = async el => {
    const est = cur(); const v = vById(el.dataset.id);
    const who = await App.prompt(`Who approved V${v.n}?`, est.client.name || ''); if (!who) return;
    Object.assign(v, { status: 'approved', approvedBy: who, approvedAt: App.today() }); st.log(est, `Variation V${v.n} approved by ${who}`); st.touch(est); st.save(); App.refresh();
  };
  A.varAccounts = el => {
    const est = cur(); const v = vById(el.dataset.id);
    const body = `Hi,\n\nVariation V${v.n} on ${st.displayNumber(est)} for ${est.client.company || est.client.name} has been approved by ${v.approvedBy || 'the client'}.\n\nClient PO / reference: ${est.clientPo || 'not given'}\nVariation: ${v.title}\nPrice (excl GST): ${App.money(v.price)}\nJob total now (excl GST): ${App.money(st.totals(est).sub + V.total(est))}\n\nThe variation is attached. Could you please add it to their next invoice?\n\nCheers,`;
    (async () => { let extra = []; try { const blob = await App.Docs.toPdf(V.spec(est, v)); extra = [{ name: `${st.displayNumber(est)} Variation V${v.n}.pdf`, mime: 'application/pdf', base64: await App.blobToBase64(blob) }]; } catch (er) {}
      App.mail.compose({ title: 'Email accounts about the variation', est, kind: 'accounts', to: S().emails.accountsEmail, subject: `Variation approved: V${v.n} on ${st.displayNumber(est)}`, body, extra, onSent: () => { v.invoiced = Date.now(); st.log(est, `Accounts emailed about V${v.n}`); st.touch(est); st.save(); } }); })();
  };
})();
