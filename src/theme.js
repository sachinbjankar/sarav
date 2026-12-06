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

// लोगो: ताटातील गुलालाचा ढीग व उधळलेली पूड (विजय रचना)
export const GULAL_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true">
<rect width="100" height="100" rx="28" fill="#FFF1F6"/>
<circle cx="30" cy="26" r="5" fill="#FF7A00"/><circle cx="50" cy="16" r="6" fill="#E3176B"/><circle cx="70" cy="24" r="4.5" fill="#B5179E"/>
<circle cx="40" cy="12" r="3" fill="#FFB300"/><circle cx="62" cy="11" r="3" fill="#FF5C8A"/><circle cx="22" cy="40" r="3" fill="#B5179E"/><circle cx="78" cy="38" r="3.5" fill="#FF7A00"/>
<path d="M22 66 Q30 34 50 32 Q70 34 78 66 Z" fill="#E3176B"/>
<path d="M36 50 Q44 38 52 38" stroke="#fff" stroke-opacity=".45" stroke-width="4" fill="none" stroke-linecap="round"/>
<ellipse cx="50" cy="70" rx="38" ry="10" fill="#FFB300"/><ellipse cx="50" cy="67" rx="30" ry="6" fill="#FFD54F"/>
</svg>`;

/** लोगो: नवीन रचनेत गुलाल, जुन्या रचनेत ‘स’. */
export const logoHtml = (cls = '') => (isLD() ? `<div class="logo ld-logo ${cls}">${GULAL_SVG}</div>` : `<div class="logo ${cls}">गु</div>`);
