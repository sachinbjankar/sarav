// खरा backend: Firebase Auth (ईमेल + पासवर्ड) आणि Cloud Firestore (मोफत Spark प्लॅन पुरेसा).
// माहितीची रचना (नियम: firestore.rules):
//   players/{uid}  सार्वजनिक: { name, dist, tot, tests, last, lastExam, t_<exam>, w<week>_<exam> }  ← रँकिंगसाठी
//   nikal/{exam}/entries/{uid}  { score, at }                                             ← निकालापूर्वी निकाल
//   users/{uid}    खासगी:     { progress: {...}, updatedAt }                                       ← फक्त त्या व्यक्तीला दिसते
//   reels/{id}     ज्ञान रील्स: { uid, name, yt | ig, by?, title, line, subj, status: pending|ok|no, likes, reports, at }
//     reels/{id}/likes/{uid}, reels/{id}/reports/{uid}   ← प्रत्येकी एकदाच
//   admins/{uid}   (Firebase console मधून हाताने) — रील्स मंजूर करणारे
//   academy/list  🎓 { items: { id: { sub, no, t, dur, ch, free, pub, v, n, vs, ns, size } } }   ← फक्त admin लिहितो
//   mandals/{code} 👥 मित्र मंडळ: { name, crest, exam, owner, members: [uid], names: { uid: नाव }, at }
//     mandals/{code}/challenges/{id}  { by, byName, kind, title, sid, pyq, ids: [प्रश्न id], n, mins, day, at }
//     mandals/{code}/results/{id_uid}  { uid, name, ch, score, total, secs, subj: { विषय: [प्रश्न, बरोबर] }, day, at }  ← एकदाच
import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, sendPasswordResetEmail, updateProfile, EmailAuthProvider, reauthenticateWithCredential, deleteUser,
} from 'firebase/auth';
import {
  getFirestore, doc, collection, getDoc, setDoc, updateDoc, deleteDoc, query, where, orderBy, limit, getDocs,
  getCountFromServer, increment, serverTimestamp, writeBatch, addDoc, arrayUnion, arrayRemove, deleteField,
} from 'firebase/firestore';
import { firebaseConfig } from './config.js';
import { codeFor } from './referral.js';
import { scoreField, weekIndex } from './backend-common.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const toUser = (u) => (u ? { uid: u.uid, email: u.email, name: u.displayName || '' } : null);

export const backend = {
  kind: 'firebase',

  onAuth: (cb) => onAuthStateChanged(auth, (u) => cb(toUser(u))),

  async signUp({ name, dist, email, password }) {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name });
    await backend.createPlayer(cred.user.uid, name, dist);
    return toUser(cred.user);
  },

  createPlayer: (uid, name, dist) => setDoc(doc(db, 'players', uid), {
    name, dist, tot: 0, tests: 0, last: serverTimestamp(), lastExam: '',
  }),

  signIn: async (email, password) => toUser((await signInWithEmailAndPassword(auth, email.trim(), password)).user),
  resetPassword: (email) => sendPasswordResetEmail(auth, email.trim()),
  signOut: () => signOut(auth),

  async deleteAccount(password) {
    const u = auth.currentUser;
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, password));
    await deleteDoc(doc(db, 'players', u.uid));
    await deleteDoc(doc(db, 'users', u.uid));
    try { await deleteDoc(doc(db, 'refclaims', u.uid)); } catch (_) { /* नसेल */ }
    try { await deleteDoc(doc(db, 'refcodes', codeFor(u.uid))); } catch (_) { /* नसेल */ }
    try { const mine = await getDocs(query(collection(db, 'reels'), where('uid', '==', u.uid))); await Promise.all(mine.docs.map((d) => deleteDoc(d.ref))); } catch (_) { /* नसेल */ }
    // 👥 मित्र मंडळ: स्वतःचे निकाल व आव्हाने पुसा; अध्यक्ष असल्यास मंडळ हटवा, नाहीतर सोडा
    try {
      for (const m of await backend.mandalMine()) {
        const sub = (k, f) => getDocs(query(collection(db, 'mandals', m.code, k), where(f, '==', u.uid)));
        for (const s of [await sub('results', 'uid'), await sub('challenges', 'by')]) await Promise.all(s.docs.map((d) => deleteDoc(d.ref).catch(() => {})));
        await (m.owner === u.uid ? backend.mandalDelete(m.code) : backend.mandalLeave(m.code)).catch(() => {});
      }
    } catch (_) { /* नसेल */ }
    await deleteUser(u);
  },

  async getPlayer(uid) {
    const s = await getDoc(doc(db, 'players', uid));
    if (!s.exists()) return null;
    const d = s.data();
    return { uid, ...d, premUntil: d.premUntil?.toMillis ? d.premUntil.toMillis() : d.premUntil || 0 };
  },

  // आमंत्रण कोड → uid नोंद (एकदाच तयार; नियम: firestore.rules → refcodes)
  async ensureRefCode(uid) {
    const code = codeFor(uid);
    const r = doc(db, 'refcodes', code);
    if (!(await getDoc(r)).exists()) await setDoc(r, { uid });
    return code;
  },
  // मित्राने खाते तयार केल्यावर दावा नोंदवा — तपासणी व +५ दिवस scripts/referrals.py देतो (GitHub Action, दर अर्ध्या तासाने)
  async claimReferral(code, dev) {
    const uid = auth.currentUser?.uid; if (!uid) return { ok: false, reason: 'login' };
    try { await setDoc(doc(db, 'refclaims', uid), { code: String(code).toUpperCase(), dev: String(dev || '').slice(0, 64), at: serverTimestamp() }); return { ok: true }; }
    catch (e) { return { ok: false, reason: e.code || 'error' }; }
  },

  async updatePlayer(uid, { name, dist }) {
    await updateDoc(doc(db, 'players', uid), { name, dist });
    if (auth.currentUser) await updateProfile(auth.currentUser, { displayName: name });
  },

  async loadProgress(uid) {
    const s = await getDoc(doc(db, 'users', uid));
    return s.exists() ? s.data().progress || null : null;
  },

  saveProgress: (uid, progress) => setDoc(doc(db, 'users', uid), { progress, updatedAt: serverTimestamp() }),

  // एका चाचणीचे गुण (कमाल १००) रँकिंगमध्ये जोडा
  addScore(uid, exam, pts) {
    const wk = weekIndex();
    return updateDoc(doc(db, 'players', uid), {
      [scoreField(exam, 'all')]: increment(pts),
      [scoreField(exam, 'week', wk)]: increment(pts),
      tot: increment(pts),
      tests: increment(1),
      last: serverTimestamp(),
      lastExam: exam,
    });
  },

  async leaderboard(exam, period) {
    const f = scoreField(exam, period);
    const snap = await getDocs(query(collection(db, 'players'), orderBy(f, 'desc'), limit(50)));
    return snap.docs.map((d) => ({ uid: d.id, name: d.data().name, dist: d.data().dist, pts: d.data()[f] || 0 }));
  },

  // ---- 🎁 साप्ताहिक बक्षीस: आठवड्याला एका खात्याची व एका फोनची एकच नोंद (बदलता येत नाही) ----
  async prizeSubmit(p) {
    const u = auth.currentUser; if (!u) return { ok: false, reason: 'err' };
    const w = doc(db, 'weekly', `w${p.w}`); const dev = String(p.dev || '').slice(0, 64) || u.uid;
    if ((await getDoc(doc(w, 'entries', u.uid))).exists()) return { ok: false, reason: 'used' };
    if ((await getDoc(doc(w, 'devs', dev))).exists()) return { ok: false, reason: 'device' };
    const b = writeBatch(db);
    b.set(doc(w, 'entries', u.uid), { name: p.name.slice(0, 30), dist: p.dist.slice(0, 30), exam: p.exam, net: p.net, total: p.total, secs: p.secs, ids: p.ids, ans: p.ans, dev, at: serverTimestamp() });
    b.set(doc(w, 'devs', dev), { uid: u.uid });
    await b.commit();
    return { ok: true };
  },
  // स्पर्धेची क्रमवारी, विजेता, स्वतःचे गुण व (फक्त विजेत्यासाठी) पत्ता
  async prizeSeason(sid) {
    const s = await getDoc(doc(db, 'season', sid)); if (!s.exists()) return null;
    const x = s.data(); const win = x.win ? { ...x.win, at: x.winAt?.toMillis?.() || 0 } : null;
    return { top: x.top || [], n: x.n || 0, win };
  },
  async prizeMine(sid) {
    const u = auth.currentUser; if (!u) return null;
    const s = await getDoc(doc(db, 'season', sid, 'scores', u.uid));
    return s.exists() ? s.data() : null;
  },
  async prizeClaimed(sid) {
    const u = auth.currentUser; if (!u) return false;
    return (await getDoc(doc(db, 'season', sid, 'claim', u.uid))).exists();
  },
  async prizeClaim(sid, c) {
    const u = auth.currentUser; if (!u) throw Object.assign(new Error('auth-required'), { code: 'auth-required' });
    await setDoc(doc(db, 'season', sid, 'claim', u.uid), { ...c, at: serverTimestamp() });
  },

  // ---- निकालापूर्वी निकाल: एका परीक्षेसाठी प्रति वापरकर्ता एक नोंद ----
  async nikalSubmit(examId, _entryId, score) {
    const u = auth.currentUser; if (!u) throw Object.assign(new Error('auth-required'), { code: 'auth-required' });
    await setDoc(doc(db, 'nikal', examId, 'entries', u.uid), { score, at: serverTimestamp() });
  },
  async nikalStats(examId, score, maxScore) {
    const col = collection(db, 'nikal', examId, 'entries');
    const [above, total] = await Promise.all([
      getCountFromServer(query(col, where('score', '>', score))),
      getCountFromServer(col),
    ]);
    const bins = 20, w = maxScore / bins;
    const hist = await Promise.all(Array.from({ length: bins }, (_, i) =>
      getCountFromServer(query(col, where('score', '>=', i * w), where('score', '<', i === bins - 1 ? maxScore + 1 : (i + 1) * w))).then((c) => c.data().count)));
    return { rank: above.data().count + 1, total: total.data().count, hist, demo: false };
  },
  async rankOf(exam, period, pts) {
    if (!pts) return null;
    const f = scoreField(exam, period);
    const c = await getCountFromServer(query(collection(db, 'players'), where(f, '>', pts)));
    return c.data().count + 1;
  },

  // ---- 🎬 ज्ञान रील्स (फक्त YouTube Shorts दुवे; व्हिडिओ आपल्याकडे साठवले जात नाहीत) ----
  async isAdmin() {
    const u = auth.currentUser; if (!u) return false;
    try { return (await getDoc(doc(db, 'admins', u.uid))).exists(); } catch (_) { return false; }
  },
  async reelsFeed() {
    // नवीन आधी, फक्त ४० (reads वाचवण्यासाठी). (status, at) index नसेल तर जुन्या पद्धतीने — index तयार केल्यावर आपोआप नवीन पद्धत
    let snap;
    try { snap = await getDocs(query(collection(db, 'reels'), where('status', '==', 'ok'), orderBy('at', 'desc'), limit(40))); }
    catch (e) { if (e?.code !== 'failed-precondition') throw e; console.warn('reels index हवा:', e.message); snap = await getDocs(query(collection(db, 'reels'), where('status', '==', 'ok'), limit(60))); }
    return snap.docs.map(reelOf).sort((a, b) => b.at - a.at);
  },
  async reelsMine() {
    const u = auth.currentUser; if (!u) return [];
    const snap = await getDocs(query(collection(db, 'reels'), where('uid', '==', u.uid), limit(50)));
    return snap.docs.map(reelOf).sort((a, b) => b.at - a.at);
  },
  async reelsQueue() {
    const [p, r] = await Promise.all([
      getDocs(query(collection(db, 'reels'), where('status', '==', 'pending'), limit(100))),
      getDocs(query(collection(db, 'reels'), where('reports', '>', 0), limit(100))),
    ]);
    return { pending: p.docs.map(reelOf).sort((a, b) => a.at - b.at), reported: r.docs.map(reelOf).filter((x) => x.status === 'ok').sort((a, b) => b.reports - a.reports) };
  },
  async reelAdd({ yt, ig, title, line, subj, name, by, live }) {
    const u = auth.currentUser; if (!u) throw Object.assign(new Error('auth-required'), { code: 'auth-required' });
    const d = { uid: u.uid, name, title, line, subj, status: live ? 'ok' : 'pending', likes: 0, reports: 0, at: serverTimestamp() };
    if (yt) d.yt = yt; else d.ig = ig;
    if (by) d.by = by;
    await addDoc(collection(db, 'reels'), d);
  },
  async reelLike(id, on) {
    const u = auth.currentUser; if (!u) throw Object.assign(new Error('auth-required'), { code: 'auth-required' });
    const b = writeBatch(db);
    const l = doc(db, 'reels', id, 'likes', u.uid);
    if (on) b.set(l, { at: serverTimestamp() }); else b.delete(l);
    b.update(doc(db, 'reels', id), { likes: increment(on ? 1 : -1) });
    await b.commit();
  },
  async reelReport(id, why) {
    const u = auth.currentUser; if (!u) throw Object.assign(new Error('auth-required'), { code: 'auth-required' });
    const r = doc(db, 'reels', id, 'reports', u.uid);
    if ((await getDoc(r)).exists()) return;
    const b = writeBatch(db);
    b.set(r, { why, at: serverTimestamp() });
    b.update(doc(db, 'reels', id), { reports: increment(1) });
    await b.commit();
  },
  async reelSet(id, status) { await updateDoc(doc(db, 'reels', id), status === 'clear' ? { reports: 0 } : { status }); },
  async reelDelete(id) { await deleteDoc(doc(db, 'reels', id)); },

  // ---- 🎓 गुलाल अकॅडमी ----
  async academyList() { return (await getDoc(doc(db, 'academy', 'list'))).data()?.items || {}; },
  async academySave(id, item) { await setDoc(doc(db, 'academy', 'list'), { items: { [id]: item } }, { merge: true }); },
  async academyDelete(id) { await updateDoc(doc(db, 'academy', 'list'), { [`items.${id}`]: deleteField() }); },
  async idToken() { return auth.currentUser ? auth.currentUser.getIdToken() : ''; },

  // ---- 👥 मित्र मंडळ (नियम: firestore.rules → mandals) ----
  async mandalCreate({ name, crest, exam, myName }) {
    const u = needUser();
    for (let t = 0; t < 6; t++) {
      const code = mandalCode();
      const r = doc(db, 'mandals', code);
      if ((await getDoc(r)).exists()) continue;
      await setDoc(r, { name, crest, exam, owner: u.uid, members: [u.uid], names: { [u.uid]: myName }, at: serverTimestamp() });
      return code;
    }
    throw Object.assign(new Error('code'), { code: 'unavailable' });
  },
  async mandalGet(code) {
    const s = await getDoc(doc(db, 'mandals', code));
    return s.exists() ? mandalOf(s) : null;
  },
  async mandalJoin(code, myName) {
    const u = needUser();
    const m = await backend.mandalGet(code);
    if (!m) throw Object.assign(new Error('not-found'), { code: 'not-found' });
    if (m.members.includes(u.uid)) return m;
    if (m.members.length >= MANDAL_MAX) throw Object.assign(new Error('full'), { code: 'full' });
    await updateDoc(doc(db, 'mandals', code), { members: arrayUnion(u.uid), [`names.${u.uid}`]: myName });
    return backend.mandalGet(code);
  },
  async mandalLeave(code) {
    const u = needUser();
    await updateDoc(doc(db, 'mandals', code), { members: arrayRemove(u.uid), [`names.${u.uid}`]: deleteField() });
  },
  async mandalRemove(code, uid) {
    await updateDoc(doc(db, 'mandals', code), { members: arrayRemove(uid), [`names.${uid}`]: deleteField() });
  },
  async mandalRename(code, name, crest) { await updateDoc(doc(db, 'mandals', code), { name, crest }); },
  async mandalDelete(code) { await deleteDoc(doc(db, 'mandals', code)); },
  async mandalMine() {
    const u = auth.currentUser; if (!u) return [];
    const snap = await getDocs(query(collection(db, 'mandals'), where('members', 'array-contains', u.uid), limit(10)));
    return snap.docs.map(mandalOf);
  },
  async mandalChallenges(code, sinceMs) {
    const snap = await getDocs(query(collection(db, 'mandals', code, 'challenges'), where('at', '>=', new Date(sinceMs)), orderBy('at', 'desc'), limit(40)));
    return snap.docs.map(tsOf);
  },
  // आजचे आव्हान: पहिल्यांदा उघडणारा सदस्य तयार करतो; इतर तेच वाचतात (सर्वांना अगदी तेच प्रश्न)
  async mandalEnsure(code, id, make) {
    const r = doc(db, 'mandals', code, 'challenges', id);
    const s = await getDoc(r);
    if (s.exists()) return tsOf(s);
    try { await setDoc(r, { ...make(), at: serverTimestamp() }); } catch (_) { /* दुसऱ्याने आत्ताच तयार केले */ }
    const s2 = await getDoc(r);
    return s2.exists() ? tsOf(s2) : null;
  },
  async mandalAddChallenge(code, ch) {
    const r = await addDoc(collection(db, 'mandals', code, 'challenges'), { ...ch, at: serverTimestamp() });
    return { id: r.id, ...ch, at: Date.now() };
  },
  async mandalResults(code, sinceMs) {
    const snap = await getDocs(query(collection(db, 'mandals', code, 'results'), where('at', '>=', new Date(sinceMs)), orderBy('at', 'desc'), limit(500)));
    return snap.docs.map(tsOf);
  },
  async mandalSubmit(code, res) {
    const u = needUser();
    await setDoc(doc(db, 'mandals', code, 'results', `${res.ch}_${u.uid}`), { ...res, uid: u.uid, at: serverTimestamp() });
  },
};
export const MANDAL_MAX = 20;
const MANDAL_AL = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const mandalCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => MANDAL_AL[b % MANDAL_AL.length]).join('');
const needUser = () => { const u = auth.currentUser; if (!u) throw Object.assign(new Error('auth-required'), { code: 'auth-required' }); return u; };
const tsOf = (d) => { const x = d.data(); return { id: d.id, ...x, at: x.at?.toMillis?.() || Date.now() }; };
const mandalOf = (d) => { const x = tsOf(d); return { ...x, code: d.id, members: x.members || [], names: x.names || {} }; };
const reelOf = (d) => { const x = d.data(); return { id: d.id, ...x, at: x.at?.toMillis?.() || Date.now() }; };
