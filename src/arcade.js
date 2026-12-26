// 🎮 सराव खेळ — खरे की खोटे, जोड्या जुळवा, पद ओळखा (+ नकाशा खेळ)
import { TF, PAIRS, POSTS, POST_Q } from './arcade-data.js';
import { ic } from './icons.js';
import { i3d } from './icons3d.js';

const MR = '०१२३४५६७८९';
const mr = (n) => String(n).replace(/\d/g, (d) => MR[d]);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const $ = (s, r = document) => r.querySelector(s);
const LS = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// ---------- आवाज (WebAudio — फाईल नाही) ----------
let ac = null;
const soundOn = () => LS.get('sarav-sound', true);
function tone(freqs, dur = 0.12, type = 'sine', vol = 0.12, gap = 0.07) {
  if (!soundOn()) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    freqs.forEach((f, i) => {
      const o = ac.createOscillator(); const g = ac.createGain(); const t = ac.currentTime + i * gap;
      o.type = type; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
    });
  } catch {}
}
const sfx = {
  ok: () => tone([660, 990], 0.12, 'triangle'),
  bad: () => tone([220, 160], 0.18, 'sawtooth', 0.06, 0.09),
  combo: () => tone([660, 880, 1175], 0.1, 'triangle', 0.1, 0.06),
  tap: () => tone([520], 0.05, 'sine', 0.06),
  win: () => tone([523, 659, 784, 1047], 0.18, 'triangle', 0.12, 0.11),
  tick: () => tone([880], 0.04, 'square', 0.03),
};
const buzz = (p) => { try { navigator.vibrate?.(p); } catch {} };

// ---------- कॉन्फेटी ----------
function confetti(host) {
  const c = document.createElement('canvas'); c.className = 'ar-confetti'; host.appendChild(c);
  const W = c.width = host.clientWidth * 2; const H = c.height = host.clientHeight * 2; const x = c.getContext('2d');
  const cols = ['#F5A623', '#E8731A', '#4CBB6C', '#4A90E2', '#FFFFFF', '#FF6B8B'];
  const ps = Array.from({ length: 110 }, () => ({ x: W / 2, y: H * 0.35, vx: (Math.random() - 0.5) * 26, vy: -Math.random() * 26 - 6, s: 6 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[Math.floor(Math.random() * cols.length)] }));
  let f = 0;
  (function loop() {
    x.clearRect(0, 0, W, H);
    for (const p of ps) { p.vy += 0.8; p.x += p.vx; p.y += p.vy; p.vx *= 0.985; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }
    if (++f < 150) requestAnimationFrame(loop); else c.remove();
  })();
}
function floatText(host, text, cls = '') {
  if (!host) return;
  const s = document.createElement('span'); s.className = `ar-float ${cls}`; s.textContent = text; host.appendChild(s);
  setTimeout(() => s.remove(), 900);
}

// ---------- प्रगती (XP, स्तर, रोजची मालिका) ----------
function prog() { return LS.get('sarav-arcade', { best: {}, plays: {}, day: '', streak: 0, posts: [] }); }
// खेळातील गुण → अ‍ॅपचे एकच XP (सराव चाचण्यांसारखेच): प्रत्येक ४ गुणांना १ XP, एका खेळात कमाल १०० XP
const xpOf = (score) => Math.min(100, Math.max(0, Math.round(score / 4)));
function addXP(game, score) {
  const p = prog(); const today = new Date().toISOString().slice(0, 10);
  const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  if (p.day !== today) { p.streak = p.day === y ? p.streak + 1 : 1; p.day = today; }
  const prev = p.best[game] || 0; p.best[game] = Math.max(prev, score); p.plays[game] = (p.plays[game] || 0) + 1;
  LS.set('sarav-arcade', p); return { prev, p };
}
const RANKS = ['नवशिका', 'अभ्यासू', 'जिद्दी', 'तयारीत', 'पक्का', 'अधिकारी', 'कलेक्टर'];

export const AR_GAMES = [
  { id: 'gad', ic: 'castle', t: 'गड सर करा', s: 'प्रश्न सोडवा, मशाली पेटवा, गड चढा', tag: 'तुमच्या परीक्षेचे विषय', g: 'g3', free: true, act: 'tab', v: 'gad' },
  { id: 'tf', ic: 'bolt', t: 'खरे की खोटे?', s: '६० सेकंद • कार्ड डावीकडे/उजवीकडे सरकवा', tag: 'विधान प्रश्नांचा सराव', g: 'g1', free: true },
  { id: 'pairs', ic: 'puzzle', t: 'जोड्या जुळवा', s: 'समाजसुधारक, वृत्तपत्रे, समित्या, योजना', tag: 'सर्वाधिक विचारला जाणारा घटक', g: 'g2' },
  { id: 'posts', ic: 'bhavan', t: 'पद ओळखा', s: 'राष्ट्रपती ते CAG — कलम, नियुक्ती, शपथ', tag: '३ जीव • पदे गोळा करा', g: 'g3' },
  { id: 'map', ic: 'map', t: 'नकाशा खेळ', s: 'राज्ये, जिल्हे, नद्यांचा प्रवाह, ठिकाणे', tag: '१० खेळ', g: 'g4', act: 'mg-open' },
];

export function createArcade(ctx) {
  const locked = (gm) => !gm.free && !ctx.premiumOk();
  let G = null; // चालू खेळ स्थिती
  let pairSet = 'mix';
  const app = () => document.getElementById('app');

  // ---------- मुख्य पानावरील कार्ड ----------
  function homeCard() {
    const L = ctx.level();
    return `<button class="ar-strip" data-act="ar-open">
      <span class="ar-strip-ic"><span>🎮</span></span>
      <span class="grow"><b>खेळा व शिका <em class="ar-new">नवीन</em></b><small>खरे की खोटे • जोड्या • पद ओळखा • नकाशा</small></span>
      <span class="ar-strip-lv">पद<b>${mr(L.L)}</b></span></button>`;
  }

  // ---------- हब ----------
  function hubView() {
    const p = prog(); const L = ctx.level(); const pct = Math.round((L.cur / L.need) * 100);
    const tile = (gm) => {
      const lk = locked(gm); const best = p.best[gm.id];
      return `<button class="ar-tile ${gm.g} ${lk ? 'lk' : ''}" data-act="${gm.act || 'ar-play'}" ${gm.v ? `data-v="${gm.v}"` : ''} data-id="${gm.id}">
        <span class="ar-tile-bg"></span>
        <span class="ar-tile-ic">${i3d(gm.ic)}</span>
        <span class="ar-tile-tx"><em>${esc(gm.tag)}</em><b>${esc(gm.t)}</b><small>${esc(gm.s)}</small>
        ${best ? `<i>${ic('trophy', 'il')} ${mr(Math.round(best))}</i>` : ''}</span>
        <span class="ar-tile-go">${lk ? ic('lock') : ic('play', '', true)}</span></button>`;
    };
    return `<div class="ar-screen">
    <header class="ar-head"><button class="ar-x" data-act="back" aria-label="मागे">${ic('back')}</button><h1>खेळा व शिका</h1><button class="ar-x" data-act="ar-sound" aria-label="आवाज चालू/बंद">${ic(soundOn() ? 'vol' : 'mute')}</button></header>
    <main class="ar-main">
      <section class="ar-player">
        <div class="ar-badge"><span>${mr(L.L)}</span><small>पद</small></div>
        <div class="grow"><b>${RANKS[Math.min(RANKS.length - 1, Math.floor((L.L - 1) / 2))]}</b>
          <div class="ar-xp"><i style="width:${pct}%"></i></div>
          <small>पुढील पदासाठी ${mr(L.need - L.cur)} XP • सर्व सरावाचे XP एकत्र</small></div>
        <div class="ar-streak"><span>${ic('flame', '', true)}</span><b>${mr(p.streak || 0)}</b><small>दिवस</small></div>
      </section>
      <p class="ar-why">मागील ८७ प्रश्नपत्रिकांच्या विश्लेषणावरून — ज्या घटकांवर सर्वाधिक प्रश्न येतात, तेच खेळांत.</p>
      <div class="ar-grid">${AR_GAMES.map(tile).join('')}</div>
      ${AR_GAMES.some(locked) ? `<section class="ar-lock"><b>${ic('lock', 'il')} सर्व खेळ प्रीमियममध्ये</b><p>"खरे की खोटे" व नकाशा अभ्यास मोफत. जोड्या, पद ओळखा व सर्व नकाशा खेळ प्रीमियम सदस्यांसाठी.</p><button class="ar-btn gold" data-act="premium-info">${ic('crown', 'il')} गुलाल प्रीमियम</button></section>` : ''}
      <section class="ar-coll"><b>पदांचा संग्रह</b><small>${mr(p.posts.length)}/${mr(POSTS.length)} पदे गोळा केली</small>
        <div class="ar-coll-row">${POSTS.map((x) => `<span class="${p.posts.includes(x.id) ? 'on' : ''}" title="${esc(x.n)}">${p.posts.includes(x.id) ? x.ic : '?'}</span>`).join('')}</div></section>
    </main></div>`;
  }

  // ================= खेळ १: खरे की खोटे =================
  const TF_SECS = 60;
  function tfStart() {
    G = { k: 'tf', deck: shuffle(TF.map((x, i) => i)), i: 0, score: 0, ok: 0, n: 0, combo: 0, bestCombo: 0, wrong: [], t0: 0, left: TF_SECS, over: false, raf: 0 };
    ctx.go('ar-tf'); requestAnimationFrame(tfMount);
  }
  const mult = (c) => (c >= 10 ? 4 : c >= 6 ? 3 : c >= 3 ? 2 : 1);
  function tfCard(i, cls = '') {
    const s = TF[G.deck[i % G.deck.length]];
    return `<div class="tf-card ${cls}"><span class="tf-q">विधान ${mr((i % G.deck.length) + 1)}</span><p>${esc(s[0])}</p><span class="tf-stamp t">खरे</span><span class="tf-stamp f">खोटे</span></div>`;
  }
  function tfView() {
    if (!G || G.k !== 'tf') return hubView();
    if (G.over) return resultView();
    return `<div class="ar-screen tf-screen">
      <header class="ar-head"><button class="ar-x" data-act="ar-quit" aria-label="बंद करा">✕</button>
        <div class="tf-score"><small>गुण</small><b id="tf-sc">${mr(G.score)}</b></div>
        <svg class="tf-ring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" class="bg"/><circle id="tf-ring" cx="22" cy="22" r="19" class="fg" pathLength="100"/><text id="tf-t" x="22" y="27">${mr(G.left)}</text></svg></header>
      <main class="ar-main tf-main">
        <div class="tf-combo" id="tf-combo"></div>
        <div class="tf-stack" id="tf-stack">${tfCard(G.i + 2, 'back2')}${tfCard(G.i + 1, 'back1')}${tfCard(G.i, 'top')}</div>
        <div class="tf-fix" id="tf-fix"></div>
        <div class="tf-btns"><button class="tf-b f" data-act="tf-ans" data-v="0"><span>✕</span>खोटे</button><button class="tf-b t" data-act="tf-ans" data-v="1"><span>✓</span>खरे</button></div>
        <p class="tf-hint">👈 खोटे • कार्ड सरकवा • खरे 👉</p>
      </main></div>`;
  }
  function tfMount() {
    if (!G || G.k !== 'tf') return;
    G.t0 = performance.now(); let lastSec = TF_SECS;
    const ring = $('#tf-ring'); const tt = $('#tf-t');
    const loop = (now) => {
      if (!G || G.k !== 'tf' || G.over) return;
      const left = Math.max(0, TF_SECS - (now - G.t0) / 1000); G.left = Math.ceil(left);
      if (ring) { ring.style.strokeDasharray = `${(left / TF_SECS) * 100} 100`; ring.classList.toggle('warn', left < 10); }
      if (tt && G.left !== lastSec) { tt.textContent = mr(G.left); lastSec = G.left; if (G.left <= 5 && G.left > 0) sfx.tick(); }
      if (left <= 0) return tfEnd();
      G.raf = requestAnimationFrame(loop);
    };
    G.raf = requestAnimationFrame(loop);
    bindSwipe();
  }
  function bindSwipe() {
    const card = $('#tf-stack .tf-card.top'); if (!card) return;
    let sx = 0, dx = 0, drag = false;
    card.addEventListener('pointerdown', (e) => { drag = true; sx = e.clientX; dx = 0; card.setPointerCapture(e.pointerId); card.style.transition = 'none'; });
    card.addEventListener('pointermove', (e) => {
      if (!drag) return; dx = e.clientX - sx;
      card.style.transform = `translateX(${dx}px) rotate(${dx / 14}deg)`;
      card.classList.toggle('lean-t', dx > 30); card.classList.toggle('lean-f', dx < -30);
    });
    const up = () => { if (!drag) return; drag = false; card.style.transition = ''; if (Math.abs(dx) > 80) tfAnswer(dx > 0 ? 1 : 0); else { card.style.transform = ''; card.classList.remove('lean-t', 'lean-f'); } };
    card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
  }
  function tfAnswer(v) {
    if (!G || G.over || G.lock) return;
    const s = TF[G.deck[G.i % G.deck.length]]; const ok = (s[1] === 1) === (v === 1);
    G.n++; G.lock = true;
    const card = $('#tf-stack .tf-card.top'); const main = $('.tf-main');
    if (card) { card.style.transition = 'transform .32s ease-in, opacity .32s'; card.style.transform = `translateX(${v ? 440 : -440}px) rotate(${v ? 24 : -24}deg)`; card.style.opacity = '0'; }
    if (ok) {
      G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo); G.ok++; const m = mult(G.combo); const pts = 10 * m; G.score += pts;
      floatText(main, `+${mr(pts)}`, 'ok'); if (m > 1 && G.combo === [3, 6, 10].find((x) => x === G.combo)) { sfx.combo(); floatText(main, `कॉम्बो ×${mr(m)}!`, 'combo'); } else sfx.ok(); buzz(12);
      $('#tf-fix').innerHTML = '';
    } else {
      G.combo = 0; G.wrong.push(s); sfx.bad(); buzz([30, 40, 30]);
      main?.classList.remove('shake'); void main?.offsetWidth; main?.classList.add('shake');
      $('#tf-fix').innerHTML = `<b>${s[1] ? '✓ हे खरे आहे' : '✕ हे खोटे आहे'}</b>${s[2] ? ` — ${esc(s[2])}` : ''}`;
    }
    $('#tf-sc').textContent = mr(G.score);
    const cb = $('#tf-combo'); cb.innerHTML = G.combo >= 3 ? `<span>🔥 ${mr(G.combo)} सलग • ×${mr(mult(G.combo))}</span>` : '';
    setTimeout(() => {
      if (!G || G.over) return;
      G.i++; G.lock = false;
      if (G.i >= G.deck.length) return tfEnd();
      const st = $('#tf-stack'); if (!st) return;
      st.innerHTML = `${tfCard(G.i + 2, 'back2 enter')}${tfCard(G.i + 1, 'back1')}${tfCard(G.i, 'top')}`;
      bindSwipe();
    }, ok ? 300 : 650);
  }
  function tfEnd() {
    if (!G || G.over) return; cancelAnimationFrame(G.raf); G.over = true;
    const acc = G.n ? G.ok / G.n : 0;
    G.res = { title: '⚡ खरे की खोटे', score: G.score, stats: [[`${mr(G.ok)}/${mr(G.n)}`, 'बरोबर'], [`${mr(Math.round(acc * 100))}%`, 'अचूकता'], [`🔥${mr(G.bestCombo)}`, 'सलग']],
      stars: G.score >= 250 ? 3 : G.score >= 140 ? 2 : G.score >= 60 ? 1 : 0,
      learn: G.wrong.map((s) => [s[0], `${s[1] ? '✓ खरे' : '✕ खोटे'}${s[2] ? ' — ' + s[2] : ''}`]), again: 'tf' };
    finishGame('tf');
  }

  // ================= खेळ २: जोड्या जुळवा =================
  const PER = 5, ROUNDS = 3;
  function pairsStart() {
    const sets = pairSet === 'mix' ? PAIRS : PAIRS.filter((s) => s.id === pairSet);
    const rounds = [];
    for (let r = 0; r < ROUNDS; r++) {
      const set = pairSet === 'mix' ? sets[(Math.floor(Math.random() * sets.length) + r) % sets.length] : sets[0];
      const used = new Set(rounds.filter((x) => x.set === set).flatMap((x) => x.items.map((i) => i[0])));
      let pool = shuffle(set.p.filter((p) => !used.has(p[0])));
      if (pool.length < PER) pool = shuffle(set.p);
      const items = []; const rights = new Set();
      for (const p of pool) { if (rights.has(p[1])) continue; items.push(p); rights.add(p[1]); if (items.length === PER) break; }
      rounds.push({ set, items });
    }
    G = { k: 'pairs', rounds, r: 0, score: 0, miss: 0, sel: null, done: 0, t0: Date.now(), rt0: Date.now(), over: false, wrong: [], intro: true };
    ctx.go('ar-pairs'); setTimeout(() => { if (G?.k === 'pairs') { G.intro = false; ctx.render(); } }, 1100);
  }
  function pairsView() {
    if (!G || G.k !== 'pairs') return hubView();
    if (G.over) return resultView();
    const R = G.rounds[G.r];
    if (G.intro) return `<div class="ar-screen pr-screen"><main class="ar-main pr-intro"><span>${R.set.ic}</span><small>फेरी ${mr(G.r + 1)} / ${mr(ROUNDS)}</small><b>${esc(R.set.t)}</b></main></div>`;
    if (!R.L) { R.L = shuffle(R.items.map((p, i) => i)); R.R = shuffle(R.items.map((p, i) => i)); R.m = new Set(); }
    return `<div class="ar-screen pr-screen">
      <header class="ar-head"><button class="ar-x" data-act="ar-quit" aria-label="बंद करा">✕</button>
        <div class="pr-top"><small>फेरी ${mr(G.r + 1)}/${mr(ROUNDS)} • ${esc(R.set.t)}</small><div class="pr-dots">${R.items.map((_, i) => `<i class="${i < R.m.size ? 'on' : ''}"></i>`).join('')}</div></div>
        <div class="tf-score"><small>गुण</small><b id="pr-sc">${mr(G.score)}</b></div></header>
      <main class="ar-main pr-main">
        <div class="pr-cols"><div class="pr-hd">${esc(R.set.l)}</div><div class="pr-hd">${esc(R.set.r)}</div></div>
        <div class="pr-cols" id="pr-board">
          <div class="pr-col">${R.L.map((i) => `<button class="pr-t l ${R.m.has(i) ? 'gone' : ''}" data-act="pr-tap" data-s="l" data-i="${i}">${esc(R.items[i][0])}</button>`).join('')}</div>
          <div class="pr-col">${R.R.map((i) => `<button class="pr-t r ${R.m.has(i) ? 'gone' : ''}" data-act="pr-tap" data-s="r" data-i="${i}">${esc(R.items[i][1])}</button>`).join('')}</div>
        </div>
        <p class="tf-hint">डावीकडील एक व उजवीकडील त्याची जोडी टॅप करा • चूक = −५</p>
      </main></div>`;
  }
  function pairTap(el) {
    if (!G || G.k !== 'pairs' || G.lock) return;
    const R = G.rounds[G.r]; const side = el.dataset.s; const i = +el.dataset.i;
    if (R.m.has(i)) return;
    if (!G.sel || G.sel.s === side) {
      document.querySelectorAll(`.pr-t.${side}.sel`).forEach((x) => x.classList.remove('sel'));
      if (G.sel?.s === side && G.sel.i === i) { G.sel = null; return; }
      el.classList.add('sel'); G.sel = { s: side, i, el }; sfx.tap(); return;
    }
    const a = G.sel; G.sel = null; const other = a.el;
    const main = $('.pr-main');
    if (a.i === i) {
      R.m.add(i); G.score += 20; sfx.ok(); buzz(12);
      [el, other].forEach((x) => { x.classList.remove('sel'); x.classList.add('hit'); });
      floatText(main, '+२०', 'ok');
      setTimeout(() => [el, other].forEach((x) => x.classList.add('gone')), 380);
      $('#pr-sc').textContent = mr(G.score);
      document.querySelectorAll('.pr-dots i').forEach((d, k) => d.classList.toggle('on', k < R.m.size));
      if (R.m.size === R.items.length) {
        const secs = (Date.now() - G.rt0) / 1000; const bonus = Math.max(0, Math.round(40 - secs));
        G.score += bonus; G.lock = true; sfx.combo();
        setTimeout(() => { floatText(main, `वेळ बोनस +${mr(bonus)}`, 'combo'); $('#pr-sc').textContent = mr(G.score); }, 300);
        setTimeout(() => {
          G.lock = false; G.r++;
          if (G.r >= ROUNDS) return pairsEnd();
          G.intro = true; G.rt0 = Date.now(); ctx.render();
          setTimeout(() => { if (G?.k === 'pairs') { G.intro = false; G.rt0 = Date.now(); ctx.render(); } }, 1000);
        }, 1100);
      }
    } else {
      G.miss++; G.score = Math.max(0, G.score - 5); sfx.bad(); buzz([30, 40, 30]);
      const lIdx = a.s === 'l' ? a.i : i; G.wrong.push(R.items[lIdx]);
      [el, other].forEach((x) => { x.classList.remove('sel'); x.classList.add('miss'); setTimeout(() => x.classList.remove('miss'), 450); });
      floatText(main, '−५', 'bad'); $('#pr-sc').textContent = mr(G.score);
    }
  }
  function pairsEnd() {
    G.over = true; const secs = Math.round((Date.now() - G.t0) / 1000);
    const uniq = [...new Map(G.wrong.map((w) => [w[0], w])).values()];
    G.res = { title: '🧩 जोड्या जुळवा', score: G.score, stats: [[mr(G.miss), 'चुका'], [`${mr(Math.floor(secs / 60))}:${mr(String(secs % 60).padStart(2, '0'))}`, 'वेळ'], [`${mr(ROUNDS * PER)}`, 'जोड्या']],
      stars: G.miss === 0 && G.score >= 380 ? 3 : G.miss <= 3 ? 2 : G.miss <= 7 ? 1 : 0, learn: uniq.map((w) => [w[0], w[1]]), again: 'pairs' };
    finishGame('pairs');
  }

  // ================= खेळ ३: पद ओळखा =================
  const PQ_N = 15, PQ_SECS = 12;
  function postsStart() {
    const qs = [];
    const bag = shuffle(POSTS.flatMap((p) => POST_Q.filter((t) => p[t.k]).map((t) => ({ p, t }))));
    const seen = new Set();
    for (const x of bag) { const key = x.p.id + x.t.k; if (seen.has(key)) continue; if (qs.filter((y) => y.p.id === x.p.id).length >= 2) continue; seen.add(key); qs.push(x); if (qs.length === PQ_N) break; }
    for (const q of qs) {
      const right = q.p[q.t.k];
      const pool = shuffle([...new Set(POSTS.map((p) => p[q.t.k]).filter((v) => v && v !== right))]).slice(0, 3);
      q.opts = shuffle([right, ...pool]); q.right = right;
    }
    G = { k: 'posts', qs, i: 0, lives: 3, score: 0, ok: 0, streak: 0, best: 0, ans: null, over: false, got: new Set(), wrong: [] };
    ctx.go('ar-posts'); requestAnimationFrame(postTimer);
  }
  function postsView() {
    if (!G || G.k !== 'posts') return hubView();
    if (G.over) return resultView();
    const q = G.qs[G.i]; const a = G.ans;
    return `<div class="ar-screen ps-screen">
      <header class="ar-head"><button class="ar-x" data-act="ar-quit" aria-label="बंद करा">✕</button>
        <div class="ps-lives">${[0, 1, 2].map((k) => `<span class="${k < G.lives ? 'on' : ''}">❤</span>`).join('')}</div>
        <div class="tf-score"><small>गुण</small><b>${mr(G.score)}</b></div></header>
      <main class="ar-main ps-main">
        <div class="ps-prog"><span>${mr(G.i + 1)}/${mr(G.qs.length)}</span>${G.streak >= 2 ? `<em>🔥 ${mr(G.streak)}</em>` : ''}</div>
        <div class="ps-timer"><i id="ps-bar" class="${a ? 'stop' : ''}"></i></div>
        <section class="ps-card ${a ? (a.ok ? 'win' : 'lose') : 'in'}">
          <div class="ps-medal"><span>${q.p.ic}</span></div>
          <b class="ps-name">${esc(q.p.n)}</b>
          <p class="ps-q">${esc(q.t.q(q.p))}</p>
        </section>
        <div class="ps-opts">${q.opts.map((o, k) => {
          let c = ''; if (a) { if (o === q.right) c = 'ok'; else if (o === a.pick) c = 'bad'; }
          return `<button class="ps-o ${c}" data-act="ps-ans" data-k="${k}" ${a ? 'disabled' : ''}><i>${'अबकड'[k]}</i>${esc(q.t.f(o))}</button>`;
        }).join('')}</div>
        ${a ? `<div class="ps-info ${a.ok ? 'ok' : 'bad'}"><b>${a.ok ? (a.fast ? '⚡ झकास! वेगवान उत्तर' : '✅ बरोबर!') : a.pick == null ? '⏰ वेळ संपली' : '❌ चूक'}</b><small>${esc(q.p.n)}${q.p.x.includes('कलम ' + q.p.a) ? '' : ` — कलम ${esc(q.p.a)}`} • ${esc(q.p.x)}</small></div>
          <button class="ar-btn" data-act="ps-next">${G.lives <= 0 || G.i + 1 >= G.qs.length ? 'निकाल पाहा' : 'पुढे ›'}</button>` : ''}
      </main></div>`;
  }
  function postTimer() {
    if (!G || G.k !== 'posts' || G.ans || G.over) return;
    const bar = $('#ps-bar'); if (!bar) return;
    G.qt0 = performance.now();
    const loop = (now) => {
      if (!G || G.k !== 'posts' || G.ans || G.over) return;
      const left = Math.max(0, 1 - (now - G.qt0) / (PQ_SECS * 1000));
      const b = $('#ps-bar'); if (b) { b.style.transform = `scaleX(${left})`; b.classList.toggle('warn', left < 0.3); }
      if (left <= 0) return postAnswer(null);
      G.raf = requestAnimationFrame(loop);
    };
    G.raf = requestAnimationFrame(loop);
  }
  function postAnswer(k) {
    if (!G || G.ans) return; cancelAnimationFrame(G.raf);
    const q = G.qs[G.i]; const pick = k == null ? null : q.opts[k]; const ok = pick === q.right;
    const fast = ok && performance.now() - G.qt0 < 4000;
    if (ok) { G.ok++; G.streak++; G.best = Math.max(G.best, G.streak); G.score += 10 + (fast ? 5 : 0) + Math.min(10, G.streak * 2); G.got.add(q.p.id); sfx.ok(); buzz(12); }
    else { G.lives--; G.streak = 0; G.wrong.push(q); sfx.bad(); buzz([40, 50, 40]); }
    G.ans = { ok, pick, fast }; ctx.render();
    if (!ok) { const m = $('.ps-main'); m?.classList.add('shake'); }
  }
  function postsEnd() {
    G.over = true; cancelAnimationFrame(G.raf);
    const p = prog(); const before = new Set(p.posts); const add = [...G.got].filter((x) => !before.has(x));
    p.posts = [...new Set([...p.posts, ...G.got])]; LS.set('sarav-arcade', p);
    G.res = { title: '🏛️ पद ओळखा', score: G.score, stats: [[`${mr(G.ok)}/${mr(G.i + 1)}`, 'बरोबर'], [`🔥${mr(G.best)}`, 'सलग'], [`${'❤'.repeat(Math.max(0, G.lives)) || '—'}`, 'उरलेले जीव']],
      stars: G.ok >= 13 ? 3 : G.ok >= 9 ? 2 : G.ok >= 5 ? 1 : 0,
      learn: G.wrong.map((q) => [q.t.q(q.p), `${q.t.f(q.right)} — ${q.p.x}`]),
      extra: add.length ? `<section class="ar-unlock"><b>🎉 नवीन पदे संग्रहात!</b><div>${add.map((id) => { const x = POSTS.find((y) => y.id === id); return `<span><i>${x.ic}</i>${esc(x.n)}</span>`; }).join('')}</div></section>` : '', again: 'posts' };
    finishGame('posts');
  }

  // ---------- निकाल ----------
  function finishGame(id) {
    const { prev } = addXP(id, G.res.score); G.res.prev = prev; G.res.gain = xpOf(G.res.score); const [x0, x1] = ctx.addXp(G.res.gain); G.res.up = ctx.level(x1).L > ctx.level(x0).L ? ctx.level(x1).L : 0;
    ctx.render();
    setTimeout(() => { const h = $('.ar-res'); if (h && (G.res.stars >= 2 || G.res.score > prev)) { confetti(h); sfx.win(); } else sfx.tap(); }, 200);
  }
  function resultView() {
    const r = G.res; const L = ctx.level();
    return `<div class="ar-screen">
      <header class="ar-head"><button class="ar-x" data-act="ar-hub" aria-label="मागे">‹</button><h1>${esc(r.title)}</h1><span class="ar-x ghost"></span></header>
      <main class="ar-main">
        <section class="ar-res">
          <div class="ar-stars">${[1, 2, 3].map((i) => `<span class="${i <= r.stars ? 'on' : ''}" style="animation-delay:${i * 0.18}s">★</span>`).join('')}</div>
          <b class="ar-big">${mr(r.score)}</b><small>गुण • ⚡ +${mr(r.gain)} XP</small>
          ${r.score > r.prev ? '<em class="ar-rec">🏆 नवा विक्रम!</em>' : r.prev ? `<em class="ar-pb">सर्वोत्तम: ${mr(Math.round(r.prev))}</em>` : ''}
          <div class="ar-stats">${r.stats.map(([v, l]) => `<span><b>${v}</b>${l}</span>`).join('')}</div>
          <div class="ar-lvl">${r.up ? `🎉 नवीन पद ${mr(r.up)} मिळाले!` : `पद ${mr(L.L)} • पुढील पदासाठी ${mr(L.need - L.cur)} XP`}</div>
        </section>
        ${r.extra || ''}
        ${r.learn.length ? `<section class="ar-learn"><b>📌 हे लक्षात ठेवा</b>${r.learn.slice(0, 12).map(([a, b]) => `<div><p>${esc(a)}</p><small>${esc(b)}</small></div>`).join('')}</section>` : '<section class="ar-learn"><b>🎯 एकही चूक नाही — उत्तम!</b></section>'}
        <div class="ar-resbtn"><button class="ar-btn" data-act="ar-again" data-id="${r.again}">🔄 पुन्हा खेळा</button><button class="ar-btn ghost" data-act="ar-hub">इतर खेळ</button></div>
      </main></div>`;
  }

  function pairsPickView() {
    return `<div class="ar-screen">
      <header class="ar-head"><button class="ar-x" data-act="ar-hub" aria-label="मागे">‹</button><h1>🧩 जोड्या जुळवा</h1><span class="ar-x ghost"></span></header>
      <main class="ar-main">
        <p class="ar-why">संच निवडा — प्रत्येक खेळात ${mr(ROUNDS)} फेऱ्या, प्रत्येकी ${mr(PER)} जोड्या. जलद पूर्ण केल्यास वेळ बोनस.</p>
        <button class="ar-set mix" data-act="pr-set" data-id="mix"><span>🎲</span><b>मिश्र संच</b><small>सर्व विषयांतून</small></button>
        <div class="ar-sets">${PAIRS.map((s) => `<button class="ar-set" data-act="pr-set" data-id="${s.id}"><span>${s.ic}</span><b>${esc(s.t)}</b><small>${mr(s.p.length)} जोड्या</small></button>`).join('')}</div>
      </main></div>`;
  }

  const stop = () => { if (G?.raf) cancelAnimationFrame(G.raf); };
  async function click(act, el) {
    switch (act) {
      case 'ar-open': ctx.go('ar-hub'); return true;
      case 'ar-hub': stop(); G = null; ctx.go('ar-hub'); return true;
      case 'ar-sound': LS.set('sarav-sound', !soundOn()); ctx.render(); if (soundOn()) sfx.ok(); return true;
      case 'ar-play': case 'ar-again': {
        const gm = AR_GAMES.find((x) => x.id === el.dataset.id);
        if (locked(gm)) { ctx.toast('🔒 हा खेळ प्रीमियम सदस्यांसाठी आहे'); return true; }
        stop();
        if (gm.id === 'tf') tfStart(); else if (gm.id === 'pairs') { if (act === 'ar-again') pairsStart(); else { G = null; ctx.go('ar-pairs-pick'); } } else if (gm.id === 'posts') postsStart();
        return true;
      }
      case 'ar-quit':
        if (G && !G.over) { const wasTf = G.k === 'tf'; const t = wasTf ? performance.now() : 0; if (!(await ctx.confirmBox('खेळ अर्धवट सोडायचा?', 'हो, सोडा', 'नाही'))) { if (wasTf && G) G.t0 += performance.now() - t; return true; } }
        stop(); G = null; ctx.go('ar-hub'); return true;
      case 'tf-ans': tfAnswer(+el.dataset.v); return true;
      case 'pr-set': pairSet = el.dataset.id; pairsStart(); return true;
      case 'pr-tap': pairTap(el); return true;
      case 'ps-ans': postAnswer(+el.dataset.k); return true;
      case 'ps-next':
        if (G.lives <= 0 || G.i + 1 >= G.qs.length) { postsEnd(); return true; }
        G.i++; G.ans = null; ctx.render(); requestAnimationFrame(postTimer); return true;
    }
    return false;
  }
  function backTarget(v) { if (v === 'ar-hub') return 'home'; if (v === 'ar-pairs-pick') return 'ar-hub'; return null; }
  const inGame = (v) => ['ar-tf', 'ar-pairs', 'ar-posts'].includes(v);
  const levelTag = () => `पद ${mr(ctx.level().L)}`;
  return { homeCard, levelTag, hubView, tfView, pairsView, postsView, pairsPickView, click, backTarget, inGame };
}
