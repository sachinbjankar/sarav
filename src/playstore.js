// Google Play: अ‍ॅपमधूनच रेटिंग विचारणे (In-App Review) व नवीन आवृत्ती आल्यास अपडेट (In-App Updates).
// फक्त Android अ‍ॅपमध्ये चालते; वेब पूर्वावलोकनात काहीही होत नाही.
import { Capacitor } from '@capacitor/core';

const native = () => Capacitor.isNativePlatform();
const KEY = 'sarav-review';
const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const put = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };

// चांगल्या अनुभवानंतरच (≥७०% गुण किंवा ५ दिवसांची मालिका) रेटिंग विचारणे.
// दुसऱ्या चांगल्या अनुभवानंतर पहिल्यांदा; त्यानंतर किमान ६० दिवसांनी पुन्हा. (Play स्वतःही मर्यादा ठेवते.)
export async function maybeAskReview() {
  const st = get();
  st.good = (st.good || 0) + 1;
  const due = st.good >= 2 && (!st.last || Date.now() - st.last > 60 * 864e5);
  if (!due) return put(st);
  st.last = Date.now(); put(st);
  if (!native()) return;
  try { const { InAppReview } = await import('@capacitor-community/in-app-review'); await InAppReview.requestReview(); } catch (_) { /* Play उपलब्ध नाही */ }
}

// अ‍ॅप सुरू झाल्यावर: नवीन आवृत्ती असल्यास मागे डाउनलोड (flexible); महत्त्वाचे अपडेट (priority ≥ ४) लगेच.
export async function checkForUpdate(confirmBox) {
  if (!native()) return;
  try {
    const { AppUpdate, AppUpdateAvailability, FlexibleUpdateInstallStatus } = await import('@capawesome/capacitor-app-update');
    const info = await AppUpdate.getAppUpdateInfo();
    if (info.updateAvailability !== AppUpdateAvailability.UPDATE_AVAILABLE) return;
    if (info.immediateUpdateAllowed && (info.updatePriority || 0) >= 4) { await AppUpdate.performImmediateUpdate(); return; }
    if (!info.flexibleUpdateAllowed) return;
    await AppUpdate.addListener('onFlexibleUpdateStateChange', async (s) => {
      if (s.installStatus !== FlexibleUpdateInstallStatus.DOWNLOADED) return;
      if (await confirmBox('सरावची नवीन आवृत्ती डाउनलोड झाली आहे. आत्ताच सुरू करायची?', 'हो, अपडेट करा', 'नंतर')) await AppUpdate.completeFlexibleUpdate();
    });
    await AppUpdate.startFlexibleUpdate();
  } catch (_) { /* Play Store नसलेल्या फोनवर दुर्लक्ष */ }
}
