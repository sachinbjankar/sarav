// सराव — सर्व्हर बाजूचे काम (Firebase Cloud Functions, Blaze प्लॅन आवश्यक)
// claimReferral: मित्राने आमंत्रण लिंकवरून अ‍ॅप इन्स्टॉल करून खाते तयार केल्यावर आमंत्रण देणाऱ्याला +५ दिवस प्रीमियम.
// सर्व तपासण्या येथेच — फोनवरील अ‍ॅपवर विश्वास ठेवला जात नाही.
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

initializeApp();
const db = getFirestore();

const REF_DAYS = 5;          // प्रत्येक यशस्वी आमंत्रणासाठी दिवस
const REF_MAX = 30;          // एका व्यक्तीला कमाल यशस्वी आमंत्रणे
const NEW_ACCOUNT_DAYS = 7;  // फक्त नवीन खात्यांसाठी दावा (जुन्या खात्यांनी नंतर कोड टाकणे टाळण्यासाठी)
const DAY = 86400000;

exports.claimReferral = onCall({ region: 'asia-south1' }, async (req) => {
  const me = req.auth?.uid;
  if (!me) throw new HttpsError('unauthenticated', 'login');
  const code = String(req.data?.code || '').toUpperCase();
  const dev = String(req.data?.dev || '').slice(0, 64);
  if (!/^S[2-9A-HJ-NP-Z]{7}$/.test(code)) return { ok: false, reason: 'code' };

  const user = await getAuth().getUser(me);
  if (Date.now() - new Date(user.metadata.creationTime).getTime() > NEW_ACCOUNT_DAYS * DAY) return { ok: false, reason: 'old' };

  const codeDoc = await db.doc(`refcodes/${code}`).get();
  if (!codeDoc.exists) return { ok: false, reason: 'code' };
  const by = codeDoc.get('uid');
  if (by === me) return { ok: false, reason: 'self' };

  return db.runTransaction(async (t) => {
    const mine = db.doc(`referrals/${me}`);
    if ((await t.get(mine)).exists) return { ok: false, reason: 'used' };
    if (dev) {
      const sameDev = await t.get(db.collection('referrals').where('dev', '==', dev).limit(1));
      if (!sameDev.empty) return { ok: false, reason: 'device' };
    }
    const pRef = db.doc(`players/${by}`);
    const p = await t.get(pRef);
    if (!p.exists) return { ok: false, reason: 'code' };
    if ((p.get('refs') || 0) >= REF_MAX) return { ok: false, reason: 'max' };
    const cur = p.get('premUntil')?.toMillis?.() || 0;
    const until = Math.max(Date.now(), cur) + REF_DAYS * DAY;
    t.set(mine, { by, dev, at: FieldValue.serverTimestamp() });
    t.update(pRef, { premUntil: Timestamp.fromMillis(until), refs: FieldValue.increment(1) });
    return { ok: true };
  });
});
