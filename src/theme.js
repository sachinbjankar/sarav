// ॲपची रचना: 'gulal' (नवीन ‘रंगपंचमी’ रचना, मूळ) किंवा 'sarav' (जुनी रचना, मी → सेटिंग्जमधून निवडता येते).
// दोन्ही रचना एकाच माहितीवर चालतात; फक्त रंग, लोगो व मांडणी बदलते.
// नवीन रचनेसाठी body वर 'ld' वर्ग लागतो (आधीच्या लालदिवा रचनेपासूनचे नाव; CSS मध्ये body.ld).
import { APP } from './config.js';

const KEY = 'app-theme';

export function themeName() {
  try { return localStorage.getItem(KEY) === 'sarav' ? 'sarav' : 'gulal'; } catch { return 'gulal'; }
}
export const isLD = () => themeName() === 'gulal';

export function setTheme(t) {
  try { localStorage.setItem(KEY, t === 'sarav' ? 'sarav' : 'gulal'); } catch { /* खाजगी मोड */ }
  applyTheme();
}

export function applyTheme() {
  const ld = isLD();
  document.body.classList.toggle('ld', ld);
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', ld ? '#FFFFFF' : '#1E2A5A');
  document.title = ld ? 'गुलाल – सरकारी नोकरीचा खरा साथी' : 'सराव – MPSC व पोलीस भरती प्रश्नमंजुषा';
}

export const brandName = () => (isLD() ? 'गुलाल' : APP.name);
export const TAGLINE = 'सरकारी नोकरीचा खरा साथी';
export const brandTag = () => (isLD() ? TAGLINE : 'स्पर्धा परीक्षेचा रोजचा सराव');

// लोगो: गुलाबी चौकोनात पांढरी टिक वर जाणाऱ्या झेंडू-पिवळ्या बाणात (अंतिम, डिसेंबर 2026)
// रंग: गुलाल मॅजेंटा #D6246E • झेंडू #FFB400 • पांढरी टिक
export const GULAL_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true">
<rect width="100" height="100" rx="23" fill="#D6246E"/>
<path d="M22 53 L41 71 L64 48" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M57.8 36.4 L81.2 28.9 L75.7 54 Z" fill="#FFB400" stroke="#FFB400" stroke-width="3" stroke-linejoin="round"/>
</svg>`;

/** लोगो: नवीन रचनेत गुलाल, जुन्या रचनेत ‘स’. */
export const logoHtml = (cls = '') => (isLD() ? `<div class="logo ld-logo ${cls}">${GULAL_SVG}</div>` : `<div class="logo ${cls}">गु</div>`);
