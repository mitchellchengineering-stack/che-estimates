/* FRAMECAD detailing PDF reader (uses pdf.js) */
App.FC = {
  PDFJS: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  WORKER: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  CATS: ['Walls', 'Joists', 'Floor panels', 'Trusses', 'Roof panels', 'Other'],

  async lib() {
    await App.loadScript(this.PDFJS);
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = this.WORKER;
    return window.pdfjsLib;
  },

  category(group, code) {
    const g = (group || '').toLowerCase();
    if (/wall|panel/.test(g)) return 'Walls';
    if (/joist|floor/.test(g)) return 'Joists';
    if (/truss/.test(g)) return 'Trusses';
    if (/roof/.test(g)) return /^RF/i.test(code) ? 'Roof panels' : 'Trusses';
    if (/^J/i.test(code)) return 'Joists';
    if (/^(Tr|HN|HG|PC|SR|GT|CT|R\d|T\d|H\d)/i.test(code)) return 'Trusses';
    if (/^RF/i.test(code)) return 'Roof panels';
    if (/^(L|N|S|W|P|D)/i.test(code)) return 'Walls';
    return 'Other';
  },
  level(group) {
    if (/\bGF\b|ground|lower/i.test(group)) return 'Ground floor';
    if (/\bFF\b|first|upper|level 1/i.test(group)) return 'First floor';
    return '';
  },
  profileToSection(p) {
    const m = p && p.match(/(75|89|150)\s*[Cc]\s*(\d\.\d{2})/);
    if (m) return { size: `${m[1]}x41`, gauge: m[2] };
    /* top hat: TH0.75 is the purlin, TH0.55 the batten */
    const t = p && p.match(/\bTH\s*(\d\.\d{2})/i);
    if (t) return { size: t[1] === '0.55' ? 'Top hat batten' : 'Top hat purlin', gauge: t[1] };
    return null;
  },

  /* FRAMECAD Structure (with the engineering built in): each sheet has "Quantity Required = 1", "Mark as L1",
     "Assembly Weight" and steel written as 89S41-075-500 (89 mm, 41 flange, 0.75 BMT, G500) */
  MASS: { '89S41-075': 1.147, '89S41-095': 1.45, '89S41-115': 1.75, '150S41-095': 1.90, '150S41-115': 2.294 },
  massPerM(code) { if (this.MASS[code]) return this.MASS[code]; const m = code.match(/^(\d+)S(\d+)-(\d{3})$/); if (!m) return 1.147; const h = +m[1], w = +m[2], t = +m[3] / 100; return (h + 2 * w + 2 * Math.max(10, h * 0.11)) * t * 0.00785 * 1.02; },
  structurePage(items) {
    const text = items.join('|');
    const mark = text.match(/Mark as\|?\s*([A-Za-z]{1,4}\d[\w.\-]*)/) || text.match(/Mark as\s+([A-Za-z]{1,4}\d[\w.\-]*)/);
    if (!mark || !/Quantity Required/i.test(text)) return null;
    const qty = text.match(/Quantity Required\s*=\s*(\d+)/i);
    const kgs = [...text.matchAll(/(?:^|\|)(\d+(?:\.\d+)?)\s*kg(?:\||$)/g)].map(m => parseFloat(m[1]));
    const weight = kgs.length ? kgs[0] : null;
    const profs = {}; (text.match(/\b\d{2,3}S\d{2}-\d{3}/g) || []).forEach(p => { profs[p] = (profs[p] || 0) + 1; });
    const prof = Object.keys(profs).sort((a, b) => profs[b] - profs[a])[0] || '';
    /* member list: qty | 1234mm | 89S41-075-500 */
    let sum = 0; const lintels = [];
    for (let i = 0; i + 2 < items.length; i++) {
      const q = items[i].match(/^(\d{1,3})$/), l = items[i + 1].match(/^(\d{2,5})mm$/), p = items[i + 2];
      if (!q || !l) continue;
      if (/^\d{2,3}S\d{2}-\d{3}/.test(p)) sum += +q[1] * +l[1] / 1000;
      else if (/lintel|beam/i.test(p)) lintels.push({ qty: +q[1], length: +l[1], desc: p });
    }
    const perM = this.massPerM(prof);
    const fromKg = weight ? weight / perM : null;
    /* trust the member list when it agrees with the weight, otherwise work it out from the weight */
    const length = sum && (!fromKg || Math.abs(sum - fromKg) / fromKg < 0.12) ? sum : fromKg;
    const sheet = (text.match(/Working Sheet:\s*([^|]+)/) || [])[1] || '';
    const code = mark[1];
    const wallType = (text.match(/\|(Load Bearing|Non[- ]Load Bearing|Non[- ]?Loadbearing)\|/i) || [])[1] || '';
    const cat = /^Tr/i.test(code) || /truss/i.test(sheet) ? 'Trusses' : /^RF/i.test(code) ? 'Roof panels' : /^Fp/i.test(code) ? 'Floor panels' : /^J/i.test(code) ? 'Joists' : /wall/i.test(sheet) || /^(L|N|W|P)\d/i.test(code) ? 'Walls' : this.category(sheet, code);
    const pm = prof.match(/^(\d+)S\d+-(\d)(\d{2})$/);
    /* a plain type for dockets and checklists, instead of Structure's sheet names (Truss.1, Layouts, WALLS) */
    const group = cat === 'Walls' ? (/non/i.test(wallType) ? 'Non load bearing wall' : /load/i.test(wallType) ? 'Load bearing wall' : 'Wall') : cat === 'Trusses' ? 'Truss' : cat === 'Roof panels' ? 'Roof panel' : cat === 'Floor panels' ? 'Floor panel' : cat === 'Joists' ? 'Joist' : (sheet.trim() || cat);
    return { code, group, category: cat, qty: qty ? +qty[1] : 1, length: length ? Math.round(length * 100) / 100 : null, weight,
      profile: pm ? `${pm[1]}C${pm[2]}.${pm[3]}` : '', steel: prof, lintels,
      eng: { status: (text.match(/Engineering Status\s*=\s*([\d.]+%)/i) || [])[1] || '', header: (text.match(/Header Status\s*=\s*(\w+)/i) || [])[1] || '', stud: (text.match(/Stud Status\s*=\s*(\w+)/i) || [])[1] || '',
        type: wallType || (text.match(/Truss Type:\|?([^|]*In-plane[^|]*)/i) || [])[1] || '', envelope: (text.match(/(\d{3,5}h\s*x\s*\d{3,5}w)/) || [])[1] || '' } };
  },

  async parse(buffer, fileName = '') {
    const pdfjs = await this.lib();
    const doc = await pdfjs.getDocument({ data: buffer }).promise;
    const frames = []; const info = {};
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const items = tc.items.map(i => (i.str || '').trim()).filter(Boolean);
      const text = items.join('\n');
      const len = text.match(/Total Length:\s*([\d.,]+)\s*m/i);
      const wt = text.match(/Total Weight:\s*([\d.,]+)\s*kg/i);
      const qty = text.match(/Quantity:\s*(\d+)/i);
      const prof = text.match(/\b(75|89|150)\s*[Cc]\s*(\d\.\d{2})\b/) || ((m2 => m2 ? [m2[0], 'TH', m2[1]] : null)(text.match(/\bTH\s*(\d\.\d{2})\b/i)));
      let title = null;
      items.forEach(s => {
        const m = s.match(/^(.*\S)\s+-\s+([A-Za-z]{1,4}[\w.]*\d[\w.\-]*)$/);
        if (m && !/^(Total|Estimated|Quantity|Op\d)/i.test(m[1])) title = m;
      });
      if (!title || !(len || qty || prof)) {
        /* not a FRAMECAD Detailer sheet: try FRAMECAD Structure */
        const sp = this.structurePage(items);
        if (sp) frames.push({ id: App.uid(), page: p, name: sp.code, group: sp.group, category: sp.category, level: '', qty: sp.qty, length: sp.length, weight: sp.weight, profile: sp.profile, steel: sp.steel, lintels: sp.lintels, eng: sp.eng, source: 'structure' });
        else if (!info.engineer) { const en = text.match(/\n([A-Z][A-Z' ]{4,40})\n(?:BSc|BE|BEng|ME|MEng)[^\n]*\n[^\n]*(?:CPEng|CMEngNZ)/); const dt = text.match(/DATE:\s*(\d{1,2}\/\d{1,2}\/\d{4})/); if (en) info.engineer = en[1].trim(); if (dt) info.engDate = dt[1]; const code = text.match(/(AS\/NZS 4600:\d{4})/); if (code) info.code = code[1]; }
        continue;
      }
      let group = title[1].split(/\s+-\s+/).pop().replace(/^Detailing\s*/i, '').trim();
      const code = title[2];
      const q = qty ? parseInt(qty[1], 10) : 1;
      frames.push({
        id: App.uid(), page: p, name: code, group, category: this.category(group, code), level: this.level(group),
        qty: q, length: len ? parseFloat(len[1].replace(/,/g, '')) : null, weight: wt ? parseFloat(wt[1].replace(/,/g, '')) : null,
        profile: prof ? (prof[1] === 'TH' ? `TH${prof[2]}` : `${prof[1]}C${prof[2]}`) : ''
      });
    }
    const structure = frames.some(f => f.source === 'structure');
    return this.summarise({ fileName, pages: doc.numPages, frames, readAt: Date.now(), source: structure ? 'FRAMECAD Structure' : 'FRAMECAD Detailer', engineer: info.engineer || '', engDate: info.engDate || '', designCode: info.code || '' });
  },

  summarise(fc) {
    let lm = 0, kg = 0; const byCat = {}, byProfile = {}, byCatLM = {};
    let missing = 0;
    fc.frames.forEach(f => {
      const fl = (f.length || 0) * f.qty; lm += fl; kg += (f.weight || 0) * f.qty;
      byCat[f.category] = (byCat[f.category] || 0) + f.qty;
      byCatLM[f.category] = (byCatLM[f.category] || 0) + fl;
      if (f.profile) byProfile[f.profile] = (byProfile[f.profile] || 0) + fl;
      if (f.length == null) missing++;
    });
    return Object.assign(fc, { totalLM: App.round(lm, 2), totalKg: App.round(kg, 1), byCat, byCatLM, byProfile, missingLength: missing });
  },

  summaryText(fc) {
    return this.CATS.filter(c => fc.byCat[c]).map(c => `${fc.byCat[c]} ${c.toLowerCase()}`).join(', ');
  }
};
