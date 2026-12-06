// गुलाल थीम (रंगपंचमी रचना) तयार करते: src/style.css मधील सर्व रंग नवीन रंगसंगतीत बदलून
// फक्त body.ld खाली लागू होणारी src/gulal-colors.css फाइल बनवते. (body.ld = नवीन रचनेचा वर्ग; नाव जुने ठेवले.)
// जुनी (सराव) रचना जशीच्या तशी राहते. style.css बदलल्यावर पुन्हा चालवा:
//   node tools/gulal-theme.mjs
import fs from 'node:fs';
import postcss from 'postcss';

const SRC = new URL('../src/style.css', import.meta.url);
const OUT = new URL('../src/gulal-colors.css', import.meta.url);

// ---- रंग बदल ----
// निळा/नेव्ही → गडद शाई (#1E1B2E कुळ), नारिंगी → गुलाल गुलाबी (#D6266F), सोनेरी तसेच, हिरवा/लाल (बरोबर/चूक) तसेच.
function hexToRgb(h) {
  h = h.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hslToRgb([h, s, l]) {
  h /= 360;
  const f = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  if (!s) return [l, l, l].map((x) => Math.round(x * 255));
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map((x) => Math.round(x * 255));
}
function mapRgb(rgb) {
  let [h, s, l] = rgbToHsl(rgb);
  if (s < 0.12) return rgb; // राखाडी/पांढरा
  if (h >= 200 && h <= 255) { // निळा → गडद शाई
    h = 252;
    if (l < 0.4) { l *= 0.62; s = Math.min(s, 0.28); }
    else if (l < 0.7) { l *= 0.8; s = Math.min(s, 0.3); }
    else s *= 0.45;
    return hslToRgb([h, s, l]);
  }
  if (h >= 14 && h < 35 && s > 0.35) { // नारिंगी
    if (l > 0.8) return hslToRgb([338, Math.min(s, 0.85), l]); // फिकट छटा → फिकट गुलाबी
    return hslToRgb([336, Math.min(s, 0.72), Math.min(l * 0.88, 0.5)]); // गुलाल गुलाबी
  }
  return rgb;
}
const hex = (rgb) => '#' + rgb.map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
function mapColors(v) {
  return v
    .replace(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g, (m) => hex(mapRgb(hexToRgb(m))))
    .replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(,\s*[\d.]+\s*)?\)/g, (m, r, g, b, a) => {
      const [R, G, B] = mapRgb([+r, +g, +b]);
      return a ? `rgba(${R}, ${G}, ${B}${a})` : `rgb(${R}, ${G}, ${B})`;
    });
}
const COLOR_PROP = /^(color|background|background-color|background-image|border-color|border-(top|right|bottom|left)-color|box-shadow|text-shadow|fill|stroke|outline-color|-webkit-text-fill-color|caret-color|accent-color)$/;
const HAS_COLOR = /#[0-9a-fA-F]{3,6}\b|rgba?\(/;

// ---- निवडकांना body.ld जोडणे ----
function scope(sel) {
  sel = sel.trim();
  if (sel === ':root' || sel === 'html' || sel === 'body' || sel === 'html, body') return 'body.ld';
  if (sel.startsWith('body')) return 'body.ld' + sel.slice(4);
  if (sel.startsWith('html')) return 'body.ld' + sel.slice(4);
  return 'body.ld ' + sel;
}

const root = postcss.parse(fs.readFileSync(SRC, 'utf8'));
root.walkAtRules('keyframes', (a) => a.remove());
root.walkAtRules('font-face', (a) => a.remove());
root.walkComments((c) => c.remove());
root.walkRules((rule) => {
  rule.walkDecls((d) => {
    // रंगाचे गुणधर्म (बदललेले नसले तरी) ठेवतो — म्हणजे style.css मधील नंतरचे फिकट नियम
    // (उदा. background: transparent) आधीच्या गडद नियमांवर तसेच मात करतात.
    if (COLOR_PROP.test(d.prop)) { if (HAS_COLOR.test(d.value)) d.value = mapColors(d.value); return; }
    if (!HAS_COLOR.test(d.value)) { d.remove(); return; }
    const nv = mapColors(d.value);
    if (nv === d.value) d.remove(); else d.value = nv;
  });
  if (!rule.nodes.length) { rule.remove(); return; }
  rule.selectors = rule.selectors.map(scope);
});
root.walkAtRules((a) => { if (!a.nodes?.length) a.remove(); });

const head = '/* स्वयंचलित फाइल — हाताने बदलू नका. tools/gulal-theme.mjs ने तयार केली. */\n';
fs.writeFileSync(OUT, head + root.toString().replace(/\n{3,}/g, '\n\n'));
console.log('gulal-colors.css', fs.statSync(OUT).size, 'bytes');
