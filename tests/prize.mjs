// Firestore नियम व विजेता-निवड तपासणी (emulator): firebase emulators:exec --only firestore "node tests/prize.mjs"
import fs from 'fs';
import { execSync } from 'child_process';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, deleteDoc, writeBatch, serverTimestamp, updateDoc } from 'firebase/firestore';

const PID = 'demo-gulal';
const env = await initializeTestEnvironment({ projectId: PID, firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } });
const wk = Math.floor((Date.now() + 19800000 - 345600000) / 604800000);
// खऱ्या पेपरमधून १०० प्रश्न
const idx = JSON.parse(fs.readFileSync('public/pyq/index.json')); const key = [];
for (const p of idx) { if (key.length >= 100) break; const f = `public/${p.file}`; for (const q of JSON.parse(fs.readFileSync(f)).q) if (key.length < 100) key.push([`${p.id}:${q.n}`, q.a]); }
const ids = key.map((k) => k[0]).join(',');
const sheet = (right, wrong) => key.map(([, a], i) => (i < right ? a : i < right + wrong ? (a + 1) % 4 : '-')).join('');
const entry = (o = {}) => ({ name: 'चाचणी', dist: 'पुणे', exam: 'police', net: 60, total: 100, secs: 3000, ids, ans: sheet(60, 0), dev: 'd1', at: serverTimestamp(), ...o });
const put = (uid, e, w = wk, dev = e.dev) => { const db = env.authenticatedContext(uid).firestore(); const b = writeBatch(db); b.set(doc(db, `weekly/w${w}/entries/${uid}`), e); b.set(doc(db, `weekly/w${w}/devs/${dev}`), { uid }); return b.commit(); };
let n = 0; const ok = async (t, p) => { await p; n++; console.log('ok', t); };

await ok('पहिली नोंद', assertSucceeds(put('a', entry())));
await ok('तीच व्यक्ती पुन्हा नाही', assertFails(put('a', entry({ net: 90 }))));
await ok('त्याच फोनवरून दुसरे खाते नाही', assertFails(put('b', entry())));
await ok('दुसरा फोन चालतो', assertSucceeds(put('b', entry({ dev: 'd2' }))));
await ok('फोन-नोंद नसताना नाही', assertFails(setDoc(doc(env.authenticatedContext('c').firestore(), `weekly/w${wk}/entries/c`), entry({ dev: 'd9' }))));
await ok('मागील आठवडा नाही', assertFails(put('c', entry({ dev: 'd3' }), wk - 1)));
await ok('१०० पेक्षा जास्त गुण नाही', assertFails(put('c', entry({ dev: 'd3', net: 101 }))));
const A = env.authenticatedContext('a').firestore();
await ok('इतरांची उत्तरे दिसत नाहीत', assertFails(getDoc(doc(A, `weekly/w${wk}/entries/b`))));
await ok('स्वतःची दिसते', assertSucceeds(getDoc(doc(A, `weekly/w${wk}/entries/a`))));
await ok('काढून पुन्हा भरता येत नाही', assertFails(deleteDoc(doc(A, `weekly/w${wk}/entries/a`))));
await ok('गुण बदलता येत नाहीत', assertFails(updateDoc(doc(A, `weekly/w${wk}/entries/a`), { net: 99 })));
await ok('क्रमवारी लिहिता येत नाही', assertFails(setDoc(doc(A, 'season/s1'), { win: { uid: 'a' } })));
await ok('गुण लिहिता येत नाहीत', assertFails(setDoc(doc(A, 'season/s1/scores/a'), { total: 999 })));

// रँकिंग गुण (आठवडा क्रमांकाचा तोच नियम वापरतात)
await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'players/a'), { name: 'चाचणी', dist: '', tot: 0, tests: 0, last: new Date(Date.now() - 6e5), lastExam: '' }));
await ok('रँकिंग गुण जमा होतात', assertSucceeds(updateDoc(doc(A, 'players/a'), { t_police: 80, [`w${wk}_police`]: 80, tot: 80, tests: 1, last: serverTimestamp(), lastExam: 'police' })));

// स्पर्धा: ३ आठवडे. पहिला व दुसरा पूर्ण → क्रमवारी; तिसरा पूर्ण → विजेता
const W0 = wk - 3; const at = (w, u) => `weekly/w${w}/entries/${u}`;
await env.withSecurityRulesDisabled(async (c) => {
  const db = c.firestore(); const put2 = (w, u, o) => setDoc(doc(db, at(w, u)), entry(o));
  await put2(W0, 'star', { net: 95, ans: sheet(95, 0) });                                   // एकदाच आला: 95
  for (const w of [W0, W0 + 1, W0 + 2]) {
    await put2(w, 'best', { name: 'सीता पाटील', net: 45, ans: sheet(50, 20), secs: 3000 });      // 135
    await put2(w, 'slow', { name: 'गीता', net: 45, ans: sheet(45, 0), secs: 4000 });             // 135, जास्त वेळ
    await put2(w, 'fake', { net: 99, ans: sheet(40, 0) });
    await put2(w, 'fast', { net: 95, ans: sheet(95, 0), secs: 90 });
  }
  await put2(W0, 'neg', { net: -10, ans: sheet(0, 40) }); await put2(W0 + 1, 'neg', { net: 20, ans: sheet(20, 0) }); // 20
  await put2(wk - 8, 'old', {});
});
fs.mkdirSync('/tmp/pub', { recursive: true }); execSync('rm -rf /tmp/pub/pyq && cp -r public/pyq /tmp/pub/');
const iso = new Date(W0 * 604800000 + 345600000).toISOString().slice(0, 10);
const run = (weeks) => { fs.writeFileSync('/tmp/pub/prize.json', JSON.stringify({ season: { on: true, start: iso, weeks, minSecs: 600 } })); return execSync('python3 scripts/weekly_prize.py', { env: { ...process.env, TEST_PROJECT: PID, TEST_PUBLIC: '/tmp/pub', FS_API: 'http://127.0.0.1:8080/v1' } }).toString().trim(); };
const g = async (p) => { const r = await fetch(`http://127.0.0.1:8080/v1/projects/${PID}/databases/(default)/documents/${p}`, { headers: { Authorization: 'Bearer owner' } }); return r.status === 200 ? (await r.json()).fields : null; };
const must = (c, t) => { if (!c) throw new Error(`चूक: ${t}`); n++; console.log('ok', t); };
console.log(run(8));
let f = await g(`season/s${W0}`);
must(f && !f.win && f.n.integerValue === '4', 'स्पर्धा चालू असताना विजेता नाही, ४ वैध विद्यार्थी');
const top = f.top.arrayValue.values.map((x) => x.mapValue.fields);
must(top.map((x) => x.total.doubleValue).join() === '135,135,95,20', 'बेरीज बरोबर');
must(top[0].name.stringValue === 'सीता' && !JSON.stringify(f).includes('पाटील'), 'फक्त पहिले नाव');
must((await g(`season/s${W0}/scores/slow`)).rank.integerValue === '2', 'समान बेरीज → कमी वेळ पुढे');
must(!(await g(at(wk - 8, 'old'))), 'जुनी नोंद काढली');
const adr = { name: 'सीता पाटील', phone: '9876543210', addr: 'शिवाजी चौक, इस्लामपूर', pin: '415409', at: serverTimestamp() };
const claim = (u, o = {}) => setDoc(doc(env.authenticatedContext(u).firestore(), `season/s${W0}/claim/${u}`), { ...adr, ...o });
await ok('विजेता ठरण्यापूर्वी पत्ता नाही', assertFails(claim('best')));
console.log(run(3)); f = await g(`season/s${W0}`);
must(f.win?.mapValue.fields.uid.stringValue === 'best', 'विजेता बरोबर');
must(run(3).includes('already decided'), 'विजेता बदलत नाही');
await ok('दुसऱ्याला पत्ता भरता येत नाही', assertFails(claim('slow')));
await ok('चुकीचा नंबर नाही', assertFails(claim('best', { phone: '12345' })));
await ok('विजेता पत्ता भरतो', assertSucceeds(claim('best')));
await ok('पत्ता इतरांना दिसत नाही', assertFails(getDoc(doc(env.authenticatedContext('slow').firestore(), `season/s${W0}/claim/best`))));
await ok('स्वतःचे गुण दिसतात', assertSucceeds(getDoc(doc(env.authenticatedContext('best').firestore(), `season/s${W0}/scores/best`))));
await ok('इतरांचे गुण दिसत नाहीत', assertFails(getDoc(doc(env.authenticatedContext('slow').firestore(), `season/s${W0}/scores/best`))));
await fetch(`http://127.0.0.1:8080/v1/projects/${PID}/databases/(default)/documents/season/s${W0}?updateMask.fieldPaths=winAt`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { winAt: { timestampValue: new Date(Date.now() - 16 * 864e5).toISOString() } } }) });
await ok('१५ दिवसांनंतर पत्ता नाही', assertFails(claim('best')));
console.log(`सर्व ठीक (${n})`);
await env.cleanup(); process.exit(0);
