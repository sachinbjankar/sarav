// ---------- 👥 मित्र मंडळ ----------
// मित्रांचा गट (कमाल २०) — गटाचे नाव, रंग-चिन्ह व ६ अक्षरी कोड. कोड WhatsApp वर पाठवून मित्र सामील होतात.
//  • रोजचे "मंडळ आव्हान": सर्वांना अगदी तेच प्रश्न (पहिल्यांदा उघडणारा सदस्य प्रश्न-id निवडतो, इतर तेच वाचतात)
//  • कोणताही सदस्य नवे आव्हान देऊ शकतो: मिश्र, एक विषय किंवा मागील प्रश्नपत्रिका
//  • प्रत्येक आव्हान एकदाच — अर्धवट सोडल्यास तेवढेच गुण मोजले जातात
//  • क्रमवारी (आठवडा / २१ दिवस), विषय-राजे (कोण कोणत्या विषयात सर्वोत्तम), आठवड्याचा "मंडळ अध्यक्ष"
//  • पहिला आल्यावर "गुलाल उधळा" — रंगांची उधळण
// माहितीची रचना व नियम: backend-firebase.js / firestore.rules → mandals
import './mandal.css';

const CRESTS = [
  { a: '#FF5C9A', b: '#C2185B', icon: 'sparkle', t: 'गुलाल' },
  { a: '#FFA94D', b: '#E8590C', icon: 'flame', t: 'केशरी' },
  { a: '#A77BFF', b: '#6A2FD6', icon: 'crown', t: 'जांभळा' },
  { a: '#3DD68C', b: '#0E8F57', icon: 'mountain', t: 'हिरवा' },
  { a: '#5B9CFF', b: '#2346C4', icon: 'shield', t: 'निळा' },
  { a: '#FFD23F', b: '#E39400', icon: 'trophy', t: 'सोनेरी' },
  { a: '#2BD4C8', b: '#0B8A92', icon: 'zap', t: 'मोरपंखी' },
  { a: '#FF6B6B', b: '#C92A2A', icon: 'target', t: 'लाल' },
];
const MAX = 20;
const DAY = 86400000;
const SPAN_DAYS = 21;
const CACHE_MS = 3 * 60000;
const LS = 'gulal.mandal';
const MONTHS = ['जाने', 'फेब्रु', 'मार्च', 'एप्रि', 'मे', 'जून', 'जुलै', 'ऑग', 'सप्टें', 'ऑक्टो', 'नोव्हें', 'डिसें'];

export function createMandal(d) {
  const { backend, mr, esc, ic, i3d, sic, subj, EXAMS, examById, exam, user, today, ymd } = d;
  const lsGet = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (_) { return {}; } };
  const lsSet = (x) => { try { localStorage.setItem(LS, JSON.stringify({ ...lsGet(), ...x })); } catch (_) { /* जागा नाही */ } };

  let mine = lsGet().mine || [];       // [{ code, name, crest, exam, n }]
  let cur = null;                       // उघडलेले मंडळ: { m, chs, res, at, loading, err }
  const cache = {};                     // code → तसेच
  let tab = 'ch';
  let period = 'week';
  let boardId = null;
  let form = { name: '', crest: 0, exam: '' };
  let chf = { kind: 'mixed', sid: '', n: 20, pyq: '' };
  let last = null;                      // शेवटचे सबमिट: { code, ch, state: 'send'|'ok'|'err', rank, of }
  let loadingMine = false;
  let pendingCode = (() => { try { const m = /[?&]mandal=([A-Z2-9]{6})/i.exec(location.search); return m ? m[1].toUpperCase() : ''; } catch (_) { return ''; } })();

  // ---- मदतनीस ----
  const crest = (k) => CRESTS[k] || CRESTS[0];
  const grad = (k) => `linear-gradient(135deg, ${crest(k).a}, ${crest(k).b})`;
  const badge = (k, cls = '') => `<span class="md-crest ${cls}" style="background:${grad(k)}">${ic(crest(k).icon)}</span>`;
  const me = () => user()?.uid || '';
  const myName = () => { const n = (d.playerName() || '').trim(); return n.length >= 2 ? n.slice(0, 30) : 'विद्यार्थी'; };
  const nameOf = (m, uid, fb = '') => m?.names?.[uid] || fb || 'मित्र';
  const first = (s) => { const t = String(s || '?').trim(); try { const seg = new Intl.Segmenter('mr', { granularity: 'grapheme' }); return [...seg.segment(t)][0]?.segment || '?'; } catch (_) { return t[0] || '?'; } };
  const hue = (uid) => { let h = 2166136261; for (const c of String(uid)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return [330, 25, 45, 150, 200, 265, 290, 175, 5, 225][(h >>> 0) % 10]; };
  const av = (uid, name, cls = '') => `<span class="md-av ${cls}" style="--h:${hue(uid)}">${esc(first(name))}</span>`;
  const dayMr = (iso) => { const [, m, dd] = iso.split('-').map(Number); return `${mr(dd)} ${MONTHS[m - 1]}`; };
  const clockMr = (s) => `${mr(Math.floor(s / 60))}:${mr(String(s % 60).padStart(2, '0'))}`;
  const pctMr = (r, n) => `${mr(n ? Math.round((r / n) * 100) : 0)}%`;
  const weekStart = () => { const t = new Date(); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return t.getTime(); };
  const byScore = (a, b) => b.score - a.score || a.secs - b.secs || a.at - b.at;
  const dailyId = (day = today()) => `d-${day}`;
  const errMsg = (e) => ({ 'not-found': 'या कोडचे मंडळ सापडले नाही — कोड तपासा', full: `हे मंडळ भरले आहे (कमाल ${mr(MAX)} सदस्य)`, 'permission-denied': 'परवानगी नाही — पुन्हा लॉगिन करून पाहा', unavailable: 'इंटरनेट चालू आहे का ते तपासा' }[e?.code] || 'काहीतरी चुकले — पुन्हा प्रयत्न करा');
  const sheetRoot = () => document.getElementById('modal-root');
  const closeSheet = () => { const r = sheetRoot(); if (r?.querySelector('.md-sheet-root')) r.innerHTML = ''; };
  const openSheet = (html) => {
    const r = sheetRoot(); if (!r) return;
    r.innerHTML = `<div class="md-sheet-root"><div class="md-sbg" data-act="md-sclose"></div><div class="md-sheet" role="dialog"><i class="md-grab"></i>${html}</div></div>`;
    requestAnimationFrame(() => r.querySelector('.md-sheet-root')?.classList.add('in'));
  };

  function saveMine(list) {
    mine = list.map((m) => ({ code: m.code, name: m.name, crest: m.crest, exam: m.exam, n: m.members.length }));
    lsSet({ mine });
  }
  async function refreshMine() {
    if (!user() || loadingMine) return mine;
    loadingMine = true;
    try { saveMine(await backend.mandalMine()); } catch (_) { /* ऑफलाइन — जुनी यादी */ }
    loadingMine = false;
    return mine;
  }

  // ---- एका मंडळाची माहिती ----
  async function load(code, force = false) {
    const c = cache[code];
    if (!force && c && Date.now() - c.at < CACHE_MS) { cur = c; return c; }
    cur = { ...(c || {}), code, loading: true, err: '' };
    cache[code] = cur;
    try {
      const m = await backend.mandalGet(code);
      if (!m || !m.members.includes(me())) { cur = { code, gone: true }; cache[code] = cur; saveMine(await backend.mandalMine().catch(() => [])); return cur; }
      const since = Date.now() - SPAN_DAYS * DAY;
      // डेमोमध्ये मागील काही दिवसांची आव्हाने भरून दाखवा (क्रमवारी रिकामी दिसू नये)
      if (backend.kind === 'mock') for (let k = 6; k >= 1; k--) { const t = new Date(); t.setDate(t.getDate() - k); await ensureDaily(m, ymd(t)); }
      const todayCh = await ensureDaily(m);
      const [chs, res] = await Promise.all([backend.mandalChallenges(code, since), backend.mandalResults(code, since)]);
      if (todayCh && !chs.some((x) => x.id === todayCh.id)) chs.unshift(todayCh);
      cur = { code, m, chs, res, at: Date.now() };
      cache[code] = cur;
      lsSet({ st: { ...(lsGet().st || {}), [code]: statusOf(cur) } });
    } catch (e) {
      cur = { ...(cache[code] || {}), code, loading: false, err: errMsg(e) };
      cache[code] = cur;
    }
    return cur;
  }
  function ensureDaily(m, day = today()) {
    return backend.mandalEnsure(m.code, dailyId(day), () => {
      const e = examById[m.exam] || exam();
      const ids = d.makeIds(e.id, 20, '', `${m.code}:${day}`);
      return { by: me(), byName: myName(), kind: 'daily', title: `रोजचे आव्हान • ${dayMr(day)}`, sid: '', pyq: '', ids, subs: subsOf(ids), n: ids.length, mins: 15, day };
    }).catch(() => null);
  }
  const subsOf = (ids) => [...new Set(ids.map((id) => d.subjectOf(id)).filter(Boolean))].slice(0, 12);
  const resOf = (c, chId) => (c?.res || []).filter((r) => r.ch === chId && c.m.members.includes(r.uid)).sort(byScore);
  const myRes = (c, chId) => (c?.res || []).find((r) => r.ch === chId && r.uid === me());
  function statusOf(c) {
    const id = dailyId(); const list = resOf(c, id); const mine0 = list.findIndex((r) => r.uid === me());
    return { day: today(), done: mine0 >= 0, rank: mine0 + 1, doneN: list.length, n: c.m.members.length, leader: list[0] ? nameOf(c.m, list[0].uid, list[0].name) : '' };
  }

  // ---- गुणतक्ता ----
  function standings(c, since) {
    const rows = {};
    for (const uid of c.m.members) rows[uid] = { uid, name: nameOf(c.m, uid), pts: 0, tests: 0, r: 0, n: 0, wins: 0, days: new Set() };
    const chWin = {};
    for (const r of c.res) {
      if (r.at < since || !rows[r.uid]) continue;
      const x = rows[r.uid];
      x.pts += r.score * 10; x.tests++; x.r += r.score; x.n += r.total;
      if (r.day) x.days.add(r.day);
      const w = chWin[r.ch]; if (!w || byScore(r, w) < 0) chWin[r.ch] = r;
    }
    for (const w of Object.values(chWin)) if (rows[w.uid] && resOf(c, w.ch).length >= 2) rows[w.uid].wins++;
    const streak = (days) => { let n = 0; const t = new Date(); if (!days.has(ymd(t))) t.setDate(t.getDate() - 1); while (days.has(ymd(t))) { n++; t.setDate(t.getDate() - 1); } return n; };
    return Object.values(rows).map((x) => ({ ...x, streak: streak(x.days) })).sort((a, b) => b.pts - a.pts || b.r / (b.n || 1) - a.r / (a.n || 1));
  }
  function kings(c) {
    const by = {}; // sid → uid → [n, r]
    for (const r of c.res) {
      if (!c.m.members.includes(r.uid)) continue;
      for (const [sid, v] of Object.entries(r.subj || {})) {
        if (!subj[sid] || !Array.isArray(v)) continue;
        const u = ((by[sid] ||= {})[r.uid] ||= [0, 0]); u[0] += v[0]; u[1] += v[1];
      }
    }
    return Object.entries(by).map(([sid, users]) => {
      const list = Object.entries(users).filter(([, v]) => v[0] >= 3).map(([uid, v]) => ({ uid, n: v[0], r: v[1], p: v[1] / v[0] })).sort((a, b) => b.p - a.p || b.n - a.n);
      return { sid, list, mine: users[me()] };
    }).filter((k) => k.list.length).sort((a, b) => b.list.length - a.list.length || (subj[a.sid]?.name || '').localeCompare(subj[b.sid]?.name || ''));
  }

  // ---- 🎉 गुलाल उधळण ----
  function burst(n = 34) {
    const cols = ['#FF2E7E', '#FF5CA8', '#FFB400', '#FFD23F', '#A77BFF', '#3DD68C', '#FF8A00'];
    let s = '';
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + (i % 3) * 0.3; const dist = 70 + ((i * 37) % 90);
      s += `<i style="--x:${Math.round(Math.cos(ang) * dist)}px;--y:${Math.round(Math.sin(ang) * dist - 30)}px;--c:${cols[i % cols.length]};--s:${6 + (i % 4) * 3}px;--d:${(i % 7) * 40}ms"></i>`;
    }
    return `<div class="md-burst" aria-hidden="true">${s}</div>`;
  }

  // ---- पाने ----
  const head = (title, sub = '', back = 'md-back', right = '') => `
  <header class="md-top"><button class="md-back" data-act="${back}" aria-label="मागे">${ic('back')}</button>
    <div class="grow"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right}</header>`;

  function loginView() {
    return `${head('मित्र मंडळ', 'मित्रांसोबत अभ्यास — कोण पहिला?', 'md-back')}
    <main class="wrap md-wrap">
      ${introCard()}
      <button class="btn primary md-cta" data-act="tab" data-v="auth">${ic('user', 'il')} खाते तयार करा / लॉगिन</button>
      <p class="md-note">मंडळातील गुण व क्रमवारी मित्रांना दिसण्यासाठी खाते लागते.</p>
    </main>${d.tabbar()}`;
  }
  function introCard() {
    const step = (n, t, s) => `<li><b>${mr(n)}</b><span><strong>${t}</strong><small>${s}</small></span></li>`;
    return `<section class="md-intro">
      <div class="md-photo"><img src="./mandal/win.webp" alt="निकालानंतर आनंद साजरा करणारे विद्यार्थी-मित्र" loading="lazy">${burst(18)}</div>
      <h2>तुमचं स्वतःचं अभ्यास-मंडळ</h2>
      <p>मित्रांचा गट बनवा, रोज एकच पेपर सोडवा आणि पाहा — आजचा गुलाल कोणाचा!</p>
      <ol class="md-steps">
        ${step(1, 'मंडळ स्थापन करा', 'नाव व रंग निवडा — कमाल २० मित्र')}
        ${step(2, 'कोड WhatsApp वर पाठवा', 'मित्र कोड टाकून सामील होतील')}
        ${step(3, 'रोज आव्हान, रोज क्रमवारी', 'सर्वांना तेच प्रश्न — विषय-राजे व मंडळ-अध्यक्ष')}
      </ol>
    </section>`;
  }

  function hubView() {
    if (!user()) return loginView();
    const st = lsGet().st || {};
    const card = (m) => {
      const s = st[m.code]; const fresh = s && s.day === today();
      const line = !fresh ? 'आजचे आव्हान वाट पाहत आहे' : s.done ? `आज तुमचा क्रमांक #${mr(s.rank)} • ${mr(s.doneN)}/${mr(s.n)} जणांनी दिले` : `${mr(s.doneN)}/${mr(s.n)} जणांनी आजचे आव्हान दिले${s.leader ? ` • आघाडी: ${esc(s.leader)}` : ''}`;
      return `<button class="md-card" data-act="md-go" data-c="${m.code}" style="--g:${grad(m.crest)}">
        ${badge(m.crest, 'lg')}
        <span class="grow"><b>${esc(m.name)}</b><small>${mr(m.n)} सदस्य • ${esc(examById[m.exam]?.short || '')}</small><em class="${fresh && s.done ? 'ok' : 'due'}">${fresh && s.done ? ic('check', 'il') : ic('flame', 'il')} ${line}</em></span>
        <span class="md-arr">›</span></button>`;
    };
    return `${head('मित्र मंडळ', 'मित्रांसोबत स्पर्धा • रोज नवे आव्हान', 'md-back')}
    <main class="wrap md-wrap">
      ${pendingCode ? `<button class="md-invite" data-act="md-join" data-c="${pendingCode}">${ic('gift', 'il')} <span class="grow">तुम्हाला <b>${pendingCode}</b> मंडळात आमंत्रण आहे</span><b>सामील व्हा ›</b></button>` : ''}
      ${mine.length ? `<div class="md-banner"><img src="./mandal/exam.webp" alt="कॉलेज परिसरात एकत्र बसलेला मित्रांचा गट" loading="lazy"><span><b>एकत्र अभ्यास, एकत्र गुलाल</b><small>रोज एकच पेपर — बघू आज पहिला कोण!</small></span></div><div class="md-list">${mine.map(card).join('')}</div>` : introCard()}
      <div class="md-two">
        <button class="md-big pk" data-act="md-new">${ic('plus')}<b>नवे मंडळ</b><small>स्थापन करा</small></button>
        <button class="md-big gd" data-act="md-join">${ic('link')}<b>कोड टाका</b><small>सामील व्हा</small></button>
      </div>
      ${mine.length >= 10 ? '' : '<p class="md-note">एका खात्याला कमाल १० मंडळे • प्रत्येक मंडळात कमाल २० मित्र</p>'}
    </main>${d.tabbar()}`;
  }

  function newView() {
    const ex = form.exam || exam().id;
    return `${head('नवे मंडळ', 'नाव, रंग व परीक्षा निवडा', 'md-back')}
    <main class="wrap md-wrap">
      <div class="md-preview" style="background:${grad(form.crest)}">${burst(14)}${badge(form.crest, 'xl')}<b id="md-pv">${esc(form.name || 'तुमच्या मंडळाचे नाव')}</b><small>${esc(examById[ex]?.name || '')}</small></div>
      <label class="md-lbl" for="md-name">मंडळाचे नाव</label>
      <input id="md-name" class="md-in" maxlength="30" placeholder="उदा. MPSC योद्धे, अभ्यासिका टीम" value="${esc(form.name)}" autocomplete="off">
      <div class="md-sugg">${['MPSC योद्धे', 'अभ्यासिका टीम', 'खाकी स्वप्न', 'लाल दिवा गँग'].map((s) => `<button data-act="md-sugg" data-v="${s}">${s}</button>`).join('')}</div>
      <span class="md-lbl">रंग-चिन्ह</span>
      <div class="md-crests">${CRESTS.map((c, k) => `<button class="${k === form.crest ? 'on' : ''}" data-act="md-crest" data-k="${k}" aria-label="${c.t}">${badge(k)}<small>${c.t}</small></button>`).join('')}</div>
      <span class="md-lbl">परीक्षा (रोजच्या आव्हानाचे प्रश्न यानुसार)</span>
      <div class="md-chips">${EXAMS.map((e) => `<button class="${e.id === ex ? 'on' : ''}" data-act="md-exam" data-v="${e.id}">${esc(e.short)}</button>`).join('')}</div>
      <button class="btn primary md-cta" data-act="md-create">${ic('sparkle', 'il')} मंडळ स्थापन करा</button>
    </main>`;
  }

  function joinView() {
    return `${head('मंडळात सामील व्हा', 'मित्राने पाठवलेला ६ अक्षरी कोड टाका', 'md-back')}
    <main class="wrap md-wrap">
      <div class="md-joinart">${ic('link')}</div>
      <input id="md-code" class="md-code" maxlength="6" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="••••••" value="${esc(pendingCode)}">
      <button class="btn primary md-cta" data-act="md-dojoin">सामील व्हा →</button>
      ${backend.kind === 'mock' ? '<p class="md-note">डेमो: नमुना मंडळ पाहण्यासाठी कोड <b>GULAL7</b> टाका</p>' : '<p class="md-note">कोड मंडळातील कोणत्याही मित्राकडे मिळेल (मंडळ → सदस्य → आमंत्रण).</p>'}
    </main>`;
  }

  function homeView() {
    const c = cur;
    if (!c || (c.loading && !c.m)) return `${head('मित्र मंडळ', '', 'md-back')}<main class="wrap md-wrap"><div class="md-skel"></div><div class="md-skel s2"></div><div class="md-skel s3"></div></main>`;
    if (c.gone) return `${head('मित्र मंडळ', '', 'md-back')}<main class="wrap md-wrap"><div class="md-empty">${ic('warn')}<b>हे मंडळ आता उपलब्ध नाही</b><small>मंडळ बंद झाले असेल किंवा तुम्हाला काढले असेल.</small></div></main>`;
    if (!c.m) return `${head('मित्र मंडळ', '', 'md-back')}<main class="wrap md-wrap"><div class="md-empty">${ic('warn')}<b>${esc(c.err || 'उघडता आले नाही')}</b><button class="btn ghost" data-act="md-refresh">पुन्हा प्रयत्न करा</button></div></main>`;
    const m = c.m;
    const wk = standings(c, weekStart());
    const pres = wk[0] && wk[0].pts > 0 ? wk[0] : null;
    const tabs = [['ch', 'आव्हाने'], ['rank', 'क्रमवारी'], ['king', 'विषय-राजे'], ['mem', 'सदस्य']];
    return `
    <header class="md-hero" style="--g:${grad(m.crest)}">
      <div class="md-hero-bg"></div>
      <div class="md-hero-row">
        <button class="md-back lt" data-act="md-back" aria-label="मागे">${ic('back')}</button>
        <span class="grow"></span>
        <button class="md-hbtn" data-act="md-refresh" aria-label="ताजे करा">${ic('redo')}</button>
        <button class="md-hbtn" data-act="md-share" aria-label="मित्रांना बोलवा">${ic('share')}</button>
      </div>
      <div class="md-hero-main">
        ${badge(m.crest, 'xl ring')}
        <h1>${esc(m.name)}</h1>
        <p>${mr(m.members.length)} सदस्य • ${esc(examById[m.exam]?.short || '')} • <button class="md-code-chip" data-act="md-copy">कोड ${m.code} ${ic('clip', 'il')}</button></p>
      </div>
      ${pres ? `<div class="md-pres">${ic('crown', 'il')} <span class="grow">या आठवड्याचे <b>मंडळ-अध्यक्ष</b></span>${av(pres.uid, pres.name, 'xs')}<b>${pres.uid === me() ? 'तुम्ही!' : esc(pres.name)}</b></div>` : ''}
    </header>
    <nav class="md-tabs">${tabs.map(([k, t]) => `<button class="${tab === k ? 'on' : ''}" data-act="md-tab" data-v="${k}">${t}</button>`).join('')}</nav>
    <main class="wrap md-wrap md-body">
      ${c.err ? `<p class="md-warn">${ic('warn', 'il')} ${esc(c.err)}</p>` : ''}
      ${tab === 'ch' ? chTab(c) : tab === 'rank' ? rankTab(c) : tab === 'king' ? kingTab(c) : memTab(c)}
    </main>${d.tabbar()}`;
  }

  function podium(list, valFn, subFn) {
    if (!list.length) return '';
    const ord = [list[1], list[0], list[2]];
    return `<div class="md-podium">${ord.map((x, i) => {
      if (!x) return '<span class="md-pod empty"></span>';
      const place = [2, 1, 3][i];
      return `<span class="md-pod p${place}">${place === 1 ? `<i class="md-crown">${ic('crown')}</i>` : ''}${av(x.uid, x.name, place === 1 ? 'lg' : '')}<b>${x.uid === me() ? 'तुम्ही' : esc(x.name.split(' ')[0])}</b><small>${valFn(x)}${subFn ? ` <u>• ${subFn(x)}</u>` : ''}</small><em>${mr(place)}</em></span>`;
    }).join('')}</div>`;
  }

  function chTab(c) {
    const m = c.m;
    const td = c.chs.find((x) => x.id === dailyId());
    const tdRes = td ? resOf(c, td.id) : [];
    const mineTd = td && myRes(c, td.id);
    const myRank = mineTd ? tdRes.findIndex((r) => r.uid === me()) + 1 : 0;
    const left = m.members.filter((u) => !tdRes.some((r) => r.uid === u));
    const stack = tdRes.slice(0, 6).map((r) => av(r.uid, nameOf(m, r.uid, r.name), 'xs')).join('');
    const todayCard = td ? `
      <section class="md-today ${mineTd ? 'done' : ''}">
        ${mineTd && myRank === 1 && tdRes.length >= 2 ? burst(26) : ''}
        <div class="md-td-top"><span class="md-live">● आज</span><small>${dayMr(td.day)} • रात्री १२ पर्यंत</small></div>
        <h3>आजचे मंडळ आव्हान</h3>
        <p class="md-td-meta">${mr(td.n)} प्रश्न • ${mr(td.mins)} मिनिटे • सर्वांना तेच प्रश्न</p>
        <div class="md-subs">${(td.subs || []).slice(0, 6).map((s) => subj[s] ? `<span style="--c:${subj[s].color}">${esc(subj[s].name)}</span>` : '').join('')}</div>
        <div class="md-td-foot">
          <span class="md-stack">${stack}${tdRes.length > 6 ? `<i>+${mr(tdRes.length - 6)}</i>` : ''}</span>
          <small class="grow">${mr(tdRes.length)}/${mr(m.members.length)} जणांनी दिले</small>
        </div>
        ${mineTd ? `<div class="md-mine"><span class="md-rk">#${mr(myRank)}</span><span class="grow"><b>${myRank === 1 ? (tdRes.length >= 2 ? 'आजचा गुलाल तुमचा! 🎉' : 'तुम्ही पहिले — मित्रांची वाट पाहा') : `${esc(nameOf(m, tdRes[0].uid, tdRes[0].name))} आघाडीवर`}</b><small>तुमचे गुण ${mr(mineTd.score)}/${mr(mineTd.total)} • ${clockMr(mineTd.secs)} मि.</small></span><button class="md-pill" data-act="md-board" data-id="${td.id}">क्रमवारी ›</button></div>`
        : `<button class="btn md-go" data-act="md-start" data-id="${td.id}">${ic('zap', 'il')} आव्हान स्वीकारा</button>`}
      </section>` : `<section class="md-today"><h3>आजचे मंडळ आव्हान</h3><p class="md-td-meta">प्रश्न तयार होत आहेत… इंटरनेट तपासा</p><button class="btn ghost" data-act="md-refresh">पुन्हा प्रयत्न करा</button></section>`;
    const pod = tdRes.length ? `<div class="md-sh"><b>आजची आघाडी</b>${left.length && mineTd ? `<button class="md-link" data-act="md-nudge">${ic('bell', 'il')} ${mr(left.length)} जणांना आठवण करा</button>` : ''}</div>${podium(tdRes.map((r) => ({ ...r, name: nameOf(m, r.uid, r.name) })), (x) => `${mr(x.score)}/${mr(x.total)}`, (x) => clockMr(x.secs))}` : '';
    const others = c.chs.filter((x) => x.id !== dailyId());
    const icn = { daily: 'cal', mixed: 'books', subject: 'target', pyq: 'paper' };
    const row = (x) => {
      const rs = resOf(c, x.id); const mr0 = myRes(c, x.id); const rk = mr0 ? rs.findIndex((r) => r.uid === me()) + 1 : 0;
      const old = x.kind === 'daily' && x.day !== today();
      return `<button class="md-row" data-act="${mr0 || old ? 'md-board' : 'md-start'}" data-id="${x.id}">
        <span class="md-ri">${i3d(icn[x.kind] || 'target')}</span>
        <span class="grow"><b>${esc(x.title)}</b><small>${x.kind === 'daily' ? '' : `${esc(x.byName || '')} यांचे आव्हान • `}${rs.length && (old || mr0) ? `${ic('crown', 'il md-wc')} ${rs[0].uid === me() ? 'तुम्ही' : esc(nameOf(c.m, rs[0].uid, rs[0].name).split(' ')[0])} ${mr(rs[0].score)}/${mr(rs[0].total)} • ` : ''}${mr(rs.length)} जणांनी दिले</small></span>
        ${mr0 ? `<span class="md-sc ${rk === 1 ? 'gold' : ''}">#${mr(rk)}<small>${mr(mr0.score)}/${mr(mr0.total)}</small></span>` : old ? '<span class="md-sc dim">संपले</span>' : '<span class="md-sc go">द्या ›</span>'}
      </button>`;
    };
    return `${todayCard}${pod}
      <button class="md-dash" data-act="md-chnew">${ic('plus', 'il')} मित्रांना नवे आव्हान द्या<small>मिश्र • एक विषय • मागील पेपर</small></button>
      ${others.length ? `<div class="md-sh"><b>इतर आव्हाने</b><small>मागील ${mr(SPAN_DAYS)} दिवस</small></div><div class="md-rows">${others.map(row).join('')}</div>` : ''}`;
  }

  function rankTab(c) {
    const since = period === 'week' ? weekStart() : 0;
    const list = standings(c, since);
    const any = list.some((x) => x.tests);
    return `<div class="md-seg"><button class="${period === 'week' ? 'on' : ''}" data-act="md-period" data-v="week">हा आठवडा</button><button class="${period === 'all' ? 'on' : ''}" data-act="md-period" data-v="all">मागील ${mr(SPAN_DAYS)} दिवस</button></div>
      ${any ? podium(list.filter((x) => x.tests), (x) => `${mr(x.pts)} गुण`) : `<div class="md-empty sm">${ic('trophy')}<b>अजून कोणीही आव्हान दिलेले नाही</b><small>आजचे आव्हान देऊन पहिला क्रमांक घ्या!</small></div>`}
      <div class="md-table">
        ${list.map((x, i) => `<div class="md-tr ${x.uid === me() ? 'me' : ''}">
          <span class="md-n">${x.tests ? mr(i + 1) : '–'}</span>${av(x.uid, x.name)}
          <span class="grow"><b>${esc(x.name)}${x.uid === me() ? ' <em>तुम्ही</em>' : ''}${x.uid === c.m.owner ? ` <i class="md-own">${ic('crown', 'il')}</i>` : ''}</b>
            <small>${x.tests ? `${mr(x.tests)} आव्हाने • अचूकता ${pctMr(x.r, x.n)}${x.wins ? ` • ${mr(x.wins)} विजय` : ''}` : 'अजून सुरुवात नाही'}</small></span>
          ${x.streak >= 2 ? `<span class="md-fire">${ic('flame', 'il')}${mr(x.streak)}</span>` : ''}
          <b class="md-pts">${mr(x.pts)}</b></div>`).join('')}
      </div>
      <p class="md-note">प्रत्येक बरोबर उत्तराला १० गुण • सलग दिवस आव्हान दिल्यास ${ic('flame', 'il')} मालिका</p>`;
  }

  function kingTab(c) {
    const ks = kings(c);
    if (!ks.length) return `<div class="md-empty">${ic('crown')}<b>विषय-राजे अजून ठरायचे आहेत</b><small>काही आव्हाने दिल्यानंतर प्रत्येक विषयात कोण सर्वोत्तम ते इथे दिसेल.</small></div>`;
    const myBest = ks.filter((k) => k.mine && k.mine[0] >= 3).map((k) => ({ sid: k.sid, p: k.mine[1] / k.mine[0] })).sort((a, b) => b.p - a.p);
    const crowns = ks.filter((k) => k.list[0]?.uid === me()).length;
    return `${myBest.length ? `<div class="md-mystat">
        <div><small>तुमचा मजबूत विषय</small><b>${esc(subj[myBest[0].sid].name)}</b><em class="g">${mr(Math.round(myBest[0].p * 100))}%</em></div>
        <div><small>तुमचे मुकुट</small><b>${ic('crown', 'il')} ${mr(crowns)}</b><em>/${mr(ks.length)} विषय</em></div>
        ${myBest.length > 1 ? `<div><small>अजून सराव हवा</small><b>${esc(subj[myBest[myBest.length - 1].sid].name)}</b><em class="r">${mr(Math.round(myBest[myBest.length - 1].p * 100))}%</em></div>` : ''}
      </div>` : ''}
      <div class="md-kings">${ks.map((k) => {
        const s = subj[k.sid]; const top = k.list[0]; const tn = nameOf(c.m, top.uid);
        return `<section class="md-king" style="--c:${s.color}">
          <div class="md-kh"><span class="md-ks">${sic(k.sid)}</span><b class="grow">${esc(s.name)}</b>${k.list.length < 2 ? '' : ''}</div>
          <div class="md-kt">${av(top.uid, tn, 'sm')}<i class="md-kc">${ic('crown')}</i><span class="grow"><b>${top.uid === me() ? 'तुम्ही' : esc(tn)}</b><small>विषय-राजा • ${mr(top.n)} प्रश्न</small></span><em>${mr(Math.round(top.p * 100))}%</em></div>
          ${k.list.slice(1, 4).map((x) => `<div class="md-kb"><span>${x.uid === me() ? 'तुम्ही' : esc(nameOf(c.m, x.uid).split(' ')[0])}</span><i><u style="width:${Math.round(x.p * 100)}%"></u></i><small>${mr(Math.round(x.p * 100))}%</small></div>`).join('')}
          ${k.mine && top.uid !== me() && !k.list.slice(1, 4).some((x) => x.uid === me()) ? `<div class="md-kb me"><span>तुम्ही</span><i><u style="width:${k.mine[0] ? Math.round((k.mine[1] / k.mine[0]) * 100) : 0}%"></u></i><small>${k.mine[0] >= 3 ? pctMr(k.mine[1], k.mine[0]) : 'कमी प्रश्न'}</small></div>` : ''}
        </section>`;
      }).join('')}</div>
      <p class="md-note">मागील ${mr(SPAN_DAYS)} दिवसांतील आव्हानांवरून • किमान ३ प्रश्न सोडवलेल्यांची अचूकता</p>`;
  }

  function memTab(c) {
    const m = c.m; const own = m.owner === me();
    return `<button class="md-invcard" data-act="md-share" style="--g:${grad(m.crest)}">
        <span class="grow"><small>मित्रांना बोलवा • ${mr(m.members.length)}/${mr(MAX)}</small><b class="md-bigcode">${m.code}</b><em>${ic('share', 'il')} WhatsApp वर कोड पाठवा</em></span>${badge(m.crest, 'lg')}</button>
      <div class="md-table">${m.members.map((u) => `<div class="md-tr ${u === me() ? 'me' : ''}">${av(u, nameOf(m, u))}
        <span class="grow"><b>${esc(nameOf(m, u))}${u === me() ? ' <em>तुम्ही</em>' : ''}</b><small>${u === m.owner ? 'संस्थापक' : 'सदस्य'}</small></span>
        ${u === m.owner ? `<i class="md-own">${ic('crown', 'il')}</i>` : own ? `<button class="md-x" data-act="md-kick" data-u="${u}" aria-label="काढा">${ic('x', 'il')}</button>` : ''}</div>`).join('')}</div>
      <div class="md-danger">
        ${own ? `<button class="btn ghost" data-act="md-rename">${ic('pencil', 'il')} नाव / रंग बदला</button><button class="btn link danger" data-act="md-del">मंडळ बंद करा</button>` : '<button class="btn link danger" data-act="md-leave">मंडळ सोडा</button>'}
      </div>`;
  }

  function chNewView() {
    const c = cur; if (!c?.m) return homeView();
    const e = examById[c.m.exam] || exam();
    const papers = chf.kind === 'pyq' ? d.pyqList(e.id).slice(0, 40) : [];
    const kinds = [['mixed', 'books', 'मिश्र'], ['subject', 'target', 'एक विषय'], ['pyq', 'paper', 'मागील पेपर']];
    return `${head('नवे आव्हान', `${esc(c.m.name)} मधील सर्व मित्रांसाठी`, 'md-back')}
    <main class="wrap md-wrap">
      <div class="md-kinds">${kinds.map(([k, icn, t]) => `<button class="${chf.kind === k ? 'on' : ''}" data-act="md-kind" data-v="${k}">${i3d(icn)}<b>${t}</b></button>`).join('')}</div>
      ${chf.kind === 'subject' ? `<span class="md-lbl">विषय</span><div class="md-chips">${e.subjects.filter((s) => subj[s]).map((s) => `<button class="${chf.sid === s ? 'on' : ''}" data-act="md-sub" data-v="${s}">${sic(s, 'il')} ${esc(subj[s].name)}</button>`).join('')}</div>` : ''}
      ${chf.kind === 'pyq' ? `<span class="md-lbl">प्रश्नपत्रिका</span><div class="md-papers">${papers.length ? papers.map((p) => `<button class="${chf.pyq === p.id ? 'on' : ''}" data-act="md-pyq" data-v="${p.id}"><b>${esc(p.short || p.title)}</b><small>${mr(p.count || '')} प्रश्न • ${mr(p.mins)} मि.</small></button>`).join('') : '<p class="md-note">प्रश्नपत्रिका लोड होत आहेत…</p>'}</div>`
      : `<span class="md-lbl">प्रश्न</span><div class="md-chips">${[10, 20, 30, 50].map((n) => `<button class="${chf.n === n ? 'on' : ''}" data-act="md-cnt" data-v="${n}">${mr(n)} प्रश्न • ${mr(Math.ceil(n * 0.75))} मि.</button>`).join('')}</div>`}
      <div class="md-rules">${ic('shield', 'il')}<span>प्रत्येक मित्राला एकदाच • सर्वांना अगदी तेच प्रश्न • मधेच सोडल्यास तेवढेच गुण मोजले जातील</span></div>
      <button class="btn primary md-cta" data-act="md-chgo">${ic('zap', 'il')} आव्हान द्या</button>
    </main>`;
  }

  function boardView() {
    const c = cur; if (!c?.m) return homeView();
    const ch = c.chs.find((x) => x.id === boardId);
    if (!ch) return homeView();
    const list = resOf(c, ch.id).map((r) => ({ ...r, name: nameOf(c.m, r.uid, r.name) }));
    const mine0 = list.findIndex((r) => r.uid === me());
    const left = c.m.members.filter((u) => !list.some((r) => r.uid === u));
    const win = mine0 === 0 && list.length >= 2;
    const open = !(ch.kind === 'daily' && ch.day !== today());
    return `${head(esc(ch.title), `${mr(ch.n)} प्रश्न • ${mr(list.length)}/${mr(c.m.members.length)} जणांनी दिले`, 'md-back')}
    <main class="wrap md-wrap">
      ${mine0 >= 0 ? `<section class="md-me ${win ? 'win' : ''}" style="--g:${grad(c.m.crest)}">${win ? burst(40) : ''}
        <span class="md-bigrk">#${mr(mine0 + 1)}</span>
        <div><b>${win ? 'गुलाल उधळा! तुम्ही पहिले 🎉' : mine0 === 0 ? 'सध्या तुम्ही पहिले!' : mine0 < 3 ? 'छान! पहिल्या तिघांत' : 'पुढच्या वेळी आणखी जोरात!'}</b>
        <small>${mr(list[mine0].score)}/${mr(list[mine0].total)} बरोबर • ${clockMr(list[mine0].secs)} मि.${mine0 > 0 ? ` • पहिल्यापेक्षा ${mr(list[0].score - list[mine0].score)} कमी` : ''}</small></div></section>`
      : open ? `<button class="btn md-go md-cta" data-act="md-start" data-id="${ch.id}">${ic('zap', 'il')} आव्हान स्वीकारा</button>` : ''}
      ${podium(list, (x) => `${mr(x.score)}/${mr(x.total)}`, (x) => clockMr(x.secs))}
      <div class="md-table">${list.map((r, i) => `<div class="md-tr ${r.uid === me() ? 'me' : ''}"><span class="md-n">${mr(i + 1)}</span>${av(r.uid, r.name)}
        <span class="grow"><b>${esc(r.name)}${r.uid === me() ? ' <em>तुम्ही</em>' : ''}</b><small>${clockMr(r.secs)} मि. • अचूकता ${pctMr(r.score, r.total)}</small></span><b class="md-pts">${mr(r.score)}<small>/${mr(r.total)}</small></b></div>`).join('')}
        ${left.map((u) => `<div class="md-tr dim">${av(u, nameOf(c.m, u))}<span class="grow"><b>${esc(nameOf(c.m, u))}</b><small>${open ? 'अजून दिले नाही' : 'दिले नाही'}</small></span></div>`).join('')}
      </div>
      ${mine0 >= 0 && left.length && open ? `<button class="btn ghost md-cta" data-act="md-nudge">${ic('bell', 'il')} राहिलेल्या ${mr(left.length)} मित्रांना आठवण करा</button>` : ''}
      <p class="md-note">समान गुण असल्यास कमी वेळ घेणारा पुढे</p>
    </main>`;
  }

  // ---- निकाल पानावरील मंडळ-कार्ड (main.js → resultView) ----
  function resultCard(quiz) {
    const ctx = quiz.mandal; if (!ctx) return '';
    const l = last && last.ch === ctx.ch.id ? last : null;
    const k = crest(ctx.crest);
    const inner = !l || l.state === 'send' ? '<span class="md-rc-l">मंडळात गुण पाठवत आहे…</span>'
      : l.state === 'err' ? `<span class="md-rc-l">गुण पाठवता आले नाहीत — इंटरनेट तपासा</span><button class="md-pill" data-act="md-resend">पुन्हा पाठवा</button>`
      : `<span class="md-rc-rk">#${mr(l.rank)}</span><span class="grow"><b>${l.rank === 1 ? (l.of >= 2 ? 'आजचा गुलाल तुमचा! 🎉' : 'तुम्ही पहिले!') : `${mr(l.of)} पैकी ${mr(l.rank)} वा क्रमांक`}</b><small>${esc(ctx.name)}</small></span><button class="md-pill" data-act="md-board" data-c="${ctx.code}" data-id="${ctx.ch.id}">क्रमवारी ›</button>`;
    return `<div class="md-rc ${l?.state === 'ok' && l.rank === 1 ? 'win' : ''}" style="--g:linear-gradient(135deg, ${k.a}, ${k.b})">${l?.state === 'ok' && l.rank === 1 && l.of >= 2 ? burst(22) : ''}${badge(ctx.crest)}${inner}</div>`;
  }

  // ---- चाचणी संपल्यावर / अर्धवट सोडल्यावर गुण पाठवा ----
  async function submit(quiz) {
    const ctx = quiz.mandal; if (!ctx || quiz.mandalSent) return;
    quiz.mandalSent = true;
    const sj = {};
    let score = 0;
    quiz.items.forEach((it, k) => {
      const a = quiz.answers[k]; const s = it.q.s;
      if (a && a.ok) score++;
      if (s && subj[s]) { const v = (sj[s] ||= [0, 0]); v[0]++; if (a && a.ok) v[1]++; }
    });
    const res = { name: myName(), ch: ctx.ch.id, score, total: quiz.items.length, secs: Math.max(0, Math.round((Date.now() - quiz.started) / 1000)), subj: sj, day: ctx.ch.day || today() };
    last = { code: ctx.code, ch: ctx.ch.id, state: 'send', res };
    try {
      await backend.mandalSubmit(ctx.code, res);
      const c = cache[ctx.code];
      if (c?.res) c.res = [...c.res.filter((r) => !(r.ch === res.ch && r.uid === me())), { ...res, uid: me(), at: Date.now() }];
      const list = c ? resOf(c, ctx.ch.id) : [{ ...res, uid: me() }];
      last = { ...last, state: 'ok', rank: Math.max(1, list.findIndex((r) => r.uid === me()) + 1), of: list.length };
      if (c?.m) lsSet({ st: { ...(lsGet().st || {}), [ctx.code]: statusOf(c) } });
      load(ctx.code, true).then(() => { const c2 = cache[ctx.code]; if (c2?.m) { const l2 = resOf(c2, ctx.ch.id); const r2 = l2.findIndex((r) => r.uid === me()); if (r2 >= 0) last = { ...last, rank: r2 + 1, of: l2.length }; } d.refresh(); });
    } catch (e) {
      // आधीच दिलेले असेल (नियम: एकदाच) — तर ते ठीक
      last = { ...last, state: e?.code === 'permission-denied' && myRes(cache[ctx.code], ctx.ch.id) ? 'ok' : 'err', rank: 1, of: 1 };
    }
    d.refresh();
  }

  async function start(id) {
    const c = cur; const ch = c?.chs.find((x) => x.id === id); if (!ch) return;
    if (myRes(c, id)) { boardId = id; d.go('md-board'); return; }
    const ok = await d.confirmBox(`<b>${esc(ch.title)}</b><br>${mr(ch.n)} प्रश्न • ${mr(ch.mins)} मिनिटे<br><small>हे आव्हान एकदाच देता येते. मधेच सोडल्यास तोपर्यंतचे गुण मोजले जातील. सर्व मित्रांना हेच प्रश्न आहेत.</small>`, 'सुरू करा', 'नंतर');
    if (!ok) return;
    d.startChallenge({ code: c.code, name: c.m.name, crest: c.m.crest, ch });
  }

  async function share() {
    const m = cur?.m; if (!m) return;
    const text = `🎯 माझ्या "${m.name}" अभ्यास-मंडळात सामील हो!\nरोज एकच पेपर — बघू आजचा गुलाल कोणाचा 🏆\n\n1️⃣ ‘गुलाल’ ॲप उघड (नसेल तर डाउनलोड कर)\n2️⃣ मेनू → मित्र मंडळ → कोड टाका\n3️⃣ कोड: *${m.code}*\n\n${d.playUrl}`;
    await d.share(text);
  }
  async function nudge() {
    const c = cur; if (!c?.m) return;
    const td = c.chs.find((x) => x.id === (boardId && view() === 'md-board' ? boardId : dailyId())) || c.chs[0];
    const list = td ? resOf(c, td.id) : [];
    const lead = list[0] ? `${nameOf(c.m, list[0].uid, list[0].name)} ${list[0].score}/${list[0].total} ने आघाडीवर आहे` : 'अजून कोणीच दिले नाही';
    await d.share(`⏰ "${c.m.name}" मंडळ: आजचे आव्हान अजून बाकी आहे!\n${lead} — तू त्याला मागे टाकू शकतोस का? 💪\nगुलाल ॲप → मित्र मंडळ`);
  }
  const view = () => d.view();

  // ---- मुख्य पानावरील छोटे कार्ड (नेटवर्क न वापरता — जतन केलेल्या माहितीवरून) ----
  function homeCard() {
    if (!user()) return '';
    const st = lsGet().st || {};
    const m = mine[0];
    if (!m) return `<button class="md-home" data-act="md-open"><img class="md-hthumb" src="./mandal/win-sq.webp" alt="" loading="lazy"><span class="grow"><b>मित्र मंडळ <em class="md-new-tag">नवीन</em></b><small>मित्रांचा गट बनवा • रोज एकच पेपर — कोण पहिला?</small></span><span class="gm-arr">›</span></button>`;
    const s = st[m.code]; const fresh = s && s.day === today();
    const line = fresh ? (s.done ? `आज #${mr(s.rank)} • ${mr(s.doneN)}/${mr(s.n)} जणांनी दिले` : `${mr(s.doneN)}/${mr(s.n)} मित्रांनी आव्हान दिले — तुमचे बाकी!`) : 'आजचे मंडळ आव्हान तयार आहे';
    return `<button class="md-home ${fresh && s.done ? 'done' : ''}" data-act="md-go" data-c="${m.code}"><span class="md-hpic"><img class="md-hthumb" src="./mandal/exam-sq.webp" alt="" loading="lazy">${badge(m.crest, 'mini')}</span><span class="grow"><b>${esc(m.name)}${mine.length > 1 ? ` <em class="md-more">+${mr(mine.length - 1)}</em>` : ''}</b><small>${line}</small></span><span class="md-hgo">${fresh && s.done ? 'पाहा' : 'खेळा'}</span></button>`;
  }

  // ☰ मेनूमधील मंडळ-ओळ (जतन केलेल्या माहितीवरून)
  function drawerLine() {
    if (!user() || !mine.length) return '';
    const s = (lsGet().st || {})[mine[0].code];
    if (!s || s.day !== today()) return `${esc(mine[0].name)} • आजचे आव्हान`;
    return s.done ? `आज #${mr(s.rank)} • ${mr(s.doneN)}/${mr(s.n)} दिले` : `${mr(s.doneN)}/${mr(s.n)} दिले — तुमचे बाकी!`;
  }

  // ---- क्लिक ----
  async function click(act, el) {
    switch (act) {
      case 'md-open': d.go('md-hub'); window.scrollTo(0, 0); refreshMine().then(() => view() === 'md-hub' && d.refresh()); return true;
      case 'md-back': d.back(); return true;
      case 'md-sclose': closeSheet(); return true;
      case 'md-go': {
        if (!user()) { d.go('md-hub'); return true; }
        tab = 'ch'; cur = cache[el.dataset.c] || { code: el.dataset.c, loading: true };
        d.go('md-home'); window.scrollTo(0, 0);
        await load(el.dataset.c); if (view() === 'md-home') d.refresh();
        return true;
      }
      case 'md-refresh': if (!cur) return true; cur.loading = true; d.refresh(); await load(cur.code, true); d.toast('ताजी माहिती आली'); d.refresh(); return true;
      case 'md-new':
        if (mine.length >= 10) { d.toast('एका खात्याला कमाल १० मंडळे'); return true; }
        form = { name: '', crest: Math.floor(Math.random() * CRESTS.length), exam: exam().id }; d.go('md-new'); window.scrollTo(0, 0); return true;
      case 'md-sugg': form.name = el.dataset.v; d.refresh(); return true;
      case 'md-crest': form.name = document.getElementById('md-name')?.value || form.name; form.crest = +el.dataset.k; d.refresh(); return true;
      case 'md-exam': form.name = document.getElementById('md-name')?.value || form.name; form.exam = el.dataset.v; d.refresh(); return true;
      case 'md-create': {
        const name = (document.getElementById('md-name')?.value || '').trim().replace(/\s+/g, ' ');
        if (name.length < 2) { d.toast('मंडळाला किमान २ अक्षरी नाव द्या'); return true; }
        el.disabled = true;
        try {
          const code = await backend.mandalCreate({ name: name.slice(0, 30), crest: form.crest, exam: form.exam || exam().id, myName: myName() });
          await refreshMine();
          tab = 'mem'; cur = { code, loading: true }; d.go('md-home');
          await load(code, true); d.refresh();
          d.toast('मंडळ तयार! आता मित्रांना कोड पाठवा 🎉');
        } catch (e) { el.disabled = false; d.toast(errMsg(e)); }
        return true;
      }
      case 'md-join': if (el.dataset.c) pendingCode = el.dataset.c; d.go('md-join'); window.scrollTo(0, 0); return true;
      case 'md-dojoin': {
        const code = (document.getElementById('md-code')?.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (code.length !== 6) { d.toast('कोड ६ अक्षरी आहे'); return true; }
        if (mine.some((m) => m.code === code)) { pendingCode = ''; return click('md-go', { dataset: { c: code } }); }
        if (mine.length >= 10) { d.toast('एका खात्याला कमाल १० मंडळे'); return true; }
        el.disabled = true;
        try {
          const m = await backend.mandalJoin(code, myName());
          pendingCode = ''; await refreshMine();
          d.toast(`"${m.name}" मंडळात स्वागत! 🎉`);
          return click('md-go', { dataset: { c: code } });
        } catch (e) { el.disabled = false; d.toast(errMsg(e)); }
        return true;
      }
      case 'md-tab': tab = el.dataset.v; d.refresh(); return true;
      case 'md-period': period = el.dataset.v; d.refresh(); return true;
      case 'md-start': return start(el.dataset.id).then(() => true);
      case 'md-board':
        if (el.dataset.c && (!cur || cur.code !== el.dataset.c)) { cur = cache[el.dataset.c] || cur; if (!cur?.m) await load(el.dataset.c); }
        boardId = el.dataset.id; d.go('md-board'); window.scrollTo(0, 0); return true;
      case 'md-share': await share(); return true;
      case 'md-nudge': await nudge(); return true;
      case 'md-copy': { const code = cur?.m?.code; try { await navigator.clipboard.writeText(code); d.toast(`कोड ${code} कॉपी झाला`); } catch (_) { d.toast(`कोड: ${code}`); } return true; }
      case 'md-chnew': chf = { kind: 'mixed', sid: '', n: 20, pyq: '' }; d.go('md-ch'); window.scrollTo(0, 0); return true;
      case 'md-kind': chf.kind = el.dataset.v; if (chf.kind === 'pyq') d.loadPyq().then(() => view() === 'md-ch' && d.refresh()); d.refresh(); return true;
      case 'md-sub': chf.sid = el.dataset.v; d.refresh(); return true;
      case 'md-cnt': chf.n = +el.dataset.v; d.refresh(); return true;
      case 'md-pyq': chf.pyq = el.dataset.v; d.refresh(); return true;
      case 'md-chgo': {
        const c = cur; if (!c?.m) return true;
        const e = examById[c.m.exam] || exam();
        let ch;
        if (chf.kind === 'pyq') {
          const p = d.pyqList(e.id).find((x) => x.id === chf.pyq);
          if (!p) { d.toast('प्रश्नपत्रिका निवडा'); return true; }
          ch = { kind: 'pyq', title: `पेपर आव्हान: ${p.short || p.title}`.slice(0, 80), sid: '', pyq: p.id, ids: [], subs: [], n: p.count || 100, mins: p.mins || 60 };
        } else {
          if (chf.kind === 'subject' && !chf.sid) { d.toast('विषय निवडा'); return true; }
          const ids = d.makeIds(e.id, chf.n, chf.kind === 'subject' ? chf.sid : '', `${c.code}:${Date.now()}`);
          if (!ids.length) { d.toast('प्रश्न मिळाले नाहीत'); return true; }
          ch = { kind: chf.kind, title: chf.kind === 'subject' ? `${subj[chf.sid].name} आव्हान` : `मिश्र आव्हान • ${mr(ids.length)} प्रश्न`, sid: chf.sid || '', pyq: '', ids, subs: subsOf(ids), n: ids.length, mins: Math.ceil(ids.length * 0.75) };
        }
        el.disabled = true;
        try {
          const saved = await backend.mandalAddChallenge(c.code, { ...ch, by: me(), byName: myName(), day: today() });
          c.chs = [saved, ...c.chs.filter((x) => x.id !== saved.id)];
          tab = 'ch'; d.go('md-home');
          if (await d.confirmBox('आव्हान तयार! सर्व मित्रांना ते मंडळात दिसेल.<br>आत्ता स्वतः द्यायचे?', 'हो, आत्ता देतो', 'नंतर')) d.startChallenge({ code: c.code, name: c.m.name, crest: c.m.crest, ch: saved });
          else d.share(`⚡ "${c.m.name}" मंडळात नवे आव्हान: ${saved.title}\nकोण पहिला येतो बघू! गुलाल ॲप → मित्र मंडळ`);
        } catch (e2) { el.disabled = false; d.toast(errMsg(e2)); }
        return true;
      }
      case 'md-resend': if (d.quiz()?.mandal) { d.quiz().mandalSent = false; submit(d.quiz()); } return true;
      case 'md-kick': {
        const u = el.dataset.u; const nm = nameOf(cur.m, u);
        if (!(await d.confirmBox(`${esc(nm)} यांना मंडळातून काढायचे?`, 'हो, काढा', 'नाही'))) return true;
        try { await backend.mandalRemove(cur.code, u); await load(cur.code, true); d.refresh(); } catch (e) { d.toast(errMsg(e)); }
        return true;
      }
      case 'md-leave': case 'md-del': {
        const del = act === 'md-del';
        if (!(await d.confirmBox(del ? 'मंडळ कायमचे बंद करायचे? सर्व आव्हाने व क्रमवारी सर्वांसाठी जाईल.' : 'हे मंडळ सोडायचे? तुमचे जुने गुण क्रमवारीतून दिसणार नाहीत.', del ? 'हो, बंद करा' : 'हो, सोडा', 'नाही'))) return true;
        try {
          if (del) await backend.mandalDelete(cur.code); else await backend.mandalLeave(cur.code);
          delete cache[cur.code]; cur = null; await refreshMine(); d.go('md-hub');
          d.toast(del ? 'मंडळ बंद केले' : 'मंडळ सोडले');
        } catch (e) { d.toast(errMsg(e)); }
        return true;
      }
      case 'md-rename': {
        const m = cur.m;
        openSheet(`<b class="md-st">नाव / रंग बदला</b>
          <input id="md-rn" class="md-in" maxlength="30" value="${esc(m.name)}">
          <div class="md-crests sm">${CRESTS.map((x, k) => `<button class="${k === m.crest ? 'on' : ''}" data-act="md-rncrest" data-k="${k}">${badge(k)}</button>`).join('')}</div>
          <button class="btn primary md-cta" data-act="md-rnsave">जतन करा</button>`);
        form.crest = m.crest; return true;
      }
      case 'md-rncrest': form.crest = +el.dataset.k; el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === el)); return true;
      case 'md-rnsave': {
        const name = (document.getElementById('md-rn')?.value || '').trim();
        if (name.length < 2) { d.toast('किमान २ अक्षरी नाव'); return true; }
        try { await backend.mandalRename(cur.code, name.slice(0, 30), form.crest); closeSheet(); await load(cur.code, true); await refreshMine(); d.refresh(); } catch (e) { d.toast(errMsg(e)); }
        return true;
      }
      default: return false;
    }
  }

  function input(t) {
    if (t?.id === 'md-name') { form.name = t.value; const pv = document.getElementById('md-pv'); if (pv) pv.textContent = t.value || 'तुमच्या मंडळाचे नाव'; }
    if (t?.id === 'md-code') { const v = t.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (v !== t.value) t.value = v; }
  }

  const BACK = { 'md-hub': 'home', 'md-new': 'md-hub', 'md-join': 'md-hub', 'md-home': 'md-hub', 'md-ch': 'md-home', 'md-board': 'md-home' };
  return {
    views: { 'md-hub': hubView, 'md-new': newView, 'md-join': joinView, 'md-home': homeView, 'md-ch': chNewView, 'md-board': boardView },
    click, input, submit, resultCard, homeCard, drawerLine, refreshMine,
    backTarget: (v) => BACK[v] || null,
    isMandal: (v) => !!BACK[v],
    hasInvite: () => !!pendingCode,
  };
}
