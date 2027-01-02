// AdMob सेटिंग्ज.
// खरे AdMob IDs (Sachiv Apps). App ID: android/app/src/main/res/values/strings.xml मधील admob_app_id.
// TESTING = true केल्यास फक्त नमुना जाहिराती दिसतात.

export const ADS = {
  TESTING: false,
  BANNER: 'ca-app-pub-4684655036811137/7823367193',
  // पानांच्या तळाशी असलेली जाहिरात-पट्टी. false = कोणत्याही पानावर नाही (चौकोनी, व्हिडिओ व बक्षीस जाहिरातींवर परिणाम नाही)
  BOTTOM_BANNER: false,
  INTERSTITIAL: 'ca-app-pub-4684655036811137/7631795507',
  REWARDED: 'ca-app-pub-4684655036811137/1066387158',
  // सोडवलेल्या किती प्रश्नांनंतर एक पूर्ण-स्क्रीन (व्हिडिओ) जाहिरात — चाचणी संपल्यावरच, मध्ये कधीच नाही
  QUESTIONS_PER_AD: 30,
  // रंग (रील्स): किती रील्स चालवल्यानंतर एक जाहिरात
  REELS_PER_AD: 6,
  // true = दर REELS_PER_AD रील्सनंतर फीडमध्येच चौकोनी जाहिरात (वर सरकवून पुढे जाता येते); false = जुनी पूर्ण-स्क्रीन
  REEL_BOX: true,
  // निकाल पानाच्या तळाशी चौकोनी जाहिरात
  RESULT_BOX: true,
  REEL_GAP_SEC: 180,
  // कोणत्याही दोन पूर्ण-स्क्रीन जाहिरातींमध्ये किमान अंतर (सेकंद)
  INTERSTITIAL_GAP_SEC: 150,
};

// गुलाल प्रीमियम (Google Play सदस्यता). Play Console मध्ये हेच IDs तयार करा:
// Monetize → Subscriptions → Product ID 'gulal_premium', base plan 'monthly' (₹29, दर महिन्याला नूतनीकरण)
export const PREMIUM = {
  PRICE: 29,
  PRODUCT: 'gulal_premium',
  PLAN: 'monthly',
};

// 🎓 गुलाल अकॅडमी: व्हिडिओ सर्व्हरचा पत्ता (cloud/academy). रिकामा असेल तर व्हिडिओ चालत नाहीत.
// सध्या अकॅडमी ₹२९ प्रीमियममध्येच. राज्यघटना विषय पूर्ण झाल्यावर ₹१५० ची योजना.
export const ACADEMY = { API: '' };

export const QUIZ = {
  PER_TEST: 10,
  SECONDS_PER_Q: 45,
  FREE_FIFTY_FIFTY: 1,
};

export const APP = {
  name: 'गुलाल',
  privacyUrl: 'https://sachinbjankar.github.io/sarav/privacy.html',
};

// Firebase (खाते व रँकिंगसाठी). console.firebase.google.com → प्रकल्प "Gulal" (gulal-b6de9, sachiv.app@gmail.com) → Web app ची config येथे टाका.
// apiKey रिकामी असेल तर अ‍ॅप "डेमो" मोडमध्ये चालते (खाती व रँकिंग फक्त त्याच फोनवर).
// या values गुप्त पासवर्ड नाहीत; माहितीचे संरक्षण firestore.rules करतात.
export const firebaseConfig = {
  apiKey: 'AIzaSyCKFByxwxhKmwSkxBM2ry_jFU3qmZGG6Bk',
  authDomain: 'gulal-b6de9.firebaseapp.com',
  projectId: 'gulal-b6de9',
  storageBucket: 'gulal-b6de9.firebasestorage.app',
  messagingSenderId: '7431675193',
  appId: '1:7431675193:web:11c4475bc2ab81136b5ce8',
};

// रँकिंग: प्रत्येक बरोबर उत्तराला किती गुण
export const POINTS_PER_CORRECT = 10;
