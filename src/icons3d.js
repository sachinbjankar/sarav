// गुलाल ‘रंगपंचमी’ रचनेसाठी मऊ 3D शैलीतील वैशिष्ट्य-चिन्हे (SVG).
// प्रत्येक चिन्ह: खाली मऊ सावली, रंगीत ग्रेडियंट अंग, वर पांढरा चकाकी पट्टा.
// वापर: i3d('target') → <span class="i3d">…svg…</span>

const G = (id, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const SH = '<ellipse cx="32" cy="58" rx="20" ry="3.6" fill="#1E1B2E" opacity=".13"/>';

const ICONS = {
  // रोजची प्रश्नमंजुषा: नेम व बाण
  target: `<defs>${G('t3a', '#FF7AA8', '#E0115F')}${G('t3b', '#FFFFFF', '#F3E8EE')}${G('t3c', '#FFD54F', '#FF9800', 1, 1)}</defs>${SH}
    <circle cx="30" cy="33" r="22" fill="url(#t3a)"/><circle cx="30" cy="33" r="16" fill="url(#t3b)"/><circle cx="30" cy="33" r="10.5" fill="url(#t3a)"/><circle cx="30" cy="33" r="5" fill="#fff"/>
    <path d="M14 22 A18 18 0 0 1 26 15" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M31 32 L52 11" stroke="#5B3A1E" stroke-width="3" stroke-linecap="round"/><path d="M50 9 l7 -2 -2 7 -5 1 z" fill="url(#t3c)"/><path d="M47 11 l6 -6 M49 13 l6 -6" stroke="#FFB300" stroke-width="2.4" stroke-linecap="round"/>`,

  // LIVE टेस्ट: स्टॉपवॉच
  watch: `<defs>${G('w3a', '#8E7BFF', '#5B2FD6')}${G('w3b', '#FFFFFF', '#EDE9FB')}</defs>${SH}
    <rect x="27" y="4" width="10" height="7" rx="2.5" fill="#FFB300"/><rect x="44" y="11" width="7" height="5" rx="2" transform="rotate(40 47 13)" fill="#FFB300"/>
    <circle cx="32" cy="34" r="21" fill="url(#w3a)"/><circle cx="32" cy="34" r="15.5" fill="url(#w3b)"/>
    <path d="M32 34 V23" stroke="#1E1B2E" stroke-width="3" stroke-linecap="round"/><path d="M32 34 L40 39" stroke="#FF4F8B" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="34" r="2.6" fill="#1E1B2E"/>
    <path d="M17 26 A16 16 0 0 1 24 18" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="48" r="7" fill="#FF3B5C" stroke="#fff" stroke-width="2.5"/><circle cx="50" cy="48" r="2.4" fill="#fff"/>`,

  // मागील पेपर: कागदांचा गठ्ठा व पेन्सिल
  paper: `<defs>${G('p3a', '#FFFFFF', '#F1ECE3')}${G('p3b', '#FFC857', '#FF8A00', 1, 0)}</defs>${SH}
    <rect x="15" y="10" width="30" height="40" rx="5" transform="rotate(-9 30 30)" fill="#FFE0B2"/>
    <rect x="19" y="8" width="30" height="42" rx="5" fill="url(#p3a)" stroke="#EADFCF" stroke-width="1.2"/>
    <path d="M24 18 H42 M24 24 H44 M24 30 H40 M24 36 H43" stroke="#C9BCA8" stroke-width="2.4" stroke-linecap="round"/>
    <rect x="24" y="40" width="9" height="5" rx="2" fill="#FF4F8B"/>
    <g transform="rotate(38 46 40)"><rect x="40" y="22" width="9" height="30" rx="3" fill="url(#p3b)"/><path d="M40 52 L44.5 60 L49 52 Z" fill="#F5D0A9"/><path d="M43 57 L44.5 60 L46 57 Z" fill="#3A2A1A"/><rect x="40" y="20" width="9" height="5" rx="2" fill="#FF7AA8"/></g>`,

  // विषयवार सराव: पुस्तकांचा ढीग
  books: `<defs>${G('b3a', '#9D7BFF', '#6A3DE8', 1, 0)}${G('b3b', '#FFCA4F', '#FF9A00', 1, 0)}${G('b3c', '#3DD68C', '#14A060', 1, 0)}</defs>${SH}
    <rect x="12" y="42" width="40" height="11" rx="3.5" fill="url(#b3c)"/><rect x="14" y="44.5" width="34" height="2.2" rx="1" fill="#fff" opacity=".7"/>
    <rect x="16" y="30" width="36" height="11" rx="3.5" fill="url(#b3b)"/><rect x="18" y="32.5" width="30" height="2.2" rx="1" fill="#fff" opacity=".7"/>
    <rect x="10" y="18" width="38" height="11" rx="3.5" fill="url(#b3a)" transform="rotate(-6 29 23)"/><rect x="12" y="20.5" width="30" height="2.2" rx="1" fill="#fff" opacity=".7" transform="rotate(-6 29 23)"/>
    <path d="M40 8 l2 5 5 .6 -3.8 3.4 1.2 5 -4.4 -2.6 -4.4 2.6 1.2 -5 -3.8 -3.4 5 -.6z" fill="#FF4F8B"/>`,

  // तयारी व अभ्यासक्रम: क्लिपबोर्ड व खुणा
  clip: `<defs>${G('c3a', '#5FD3A0', '#18A35C')}${G('c3b', '#FFFFFF', '#EEF7F1')}</defs>${SH}
    <rect x="13" y="9" width="38" height="46" rx="7" fill="url(#c3a)"/><rect x="18" y="15" width="28" height="36" rx="4" fill="url(#c3b)"/>
    <rect x="24" y="5" width="16" height="9" rx="3.5" fill="#1E1B2E"/><circle cx="32" cy="9" r="2" fill="#FFB300"/>
    <path d="M22 24 l3 3 5 -6" stroke="#18A35C" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M33 24 H42" stroke="#C7DCCF" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M22 35 l3 3 5 -6" stroke="#18A35C" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M33 35 H42" stroke="#C7DCCF" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="25.5" cy="45" r="3" fill="none" stroke="#FF4F8B" stroke-width="2.4"/><path d="M33 45 H42" stroke="#C7DCCF" stroke-width="2.6" stroke-linecap="round"/>`,

  // निकालापूर्वी निकाल: चषक
  trophy: `<defs>${G('r3a', '#FFE082', '#FFA000')}${G('r3b', '#FFCA28', '#E08600')}</defs>${SH}
    <path d="M18 14 H10 a3 3 0 0 0 -3 3 c0 9 6 15 13 15" stroke="#FFB300" stroke-width="4" fill="none"/><path d="M46 14 H54 a3 3 0 0 1 3 3 c0 9 -6 15 -13 15" stroke="#FFB300" stroke-width="4" fill="none"/>
    <path d="M17 9 H47 V24 a15 15 0 0 1 -30 0 Z" fill="url(#r3a)"/><path d="M22 12 V24 a10 10 0 0 0 4 8" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="28" y="38" width="8" height="8" fill="url(#r3b)"/><rect x="20" y="46" width="24" height="8" rx="3" fill="#7B2FF7"/><rect x="24" y="48.5" width="16" height="2.4" rx="1" fill="#fff" opacity=".6"/>
    <path d="M32 15 l2.3 4.7 5.2 .8 -3.8 3.6 .9 5.1 -4.6 -2.4 -4.6 2.4 .9 -5.1 -3.8 -3.6 5.2 -.8z" fill="#fff"/>`,

  // परीक्षा: कॅलेंडर व खूण
  cal: `<defs>${G('k3a', '#6FA8FF', '#2F6BE0')}${G('k3b', '#FFFFFF', '#EEF3FC')}</defs>${SH}
    <rect x="8" y="12" width="42" height="40" rx="8" fill="url(#k3a)"/><rect x="12" y="22" width="34" height="26" rx="4" fill="url(#k3b)"/>
    <rect x="17" y="6" width="5" height="12" rx="2.5" fill="#C9D4E8" stroke="#fff" stroke-width="1.5"/><rect x="36" y="6" width="5" height="12" rx="2.5" fill="#C9D4E8" stroke="#fff" stroke-width="1.5"/>
    <rect x="16" y="26" width="7" height="6" rx="1.6" fill="#FF8A00"/><rect x="26" y="26" width="7" height="6" rx="1.6" fill="#BFD3F5"/><rect x="36" y="26" width="7" height="6" rx="1.6" fill="#BFD3F5"/>
    <rect x="16" y="36" width="7" height="6" rx="1.6" fill="#BFD3F5"/><rect x="26" y="36" width="7" height="6" rx="1.6" fill="#FF8A00"/>
    <path d="M36 42 l7 7 14 -17" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 42 l7 7 14 -17" stroke="#2FC06A" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,

  // जतन केलेले: तारा
  star: `<defs>${G('s3a', '#FFE082', '#FFA000')}</defs>${SH}
    <path d="M32 6 l7.6 15.4 17 2.5 -12.3 12 2.9 16.9 -15.2 -8 -15.2 8 2.9 -16.9 -12.3 -12 17 -2.5z" fill="url(#s3a)" stroke="#F59E0B" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M24 22 l5 -9" stroke="#fff" stroke-opacity=".75" stroke-width="3.2" stroke-linecap="round"/>`,

  // चुकलेले पुन्हा: गोल बाण
  redo: `<defs>${G('d3a', '#FF8FB1', '#E0306F')}</defs>${SH}
    <circle cx="32" cy="32" r="22" fill="url(#d3a)"/>
    <path d="M42 26 A12 12 0 1 0 43 37" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M36 22 L45 25 L42 33 Z" fill="#fff"/>
    <path d="M17 25 A16 16 0 0 1 24 16" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  // चालू घडामोडी: वर्तमानपत्र
  news: `<defs>${G('n3a', '#5FD39A', '#18A35E')}${G('n3b', '#FFFFFF', '#EEF6F1')}</defs>${SH}
    <rect x="10" y="10" width="40" height="44" rx="7" fill="url(#n3a)"/><rect x="14" y="14" width="32" height="36" rx="4" fill="url(#n3b)"/>
    <rect x="18" y="19" width="24" height="6" rx="2" fill="#18A35E"/><rect x="18" y="29" width="11" height="10" rx="2" fill="#FFB400"/>
    <rect x="32" y="29" width="10" height="3" rx="1.5" fill="#C5DDD0"/><rect x="32" y="35" width="10" height="3" rx="1.5" fill="#C5DDD0"/><rect x="18" y="42" width="24" height="3" rx="1.5" fill="#C5DDD0"/>
    <path d="M50 22 h6 a3 3 0 0 1 3 3 v22 a6 6 0 0 1 -6 6 h-3z" fill="#139152"/><path d="M14 16 l6 -1" stroke="#fff" stroke-opacity=".8" stroke-width="2.4" stroke-linecap="round"/>`,

  // खेळा व शिका: गेम कंट्रोलर
  game: `<defs>${G('g3a', '#A98BFF', '#6B3FD6')}</defs>${SH}
    <path d="M14 22 h36 a10 10 0 0 1 10 11 l-2 12 a6 6 0 0 1 -10 3 l-6 -6 h-20 l-6 6 a6 6 0 0 1 -10 -3 l-2 -12 a10 10 0 0 1 10 -11z" fill="url(#g3a)"/>
    <rect x="17" y="30" width="4" height="12" rx="2" fill="#fff"/><rect x="13" y="34" width="12" height="4" rx="2" fill="#fff"/>
    <circle cx="44" cy="31" r="3.2" fill="#FFB400"/><circle cx="50" cy="37" r="3.2" fill="#FF5C8A"/>
    <path d="M18 25 h10" stroke="#fff" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round"/>`,

  // टायपिंग: कीबोर्ड
  keys: `<defs>${G('y3a', '#7DB4FF', '#2F6BE0')}${G('y3b', '#FFFFFF', '#E6EEFB')}</defs>${SH}
    <rect x="6" y="18" width="52" height="32" rx="8" fill="url(#y3a)"/>
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="${11 + i * 9}" y="23" width="7" height="6" rx="1.6" fill="url(#y3b)"/>`).join('')}
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="${11 + i * 9}" y="32" width="7" height="6" rx="1.6" fill="url(#y3b)"/>`).join('')}
    <rect x="18" y="41" width="28" height="5" rx="2" fill="#FFB400"/>
    <path d="M10 21 h10" stroke="#fff" stroke-opacity=".6" stroke-width="2.2" stroke-linecap="round"/>`,
  // ज्ञान रील्स: फोनवर प्ले बटण
  reel: `<defs>${G('rl3a', '#FF7AA8', '#D6246E')}${G('rl3b', '#FFFFFF', '#FDE8F0')}</defs>${SH}
    <rect x="16" y="6" width="32" height="52" rx="8" fill="url(#rl3a)"/><rect x="19" y="11" width="26" height="40" rx="4" fill="url(#rl3b)"/>
    <path d="M28 23 l12 8 -12 8z" fill="#D6246E"/><rect x="28" y="53.5" width="8" height="2" rx="1" fill="#fff" opacity=".8"/>
    <circle cx="49" cy="14" r="7" fill="#FFB400"/><path d="M46.5 14 h5 M49 11.5 v5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    <path d="M21 14 h8" stroke="#fff" stroke-opacity=".8" stroke-width="2" stroke-linecap="round"/>`,
  // मित्र मंडळ: गुलाबी पाटीवर दोन मित्र
  castle: `<defs>${G('cs3a', '#FFB45C', '#E2691B')}${G('cs3b', '#8A4B2A', '#4E2412')}</defs>${SH}<path d="M8 55 L20 30 h24 L56 55 z" fill="url(#cs3b)"/><path d="M15 46 V20 h6 v5 h5 v-5 h12 v5 h5 v-5 h6 v26 z" fill="url(#cs3a)"/><path d="M26 46 v-9 a6 6 0 0 1 12 0 v9 z" fill="#4E2412"/><path d="M32 20 V6" stroke="#4E2412" stroke-width="2.6" stroke-linecap="round"/><path d="M33 6 L47 10.5 L33 15 z" fill="#FF7A00"/><path d="M19 29 h9" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>`,
  mandal: `<defs>${G('md3a', '#FF7AA8', '#D6246E')}</defs>${SH}<rect x="9" y="9" width="46" height="44" rx="15" fill="url(#md3a)"/><path d="M17 17 h18" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>
    <circle cx="25" cy="29" r="6" fill="#fff"/><circle cx="40" cy="29" r="6" fill="#FFE3EE"/><path d="M14 46c1-7 6-10 11-10s10 3 11 10z" fill="#fff"/><path d="M30 46c1-7 5-10 10-10s9 3 10 10z" fill="#FFE3EE"/>`,
  // रँकिंग: निळ्या पाटीवर वाढते खांब
  chart: `<defs>${G('ch3a', '#8AB4FF', '#3D5BD9')}</defs>${SH}<rect x="9" y="9" width="46" height="44" rx="15" fill="url(#ch3a)"/><path d="M17 17 h18" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>
    <rect x="18" y="34" width="6" height="12" rx="2" fill="#fff"/><rect x="29" y="25" width="6" height="21" rx="2" fill="#fff"/><rect x="40" y="18" width="6" height="28" rx="2" fill="#FFD54F"/>`,
  // खेळ: वीज, कोडे, भवन, नकाशा
  bolt: `<defs>${G('bolt3a', '#FFD54F', '#F08C00')}</defs>${SH}<rect x="9" y="9" width="46" height="44" rx="15" fill="url(#bolt3a)"/><path d="M17 17 h18" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>
    <path d="M35 15 L20 35 h10 l-3 13 L44 27 H33 z" fill="#fff"/>`,
  puzzle: `<defs>${G('puzzle3a', '#B79CFF', '#6A3BE0')}</defs>${SH}<rect x="9" y="9" width="46" height="44" rx="15" fill="url(#puzzle3a)"/><path d="M17 17 h18" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>
    <path d="M19 23 h8 a5 5 0 1 1 9 0 h9 v8 a5 5 0 1 1 0 9 v7 H19 z" fill="#fff"/>`,
  bhavan: `<defs>${G('bhavan3a', '#7FD9B0', '#168A55')}</defs>${SH}<rect x="9" y="9" width="46" height="44" rx="15" fill="url(#bhavan3a)"/><path d="M17 17 h18" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>
    <path d="M16 29 L32 18 L48 29 z" fill="#fff"/><path d="M20 32 h4 v10 h-4z M30 32 h4 v10 h-4z M40 32 h4 v10 h-4z" fill="#fff"/><rect x="17" y="43.500" width="30" height="4" rx="2" fill="#fff"/>`,
  map: `<defs>${G('map3a', '#8AB4FF', '#3D5BD9')}</defs>${SH}<rect x="9" y="9" width="46" height="44" rx="15" fill="url(#map3a)"/><path d="M17 17 h18" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>
    <path d="M17 24 l10 -4 10 4 10 -4 v22 l-10 4 -10 -4 -10 4 z" fill="#fff"/><path d="M27 20 v22 M37 24 v22" stroke="#8AB4FF" stroke-width="2"/><circle cx="32" cy="31" r="4" fill="#D6246E"/>`,
  // प्रीमियम: सोनेरी पाटीवर मुकुट
  crown: `<defs>${G('cr3a', '#FFD54F', '#F08C00')}</defs>${SH}<rect x="9" y="9" width="46" height="44" rx="15" fill="url(#cr3a)"/><path d="M17 17 h18" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>
    <path d="M17 41 L19 24 L27 32 L32 20 L37 32 L45 24 L47 41 Z" fill="#fff"/><rect x="17" y="42" width="30" height="4" rx="2" fill="#fff"/>`,
};

export const i3d = (name, cls = '') => `<span class="i3d ${cls}"><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[name] || ''}</svg></span>`;
