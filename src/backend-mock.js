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
};

function erf(x) { // Abramowitz–Stegun
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y;
}
