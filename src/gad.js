// ---------- 🏰 गड सर करा ----------
// प्रत्येक बरोबर उत्तराने एक मशाल पेटते; विषयाच्या मशाली पूर्ण झाल्या की दरवाजा उघडतो; १२ मशालींनंतर गड सर.
// प्रत्येक गडावर परीक्षेचे पुढचे चार विषय + शेवटी मिश्र प्रश्न. प्रगती परीक्षेनुसार localStorage मध्ये.
import './gad.css';

const GEO = {"torch": [[273.5, 1743.8, 30.1, 1], [361.1, 1722.6, 29.8, 1], [619.7, 1450.0, 29.2, 1], [696.0, 1469.0, 29.6, 1], [342.3, 1227.4, 29.0, 1], [415.8, 1216.6, 28.7, 1], [583.4, 1035.4, 28.7, 1], [651.7, 1044.3, 29.1, 1], [484.7, 643.6, 30.2, 1], [583.4, 644.1, 30.2, 1], [349.5, 540.7, 28.9, 1], [732.8, 541.6, 29.1, 1], [653.1, 1870.5, 37.3, 0], [438.8, 1773.3, 36.8, 0], [125.3, 1589.2, 35.3, 0], [323.8, 1511.5, 35.6, 0], [535.2, 1465.8, 35.9, 0], [878.9, 1376.2, 34.8, 0], [719.0, 1290.9, 35.2, 0], [523.4, 1230.9, 35.4, 0], [210.5, 1160.8, 34.2, 0], [379.4, 1080.8, 34.7, 0], [754.4, 1016.8, 35.0, 0], [677.9, 926.3, 34.7, 0]], "gate": [[319.8, 1787.3], [657.8, 1513.9], [380.1, 1276.4], [618.1, 1094.9]], "path": [[846.4, 2015.9], [785.8, 1976.8], [728.3, 1936.6], [671.0, 1899.8], [613.2, 1868.1], [555.1, 1841.0], [497.0, 1817.6], [439.7, 1796.4], [383.2, 1776.6], [327.7, 1757.6], [273.4, 1738.8], [220.5, 1718.9], [169.5, 1696.3], [124.2, 1667.2], [116.1, 1627.5], [171.5, 1601.5], [227.0, 1579.2], [282.4, 1560.1], [337.8, 1543.4], [393.1, 1528.9], [448.4, 1516.7], [503.5, 1506.6], [558.5, 1498.4], [613.1, 1491.9], [667.4, 1486.8], [721.3, 1482.1], [774.6, 1476.5], [827.1, 1467.8], [877.3, 1452.7], [903.4, 1423.3], [853.6, 1395.0], [802.3, 1368.9], [750.9, 1344.9], [699.4, 1323.2], [648.0, 1304.4], [596.6, 1288.8], [545.4, 1276.4], [494.6, 1267.0], [444.2, 1260.3], [394.3, 1255.7], [345.0, 1251.6], [296.4, 1247.2], [248.9, 1239.0], [204.5, 1223.9], [216.9, 1198.4], [265.2, 1176.6], [313.6, 1154.3], [362.0, 1133.5], [410.7, 1115.0], [459.6, 1100.1], [508.6, 1089.1], [557.6, 1081.8], [606.5, 1077.4], [655.2, 1074.4], [703.5, 1070.0], [751.4, 1061.4], [791.5, 1043.0], [750.7, 1016.8], [705.7, 989.1], [659.8, 960.8], [613.6, 932.3], [567.4, 903.1], [521.5, 871.9], [480.4, 836.6], [512.8, 798.2], [531.2, 760.8]], "box": {"2": [329, 1183, 101, 102], "3": [567, 1002, 101, 101]}};
const LS = 'gulal.gad';
const TORCHES = [2, 3, 3, 2, 2];
const read = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (_) { return {}; } };
const write = (x) => { try { localStorage.setItem(LS, JSON.stringify(x)); } catch (_) { /* जागा नाही */ } };
const soundOn = () => { try { return localStorage.getItem('sarav-sound') !== 'false'; } catch (_) { return true; } };
const setSound = (v) => { try { localStorage.setItem('sarav-sound', JSON.stringify(v)); } catch (_) { /* */ } };

// d: { mr, esc, mrT, toast, share, record, subjects(): [{sid,n}], question(sid|null), examId() }
export function createGad(ctx) {
  let live = null;
  const state = () => { const s = read()[ctx.examId()] || {}; return { n: Math.max(0, s.n | 0), lit: Math.max(0, Math.min(12, s.lit | 0)) }; };
  const save = (st) => write({ ...read(), [ctx.examId()]: { n: st.n, lit: st.lit } });
  const gates = (n) => { const a = ctx.subjects(); return [0, 1, 2, 3].map((k) => a[(n * 4 + k) % a.length]); };
  const view = () => `<div class="gadk"><div id="gd-sc" style="background-image:url(./gad/dark.webp)" role="img" aria-label="डोंगरावरचा गड, मशालींची वाट आणि चार दरवाजे"><canvas id="gd-cv" width="1080" height="2160"></canvas></div>
    <div class="sh"></div><canvas id="gd-px"></canvas>
    <header><button class="bk" data-act="back" aria-label="मागे"><svg width="12" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2L2 10l8 8"/></svg></button><h1>गड सर करा<small>गड ${ctx.mr(state().n + 1)}</small></h1><button id="gd-vw">पूर्ण गड</button><button id="gd-sd" aria-label="आवाज"></button></header>
    <section id="gd-cd" aria-live="polite"></section></div>`;
  const stop = () => { live?.stop(); live = null; };
  const mount = () => {
    stop();
    const root = document.querySelector('.gadk'); if (!root) return;
    const st = state();
    const G = [...gates(st.n), { sid: null, n: 'अंतिम चढाई' }].map((g, i) => ({ ...g, t: TORCHES[i] }));
    live = climb(root, st, G, { ...ctx, save, gates, next: () => { save({ n: st.n + 1, lit: 0 }); document.querySelector('.gadk').outerHTML = view(); mount(); } });
  };
  // मेनूतील ओळ
  const line = () => { const s = state(); return s.lit >= 12 ? `गड ${ctx.mr(s.n + 1)} सर झाला!` : s.lit || s.n ? `गड ${ctx.mr(s.n + 1)} • ${ctx.mr(s.lit)}/१२ मशाली` : 'प्रश्न सोडवा, मशाली पेटवा'; };
  return { view, mount, stop, line };
}

function climb(root, st, G, d) {
let alive=true;
const $=i=>root.querySelector('#gd-'+i),RM=matchMedia('(prefers-reduced-motion:reduce)').matches,mr=d.mr,esc=d.esc,wait=t=>new Promise(r=>setTimeout(()=>{if(alive)r()},RM?Math.min(t,150):t));
const TR=GEO.torch.filter(t=>!t[3]),SCN=GEO.torch.filter(t=>t[3]),N=TR.length,start=G.map((g,i)=>G.slice(0,i).reduce((a,b)=>a+b.t,0));
let lit=st.lit,mode='home',snd=soundOn(),over=false,W=0,H=0,busy=false;
const seg=n=>{let i=G.length-1;while(i&&start[i]>n)i--;return i};
// ---- scene parts ----
const sc=$('sc'),el=(c,h,x,y)=>{const e=document.createElement('div');e.className=c;e.innerHTML=h;e.style.left=x+'px';e.style.top=y+'px';sc.append(e);return e};
const flame=(t,i)=>{const k=t[2]/92,e=el('f off','<i style="background-image:url(./gad/flame.webp)"></i>',t[0],t[1]);e.style.transform=`scale(${k*1.12})`;e.firstChild.style.animationDelay=-(i*.137%0.85)+'s';return e};
const FT=TR.map(flame),FS=SCN.map(flame);
const OP=[2,3].map(g=>{const b=GEO.box[g],e=document.createElement('img');e.src=`./gad/open${g}.webp`;e.alt='';e.className='op';Object.assign(e.style,{left:b[0]+'px',top:b[1]+'px',width:b[2]+'px',height:b[3]+'px',webkitMask:'radial-gradient(closest-side,#000 72%,transparent)',mask:'radial-gradient(closest-side,#000 72%,transparent)'});sc.insertBefore(e,FT[0]);return e});
const lock='<svg width="12" height="15" fill="currentColor"><rect y="6" width="12" height="9" rx="2.500"/><path d="M3 7V4.500a3 3 0 0 1 6 0V7" fill="none" stroke="currentColor" stroke-width="2"/></svg>',tick='<svg width="14" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6l4 4 6-8"/></svg>';
const TG=GEO.gate.map((g,i)=>el('tg','<span></span>',g[0],g[1]+12)),me=el('','<span>तुम्ही</span>',0,0);me.id='gd-me';
// ---- where the climber stands: position along the path ----
const PT=GEO.path,CUM=[0];for(let i=1;i<PT.length;i++)CUM.push(CUM[i-1]+Math.hypot(PT[i][0]-PT[i-1][0],PT[i][1]-PT[i-1][1]));
const at=s=>{let i=CUM.findIndex(c=>c>=s);if(i<1)return i<0?PT.at(-1):PT[0];const k=(s-CUM[i-1])/(CUM[i]-CUM[i-1]);return[0,1].map(j=>PT[i-1][j]+(PT[i][j]-PT[i-1][j])*k)};
let lo=0;const TS=TR.map(t=>{let b=1e9,k=lo;for(let i=lo;i<PT.length;i++){const d=Math.hypot(PT[i][0]-t[0],PT[i][1]-t[1]);if(d<b){b=d;k=i}}lo=k;return CUM[k]});
const spot=n=>n>=N?CUM.at(-1):n?TS[n-1]:0;let ps=0;
const putMe=()=>{const p=at(ps);me.style.left=p[0]+'px';me.style.top=p[1]+'px'};
const walk=(to,ms)=>new Promise(r=>{const a=ps,t0=performance.now();if(RM){ps=to;putMe();return r()}const f=t=>{const k=Math.min(1,(t-t0)/ms),e=k<.5?2*k*k:1-(2-2*k)**2/2;ps=a+(to-a)*e;putMe();k<1?requestAnimationFrame(f):r()};requestAnimationFrame(f)});
// ---- camera ----
let foot=230;function cam(){const f=W/1080,all=over;let s,x,y;if(all){s=Math.max(f,Math.min((H-foot*.55)/1880,f*1.2));s=f;const top=H-foot*.62-1905*s;y=Math.min(0,Math.max(H-2160*s,top));if(2160*s<H)y=0;x=0}else{s=f*1.32;const p=at(ps),n=GEO.gate[seg(Math.min(lit,N-1))]||[520,760],cx=(p[0]+n[0])/2,cy=(p[1]+n[1])/2;x=Math.min(0,Math.max(W-1080*s,W/2-cx*s));y=Math.min(0,Math.max(H-2160*s-foot*.8,(H-foot)*.56+20-cy*s))}
 sc.style.transform=`translate(${x}px,${y}px) scale(${s})`;const u=1/s;TG.forEach(e=>e.style.transform=`scale(${u})`);me.style.transform=`scale(${u})`;$('vw').textContent=over?'जवळून पाहा':'पूर्ण गड'}
// ---- torchlight painted from the lit render ----
const cv=$('cv'),x=cv.getContext('2d'),lt=new Image();
const patch=(px,py,r,sq=1)=>{const c=document.createElement('canvas');c.width=c.height=2*r;const q=c.getContext('2d'),g=q.createRadialGradient(r,r,0,r,r,r);[[0,1],[.38,.94],[.62,.62],[.82,.22],[1,0]].forEach(a=>g.addColorStop(a[0],`rgba(0,0,0,${a[1]})`));q.fillStyle=g;q.fillRect(0,0,2*r,2*r);q.globalCompositeOperation='source-in';q.drawImage(lt,px-r,py-r,2*r,2*r,0,0,2*r,2*r);return[c,px-r,py-r]};
function shine(px,py,r,ms=0){const[c,a,b]=patch(px,py,r);if(!ms||RM){x.drawImage(c,a,b);return}
 const old=document.createElement('canvas');old.width=old.height=2*r;old.getContext('2d').drawImage(cv,a,b,2*r,2*r,0,0,2*r,2*r);const t0=performance.now();return new Promise(done=>{const f=t=>{const k=Math.min(1,(t-t0)/ms),fk=k<1?Math.max(0,k*(1+.16*Math.sin(t/38))):1;x.clearRect(a,b,2*r,2*r);x.drawImage(old,a,b);x.globalAlpha=Math.min(1,fk);x.drawImage(c,a,b);x.globalAlpha=1;k<1?requestAnimationFrame(f):done()};requestAnimationFrame(f)})}
const opened=g=>lit>=start[g]+G[g].t;
function paint(){x.clearRect(0,0,1080,2160);TR.forEach((t,i)=>{FT[i].classList.toggle('off',i>=lit);if(i<lit)shine(t[0],t[1]-20,250)});GEO.gate.forEach((g,i)=>{const o=opened(i);[0,1].forEach(k=>FS[2*i+k].classList.toggle('off',!o));if(o)shine(g[0],g[1]-60,230);if(i>1)OP[i-2].classList.toggle('s',o)});const w=lit>=N;[8,9,10,11].forEach(i=>FS[i].classList.toggle('off',!w));if(w)shine(535,640,430);tags()}
function tags(){const s=seg(lit);TG.forEach((e,i)=>{const o=opened(i);e.className='tg '+(o?'d':i===s&&lit<N?'n':'');e.firstChild.innerHTML=(o?tick:lock)+esc(G[i].n)})}
// ---- gulal and sparks ----
const pc=$('px'),p2=pc.getContext('2d');let ps2=[],pr=0;const blob={};
const bl=c=>blob[c]||(blob[c]=(()=>{const v=document.createElement('canvas');v.width=v.height=128;const q=v.getContext('2d'),g=q.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,c+'70');g.addColorStop(.5,c+'30');g.addColorStop(1,c+'00');q.fillStyle=g;q.fillRect(0,0,128,128);q.fillStyle=c;for(let i=0;i<120;i++){const a=Math.random()*6.283,r=Math.random()**.7*56;q.globalAlpha=.25+Math.random()*.4;q.fillRect(64+r*Math.cos(a),64+r*Math.sin(a),1.2,1.2)}return v})());
function burst(X,Y,n,pw,cs,big){if(RM)return;for(let i=0;i<n;i++){const a=Math.random()*6.283,v=pw*(.15+Math.random()**.8),b=big&&i%7===0;ps2.push({x:X,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-pw*.35,r:b?34+Math.random()*70:1+Math.random()*2.6,b,c:cs[i%cs.length],l:1,d:b?.007+Math.random()*.006:.008+Math.random()*.014})}if(!pr)pr=requestAnimationFrame(pt)}
function pt(){p2.clearRect(0,0,W,H);ps2.forEach(p=>{p.vx*=.955;p.vy=p.vy*.955+(p.b?.012:.05);p.x+=p.vx;p.y+=p.vy;p.l-=p.d;if(p.l<=0)return;p2.globalAlpha=p.b?Math.min(1,(1-p.l)*7)*p.l*.75:Math.min(1,p.l*1.5);if(p.b){const r=p.r*(1.7-p.l*.8);p2.drawImage(bl(p.c),p.x-r,p.y-r,2*r,2*r)}else{p2.fillStyle=p.c;p2.beginPath();p2.arc(p.x,p.y,p.r,0,7);p2.fill()}});p2.globalAlpha=1;ps2=ps2.filter(p=>p.l>0);pr=ps2.length?requestAnimationFrame(pt):0}
const scr=(X,Y)=>{const m=new DOMMatrix(getComputedStyle(sc).transform);return[X*m.a+m.e,Y*m.d+m.f]};
const GC=['#f0287f','#ffb400','#ff6a1f','#9a4be0','#1fb45f'];
// ---- sound, made on the spot ----
let ac;const SN=(k)=>{if(!snd)return;try{ac=ac||new AudioContext();ac.resume();const t=ac.currentTime,o=ac.createGain();o.connect(ac.destination);const tone=(f,d,l,g=.16)=>{const s=ac.createOscillator(),v=ac.createGain();s.frequency.value=f;s.type='triangle';v.gain.setValueAtTime(0,t+d);v.gain.linearRampToValueAtTime(g,t+d+.01);v.gain.exponentialRampToValueAtTime(.001,t+d+l);s.connect(v).connect(o);s.start(t+d);s.stop(t+d+l)};
 const air=(d,f0,f1,g)=>{const b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.sin(Math.PI*(i/a.length)**.5);const s=ac.createBufferSource(),q=ac.createBiquadFilter(),v=ac.createGain();s.buffer=b;q.type='bandpass';q.frequency.setValueAtTime(f0,t);q.frequency.exponentialRampToValueAtTime(f1,t+d);v.gain.value=g;s.connect(q).connect(v).connect(o);s.start()};
 if(k==='fire')air(.7,300,1600,.7);if(k==='ok'){tone(784,0,.25);tone(1175,.09,.4)}if(k==='no')tone(196,0,.3,.2);if(k==='gate'){air(1.3,160,90,1.6);[587,740,880,1175].forEach((f,i)=>tone(f,.5+i*.12,.9,.13))}if(k==='win'){[587,740,880,1175,1480].forEach((f,i)=>tone(f,i*.13,1.4,.14));air(1.4,200,2600,.6)}}catch(e){}};
// ---- bottom card ----
const cd=$('cd'),show=h=>{cd.innerHTML=h;cd.classList.remove('in');void cd.offsetWidth;cd.classList.add('in');foot=cd.offsetHeight-44;cam();save()};
const bars=()=>{const s=seg(lit);return`<div class="ba">${Array.from({length:G[s].t},(_,i)=>`<i class="${start[s]+i<lit?'o':''}"></i>`).join('')}</div>`};
function home(){mode='home';if(lit>=N){over=true;show(`<h2>गड ${mr(st.n+1)} सर झाला!</h2><p>चारही दरवाजे उघडले. यशाचा गुलाल उधळा, मग पुढचा गड!</p><div class="op4" style="margin:0 0 12px"><button id="gd-cl">गुलाल उधळा</button><button id="gd-sh">मित्रांना सांगा</button></div><button class="go" id="gd-nf"><span>पुढचा गड चढा</span><small>${d.gates(st.n+1).length>1?esc(d.gates(st.n+1)[0].n)+'पासून':''}</small></button>`);$('cl').onclick=party;$('sh').onclick=()=>d.share(st.n+1);$('nf').onclick=()=>{if(!busy)d.next()};return}
 const s=seg(lit),left=start[s]+G[s].t-lit;show(s===4?`<h2>अंतिम चढाई: महादरवाजा</h2><p>आणखी ${mr(left)} ${left>1?'मशाली':'मशाल'}, आणि गड सर!</p>${bars()}<button class="go" id="gd-nx"><span>पुढची मशाल पेटवा</span><small>मिश्र प्रश्न</small></button>`:`<h2>पुढचा दरवाजा: ${esc(G[s].n)}</h2><p>आणखी ${mr(left)} ${left>1?'मशाली':'मशाल'} पेटवा, दरवाजा उघडेल.</p>${bars()}<button class="go" id="gd-nx"><span>पुढची मशाल पेटवा</span><small>१ प्रश्न</small></button>`);$('nx').onclick=ask}
function ask(){if(busy)return;const s=seg(lit),q=d.question(G[s].sid);if(!q){d.toast('प्रश्न लोड होत आहेत — पुन्हा प्रयत्न करा');return}mode='ask';over=false;
 const o=q.o.map((v,i)=>[Math.random(),v,i===0]).sort((m,n)=>m[0]-n[0]),mx=Math.max(...q.o.map(v=>String(v).length));
 show(`<p class="q"><span>${esc(G[s].n)}</span><span>मशाल ${mr(lit+1)}/${mr(N)}</span></p><h2 class="${q.q.length>52?'sm':''}"></h2><div class="op4 ${mx>17?'one':''}"></div>`);cd.querySelector('h2').textContent=d.mrT(q.q);const bx=cd.querySelector('.op4');o.forEach(([,v,ok])=>{const e=document.createElement('button');e.textContent=d.mrT(String(v));if(ok)e.dataset.ok=1;e.onclick=()=>pick(e,ok,q,bx);bx.append(e)});foot=cd.offsetHeight-44;cam()}
async function pick(e,ok,q,bx){if(busy)return;busy=true;const ex=d.mrT(q.e||'');d.record(q,ok);[...bx.children].forEach(c=>{c.disabled=true;if(c.dataset.ok)c.classList.add('y')});if(!ok)e.classList.add('x');SN(ok?'ok':'no');
 if(!ok){const p=document.createElement('p');p.className='ex';p.textContent=ex||'बरोबर उत्तर हिरव्या रंगात दाखवले आहे.';const g=document.createElement('button');g.className='go c';g.textContent='दुसरा प्रश्न';g.onclick=()=>{busy=false;ask()};cd.append(p,g);foot=cd.offsetHeight-44;cam();g.focus({preventScroll:true});return}
 await wait(650);await light(ex);busy=false}
async function light(ex){const s=seg(lit),i=lit,t=TR[i];mode='show';cd.innerHTML=`<h2>बरोबर!</h2><p></p>`;cd.querySelector('p').textContent=ex.length>130?ex.slice(0,128)+'…':ex;foot=cd.offsetHeight-44;cam();
 const go=walk(TS[i],1500);await wait(1050);FT[i].classList.remove('off');SN('fire');const[X,Y]=scr(t[0],t[1]-24);burst(X,Y,46,3.2,['#ffd25e','#ff8a1f','#fff0b0']);const sh=shine(t[0],t[1]-20,250,900);lit++;save();tags();await Promise.all([go,sh]);save();
 if(opened(s)&&s<4)await gate(s);else if(lit>=N)return win();await wait(700);home()}
async function gate(s){cd.innerHTML=`<h2>${esc(G[s].n)}: दरवाजा उघडला!</h2><p>शाब्बास! पुढच्या विषयाकडे चला.</p>`;foot=cd.offsetHeight-44;const g=GEO.gate[s];await wait(250);SN('gate');[0,1].forEach(k=>FS[2*s+k].classList.remove('off'));if(s>1)OP[s-2].classList.add('s');const[X,Y]=scr(g[0],g[1]-60);burst(X,Y,120,5,GC,true);await shine(g[0],g[1]-60,230,1300);tags();await wait(1100)}
async function win(){cd.innerHTML='<h2>महादरवाजा उघडतोय…</h2><p>शेवटची चढाई पूर्ण!</p>';over=true;cam();await walk(CUM.at(-1),2200);[8,9,10,11].forEach(i=>FS[i].classList.remove('off'));SN('fire');await shine(535,640,430,1400);tags();home();party()}
async function party(){SN('win');over=true;cam();for(let i=0;i<5;i++){const[X,Y]=scr(300+Math.random()*480,330+Math.random()*180);burst(X,Y,150,8,[GC[4-i],GC[(5-i)%5]],true);await wait(330)}}
// ---- controls ----
const sp=()=>{$('sd').innerHTML=`<svg width="21" height="19" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7v5h3l5 4V3L5 7z"/>${snd?'<path d="M14 6.500a4 4 0 0 1 0 6M16.500 4a8 8 0 0 1 0 11"/>':'<path d="M14.500 7l5 5M19.500 7l-5 5"/>'}</svg>`;$('sd').setAttribute('aria-pressed',snd)};
$('sd').onclick=()=>{snd=!snd;setSound(snd);sp()};$('vw').onclick=()=>{over=!over;cam()};
function save(){st.lit=lit;d.save(st)}
sp();ps=spot(lit);putMe();
const size=()=>{if(!alive)return;W=root.clientWidth;H=root.clientHeight;const r=Math.min(devicePixelRatio||1,2);pc.width=W*r;pc.height=H*r;p2.setTransform(r,0,0,r,0,0);foot=cd.offsetHeight-44;cam()};
over=true;const ro=new ResizeObserver(size);home();setTimeout(()=>{if(alive&&mode==='home'&&lit<N&&over){over=false;cam()}},1900);size();tags();ro.observe(root);lt.onload=()=>{if(alive)paint()};lt.src='./gad/lit.webp';
return{stop(){alive=false;ro.disconnect();if(pr)cancelAnimationFrame(pr);try{ac&&ac.close()}catch(e){}}};
}
