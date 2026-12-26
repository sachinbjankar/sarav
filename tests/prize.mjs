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
await ok('विजेता लिहिता येत नाही', assertFails(setDoc(doc(A, `weekly/w${wk - 1}`), { win: { uid: 'a' } })));
await ok('विजेता सर्वांना दिसतो', assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), `weekly/w${wk - 1}`))));

// रँकिंग गुण (आठवडा क्रमांकाचा तोच नियम वापरतात)
await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'players/a'), { name: 'चाचणी', dist: '', tot: 0, tests: 0, last: new Date(Date.now() - 6e5), lastExam: '' }));
await ok('रँकिंग गुण जमा होतात', assertSucceeds(updateDoc(doc(A, 'players/a'), { t_police: 80, [`w${wk}_police`]: 80, tot: 80, tests: 1, last: serverTimestamp(), lastExam: 'police' })));

// विजेता-निवड: मागील आठवड्याच्या नोंदी
await env.withSecurityRulesDisabled(async (c) => {
  const db = c.firestore(); const W = `weekly/w${wk - 1}/entries/`;
  await setDoc(doc(db, W + 'fake'), entry({ net: 99, ans: sheet(40, 0) }));          // खोटे गुण
  await setDoc(doc(db, W + 'fast'), entry({ net: 95, ans: sheet(95, 0), secs: 90 })); // अशक्य वेग
  await setDoc(doc(db, W + 'slow'), entry({ net: 70, ans: sheet(70, 0), secs: 4000 }));
  await setDoc(doc(db, W + 'best'), entry({ name: 'विजेता', net: 70, ans: sheet(75, 20), secs: 3500 })); // 75-20*.25
  await setDoc(doc(db, W + 'low'), entry({ net: 30, ans: sheet(30, 0) }));
  await setDoc(doc(db, `weekly/w${wk - 4}/entries/old`), entry());
});
fs.mkdirSync('/tmp/pub', { recursive: true }); execSync('rm -rf /tmp/pub/pyq && cp -r public/pyq /tmp/pub/');
fs.writeFileSync('/tmp/pub/prize.json', JSON.stringify({ on: true, from: '2026-01-05', minSecs: 600 }));
const run = () => execSync('python3 scripts/weekly_prize.py', { env: { ...process.env, TEST_PROJECT: PID, TEST_PUBLIC: '/tmp/pub', FS_API: 'http://127.0.0.1:8080/v1' } }).toString();
console.log(run()); console.log(run());
{
  const FSX = 'http://127.0.0.1:8080/v1/projects/demo-gulal/databases/(default)/documents'; const H = { headers: { Authorization: 'Bearer owner' } };
  const w = await (await fetch(`${FSX}/weekly/w${wk - 1}`, H)).json(); const f = w.fields?.win?.mapValue?.fields;
  if (f?.uid?.stringValue !== 'best' || f.net.doubleValue !== 70 || w.fields.n.integerValue !== '3') throw new Error(`चुकीचा विजेता ${JSON.stringify(w)}`);
  if ((await fetch(`${FSX}/weekly/w${wk - 4}/entries/old`, H)).status !== 404) throw new Error('जुनी नोंद राहिली');
}
console.log(`सर्व ठीक (${n} नियम + विजेता + जुनी नोंद काढणे)`);
await env.cleanup(); process.exit(0);
