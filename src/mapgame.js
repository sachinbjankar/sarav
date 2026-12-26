// नकाशा खेळ — भारत व महाराष्ट्राचे नकाशे, नद्या, ठिकाणे (प्रीमियम विभाग)
import { ic } from './icons.js';
// नकाशा माहिती: public/naksha.json (राज्य/जिल्हा सीमा — भारतीय स्रोत, अधिकृत भारत सीमा; नद्या — Natural Earth)
const MR = '०१२३४५६७८९';
const mr = (n) => String(n).replace(/\d/g, (d) => MR[d]);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export const MG_MODES = [
  { id: 'in-find', ic: '🇮🇳', t: 'भारत — राज्य शोधा', s: 'नाव दिसेल — नकाशावर ते राज्य टॅप करा', map: 'india', kind: 'find', free: true },
  { id: 'mh-find', ic: '🟧', t: 'महाराष्ट्र — जिल्हा शोधा', s: '३५ जिल्हे — नाव दिसेल, जिल्हा टॅप करा', map: 'mh', kind: 'find' },
  { id: 'mh-pin', ic: '📍', t: 'ठिकाण शोधा', s: 'शिखरे, घाट, धरणे, किल्ले, लेणी — अचूक जागी टॅप करा', map: 'mh', kind: 'pin', hot: true },
  { id: 'in-riv', ic: '🌊', t: 'नदी ओळखा — भारत', s: 'नदीचा प्रवाह उगमापासून मुखापर्यंत — नाव ओळखा', map: 'india', kind: 'river', hot: true },
  { id: 'mh-riv', ic: '💧', t: 'नदी ओळखा — महाराष्ट्र', s: 'गोदावरी, कृष्णा, भीमा, तापी, वैनगंगा...', map: 'mh', kind: 'river' },
  { id: 'mh-id', ic: '🔎', t: 'हा जिल्हा कोणता?', s: 'रंगवलेला जिल्हा ओळखा — ४ पर्याय', map: 'mh', kind: 'ident' },
  { id: 'in-id', ic: '🧭', t: 'हे राज्य कोणते?', s: 'रंगवलेले राज्य ओळखा — ४ पर्याय', map: 'india', kind: 'ident' },
  { id: 'mh-nb', ic: '🤝', t: 'शेजारी जिल्हा', s: 'कोणता जिल्हा सीमेला लागून आहे?', map: 'mh', kind: 'nb' },
  { id: 'mh-border', ic: '🧱', t: 'सीमेवरील राज्ये', s: '२० सीमावर्ती जिल्हे — कोणत्या राज्याला लागून?', map: 'mh', kind: 'border' },
  { id: 'in-nb', ic: '🗺️', t: 'शेजारी राज्य', s: 'कोणते राज्य सीमेला लागून आहे?', map: 'india', kind: 'nb' },
];
const ROUND = 10;

export function createMapGame(ctx) {
  let D = null; let loading = null;
  let g = null; // चालू खेळ
  let study = { map: 'mh', layer: 'riv', sel: null };
  const best = () => { try { return JSON.parse(localStorage.getItem('sarav-naksha') || '{}'); } catch { return {}; } };
  const saveBest = (id, sc) => { const b = best(); const prev = b[id] || { b: 0, n: 0 }; b[id] = { b: Math.max(prev.b, sc), n: prev.n + 1 }; try { localStorage.setItem('sarav-naksha', JSON.stringify(b)); } catch {} return prev.b; };
  async function load() {
    if (D) return D;
    loading = loading || fetch('naksha.json').then((r) => r.json()).then((d) => { D = d; return d; });
    return loading;
  }
  const locked = (m) => !m.free && !ctx.premiumOk();

  // ---------- प्रश्न तयार करणे ----------
  function build(m) {
    const M = D[m.map]; const regs = M.regions; const byId = Object.fromEntries(regs.map((r) => [r.id, r]));
    const qs = [];
    if (m.kind === 'find' || m.kind === 'ident') {
      for (const r of shuffle(regs).slice(0, ROUND)) {
        const q = { t: r.id };
        if (m.kind === 'ident') {
          const near = shuffle((M.nb[r.id] || []).filter((x) => byId[x])).slice(0, 2);
          const rest = shuffle(regs.map((x) => x.id).filter((x) => x !== r.id && !near.includes(x))).slice(0, 3 - near.length);
          q.opts = shuffle([r.id, ...near, ...rest]).map((id) => ({ id, n: byId[id].n }));
        }
        qs.push(q);
      }
    } else if (m.kind === 'river') {
      const rv = M.rivers.filter((x) => x.d.length > 40);
      for (const r of shuffle(rv).slice(0, ROUND)) {
        const others = shuffle(rv.filter((x) => x.id !== r.id)).slice(0, 3);
        const pool = others.length < 3 ? [...others, ...shuffle(D.india.rivers.filter((x) => x.id !== r.id && !others.some((o) => o.id === x.id))).slice(0, 3 - others.length)] : others;
        qs.push({ t: r.id, opts: shuffle([r, ...pool]).map((x) => ({ id: x.id, n: x.n })) });
      }
    } else if (m.kind === 'pin') {
      const cats = {}; for (const p of M.places) (cats[p.c] = cats[p.c] || []).push(p);
      const sel = shuffle(Object.values(cats).flatMap((a) => shuffle(a).slice(0, 2))).slice(0, ROUND);
      for (const p of sel) qs.push({ p });
    } else if (m.kind === 'nb') {
      const cand = shuffle(regs.filter((r) => (M.nb[r.id] || []).filter((x) => byId[x]).length >= 1 && !(m.map === 'india' && ['Lakshadweep', 'Andaman and Nicobar Islands'].includes(r.id))));
      for (const r of cand.slice(0, ROUND)) {
        const nbs = (M.nb[r.id] || []).filter((x) => byId[x]); const yes = pick(nbs);
        const two = new Set(nbs.flatMap((x) => M.nb[x] || []));
        let no = shuffle([...two].filter((x) => x !== r.id && !nbs.includes(x) && byId[x]));
        if (no.length < 3) no = [...no, ...shuffle(regs.map((x) => x.id).filter((x) => x !== r.id && !nbs.includes(x) && !no.includes(x)))];
        qs.push({ t: r.id, a: yes, all: nbs, opts: shuffle([yes, ...no.slice(0, 3)]).map((id) => ({ id, n: byId[id].n })) });
      }
    } else if (m.kind === 'border') {
      const SN = D.sn; const ALL = ['Gujarat', 'Madhya Pradesh', 'Chhattisgarh', 'Telangana', 'Karnataka', 'Goa', 'Dadra and Nagar Haveli and Daman and Diu'];
      for (const id of shuffle(Object.keys(M.border)).slice(0, ROUND)) {
        const sts = M.border[id]; const yes = pick(sts);
        const no = shuffle(ALL.filter((x) => !sts.includes(x))).slice(0, 3);
        qs.push({ t: id, a: yes, all: sts, opts: shuffle([yes, ...no]).map((s) => ({ id: s, n: SN[s] })) });
      }
    }
    return qs;
  }

  function start(id) {
    const m = MG_MODES.find((x) => x.id === id);
    g = { m, qs: build(m), i: 0, score: 0, ok: 0, done: null, miss: [], t0: Date.now(), tq: Date.now(), streak: 0, bestStreak: 0 };
    ctx.go('mg-play');
  }

  function finishQ(correct, pts, info) {
    g.done = { correct, pts, ...info };
    g.score += pts; if (correct) { g.ok++; g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak); } else g.streak = 0;
    if (!correct) g.miss.push(info.label);
    try { navigator.vibrate?.(correct ? 15 : [30, 40, 30]); } catch {}
    ctx.render();
  }
  const speedPts = () => Math.max(0, 5 - Math.floor((Date.now() - g.tq) / 2000));

  // ---------- नकाशा SVG ----------
  function svgMap(mapId, opt = {}) {
    const M = D[mapId]; const pad = 10;
    const cls = opt.cls || {}; const showRiv = opt.rivers; const riverHl = opt.riverHl;
    const regs = M.regions.map((r) => `<path class="mg-r ${cls[r.id] || ''}" data-rid="${esc(r.id)}" d="${r.d}"/>`).join('');
    const dots = !opt.dots ? '' : M.regions.filter((r) => r.s).map((r) => `<circle class="mg-dot ${cls[r.id] || ''}" data-rid="${esc(r.id)}" cx="${r.c[0]}" cy="${r.c[1]}" r="${mapId === 'india' ? 15 : 13}"/>`).join('');
    let riv = '';
    if (showRiv) riv = M.rivers.map((r) => `<path class="mg-rv ${riverHl === r.id ? 'on' : ''} ${opt.rivDim ? 'dim' : ''}" data-rv="${esc(r.id)}" d="${r.d}"/>${opt.rivHit ? `<path class="mg-rvhit" data-rv="${esc(r.id)}" d="${r.d}"/>` : ''}`).join('');
    if (riverHl) { const r = M.rivers.find((x) => x.id === riverHl); if (r) riv += `<path class="mg-flow" pathLength="1" d="${r.d}"/>`; }
    const labels = (opt.labels || []).map(([x, y, t, c]) => `<text class="mg-lbl ${c || ''}" x="${x}" y="${y}">${esc(t)}</text>`).join('');
    const pins = (opt.pins || []).map((p) => p.svg).join('');
    return `<svg class="mg-map ${opt.tap ? 'tap' : ''}" data-map="${mapId}" viewBox="${-pad} ${-pad} ${M.w + pad * 2} ${M.h + pad * 2}" xmlns="http://www.w3.org/2000/svg">${regs}${riv}${dots}${pins}${labels}</svg>`;
  }
  const labelAt = (mapId, id, cl) => { const r = D[mapId].regions.find((x) => x.id === id); return r ? [r.c[0], r.c[1] - 6, r.n, cl] : null; };

  // ---------- दृश्ये ----------
  function homeCard() {
    return `<button class="mock-strip mg-strip" data-act="mg-open"><span class="ex-ico">🗺️</span><span class="grow"><b>नकाशा खेळ <em class="tr-pill mg-new">नवीन</em></b><small>भारत व महाराष्ट्र नकाशा • नद्यांचा प्रवाह • शिखरे, घाट, धरणे शोधा</small></span><span class="arrow">›</span></button>`;
  }

  function hubView() {
    const b = best();
    const anyLocked = MG_MODES.some(locked);
    const card = (m) => {
      const lk = locked(m); const bs = b[m.id];
      return `<button class="mg-mode ${lk ? 'lk' : ''}" data-act="mg-mode" data-id="${m.id}">
        <span class="mg-mi">${m.ic}</span>
        <span class="grow"><b>${esc(m.t)} ${m.hot ? '<em class="mg-hot">🔥</em>' : ''}</b><small>${esc(m.s)}</small>
        ${bs ? `<i class="mg-best">सर्वोत्तम ${mr(bs.b)} • ${mr(bs.n)} वेळा खेळले</i>` : ''}</span>
        <span class="mg-go">${lk ? ic('lock') : ic('play', '', true)}</span></button>`;
    };
    return `<header class="top slim"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><h1>नकाशा खेळ</h1></header>
    <main class="wrap mg-wrap">
      <section class="mg-hero">
        <div><span class="tr-pill">★ प्रीमियम</span><b>नकाशा पक्का, भूगोल पक्का</b>
        <p>MPSC भूगोलात जिल्हे, नद्या, घाट, धरणे व सीमांवर प्रश्न हमखास. खेळता खेळता नकाशा डोक्यात बसवा.</p></div>
        <svg class="mg-hero-ic" viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" fill="#fff2" /><path d="M18 40c6-4 8-14 14-16s10 4 12 0" stroke="#7CC0FF" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="40" cy="20" r="5" fill="#F5A623"/><path d="M40 27l-4-6h8z" fill="#F5A623"/></svg>
      </section>
      <button class="mg-study" data-act="mg-study"><span>📖</span><span class="grow"><b>अभ्यास नकाशा</b><small>कोणताही जिल्हा, नदी किंवा ठिकाण टॅप करा — नाव, शेजारी व माहिती पाहा</small></span><span class="mg-go">›</span></button>
      <h3 class="tr-sec">खेळ निवडा <small>प्रत्येक खेळ — ${mr(ROUND)} प्रश्न</small></h3>
      ${MG_MODES.map(card).join('')}
      ${anyLocked ? `<section class="pp-lock"><b>🔒 सर्व ${mr(MG_MODES.length)} नकाशा खेळ प्रीमियममध्ये</b><p>"भारत — राज्य शोधा" खेळ व अभ्यास नकाशा मोफत. उरलेले खेळ प्रीमियम सदस्यांसाठी.</p><button class="btn" data-act="premium-info">गुलाल प्रीमियम पाहा</button></section>` : ''}
      <p class="pp-note">नकाशा: भारताची अधिकृत सीमा दाखवणारा भारतीय मुक्त स्रोत (राज्य/जिल्हा सीमा); मोठ्या नद्या — Natural Earth. नकाशा अभ्यासासाठी आहे; सीमा व प्रवाह साधारण (सरलीकृत) आहेत.</p>
    </main>`;
  }

  function playView() {
    if (!g) return hubView();
    if (g.i >= g.qs.length) return resultView();
    const m = g.m; const q = g.qs[g.i]; const M = D[m.map]; const d = g.done;
    const prog = `<div class="mg-top"><span>${mr(g.i + 1)}/${mr(g.qs.length)}</span><div class="mg-bar"><i style="width:${(g.i / g.qs.length) * 100}%"></i></div><b>⭐ ${mr(g.score)}</b>${g.streak >= 3 ? `<em class="mg-streak">🔥${mr(g.streak)}</em>` : ''}</div>`;
    let prompt = ''; let map = ''; let opts = ''; let fb = '';
    const name = (id) => M.regions.find((r) => r.id === id)?.n || id;
    if (m.kind === 'find') {
      prompt = `<p class="mg-ask">शोधा: <b>${esc(name(q.t))}</b></p>`;
      const cls = {}; const labels = [];
      if (d) { cls[q.t] = 'ok'; if (!d.correct) cls[d.tap] = 'bad'; labels.push(labelAt(m.map, q.t, 'ok')); if (!d.correct) labels.push(labelAt(m.map, d.tap, 'bad')); }
      map = svgMap(m.map, { cls, labels: labels.filter(Boolean), tap: !d, dots: true });
      if (d) fb = d.correct ? `✅ बरोबर! +${mr(d.pts)}` : `❌ तुम्ही टॅप केले: ${esc(name(d.tap))}. हिरवे = ${esc(name(q.t))}`;
    } else if (m.kind === 'ident' || m.kind === 'nb' || m.kind === 'border') {
      const cls = { [q.t]: 'hl' }; const labels = [];
      if (m.kind === 'ident') prompt = `<p class="mg-ask">रंगवलेले ${m.map === 'mh' ? 'जिल्हा' : 'राज्य'} कोणते?</p>`;
      if (m.kind === 'nb') prompt = `<p class="mg-ask"><b>${esc(name(q.t))}</b> च्या सीमेला लागून असलेले ${m.map === 'mh' ? 'जिल्हा' : 'राज्य'} कोणते?</p>`;
      if (m.kind === 'border') prompt = `<p class="mg-ask"><b>${esc(name(q.t))}</b> जिल्हा कोणत्या राज्याच्या सीमेला लागून आहे?</p>`;
      if (d) {
        if (m.kind === 'nb') { for (const x of q.all) cls[x] = 'ok'; labels.push(labelAt(m.map, q.t, 'hl')); for (const x of q.all) labels.push(labelAt(m.map, x, 'sm')); }
        else labels.push(labelAt(m.map, q.t, 'hl'));
      } else if (m.kind !== 'ident') labels.push(labelAt(m.map, q.t, 'hl'));
      map = svgMap(m.map, { cls, labels: labels.filter(Boolean) });
      const ans = m.kind === 'ident' ? q.t : q.a;
      opts = `<div class="mg-opts">${q.opts.map((o) => {
        let c = ''; if (d) { if (m.kind === 'nb' ? q.all.includes(o.id) : m.kind === 'border' ? q.all.includes(o.id) : o.id === ans) c = 'ok'; else if (o.id === d.pick) c = 'bad'; }
        return `<button class="mg-opt ${c}" data-act="mg-ans" data-id="${esc(o.id)}" ${d ? 'disabled' : ''}>${esc(o.n)}</button>`;
      }).join('')}</div>`;
      if (d) fb = d.correct ? `✅ बरोबर! +${mr(d.pts)}` : `❌ बरोबर उत्तर: ${esc(d.label)}`;
      if (d && m.kind === 'nb') fb += `<small>${esc(name(q.t))} चे सर्व शेजारी: ${q.all.map((x) => esc(name(x))).join(', ')}</small>`;
      if (d && m.kind === 'border') fb += `<small>${esc(name(q.t))} — ${q.all.map((s) => esc(D.sn[s])).join(' व ')} च्या सीमेला लागून</small>`;
    } else if (m.kind === 'river') {
      prompt = `<p class="mg-ask">🌊 ही नदी कोणती? <small>उगमापासून मुखाकडे प्रवाह</small></p>`;
      map = svgMap(m.map, { rivers: true, riverHl: q.t, rivDim: true, key: g.i });
      opts = `<div class="mg-opts">${q.opts.map((o) => { let c = ''; if (d) { if (o.id === q.t) c = 'ok'; else if (o.id === d.pick) c = 'bad'; } return `<button class="mg-opt ${c}" data-act="mg-ans" data-id="${esc(o.id)}" ${d ? 'disabled' : ''}>${esc(o.n)}</button>`; }).join('')}</div>`;
      if (d) { const r = M.rivers.find((x) => x.id === q.t) || D.india.rivers.find((x) => x.id === q.t); fb = `${d.correct ? `✅ बरोबर! +${mr(d.pts)}` : `❌ ही ${esc(r.n)} आहे`}<small>${esc(r.f)}</small>`; }
    } else if (m.kind === 'pin') {
      const p = q.p;
      prompt = `<p class="mg-ask"><em class="mg-cat">${esc(p.c)}</em> कुठे आहे: <b>${esc(p.n)}</b>?</p>`;
      const pins = [];
      if (d) {
        pins.push({ svg: `<line class="mg-pinline" x1="${d.x}" y1="${d.y}" x2="${p.x}" y2="${p.y}"/><circle class="mg-tapdot" cx="${d.x}" cy="${d.y}" r="9"/>` });
        pins.push({ svg: `<g class="mg-pin" transform="translate(${p.x} ${p.y})"><circle r="22" class="mg-pinring"/><path d="M0 0 L-10 -24 A11 11 0 1 1 10 -24 Z"/><circle cy="-26" r="4.5" fill="#fff"/></g>` });
      }
      map = svgMap('mh', { tap: !d, rivers: true, rivDim: true, pins, labels: d ? [[p.x, p.y - 44, p.n, 'ok']] : [] });
      if (d) fb = `${d.km <= 25 ? '🎯 अचूक!' : d.km <= 60 ? '👍 जवळ!' : '📏 लांब'} ${mr(Math.round(d.km))} किमी अंतर • +${mr(d.pts)}<small>${esc(p.f)}</small>`;
    }
    const nextBtn = d ? `<button class="btn primary mg-next" data-act="mg-next">${g.i + 1 >= g.qs.length ? 'निकाल पाहा' : 'पुढे ›'}</button>` : '';
    return `<header class="top slim"><button class="icon-btn" data-act="mg-quit" aria-label="बंद करा">✕</button><h1>${m.ic} ${esc(m.t)}</h1></header>
    <main class="wrap mg-wrap mg-play">${prog}${prompt}<div class="mg-card">${map}</div>${d ? `<div class="mg-fb ${d.correct ? 'ok' : 'bad'}">${fb}</div>` : ''}${opts}${nextBtn}
    ${!d && (m.kind === 'find' || m.kind === 'pin') ? `<p class="mg-hint">${m.kind === 'pin' ? 'नकाशावर जिथे वाटते तिथे टॅप करा — जितके जवळ तितके गुण' : 'लहान राज्यांसाठी वर्तुळ दिलेले आहे'}</p>` : ''}</main>`;
  }

  function resultView() {
    const m = g.m; const max = g.qs.length * (m.kind === 'pin' ? 15 : 15);
    if (!g.saved) { g.prevBest = saveBest(m.id, g.score); g.saved = true; }
    const pct = g.score / max; const stars = pct >= 0.8 ? 3 : pct >= 0.5 ? 2 : pct > 0.2 ? 1 : 0;
    const secs = Math.round((Date.now() - g.t0) / 1000);
    return `<header class="top slim"><button class="icon-btn" data-act="mg-hub" aria-label="मागे">‹</button><h1>${m.ic} निकाल</h1></header>
    <main class="wrap mg-wrap">
      <section class="mg-res">
        <div class="mg-stars">${[1, 2, 3].map((i) => `<span class="${i <= stars ? 'on' : ''}">★</span>`).join('')}</div>
        <b class="mg-big">${mr(g.score)}</b><small>गुण</small>
        ${g.score > g.prevBest ? '<em class="mg-nb">🏆 नवा विक्रम!</em>' : g.prevBest ? `<em class="mg-pb">सर्वोत्तम: ${mr(g.prevBest)}</em>` : ''}
        <div class="mg-stats"><span><b>${mr(g.ok)}/${mr(g.qs.length)}</b>बरोबर</span><span><b>🔥${mr(g.bestStreak)}</b>सलग</span><span><b>${mr(Math.floor(secs / 60))}:${mr(String(secs % 60).padStart(2, '0'))}</b>वेळ</span></div>
      </section>
      ${g.miss.length ? `<section class="card mg-miss"><b>📌 पुन्हा पाहा</b><p>${g.miss.map(esc).join(' • ')}</p></section>` : '<section class="card mg-miss"><b>🎉 एकही चूक नाही!</b></section>'}
      <div class="mg-resbtn"><button class="btn primary" data-act="mg-again">🔄 पुन्हा खेळा</button><button class="btn ghost" data-act="mg-hub">इतर खेळ</button></div>
    </main>`;
  }

  function studyView() {
    const s = study; const M = D[s.map];
    const cls = {}; const labels = []; let info = '';
    const pins = [];
    if (s.map === 'mh' && s.layer === 'place') for (const [i, p] of M.places.entries()) pins.push({ svg: `<circle class="mg-pl ${s.sel === 'p' + i ? 'on' : ''}" data-pl="${i}" cx="${p.x}" cy="${p.y}" r="${s.sel === 'p' + i ? 11 : 8}"/>` });
    if (s.sel?.startsWith('r:')) {
      const id = s.sel.slice(2); const r = M.regions.find((x) => x.id === id); cls[id] = 'hl'; labels.push(labelAt(s.map, id, 'hl'));
      const nbs = (M.nb[id] || []).filter((x) => M.regions.some((y) => y.id === x));
      for (const x of nbs) { cls[x] = 'nb'; labels.push(labelAt(s.map, x, 'sm')); }
      info = `<b>${esc(r.n)}</b><small>${s.map === 'mh' ? 'जिल्हा' : 'राज्य / केंद्रशासित प्रदेश'}</small><p>शेजारी: ${nbs.map((x) => esc(M.regions.find((y) => y.id === x).n)).join(', ') || '—'}</p>${s.map === 'mh' && M.border[id] ? `<p>🧱 सीमेवरील राज्य: ${M.border[id].map((x) => esc(D.sn[x])).join(', ')}</p>` : ''}`;
    } else if (s.sel?.startsWith('v:')) {
      const r = M.rivers.find((x) => x.id === s.sel.slice(2)); info = `<b>🌊 ${esc(r.n)}</b><p>${esc(r.f)}</p>`;
    } else if (s.sel?.startsWith('p')) {
      const p = M.places[+s.sel.slice(1)]; labels.push([p.x, p.y - 16, p.n, 'ok']); info = `<b>📍 ${esc(p.n)}</b><small>${esc(p.c)}</small><p>${esc(p.f)}</p>`;
    } else if (s.map === 'mh' && s.layer === 'name') {
      for (const r of M.regions) labels.push([r.c[0], r.c[1], r.n, 'sm']);
    }
    const map = svgMap(s.map, { cls, labels: labels.filter(Boolean), rivers: s.layer === 'riv' || s.sel?.startsWith('v:'), riverHl: s.sel?.startsWith('v:') ? s.sel.slice(2) : null, rivHit: true, pins, tap: true, dots: true });
    const L = s.map === 'mh' ? [['riv', '🌊 नद्या'], ['place', '📍 ठिकाणे'], ['name', '🏷️ नावे'], ['none', 'साधा']] : [['riv', '🌊 नद्या'], ['none', 'साधा']];
    return `<header class="top slim"><button class="icon-btn" data-act="mg-hub" aria-label="मागे">‹</button><h1>अभ्यास नकाशा</h1></header>
    <main class="wrap mg-wrap">
      <div class="mg-seg"><button class="${s.map === 'mh' ? 'on' : ''}" data-act="mg-smap" data-v="mh">महाराष्ट्र</button><button class="${s.map === 'india' ? 'on' : ''}" data-act="mg-smap" data-v="india">भारत</button></div>
      <div class="tr-chips">${L.map(([k, t]) => `<button class="${s.layer === k ? 'on' : ''}" data-act="mg-layer" data-v="${k}">${t}</button>`).join('')}</div>
      <div class="mg-card">${map}</div>
      <section class="mg-info">${info || '<p class="muted">कोणताही जिल्हा/राज्य, नदी किंवा ठिकाण टॅप करा.</p>'}</section>
    </main>`;
  }

  // ---------- नकाशावरील टॅप ----------
  function svgPoint(svg, e) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
  document.addEventListener('click', (e) => {
    const svg = e.target.closest?.('svg.mg-map.tap'); if (!svg) return;
    const v = ctx.view();
    if (v === 'mg-study') {
      const pl = e.target.closest('[data-pl]'); const rv = e.target.closest('[data-rv]'); const rg = e.target.closest('[data-rid]');
      if (pl) study.sel = 'p' + pl.dataset.pl; else if (rv) study.sel = 'v:' + rv.dataset.rv; else if (rg) study.sel = 'r:' + rg.dataset.rid; else study.sel = null;
      ctx.render(); return;
    }
    if (v !== 'mg-play' || !g || g.done) return;
    const m = g.m; const q = g.qs[g.i];
    if (m.kind === 'find') {
      const rg = e.target.closest('[data-rid]'); if (!rg) return;
      const ok = rg.dataset.rid === q.t; const nm = D[m.map].regions.find((r) => r.id === q.t).n;
      finishQ(ok, ok ? 10 + speedPts() : 0, { tap: rg.dataset.rid, label: nm });
    } else if (m.kind === 'pin') {
      const p = svgPoint(svg, e); const km = Math.hypot(p.x - q.p.x, p.y - q.p.y) * D.mh.km;
      const pts = km <= 25 ? 10 + speedPts() : Math.max(0, Math.round(10 - (km - 25) / 10));
      finishQ(km <= 60, pts, { x: Math.round(p.x), y: Math.round(p.y), km, label: q.p.n });
    }
  });

  async function click(act, el) {
    switch (act) {
      case 'mg-open': await load(); ctx.go('mg-hub'); return true;
      case 'mg-hub': g = null; ctx.go('mg-hub'); return true;
      case 'mg-mode': {
        await load(); const m = MG_MODES.find((x) => x.id === el.dataset.id);
        if (locked(m)) { ctx.toast('🔒 हा खेळ प्रीमियम सदस्यांसाठी आहे'); return true; }
        start(m.id); return true;
      }
      case 'mg-again': start(g.m.id); return true;
      case 'mg-quit':
        if (g && g.i > 0 && g.i < g.qs.length && !(await ctx.confirmBox('खेळ अर्धवट सोडायचा?', 'हो, सोडा', 'नाही'))) return true;
        g = null; ctx.go('mg-hub'); return true;
      case 'mg-ans': {
        if (!g || g.done) return true;
        const q = g.qs[g.i]; const m = g.m; const id = el.dataset.id;
        const ans = m.kind === 'ident' || m.kind === 'river' ? q.t : q.a;
        const ok = (m.kind === 'nb' || m.kind === 'border') ? q.all.includes(id) : id === ans;
        const label = q.opts.find((o) => o.id === ans).n;
        finishQ(ok, ok ? 10 + speedPts() : 0, { pick: id, label });
        return true;
      }
      case 'mg-next': g.i++; g.done = null; g.tq = Date.now(); ctx.render(); window.scrollTo(0, 0); return true;
      case 'mg-study': await load(); study.sel = null; ctx.go('mg-study'); return true;
      case 'mg-smap': study.map = el.dataset.v; study.sel = null; if (study.map === 'india' && !['riv', 'none'].includes(study.layer)) study.layer = 'riv'; ctx.render(); return true;
      case 'mg-layer': study.layer = el.dataset.v; study.sel = null; ctx.render(); return true;
    }
    return false;
  }
  function backTarget(v) { if (v === 'mg-play' || v === 'mg-study') return 'mg-hub'; if (v === 'mg-hub') return 'ar-hub'; return null; }
  return { homeCard, hubView, playView, studyView, click, backTarget, load, playing: () => !!g && ctx.view() === 'mg-play' };
}
