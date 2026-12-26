// ---------- 🎁 साप्ताहिक बक्षीस ----------
// साप्ताहिक LIVE टेस्टचा पहिलाच प्रयत्न स्पर्धेत धरला जातो. सर्वाधिक निव्वळ गुण (समान असल्यास कमी वेळ) → विजेता.
// चिठ्ठी/लॉटरी नाही, प्रवेश शुल्क नाही. तपासणी व विजेता: scripts/weekly_prize.py (GitHub Action, दर सोमवारी).
// चालू/बंद, रक्कम व बक्षीस: public/prize.json (GitHub main वरून; ॲप अपडेट नको).
import './prize.css';
import { weekIndex } from './backend-common.js';

const LS = 'gulal.prize';
const MAIL = 'sachiv.app@gmail.com';

// स्वतः काढलेले साधे पुस्तक (कोणत्याही खऱ्या पुस्तकाचे मुखपृष्ठ नाही)
const BOOK = `<svg class="pz-book" viewBox="0 0 120 112" aria-hidden="true"><ellipse cx="60" cy="104" rx="42" ry="5" fill="#000" opacity=".16"/>
<path d="M22 24 78 10a5 5 0 0 1 6 4l14 62a5 5 0 0 1-4 6L40 96z" fill="#C98A00"/><path d="M34 88 90 74l5 11a4 4 0 0 1-3 5L42 101a8 8 0 0 1-8-13z" fill="#FFF8E6"/><path d="M38 92l53-13M40 96l53-13" stroke="#E2CFA0" stroke-width="1.6"/>
<path d="M20 28a7 7 0 0 1 5-8L76 8a5 5 0 0 1 6 4l14 60a4 4 0 0 1-3 5L40 90a8 8 0 0 0-6 9z" fill="#FFC02E"/><path d="M20 28a7 7 0 0 1 5-8l5-1 16 69-6 2a8 8 0 0 0-6 9z" fill="#F2A200"/>
<path d="m58 28 4.800 7.600 8.900-1.500-5.700 7 4.200 8-8.400-3.300-6.300 6.500.500-9-8.100-4 8.700-2.300z" fill="#fff"/><path d="m50 66 32-7.500M52.500 74l24-5.600" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>
<path d="m84 5 10-2 5 24-6-3-4 5z" fill="#D6246E"/></svg>`;

export function createPrize(d) {
  const { mr, esc, ic, i3d, backend } = d;
  const rd = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (_) { return {}; } };
  const wr = (x) => { try { localStorage.setItem(LS, JSON.stringify({ ...rd(), ...x })); } catch (_) { /* जागा नाही */ } };
  let conf = rd().conf || null; let win = rd().win || null; let asked = false; let sending = false;

  const on = () => !!conf?.on && Date.now() >= new Date(`${conf.from}T00:00:00+05:30`).getTime();
  const hasWin = () => win && win.w >= weekIndex() - 1 && win.name;
  async function load() {
    if (asked) return; asked = true;
    const l = await d.localJson('prize.json'); if (!conf && l) conf = l;
    const r = await d.remoteJson('prize.json', 60); if (r?.v) { conf = r; wr({ conf: r }); }
    if (!on()) return;
    try { win = (await backend.prizeWinner(weekIndex() - 1)) || null; wr({ win }); } catch (_) { /* ऑफलाइन */ }
    if (['home', 'prize'].includes(d.view())) d.render();
    flush();
  }

  // पेपर सुरू होताना: या आठवड्याचा पहिलाच प्रयत्न असेल तरच स्पर्धेसाठी खूण
  function start(quiz, firstTry) { if (on() && firstTry && !rd().sent?.[weekIndex()] && !(rd().pend?.w === weekIndex())) quiz.prize = weekIndex(); }
  function submit(quiz) {
    if (!quiz.prize) return;
    const ans = quiz.answers.map((a) => (a && a.choice >= 0 ? a.choice : '-')).join('');
    wr({ pend: { w: quiz.prize, exam: quiz.exam, net: quiz.net, total: quiz.items.length, secs: quiz.secs, ids: quiz.items.map((x) => x.q.id.replace(/^pyq:/, '')).join(','), ans } });
    flush();
  }
  async function flush() {
    const p = rd().pend; if (!p || sending) return;
    if (p.w !== weekIndex()) { wr({ pend: null, late: p.w }); return; }
    if (!d.user()) return;
    sending = true;
    let st = '';
    try { const r = await backend.prizeSubmit({ ...p, name: d.playerName(), dist: d.playerDist(), dev: d.deviceId() }); st = r?.ok ? 'ok' : r?.reason || 'err'; } catch (_) { st = 'err'; }
    sending = false;
    if (st !== 'err') wr({ pend: null, sent: { [p.w]: { st, net: p.net, total: p.total } } });
    if (['result', 'prize', 'home'].includes(d.view())) d.render();
  }

  const mine = () => rd().sent?.[weekIndex()];
  // मुख्य पानावरील ओळ
  function homeRow() {
    if (!on()) return '';
    const me = d.user()?.uid;
    const won = hasWin() && win.uid === me;
    const sub = won ? 'बक्षीस कसे मिळवायचे ते पाहा' : hasWin() ? `मागील विजेता: ${esc(win.name)}${win.dist ? `, ${esc(win.dist)}` : ''}` : 'LIVE टेस्टमध्ये पहिला क्रमांक मिळवा';
    return `<button class="pz-row" data-act="pz-open">${BOOK}<span class="grow"><i>${won ? 'अभिनंदन!' : 'या आठवड्याचे बक्षीस'}</i><b>${won ? `तुम्ही ${esc(conf.what)} जिंकलात` : esc(conf.what)}</b><small>${sub}</small></span>${ic('chev')}</button>`;
  }
  // निकाल पानावरील ओळ
  function resultCard(quiz) {
    if (!quiz?.prize) return '';
    const s = rd().sent?.[quiz.prize];
    if (s?.st === 'ok') return `<div class="pz-note ok">${ic('check', 'il')} तुमचे गुण बक्षीस स्पर्धेत नोंदले. विजेता सोमवारी जाहीर होईल.</div>`;
    if (s?.st === 'device') return `<div class="pz-note">${ic('info', 'il')} या फोनवरून या आठवड्याची नोंद आधीच झाली आहे.</div>`;
    if (s) return `<div class="pz-note">${ic('info', 'il')} या खात्याची या आठवड्याची नोंद आधीच झाली आहे.</div>`;
    if (!d.user()) return `<button class="pz-note act" data-act="tab" data-v="auth">${ic('trophy', 'il')} बक्षीस स्पर्धेत भाग घेण्यासाठी रविवारपर्यंत खाते तयार करा ›</button>`;
    return `<button class="pz-note act" data-act="pz-send">${ic('send', 'il')} ${sending ? 'गुण पाठवत आहे…' : 'गुण पाठवले गेले नाहीत. पुन्हा पाठवा ›'}</button>`;
  }

  function view() {
    const c = conf || {}; const me = d.user()?.uid; const m = mine(); const pend = rd().pend;
    const st = m?.st === 'ok' ? `तुमची नोंद झाली: ${mr(m.net)}/${mr(m.total)} गुण.` : m ? 'या आठवड्याची नोंद आधीच झाली आहे.' : pend ? (d.user() ? 'गुण पाठवायचे आहेत.' : 'खाते तयार केल्यावर तुमचे गुण नोंदले जातील.') : '';
    const isMe = hasWin() && win.uid === me;
    const body = encodeURIComponent(`मी गुलाल साप्ताहिक बक्षीस जिंकले आहे.\nआठवडा: ${win?.w}\nओळख क्रमांक: ${me}\nपूर्ण नाव:\nफोन:\nपत्ता व पिनकोड:`);
    return `<header class="gh-hd"><button class="gh-back" data-act="back" aria-label="मागे">${ic('back')}</button><div class="grow"><h1>साप्ताहिक बक्षीस</h1><p>LIVE टेस्टचा पहिला क्रमांक</p></div></header>
    <main class="wrap pz">
      ${!on() ? '<p class="pz-empty">सध्या बक्षीस स्पर्धा चालू नाही.</p>' : `
      ${isMe ? `<section class="pz-me"><h2>अभिनंदन! तुम्ही जिंकलात</h2><p>तुमच्या खात्याच्या ईमेलवरून आम्हाला लिहा. ७ दिवसांत संपर्क करा.</p><a class="btn primary" href="mailto:${MAIL}?subject=${encodeURIComponent('गुलाल साप्ताहिक बक्षीस')}&body=${body}">ईमेल पाठवा</a></section>` : ''}
      <section class="pz-hero">${BOOK}<span>दर आठवड्याला एक विजेता</span><b>${esc(c.what)}</b><p>${esc(c.sub || '')}</p>
        ${st ? `<p class="pz-st">${ic('check', 'il')} ${st}</p>` : '<button class="pz-go" data-act="wm-start">LIVE टेस्ट द्या</button>'}</section>
      <ol class="pz-steps"><li>${ic('pen')}<b>टेस्ट द्या</b><small>१०० प्रश्न, पहिलाच प्रयत्न</small></li><li>${ic('trophy')}<b>पहिले या</b><small>सर्वाधिक निव्वळ गुण</small></li><li>${ic('gift')}<b>पुस्तक मिळवा</b><small>विजेता दर सोमवारी</small></li></ol>
      ${hasWin() && !isMe ? `<section class="pz-card pz-win">${ic('crown')}<div class="grow"><small>मागील आठवड्याचा विजेता</small><b>${esc(win.name)}</b><small>${win.dist ? `${esc(win.dist)} • ` : ''}${mr(win.net)}/${mr(win.total)} गुण</small></div></section>` : ''}
      <section class="pz-card"><h2>नियम</h2><ol class="pz-rules">
        <li>साप्ताहिक LIVE टेस्टचा तुमचा <b>पहिलाच प्रयत्न</b> धरला जातो. सोमवार ते रविवार रात्री १२ पर्यंत द्या.</li>
        <li>सर्व परीक्षांमधून सर्वाधिक <b>निव्वळ गुण</b> मिळवणारा विजेता. गुण समान असल्यास कमी वेळ घेणारा.</li>
        <li>निवड फक्त गुणांवर होते. चिठ्ठी किंवा लॉटरी नाही. कोणतेही शुल्क नाही; प्रीमियम घेणेही आवश्यक नाही.</li>
        <li>गुलाल खाते हवे. एक व्यक्ती, एक खाते, एक फोन.</li>
        <li>${mr(Math.round((c.minSecs || 600) / 60))} मिनिटांपेक्षा कमी वेळात दिलेला पेपर धरला जात नाही. गैरप्रकार आढळल्यास नोंद रद्द होते व पुढच्या क्रमांकाला संधी मिळते.</li>
        <li>विजेत्याचे नाव व जिल्हा ॲपमध्ये दिसेल. विजेत्याने ७ दिवसांत संपर्क करावा.</li>
        <li>विजेता १८ वर्षांखालील असल्यास बक्षीस पालकांमार्फत दिले जाईल.</li>
        <li>ही स्पर्धा गुलाल ॲप आयोजित करते. Google या स्पर्धेचा प्रायोजक नाही व तिच्याशी संबंधित नाही.</li>
      </ol></section>`}
    </main>${d.tabbar()}`;
  }
  function click(act) {
    if (act === 'pz-open') { d.go('prize'); return true; }
    if (act === 'pz-send') { flush(); d.render(); return true; }
    return false;
  }
  return { load, start, submit, flush, homeRow, resultCard, view, click };
}
