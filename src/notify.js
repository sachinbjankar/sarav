// ---------- 🔔 सूचना (अ‍ॅप बंद असतानाही) ----------
// फोनवरच वेळापत्रक (Local Notifications) — सर्व्हर लागत नाही.
//  • रोजची आठवण: आजची प्रश्नमंजुषा बाकी असेल तरच (पुढील ७ दिवसांचे वेळापत्रक; आज पूर्ण झाल्यास आजची रद्द)
//  • परीक्षा आठवण: ३० दिवस / ७ दिवस / उद्या / आज + ‘निकालापूर्वी निकाल’ सुरू
//  • रविवार पेपर: मागील प्रश्नपत्रिका सोडवण्याची आठवण
//  • ३ दिवस अ‍ॅप उघडले नाही तर एक आठवण
//  • तात्काळ सूचना (push): नवीन पेपर, परीक्षेची तारीख, निकाल — Firebase Cloud Messaging (topics; पाठवणे: .github/workflows/notify.yml)
import { Capacitor } from '@capacitor/core';
import { ic } from './icons.js';

const KEY = 'sarav.notify';
const DEF = { on: true, daily: true, time: '19:00', exam: true, sunday: true, comeback: true, news: true, asked: false };
const ID = { daily: 100, exam: 200, sunday: 300, comeback: 400, test: 999 };
const D = '०१२३४५६७८९';
const mr = (n) => String(n).replace(/\d/g, (d) => D[d]);

export const notifySettings = () => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (_) { return { ...DEF }; } };
const saveSettings = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (_) { /* ignore */ } };
export const isNative = () => Capacitor.isNativePlatform();

let LN = null;
// LN थेट return करू नका: plugin proxy ला `await` केल्यास Android वर कायम अडकते (.then).
async function plugin() {
  if (!isNative()) return false;
  if (!LN) LN = (await import('@capacitor/local-notifications')).LocalNotifications;
  return true;
}

export async function permissionState() {
  if (!(await plugin())) return 'web'; const p = LN;
  try { return (await p.checkPermissions()).display; } catch (_) { return 'denied'; }
}
export async function askPermission() {
  if (!(await plugin())) return 'web'; const p = LN;
  try { return (await p.requestPermissions()).display; } catch (_) { return 'denied'; }
}

const at = (dayOffset, hhmm) => { const [h, m] = hhmm.split(':').map(Number); const d = new Date(); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return d; };
const DAILY_TEXT = [
  ['⚡ आजची प्रश्नमंजुषा बाकी आहे!', '१० प्रश्न • फक्त ५ मिनिटे — आजचा सराव पूर्ण करा 💪'],
  ['🔥 सलग सराव टिकवा!', 'आजची प्रश्नमंजुषा अजून सोडवली नाही — चला, ५ मिनिटे!'],
  ['📚 रोज थोडा सराव, मोठा फरक', 'आजचे १० प्रश्न तुमची वाट पाहत आहेत'],
  ['🏆 आजच्या रँकिंगमध्ये नाव येऊ द्या', 'आजची प्रश्नमंजुषा सोडवा — रँकिंगचे गुण मिळवा'],
  ['🦉 घुबड वाट पाहतोय!', 'आजचा सराव बाकी आहे — एक छोटी चाचणी सोडवूया?'],
];

/**
 * सर्व सूचना पुन्हा ठरवा (अ‍ॅप उघडताना, चाचणी पूर्ण झाल्यावर, सेटिंग बदलल्यावर).
 * ctx: { doneToday, streak, exam: {title, date(ISO), nikalDate(ISO)|null} | null, examName }
 */
export async function reschedule(ctx) {
  if (!(await plugin())) return; const p = LN;
  const s = notifySettings();
  try {
    const pending = await p.getPending();
    const mine = pending.notifications.filter((n) => n.id >= 100 && n.id < 999).map((n) => ({ id: n.id }));
    if (mine.length) await p.cancel({ notifications: mine });
  } catch (_) { /* ignore */ }
  if (!s.on || (await permissionState()) !== 'granted') return;

  const list = [];
  const now = Date.now();
  if (s.daily) {
    for (let i = 0; i < 7; i++) {
      if (i === 0 && ctx.doneToday) continue;
      const when = at(i, s.time); if (when.getTime() <= now + 60000) continue;
      const [title, body] = DAILY_TEXT[(when.getDate() + i) % DAILY_TEXT.length];
      list.push({ id: ID.daily + i, title, body: ctx.streak > 1 && i === 0 ? `सलग ${mr(ctx.streak)} दिवसांचा सराव — आज खंड पडू देऊ नका! 🔥` : body, schedule: { at: when, allowWhileIdle: true }, extra: { go: 'daily' } });
    }
  }
  if (s.exam && ctx.exam?.date) {
    const ex = new Date(ctx.exam.date + 'T00:00:00');
    const steps = [[30, '📅 परीक्षेला ३० दिवस', 'रोज १ मागील पेपर + कमकुवत विषय — तयारी आत्तापासून!'], [7, '⏳ परीक्षेला फक्त ७ दिवस!', 'आता पूर्ण पेपर खऱ्या वेळेत सोडवा — परीक्षा मोड'], [1, '✏️ उद्या परीक्षा!', 'प्रवेशपत्र, ओळखपत्र, काळा पेन तयार ठेवा. शुभेच्छा! 🍀'], [0, '🍀 आज परीक्षा — सर्वोत्तम शुभेच्छा!', 'परीक्षेनंतर ‘निकालापूर्वी निकाल’ मध्ये उत्तरे भरा व रँक पाहा']];
    steps.forEach(([d, title, body], k) => {
      const when = new Date(ex); when.setDate(when.getDate() - d); when.setHours(d === 0 ? 7 : 8, 0, 0, 0);
      if (when.getTime() > now + 60000) list.push({ id: ID.exam + k, title, body: `${ctx.exam.title} — ${body}`, schedule: { at: when, allowWhileIdle: true }, extra: { go: d === 0 ? 'nikal' : 'exams' } });
    });
    if (ctx.exam.nikalDate) {
      const when = new Date(ctx.exam.nikalDate + 'T09:00:00');
      if (when.getTime() > now + 60000) list.push({ id: ID.exam + 9, title: '🏆 निकालापूर्वी निकाल सुरू!', body: `${ctx.exam.title} — तुमची उत्तरे भरा, अंदाजित गुण व रँक लगेच पाहा`, schedule: { at: when, allowWhileIdle: true }, extra: { go: 'nikal' } });
    }
  }
  if (s.sunday) {
    for (let i = 1; i <= 14; i++) {
      const when = at(i, '10:00');
      if (when.getDay() === 0) list.push({ id: ID.sunday + i, title: '📜 रविवार पेपर डे!', body: 'आज एक मागील प्रश्नपत्रिका खऱ्या वेळेत सोडवा — परीक्षेचा खरा सराव', schedule: { at: when, allowWhileIdle: true }, extra: { go: 'pyq' } });
    }
  }
  if (s.comeback) {
    list.push({ id: ID.comeback, title: '🎨 तुमचा सराव वाट पाहतोय', body: `३ दिवस झाले! ${ctx.examName || 'परीक्षेच्या'} तयारीसाठी आज फक्त १० प्रश्न सोडवूया?`, schedule: { at: at(3, '18:30'), allowWhileIdle: true }, extra: { go: 'home' } });
  }
  if (list.length) { try { await p.schedule({ notifications: list }); } catch (_) { /* ignore */ } }
}

// करिअर मार्ग: जतन केलेल्या परीक्षेचे अर्ज सुरू होण्याची एक आठवण (id ≥ 1000, म्हणून reschedule काढत नाही)
export async function remind(id, title, body, when) {
  if (!(await plugin())) return false; const p = LN;
  if (when.getTime() < Date.now() + 60000) return false;
  try {
    if ((await permissionState()) !== 'granted' && (await askPermission()) !== 'granted') return false;
    await p.schedule({ notifications: [{ id, title, body, schedule: { at: when, allowWhileIdle: true }, extra: { go: 'career' } }] });
    return true;
  } catch (_) { return false; }
}
export async function unremind(id) {
  if (!(await plugin())) return; const p = LN;
  try { await p.cancel({ notifications: [{ id }] }); } catch (_) { /* ignore */ }
}

export async function testNotification() {
  if (!(await plugin())) return false; const p = LN;
  if ((await permissionState()) !== 'granted' && (await askPermission()) !== 'granted') return false;
  await p.schedule({ notifications: [{ id: ID.test, title: '🔔 गुलाल — चाचणी सूचना', body: 'सूचना व्यवस्थित काम करत आहेत! रोज सराव करत राहा 💪', schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, extra: { go: 'home' } }] });
  return true;
}

// ---------- तात्काळ सूचना (push) ----------
// फोन दोन गटांत (topic) नोंदवला जातो: all + निवडलेली परीक्षा (ex_grc). सेटिंग बंद केल्यास नोंद काढली जाते.
const TOPICS = 'sarav.topics';
let FM = null;
let fmBusy = false;
async function push() {
  if (!isNative()) return false;
  try { if (!FM) FM = (await import('@capacitor-firebase/messaging')).FirebaseMessaging; return true; } catch (_) { return false; }
}
export async function syncTopics(examId) {
  if (fmBusy || !(await push())) return; const m = FM;
  const s = notifySettings();
  const want = s.on && s.news && (await permissionState()) === 'granted' ? ['all', ...(examId ? [`ex_${examId}`] : [])] : [];
  let have = [];
  try { have = JSON.parse(localStorage.getItem(TOPICS) || '[]'); } catch (_) { /* ignore */ }
  if (want.join() === have.join()) return;
  fmBusy = true;
  try {
    for (const topic of have.filter((t) => !want.includes(t))) { await m.unsubscribeFromTopic({ topic }); have = have.filter((t) => t !== topic); }
    for (const topic of want.filter((t) => !have.includes(t))) { await m.subscribeToTopic({ topic }); have = [...have, topic]; }
  } catch (_) { /* इंटरनेट नाही — पुढच्या वेळी */ }
  try { localStorage.setItem(TOPICS, JSON.stringify(want.every((t) => have.includes(t)) && have.length === want.length ? want : have)); } catch (_) { /* ignore */ }
  fmBusy = false;
}
async function pushListeners(handler) {
  if (!(await push())) return; const m = FM; const p = LN;
  try {
    await p?.createChannel?.({ id: 'news', name: 'नवीन पेपर व परीक्षा बातम्या', importance: 4, visibility: 1 });
    m.addListener('notificationActionPerformed', (e) => handler(e.notification?.data?.go || 'home'));
    // ॲप उघडे असताना आलेली सूचनाही दिसावी
    m.addListener('notificationReceived', (e) => {
      const n = e.notification || {};
      if (n.title) p?.schedule({ notifications: [{ id: 500 + (Date.now() % 400), title: n.title, body: n.body || '', channelId: 'news', extra: { go: n.data?.go || 'home' } }] }).catch(() => {});
    });
  } catch (_) { /* ignore */ }
}

// सूचनेवर टॅप → योग्य पानावर
export async function onTap(handler) {
  if (!(await plugin())) return; const p = LN;
  p.addListener('localNotificationActionPerformed', (e) => handler(e.notification?.extra?.go || 'home'));
  pushListeners(handler);
}

export function updateSetting(k, v) { const s = notifySettings(); s[k] = v; saveSettings(s); return s; }
export function markAsked() { updateSetting('asked', true); }

// ‘मी’ विभागातील सेटिंग्ज कार्ड
export function notifyCard(perm) {
  const s = notifySettings();
  const row = (k, icon, t, sub) => `<label class="nt-row"><span class="nt-ic">${ic(icon)}</span><span class="grow"><b>${t}</b><small>${sub}</small></span>
    <input type="checkbox" class="nt-sw" data-nt="${k}" ${s[k] ? 'checked' : ''} ${s.on ? '' : 'disabled'}><i class="nt-tg"></i></label>`;
  const times = [['07:00', 'सकाळी ७'], ['13:00', 'दुपारी १'], ['19:00', 'संध्या. ७'], ['21:00', 'रात्री ९']];
  const warn = perm === 'web' ? '<p class="nt-note">सूचना फक्त Android अ‍ॅपमध्ये येतात (या पूर्वावलोकनात नाही).</p>'
    : perm !== 'granted' ? '<button class="btn primary wide" data-act="nt-allow">सूचनांना परवानगी द्या</button><p class="nt-note">परवानगी दिल्याशिवाय फोनवर सूचना येणार नाहीत.</p>' : '';
  const status = !s.on ? 'बंद' : perm === 'granted' || perm === 'web' ? 'चालू' : 'परवानगी बाकी';
  return `
  <details class="nt-wrap" ${ntOpen ? 'open' : ''}>
  <summary class="nt-sum"><span>${ic('bell', 'il')} सूचना</span><small class="nt-st ${s.on ? 'on' : ''}">${status}</small><i class="nt-chev">›</i></summary>
  <section class="nt-card">
    <label class="nt-row nt-main"><span class="nt-ic">${ic('bell')}</span><span class="grow"><b>सर्व सूचना</b><small>अ‍ॅप बंद असतानाही आठवण</small></span>
      <input type="checkbox" class="nt-sw" data-nt="on" ${s.on ? 'checked' : ''}><i class="nt-tg"></i></label>
    ${warn}
    ${row('news', 'scroll', 'नवीन पेपर व परीक्षा बातम्या', 'नवीन पेपर, तारीख बदल, निकाल — लगेच')}
    ${row('daily', 'zap', 'आजची प्रश्नमंजुषा आठवण', 'चाचणी बाकी असेल तरच')}
    <div class="nt-times ${s.on && s.daily ? '' : 'off'}">${times.map(([v, l]) => `<button class="${s.time === v ? 'on' : ''}" data-act="nt-time" data-v="${v}">${l}</button>`).join('')}</div>
    ${row('exam', 'cal', 'परीक्षा आठवण', '३० दिवस, ७ दिवस, उद्या, आज + निकाल सुरू')}
    ${row('sunday', 'scroll', 'रविवार पेपर', 'मागील प्रश्नपत्रिका सोडवण्याची आठवण')}
    ${row('comeback', 'redo', 'सराव चुकला तर', '३ दिवस अ‍ॅप उघडले नाही तर एक आठवण')}
    ${perm === 'granted' ? '<button class="btn link wide" data-act="nt-test">चाचणी सूचना पाठवा (५ सेकंदांत)</button>' : ''}
  </section>
  </details>`;
}

// सूचना विभाग उघडा/बंद — पुन्हा रेंडर झाल्यावरही तसाच राहावा
let ntOpen = false;
if (typeof document !== 'undefined') {
  document.addEventListener('toggle', (e) => { if (e.target.classList?.contains('nt-wrap')) ntOpen = e.target.open; }, true);
}
