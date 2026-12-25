// 🎬 ज्ञान रील्स — फक्त गुलाल टीम (admin) YouTube Shorts / Instagram Reels चे दुवे टाकते; विद्यार्थी फक्त पाहतात, like/जतन/शेअर करतात.
// (जुना विद्यार्थी-पोस्ट कोड तसाच ठेवला आहे, पण admin शिवाय ‘रील जोडा’ दिसत नाही व Firestore नियमही फक्त admin ला परवानगी देतात.)
// व्हिडिओ आपल्याकडे साठवले जात नाहीत (मोफत Firebase प्लॅन पुरेसा): फक्त दुवा, शीर्षक, विषय.
// नवीन रील आधी ‘तपासणीसाठी’ — admin मंजूर केल्यावरच सर्वांना दिसते. Google Play UGC नियमांसाठी:
// नियम स्वीकारल्याशिवाय रील टाकता येत नाही, प्रत्येक रीलवर ‘तक्रार करा’ व ‘ब्लॉक करा’; ३+ तक्रारी आलेली रील आपोआप लपते.

export const REEL_SUBJ = [
  ['itihas', 'इतिहास', '#F28C28', '#B33A00'],
  ['bhugol', 'भूगोल', '#18A35E', '#0B5E37'],
  ['rajyaghatana', 'राज्यघटना', '#2F6BE0', '#1B2F7A'],
  ['arthashastra', 'अर्थशास्त्र', '#C77E00', '#6B4300'],
  ['vidnyan', 'विज्ञान', '#7B2FF7', '#3B1380'],
  ['ganit', 'गणित-बुद्धिमत्ता', '#D6246E', '#7A0F3D'],
  ['bhasha', 'मराठी-इंग्रजी', '#0E9AA7', '#075A62'],
  ['chalu', 'चालू घडामोडी', '#E0306F', '#5A0E2B'],
  ['tips', 'अभ्यास टिप्स', '#5E5A6E', '#1E1B2E'],
];
const SUBJ = Object.fromEntries(REEL_SUBJ.map(([id, t, a, b]) => [id, { t, a, b }]));
const HIDE_AT = 3;          // इतक्या तक्रारी आल्या की रील फीडमधून लपते
const REASONS = ['चुकीची माहिती', 'अभ्यासाशी संबंधित नाही', 'अयोग्य / आक्षेपार्ह', 'दुसऱ्याचा व्हिडिओ कॉपी'];
const RULES = [
  'फक्त अभ्यासाशी संबंधित व्हिडिओ — MPSC, पोलीस भरती, तलाठी इ. परीक्षांसाठी उपयुक्त.',
  'स्वतः बनवलेला व्हिडिओच शेअर करा (YouTube Short किंवा Instagram Reel). कोचिंग क्लास किंवा दुसऱ्याचा व्हिडिओ कॉपी करू नका.',
  'अश्लील, द्वेषपूर्ण, राजकीय प्रचार, अफवा किंवा कोणाचीही बदनामी करणारा मजकूर नको.',
  'जाहिरात, पैसे मागणे, फोन नंबर किंवा इतर ॲप/टेलिग्रामचे दुवे नकोत.',
  'प्रत्येक रील आधी तपासली जाते; नियम मोडल्यास रील काढली जाईल व खाते ब्लॉक होऊ शकते.',
  'इतर विद्यार्थी तक्रार करू शकतात किंवा तुम्हाला ब्लॉक करू शकतात.',
];

// YouTube दुव्यातून ११ अक्षरी व्हिडिओ ID
export function ytId(s) {
  const t = String(s || '').trim();
  const m = t.match(/(?:youtube\.com\/(?:shorts\/|watch\?(?:.*&)?v=|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/) || t.match(/^([A-Za-z0-9_-]{11})$/);
  return m ? m[1] : '';
}
// Instagram रील/पोस्ट दुव्यातून shortcode
export function igId(s) {
  const m = String(s || '').trim().match(/instagram\.com\/(?:[A-Za-z0-9._]+\/)?(?:reel|reels|p|tv)\/([A-Za-z0-9_-]{5,40})/);
  return m ? m[1] : '';
}
// दुव्यातून { src, id }
export function parseLink(s) { const y = ytId(s); if (y) return { src: 'yt', id: y }; const g = igId(s); return g ? { src: 'ig', id: g } : null; }
const thumbUrl = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const ytWatch = (id) => `https://youtube.com/shorts/${id}`;
const igWatch = (id) => `https://www.instagram.com/reel/${id}/`;
const hasVid = (r) => !!(r.yt || r.ig);
const srcName = (r) => (r.ig ? 'Instagram' : 'YouTube');
const watchOf = (r) => (r.ig ? igWatch(r.ig) : ytWatch(r.yt));
const embedOf = (r) => (r.ig ? `https://www.instagram.com/reel/${r.ig}/embed/`
  : `https://www.youtube-nocookie.com/embed/${r.yt}?autoplay=1&playsinline=1&rel=0&modestbranding=1&loop=1&playlist=${r.yt}`);
const watchUrl = ytWatch;

export function createReels(x) {
  const { backend, esc, mr, ic, i3d } = x;
  const L = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch (_) { return d; } };
  const S = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* ठीक */ } };
  let feed = null, loading = false, err = '';
  let filter = 'all';
  let playing = '';            // सध्या चालू रीलचा id
  let startAt = '';            // फीड उघडताना या रीलपासून
  let mine = null, queue = null, admin = false;
  let liked = new Set(L('gulal.reelLikes', []));
  let saved = L('gulal.reelSaved', []);           // [{...reel}]
  let blocked = L('gulal.blocked', []);           // [{ uid, name }]
  let addSubj = '';
  let busy = false;

  const isBlocked = (uid) => blocked.some((b) => b.uid === uid);
  const visible = () => (filter === 'saved' ? saved : (feed || []))
    .filter((r) => !isBlocked(r.uid) && (r.reports || 0) < HIDE_AT && (filter === 'all' || filter === 'saved' || r.subj === filter));
  const reelBy = (id) => (feed || []).find((r) => r.id === id) || saved.find((r) => r.id === id) || (mine || []).find((r) => r.id === id) || (queue?.pending || []).concat(queue?.reported || []).find((r) => r.id === id);
  const demoNote = () => (backend.kind === 'mock' ? '<p class="rl-demo">नमुना रील्स — खऱ्या ॲपमध्ये गुलाल टीमच्या रील्स दिसतील.</p>' : '');

  async function load(force) {
    if (loading || (feed && !force)) return;
    loading = true; err = '';
    // मोफत Firebase (Spark) मध्ये दिवसाला ५०,००० reads — म्हणून फीड ३ तास फोनवरच जतन; ‘सर्व ›’ किंवा admin बदलानंतरच नवीन आणतो
    const c = L('gulal.reelCache', null);
    // रिकामी यादी कधीच जतन वापरत नाही; ‘रंग’ बटण दाबल्यावर १५ मिनिटांपेक्षा जुनी जतन यादी असेल तर नवीन आणतो
    if (force !== true && c && Array.isArray(c.list) && c.list.length && Date.now() - c.t < (force === 'soft' ? 15 * 60e3 : 3 * 3600e3)) { feed = c.list; loading = false; return; }
    try { feed = await backend.reelsFeed(); S('gulal.reelCache', { t: Date.now(), list: feed }); }
    catch (e) { err = 'रील्स लोड झाल्या नाहीत — इंटरनेट तपासा'; feed = feed || (c && c.list) || []; }
    loading = false;
    const v = x.view(); if (v === 'reels' || v === 'home') x.render();
  }
  async function refreshAdmin() {
    const u = x.user();
    if (!u) { admin = false; return; }
    try { admin = !!(await backend.isAdmin()); try { if (admin) localStorage.setItem('gulal.admin', u.uid); else localStorage.removeItem('gulal.admin'); } catch (_) { /* ठीक */ } }
    catch (_) { try { admin = localStorage.getItem('gulal.admin') === u.uid; } catch (__) { admin = false; } } // ऑफलाइन — शेवटची तपासणी
  }

  // ---- पोस्टर (थंबनेल) ----
  function poster(r, big) {
    const s = SUBJ[r.subj] || SUBJ.tips;
    const img = r.yt ? `<img src="${thumbUrl(r.yt)}" alt="" loading="lazy" onerror="this.remove()">` : '';
    return `<span class="rl-poster ${big ? 'big' : ''}" style="background:linear-gradient(165deg,${s.a},${s.b})">${img}
      <i class="rl-shade"></i>${!r.yt || !big ? `<b class="rl-pt">${esc(r.title)}</b>` : ''}${r.ig ? '<span class="rl-src ig">Instagram</span>' : ''}</span>`;
  }

  // ---- मुख्य पानावरील पट्टी ----
  function homeStrip() {
    if (!feed) { load(); return ''; }
    const list = visible().filter(() => filter !== 'saved').slice(0, 8);
    const all = (feed || []).filter((r) => !isBlocked(r.uid) && (r.reports || 0) < HIDE_AT).slice(0, 8);
    const use = list.length ? list : all;
    if (!use.length && !admin) return '';
    return `
    <div class="gh-sh"><b>रंग • ज्ञान रील्स</b><button class="gh-link" data-act="rl-feed">सर्व ›</button></div>
    <div class="rl-strip">
      ${use.map((r) => `<button class="rl-card" data-act="rl-open" data-id="${esc(r.id)}">${poster(r)}<span class="rl-cm"><b>${esc(r.name)}</b><small>${mr(r.likes || 0)} ${ic('heart')}</small></span></button>`).join('')}
      ${admin ? `<button class="rl-card rl-new" data-act="rl-add"><span>${ic('plus')}</span><b>नवीन रील टाका</b><small>YouTube / Instagram दुवा</small></button>` : ''}
    </div>`;
  }

  // ---- फीड ----
  function feedView() {
    if (!feed) load();
    const list = visible();
    const subjHas = new Set((feed || []).map((r) => r.subj));
    const chips = [['all', 'सर्व'], ...REEL_SUBJ.filter(([id]) => subjHas.has(id)).map(([id, t]) => [id, t]), ['saved', 'जतन']];
    return `
    <main class="rl-feed" id="rl-feed">
      <header class="rl-top">
        <button class="rl-back" data-act="back" aria-label="मागे">${ic('back')}</button>
        <b>रंग</b>
        <div class="rl-chips">${chips.map(([k, t]) => `<button class="${filter === k ? 'on' : ''}" data-act="rl-filter" data-v="${k}">${t}</button>`).join('')}</div>
        ${admin ? `<button class="rl-plus" data-act="rl-add" aria-label="रील जोडा">${ic('plus')}</button>` : ''}
      </header>
      ${!feed || loading && !feed.length ? '<div class="rl-empty"><span class="spin"></span><p>रील्स लोड होत आहेत…</p></div>'
        : !list.length ? `<div class="rl-empty">${i3d(filter === 'saved' ? 'star' : 'reel')}<b>${filter === 'saved' ? 'अजून एकही रील जतन केली नाही' : err || 'अजून रील्स नाहीत'}</b><p>${filter === 'saved' ? 'रीलवरील जतन बटण दाबा' : (admin ? 'पहिली रील टाका' : 'लवकरच नवीन ज्ञान रील्स येत आहेत')}</p>${filter === 'saved' || !admin ? '' : '<button class="gd-btn" data-act="rl-add">+ रील जोडा</button>'}</div>`
        : withAds(list)}
    </main>
    ${x.tabbar()}`;
  }
  // दर N रील्सनंतर एक चौकोनी जाहिरात — पूर्ण-स्क्रीन नाही; वर सरकवून लगेच पुढे जाता येते
  function withAds(list) {
    const n = x.reelsPerAd?.() || 0; const on = n && x.boxAdsOn?.();
    return list.map((r, i) => item(r) + (on && (i + 1) % n === 0 && i < list.length - 1
      ? `<section class="rl-item rl-ad" data-ad="${i}"><div class="rl-adbox"><small class="rl-adl">जाहिरात</small>${x.boxSlotHtml?.('येथे 300×250 जाहिरात') || ''}<p class="rl-adn">↑ पुढच्या रीलसाठी वर सरकवा</p></div></section>` : '')).join('');
  }
  function item(r) {
    const s = SUBJ[r.subj] || SUBJ.tips;
    const on = playing === r.id;
    const me = x.user()?.uid === r.uid;
    return `<section class="rl-item" data-id="${esc(r.id)}">
      <div class="rl-media">
        ${on && hasVid(r) && !x.native() ? `<div class="rl-web">${poster(r, true)}<div class="rl-webm"><b>येथे व्हिडिओ चालत नाही</b><p>हे वेब पूर्वावलोकन आहे — फोनवरील गुलाल ॲपमध्ये रील येथेच चालेल.</p><a class="gd-btn" href="${watchOf(r)}" target="_blank" rel="noopener">${ic('play')} ${srcName(r)} वर पाहा</a></div></div>`
        : on && hasVid(r) ? `${poster(r, true)}<span class="rl-load"><span class="spin"></span></span><iframe class="${r.ig ? 'ig' : ''}" src="${embedOf(r)}" title="${esc(r.title)}" allow="autoplay; encrypted-media; picture-in-picture; clipboard-write" referrerpolicy="strict-origin" allowfullscreen scrolling="no" onload="this.classList.add('ok')"></iframe>`
          : `<button class="rl-hit" data-act="rl-play" data-id="${esc(r.id)}" aria-label="चालू करा">${poster(r, true)}<span class="rl-pb">${ic('play')}</span></button>`}
      </div>
      <div class="rl-side">
        <button data-act="rl-like" data-id="${esc(r.id)}" class="${liked.has(r.id) ? 'on' : ''}">${ic('heart')}<small>${mr(r.likes || 0)}</small></button>
        <button data-act="rl-save" data-id="${esc(r.id)}" class="${saved.some((q) => q.id === r.id) ? 'on' : ''}">${ic('bookmark')}<small>जतन</small></button>
        <button data-act="rl-share" data-id="${esc(r.id)}">${ic('share')}<small>शेअर</small></button>
        <button data-act="rl-more" data-id="${esc(r.id)}" aria-label="अधिक">⋮</button>
      </div>
      <div class="rl-cap">
        <span class="rl-who"><i style="background:${s.a}">${esc((r.name || '?').replace('@', '').slice(0, 1))}</i><b>${esc(r.name)}</b>${me ? '<em>तुमची</em>' : ''}${hasVid(r) ? `<a href="${watchOf(r)}" target="_blank" rel="noopener">${srcName(r)} ${ic('ext')}</a>` : ''}</span>
        ${r.by ? `<span class="rl-by">मूळ creator: <b>${esc(r.by)}</b></span>` : ''}
        <b class="rl-title">${esc(r.title)}</b>
        ${r.line ? `<p>${esc(r.line)}</p>` : ''}
        <span class="rl-tag" style="background:${s.a}">${s.t}</span>
      </div>
      ${r.demo ? '<span class="rl-demo-tag">नमुना</span>' : ''}
    </section>`;
  }
  // फीड: स्क्रोल करून पुढे गेल्यावर चालू व्हिडिओ थांबवा (डेटा वाचतो)
  let io = null;
  let autoT = 0;
  let starting = '';
  // रील सुरू करा — दर ~६ रील्सनंतर आधी एक जाहिरात (प्रीमियमला नाही)
  function startReel(id) {
    const r = reelBy(id);
    if (!r || !hasVid(r) || playing === id || starting) return;
    starting = id;
    Promise.resolve(x.beforeReel?.()).catch(() => {}).then(() => {
      starting = '';
      if (x.view() !== 'reels') return;
      const prev = playing; playing = id; if (prev) rerenderItem(prev); rerenderItem(id);
    });
  }
  function bind() {
    io?.disconnect(); io = null;
    if (x.view() !== 'reels') return;
    const box = document.getElementById('rl-feed'); if (!box) return;
    if (startAt) { const el = box.querySelector(`.rl-item[data-id="${CSS.escape(startAt)}"]`); startAt = ''; if (el) el.scrollIntoView(); }
    io = new IntersectionObserver((es) => {
      for (const e of es) {
        if (e.target.dataset.ad != null) { // जाहिरात-जागा: पूर्ण समोर असेल तेव्हाच दाखवा
          if (e.isIntersecting && e.intersectionRatio >= 0.75) { if (playing) { const pid = playing; playing = ''; rerenderItem(pid); } x.showBox?.('reel', 'CENTER'); }
          else x.hideBox?.('reel');
          continue;
        }
        const id = e.target.dataset.id;
        if (!e.isIntersecting && id === playing) { playing = ''; const r = reelBy(id); if (r) e.target.outerHTML = item(r); continue; }
        // वर ओढल्यावर समोर आलेली रील आपोआप सुरू (फक्त फोन-ॲपमध्ये)
        if (e.isIntersecting && e.intersectionRatio >= 0.75 && id !== playing && x.native()) {
          clearTimeout(autoT);
          autoT = setTimeout(() => {
            const el = document.querySelector(`.rl-item[data-id="${CSS.escape(id)}"]`);
            if (!el || x.view() !== 'reels') return;
            const b = el.getBoundingClientRect();
            if (b.top > innerHeight * 0.3 || b.bottom < innerHeight * 0.5) return; // अजून नीट समोर नाही
            startReel(id);
          }, 150);
        }
      }
    }, { threshold: [0, 0.4, 0.75] });
    box.querySelectorAll('.rl-item').forEach((el) => io.observe(el));
  }
  // फक्त बाजूची बटणे बदला — चालू व्हिडिओ पुन्हा सुरू होत नाही
  function patchSide(id) {
    const el = document.querySelector(`.rl-item[data-id="${CSS.escape(id)}"] .rl-side`); const r = reelBy(id);
    if (!el || !r) { rerenderItem(id); return; }
    const lk = el.querySelector('[data-act="rl-like"]'); if (lk) { lk.classList.toggle('on', liked.has(id)); const sm = lk.querySelector('small'); if (sm) sm.textContent = mr(r.likes || 0); }
    const sv = el.querySelector('[data-act="rl-save"]'); if (sv) sv.classList.toggle('on', saved.some((q) => q.id === id));
  }
  function rerenderItem(id) {
    const el = document.querySelector(`.rl-item[data-id="${CSS.escape(id)}"]`); const r = reelBy(id);
    if (el && r) { el.outerHTML = item(r); bind(); } else x.render();
  }

  // ---- रील जोडा ----
  function addView() {
    const u = x.user();
    if (!u) return `
    ${head('रील जोडा', 'तुमचा YouTube Short शेअर करा')}
    <main class="wrap gh-main rl-add"><div class="rl-login">${i3d('star')}<b>रील टाकण्यासाठी खाते लागते</b><p>रील्स पाहण्यासाठी खाते लागत नाही. पण रील टाकण्यासाठी खाते लागते — म्हणजे कोणी पोस्ट केली ते कळते.</p><button class="gd-btn" data-act="tab" data-v="auth">खाते तयार करा / लॉगिन</button></div></main>
    ${x.tabbar()}`;
    if (!admin) return `
    ${head('रंग', 'गुलाल टीमच्या ज्ञान रील्स')}
    <main class="wrap gh-main rl-add"><div class="rl-login">${i3d('star')}<b>रील्स फक्त गुलाल टीम टाकते</b><p>नवीन रील्ससाठी ‘रंग’ पाहत राहा.</p><button class="gd-btn" data-act="rl-feed">रंग पाहा</button></div></main>
    ${x.tabbar()}`;
    if (!mine) { backend.reelsMine().then((m) => { mine = m; if (x.view() === 'reel-add') x.render(); }).catch(() => { mine = []; }); }
    const termsOk = L('gulal.reelTerms', false);
    const st = { pending: ['तपासणी सुरू', 'p3'], ok: ['मंजूर • सर्वांना दिसते', 'p4'], no: ['नाकारली', 'p1'] };
    return `
    ${head('रील जोडा', 'तुमचा YouTube Short शेअर करा')}
    <main class="wrap gh-main rl-add">
      <form id="rl-form" autocomplete="off">
        <h3>१. YouTube Shorts किंवा Instagram Reel दुवा</h3>
        <label class="rl-in">${ic('play')}<input id="rl-link" inputmode="url" placeholder="youtube.com/shorts/… किंवा instagram.com/reel/…" required></label>
        <div id="rl-prev" class="rl-prev" hidden></div>
        <p class="rl-hint">YouTube / Instagram ॲपमध्ये रीलवर ‘शेअर’ → ‘लिंक कॉपी करा’ → येथे पेस्ट करा.</p>
        ${admin ? `<h3>मूळ creator <small>(दुसऱ्याची रील असल्यास — श्रेय दिसेल)</small></h3>
        <input id="rl-by" class="rl-field" maxlength="40" placeholder="उदा. @mpsc_creator">
        <p class="rl-hint admin">${ic('shield')} तुम्ही admin आहात — तुमची रील तपासणीशिवाय लगेच सर्वांना दिसेल, नाव ‘गुलाल टीम’.</p>` : ''}
        <h3>२. शीर्षक</h3>
        <input id="rl-title" class="rl-field" maxlength="90" placeholder="उदा. मराठा साम्राज्य: ५ महत्त्वाच्या लढाया" required>
        <h3>३. विषय</h3>
        <div class="rl-subj">${REEL_SUBJ.map(([id, t]) => `<button type="button" class="${addSubj === id ? 'on' : ''}" data-act="rl-subj" data-v="${id}">${t}</button>`).join('')}</div>
        <h3>४. एका ओळीत माहिती <small>(ऐच्छिक)</small></h3>
        <input id="rl-line" class="rl-field" maxlength="120" placeholder="उदा. गट-ब पूर्वसाठी महत्त्वाच्या लढाया एका मिनिटात">
        <label class="rl-terms"><input type="checkbox" id="rl-terms" ${termsOk ? 'checked' : ''}><span>मी <button type="button" class="rl-tl" data-act="rl-rules">रील्सचे नियम</button> वाचले व मान्य करतो/करते: फक्त अभ्यासाचे, स्वतःचे व्हिडिओ.</span></label>
        <button class="gd-btn" ${busy ? 'disabled' : ''}>${busy ? 'पाठवत आहे…' : admin ? 'लगेच प्रसिद्ध करा' : 'तपासणीसाठी पाठवा'}</button>
        <p class="pl-foot">${admin ? 'सार्वजनिक रील्सच फक्त ॲपमध्ये चालतात (Instagram वरील खाजगी खाते/embed बंद असल्यास चालणार नाही).' : 'मंजूर झाल्यावर सर्वांना दिसेल (साधारण २४ तासांत).'}</p>
      </form>
      ${mine && mine.length ? `<h3>माझ्या रील्स</h3>${mine.map((r) => `<div class="rl-row">${poster(r)}<span class="grow"><b>${esc(r.title)}</b><span class="gh-tg ${st[r.status]?.[1] || 'p2'}">${st[r.status]?.[0] || ''}</span>${r.status === 'ok' ? ` <small>${mr(r.likes || 0)} ❤</small>` : ''}</span><button class="rl-x" data-act="rl-del" data-id="${esc(r.id)}" aria-label="हटवा">${ic('trash')}</button></div>`).join('')}` : ''}
      ${blocked.length ? `<h3>ब्लॉक केलेले</h3>${blocked.map((b) => `<div class="rl-row"><span class="grow"><b>${esc(b.name)}</b><small>यांच्या रील्स तुम्हाला दिसत नाहीत</small></span><button class="btn ghost" data-act="rl-unblock" data-uid="${esc(b.uid)}">अनब्लॉक</button></div>`).join('')}` : ''}
    </main>
    ${x.tabbar()}`;
  }
  const head = (t, sub) => `<header class="gh-hd gh-hd2"><button class="gh-back" data-act="back" aria-label="मागे">${ic('back')}</button><div class="grow"><h1>${t}</h1><p>${sub}</p></div></header>`;

  // ---- admin: मंजुरी ----
  function adminView() {
    if (!queue) { backend.reelsQueue().then((q) => { queue = q; if (x.view() === 'reel-admin') x.render(); }).catch(() => { queue = { pending: [], reported: [] }; x.render(); }); }
    const row = (r, rep) => `<div class="rl-arow">
      <div class="rl-arow-t">${poster(r)}<span class="grow"><b>${esc(r.title)}</b><small>${esc(r.name)} • ${(SUBJ[r.subj] || SUBJ.tips).t}${rep ? ` • <b class="red">${mr(r.reports)} तक्रारी</b>` : ''}</small>${r.line ? `<small>${esc(r.line)}</small>` : ''}</span></div>
      <div class="rl-abtn">${hasVid(r) ? `<a class="btn ghost" href="${watchOf(r)}" target="_blank" rel="noopener">${ic('play', 'il')} पाहा</a>` : ''}
        ${rep ? `<button class="btn ghost" data-act="rl-set" data-id="${esc(r.id)}" data-v="clear">ठीक आहे</button><button class="btn danger" data-act="rl-set" data-id="${esc(r.id)}" data-v="no">लपवा</button>`
          : `<button class="btn danger" data-act="rl-set" data-id="${esc(r.id)}" data-v="no">${ic('x', 'il')} नाकारा</button><button class="btn primary" data-act="rl-set" data-id="${esc(r.id)}" data-v="ok">${ic('check', 'il')} मंजूर</button>`}</div>
    </div>`;
    return `
    ${head('रील्स मंजुरी', 'फक्त तुम्हाला दिसते')}
    <main class="wrap gh-main rl-admin">
      ${!queue ? '<div class="rl-empty light"><span class="spin"></span></div>' : `
      <h3>तपासणीसाठी (${mr(queue.pending.length)})</h3>
      ${queue.pending.length ? queue.pending.map((r) => row(r, false)).join('') : '<p class="muted">सध्या काहीही बाकी नाही ✓</p>'}
      <h3>तक्रारी आलेल्या (${mr(queue.reported.length)})</h3>
      ${queue.reported.length ? queue.reported.map((r) => row(r, true)).join('') : '<p class="muted">एकही तक्रार नाही ✓</p>'}
      <p class="pl-foot">${mr(HIDE_AT)} किंवा जास्त तक्रारी आलेली रील फीडमधून आपोआप लपते; ‘ठीक आहे’ दाबल्यास पुन्हा दिसते.</p>`}
      ${demoNote()}
    </main>
    ${x.tabbar()}`;
  }
  function meRow() {
    if (!admin) return '';
    return `<button data-act="rl-admin">${ic('shield', 'il')}<span class="grow"><b>रील्स मंजुरी</b><small>नवीन रील्स व तक्रारी तपासा</small></span><span class="arrow">›</span></button>`;
  }

  // ---- पत्रक (⋮, तक्रार, नियम) ----
  function sheet(html) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="gh-sheet-root"><div class="gh-sbg" data-act="fab-close"></div><div class="gh-sheet rl-sheet"><i class="gh-grab"></i>${html}</div></div>`;
    requestAnimationFrame(() => root.querySelector('.gh-sheet-root')?.classList.add('in'));
  }
  const needLogin = () => { x.toast('यासाठी खाते लागते — मी → खाते'); };

  async function share(r) {
    const text = `📚 ${r.title}${r.line ? `\n${r.line}` : ''}\n${hasVid(r) ? `▶ ${watchOf(r)}\n` : ''}${r.by ? `श्रेय: ${r.by}\n` : ''}\n‘गुलाल’ ॲपमध्ये अशा अनेक ज्ञान रील्स 👇\n${x.appUrl()}`;
    await x.shareText(text);
  }

  async function click(act, el) {
    const id = el.dataset.id;
    switch (act) {
      case 'rl-feed': filter = 'all'; playing = ''; x.go('reels'); load('soft'); return true;
      case 'rl-open': filter = 'all'; playing = ''; startAt = id; x.go('reels'); return true;
      case 'rl-filter': filter = el.dataset.v; playing = ''; x.render(); document.getElementById('rl-feed')?.scrollTo(0, 0); return true;
      case 'rl-play': {
        const r = reelBy(id); if (!r) return true;
        if (!hasVid(r)) { x.toast('नमुना रील — खऱ्या ॲपमध्ये येथे व्हिडिओ चालेल'); return true; }
        startReel(id);
        return true;
      }
      case 'rl-like': {
        const r = reelBy(id); if (!r) return true;
        if (!x.user()) { needLogin(); return true; }
        const on = !liked.has(id);
        on ? liked.add(id) : liked.delete(id); r.likes = Math.max(0, (r.likes || 0) + (on ? 1 : -1)); S('gulal.reelLikes', [...liked]);
        patchSide(id);
        backend.reelLike(id, on).catch(() => { on ? liked.delete(id) : liked.add(id); r.likes += on ? -1 : 1; S('gulal.reelLikes', [...liked]); patchSide(id); });
        return true;
      }
      case 'rl-save': {
        const r = reelBy(id); if (!r) return true;
        const has = saved.some((q) => q.id === id);
        saved = has ? saved.filter((q) => q.id !== id) : [{ ...r }, ...saved].slice(0, 200); S('gulal.reelSaved', saved);
        x.toast(has ? 'जतन यादीतून काढली' : 'जतन केली — ‘जतन’ फिल्टरमध्ये'); if (filter === 'saved' && has) rerenderItem(id); else patchSide(id); return true;
      }
      case 'rl-share': { const r = reelBy(id); if (r) await share(r); return true; }
      case 'rl-more': {
        const r = reelBy(id); if (!r) return true;
        const me = x.user()?.uid === r.uid;
        sheet(`<b class="gh-st">${esc(r.title)}</b>
          <button class="rl-opt" data-act="rl-share" data-id="${esc(id)}">${ic('share')} WhatsApp / मित्रांना शेअर करा</button>
          ${hasVid(r) ? `<a class="rl-opt" href="${watchOf(r)}" target="_blank" rel="noopener">${ic('ext')} ${srcName(r)} वर उघडा</a>` : ''}
          ${me ? `<button class="rl-opt red" data-act="rl-del" data-id="${esc(id)}">${ic('trash')} माझी रील हटवा</button>`
            : `<button class="rl-opt red" data-act="rl-report" data-id="${esc(id)}">${ic('flag')} तक्रार करा</button>
`}
          ${admin && !me ? `<button class="rl-opt red" data-act="rl-set" data-id="${esc(id)}" data-v="no">${ic('x')} (admin) रील लपवा</button>` : ''}`);
        return true;
      }
      case 'rl-report': {
        if (!x.user()) { needLogin(); return true; }
        sheet(`<b class="gh-st">तक्रारीचे कारण निवडा</b>${REASONS.map((t) => `<button class="rl-opt" data-act="rl-report-go" data-id="${esc(id)}" data-v="${esc(t)}">${ic('flag')} ${t}</button>`).join('')}`);
        return true;
      }
      case 'rl-report-go': {
        try { await backend.reelReport(id, el.dataset.v); const r = reelBy(id); if (r) r.reports = (r.reports || 0) + 1; x.toast('तक्रार नोंदवली — आम्ही तपासू. धन्यवाद!'); }
        catch (_) { x.toast('तक्रार पाठवता आली नाही — पुन्हा प्रयत्न करा'); }
        return true;
      }
      case 'rl-block': {
        const r = reelBy(id); if (!r) return true;
        if (!(await x.confirmBox(`${r.name} यांच्या सर्व रील्स तुम्हाला दिसणार नाहीत. ‘रील जोडा’ पानातून कधीही अनब्लॉक करता येईल.`, 'हो, ब्लॉक करा', 'नको'))) return true;
        blocked = [...blocked.filter((b) => b.uid !== r.uid), { uid: r.uid, name: r.name }]; S('gulal.blocked', blocked);
        playing = ''; x.toast(`${r.name} ब्लॉक केले`); x.render(); return true;
      }
      case 'rl-unblock': blocked = blocked.filter((b) => b.uid !== el.dataset.uid); S('gulal.blocked', blocked); x.toast('अनब्लॉक केले'); x.render(); return true;
      case 'rl-add': if (!admin) return true; if (x.view() === 'reels') playing = ''; mine = null; x.go('reel-add'); return true;
      case 'rl-subj': {
        addSubj = el.dataset.v;
        el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === el));
        return true;
      }
      case 'rl-rules':
        sheet(`<b class="gh-st">रील्सचे नियम</b><ol class="rl-rules">${RULES.map((t) => `<li>${t}</li>`).join('')}</ol>
          <button class="gd-btn" data-act="rl-rules-ok">समजले, मान्य</button>`);
        return true;
      case 'rl-rules-ok': S('gulal.reelTerms', true); { const c = document.getElementById('rl-terms'); if (c) c.checked = true; } return true;
      case 'rl-del': {
        if (!(await x.confirmBox('ही रील कायमची हटवायची?', 'हो, हटवा', 'नको'))) return true;
        try { await backend.reelDelete(id); feed = (feed || []).filter((r) => r.id !== id); S('gulal.reelCache', null); mine = (mine || []).filter((r) => r.id !== id); saved = saved.filter((r) => r.id !== id); S('gulal.reelSaved', saved); x.toast('रील हटवली'); x.render(); }
        catch (_) { x.toast('हटवता आली नाही — पुन्हा प्रयत्न करा'); }
        return true;
      }
      case 'rl-admin': queue = null; x.go('reel-admin'); return true;
      case 'rl-set': {
        try {
          await backend.reelSet(id, el.dataset.v);
          x.toast({ ok: 'मंजूर — आता सर्वांना दिसेल', no: 'रील लपवली', clear: 'तक्रारी काढल्या' }[el.dataset.v]);
          queue = null; feed = null; S('gulal.reelCache', null); if (x.view() === 'reels') load(true); x.render();
        } catch (_) { x.toast('बदल झाला नाही — admin खाते तपासा'); }
        return true;
      }
      default: return false;
    }
  }

  // दुवा पेस्ट केल्यावर पूर्वावलोकन + YouTube वरून शीर्षक (मिळाल्यास)
  async function input(el) {
    if (el.id !== 'rl-link') return false;
    const lk = parseLink(el.value); const box = document.getElementById('rl-prev');
    if (!box) return true;
    if (!lk) { box.hidden = !el.value.trim(); box.innerHTML = el.value.trim() ? `<span class="rl-bad">${ic('warn')} हा YouTube Shorts / Instagram Reel दुवा वाटत नाही</span>` : ''; return true; }
    box.hidden = false;
    const id = lk.id;
    box.innerHTML = lk.src === 'ig'
      ? `<span class="rl-thumb ig">${ic('play')}</span><span class="grow"><b>Instagram रील सापडली ✓</b><small>instagram.com/reel/${id}</small></span>`
      : `<span class="rl-thumb"><img src="${thumbUrl(id)}" alt="" onerror="this.remove()">${ic('play')}</span><span class="grow"><b>YouTube व्हिडिओ सापडला ✓</b><small>youtube.com/shorts/${id}</small></span>`;
    const t = document.getElementById('rl-title');
    if (lk.src === 'yt' && t && !t.value.trim()) {
      try {
        const ctl = new AbortController(); setTimeout(() => ctl.abort(), 4000);
        const j = await (await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(id))}`, { signal: ctl.signal })).json();
        if (j?.title && !t.value.trim()) t.value = String(j.title).slice(0, 90);
      } catch (_) { /* शीर्षक विद्यार्थी स्वतः लिहील */ }
    }
    return true;
  }
  async function submit(form) {
    if (form.id !== 'rl-form') return false;
    const lk = parseLink(document.getElementById('rl-link')?.value);
    const by = (document.getElementById('rl-by')?.value || '').trim().slice(0, 40);
    const title = (document.getElementById('rl-title')?.value || '').trim();
    const line = (document.getElementById('rl-line')?.value || '').trim();
    if (!lk) { x.toast('YouTube Shorts किंवा Instagram Reel चा योग्य दुवा पेस्ट करा'); return true; }
    if (title.length < 3) { x.toast('शीर्षक लिहा'); return true; }
    if (/https?:|www\.|youtu\.?be|\.com/i.test(title)) { x.toast('शीर्षकात दुवा नको — व्हिडिओ कशाबद्दल आहे ते लिहा'); document.getElementById('rl-title')?.focus(); return true; }
    if (!addSubj) { x.toast('विषय निवडा'); return true; }
    if (!document.getElementById('rl-terms')?.checked) { x.toast('आधी रील्सचे नियम मान्य करा'); return true; }
    S('gulal.reelTerms', true);
    const nm = (x.playerName() || 'विद्यार्थी').slice(0, 30);
    busy = true; x.render();
    try {
      await backend.reelAdd({ [lk.src]: lk.id, title, line, subj: addSubj, name: admin ? 'गुलाल टीम' : (nm.length >= 2 ? nm : 'विद्यार्थी'), by: admin ? by : '', live: admin });
      x.toast(admin ? 'रील प्रसिद्ध झाली ✓ आता सर्वांना दिसेल' : 'रील तपासणीसाठी पाठवली ✓ मंजूर झाल्यावर सर्वांना दिसेल'); addSubj = ''; mine = null; if (admin) feed = null;
      const f = document.getElementById('rl-form'); f?.reset();
    } catch (e) { x.toast(e?.code === 'auth-required' ? 'आधी लॉगिन करा' : 'पाठवता आली नाही — पुन्हा प्रयत्न करा'); }
    busy = false; x.render();
    return true;
  }

  return {
    homeStrip, meRow, bind, click, input, submit, refreshAdmin, load, isAdmin: () => admin,
    views: { reels: feedView, 'reel-add': addView, 'reel-admin': adminView },
    stop: () => { playing = ''; io?.disconnect(); io = null; x.hideBox?.('reel'); },
  };
}
