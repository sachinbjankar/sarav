// 🗓️ माझा प्लॅनर — परीक्षेच्या तारखेपासून उलट मोजून रोजचा अभ्यास-प्लॅन (फक्त या फोनवर).
// विद्यार्थी ३ प्रश्नांची उत्तरे देतो (परीक्षा तारीख, रोज किती वेळ, कोणत्या वेळी); प्लॅन आपोआप तयार होतो.
// कामे ही ॲपमधीलच कृती आहेत (धडा, पेपर, चुकलेले प्रश्न…) — ती पूर्ण झाल्यावर आपोआप ✓ होतात.
// विद्यार्थी स्वतःची कामे (उदा. पुस्तक वाचन) जोडू शकतो; राहिलेली कामे पुढच्या दिवशी हलवता येतात.

const KEY = 'gulal.plan';
const SLOTS = { am: ['सकाळ', 7 * 60], noon: ['दुपार', 14 * 60], pm: ['संध्या.', 18 * 60], night: ['रात्री', 21 * 60] };
const SLOT_NAMES = { am: 'सकाळ', noon: 'दुपार', pm: 'संध्याकाळ', night: 'रात्र' };
const HOURS = [[1, 'नोकरीसोबत'], [2, 'नियमित'], [4, 'पूर्णवेळ'], [6, 'पूर्णवेळ+']];
const PHASES = [
  ['पाया', 'सर्व विषय एकदा', 0.45, 'p4', '#159A5B'],
  ['सराव', 'कमकुवत विषयांवर भर', 0.25, 'p1', '#D6246E'],
  ['मागील पेपर', 'रोज एक पेपर', 0.2, 'p3', '#C77E00'],
  ['अंतिम रिव्हिजन', 'मॉक व चुकलेले प्रश्न', 0.1, 'p5', '#6532C9'],
];
const WD = ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const MON = ['जाने.', 'फेब्रु.', 'मार्च', 'एप्रि.', 'मे', 'जून', 'जुलै', 'ऑग.', 'सप्टें.', 'ऑक्टो.', 'नोव्हें.', 'डिसें.'];

export function createPlanner(x) {
  const { store, today, ymd, mr, esc, ic, i3d } = x;
  let tab = 'day';       // day | week | road
  let sel = '';          // निवडलेला दिवस (ymd)
  let setup = null;      // सेटअप चालू असताना { date, title, hours, slots }
  let addOpen = false;

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } };
  let plan = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(plan)); } catch (_) { /* ठीक */ } };
  const D = (s) => new Date(s + 'T00:00:00');
  const addDays = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return ymd(d); };
  const diff = (a, b) => Math.round((D(b) - D(a)) / 86400000);
  const dMr = (s) => { const d = D(s); return `${mr(d.getDate())} ${MON[d.getMonth()]}`; };
  const hm = (m) => { const h = Math.floor(m / 60), mm = m % 60; const h12 = ((h + 11) % 12) + 1; return `${mr(h12)}:${mr(String(mm).padStart(2, '0'))}`; };
  const durMr = (m) => (m >= 60 ? `${mr(Math.floor(m / 60))} तास${m % 60 ? ` ${mr(m % 60)} मि.` : ''}` : `${mr(m)} मि.`);
  const chip = (t, c) => `<span class="gh-tg ${c}">${t}</span>`;

  // ---- परीक्षेची तारीख: सूचनांमधील पुढची ‘परीक्षा’ ----
  function examTarget() {
    const e = x.exam();
    const up = (x.noticesFor(e.id)?.upcoming || []).filter((n) => n.date && n.left !== null && n.left >= 0);
    const n = up.find((n) => n.kind === 'exam') || up[0];
    return n ? { date: n.date, title: n.title.replace(/^MPSC\s*/, '') } : null;
  }
  const has = () => !!(plan && plan.exam === x.exam().id);
  const endDate = () => plan.date || addDays(plan.start, 60);

  // ---- टप्पा ----
  function phaseOf(d) {
    const total = Math.max(diff(plan.start, endDate()), 7);
    const k = Math.min(Math.max(diff(plan.start, d), 0), total);
    let acc = 0;
    for (let i = 0; i < PHASES.length; i++) { acc += PHASES[i][2] * total; if (k < acc) return i; }
    return PHASES.length - 1;
  }
  function phaseRange(i) {
    const total = Math.max(diff(plan.start, endDate()), 7);
    let a = 0; for (let k = 0; k < i; k++) a += PHASES[k][2] * total;
    const b = a + PHASES[i][2] * total;
    return [addDays(plan.start, Math.round(a)), addDays(plan.start, Math.max(Math.round(b) - 1, Math.round(a)))];
  }

  // ---- त्या दिवशी झालेले काम ----
  const histOn = (d) => (store.get().hist || []).filter((h) => h.exam === x.exam().id && ymd(new Date(h.at)) === d);
  function isDone(t, d) {
    if (plan.ticks?.[d]?.[t.id]) return true;
    const h = histOn(d);
    if (t.kind === 'daily') return h.some((r) => r.mode === 'daily') || (store.dailyFor(x.exam().id).date === d);
    if (t.kind === 'subj') return ((store.get().days?.[d]?.s?.[t.sid]?.[0]) || 0) >= 10 || h.some((r) => r.sid === t.sid);
    if (t.kind === 'paper') { const s = x.pyqStats()[t.pid]; return !!(s && s.at && ymd(new Date(s.at)) === d); }
    if (t.kind === 'wrong') return h.some((r) => r.mode === 'wrong');
    if (t.kind === 'live') return h.some((r) => r.mode === 'wmock');
    if (t.kind === 'mock') return h.some((r) => r.mode === 'mock');
    if (t.kind === 'ca') return h.some((r) => r.mode === 'ca');
    return false;
  }

  // ---- एका दिवसाचे प्लॅन तयार करा ----
  function subjects() {
    const e = x.exam();
    return x.examBase(e).filter((sid) => x.subj[sid]).map((sid) => ({ sid, ...x.subjectStats(sid) })).filter((r) => r.total);
  }
  function weakest(skip) {
    const rows = subjects().filter((r) => r.sid !== skip);
    const seen = rows.filter((r) => r.seen >= 5).sort((a, b) => a.acc - b.acc);
    return (seen[0] && seen[0].acc < 75 ? seen[0] : null) || rows.find((r) => !r.seen) || rows[0] || null;
  }
  function papers() {
    const st = x.pyqStats();
    return x.pyqFor(x.exam().id).filter((p) => !p.model).sort((a, b) => (b.date || '').localeCompare(a.date || '')).map((p) => ({ p, done: !!st[p.id] }));
  }
  function gen(d) {
    const e = x.exam();
    const budget = plan.hours * 60;
    const ph = phaseOf(d);
    const idx = Math.max(diff(plan.start, d), 0);
    const subs = subjects();
    const n = subs.length || 1;
    const out = [];
    const subjTask = (s, why) => s && out.push({ id: `s:${s.sid}`, kind: 'subj', sid: s.sid, mins: 30, icon: 'books', bg: '#EFE7FC', t: `${esc(x.subj[s.sid].name)}`, sub: why, act: `data-act="path" data-sid="${s.sid}"`, chips: chip('१०+ प्रश्न', 'p5') + chip('३० मि.', 'p2') });
    out.push({ id: 'dq', kind: 'daily', mins: 10, icon: 'target', bg: '#FDE4EE', t: 'दैनिक प्रश्नमंजुषा', sub: 'रोजचा सराव • रँकिंग गुण', act: 'data-act="start" data-mode="daily"', chips: chip(`${mr(x.PER_TEST)} प्रश्न`, 'p1') + chip('१० मि.', 'p2') });
    if (D(d).getDay() === 0) out.push({ id: 'live', kind: 'live', mins: 60, icon: 'watch', bg: '#EFE7FC', t: 'साप्ताहिक LIVE टेस्ट', sub: 'आज शेवटचा दिवस', act: 'data-act="wm-start"', chips: chip('● LIVE', 'p1') + chip('६० मि.', 'p2') });
    const ps = papers(); const todo = ps.filter((q) => !q.done);
    const ahead = Math.max(diff(today(), d), 0);
    const pickPaper = () => (todo[ahead % Math.max(todo.length, 1)] || ps[ahead % Math.max(ps.length, 1)])?.p;
    if (ph === 0) {
      subjTask(subs[(idx * 2) % n], 'पाया • नवीन धडा');
      subjTask(subs[(idx * 2 + 1) % n], 'पाया • नवीन धडा');
    } else if (ph === 1) {
      const w = weakest(); subjTask(w, 'कमकुवत विषय • अचूकता वाढवा');
      subjTask(subs.filter((s) => s.sid !== w?.sid)[idx % Math.max(n - 1, 1)], 'सराव');
    } else if (ph === 2) {
      const p = pickPaper();
      if (p) out.push({ id: `p:${p.id}`, kind: 'paper', pid: p.id, mins: p.mins, icon: 'paper', bg: '#FFF0D6', t: `मागील पेपर — ${x.mrT(esc(p.short || p.title))}`, sub: 'परीक्षा मोड • खऱ्या वेळेत', act: `data-act="pyq-start" data-id="${p.id}"`, chips: chip(`${mr(p.count)} प्रश्न`, 'p3') + chip(`${mr(p.mins)} मि.`, 'p2') });
      else subjTask(weakest(), 'कमकुवत विषय');
    } else {
      out.push({ id: 'mock', kind: 'mock', mins: 60, icon: 'clip', bg: '#E3EEFF', t: 'पूर्ण सराव पेपर (मॉक)', sub: 'परीक्षेसारखा १०० प्रश्नांचा पेपर', act: 'data-act="mock-info"', chips: chip('१०० प्रश्न', 'p2') + chip('मॉक', 'p5') });
    }
    out.push({ id: 'rev', kind: 'wrong', mins: 15, icon: 'redo', bg: '#FDE4EE', t: 'रिव्हिजन — चुकलेले प्रश्न', sub: 'चुका पुन्हा सोडवा', act: 'data-act="start" data-mode="wrong"', chips: chip('१० प्रश्न', 'p1') + chip('१५ मि.', 'p2') });
    if (ph <= 1 && plan.hours >= 2) {
      const p = pickPaper();
      if (p && idx % 3 === 2) out.push({ id: `p:${p.id}`, kind: 'paper', pid: p.id, mins: p.mins, icon: 'paper', bg: '#FFF0D6', t: `मागील पेपर — ${x.mrT(esc(p.short || p.title))}`, sub: 'आठवड्याचा पेपर', act: `data-act="pyq-start" data-id="${p.id}"`, chips: chip(`${mr(p.count)} प्रश्न`, 'p3') + chip(`${mr(p.mins)} मि.`, 'p2') });
    }
    if (x.hasCa()) out.push({ id: 'ca', kind: 'ca', mins: 15, icon: 'news', bg: '#E2F5EA', t: 'चालू घडामोडी', sub: 'या महिन्याचे विषय', act: 'data-act="ca-open"', chips: chip('१५ मि.', 'p2') });
    if (plan.hours >= 4) { subjTask(subs[(idx * 3 + 2) % n], 'अधिक सराव'); subjTask(weakest(out.find((t) => t.kind === 'subj')?.sid), 'कमकुवत विषय'); }
    // वेळेच्या मर्यादेत बसवा (प्रश्नमंजुषा नेहमी)
    const seen = new Set(); let used = 0; const fit = [];
    for (const t of out) { if (seen.has(t.id)) continue; if (t.id !== 'dq' && used + t.mins > budget + 10) continue; seen.add(t.id); fit.push(t); used += t.mins; }
    // स्वतःची व हलवलेली कामे
    for (const c of (plan.custom?.[d] || [])) fit.push({ id: c.id, kind: 'custom', mins: c.mins, icon: 'clip', bg: '#E3EEFF', t: esc(c.t), sub: c.moved ? 'मागील दिवसावरून हलवले' : 'माझे काम', act: '', chips: chip(durMr(c.mins), 'p2'), mine: true, from: c.from });
    return assignTimes(fit);
  }
  function assignTimes(list) {
    const slots = (plan.slots?.length ? plan.slots : ['pm']).filter((s) => SLOTS[s]);
    const per = Math.ceil(list.length / slots.length);
    let k = 0;
    slots.forEach((s, si) => {
      let t = SLOTS[s][1];
      for (let j = 0; j < per && k < list.length; j++, k++) { list[k].at = t; list[k].slot = SLOTS[s][0]; t += list[k].mins + 5; }
      if (si === slots.length - 1) while (k < list.length) { list[k].at = t; list[k].slot = SLOTS[s][0]; t += list[k].mins + 5; k++; }
    });
    return list;
  }
  function dayStats(d) {
    const ts = gen(d); const done = ts.filter((t) => isDone(t, d));
    return { ts, n: ts.length, done: done.length, mins: ts.reduce((a, t) => a + t.mins, 0), doneMins: done.reduce((a, t) => a + t.mins, 0) };
  }

  // ---- आजचा सारांश (मुख्य पानासाठी) ----
  // मुख्य पानाच्या ‘आजचे मिशन’साठी: प्रश्नमंजुषा/LIVE सोडून पुढचे काम ({ t, sub, act, done })
  function missionTask() {
    if (!has()) return null;
    const d = today(); const ts = gen(d).filter((t) => t.act && t.kind !== 'daily' && t.kind !== 'live');
    if (!ts.length) return null;
    const t = ts.find((x) => !isDone(x, d)) || ts[ts.length - 1];
    return { t: t.t, sub: t.sub, act: t.act, done: isDone(t, d) };
  }
  function nextTask() {
    if (!has()) return null;
    const d = today(); const ts = gen(d);
    return ts.find((t) => !isDone(t, d) && t.act) || null;
  }
  const ring = (p, size, w, col, inner, track = '#F1EDF3') => { const r = (size - w) / 2; const c = 2 * Math.PI * r; return `<span class="pl-ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${track}" stroke-width="${w}" fill="none"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-dasharray="${(c * p) / 100} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><b>${inner}</b></span>`; };
  function homeCard() {
    if (!has()) {
      const tg = examTarget();
      return `<button class="pl-home pl-empty" data-act="pl-open">
        ${i3d('cal', 'lg')}<span class="grow"><small>नवीन • माझा प्लॅनर</small><b>तुमचा अभ्यास-प्लॅन बनवा</b><span>${tg ? `${esc(tg.title)} — ${mr(diff(today(), tg.date))} दिवस बाकी. ` : ''}३ प्रश्न, ३० सेकंद — रोजचे काम आपोआप.</span></span>${ic('chev')}</button>`;
    }
    const d = today(); const st = dayStats(d);
    const left = plan.date ? diff(d, plan.date) : null;
    const p = st.n ? Math.round((st.done / st.n) * 100) : 0;
    const shown = st.ts.slice().sort((a, b) => Number(isDone(a, d)) - Number(isDone(b, d))).slice(0, 3);
    return `<section class="pl-home">
      <button class="pl-hh" data-act="pl-open">${ring(p, 62, 7, '#D6246E', `${mr(p)}%`)}
        <span class="grow"><small>माझा प्लॅनर • आज</small><b>${mr(st.n)} पैकी ${mr(st.done)} काम पूर्ण</b>${left !== null && left >= 0 ? `<em>${esc(plan.title || 'परीक्षा')} — ${mr(left)} दिवस</em>` : `<em>${PHASES[phaseOf(d)][0]} टप्पा</em>`}</span>${ic('chev')}</button>
      ${shown.map((t) => taskRow(t, d, true)).join('')}
    </section>`;
  }
  function taskRow(t, d, compact) {
    const done = isDone(t, d);
    const isT = d === today();
    return `<div class="pl-blk ${done ? 'done' : ''}">
      <span class="pl-tm">${hm(t.at)}<small>${t.slot}</small></span>
      <div class="pl-bx">
        ${compact ? '' : `<span class="pl-ic" style="background:${t.bg}">${i3d(t.icon)}</span>`}
        <button class="pl-main" ${t.act && isT ? t.act : d <= today() ? `data-act="pl-tick" data-id="${esc(t.id)}"` : 'tabindex="-1"'}><b>${t.t}</b><small>${t.sub}</small>${compact ? '' : `<span class="pl-tags">${t.chips}</span>`}</button>
        ${d <= today() ? `<button class="pl-ck ${done ? 'on' : ''}" data-act="pl-tick" data-id="${esc(t.id)}" aria-label="${done ? 'पूर्ण' : 'पूर्ण झाले म्हणून खूण करा'}">${done ? ic('check') : ''}</button>` : `<span class="pl-ck fut">${mr(t.mins)}<small>मि.</small></span>`}
        ${t.mine && !compact ? `<button class="pl-del" data-act="pl-del" data-id="${esc(t.id)}" aria-label="काढा">${ic('x')}</button>` : ''}
      </div>
    </div>`;
  }

  // ---- तारीख-गोळ्या (मुख्य पान व प्लॅनर) ----
  function datePills(act) {
    const now = today(); const cur = sel || now;
    const days = [];
    for (let i = -3; i <= 3; i++) days.push(addDays(now, i));
    return `<div class="gh-dates" aria-label="दिवस निवडा">${days.map((d) => {
      const dt = D(d);
      let p = 0;
      if (has() && d <= now) { const s = dayStats(d); p = s.n ? Math.round((s.done / s.n) * 100) : 0; } else { const n = (store.get().days?.[d]?.n || 0); p = n ? Math.min(100, n * 10) : 0; }
      return `<button class="gh-dp ${d === (act === 'pl-day' ? cur : now) ? 'on' : ''} ${d === now ? 'today' : ''}" data-act="${act}" data-d="${d}"><b>${mr(dt.getDate())}</b><small>${WD[dt.getDay()]}</small>${p >= 100 && d < now ? '<span class="gh-ok">✓</span>' : `<span class="gh-pr"><u style="width:${p}%"></u></span>`}</button>`;
    }).join('')}</div>`;
  }

  // ---- पाने ----
  function head(sub) {
    return `<header class="gh-hd gh-hd2">
      <button class="gh-back" data-act="back" aria-label="मागे">${ic('back')}</button>
      <div class="grow"><h1>माझा प्लॅनर</h1><p>${sub}</p></div>
      ${has() ? `<button class="gh-iconbtn" data-act="pl-edit" aria-label="प्लॅन बदला">${ic('pencil')}</button>` : ''}
    </header>`;
  }
  function setupView() {
    const tg = examTarget();
    if (!setup) setup = { date: plan?.date || tg?.date || '', title: plan?.title || tg?.title || '', hours: plan?.hours || 2, slots: plan?.slots || ['am', 'pm'] };
    const s = setup;
    const left = s.date ? diff(today(), s.date) : null;
    return `
    <header class="gh-hd gh-hd2"><button class="gh-back" data-act="back" aria-label="मागे">${ic('x')}</button><div class="grow"><h1>प्लॅन तयार करा</h1><p>३ प्रश्न • ३० सेकंद</p></div></header>
    <main class="wrap gh-main pl-setup">
      <div class="pl-art">${i3d('cal', 'xl')}</div>
      <h3>१. तुमची परीक्षा कधी?</h3>
      ${tg ? `<button class="pl-opt wide ${s.date === tg.date ? 'on' : ''}" data-act="pl-s-date" data-v="${tg.date}" data-t="${esc(tg.title)}">${ic('cal')}<span class="grow"><b>${esc(tg.title)}</b><small>${dMr(tg.date)} ${D(tg.date).getFullYear() !== new Date().getFullYear() ? mr(D(tg.date).getFullYear()) : ''} • आयोगाच्या वेळापत्रकातून</small></span>${s.date === tg.date ? ic('check') : ''}</button>` : ''}
      <label class="pl-opt wide ${s.date && (!tg || s.date !== tg.date) ? 'on' : ''}">${ic('pencil')}<span class="grow"><b>दुसरी तारीख निवडा</b><small>${s.date && (!tg || s.date !== tg.date) ? dMr(s.date) : 'स्वतःची लक्ष्य-तारीख'}</small></span><input type="date" id="pl-date" min="${addDays(today(), 7)}" value="${s.date && (!tg || s.date !== tg.date) ? s.date : ''}"></label>
      <button class="pl-opt wide ${!s.date ? 'on' : ''}" data-act="pl-s-date" data-v="">${ic('clock')}<span class="grow"><b>तारीख अजून माहीत नाही</b><small>६० दिवसांचा प्लॅन बनवा</small></span>${!s.date ? ic('check') : ''}</button>
      ${left !== null ? `<p class="pl-note">${mr(left)} दिवस बाकी — ${left < 21 ? 'वेळ कमी आहे, प्लॅन पेपर व रिव्हिजनवर भर देईल.' : 'पाया → सराव → पेपर → रिव्हिजन असे ४ टप्पे.'}</p>` : ''}
      <h3>२. रोज किती वेळ अभ्यास?</h3>
      <div class="pl-row4">${HOURS.map(([h, t]) => `<button class="pl-opt ${s.hours === h ? 'on' : ''}" data-act="pl-s-hours" data-v="${h}"><b>${h === 6 ? '६+' : mr(h)} तास</b><small>${t}</small></button>`).join('')}</div>
      <h3>३. कोणत्या वेळी? <small>(एक किंवा जास्त)</small></h3>
      <div class="pl-row4">${Object.entries(SLOT_NAMES).map(([k, t]) => `<button class="pl-opt ${s.slots.includes(k) ? 'on' : ''}" data-act="pl-s-slot" data-v="${k}"><b>${t}</b><small>${hm(SLOTS[k][1])} पासून</small></button>`).join('')}</div>
      <button class="gd-btn pl-make" data-act="pl-make">${has() ? 'प्लॅन अपडेट करा' : 'माझा प्लॅन बनवा'}</button>
      <p class="pl-foot">कमकुवत विषय, मागील पेपर व परीक्षेचा पॅटर्न पाहून प्लॅन आपोआप तयार होईल. कधीही बदलता येईल.</p>
      ${has() ? `<section class="pl-danger">
        <b>प्लॅन नव्याने सुरू करायचा?</b>
        <button class="pl-rbtn" data-act="pl-restart">${ic('redo')}<span class="grow"><b>आजपासून नव्याने सुरू करा</b><small>वरील उत्तरे ठेवून टप्पे व दिवस पुन्हा पहिल्यापासून</small></span></button>
        <button class="pl-rbtn red" data-act="pl-clear">${ic('trash')}<span class="grow"><b>प्लॅन पूर्ण पुसा</b><small>सर्व ✓, माझी कामे व प्लॅन काढले जातील</small></span></button>
      </section>` : ''}
    </main>`;
  }
  function dayView() {
    const d = sel || today();
    const st = dayStats(d);
    const isT = d === today();
    const past = d < today();
    const ph = phaseOf(d);
    const missedY = isT ? missed(addDays(d, -1)) : [];
    return `
    ${head(`${dMr(d)} • ${PHASES[ph][0]} टप्पा`)}
    <main class="wrap gh-main">
      ${segs()}
      ${datePills('pl-day')}
      <div class="pl-sum">
        ${ring(st.n ? Math.round((st.done / st.n) * 100) : 0, 58, 6, '#FFB400', `${mr(st.done)}/${mr(st.n)}`, 'rgba(255,255,255,.25)')}
        <span class="grow"><b>${isT ? 'आज' : past ? 'त्या दिवशी' : 'या दिवशी'} ${durMr(st.mins)} अभ्यास</b><small>${st.doneMins ? `${durMr(st.doneMins)} झाले • ` : ''}${st.mins > st.doneMins ? `अजून ${durMr(st.mins - st.doneMins)}` : 'सर्व काम पूर्ण! 🎉'}</small></span>
      </div>
      ${missedY.length ? `<div class="pl-miss">${ic('warn', 'il')}<span class="grow">कालची ${mr(missedY.length)} कामे राहिली</span><button data-act="pl-carry">आज करा</button></div>` : ''}
      ${st.ts.map((t) => taskRow(t, d, false)).join('')}
      ${!past ? (addOpen ? `<form class="pl-add" id="pl-add">
          <input id="pl-add-t" maxlength="60" placeholder="उदा. लक्ष्मीकांत — प्रकरण ५ वाचन" required>
          <div class="pl-add-r"><select id="pl-add-m">${[15, 30, 45, 60, 90].map((m) => `<option value="${m}" ${m === 30 ? 'selected' : ''}>${durMr(m)}</option>`).join('')}</select>
          <button type="button" class="btn ghost" data-act="pl-add-x">रद्द</button><button class="btn primary">जोडा</button></div>
        </form>` : `<button class="pl-addbtn" data-act="pl-add">+ माझे काम जोडा</button>`) : ''}
      <p class="pl-foot">ॲपमधील कामे पूर्ण झाल्यावर आपोआप ✓ होतात. पुस्तक वाचनासारखी कामे स्वतः ✓ करा.</p>
    </main>
    ${x.tabbar()}`;
  }
  function missed(d) {
    if (!has() || d < plan.start) return [];
    const carried = new Set((plan.custom?.[today()] || []).map((c) => c.from).filter(Boolean));
    return gen(d).filter((t) => !isDone(t, d) && t.kind !== 'daily' && t.kind !== 'live' && !carried.has(`${d}:${t.id}`));
  }
  function weekView() {
    const now = today(); const mon = addDays(now, -((D(now).getDay() + 6) % 7));
    const rows = []; let tot = 0, dn = 0, mins = 0, dmins = 0;
    for (let i = 0; i < 7; i++) {
      const d = addDays(mon, i); const s = dayStats(d);
      const ok = d <= now; if (ok) { tot += s.n; dn += s.done; mins += s.mins; dmins += s.doneMins; }
      const p = s.n ? Math.round((s.done / s.n) * 100) : 0;
      rows.push(`<button class="pl-wk ${d === now ? 'today' : ''}" data-act="pl-day" data-d="${d}">
        <span class="pl-wd"><b>${WD[D(d).getDay()]}</b><small>${dMr(d)}</small></span>
        <span class="pl-wbar"><u style="width:${ok ? p : 0}%;background:${p >= 80 ? '#159A5B' : p >= 40 ? '#E08A00' : '#D6246E'}"></u></span>
        <span class="pl-wv">${ok ? `${mr(s.done)}/${mr(s.n)}` : `${mr(s.n)} कामे`}</span></button>`);
    }
    const pct = tot ? Math.round((dn / tot) * 100) : 0;
    return `
    ${head('हा आठवडा')}
    <main class="wrap gh-main">
      ${segs()}
      <div class="pl-wsum">
        <div><b>${mr(pct)}%</b><small>प्लॅन पूर्ण</small></div>
        <div><b>${durMr(dmins)}</b><small>अभ्यास झाला</small></div>
        <div><b>${mr(store.streak())}</b><small>सलग दिवस</small></div>
      </div>
      ${rows.join('')}
      <p class="pl-foot">दिवसावर टॅप करा → त्या दिवसाची कामे.</p>
    </main>
    ${x.tabbar()}`;
  }
  function roadView() {
    const now = today(); const end = endDate();
    const left = diff(now, end);
    const cur = phaseOf(now);
    // अभ्यासक्रम: सोडवलेले / एकूण प्रश्न (परीक्षेच्या विषयांत)
    const subs = subjects();
    const covered = subs.length ? Math.round((subs.filter((s) => s.seen >= Math.min(30, s.total)).length / subs.length) * 100) : 0;
    const pace = (() => {
      const past = Math.max(diff(plan.start, now), 1);
      const doneSubs = subs.filter((s) => s.seen >= Math.min(30, s.total)).length;
      if (!doneSubs || !subs.length) return '';
      const need = Math.round((past / doneSubs) * (subs.length - doneSubs));
      const fin = addDays(now, need);
      return fin <= end ? `या वेगाने सर्व विषय ${dMr(fin)} ला पूर्ण — परीक्षेच्या ${mr(diff(fin, end))} दिवस आधी 👍` : `या वेगाने सर्व विषय ${dMr(fin)} ला पूर्ण होतील — रोज थोडा वेळ वाढवा`;
    })();
    return `
    ${head('परीक्षेपर्यंतचा मार्ग')}
    <main class="wrap gh-main">
      ${segs()}
      <div class="pl-cd"><span class="pl-cdn"><b>${mr(Math.max(left, 0))}</b><small>दिवस</small></span>
        <span class="grow"><small>लक्ष्य</small><b>${esc(plan.title || 'माझी परीक्षा')}</b><em>${dMr(end)}${plan.date ? '' : ' (अंदाजे)'} • विषय पाया ${mr(covered)}%</em></span></div>
      <div class="pl-road">
        ${PHASES.map((p, i) => {
          const [a, b] = phaseRange(i); const state = i < cur ? 'done' : i === cur ? 'now' : 'next';
          let pc = 0;
          if (state === 'done') pc = 100; else if (state === 'now') { const tot = Math.max(diff(a, b) + 1, 1); pc = Math.round((Math.max(diff(a, now), 0) / tot) * 100); }
          return `<div class="pl-ph ${state}"><span class="pl-phd">${state === 'done' ? ic('check') : mr(i + 1)}</span>
            <div class="pl-phb"><span class="pl-pht"><b>${p[0]} — ${p[1]}</b><em style="color:${p[4]}">${mr(pc)}%</em></span>
            <small>${dMr(a)} – ${dMr(b)}</small><span class="pl-phbar"><u style="width:${pc}%;background:${p[4]}"></u></span></div></div>`;
        }).join('')}
      </div>
      ${pace ? `<div class="pl-pace">${i3d('star')}<span>${pace}</span></div>` : ''}
    </main>
    ${x.tabbar()}`;
  }
  const segs = () => `<div class="seg pl-seg">${[['day', 'दिवस'], ['week', 'आठवडा'], ['road', 'परीक्षेपर्यंत']].map(([k, t]) => `<button class="${tab === k ? 'on' : ''}" data-act="pl-tab" data-v="${k}">${t}</button>`).join('')}</div>`;

  function view() {
    if (!has() || setup) return setupView();
    if (tab === 'week') return weekView();
    if (tab === 'road') return roadView();
    return dayView();
  }

  // ---- क्लिक ----
  function tickTo(d, id, on) { plan.ticks ||= {}; plan.ticks[d] ||= {}; if (on) plan.ticks[d][id] = 1; else delete plan.ticks[d][id]; save(); }
  async function click(act, el) {
    switch (act) {
      case 'pl-open': sel = ''; tab = 'day'; setup = null; addOpen = false; x.go('plan'); return true;
      case 'pl-tab': tab = el.dataset.v; x.render(); return true;
      case 'pl-day': sel = el.dataset.d; tab = 'day'; addOpen = false; if (x.view() !== 'plan') x.go('plan'); else x.render(); return true;
      case 'pl-edit': setup = null; setup = { date: plan.date, title: plan.title, hours: plan.hours, slots: [...plan.slots] }; x.render(); return true;
      case 'pl-s-date': setup.date = el.dataset.v; setup.title = el.dataset.t || (el.dataset.v ? setup.title : ''); x.render(); return true;
      case 'pl-s-hours': setup.hours = Number(el.dataset.v); x.render(); return true;
      case 'pl-s-slot': { const v = el.dataset.v; const s = setup.slots; if (s.includes(v)) { if (s.length > 1) s.splice(s.indexOf(v), 1); } else s.push(v); x.render(); return true; }
      case 'pl-make': {
        const fresh = !has();
        plan = { ...(has() ? plan : { custom: {}, ticks: {} }), exam: x.exam().id, date: setup.date, title: setup.title || (setup.date ? 'माझी परीक्षा' : ''), hours: setup.hours, slots: setup.slots, start: has() ? plan.start : today() };
        save(); setup = null; sel = ''; tab = 'day';
        x.toast(fresh ? 'तुमचा प्लॅन तयार! आजपासून सुरुवात 🎯' : 'प्लॅन अपडेट केला');
        x.render(); window.scrollTo(0, 0); return true;
      }
      case 'pl-tick': {
        const d = (x.view() === 'plan' ? sel : '') || today(); const id = el.dataset.id;
        const t = gen(d).find((q) => q.id === id); if (!t) return true;
        const on = !plan.ticks?.[d]?.[id];
        if (!on && isDone({ ...t, id: '__' }, d)) { x.toast('हे काम ॲपमध्ये पूर्ण झाले आहे'); return true; }
        tickTo(d, id, on); x.render(); return true;
      }
      case 'pl-restart': {
        if (!(await x.confirmBox('प्लॅन आजपासून नव्याने सुरू होईल. आधीच्या दिवसांचे ✓ व तुमची कामे पुसली जातील. पुढे जायचे?', 'हो, नव्याने सुरू करा', 'नको'))) return true;
        plan = { ...plan, start: today(), ticks: {}, custom: {}, date: setup ? setup.date : plan.date, title: setup?.title || plan.title, hours: setup?.hours || plan.hours, slots: setup?.slots || plan.slots };
        save(); setup = null; sel = ''; tab = 'day'; x.toast('प्लॅन आजपासून नव्याने सुरू'); x.render(); window.scrollTo(0, 0); return true;
      }
      case 'pl-clear': {
        if (!(await x.confirmBox('तुमचा प्लॅन, सर्व ✓ आणि तुम्ही जोडलेली कामे पुसली जातील. हे परत आणता येणार नाही. नक्की?', 'हो, पुसा', 'नको'))) return true;
        clear(); x.toast('प्लॅन पुसला'); x.go('home'); return true;
      }
      case 'pl-add': addOpen = true; x.render(); setTimeout(() => document.getElementById('pl-add-t')?.focus(), 50); return true;
      case 'pl-add-x': addOpen = false; x.render(); return true;
      case 'pl-del': { const d = sel || today(); plan.custom[d] = (plan.custom[d] || []).filter((c) => c.id !== el.dataset.id); save(); x.render(); return true; }
      case 'pl-carry': {
        const y = addDays(today(), -1); const list = missed(y); const d = today();
        plan.custom ||= {}; plan.custom[d] ||= [];
        for (const t of list) plan.custom[d].push({ id: `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, t: t.t.replace(/<[^>]+>/g, ''), mins: t.mins, moved: true, from: `${y}:${t.id}` });
        save(); x.toast(`${mr(list.length)} कामे आज हलवली`); x.render(); return true;
      }
      default: return false;
    }
  }
  function submit(form) {
    if (form.id === 'pl-add') {
      const t = (document.getElementById('pl-add-t')?.value || '').trim(); if (!t) return true;
      const m = Number(document.getElementById('pl-add-m')?.value || 30);
      const d = sel || today(); plan.custom ||= {}; (plan.custom[d] ||= []).push({ id: `c${Date.now().toString(36)}`, t, mins: m });
      save(); addOpen = false; x.render(); return true;
    }
    return false;
  }
  function change(el) {
    if (el.id === 'pl-date' && setup) { setup.date = el.value; setup.title = setup.title && examTarget()?.date === el.value ? setup.title : 'माझी परीक्षा'; x.render(); return true; }
    return false;
  }
  function clear() { plan = null; setup = null; sel = ''; tab = 'day'; addOpen = false; try { localStorage.removeItem(KEY); } catch (_) { /* ठीक */ } }
  return { clear, view, homeCard, nextTask, missionTask, datePills, click, submit, change, has, reset: () => { setup = null; addOpen = false; }, backTarget: () => (setup && has() ? null : 'home'), cancelSetup: () => { if (setup && has()) { setup = null; return true; } return false; } };
}
