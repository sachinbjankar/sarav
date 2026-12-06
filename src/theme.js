// ॲपची रचना: 'laladiva' (नवीन, मूळ) किंवा 'sarav' (जुनी रचना, मी → सेटिंग्जमधून निवडता येते).
// दोन्ही रचना एकाच माहितीवर चालतात; फक्त रंग, लोगो व मांडणी बदलते.
import { APP } from './config.js';

const KEY = 'app-theme';

export function themeName() {
  try { return localStorage.getItem(KEY) === 'sarav' ? 'sarav' : 'laladiva'; } catch { return 'laladiva'; }
}
export const isLD = () => themeName() === 'laladiva';

export function setTheme(t) {
  try { localStorage.setItem(KEY, t === 'sarav' ? 'sarav' : 'laladiva'); } catch { /* खाजगी मोड */ }
  applyTheme();
}

export function applyTheme() {
  const ld = isLD();
  document.body.classList.toggle('ld', ld);
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', ld ? '#14213D' : '#1E2A5A');
  document.title = ld ? 'लालदिवा – MPSC, तलाठी व पोलीस भरती तयारी' : 'सराव – MPSC व पोलीस भरती प्रश्नमंजुषा';
}

export const brandName = () => (isLD() ? 'लालदिवा' : APP.name);
export const brandTag = () => (isLD() ? 'MPSC • तलाठी • पोलीस भरती' : 'स्पर्धा परीक्षेचा रोजचा सराव');

// लोगो: लाल दिव्याची अधिकारी गाडी (संकल्पना ३)
export const CAR_SVG = `<svg viewBox="22 20 156 156" aria-hidden="true">
<rect x="22" y="20" width="156" height="156" rx="34" fill="#FFF6E9"/>
<g stroke="#E63946" stroke-width="5" stroke-linecap="round" class="beam">
<line x1="84" y1="52" x2="72" y2="44"/><line x1="116" y1="52" x2="128" y2="44"/><line x1="100" y1="42" x2="100" y2="30"/>
<line x1="80" y1="64" x2="66" y2="62"/><line x1="120" y1="64" x2="134" y2="62"/></g>
<rect x="88" y="70" width="24" height="7" rx="2" fill="#7A0F14"/>
<path d="M91 70 Q91 50 100 50 Q109 50 109 70 Z" fill="#E63946"/>
<path d="M58 104 L72 76 H128 L142 104 Z" fill="#14213D"/>
<path d="M70 102 L80 82 H120 L130 102 Z" fill="#A8DADC"/>
<rect x="36" y="102" width="128" height="46" rx="14" fill="#14213D"/>
<circle cx="58" cy="124" r="9" fill="#FFB703"/><circle cx="142" cy="124" r="9" fill="#FFB703"/>
<rect x="82" y="118" width="36" height="12" rx="4" fill="#3D4F7A"/>
<rect x="46" y="146" width="22" height="16" rx="5" fill="#0B1428"/><rect x="132" y="146" width="22" height="16" rx="5" fill="#0B1428"/>
</svg>`;

/** लोगो: नवीन रचनेत गाडी, जुन्या रचनेत ‘स’. */
export const logoHtml = (cls = '') => (isLD() ? `<div class="logo ld-logo ${cls}">${CAR_SVG}</div>` : `<div class="logo ${cls}">स</div>`);
