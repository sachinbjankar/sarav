import '@fontsource/mukta/400.css';
import '@fontsource/mukta/600.css';
import '@fontsource/mukta/700.css';
import '@fontsource/mukta/800.css';
import '@fontsource/baloo-2/devanagari-700.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/devanagari-800.css';
import '@fontsource/baloo-2/latin-800.css';
import './style.css';
import './gulal-colors.css';
import './gulal.css';
import './polish.css'; // शेवटी: एकसारखे टॅब, बटणे, अक्षर-आकार

import { Capacitor } from '@capacitor/core';
import { SUBJECTS, EXAMS, QUESTIONS, loadBank, full, LV_MIX, examLevels, tagHas } from './questions.js';
import { store, today, ymd } from './store.js';
import { i3d } from './icons3d.js';
import { OWL_SVG, greeting, motto, owl, owlLine } from './mascot.js';
// नवीन रचनेत घुबडाऐवजी गुलाल चिन्हे; जुन्या रचनेत घुबड तसेच
const mascot = (mood) => (isLD() ? `<span class="gc-mood ${mood}">${mood === 'correct' ? i3d('trophy', 'sm') : i3d('clip', 'sm')}</span>` : owl(mood));
import { createNikal } from './nikal.js';
import { createTyping } from './typing.js';
import { createPlanner } from './planner.js';
import { createReels } from './reels.js';
import { createPrep } from './prep.js';
import { createMandal } from './mandal.js';
import { createCareer } from './career.js';
import { createPrize } from './prize.js';
import { createAcademy } from './academy.js';
import { createGad } from './gad.js';
import { reschedule, notifyCard, notifySettings, updateSetting, askPermission, permissionState, testNotification, onTap, syncTopics, markAsked, isNative, remind, unremind } from './notify.js';
import { syllabusTabs, syllabusBody, defaultSyllabus } from './syllabus.js';
import { loadNotices, noticesFor, nextFor, nextExam, noticesUpdated, noticeById } from './notices.js';
import { ic, sic } from './icons.js';
import { avatarOf, avSrc, goalLine, avatarPickerHtml } from './avatars.js';
import { subActive, refreshSub, buyPremium, restorePremium, manageSub, priceText, billingAvailable, subToken } from './billing.js';
import { PREMIUM } from './config.js';
import { captureReferrer, referredBy, claimDone, markClaimDone, deviceId, codeFor, inviteUrl, premUntil, setPremUntil, refDaysLeft, REF_DAYS, REF_MAX } from './referral.js';
import { initAds, showBanner, hideBanner, setAdAboveTabs, maybeInterstitial, afterQuestions, beforeReel, setAdFree, showRewarded, showBox, hideBox, boxSlotHtml, boxAdsOn } from './ads.js';
import { ADS as ADCFG } from './config.js';
import { QUIZ, APP, POINTS_PER_CORRECT } from './config.js';
import { backend } from './backend.js';
import { TRICKS, TRICK_COUNT } from './tricks.js';
import { createMapGame } from './mapgame.js';
import { createArcade } from './arcade.js';
import { maybeAskReview, checkForUpdate } from './playstore.js';
import { DISTRICTS, errText, scoreField } from './backend-common.js';
import { isLD, setTheme, applyTheme, brandName, brandTag, logoHtml, GULAL_SVG } from './theme.js';

applyTheme();

// ---------- मदतनीस ----------
const MR = '०१२३४५६७८९';
const mr = (n) => String(n).replace(/\d/g, (d) => MR[d]);
const LETTERS = ['१', '२', '३', '४'];
let byId = {};
const subj = Object.fromEntries(SUBJECTS.map((s) => [s.id, s]));
const examById = Object.fromEntries(EXAMS.map((e) => [e.id, e]));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MONTHS = ['जाने', 'फेब्रु', 'मार्च', 'एप्रि', 'मे', 'जून', 'जुलै', 'ऑग', 'सप्टें', 'ऑक्टो', 'नोव्हें', 'डिसें'];
const dateMr = (ms) => { const d = new Date(ms); return `${mr(d.getDate())} ${MONTHS[d.getMonth()]}`; };

function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}
function shuffle(arr, rand = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- स्थिती ----------
const app = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
let view = 'home';
let quiz = null;
let timer = null;
let reviewOnlyWrong = false;
let user = null;          // { uid, email, name }
let player = null;        // players/{uid} दस्तऐवज
let authMode = 'signup';
let authMsg = '';
let busy = false;
let rankPeriod = 'week';
let rankExam = '';
const rankCache = {};     // key → { at, list, mine }

const exam = () => examById[store.get().exam] || EXAMS[0];
const isMpscGat = (id) => id === 'grb' || id === 'grc';
const prep = createPrep({ exam: () => exam(), subj, poolOf: (sid) => xPool(sid), tabbar: () => tabbar(),
  mixOf: (id) => MOCK[id]?.mix, mockMins: (id) => MOCK[id]?.mins || 60,
  nextDays: () => { const n = nextExam(exam().id); return n && n.left !== null && n.left >= 0 ? n.left : null; },
  dailyDone: () => store.dailyFor(exam().id).date === today(),
  diagShort: () => { const d = diagLast(); return d ? `मागील: ${mr(d.score)}/३०` : '३० प्रश्न • ३० मिनिटे'; }, sylSection: () => {
  if (!sylId) sylId = defaultSyllabus(exam().id);
  return `<div class="syl-tabs">${syllabusTabs(exam().id).map((t) => `<button class="${t.id === sylId ? 'on' : ''} ${t.soon ? 'soon' : ''}" data-act="syl-tab" data-id="${t.id}">${esc(t.tab)}${t.soon ? ' <small>लवकरच</small>' : ''}</button>`).join('')}</div>
    ${mrHtml(syllabusBody(sylId))}`;
} });
const typing = createTyping({ go: (v) => go(v), render: () => render(), toast: (m) => toast(m), confirmBox: (...a) => confirmBox(...a), tabbar: () => tabbar(), ads: () => maybeInterstitial(0, 180) });
const mapgame = createMapGame({ go: (v) => go(v), render: () => render(), toast: (m) => toast(m), confirmBox: (...a) => confirmBox(...a), premiumOk: () => premiumOk(), view: () => view });
const arcade = createArcade({ addXp: (n) => store.addXp(n), level: (x) => userLevel(x), go: (v) => go(v), render: () => render(), toast: (m) => toast(m), confirmBox: (...a) => confirmBox(...a), premiumOk: () => premiumOk() });
const planner = createPlanner({ store, today, ymd, mr, mrT: (t) => mrT(t), esc, ic, i3d, exam: () => exam(), examBase: (e) => examBase(e), subj, subjectStats: (sid) => subjectStats(sid),
  pyqFor: (eid) => pyqFor(eid), pyqStats: () => pyqStats(), noticesFor: (id) => noticesFor(id), hasCa: () => !!caCur(), PER_TEST: QUIZ.PER_TEST,
  go: (v) => go(v), render: () => render(), toast: (m) => toast(m), tabbar: () => tabbar(), view: () => view, confirmBox: (...a) => confirmBox(...a) });
const reels = createReels({ backend, esc, mr, ic, i3d, beforeReel: () => beforeReel(), showBox, hideBox, boxSlotHtml, boxAdsOn, reelsPerAd: () => (ADCFG.REEL_BOX ? ADCFG.REELS_PER_AD : 0), user: () => user, playerName: () => player?.name || user?.name || '', view: () => view,
  go: (v) => go(v), render: () => render(), toast: (m) => toast(m), tabbar: () => tabbar(), confirmBox: (...a) => confirmBox(...a),
  shareText: (t) => shareText(t), appUrl: () => inviteUrl(user ? codeFor(user.uid) : ''), native: () => Capacitor.isNativePlatform() });
// 👥 मित्र मंडळ — मित्रांचा गट, रोजचे समान आव्हान, क्रमवारी व विषय-राजे (src/mandal.js)
const mandal = createMandal({
  backend, store, today, ymd, mr, esc, ic, i3d, sic, subj, EXAMS, examById, exam: () => exam(), user: () => user,
  playerName: () => player?.name || user?.name || '', go: (v) => go(v), back: () => back(), refresh: () => render(), view: () => view,
  toast: (m) => toast(m), confirmBox: (...a) => confirmBox(...a), tabbar: () => tabbar(), quiz: () => quiz, playUrl: 'https://play.google.com/store/apps/details?id=in.sachivapps.sarav',
  share: (t) => shareText(t),
  subjectOf: (id) => byId[id]?.s || '',
  // सर्व सदस्यांसाठी तेच प्रश्न: ठरावीक बीजावरून निवड, फक्त प्रश्न-id साठवले जातात
  makeIds: (eid, n, sid, seed) => { const e = examById[eid] || exam(); const r = seeded(seed); return (sid ? fromSubject(e, sid, n, r) : balanced(e, n, r, false)).map((q) => q.id).filter((id) => byId[id]); },
  pyqList: (eid) => pyqFor(eid).filter((p) => !p.model && !p.draft),
  loadPyq: () => (pyqIndex.length ? Promise.resolve() : loadPyqIndex()),
  startChallenge: (ctx) => startMandal(ctx),
});
// 🎓 गुलाल अकॅडमी — संपूर्ण लेक्चर्स (src/academy.js, cloud/academy)
const academy = createAcademy({ mr, esc, ic, i3d, backend, subj, subToken, premiumOk: () => premiumOk(), isAdmin: () => !!user && reels.isAdmin(), view: () => view,
  go: (v) => go(v), back: () => back(), render: () => render(), toast: (t) => toast(t), tabbar: () => tabbar(), confirmBox: (...a) => confirmBox(...a) });
// 🧭 करिअर मार्ग — वय व शिक्षणानुसार कोणत्या सरकारी परीक्षा (src/career.js, public/career.json)
const career = createCareer({
  mr, esc, ic, i3d, view: () => view, go: (v) => go(v), render: () => render(), tabbar: () => (store.get().exam ? tabbar() : ''),
  localJson: (p) => localJson(p), remoteJson: (p, m) => remoteJson(p, m), share: (t) => shareText(t), toast: (m) => toast(m), remind: (...a) => remind(...a), unremind: (id) => unremind(id),
  practise: (id) => { if (store.get().exam !== id) { store.setExam(id); rankExam = ''; syncProgress(); toast(`${examById[id].name} निवडली`); } go('home'); },
});
const careerRow = () => `<button class="cr-row" data-act="cr-open">${i3d('map')}<span class="grow"><b>करिअर मार्ग</b><small>तुमच्या वय व शिक्षणावर कोणत्या सरकारी परीक्षा देता येतील?</small></span>${ic('chev')}</button>`;
// 🎁 साप्ताहिक बक्षीस — LIVE टेस्टचा पहिला क्रमांक (src/prize.js, public/prize.json)
const prize = createPrize({
  mr, esc, ic, i3d, backend, view: () => view, go: (v) => go(v), render: () => render(), tabbar: () => tabbar(), user: () => user, deviceId: () => deviceId(),
  playerName: () => player?.name || user?.name || '', playerDist: () => player?.dist || '', localJson: (p) => localJson(p), remoteJson: (p, m) => remoteJson(p, m),
});
// 🏰 गड सर करा — प्रश्न सोडवून मशाली पेटवत गड चढा (src/gad.js)
const gad = createGad({
  mr, esc, mrT: (t) => mrD(t), toast: (m) => toast(m), examId: () => exam().id,
  subjects: () => exam().subjects.map((sid) => ({ sid, n: { panchayat: 'पंचायत राज', paryavaran: 'पर्यावरण', csat: 'CSAT', buddhimatta: 'बुद्धिमत्ता' }[sid] || subj[sid].name })),
  // कार्डात मावतील असेच छोटे प्रश्न
  question: (sid) => {
    const e = exam(); let best = null;
    for (let t = 0; t < 8; t++) {
      const list = (sid ? fromSubject(e, sid, 8) : balanced(e, 8)).map(full).filter((q) => q?.o?.length === 4 && !/<[a-z]/i.test(q.q));
      const ok = list.find((q) => q.q.length <= 120 && !q.q.includes('\n') && q.o.every((o) => String(o).length <= 42));
      if (ok) return ok;
      best = best || list.sort((a, b) => a.q.length - b.q.length)[0] || null;
    }
    return best;
  },
  record: (q, ok) => { store.record(q.id, ok, q.s); },
  share: (n) => shareText(`🏰 मी 'गुलाल' ॲपमध्ये ${mr(n)} ${n > 1 ? 'गड सर केले' : 'गड सर केला'}! प्रश्न सोडवा, मशाली पेटवा आणि तुम्हीही गड चढा.\n${inviteUrl(user ? codeFor(user.uid) : '')}`),
});
const nikal = createNikal({ backend, go: (v) => go(v), render: () => render(), toast: (m) => toast(m), confirmBox: (...a) => confirmBox(...a), exam, tabbar: () => tabbar(), user: () => user, noticeById });

// ---------- विषय व प्रश्नसंच ----------
const baseIds = (sid) => subj[sid].pool || [sid];
const poolCache = new Map();
const poolOf = (sid) => {
  if (!poolCache.has(sid)) { const b = baseIds(sid); poolCache.set(sid, QUESTIONS.filter((q) => b.includes(q.s))); }
  return poolCache.get(sid);
};
const examBase = (e) => [...new Set(e.subjects.flatMap(baseIds))];
// परीक्षेच्या पातळीचेच प्रश्न: उदा. पोलीस भरतीत कठीण (स्तर ३) नाहीत, राज्यसेवेत सोपे (स्तर १) नाहीत
const xPool = (sid, e = exam()) => {
  const key = `x:${e.id}:${sid}`;
  if (!poolCache.has(key)) { const lv = examLevels(e.id); const all = poolOf(sid); const f = all.filter((q) => lv.includes(q.lv || 1)); poolCache.set(key, f.length ? f : all); }
  return poolCache.get(key);
};
const examPool = (e) => {
  const key = `exam:${e.id}`;
  if (!poolCache.has(key)) poolCache.set(key, [...new Set(e.subjects.flatMap((sid) => xPool(sid, e)))]);
  return poolCache.get(key);
};
// स्तरांचा मार्ग प्रत्येक परीक्षेसाठी वेगळा
const pk = (sid) => `${exam().id}:${sid}`;

const lvPool = (sid, lv) => {
  const key = `${sid}#${lv}`;
  if (!poolCache.has(key)) poolCache.set(key, poolOf(sid).filter((q) => (q.lv || 1) === lv));
  return poolCache.get(key);
};
function drawLv(e, rand) {
  const w = LV_MIX[e.id] || [0.5, 0.3, 0.2];
  let x = rand() * (w[0] + w[1] + w[2]);
  for (let k = 0; k < 3; k++) { x -= w[k]; if (x <= 0) return k + 1; }
  return 3;
}
// एका विषयातून परीक्षेच्या काठिण्यानुसार एक प्रश्न
function pickOne(e, sid, used, rand, prefer) {
  for (let t = 0; t < 3; t++) {
    const lv = drawLv(e, rand);
    const pool = lvPool(sid, lv).length ? lvPool(sid, lv) : xPool(sid, e);
    const cand = prefer ? prioritised(sampleOf(pool, 300, rand), 40) : sampleOf(pool, 40, rand);
    const q = cand.find((x) => !used.has(x.id));
    if (q) return q;
  }
  return null;
}
// मोठ्या यादीतून झटपट नमुना
function sampleOf(pool, n, rand = Math.random) {
  if (pool.length <= n) return shuffle(pool, rand);
  const out = new Set();
  while (out.size < n) out.add(pool[Math.floor(rand() * pool.length)]);
  return [...out];
}

// परीक्षेच्या सर्व विषयांतून समतोल प्रश्न
function balanced(e, n, rand = Math.random, prefer = true) {
  const order = shuffle(e.subjects, rand);
  const used = new Set();
  const out = [];
  for (let i = 0; out.length < n && i < n * 4; i++) {
    const q = pickOne(e, order[i % order.length], used, rand, prefer);
    if (q) { used.add(q.id); out.push(q); }
  }
  return shuffle(out, rand);
}
function fromSubject(e, sid, n, rand = Math.random) {
  const used = new Set();
  const out = [];
  for (let i = 0; out.length < n && i < n * 4; i++) {
    const q = pickOne(e, sid, used, rand, true);
    if (q) { used.add(q.id); out.push(q); }
  }
  return out;
}

// सराव पेपर: प्रत्यक्ष परीक्षेसारखी विषयनिहाय प्रश्नसंख्या (अंदाजे) व एकूण वेळ
const MOCK = {
  mpsc: { mins: 120, neg: 0.25, note: 'सामान्य अध्ययन पेपर १ (२०२३ च्या पेपरनुसार विभागणी)', mix: { itihas: 15, paryavaran: 7, bhugol: 13, vidnyan: 20, arthashastra: 15, rajyaghatana: 15, samanya: 15 } },
  grb: { mins: 60, neg: 0.25, note: 'गट-ब संयुक्त पूर्व परीक्षेसारखा (अंदाजे विभागणी)', mix: { itihas: 13, bhugol: 13, rajyaghatana: 13, arthashastra: 12, vidnyan: 13, samanya: 12, ganit: 12, buddhimatta: 12 } },
  grc: { mins: 60, neg: 0.25, note: 'गट-क संयुक्त पूर्व परीक्षेसारखा (अंदाजे विभागणी)', mix: { itihas: 13, bhugol: 13, rajyaghatana: 13, arthashastra: 12, vidnyan: 13, samanya: 12, ganit: 12, buddhimatta: 12 } },
  police: { mins: 90, neg: 0, note: 'प्रत्येक विषय २५ प्रश्न', mix: { marathi: 25, ganit: 25, buddhimatta: 25, gk: 25 } },
  talathi: { mins: 120, neg: 0, note: 'मराठी, इंग्रजी, सामान्य ज्ञान, बौद्धिक चाचणी (प्रत्येकी २५)', mix: { marathi: 25, english: 25, gk: 20, mahsul: 5, ganit: 12, buddhimatta: 13 } },
  zp: { mins: 120, neg: 0, note: 'मराठी, इंग्रजी, सामान्य ज्ञान, बौद्धिक चाचणी (प्रत्येकी २५)', mix: { marathi: 25, english: 25, gk: 20, panchayat: 5, ganit: 12, buddhimatta: 13 } },
};

function buildItems(questions, rand = Math.random) {
  return questions.map(full).map((q) => {
    const order = shuffle([0, 1, 2, 3], rand);
    return { q, opts: order.map((k) => q.o[k]), correct: order.indexOf(0) };
  });
}

// ---------- स्तर (Duolingo-सारखा मार्ग) ----------
const UNIT_NAMES = ['सुरुवात', 'पाया पक्का', 'सराव वाढवा', 'आत्मविश्वास', 'वेग व अचूकता', 'परीक्षा तयारी', 'तज्ज्ञ'];
const PER_UNIT = 8;
const levelCache = new Map();
// सोप्या प्रश्नांपासून कठीण प्रश्नांकडे: लहान संख्या व छोटे प्रश्न आधी
function difficulty(q) {
  const digits = (q.q.match(/[०-९0-9]/g) || []).length;
  const optLen = q.o.reduce((a, o) => a + String(o).length, 0) / 4;
  return digits * 1.2 + q.q.length / 30 + optLen / 12;
}
function levelPool(sid) {
  const e = exam();
  const ck = `${e.id}:${sid}`;
  if (!levelCache.has(ck)) {
    const groups = {};
    for (const q of xPool(sid, e)) (groups[q.s] ||= []).push(q);
    const lists = Object.entries(groups).map(([s, list]) => {
      const byLv = {};
      // प्रत्येक स्तरात सोप्याकडून कठीणकडे; मग परीक्षेच्या काठिण्य-प्रमाणानुसार गुंफण
      for (const lv of examLevels(e.id)) {
        const out = (byLv[lv] = []);
        const part = list.filter((q) => (q.lv || 1) === lv);
        const gen = part.filter((q) => q.v);
        const fixed = part.filter((q) => !q.v).sort((a, b) => difficulty(a) - difficulty(b) || (a.id < b.id ? -1 : 1));
        const r = rng(`band-${s}-${lv}`);
        const banded = [];
        for (let k = 0; k < fixed.length; k += 40) banded.push(...shuffle(fixed.slice(k, k + 40), r));
        const genMix = gen.length > 400 && gen[0].g === 'cx' ? shuffle(gen, r) : gen;
        for (let k = 0; k < Math.max(genMix.length, banded.length); k++) { if (k < banded.length) out.push(banded[k]); if (k < genMix.length) out.push(genMix[k]); }
      }
      // उदा. पोलीस: ४ पैकी ३ सोपे; गट-ब: मध्यम-कठीण जास्त; राज्यसेवा: कठीण जास्त
      const w = LV_MIX[e.id] || [1, 1, 1];
      const lvs = Object.keys(byLv).map(Number).filter((lv) => byLv[lv].length);
      const pos = Object.fromEntries(lvs.map((lv) => [lv, 0]));
      const acc = Object.fromEntries(lvs.map((lv) => [lv, 0]));
      const out = [];
      const total = lvs.reduce((t, lv) => t + byLv[lv].length, 0);
      while (out.length < total) {
        const live = lvs.filter((lv) => pos[lv] < byLv[lv].length);
        const sum = live.reduce((t, lv) => t + (w[lv - 1] || 0.01), 0);
        live.forEach((lv) => { acc[lv] += (w[lv - 1] || 0.01); });
        const pick = live.reduce((m, lv) => (acc[lv] > acc[m] ? lv : m), live[0]);
        acc[pick] -= sum;
        out.push(byLv[pick][pos[pick]++]);
      }
      return out;
    });
    const p = [];
    const total = lists.reduce((a, l) => a + l.length, 0);
    for (let k = 0; p.length < total; k++) for (const l of lists) if (k < l.length) p.push(l[k]);
    levelCache.set(ck, p);
  }
  return levelCache.get(ck);
}
const levelCount = (sid) => Math.floor(levelPool(sid).length / QUIZ.PER_TEST);
const isChest = (idx) => idx % 4 === 3;
const unitName = (u) => (u < UNIT_NAMES.length ? UNIT_NAMES[u] : `${UNIT_NAMES[UNIT_NAMES.length - 1]} ${mr(u - UNIT_NAMES.length + 2)}`);
const starsFor = (score, total) => { const p = score / total; return p >= 1 ? 3 : p >= 0.8 ? 2 : p >= 0.6 ? 1 : 0; };

// एकूण स्तर (XP वरून): स्तर L साठी लागणारे XP = ५० × L × (L − १) / २
const xpFor = (L) => (50 * L * (L - 1)) / 2;
function userLevel(xp = store.get().xp || 0) {
  let L = 1;
  while (xpFor(L + 1) <= xp) L++;
  return { L, cur: xp - xpFor(L), need: xpFor(L + 1) - xpFor(L) };
}

function prioritised(pool, n = QUIZ.PER_TEST) {
  const ans = store.get().ans;
  const unseen = shuffle(pool.filter((q) => !ans[q.id]));
  if (unseen.length >= n) return unseen.slice(0, n);
  const wrong = shuffle(pool.filter((q) => ans[q.id] && !ans[q.id].last));
  const rest = shuffle(pool.filter((q) => ans[q.id] && ans[q.id].last));
  return [...unseen, ...wrong, ...rest].slice(0, n);
}

function dailyQuestions(e) {
  const rand = rng(`daily-${e.id}-${today()}`);
  return buildItems(balanced(e, QUIZ.PER_TEST, rand, false), rand);
}

const wrongQuestions = (e) => {
  const ans = store.get().ans;
  return examPool(e).filter((q) => ans[q.id] && !ans[q.id].last);
};

let sylId = null;
async function shareText(text) {
  try {
    if (Capacitor.isNativePlatform()) { const { Share } = await import('@capacitor/share'); await Share.share({ text }); }
    else if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); toast('संदेश कॉपी झाला — WhatsApp वर पेस्ट करा'); }
  } catch (_) { /* रद्द */ }
}
// ---------- 🎁 मित्रांना आमंत्रण ----------
const PLAY_URL = 'https://play.google.com/store/apps/details?id=in.sachivapps.sarav';
async function shareInvite() {
  const text = `मी MPSC, तलाठी व पोलीस भरतीची तयारी ‘गुलाल’ अ‍ॅपवर करतोय 📚\n✅ रोज नवीन प्रश्नमंजुषा\n✅ मागील वर्षांच्या प्रश्नपत्रिका — स्पष्टीकरणासह\n✅ निकालापूर्वी निकाल — परीक्षेनंतर लगेच अंदाजित गुण व रँक\n✅ टायपिंग सराव\nसगळे मोफत! तूही या लिंकवरून डाउनलोड कर 👇\n${inviteUrl(user ? codeFor(user.uid) : '')}`;
  try {
    if (Capacitor.isNativePlatform()) { const { Share } = await import('@capacitor/share'); await Share.share({ text }); }
    else if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); toast('संदेश कॉपी झाला — WhatsApp वर पेस्ट करा'); }
  } catch (_) { /* रद्द */ }
}

// ---------- चाचणी ----------
// कमकुवत विषय शोध: परीक्षेतील सर्वाधिक वजनाचे ६ विषय
const diagSubjects = (e) => {
  const mix = Object.entries(MOCK[e.id]?.mix || {}).filter(([sid]) => subj[sid]);
  const pri = (sid) => (sid === 'ganit' || sid === 'buddhimatta' ? 1 : 0); // गणित व बुद्धिमत्ता नेहमी
  return mix.map((x, i) => [...x, i]).sort((a, b) => pri(b[0]) - pri(a[0]) || b[1] - a[1] || a[2] - b[2]).slice(0, 6).map(([sid]) => sid);
};
// ३० प्रश्न: ६ विषय असल्यास प्रत्येकी ५; कमी विषय असल्यास ३० प्रश्न समान वाटून
const diagCounts = (list) => list.map((_, i) => Math.floor(30 / list.length) + (i < 30 % list.length ? 1 : 0));
const DIAG_KEY = 'sarav.diag';
const diagLast = () => { try { return JSON.parse(localStorage.getItem(DIAG_KEY) || '{}')[exam().id] || null; } catch (_) { return null; } };
function diagScores() {
  const by = {};
  quiz.items.forEach((it, k) => { if (!it.dsid) return; const b = (by[it.dsid] ||= { sid: it.dsid, r: 0, n: 0 }); b.n += 1; if (quiz.answers[k]?.ok) b.r += 1; });
  return Object.values(by).sort((a, b) => a.r / a.n - b.r / b.n);
}
function diagBox() {
  const rows = diagScores();
  return `<section class="diag-res"><h3>${ic('chart', 'il')} विषयनिहाय निकाल</h3>
    ${rows.map((x, i) => { const s = subj[x.sid]; const p = Math.round((x.r / x.n) * 100); const c = p < 50 ? '#C8322B' : p < 70 ? '#E9731B' : '#1F8A4C';
      return `<button class="diag-row ${i < 2 && p < 70 ? 'weak' : ''}" data-act="path" data-sid="${x.sid}"><span class="dr-n">${sic(s.id, 'il')} ${esc(s.name)}</span><i class="pw-bar"><i style="width:${p}%;background:${c}"></i></i><b>${mr(x.r)}/${mr(x.n)}</b></button>`; }).join('')}
    <p class="muted small">${rows.filter((x) => x.r / x.n < 0.7).length ? `सर्वात कमकुवत: <b>${rows.filter((x) => x.r / x.n < 0.7).slice(0, 2).map((x) => esc(subj[x.sid].name)).join(', ')}</b> — विषयावर टॅप करून थेट सराव सुरू करा.` : 'सर्व विषयांत ७०% पेक्षा जास्त — छान! पुढचे धडे सोडवा.'}</p></section>`;
}
function saveDiag() {
  try {
    const all = JSON.parse(localStorage.getItem(DIAG_KEY) || '{}');
    all[quiz.exam] = { at: Date.now(), score: quiz.answers.filter((a) => a?.ok).length, rows: diagScores().map((x) => [x.sid, x.r, x.n]) };
    localStorage.setItem(DIAG_KEY, JSON.stringify(all));
  } catch (_) { /* ठीक */ }
}

function startQuiz(mode, sid, lvl, learn = false) {
  const e = exam();
  let items;
  let title;
  let retry = false;
  if (mode === 'level') {
    const idx = Number(lvl);
    const rand = rng(`${sid}-L${idx}-${Date.now()}`);
    items = buildItems(levelPool(sid).slice(idx * QUIZ.PER_TEST, (idx + 1) * QUIZ.PER_TEST), rand);
    title = `${subj[sid].name} • धडा ${mr(idx + 1)}`;
    retry = !!store.pathOf(pk(sid)).st[idx];
  } else if (mode === 'daily') {
    items = dailyQuestions(e);
    title = 'आजची प्रश्नमंजुषा';
    retry = store.dailyFor(e.id).date === today();
  } else if (mode === 'subject') {
    items = buildItems(fromSubject(e, sid, QUIZ.PER_TEST));
    title = subj[sid].name;
  } else if (mode === 'mock') {
    const m = MOCK[e.id];
    const used = new Set();
    const qs = [];
    for (const [s2, n] of Object.entries(m.mix)) {
      for (const q of fromSubject(e, s2, n)) if (!used.has(q.id)) { used.add(q.id); qs.push(q); }
    }
    items = buildItems(qs);
    title = `${e.short} सराव पेपर`;
  } else if (mode === 'diag') {
    // कमकुवत विषय शोध चाचणी: परीक्षेच्या ६ प्रमुख विषयांतून प्रत्येकी ५ प्रश्न
    const used = new Set(); const qs = []; const tag = {};
    const dl = diagSubjects(e); const dc = diagCounts(dl);
    for (const [k, s2] of dl.entries()) {
      for (const q of fromSubject(e, s2, dc[k])) if (!used.has(q.id)) { used.add(q.id); qs.push(q); tag[q.id] = s2; }
    }
    items = buildItems(qs);
    items.forEach((it) => { it.dsid = tag[it.q.id]; });
    title = 'कमकुवत विषय शोध चाचणी';
  } else if (mode === 'wrong') {
    items = buildItems(shuffle(wrongQuestions(e)).slice(0, QUIZ.PER_TEST));
    title = 'चुकलेल्या प्रश्नांचा सराव';
  } else if (mode === 'saved') {
    items = buildItems(shuffle(store.get().saved.map((id) => byId[id]).filter(Boolean)).slice(0, QUIZ.PER_TEST));
    title = 'जतन केलेले प्रश्न';
  } else {
    items = buildItems(balanced(e, QUIZ.PER_TEST));
    title = 'मिश्र सराव चाचणी';
  }
  if (!items.length) return startQuiz('mixed');
  // रँकिंगचे गुण: आजची प्रश्नमंजुषा (पहिल्यांदा), विषय चाचणी व मिश्र चाचणी
  const ranked = (mode === 'daily' && !retry) || (mode === 'level' && !retry) || mode === 'subject' || mode === 'mixed';
  const mock = mode === 'mock' ? MOCK[e.id] : mode === 'diag' ? { mins: 30, neg: MOCK[e.id]?.neg || 0, note: 'प्रत्येक विषयातून सारखे प्रश्न • ३० मिनिटे' } : null;
  quiz = {
    mode, sid, title, items, retry, ranked, exam: e.id, lvl: Number(lvl), mock, learn: !!(mock && learn),
    deadline: mock ? Date.now() + mock.mins * 60000 : 0,
    i: 0,
    answers: items.map(() => null),
    removed: items.map(() => []),
    fifty: QUIZ.FREE_FIFTY_FIFTY,
    left: QUIZ.SECONDS_PER_Q,
    started: Date.now(),
  };
  go('quiz');
}

const clock = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(t / 3600); const m = Math.floor((t % 3600) / 60); const sec = t % 60; return `${h ? `${mr(h)}:` : ''}${mr(String(m).padStart(h ? 2 : 1, '0'))}:${mr(String(sec).padStart(2, '0'))}`; };
function startTimer() {
  if (quiz && quiz.mock) {
    if (quiz.learn) return;
    if (timer) return;
    timer = setInterval(() => {
      if (!quiz || !quiz.mock) return stopTimer();
      const left = quiz.deadline - Date.now();
      const el = document.getElementById('timer');
      if (el) el.textContent = clock(left);
      if (left <= 0) { stopTimer(); toast('वेळ संपली — पेपर जमा केला'); finish(); }
    }, 1000);
    return;
  }
  stopTimer();
  quiz.left = QUIZ.SECONDS_PER_Q;
  timer = setInterval(() => {
    if (!quiz || quiz.answers[quiz.i]) return stopTimer();
    quiz.left--;
    const el = document.getElementById('timer');
    if (el) {
      el.textContent = mr(quiz.left);
      el.parentElement.classList.toggle('low', quiz.left <= 10);
      el.parentElement.style.setProperty('--p', quiz.left / QUIZ.SECONDS_PER_Q);
    }
    if (quiz.left <= 0) answer(-1);
  }, 1000);
}
function stopTimer() { if (timer) clearInterval(timer); timer = null; }
function startTimerKeep() { const keep = quiz.left; startTimer(); quiz.left = keep; }

function answer(choice) {
  if (quiz && quiz.mock) {
    const it = quiz.items[quiz.i];
    if (quiz.learn && quiz.answers[quiz.i]) return;
    quiz.answers[quiz.i] = { choice, ok: choice === it.correct };
    if (quiz.learn && navigator.vibrate && choice !== it.correct) navigator.vibrate(60);
    render(true);
    return;
  }
  if (!quiz || quiz.answers[quiz.i]) return;
  stopTimer();
  const it = quiz.items[quiz.i];
  const ok = choice === it.correct;
  quiz.answers[quiz.i] = { choice, ok };
  store.record(it.q.id, ok, it.q.s);
  if (navigator.vibrate && !ok) navigator.vibrate(60);
  render();
}

function removeTwo() {
  const it = quiz.items[quiz.i];
  return shuffle([0, 1, 2, 3].filter((k) => k !== it.correct)).slice(0, 2);
}

async function useFifty() {
  if (!quiz || quiz.answers[quiz.i] || quiz.removed[quiz.i].length) return;
  if (quiz.fifty <= 0) {
    const ok = await confirmBox('५०:५० वापरण्यासाठी एक छोटी जाहिरात पहा?', 'जाहिरात पहा', 'नको');
    if (!ok) return;
    stopTimer();
    const got = await showRewarded();
    if (got) quiz.removed[quiz.i] = removeTwo(); else toast('जाहिरात पूर्ण झाली नाही');
    render(true);
    startTimerKeep();
    return;
  }
  quiz.fifty--;
  quiz.removed[quiz.i] = removeTwo();
  render(true);
}

async function next(early = false) {
  if (!early && quiz.i < quiz.items.length - 1) { quiz.i++; go('quiz'); return; }
  if (quiz.mock && !quiz.learn) {
    const left = quiz.answers.filter((a) => !a).length;
    if (!(await confirmBox(left ? `${mr(left)} प्रश्न अजून सोडवायचे आहेत. पेपर जमा करायचा?` : 'पेपर जमा करायचा?', 'हो, जमा करा', 'नाही'))) return;
  }
  finish();
}
function prev() { if (quiz && quiz.i > 0) { quiz.i--; go('quiz'); } }

async function finish() {
  if (quiz?.mode === 'diag') saveDiag();
  stopTimer();
  if (quiz.mock) { trackQ(); quiz._ti = null; }
  if (quiz.mock) {
    quiz.items.forEach((it, k) => { const a = quiz.answers[k]; if (!a) return; if (quiz.pyq || quiz.pool) store.logDay(a.ok, it.q.s); else store.record(it.q.id, a.ok, it.q.s); });
    const wrongN = quiz.answers.filter((a) => a && !a.ok).length;
    quiz.net = Math.round((quiz.answers.filter((a) => a && a.ok).length - wrongN * quiz.mock.neg) * 100) / 100;
  }
  const score = quiz.answers.filter((a) => a && a.ok).length;
  quiz.score = score;
  if (quiz.mode === 'wmock' && !quiz.learn) {
    const ms = mockStats(); const cur = ms[quiz.week] || { best: -999, n: 0 };
    ms[quiz.week] = { best: Math.max(cur.best, quiz.net), n: cur.n + 1, last: quiz.net, total: quiz.items.length };
    try { localStorage.setItem(MOCK_KEY, JSON.stringify(ms)); } catch (_) { /* ignore */ }
  }
  if (quiz.pyq && !quiz.learn) {
    const st = pyqStats();
    const cur = st[quiz.pyq] || { best: 0, n: 0 };
    st[quiz.pyq] = { best: Math.max(cur.best, score), n: cur.n + 1, last: score, at: Date.now() };
    try { localStorage.setItem(PYQ_KEY, JSON.stringify(st)); } catch (_) { /* ignore */ }
  }
  quiz.secs = Math.round((Date.now() - quiz.started) / 1000);
  if (quiz.mode === 'wmock' && !quiz.learn) prize.submit(quiz);
  quiz.pts = quiz.ranked ? score * POINTS_PER_CORRECT : 0;
  let xp = score * POINTS_PER_CORRECT;
  if (quiz.mode === 'level') {
    quiz.stars = starsFor(score, quiz.items.length);
    const before = store.pathOf(pk(quiz.sid)).st[quiz.lvl] || 0;
    if (quiz.stars > 0) store.completeLevel(pk(quiz.sid), quiz.lvl, quiz.stars);
    if (quiz.stars > before) xp += 20 + (isChest(quiz.lvl) && !before ? 30 : 0);
    quiz.chest = isChest(quiz.lvl) && quiz.stars > 0 && !before;
  }
  const [x0, x1] = store.addXp(xp);
  quiz.xp = xp;
  quiz.levelUp = userLevel(x1).L > userLevel(x0).L ? userLevel(x1).L : 0;
  if (!quiz.learn && quiz.items.length >= 10 && score / quiz.items.length >= 0.7) setTimeout(maybeAskReview, 2500);
  store.finishTest({
    exam: quiz.exam, mode: quiz.mode, sid: quiz.sid || '', title: quiz.title,
    score, total: quiz.items.length, secs: quiz.secs, pts: quiz.pts, retry: quiz.retry,
  });
  if (quiz.pts > 0) {
    store.queueScore(quiz.exam, quiz.pts);
    delete rankCache[`${quiz.exam}-week`];
    delete rankCache[`${quiz.exam}-all`];
    flushScores();
  }
  syncProgress();
  if (quiz.mandal) mandal.submit(quiz);
  await afterQuestions(quiz.items.length);
  go('result');
  refreshNotify();
  setTimeout(maybeAskNotify, 1500);
}

// ---------- खाते: गुण व प्रगती Firebase मध्ये ----------
let flushing = false;
async function flushScores() {
  if (!user || flushing) return;
  flushing = true;
  let denied = 0;
  try {
    let p;
    while (user && (p = store.takePending())) {
      try {
        await backend.addScore(user.uid, p.exam, p.pts);
        store.dropPending();
        denied = 0;
        if (store.takePending()) await sleep(31000); // सर्व्हर दर ३० सेकंदाला एकदाच गुण घेतो
      } catch (err) {
        if (err?.code === 'permission-denied' && denied < 2) { denied++; await sleep(31000); continue; }
        if (err?.code === 'permission-denied') { store.dropPending(); denied = 0; continue; }
        break; // इंटरनेट नाही: पुढच्या वेळी पाठवू
      }
    }
    if (user) player = await backend.getPlayer(user.uid);
    if (view === 'me' || view === 'rank') render();
  } catch (_) { /* पुढच्या वेळी */ }
  flushing = false;
}

let syncTimer = null;
function syncProgress() {
  if (!user) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => backend.saveProgress(user.uid, store.cloudCopy()).catch(() => {}), 1500);
}

// प्रोफाइल वाचताना आमंत्रणातून मिळालेली प्रीमियम मुदत या फोनवर जतन
{ const gp = backend.getPlayer.bind(backend); backend.getPlayer = async (uid) => { const p = await gp(uid); if (p && user && uid === user.uid) setPremUntil(p.premUntil || 0); return p; }; }

// मित्राच्या लिंकवरून आलेल्या नवीन खात्याचा दावा → आमंत्रण देणाऱ्याला +५ दिवस
async function claimPendingReferral() {
  const r = referredBy();
  if (!user || !r || claimDone()) return;
  const res = await backend.claimReferral(r.code, deviceId());
  if (res?.ok) { markClaimDone(); toast(`मित्राच्या आमंत्रणाची नोंद झाली — त्यांना ${mr(REF_DAYS)} दिवस प्रीमियम मिळतील`); }
  else if (['used', 'self', 'device', 'old', 'max', 'code'].includes(res?.reason)) markClaimDone(); // पुन्हा प्रयत्न नको
}

backend.onAuth(async (u) => {
  user = u;
  player = null;
  if (!u) setPremUntil(0);
  if (u) {
    try {
      store.merge(await backend.loadProgress(u.uid));
      player = await backend.getPlayer(u.uid);
      if (!player) {
        // नवीन खाते तयार होत असताना प्रोफाइल थोड्या वेळात येते; तरीही नसेल तर तयार करा
        await sleep(5000);
        player = user && user.uid === u.uid ? await backend.getPlayer(u.uid) : player;
      }
      if (!player && user && user.uid === u.uid) {
        await backend.createPlayer(u.uid, (u.name || 'विद्यार्थी').slice(0, 30).padEnd(2, '.'), '');
        player = await backend.getPlayer(u.uid);
      }
      try { await backend.ensureRefCode(u.uid); } catch (_) { /* पुढच्या वेळी */ }
      mandal.refreshMine().then(() => { if (view === 'home' || mandal.isMandal(view)) render(); });
      await claimPendingReferral();
      syncProgress();
      flushScores();
      prize.flush();
    } catch (_) { /* ऑफलाइन */ }
  }
  prize.load();
  await reels.refreshAdmin();
  setAdFree(premiumOk);
  if (['me', 'rank', 'auth', 'home', 'reel-add', 'academy'].includes(view)) {
    if (view === 'auth' && u) go('me'); else render();
  }
});

// ---------- नेव्हिगेशन ----------
// जाहिरात फक्त निवडक पानांवर — मुख्य पान, सराव, मी, विषय-मार्ग, तयारी व प्रश्न सोडवताना स्क्रीन मोकळी
const AD_VIEWS = new Set(['pyq', 'exams', 'result', 'review', 'nikal', 'ca', 'arcade']);
const syncBanner = (v) => { if (AD_VIEWS.has(v) && !arcade.inGame(v)) showBanner(); else hideBanner(); };
// मागे जाण्याचा मार्ग: कुठून आलो ते पान, स्क्रोलची जागा व (मेनूतून आलो असल्यास) मेनू लक्षात ठेवतो
let trail = [];
let navDr = null; // मेनूमधून उघडले असल्यास मेनूची स्क्रोल-जागा
const NO_TRAIL = new Set(['quiz', 'auth', 'welcome', 'nikal-entry', 'typing-run', 'md-new', 'md-join', 'md-ch', 'reel-add', 'ac-edit', 'mg-play', 'ar-tf', 'ar-pairs', 'ar-posts']);
function go(v, how = '') {
  if (v !== view && how !== 'back') {
    const at = trail.findIndex((x) => x.v === v);
    if (v === 'home') trail = [];
    else if (how === 'tab') trail = [{ v: 'home', y: 0 }];
    else if (at >= 0) trail = trail.slice(0, at);
    else if (!NO_TRAIL.has(view) && booted) trail.push({ v: view, y: window.scrollY, dr: navDr });
  }
  navDr = null;
  if (v === 'quiz') document.querySelectorAll('.toast').forEach((x) => x.remove());
  view = v;
  syncBanner(v);
  render();
  window.scrollTo(0, 0);
  if (v === 'quiz') startTimer();
  if (v === 'rank') loadRank();
}

// आधीच्या पानावर त्याच जागी परत; मार्ग नसेल तर ठरलेले पान
function goBack(fallback = 'home') {
  let p = trail.pop();
  while (p && (p.v === view || ((p.v === 'result' || p.v === 'review') && !quiz))) p = trail.pop();
  if (!p) return go(fallback, 'back');
  go(p.v, 'back');
  const put = () => { if (view === p.v) window.scrollTo(0, p.y); };
  put(); requestAnimationFrame(put); setTimeout(put, 120);
  if (p.dr != null) { openDrawer(true); const b = modalRoot.querySelector('.dr-body'); if (b) b.scrollTop = p.dr; }
}

const upTo = (t) => goBack(t);
let sylDirect = false;
async function back() {
  if (modalRoot.firstChild) return closeModal(false);
  if (view === 'quiz') {
    if (quiz?.mandal) {
      if (await confirmBox('मंडळ आव्हान अर्धवट सोडायचे?<br><small>तोपर्यंतचे गुण मंडळात मोजले जातील — पुन्हा देता येणार नाही.</small>', 'हो, जमा करा', 'नाही')) { stopTimer(); const q = quiz; await mandal.submit(q); quiz = null; go('md-home'); }
      return;
    }
    if (await confirmBox('चाचणी अर्धवट सोडायची?', 'हो, सोडा', 'नाही')) { stopTimer(); quiz = null; goBack('home'); }
  } else if (career.back()) return;
  else if (academy.back()) return;
  else if (view === 'ac-play' || view === 'ac-edit') goBack('academy');
  else if (view === 'review') go('result');
  else if (view === 'result' && quiz?.mode === 'level') { pathSid = quiz.sid; quiz = null; go('path'); scrollToCurrent(); }
  else if (view === 'auth') goBack('me');
  else if (view === 'prep' && prep.mode() === 'syl' && !sylDirect) { prep.setMode('prep'); render(); window.scrollTo(0, 0); }
  else if (view === 'prep') { sylDirect = false; goBack('home'); }
  else if (view === 'pyq-topic' || view === 'pyq-search') goBack('pyq');
  else if (view === 'pyq-detail') goBack(pyqFrom === 'home' ? 'home' : 'pyq');
  else if (view === 'plan') { if (planner.cancelSetup()) render(); else goBack('home'); }
  else if (view === 'reel-add') goBack('reels');
  else if (view === 'reel-admin') goBack('me');
  else if (view === 'path') goBack('prac');
  else if (view === 'saved' || view === 'rank') goBack('me');
  else if (view === 'mg-play') mapgame.click('mg-quit');
  else if (arcade.inGame(view)) arcade.click('ar-quit');
  else if (arcade.backTarget(view)) upTo(arcade.backTarget(view));
  else if (mapgame.backTarget(view)) upTo(mapgame.backTarget(view));
  else if (nikal.backTarget(view)) upTo(nikal.backTarget(view));
  else if (view === 'result' && quiz?.mandal) go('md-home');
  else if (mandal.backTarget(view)) upTo(mandal.backTarget(view));
  else if (typing.isTyping(view)) { const t = await typing.backTarget(view); if (t) upTo(t === 'prac' && !store.get().exam ? 'pick' : t); }
  else if (view === 'pick' && !store.get().exam) {
    /* पहिल्यांदा परीक्षा निवडल्याशिवाय पुढे नाही */
  } else if (view !== 'home') goBack('home');
  else if (Capacitor.isNativePlatform()) {
    const { App } = await import('@capacitor/app');
    App.exitApp();
  }
}

// ---------- 📝 परीक्षा मोड / 💡 स्पष्टीकरण मोड ----------
let pyqLang = (() => { try { return localStorage.getItem('sarav.pyqlang') || 'mr'; } catch (_) { return 'mr'; } })();
const chooseMode = (title, examLines, langs) => openModal(`
  <h3 class="mode-title">${mrT(title)}</h3>
  ${langs ? `<p class="muted small mode-sub">प्रश्नपत्रिकेची भाषा</p>
  <div class="seg mode-lang">
    <button class="${pyqLang === 'mr' ? 'on' : ''}" data-act="pyq-lang" data-v="mr">मराठी</button>
    <button class="${pyqLang === 'en' ? 'on' : ''}" data-act="pyq-lang" data-v="en">English</button>
  </div>` : ''}
  <p class="muted small mode-sub">पेपर कसा सोडवायचा?</p>
  <button class="mode-card" data-act="modal-pick" data-v="exam">
    <span class="mode-ico">${ic('pen')}</span><span class="grow"><b>परीक्षा मोड</b><small>${examLines}</small></span>
  </button>
  <button class="mode-card learn" data-act="modal-pick" data-v="learn">
    <span class="mode-ico lm">${ic('bulb')}</span><span class="grow"><b>स्पष्टीकरण मोड</b><small>वेळेचे बंधन नाही • उत्तर दिल्यावर लगेच बरोबर/चूक • योग्य उत्तर का, पार्श्वभूमी व इतर पर्यायांची माहिती</small></span>
  </button>
  <div class="modal-btns"><button class="btn link" data-act="modal-no">नंतर</button></div>`);

// सविस्तर स्पष्टीकरण: q.x = { why, bg, o: [पर्याय १..४ बद्दल टीप] } (पर्यायांचा मूळ क्रम); नसल्यास q.e
function explainHtml(q, opts, correct, choice) {
  const x = q.x;
  if (!x) return `<p>${esc(q.e)}</p>`;
  const ord = q.oi || opts.map((_, k) => k); // दाखवलेल्या पर्यायांचा मूळ क्रमांक
  return `
    ${x.why ? `<div class="xp-sec"><b>${ic('ok', 'il ok')} योग्य उत्तर: (${LETTERS[correct]}) ${esc(opts[correct])}</b><p>${esc(x.why)}</p></div>` : `<p>${esc(q.e)}</p>`}
    ${x.bg ? `<div class="xp-sec"><b>${ic('book', 'il')} पार्श्वभूमी</b><p>${esc(x.bg)}</p></div>` : ''}
    ${x.o && opts.some((o, k) => k !== correct && x.o[ord[k]]) ? `<div class="xp-sec"><b>${ic('list', 'il')} इतर पर्याय</b><ul class="xp-opts">${opts.map((o, k) => (k === correct || !x.o[ord[k]]) ? '' : `<li class="${k === choice ? 'mine' : ''}"><span>${LETTERS[k]}</span><div><i>${esc(o)}</i>${k === choice ? ' <em>(तुमचे उत्तर)</em>' : ''}<br>${esc(x.o[ord[k]])}</div></li>`).join('')}</ul></div>` : ''}`;
}

// ---------- संवाद / सूचना ----------
let modalResolve = null;
function openModal(html) {
  return new Promise((resolve) => {
    modalResolve = resolve;
    modalRoot.innerHTML = `<div class="modal-bg" data-act="modal-no"><div class="modal" role="dialog">${html}</div></div>`;
    const first = modalRoot.querySelector('input, select');
    if (first) first.focus();
  });
}
const confirmBox = (text, yes, no) => openModal(`
  <p>${text}</p>
  <div class="modal-btns"><button class="btn ghost" data-act="modal-no">${no}</button><button class="btn primary" data-act="modal-yes">${yes}</button></div>`);
function closeModal(val) {
  modalRoot.innerHTML = '';
  if (modalResolve) { const r = modalResolve; modalResolve = null; r(val); }
}
function toast(msg) {
  document.querySelectorAll('.toast').forEach((x) => x.remove());
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}

// स्वतःचा अवतार: निवडलेला असल्यास चित्र, नाहीतर नावाचे पहिले अक्षर
function myAv(cls = '') {
  const a = avatarOf(store.get().av);
  const nm = player?.name || user?.name || '?';
  if (a) return `<span class="av av-img ${cls}"><img src="${avSrc(a.id)}" alt="${a.mr}"></span>`;
  return `<span class="av ${cls}" style="--h:${(nm.charCodeAt(0) * 37) % 360}">${esc(nm.slice(0, 1))}</span>`;
}
async function pickAvatar() {
  const id = await openModal(avatarPickerHtml(store.get().av));
  if (!id || typeof id !== 'string') return;
  store.setAv(id);
  toast(`${avatarOf(id).mr} — हेच तुमचं ध्येय! 💪`);
  render();
}

function tabbar() {
  const owner = { path: 'prac', saved: 'me', rank: 'me', prep: 'home', ca: 'home', pat: 'pyq', 'pyq-detail': 'pyq', plan: 'home', exams: 'home', reels: 'reels', 'reel-add': 'reels', 'reel-admin': 'me', nikal: 'exams', 'nikal-entry': 'exams', 'nikal-result': 'exams', typing: 'prac' }[view] || view;
  const tab = (id, icon, label, dot) =>
    `<button class="tab ${owner === id ? 'on' : ''}" data-act="tab" data-v="${id}">${ic(icon, 'tab-ic')}${label}${dot ? '<i class="tab-dot"></i>' : ''}</button>`;
  const n = nextFor(exam()?.id);
  const dot = nikal.isLive() || (n && n.left !== null && n.left >= 0 && n.left <= 7);
  if (isLD()) return `<nav class="tabbar tabbar5 gh-nav">${tab('home', 'home', 'आज')}${tab('prac', 'target', 'सराव')}<button class="gh-fab gh-rang${owner === 'reels' ? ' on' : ''}" data-act="rl-feed" aria-label="रंग — ज्ञान रील्स">${ic('reel')}<span class="gh-fl">रील्स</span></button>${tab('pyq', 'scroll', 'पेपर')}${tab('me', 'user', 'मी')}</nav>`;
  return `<nav class="tabbar tabbar5">${tab('home', 'home', 'आज')}${tab('prac', 'target', 'सराव')}${tab('pyq', 'scroll', 'पेपर')}${tab('exams', 'cal', 'परीक्षा', dot)}${tab('me', 'user', 'मी')}</nav>`;
}

function subjectStats(sid) {
  const ans = store.get().ans;
  const pool = xPool(sid);
  const seen = pool.filter((q) => ans[q.id]);
  const right = seen.filter((q) => ans[q.id].last).length;
  return { total: pool.length, seen: seen.length, acc: seen.length ? Math.round((right / seen.length) * 100) : null };
}
function examStats(e) {
  const ans = store.get().ans;
  const pool = examPool(e);
  const seen = pool.filter((q) => ans[q.id]);
  const right = seen.filter((q) => ans[q.id].last).length;
  return { total: pool.length, seen: seen.length, acc: seen.length ? Math.round((right / seen.length) * 100) : 0 };
}

// ---------- पाने ----------
function pickView() {
  const first = !store.get().exam;
  return `
  ${isLD() ? `<header class="gh-hd gh-brand">${logoHtml('sm')}<div class="grow"><h1>गुलाल</h1><p class="gh-msg">चला, यशाचा गुलाल उधळूया!</p></div></header>` : `<header class="top tall">
    <div class="brand">${logoHtml()}<div><h1>${brandName()}</h1><p>${brandTag()}</p></div></div>
  </header>`}
  <main class="wrap pick">
    <h2>${first ? 'तुम्ही कोणत्या परीक्षेची तयारी करत आहात?' : 'परीक्षा बदला'}</h2>
    <p class="muted">प्रत्येक परीक्षेचे विषय, आजची प्रश्नमंजुषा व रँकिंग वेगळे आहे. नंतर कधीही बदलता येईल. (परीक्षेचे स्वरूप अधिकृत जाहिरातीनुसार बदलू शकते.)</p>
    ${EXAMS.map((e) => { const w = LV_MIX[e.id] || [1, 1, 1]; const lvl = w[2] >= 0.45 ? 3 : w[2] >= 0.15 || w[1] >= 0.45 ? 2 : 1; const LBL = ['', 'सोपे', 'मध्यम', 'कठीण'];
      return `
      <button class="exam-card x2 ${store.get().exam === e.id ? 'on' : ''}" style="--c:${e.color}" data-act="pick-exam" data-id="${e.id}">
        <span class="ico">${sic(e.id)}</span>
        <span class="grow"><b>${e.name}</b><small>${e.posts || e.full}</small>
          <span class="xc-row"><span class="xc-lv l${lvl}">${[1, 2, 3].map((k) => `<i class="${k <= lvl ? 'on' : ''}"></i>`).join('')} ${LBL[lvl]}</span><span class="xc-pat">${esc(e.pattern.split('•').slice(0, 2).join('•'))}</span></span></span>
        <span class="xc-ck">${store.get().exam === e.id ? ic('check') : ''}</span>
      </button>`; }).join('')}
    ${careerRow()}
    <p class="muted small xc-note">काठिण्य म्हणजे त्या परीक्षेसाठी ॲपमधील प्रश्नांची पातळी. विषय व अभ्यासक्रम निवडल्यानंतर “माझी तयारी” मध्ये दिसतील.</p>
  </main>`;
}

// टॅबचे एकसारखे शीर्षक — लोगो + नाव + परीक्षा
const tabHead = (title, chip = true) => (isLD()
  ? `<header class="gh-hd"><div class="grow"><h1>${title}</h1>${chip ? `<p><button class="gh-ex" data-act="tab" data-v="pick">${esc(exam().short || exam().name)} ▾</button></p>` : ''}</div>${bellBtn()}</header>`
  : `<header class="top slim th">${logoHtml('sm')}<h1>${title}</h1>${chip ? examChip() : ''}</header>`);
// गुलाल: ‘परीक्षा व सूचना’ आता खालच्या पट्टीत नाही — प्रत्येक शीर्षकात घंटा
function bellBtn() {
  const n = nextFor(exam()?.id);
  const dot = nikal.isLive() || (n && n.left !== null && n.left >= 0 && n.left <= 7);
  return `<button class="gh-bell ${view === 'exams' ? 'on' : ''}" data-act="tab" data-v="exams" aria-label="परीक्षा व सूचना">${ic('bell')}${dot ? '<i></i>' : ''}</button>`;
}
function examChip() {
  const e = exam();
  return `<button class="exam-chip" data-act="tab" data-v="pick">${sic(e.id, 'sm')}<span class="ec-t">${e.short || e.name}</span><span>▾</span></button>`;
}

// स्वागत स्लाइडमधील प्रेरणादायी ओळ — रोज बदलते
const GREET_LINES = [
  'स्वप्न मोठं, <em>सराव रोजचा</em>',
  'आजचा प्रयत्न, <em>उद्याचं पद</em>',
  'थोडं थोडं रोज — <em>यश नक्की</em>',
  'मेहनतीला <em>पर्याय नाही</em>',
  '<em>एक प्रश्न अधिक</em>, एक पाऊल पुढे',
  'हार मानू नका — <em>यश जवळ आहे</em>',
  'आज जे शिकाल, <em>तेच परीक्षेत येईल</em>',
  'सातत्य हीच <em>खरी ताकद</em>',
  'तुमची जिद्द, <em>तुमचं यश</em>',
  'आजची तयारी, <em>उद्याची निवड</em>',
];
const greetLine = () => { const t = new Date(); return GREET_LINES[(t.getFullYear() * 400 + t.getMonth() * 31 + t.getDate()) % GREET_LINES.length]; };

// मुख्य पानावरील स्वाइप कार्डे (दोन्ही रचनांसाठी). greet = पहिले स्वागत कार्ड (नवीन रचनेत नाही)
function heroSlides(e, n, greet = '') {
  return `    <div class="hh-slides" id="hh-slides">
${greet}      ${isMpscGat(e.id) ? (() => {
        if (!patData && !patLoading) { patLoading = true; loadPat().then(() => { if (view === 'home') render(); }); }
        const t = patData?.tracks?.find((x) => x.id === `${e.id}-pre`);
        const top = t ? t.subj.slice(0, 3).map((x) => `${({ M: 'गणित', E: 'अर्थव्यवस्था', C: 'चालू घडामोडी', P: 'राज्यघटना', S: 'विज्ञान', H: 'इतिहास', G: 'भूगोल' })[x.c] || esc(x.t)} ~${mr(x.q)}`).join(' • ') : 'गणित • अर्थव्यवस्था • चालू घडामोडी';
        return `<div class="hh-slide hh-info hh-pat">
          <span class="hs-tag prem">${ic('scope', 'il')} नवीन • पुढच्या परीक्षेचा अंदाज</span>
          <b>पुढच्या पेपरमध्ये कोणत्या विषयाचे किती प्रश्न?</b>
          <p>${top} … १,५००+ खऱ्या प्रश्नांच्या अभ्यासावरून</p>
          <button class="hs-btn" data-act="pat-open" data-k="pattern">अंदाज पाहा ›</button>
        </div>`;
      })() : ''}
      ${(() => {
        const all = noticesFor(e.id); const up = all.upcoming.filter((x) => x.id !== n?.id);
        const imp = up.find((x) => x.kind === 'deadline' && x.left >= 0) || up.find((x) => x.left !== null && x.left >= 0 && x.left <= 14) || up[0] || all.tba[0] || n;
        return `<div class="hh-slide hh-info">
          <span class="hs-tag hot">${ic('mega', 'il')} महत्त्वाची सूचना</span>
          <b>${imp ? mrD(esc(imp.title)) : 'परीक्षा व सूचना'}</b>
          <p>${imp ? `${imp.date ? `${ic('cal', 'il')} ${isoMr(imp.date)}${imp.left !== null && imp.left >= 0 ? ` • <em>${leftMr(imp.left)}</em>` : ''}` : 'तारीख लवकरच जाहीर होईल'}` : 'आगामी परीक्षा, तारखा व बदल एकाच ठिकाणी'}</p>
          <button class="hs-btn" data-act="ex-open" data-v="notice">सर्व सूचना पाहा ›</button>
        </div>`;
      })()}
      ${(() => {
        const mine = pyqFor(e.id).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        const p0 = mine[0];
        return `<div class="hh-slide hh-info">
          <span class="hs-tag new">${ic('sparkle', 'il')} अ‍ॅपमध्ये नवीन</span>
          <b>${p0 ? mrD(esc(p0.short || p0.title)) : 'मागील प्रश्नपत्रिका'}</b>
          <p>${mine.length ? `${esc(e.short || e.name)} साठी ${mr(mine.length)} खरे पेपर • परीक्षा मोड व स्पष्टीकरण मोड` : 'नवीन पेपर नियमितपणे जोडले जात आहेत'}</p>
          <button class="hs-btn" data-act="tab" data-v="pyq">पेपर सोडवा ›</button>
        </div>`;
      })()}
      <div class="hh-slide hh-info">
        <span class="hs-tag">${ic('bulb', 'il')} आजचा विचार</span>
        <b>${esc(motto())}</b>
        <p>रोजच्या प्रश्नांसाठी व प्रेरणेसाठी Instagram वर फॉलो करा</p>
        <a class="hs-btn" href="https://instagram.com/sarav.mpsc.police" target="_blank" rel="noopener">${ic('phone', 'il')} @sarav.mpsc.police</a>
      </div>
    </div>
    <div class="hh-dots" id="hh-dots">${greet ? '<i class="on"></i>' : ''}<i${greet ? '' : ' class="on"'}></i><i></i><i></i>${isMpscGat(e.id) ? '<i></i>' : ''}</div>`;
}

// ⏳ पर्याय A: गुलाबी मुख्य कार्ड — नमस्कार + परीक्षा बदला + उलटगणती + सलग दिवस + आजच्या कामाची रिंग
function goalHero(e, n, done, total, hello, nm) {
  const has = n && n.left !== null && n.left >= 0;
  const streak = store.streak(); const C = 2 * Math.PI * 40;
  return `<section class="gx-hero">
    <div class="gx-top"><span class="gx-hi">${hello}${nm ? `, ${esc(nm)}` : ''}</span><button class="gx-ex" data-act="tab" data-v="pick" aria-label="परीक्षा बदला">${esc(e.short || e.name)} ▾</button></div>
    <button class="gx-body" data-act="ex-open" data-v="notice">
      <span class="gx-l">
        <small>${has ? esc(n.title.replace(/\s*\(.*\)\s*$/, '')) : `${esc(e.short || e.name)} • पुढची परीक्षा`}</small>
        ${has ? `<span class="gx-big">${n.left === 0 ? 'आज!' : `${mr(n.left)} <em>${n.left === 1 ? 'दिवस — उद्या!' : 'दिवस बाकी'}</em>`}</span><span class="gx-d">${isoMr(n.date)}</span>`
    : '<span class="gx-big gx-tba">तारीख <em>लवकरच जाहीर होईल</em></span><span class="gx-d">सूचना व अपडेट्स पाहा ›</span>'}
        <span class="gx-st">${ic('flame', 'il')} ${streak ? `सलग ${mr(streak)} दिवस` : 'आज सुरुवात करा'}</span>
      </span>
      <span class="gx-ring" aria-label="आजचे काम ${done}/${total}">
        <svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="40" class="t"/>${done ? `<circle cx="48" cy="48" r="40" class="f" stroke-dasharray="${(C * done) / total} ${C}" transform="rotate(-90 48 48)"/>` : ''}</svg>
        <span><b>${mr(done)}/${mr(total)}</b><small>आजचे काम</small></span>
      </span>
    </button>
  </section>`;
}

// एकच मोठे बटण: आजचा सराव (नवीन विद्यार्थ्याला ‘पहिली चाचणी’)
const dailyCta = (first, mins) => `<button class="gx-cta${first ? ' first' : ''}" data-act="start" data-mode="daily">${i3d('target', 'lg')}<span class="grow"><b>${first ? 'पहिली चाचणी द्या' : 'आजचा सराव सुरू करा'}</b><small>${mr(QUIZ.PER_TEST)} प्रश्न • ${mr(mins)} मिनिटे • लगेच निकाल</small></span><span class="gx-play">${ic('play', '', true)}</span></button>`;
// 🎨 गुलाल मुख्य पान ‘आजचा अभ्यास’: तारीख-गोळ्या, आजच्या कामांची कार्डे (3D चिन्हे + रंगीत चिप्स), सर्व विभाग
const ghChip = (t, c) => `<span class="gh-tg ${c}">${t}</span>`;
function homeViewLD() {
  const e = exam();
  const d = store.dailyFor(e.id);
  const doneToday = d.date === today();
  const h = new Date().getHours();
  const hello = h < 12 ? 'शुभ प्रभात' : h < 17 ? 'नमस्कार' : 'शुभ संध्याकाळ';
  const nm = (player?.name || user?.name || '').split(' ')[0];
  const n = nextFor(e.id);
  const live = nikal.isLive();
  const m = prep.meter();
  const tpl = mockTemplate();
  const wk = isoWeek(); const ms = mockStats()[`${wk.y}-${wk.w}`];
  const leftW = 7 - ((new Date().getDay() + 6) % 7);
  const mins = Math.round((QUIZ.PER_TEST * QUIZ.SECONDS_PER_Q) / 60);
  const pt = planner.missionTask();
  const fresh = !store.get().tests && !doneToday; // नवीन विद्यार्थी — आधी एकच मोठे बटण
  const tasks = [doneToday, !!ms, ...(pt ? [pt.done] : [])];
  const done = tasks.filter(Boolean).length;
  const ca = caCur();
  const chk = (ok) => `<span class="gm-ck ${ok ? 'on' : ''}">${ok ? ic('ok') : ''}</span>`;
  const tile = (act, icon, t) => `<button class="gm-tile" ${act}>${i3d(icon)}<b>${t}</b></button>`;
  return `
  <header class="gh-hd gh-brand">
    <button class="gh-menu" data-act="dr-open" aria-label="मेनू">${ic('menu')}</button>
    ${logoHtml('sm')}<div class="grow"><h1>गुलाल</h1><p class="gh-msg">चला, यशाचा गुलाल उधळूया!</p></div>
    ${bellBtn()}
  </header>
  <main class="wrap gh-main">
    ${goalHero(e, n, done, tasks.length, hello, nm)}
    <div class="gm-h"><b>आजचे मिशन</b><small>${mr(tasks.length)} पैकी ${mr(done)} पूर्ण</small></div>
    <section class="gm-list">
    ${doneToday ? '' : dailyCta(fresh, mins)}
      ${doneToday ? `<div class="gm-row done">${chk(true)}
        <span class="grow"><b>दैनिक प्रश्नमंजुषा</b><small>आजचे गुण ${mr(d.score)}/${mr(d.total)} • शाब्बास!</small></span>
        <button class="gm-go ghost" data-act="start" data-mode="daily">पुन्हा</button></div>` : ''}
      <div class="gm-row ${ms ? 'done' : ''}">${chk(!!ms)}
        <span class="grow"><b>साप्ताहिक LIVE टेस्ट <i class="gm-live">● LIVE</i></b><small>${ms ? `✓ दिली • सर्वोत्तम ${mr(ms.best)}/${mr(ms.total)}` : tpl ? `${mr(tpl.count)} प्रश्न • ${mr(tpl.mins)} मि. • ${leftW === 1 ? 'आज रात्री १२ पर्यंत!' : 'रविवारपर्यंत'}` : 'पेपर लोड होत आहे…'}</small></span>
        <button class="gm-go ${ms ? 'ghost' : 'gd'}" data-act="wm-start"${tpl ? '' : ' disabled'}>${ms ? 'पुन्हा' : 'आता द्या'}</button></div>
      ${prize.homeRow()}
      ${pt ? `<div class="gm-row ${pt.done ? 'done' : ''}">${chk(pt.done)}
        <span class="grow"><b>प्लॅनर: ${pt.t}</b><small>${pt.done ? 'आजचे प्लॅनर काम पूर्ण' : esc(pt.sub || '')}</small></span>
        <button class="gm-go ${pt.done ? 'ghost' : 'lt'}" ${pt.done ? 'data-act="pl-open"' : pt.act}>${pt.done ? 'प्लॅनर' : 'सुरू करा'}</button></div>`
    : `<button class="gm-row gm-plan" data-act="pl-open"><span class="gm-ck add">${ic('plus')}</span>
        <span class="grow"><b>माझा अभ्यास-प्लॅन बनवा</b><small>३० सेकंदांत रोजचे काम आपोआप</small></span><span class="gm-arr">›</span></button>`}
    </section>
    ${mandal.homeCard()}
    ${academy.homeRow()}
    <div class="gh-sh"><b>आणखी सराव</b><button class="gh-link" data-act="dr-open">सर्व विभाग ›</button></div>
    ${careerRow()}
    <section class="gm-tiles">
      ${ca ? tile('data-act="ca-open"', 'news', 'चालू घडामोडी') : tile('data-act="tr-open"', 'star', 'युक्त्या व ट्रिक्स')}
      ${tile('data-act="tab" data-v="nikal"', 'trophy', live ? 'निकालापूर्वी निकाल ●' : 'निकालापूर्वी निकाल')}
      ${tile('data-act="prep-open"', 'clip', m.firm ? `माझी तयारी ${mr(m.score)}%` : 'माझी तयारी')}
      ${patOwn(e.id) ? tile('data-act="pat-open"', 'target', 'परीक्षेचा अंदाज') : tile('data-act="ty-home"', 'keys', 'टायपिंग सराव')}
      ${tile('data-act="ar-open"', 'game', 'खेळा व शिका')}
      ${tile('data-act="md-open"', 'mandal', 'मित्र मंडळ')}
    </section>
    ${reels.homeStrip()}
    <button class="gm-pro" data-act="premium-info"><span class="gm-proi">${ic('crown')}</span><span class="grow"><b>गुलाल प्रीमियम</b><small>${premiumOk() ? 'सक्रिय • सर्व वैशिष्ट्ये खुली' : 'जाहिराती नाहीत • अंदाज पेपर + PDF • ट्रिक्स'}</small></span><span class="gm-pp">${premiumOk() ? 'सक्रिय' : `₹${mr(PREMIUM.PRICE)}/महिना`}</span></button>
    ${user ? '' : `
    <button class="join-strip" data-act="tab" data-v="auth">
      <span class="js-ic">${ic('trophy')}</span><span class="grow"><b>${backend.kind === 'mock' ? 'तुमचे नाव जोडा' : 'रँकिंगमध्ये नाव झळकवा'}</b><small>${backend.kind === 'mock' ? 'रँकिंगमध्ये तुमचे नाव दिसेल' : 'खाते तयार करा — प्रगती सुरक्षित राहील'}</small></span><span class="arrow">›</span>
    </button>`}
    <p class="foot">${brandName()} — ${brandTag()}</p>
  </main>
  ${tabbar()}`;
}

// ☰ बाजूचा मेनू (मुख्य पानावरील वरचे बटण) — ‘बेंटो’ रचना: वर प्रगती-पट्टी, परीक्षा कार्ड, अभ्यास/स्पर्धा टाइल्स
function drawerHtml() {
  const a = avatarOf(store.get().av);
  const nm = player?.name || user?.name || '';
  const e = exam();
  const st = examStats(e);
  const n = nextExam(e.id);
  const left = n && n.left !== null && n.left >= 0 ? n.left : null;
  const nt = planner.nextTask();
  const ca = caCur();
  const md = mandal.drawerLine();
  const tile = (bg, icon, t, sub, attrs, em = '', wide = false) => `<button class="dr-tl${wide ? ' w' : ''}" style="--tb:${bg}" ${attrs}>${i3d(icon)}<span class="grow"><b>${t}</b><small>${sub}</small></span>${em ? `<em>${em}</em>` : ''}</button>`;
  return `<div class="gh-sbg" data-act="fab-close"></div>
  <aside class="gh-drawer dr-bento" role="dialog" aria-label="मेनू">
    <div class="dr-head">
      <div class="dr-pr">
        <button class="dr-av" data-act="${user ? 'av-pick' : 'tab'}" ${user ? '' : 'data-v="auth"'}>${user ? myAv('big') : `<span class="av big" style="--h:330">${ic('user')}</span>`}</button>
        <div class="grow"><b>${nm ? esc(nm) : 'नमस्कार!'}</b><small>${a ? `${goalLine(a)} ›` : user ? 'तुमचं ध्येय-अवतार निवडा ›' : 'खाते तयार करा / लॉगिन ›'}</small></div>
        <button class="dr-x" data-act="fab-close" aria-label="बंद करा">${ic('x')}</button>
      </div>
      ${store.get().tests || st.seen ? `<div class="dr-stats">
        <div><b>${ic('flame', 'il')} ${mr(store.streak())}</b><small>दिवस सलग</small></div>
        <div><b>${st.seen ? `${mr(st.acc)}%` : '–'}</b><small>अचूकता</small></div>
        <div><b>${mr(store.get().tests || 0)}</b><small>चाचण्या</small></div>
      </div>` : `<button class="dr-first" data-act="start" data-mode="daily">${ic('play', 'il', true)} पहिली चाचणी द्या — १० प्रश्न</button>`}
    </div>
    <nav class="dr-body">
      <button class="dr-ex" data-act="tab" data-v="pick">${i3d('target')}<span class="grow"><b>${esc(e.name || e.short)}</b><small>${left === null ? 'तुमची परीक्षा' : left === 0 ? 'परीक्षा आज आहे — शुभेच्छा!' : `तुमची परीक्षा • ${mr(left)} दिवस बाकी`}</small></span><em>बदला</em></button>
      <p class="dr-lab">अभ्यास</p>
      ${academy.visible() ? `<div class="dr-grid cr-dr">${tile('#FFE3EE', 'reel', 'गुलाल अकॅडमी', 'संपूर्ण लेक्चर्स, नोट्ससह', 'data-act="ac-open"', 'नवीन', true)}</div>` : ''}
      <div class="dr-grid">
        ${tile('#FFF1E6', 'cal', 'अभ्यास-प्लॅनर', planner.has() ? (nt ? `पुढे: ${esc(nt.t)}` : 'आजचे काम पूर्ण ✓') : '३० सेकंदांत प्लॅन बनवा', 'data-act="pl-open"')}
        ${tile('#EAF1FF', 'paper', 'मागील पेपर', 'मागील वर्षे • स्पष्टीकरणासह', 'data-act="tab" data-v="pyq"')}
        ${tile('#E9F9F1', 'news', 'चालू घडामोडी', ca ? mrT(esc(ca.name)) : 'महिन्यानुसार प्रश्न', 'data-act="ca-open"')}
        ${tile('#F1ECFF', 'keys', 'टायपिंग सराव', 'GCC • मराठी/इंग्रजी', 'data-act="ty-home"')}
        ${tile('#FFF1E6', 'books', 'विषयवार सराव', 'मिश्र • चुकलेले • जतन', 'data-act="tab" data-v="prac"')}
        ${tile('#EAF1FF', 'clip', 'माझी तयारी', 'अंदाजित गुण व विषय', 'data-act="prep-open"')}
        ${patOwn(e.id) ? tile('#FFE8F1', 'target', 'परीक्षेचा अंदाज', isMpscGat(e.id) ? 'विषयवार व अंदाज-पेपर' : 'विषयवार पॅटर्न', 'data-act="pat-open"') : tile('#FFE8F1', 'watch', 'सराव पेपर', 'परीक्षेसारखी वेळ', 'data-act="mock-info"')}
        ${tile('#FFF6D6', 'star', 'युक्त्या व ट्रिक्स', `${mr(TRICK_COUNT)} स्मरणतंत्रे`, 'data-act="tr-open"')}
      </div>
      <div class="dr-grid cr-dr">${tile('#E9F4FF', 'map', 'करिअर मार्ग', 'वय व शिक्षणानुसार सरकारी परीक्षा', 'data-act="cr-open"', 'नवीन', true)}</div>
      <p class="dr-lab">स्पर्धा</p>
      <div class="dr-grid">
        ${tile('#FFE8F1', 'mandal', 'मित्र मंडळ', md || 'मित्रांसोबत रोज स्पर्धा', 'data-act="md-open"', 'नवीन')}
        ${tile('#FFF6D6', 'trophy', 'निकालापूर्वी निकाल', nikal.isLive() ? 'आता चालू — उत्तरे भरा!' : 'अंदाजित गुण व रँक', 'data-act="tab" data-v="nikal"', nikal.isLive() ? 'LIVE' : '')}
        ${tile('#FFEBDD', 'castle', 'गड सर करा', gad.line(), 'data-act="tab" data-v="gad"', 'नवीन')}
        ${tile('#EEF2FF', 'chart', 'रँकिंग', 'राज्य • जिल्हा क्रमवारी', 'data-act="tab" data-v="rank"')}
        ${tile('#F1ECFF', 'game', 'खेळा व शिका', 'खरे-खोटे • जोड्या • नकाशा', 'data-act="ar-open"', '', true)}
        ${tile('linear-gradient(135deg,#FFE3EE,#FFF1D6)', 'reel', 'रंग — ज्ञान रील्स', 'रोज नवीन ज्ञान-रील्स', 'data-act="rl-feed"', '', true)}
      </div>
      <button class="dr-prem" data-act="premium-info">${i3d('crown')}<span class="grow"><b>गुलाल प्रीमियम</b><small>${premiumOk() ? 'सक्रिय • सर्व विभाग उघडे' : 'जाहिरातमुक्त • अंदाज पेपर'}</small></span><em class="${premiumOk() ? 'on' : ''}">${premiumOk() ? 'सक्रिय' : `₹${mr(PREMIUM.PRICE)}/महिना`}</em></button>
      <div class="dr-foot2">
        <button data-act="dr-me" data-v="acct">${ic('gift')} मित्राला आमंत्रण</button>
        <button data-act="dr-me" data-v="set">${ic('gear')} सेटिंग</button>
      </div>
      <p class="dr-foot">गुलाल • सरकारी नोकरीचा खरा साथी</p>
    </nav>
  </aside>`;
}
function openDrawer(still = false) { modalRoot.innerHTML = `<div class="gh-sheet-root gh-drawer-root${still === true ? ' in still' : ''}">${drawerHtml()}</div>`; requestAnimationFrame(() => modalRoot.querySelector('.gh-sheet-root')?.classList.add('in')); }


// 👋 पहिल्यांदा उघडल्यावर स्वागत पान (गुलाल रचना)
const WELCOME_KEY = 'gulal.welcomed';
const welcomed = () => { try { return localStorage.getItem(WELCOME_KEY) === '1'; } catch (_) { return true; } };
function welcomeView() {
  return `
  <main class="gw-wel">
    <div class="gw-brand">${logoHtml('sm')}<b>गुलाल</b></div>
    <div class="gw-art" aria-hidden="true">
      <i class="gw-glow"></i>
      <span class="gw-i a">${i3d('cal')}</span><span class="gw-i b">${i3d('books')}</span><span class="gw-i c">${i3d('trophy')}</span>
      <span class="gw-i d">${i3d('target')}</span><span class="gw-i e">${i3d('star')}</span>
      <i class="gw-c c1"></i><i class="gw-c c2"></i><i class="gw-c c3"></i>
    </div>
    <div class="gw-card">
      <h1>सरकारी नोकरीचा<br>खरा साथी</h1>
      <p>MPSC, पोलीस भरती, तलाठी — खरे मागील पेपर, रोजची प्रश्नमंजुषा आणि परीक्षेनंतर लगेच निकाल.</p>
      <button class="gw-go" data-act="welcome-go" aria-label="सुरू करा">${ic('chev')}</button>
    </div>
  </main>`;
}

// 📄 मागील पेपरचा तपशील (गुलाल रचना) — मोड निवड यादीऐवजी पूर्ण पान
let pyqSel = null;
let pyqFrom = 'pyq';
// अंदाज-पेपरचे गुलाल-ब्रँडेड PDF (प्रश्नपत्रिका + उत्तरतालिका) — फक्त प्रीमियम
const PDF_CDN = 'https://cdn.jsdelivr.net/gh/sachinbjankar/sarav@main/public/';
const pdfUrl = (f) => (Capacitor.isNativePlatform() ? PDF_CDN + f : f);
function pdfRow(p) {
  const ok = premiumOk();
  const a = (f, t) => (ok ? `<a class="gd-pdf" href="${esc(pdfUrl(f))}" target="_blank" rel="noopener">${ic('scroll', 'il')} ${t}</a>`
    : `<button class="gd-pdf lock" data-act="pdf-lock">${ic('lock', 'il')} ${t}</button>`);
  return `<div class="gd-pdfs">${a(p.pdf, 'प्रश्नपत्रिका PDF')}${p.pdfKey ? a(p.pdfKey, 'उत्तरतालिका PDF') : ''}</div>
    <p class="gd-pnote">${ok ? 'छापून परीक्षेसारखा सराव करा • उत्तरतालिकेत स्पष्टीकरण' : `${ic('crown', 'il')} PDF डाउनलोड प्रीमियम सदस्यांसाठी`}</p>`;
}
function pyqDetailView() {
  const p = pyqMeta(pyqSel);
  if (!p) return pyqView();
  const s2 = pyqStats()[p.id];
  const en = (p.langs || []).includes('en');
  const grp = pyqGroupsOf(p).map((g) => ({ grb: 'MPSC गट-ब', grc: 'MPSC गट-क' })[g] || (PYQ_GROUPS.find((x) => x.id === g)?.name || '')).join(' • ');
  return `
  <header class="gh-hd gh-hd2">
    <button class="gh-back" data-act="back" aria-label="मागे">${ic('back')}</button>
    <div class="grow"><h1>मागील पेपर</h1></div>
    ${bellBtn()}
  </header>
  <main class="wrap gh-main gd-main">
    <div class="gd-art"><span class="gd-tag">${esc(grp)}</span>
      <span class="gd-i a">${i3d('paper')}</span><span class="gd-i b">${i3d('watch')}</span><span class="gd-i c">${i3d('star')}</span></div>
    <h2 class="gd-t">${mrT(esc(p.title))}</h2>
    <p class="gd-d">${p.model ? 'मागील पेपरच्या विश्लेषणावर आधारित सराव पेपर — आयोगाचा पेपर नाही.' : `${/^(police|talathi)/.test(p.id) ? 'भरती परीक्षेचा' : 'आयोगाचा'} खरा पेपर • ${p.key === 'book' ? 'उत्तरे प्रश्नसंग्रह पुस्तकातील, आम्ही तपासून दुरुस्त केलेली • अपूर्ण प्रश्न वगळले.' : 'उत्तरे अधिकृत उत्तरतालिकेनुसार • रद्द प्रश्न वगळले.'}`}${p.date ? ` परीक्षा: ${p.key === 'book' ? mr(p.date.slice(0, 4)) : isoMr(p.date)}.` : ''}</p>
    <div class="gd-stats">
      <div class="gd-s">${i3d('clip')}<span><b>${mr(p.count)} प्रश्न</b><small class="mg">${s2 ? `सर्वोत्तम ${mr(s2.best)}` : 'अजून सोडवला नाही'}</small></span></div>
      <div class="gd-s">${i3d('watch')}<span><b>${mr(p.mins)} मिनिटे</b><small class="gd">${s2 ? `${mr(s2.n)} वेळा सोडवला` : 'परीक्षेसारखी वेळ'}</small></span></div>
    </div>
    <div class="gd-chips">${p.neg ? ghChip(`−${mr(p.neg)} वजा`, 'p1') : ghChip('वजा गुण नाहीत', 'p4')}${ghChip(en ? 'मराठी / English' : 'मराठी', 'p2')}${p.noex ? '' : ghChip('स्पष्टीकरणासह', 'p3')}</div>
    ${en ? `<div class="seg mode-lang gd-lang">
      <button class="${pyqLang === 'mr' ? 'on' : ''}" data-act="pyq-lang" data-v="mr">मराठी</button>
      <button class="${pyqLang === 'en' ? 'on' : ''}" data-act="pyq-lang" data-v="en">English</button></div>` : ''}
    <button class="gd-btn" data-act="pyq-go" data-m="exam">${ic('play', 'il')} परीक्षा मोडमध्ये सोडवा</button>
    <button class="gd-btn2" data-act="pyq-go" data-m="learn">${ic('bulb', 'il')} स्पष्टीकरण मोड <small>वेळेचे बंधन नाही • लगेच उत्तर</small></button>
    ${p.pdf ? pdfRow(p) : ''}
  </main>
  ${tabbar()}`;
}

// 🔴 साप्ताहिक LIVE टेस्ट — मुख्य पानावर ठळक कार्ड (सर्वांना तोच पेपर, सोमवार ते रविवार)
// या आठवड्याची तारीख-श्रेणी (सोमवार–रविवार), उदा. ‘७–१३ डिसें.’
function weekRangeMr() {
  const M = ['जाने.', 'फेब्रु.', 'मार्च', 'एप्रि.', 'मे', 'जून', 'जुलै', 'ऑग.', 'सप्टें.', 'ऑक्टो.', 'नोव्हें.', 'डिसें.'];
  const now = new Date(); const a = new Date(now); a.setDate(now.getDate() - ((now.getDay() + 6) % 7)); const b = new Date(a); b.setDate(a.getDate() + 6);
  return a.getMonth() === b.getMonth() ? `${mr(a.getDate())}–${mr(b.getDate())} ${M[b.getMonth()]}` : `${mr(a.getDate())} ${M[a.getMonth()]}–${mr(b.getDate())} ${M[b.getMonth()]}`;
}

function liveCard() {
  const tpl = mockTemplate();
  const wk = isoWeek(); const key = `${wk.y}-${wk.w}`; const ms = mockStats()[key];
  const left = 7 - ((new Date().getDay() + 6) % 7); // आजसह उरलेले दिवस
  return `    <button class="gc-live" data-act="wm-start"${tpl ? '' : ' disabled'}>
      <i class="gl-p p1"></i><i class="gl-p p2"></i><i class="gl-p p3"></i>
      ${i3d('watch', 'lg')}
      <span class="grow">
        <span class="gc-live-tag">● LIVE • ${weekRangeMr()}</span>
        <b>साप्ताहिक LIVE टेस्ट</b>
        <small>${tpl ? `${mr(tpl.count)} प्रश्न • ${mr(tpl.mins)} मिनिटे${tpl.neg ? ` • चुकीला ${mr(tpl.neg)} वजा` : ''}` : 'पेपर लोड होत आहे…'}</small>
        <small class="gc-live-end">${ms ? `✓ दिली • सर्वोत्तम ${mr(ms.best)}/${mr(ms.total)}` : left === 1 ? 'आज रात्री १२ पर्यंत!' : `रविवार रात्रीपर्यंत • ${mr(left)} दिवस शिल्लक`}</small>
      </span>
      <span class="gc-live-go">${ms ? 'पुन्हा' : 'आता द्या'}</span>
    </button>`;
}

function homeView() {
  if (isLD()) return homeViewLD();
  const e = exam();
  const d = store.dailyFor(e.id);
  const doneToday = d.date === today();
  const st = examStats(e);
  const h = new Date().getHours();
  const hello = h < 12 ? 'शुभ प्रभात' : h < 17 ? 'शुभ दुपार' : 'शुभ संध्याकाळ';
  const nm = (player?.name || user?.name || '').split(' ')[0];
  const n = nextFor(e.id);
  const fill = n && n.left !== null && n.left >= 0 ? Math.max(6, Math.min(100, 100 - n.left * 0.8)) : 100;
  const live = nikal.isLive();
  return `
  <header class="hhero">
    <div class="hh-row">
      <div class="logo">स</div><b class="hh-name">${APP.name}</b>${examChip()}
      <span class="grow"></span><div class="streak" title="सलग दिवस">${ic('flame', 'il')} ${mr(store.streak())}</div>
    </div>
${heroSlides(e, n, `
      <div class="hh-slide hh-greet">
        <div class="grow">
          <h1>${hello}${nm ? `, ${esc(nm)}` : ''}!<br>${doneToday ? '<em>आजचा सराव पूर्ण</em> — शाब्बास!' : greetLine()}</h1>
          <p>सलग ${mr(store.streak())} दिवस • ${mr(st.seen)} प्रश्न${st.seen ? ` • ${mr(st.acc)}% अचूकता` : ''}</p>
        </div>
        <div class="hh-owl">${owl(doneToday ? 'excited' : 'happy')}</div>
      </div>`)}
    <section class="daily hh-dq ${doneToday ? 'done' : ''}">
      <div>
        <span class="chip">${e.name} • रोज नवीन</span>
        <h2>आजची प्रश्नमंजुषा</h2>
        <p>${doneToday
          ? `आजचे गुण: <b>${mr(d.score)}/${mr(d.total)}</b> • उद्या नवीन प्रश्न`
          : `${mr(QUIZ.PER_TEST)} प्रश्न • प्रत्येकी ${mr(QUIZ.SECONDS_PER_Q)} सेकंद • रँकिंगचे गुण`}</p>
      </div>
      <button class="btn light" data-act="start" data-mode="daily">${doneToday ? 'पुन्हा सोडवा' : 'सुरू करा'}</button>
    </section>
    ${!(n && n.left !== null && n.left >= 0) ? `<button class="hh-cd slim" data-act="ex-open" data-v="notice"><span class="hh-ci">${ic('cal')}</span><span class="grow"><b>${esc(e.short || e.name)} • पुढची तारीख अजून जाहीर नाही</b><small>परीक्षा व सूचना पाहा</small></span><span class="arrow">›</span></button>` : `
    <button class="hh-cd" data-act="ex-open" data-v="notice">
      <span class="hh-dial" style="--p:${fill}"><span><b>${n && n.left !== null && n.left >= 0 ? mr(n.left) : '—'}</b><small>दिवस</small></span></span>
      <span class="grow"><small class="hh-k">पुढची परीक्षा • अपडेट्स</small><b>${n ? esc(n.title.replace(/^MPSC\s*/, '').replace(/\s*\(.*\)\s*$/, '')) : 'तारीख जाहीर होताच येथे'}</b>
        <span class="hh-s">${n?.date ? `${isoMr(n.date)} • नंतर निकाल` : 'परीक्षा व सूचना पाहा'}</span></span>
      <span class="hh-go">पाहा ›</span>
    </button>`}
  </header>
  <main class="wrap hh-main">
    <h3 class="sec hh-sec">सरावचे ४ स्तंभ <small>एका टॅपवर</small></h3>
    <section class="pillars">
      <button class="pl p1" data-act="tab" data-v="nikal"><span class="pl-tag">${live ? '● LIVE' : 'परीक्षेनंतर'}</span><span class="pl-ic">${ic('trophy')}</span><span class="pl-n">१</span><b>निकालापूर्वी निकाल</b><small>उत्तरे भरा → गुण, रँक, गुणपत्रक</small></button>
      <button class="pl p2" data-act="tab" data-v="pyq"><span class="pl-tag">खरे पेपर</span><span class="pl-ic">${ic('scroll')}</span><span class="pl-n">२</span><b>मागील प्रश्नपत्रिका</b><small>खरे पेपर • स्पष्टीकरणासह</small></button>
      <button class="pl p3" data-act="tab" data-v="prac"><span class="pl-tag">रोज</span><span class="pl-ic">${ic('target')}</span><span class="pl-n">३</span><b>रोजचा सराव</b><small>विषयानुसार धडे • चुकलेले पुन्हा</small></button>
      <button class="pl p4" data-act="prep-open"><span class="pl-tag">तयारी</span><span class="pl-ic">${ic('clip')}</span><span class="pl-n">४</span><b>अभ्यासक्रम व तयारी</b><small>अभ्यासक्रम • तयारीचा अंदाज</small></button>
    </section>
    ${prep.homeCard(st, store.testsFor(e.id))}
    ${premiumBlock()}
    ${user ? '' : `
    <button class="join-strip" data-act="tab" data-v="auth">
      <span class="js-ic">${ic('trophy')}</span><span class="grow"><b>${backend.kind === 'mock' ? 'तुमचे नाव जोडा' : 'रँकिंगमध्ये नाव झळकवा'}</b><small>${backend.kind === 'mock' ? 'रँकिंगमध्ये तुमचे नाव दिसेल' : 'खाते तयार करा — प्रगती सुरक्षित राहील'}</small></span><span class="arrow">›</span>
    </button>`}
    <p class="foot">नवीन प्रश्न नियमितपणे जोडले जातील.</p>
  </main>
  ${tabbar()}`;
}

// 📚 सराव टॅब — मिश्र सराव, चुकलेले, जतन, विषयानुसार धडे, टायपिंग (शेवटी)
// मुख्य पानावरील स्वाइप कार्डे — ठिपके व आपोआप पुढे
let hhTimer = null, hhHold = 0;
function bindHeroSlides() {
  clearInterval(hhTimer);
  const box = document.getElementById('hh-slides'); const dots = document.getElementById('hh-dots');
  if (!box || !dots) return;
  const idx = () => Math.round(box.scrollLeft / box.clientWidth);
  box.addEventListener('scroll', () => { if (box.scrollTop) box.scrollTop = 0; const k = idx(); [...dots.children].forEach((d, i) => d.classList.toggle('on', i === k)); }, { passive: true });
  ['touchstart', 'pointerdown'].forEach((ev) => box.addEventListener(ev, () => { hhHold = Date.now(); }, { passive: true }));
  [...dots.children].forEach((d, i) => d.addEventListener('click', () => box.scrollTo({ left: i * box.clientWidth, behavior: 'smooth' })));
  hhTimer = setInterval(() => {
    if (!document.body.contains(box)) { clearInterval(hhTimer); return; }
    if (Date.now() - hhHold < 8000) return;
    const n = box.children.length; box.scrollTo({ left: ((idx() + 1) % n) * box.clientWidth, behavior: 'smooth' });
  }, 6000);
}

function pracView() {
  const e = exam();
  const wrongN = wrongQuestions(e).length;
  const savedN = (store.get().saved || []).length;
  return `
  ${tabHead('सराव')}
  <main class="wrap">
    <button class="prac-cta" data-act="start" data-mode="mixed">
      <span class="big">${isLD() ? i3d('target') : ic('target')}</span><span class="grow"><b>मिश्र सराव</b><small>${esc(e.name)} चे सर्व विषय • ${mr(QUIZ.PER_TEST)} प्रश्न • ${mr(QUIZ.SECONDS_PER_Q)} सेकंद</small></span><span class="pc-go">सुरू करा</span>
    </button>
    <div class="row2">
      <button class="card action ${wrongN ? '' : 'disabled'}" data-act="start" data-mode="wrong">
        <span class="big">${isLD() ? i3d('redo') : ic('redo')}</span><b>चुकलेले प्रश्न</b><small>${wrongN ? `${mr(wrongN)} प्रश्न पुन्हा सोडवा` : 'अजून काही नाही 🎉 चुकलेले प्रश्न इथे येतील'}</small>
      </button>
      <button class="card action" data-act="tab" data-v="saved">
        <span class="big">${isLD() ? i3d('star') : ic('star')}</span><b>जतन केलेले</b><small>${savedN ? `${mr(savedN)} प्रश्न` : `प्रश्न सोडवताना ${ic('star', 'il')} दाबा`}</small>
      </button>
    </div>
    <h3 class="sec">${e.name} • विषयानुसार सराव</h3>
    <section class="subjects">
      ${e.subjects.map((sid) => {
        const s = subj[sid];
        const ss = subjectStats(sid);
        return `
        <button class="subject" style="--c:${s.color}" data-act="path" data-sid="${s.id}">
          <span class="ico">${sic(s.id)}</span>
          <span class="sj-t"><b>${s.name}</b>
          ${store.pathOf(pk(s.id)).n || ss.seen ? `<small>धडा ${mr(store.pathOf(pk(s.id)).n + 1)}${ss.seen ? ` • ${mr(ss.acc)}%` : ''}</small>
          <i class="bar"><i style="width:${((store.pathOf(pk(s.id)).n % PER_UNIT) / PER_UNIT) * 100}%"></i></i>` : '<small class="sj-go">सुरू करा ›</small>'}</span>
        </button>`;
      }).join('')}
    </section>
    <h3 class="sec">टायपिंग (कौशल्य चाचणी)</h3>
    ${typing.homeCard()}
  </main>
  ${tabbar()}`;
}

function mockView(animate) {
  trackQ();
  const it = quiz.items[quiz.i];
  const a = quiz.answers[quiz.i];
  const s = subj[it.q.s];
  const done = quiz.answers.filter(Boolean).length;
  const last = quiz.i === quiz.items.length - 1;
  const learn = quiz.learn;
  const shown = learn && a;
  return `
  <header class="qtop">
    <button class="icon-btn" data-act="exit" aria-label="बाहेर">${ic('x')}</button>
    <div class="qprog"><i style="width:${(done / quiz.items.length) * 100}%"></i></div>
    ${learn ? `<div class="mock-clock learn">${ic('bulb', 'il')} ${mr(quiz.answers.filter((x) => x && x.ok).length)}/${mr(done)}</div>` : `<div class="mock-clock">${ic('timer', 'il')} <span id="timer">${clock(quiz.deadline - Date.now())}</span></div>`}
  </header>
  <main class="wrap quiz ${animate ? 'enter' : ''}">
    <div class="qmeta">
      <span class="tag" style="--c:${s.color}">${sic(s.id, 'il')} ${s.name}</span>
      <span>प्रश्न ${mr(quiz.i + 1)}/${mr(quiz.items.length)} • सोडवले ${mr(done)}</span>
    </div>
    <h2 class="qtext">${esc(it.q.q)}</h2>
    ${it.q.img ? `<img class="qimg" src="${esc(it.q.img)}" alt="आकृती">` : ''}
    <div class="opts">
      ${it.opts.map((o, k) => {
        const cls = shown ? (k === it.correct ? 'right' : k === a.choice ? 'wrong' : 'dim') : (a && a.choice === k ? 'picked' : '');
        return `<button class="opt ${cls}" data-act="ans" data-k="${k}" ${shown ? 'disabled' : ''}>
          <span class="l">${LETTERS[k]}</span><span class="t">${esc(o)}</span></button>`;
      }).join('')}
    </div>
    ${shown ? `<div class="explain ${a.ok ? 'ok' : 'no'}">
        <div class="ex-head">${mascot(a.ok ? 'correct' : 'wrong')}<b>${a.ok ? `${ic('ok', 'il')} बरोबर!` : `${ic('x', 'il')} चूक`}</b></div>
        ${explainHtml(it.q, it.opts, it.correct, a.choice)}
      </div>` : ''}
    <div class="qactions three">
      <button class="btn ghost" data-act="prev" ${quiz.i ? '' : 'disabled'}>← मागील</button>
      ${quiz.pyq || quiz.pool ? '<span></span>' : `<button class="btn ghost" data-act="save" aria-label="जतन करा">${store.isSaved(it.q.id) ? `${ic('star', 'il st-on', true)}` : `${ic('star', 'il')}`}</button>`}
      <button class="btn primary" data-act="next">${last ? (learn ? 'निकाल पहा' : 'पेपर जमा करा') : a ? 'पुढील →' : 'सोडा →'}</button>
    </div>
    ${!learn && !last ? '<button class="btn ghost submit-early" data-act="submit">✔ पेपर आत्ताच जमा करा</button>' : ''}
    ${learn ? `<p class="muted small center">${ic('bulb', 'il')} स्पष्टीकरण मोड • वेळेचे बंधन नाही</p>` : quiz.mock.neg ? `<p class="muted small center">चुकीच्या उत्तराला ${mr(quiz.mock.neg)} गुण वजा • उत्तर बदलता येते</p>` : '<p class="muted small center">उत्तर बदलता येते • निकाल शेवटी</p>'}
  </main>`;
}

function quizView(animate = true) {
  if (quiz.mock) return mockView(animate);
  const it = quiz.items[quiz.i];
  const a = quiz.answers[quiz.i];
  const removed = quiz.removed[quiz.i];
  const s = subj[it.q.s];
  const saved = store.isSaved(it.q.id);
  const p = (quiz.i + (a ? 1 : 0)) / quiz.items.length;
  return `
  <header class="qtop">
    <button class="icon-btn" data-act="exit" aria-label="बाहेर">${ic('x')}</button>
    <div class="qprog"><i style="width:${p * 100}%"></i></div>
    <div class="ring ${a ? 'stop' : ''}" style="--p:${a ? 0 : quiz.left / QUIZ.SECONDS_PER_Q}"><span id="timer">${a ? '✓' : mr(quiz.left)}</span></div>
  </header>
  <main class="wrap quiz ${animate ? 'enter' : ''}">
    <div class="qmeta">
      <span class="tag" style="--c:${s.color}">${sic(s.id, 'il')} ${s.name}</span>
      <span>प्रश्न ${mr(quiz.i + 1)}/${mr(quiz.items.length)}</span>
    </div>
    <h2 class="qtext">${esc(it.q.q)}</h2>
    <div class="opts">
      ${it.opts.map((o, k) => {
        let cls = '';
        if (a) cls = k === it.correct ? 'right' : k === a.choice ? 'wrong' : 'dim';
        else if (removed.includes(k)) cls = 'gone';
        return `<button class="opt ${cls}" data-act="ans" data-k="${k}" ${a || removed.includes(k) ? 'disabled' : ''}>
          <span class="l">${LETTERS[k]}</span><span class="t">${esc(o)}</span>
        </button>`;
      }).join('')}
    </div>
    ${a ? `
      <div class="explain ${a.ok ? 'ok' : 'no'}">
        <div class="ex-head">${mascot(a.ok ? 'correct' : 'wrong')}<b>${a.ok ? `${ic('ok', 'il')} बरोबर!` : a.choice === -1 ? `${ic('clock', 'il')} वेळ संपली` : `${ic('x', 'il')} चूक`}</b></div>
        ${explainHtml(it.q, it.opts, it.correct, a.choice)}
      </div>
      <div class="qactions">
        <button class="btn ghost" data-act="save">${saved ? `${ic('star', 'il st-on', true)} जतन केले` : `${ic('star', 'il')} जतन करा`}</button>
        <button class="btn primary" data-act="next">${quiz.i < quiz.items.length - 1 ? 'पुढील प्रश्न →' : 'निकाल पहा'}</button>
      </div>` : `
      <div class="qactions">
        <button class="btn ghost" data-act="save" aria-label="जतन करा">${saved ? `${ic('star', 'il st-on', true)}` : `${ic('star', 'il')}`}</button>
        <button class="btn lifeline" data-act="fifty" ${removed.length ? 'disabled' : ''}>
          ५०:५० ${quiz.fifty > 0 ? `<small>(${mr(quiz.fifty)} मोफत)</small>` : '<small>▶ जाहिरात</small>'}
        </button>
      </div>`}
  </main>`;
}

// गुलाल रचना: निकालात विषयनिहाय रंगीत पट्ट्या (२+ विषय असतील तरच)
function glSubjBars() {
  const by = {};
  quiz.items.forEach((it, k) => { const sid = it.q.s; if (!sid) return; const b = (by[sid] ||= { n: 0, r: 0 }); b.n += 1; if (quiz.answers[k]?.ok) b.r += 1; });
  // सर्व विषय (कमकुवत आधी) — बेरीज एकूण प्रश्नांइतकी; ०% ला रिकामी पट्टी
  const rows = Object.entries(by).sort((a, b) => a[1].r / a[1].n - b[1].r / b[1].n || b[1].n - a[1].n);
  if (rows.length < 2) return '';
  const col = (p) => (p >= 70 ? '#159A5B' : p >= 40 ? '#E08A00' : '#D93B3B');
  return `<div class="gc-bars">${rows.map(([sid, b]) => { const p = Math.round((b.r / b.n) * 100); return `<div class="gc-bar"><i style="background:${col(p)}"></i><span class="t">${esc(subj[sid]?.name || sid)}</span><span class="b"><u style="width:${p}%;background:${col(p)}"></u></span><span class="v">${mr(b.r)}/${mr(b.n)}</span></div>`; }).join('')}</div>`;
}

// गुलाल रचना: निकालाचे ‘रंग उधळला’ शीर्ष (६०%+ = उधळला)
function glTicket(pct, total, min, sec) {
  const ok = pct >= 60;
  const P = [['-30px', '30px', 90, '#D6246E', 0.22], ['78%', '6px', 110, '#FFB300', 0.22], ['86%', '150px', 56, '#7B2FF7', 0.18], ['-14px', '170px', 46, '#18B26B', 0.18],
    ['12%', '24px', 10, '#D6246E', 0.85], ['90%', '110px', 8, '#7B2FF7', 0.85], ['22%', '130px', 7, '#FFB300', 0.9], ['72%', '86px', 12, '#18B26B', 0.6], ['50%', '8px', 8, '#FF8A00', 0.8]];
  return `<div class="gc-res ${ok ? '' : 'low'}">
      ${P.map(([x, y, r, c, o]) => `<i style="left:${x};top:${y};width:${r}px;height:${r}px;background:${c};opacity:${o}"></i>`).join('')}
      <div class="gc-score">${mr(quiz.score)}<small>/${mr(total)}</small></div>
      <h2>${ok ? 'रंग <em>उधळला!</em>' : 'रंग <em>अजून बाकी!</em>'}</h2>
      <p>${esc(quiz.title)} • ${mr(pct)}% अचूकता • ${mr(min)}:${mr(String(sec).padStart(2, '0'))} मिनिटे</p>
    </div>`;
}

// निकाल आल्यावर विद्यार्थ्याचे स्वतःचे ध्येय-चिन्ह उडी मारून येते (पुन्हा काढल्यावर नाही)
function resBadge(pct) {
  const a = avatarOf(store.get().av) || avatarOf('dhyey');
  const first = !quiz.badgeShown; quiz.badgeShown = true;
  const win = pct >= 60;
  const dust = first && win ? Array.from({ length: 16 }, (_, k) => { const an = (k / 16) * 6.283; const r = 62 + (k % 4) * 16; return `<i style="--x:${Math.round(Math.cos(an) * r)}px;--y:${Math.round(Math.sin(an) * r * 0.75)}px;--s:${5 + (k % 5) * 3}px;background:${['#F0287F', '#FFB400', '#FF6A1F', '#9A4BE0', '#1FB45F'][k % 5]}"></i>`; }).join('') : '';
  return `<div class="rb ${first ? (win ? 'win' : 'soft') : ''}">${dust}<img src="${avSrc(a.id)}" alt="${esc(a.mr)}"></div>`;
}

function resultView() {
  const total = quiz.items.length;
  const wrong = quiz.answers.filter((a) => a && !a.ok && a.choice !== -1).length;
  const skipped = quiz.answers.filter((a) => !a || a.choice === -1).length;
  const pct = Math.round((quiz.score / total) * 100);
  const msg = pct >= 80 ? 'उत्कृष्ट! असाच सराव सुरू ठेवा' : pct >= 50 ? 'छान! थोडा अजून सराव करा.' : 'हरकत नाही, चुकलेले प्रश्न पुन्हा सोडवा.';
  const min = Math.floor(quiz.secs / 60);
  const sec = quiz.secs % 60;
  let ptsLine = '';
  if (quiz.pts > 0) {
    ptsLine = user
      ? `<div class="pts-note ok">${ic('trophy', 'il')} <b>+${mr(quiz.pts)} रँकिंग गुण</b> ${examById[quiz.exam].name} रँकिंगमध्ये जोडले</div>`
      : `<button class="pts-note" data-act="tab" data-v="auth">${ic('trophy', 'il')} <b>+${mr(quiz.pts)} रँकिंग गुण</b> मिळाले! खाते तयार करा आणि रँकिंगमध्ये या ›</button>`;
  } else if (quiz.ranked === false && quiz.mode !== 'level') {
    ptsLine = '<div class="pts-note muted">ही सराव चाचणी होती; रँकिंगचे गुण आजची प्रश्नमंजुषा, धडे व मिश्र चाचणीला मिळतात.</div>';
  }
  const isLvl = quiz.mode === 'level';
  const nextIdx = quiz.lvl + 1;
  const hasNext = isLvl && quiz.stars > 0 && nextIdx < levelCount(quiz.sid);
  const lvlBox = isLvl ? `
      <div class="lvl-stars">${[1, 2, 3].map((k) => `<span class="${k <= quiz.stars ? 'on' : ''}">★</span>`).join('')}</div>
      <p class="lvl-msg">${quiz.stars ? `धडा ${mr(quiz.lvl + 1)} पूर्ण!${quiz.chest ? ` ${ic('gift', 'il')} खजिना उघडला: +३० XP` : ''}` : 'धडा पूर्ण करण्यासाठी किमान ६ प्रश्न बरोबर हवेत. पुन्हा प्रयत्न करा!'}</p>` : '';
  const say = owlLine(pct, isLvl ? quiz.stars > 0 : undefined);
  const owlBox = `<div class="owl-say">${owl(say.mood)}<div class="bubble">${say.line}</div></div>`;
  const xpLine = `<div class="xp-note">${ic('zap', 'il')} +${mr(quiz.xp)} XP${quiz.levelUp ? ` • ${ic('party', 'il')} नवीन पद ${mr(quiz.levelUp)} मिळाले!` : ''}</div>`;
  return `
  <header class="top slim"><h1>${isLvl ? 'धड्याचा निकाल' : 'निकाल'}</h1></header>
  <main class="wrap">
    <section class="result">
      ${mandal.resultCard(quiz)}
      ${prize.resultCard(quiz)}
      ${isLD() ? resBadge(pct) + glTicket(pct, total, min, sec) : owlBox}
      ${lvlBox}
      <div class="res-top">
        <button class="btn primary" data-act="review">${ic('list', 'il')} उत्तरे पाहा</button>
        <button class="btn ghost" data-act="share">${ic('share', 'il')} शेअर करा</button>
        ${hasNext ? `<button class="btn go" data-act="start" data-mode="level" data-sid="${quiz.sid}" data-lvl="${nextIdx}">पुढील धडा ${mr(nextIdx + 1)} →</button>` : ''}
        ${isLvl && !quiz.stars ? `<button class="btn go" data-act="start" data-mode="level" data-sid="${quiz.sid}" data-lvl="${quiz.lvl}">पुन्हा प्रयत्न करा</button>` : ''}
      </div>
      ${isLD() ? '' : `<div class="score-ring" style="--p:${quiz.score / total}">
        <div><b>${mr(quiz.score)}</b><span>/${mr(total)}</span></div>
      </div>
      <h2>${quiz.title}</h2>`}
      ${isLD() ? glSubjBars() : `<p>${msg}</p>`}
      <div class="mini-stats in">
        <div><b class="g">${mr(quiz.score)}</b><span>बरोबर</span></div>
        <div><b class="r">${mr(wrong)}</b><span>चूक</span></div>
        <div><b>${mr(skipped)}</b><span>${quiz.mock ? 'सोडलेले' : 'वेळ संपली'}</span></div>
        <div><b>${mr(min)}:${mr(String(sec).padStart(2, '0'))}</b><span>वेळ</span></div>
      </div>
      ${quiz.mode === 'diag' ? diagBox() : ''}
      ${quiz.mock && !quiz.learn ? timeBox() : ''}
      ${quiz.mock ? `<div class="xp-note">${ic('pen', 'il')} ${quiz.mock.neg ? `ऋण गुणांसह निव्वळ गुण: <b>${mr(quiz.net)}</b>/${mr(total)}` : `गुण: <b>${mr(quiz.score)}</b>/${mr(total)}`}</div>` : ''}
      ${xpLine}
      ${ptsLine}
    </section>
    <div class="stack res-act">
      ${isLvl ? `<button class="btn ghost" data-act="path" data-sid="${quiz.sid}">मार्गावर परत जा</button>` : `<button class="btn ghost" data-act="again">${quiz.mandal ? 'मंडळात परत जा' : 'पुन्हा नवीन चाचणी'}</button>`}
      <button class="btn ghost" data-act="tab" data-v="home">मुख्य पानावर जा</button>
    </div>
    ${ADCFG.RESULT_BOX && boxAdsOn() ? `<div class="box-ad res-box" id="res-box"><small>जाहिरात</small>${boxSlotHtml('निकाल पानाच्या तळाशी 300×250 जाहिरात')}</div>` : ''}
  </main>`;
}
// निकाल पानाच्या तळाशी चौकोनी जाहिरात: जागा पूर्ण दिसली की दाखवा, वर गेल्यावर काढा (खालची पट्टी परत)
let resIo = null;
function bindResultBox() {
  resIo?.disconnect(); resIo = null;
  const el = document.getElementById('res-box');
  if (!el) { hideBox('result'); return; }
  resIo = new IntersectionObserver(([e]) => {
    if (view !== 'result') { hideBox('result'); return; }
    if (e.isIntersecting && e.intersectionRatio >= 0.95) {
      const b = e.target.getBoundingClientRect();
      showBox('result', 'BOTTOM', innerHeight - b.bottom + 12);
    } else hideBox('result');
  }, { threshold: [0, 0.5, 0.95] });
  resIo.observe(el);
}

function reviewCard(q, opts, correct, choice, idx) {
  const saved = store.isSaved(q.id);
  return `
  <article class="rcard">
    <div class="qmeta"><span class="tag" style="--c:${subj[q.s].color}">${subj[q.s].name}</span>
      ${idx != null ? `<span>प्रश्न ${mr(idx + 1)}</span>` : ''}
      <button class="star" data-act="save-id" data-id="${q.id}" aria-label="जतन">${saved ? `${ic('star', 'il st-on', true)}` : `${ic('star', 'il')}`}</button>
    </div>
    <h4>${esc(q.q)}</h4>
    ${q.img ? `<img class="qimg" src="${esc(q.img)}" alt="आकृती">` : ''}
    <ul>
      ${opts.map((o, k) => `<li class="${k === correct ? 'right' : k === choice ? 'wrong' : ''}"><span>${LETTERS[k]}</span>${esc(o)}</li>`).join('')}
    </ul>
    ${q.x ? `<div class="ex rich">${explainHtml(q, opts, correct, choice)}</div>` : `<p class="ex">${ic('bulb', 'il')} ${esc(q.e)}</p>`}
  </article>`;
}

function reviewView() {
  const list = quiz.items.map((it, i) => ({ it, a: quiz.answers[i], i })).filter((x) => !reviewOnlyWrong || !x.a || !x.a.ok);
  return `
  <header class="top slim"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><h1>उत्तरे</h1></header>
  <main class="wrap">
    <div class="seg">
      <button class="${!reviewOnlyWrong ? 'on' : ''}" data-act="filter" data-v="all">सर्व</button>
      <button class="${reviewOnlyWrong ? 'on' : ''}" data-act="filter" data-v="wrong">फक्त चुकलेले</button>
    </div>
    ${list.length ? list.map(({ it, a, i }) => reviewCard(it.q, it.opts, it.correct, a ? a.choice : -1, i)).join('')
      : '<p class="empty">एकही चूक नाही!</p>'}
  </main>`;
}

function savedView() {
  const ids = store.get().saved.filter((id) => byId[id]);
  return `
  <header class="top slim"><h1>जतन केलेले प्रश्न</h1></header>
  <main class="wrap">
    ${ids.length ? `
      <button class="btn primary full" data-act="start" data-mode="saved">या प्रश्नांची चाचणी द्या</button>
      ${ids.slice(0, 100).map((id) => { const it = buildItems([byId[id]], rng(id))[0]; return reviewCard(it.q, it.opts, it.correct, -2); }).join('')}`
      : `<div class="empty"><span>${ic('star')}</span><p>चाचणी देताना ${ic('star', 'il')} दाबून महत्त्वाचे प्रश्न येथे जतन करा.</p></div>`}
  </main>
  ${tabbar()}`;
}

// ---------- रँकिंग ----------
async function loadRank(force = false) {
  const e = rankExam || exam().id;
  const key = `${e}-${rankPeriod}`;
  const c = rankCache[key];
  if (!force && c && Date.now() - c.at < 5 * 60000) return;
  rankCache[key] = { at: Date.now(), loading: true, list: c?.list || [] };
  render();
  try {
    const list = await backend.leaderboard(e, rankPeriod);
    let mine = null;
    if (user) {
      const p = await backend.getPlayer(user.uid);
      player = p;
      const pts = p?.[scoreField(e, rankPeriod)] || 0;
      mine = { pts, rank: pts ? await backend.rankOf(e, rankPeriod, pts) : null };
    }
    rankCache[key] = { at: Date.now(), list, mine };
  } catch (err) {
    rankCache[key] = { at: 0, list: [], error: errText(err) };
  }
  if (view === 'rank') render();
}

function rankView() {
  const e = examById[rankExam || exam().id];
  const c = rankCache[`${e.id}-${rankPeriod}`] || { loading: true, list: [] };
  const list = c.list || [];
  const top = list.slice(0, 3);
  const podium = [top[1], top[0], top[2]];
  const row = (p, i) => `
    <li class="${user && p.uid === user.uid ? 'me' : ''}">
      <span class="rk">${mr(i + 1)}</span>
      <span class="av" style="--h:${(p.name.charCodeAt(0) * 37) % 360}">${esc(p.name.slice(0, 1))}</span>
      <span class="grow"><b>${esc(p.name)}</b><small>${esc(p.dist || '')}</small></span>
      <span class="pts">${mr(p.pts)}</span>
    </li>`;
  let mineCard;
  if (!user) {
    mineCard = `<button class="my-rank cta" data-act="tab" data-v="auth"><span>${ic('trophy')}</span><span class="grow"><b>तुमचे नाव या यादीत पाहायचे आहे?</b><small>मोफत खाते तयार करा</small></span><span class="arrow">›</span></button>`;
  } else if (c.mine) {
    mineCard = `<div class="my-rank">${myAv()}
      <span class="grow"><b>तुमचा क्रमांक: ${c.mine.rank ? '#' + mr(c.mine.rank) : '–'}</b><small>${c.mine.pts ? `${mr(c.mine.pts)} गुण` : 'या कालावधीत अजून गुण नाहीत. चाचणी द्या!'}</small></span></div>`;
  } else mineCard = '';

  return `
  <header class="top slim rank-top">
    <h1>रँकिंग</h1>
    <button class="icon-btn" data-act="rank-refresh" aria-label="पुन्हा लोड करा">⟳</button>
  </header>
  <main class="wrap">
    <div class="exam-tabs">
      ${EXAMS.map((x) => `<button class="${x.id === e.id ? 'on' : ''}" data-act="rank-exam" data-id="${x.id}">${sic(x.id, 'il')} ${x.short}</button>`).join('')}
    </div>
    <div class="seg">
      <button class="${rankPeriod === 'week' ? 'on' : ''}" data-act="rank-period" data-v="week">या आठवड्यात</button>
      <button class="${rankPeriod === 'all' ? 'on' : ''}" data-act="rank-period" data-v="all">सर्वकाळ</button>
    </div>
    ${backend.kind === 'mock' ? (globalThis.Capacitor?.isNativePlatform?.() ? '<p class="demo-note">सर्व विद्यार्थ्यांची एकत्र रँकिंग लवकरच सुरू होईल. सध्या तुमचे गुण या फोनवर जतन होतात.</p>' : '<p class="demo-note">डेमो: इतर नावे नमुना आहेत.</p>') : ''}
    ${mineCard}
    ${c.error ? `<p class="empty">${esc(c.error)}</p>` : c.loading && !list.length ? '<p class="empty">लोड होत आहे…</p>' : !list.length
      ? `<div class="empty"><span>${ic('flag')}</span><p>अजून कोणीही गुण मिळवलेले नाहीत. पहिले तुम्ही व्हा!</p></div>`
      : `
      <section class="podium">
        ${podium.map((p, k) => (p ? `
          <div class="pod p${[2, 1, 3][k]}">
            <span class="crown m${k}">${ic('medal')}</span>
            <span class="av" style="--h:${(p.name.charCodeAt(0) * 37) % 360}">${esc(p.name.slice(0, 1))}</span>
            <b>${esc(p.name)}</b><small>${esc(p.dist || '')}</small>
            <div class="step"><span>${mr(p.pts)}</span></div>
          </div>` : '<div class="pod empty-pod"></div>')).join('')}
      </section>
      <ol class="ranklist">${list.slice(3).map((p, i) => row(p, i + 3)).join('')}</ol>
      <p class="foot">टॉप ५० • प्रत्येक बरोबर उत्तराला ${mr(POINTS_PER_CORRECT)} गुण • आठवडा सोमवारी नव्याने सुरू होतो</p>`}
  </main>
  ${tabbar()}`;
}

// ---------- प्रोफाइल (मी) ----------
function chartSvg(hist) {
  const pts = hist.slice(0, 15).reverse().map((h) => Math.round((h.score / h.total) * 100));
  if (pts.length < 2) return '<p class="muted small">प्रगतीचा आलेख पाहण्यासाठी किमान २ चाचण्या द्या.</p>';
  const W = 320; const H = 130; const P = 18;
  const x = (i) => P + (i * (W - 2 * P)) / (pts.length - 1);
  const y = (v) => H - P - (v * (H - 2 * P)) / 100;
  const line = pts.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${line} L${x(pts.length - 1).toFixed(1)},${H - P} L${x(0).toFixed(1)},${H - P} Z`;
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="शेवटच्या चाचण्यांचे गुण">
    ${[0, 50, 100].map((g) => `<line x1="${P}" x2="${W - P}" y1="${y(g)}" y2="${y(g)}" class="grid"/><text x="2" y="${y(g) + 4}" class="gl">${mr(g)}</text>`).join('')}
    <path d="${area}" class="area"/><path d="${line}" class="line"/>
    ${pts.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" class="dot"/>`).join('')}
  </svg>`;
}

let meTab = 'prog';
function meView() {
  const e = exam();
  const d = store.get();
  const hist = d.hist.filter((h) => h.exam === e.id);
  const first5 = hist.slice(-5);
  const last5 = hist.slice(0, 5);
  const avg = (a) => (a.length ? Math.round(a.reduce((s, h) => s + (h.score / h.total) * 100, 0) / a.length) : 0);
  const improve = hist.length >= 6 ? avg(last5) - avg(first5) : null;
  const st = examStats(e);

  const head = user ? `
    <section class="profile">
      <button class="av-btn" data-act="av-pick" aria-label="अवतार निवडा">${myAv('big')}<i class="av-edit">${ic('pencil')}</i></button>
      <div class="grow"><h2>${esc(player?.name || user.name)}</h2><p>${esc(player?.dist || '')}${player?.dist ? ' • ' : ''}${esc(user.email)}</p>
        ${(() => { const a = avatarOf(store.get().av); return a ? `<button class="goal-chip" data-act="av-pick">${ic('target', 'il')} ${goalLine(a)}</button>` : `<button class="goal-chip empty" data-act="av-pick">${ic('target', 'il')} तुमचं ध्येय-अवतार निवडा ›</button>`; })()}</div>
      <button class="icon-btn soft" data-act="edit-profile" aria-label="प्रोफाइल बदला">${ic('pencil')}</button>
    </section>
    <section class="mini-stats">
      <div><b>${mr(player?.[scoreField(e.id, 'all')] || 0)}</b><span>${e.short} गुण</span></div>
      <div><b>${mr(player?.[scoreField(e.id, 'week')] || 0)}</b><span>या आठवड्यात</span></div>
      <div><b>${mr(player?.tot || 0)}</b><span>एकूण गुण</span></div>
    </section>` : `
    <section class="auth-card">
      ${backend.kind === 'mock' ? `<h2>तुमचे नाव जोडा</h2>
      <ul><li>${ic('trend', 'il')} तुमची प्रगती या फोनवर जतन होते</li><li>${ic('trophy', 'il')} रोजची व साप्ताहिक रँकिंग पाहा</li></ul>` : `<h2>तुमची प्रगती सुरक्षित ठेवा</h2>
      <ul><li>${ic('trophy', 'il')} रँकिंगमध्ये नाव व क्रमांक</li><li>${ic('trend', 'il')} सर्व चाचण्यांचे निकाल कायमचे जतन</li><li>${ic('phone', 'il')} फोन बदलला तरी प्रगती तशीच</li></ul>`}
      <div class="row2"><button class="btn primary" data-act="auth-mode" data-v="signup">खाते तयार करा</button><button class="btn ghost" data-act="auth-mode" data-v="login">लॉगिन</button></div>
    </section>`;

  const T = [['prog', 'प्रगती', 'chart'], ['acct', user ? 'खाते' : 'खाते व प्रीमियम', 'user'], ['set', 'सेटिंग', 'list']];
  return `
  ${tabHead(user ? 'माझे प्रोफाइल' : 'मी')}
  <main class="wrap me-wrap">
    <div class="me-seg">${T.map(([k, l, i]) => `<button class="${meTab === k ? 'on' : ''}" data-act="me-tab" data-v="${k}">${ic(i, 'il')} ${l}</button>`).join('')}</div>
    ${meTab === 'prog' ? `
    <div class="me-links">
      <button data-act="tab" data-v="rank"><span>${ic('trophy')}</span><b>रँकिंग</b><small>आजची • साप्ताहिक</small></button>
      <button data-act="tab" data-v="saved"><span>${ic('star')}</span><b>जतन प्रश्न</b><small>${mr((store.get().saved || []).length)} प्रश्न</small></button>
      <button data-act="prep-open"><span>${ic('trend')}</span><b>तयारी</b><small>अंदाज व कमकुवत विषय</small></button>
    </div>
    ${(() => { const u = userLevel(); return `<section class="lvl-card"><span class="lv-ring big" style="--p:${u.cur / u.need}"><b>${mr(u.L)}</b></span><div class="grow"><b>पद ${mr(u.L)}</b><small>पुढील पदासाठी ${mr(u.need - u.cur)} XP बाकी • एकूण ${mr(store.get().xp || 0)} XP</small><i class="bar" style="--c:var(--saffron)"><i style="width:${(u.cur / u.need) * 100}%"></i></i></div></section>`; })()}
    <h3 class="sec">${e.name} • प्रगती</h3>
    ${!hist.length && !st.seen ? `<section class="me-empty">${isLD() ? i3d('books', 'lg') : owl('happy')}<div><b>पहिली चाचणी द्या</b><p>इथे तुमची सलग दिवस, अचूकता, विषयानुसार प्रगती व चाचण्यांचा इतिहास दिसेल.</p><button class="btn primary" data-act="start" data-mode="mixed">${ic('target', 'il')} मिश्र सराव सुरू करा</button></div></section>` : `
    <section class="mini-stats">
      <div><b>${ic('flame', 'il fl')} ${mr(store.streak())}</b><span>सलग दिवस</span></div>
      <div><b>${mr(hist.length)}</b><span>चाचण्या</span></div>
      <div><b>${mr(st.acc)}%</b><span>अचूकता</span></div>
    </section>
    <section class="panel">
      <div class="panel-h"><b>शेवटच्या चाचण्यांचे गुण (%)</b>
        ${improve !== null ? `<span class="delta ${improve >= 0 ? 'up' : 'down'}">${improve >= 0 ? '▲' : '▼'} ${mr(Math.abs(improve))}% ${improve >= 0 ? 'सुधारणा' : 'घट'}</span>` : ''}</div>
      ${chartSvg(hist)}
    </section>

    <h3 class="sec">विषयानुसार अचूकता</h3>
    <section class="statlist">
      ${e.subjects.map((sid) => {
        const s = subj[sid];
        const ss = subjectStats(sid);
        return `<div class="srow">
          <span class="ico" style="--c:${s.color}">${sic(s.id)}</span>
          <div class="grow"><b>${s.name}</b>
            <i class="bar" style="--c:${s.color}"><i style="width:${ss.acc ?? 0}%"></i></i>
            <small>${mr(ss.seen)} प्रश्न सोडवले</small></div>
          <b class="pct">${ss.acc === null ? '–' : mr(ss.acc) + '%'}</b>
        </div>`;
      }).join('')}
    </section>

    <h3 class="sec">चाचण्यांचा इतिहास</h3>
    ${hist.length ? `<section class="statlist hist">${hist.slice(0, 20).map((h) => `
      <div class="srow">
        <span class="hscore ${h.score / h.total >= 0.7 ? 'good' : h.score / h.total >= 0.4 ? 'mid' : 'low'}">${mr(h.score)}/${mr(h.total)}</span>
        <div class="grow"><b>${esc(h.title || '')}</b><small>${dateMr(h.at)}${h.pts ? ` • +${mr(h.pts)} गुण` : ''}</small></div>
      </div>`).join('')}</section>` : '<p class="muted small">अजून एकही चाचणी दिली नाही.</p>'}`}
` : meTab === 'acct' ? `
    ${head}
    ${refCard()}
    ${premiumOk() ? `<button class="me-card" data-act="premium-info"><b>${ic('crown', 'il')} प्रीमियम सक्रिय</b><small>${subActive() ? 'Google Play सदस्यता • जाहिरात-मुक्त' : refDaysLeft() && !permPremium() ? `आमंत्रणातून • ${mr(refDaysLeft())} दिवस बाकी` : (permPremium() ? 'Admin • सर्व विभाग मोफत उघडे' : 'सर्व प्रीमियम विभाग उघडे')}</small></button>` : `<button class="prem-cta" data-act="premium-info"><span>${ic('crown')}</span><span class="grow"><b>गुलाल प्रीमियम घ्या</b><small>जाहिरात-मुक्त • अंदाज पेपर • सर्व युक्त्या</small></span><em>₹${mr(PREMIUM.PRICE)}/महिना</em></button>`}` : `
    ${notifyCard(notifyPerm)}
    <section class="me-card set-list">
      <button data-act="tab" data-v="pick">${ic('target', 'il')}<span class="grow"><b>परीक्षा बदला</b><small>सध्या: ${esc(e.name)}</small></span><span class="arrow">›</span></button>
      ${reels.meRow()}
      <a href="${APP.privacyUrl}" target="_blank" rel="noopener">${ic('shield', 'il')}<span class="grow"><b>गोपनीयता धोरण</b><small>तुमची माहिती कशी वापरली जाते</small></span><span class="arrow">›</span></a>
      ${user ? '<button data-act="logout">' + ic('logout', 'il') + '<span class="grow"><b>लॉगआउट</b><small>या फोनवरून बाहेर पडा</small></span></button>' : ''}
    </section>
    <section class="me-card danger-zone">
      <b>${ic('warn', 'il')} धोकादायक</b>
      <small>ही क्रिया परत घेता येणार नाही. आधी खात्री विचारली जाईल.</small>
      ${user ? '<button class="btn link danger" data-act="delete-account">खाते कायमचे हटवा</button>' : '<button class="btn link danger" data-act="reset">या फोनवरील प्रगती पुसून टाका</button>'}
    </section>
    <p class="muted small ver-foot" style="margin:20px 4px 4px;line-height:1.5">${premiumOk() ? `<b style="color:#C86A10">${ic('crown', 'il')} प्रीमियम सक्रिय</b><br>` : ''}‘${brandName()}’ हे खाजगी शैक्षणिक अ‍ॅप आहे. हे MPSC, महाराष्ट्र शासन किंवा कोणत्याही सरकारी संस्थेशी संलग्न नाही. मागील प्रश्नपत्रिका व परीक्षांच्या तारखा अधिकृत संकेतस्थळ mpsc.gov.in वरून घेतल्या आहेत; अधिकृत माहितीसाठी ते संकेतस्थळ पाहा.</p>
    <div class="stack">
    </div>
`}
    <div style="height:110px"></div>
  </main>
  ${tabbar()}`;
}

function distOptions(sel = '') {
  return `<option value="">जिल्हा निवडा</option>${DISTRICTS.map((d) => `<option ${d === sel ? 'selected' : ''}>${d}</option>`).join('')}`;
}

function authView() {
  const m = authMode;
  const title = m === 'signup' ? 'नवीन खाते' : m === 'login' ? 'लॉगिन' : 'पासवर्ड विसरलात?';
  return `
  <header class="top slim"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><h1>${title}</h1></header>
  <main class="wrap">
    ${m === 'signup' && referredBy() && !claimDone() ? `<div class="ref-note">${ic('gift', 'il')} मित्राच्या आमंत्रणावरून आलात! खाते तयार केल्यावर तुमच्या मित्राला ${mr(REF_DAYS)} दिवस प्रीमियम मोफत मिळेल.</div>` : ''}
    ${m !== 'reset' ? `<div class="seg">
      <button class="${m === 'signup' ? 'on' : ''}" data-act="auth-mode" data-v="signup">नवीन खाते</button>
      <button class="${m === 'login' ? 'on' : ''}" data-act="auth-mode" data-v="login">लॉगिन</button>
    </div>` : ''}
    <form class="form" id="auth-form" novalidate>
      ${m === 'signup' ? `
        <label>तुमचे नाव <small>(रँकिंगमध्ये दिसेल)</small><input id="f-name" maxlength="30" autocomplete="name" required></label>
        <label>जिल्हा<select id="f-dist">${distOptions()}</select></label>` : ''}
      <label>ईमेल<input id="f-email" type="email" inputmode="email" autocomplete="email" required></label>
      ${m !== 'reset' ? `<label>पासवर्ड <small>(किमान ६ अक्षरे)</small><input id="f-pass" type="password" autocomplete="${m === 'signup' ? 'new-password' : 'current-password'}" required></label>` : ''}
      ${authMsg ? `<p class="form-msg">${esc(authMsg)}</p>` : ''}
      <button class="btn primary full" type="submit" ${busy ? 'disabled' : ''}>${busy ? 'थांबा…' : m === 'signup' ? 'खाते तयार करा' : m === 'login' ? 'लॉगिन करा' : 'रीसेट लिंक पाठवा'}</button>
    </form>
    ${m === 'login' ? '<button class="btn link full" data-act="auth-mode" data-v="reset">पासवर्ड विसरलात?</button>' : ''}
    ${m === 'reset' ? '<button class="btn link full" data-act="auth-mode" data-v="login">← लॉगिनवर परत</button>' : ''}
    <p class="muted small center">खाते मोफत आहे. तुमचा ईमेल कोणालाही दिसत नाही; रँकिंगमध्ये फक्त नाव व जिल्हा दिसतो.</p>
  </main>`;
}

async function submitAuth() {
  const v = (id) => (document.getElementById(id)?.value || '').trim();
  const email = v('f-email');
  const pass = document.getElementById('f-pass')?.value || '';
  const name = v('f-name');
  const dist = v('f-dist');
  authMsg = '';
  if (authMode === 'signup') {
    if (name.length < 2) { authMsg = 'कृपया तुमचे नाव लिहा (किमान २ अक्षरे).'; return render(); }
    if (!dist) { authMsg = 'कृपया जिल्हा निवडा.'; return render(); }
  }
  busy = true; render();
  try {
    if (authMode === 'signup') {
      await backend.signUp({ name, dist, email, password: pass });
      toast('खाते तयार झाले! 🎉');
    } else if (authMode === 'login') {
      await backend.signIn(email, pass);
      toast('स्वागत आहे!');
    } else {
      await backend.resetPassword(email);
      authMsg = 'पासवर्ड बदलण्याची लिंक तुमच्या ईमेलवर पाठवली आहे.';
    }
  } catch (err) {
    authMsg = errText(err);
  }
  busy = false;
  if (user && view === 'auth') go('me'); else render();
}

async function editProfile() {
  const ok = await openModal(`
    <p>प्रोफाइल बदला</p>
    <div class="form">
      <label>नाव<input id="m-name" maxlength="30" value="${esc(player?.name || '')}"></label>
      <label>जिल्हा<select id="m-dist">${distOptions(player?.dist || '')}</select></label>
    </div>
    <div class="modal-btns"><button class="btn ghost" data-act="modal-no">रद्द</button><button class="btn primary" data-act="modal-get">जतन करा</button></div>`);
  if (!ok) return;
  const { name, dist } = ok;
  if (name.length < 2) return toast('नाव किमान २ अक्षरांचे असावे');
  try {
    await backend.updatePlayer(user.uid, { name, dist });
    player = await backend.getPlayer(user.uid);
    Object.keys(rankCache).forEach((k) => delete rankCache[k]);
    toast('प्रोफाइल जतन केले');
    render();
  } catch (err) { toast(errText(err)); }
}

async function deleteAccount() {
  const ok = await openModal(`
    <p>खाते कायमचे हटवायचे?</p>
    <p class="muted small">तुमचे नाव रँकिंगमधून जाईल आणि ऑनलाइन जतन केलेली प्रगती पुसली जाईल. हे परत आणता येणार नाही.</p>
    <div class="form"><label>खात्री करण्यासाठी पासवर्ड टाका<input id="m-pass" type="password"></label></div>
    <div class="modal-btns"><button class="btn ghost" data-act="modal-no">रद्द</button><button class="btn danger-btn" data-act="modal-get">हटवा</button></div>`);
  if (!ok) return;
  try {
    await backend.deleteAccount(ok.pass);
    toast('खाते हटवले');
    go('me');
  } catch (err) { toast(errText(err)); }
}

function levelBadge() {
  const u = userLevel();
  return `<span class="lv-ring" style="--p:${u.cur / u.need}"><b>${mr(u.L)}</b></span><span>पद</span>`;
}

let pathSid = '';
function pathView() {
  const s = subj[pathSid];
  const p = store.pathOf(pk(pathSid));
  const total = levelCount(pathSid);
  const cur = Math.min(p.n, total - 1);
  const units = Math.min(Math.floor(cur / PER_UNIT) + 2, Math.ceil(total / PER_UNIT));
  const offs = [0, 40, 66, 40, 0, -40, -66, -40];
  let html = '';
  for (let u = 0; u < units; u++) {
    const locked = u * PER_UNIT > cur;
    // टप्प्यात काय आहे: धडे, काठिण्य मिश्रण, पूर्ण झालेले
    const first = u * PER_UNIT, last = Math.min(total, first + PER_UNIT);
    const qs = levelPool(pathSid).slice(first * QUIZ.PER_TEST, last * QUIZ.PER_TEST);
    const c = [0, 0, 0, 0]; qs.forEach((q) => { c[q.lv || 1]++; });
    const mix = [1, 2, 3].filter((l) => c[l]).map((l) => `<i class="dl${l}"></i>${['', 'सोपे', 'मध्यम', 'कठीण'][l]} ${mr(Math.round((c[l] / qs.length) * 100))}%`).join(' ');
    const doneN = Array.from({ length: last - first }, (_, k) => first + k).filter((i) => i < p.n || p.st[i]).length;
    html += `<div class="unit ${locked ? 'locked' : ''}" style="--c:${s.color}">
      <div class="u-top"><small>टप्पा ${mr(u + 1)}</small><span class="u-cnt">${locked ? ic('lock', 'il') : ''}${mr(doneN)}/${mr(last - first)} धडे</span></div>
      <b>${unitName(u)}</b>
      <span class="u-mix">${mix}</span>
      ${!locked ? `<span class="u-bar"><i style="width:${((doneN / (last - first)) * 100).toFixed(0)}%"></i></span>` : `<span class="u-lock">आधीचा टप्पा पूर्ण केल्यावर उघडेल • ${mr(last - first)} धडे, ${mr(qs.length)} प्रश्न, ${mr(Math.floor((last - first) / 4))} खजिने</span>`}
    </div><div class="trail">`;
    for (let k = 0; k < PER_UNIT; k++) {
      const idx = u * PER_UNIT + k;
      if (idx >= total) break;
      const st = p.st[idx] || 0;
      const state = idx < p.n || st ? 'done' : idx === cur ? 'current' : 'locked';
      const icon = state === 'locked' ? ic(isChest(idx) ? 'gift' : 'lock') : isChest(idx) ? ic(st ? 'trophy' : 'gift') : st ? ic('check') : ic('star', '', true);
      html += `
        <div class="node-wrap" style="--x:${offs[k % offs.length]}px">
          ${state === 'current' ? `<div class="bubble">${st ? 'पुन्हा' : 'सुरू करा'}</div>` : ''}
          <button class="node ${state} ${isChest(idx) ? 'chest' : ''}" style="--c:${s.color}" ${state === 'locked' ? 'disabled' : `data-act="start" data-mode="level" data-sid="${pathSid}" data-lvl="${idx}"`} aria-label="धडा ${idx + 1}">
            <span>${icon}</span>
          </button>
          <div class="node-meta">${state === 'done' ? `<span class="mini-stars">${[1, 2, 3].map((x) => (x <= st ? '★' : '☆')).join('')}</span>` : (() => {
            const lq = levelPool(pathSid).slice(idx * QUIZ.PER_TEST, (idx + 1) * QUIZ.PER_TEST);
            const avg = lq.reduce((a, q) => a + (q.lv || 1), 0) / Math.max(1, lq.length);
            const d = avg < 1.7 ? 1 : avg < 2.6 ? 2 : 3;
            return `${isChest(idx) ? 'खजिना • ' : ''}धडा ${mr(idx + 1)} <i class="dl${d}" title="${['', 'सोपे', 'मध्यम', 'कठीण'][d]}"></i>`; })()}</div>
        </div>`;
    }
    html += '</div>';
  }
  return `
  <header class="top slim path-top" style="--c:${s.color}">
    <button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button>
    <span class="pt-ic">${sic(s.id)}</span>
    <div class="grow"><h1>${s.name}</h1><p>धडा ${mr(cur + 1)} • ${mr(Object.values(p.st).reduce((a, b) => a + b, 0))} ★ मिळवले</p></div>
  </header>
  <main class="wrap path">
    ${html}
    <p class="foot">प्रत्येक धड्यात ${mr(QUIZ.PER_TEST)} प्रश्न • किमान ६ बरोबर = पुढचा धडा उघडतो • प्रत्येक चौथ्या धड्यावर 🎁 खजिना</p>
  </main>
  ${tabbar()}`;
}



// ---------- मागील प्रश्नपत्रिका ----------
let pyqIndex = [];
let modelIndex = []; // 🎯 संभाव्य (सराव) प्रश्नपत्रिका — आयोगाच्या नव्हेत
const pyqMeta = (id) => pyqIndex.find((p) => p.id === id) || modelIndex.find((p) => p.id === id);
const pyqCache = new Map();
let pyqAll = false;
let pyqKind = 'pre';
let pyqGat = 'grb'; // MPSC: गट-ब / गट-क
const pyqKindOf = (p) => (/पूर्व/.test(p.title) ? 'pre' : /मुख्य/.test(p.title) ? 'main' : 'other');
const PYQ_KEY = 'sarav.pyq';
const pyqStats = () => { try { return JSON.parse(localStorage.getItem(PYQ_KEY) || '{}'); } catch (_) { return {}; } };
// ☁️ नवीन APK शिवाय नवीन मजकूर: अ‍ॅपसोबतची प्रत आधी, मग GitHub (main) वरील ताजी प्रत
const GH_RAW = 'https://raw.githubusercontent.com/sachinbjankar/sarav/main/public/';
async function remoteJson(path, everyMin = 60) {
  try {
    const ctl = new AbortController(); setTimeout(() => ctl.abort(), 9000);
    const r = await fetch(`${GH_RAW}${path}?t=${Math.floor(Date.now() / (everyMin * 60000))}`, { signal: ctl.signal });
    return r.ok ? await r.json() : null;
  } catch (_) { return null; } // ऑफलाइन
}
const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* जागा नाही */ } };
const localJson = (path) => fetch(path).then((r) => (r.ok ? r.json() : null)).catch(() => null);
// अ‍ॅपमधील यादी + GitHub वरील यादी: GitHub वरील नवीन/बदललेल्या नोंदींना remote खूण
function mergeIndex(local, remote) {
  if (!Array.isArray(remote) || !remote.length) return local || [];
  const have = new Set((local || []).map((x) => x.file));
  return remote.map((x) => (have.has(x.file) ? x : { ...x, remote: true }));
}
// पेपर: आधी अ‍ॅपमधील फाइल, नसेल तर GitHub; GitHub वरील पेपरच्या आकृत्याही GitHub वरून
async function paperJson(meta, ext = '.json') {
  const f = meta.file.replace(/\.json$/, ext);
  let d = meta.remote ? null : await localJson(f);
  let rem = false;
  if (!d) { d = await remoteJson(f, 30); rem = !!d; }
  if (d && rem && Array.isArray(d.q)) d.q.forEach((x) => { if (x.img && !/^https?:/.test(x.img)) x.img = GH_RAW + x.img; if (x.imge && !/^https?:/.test(x.imge)) x.imge = GH_RAW + x.imge; });
  return d;
}

async function loadModels() {
  const local = (await localJson('pyq/model.json')) || [];
  modelIndex = mergeIndex(local, lsGet('gulal.models'));
  remoteJson('pyq/model.json').then((r) => { if (Array.isArray(r) && r.length) { lsSet('gulal.models', r); modelIndex = mergeIndex(local, r); if (['pyq', 'pat', 'home'].includes(view)) render(); } });
}
function loadPyqIndex() {
  loadModels().then(() => { if (['pyq', 'pat', 'home'].includes(view)) render(); });
  if (isMpscGat(exam()?.id) && !patData) loadPat().then(() => { if (view === 'home') render(); });
  return (async () => {
    const local = (await localJson('pyq/index.json')) || [];
    pyqIndex = mergeIndex(local, lsGet('gulal.pyqidx'));
    remoteJson('pyq/index.json').then((r) => { if (Array.isArray(r) && r.length) { lsSet('gulal.pyqidx', r); pyqIndex = mergeIndex(local, r); allPyq = null; allPyqP = null; if (['pyq', 'home'].includes(view)) render(); } });
  })();
}
const pyqFor = (eid) => pyqIndex.filter((p) => !eid || (isMpscGat(eid) ? pyqGroupsOf(p).includes(eid) : p.exams.includes(eid)));
const yearOf = (iso) => mr(iso.slice(0, 4));
// पेपर विभाग: सर्व परीक्षा → परीक्षा-गटानुसार विभाग
const PYQ_GROUPS = [
  { id: 'grb', name: 'MPSC गट-ब (PSI / STI / ASO)', icon: '🏛️', ex: [] },
  { id: 'grc', name: 'MPSC गट-क (लिपिक / कर सहायक / दु. निरीक्षक)', icon: '🏢', ex: [] },
  { id: 'mpsc', name: 'MPSC राज्यसेवा', icon: '🎓', ex: ['mpsc'] },
  { id: 'zp', name: 'जिल्हा परिषद', icon: '🏘️', ex: ['zp'] },
  { id: 'police', name: 'पोलीस भरती', icon: '👮', ex: ['police'] },
  { id: 'talathi', name: 'तलाठी भरती', icon: '📜', ex: ['talathi'] },
  { id: 'other', name: 'इतर परीक्षा', icon: '📚', ex: [] },
];
// एका पेपरचे विभाग — गट-ब व क संयुक्त पूर्व परीक्षा दोन्ही विभागांत दिसते
const pyqGroupsOf = (p) => {
  const id = p.id || '';
  if (/^grbc/.test(id)) return ['grb', 'grc'];
  if (/^grb/.test(id)) return ['grb'];
  if (/^(grc|esi)/.test(id)) return ['grc'];
  if ((p.exams || [])[0] === 'mpscb') return ['grb'];
  return [(PYQ_GROUPS.find((g) => g.ex.includes(p.exams?.[0])) || PYQ_GROUPS[PYQ_GROUPS.length - 1]).id];
};
const pyqGroupOf = (p) => pyqGroupsOf(p)[0];
let pyqGatNow = 'all';
const pyqGrpShown = (g) => pyqGatNow === 'all' || !['grb', 'grc'].includes(g.id) || g.id === pyqGatNow;
function pyqCard(p, st) {
  const s2 = st[p.id];
  return `<button class="pyq-card" data-act="pyq-start" data-id="${p.id}">
        <span class="pyq-st ${s2 ? 'done' : p.model ? 'model' : ''}">${ic(s2 ? 'ok' : p.model ? 'target' : 'scroll')}</span>
        <span class="grow"><b>${mrT(esc(p.model ? p.title : p.title.replace(/\s*[-–—,]?\s*(19|20)\d\d\s*$/, '')))}</b>
          <small>${mr(p.count)} प्रश्न • ${mr(p.mins)} मि.${p.neg ? ` • −${mr(p.neg)}` : ''}${(p.langs || []).includes('en') ? ' • मराठी/English' : ''}</small>
          ${p.model ? `<small class="pyq-draft pyq-model">${premiumOk() ? '' : `${ic('lock', 'il')} प्रीमियम • `}अंदाजावर आधारित सराव पेपर • आयोगाचा पेपर नाही</small>` : ''}
          ${s2 ? `<small class="pyq-best">सर्वोत्तम ${mr(s2.best)}/${mr(p.count)} • ${mr(s2.n)} वेळा</small>` : ''}
        </span><span class="arrow">›</span>
      </button>`;
}
// पेपर चिप्स: गट-ब/गट-क पूर्व-मुख्य वेगळे; इतर परीक्षा एक-एक चिप
let pyqChip = null;
let pyqYear = 'all'; let pyqSt = 'all';
const PYQ_KL = { pre: 'पूर्व', main: 'मुख्य', other: 'लेखी' };
const pyqChipOf = (p, g) => (g === 'grb' || g === 'grc' ? `${g}:${pyqKindOf(p)}` : g);
function pyqChips() {
  const e = exam();
  const firstG = { grb: ['grb', 'grc'], grc: ['grc', 'grb'], police: ['police'], zp: ['zp'], talathi: ['talathi'], mpsc: ['mpsc'] }[e.id] || [];
  const order = [...firstG, ...PYQ_GROUPS.map((g) => g.id).filter((g) => !firstG.includes(g))];
  const chips = [];
  for (const g of order) {
    const gp = pyqIndex.filter((p) => pyqGroupsOf(p).includes(g));
    if (!gp.length) continue;
    const meta = PYQ_GROUPS.find((x) => x.id === g);
    if (g === 'grb' || g === 'grc') {
      for (const k of ['pre', 'main', 'other']) {
        const n = gp.filter((p) => pyqKindOf(p) === k).length;
        if (n) chips.push({ id: `${g}:${k}`, label: `${g === 'grb' ? 'गट-ब' : 'गट-क'} ${PYQ_KL[k]}`, n });
      }
    } else chips.push({ id: g, label: meta.name.replace('MPSC ', '').replace(' भरती', ''), n: gp.length });
  }
  return chips;
}
let pyFilt = { years: [], doneN: 0 };
function openPyFilt() {
  const row = (act, list, cur) => `<div class="py-fopt">${list.map(([v, l]) => `<button class="${cur === v ? 'on' : ''}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
  modalRoot.innerHTML = `<div class="gh-sheet-root"><div class="gh-sbg" data-act="fab-close"></div>
  <div class="gh-sheet py-sheet" role="dialog" aria-label="फिल्टर"><i class="gh-grab"></i>
    <b class="gh-st">वर्ष</b>${row('py-yr', [['all', 'सर्व वर्षे'], ...pyFilt.years.map((y) => [y, mr(y)])], pyqYear)}
    <b class="gh-st">स्थिती</b>${row('py-st', [['all', 'सर्व'], ['todo', 'न सोडवलेले'], ['done', `सोडवलेले ${mr(pyFilt.doneN)}`]], pyqSt)}
    ${pyqYear !== 'all' || pyqSt !== 'all' ? '<button class="py-freset" data-act="py-freset">फिल्टर काढा</button>' : ''}
  </div></div>`;
  requestAnimationFrame(() => modalRoot.querySelector('.gh-sheet-root')?.classList.add('in'));
}
function pyqView() {
  const chips = pyqChips();
  if (!chips.some((c) => c.id === pyqChip)) pyqChip = chips[0]?.id || null;
  // नवीन पेपर वर; एकाच तारखेचे पेपर 1 → पेपर 2 क्रमाने
  const list = pyqIndex.filter((p) => pyqGroupsOf(p).some((g) => pyqChipOf(p, g) === pyqChip))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.id.localeCompare(b.id, 'en', { numeric: true }));
  const st = pyqStats();
  const years = [...new Set(list.map((p) => (p.date || '').slice(0, 4)).filter(Boolean))];
  if (pyqYear !== 'all' && !years.includes(pyqYear)) pyqYear = 'all';
  const shownList = list.filter((p) => (pyqYear === 'all' || (p.date || '').startsWith(pyqYear)) && (pyqSt === 'all' || (pyqSt === 'done' ? !!st[p.id] : !st[p.id])));
  const doneN = list.filter((p) => st[p.id]).length;
  pyFilt = { years, doneN };
  const fOn = (pyqYear !== 'all' ? 1 : 0) + (pyqSt !== 'all' ? 1 : 0);
  const fSum = [pyqYear === 'all' ? 'सर्व वर्षे' : mr(pyqYear), { all: 'सर्व पेपर', todo: 'न सोडवलेले', done: 'सोडवलेले' }[pyqSt]].join(' • ');
  const filt = `<div class="py-fbar"><span class="grow">${mr(shownList.length)} पेपर • ${fSum}</span><button class="py-fbtn ${fOn ? 'on' : ''}" data-act="py-filt">${ic('sliders', 'il')} फिल्टर${fOn ? ` <b>${mr(fOn)}</b>` : ''}</button></div>`;
  let lastY = '';
  const body = shownList.length ? shownList.map((p) => {
    const y = (p.date || '').slice(0, 4);
    const h = y !== lastY ? `<h3 class="pyq-yh">${mr(y)}</h3>` : '';
    lastY = y;
    return h + pyqCard(p, st);
  }).join('') : `<p class="muted center" style="padding:20px 0">${list.length ? 'या निवडीत पेपर नाहीत.' : 'पेपर लवकरच जोडले जातील.'}</p>`;
  return `
  ${tabHead('मागील प्रश्नपत्रिका')}
  <main class="wrap">
    <button class="qs-bar" data-act="go-search">${ic('search')}मागील प्रश्नांत शोधा — उदा. जायकवाडी, कलम ३२</button>
    <div class="py-feat">
      ${mockCard()}
      <button class="py-topic" data-act="go-topic"><span class="wm-ic t">${ic('book')}</span><span class="grow"><b>विषयानुसार मागील प्रश्न</b><small>इतिहास, भूगोल, राज्यघटना… सर्व पेपरमधील खरे प्रश्न एकत्र</small></span><span class="arrow">›</span></button>
    </div>
    <div class="pyq-chips" role="tablist">${chips.map((c) => `<button role="tab" class="${c.id === pyqChip ? 'on' : ''}" data-act="pyq-chip" data-c="${c.id}">${c.label} <small>${mr(c.n)}</small></button>`).join('')}</div>
    ${/^(gr[bc]:|police$|talathi$)/.test(pyqChip || '') ? patCard() : ''}
    ${filt}
    ${body}
    <details class="n-info"><summary>${ic('info', 'il')} उत्तरे व स्रोत</summary><p>प्रश्न मूळ प्रश्नपत्रिकांवरून घेतले असून उत्तरे अधिकृत उत्तरतालिकेनुसार आहेत (MPSC — आयोगाची उत्तरतालिका; पोलीस भरती — संबंधित पोलीस घटकाची उत्तरतालिका; तलाठी — परीक्षा संस्थेने दाखवलेली उत्तरे). पोलीस भरती २०१६ च्या पेपरची अधिकृत उत्तरतालिका उपलब्ध नाही; ती उत्तरे प्रश्नसंग्रहातील असून आम्ही तपासली आहेत. रद्द केलेले प्रश्न वगळले आहेत. नवीन पेपर नियमितपणे जोडले जातील.</p></details>
  </main>
  ${tabbar()}`;
}
// ---------- 📊 परीक्षेचा पॅटर्न (मागील MPSC गट-ब/क पेपरचे विश्लेषण) ----------
let patData = null;
let patLoading = false;
function loadPat() { return fetch('pyq/pattern.json').then((r) => (r.ok ? r.json() : null)).then((x) => { patData = x; }).catch(() => {}); }
const pct = (v) => `${mr(Math.round(v))}%`;
function patCard() {
  const own = ['police', 'talathi'].includes(pyqChip);
  if (!own && !modelIndex.length && !/^gr[bc]:/.test(pyqChip || '') && !isMpscGat(exam()?.id)) return '';
  return `<button class="mock-strip pat-strip" data-act="pat-open"${own ? ` data-t="${pyqChip}"` : ''}><span class="ex-ico">${ic('scope')}</span><span class="grow"><b>पुढच्या परीक्षेचा अंदाज ${proTag()}</b><small>${own ? 'कोणत्या विषयाचे किती प्रश्न • नेहमी येणारे घटक' : 'कोणत्या विषयाचे किती प्रश्न येतील • त्यावर आधारित सराव पेपर'}</small></span><span class="arrow">›</span></button>`;
}
let patTab = 'pattern';
// पोलीस व तलाठी: स्वतःचा पॅटर्न (सराव-पेपर विभाग फक्त गट-ब/क साठी)
const patOwn = (id) => (isMpscGat(id) ? `${id}-pre` : ['police', 'talathi'].includes(id) ? id : null);
function patView() {
  const seg = `<div class="pt-seg" role="tablist">${[['pattern', 'विषयवार अंदाज'], ['model', 'अंदाज-पेपर सोडवा']].map(([k, l]) => `<button role="tab" class="${patTab === k ? 'on' : ''}" data-act="pat-tab" data-k="${k}">${l}</button>`).join('')}</div>`;
  const hd = `<header class="top slim"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><h1>पुढच्या परीक्षेचा अंदाज</h1></header>`;
  if (patTab === 'model') {
    const st = pyqStats();
    const groups = [['grb:pre', 'गट-ब संयुक्त पूर्व परीक्षा'], ['grc:pre', 'गट-क संयुक्त पूर्व परीक्षा'], ['grb:main', 'गट-ब मुख्य परीक्षा'], ['grc:main', 'गट-क मुख्य परीक्षा']];
    const body = groups.map(([c, t]) => {
      const ms = modelIndex.filter((m) => m.chip === c);
      return ms.length ? `<h3 class="pyq-yh">${t}</h3>${ms.map((m) => pyqCard(m, st)).join('')}` : '';
    }).join('') || '<p class="muted">लोड होत आहे…</p>';
    return `${hd}
  <main class="wrap pat">${seg}
    <div class="pt-hero"><b>अंदाजावर आधारित सराव पेपर</b>
      <small>"विषयवार अंदाज" मध्ये दाखवलेल्याप्रमाणे — कोणत्या विषयाचे किती प्रश्न, कोणते घटक व कोणत्या प्रकारचे प्रश्न — तसाच पूर्ण पेपर.</small></div>
    ${body}
    <section class="pt-card"><h3>हे पेपर कसे तयार केले?</h3>
      <ul class="pt-pts"><li>विषयांचा वाटा 2024–26 च्या पेपरप्रमाणे (गणित-बुद्धिमत्ता व चालू घडामोडींवर जास्त भर).</li>
      <li>काही प्रश्न मागील MPSC पेपरमधील — जे आधीही पुन्हा विचारले गेले आहेत (उत्तरे आयोगाच्या उत्तरतालिकेनुसार).</li>
      <li>बाकी नवीन प्रश्न; प्रत्येक प्रश्नाला स्पष्टीकरण.</li></ul>
      <button class="btn light pt-back" data-act="pat-tab" data-k="pattern">विषयवार अंदाज पाहा ›</button></section>
    <p class="muted small n-disc">हे आयोगाचे पेपर नाहीत; हे फक्त सरावासाठी आहेत. यातील प्रश्न परीक्षेत येतीलच अशी हमी नाही.</p>
  </main>
  ${tabbar()}`;
  }
  if (!patData || !patData.tracks) return `${hd}<main class="wrap pat">${seg}<p class="muted">लोड होत आहे…</p></main>${tabbar()}`;
  const d = patData;
  const tr = d.tracks.find((t) => t.id === patTrack) || d.tracks[0];
  const n = tr.papers;
  const own = !!tr.mins; // पोलीस / तलाठी
  const bar = `<div class="pp-stack">${tr.subj.map((x) => `<i style="flex:${x.q};background:${PAT_COL[x.c] || '#999'}" title="${esc(x.t)}"></i>`).join('')}</div>
    <div class="pp-leg">${tr.subj.map((x) => `<span><i style="background:${PAT_COL[x.c] || '#999'}"></i>${esc(x.t)} <b>${mr(x.q)}</b></span>`).join('')}</div>`;
  const trendChip = (t) => (t === 'up' ? '<em class="pp-tr up">▲ वाढता</em>' : t === 'down' ? '<em class="pp-tr dn">▼ घटता</em>' : '<em class="pp-tr fl">● स्थिर</em>');
  const spark = (sr) => {
    const mx = Math.max(...sr, 1), w = 84, h = 26;
    const pts = sr.map((v, i) => `${(i * w) / Math.max(sr.length - 1, 1)},${h - 2 - (v / mx) * (h - 4)}`).join(' ');
    return `<svg class="pp-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  };
  const card = (x) => `<section class="pp-card">
      <div class="pp-h"><i class="pp-dot" style="background:${PAT_COL[x.c] || '#999'}"></i><b>${esc(x.t)}</b><span class="pp-tier t${x.tier}">${PAT_TIER[x.tier]}</span></div>
      <div class="pp-num"><strong>~${mr(x.q)}</strong><small>प्रश्न अपेक्षित</small>${trendChip(x.trend)}<span class="pp-sp" style="color:${PAT_COL[x.c] || '#999'}">${spark(x.series)}</span></div>
      <p class="pp-why">${esc(x.why)}</p>
      ${x.subs.length ? `<details class="pp-sub"><summary>कोणते घटक नक्की येतात? <small>${mr(x.subs.length)}</small></summary>
        ${x.subs.map((y) => `<div class="pp-srow"><span class="pp-sl">${esc(y.t)}</span><span class="pp-sb"><i style="width:${y.prob}%;background:${PAT_COL[x.c] || '#999'}"></i></span><span class="pp-sp2"><b>${esc(y.lab)}</b><small>${mr(y.have)}/${mr(n)} पेपर</small></span></div>`).join('')}
      </details>` : ''}
    </section>`;
  const locked = !premiumOk();
  const cards = tr.subj.filter((x) => x.q >= 2);
  const lockCard = `<section class="pp-lock"><b>${ic('lock', 'il')} संपूर्ण अंदाज प्रीमियम सदस्यांसाठी</b><p>प्रत्येक विषयाचे घटकनिहाय अंदाज, दरवर्षी येणारे टॉप घटक, प्रश्नप्रकारानुसार युक्त्या व संभाव्य प्रश्नपत्रिका.</p><button class="btn" data-act="premium-info">गुलाल प्रीमियम पाहा</button></section>`;
  const rest = `
    <section class="pp-block"><h3>${ic('repeat', 'il')} जवळजवळ प्रत्येक पेपरमध्ये येणारे घटक</h3>
      ${tr.ents.map((e) => `<div class="pp-srow"><span class="pp-sl">${esc(e.t)}</span><span class="pp-sb"><i style="width:${e.pct}%;background:${PAT_COL[e.c] || '#999'}"></i></span><span class="pp-sp2"><b>${mr(e.p)}/${mr(e.n)}</b><small>पेपर</small></span></div>`).join('')}
      <p class="pp-note">उदा. "${esc(tr.ents[0]?.t || '')}" हा घटक ${mr(tr.ents[0]?.n || 0)} पैकी ${mr(tr.ents[0]?.p || 0)} पेपरमध्ये आला आहे — असे घटक आधी पक्के करा.</p></section>

    <section class="pp-block"><h3>${ic('help', 'il')} प्रश्न कसे विचारले जातात — आणि कसे सोडवायचे</h3>
      ${tr.fmt.map((f) => `<div class="pp-fmt"><div><b>${esc(f.t)}</b><span>${mr(Math.round(f.pct))}%</span></div><p>${esc(f.tip)}</p></div>`).join('')}
      <p class="pp-note">म्हणजे साधारण दर ${mr(Math.max(1, Math.round(100 / Math.max(tr.fmt[0]?.pct || 1, 1))))} प्रश्नांमागे एक प्रश्न "${own ? esc(tr.fmt[0]?.t || '') : 'विधाने'}" प्रकारचा असतो.</p></section>

    ${own ? `<section class="pp-block"><h3>${ic('calc', 'il')} गुण कपात नाही — सर्व प्रश्न सोडवा</h3>
      <p class="pp-why">चुकीच्या उत्तराला गुण वजा होत नाहीत. अंदाजाने दिलेल्या उत्तरालाही सरासरी ¼ प्रश्नाचे गुण मिळतात; म्हणून एकही प्रश्न रिकामा सोडू नका.</p>
      <p class="pp-note">१०० प्रश्न / ${mr(tr.mins)} मिनिटे = प्रत्येक प्रश्नाला सरासरी ${mr(Math.round(tr.mins * 0.6))} सेकंद. आधी मराठी व सामान्य ज्ञान सोडवा; उरलेला वेळ गणिताला द्या.</p></section>` : `<section class="pp-block"><h3>${ic('calc', 'il')} निगेटिव्ह मार्किंग — अंदाजाने उत्तर द्यावे का?</h3>
      <p class="pp-why">चुकीच्या उत्तराला ¼ गुण वजा होतो. चार पर्यायांपैकी:</p>
      <div class="pp-ev"><div><b>एकही पर्याय बाद नाही</b><span>सरासरी +०.०६ गुण</span><small>फायदा अगदी कमी — धोका जास्त</small></div>
      <div><b>एक पर्याय नक्की चूक</b><span>सरासरी +०.१७ गुण</span><small>उत्तर द्या</small></div>
      <div class="ok"><b>दोन पर्याय नक्की चूक</b><span>सरासरी +०.३८ गुण</span><small>नक्की उत्तर द्या</small></div></div>
      <p class="pp-note">१०० प्रश्न / ६० मिनिटे = प्रत्येक प्रश्नाला सरासरी ३६ सेकंद. गणिताच्या प्रश्नांसाठी वेळ वाचवण्यासाठी चालू घडामोडी व सरळ प्रश्न आधी सोडवा.</p></section>

    <section class="pp-block"><h3>${ic('recycle', 'il')} जुने प्रश्न पुन्हा येतात</h3>
      <p class="pp-why">वेगवेगळ्या वर्षांच्या पेपरमध्ये जवळजवळ तसेच असलेले <b>${mr(d.ndups)}</b> प्रश्न सापडले. काही उदाहरणे:</p>
      ${d.dups.slice(0, 3).map((x) => `<div class="pt-dup"><p>${esc(x.q)}</p><small>उत्तर: <b>${esc(x.a)}</b> • ${x.y.map(mr).join(' व ')}</small></div>`).join('')}
      <button class="btn" data-act="pat-tab" data-k="model">या अंदाजावर आधारित सराव पेपर सोडवा</button></section>`}

    <section class="pp-block pp-method"><h3>हा अंदाज कसा काढला?</h3>
      <ul><li>${esc(tr.note)} — एकूण ${mr(n)} पेपर, ${mr(tr.qs)} प्रश्न.</li>
      ${own ? '<li>प्रत्येक पेपरमधील विषयाचा वाटा (दर १०० प्रश्नांमागे) काढून सर्व पेपरची सरासरी घेतली; घटक ठरवताना शब्दांवरून वर्गीकरण वापरले.</li>' : `<li>प्रत्येक प्रश्नाचा विषय एक-एक वाचून ठरवला (एकूण ${mr(d.handQs.toLocaleString('en-IN'))} प्रश्न); घटक ठरवताना शब्दांवरून वर्गीकरण वापरले.</li>
      <li>नवीन पेपरला जास्त वजन: प्रत्येक जुन्या पेपरचे वजन त्यानंतरच्या पेपरच्या ०.६ पट; शिवाय अंदाज गेल्या ३ पेपरच्या मर्यादेपासून ±१ प्रश्नापेक्षा दूर जाऊ दिला नाही.</li>`}
      <li>"जवळजवळ नक्की" = ८०% पेक्षा जास्त पेपरमध्ये आलेला घटक; "खूप शक्यता" = ६०–७९%; "शक्यता" = ४०–५९%.</li></ul>
      <p class="pp-note">हा मागील पेपरच्या आकड्यांवर आधारित अंदाज आहे — ${esc(tr.body || 'आयोग')} पॅटर्न बदलू शकतो. प्रश्नसंख्येत साधारण ±३ फरक पडू शकतो.</p></section>`;
  return `${hd}
  <main class="wrap pat prem">${own ? '' : seg}
    <div class="pp-chips" role="tablist">${[...d.tracks].sort((x, y) => (y.id === patOwn(exam()?.id)) - (x.id === patOwn(exam()?.id))).map((t) => `<button role="tab" class="${t.id === tr.id ? 'on' : ''}" data-act="pat-track" data-k="${t.id}">${esc(PAT_SHORT[t.id] || t.title)}</button>`).join('')}</div>
    <section class="pp-hero">
      ${PRO()}
      <h2>${esc(tr.title)}</h2>
      <p>${tr.id === 'talathi' ? 'मागील (२०२३) परीक्षेचा नकाशा' : 'पुढील पेपरचा अंदाजित नकाशा'} — १०० प्रश्नांपैकी कोणत्या विषयाचे किती</p>
      ${bar}
      <small class="pp-src">${mr(n)} पेपर (${mr([...new Set([tr.list[0]?.y, tr.list[tr.list.length - 1]?.y])].join('–'))}) • ${mr(tr.qs)} प्रश्नांचे विश्लेषण${tr.low ? ' • ⚠️ ' + (own ? 'फक्त ' : 'नवा पॅटर्न, फक्त ') + mr(n) + ' पेपर — अंदाज मर्यादित' : ''}</small>
    </section>
    ${tr.alert ? `<p class="pp-alert">${ic('info', 'il')} ${esc(tr.alert)}${tr.id === 'talathi' ? ' <button class="pp-altb" data-act="pat-track" data-k="grc-pre">गट-क पूर्व पाहा ›</button>' : ''}</p>` : ''}
    <h3 class="pp-sec">${ic('pin', 'il')} विषयवार अंदाज व प्राधान्य</h3>
    ${locked ? card(cards[0]) + lockCard : cards.map(card).join('') + rest}
  </main>
  ${tabbar()}`;
}
const PAT_COL = { M: '#e8833a', E: '#2e9d6a', C: '#d64545', P: '#3c5bd6', S: '#8a4fd1', H: '#b58a1b', G: '#1d93b8', T: '#5b6b7f', V: '#5aa03c', L: '#a0522d', K: '#9aa0ad', R: '#c2185b', Y: '#c2185b', X: '#0f766e', N: '#e8833a', B: '#7c3aed' };
const PAT_TIER = { A: 'सर्वोच्च प्राधान्य', B: 'उच्च प्राधान्य', C: 'मध्यम', D: 'कमी' };
const PAT_SHORT = { 'grb-pre': 'गट-ब पूर्व', 'grc-pre': 'गट-क पूर्व', 'grb-m2': 'गट-ब मुख्य', 'grc-m2': 'गट-क मुख्य', police: 'पोलीस भरती', talathi: 'तलाठी 2023' };
let patTrack = 'grb-pre';
// सदस्यता नंतर जोडली जाईल: PREMIUM_LOCK = true केल्यावर फक्त प्रीमियम सदस्यांना पूर्ण विभाग दिसेल.
const PREMIUM_LOCK = true;
const PRO = () => `<em class="pro-tag">${ic('crown', 'il')}PRO</em>`;
// इंग्रजी अंक → मराठी अंक (शीर्षकांतील 2026 इ.)
const mrT = (t) => String(t).replace(/&#\d+;|[0-9]/g, (d) => (d.length > 1 ? d : '०१२३४५६७८९'[d]));
// मजकुरातील आकडे मराठीत — पण इंग्रजी शब्दांना चिकटलेले (F1, Q3) तसेच ठेवतो
// HTML मधील फक्त मजकुरातील आकडे (attributes/स्टाइल न बदलता)
const mrHtml = (h) => String(h).replace(/>([^<]+)</g, (m, t) => `>${mrD(t)}<`);
const mrD = (t) => String(t).replace(/(?<![A-Za-z&#\d])[0-9]+(?![A-Za-z\d])/g, (n) => mrT(n));
const proTag = () => (PREMIUM_LOCK ? PRO() : '');
// 🛡 admin (Firebase मधील admins/{uid}) — मालकाला प्रीमियम मोफत; दुसरी कोणतीही ‘गुप्त’ पद्धत नाही
const permPremium = () => !!user && backend.kind !== 'mock' && reels.isAdmin();
try { localStorage.removeItem('sarav-premium'); } catch { /* जुनी कोड-पद्धत बंद */ }
function premiumOk() {
  if (!PREMIUM_LOCK) return true;
  if (permPremium()) return true; // admin
  if (subActive()) return true; // Google Play सदस्यता (₹२९/महिना)
  return premUntil() > Date.now(); // मित्र आमंत्रणातून मिळालेले दिवस
}
// ---------- 📰 चालू घडामोडी (महिनानिहाय नोट्स + चाचणी) ----------
let caData = null; let caPicked = false; // विद्यार्थ्याने महिना स्वतः निवडला का
let caMonth = null;
let caCat = 'all';
function loadCa() {
  const pick = (x) => { if (x && Array.isArray(x.months) && (!caData || (x.updated || '') > (caData.updated || ''))) { caData = x; if (!caPicked || !x.months.some((m) => m.id === caMonth)) caMonth = x.months[0]?.id; return true; } return false; };
  remoteJson('ca/index.json', 30).then((r) => { if (pick(r)) { lsSet('gulal.ca', r); if (['home', 'prac', 'ca'].includes(view)) render(); } });
  return localJson('ca/index.json').then((x) => { pick(x); pick(lsGet('gulal.ca')); });
}
const caCur = () => caData?.months.find((m) => m.id === caMonth) || caData?.months[0];
function caCard() {
  const m = caCur();
  if (!m) return '';
  const nq = m.items.reduce((a, x) => a + x.q.length, 0);
  return `<button class="mock-strip ca-strip" data-act="ca-open">
      <span class="ex-ico">${ic('news')}</span><span class="grow"><b>चालू घडामोडी — ${mrT(esc(m.name))} ${proTag()}</b><small>${mr(m.items.length)} महत्त्वाचे विषय • ${mr(nq)} प्रश्नांची चाचणी • मागील ${mr(caData.months.length)} महिने</small></span><span class="arrow">›</span>
    </button>`;
}
function caView() {
  if (!caData) return `<header class="top slim"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><h1>चालू घडामोडी</h1></header><main class="wrap"><p class="muted">लोड होत आहे…</p></main>${tabbar()}`;
  const m = caCur();
  const cats = [...new Set(m.items.map((x) => x.cat))];
  if (caCat !== 'all' && !cats.includes(caCat)) caCat = 'all';
  const items = m.items.filter((x) => caCat === 'all' || x.cat === caCat);
  const nq = m.items.reduce((a, x) => a + x.q.length, 0);
  return `
  <header class="top slim"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><h1>चालू घडामोडी</h1></header>
  <main class="wrap ca">
    <div class="seg ca-months">${caData.months.map((x) => `<button class="${x.id === m.id ? 'on' : ''}" data-act="ca-month" data-v="${x.id}">${esc(x.name.replace(' 2026', ''))}</button>`).join('')}</div>
    <button class="ca-test" data-act="ca-test"><span>${ic('pen')}</span><span class="grow"><b>${mrD(esc(m.name))} — चाचणी</b><small>${mr(nq)} प्रश्न • परीक्षा मोड किंवा स्पष्टीकरण मोड</small></span><span class="arrow">›</span></button>
    <div class="ty-chips ca-cats"><button class="${caCat === 'all' ? 'on' : ''}" data-act="ca-cat" data-v="all">सर्व <small>(${mr(m.items.length)})</small></button>${cats.map((c) => `<button class="${caCat === c ? 'on' : ''}" data-act="ca-cat" data-v="${esc(c)}">${esc(c)} <small>(${mr(m.items.filter((x) => x.cat === c).length)})</small></button>`).join('')}</div>
    ${items.map((x) => `<article class="ca-item">
      <div class="ca-meta"><span class="ca-tag">${esc(x.cat)}</span><span>${isoMr(x.date)}</span></div>
      <h3>${mrD(esc(x.title))}</h3>
      <p>${mrD(esc(x.note))}</p>
      <a class="ca-src" href="${esc(x.src)}" target="_blank" rel="noopener">स्रोत ↗</a>
    </article>`).join('')}
    <p class="muted small n-disc">${esc(caData.note)} अद्ययावत: ${isoMr(caData.updated)}. दर महिन्याला नवीन महिना जोडला जाईल.</p>
  </main>
  ${tabbar()}`;
}
async function startCa(learn = false) {
  const m = caCur(); if (!m) return;
  const L = ['१', '२', '३', '४'];
  const items = m.items.flatMap((x) => x.q.map((q, k) => ({
    q: { id: `ca:${x.id}:${k}`, s: 'samanya', q: q.q, o: q.o, e: `योग्य उत्तर: (${L[q.a]}) ${q.o[q.a]}\n\n${x.title}\n${x.note}` },
    opts: q.o, correct: q.a,
  })));
  const mins = Math.max(5, Math.ceil(items.length * 0.75));
  quiz = {
    mode: 'ca', caMonth: m.id, title: `चालू घडामोडी • ${m.name}`, items, retry: false, ranked: false, exam: exam().id, lvl: 0,
    mock: { mins, neg: 0, note: 'चालू घडामोडी' }, learn,
    deadline: Date.now() + mins * 60000,
    i: 0, answers: items.map(() => null), removed: items.map(() => []), fifty: 0, left: 0, started: Date.now(),
  };
  go('quiz');
}

// 👥 मंडळ आव्हान सुरू: सर्वांना तेच प्रश्न, तोच पर्याय-क्रम; परीक्षेसारखे (उत्तरे शेवटी)
async function startMandal(ctx) {
  const ch = ctx.ch;
  if (ch.kind === 'pyq') {
    if (!pyqIndex.length) await loadPyqIndex();
    await startPyq(ch.pyq, false, 'mr');
    if (quiz?.pyq === ch.pyq && view === 'quiz') { quiz.mandal = ctx; quiz.title = ch.title; }
    return;
  }
  const qs = (ch.ids || []).map((id) => byId[id]).filter(Boolean);
  if (!qs.length) { toast('प्रश्न उघडता आले नाहीत — ॲप अपडेट करा'); return; }
  if (qs.length < ch.ids.length) toast('काही प्रश्न या आवृत्तीत नाहीत — ॲप अपडेट करा');
  startPool({ mode: 'mandal', title: ch.title, items: buildItems(qs, seeded(`${ctx.code}:${ch.id}`)), mins: ch.mins, neg: 0, note: ctx.name });
  quiz.mandal = ctx;
}
async function startPyq(id, learn = false, lang = 'mr') {
  const meta = pyqMeta(id);
  if (!meta) return;
  let paper = pyqCache.get(id);
  if (!paper) {
    paper = await paperJson(meta);
    if (!paper) { toast('पेपर उघडता आला नाही — इंटरनेट तपासा'); return; }
    pyqCache.set(id, paper);
    // सविस्तर स्पष्टीकरणे (असल्यास): pyq/<id>.ex.json = { "<n>": { why, bg, o } }
    const ex = await paperJson(meta, '.ex.json'); if (ex) paper.ex = ex;
  }
  // पेपरआधी जाहिरात नाही — पेपर संपल्यावर सोडवलेल्या प्रश्नांनुसार (afterQuestions)
  const items = paper.q.map((x) => pyqItem(id, paper, x, lang));
  quiz = {
    mode: 'pyq', pyq: id, title: (paper.short || paper.title) + (lang === 'en' ? ' • English' : ''), items, retry: false, ranked: false, exam: exam().id, lvl: 0,
    mock: { mins: paper.mins, neg: paper.neg, note: paper.note }, learn,
    deadline: Date.now() + paper.mins * 60000,
    i: 0, answers: items.map(() => null), removed: items.map(() => []), fifty: 0, left: 0, started: Date.now(),
  };
  go('quiz');
}


// एका मागील प्रश्नाचे क्विझ-स्वरूप (src: "गट-ब पूर्व २०२४" असा स्रोत — एकत्रित सरावात)
function pyqItem(id, paper, x, lang = 'mr', src = '') {
  const L = ['१', '२', '३', '४'];
  const en = lang === 'en' && x.qe;
  const qt = en ? x.qe : x.q; const o = en ? x.oe : x.o;
  const head = src ? `[${src} • प्र. ${mr(x.n)}] ` : (en ? `Q. ${x.n}. ` : `प्र. ${mr(x.n)}. `);
  return {
    q: { id: `pyq:${id}:${x.n}`, s: x.s, q: head + qt, o, img: (en && x.imge) || x.img, x: en ? undefined : paper.ex?.[x.n], e: paper.model ? `योग्य उत्तर: (${L[x.a]}) ${o[x.a]}\n(अंदाज-पेपर — स्पष्टीकरण खाली)` : en ? `Correct answer: (${x.a + 1}) ${o[x.a]}\n(${paper.exams?.[0] === 'police' ? 'official answer key' : 'MPSC final answer key'})` : `योग्य उत्तर: (${L[x.a]}) ${o[x.a]}\n(${paper.key === 'book' ? 'पुस्तकातील उत्तर — आम्ही तपासलेले' : paper.exams?.[0] === 'police' ? 'पोलीस घटकाची अधिकृत उत्तरतालिका' : paper.exams?.[0] === 'talathi' ? 'परीक्षा संस्थेने दिलेले उत्तर' : 'आयोगाची अंतिम उत्तरतालिका'})` },
    opts: o, correct: x.a,
  };
}

// ---------- सर्व मागील प्रश्न एकत्र: विषयानुसार सराव, शोध, साप्ताहिक मॉक ----------
let allPyq = null; let allPyqP = null;
async function loadAllPyq() {
  if (allPyq) return allPyq;
  allPyqP = allPyqP || (async () => {
    if (!pyqIndex.length) await loadPyqIndex();
    const out = [];
    await Promise.all(pyqIndex.filter((p) => !p.model).map(async (p) => {
      let paper = pyqCache.get(p.id);
      if (!paper) { paper = await paperJson(p); if (!paper) return; pyqCache.set(p.id, paper); }
      for (const x of paper.q) out.push({ p, paper, x });
    }));
    out.sort((a, b) => (b.p.date || '').localeCompare(a.p.date || '') || a.p.id.localeCompare(b.p.id) || a.x.n - b.x.n);
    allPyq = out; return out;
  })();
  return allPyqP;
}
const inScope = (p) => { const e = exam()?.id; return !e || (isMpscGat(e) ? pyqGroupsOf(p).includes(e) : (p.exams || []).includes(e)); };
const srcOf = (p) => { const t = (p.short || p.title).replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim(); return mr(/\d{4}/.test(t) ? t : `${t} ${(p.date || '').slice(0, 4)}`); };
const poolItem = (r) => pyqItem(r.p.id, r.paper, r.x, 'mr', srcOf(r.p));
function startPool(o) {
  quiz = {
    mode: o.mode, pool: true, sid: o.sid || '', week: o.week, title: o.title, items: o.items, retry: false, ranked: false, exam: exam().id, lvl: 0,
    mock: { mins: o.mins, neg: o.neg, note: o.note }, learn: !!o.learn,
    deadline: Date.now() + o.mins * 60000,
    i: o.start || 0, answers: o.items.map(() => null), removed: o.items.map(() => []), fifty: 0, left: 0, started: Date.now(),
  };
  go('quiz');
}
// प्रत्येक प्रश्नावर घालवलेला वेळ
function trackQ() {
  if (!quiz?.mock) return;
  if (!quiz.tq) quiz.tq = quiz.items.map(() => 0);
  const now = Date.now();
  if (quiz._ti != null) quiz.tq[quiz._ti] += now - quiz._ts;
  quiz._ti = quiz.i; quiz._ts = now;
}
const mmss = (ms) => { const t = Math.round(ms / 1000); return `${mr(Math.floor(t / 60))}:${mr(String(t % 60).padStart(2, '0'))}`; };
function timeBox() {
  const tq = quiz.tq || []; const seen = tq.map((t, k) => [t, k]).filter(([t]) => t > 1500);
  if (!seen.length) return '';
  const avg = seen.reduce((a, [t]) => a + t, 0) / seen.length;
  const wr = seen.filter(([, k]) => quiz.answers[k] && !quiz.answers[k].ok);
  const avgW = wr.length ? wr.reduce((a, [t]) => a + t, 0) / wr.length : 0;
  const slow = [...seen].sort((a, b) => b[0] - a[0]).slice(0, 5);
  const mark = (k) => { const a = quiz.answers[k]; return !a || a.choice === -1 ? '<i class="tb-s">सोडला</i>' : a.ok ? '<i class="tb-ok">✓</i>' : '<i class="tb-no">✗</i>'; };
  return `<div class="time-box"><b>⏱ वेळेचे विश्लेषण</b>
    <div class="tb-row"><span><b>${mmss(avg)}</b>सरासरी / प्रश्न</span>${wr.length ? `<span><b>${mmss(avgW)}</b>चुकलेल्यांवर सरासरी</span>` : ''}<span><b>${mmss(quiz.secs * 1000)}</b>एकूण</span></div>
    <small>सर्वाधिक वेळ घेतलेले प्रश्न:</small>
    <div class="tb-slow">${slow.map(([t, k]) => `<span>प्र. ${mr(k + 1)} • ${mmss(t)} ${mark(k)}</span>`).join('')}</div>
    ${avg > 45000 ? `<p>${ic('bulb', 'il')} परीक्षेत प्रति प्रश्न सुमारे ३६ सेकंद मिळतात — अवघड प्रश्न सोडून पुढे जा, शेवटी परत या.</p>` : ''}</div>`;
}

// विषयानुसार मागील प्रश्न
function pyqTopicView() {
  const hd = `<header class="top slim"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><h1>विषयानुसार मागील प्रश्न</h1></header>`;
  if (!allPyq) { loadAllPyq().then(() => { if (view === 'pyq-topic') render(); }); return `${hd}<main class="wrap"><p class="muted center" style="padding:40px 0">सर्व पेपर एकत्र करत आहे…</p></main>${tabbar()}`; }
  const rows = allPyq.filter((r) => inScope(r.p));
  const cnt = {}; for (const r of rows) cnt[r.x.s] = (cnt[r.x.s] || 0) + 1;
  const papers = new Set(rows.map((r) => r.p.id)).size;
  const subs = SUBJECTS.filter((x) => cnt[x.id]).sort((a, b) => cnt[b.id] - cnt[a.id]);
  return `${hd}<main class="wrap">
    <p class="muted small" style="margin:4px 2px 12px">${mr(papers)} पेपरमधील ${mr(rows.length)} खरे प्रश्न विषयानुसार. प्रत्येक प्रश्नावर पेपरचे नाव व वर्ष दिसेल.</p>
    ${subs.map((x) => `<section class="pt-row" style="--c:${x.color}">
      <span class="pt-ic" style="color:${x.color}">${sic(x.id)}</span><span class="grow"><b>${x.id === 'samanya' ? 'सामान्य अध्ययन (मिश्र)' : x.name}</b><small>${mr(cnt[x.id])} प्रश्न</small></span>
      <button class="pt-b" data-act="pt-go" data-s="${x.id}" data-l="1">${ic('bulb', 'il')} सराव</button><button class="pt-b t" data-act="pt-go" data-s="${x.id}">${ic('timer', 'il')} चाचणी</button></section>`).join('')}
    <p class="muted small n-disc">सराव — प्रत्येक उत्तरानंतर लगेच योग्य उत्तर. चाचणी — २० प्रश्न, २० मिनिटे, चुकीला ०.२५ वजा.</p>
  </main>${tabbar()}`;
}
async function startTopic(sid, learn) {
  const all = await loadAllPyq();
  const rows = shuffle(all.filter((r) => inScope(r.p) && r.x.s === sid)).slice(0, 20);
  if (!rows.length) return toast('या विषयाचे प्रश्न सापडले नाहीत');
  const sb = SUBJECTS.find((x) => x.id === sid);
  startPool({ mode: 'pyqt', sid, title: `मागील प्रश्न • ${sid === 'samanya' ? 'सामान्य अध्ययन' : sb?.name || ''}`, items: rows.map(poolItem), mins: learn ? 600 : 20, neg: learn ? 0 : 0.25, note: 'विषयानुसार मागील प्रश्न', learn });
}

// मागील प्रश्नांत शोध
let pqQ = ''; let pqHits = [];
const normQ = (t) => String(t || '').toLowerCase().replace(/[०-९]/g, (d) => '०१२३४५६७८९'.indexOf(d)).replace(/\s+/g, ' ');
function pyqSearchView() {
  return `<header class="top slim"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><h1>मागील प्रश्न शोधा</h1></header>
  <main class="wrap">
    <div class="qs-box">${ic('search')}<input id="pyq-q" type="search" inputmode="search" autocomplete="off" placeholder="उदा. जायकवाडी, कलम 32, फुले" value="${esc(pqQ)}" aria-label="शोधा"></div>
    <div id="pyq-res">${searchResults()}</div>
  </main>${tabbar()}`;
}
function searchResults() {
  if (!allPyq) { loadAllPyq().then(() => { const r = document.getElementById('pyq-res'); if (r && view === 'pyq-search') r.innerHTML = searchResults(); }); return '<p class="muted center qs-hint">सर्व पेपर एकत्र करत आहे…</p>'; }
  const q = normQ(pqQ).trim();
  if (q.length < 2) return `<p class="muted center qs-hint">किमान २ अक्षरे लिहा. ${mr(allPyq.filter((r) => inScope(r.p)).length)} मागील प्रश्नांत शोध होईल — प्रश्न व पर्याय दोन्हींत.</p>`;
  pqHits = [];
  for (const r of allPyq) {
    if (!inScope(r.p)) continue;
    const t = normQ(r.x.q); const o = normQ((r.x.o || []).join(' | '));
    if (t.includes(q) || o.includes(q) || (r.x.qe && normQ(r.x.qe).includes(q))) { pqHits.push(r); if (pqHits.length >= 80) break; }
  }
  if (!pqHits.length) return '<p class="muted center qs-hint">काहीही सापडले नाही. दुसरा शब्द वापरून पाहा.</p>';
  const snip = (raw) => {
    const t = String(raw); const i = normQ(t).indexOf(q);
    if (i < 0) return esc(t.length > 120 ? t.slice(0, 120) + '…' : t);
    const a = Math.max(0, i - 50); const b = Math.min(t.length, i + q.length + 70);
    return `${a ? '…' : ''}${esc(t.slice(a, i))}<mark>${esc(t.slice(i, i + q.length))}</mark>${esc(t.slice(i + q.length, b))}${b < t.length ? '…' : ''}`;
  };
  return `<p class="muted small qs-n">${mr(pqHits.length)}${pqHits.length >= 80 ? '+' : ''} प्रश्न सापडले — कोणताही प्रश्न टॅप करा</p>` + pqHits.map((r, k) => {
    const inQ = normQ(r.x.q).includes(q);
    return `<button class="qs-hit" data-act="qs-open" data-k="${k}"><small>${esc(srcOf(r.p))} • प्र. ${mr(r.x.n)}</small><span>${snip(r.x.q)}</span>${inQ ? '' : `<em>पर्यायात: ${snip((r.x.o || []).find((o) => normQ(o).includes(q)) || '')}</em>`}<i>✓ ${esc((r.x.o || [])[r.x.a] || '')}</i></button>`;
  }).join('');
}
let qsT = 0;
document.addEventListener('change', (e) => career.change(e.target));
document.addEventListener('input', (e) => {
  if (e.target?.id !== 'pyq-q') return;
  pqQ = e.target.value; clearTimeout(qsT);
  qsT = setTimeout(() => { const r = document.getElementById('pyq-res'); if (r) r.innerHTML = searchResults(); }, 220);
});

// साप्ताहिक मॉक टेस्ट — प्रत्येक आठवड्याला नवीन, सर्वांना तोच पेपर (आठवड्यावरून निश्चित निवड)
const MOCK_KEY = 'sarav.mock';
const mockStats = () => { try { return JSON.parse(localStorage.getItem(MOCK_KEY) || '{}'); } catch (_) { return {}; } };
function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return { y: t.getUTCFullYear(), w: Math.ceil(((t - y0) / 864e5 + 1) / 7) };
}
const seeded = (str) => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
// मॉकचा नमुना: नवीनतम पूर्व परीक्षेची वेळ व ऋण गुण; प्रश्नसंख्या नेहमी १००
const MOCK_N = 100;
function mockTemplate() {
  const e = exam()?.id; if (!e) return null;
  const cand = pyqIndex.filter((p) => !p.model && inScope(p) && (e === 'police' || pyqKindOf(p) === 'pre'));
  cand.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const t = cand[0]; return t ? { count: MOCK_N, mins: t.mins, neg: t.neg || 0 } : null;
}
function mockCard() {
  const tpl = mockTemplate(); if (!tpl) return '';
  const wk = isoWeek(); const key = `${wk.y}-${wk.w}`; const ms = mockStats()[key];
  return `<button class="wm-card" data-act="wm-start">
    ${isLD() ? i3d('watch') : `<span class="wm-ic">${ic('pen')}<i>${mr(wk.w)}</i></span>`}
    <span class="grow"><b>साप्ताहिक LIVE टेस्ट <em class="wm-new">${weekRangeMr()}</em></b>
    <small>${mr(tpl.count)} प्रश्न • ${mr(tpl.mins)} मिनिटे${tpl.neg ? ` • चुकीला ${mr(tpl.neg)} वजा` : ''} • दर सोमवारी नवीन</small>
    ${ms ? `<small class="wm-done">✓ सोडवली • सर्वोत्तम निव्वळ गुण ${mr(ms.best)}/${mr(ms.total)}</small>` : '<small class="wm-done no">या आठवड्याची LIVE टेस्ट अजून दिली नाही</small>'}</span><span class="arrow">›</span></button>`;
}
async function startWeeklyMock() {
  const tpl = mockTemplate(); if (!tpl) return toast('LIVE टेस्ट उपलब्ध नाही');
  toast('LIVE टेस्ट तयार करत आहे…');
  const all = await loadAllPyq();
  const wk = isoWeek(); const key = `${wk.y}-${wk.w}`; const rnd = seeded(`${key}:${exam().id}`);
  const e = exam().id;
  const pool = all.filter((r) => inScope(r.p) && (e === 'police' || pyqKindOf(r.p) === 'pre'));
  const bySub = {};
  for (const r of pool) (bySub[r.x.s] = bySub[r.x.s] || []).push(r);
  for (const k of Object.keys(bySub)) { const a = bySub[k]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
  // विषयांचे प्रमाण मागील पूर्व परीक्षांप्रमाणे (largest remainder)
  const subs = Object.keys(bySub); const raw = subs.map((k) => (bySub[k].length / pool.length) * MOCK_N);
  const quota = raw.map(Math.floor); let left = MOCK_N - quota.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - quota[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { quota[i]++; left--; } });
  const used = new Set(); const slots = [];
  subs.forEach((k, i) => { let n = quota[i]; const list = bySub[k]; while (n > 0 && list.length) { const r = list.pop(); const sig = normQ(r.x.q).slice(0, 60); if (used.has(sig)) continue; used.add(sig); slots.push(r); n--; } });
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  const rows = slots;
  startPool({ mode: 'wmock', week: key, title: `LIVE टेस्ट • ${weekRangeMr()}`, items: rows.map(poolItem), mins: tpl.mins, neg: tpl.neg || 0, note: 'साप्ताहिक LIVE टेस्ट', learn: false });
  prize.start(quiz, !mockStats()[key]);
}

// ---------- परीक्षा व सूचना ----------
const isoMr = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${mr(d)} ${MONTHS[m - 1]} ${mr(y)}`; };
const leftMr = (n) => (n === 0 ? 'आज!' : n === 1 ? 'उद्या' : `${mr(n)} दिवस बाकी`);
function examStrip(e) {
  const n = nextFor(e.id);
  const sub = n ? `${esc(n.title)}` : 'आगामी परीक्षा, बदललेल्या तारखा व सूचना';
  const right = n ? `<span class="ex-left ${n.left <= 7 ? 'soon' : ''}">${leftMr(n.left)}</span>` : '<span class="arrow">›</span>';
  return `<button class="exam-strip" data-act="tab" data-v="exams">
    <span class="ex-ico">${ic('cal')}</span><span class="grow"><b>परीक्षा व सूचना</b><small>${sub}</small></span>${right}
  </button>`;
}
function noticeCard(x) {
  const badge = x.status === 'postponed' ? '<span class="nb warn">पुढे ढकलली</span>'
    : x.status === 'tba' ? '<span class="nb">तारीख जाहीर नाही</span>'
    : x.kind === 'deadline' ? '<span class="nb hot">शेवटची तारीख</span>' : '<span class="nb ok">तारीख निश्चित</span>';
  const when = x.date ? `<div class="n-date">${ic('cal', 'il')} ${isoMr(x.date)}${x.left !== null && x.left >= 0 ? ` • <b>${leftMr(x.left)}</b>` : x.left < 0 ? ' • झाली' : ''}</div>` : '';
  return `<article class="notice ${x.left !== null && x.left >= 0 && x.left <= 7 ? 'urgent' : ''}">
    <div class="n-top">${badge}</div>
    <h3>${esc(x.title)}</h3>${when}
    <p>${esc(x.note || '')}</p>
    ${x.link ? `<a class="n-link" href="${esc(x.link)}" target="_blank" rel="noopener">अधिकृत संकेतस्थळ ↗</a>` : ''}
  </article>`;
}
let examsAll = false;
function examsView() {
  const e = exam();
  const { upcoming, tba, past } = noticesFor(examsAll ? null : e.id);
  const upd = noticesUpdated();
  return `
  ${tabHead('परीक्षा व सूचना')}
  <main class="wrap">
    <div class="seg">
      <button class="${examsAll ? '' : 'on'}" data-act="exams-scope" data-all="0">${esc(e.name)}</button>
      <button class="${examsAll ? 'on' : ''}" data-act="exams-scope" data-all="1">सर्व परीक्षा</button>
    </div>
    ${upcoming.length ? `<h2 class="sec">आगामी</h2>${upcoming.map(noticeCard).join('')}` : ''}
    ${tba.length ? `<h2 class="sec">पुढे ढकललेल्या / जाहीर होणाऱ्या</h2>${tba.map(noticeCard).join('')}` : ''}
    ${past.length ? `<h2 class="sec">झालेल्या</h2>${past.map(noticeCard).join('')}` : ''}
    ${!upcoming.length && !tba.length && !past.length ? '<p class="muted">या परीक्षेसाठी सध्या कोणतीही सूचना नाही.</p>' : ''}
    <p class="muted small n-disc">${ic('warn', 'il')} तारखा आयोगाच्या सूचनांनुसार बदलू शकतात. अर्ज करण्यापूर्वी अधिकृत संकेतस्थळावर (mpsc.gov.in, mahapolice.gov.in) खात्री करा. सराव हे स्वतंत्र अ‍ॅप आहे; कोणत्याही शासकीय संस्थेशी संबंधित नाही.${upd ? `<br>शेवटचे अद्ययावत: ${isoMr(upd)}` : ''}</p>
  </main>
  ${tabbar()}`;
}


// ---------- मित्र आमंत्रण कार्ड (मी) ----------
function refCard() {
  const n = player?.refs || 0; const left = refDaysLeft();
  const stats = user ? `<div class="ref-st">
      <div><small>तुमचा कोड</small><b>${codeFor(user.uid)}</b></div>
      <div><small>यशस्वी आमंत्रणे</small><b>${mr(n)}</b></div>
      <div><small>प्रीमियम</small><b class="${left ? 'on' : ''}">${left ? `${mr(left)} दिवस` : '—'}</b></div>
    </div>` : `<button class="ref-login" data-act="tab" data-v="auth">${ic('lock', 'il')} बक्षीस मिळवण्यासाठी आधी खाते तयार करा ›</button>`;
  return `<section class="ref-card">
      <div class="ref-h"><span>${ic('gift')}</span><div><b>मित्राला आमंत्रण द्या — ${mr(REF_DAYS)} दिवस प्रीमियम मोफत</b><small>तुमच्या लिंकवरून मित्राने अ‍ॅप इन्स्टॉल करून खाते तयार केले की तुम्हाला ${mr(REF_DAYS)} दिवस प्रीमियम मिळेल. प्रत्येक मित्रासाठी पुन्हा ${mr(REF_DAYS)} दिवस (कमाल ${mr(REF_MAX)} मित्र).</small></div></div>
      ${stats}
      <button class="btn primary wide" data-act="refer-share">${ic('chat', 'il')} WhatsApp वर आमंत्रण पाठवा</button>
      <button class="btn link wide" data-act="refer-copy">${ic('link', 'il')} माझी आमंत्रण लिंक कॉपी करा</button>
    </section>`;
}

// ---------- गुलाल प्रीमियम: ₹२९/महिना सदस्यता ----------
let premPrice = `₹${PREMIUM.PRICE}`;
// ‘₹29.00’ → ‘₹२९’ (सर्वत्र एकसारखी किंमत)
const priceMr = () => mr(String(premPrice).replace(/[.,]00(?=\D*$)/, '').replace(/\s+/g, ''));
let premBusy = false;
function premiumView() {
  const on = premiumOk();
  const sub = subActive();
  const B = [
    ['ban', 'जाहिरात-मुक्त गुलाल', 'बॅनर नाही, व्हिडिओ जाहिरात नाही — फक्त अभ्यास'],
    ['target', 'पुढच्या परीक्षेचा अंदाज', 'विषयवार घटक, दरवर्षी येणारे टॉप प्रश्नप्रकार'],
    ['scroll', 'अंदाज प्रश्नपत्रिका + PDF', 'गुलाल-ब्रँडेड पेपर व स्पष्टीकरणासह उत्तरतालिका'],
    ['brain', `सर्व ${mr(TRICK_COUNT)} युक्त्या व स्मरणतंत्रे`, 'शॉर्टकट, ट्रिक्स व पेपरचे सापळे'],
    ['news', 'चालू घडामोडी व खेळा-शिका', 'सर्व प्रीमियम विभाग उघडे'],
  ];
  return `
  <header class="top slim"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><h1>गुलाल प्रीमियम</h1></header>
  <main class="wrap prem">
    <section class="prem-hero">
      <span class="prem-crown">${ic('crown')}</span>
      <b>गुलाल प्रीमियम</b>
      <p>टॉपर्सची तयारी, जाहिरातींशिवाय</p>
      <div class="prem-price"><strong>${esc(priceMr())}</strong><span>/ महिना</span></div>
      <small>दिवसाला १ रुपयापेक्षाही कमी • कधीही रद्द करा</small>
    </section>
    <section class="prem-list">${B.map(([i, t, d], k) => (k === 1 || k === 2)
      ? `<button class="prem-row prem-go" data-act="pat-open" data-k="${k === 2 ? 'model' : 'pattern'}"><span>${ic(i)}</span><div><b>${t}</b><small>${d}</small></div><em class="prem-open">उघडा ›</em></button>`
      : `<div class="prem-row"><span>${ic(i)}</span><div><b>${t}</b><small>${d}</small></div><em>${ic('check')}</em></div>`).join('')}</section>
    ${on ? `<section class="prem-on"><b>${ic('crown', 'il')} प्रीमियम सक्रिय</b><small>${sub ? 'Google Play सदस्यता • दर महिन्याला आपोआप नूतनीकरण' : refDaysLeft() && !permPremium() ? `मित्र-आमंत्रणातून • ${mr(refDaysLeft())} दिवस बाकी` : permPremium() ? 'Admin • सर्व विभाग मोफत उघडे' : 'सर्व विभाग उघडे'}</small>
      ${sub ? '<button class="btn ghost" data-act="prem-manage">सदस्यता व्यवस्थापित / रद्द करा</button>' : ''}</section>` : ''}
    ${!sub ? '<button class="btn link" data-act="prem-restore">आधी घेतलेली सदस्यता परत मिळवा</button>' : ''}
    <p class="muted small prem-foot">पेमेंट Google Play मार्फत (UPI / कार्ड). दर महिन्याला आपोआप नूतनीकरण; Play Store → पेमेंट व सदस्यता मधून कधीही रद्द करा. मोफत प्रीमियम हवे? <a data-act="tab" data-v="me">मित्राला आमंत्रण द्या — ${mr(REF_DAYS)} दिवस मोफत</a>.</p>
  </main>
  ${!sub ? `<div class="prem-bar"><button class="btn prem-buy" data-act="prem-buy" ${premBusy ? 'disabled' : ''}>${premBusy ? 'थांबा…' : `${esc(priceMr())}/महिना — प्रीमियम सुरू करा`}</button></div>` : ''}`;
}
async function premBuy() {
  if (premBusy) return;
  if (!billingAvailable()) { toast('सदस्यता Play Store वरील गुलाल अ‍ॅपमधूनच घेता येते'); return; }
  premBusy = true; render();
  const r = await buyPremium();
  premBusy = false;
  if (r.ok) { setAdFree(premiumOk); hideBanner(); toast('★ गुलाल प्रीमियम सुरू! चला, यशाचा गुलाल उधळूया'); }
  else if (r.msg) toast(r.msg);
  render();
}

// ---------- मुख्य पानावरील प्रीमियम विभाग (पर्याय D) ----------
function premiumBlock() {
  const rows = [];
  const m = caCur();
  if (m) rows.push(['ca-open', 'g1', 'news', 'चालू घडामोडी', `${mrT(esc(m.name))} • ${mr(m.items.length)} विषय`, 'नवीन']);
  rows.push(['pat-open', 'g2', 'scope', 'पुढच्या परीक्षेचा अंदाज', 'विषयवार प्रश्न + अंदाज-पेपर (प्रीमियम)', '२०२७']); // सर्व परीक्षांसाठी दिसावे (आधी फक्त गट-ब/क निवडल्यास)
  rows.push(['tr-open', 'g3', 'brain', 'युक्त्या व स्मरणतंत्रे', `${mr(TRICK_COUNT)} ट्रिक्स व शॉर्टकट`, '']);
  rows.push(['ar-open', 'g4', 'game', 'खेळा व शिका', 'खरे-खोटे • जोड्या • नकाशा', arcade.levelTag()]);
  if (isLD()) {
    const IC3 = { news: 'news', scope: 'target', brain: 'star', game: 'game' };
    return `<section class="pz-mini">
    <button class="pz-mh" data-act="premium-info"><span class="pz-cr">${ic('crown')}</span><b class="grow">गुलाल प्रीमियम</b>${premiumOk() ? PRO() : `<em class="pz-price">₹${mr(PREMIUM.PRICE)}/महिना ›</em>`}</button>
    <div class="pz-mrow">${rows.map(([act, , icn, t, , tag]) => `<button class="pz-mi" data-act="${act}">${i3d(IC3[icn] || 'star')}<b>${t}</b>${tag ? `<em>${tag}</em>` : ''}</button>`).join('')}</div>
  </section>`;
  }
  return `<section class="pz-box">
    <div class="pz-h"><span class="pz-cr">${ic('crown')}</span><span class="grow"><b>गुलाल प्रीमियम</b><small>${refDaysLeft() && !permPremium() ? `आमंत्रणातून सक्रिय • ${mr(refDaysLeft())} दिवस बाकी` : 'टॉपर्ससाठी खास विभाग'}</small></span>${PRO()}</div>
    <div class="pz-list">${rows.map(([act, g, icn, t, sub, tag]) => `<button class="pz-row" data-act="${act}"><span class="pz-ic ${g}">${ic(icn)}</span><span class="grow"><b>${t}</b><small>${sub}</small></span>${tag ? `<em>${tag}</em>` : ''}<span class="pz-ar">›</span></button>`).join('')}</div>
  </section>`;
}

// ---------- युक्त्या व स्मरणतंत्रे (प्रीमियम) ----------
let trCat = 'paper';
function trDone() { try { return new Set(JSON.parse(localStorage.getItem('sarav-tricks-done') || '[]')); } catch { return new Set(); } }
function trCard() {
  return `<button class="mock-strip tr-strip" data-act="tr-open"><span class="ex-ico">${ic('brain')}</span><span class="grow"><b>युक्त्या व स्मरणतंत्रे ${PRO()}</b><small>${mr(TRICK_COUNT)} युक्त्या • लक्षात ठेवण्याच्या ट्रिक्स, गणित शॉर्टकट, पेपरचे सापळे</small></span><span class="arrow">›</span></button>`;
}
const TR_KIND = { 'स्मरण': ['brain', 'k-mem'], 'शॉर्टकट': ['zap', 'k-sc'], 'पेपर': ['target', 'k-pp'], 'सापळा': ['warn', 'k-trap'], 'आकडे': ['chart', 'k-data'], 'पुस्तक': ['book', 'k-book'] };
function trView() {
  const done = trDone();
  const cat = TRICKS.find((c) => c.id === trCat) || TRICKS[0];
  const locked = !premiumOk();
  const FREE = 2;
  const nDone = TRICKS.reduce((a, c) => a + c.items.filter((_, i) => done.has(`${c.id}:${i}`)).length, 0);
  const item = (x, i) => {
    const key = `${cat.id}:${i}`; const [icn, cls] = TR_KIND[x.k] || ['bulb', ''];
    if (locked && i >= FREE) return `<section class="tr-card tr-locked"><div class="tr-h"><span class="tr-k ${cls}">${ic(icn, 'il')} ${esc(x.k === 'आकडे' ? 'विश्लेषणातून' : x.k)}</span>${x.hot ? `<span class="tr-hot">${ic('flame', 'il')} वारंवार येते</span>` : ''}</div><b class="tr-t">${esc(x.t)}</b><div class="tr-m tr-blur">${esc(x.m)}</div><small class="tr-lk">🔒 प्रीमियम</small></section>`;
    return `<section class="tr-card ${done.has(key) ? 'is-done' : ''}">
      <div class="tr-h"><span class="tr-k ${cls}">${ic(icn, 'il')} ${esc(x.k === 'आकडे' ? 'विश्लेषणातून' : x.k)}</span>${x.hot ? `<span class="tr-hot">${ic('flame', 'il')} वारंवार येते</span>` : ''}</div>
      <b class="tr-t">${esc(x.t)}</b>
      <div class="tr-m">${esc(x.m)}</div>
      ${x.d?.length ? `<ul class="tr-d">${x.d.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
      <button class="tr-done" data-act="tr-done" data-k="${key}">${done.has(key) ? `${ic('ok', 'il')} लक्षात ठेवले` : '○ लक्षात ठेवले म्हणून खूण करा'}</button>
    </section>`;
  };
  return `<header class="top slim"><button class="icon-btn" data-act="back" aria-label="मागे">${ic('back')}</button><h1>युक्त्या व स्मरणतंत्रे</h1></header>
  <main class="wrap tr-wrap">
    <section class="tr-hero">
      ${PRO()}
      <b>MPSC चा अभ्यास कमी वेळात पक्का</b>
      <p>${mr(TRICK_COUNT)} युक्त्या — ६,२००+ मागील प्रश्नांच्या विश्लेषणातून व वारंवार येणाऱ्या घटकांवरून तयार केलेल्या.</p>
      <div class="tr-prog"><i style="width:${Math.round((nDone / TRICK_COUNT) * 100)}%"></i></div>
      <small>${mr(nDone)} / ${mr(TRICK_COUNT)} लक्षात ठेवल्या</small>
    </section>
    <div class="tr-chips" role="tablist">${TRICKS.map((c) => `<button role="tab" class="${c.id === cat.id ? 'on' : ''}" data-act="tr-cat" data-c="${c.id}">${c.ic} ${esc(c.t)}</button>`).join('')}</div>
    <h3 class="tr-sec">${cat.ic} ${esc(cat.t)} <small>${esc(cat.sub)} • ${mr(cat.items.length)} युक्त्या</small></h3>
    <div class="tr-legend"><span class="tr-k k-mem">${ic('brain', 'il')} स्मरण</span><span class="tr-k k-sc">${ic('zap', 'il')} शॉर्टकट</span><span class="tr-k k-pp">${ic('target', 'il')} पेपर</span><span class="tr-k k-trap">${ic('warn', 'il')} सापळा</span><span class="tr-k k-data">📊 विश्लेषणातून</span></div>
    ${cat.items.map(item).join('')}
    ${locked ? `<section class="pp-lock"><b>${ic('lock', 'il')} सर्व ${mr(TRICK_COUNT)} युक्त्या प्रीमियम सदस्यांसाठी</b><p>प्रत्येक विभागातील पहिल्या ${mr(FREE)} युक्त्या मोफत. उरलेल्या सर्व युक्त्या, शॉर्टकट व पेपरचे सापळे प्रीमियममध्ये.</p><button class="btn" data-act="premium-info">गुलाल प्रीमियम पाहा</button></section>` : ''}
    <p class="pp-note tr-foot">"विश्लेषणातून" युक्त्या मागील पेपरच्या आकडेवारीवर आधारित आहेत — त्या फक्त शंका असताना वापरा; खात्रीचे ज्ञान नेहमी पहिले.</p>
  </main>`;
}

let booted = false;
function render(keepAnim = false) {
  if (!booted) return;
  if (!store.get().exam && view !== 'pick' && view !== 'career' && !typing.isTyping(view)) view = 'pick';
  const views = {
    pick: pickView, home: homeView, path: pathView, quiz: () => quizView(!keepAnim), result: resultView, review: reviewView,
    saved: savedView, rank: rankView, me: meView, auth: authView, exams: examsView, pyq: pyqView, pat: () => mrHtml(patView()), tricks: () => mrHtml(trView()), 'pyq-topic': pyqTopicView, 'pyq-search': pyqSearchView,
    'ar-hub': arcade.hubView, 'ar-tf': arcade.tfView, 'ar-pairs': arcade.pairsView, 'ar-posts': arcade.postsView, 'ar-pairs-pick': arcade.pairsPickView,
    'mg-hub': mapgame.hubView, 'mg-play': mapgame.playView, 'mg-study': mapgame.studyView,
    nikal: nikal.listView, 'nikal-entry': nikal.entryView, 'nikal-result': nikal.resultView,
    prep: prep.view, premium: premiumView, ca: caView, prac: pracView, typing: typing.listView, 'typing-run': typing.runView, 'typing-result': typing.resultView,
  };
  views.gad = gad.view; views['pyq-detail'] = pyqDetailView; views.plan = planner.view; Object.assign(views, reels.views, mandal.views); views.career = career.view; views.prize = prize.view; Object.assign(views, academy.views);
  if (view !== 'reels') reels.stop();
  if (view === 'ac-play') { if (academy.mounted()) return; } else academy.stop(); // चालू व्हिडिओ पुन्हा काढू नये
  if (view === 'gad') { if (app.querySelector('.gadk')) return; } else gad.stop(); // खेळ चालू असताना पुन्हा काढू नये
  if (view === 'pick' && !store.get().exam && isLD() && !welcomed()) { app.innerHTML = welcomeView(); document.body.classList.remove('tabs'); setAdAboveTabs(false); app.dataset.view = 'welcome'; return; }
  app.innerHTML = (views[view] || homeView)();
  { const tb = !!app.querySelector('.tabbar'); document.body.classList.toggle('tabs', tb); setAdAboveTabs(tb); }
  if (view === 'home') bindHeroSlides();
  app.dataset.view = view;
  if (view === 'reels') reels.bind();
  if (view === 'gad') gad.mount();
  if (view === 'ac-play') academy.mount();
  if (view === 'result') bindResultBox(); else if (resIo) { resIo.disconnect(); resIo = null; hideBox('result'); }
}

document.addEventListener('input', (e) => { reels.input(e.target); mandal.input(e.target); career.input(e.target); });

// ---------- क्लिक ----------
document.addEventListener('submit', (e) => {
  if (e.target.id === 'auth-form') { e.preventDefault(); submitAuth(); }
  else if (planner.submit(e.target)) e.preventDefault();
  else if (e.target.id === 'ac-form') { e.preventDefault(); academy.submit(e.target); }
  else if (e.target.id === 'rl-form') { e.preventDefault(); reels.submit(e.target); }
});

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  navDr = el.closest('.gh-drawer') ? (modalRoot.querySelector('.dr-body')?.scrollTop || 0) : null;
  if (act === 'modal-yes') return closeModal(true);
  if (act === 'modal-pick') return closeModal(el.dataset.v);
  if (act === 'modal-get') {
    const g = (id) => modalRoot.querySelector(id)?.value?.trim() ?? '';
    return closeModal({ name: g('#m-name'), dist: g('#m-dist'), pass: modalRoot.querySelector('#m-pass')?.value || '' });
  }
  if (act === 'modal-no') { if (e.target === el) closeModal(false); return; }
  if (el.classList.contains('disabled')) return;
  if (modalRoot.querySelector('.gh-sheet-root') && el.closest('#modal-root')) { modalRoot.innerHTML = ''; if (act === 'fab-close') return; }
  if (act === 'fab-menu') return openDrawer();
  if (act === 'dr-open') return openDrawer();
  if (act === 'dr-me') { meTab = el.dataset.v; go('me'); window.scrollTo(0, 0); return; }
  if (act === 'py-filt') return openPyFilt();
  if (act === 'pdf-lock') { toast('अंदाज-पेपरचे PDF प्रीमियम सदस्यांसाठी आहेत'); return; }
  if (act === 'py-freset') { pyqYear = 'all'; pyqSt = 'all'; render(); return; }
  if (act.startsWith('pl-') && await planner.click(act, el)) return;
  if (act.startsWith('rl-') && await reels.click(act, el)) return;
  if (act.startsWith('ac-') && await academy.click(act, el)) return;
  if (act.startsWith('nk-') && await nikal.click(act, el)) return;
  if (act.startsWith('md-') && await mandal.click(act, el)) return;
  if (act.startsWith('pz-') && prize.click(act)) return;
  if (act.startsWith('cr-') && career.click(act, el)) return;
  if (act.startsWith('ty-') && await typing.click(act, el)) return;
  if (act.startsWith('mg-') && await mapgame.click(act, el)) return;
  if (/^(ar|tf|pr|ps)-/.test(act) && await arcade.click(act, el)) return;

  switch (act) {
    case 'mock-info': {
      const m = MOCK[exam().id];
      const md = await chooseMode(`${exam().name} सराव पेपर`, `१०० प्रश्न • ${mr(m.mins)} मिनिटे${m.neg ? ` • चुकीच्या उत्तराला ${mr(m.neg)} गुण वजा` : ''} • निकाल शेवटी`);
      if (md === 'exam' || md === 'learn') startQuiz('mock', null, null, md === 'learn');
      return;
    }
    case 'start': return startQuiz(el.dataset.mode, el.dataset.sid, el.dataset.lvl);
    case 'path': pathSid = el.dataset.sid; quiz = view === 'result' ? null : quiz; go('path'); return scrollToCurrent();
    case 'ans': return answer(Number(el.dataset.k));
    case 'next': return next();
    case 'submit': return next(true);
    case 'prev': return prev();
    case 'fifty': return useFifty();
    case 'exit':
    case 'back': return back();
    case 'prep-open': prep.setMode('prep'); prep.setTab('ov'); return go('prep');
    case 'prep-tab': prep.setTab(el.dataset.v); render(); return;
    case 'nt-allow': await askPermission(); await refreshNotify(); return render();
    case 'nt-time': updateSetting('time', el.dataset.v); await refreshNotify(); return render();
    case 'nt-test': if (await testNotification()) toast('५ सेकंदांत चाचणी सूचना येईल 🔔'); else toast('सूचनांना परवानगी द्या'); return;
    case 'ex-open':
      if (el.dataset.v === 'syl') { sylDirect = view !== 'prep'; sylId = null; prep.setMode('syl'); go('prep'); window.scrollTo(0, 0); return; }
      return go('exams');
    case 'syl-tab': sylId = el.dataset.id; render(); document.querySelector(`.syl-tabs [data-id="${sylId}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' }); return;
    case 'refer-share': return shareInvite();
    case 'refer-copy':
      { const u = inviteUrl(user ? codeFor(user.uid) : ''); try { await navigator.clipboard.writeText(u); toast('लिंक कॉपी झाली'); } catch (_) { toast(u); } }
      return;
    case 'pyq-scope':
      pyqAll = el.dataset.all === '1';
      render();
      break;
    case 'pyq-lang':
      pyqLang = el.dataset.v;
      try { localStorage.setItem('sarav.pyqlang', pyqLang); } catch (_) { /* ठीक */ }
      el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === el));
      return;
    case 'pat-open': patTrack = el.dataset.t || patOwn(exam().id) || 'grc-pre'; if (!modelIndex.length) await loadModels(); patTab = el.dataset.k || (patTrack.includes('-') ? patTab : 'pattern'); go('pat'); window.scrollTo(0, 0); if (!patData) loadPat().then(() => view === 'pat' && render()); return;
    case 'me-tab': meTab = el.dataset.v; render(); window.scrollTo(0, 0); return;
    case 'pat-track': patTrack = el.dataset.k; render(); window.scrollTo(0, 0); return;
    case 'premium-info': go('premium'); priceText().then((p) => { if (p && p !== premPrice) { premPrice = p; if (view === 'premium') render(); } }); return;
    case 'prem-buy': return premBuy();
    case 'prem-restore': { toast('तपासत आहे…'); const ok = await restorePremium(); setAdFree(premiumOk); toast(ok ? '★ प्रीमियम परत सुरू झाले' : 'या Google खात्यावर सक्रिय सदस्यता सापडली नाही'); render(); return; }
    case 'prem-manage': manageSub(); return;
    case 'tr-open': trCat = el.dataset.c || trCat; go('tricks'); window.scrollTo(0, 0); return;
    case 'tr-cat': trCat = el.dataset.c; render(); document.querySelector('.tr-chips button.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }); return;
    case 'tr-done': { const d = trDone(); const k = el.dataset.k; if (d.has(k)) d.delete(k); else d.add(k); try { localStorage.setItem('sarav-tricks-done', JSON.stringify([...d])); } catch {} render(); return; }
    case 'pat-tab': patTab = el.dataset.k; if (patTab === 'pattern' && !patData) await loadPat(); render(); window.scrollTo(0, 0); return;
    case 'ca-open': if (!caData) await loadCa(); go('ca'); window.scrollTo(0, 0); return;
    case 'ca-month': caMonth = el.dataset.v; caPicked = true; caCat = 'all'; render(); return;
    case 'ca-cat': caCat = el.dataset.v; render(); return;
    case 'ca-test': {
      const m = caCur(); if (!m) return;
      const n = m.items.reduce((a, x) => a + x.q.length, 0);
      const md = await chooseMode(`चालू घडामोडी • ${esc(m.name)}`, `${mr(n)} प्रश्न • ${mr(Math.max(5, Math.ceil(n * 0.75)))} मिनिटे • निकाल व उत्तरे शेवटी`);
      if (md === 'exam' || md === 'learn') startCa(md === 'learn');
      return;
    }
    case 'go-search': go('pyq-search'); setTimeout(() => document.getElementById('pyq-q')?.focus(), 80); return;
    case 'go-topic': go('pyq-topic'); return;
    case 'pt-go': return startTopic(el.dataset.s, el.dataset.l === '1');
    case 'wm-start': return startWeeklyMock();
    case 'qs-open': {
      const k = +el.dataset.k; const hits = pqHits.slice(0, 80);
      return startPool({ mode: 'pyqs', title: `शोध: "${pqQ.trim()}"`, items: hits.map(poolItem), mins: 600, neg: 0, note: 'शोध', learn: true, start: k });
    }
    case 'py-yr': pyqYear = el.dataset.v; render(); return;
    case 'py-st': pyqSt = el.dataset.v; render(); return;
    case 'pyq-chip':
      pyqYear = 'all';
      pyqChip = el.dataset.c;
      render();
      el.closest?.('.pyq-chips');
      document.querySelector('.pyq-chips .on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
      break;
    case 'pyq-gat':
      pyqGat = el.dataset.g;
      render();
      break;
    case 'pyq-kind':
      pyqKind = el.dataset.k;
      render();
      break;
    case 'welcome-go': try { localStorage.setItem(WELCOME_KEY, '1'); } catch (_) { /* ठीक */ } return render();
    case 'pyq-go': {
      const p = pyqMeta(pyqSel);
      if (!p) return;
      if (p.model && !premiumOk()) { toast('अंदाज-पेपर प्रीमियम सदस्यांसाठी आहे'); return; }
      return startPyq(p.id, el.dataset.m === 'learn', (p.langs || []).includes('en') ? pyqLang : 'mr');
    }
    case 'pyq-start': {
      const p = pyqMeta(el.dataset.id);
      if (!p) return;
      if (p.model && !premiumOk()) { toast('अंदाज-पेपर प्रीमियम सदस्यांसाठी आहे'); return; }
      if (isLD()) { pyqSel = p.id; pyqFrom = view; return go('pyq-detail'); }
      const m = await chooseMode(esc(p.title), `${mr(p.count)} प्रश्न • ${mr(p.mins)} मिनिटे${p.neg ? ` • चुकीच्या उत्तराला ${mr(p.neg)} गुण वजा` : ''} • निकाल व उत्तरे शेवटी`, (p.langs || []).includes('en'));
      if (m === 'exam' || m === 'learn') startPyq(p.id, m === 'learn', (p.langs || []).includes('en') ? pyqLang : 'mr');
      return;
    }
    case 'exams-scope':
      examsAll = el.dataset.all === '1';
      render();
      break;
    case 'tab':
      if (view === 'result') quiz = null;
      if (el.dataset.v === 'auth') { authMode = 'signup'; authMsg = ''; }
      return go(el.dataset.v, el.closest('.tabbar') ? 'tab' : '');
    case 'pick-exam':
      store.setExam(el.dataset.id);
      rankExam = '';
      syncProgress();
      return go('home');
    case 'review': reviewOnlyWrong = false; return go('review');
    case 'filter': reviewOnlyWrong = el.dataset.v === 'wrong'; return render();
    case 'again': if (quiz.mandal) { go('md-home'); return; } if (quiz.mode === 'pyq') return startPyq(quiz.pyq, quiz.learn); if (quiz.mode === 'wmock') return startWeeklyMock(); if (quiz.mode === 'pyqt') return startTopic(quiz.sid, quiz.learn); if (quiz.mode === 'pyqs') return go('pyq-search'); if (quiz.mode === 'ca') return startCa(quiz.learn); return startQuiz(quiz.mode === 'daily' ? 'mixed' : quiz.mode, quiz.sid, quiz.lvl, quiz.learn);
    case 'save': {
      const on = store.toggleSave(quiz.items[quiz.i].q.id);
      toast(on ? 'प्रश्न जतन केला' : 'जतन यादीतून काढला');
      syncProgress();
      return render(true);
    }
    case 'save-id': store.toggleSave(el.dataset.id); syncProgress(); return render();
    case 'share': return shareScore();
    case 'rank-exam': rankExam = el.dataset.id; render(); return loadRank();
    case 'rank-period': rankPeriod = el.dataset.v; render(); return loadRank();
    case 'rank-refresh': return loadRank(true);
    case 'auth-mode': authMode = el.dataset.v; authMsg = ''; return view === 'auth' ? render() : go('auth');
    case 'edit-profile': return editProfile();
    case 'av-pick': return pickAvatar();
    case 'logout':
      if (await confirmBox('लॉगआउट करायचे? या फोनवरील प्रगती तशीच राहील.', 'लॉगआउट', 'नको')) { await backend.signOut(); toast('लॉगआउट झाले'); }
      return;
    case 'delete-account': return deleteAccount();
    case 'reset':
      if (await confirmBox('या फोनवरील सर्व प्रगती, जतन केलेले प्रश्न आणि सलग दिवस पुसले जातील. नक्की?', 'हो, पुसा', 'नको')) {
        store.reset(); planner.clear(); render(); toast('प्रगती पुसली');
      }
  }
});

function scrollToCurrent() {
  const el = document.querySelector('.node.current');
  if (el) el.scrollIntoView({ block: 'center' });
}

async function shareScore() {
  const text = `मी ‘${brandName()}’ अ‍ॅपवर ${examById[quiz.exam].name} – ${quiz.title} मध्ये ${mr(quiz.score)}/${mr(quiz.items.length)} गुण मिळवले! 🎯 तुम्हीपण सराव करा आणि रँकिंगमध्ये या.`;
  try {
    if (Capacitor.isNativePlatform()) {
      const { Share } = await import('@capacitor/share');
      await Share.share({ text, dialogTitle: 'मित्रांना पाठवा' });
    } else if (navigator.share) {
      await navigator.share({ text });
    } else {
      await navigator.clipboard.writeText(text);
      toast('मजकूर कॉपी केला');
    }
  } catch (_) { /* रद्द केले */ }
}

// ---------- 🔔 सूचना ----------
let notifyPerm = 'web';
function notifyCtx() {
  const e = exam(); if (!e) return null;
  const d = store.dailyFor(e.id);
  const n = nextFor(e.id);
  let ex = null;
  if (n && n.date && n.kind === 'exam') {
    const nk = new Date(n.date + 'T00:00:00'); nk.setDate(nk.getDate() + 2);
    const iso = `${nk.getFullYear()}-${String(nk.getMonth() + 1).padStart(2, '0')}-${String(nk.getDate()).padStart(2, '0')}`;
    ex = { title: n.title.replace(/\s*\(.*\)\s*$/, ''), date: n.date, nikalDate: iso };
  }
  return { doneToday: d.date === today(), streak: store.streak(), exam: ex, examName: e.short || e.name };
}
async function refreshNotify() {
  if (!isNative()) return;
  notifyPerm = await permissionState();
  const c = notifyCtx(); if (c) await reschedule(c);
  syncTopics(store.get().exam);
}
// पहिली चाचणी पूर्ण झाल्यावर एकदाच विचारा
async function maybeAskNotify() {
  if (!isNative() || notifySettings().asked) return;
  markAsked();
  if (await permissionState() === 'granted') return refreshNotify();
  const ok = await confirmBox('🔔 रोज सरावाची आठवण हवी?\n\nआजची प्रश्नमंजुषा बाकी असेल तेव्हा, परीक्षेच्या आधी आणि ‘निकालापूर्वी निकाल’ सुरू झाल्यावर आम्ही तुम्हाला सूचना पाठवू. ‘मी’ विभागात कधीही बंद करता येईल.', 'हो, आठवण करा', 'नंतर');
  if (ok) await askPermission();
  refreshNotify();
}
document.addEventListener('change', async (ev) => {
  const t = ev.target; if (planner.change(t) || academy.change(t)) return; if (!t.matches?.('.nt-sw')) return;
  updateSetting(t.dataset.nt, t.checked);
  if (t.dataset.nt === 'on' && t.checked && isNative() && (await permissionState()) !== 'granted') await askPermission();
  await refreshNotify(); render();
});
onTap((to) => {
  if (!booted) return;
  if (to === 'daily') return startQuiz('daily');
  if (to === 'exams') return go('exams');
  go(['nikal', 'pyq', 'home', 'career'].includes(to) ? to : 'home');
});

// ---------- सुरुवात ----------
if (Capacitor.isNativePlatform()) {
  import('@capacitor/app').then(({ App }) => { App.addListener('backButton', back); App.addListener('resume', () => refreshNotify()); });
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') back(); });
app.innerHTML = `<div class="splash">${isLD() ? `<div class="gl-splash">${GULAL_SVG}</div><b class="gl-word gl-splash-w">गुलाल</b><small class="gl-splash-t">सरकारी नोकरीचा खरा साथी</small>` : OWL_SVG}<h1 class="splash-hi">${greeting()}</h1><p class="splash-motto">${motto()}</p><div class="splash-dots"><i></i><i></i><i></i></div></div>`;
const minSplash = new Promise((r) => setTimeout(r, 1800));
captureReferrer().then(() => claimPendingReferral()).catch(() => {});
Promise.all([loadBank(), minSplash]).then(() => {
  booted = true;
  loadNotices(() => { if (view === 'home' || view === 'exams' || view === 'nikal') render(); refreshNotify(); });
  typing.loadIndex().then(() => { if (view === 'home') render(); });
  loadCa().then(() => { if (view === 'home' || view === 'prac' || view === 'ca') render(); });
  loadPyqIndex().then(() => { if (view === 'home' || view === 'pyq') render(); });
  nikal.loadIndex().then(() => { if (view === 'home' || view === 'nikal') render(); });
  byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
  poolCache.clear();
  // वेब लिंक …/?typing → थेट टायपिंग सराव (संगणकावर; परीक्षा निवड न करता)
  if (!Capacitor.isNativePlatform() && /[?&#]typing\b/.test(location.search + location.hash)) {
    typing.click('ty-home');
  } else go(store.get().exam ? (mandal.hasInvite() ? 'md-hub' : 'home') : 'pick');
  initAds();
  setAdFree(premiumOk);
  // Google Play कडून सदस्यता तपासा (रद्द झाली असल्यास प्रीमियम बंद, घेतली असल्यास जाहिराती बंद)
  refreshSub().then(() => { setAdFree(premiumOk); syncBanner(view); render(); });
  setTimeout(refreshNotify, 2500);
  setTimeout(() => checkForUpdate((...x) => confirmBox(...x)), 6000);
  // ५ दिवसांची सलग मालिका = चांगला अनुभव → रेटिंग विचारण्याची संधी
  if ((store.get().streak?.n || 0) >= 5 && store.get().streak.last === today()) setTimeout(maybeAskReview, 8000);
});
