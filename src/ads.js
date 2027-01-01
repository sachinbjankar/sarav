// जाहिराती: Android अ‍ॅपमध्ये AdMob; वेब पूर्वावलोकनात फक्त नमुना जागा.
import { Capacitor } from '@capacitor/core';
import { ADS } from './config.js';

const native = Capacitor.isNativePlatform();
// सार्वजनिक वेब आवृत्ती (github.io — उदा. संगणकावर टायपिंग): नमुना जाहिराती दाखवू नका
const publicWeb = !native && /\.github\.io$/.test(location.hostname);
let AdMob = null;
let ready = false;
let bannerShown = false;
let bannerWanted = false;
let bannerMargin = 0;
let lastInterstitial = 0;
let boxOn = '';            // सध्या दिसणारी चौकोनी (300×250) जाहिरात — 'reel' / 'result'
let boxSeq = 0;
const log = {};
const note = (k, v) => { log[k] = v; };
// "मी" पानावर दिसणारी जाहिरात-स्थिती (तपासणीसाठी)
export function adStatus() {
  if (!native) return 'web';
  return ['init', 'banner', 'full', 'reward'].filter((k) => log[k]).map((k) => `${k}: ${log[k]}`).join(' | ') || 'init: सुरू…';
}
const errText = (e) => (e && (e.code !== undefined ? `code ${e.code} ` : '') + (e && (e.message || e.errorMessage) || String(e))).slice(0, 90);

function setAdHeight(px) {
  document.documentElement.style.setProperty('--ad-h', `${px}px`);
}

export async function initAds() {
  if (native) document.documentElement.classList.add('native');
  if (publicWeb) { document.documentElement.classList.add('noads'); setAdHeight(0); return; }
  if (!native) {
    setAdHeight(bannerWanted ? 56 : 0);
    return;
  }
  try {
    const mod = await import('@capacitor-community/admob');
    AdMob = mod.AdMob;
    // संमती (युरोपसाठी). AdMob मध्ये संमती फॉर्म नसेल तर ही पायरी अयशस्वी होते; तरीही जाहिराती सुरू ठेवा.
    let consentNote = '';
    try {
      let consent = await AdMob.requestConsentInfo();
      if (consent.isConsentFormAvailable && consent.status === mod.AdmobConsentStatus.REQUIRED) {
        consent = await AdMob.showConsentForm();
      }
      if (consent.canRequestAds === false) { note('init', 'consent नाही'); return; }
    } catch (e) {
      consentNote = ' (consent फॉर्म नाही)';
    }
    await AdMob.initialize({ initializeForTesting: ADS.TESTING });
    AdMob.addListener(mod.BannerAdPluginEvents.SizeChanged, (size) => setAdHeight(bannerWanted ? size.height || 0 : 0));
    AdMob.addListener(mod.BannerAdPluginEvents.Loaded, () => note('banner', 'दिसली ✓'));
    AdMob.addListener(mod.BannerAdPluginEvents.FailedToLoad, (e) => { note('banner', 'नाही: ' + errText(e)); bannerShown = false; });
    ready = true;
    note('init', 'ok' + consentNote);
    if (bannerWanted) showBanner();
  } catch (err) {
    console.warn('AdMob init failed', err);
    note('init', 'अयशस्वी: ' + errText(err));
  }
}

export async function showBanner() {
  if (!ADS.BOTTOM_BANNER) { bannerWanted = false; return; } // तळाची पट्टी सर्व पानांवर बंद
  if (adFree()) return hideBanner();
  bannerWanted = true;
  if (boxOn) return; // चौकोनी जाहिरात दिसत असताना खालची पट्टी नंतर
  document.body.classList.add('has-banner');
  if (!native) {
    setAdHeight(56);
    return;
  }
  if (!ready) return;
  try {
    if (bannerShown) {
      await AdMob.resumeBanner();
    } else {
      const { BannerAdSize, BannerAdPosition } = await import('@capacitor-community/admob');
      const usedMargin = bannerMargin;
      await AdMob.showBanner({
        adId: ADS.BANNER,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: usedMargin,
        isTesting: ADS.TESTING,
      });
      bannerShown = true;
      // जाहिरात येईपर्यंत विद्यार्थी मुख्य पानावर परत गेला असेल तर पट्टी लपवा
      if (!bannerWanted) return hideBanner();
      // दाखवत असताना पान बदलले (टॅब-पट्टी आली/गेली) तर नवीन जागी पुन्हा
      if (usedMargin !== bannerMargin) { try { await AdMob.removeBanner(); } catch (_) {} bannerShown = false; if (bannerWanted) showBanner(); }
    }
  } catch (err) {
    console.warn('banner failed', err);
    note('banner', 'नाही: ' + errText(err));
  }
}

// फोनच्या खालच्या जेश्चर-पट्टीची उंची (edge-to-edge असल्यास टॅब-पट्टी तिच्या वर असते)
function safeBottom() {
  try {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-bottom,0px)';
    document.body.appendChild(d);
    const h = Math.round(d.getBoundingClientRect().height) || 0;
    d.remove();
    return h;
  } catch (_) { return 0; }
}

// गुलाल रचनेत बॅनर नेहमी सर्वात खाली (टॅब-पट्टीच्या खाली) — CSS टॅब-पट्टी --ad-h इतकी वर उचलते.
// आधी बॅनर TAB_H इतका वर ठेवला जायचा आणि CSS पण पट्टी वर उचलायचे → बॅनर टॅब-पट्टी व मजकुरावर येत होता.
export async function setAdAboveTabs(_on) {
  const m = safeBottom();
  if (m === bannerMargin) return;
  bannerMargin = m;
  if (native && ready && bannerShown) {
    try { await AdMob.removeBanner(); } catch (_) { /* ignore */ }
    bannerShown = false;
    if (bannerWanted) showBanner();
  }
}

export async function hideBanner() {
  bannerWanted = false;
  document.body.classList.remove('has-banner');
  setAdHeight(0);
  if (native && ready && bannerShown) {
    try { await AdMob.hideBanner(); } catch (_) { /* ignore */ }
  }
}

// प्रीमियम सदस्यांना बॅनर व पूर्ण-स्क्रीन जाहिराती नाहीत (main.js मधून premiumOk जोडले जाते)
let adFree = () => false;
export function setAdFree(fn) { adFree = fn; if (adFree()) hideBanner(); }

const cnt = (k) => { try { return Number(localStorage.getItem(k)) || 0; } catch (_) { return 0; } };
const setCnt = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (_) { /* ठीक */ } };

// पूर्ण-स्क्रीन जाहिरात — मागच्या जाहिरातीपासून किमान अंतर झाले असेल तरच. दाखवली तर true.
async function interstitial(minGapSec) {
  if (adFree()) return false;
  if (Date.now() - lastInterstitial < minGapSec * 1000) return false;
  if (publicWeb) return false;
  if (!native) { lastInterstitial = Date.now(); await fakeAd('पूर्ण-स्क्रीन जाहिरात (नमुना)', 1500); return true; }
  if (!ready) return false;
  try {
    await AdMob.prepareInterstitial({ adId: ADS.INTERSTITIAL, isTesting: ADS.TESTING });
    await AdMob.showInterstitial();
    lastInterstitial = Date.now();
    note('full', 'दिसली ✓');
    return true;
  } catch (err) {
    console.warn('interstitial failed', err);
    note('full', 'नाही: ' + errText(err));
    return false;
  }
}

// चाचणी संपल्यावर: सोडवलेले प्रश्न मोजा; ~३० प्रश्न झाले की एक जाहिरात (१०० प्रश्नांच्या टेस्टनंतरही एकच)
export async function afterQuestions(n) {
  const c = cnt('gulal.adQ') + (n || 0);
  if (c >= ADS.QUESTIONS_PER_AD && await interstitial(ADS.INTERSTITIAL_GAP_SEC)) { setCnt('gulal.adQ', 0); return; }
  setCnt('gulal.adQ', c);
}

// रंग: रील चालू करण्याआधी — दर ~६ रील्सनंतर एक जाहिरात
export async function beforeReel() {
  if (ADS.REEL_BOX) return; // आता रील्सच्या मध्ये चौकोनी जाहिरात (पूर्ण-स्क्रीन नाही)
  const c = cnt('gulal.adR') + 1;
  if (c >= ADS.REELS_PER_AD && await interstitial(ADS.REEL_GAP_SEC)) { setCnt('gulal.adR', 0); return; }
  setCnt('gulal.adR', c);
}

// इतर ठिकाणी (चालू घडामोडी, टायपिंग) — फक्त किमान अंतर पाळून
export async function maybeInterstitial(_unused, minGapSec = ADS.INTERSTITIAL_GAP_SEC) {
  await interstitial(minGapSec);
}

// बक्षीस जाहिरात: पूर्ण पाहिल्यास true
export async function showRewarded() {
  if (publicWeb) return true;
  if (!native) {
    await fakeAd('बक्षीस जाहिरात (नमुना)', 2000);
    return true;
  }
  if (!ready) return false;
  try {
    await AdMob.prepareRewardVideoAd({ adId: ADS.REWARDED, isTesting: ADS.TESTING });
    const reward = await AdMob.showRewardVideoAd();
    note('reward', 'दिसली ✓');
    return !!reward;
  } catch (err) {
    console.warn('rewarded not completed', err);
    note('reward', 'नाही: ' + errText(err));
    return false;
  }
}

function fakeAd(label, ms) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'fake-ad';
    el.innerHTML = `<div><b>${label}</b><span>Android अ‍ॅपमध्ये येथे खरी जाहिरात दिसेल</span></div>`;
    document.body.appendChild(el);
    setTimeout(() => { el.remove(); resolve(); }, ms);
  });
}

// ---------- 📦 चौकोनी जाहिरात (300×250) — पूर्ण-स्क्रीन नाही ----------
// रंगमधील रील्सच्या मध्ये (वर सरकवून लगेच पुढे जाता येते) व निकाल पानाच्या तळाशी.
// AdMob ची ही जाहिरात WebView वर दिसते; जागा (slot) दिसेपर्यंतच दाखवतो, बाजूला गेली की लगेच काढतो.
export const boxAdsOn = () => !adFree() && !publicWeb;
export async function showBox(kind, where = 'CENTER', margin = 0) {
  if (!boxAdsOn() || boxOn === kind) return;
  const my = ++boxSeq;
  boxOn = kind;
  if (!native) return; // वेब पूर्वावलोकनात slot मध्येच नमुना चौकट दिसते
  if (!ready) return;
  try {
    if (bannerShown) { try { await AdMob.removeBanner(); } catch (_) { /* ठीक */ } bannerShown = false; }
    document.body.classList.remove('has-banner'); setAdHeight(0);
    if (my !== boxSeq) return;
    const { BannerAdSize, BannerAdPosition } = await import('@capacitor-community/admob');
    await AdMob.showBanner({
      adId: ADS.BANNER, adSize: BannerAdSize.MEDIUM_RECTANGLE,
      position: where === 'BOTTOM' ? BannerAdPosition.BOTTOM_CENTER : BannerAdPosition.CENTER,
      margin: Math.max(0, Math.round(margin)), isTesting: ADS.TESTING,
    });
    bannerShown = true; note('box', 'दिसली ✓');
    if (my !== boxSeq) hideBox(kind); // मध्येच बाजूला सरकवले
  } catch (err) { note('box', 'नाही: ' + errText(err)); }
}
export async function hideBox(kind) {
  if (!boxOn || (kind && boxOn !== kind)) return;
  boxOn = ''; boxSeq++;
  if (native && ready && bannerShown) { try { await AdMob.removeBanner(); } catch (_) { /* ठीक */ } bannerShown = false; }
  if (bannerWanted) showBanner();
}
// वेब पूर्वावलोकनासाठी slot मधील नमुना चौकट
export const boxSlotHtml = (label) => `<div class="box-ad-in">${native ? '' : `<b>जाहिरात (नमुना)</b><span>${label}</span>`}</div>`;

export const isNative = native;
