// निकालापूर्वी निकाल — शेअर करण्यासाठी निकाल-कार्डाचे चित्र (1080×1350 PNG)
import { Capacitor } from '@capacitor/core';

const fontsReady = async () => { try { await Promise.all([document.fonts.load("800 80px 'Baloo 2'", 'गुलाल १'), document.fonts.load("600 40px 'Mukta'", 'गुलाल १')]); } catch (_) { /* फोनचा फॉन्ट */ } };

// d: { title, score, max, right, wrong, blank, rank, total } — आकडे आधीच मराठीत लिहिलेले मजकूर; frac: ०..१
export async function drawCard(d) {
  await fontsReady();
  const W = 1080, H = 1350; const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.textAlign = 'center';
  const B = "'Baloo 2','Mukta',sans-serif", M = "'Mukta','Baloo 2',sans-serif";
  const text = (t, x, y, f, col, max) => { g.font = f; g.fillStyle = col; if (max) { let s = parseFloat(f.match(/(\d+)px/)[1]); while (g.measureText(t).width > max && s > 20) { s -= 2; g.font = f.replace(/\d+px/, `${s}px`); } } g.fillText(t, x, y); };
  const box = (x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#E8388A'); bg.addColorStop(1, '#9C1450'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  text('गुलाल', W / 2, 130, `800 92px ${B}`, '#fff');
  text('निकालापूर्वी निकाल', W / 2, 200, `600 44px ${M}`, '#FFD66B');
  box(60, 250, W - 120, 880, 48, '#fff');
  text(d.title, W / 2, 335, `700 46px ${M}`, '#3A1428', W - 200);
  const cx = W / 2, cy = 590, R = 185; g.lineWidth = 34; g.lineCap = 'round';
  g.strokeStyle = '#F6E3EB'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
  const f = Math.max(0, Math.min(1, d.frac || 0));
  if (f > 0) { g.strokeStyle = '#D6246E'; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); g.stroke(); }
  text(d.score, cx, cy + 30, `800 120px ${B}`, '#D6246E', 290);
  text(`${d.max} पैकी गुण`, cx, cy + 88, `600 38px ${M}`, '#7A5567');
  [['बरोबर', d.right, '#138A52', '#E7F6EE'], ['चूक', d.wrong, '#C92A2A', '#FCEBEB'], ['सोडलेले', d.blank, '#6B5B66', '#F2EEF1']].forEach(([l, v, col, b], i) => {
    const x = 110 + i * 295; box(x, 840, 270, 140, 28, b); text(v, x + 135, 912, `800 64px ${B}`, col); text(l, x + 135, 958, `600 34px ${M}`, col);
  });
  text(d.rank ? `रँक #${d.rank}  •  ${d.total} विद्यार्थ्यांमध्ये` : 'तुमचे गुण किती? आत्ताच तपासा', cx, 1072, `700 44px ${M}`, '#3A1428', W - 200);
  text('Play Store वर शोधा: Gulal - MPSC, Talathi, Police', cx, 1215, `600 40px ${M}`, '#fff', W - 120);
  text('अंदाजित गुण • हा अधिकृत निकाल नाही', cx, 1280, `500 32px ${M}`, '#FFD9E8');
  return c;
}

// true = चित्र शेअर झाले / शेअर पत्रक उघडले; false = चित्र जमले नाही (मजकूर पाठवा)
export async function shareCard(d, msg) {
  let c; try { c = await drawCard(d); } catch (_) { return false; }
  if (Capacitor.isNativePlatform()) {
    let uri;
    try {
      const { Filesystem, Directory } = await import('@capacitor/filesystem');
      uri = (await Filesystem.writeFile({ path: 'gulal-nikal.png', data: c.toDataURL('image/png').split(',')[1], directory: Directory.Cache })).uri;
    } catch (_) { return false; }
    if (!uri) return false;
    const { Share } = await import('@capacitor/share');
    try { await Share.share({ text: msg, files: [uri] }); } catch (e) { if (!/cancel/i.test(String(e?.message || e))) return false; }
    return true;
  }
  const blob = await new Promise((r) => c.toBlob(r, 'image/png')); if (!blob) return false;
  const file = new File([blob], 'gulal-nikal.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: msg }); } catch (e) { if (e?.name !== 'AbortError') return false; } return true; }
  return false;
}
