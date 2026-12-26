// ---------- 📈 तयारीचा अंदाज (डॅशबोर्ड) ----------
// अंदाजित गुण = प्रत्येक विषयातील सध्याची अचूकता (प्रश्नाचे शेवटचे उत्तर) → परीक्षेच्या पद्धतीने १०० पैकी, ऋण गुणांसह.
import { store, today } from './store.js';
import { ic, sic } from './icons.js';

const D = '०१२३४५६७८९';
const mr = (n) => String(n).replace(/\d/g, (d) => D[d]);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NEG = { mpsc: 0.25, grb: 0.25, grc: 0.25 };      // चुकीच्या उत्तराला वजा (भाग)
const MIN_Q = 30;                              // अंदाजासाठी किमान सोडवलेले प्रश्न
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayKey = (back) => { const d = new Date(); d.setDate(d.getDate() - back); return ymd(d); };

export function createPrep({ exam, subj, poolOf, tabbar, sylSection, diagShort, mixOf, mockMins, nextDays, dailyDone }) {
  let mode = 'prep';
  const setMode = (m) => { mode = m === 'syl' ? 'syl' : 'prep'; };
  const neg = () => NEG[exam().id] || 0;
  const project = (acc) => Math.max(0, Math.min(100, Math.round(100 * (acc - neg() * (1 - acc)))));

  // विषयानुसार अचूकता (प्रश्नाचे शेवटचे उत्तर)
  function subjectAcc() {
    const ans = store.get().ans;
    return exam().subjects.map((sid) => {
      const seen = poolOf(sid).filter((q) => ans[q.id]);
      const right = seen.filter((q) => ans[q.id].last).length;
      return { sid, n: seen.length, acc: seen.length ? right / seen.length : null };
    });
  }

  function estimate() {
    const rows = subjectAcc().filter((x) => x.n >= 3);
    const n = rows.reduce((a, x) => a + x.n, 0);
    if (n < MIN_Q) return { ready: false, n };
    const acc = rows.reduce((a, x) => a + x.acc, 0) / rows.length; // प्रत्येक विषयाला समान वजन
    return { ready: true, n, score: project(acc), acc };
  }

  // या आठवड्यातील बदल: गेल्या ७ दिवसांची अचूकता vs त्याआधीचे ७ दिवस (दोन्हीत किमान १० प्रश्न)
  function trend() {
    const days = store.get().days || {};
    const sum = (a, b) => { let n = 0, r = 0; for (let i = a; i < b; i++) { const d = days[dayKey(i)]; if (d) { n += d.n; r += d.r; } } return { n, r }; };
    const now = sum(0, 7), prev = sum(7, 14);
    if (now.n < 10 || prev.n < 10) return null;
    return project(now.r / now.n) - project(prev.r / prev.n);
  }

  function weak() {
    return subjectAcc().filter((x) => x.n >= 5).sort((a, b) => a.acc - b.acc).slice(0, 3);
  }

  // गेले ६ आठवडे — रोज सोडवलेले प्रश्न (जुन्या वापरकर्त्यांसाठी चाचण्यांच्या इतिहासावरूनही)
  function heat() {
    const days = store.get().days || {};
    const fromHist = {};
    (store.get().hist || []).forEach((h) => { const k = ymd(new Date(h.at)); fromHist[k] = (fromHist[k] || 0) + (h.total || 10); });
    const cells = [];
    const start = 41;
    for (let i = start; i >= 0; i--) {
      const k = dayKey(i);
      const n = days[k]?.n ?? fromHist[k] ?? 0;
      const lv = n === 0 ? 0 : n < 10 ? 1 : n < 30 ? 2 : 3;
      cells.push(`<i class="lv${lv} ${k === today() ? 'td' : ''}" title="${k}: ${n}"></i>`);
    }
    const active = cells.filter((c) => !c.includes('lv0')).length;
    return { html: cells.join(''), active };
  }

  // ---------- पर्याय B: खऱ्या पेपरच्या वजनानुसार गुण, मीटर, मिशन, टप्पे ----------
  let tab = 'ov';
  const setTab = (t) => { tab = ['ov', 'sub', 'path'].includes(t) ? t : 'ov'; };
  // परीक्षा → शेवटच्या पूर्व परीक्षेचा कट-ऑफ (खुला–सर्वसाधारण), १०० पैकी. आयोगाच्या निकाल PDF मधील कट-ऑफ तक्त्यानुसार.
  // पोलीस/तलाठी/जि.प. चे कट-ऑफ जिल्हानिहाय असतात — त्यामुळे दाखवत नाही.
  const CUTOFF = {
    grb: { v: 53.25, src: 'गट-ब संयुक्त पूर्व परीक्षा २०२६ (निकाल १ जुलै २०२६)' },
    grc: { v: 50.25, src: 'गट-क संयुक्त पूर्व परीक्षा २०२५ (निकाल ४ मे २०२६)' },
    mpsc: { v: 58, src: 'राज्यसेवा पूर्व परीक्षा २०२५ — पेपर १ मध्ये ११६/२००' },
  };
  const coOf = (id) => CUTOFF[id]?.v || null;
  const coNote = (id) => (CUTOFF[id] ? `कट-ऑफ: ${CUTOFF[id].src} • खुला–सर्वसाधारण. तुमच्या प्रवर्गानुसार कट-ऑफ वेगळा असू शकतो; पुढच्या परीक्षेत तो बदलतो.` : '');
  const STEPS = [10, 20, 30, 40, 50];
  const FIRM_Q = 60;
  const weights = () => {
    const mix = mixOf(exam().id) || {};
    const subs = exam().subjects.filter((sid) => subj[sid]);
    const w = subs.map((sid) => [sid, mix[sid] || 0]);
    const tot = w.reduce((a, [, x]) => a + x, 0);
    return tot ? w.map(([sid, x]) => [sid, (x * 100) / tot]) : subs.map((sid) => [sid, 100 / subs.length]);
  };
  // प्रत्येक विषय: पेपरमधील वाटा (१०० पैकी) व अंदाजित गुण
  function bySubject() {
    const acc = Object.fromEntries(subjectAcc().map((x) => [x.sid, x]));
    return weights().map(([sid, w]) => {
      const a = acc[sid]; const has = a && a.n >= 3;
      return { sid, w, n: a?.n || 0, acc: has ? a.acc : null, got: has ? (w * project(a.acc)) / 100 : null };
    });
  }
  function estimateW() {
    const rows = bySubject(); const n = rows.reduce((a, x) => a + x.n, 0);
    const seen = rows.filter((x) => x.acc !== null);
    if (n < MIN_Q || !seen.length) return { ready: false, n, rows };
    const avg = seen.reduce((a, x) => a + x.acc * x.w, 0) / seen.reduce((a, x) => a + x.w, 0);
    const score = Math.round(rows.reduce((a, x) => a + (x.got !== null ? x.got : (x.w * project(avg)) / 100), 0));
    const conf = n >= 150 ? 3 : n >= 60 ? 2 : 1;
    // ६० प्रश्नांआधीचा अंदाज बदलत राहतो — तोपर्यंत आकडा दाखवत नाही (नवीन विद्यार्थ्याला लाल आकडा निराश करतो)
    return { ready: true, firm: conf >= 2, n, rows, score: Math.max(0, Math.min(100, score)), conf };
  }
  const CONF = ['', 'कमी', 'मध्यम', 'पक्का'];
  const confHtml = (c) => `<span class="pb-conf">${[1, 2, 3].map((k) => `<i class="${k <= c ? 'on' : ''}"></i>`).join('')} अंदाज: ${CONF[c]}</span>`;
  const nextStep = (sc) => STEPS.find((x) => x > sc) || null;
  // वेग: शेवटच्या चाचण्यांतील प्रति प्रश्न सरासरी सेकंद
  function speed() {
    const h = (store.get().hist || []).filter((x) => x.secs > 0 && x.total > 0 && x.secs / x.total >= 3 && x.secs / x.total <= 300 && x.exam === exam().id).slice(0, 10);
    const q = h.reduce((a, x) => a + x.total, 0);
    return q >= 10 ? Math.round(h.reduce((a, x) => a + x.secs, 0) / q) : null;
  }
  const examSecs = () => Math.round((mockMins(exam().id) * 60) / 100);

  // आजचे मिशन — ३ कामे; पूर्ण झाल्यावर एकदाच XP
  function missions() {
    const d = (store.get().days || {})[today()] || { s: {} };
    const done = (sid) => (d.s?.[sid]?.[0] || 0);
    const rows = bySubject().filter((x) => x.w > 0);
    // सर्वात कमकुवत: अचूकता कमी (सराव नसलेले विषय नंतर), मग पेपरमधील वाटा जास्त
    const order = [...rows].sort((a, b) => (a.acc ?? 0.55) - (b.acc ?? 0.55) || b.w - a.w);
    const [w1, w2] = order;
    const list = [{ id: 'daily', t: 'आजची प्रश्नमंजुषा', ok: dailyDone(), xp: 10, act: 'data-act="start" data-mode="daily"' }];
    if (w1) list.push({ id: `s:${w1.sid}`, t: `${subj[w1.sid].name} — १५ प्रश्न`, sub: `आज ${mr(Math.min(15, done(w1.sid)))}/१५`, ok: done(w1.sid) >= 15, xp: 15, act: `data-act="path" data-sid="${w1.sid}"` });
    if (w2) list.push({ id: `s:${w2.sid}`, t: `${subj[w2.sid].name} — १० प्रश्न`, sub: `आज ${mr(Math.min(10, done(w2.sid)))}/१०`, ok: done(w2.sid) >= 10, xp: 10, act: `data-act="path" data-sid="${w2.sid}"` });
    // XP एकदाच
    let m; try { m = JSON.parse(localStorage.getItem('sarav-mission') || '{}'); } catch (_) { m = {}; }
    if (m.date !== today()) m = { date: today(), got: [] };
    let gained = 0;
    for (const x of list) if (x.ok && !m.got.includes(x.id)) { m.got.push(x.id); gained += x.xp; }
    if (gained) { store.addXp(gained); try { localStorage.setItem('sarav-mission', JSON.stringify(m)); } catch (_) { /* ignore */ } }
    return list;
  }

  // मीटर (SVG) — लाल → केशरी → पिवळा → हिरवा; कट-ऑफ माहीत असल्यासच रेषा
  function gauge(sc, ready) {
    const cx = 160, cy = 142, r = 112;
    const pt = (v, rr = r) => { const a = Math.PI * (1 - v / 100); return [cx + rr * Math.cos(a), cy - rr * Math.sin(a)]; };
    const arcs = [[0, 25, '#E5533D'], [25, 40, '#F28C28'], [40, 55, '#F6C344'], [55, 100, '#2ECC8F']].map(([a, b, c]) => {
      const [x1, y1] = pt(a); const [x2, y2] = pt(b);
      return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${c}" stroke-width="20" fill="none"/>`;
    }).join('');
    const co = coOf(exam().id);
    const cut = co ? (() => { const [a1, b1] = pt(co, 98); const [a2, b2] = pt(co, 134); return `<line x1="${a1.toFixed(0)}" y1="${b1.toFixed(0)}" x2="${a2.toFixed(0)}" y2="${b2.toFixed(0)}" class="pb-cut" stroke="#1E2A5A" stroke-width="3" stroke-dasharray="4 3"/><text x="${(a2 + (co > 50 ? 4 : -4)).toFixed(0)}" y="${(b2 - 5).toFixed(0)}" text-anchor="${co > 50 ? 'start' : 'end'}" class="pb-gt pb-cutt">कट-ऑफ ${mr(co)}</text>`; })() : '';
    const v = ready ? sc : 0; const [nx, ny] = pt(v, 60);
    return `<svg class="pb-gauge" viewBox="0 ${co ? -20 : 0} 320 ${co ? 206 : 186}" role="img" aria-label="अंदाजित गुण ${ready ? sc : 'अजून नाही'}">${arcs}${cut}
      ${ready ? `<line class="pb-needle" x1="${cx}" y1="${cy}" x2="${nx.toFixed(0)}" y2="${ny.toFixed(0)}" stroke="#fff" stroke-width="6" stroke-linecap="round"/>` : ''}<circle cx="${cx}" cy="${cy}" r="11" fill="#fff"/><circle cx="${cx}" cy="${cy}" r="4.5" fill="#1E2A5A"/>
      <text x="${cx}" y="${cy - 58}" text-anchor="middle" class="pb-gn">${ready ? mr(sc) : '?'}</text><text x="${cx}" y="${cy - 40}" text-anchor="middle" class="pb-gs">/१०० अंदाजित गुण</text>
      <text x="30" y="170" class="pb-gt" fill="#FFB3A8">सुरुवात</text><text x="290" y="170" text-anchor="end" class="pb-gt" fill="#B8F5D6">उत्तम तयारी</text></svg>`;
  }

  // मुख्य पानावरील कार्ड
  function homeCard(st, tests) {
    const e = estimateW(); const t = e.ready ? trend() : null;
    if (!e.firm) return `<button class="prep-mini pb-build" data-act="prep-open">
      <div class="pm-score"><b class="q">${ic('trend')}</b></div>
      <div class="grow"><b>तयारीचा अंदाज बनत आहे</b><small>${mr(Math.min(e.n, FIRM_Q))}/${mr(FIRM_Q)} प्रश्न • आणखी ${mr(Math.max(0, FIRM_Q - e.n))} प्रश्नांनंतर “आज परीक्षा दिली तर किती गुण” दिसेल</small><i class="pb-bld"><i style="width:${Math.min(100, (e.n / FIRM_Q) * 100)}%"></i></i></div><span class="arrow">›</span></button>`;
    const ns = nextStep(e.score);
    return `<button class="prep-mini pb-mini" data-act="prep-open">
      <div class="pm-score"><b>${mr(e.score)}</b><span>/१००</span></div>
      <div class="grow"><small class="pb-k">तयारीचा अंदाज ${confHtml(e.conf)}</small><b>आज परीक्षा दिली तर अंदाजे ${mr(e.score)}/१०० गुण</b>
        <small>${t ? `<span class="${t >= 0 ? 'up' : 'dn'}">${t >= 0 ? '▲' : '▼'} ${mr(Math.abs(t))} या आठवड्यात</span> • ` : ''}${ns ? `पुढचा टप्पा ${mr(ns)} (अजून ${mr(ns - e.score)})` : 'उत्तम!'}</small></div><span class="arrow">›</span></button>`;
  }

  function view() {
    const e = estimateW(); const t = e.ready ? trend() : null; const h = heat();
    const ex = exam(); const nd = nextDays();
    if (mode === 'syl') return `
    <header class="top slim prep-top"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><div><h1>परीक्षा योजना व अभ्यासक्रम</h1><p>${esc(ex.short || ex.name)} • विषय, गुण व ऋण गुणदान</p></div></header>
    <main class="wrap syl">${sylSection()}</main>
    ${tabbar()}`;
    const T = [['ov', 'आढावा'], ['sub', 'विषय'], ['path', 'प्रवास']];
    const hero = `<header class="pb-hero">
      <div class="pb-row"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><div class="grow"><h1>माझी तयारी</h1><p>${esc(ex.short || ex.name)}${nd !== null ? ` • पुढची परीक्षा ${nd === 0 ? 'आज' : `${mr(nd)} दिवसांनी`}` : ''}</p></div></div>
      <div class="pb-tabs" role="tablist">${T.map(([k, l]) => `<button role="tab" class="${tab === k ? 'on' : ''}" data-act="prep-tab" data-v="${k}">${l}</button>`).join('')}</div>
      ${tab === 'ov' ? `${gauge(e.score, !!e.firm)}
      <p class="pb-line">${e.ready && !e.firm ? `अंदाज बनत आहे • ${mr(e.n)}/${mr(FIRM_Q)} प्रश्न — आणखी ${mr(FIRM_Q - e.n)} प्रश्न सोडवल्यावर गुण दिसतील` : e.ready ? `आज परीक्षा दिली तर ~${mr(e.score)} गुण${coOf(ex.id) ? (e.score >= coOf(ex.id) ? ' • <b>कट-ऑफच्या वर ✓</b>' : ` • कट-ऑफपर्यंत <b>${mr(Math.ceil(coOf(ex.id) - e.score))}</b> गुण बाकी`) : nextStep(e.score) ? ` • पुढचा टप्पा ${mr(nextStep(e.score))}` : ''}${t !== null ? ` <span class="pb-tr ${t >= 0 ? 'up' : 'dn'}">${t >= 0 ? '▲' : '▼'} ${mr(Math.abs(t))}</span>` : ''}` : `अंदाजासाठी किमान ${mr(MIN_Q)} प्रश्न सोडवा • आतापर्यंत ${mr(e.n)}`}</p>
      ${coOf(ex.id) ? `<p class="pb-conote">${coNote(ex.id)}</p>` : ''}
      ${e.firm ? `<div class="pb-confrow">${confHtml(e.conf)}${e.conf < 3 ? `<small>${mr(e.conf === 1 ? 60 : 150)} प्रश्नांनंतर ${CONF[e.conf + 1]}</small>` : ''}</div>` : ''}
      ${(() => { const sp = speed(); const acc = e.rows.filter((x) => x.acc !== null); const a = acc.length ? Math.round((acc.reduce((s, x) => s + x.acc * x.n, 0) / acc.reduce((s, x) => s + x.n, 0)) * 100) : null;
        if (!e.n) return `<button class="pb-first" data-act="start" data-mode="daily">${ic('play', 'il', true)} पहिली चाचणी द्या</button>`;
        return `<div class="pb-chips"><div><b>${ic('flame', 'il fl')}${mr(store.streak())}</b><small>सलग दिवस</small></div><div><b>${mr(e.n)}</b><small>प्रश्न</small></div><div><b>${a !== null ? `${mr(a)}%` : '—'}</b><small>अचूकता</small></div><div><b class="${sp && sp > examSecs() * 1.15 ? 'slow' : ''}">${sp ? `${mr(sp)}<i>से.</i>` : '—'}</b><small>प्रति प्रश्न</small></div></div>`; })()}` : ''}
    </header>`;
    let body = '';
    if (tab === 'ov') {
      const ms = missions(); const nDone = ms.filter((x) => x.ok).length; const sp = speed();
      body = `<section class="pb-card pb-ms"><div class="pb-h"><b>आजचे मिशन</b><small>${mr(nDone)}/${mr(ms.length)} पूर्ण</small></div>
        ${ms.map((x) => `<button ${x.act} class="${x.ok ? 'ok' : ''}"><span class="pb-tick">${x.ok ? ic('check') : ''}</span><span class="grow"><b>${x.t}</b>${x.sub && !x.ok ? `<small>${x.sub}</small>` : ''}</span><em>+${mr(x.xp)} XP</em></button>`).join('')}</section>
        ${sp && sp > examSecs() * 1.15 ? `<section class="pb-card pb-speed">${ic('timer', 'il')} तुमचा वेग <b>${mr(sp)} सेकंद/प्रश्न</b>; परीक्षेत ~${mr(examSecs())} सेकंद मिळतात. पेपर परीक्षा मोडमध्ये वेळेत सोडवा.</section>` : ''}
        <div class="pb-two">
          <button class="pb-syl" data-act="ex-open" data-v="syl"><span>${ic('clip')}</span><b>अभ्यासक्रम</b><small>विषय, गुण, ऋण गुणदान</small></button>
          <button class="pb-diag" data-act="start" data-mode="diag"><span>${ic('target')}</span><b>कमकुवत विषय शोध</b><small>${diagShort()}</small></button>
        </div>`;
    } else if (tab === 'sub') {
      const rows = e.rows.filter((x) => x.w > 0);
      body = `<section class="pb-card"><div class="pb-h"><b>प्रत्येक विषयातून अंदाजित गुण</b></div><p class="muted small" style="margin:0 0 8px">पेपरमधील प्रश्नसंख्येनुसार (१०० पैकी) • टॅप करा → त्या विषयाचा सराव</p>
        <div class="pb-grid">${rows.map((x) => { const w = Math.round(x.w); const g = x.got === null ? null : Math.max(0, Math.round(x.got)); const p = x.acc === null ? null : Math.round(x.acc * 100);
          const st = p === null ? 'none' : p < 40 ? 'lo' : p < 65 ? 'mid' : 'ok';
          return `<button class="pb-tile ${st}" data-act="path" data-sid="${x.sid}"><b>${esc(subj[x.sid].name)}</b><span class="pb-m">${g === null ? '—' : mr(g)}<small>/${mr(w)} गुण</small></span><i class="pb-bar"><i style="width:${g === null ? 0 : Math.min(100, (g / Math.max(1, w)) * 100)}%"></i></i><small>${p === null ? (x.n ? `${mr(x.n)} प्रश्न — आणखी सोडवा` : 'अजून सराव नाही') : `अचूकता ${mr(p)}% • ${mr(x.n)} प्रश्न`}</small></button>`; }).join('')}</div></section>
        <p class="muted small n-disc">विषयवार वाटा ${esc(ex.short || ex.name)} च्या पेपर पद्धतीनुसार${neg() ? `; चुकीच्या उत्तराला ${mr(neg())} वजा धरले आहे` : ''}. सराव नसलेल्या विषयांसाठी तुमची सरासरी अचूकता धरून एकूण अंदाज काढला आहे.</p>`;
    } else {
      const sc = e.firm ? e.score : 0; const co = coOf(ex.id) ? Math.ceil(coOf(ex.id)) : null;
      const steps = [...STEPS.filter((x) => !co || x < co), ...(co ? [co] : [])];
      const cur = steps.find((x) => x > sc);
      body = `<section class="pb-card pb-lad"><div class="pb-h"><b>${co ? 'कट-ऑफपर्यंतचा प्रवास' : 'गुणांचे टप्पे'}</b></div><p class="muted small" style="margin:0 0 4px">प्रत्येक टप्पा पार केल्यावर बॅज मिळतो</p><ul>
        ${steps.map((x) => { const done = sc >= x; const isCur = x === cur; const goal = co && x === co;
          return `<li class="${done ? 'done' : isCur ? 'cur' : ''} ${goal ? 'goal' : ''}"><span class="pb-dot">${done ? ic('check') : goal ? ic('trophy') : isCur && e.firm ? mr(sc) : mr(x)}</span><div><b>${mr(x)}${goal ? '+' : ''} गुण — ${goal ? 'कट-ऑफ पार' : ['सुरुवात', 'पाया', 'अर्धा टप्पा', 'मजबूत तयारी', 'उत्तम तयारी'][STEPS.indexOf(x)] || ''}</b><small>${done ? 'पूर्ण ✓' : isCur ? (e.firm ? `सध्या ${mr(sc)} • अजून ${mr(x - sc)} गुण` : `अंदाज तयार झाल्यावर सुरू (${mr(Math.max(0, FIRM_Q - e.n))} प्रश्न बाकी)`) : ''}</small></div></li>`; }).join('')}</ul></section>
        <section class="pb-card"><div class="pb-h"><b>गेले ६ आठवडे</b><small>${mr(h.active)} दिवस सराव</small></div>
        <div class="prep-heat">${h.html}</div>
        <div class="prep-legend"><span>कमी</span><i class="lv1"></i><i class="lv2"></i><i class="lv3"></i><span>जास्त</span></div></section>`;
    }
    return `${hero}
    <main class="wrap prep pb">${body}
      <p class="muted small n-disc">हा अंदाज तुम्ही या अ‍ॅपमध्ये सोडवलेल्या प्रश्नांवर आधारित आहे. खऱ्या परीक्षेतील गुण वेगळे असू शकतात.</p>
    </main>
    ${tabbar()}`;
  }

  // गुलाल मीटर (मुख्य पान): पक्का अंदाज असेल तर गुण/१००, नाहीतर अंदाज बनण्याची प्रगती
  function meter() { const e = estimateW(); return { firm: !!e.firm, score: e.firm ? e.score : 0, n: e.n, need: Math.max(0, FIRM_Q - e.n), build: Math.min(100, Math.round((e.n / FIRM_Q) * 100)) }; }

  return { homeCard, meter, view, setMode, setTab, mode: () => mode };
}
