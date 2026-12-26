// ---------- 🎁 बक्षीस स्पर्धा (२ महिने) ----------
// ८ आठवड्यांच्या साप्ताहिक LIVE टेस्ट. प्रत्येक आठवड्याचा पहिलाच प्रयत्न धरला जातो; न दिल्यास ० गुण.
// सर्व आठवड्यांच्या निव्वळ गुणांची बेरीज → क्रमवारी (समान असल्यास कमी वेळ). शेवटी पहिला क्रमांक = विजेता. लॉटरी नाही.
// गुणांची फेरतपासणी, क्रमवारी व विजेता: scripts/weekly_prize.py (GitHub Action, दर सोमवारी).
// चालू/बंद, सुरुवात, बक्षीस: public/prize.json → season (GitHub main वरून; ॲप अपडेट नको).
// टीप: prize.json मधील "on" फक्त 1.0.28 साठी आहे (जुने साप्ताहिक बक्षीस) — ते false च ठेवा.
import './prize.css';
import { weekIndex } from './backend-common.js';

const LS = 'gulal.prize';
const MON = ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'];
// स्वतः काढलेले साधे पुस्तक (कोणत्याही खऱ्या पुस्तकाचे मुखपृष्ठ नाही)
const BOOK = `<svg class="pz-book" viewBox="0 0 120 112" aria-hidden="true"><ellipse cx="60" cy="104" rx="42" ry="5" fill="#000" opacity=".16"/>
<path d="M22 24 78 10a5 5 0 0 1 6 4l14 62a5 5 0 0 1-4 6L40 96z" fill="#C98A00"/><path d="M34 88 90 74l5 11a4 4 0 0 1-3 5L42 101a8 8 0 0 1-8-13z" fill="#FFF8E6"/><path d="M38 92l53-13M40 96l53-13" stroke="#E2CFA0" stroke-width="1.6"/>
<path d="M20 28a7 7 0 0 1 5-8L76 8a5 5 0 0 1 6 4l14 60a4 4 0 0 1-3 5L40 90a8 8 0 0 0-6 9z" fill="#FFC02E"/><path d="M20 28a7 7 0 0 1 5-8l5-1 16 69-6 2a8 8 0 0 0-6 9z" fill="#F2A200"/>
<path d="m58 28 4.800 7.600 8.900-1.500-5.700 7 4.200 8-8.400-3.300-6.300 6.500.500-9-8.100-4 8.700-2.300z" fill="#fff"/><path d="m50 66 32-7.500M52.500 74l24-5.600" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>
<path d="m84 5 10-2 5 24-6-3-4 5z" fill="#D6246E"/></svg>`;

export function createPrize(d) {
  const { mr, esc, ic, backend } = d;
  const rd = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (_) { return {}; } };
  const wr = (x) => { try { localStorage.setItem(LS, JSON.stringify({ ...rd(), ...x })); } catch (_) { /* जागा नाही */ } };
  let conf = rd().season || null; let info = rd().info || null; let mine = null; let claim; let asked = false; let sending = false; let err = ''; let busy = false;

  const t0 = () => new Date(`${conf.start}T00:00:00+05:30`).getTime();
  const w0 = () => weekIndex(t0());
  const sid = () => `s${w0()}`;
  const wk = () => weekIndex() - w0() + 1;                    // १..weeks = चालू
  const has = () => !!conf?.on && !!conf.start && weekIndex() <= w0() + conf.weeks + 5;
  const live = () => has() && wk() >= 1 && wk() <= conf.weeks;
  const win = () => (info?.sid === sid() && info.win) || null;
  const isMe = () => !!win() && win().uid === d.user()?.uid;
  const day = (ms) => { const t = new Date(ms + 19800000); return `${mr(t.getUTCDate())} ${MON[t.getUTCMonth()]}`; };
  const endDay = () => day(t0() + conf.weeks * 6048e5 - 6e7);
  const here = () => { if (['home', 'prize', 'result'].includes(d.view())) d.render(); };

  async function load() {
    if (!asked) {
      asked = true;
      const l = await d.localJson('prize.json'); if (!conf && l?.season) conf = l.season;
      const r = await d.remoteJson('prize.json', 60); if (r?.season) { conf = r.season; wr({ season: conf }); }
    }
    if (!has()) return;
    try { const x = await backend.prizeSeason(sid()); info = x ? { ...x, sid: sid() } : null; wr({ info }); } catch (_) { /* ऑफलाइन */ }
    if (d.user()) {
      try { mine = await backend.prizeMine(sid()); } catch (_) { /* ऑफलाइन */ }
      if (isMe()) { try { claim = await backend.prizeClaimed(sid()); } catch (_) { /* ऑफलाइन */ } }
    } else { mine = null; claim = undefined; }
    here(); flush();
  }

  // पेपर सुरू होताना: या आठवड्याचा पहिलाच प्रयत्न असेल तरच स्पर्धेसाठी खूण
  function start(quiz, firstTry) { if (live() && firstTry && !rd().sent?.[weekIndex()] && rd().pend?.w !== weekIndex()) quiz.prize = weekIndex(); }
  function submit(quiz) {
    if (!quiz.prize) return;
    const ans = quiz.answers.map((a) => (a && a.choice >= 0 ? a.choice : '-')).join('');
    wr({ pend: { w: quiz.prize, exam: quiz.exam, net: quiz.net, total: quiz.items.length, secs: quiz.secs, ids: quiz.items.map((x) => x.q.id.replace(/^pyq:/, '')).join(','), ans } });
    flush();
  }
  async function flush() {
    const p = rd().pend; if (!p || sending) return;
    if (p.w !== weekIndex()) { wr({ pend: null }); return; }
    if (!d.user()) return;
    sending = true;
    let st = '';
    try { const r = await backend.prizeSubmit({ ...p, name: d.playerName(), dist: d.playerDist(), dev: d.deviceId() }); st = r?.ok ? 'ok' : r?.reason || 'err'; } catch (_) { st = 'err'; }
    sending = false;
    if (st !== 'err') wr({ pend: null, sent: { ...rd().sent, [p.w]: { st, net: p.net, total: p.total } } });
    here();
  }

  // मुख्य पानावरील ओळ
  function homeRow() {
    if (!has()) return '';
    const k = wk(); const w = win();
    const top = isMe() ? 'अभिनंदन!' : w ? 'स्पर्धेचा विजेता' : 'बक्षीस स्पर्धा • २ महिने';
    const head = isMe() ? 'तुम्ही जिंकलात' : w ? esc(w.name) : esc(conf.what);
    const sub = isMe() ? (claim ? 'पत्ता मिळाला. पुस्तक पाठवत आहोत' : 'पुस्तक मिळवण्यासाठी पत्ता भरा')
      : w ? `${w.dist ? `${esc(w.dist)} • ` : ''}एकूण ${mr(w.total)} गुण`
      : k < 1 ? `${day(t0())} पासून सुरू` : k > conf.weeks ? 'निकाल लवकरच' : `आठवडा ${mr(k)}/${mr(conf.weeks)}${mine ? ` • तुमचा क्रमांक ${mr(mine.rank)}` : ' • LIVE टेस्ट द्या'}`;
    return `<button class="pz-row" data-act="pz-open">${BOOK}<span class="grow"><i>${top}</i><b>${head}</b><small>${sub}</small></span>${ic('chev')}</button>`;
  }
  // निकाल पानावरील ओळ
  function resultCard(quiz) {
    if (!quiz?.prize) return '';
    const s = rd().sent?.[quiz.prize];
    if (s?.st === 'ok') return `<div class="pz-note ok">${ic('check', 'il')} तुमचे गुण बक्षीस स्पर्धेत नोंदले. क्रमवारी सोमवारी अपडेट होईल.</div>`;
    if (s) return `<div class="pz-note">${ic('info', 'il')} ${s.st === 'device' ? 'या फोनवरून' : 'या खात्याची'} या आठवड्याची नोंद आधीच झाली आहे.</div>`;
    if (!d.user()) return `<button class="pz-note act" data-act="tab" data-v="auth">${ic('trophy', 'il')} बक्षीस स्पर्धेत भाग घेण्यासाठी रविवारपर्यंत खाते तयार करा ›</button>`;
    return `<button class="pz-note act" data-act="pz-send">${ic('send', 'il')} ${sending ? 'गुण पाठवत आहे…' : 'गुण पाठवले गेले नाहीत. पुन्हा पाठवा ›'}</button>`;
  }

  // विजेत्याचा पत्ता — फक्त गुलाल टीमला दिसतो
  function claimBox() {
    if (!isMe()) return '';
    if (claim) return `<section class="pz-me"><h2>अभिनंदन! तुम्ही जिंकलात</h2><p>${ic('check', 'il')} तुमचा पत्ता मिळाला. पुस्तक घरी पाठवू.</p></section>`;
    const till = win().at ? win().at + 15 * 864e5 : 0;
    if (till && Date.now() > till) return '<section class="pz-me"><h2>तुम्ही जिंकलात</h2><p>पत्ता भरण्याची १५ दिवसांची मुदत संपली आहे.</p></section>';
    const f = (id, label, attrs) => `<label for="pz-${id}">${label}</label><input id="pz-${id}" ${attrs}>`;
    return `<section class="pz-me"><h2>अभिनंदन! तुम्ही जिंकलात</h2><p>${till ? `${day(till)} पर्यंत पत्ता भरा` : '१५ दिवसांत पत्ता भरा'}, पुस्तक घरी पाठवू. हा पत्ता फक्त गुलाल टीमला दिसतो.</p>
      <div class="pz-form">${f('name', 'पूर्ण नाव', 'autocomplete="name" maxlength="60"')}${f('phone', 'मोबाइल नंबर', 'type="tel" inputmode="numeric" autocomplete="tel" maxlength="10"')}
        <label for="pz-addr">पूर्ण पत्ता</label><textarea id="pz-addr" rows="3" maxlength="300" autocomplete="street-address"></textarea>${f('pin', 'पिनकोड', 'inputmode="numeric" autocomplete="postal-code" maxlength="6"')}
        <p class="pz-err" id="pz-err" role="alert">${err}</p><button class="btn primary" data-act="pz-claim">पत्ता पाठवा</button></div></section>`;
  }
  async function sendClaim() {
    const g = (id) => (document.getElementById(`pz-${id}`)?.value || '').trim().replace(/[०-९]/g, (c) => '०१२३४५६७८९'.indexOf(c));
    const c = { name: g('name'), phone: g('phone'), addr: g('addr'), pin: g('pin') };
    const bad = c.name.length < 3 ? 'पूर्ण नाव लिहा.' : !/^[6-9]\d{9}$/.test(c.phone) ? '१० अंकी मोबाइल नंबर लिहा.' : c.addr.length < 10 ? 'पूर्ण पत्ता लिहा.' : !/^[1-9]\d{5}$/.test(c.pin) ? '६ अंकी पिनकोड लिहा.' : '';
    const show = (t) => { const e = document.getElementById('pz-err'); if (e) e.textContent = t; };
    if (bad) return show(bad);
    if (busy) return; busy = true; show('पाठवत आहे…');
    try { await backend.prizeClaim(sid(), c); claim = true; d.render(); window.scrollTo(0, 0); } catch (_) { show('पत्ता पाठवला गेला नाही. इंटरनेट तपासून पुन्हा प्रयत्न करा.'); }
    busy = false;
  }

  function weeksBar() {
    const k = wk(); const sent = rd().sent || {};
    return `<div class="pz-wk" role="img" aria-label="आठवडा ${mr(Math.min(Math.max(k, 1), conf.weeks))} / ${mr(conf.weeks)}">${Array.from({ length: conf.weeks }, (_, i) => {
      const n = i + 1; const done = mine?.w?.[w0() + i] != null || sent[w0() + i]?.st === 'ok';
      return `<span class="${done ? 'done' : n < k ? 'miss' : n === k ? 'now' : ''}">${done ? ic('check') : mr(n)}</span>`;
    }).join('')}</div>`;
  }
  function board() {
    const top = info?.sid === sid() ? info.top || [] : [];
    if (!top.length && !mine) return '';
    return `<section class="pz-card"><h2>क्रमवारी</h2>${mine ? `<p class="pz-mine"><b>#${mr(mine.rank)}</b><span>तुमचे एकूण ${mr(mine.total)} गुण<small>${mr(mine.n)} टेस्ट • ${mr(info?.n || mine.rank)} विद्यार्थ्यांत</small></span></p>` : ''}
      ${top.length ? `<ol class="pz-top">${top.map((x, i) => `<li class="${mine && mine.rank === i + 1 ? 'me' : ''}"><i>${mr(i + 1)}</i><span>${esc(x.name)}<small>${esc(x.dist || '')}</small></span><b>${mr(x.total)}</b></li>`).join('')}</ol>` : ''}<p class="pz-sm">दर सोमवारी अपडेट होते.</p></section>`;
  }

  function view() {
    const hd = `<header class="gh-hd"><button class="gh-back" data-act="back" aria-label="मागे">${ic('back')}</button><div class="grow"><h1>बक्षीस स्पर्धा</h1><p>${has() ? `${mr(conf.weeks)} LIVE टेस्ट, एक विजेता` : ''}</p></div></header>`;
    if (!has()) return `${hd}<main class="wrap pz"><p class="pz-empty">सध्या बक्षीस स्पर्धा चालू नाही.</p></main>${d.tabbar()}`;
    const c = conf; const k = wk(); const w = win(); const s = rd().sent?.[weekIndex()]; const pend = rd().pend;
    const st = k < 1 ? `${day(t0())} पासून सुरू होईल` : k > c.weeks ? (w ? '' : 'स्पर्धा संपली. निकाल लवकरच.')
      : s?.st === 'ok' ? `या आठवड्याची नोंद झाली: ${mr(s.net)}/${mr(s.total)} गुण` : s ? 'या आठवड्याची नोंद आधीच झाली आहे' : pend ? (d.user() ? 'गुण पाठवायचे आहेत' : 'खाते तयार केल्यावर तुमचे गुण नोंदले जातील') : null;
    return `${hd}
    <main class="wrap pz">
      ${claimBox()}
      ${w && !isMe() ? `<section class="pz-card pz-win">${ic('crown')}<div class="grow"><small>स्पर्धेचा विजेता</small><b>${esc(w.name)}</b><small>${w.dist ? `${esc(w.dist)} • ` : ''}एकूण ${mr(w.total)} गुण</small></div></section>` : ''}
      <section class="pz-hero">${BOOK}<span>${day(t0())} ते ${endDay()}</span><b>${esc(c.what)}</b><p>${esc(c.sub || '')}</p>${weeksBar()}
        ${st === null ? '<button class="pz-go" data-act="wm-start">या आठवड्याची LIVE टेस्ट द्या</button>' : st ? `<p class="pz-st">${st}</p>` : ''}</section>
      ${board() || `<ol class="pz-steps"><li>${ic('pen')}<b>दर आठवडी टेस्ट</b><small>२ महिने, ${mr(c.weeks)} टेस्ट</small></li><li>${ic('chart')}<b>गुण जमा होतात</b><small>क्रमवारी दर सोमवारी</small></li><li>${ic('gift')}<b>पुस्तक मिळवा</b><small>शेवटी पहिला क्रमांक</small></li></ol>`}
      <section class="pz-card"><h2>नियम</h2><ol class="pz-rules">
        <li>स्पर्धा <b>२ महिने</b> चालते: ${mr(c.weeks)} आठवडे, दर आठवड्याला एक LIVE टेस्ट. प्रत्येक टेस्ट सोमवार ते रविवार रात्री १२ पर्यंत द्या.</li>
        <li>प्रत्येक आठवड्याचा <b>पहिलाच प्रयत्न</b> धरला जातो. टेस्ट न दिल्यास त्या आठवड्याचे ० गुण.</li>
        <li>सर्व टेस्टच्या <b>निव्वळ गुणांची बेरीज</b> करून क्रमांक ठरतो. बेरीज समान असल्यास कमी वेळ घेणारा पुढे. ऋण बेरीज आल्यास त्या टेस्टचे ० गुण धरतात.</li>
        <li>शेवटी सर्व परीक्षांमधून <b>पहिला क्रमांक</b> मिळवणाऱ्या एका विद्यार्थ्याला पुस्तक मिळेल. चिठ्ठी किंवा लॉटरी नाही.</li>
        <li>कोणतेही शुल्क नाही; प्रीमियम घेणेही आवश्यक नाही. गुलाल खाते हवे. एक व्यक्ती, एक खाते, एक फोन.</li>
        <li>${mr(Math.round((c.minSecs || 600) / 60))} मिनिटांपेक्षा कमी वेळात दिलेला पेपर धरला जात नाही. गैरप्रकार आढळल्यास नोंद रद्द होते व पुढच्या क्रमांकाला संधी मिळते.</li>
        <li>विजेत्याचे फक्त पहिले नाव व जिल्हा ॲपमध्ये दिसेल. विजेत्याला ॲपमध्येच सूचना मिळेल; १५ दिवसांत पत्ता भरा, पुस्तक घरी पाठवू. क्रमवारीतही पहिल्या १० जणांचे फक्त पहिले नाव व जिल्हा दिसतो.</li>
        <li>विजेता १८ वर्षांखालील असल्यास बक्षीस पालकांमार्फत दिले जाईल.</li>
        <li>ही स्पर्धा गुलाल ॲप आयोजित करते. Google या स्पर्धेचा प्रायोजक नाही. ${esc(c.note || '')}</li>
      </ol></section>
    </main>${d.tabbar()}`;
  }
  function click(act) {
    if (act === 'pz-open') { err = ''; d.go('prize'); load(); return true; }
    if (act === 'pz-send') { flush(); d.render(); return true; }
    if (act === 'pz-claim') { sendClaim(); return true; }
    return false;
  }
  return { load, start, submit, flush, homeRow, resultCard, view, click };
}
