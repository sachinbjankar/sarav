// ---------- 📈 तयारीचा अंदाज (डॅशबोर्ड) ----------
// अंदाजित गुण = प्रत्येक विषयातील सध्याची अचूकता (प्रश्नाचे शेवटचे उत्तर) → परीक्षेच्या पद्धतीने १०० पैकी, ऋण गुणांसह.
import { store, today } from './store.js';
import { ic, sic } from './icons.js';

const D = '०१२३४५६७८९';
const mr = (n) => String(n).replace(/\d/g, (d) => D[d]);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NEG = { mpsc: 0.25, mpscb: 0.25 };      // चुकीच्या उत्तराला वजा (भाग)
const MIN_Q = 30;                              // अंदाजासाठी किमान सोडवलेले प्रश्न
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayKey = (back) => { const d = new Date(); d.setDate(d.getDate() - back); return ymd(d); };

export function createPrep({ exam, subj, poolOf, tabbar, sylSection, diagCard }) {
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

  const advice = (sc) => sc >= 70 ? 'उत्तम तयारी! आता पूर्ण पेपर खऱ्या वेळेत सोडवा.'
    : sc >= 50 ? 'चांगली प्रगती — कमकुवत विषय सुधारले तर गुण पटकन वाढतील.'
      : sc >= 30 ? 'पाया तयार होतोय — रोज थोडा सराव आणि चुकलेले प्रश्न पुन्हा.'
        : 'सुरुवात आहे — एका वेळी एक विषय, रोज १० प्रश्न.';

  // मुख्य पानावरील लहान कार्ड (जुन्या आकडेवारी ओळीऐवजी)
  function homeCard(st, tests) {
    const e = estimate(); const t = e.ready ? trend() : null;
    return `
    <button class="prep-mini" data-act="prep-open">
      <div class="pm-score">${e.ready ? `<b>${mr(e.score)}</b><span>/१००</span>` : '<b class="q">?</b>'}</div>
      <div class="grow"><b>तयारीचा अंदाज</b>
        <small>${e.ready ? (t ? `<span class="${t >= 0 ? 'up' : 'dn'}">${t >= 0 ? '▲' : '▼'} ${mr(Math.abs(t))} गुण या आठवड्यात</span> • ` : `${mr(st.seen)} प्रश्न • `) + `${ic('flame', 'il')} ${mr(store.streak())}` : `अंदाजासाठी आणखी ${mr(Math.max(0, MIN_Q - e.n))} प्रश्न सोडवा • ${mr(tests)} चाचण्या`}</small></div>
      <span class="arrow">›</span>
    </button>`;
  }

  function view() {
    const e = estimate(); const t = e.ready ? trend() : null; const w = weak(); const h = heat();
    const st = subjectAcc().reduce((a, x) => a + x.n, 0);
    const head = `
    <header class="top slim prep-top"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><div><h1>अभ्यासक्रम व तयारी</h1><p>${esc(exam().short || exam().name)} • अभ्यासक्रम, अंदाजित गुण व कमकुवत विषय</p></div></header>`;
    if (mode === 'syl') return `
    <header class="top slim prep-top"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><div><h1>परीक्षा योजना व अभ्यासक्रम</h1><p>${esc(exam().short || exam().name)} • विषय, गुण व ऋण गुणदान</p></div></header>
    <main class="wrap syl">${sylSection()}</main>
    ${tabbar()}`;
    return `${head}
    <main class="wrap prep">
      <button class="prep-syl" data-act="ex-open" data-v="syl"><span>${ic('clip')}</span><span class="grow"><b>परीक्षा योजना व अभ्यासक्रम</b><small>${esc(exam().short || exam().name)} — विषय, गुण व ऋण गुणदान</small></span><span class="arrow">›</span></button>
      ${diagCard()}
      <h3 class="sec">तयारीचा अंदाज <small class="muted" style="font-weight:600;font-size:12px">परीक्षेच्या पद्धतीने १०० पैकी</small></h3>
      <section class="prep-score">
        <div class="ps-l">${e.ready ? `<b>${mr(e.score)}</b><span>/१००</span>` : '<b class="q">?</b>'}
          ${t !== null ? `<small class="${t >= 0 ? 'up' : 'dn'}">${t >= 0 ? '▲' : '▼'} ${mr(Math.abs(t))} गुण या आठवड्यात</small>` : ''}</div>
        <div class="ps-r">${e.ready
          ? `<p>${advice(e.score)}</p><p class="muted small">मागील वर्षीच्या कट-ऑफशी तुलना — लवकरच (आयोगाच्या निकालानुसार)</p>`
          : `<p>अंदाज दाखवण्यासाठी किमान <b>${mr(MIN_Q)}</b> प्रश्न सोडवा.</p><p class="muted small">आतापर्यंत ${mr(e.n)} • आणखी ${mr(MIN_Q - e.n)}</p>`}</div>
      </section>
      <div class="prep-kpi"><div><b>${ic('flame', 'il fl')} ${mr(store.streak())}</b><span>सलग दिवस</span></div><div><b>${mr(st)}</b><span>प्रश्न सोडवले</span></div></div>
      <h3 class="sec">कमकुवत विषय — आधी हे करा</h3>
      ${w.length ? `<section class="prep-weak">${w.map((x) => {
        const s = subj[x.sid]; const p = Math.round(x.acc * 100);
        const c = p < 50 ? '#C8322B' : p < 65 ? '#E9731B' : '#E9A21B';
        return `<button data-act="path" data-sid="${x.sid}"><span class="pw-n">${sic(x.sid, 'il')} ${esc(s.name)}</span><i class="pw-bar"><i style="width:${p}%;background:${c}"></i></i><b>${mr(p)}%</b></button>`;
      }).join('')}</section><p class="muted small">विषयावर टॅप करा → थेट त्या विषयाचा सराव</p>`
        : '<p class="muted">प्रत्येक विषयात किमान ५ प्रश्न सोडवल्यावर कमकुवत विषय येथे दिसतील.</p>'}
      <h3 class="sec prep-hh">गेले ६ आठवडे <small>रोजचा सराव • ${mr(h.active)} दिवस</small></h3>
      <div class="prep-heat">${h.html}</div>
      <div class="prep-legend"><span>कमी</span><i class="lv1"></i><i class="lv2"></i><i class="lv3"></i><span>जास्त</span></div>
      <p class="muted small n-disc">हा अंदाज तुम्ही या अ‍ॅपमध्ये सोडवलेल्या प्रश्नांवर आधारित आहे (प्रत्येक विषयाला समान वजन${neg() ? `, चुकीच्या उत्तराला ${mr(neg())} वजा` : ''}). खऱ्या परीक्षेतील गुण वेगळे असू शकतात.</p>
    </main>
    ${tabbar()}`;
  }

  return { homeCard, view, setMode, mode: () => mode };
}
