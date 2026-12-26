// ---------- 🧭 करिअर मार्ग ----------
// वय, शिक्षण, प्रवर्ग यांवरून कोणत्या सरकारी परीक्षा देता येतात ते दाखवते.
// नियम public/career.json मध्ये (content/career.py मधून तयार) — GitHub वरील नवीन प्रत आपोआप येते.
// भरलेली माहिती फक्त याच फोनवर राहते; सर्व्हरवर पाठवली जात नाही.
import './career.css';

const LS = 'gulal.career';
const LS_D = 'gulal.careerData';
const EDU = [['10', '१०वी'], ['12', '१२वी'], ['iti', 'ITI'], ['dip', 'डिप्लोमा'], ['grad', 'पदवी / इंजिनिअरिंग']];
const ENGG = ['civil', 'mech', 'elec', 'comp', 'engg'];
const STREAM = {
  12: ['१२वीची शाखा', [['pcm', 'विज्ञान (गणितासह)'], ['sci', 'विज्ञान (जीवशास्त्र)'], ['com', 'वाणिज्य'], ['arts', 'कला'], ['voc', 'इतर']]],
  iti: ['ITI ट्रेड', [['elec', 'विजतंत्री / तारतंत्री'], ['oth', 'इतर ट्रेड']]],
  dip: ['डिप्लोमा शाखा', [['civil', 'स्थापत्य'], ['mech', 'यांत्रिकी / ऑटो'], ['elec', 'विद्युत / इलेक्ट्रॉनिक्स'], ['comp', 'संगणक / IT'], ['agri', 'कृषी'], ['phar', 'फार्मसी'], ['nurs', 'ANM / GNM नर्सिंग'], ['oth', 'इतर']]],
  grad: ['पदवीची शाखा', [['civil', 'इंजि. स्थापत्य'], ['mech', 'इंजि. यांत्रिकी / ऑटो'], ['elec', 'इंजि. विद्युत / इलेक्ट्रॉनिक्स'], ['comp', 'इंजि. संगणक / IT'], ['engg', 'इंजि. इतर'], ['sci', 'विज्ञान (B.Sc.)'], ['arts', 'कला (B.A.)'], ['com', 'वाणिज्य (B.Com.)'], ['agri', 'कृषी'], ['law', 'कायदा'], ['phar', 'फार्मसी'], ['med', 'वैद्यकीय / नर्सिंग'], ['oth', 'इतर']]],
};
const CAT = [['open', 'खुला'], ['ews', 'EWS'], ['obc', 'OBC / VJ / NT / SBC'], ['sebc', 'SEBC'], ['sc', 'SC'], ['st', 'ST']];
const EXTRA = [['h12', '१२वी पण झाली', ['iti', 'dip']], ['iti', 'ITI पण झाले', ['12', 'dip', 'grad']], ['mrt', 'मराठी टंकलेखन'], ['ent', 'इंग्रजी टंकलेखन'], ['lmv', 'हलके वाहन परवाना'], ['ded', 'D.Ed. / D.El.Ed.', ['12', 'iti', 'dip', 'grad']], ['bed', 'B.Ed.', ['grad']], ['pwd', 'दिव्यांग (४०%+)']];
const XN = { mrt: 'मराठी टंकलेखन प्रमाणपत्र', ent: 'इंग्रजी टंकलेखन प्रमाणपत्र', lmv: 'हलके वाहन परवाना', ded: 'D.Ed.', bed: 'B.Ed.' };
const MON = ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'];
const STEP = { 10: [['12', 2, '१२वी झाल्यावर'], ['iti', 2, 'ITI झाल्यावर'], ['dip', 3, 'डिप्लोमा झाल्यावर'], ['grad', 5, 'पदवी झाल्यावर']], 12: [['dip', 2, 'डिप्लोमा झाल्यावर'], ['grad', 3, 'पदवी झाल्यावर']], iti: [['dip', 2, 'डिप्लोमा झाल्यावर'], ['grad', 5, 'पदवी झाल्यावर']], dip: [['grad', 3, 'पदवी झाल्यावर']], grad: [] };

const blank = () => ({ d: 0, m: 0, y: 0, edu: '', st: '', fin: false, cat: '', sex: '', x: [] });
const plus = (dob, yrs) => { const t = new Date(dob); t.setMonth(t.getMonth() + Math.round(yrs * 12)); return t; };

// ---- नियम: एका भरतीसाठी स्थिती (चाचणीसाठी वेगळे ठेवले) ----
export function haveSet(p, any = false) {
  const h = new Set(['7']);
  const add = (...a) => a.forEach((v) => h.add(v));
  const put = (e, st) => {
    add('10', e);
    if (any) STREAM[e]?.[1].forEach(([k]) => add(`${e}:${k}`)); else if (st) add(`${e}:${st}`);
    if (e === 'grad') {
      add('12');
      if (ENGG.includes(st)) add('grad:engg', '12:pcm');
      if (['sci', 'agri', 'phar', 'med'].includes(st)) add('12:sci');
    }
  };
  if (p.edu) put(p.edu, p.st);
  if (p.edu === '10') h.delete('10:');
  for (const k of p.x) { if (k === 'h12') add('12'); else if (k === 'iti') add('iti'); else add(`x:${k}`); }
  return h;
}
export function lowerSet(p) { // शेवटचे वर्ष: अजून पूर्ण न झालेले शिक्षण वगळून
  const h = haveSet({ ...p, edu: '', st: '' });
  if (p.edu !== '10') h.add('10');
  if (p.edu === 'grad') { h.add('12'); if (ENGG.includes(p.st)) h.add('12:pcm'); }
  return h;
}
const okEdu = (need, h) => need.filter((n) => !n[0].startsWith('x:')).every((n) => n.some((k) => h.has(k)));
export function maxAge(j, p, data, on) {
  const [, m] = j.age; const pwd = p.x.includes('pwd') && !j.nopwd;
  if (j.rel === 'no') return { max: m, extra: 0 };
  if (j.rel === 'ce') return { max: m + (p.cat === 'obc' ? 3 : ['sc', 'st'].includes(p.cat) ? 5 : 0) + (pwd ? 10 : 0), extra: 0 };
  let x = p.cat && p.cat !== 'open' ? (j.back || m + 5) : m;
  if (pwd) x = Math.max(x, 45);
  return { max: x, extra: data.mhPlus && on <= new Date(`${data.mhPlus}T23:59:59`) ? 1 : 0 };
}
export function judge(j, p, data, now = new Date(), o = {}) {
  const dob = new Date(p.y, p.m - 1, p.d);
  const on = j.on && new Date(j.on) > now ? new Date(j.on) : now;
  const full = o.have || haveSet(p); const have = p.fin && !o.have ? lowerSet(p) : full;
  const mx = maxAge(j, p, data, on);
  const from = plus(dob, j.age[0]); const till = plus(dob, mx.max); const till2 = plus(dob, mx.max + mx.extra);
  const r = { j, from, till, max: mx.max, special: false, miss: [], chk: '' };
  if (j.sex && p.sex && p.sex !== 'o' && j.sex !== p.sex) return { ...r, k: 'no', why: j.sex === 'm' ? 'फक्त पुरुष उमेदवारांसाठी' : 'फक्त महिला उमेदवारांसाठी' };
  const test = (h) => okEdu(j.need, h) || (j.st10 && p.cat === 'st' && h.has('10')) || (j.alt && okEdu(j.alt, h) && 'alt') || (j.need.some((n) => n.some((k) => k.startsWith('12:'))) && h.has('12') && ![...h].some((k) => k.startsWith('12:')) && 'alt');
  let e = test(have); let pend = false;
  if (!e && p.fin && !o.have) { e = test(full); pend = !!e; }
  const needEd = j.need.some((n) => n[0] === 'x:ded') && !full.has('x:ded') && !full.has('x:bed'); // D.Ed./B.Ed. हा पूर्ण अभ्यासक्रम आहे, छोटी अट नव्हे
  if (!e || needEd) return { ...r, k: 'no', why: 'शिक्षणाची अट वेगळी आहे' };
  if (on > till2) return { ...r, k: 'old', why: 'वयोमर्यादा ओलांडली' };
  r.special = on > till;
  if (e === 'alt') r.chk = 'विषयाची अट जाहिरातीत तपासा';
  r.miss = j.need.filter((n) => n[0].startsWith('x:') && !n.some((k) => full.has(k)));
  if (pend && !(j.fy || (j.fy12 && p.edu === '12'))) return { ...r, k: 'fin' };
  r.pend = pend;
  if (on < from) return { ...r, k: 'soon' };
  return { ...r, k: r.miss.length ? 'one' : 'now' };
}

export function createCareer(d) {
  const { mr, esc, ic, i3d } = d;
  const rd = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* जागा नाही */ } };
  let data = null; let asked = false; let failed = false;
  let f = { ...blank(), ...(rd(LS) || {}) };
  let edit = !f.done; let grp = 'all'; let err = '';

  const newer = (a, b) => (!a?.jobs ? b : !b?.jobs ? a : `${b.at}.${b.v}` > `${a.at}.${a.v}` ? b : a);
  async function load() {
    if (asked) return; asked = true; failed = false;
    data = newer(await d.localJson('career.json'), rd(LS_D));
    if (!data) { failed = true; asked = false; }
    if (d.view() === 'career') d.render();
    const r = await d.remoteJson('career.json', 360);
    if (r?.jobs && newer(data, r) === r) { data = r; failed = false; wr(LS_D, r); if (d.view() === 'career' && !edit) d.render(); }
  }

  const hd = (sub) => `<header class="gh-hd"><button class="gh-back" data-act="back" aria-label="मागे">${ic('back')}</button><div class="grow"><h1>करिअर मार्ग</h1><p>${sub}</p></div></header>`;
  const chips = (key, list, cur) => `<div class="cr-chips" role="group">${list.map(([k, n]) => `<button class="${(Array.isArray(cur) ? cur.includes(k) : cur === k) ? 'on' : ''}" aria-pressed="${Array.isArray(cur) ? cur.includes(k) : cur === k}" data-act="cr-set" data-k="${key}" data-v="${k}">${n}</button>`).join('')}</div>`;
  const dMr = (t) => `${mr(t.getDate())} ${MON[t.getMonth()]} ${mr(t.getFullYear())}`;
  const mMr = (t) => `${MON[t.getMonth()]} ${mr(t.getFullYear())}`;
  const span = (a, b) => { let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() - (b.getDate() < a.getDate() ? 1 : 0); m = Math.max(0, m); const y = Math.floor(m / 12); const r = m % 12; return y ? `${mr(y)} वर्षे${r ? ` ${mr(r)} महिने` : ''}` : r ? `${mr(r)} महिने` : 'काही दिवस'; };
  const ageN = (x) => (Number.isInteger(x) ? mr(x) : `${mr(Math.floor(x))}½`);

  function formView() {
    const yNow = new Date().getFullYear();
    const sel = (k, first, opts) => `<select data-cr="${k}" aria-label="${first}"><option value="0">${first}</option>${opts.map(([v, n]) => `<option value="${v}" ${Number(f[k]) === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    const S = STREAM[f.edu];
    const ex = EXTRA.filter(([, , only]) => !only || only.includes(f.edu));
    return `${hd('तुम्हाला कोणत्या सरकारी परीक्षा देता येतील?')}
    <main class="wrap cr">
      <section class="cr-card"><h2>जन्मतारीख</h2>
        <div class="cr-dob">${sel('d', 'दिवस', Array.from({ length: 31 }, (_, i) => [i + 1, mr(i + 1)]))}${sel('m', 'महिना', MON.map((n, i) => [i + 1, n]))}${sel('y', 'वर्ष', Array.from({ length: 50 }, (_, i) => [yNow - 13 - i, mr(yNow - 13 - i)]))}</div></section>
      <section class="cr-card"><h2>सर्वोच्च शिक्षण</h2>${chips('edu', EDU, f.edu)}
        ${S ? `<h3>${S[0]}</h3>${chips('st', S[1], f.st)}` : ''}
        ${f.edu ? `<button class="cr-tg ${f.fin ? 'on' : ''}" aria-pressed="${f.fin}" data-act="cr-set" data-k="fin"><span>${f.fin ? ic('check') : ''}</span>${f.edu === '10' ? 'अजून १०वीत शिकत आहे' : 'अजून शिकत आहे (शेवटचे वर्ष)'}</button>` : ''}</section>
      <section class="cr-card"><h2>प्रवर्ग</h2>${chips('cat', CAT, f.cat)}<h3>लिंग</h3>${chips('sex', [['m', 'पुरुष'], ['f', 'महिला'], ['o', 'तृतीयपंथी']], f.sex)}</section>
      <section class="cr-card"><h2>यांपैकी काही आहे का? <small>असेल तरच निवडा</small></h2>${chips('x', ex, f.x)}</section>
      ${err ? `<p class="cr-err" role="alert">${err}</p>` : ''}
      <button class="btn primary big cr-go" data-act="cr-go">माझ्या परीक्षा दाखवा</button>
      <p class="cr-note">${ic('lock', 'il')} ही माहिती फक्त तुमच्या फोनवर राहते. आम्ही ती कुठेही पाठवत नाही.</p>
    </main>${d.tabbar()}`;
  }

  function card(r) {
    const { j } = r; const now = new Date();
    const mx = r.max + (r.special ? 1 : 0);
    const left = r.k === 'now' || r.k === 'one';
    const line = r.k === 'soon' ? `<span class="cr-t wait">${dMr(r.from)} पासून अर्ज करता येईल</span>`
      : r.special ? '<span class="cr-t warn">१ वर्षाच्या विशेष सवलतीत बसता</span>'
      : left || r.k === 'fin' ? `<span class="cr-t ${r.till - now < 366 * 864e5 ? 'warn' : ''}">${mMr(r.till)} पर्यंत संधी • ${span(now, r.till)}</span>` : '';
    return `<details class="cr-job"><summary><span class="grow"><b>${esc(j.t)}</b><small>${esc(j.p)}</small>${line}</span></summary>
      <p class="cr-m">तुमच्यासाठी वयोमर्यादा: ${ageN(j.age[0])} ते ${ageN(mx)} वर्षे</p>
      ${r.miss.length ? `<p class="cr-x">${ic('warn', 'il')} हवे: ${r.miss.map((n) => n.map((k) => XN[k.slice(2)]).join(' किंवा ')).join(', ')}</p>` : ''}
      ${r.pend ? `<p class="cr-x ok">${ic('check', 'il')} शेवटच्या वर्षात असतानाही सहसा अर्ज करता येतो</p>` : ''}
      ${r.chk ? `<p class="cr-x">${ic('warn', 'il')} ${r.chk}</p>` : ''}
      ${f.x.includes('pwd') && j.nopwd ? `<p class="cr-x">${ic('warn', 'il')} शारीरिक मानकांची अट आहे; दिव्यांग आरक्षण जाहिरातीत तपासा</p>` : ''}
      ${j.when ? `<p class="cr-w">${ic('cal', 'il')} ${esc(j.when)}</p>` : ''}
      ${j.n ? `<p class="cr-n">${esc(j.n)}</p>` : ''}
      <div class="cr-ft"><small>नियम: ${j.y === 'आधीची' ? 'आधीच्या जाहिरातीनुसार' : `${j.y} जाहिरातीनुसार`}</small>${j.app ? `<button data-act="cr-prac" data-id="${j.app}">सराव करा</button>` : ''}</div>
    </details>`;
  }

  function resultView() {
    const all = data.jobs.map((j) => judge(j, f, data));
    const by = (k) => all.filter((r) => r.k === k);
    const now = [...by('now'), ...by('one')]; const later = [...by('soon'), ...by('fin')]; const old = by('old');
    const gs = data.groups.filter((g) => now.some((r) => r.j.g === g.id));
    if (grp !== 'all' && !gs.some((g) => g.id === grp)) grp = 'all';
    const dob = new Date(f.y, f.m - 1, f.d);
    const eduN = `${EDU.find(([k]) => k === f.edu)[1].split(' /')[0]}${f.st ? ` • ${STREAM[f.edu][1].find(([k]) => k === f.st)?.[1]}` : ''}`;
    // पुढची वाट
    const cur = new Set(all.filter((r) => ['now', 'one', 'soon', 'fin'].includes(r.k)).map((r) => r.j.id));
    const steps = (STEP[f.edu] || []).map(([e, yrs, n]) => {
      const p = { ...f, edu: e, st: '', fin: false }; const h = haveSet(p, true); if (f.edu === '12' || f.x.includes('h12')) h.add('12');
      const t = new Date(); t.setFullYear(t.getFullYear() + yrs);
      const js = data.jobs.filter((j) => !cur.has(j.id) && ['now', 'one', 'soon'].includes(judge({ ...j, on: '' }, p, data, t, { have: h }).k));
      return { n, js };
    }).filter((s) => s.js.length);
    const sect = (g) => { const l = now.filter((r) => r.j.g === g.id); return `<h2 class="cr-gh">${ic(g.i, 'il')} ${esc(g.n)} <em>${mr(l.length)}</em></h2>${l.map(card).join('')}`; };
    return `${hd('तुमच्या पात्रतेनुसार सरकारी परीक्षा')}
    <main class="wrap cr">
      <section class="cr-sum"><div class="grow"><b class="cr-big">${mr(now.length)}</b><span>परीक्षांसाठी आज तुम्ही पात्र आहात</span><small>वय ${span(dob, new Date())} • ${eduN}${f.fin ? ' (शिकत आहे)' : ''} • ${CAT.find(([k]) => k === f.cat)[1]}</small></div>
        <button data-act="cr-edit">${ic('pencil', 'il')} बदला</button></section>
      ${now.length ? `<div class="cr-chips row"><button class="${grp === 'all' ? 'on' : ''}" data-act="cr-grp" data-v="all">सर्व</button>${gs.map((g) => `<button class="${grp === g.id ? 'on' : ''}" data-act="cr-grp" data-v="${g.id}">${esc(g.n.replace(' (केंद्र सरकार)', ''))}</button>`).join('')}</div>
      <p class="cr-note">पात्रता व तपशील पाहण्यासाठी परीक्षेवर दाबा.</p>${gs.filter((g) => grp === 'all' || g.id === grp).map(sect).join('')}` : '<p class="cr-empty">सध्याच्या वय व शिक्षणावर आज अर्ज करता येईल अशी परीक्षा नाही. खाली पुढच्या संधी पाहा.</p>'}
      ${later.length ? `<h2 class="cr-gh">${ic('clock', 'il')} लवकरच पात्र व्हाल <em>${mr(later.length)}</em></h2>
        ${by('fin').length ? `<details class="cr-dt"><summary>${f.edu === '10' ? '१०वी' : 'सध्याचे शिक्षण'} पूर्ण झाल्यावर <em>${mr(by('fin').length)}</em></summary>${by('fin').map(card).join('')}</details>` : ''}
        ${by('soon').length ? `<details class="cr-dt"><summary>वय पूर्ण झाल्यावर <em>${mr(by('soon').length)}</em></summary>${by('soon').sort((a, b) => a.from - b.from).map(card).join('')}</details>` : ''}` : ''}
      ${steps.length ? `<h2 class="cr-gh">${ic('trend', 'il')} पुढे शिकल्यास नवीन संधी</h2>${steps.map((s) => `<details class="cr-dt"><summary>${s.n} <em>+${mr(s.js.length)}</em></summary><ul>${s.js.map((j) => `<li><b>${esc(j.t)}</b><small>${esc(j.p)}</small></li>`).join('')}</ul></details>`).join('')}<p class="cr-note">काही पदांना ठरावीक शाखा लागते.</p>` : ''}
      ${old.length ? `<details class="cr-dt mute"><summary>वयोमर्यादा ओलांडलेल्या <em>${mr(old.length)}</em></summary><ul>${old.map((r) => `<li><b>${esc(r.j.t)}</b><small>कमाल वय ${ageN(r.max)}</small></li>`).join('')}</ul></details>` : ''}
      <button class="btn cr-share" data-act="cr-share">${ic('share', 'il')} मित्रांना पाठवा</button>
      <p class="cr-note">ही माहिती मार्गदर्शनासाठी आहे (तपासणी: ${dMr(new Date(data.at))}). वय, प्रवर्ग सवलत व पात्रता प्रत्येक जाहिरातीत बदलू शकते. अर्ज करण्यापूर्वी अधिकृत जाहिरात नक्की वाचा. गुलाल हे सरकारी ॲप नाही.</p>
    </main>${d.tabbar()}`;
  }

  function view() {
    if (!data) { load(); return `${hd('')}<main class="wrap cr"><p class="cr-empty">${failed ? 'माहिती उघडली नाही. पुन्हा प्रयत्न करा.' : 'माहिती उघडत आहे…'}</p></main>${d.tabbar()}`; }
    return edit ? formView() : resultView();
  }

  function check() {
    if (!f.d || !f.m || !f.y) return 'जन्मतारीख पूर्ण निवडा.';
    const t = new Date(f.y, f.m - 1, f.d);
    if (t.getMonth() !== f.m - 1) return 'ही तारीख त्या महिन्यात नाही. पुन्हा तपासा.';
    if (!f.edu) return 'तुमचे शिक्षण निवडा.';
    if (STREAM[f.edu] && !f.st) return `${STREAM[f.edu][0]} निवडा.`;
    if (!f.cat) return 'प्रवर्ग निवडा.';
    if (!f.sex) return 'लिंग निवडा.';
    return '';
  }

  function click(act, el) {
    const v = el.dataset.v;
    switch (act) {
      case 'cr-open': edit = !f.done; err = ''; grp = 'all'; d.go('career'); return true;
      case 'cr-set': {
        const k = el.dataset.k;
        if (k === 'x') f.x = f.x.includes(v) ? f.x.filter((a) => a !== v) : [...f.x, v];
        else if (k === 'fin') f.fin = !f.fin;
        else { f[k] = v; if (k === 'edu') { f.st = ''; f.x = f.x.filter((a) => { const o = EXTRA.find(([e]) => e === a)?.[2]; return !o || o.includes(v); }); } }
        err = ''; d.render(); return true;
      }
      case 'cr-go': err = check(); if (err) { d.render(); document.querySelector('.cr-err')?.scrollIntoView({ block: 'center' }); return true; }
        f.done = true; wr(LS, f); edit = false; grp = 'all'; d.render(); window.scrollTo(0, 0); return true;
      case 'cr-edit': edit = true; err = ''; d.render(); window.scrollTo(0, 0); return true;
      case 'cr-grp': grp = v; d.render(); return true;
      case 'cr-prac': d.practise(el.dataset.id); return true;
      case 'cr-share': d.share('तुमच्या वयावर व शिक्षणावर कोणत्या सरकारी परीक्षा देता येतात? गुलाल ॲपमधील ‘करिअर मार्ग’ मध्ये एका मिनिटात पाहा.'); return true;
      default: return false;
    }
  }
  const change = (el) => { const k = el?.dataset?.cr; if (!k) return; f[k] = Number(el.value); err = ''; };
  const back = () => { if (d.view() !== 'career' || !edit || !f.done) return false; f = { ...blank(), ...(rd(LS) || {}) }; edit = false; d.render(); window.scrollTo(0, 0); return true; };
  return { view, click, change, back };
}
