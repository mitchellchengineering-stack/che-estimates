/* Timesheets: the CH Timesheets app inside Framework. It still saves to its own Google script exactly as before;
   Framework hosts it, and makes the fortnight PDF in Framework's style. */
(() => {
  const e = App.esc, st = App.store;
  const T = App.Timesheets = {};
  const STATUS = { sick: 'Sick', annual: 'Annual leave', lwop: 'Leave without pay', bereavement: 'Bereavement', other: 'Other' };
  App.views.timesheets = () => `<div class="page-head"><div><h1>Timesheets</h1><p class="sub">Times save to the timesheet's own Google sheet, as before.</p></div><div class="head-actions ts-actions"><button class="btn primary" data-act="tsSend">Send to accounts</button><button class="btn" data-act="tsLeave">Apply for annual leave</button></div></div>
    <div class="ts-wrap"><iframe id="ts-frame" title="Timesheets" src="timesheets.html?embed=1"></iframe></div>`;
  /* same rules as the timesheet app: start rounds to the nearest 15 (up if late), finish to the nearest 15, 30 min lunch off at 5 h or more */
  const toMin = t => { if (!t || !/^\d{1,2}:\d{2}$/.test(t)) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const fromMin = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const t12 = t => { const m = toMin(t); if (m == null) return ''; const h = Math.floor(m / 60); return ((h % 12) || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? 'am' : 'pm'); };
  const hm = mins => { mins = Math.round(mins || 0); const h = Math.floor(mins / 60), m = mins % 60; return h + 'h' + (m ? ' ' + m + 'm' : ''); };
  const calc = (d, isPH) => { const out = { cs: '', cf: '', lunch: false, minutes: 0 }; if (d.status || (isPH && !d.phOverride)) return out; const s = toMin(d.start), f = toMin(d.finish); if (s == null || f == null) return out; const cs = d.late ? Math.ceil(s / 15) * 15 : Math.round(s / 15) * 15; const cf = Math.round(f / 15) * 15; let w = cf - cs; if (w <= 0) return out; if (w >= 300 && !d.noLunch) { w -= 30; out.lunch = true; } out.cs = fromMin(cs); out.cf = fromMin(cf); out.minutes = w; return out; };
  const dlabel = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-NZ', { weekday: 'short', day: 'numeric', month: 'short' }); };
  /* the old timesheet's colour coding, in the new style: [row tint, edge, label] */
  const COL = { late: ['#fdecea', '#d93a2f', 'Late'], lwop: ['#fff6cc', '#c9a200', 'Leave without pay'], sick: ['#e6f4e9', '#3e9a4c', 'Sick'], annual: ['#e7effb', '#3a72c4', 'Annual leave'], ph: ['#efefec', '#8f8f8a', 'Public holiday'], bereavement: ['#efe9f8', '#7b57b5', 'Bereavement'], other: ['#f3f3f0', '#8a8780', 'Other'] };
  const key = () => `<div class="tsk">${['late', 'sick', 'annual', 'lwop', 'ph', 'bereavement'].map(k => `<span><i style="background:${COL[k][1]}"></i>${COL[k][2]}</span>`).join('')}</div>`;
  const tag = k => `<span class="tst" style="background:${COL[k][0]};color:${COL[k][1]}">${COL[k][2]}</span>`;
  T.spec = f => {
    const D = App.Docs; const end = f.end || f.dates[f.dates.length - 1];
    const range = `${dlabel(f.start)} to ${dlabel(end)}`;
    const mins = x => x && x.hours != null ? Math.round(App.num(x.hours) * 60) : calc(x || {}, false).minutes;
    const dec = m => (m / 60).toFixed(2);
    const people = (f.people || []).filter(p => p.role === 'Worker' || p.role == null || (f.entries || []).some(x => x.workerId === p.id)).filter(p => p.role !== 'Admin' || (f.entries || []).some(x => x.workerId === p.id)).sort((a, b) => a.name.localeCompare(b.name));
    const dayOf = (p, d) => (f.entries || []).find(z => z.workerId === p.id && z.date === d);
    const tot = p => { const w = [0, 0]; (f.entries || []).filter(x => x.workerId === p.id).forEach(x => { const i = f.dates.indexOf(x.date); if (i >= 0) w[i < 7 ? 0 : 1] += mins(x); }); return { w, t: w[0] + w[1] }; };
    const crew = people.reduce((a, p) => { const x = tot(p); a[0] += x.w[0]; a[1] += x.w[1]; return a; }, [0, 0]);
    /* page 1: everyone at a glance */
    const flow = [D.blk(`<div class="stats" style="grid-template-columns:repeat(4,minmax(0,1fr))"><div class="stat"><p class="l">People</p><p class="v">${people.length}</p></div><div class="stat"><p class="l">Week 1</p><p class="v">${hm(crew[0])}</p></div><div class="stat"><p class="l">Week 2</p><p class="v">${hm(crew[1])}</p></div><div class="stat"><p class="l">Fortnight</p><p class="v">${hm(crew[0] + crew[1])}</p><p class="s">${dec(crew[0] + crew[1])} hours</p></div></div>`),
      D.blk(`${D.h2('Everyone this fortnight')}<table class="dt"><thead><tr><th>Name</th><th class="r">Week 1</th><th class="r">Week 2</th><th class="r">Fortnight</th><th class="r">Hours</th><th>Leave and late days</th></tr></thead><tbody data-items>${people.map(p => { const x = tot(p); const c = {}; f.dates.forEach(d => { const z = dayOf(p, d); const k = z && z.status ? (COL[z.status] ? z.status : 'other') : z && z.late ? 'late' : ''; if (k) c[k] = (c[k] || 0) + 1; });
        return `<tr><td><b>${e(p.name)}</b></td><td class="r">${hm(x.w[0])}</td><td class="r">${hm(x.w[1])}</td><td class="r"><b>${hm(x.t)}</b></td><td class="r">${dec(x.t)}</td><td>${Object.entries(c).map(([k, n]) => `${tag(k)}${n > 1 ? `<span class="tsn">× ${n}</span>` : ''}`).join(' ')}</td></tr>`; }).join('')}</tbody></table>`),
      D.blk(key())];
    /* then a page each, like the old timesheet */
    const after = people.map(p => {
      const x = tot(p); let body = '';
      [0, 1].forEach(wk => {
        let wm = 0; const ws = dlabel(f.dates[wk * 7]), we = dlabel(f.dates[wk * 7 + 6]);
        body += `<tr class="tsw"><td colspan="7"><b>Week ${wk + 1}</b><span>${ws} to ${we}</span></td></tr>`;
        f.dates.slice(wk * 7, wk * 7 + 7).forEach(d => {
          const z = dayOf(p, d); const ph = f.holidays && f.holidays[d]; const [y, mo, dd] = d.split('-').map(Number); const wkend = [0, 6].includes(new Date(y, mo - 1, dd).getDay());
          if (wkend && !z && !f.showWeekends) return;
          let k = '', label = '', detail = '', start = '', finish = '', lunch = '', hours = '';
          if (z && z.status) { k = COL[z.status] ? z.status : 'other'; label = COL[k][2]; }
          else if (ph && !(z && z.phOverride)) { k = 'ph'; label = 'Public holiday'; detail = typeof ph === 'string' ? ph : ''; }
          else if (z && (z.start || z.finish)) {
            const c = calc(z, !!ph); const m = mins(z); wm += m;
            start = t12(z.countedStart || c.cs || z.start); finish = t12(z.countedFinish || c.cf || z.finish);
            lunch = (z.lunchDeducted ?? c.lunch) ? '30 min' : (z.noLunch ? 'Not taken' : ''); hours = hm(m);
            if (z.late) { k = 'late'; label = 'Late'; detail = `arrived ${t12(z.start)}`; }
            if (ph) { label = label ? `${label}, worked public holiday` : 'Worked public holiday'; detail = [detail, ph].filter(Boolean).join(', '); }
          }
          const note = `${label ? `<b>${e(label)}</b>` : ''}${label && detail ? ', ' : ''}${e(detail)}${z && z.notes ? `${label || detail ? '<br>' : ''}<span class="tsnote">${e(z.notes)}</span>` : ''}`;
          const [dn, ...rest] = dlabel(d).split(' ');
          body += `<tr class="tsd${k ? ' k k-' + k : ''}"><td class="tse"></td><td><b>${dn.replace(',', '')}</b> ${rest.join(' ')}</td><td>${start}</td><td>${finish}</td><td class="tsl">${lunch}</td><td class="r">${hours ? `<b>${hours}</b>` : '<span class="tsl">-</span>'}</td><td>${note}</td></tr>`;
        });
        body += `<tr class="tst-row"><td class="tse"></td><td><b>Week ${wk + 1} total</b></td><td></td><td></td><td></td><td class="r"><b>${hm(wm)}</b></td><td class="tsl">${dec(wm)} hours</td></tr>`;
      });
      return `<section class="blk tsp"><div class="tsh"><div><p class="tsname">${e(p.name)}</p><p class="tsweeks"><span>Week 1</span> ${hm(x.w[0])} &#160;&#160;&#160; <span>Week 2</span> ${hm(x.w[1])}</p></div><div class="tsbox"><p class="l">Fortnight total</p><p class="v">${hm(x.t)}</p><p class="s">${dec(x.t)} hours</p></div></div>
        <table class="dt tstab"><thead><tr><th class="tse"></th><th>Day</th><th>Start</th><th>Finish</th><th>Lunch</th><th class="r">Hours</th><th>Notes</th></tr></thead><tbody data-items>${body}</tbody></table>${key()}
        <p class="tsrules">Times are rounded to the nearest 15 minutes, and late starts round up to the next 15. 30 minutes is taken off for lunch on days of 5 hours or more unless lunch wasn't taken.</p></section>`;
    });
    return { head: D.fullHead('Fortnight timesheet', range, [['Pay period', 'Wednesday to Tuesday'], ['Printed', App.fmtLong(App.today())]]), run: D.runHead('Fortnight timesheet', range), foot: D.footFull(false), flow, bottom: '', after, number: 'Timesheet' };
  };
  /* called by the timesheet page when you export: Framework makes the PDF, and the timesheet script saves it in "Time Sheet Pdf's" */
  T.make = async f => { const blob = await App.Docs.toPdf(T.spec(f)); const name = `Timesheet ${f.start} to ${f.end || f.dates[f.dates.length - 1]}.pdf`; T.last = { blob, name, f, start: f.start }; return { name, base64: await App.blobToBase64(blob) }; };
  T.download = () => { if (T.last) App.download(T.last.name, T.last.blob, 'application/pdf'); };
  /* older timesheet scripts: download it, and file it in Framework's Drive (Timesheets) */
  T.pdf = async f => {
    const blob = await App.Docs.toPdf(T.spec(f)); const name = `Timesheet ${f.start} to ${f.end || f.dates[f.dates.length - 1]}.pdf`;
    T.last = { blob, name, f, start: f.start };
    App.download(name, blob, 'application/pdf');
    if (st.mode === 'drive') { try { const up = await App.G.uploadOrReplace({ name, parent: await App.G.folder('Timesheets', st.rootId), blob, mime: 'application/pdf' }); return { link: up.webViewLink || `https://drive.google.com/file/d/${up.id}/view` }; } catch (er) { /* the download still worked */ } }
    return {};
  };
  /* email the fortnight's PDF to accounts, checked before it goes */
  const bridge = () => { try { const fr = document.getElementById('ts-frame'); return fr && fr.contentWindow.TSBridge; } catch (er) { return null; } };
  T.send = async () => {
    const b = bridge(); const f = b && b.fortnight();
    if (!T.last || (f && T.last.start !== f.start)) {
      if (!b || !b.isAdmin()) return App.toast('Sign in to the timesheets as an admin first.', 'err', 6000);
      if (b.hasDrafts()) return App.toast('Save your changes in the timesheet first.', 'err', 6000);
      if (!(await App.confirm('Export this fortnight first?', 'The PDF is made and the fortnight is marked as exported, then the email to accounts opens.', 'Export and send'))) return;
      await b.exportNow(); if (!T.last) return;
      const fl = document.getElementById('ts-frame'); try { fl.contentWindow.document.getElementById('layer').innerHTML = ''; } catch (er) { /* fine */ }
    }
    const L = T.last; const to = (App.store.s().emails || {}).accountsEmail || '';
    const people = (L.f.people || []).filter(p => p.role === 'Worker' || (L.f.entries || []).some(x => x.workerId === p.id));
    const mins = (L.f.entries || []).reduce((t2, x) => t2 + Math.round(App.num(x.hours) * 60), 0);
    const range = `${dlabel(L.f.start)} to ${dlabel(L.f.end || L.f.dates[L.f.dates.length - 1])}`;
    App.mail.compose({ title: 'Send timesheets to accounts', kind: 'timesheets', to, subject: `Timesheets: ${range}`,
      body: `Hi,\n\nPlease find attached the timesheets for ${range}: ${people.length} ${people.length === 1 ? 'person' : 'people'}, ${hm(mins)} in total.\n\nCheers,`,
      extra: [{ name: L.name, mime: 'application/pdf', base64: await App.blobToBase64(L.blob) }], onSent: () => App.toast('Timesheets sent to accounts') });
    if (!to) App.toast('Add the accounts email in Settings, Emails, so this fills in for you.', 'err', 6000);
  };
  App.actions.tsSend = () => T.send();
  App.actions.tsLeave = () => { const b = bridge(); if (b && b.startLeave) { b.startLeave(); const fr = document.getElementById('ts-frame'); if (fr) fr.scrollIntoView({ behavior: 'smooth', block: 'start' }); } else App.toast('The timesheets are still loading. Try again in a moment.', 'err'); };
})();
