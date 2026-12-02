// मित्र आमंत्रण → ५ दिवस प्रीमियम मोफत
// प्रवाह:
//  1. प्रत्येक खात्याला एक कायमचा कोड (उदा. SRV4K9QX). शेअर लिंक: Play Store + referrer=utm_content%3D<कोड>
//  2. मित्र लिंकवरून अ‍ॅप इन्स्टॉल करतो → पहिल्यांदा अ‍ॅप उघडताच Play Install Referrer मधून कोड वाचला जातो (फक्त एकदाच)
//  3. मित्राने खाते तयार केले की backend.claimReferral(code) → आमंत्रण देणाऱ्याला +५ दिवस प्रीमियम (सर्व्हरवर)
//  फसवणूक रोख: स्वतःचा कोड चालत नाही, एका मित्रासाठी एकदाच, एका फोनवरून एकदाच, एका व्यक्तीला कमाल ३० आमंत्रणे
import { Capacitor, registerPlugin } from '@capacitor/core';

export const REF_DAYS = 5;
export const REF_MAX = 30;
const PLAY_URL = 'https://play.google.com/store/apps/details?id=in.sachivapps.sarav';
const BY_KEY = 'sarav-ref-by';       // या फोनवर कोणाच्या लिंकवरून आला: { code, at }
const DONE_KEY = 'sarav-ref-done';   // या फोनवरून दावा झाला
const SEEN_KEY = 'sarav-ref-seen';   // install referrer एकदा वाचला
const DEV_KEY = 'sarav-dev';
const UNTIL_KEY = 'sarav-prem-until';

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* ignore */ } },
};

// uid → ८ अक्षरी कोड (गोंधळ टाळण्यासाठी 0/O/1/I वगळले)
const AL = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export function codeFor(uid) {
  let h1 = 5381, h2 = 52711;
  for (const ch of String(uid)) { const c = ch.charCodeAt(0); h1 = ((h1 << 5) + h1 + c) >>> 0; h2 = ((h2 << 5) + h2 + c * 7) >>> 0; }
  let s = '';
  for (let i = 0; i < 4; i++) { s += AL[h1 % 32]; h1 = Math.floor(h1 / 32); s += AL[h2 % 32]; h2 = Math.floor(h2 / 32); }
  return 'S' + s.slice(0, 7);
}
export const validCode = (c) => /^S[2-9A-HJ-NP-Z]{7}$/.test(String(c || '').toUpperCase());
export const inviteUrl = (code) => `${PLAY_URL}${code ? `&referrer=utm_source%3Dinvite%26utm_content%3D${code}` : '&referrer=utm_source%3Dinvite'}`;

// या फोनचा स्थिर अनामिक क्रमांक (एका फोनवरून अनेक खाती करून दावा टाळण्यासाठी)
export function deviceId() {
  let d = ls.get(DEV_KEY);
  if (!d) { d = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); ls.set(DEV_KEY, d); }
  return d;
}

export const referredBy = () => { try { return JSON.parse(ls.get(BY_KEY) || 'null'); } catch (_) { return null; } };
export const claimDone = () => ls.get(DONE_KEY) === '1';
export const markClaimDone = () => ls.set(DONE_KEY, '1');

function remember(code) {
  code = String(code || '').toUpperCase();
  if (validCode(code) && !referredBy() && !claimDone()) ls.set(BY_KEY, JSON.stringify({ code, at: Date.now() }));
}

const Referrer = registerPlugin('InstallReferrer');
// अ‍ॅप सुरू होताना एकदाच: Play Store कडून इन्स्टॉलचा referrer वाचा
export async function captureReferrer() {
  // वेब पूर्वावलोकनात चाचणीसाठी: ?ref=SXXXXXXX
  try { const q = new URLSearchParams(location.search).get('ref'); if (q) remember(q); } catch (_) { /* ignore */ }
  if (!Capacitor.isNativePlatform() || ls.get(SEEN_KEY)) return;
  try {
    const r = await Referrer.get();
    ls.set(SEEN_KEY, '1');
    const m = /utm_content=([A-Za-z0-9]{8})/.exec(decodeURIComponent(r?.referrer || ''));
    if (m) remember(m[1]);
  } catch (_) { /* जुने Play Store / sideload — काही करू नका */ }
}

// प्रीमियम वैधता (आमंत्रणातून मिळालेले दिवस) — सर्व्हरवरून आलेले मूल्य येथे जतन
export const premUntil = () => Number(ls.get(UNTIL_KEY) || 0);
export function setPremUntil(ms) { ls.set(UNTIL_KEY, String(Number(ms) || 0)); }
export const refDaysLeft = () => Math.max(0, Math.ceil((premUntil() - Date.now()) / 86400000));
