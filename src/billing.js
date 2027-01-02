// गुलाल प्रीमियम — Google Play सदस्यता (₹२९/महिना). फक्त Android अ‍ॅपमध्ये; वेबवर नाही.
// Play Console: Monetize → Subscriptions → 'gulal_premium' (base plan 'monthly').
import { Capacitor } from '@capacitor/core';
import { PREMIUM } from './config.js';

const native = Capacitor.isNativePlatform();
const KEY = 'gulal.sub'; // { on: bool, t: तपासल्याची वेळ }
let NP = null;
let TYPE = null;

const saved = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } };
const save = (on) => { try { localStorage.setItem(KEY, JSON.stringify({ on, t: Date.now() })); } catch (_) { /* ठीक */ } };

// सदस्यता चालू आहे का (शेवटच्या तपासणीनुसार — ऑफलाइन असतानाही चालते)
export const subActive = () => !!saved()?.on;
export const billingAvailable = () => native;

// NP थेट return करू नका: Capacitor plugin proxy ला `await` केल्यास JS त्याचे .then() बोलावते व Android वर ते कधीच पूर्ण होत नाही.
async function plugin() {
  if (NP) return;
  const m = await import('@capgo/native-purchases');
  NP = m.NativePurchases; TYPE = m.PURCHASE_TYPE;
}

const isOurs = (p) => p && p.productIdentifier === PREMIUM.PRODUCT && (p.purchaseState === undefined || String(p.purchaseState) === '1');

// अ‍ॅप सुरू झाल्यावर: Play Store कडून सध्याची सदस्यता तपासा (रद्द/मुदत संपली तर बंद)
export async function refreshSub() {
  if (!native) return subActive();
  try {
    await plugin(); const np = NP;
    const { purchases } = await np.getPurchases({ productType: TYPE.SUBS });
    save((purchases || []).some(isOurs));
  } catch (e) {
    console.warn('sub check failed', e); // ऑफलाइन — जुनी स्थिती तशीच
  }
  return subActive();
}

// अकॅडमी सर्व्हरला सदस्यता तपासण्यासाठी Play चा खरेदी-token
export async function subToken() {
  if (!native || !subActive()) return undefined;
  try {
    await plugin(); const np = NP;
    return ((await np.getPurchases({ productType: TYPE.SUBS })).purchases || []).find(isOurs)?.purchaseToken;
  } catch (_) { return undefined; }
}

// Play Store वरून दर (उदा. "₹29.00") — मिळाला नाही तर config मधील
export async function priceText() {
  const fallback = `₹${PREMIUM.PRICE}`;
  if (!native) return fallback;
  try {
    await plugin(); const np = NP;
    const { products } = await np.getProducts({ productIdentifiers: [PREMIUM.PRODUCT], productType: TYPE.SUBS });
    const p = (products || []).find((x) => x.identifier === PREMIUM.PLAN) || (products || [])[0];
    return p?.priceString || fallback;
  } catch (_) { return fallback; }
}

// खरेदी: { ok, msg }
export async function buyPremium() {
  if (!native) return { ok: false, msg: 'सदस्यता Play Store वरील गुलाल अ‍ॅपमधूनच घेता येते' };
  try {
    await plugin(); const np = NP;
    const r = await np.isBillingSupported().catch(() => ({ isBillingSupported: true }));
    if (r && r.isBillingSupported === false) return { ok: false, msg: 'या फोनवर Google Play खरेदी उपलब्ध नाही' };
    const t = await np.purchaseProduct({ productIdentifier: PREMIUM.PRODUCT, planIdentifier: PREMIUM.PLAN, productType: TYPE.SUBS, quantity: 1 });
    if (t && isOurs(t)) { save(true); return { ok: true }; }
    await refreshSub();
    return subActive() ? { ok: true } : { ok: false, msg: 'पेमेंट प्रलंबित आहे — पूर्ण झाल्यावर प्रीमियम सुरू होईल' };
  } catch (e) {
    const m = String(e?.message || e || '');
    if (/cancel/i.test(m)) return { ok: false, msg: '' }; // वापरकर्त्याने रद्द केले
    if (/already|owned/i.test(m)) { await refreshSub(); if (subActive()) return { ok: true }; }
    console.warn('purchase failed', e);
    return { ok: false, msg: 'खरेदी पूर्ण झाली नाही. थोड्या वेळाने पुन्हा प्रयत्न करा.' };
  }
}

// आधी घेतलेली सदस्यता परत मिळवा (फोन बदलल्यावर)
export async function restorePremium() {
  if (!native) return false;
  try { await plugin(); const np = NP; await np.restorePurchases(); } catch (_) { /* ठीक */ }
  return refreshSub();
}

export async function manageSub() {
  if (!native) return;
  try { await plugin(); const np = NP; await np.manageSubscriptions(); } catch (_) { /* ठीक */ }
}
