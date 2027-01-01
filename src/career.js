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
const EXTRA = [['h12', '१२वी पण झाली', ['iti', 'dip']], ['iti', 'ITI पण झाले', ['12', 'dip', 'grad']], ['mrt', 'मराठी टंकलेखन'], ['ent', 'इंग्रजी टंकलेखन'], ['lmv', 'हलके वाहन परवाना'], ['ded', 'D.Ed. / D.El.Ed.', ['12', 'iti', 'dip', 'grad']], ['bed', 'B.Ed.', ['grad']], ['pwd', 'दिव्यांग (४०%+)'], ['job', 'सध्या नोकरी / व्यवसाय', ['grad']], ['prac', '१ वर्ष वकिली', ['grad'], ['law']], ['mbbs', 'MBBS', ['grad'], ['med']]];
const fits = (o, f) => (!o[2] || o[2].includes(f.edu)) && (!o[3] || o[3].includes(f.st));
const XN = { mrt: 'मराठी टंकलेखन प्रमाणपत्र', ent: 'इंग्रजी टंकलेखन प्रमाणपत्र', lmv: 'हलके वाहन परवाना', ded: 'D.Ed.', bed: 'B.Ed.', job: 'सध्या नोकरी किंवा व्यवसाय', prac: '१ वर्ष वकिलीचा अनुभव', mbbs: 'MBBS पदवी' };
const GAIN = { mrt: ['मराठी टंकलेखन', '३० श.प्र.मि. प्रमाणपत्र'], ent: ['इंग्रजी टंकलेखन', '४० श.प्र.मि. प्रमाणपत्र'], lmv: ['हलके वाहन परवाना', 'LMV'], job: ['नोकरी किंवा व्यवसाय', 'सोबत सुरू असल्यास'], prac: ['१ वर्ष वकिली', 'अनुभव प्रमाणपत्रासह'] };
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
  if (j.req && !p.x.includes(j.req)) r.miss = [...r.miss, [`x:${j.req}`]];
  if (pend && !(j.fy || (j.fy12 && p.edu === '12'))) return { ...r, k: 'fin' };
  r.pend = pend;
  if (on < from) return { ...r, k: 'soon' };
  return { ...r, k: r.miss.length ? 'one' : 'now' };
}

// ---- दिलेल्या वयाला सर्व परीक्षांची स्थिती (आजचे वय = खरी तारीख) ----
export const ageOf = (p, t = new Date()) => { let a = t.getFullYear() - p.y; if (t.getMonth() + 1 < p.m || (t.getMonth() + 1 === p.m && t.getDate() < p.d)) a -= 1; return a; };
export function judgeAt(data, p, age, now = new Date()) {
  const k = age - ageOf(p, now);
  if (!k) return data.jobs.map((j) => judge(j, p, data, now));
  const t = new Date(now); t.setFullYear(t.getFullYear() + k);
  const dd = k > 0 ? data : { ...data, mhPlus: '' }; // भूतकाळाला आजची विशेष सवलत लागू नाही
  return data.jobs.map((j) => judge({ ...j, on: '' }, k > 0 ? { ...p, fin: false } : p, dd, t));
}
// अर्जाची स्थिती: open / soon / shut / null (तारीख माहीत नाही)
const day = (s, end) => new Date(`${s}T${end ? '23:59:59' : '00:00:00'}`);
export function applyState(j, now = new Date()) {
  if (j.ap) {
    const [a, b] = j.ap; const from = day(a); const to = b ? day(b, true) : null;
    if (now < from) return { k: 'soon', from, ex: !!j.ex };
    if (to ? now <= to : now - from < 14 * 864e5) return { k: 'open', to, ex: !!j.ex };
    return to ? { k: 'shut' } : null;
  }
  return j.sh ? { k: 'shut' } : null;
}

export function createCareer(d) {
  const { mr, esc, ic, i3d } = d;
  const rd = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* जागा नाही */ } };
  let data = null; let asked = false; let failed = false;
  let f = { ...blank(), ...(rd(LS) || {}) };
  let edit = !f.done; let grp = 'all'; let err = '';
  let sub = ''; let sim = null; let what = []; let homeY = 0; // sub: '' | grp | what | road
  const LS_S = 'gulal.career.saved';
  let saved = rd(LS_S); if (!Array.isArray(saved)) saved = [];

  const newer = (a, b) => (!a?.jobs ? b : !b?.jobs ? a : `${b.at}.${b.v}` > `${a.at}.${a.v}` ? b : a);
  async function load() {
    if (asked) return; asked = true; failed = false;
    data = newer(await d.localJson('career.json'), rd(LS_D));
    if (!data) { failed = true; asked = false; }
    if (d.view() === 'career') d.render();
    const r = await d.remoteJson('career.json', 360);
    if (r?.jobs && newer(data, r) === r) { data = r; failed = false; wr(LS_D, r); if (d.view() === 'career' && !edit) d.render(); }
  }

  const hd = (sub, title = 'करिअर मार्ग') => `<header class="gh-hd"><button class="gh-back" data-act="back" aria-label="मागे">${ic('back')}</button><div class="grow"><h1>${title}</h1><p>${sub}</p></div></header>`;
  const chips = (key, list, cur) => `<div class="cr-chips" role="group">${list.map(([k, n]) => `<button class="${(Array.isArray(cur) ? cur.includes(k) : cur === k) ? 'on' : ''}" aria-pressed="${Array.isArray(cur) ? cur.includes(k) : cur === k}" data-act="cr-set" data-k="${key}" data-v="${k}">${n}</button>`).join('')}</div>`;
  const dMr = (t) => `${mr(t.getDate())} ${MON[t.getMonth()]} ${mr(t.getFullYear())}`;
  const mMr = (t) => `${MON[t.getMonth()]} ${mr(t.getFullYear())}`;
  const span = (a, b) => { let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() - (b.getDate() < a.getDate() ? 1 : 0); m = Math.max(0, m); const y = Math.floor(m / 12); const r = m % 12; return y ? `${mr(y)} वर्षे${r ? ` ${mr(r)} महिने` : ''}` : r ? `${mr(r)} महिने` : 'काही दिवस'; };
  const ageN = (x) => (Number.isInteger(x) ? mr(x) : `${mr(Math.floor(x))}½`);

  function formView() {
    const yNow = new Date().getFullYear();
    const sel = (k, first, opts) => `<select data-cr="${k}" aria-label="${first}"><option value="0">${first}</option>${opts.map(([v, n]) => `<option value="${v}" ${Number(f[k]) === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    const S = STREAM[f.edu];
    const ex = EXTRA.filter((o) => fits(o, f));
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

  const MS = ['जाने.', 'फेब्रु.', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑग.', 'सप्टें.', 'ऑक्टो.', 'नोव्हें.', 'डिसें.'];
  const dS = (t) => `${mr(t.getDate())} ${MS[t.getMonth()]}`;
  const stTag = (j) => {
    const a = applyState(j); if (!a) return '';
    if (a.k === 'open') return `<span class="cr-t">अर्ज सुरू${a.to ? ` • ${dS(a.to)} पर्यंत` : ''}</span>`;
    if (a.k === 'soon') return `<span class="cr-t wait">अर्ज ${dS(a.from)} पासून${a.ex ? ' (अपेक्षित)' : ''}</span>`;
    return '<span class="cr-t shut">सध्या अर्ज बंद</span>';
  };
  const cur = () => ageOf(f);
  const age = () => (sim == null ? cur() : sim);
  const list = (a = age(), p = f) => judgeAt(data, p, a);
  const nNow = (rs) => rs.filter((r) => r.k === 'now').length;
  const nOne = (rs) => rs.filter((r) => r.k === 'one').length;
  const gTile = { mh: ['landmark', 'महाराष्ट्र शासन'], ssc: ['office', 'SSC'], rail: ['train', 'रेल्वे'], bank: ['rupee', 'बँक, पोस्ट'], upsc: ['crown', 'UPSC'], def: ['shield', 'सैन्य'], eng: ['gear', 'अभियंत्यांसाठी'] };

  function card(r) {
    const { j } = r; const now = new Date();
    const mx = r.max + (r.special ? 1 : 0);
    const left = r.k === 'now' || r.k === 'one';
    const line = r.k === 'soon' ? `<span class="cr-t wait">${dMr(r.from)} पासून पात्र</span>`
      : r.special ? '<span class="cr-t warn">१ वर्षाच्या विशेष सवलतीत बसता</span>'
      : left || r.k === 'fin' ? `<span class="cr-t ${r.till - now < 366 * 864e5 ? 'warn' : ''}">${mMr(r.till)} पर्यंत संधी${r.till > now ? ` • ${span(now, r.till)}` : ''}</span>` : '';
    const on = saved.includes(j.id);
    return `<details class="cr-job"><summary><span class="grow"><b>${esc(j.t)}${j.nw ? ' <i class="cr-nw">नवीन</i>' : ''}</b><small>${esc(j.p)}</small>${stTag(j)} ${line}${r.miss.length ? ` <span class="cr-t warn">हवे: ${r.miss.map((n) => n.map((k) => XN[k.slice(2)]).join(' / ')).join(', ')}</span>` : ''}</span>
      <button class="cr-sv ${on ? 'on' : ''}" data-act="cr-save" data-id="${j.id}" aria-pressed="${on}" aria-label="${esc(j.t)} जतन करा">${ic('bookmark', '', on)}</button></summary>
      <p class="cr-m">तुमच्यासाठी वयोमर्यादा: ${ageN(j.age[0])} ते ${ageN(mx)} वर्षे</p>
      ${r.pend ? `<p class="cr-x ok">${ic('check', 'il')} शेवटच्या वर्षात असतानाही सहसा अर्ज करता येतो</p>` : ''}
      ${r.chk ? `<p class="cr-x">${ic('warn', 'il')} ${r.chk}</p>` : ''}
      ${f.x.includes('pwd') && j.nopwd ? `<p class="cr-x">${ic('warn', 'il')} शारीरिक मानकांची अट आहे; दिव्यांग आरक्षण जाहिरातीत तपासा</p>` : ''}
      ${j.when ? `<p class="cr-w">${ic('cal', 'il')} ${esc(j.when)}</p>` : ''}
      ${j.n ? `<p class="cr-n">${esc(j.n)}</p>` : ''}
      <div class="cr-ft"><small>नियम: ${j.y === 'आधीची' ? 'आधीच्या जाहिरातीनुसार' : `${j.y} जाहिरातीनुसार`}</small>${j.app ? `<button data-act="cr-prac" data-id="${j.app}">सराव करा</button>` : ''}</div>
    </details>`;
  }
  const thin = (r) => `<li><span class="grow"><b>${esc(r.j.t)}${r.j.nw ? ' <i class="cr-nw">नवीन</i>' : ''}</b><small>${r.k === 'old' ? esc(r.j.p) : esc(r.why)}</small></span>${r.k === 'old' ? `<em>कमाल ${ageN(r.max)}</em>` : ''}</li>`;
  const note = () => `<p class="cr-note">ही माहिती मार्गदर्शनासाठी आहे (तपासणी: ${dMr(new Date(data.at))}). वय, प्रवर्ग सवलत व पात्रता प्रत्येक जाहिरातीत बदलू शकते. अर्ज करण्यापूर्वी अधिकृत जाहिरात नक्की वाचा. गुलाल हे सरकारी ॲप नाही.</p>`;
  const h2 = (i, t, n) => `<h2 class="cr-gh">${ic(i, 'il')} ${t}${n == null ? '' : ` <em>${mr(n)}</em>`}</h2>`;

  // वयाची पट्टी: प्रत्येक वयाला किती परीक्षा (एकदाच मोजून ठेवतो)
  let memo = { key: '' };
  function ages() {
    const key = JSON.stringify([f, data.at, data.v, new Date().toDateString()]);
    if (memo.key === key) return memo.v;
    const c = cur(); const lo = Math.min(18, c); const v = []; let hi = c;
    for (let a = lo; a <= 50; a++) { const rs = list(a); const n = nNow(rs); v.push({ a, n }); if (n || nOne(rs)) hi = Math.max(hi, a); }
    memo = { key, v: v.filter((x) => x.a <= hi + 1) };
    return memo.v;
  }
  const bars = () => { const v = ages(); const top = Math.max(1, ...v.map((x) => x.n)); return v.map((x) => `<i class="${x.a === age() ? 'on' : ''}" style="height:${Math.max(4, Math.round((x.n / top) * 100))}%"></i>`).join(''); };
  const sumText = (rs) => { const one = nOne(rs); return `<b class="cr-big">${mr(nNow(rs))}</b><div class="grow"><span>${age() === cur() ? 'परीक्षांसाठी आज पात्र' : `परीक्षा ${mr(age())} व्या वर्षी`}</span><small>${one ? `+${mr(one)} एक अट पूर्ण केल्यास` : 'तुमच्या वय व शिक्षणानुसार'}</small></div>`; };
  function tiles(rs) {
    const eng = f.st && ENGG.includes(f.st);
    return data.groups.filter((g) => g.id !== 'eng' || eng || rs.some((r) => r.j.g === 'eng' && ['now', 'one'].includes(r.k))).map((g) => {
      const l = rs.filter((r) => r.j.g === g.id); const n = nNow(l); const one = nOne(l); const soon = l.filter((r) => ['soon', 'fin'].includes(r.k)).length; const old = l.filter((r) => r.k === 'old').length;
      const t = gTile[g.id] || [g.i, esc(g.n)];
      const s = one ? `+${mr(one)} एका अटीसह` : n ? 'परीक्षा पाहा' : soon ? `${mr(soon)} लवकरच` : old > l.length / 2 ? 'वय ओलांडले' : 'अट वेगळी';
      return `<button class="cr-tile t-${g.id} ${n || one ? '' : 'off'}" data-act="cr-grp" data-v="${g.id}"><span class="o">${ic(t[0])}<em>${mr(n)}</em></span><b>${t[1]}</b><small>${s}</small></button>`;
    }).join('');
  }
  // एक अट पूर्ण केल्यास किती परीक्षा वाढतात
  const gains = (base = f) => Object.keys(GAIN).filter((k) => !f.x.includes(k) && fits(EXTRA.find(([e]) => e === k), f)).map((k) => {
    const p = { ...base, x: [...base.x.filter((a) => a !== k)] };
    return { k, n: nNow(list(cur(), { ...p, x: [...p.x, k] })) - nNow(list(cur(), p)) };
  });
  function steps() {
    const all = list(cur()); const have = new Set(all.filter((r) => ['now', 'one', 'soon', 'fin'].includes(r.k)).map((r) => r.j.id));
    return (STEP[f.edu] || []).map(([e, yrs, n]) => {
      const p = { ...f, edu: e, st: '', fin: false }; const h = haveSet(p, true); if (f.edu === '12' || f.x.includes('h12')) h.add('12');
      const t = new Date(); t.setFullYear(t.getFullYear() + yrs);
      return { n, js: data.jobs.filter((j) => !have.has(j.id) && ['now', 'one', 'soon'].includes(judge({ ...j, on: '' }, p, data, t, { have: h }).k)) };
    }).filter((x) => x.js.length);
  }
  function road() {
    const c = cur(); const out = []; let prev = list(c).filter((r) => r.k === 'now'); let n = prev.length;
    let any = n > 0; // आधी पात्र परीक्षा नसल्या तरी (उदा. १५ वर्षे) पुढील संधी दाखवतो
    for (let a = c + 1; a <= 50 && (n || !any); a++) {
      const now = list(a).filter((r) => r.k === 'now'); const ids = new Set(now.map((r) => r.j.id));
      const shut = prev.filter((r) => !ids.has(r.j.id)); const was = new Set(prev.map((r) => r.j.id)); const open = now.filter((r) => !was.has(r.j.id));
      if (shut.length || open.length) out.push({ a, n: now.length, shut, open });
      prev = now; n = now.length; any = any || n > 0;
    }
    return out;
  }

  function homeSub() {
    const rs = list(); const v = ages(); const c = cur(); const today = list(c);
    const g = gains().sort((a, b) => b.n - a.n)[0]; const st = steps();
    const dates = today.filter((r) => ['now', 'one', 'soon', 'fin'].includes(r.k)).map((r) => ({ r, a: applyState(r.j) })).filter((x) => x.a && x.a.k !== 'shut').sort((x, y) => (x.a.k === y.a.k ? (x.a.from || x.a.to || 0) - (y.a.from || y.a.to || 0) : x.a.k === 'open' ? -1 : 1));
    const mine = today.filter((r) => saved.includes(r.j.id));
    const eduN = `${EDU.find(([k]) => k === f.edu)[1].split(' /')[0]}${f.st ? ` • ${STREAM[f.edu][1].find(([k]) => k === f.st)?.[1]}` : ''}`;
    const last = v[v.length - 1].a; const hope = v.some((x) => x.a >= c && x.n);
    return `${hd('तुमच्या पात्रतेनुसार सरकारी परीक्षा')}
    <main class="wrap cr">
      <section class="cr-sum"><div class="cr-r"><div id="cr-sum" class="cr-r grow" aria-live="polite">${sumText(rs)}</div><button data-act="cr-edit">${ic('pencil', 'il')} बदला</button></div>
        <small>${eduN}${f.fin ? ' (शिकत आहे)' : ''} • ${CAT.find(([k]) => k === f.cat)[1]}</small>
        ${c < 50 ? `<div class="cr-sl"><div class="cr-r"><label class="grow" for="cr-age">वय सरकवून पाहा</label><b id="cr-agen">${mr(age())} वर्षे</b></div>
        <div class="cr-bars" id="cr-bars" aria-hidden="true">${bars()}</div>
        <input id="cr-age" type="range" min="${v[0].a}" max="${last}" step="1" value="${age()}">
        <div class="cr-r cr-ax"><span>${mr(v[0].a)}</span><button id="cr-back" data-act="cr-today" ${age() === c ? 'hidden' : ''}>आजच्या वयावर या (${mr(c)})</button><span>${mr(last)}</span></div></div>` : ''}</section>
      <h2 class="cr-gh">कोणते क्षेत्र?</h2><div class="cr-tiles" id="cr-tiles">${tiles(rs)}</div>
      ${v.some((x) => x.n) && hope ? `<button class="cr-all" data-act="cr-grp" data-v="all">${ic('list', 'il')} सर्व पात्र परीक्षा एकत्र पाहा ${ic('chev', 'il')}</button>` : ''}
      ${g?.n > 0 || st.length ? `<button class="cr-strip" data-act="cr-what">${ic('wand')}<span class="grow"><b>काय केल्यास संधी वाढतील?</b><small>${g?.n > 0 ? `${GAIN[g.k][0]}: +${mr(g.n)} परीक्षा` : `${st[0].n}: +${mr(st[0].js.length)} परीक्षा`}</small></span>${ic('chev')}</button>` : ''}
      ${hope ? `<button class="cr-strip b" data-act="cr-road">${ic('road')}<span class="grow"><b>वयानुसार वाट पाहा</b><small>कोणत्या वयात कोणती परीक्षा बंद होते?</small></span>${ic('chev')}</button>` : ''}
      ${mine.length ? `${h2('bookmark', 'माझ्या जतन परीक्षा', mine.length)}${mine.map((r) => (['old', 'no'].includes(r.k) ? `<ul class="cr-thin">${thin(r)}</ul>` : card(r))).join('')}` : ''}
      ${dates.length ? `${h2('bell', 'अर्ज सुरू व लवकरच')}${dates.slice(0, 4).map((x) => card(x.r)).join('')}` : ''}
      <button class="btn cr-share" data-act="cr-share">${ic('share', 'il')} मित्रांना पाठवा</button>${note()}
    </main>${d.tabbar()}`;
  }

  function grpSub() {
    const all = list().filter((r) => grp === 'all' || r.j.g === grp); const by = (k) => all.filter((r) => r.k === k);
    const G = data.groups.find((g) => g.id === grp); const c = cur();
    const now = by('now'); const one = by('one'); const fin = by('fin'); const soon = by('soon').sort((a, b) => a.from - b.from); const old = by('old').sort((a, b) => b.max - a.max); const no = by('no');
    const few = !now.length && !one.length;
    const secs = grp === 'all' ? data.groups.map((g) => { const l = now.filter((r) => r.j.g === g.id); return l.length ? `${h2((gTile[g.id] || [g.i])[0], esc(g.n), l.length)}${l.map(card).join('')}` : ''; }).join('') : now.length ? `${h2('ok', 'तुम्ही पात्र आहात', now.length)}${now.map(card).join('')}` : '';
    return `${hd(age() === c ? 'तुमच्या पात्रतेनुसार' : `${mr(age())} व्या वर्षी`, G ? esc(G.n) : 'सर्व पात्र परीक्षा')}
    <main class="wrap cr">
      ${few ? `<p class="cr-empty">${age() === c ? 'या क्षेत्रात आज थेट पात्र अशी परीक्षा नाही.' : 'या वयात या क्षेत्रात पात्र अशी परीक्षा नाही.'} कारण खाली पाहा.</p>` : ''}
      ${secs}
      ${one.length ? `${h2('unlock', 'एक अट पूर्ण केल्यास', one.length)}${one.map(card).join('')}` : ''}
      ${fin.length ? `${h2('grad', f.edu === '10' ? '१०वी पूर्ण झाल्यावर' : 'सध्याचे शिक्षण पूर्ण झाल्यावर', fin.length)}${fin.map(card).join('')}` : ''}
      ${soon.length ? `${h2('clock', 'वय पूर्ण झाल्यावर', soon.length)}${soon.map(card).join('')}` : ''}
      ${old.length ? `<details class="cr-dt mute" ${now.length ? '' : 'open'}><summary>वयोमर्यादा ओलांडली <em>${mr(old.length)}</em></summary><ul class="cr-thin in">${old.map(thin).join('')}</ul></details>` : ''}
      ${no.length && grp !== 'all' ? `<details class="cr-dt mute" ${few && !old.length ? 'open' : ''}><summary>शिक्षण किंवा इतर अट वेगळी <em>${mr(no.length)}</em></summary><ul class="cr-thin in">${no.map(thin).join('')}</ul></details>` : ''}
      <button class="btn cr-share" data-act="cr-share">${ic('share', 'il')} मित्रांना पाठवा</button>${note()}
    </main>${d.tabbar()}`;
  }

  function whatSub() {
    const p = { ...f, x: [...f.x, ...what] }; const a = list(cur()); const b = list(cur(), p); const was = new Set(a.filter((r) => r.k === 'now').map((r) => r.j.id));
    const neu = b.filter((r) => r.k === 'now' && !was.has(r.j.id)); const gs = gains(p).filter((g) => g.n > 0 || what.includes(g.k)); const st = steps();
    return `${hd('एक बदल करा, नवीन संधी पाहा', 'काय केल्यास?')}
    <main class="wrap cr">
      <section class="cr-sum"><div class="cr-r">${neu.length ? `<b class="cr-big was">${mr(was.size)}</b>${ic('arrow')}` : ''}<b class="cr-big">${mr(nNow(b))}</b><div class="grow"><span>परीक्षांसाठी पात्र</span><small>${neu.length ? `${mr(neu.length)} नवीन ${neu.length > 1 ? 'परीक्षा उघडल्या' : 'परीक्षा उघडली'}` : 'खालील अट चालू करून पाहा'}</small></div></div></section>
      ${gs.length ? `<h2 class="cr-gh">हे केल्यास</h2>${gs.map((g) => { const on = what.includes(g.k); return `<button class="cr-sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-act="cr-wt" data-v="${g.k}"><span class="grow"><b>${GAIN[g.k][0]}</b><small>${GAIN[g.k][1]}</small></span>${g.n > 0 ? `<em>+${mr(g.n)}</em>` : ''}<i></i></button>`; }).join('')}` : ''}
      ${neu.length ? `${h2('unlock', 'नवीन उघडलेल्या', neu.length)}${neu.map(card).join('')}` : ''}
      ${st.length ? `${h2('trend', 'पुढे शिकल्यास नवीन संधी')}${st.map((x) => `<details class="cr-dt"><summary>${x.n} <em>+${mr(x.js.length)}</em></summary><ul>${x.js.map((j) => `<li><b>${esc(j.t)}</b><small>${esc(j.p)}</small></li>`).join('')}</ul></details>`).join('')}<p class="cr-note">काही पदांना ठरावीक शाखा लागते.</p>` : ''}
    </main>${d.tabbar()}`;
  }

  function roadSub() {
    const rs = list(cur()); const l = road(); const top = l.reduce((m, x) => (x.shut.length > (m?.shut.length || 0) ? x : m), null);
    const names = (js) => { const n = js.slice(0, 5).map((r) => esc(r.j.t)).join(', '); return js.length > 5 ? `${n} आणि ${mr(js.length - 5)} इतर` : n; };
    return `${hd('वयानुसार तुमची वाट', 'वयाचा मार्ग')}
    <main class="wrap cr">
      <section class="cr-sum"><div class="cr-r"><b class="cr-big">${mr(nNow(rs))}</b><div class="grow"><span>परीक्षांसाठी आज पात्र</span><small>${top ? `${mr(top.a)} व्या वर्षी सर्वाधिक ${mr(top.shut.length)} बंद होतात` : 'तुमच्या वय व शिक्षणानुसार'}</small></div></div></section>
      <ol class="cr-road"><li class="me"><i>${mr(cur())}</i><div><b>तुम्ही इथे आहात <em>${mr(nNow(rs))}</em></b><small>${data.groups.map((g) => [gTile[g.id]?.[1] || g.n, nNow(rs.filter((r) => r.j.g === g.id))]).filter(([, n]) => n).map(([t, n]) => `${esc(t)} ${mr(n)}`).join(' • ') || 'आज थेट पात्र परीक्षा नाही'}</small></div></li>
      ${l.map((x) => `<li><i>${mr(x.a)}</i><div><b>${[x.shut.length ? `${mr(x.shut.length)} परीक्षा बंद` : '', x.open.length ? `${mr(x.open.length)} नवीन` : ''].filter(Boolean).join(', ')} <em>${mr(x.n)}</em></b>${x.shut.length ? `<small>${names(x.shut)}</small>` : ''}${x.open.length ? `<small class="ok">नवीन: ${names(x.open)}</small>` : ''}</div></li>`).join('')}</ol>
      <p class="cr-note">सध्याच्या शिक्षणावर आधारित अंदाज. सरकारने वयोमर्यादा बदलल्यास ही वाट बदलेल.</p>
      <button class="btn cr-share" data-act="cr-share">${ic('share', 'il')} मित्रांना पाठवा</button>
    </main>${d.tabbar()}`;
  }
  const resultView = () => (sub === 'grp' ? grpSub() : sub === 'what' ? whatSub() : sub === 'road' ? roadSub() : homeSub());
  const open = (v) => { homeY = window.scrollY; sub = v; d.render(); window.scrollTo(0, 0); };

  async function toggleSave(id) {
    const j = data.jobs.find((x) => x.id === id); if (!j) return;
    const on = !saved.includes(id); saved = on ? [...saved, id] : saved.filter((x) => x !== id); wr(LS_S, saved);
    document.querySelectorAll(`.cr-sv[data-id="${id}"]`).forEach((b) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.innerHTML = ic('bookmark', '', on); });
    const a = applyState(j); const nid = 1000 + [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 90000, 7);
    if (!on) { d.unremind?.(nid); d.toast('यादीतून काढले'); return; }
    let t = 'जतन केले';
    if (a?.k === 'soon') { const w = new Date(a.from); w.setHours(9, 0, 0, 0); if (await d.remind?.(nid, `अर्ज सुरू झाले का पाहा: ${j.t}`, `${a.ex ? 'आज अर्ज सुरू होणे अपेक्षित आहे' : 'आजपासून अर्ज सुरू'}. अधिकृत जाहिरात वाचा.`, w)) t = `जतन केले. ${dS(w)} रोजी आठवण येईल.`; }
    d.toast(t);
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
      case 'cr-open': edit = !f.done; err = ''; grp = 'all'; sub = ''; sim = null; what = []; d.go('career'); return true;
      case 'cr-set': {
        const k = el.dataset.k;
        if (k === 'x') f.x = f.x.includes(v) ? f.x.filter((a) => a !== v) : [...f.x, v];
        else if (k === 'fin') f.fin = !f.fin;
        else { f[k] = v; if (k === 'edu') f.st = ''; f.x = f.x.filter((a) => { const o = EXTRA.find(([e]) => e === a); return o && fits(o, f); }); }
        err = ''; d.render(); return true;
      }
      case 'cr-go': err = check(); if (err) { d.render(); document.querySelector('.cr-err')?.scrollIntoView({ block: 'center' }); return true; }
        f.done = true; wr(LS, f); edit = false; grp = 'all'; sub = ''; sim = null; what = []; d.render(); window.scrollTo(0, 0); return true;
      case 'cr-edit': edit = true; err = ''; d.render(); window.scrollTo(0, 0); return true;
      case 'cr-grp': grp = v; open('grp'); return true;
      case 'cr-what': what = []; open('what'); return true;
      case 'cr-road': open('road'); return true;
      case 'cr-wt': what = what.includes(v) ? what.filter((a) => a !== v) : [...what, v]; d.render(); return true;
      case 'cr-today': sim = null; d.render(); return true;
      case 'cr-save': toggleSave(el.dataset.id); return true;
      case 'cr-prac': d.practise(el.dataset.id); return true;
      case 'cr-share': d.share('तुमच्या वयावर व शिक्षणावर कोणत्या सरकारी परीक्षा देता येतात? गुलाल ॲपमधील ‘करिअर मार्ग’ मध्ये एका मिनिटात पाहा.'); return true;
      default: return false;
    }
  }
  const change = (el) => { const k = el?.dataset?.cr; if (!k) return; f[k] = Number(el.value); err = ''; };
  // पट्टी ओढताना पूर्ण पान पुन्हा न काढता फक्त आकडे बदलतो
  const input = (el) => {
    if (el?.id !== 'cr-age' || !data) return;
    const a = Number(el.value); sim = a === cur() ? null : a;
    const rs = list(); const q = (i) => document.getElementById(i);
    q('cr-sum').innerHTML = sumText(rs); q('cr-agen').textContent = `${mr(a)} वर्षे`; q('cr-tiles').innerHTML = tiles(rs); q('cr-back').hidden = sim == null;
    [...q('cr-bars').children].forEach((b, i) => b.classList.toggle('on', i === a - Number(el.min)));
  };
  const back = () => { if (d.view() === 'career' && !edit && sub) { sub = ''; d.render(); window.scrollTo(0, homeY); return true; } if (d.view() !== 'career' || !edit || !f.done) return false; f = { ...blank(), ...(rd(LS) || {}) }; edit = false; d.render(); window.scrollTo(0, 0); return true; };
  return { view, click, change, input, back };
}
