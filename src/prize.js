// ---------- 🎁 साप्ताहिक बक्षीस ----------
// साप्ताहिक LIVE टेस्टचा पहिलाच प्रयत्न स्पर्धेत धरला जातो. सर्वाधिक निव्वळ गुण (समान असल्यास कमी वेळ) → विजेता.
// चिठ्ठी/लॉटरी नाही, प्रवेश शुल्क नाही. तपासणी व विजेता: scripts/weekly_prize.py (GitHub Action, दर सोमवारी).
// चालू/बंद, रक्कम व बक्षीस: public/prize.json (GitHub main वरून; ॲप अपडेट नको).
import './prize.css';
import { weekIndex } from './backend-common.js';

const LS = 'gulal.prize';
const MAIL = 'sachiv.app@gmail.com';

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
    if (hasWin() && win.uid === me) return `<button class="pz-row win" data-act="pz-open">${i3d('trophy')}<span class="grow"><b>अभिनंदन! तुम्ही जिंकलात</b><small>${esc(conf.what)} — बक्षीस कसे मिळवायचे ते पाहा</small></span>${ic('chev')}</button>`;
    return `<button class="pz-row" data-act="pz-open">${i3d('trophy')}<span class="grow"><b>या आठवड्याचे बक्षीस: ₹${mr(conf.amt)}</b><small>${hasWin() ? `मागील विजेता: ${esc(win.name)}${win.dist ? `, ${esc(win.dist)}` : ''}` : `LIVE टेस्टमध्ये पहिले या, ${esc(conf.what)} जिंका`}</small></span>${ic('chev')}</button>`;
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
    const body = encodeURIComponent(`मी गुलाल साप्ताहिक बक्षीस जिंकले आहे.\nआठवडा: ${win?.w}\nओळख क्रमांक: ${me}\nपूर्ण नाव:\nफोन:\nपत्ता व पिनकोड:\nपुस्तक की व्हाउचर:`);
    return `<header class="gh-hd"><button class="gh-back" data-act="back" aria-label="मागे">${ic('back')}</button><div class="grow"><h1>साप्ताहिक बक्षीस</h1><p>LIVE टेस्टचा पहिला क्रमांक</p></div></header>
    <main class="wrap pz">
      ${!on() ? '<p class="pz-empty">सध्या बक्षीस स्पर्धा चालू नाही.</p>' : `
      ${isMe ? `<section class="pz-me"><h2>अभिनंदन! तुम्ही जिंकलात</h2><p>तुमच्या खात्याच्या ईमेलवरून आम्हाला लिहा. ७ दिवसांत संपर्क करा.</p><a class="btn primary" href="mailto:${MAIL}?subject=${encodeURIComponent('गुलाल साप्ताहिक बक्षीस')}&body=${body}">ईमेल पाठवा</a></section>` : ''}
      <section class="pz-hero">${i3d('trophy', 'lg')}<b>₹${mr(c.amt)}</b><p>${esc(c.what)}</p><small>दर आठवड्याला एक विजेता</small></section>
      ${st ? `<p class="pz-note ok">${ic('check', 'il')} ${st}</p>` : '<button class="btn primary big pz-go" data-act="wm-start">LIVE टेस्ट द्या</button>'}
      ${hasWin() && !isMe ? `<section class="pz-card"><h2>मागील आठवड्याचा विजेता</h2><p><b>${esc(win.name)}</b>${win.dist ? `, ${esc(win.dist)}` : ''} • ${mr(win.net)}/${mr(win.total)} गुण</p></section>` : ''}
      <section class="pz-card"><h2>नियम</h2><ol>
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
