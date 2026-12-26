/* Jobs: once an estimate is accepted it stays in the tracker and shows here as a job.
   On the go lists every live job (CH Engineering and CH Industries); completed jobs move to Completed. */
(() => {
  const e = App.esc, A = App.actions, st = App.store;
  const JL = App.JobsList = {};
  const CHE_STEPS = ['accepted', 'detailing', 'scheduled', 'manufacturing', 'yard', 'delivery', 'delivered'];
  const CHE_SHORT = { accepted: 'Accepted', detailing: 'Being detailed', scheduled: 'Scheduled', manufacturing: 'Manufacturing', yard: 'In yard', delivery: 'Delivery booked', delivered: 'Delivered', complete: 'Complete' };
  const CHI_STEPS = ['accepted', 'booked', 'measured', 'file', 'made', 'installed'];
  const CHI_SHORT = { accepted: 'Accepted', booked: 'Measure booked', measured: 'Measured', file: 'Machine file made', made: 'Made', installed: 'Installed', complete: 'Completed' };
  const day = d => d ? App.fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' }) : '';

  /* one shape for both businesses */
  JL.all = () => {
    const out = [];
    (App.Jobs ? App.Jobs.list() : []).forEach(j => {
      const jb = j.job; const stage = jb.stage || 'accepted'; const done = stage === 'complete';
      const nd = App.Jobs.nextDelivery(j); const chk = App.Jobs.checkDone ? App.Jobs.checkDone(j) : { done: 0, total: 0 };
      const dep = jb.deposit || {}; const depDue = !done && !dep.received && !dep.notRequired && stage === 'accepted';
      let next = '', flags = [];
      if (depDue) { next = 'Deposit not paid'; flags.push(['Deposit due', 'bad']); }
      else if (stage === 'delivered') { next = 'Mark complete, send final invoice'; flags.push(['Ready to finish', 'ok']); }
      else if (nd) next = `Load ${nd.n}, ${day(nd.date)}`;
      else if (stage === 'manufacturing' && chk.total) next = `Factory checklist ${Math.round(chk.done / chk.total * 100)}%`;
      else if (stage === 'detailing') next = 'Detailing sign-off';
      else if (stage === 'accepted') next = 'Book in for detailing';
      else next = CHE_SHORT[stage] || '';
      if (nd && nd.date && nd.date <= App.addDays(App.today(), 3) && nd.date >= App.today()) flags.push([nd.date === App.today() ? 'Delivery today' : `Due ${App.fmtDate(nd.date, { weekday: 'short' })}`, 'warn']);
      const bc = jb.backcost && jb.backcost.done && App.Jobs.backTotals ? App.Jobs.backTotals(j) : null;
      const fin = jb.final || {};
      out.push({ biz: 'CHE', id: j.id, num: st.displayNumber(j), href: `#/job/${j.id}`, client: j.client.company || j.client.name || '', site: j.siteAddress || j.heading || '', stage, stageLabel: CHE_SHORT[stage] || stage, step: Math.max(0, CHE_STEPS.indexOf(stage)), steps: CHE_STEPS.length, next, nextDate: nd ? nd.date : '', flags, value: st.totals(j).sub, done, completedAt: jb.completedAt || 0, acceptedAt: j.acceptedAt || '', profit: bc, finalLabel: fin.paidAt ? ['Paid', 'ok'] : fin.sentAt ? ['Sent', 'blue'] : ['Not sent', 'warn'] });
    });
    (App.Battens && App.Battens.jobs ? App.Battens.jobs() : []).filter(x => x.job).forEach(x => {
      const jb = x.job; const stage = jb.stage || 'accepted'; const done = stage === 'complete'; let next = '', flags = [], nextDate = '';
      if (stage === 'accepted') next = 'Book the measure';
      else if (stage === 'booked') { next = jb.measureDate ? `Measure, ${day(jb.measureDate)}` : 'Measure'; nextDate = jb.measureDate || ''; }
      else if (stage === 'measured') next = 'Make the machine file';
      else if (stage === 'file' || stage === 'made') { next = jb.installDate ? `Install, ${day(jb.installDate)}` : 'Book the install'; nextDate = jb.installDate || ''; }
      else if (stage === 'installed') { next = 'Mark complete, send the invoice'; flags.push(['Ready to finish', 'ok']); }
      if (nextDate && nextDate <= App.addDays(App.today(), 3) && nextDate >= App.today()) flags.push([nextDate === App.today() ? 'Today' : `Due ${App.fmtDate(nextDate, { weekday: 'short' })}`, 'warn']);
      const total = App.Battens.calc ? App.Battens.calc(x).total : 0;
      out.push({ biz: 'CHI', id: x.id, num: x.number, href: `#/battens/job/${x.id}`, client: (x.client && (x.client.company || x.client.name)) || '', site: [x.lot, x.address].filter(Boolean).join(', '), stage, stageLabel: CHI_SHORT[stage] || stage, step: Math.max(0, CHI_STEPS.indexOf(stage)), steps: CHI_STEPS.length, next, nextDate, flags, value: total, done, completedAt: jb.completedAt || jb.invoiceSentAt || 0, acceptedAt: x.acceptedAt || '', profit: null, finalLabel: jb.paidAt ? ['Paid', 'ok'] : jb.invoiceSentAt ? ['Sent', 'blue'] : ['Not sent', 'warn'] });
    });
    return out;
  };
  JL.filtered = () => {
    const tab = App.state.jlTab || 'live', biz = App.state.jlBiz || 'all', q = (App.state.jlQ || '').toLowerCase(), sort = App.state.jlSort || 'next';
    let list = JL.all().filter(j => tab === 'all' || (tab === 'done' ? j.done : !j.done)).filter(j => biz === 'all' || j.biz === biz).filter(j => !q || `${j.num} ${j.client} ${j.site}`.toLowerCase().includes(q));
    const by = { next: (a, b) => (a.nextDate || '9999').localeCompare(b.nextDate || '9999') || String(b.num).localeCompare(String(a.num)), num: (a, b) => String(b.num).localeCompare(String(a.num)), client: (a, b) => a.client.localeCompare(b.client), value: (a, b) => b.value - a.value, done: (a, b) => b.completedAt - a.completedAt };
    return list.sort(tab === 'done' && sort === 'next' ? by.done : by[sort] || by.next);
  };
  App.views.jobs = () => {
    const all = JL.all(); const live = all.filter(j => !j.done); const done = all.filter(j => j.done);
    const tab = App.state.jlTab || 'live', biz = App.state.jlBiz || 'all';
    const wk = App.weekStart ? App.weekStart(App.today()) : App.today();
    const delThisWeek = (App.Jobs ? App.Jobs.list() : []).reduce((t, j) => t + (j.job.loads || []).filter(l => !l.delivered && l.date >= wk && l.date <= App.addDays(wk, 6)).length, 0);
    const ready = live.filter(j => j.flags.some(f => f[0] === 'Ready to finish')).length;
    const list = JL.filtered();
    const seg = (name, opts, val, act) => `<div class="seg">${opts.map(([k, l]) => `<label><input type="radio" name="${name}" value="${k}" data-act-change="${act}" ${val === k ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
    const bar = j => `<div class="jl-prog">${Array.from({ length: j.steps }, (_, k) => `<i class="${k <= j.step ? 'on' : ''}"></i>`).join('')}</div>`;
    const row = j => `<a class="jl-row card" href="${j.href}"><div class="jl-id"><span class="row" style="gap:8px;flex-wrap:wrap"><b>${e(j.num)}</b><span class="tag ${j.biz === 'CHE' ? 'blue' : 'warn'}">${j.biz}</span>${j.flags.map(f => `<span class="tag ${f[1]}">${e(f[0])}</span>`).join('')}</span><span class="jl-site">${e(j.site || 'No site address')}</span><span class="hint">${e(j.client)}</span></div>
      ${j.done ? `<div><span class="hint">Completed</span><b>${j.completedAt ? App.fmtShort(App.iso(new Date(j.completedAt))) : '-'}</b></div><div><span class="hint">Profit</span><b>${j.profit ? `${App.money(j.profit.profit, 0)} (${App.pct(j.profit.margin)})` : '<span class="hint">Not back-costed</span>'}</b></div><div><span class="hint">Final invoice</span><span class="tag ${j.finalLabel[1]}">${j.finalLabel[0]}</span></div>`
        : `<div><b class="jl-stage">${e(j.stageLabel)}</b>${bar(j)}</div><div><span class="hint">Next</span><b>${e(j.next || '-')}</b></div><div class="r"><span class="hint">Value</span><b>${App.money(j.value, 0)}</b></div>`}
      <span class="btn small">Open</span></a>`;
    return `<div class="page-head"><div><h1>Jobs</h1><p class="sub">Accepted estimates, from start to finish. They stay in the Estimate tracker too.</p></div>
      <div class="head-actions"><a class="btn" href="#/production">Production board</a><button class="btn" data-act="jlPdf">Print the list</button></div></div>
      <div class="jl-sum"><div><span>On the go</span><b>${live.length} job${live.length === 1 ? '' : 's'}</b></div><div><span>Value on the go</span><b>${App.money(live.reduce((t, j) => t + j.value, 0), 0)}</b></div><div><span>Deliveries this week</span><b>${delThisWeek}</b></div><div><span>Ready to finish</span><b>${ready}</b></div></div>
      <div class="row jl-bar">${seg('jlt', [['live', `On the go (${live.length})`], ['open', `Open jobs (${App.OpenJobs ? App.OpenJobs.list().filter(j => j.status !== 'closed').length : 0})`], ['done', `Completed (${done.length})`], ['all', 'All']], tab, 'jlTab')}${seg('jlb', [['all', 'All'], ['CHE', 'CH Engineering'], ['CHI', 'CH Industries']], biz, 'jlBiz')}<span style="flex:1"></span>
        <input type="search" placeholder="Search jobs" value="${e(App.state.jlQ || '')}" data-act-change="jlQ" aria-label="Search jobs"><select data-act-change="jlSort" aria-label="Sort">${[['next', tab === 'done' ? 'Most recently completed' : 'Next date'], ['num', 'Job number'], ['client', 'Client'], ['value', 'Value']].map(([k, l]) => App.opt(k, `Sort: ${l}`, App.state.jlSort || 'next')).join('')}</select></div>
      ${tab === 'open' && App.OpenJobs ? App.OpenJobs.listHtml() : list.length ? `<div class="jl-list ${tab === 'done' ? 'done' : ''}">${list.map(row).join('')}</div>` : `<div class="empty"><h2>${tab === 'done' ? 'No completed jobs yet' : 'No jobs on the go'}</h2><p>${tab === 'done' ? 'When you mark a job complete it moves here.' : 'When an estimate is accepted it shows here as a job.'}</p></div>`}`;
  };
  A.jlTab = el => { App.state.jlTab = el.value; App.refresh(); };
  A.jlBiz = el => { App.state.jlBiz = el.value; App.refresh(); };
  A.jlQ = el => { App.state.jlQ = el.value; App.refresh(); };
  A.jlSort = el => { App.state.jlSort = el.value; App.refresh(); };
  A.jlPdf = () => {
    const R = App.Reports, D = App.Docs; const tab = App.state.jlTab || 'live'; const list = JL.filtered();
    const flow = [D.blk(tab === 'done'
      ? `<table class="dt"><thead><tr><th>Job</th><th>Client and site</th><th>Completed</th><th class="r">Value</th><th class="r">Profit</th><th>Final invoice</th></tr></thead><tbody data-items>${list.map(j => `<tr><td>${e(j.num)}</td><td>${e(j.client)}<br><span class="hint">${e(j.site)}</span></td><td>${j.completedAt ? App.fmtShort(App.iso(new Date(j.completedAt))) : ''}</td><td class="r">${App.money(j.value, 0)}</td><td class="r">${j.profit ? `${App.money(j.profit.profit, 0)} (${App.pct(j.profit.margin)})` : '-'}</td><td>${j.finalLabel[0]}</td></tr>`).join('')}</tbody></table>`
      : `<table class="dt"><thead><tr><th>Job</th><th>Client and site</th><th>Stage</th><th>Next</th><th class="r">Value</th></tr></thead><tbody data-items>${list.map(j => `<tr><td>${e(j.num)}</td><td>${e(j.client)}<br><span class="hint">${e(j.site)}</span></td><td>${e(j.stageLabel)}</td><td>${e(j.next)}</td><td class="r">${App.money(j.value, 0)}</td></tr>`).join('')}</tbody></table>`)];
    R.show('Jobs', R.spec(tab === 'done' ? 'Completed jobs' : 'Jobs on the go', `${list.length} job${list.length === 1 ? '' : 's'}`, [['As at', App.fmtLong(App.today())]], flow), `Jobs ${App.today()}`);
  };
})();
