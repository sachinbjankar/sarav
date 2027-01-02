// डेमो backend: Firebase जोडले नसताना (वेब पूर्वावलोकन) सर्व काही याच ब्राउझरमध्ये चालते.
// रँकिंगमधील इतर नावे काल्पनिक नमुना आहेत; खऱ्या अ‍ॅपमध्ये ती दिसत नाहीत.
import { scoreField, weekIndex } from './backend-common.js';
import { codeFor, REF_DAYS, REF_MAX } from './referral.js';

const K = 'sarav.mock';
const load = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (_) { return {}; } };
const db = load();
db.users ||= {};      // email → { uid, name, password }
db.players ||= {};    // uid → player
db.progress ||= {};
db.session ||= null;
db.nikal ||= {};
db.reels ||= null;    // डेमो रील्स (नमुना) — पहिल्यांदा भरल्या जातात
db.refs ||= {};       // refereeUid → { by, at, dev }  (आमंत्रण दावे)      // examId → { id → score } (फक्त या फोनवर)
const save = () => { try { localStorage.setItem(K, JSON.stringify(db)); } catch (_) { /* ignore */ } };

const SAMPLE = [
  ['प्रिया पाटील', 'पुणे'], ['अमोल जाधव', 'सातारा'], ['स्नेहा कुलकर्णी', 'नाशिक'], ['रोहित पवार', 'सोलापूर'],
  ['पूजा शिंदे', 'कोल्हापूर'], ['गणेश मोरे', 'अहिल्यानगर'], ['अश्विनी देशमुख', 'अमरावती'], ['सागर गायकवाड', 'लातूर'],
  ['मयुरी चव्हाण', 'सांगली'], ['विशाल राठोड', 'यवतमाळ'], ['कोमल भोसले', 'ठाणे'], ['अक्षय वाघ', 'जळगाव'],
  ['प्राजक्ता साळुंखे', 'बीड'], ['तुषार कदम', 'नांदेड'], ['रुपाली माने', 'नागपूर'], ['निलेश ढोले', 'परभणी'],
];
const sample = (exam, period) => SAMPLE.map(([name, dist], i) => {
  const seed = (exam.length * 31 + i * 17 + (period === 'week' ? 7 : 0)) % 13;
  const base = period === 'week' ? 620 - i * 34 : 4200 - i * 230;
  return { uid: `demo${i}`, name, dist, pts: Math.max(10, base + seed * 10), demo: true };
});

let cb = null;
const me = () => (db.session ? { uid: db.session, email: Object.keys(db.users).find((e) => db.users[e].uid === db.session), name: db.players[db.session]?.name || '' } : null);
const fire = () => cb && cb(me());
const fail = (code) => { const e = new Error(code); e.code = code; throw e; };
const wait = () => new Promise((r) => setTimeout(r, 250));

export const backend = {
  kind: 'mock',
  onAuth(fn) { cb = fn; setTimeout(fire, 0); return () => { cb = null; }; },

  async signUp({ name, dist, email, password }) {
    await wait();
    email = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) fail('auth/invalid-email');
    if (!password || password.length < 6) fail('auth/weak-password');
    if (db.users[email]) fail('auth/email-already-in-use');
    const uid = 'u' + Date.now();
    db.users[email] = { uid, password };
    db.players[uid] = { name, dist, tot: 0, tests: 0, lastExam: '' };
    db.session = uid; save(); fire();
    return me();
  },
  async signIn(email, password) {
    await wait();
    const u = db.users[email.trim().toLowerCase()];
    if (!u || u.password !== password) fail('auth/invalid-credential');
    db.session = u.uid; save(); fire();
    return me();
  },
  async resetPassword(email) { await wait(); if (!db.users[email.trim().toLowerCase()]) fail('auth/user-not-found'); },
  async signOut() { db.session = null; save(); fire(); },
  async deleteAccount(password) {
    const email = me().email;
    if (db.users[email].password !== password) fail('auth/wrong-password');
    delete db.players[db.session]; delete db.progress[db.session]; delete db.users[email];
    db.session = null; save(); fire();
  },

  async createPlayer(uid, name, dist) { db.players[uid] = { name, dist, tot: 0, tests: 0, lastExam: '' }; save(); },
  async getPlayer(uid) { return db.players[uid] ? { uid, ...db.players[uid] } : null; },
  async updatePlayer(uid, { name, dist }) { Object.assign(db.players[uid], { name, dist }); save(); fire(); },
  async ensureRefCode(uid) { return codeFor(uid); },
  // मित्राने खाते तयार केल्यावर: आमंत्रण देणाऱ्याला +५ दिवस (खऱ्या अ‍ॅपमध्ये हे सर्व्हरवर — functions/index.js)
  async claimReferral(code, dev) {
    await wait();
    const me = db.session; if (!me) return { ok: false, reason: 'login' };
    const by = Object.keys(db.players).find((u) => codeFor(u) === code);
    if (!by) return { ok: false, reason: 'code' };
    if (by === me) return { ok: false, reason: 'self' };
    if (db.refs[me]) return { ok: false, reason: 'used' };
    if (Object.values(db.refs).some((r) => r.dev === dev)) return { ok: false, reason: 'device' };
    if (Object.values(db.refs).filter((r) => r.by === by).length >= REF_MAX) return { ok: false, reason: 'max' };
    db.refs[me] = { by, at: Date.now(), dev };
    const p = db.players[by];
    p.premUntil = Math.max(Date.now(), p.premUntil || 0) + REF_DAYS * 86400000;
    p.refs = (p.refs || 0) + 1;
    save();
    return { ok: true };
  },
  async loadProgress(uid) { return db.progress[uid] || null; },
  async saveProgress(uid, p) { db.progress[uid] = p; save(); },

  async addScore(uid, exam, pts) {
    const p = db.players[uid];
    const t = scoreField(exam, 'all'); const w = scoreField(exam, 'week', weekIndex());
    p[t] = (p[t] || 0) + pts; p[w] = (p[w] || 0) + pts; p.tot += pts; p.tests += 1; p.lastExam = exam;
    save();
  },

  async prizeSubmit(p) { await wait(); db.prize ||= {}; if (db.prize[p.w]) return { ok: false, reason: 'used' }; db.prize[p.w] = p; save(); return { ok: true }; },
  // डेमो क्रमवारी (तपासणी पानासाठी). ?pzwin=1 → विजेता-पान
  async prizeSeason() {
    const top = SAMPLE.slice(0, 10).map(([n, dist], i) => ({ name: n.split(' ')[0], dist, total: 318.5 - i * 11.25 }));
    const w = /pzwin/.test(location.search) && db.session;
    return { top, n: 146, win: w ? { uid: db.session, name: 'Test', dist: 'पुणे', total: 318.5, at: Date.now() - 864e5 } : null };
  },
  async prizeMine() { return db.session ? { rank: 7, total: 251, n: 4, w: {} } : null; },
  async prizeClaimed() { return !!db.claim; },
  async prizeClaim(_, c) { db.claim = c; save(); },

  // ---- निकालापूर्वी निकाल ----
  // डेमो: खऱ्या विद्यार्थ्यांऐवजी नमुना वितरण (स्पष्टपणे "डेमो" म्हणून दाखवले जाते).
  async nikalSubmit(examId, entryId, score) {
    await wait(); (db.nikal[examId] ||= {})[entryId] = score; save();
  },
  async nikalStats(examId, score, maxScore) {
    await wait();
    // ठरावीक (seeded) सामान्य वितरण: सरासरी ~४२%, फरक ~१४%, १८,६०० नमुना विद्यार्थी
    const N = 18600, mu = 0.42 * maxScore, sd = 0.14 * maxScore;
    const cdf = (x) => 0.5 * (1 + erf((x - mu) / (sd * Math.SQRT2)));
    const above = Math.round(N * (1 - cdf(score)));
    const bins = 20, w = maxScore / bins, hist = [];
    for (let i = 0; i < bins; i++) hist.push(Math.round(N * (cdf((i + 1) * w) - cdf(i * w))));
    return { rank: Math.max(1, above + 1), total: N + 1, hist, demo: true };
  },
  async leaderboard(exam, period) {
    await wait();
    const f = scoreField(exam, period);
    const real = Object.entries(db.players).filter(([, p]) => p[f]).map(([uid, p]) => ({ uid, name: p.name, dist: p.dist, pts: p[f] }));
    const native = !!globalThis.Capacitor?.isNativePlatform?.();
    return [...real, ...(native ? [] : sample(exam, period))].sort((a, b) => b.pts - a.pts).slice(0, 50);
  },
  async rankOf(exam, period, pts) {
    if (!pts) return null;
    const list = await this.leaderboard(exam, period);
    return list.filter((x) => x.pts > pts).length + 1;
  },

  // ---- 🎬 ज्ञान रील्स (डेमो: याच ब्राउझरमध्ये; नमुना रील्स काल्पनिक) ----
  async isAdmin() { return !!db.session; },   // डेमोमध्ये लॉगिन केलेला कोणीही ‘मंजुरी’ पाहू शकतो
  async reelsFeed() { await wait(); return reelsDb().filter((r) => r.status === 'ok').sort((a, b) => b.at - a.at); },
  async reelsMine() { return db.session ? reelsDb().filter((r) => r.uid === db.session).sort((a, b) => b.at - a.at) : []; },
  async reelsQueue() { const all = reelsDb(); return { pending: all.filter((r) => r.status === 'pending'), reported: all.filter((r) => r.status === 'ok' && r.reports > 0) }; },
  async reelAdd({ yt, ig, title, line, subj, name, by, live }) {
    await wait(); if (!db.session) fail('auth-required');
    reelsDb().push({ id: 'r' + Date.now().toString(36), uid: db.session, name, yt: yt || '', ig: ig || '', by: by || '', title, line, subj, status: live ? 'ok' : 'pending', likes: 0, reports: 0, at: Date.now() }); save();
  },
  async reelLike(id, on) { const r = reelsDb().find((x) => x.id === id); if (r) { r.likes = Math.max(0, r.likes + (on ? 1 : -1)); save(); } },
  async reelReport(id) { const r = reelsDb().find((x) => x.id === id); if (r) { r.reports += 1; save(); } },
  async reelSet(id, status) { const r = reelsDb().find((x) => x.id === id); if (r) { if (status === 'clear') r.reports = 0; else r.status = status; save(); } },
  async reelDelete(id) { db.reels = reelsDb().filter((x) => x.id !== id); save(); },

  // ---- 🎓 गुलाल अकॅडमी (डेमो) ----
  async academyList() { return db.academy || {}; },
  async academySave(id, item) { (db.academy ||= {})[id] = item; save(); },
  async academyDelete(id) { delete (db.academy || {})[id]; save(); },
  async idToken() { return db.session ? `demo-${db.session}` : ''; },

  // ---- 👥 मित्र मंडळ (डेमो: याच ब्राउझरमध्ये; ‘डेमो’ मित्र काल्पनिक, खऱ्या ॲपमध्ये दिसत नाहीत) ----
  async mandalCreate({ name, crest, exam, myName }) {
    await wait(); if (!db.session) fail('auth-required');
    const code = Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
    const demo = DEMO_FRIENDS.slice(0, 5);
    mdb()[code] = { code, name, crest, exam, owner: db.session, members: [db.session, ...demo.map((d) => d[0])], names: { [db.session]: myName, ...Object.fromEntries(demo) }, at: Date.now(), ch: {}, res: {}, demo: true };
    save(); return code;
  },
  async mandalGet(code) { await wait(); const m = mdb()[code]; return m ? pub(m) : null; },
  async mandalJoin(code, myName) {
    await wait(); if (!db.session) fail('auth-required');
    if (code === 'GULAL7' && !mdb()[code]) seedSample();
    const m = mdb()[code]; if (!m) fail('not-found');
    if (!m.members.includes(db.session)) { if (m.members.length >= 20) fail('full'); m.members.push(db.session); m.names[db.session] = myName; save(); }
    return pub(m);
  },
  async mandalLeave(code) { const m = mdb()[code]; if (m) { m.members = m.members.filter((u) => u !== db.session); delete m.names[db.session]; save(); } },
  async mandalRemove(code, uid) { const m = mdb()[code]; if (m) { m.members = m.members.filter((u) => u !== uid); delete m.names[uid]; save(); } },
  async mandalRename(code, name, crest) { const m = mdb()[code]; if (m) { Object.assign(m, { name, crest }); save(); } },
  async mandalDelete(code) { delete mdb()[code]; save(); },
  async mandalMine() { return Object.values(mdb()).filter((m) => m.members.includes(db.session)).map(pub); },
  async mandalChallenges(code, since) { await wait(); const m = mdb()[code]; return m ? Object.values(m.ch).filter((c) => c.at >= since).sort((a, b) => b.at - a.at) : []; },
  async mandalEnsure(code, id, make) {
    const m = mdb()[code]; if (!m) return null;
    if (!m.ch[id]) { const c = make(); m.ch[id] = { id, ...c, at: c.day ? dayMs(c.day) + 7 * 3600000 : Date.now() }; demoResults(m, m.ch[id]); save(); }
    return m.ch[id];
  },
  async mandalAddChallenge(code, ch) {
    await wait(); const m = mdb()[code]; const id = 'c' + Date.now().toString(36);
    m.ch[id] = { id, ...ch, at: Date.now() }; demoResults(m, m.ch[id], 2); save(); return m.ch[id];
  },
  async mandalResults(code, since) { const m = mdb()[code]; return m ? Object.values(m.res).filter((r) => r.at >= since) : []; },
  async mandalSubmit(code, res) {
    await wait(); const m = mdb()[code]; const k = `${res.ch}_${db.session}`;
    if (m.res[k]) fail('permission-denied');
    m.res[k] = { id: k, ...res, uid: db.session, at: Date.now() }; save();
  },
};

const DEMO_FRIENDS = [['dm1', 'प्रिया पाटील'], ['dm2', 'अमोल जाधव'], ['dm3', 'स्नेहा कुलकर्णी'], ['dm4', 'रोहित पवार'], ['dm5', 'पूजा शिंदे'], ['dm6', 'गणेश मोरे'], ['dm7', 'अश्विनी देशमुख']];
const SKILL = { dm1: 0.82, dm2: 0.64, dm3: 0.74, dm4: 0.55, dm5: 0.69, dm6: 0.6, dm7: 0.77 };
const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const mdb = () => (db.mandals ||= {});
const pub = (m) => { const { ch, res, ...x } = m; return { ...x, members: [...m.members], names: { ...m.names } }; };
const dayMs = (iso) => { const [y, mo, d] = iso.split('-').map(Number); return new Date(y, mo - 1, d).getTime(); };
function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }
// डेमो मित्रांचे गुण: प्रत्येकाची ठरावीक ‘ताकद’ + विषयानुसार फरक
function demoResults(m, c, skip = 1) {
  const r = hash(c.id + m.code);
  const subs = c.subs?.length ? c.subs : ['samanya'];
  m.members.filter((u) => SKILL[u]).forEach((u, i) => {
    if (i < skip && r() < 0.6 && c.day === localDay()) return; // काहींनी आज अजून दिले नाही
    const subj = {}; let score = 0;
    const per = Math.max(1, Math.round(c.n / subs.length));
    subs.forEach((sd, k) => {
      const n = k === subs.length - 1 ? Math.max(0, c.n - per * k) : per;
      const bias = ((sd.charCodeAt(0) + u.charCodeAt(2) * 7) % 5 - 2) * 0.07;
      let ok = 0; for (let q = 0; q < n; q++) if (r() < SKILL[u] + bias) ok++;
      subj[sd] = [n, ok]; score += ok;
    });
    const k = `${c.id}_${u}`;
    m.res[k] = { id: k, uid: u, name: m.names[u], ch: c.id, score, total: c.n, secs: Math.round(c.mins * 60 * (0.45 + r() * 0.45)), subj, day: c.day || '', at: c.at + 3600000 * (1 + i), demo: true };
  });
}
function seedSample() {
  mdb().GULAL7 = { code: 'GULAL7', name: 'MPSC योद्धे', crest: 2, exam: 'grc', owner: 'dm1', members: DEMO_FRIENDS.map((d) => d[0]), names: Object.fromEntries(DEMO_FRIENDS), at: Date.now() - 20 * 86400000, ch: {}, res: {}, demo: true };
}
function reelsDb() {
  if (!db.reels) {
    const now = Date.now(), h = 3600000;
    db.reels = [
      ['मराठा साम्राज्य: ५ महत्त्वाच्या लढाया', 'गट-ब पूर्वसाठी एका मिनिटात', 'itihas', '@raj.mpsc', 1240],
      ['कलम ३७० ते ३७२ — ३० सेकंदात', 'राज्यघटनेचे महत्त्वाचे कलम', 'rajyaghatana', '@police.vijay', 860],
      ['महाराष्ट्रातील नद्या — लक्षात ठेवण्याची ट्रिक', 'उगम ते संगम एका ट्रिकमध्ये', 'bhugol', '@talathi.tai', 530],
      ['सरळव्याज-चक्रवाढ व्याज शॉर्टकट', 'गणिताचे २ सूत्र, १० सेकंद', 'ganit', '@ganit.guru', 410],
      ['नोव्हेंबर २०२६ — टॉप ५ चालू घडामोडी', 'या महिन्याचे महत्त्वाचे विषय', 'chalu', '@ca.daily', 300],
    ].map(([title, line, subj, name, likes], i) => ({ id: `demo${i}`, uid: `demo${i}`, name, yt: '', title, line, subj, status: 'ok', likes, reports: 0, at: now - (i + 1) * 5 * h, demo: true }));
    save();
  }
  return db.reels;
}
