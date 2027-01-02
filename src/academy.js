// 🎓 गुलाल अकॅडमी — अभ्यासक्रमानुसार संपूर्ण लेक्चर्स (प्रीमियम सदस्यांसाठी).
// यादी: Firestore academy/list (एकच दस्तऐवज = एकच read). व्हिडिओ व नोट्स: cloud/academy (Cloudflare R2), ४ तासांची लिंक.
import { ACADEMY, PREMIUM } from './config.js';
import './academy.css';

const SUBS = ['rajyaghatana', 'itihas', 'bhugol', 'arthashastra', 'vidnyan', 'panchayat', 'paryavaran', 'marathi', 'english', 'ganit', 'buddhimatta', 'samanya'];
const COL = ['#D6246E', '#7B4BC4', '#15807F', '#C9560F', '#3567C9'];
const PART = 8 * 1024 * 1024;
const LIMIT = 9.5e9; // R2 मोफत मर्यादा १० GB — त्याआधीच थांबतो, म्हणजे कधीही बिल येत नाही
const L = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch (_) { return d; } };
const S = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* ठीक */ } };
const clock = (s) => { const t = Math.max(0, Math.floor(s || 0)); const h = Math.floor(t / 3600); const m = Math.floor(t / 60) % 60; return `${h ? `${h}:` : ''}${h ? String(m).padStart(2, '0') : m}:${String(t % 60).padStart(2, '0')}`; };
// "00:00 ओळख" अशा ओळी → [{ t: सेकंद, n: नाव }]
export const parseTopics = (txt) => String(txt || '').split('\n').map((l) => /^\s*(?:(\d+):)?(\d{1,3}):(\d{2})\s+(.+?)\s*$/.exec(l)).filter(Boolean)
  .map((m) => ({ t: Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]), n: m[4].slice(0, 80) })).sort((a, b) => a.t - b.t).slice(0, 30);

export function createAcademy(x) {
  const { mr, esc, ic, i3d, backend, subj } = x;
  let items = null; let loading = false; let err = '';
  let sub = ''; let cur = ''; let P = null; // P = चालू प्लेअर
  let edit = null; let up = null;           // admin: फॉर्म व अपलोड
  const prog = () => L('gulal.acad', {});
  const now = () => Date.now();
  const live = (l) => l.pub <= now();
  const all = () => Object.entries(items || {}).map(([id, l]) => ({ id, ...l })).filter((l) => live(l) || x.isAdmin()).sort((a, b) => a.no - b.no);
  const ofSub = (s) => all().filter((l) => l.sub === s);
  const get = (id) => all().find((l) => l.id === id);
  const open = (l) => l.free || x.premiumOk();
  const mins = (l) => `${mr(Math.max(1, Math.round((l.dur || 0) / 60)))} मिनिटे`;
  const when = (ms) => new Date(ms).toLocaleString('mr-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

  async function load(force) {
    if (loading || (items && !force)) return;
    const c = L('gulal.acadList', null);
    if (!force && c && now() - c.t < 3600e3) { items = c.items; return; }
    loading = true; err = '';
    try { items = await backend.academyList(); S('gulal.acadList', { t: now(), items }); }
    catch (_) { items = c?.items || null; err = 'लेक्चर्स लोड झाली नाहीत. इंटरनेट तपासा.'; }
    loading = false;
    if (['home', 'academy'].includes(x.view())) x.render();
  }
  async function api(path, body, { method = 'POST', raw = false, auth = true } = {}) {
    if (!ACADEMY.API) throw new Error('setup');
    const t = auth ? await backend.idToken() : '';
    const r = await fetch(ACADEMY.API + path, { method, headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}), ...(raw ? {} : { 'Content-Type': 'application/json' }) }, body: raw ? body : JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'server');
    return d;
  }
  const MSG = {
    setup: 'व्हिडिओ सेवा अजून सुरू झालेली नाही', login: 'हे लेक्चर पाहण्यासाठी आधी लॉगिन करा', premium: 'प्रीमियम सदस्यता सापडली नाही. प्रीमियम पानावर ‘सदस्यता परत मिळवा’ दाबा.',
    shared: 'ही सदस्यता आधीच दोन खात्यांवर वापरली आहे', 'not-found': 'हे लेक्चर आता उपलब्ध नाही', admin: 'फक्त admin साठी',
  };
  const msg = (e) => MSG[e?.message] || 'व्हिडिओ सुरू झाला नाही. इंटरनेट तपासून पुन्हा प्रयत्न करा.';
  const link = async (l, kind) => (await api('/play', { lec: l.id, kind, token: l.free ? undefined : await x.subToken() })).url;

  // ---------- मुख्य पान व मेनू ----------
  // विद्यार्थ्यांना पहिले लेक्चर प्रसिद्ध झाल्यावरच दिसते
  const visible = () => x.isAdmin() || all().length > 0;
  function homeRow() {
    if (!items) load();
    if (!visible()) return '';
    return `<button class="ac-row" data-act="ac-open">${i3d('reel')}<span class="grow"><b>गुलाल अकॅडमी</b><small>अभ्यासक्रमानुसार संपूर्ण लेक्चर्स, नोट्ससह</small></span>${ic('chev')}</button>`;
  }
  const head = (t, s, r = '') => `<header class="gh-hd gh-hd2"><button class="gh-back" data-act="back" aria-label="मागे">${ic('back')}</button><div class="grow"><h1>${t}</h1>${s ? `<p>${s}</p>` : ''}</div>${r}</header>`;
  const tag = (l) => (!live(l) ? `<em class="ac-tag wait">${ic('clock')} ${when(l.pub)}</em>` : l.free ? '<em class="ac-tag free">मोफत</em>' : x.premiumOk() ? '' : `<em class="ac-tag pro">${ic('lock')} प्रीमियम</em>`);
  function row(l, adm) {
    const p = prog()[l.id];
    const st = p?.done ? '<i class="ac-ok">पूर्ण</i>' : p?.t > 15 ? `${mr(Math.round((p.t / (l.dur || 1)) * 100))}% पाहिले` : '';
    return `<div class="ac-lec"><button class="ac-lb" data-act="ac-play" data-id="${esc(l.id)}">
      <span class="ac-th" style="background:${COL[(l.no - 1) % COL.length]}"><b>${mr(l.no)}</b>${ic('play', '', true)}</span>
      <span class="grow"><b>${esc(l.t)}</b><small>${mins(l)}${st ? ` • ${st}` : ''}</small></span>${tag(l)}</button>
      ${adm ? `<button class="ac-ed" data-act="ac-edit" data-id="${esc(l.id)}" aria-label="बदला">${ic('pencil')}</button>` : ''}</div>`;
  }
  const art = `<svg class="ac-art" viewBox="0 0 200 110" aria-hidden="true"><path d="M100 8 182 44H18z" fill="#FFD36B"/><path d="M100 18 156 42H44z" fill="#FFB400"/><rect x="24" y="46" width="152" height="9" rx="2" fill="#fff"/>${[32, 63, 94, 125, 154].map((a) => `<rect x="${a}" y="58" width="14" height="34" rx="3" fill="#fff"/><rect x="${a + 9}" y="58" width="5" height="34" rx="2" fill="#F3C6D9"/>`).join('')}<rect x="20" y="94" width="160" height="7" rx="2" fill="#fff"/><rect x="12" y="102" width="176" height="8" rx="2" fill="#FFD36B"/></svg>`;
  function listView() {
    load();
    const adm = x.isAdmin(); const has = SUBS.filter((s) => ofSub(s).length);
    if (!has.includes(sub)) sub = has[0] || SUBS[0];
    const ls = ofSub(sub); const pr = prog(); const done = ls.filter((l) => pr[l.id]?.done).length;
    return `${head('गुलाल अकॅडमी', '', adm ? `<button class="ac-add" data-act="ac-new">${ic('plus')} लेक्चर</button>` : '')}
    <main class="wrap gh-main ac-main">
      <section class="ac-hero"><small>विषय</small><h2>${esc(subj[sub].name)}</h2><p>अभ्यासक्रमानुसार संपूर्ण लेक्चर्स</p>
        ${ls.length ? `<div class="ac-pg"><small>${mr(ls.length)} पैकी ${mr(done)} पूर्ण</small><span><i style="width:${(done / ls.length) * 100}%"></i></span></div>` : ''}${art}</section>
      ${has.length > 1 ? `<div class="ac-chips">${has.map((s) => `<button class="${s === sub ? 'on' : ''}" data-act="ac-sub" data-v="${s}">${esc(subj[s].name)}</button>`).join('')}</div>` : ''}
      ${ls.length ? ls.map((l) => row(l, adm)).join('') : `<div class="ac-empty">${i3d('books')}<b>${items ? 'लेक्चर्स लवकरच' : err || 'लोड होत आहे…'}</b>${err ? '<button class="gd-btn" data-act="ac-reload">पुन्हा प्रयत्न करा</button>' : ''}</div>`}
    </main>${x.tabbar()}`;
  }

  // ---------- प्लेअर ----------
  function playView() {
    const l = get(cur); if (!l) return listView();
    const next = ofSub(l.sub).find((n) => n.no > l.no);
    return `<div class="ac-play" data-ac="${esc(l.id)}">
      <div class="ac-pl" id="ac-pl"><video playsinline preload="metadata" disablepictureinpicture controlslist="nodownload"></video>
        <button class="ac-x" data-act="back" aria-label="मागे">${ic('back')}</button>
        <div class="ac-msg" hidden></div><span class="ac-spin"><i class="spin"></i></span>
        <button class="ac-big" data-act="ac-pp" aria-label="चालू / थांबवा" hidden>${ic('play', '', true)}</button>
        <div class="ac-ct"><button data-act="ac-skip" data-v="-10" aria-label="१० सेकंद मागे">−१०</button><span class="ac-t">0:00</span>
          <input type="range" min="0" max="1000" value="0" aria-label="व्हिडिओची जागा"><span class="ac-d">${clock(l.dur)}</span>
          <button data-act="ac-skip" data-v="10" aria-label="१० सेकंद पुढे">+१०</button><button data-act="ac-rate" class="ac-rate" aria-label="वेग">1x</button>
          <button data-act="ac-fs" aria-label="पूर्ण स्क्रीन"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button></div></div>
      <main class="wrap ac-info"><small>${esc(subj[l.sub].name)}, लेक्चर ${mr(l.no)}</small><h1>${esc(l.t)}</h1>
        <div class="ac-btns">${l.n ? `<button class="n" data-act="ac-notes">${ic('scroll')} नोट्स PDF</button>` : ''}<button class="q" data-act="start" data-mode="subject" data-sid="${l.sub}">${ic('list')} सराव प्रश्न</button></div>
        ${l.ch?.length ? `<h3>या लेक्चरमध्ये</h3><div class="ac-chs">${l.ch.map((c) => `<button data-act="ac-seek" data-v="${c.t}"><span>${clock(c.t)}</span>${esc(c.n)}</button>`).join('')}</div>` : ''}
        ${next ? `<h3>पुढील लेक्चर</h3>${row(next)}` : ''}</main></div>`;
  }
  const mounted = () => x.view() === 'ac-play' && P && document.querySelector('.ac-play')?.dataset.ac === cur && P.id === cur;
  function savePos() {
    if (!P?.v.duration) return;
    const p = prog(); const t = P.v.currentTime; const d = P.v.duration;
    p[P.id] = { t: t > d - 20 ? 0 : Math.round(t), done: !!p[P.id]?.done || t / d > 0.9 }; S('gulal.acad', p);
  }
  function mount() {
    const box = document.getElementById('ac-pl'); const l = get(cur); if (!box || !l) return;
    stop();
    const v = box.querySelector('video'); const $ = (q) => box.querySelector(q); const bar = $('input');
    const me = { id: l.id, v, box, tries: 0, idle: 0, last: 0 }; P = me;
    const spin = (on) => { $('.ac-spin').hidden = !on; };
    const ui = () => { $('.ac-big').innerHTML = v.paused ? ic('play', '', true) : '<svg class="ic" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'; };
    me.wake = () => { box.classList.remove('idle'); clearTimeout(me.idle); me.idle = setTimeout(() => { if (!v.paused) box.classList.add('idle'); }, 3000); };
    me.start = async (at) => {
      $('.ac-msg').hidden = true; spin(true);
      try {
        const u = await link(l, 'v'); if (P !== me) return;
        v.src = u; v.addEventListener('loadedmetadata', () => { if (at > 0) v.currentTime = at; v.play().catch(() => {}); }, { once: true });
      } catch (e) {
        if (P !== me) return;
        spin(false); $('.ac-msg').hidden = false;
        $('.ac-msg').innerHTML = `<b>${msg(e)}</b>${e.message === 'login' ? '<button data-act="tab" data-v="auth">लॉगिन करा</button>' : e.message === 'premium' ? '<button data-act="premium-info">प्रीमियम पाहा</button>' : '<button data-act="ac-retry">पुन्हा प्रयत्न करा</button>'}`;
      }
    };
    v.addEventListener('loadeddata', () => { spin(false); $('.ac-big').hidden = false; $('.ac-d').textContent = clock(v.duration); me.wake(); });
    v.addEventListener('waiting', () => spin(true)); v.addEventListener('playing', () => { me.tries = 0; spin(false); });
    v.addEventListener('play', () => { ui(); me.wake(); }); v.addEventListener('pause', () => { ui(); me.wake(); savePos(); });
    v.addEventListener('timeupdate', () => {
      if (!me.drag) bar.value = v.duration ? (v.currentTime / v.duration) * 1000 : 0;
      bar.style.setProperty('--p', `${bar.value / 10}%`); $('.ac-t').textContent = clock(v.currentTime);
      if (Math.abs(v.currentTime - me.last) > 5) { me.last = v.currentTime; savePos(); }
      let on = -1; (l.ch || []).forEach((c, i) => { if (c.t <= v.currentTime) on = i; });
      document.querySelectorAll('.ac-chs button').forEach((b, i) => b.classList.toggle('on', i === on));
    });
    // ४ तासांनी लिंक संपली किंवा नेट तुटले: त्याच जागेपासून नवीन लिंक
    v.addEventListener('error', () => { if (v.src && P === me) { if (me.tries++ < 2) me.start(v.currentTime || me.last); else { spin(false); $('.ac-msg').hidden = false; $('.ac-msg').innerHTML = `<b>${msg()}</b><button data-act="ac-retry">पुन्हा प्रयत्न करा</button>`; } } });
    bar.addEventListener('input', () => { me.drag = true; bar.style.setProperty('--p', `${bar.value / 10}%`); $('.ac-t').textContent = clock((bar.value / 1000) * (v.duration || 0)); me.wake(); });
    bar.addEventListener('change', () => { me.drag = false; if (v.duration) v.currentTime = (bar.value / 1000) * v.duration; });
    box.addEventListener('pointerdown', () => me.wake()); box.addEventListener('contextmenu', (e) => e.preventDefault());
    me.start(prog()[l.id]?.t || 0);
  }
  // पानातून बाहेर गेल्यावर व्हिडिओ थांबलाच पाहिजे (नाहीतर आवाज चालू राहतो)
  function stop() { if (!P) return; savePos(); clearTimeout(P.idle); const { v } = P; P = null; v.pause(); v.removeAttribute('src'); v.load(); document.body.classList.remove('ac-fs'); }
  function fs(on) { if (!P) return; P.box.classList.toggle('fs', on); document.body.classList.toggle('ac-fs', on); }

  function lockSheet(l) {
    const B = ['अकॅडमीची सर्व लेक्चर्स', 'लेक्चरच्या नोट्स PDF', 'अंदाज पेपर, युक्त्या व सर्व प्रीमियम विभाग', 'जाहिरातींशिवाय अभ्यास'];
    const free = ofSub(l.sub).find((f) => f.free && live(f));
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="gh-sheet-root"><div class="gh-sbg" data-act="fab-close"></div><div class="gh-sheet ac-sheet" role="dialog" aria-label="प्रीमियम"><i class="gh-grab"></i>
      <span class="ac-lk">${ic('lock')}</span><h2>हे लेक्चर प्रीमियममध्ये आहे</h2><p>लेक्चर ${mr(l.no)}: ${esc(l.t)}</p>
      <ul>${B.map((b) => `<li>${ic('check')} ${b}</li>`).join('')}</ul>
      <div class="ac-price"><b>गुलाल प्रीमियम</b><span><strong>₹${mr(PREMIUM.PRICE)}</strong> / महिना</span></div>
      <button class="gd-btn" data-act="premium-info">प्रीमियम सुरू करा</button>
      ${free ? `<button class="ac-first" data-act="ac-play" data-id="${esc(free.id)}">आधी लेक्चर ${mr(free.no)} मोफत पाहा</button>` : ''}</div></div>`;
    requestAnimationFrame(() => root.querySelector('.gh-sheet-root')?.classList.add('in'));
  }

  // ---------- admin: लेक्चर टाका / बदला ----------
  const local = (ms) => { const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60e3); return d.toISOString().slice(0, 16); };
  const used = () => Object.values(items || {}).reduce((a, l) => a + (l.size || 0), 0);
  function editView() {
    if (!x.isAdmin() || !edit) return listView();
    const e = edit; const f = (id, t, h) => `<label class="ac-f" for="${id}">${t}</label>${h}`;
    const file = (id, kind, have, accept, t) => `<label class="ac-file" for="${id}">${ic(kind === 'v' ? 'reel' : 'scroll')}<span class="grow"><b data-fn="${id}">${have ? 'फाइल आहे. बदलायची असल्यास निवडा' : t}</b></span><input type="file" id="${id}" accept="${accept}" ${up ? 'disabled' : ''}></label>`;
    return `${head(e.id ? 'लेक्चर बदला' : 'नवीन लेक्चर', 'फक्त तुमच्या admin खात्याला दिसते')}
    <main class="wrap gh-main ac-form">
      ${ACADEMY.API ? '' : '<p class="ac-warn">व्हिडिओ सर्व्हर अजून जोडलेला नाही, म्हणून अपलोड चालणार नाही.</p>'}
      <form id="ac-form" autocomplete="off">
        ${f('ac-v', 'व्हिडिओ (MP4)', file('ac-v', 'v', e.v, 'video/mp4', 'व्हिडिओ निवडा'))}
        <div class="ac-two"><div>${f('ac-s', 'विषय', `<select id="ac-s" class="rl-field">${SUBS.map((s) => `<option value="${s}" ${s === e.sub ? 'selected' : ''}>${esc(subj[s].name)}</option>`).join('')}</select>`)}</div>
          <div>${f('ac-no', 'लेक्चर क्र.', `<input id="ac-no" class="rl-field" type="number" inputmode="numeric" min="1" max="500" required value="${e.no}">`)}</div></div>
        ${f('ac-tt', 'शीर्षक', `<input id="ac-tt" class="rl-field" maxlength="90" required value="${esc(e.t)}">`)}
        ${f('ac-n', 'नोट्स PDF (ऐच्छिक)', file('ac-n', 'n', e.n, 'application/pdf', 'PDF निवडा'))}
        ${f('ac-ch', 'मुद्दे व वेळ (ऐच्छिक, एका ओळीत एक)', `<textarea id="ac-ch" class="rl-field" rows="4" placeholder="00:00 ओळख&#10;04:10 कॅबिनेट मिशन योजना">${esc((e.ch || []).map((c) => `${clock(c.t)} ${c.n}`).join('\n'))}</textarea>`)}
        <fieldset><legend class="ac-f">कोण पाहू शकते</legend>
          <label class="ac-rd"><input type="radio" name="ac-a" value="1" ${e.free ? 'checked' : ''}> सर्वांना मोफत</label>
          <label class="ac-rd"><input type="radio" name="ac-a" value="0" ${e.free ? '' : 'checked'}> फक्त प्रीमियम सदस्य</label></fieldset>
        ${f('ac-pub', 'कधी प्रसिद्ध करायचे', `<input id="ac-pub" class="rl-field" type="datetime-local" required value="${local(e.pub)}">`)}
        <div class="ac-up" ${up ? '' : 'hidden'}><small>अपलोड होत आहे. ॲप बंद करू नका.</small><span><i></i></span></div>
        <button class="gd-btn" ${up ? 'disabled' : ''}>${up ? 'थांबा…' : e.id ? 'बदल जतन करा' : 'लेक्चर प्रसिद्ध करा'}</button>
        ${e.id && !up ? '<button type="button" class="ac-del" data-act="ac-del">हे लेक्चर हटवा</button>' : ''}
        <p class="ac-use">वापरलेली जागा: ${(used() / 1e9).toFixed(1)} GB / 10 GB मोफत</p>
      </form></main>`;
  }
  const videoSecs = (f) => new Promise((res) => { const v = document.createElement('video'); const u = URL.createObjectURL(f); const end = (d) => { URL.revokeObjectURL(u); res(d); }; v.preload = 'metadata'; v.onloadedmetadata = () => end(Math.round(v.duration) || 0); v.onerror = () => end(0); v.src = u; });
  async function upload(file, kind, tick) {
    const s = await api('/up/start', { kind });
    try {
      const parts = []; const n = Math.ceil(file.size / PART);
      for (let i = 0; i < n; i++) {
        for (let t = 0; ; t++) {
          try { parts.push(await api(`/up/part?key=${encodeURIComponent(s.key)}&id=${encodeURIComponent(s.id)}&n=${i + 1}`, file.slice(i * PART, (i + 1) * PART), { method: 'PUT', raw: true })); break; }
          catch (e) { if (t >= 4) throw e; await new Promise((r) => setTimeout(r, 1500 * 2 ** t)); }
        }
        tick(Math.min(file.size, (i + 1) * PART));
      }
      return await api('/up/done', { key: s.key, id: s.id, parts });
    } catch (e) { api('/up/abort', { key: s.key, id: s.id }).catch(() => {}); throw e; }
  }
  const drop = (key) => key && api('/del', { key }).catch((e) => console.warn('फाइल हटली नाही', key, e));
  async function submit(form) {
    if (up) return;
    const g = (id) => form.querySelector(id); const vf = g('#ac-v').files[0]; const nf = g('#ac-n').files[0]; const old = edit;
    const it = { sub: g('#ac-s').value, no: Number(g('#ac-no').value), t: g('#ac-tt').value.trim(), ch: parseTopics(g('#ac-ch').value), free: form.querySelector('[name=ac-a]:checked').value === '1', pub: new Date(g('#ac-pub').value).getTime(), v: old.v || '', n: old.n || '', dur: old.dur || 0, vs: old.vs || 0, ns: old.ns || 0 };
    if (!it.t || !(it.no > 0) || !it.pub) return x.toast('शीर्षक, क्रमांक व वेळ भरा');
    if (!vf && !it.v) return x.toast('आधी व्हिडिओ निवडा');
    if (g('#ac-ch').value.split('\n').filter((l) => l.trim()).length !== it.ch.length) return x.toast('मुद्दे असे लिहा: 04:10 मुद्द्याचे नाव');
    if (Object.entries(items || {}).some(([id, l]) => id !== old.id && l.sub === it.sub && l.no === it.no)) return x.toast(`लेक्चर ${mr(it.no)} आधीच आहे`);
    const total = (vf?.size || 0) + (nf?.size || 0);
    if (used() + total > LIMIT) return x.toast('१० GB मोफत जागा संपत आली आहे. व्हिडिओ लहान करा किंवा जुना हटवा.');
    edit = { ...old, ...it }; up = true; x.render();
    const bar = (b) => { const i = document.querySelector('.ac-up i'); if (i && total) i.style.width = `${Math.round((b / total) * 100)}%`; };
    const fresh = [];
    try {
      if (vf) { it.dur = await videoSecs(vf); const r = await upload(vf, 'v', bar); it.v = r.key; it.vs = r.size; fresh.push(r.key); }
      if (nf) { const r = await upload(nf, 'n', (b) => bar((vf?.size || 0) + b)); it.n = r.key; it.ns = r.size; fresh.push(r.key); }
      it.size = it.vs + it.ns;
      const id = old.id || `l${now().toString(36)}`;
      await backend.academySave(id, it);
      if (vf) drop(old.v); if (nf) drop(old.n); // नवीन जतन झाल्यावरच जुनी फाइल हटवा
      up = null; edit = null; sub = it.sub; await load(true);
      x.toast(it.pub > now() ? `ठरलेल्या वेळी प्रसिद्ध होईल: ${when(it.pub)}` : 'लेक्चर प्रसिद्ध झाले'); x.back();
    } catch (e) {
      console.error(e); fresh.forEach(drop); up = null; edit = { ...old, ...it, v: old.v || '', n: old.n || '', dur: old.dur || 0, vs: old.vs || 0, ns: old.ns || 0 };
      x.toast(MSG[e.message] || 'अपलोड पूर्ण झाले नाही. इंटरनेट तपासून पुन्हा करा.'); if (x.view() === 'ac-edit') x.render();
    }
  }

  async function click(act, el) {
    const { id, v } = el.dataset;
    switch (act) {
      case 'ac-open': x.go('academy'); load(); return true;
      case 'ac-reload': err = ''; load(true); return true;
      case 'ac-sub': sub = v; x.render(); return true;
      case 'ac-play': { const l = get(id); if (!l) return true; if (!open(l)) { lockSheet(l); return true; } cur = id; if (x.view() === 'ac-play') { x.render(); window.scrollTo(0, 0); } else x.go('ac-play'); return true; }
      case 'ac-pp': if (P) { if (P.v.paused) P.v.play().catch(() => {}); else if (P.box.classList.contains('idle')) P.wake(); else P.v.pause(); } return true;
      case 'ac-skip': if (P?.v.duration) P.v.currentTime = Math.min(P.v.duration, Math.max(0, P.v.currentTime + Number(v))); return true;
      case 'ac-seek': if (P?.v.duration) { P.v.currentTime = Number(v); P.v.play().catch(() => {}); window.scrollTo(0, 0); } return true;
      case 'ac-rate': if (P) { const R = [1, 1.25, 1.5, 2, 0.75]; const r = R[(R.indexOf(P.v.playbackRate) + 1) % R.length]; P.v.playbackRate = r; P.v.defaultPlaybackRate = r; el.textContent = `${r}x`; } return true;
      case 'ac-fs': fs(!P?.box.classList.contains('fs')); return true;
      case 'ac-retry': if (P) { P.tries = 0; P.start(P.last || prog()[P.id]?.t || 0); } return true;
      case 'ac-notes': { const l = get(cur); try { el.disabled = true; const u = await link(l, 'n'); window.open(u, '_blank', 'noopener'); } catch (e) { x.toast(msg(e)); } el.disabled = false; return true; }
      case 'ac-new': edit = { id: '', sub: sub || SUBS[0], no: Math.max(0, ...ofSub(sub).map((l) => l.no)) + 1, t: '', ch: [], free: false, pub: now() }; x.go('ac-edit'); return true;
      case 'ac-edit': { const l = get(id); if (l) { edit = { ...l }; x.go('ac-edit'); } return true; }
      case 'ac-del': { const e = edit; if (!e?.id || !(await x.confirmBox('हे लेक्चर कायमचे हटवायचे?<br><small>व्हिडिओ व नोट्सही हटतील. परत आणता येणार नाही.</small>', 'हो, हटवा', 'नाही'))) return true;
        try { await backend.academyDelete(e.id); drop(e.v); drop(e.n); edit = null; await load(true); x.back(); } catch (_) { x.toast('हटवले नाही. पुन्हा प्रयत्न करा.'); } return true; }
      default: return false;
    }
  }
  function change(t) { if (t.id !== 'ac-v' && t.id !== 'ac-n') return false; const f = t.files[0]; if (f) document.querySelector(`[data-fn="${t.id}"]`).textContent = `${f.name} (${(f.size / 1e6).toFixed(1)} MB)`; return true; }
  // true = मागे जाणे येथेच हाताळले
  function back() {
    if (P?.box.classList.contains('fs')) { fs(false); return true; }
    if (x.view() === 'ac-edit' && up) { x.toast('अपलोड पूर्ण होऊ द्या'); return true; }
    return false;
  }
  return { views: { academy: listView, 'ac-play': playView, 'ac-edit': editView }, homeRow, click, submit, change, back, mount, mounted, stop, visible };
}
