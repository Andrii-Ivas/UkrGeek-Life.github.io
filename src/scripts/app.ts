// @ts-nocheck
// Логіка інтерфейсу UkrGeekLife: рубка, трекер, ядро, термінал, меню.
// Дані типізовані в src/data/site.ts; цей файл перенесено з v4 як є і типізується поступово.
import { MENU, PJ, VID, INTRO, LEGACY, DOSK, TL, CULT, STACK, INTS, CHLOG, ROAD, COLLAB, CHANS, KEYS, CAT, DEXP, PAGES } from '../data/site';
import { addChat, chat, toggleSave, isSaved } from './store';
import { igList, igImg, igReels } from './ig';
import { track } from './interest';
import { greetLines } from './greet';
import { makeStitch, drawStitch } from './vyshyvanka';
const SEC_T={identity:'about',arsenal:'hardware',media:'video',log:'blog',system:'leila',contact:'about'},SUB_T={code:'code',pw:'power',media:'media',photo:'photo',music:'music',reels:'photo'};
import { nextOracle } from './oracle-gen';
import { consent, askConsent, openLeila, listen, canListen, LISTEN_ERR, API } from './voice';
import { unlock } from './ach';
import { play } from './player';
import { mediaOk, saveConsent as saveC } from './consent';

{
const $=id=>document.getElementById(id);
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrowQ=matchMedia('(max-width:860px)');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SANDBOX=!!window.claude||/claudeusercontent|claude\.ai|claude\.site/.test(location.hostname);

const t0=Date.now();













const R=MENU.map(m=>[m.id,m.n]);

/* ================= data ================= */
const idx=[['IT Support','залізо, мережі, сервери'],['Автоматизація','скрипти замість рутини'],['Python','основна мова'],['ADHD, OCD, тривожність','мій мозок так працює'],['Вегетаріанець','понад 10 років'],['Атеїст','тільки логіка'],['Патріот','Україна'],['Ковчег','3 коти, 2 собаки, черепаха'],['Open Source','ділюсь кодом']];
const mods=['PYTHON','OPENCV','LINUX / UBUNTU','SAMBA','ADB · SCRCPY','ESP32-S3','ARDUINO','WS2812B','FIGMA','MUST PV18','AGM 24V','ML'];




/* ================= menu, drawers, router ================= */
$('mnav').innerHTML=MENU.map((m,i)=>`<a href="#${m.id}" data-i="${i}" data-r="${m.id}"><span>[${i}]</span> ${m.n}<small>${m.d}</small></a>`).join('')+PAGES.map(p=>`<a class="ext" href="${p.href}"><span><i class="fa-solid ${p.icon}"></i></span> ${p.n}<small>${p.d}</small></a>`).join('');
let mAct=0;
const setSub=i=>{mAct=i;const m=MENU[i];
  $('msub').innerHTML=`<h3>${m.n}</h3><p>${m.d}</p><ul>${m.subs.map((x,j)=>`<li><a href="#${m.id}-${x[0]}"><span>${i}.${j+1}</span>${x[1]}</a></li>`).join('')}</ul>`;
  $('mnav').querySelectorAll('a').forEach(a=>a.classList.toggle('act',+a.dataset.i===i))};
$('mnav').addEventListener('pointerover',e=>{const a=e.target.closest('a');if(a&&a.dataset.i!=null&&+a.dataset.i!==mAct)setSub(+a.dataset.i)});
$('mnav').addEventListener('focusin',e=>{const a=e.target.closest('a');if(a&&a.dataset.i!=null&&+a.dataset.i!==mAct)setSub(+a.dataset.i)});
$('mnav').addEventListener('click',e=>{const a=e.target.closest('a');if(!a||a.dataset.i==null)return;if(matchMedia('(max-width:700px)').matches&&+a.dataset.i!==mAct){e.preventDefault();e.stopPropagation();setSub(+a.dataset.i)}});
const menu=$('menu'),pwr=$('pwr'),scrim=$('scrim');
const openM=v=>{menu.classList.toggle('on',v);pwr.setAttribute('aria-expanded',String(v));if(v){const i=Math.max(0,MENU.findIndex(m=>m.id===curView));setSub(i);menu.querySelector(`#mnav a[data-i="${i}"]`).focus()}};
pwr.addEventListener('click',()=>{closeD();openM(true)});
$('mclose').addEventListener('click',()=>{openM(false);pwr.focus()});
menu.addEventListener('click',e=>{if(e.target.closest('a')||e.target===menu)openM(false)});

const DR={scan:[$('d-scan'),$('b-scan')],core:[$('d-core'),$('b-core')]};
let openDr=null;
const openD=k=>{
  if(openDr===k)return;closeD(true);
  const [d,b]=DR[k];d.classList.add('on');d.removeAttribute('inert');d.setAttribute('aria-hidden','false');b.setAttribute('aria-expanded','true');
  scrim.classList.add('on');openDr=k;if(k==='core'){const sv=d.querySelector('svg[data-leila]');if(sv&&!still&&!document.documentElement.classList.contains('pref-still')){sv.classList.remove('boot-a');void sv.getBoundingClientRect();sv.classList.add('boot-a')}}setTimeout(()=>d.querySelector('[data-close]').focus(),60);
  if(k==='core')coreOpened();
};
const closeD=quiet=>{
  if(!openDr)return;const [d,b]=DR[openDr];
  d.classList.remove('on');d.setAttribute('inert','');d.setAttribute('aria-hidden','true');b.setAttribute('aria-expanded','false');
  scrim.classList.remove('on');openDr=null;if(!quiet)b.focus();
};
$('b-scan').addEventListener('click',()=>openDr==='scan'?closeD():openD('scan'));
$('b-core').addEventListener('click',()=>{if(openDr==='core'){closeD();return}openLeila()});
scrim.addEventListener('click',()=>closeD());
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeD()));

let curView='';
const parse=()=>{let h=decodeURIComponent(location.hash.slice(1));if(LEGACY[h])h=LEGACY[h];
  const i=h.indexOf('-'),v=i<0?h:h.slice(0,i),sb=i<0?'':h.slice(i+1);
  const m=MENU.find(x=>x.id===v)||MENU[0];const sub=m.subs.some(x=>x[0]===sb)?sb:m.subs[0][0];return {m,view:m.id,sub}};
const show=()=>{
  const {m,view,sub}=parse();
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+view));
  document.querySelectorAll('#mnav a').forEach(a=>{if(a.dataset.r===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  document.querySelectorAll('.subnav a').forEach(a=>a.setAttribute('aria-current',String(a.dataset.v===view&&a.dataset.s===sub)));
  document.querySelectorAll('.subnav a[aria-current=true]').forEach(a=>{const n=a.parentElement;if(n&&n.scrollWidth>n.clientWidth)n.scrollLeft=a.offsetLeft-n.clientWidth/2+a.offsetWidth/2;});
  const vel=$('v-'+view),pth=vel.querySelector(':scope > .path');if(pth)pth.textContent=`root@ukrgeek:~/${view}/${sub}$ ls`;
  const sn=m.subs.find(x=>x[0]===sub);
  document.title=(view==='home'?'':m.n+(sub!==m.subs[0][0]?' / '+sn[1]:'')+' · ')+'UkrGeekLife — Andrii Ivas';
  try{const seen=new Set(JSON.parse(localStorage.getItem('ug-seen')||'[]'));seen.add(view);localStorage.setItem('ug-seen',JSON.stringify([...seen]));if(MENU.every(x=>seen.has(x.id)))unlock('sections')}catch(e){}
  if(view!=='home')track([SEC_T[view],SUB_T[sub]].filter(Boolean));
  if(view==='arsenal')applyFilter(sub);
  if(view==='media'){mountVideo();if(['popular','streams','shorts','reels'].includes(sub)&&vtab!==sub){vtab=sub;renderV()}}
  if(view==='system'&&sub==='terminal')setTimeout(()=>$('cmd').focus({preventScroll:true}),60);
  const first=sub===m.subs[0][0];
  const el=view==='media'&&['popular','streams','shorts','reels'].includes(sub)?$('s-media-videos'):$(`s-${view}-${sub}`);
  if(view!==curView||first)scrollTo({top:0});
  if(!first&&el)setTimeout(()=>el.scrollIntoView({behavior:still?'auto':'smooth',block:'start'}),view!==curView?80:10);
  curView=view;
};
addEventListener('hashchange',show);
const go=r=>{closeD(true);if(location.hash==='#'+r)show();else location.hash=r};

/* subnav, sitemap */
MENU.forEach(m=>{const v=$('v-'+m.id);if(!v)return;const nv=document.createElement('nav');nv.className='subnav';nv.setAttribute('aria-label',m.n+' підрозділи');
  nv.innerHTML=m.subs.map(x=>`<a href="#${m.id}-${x[0]}" data-v="${m.id}" data-s="${x[0]}">${x[1]}</a>`).join('');
  const p=v.querySelector(':scope > .path');if(p)p.after(nv);else v.prepend(nv)});
$('smap').innerHTML=MENU.map((m,i)=>`<div><b><a href="#${m.id}">[${i}] ${m.n}</a></b>${m.subs.map(x=>`<a href="#${m.id}-${x[0]}">${x[1]}</a>`).join('')}</div>`).join('')+`<div><b>ЩЕ</b>${PAGES.map(p=>`<a href="${p.href}">${p.n}</a>`).join('')}</div>`;
/* ================= static render ================= */
$('idx').innerHTML=idx.map((x,i)=>`<li><span>[${String(i+1).padStart(2,'0')}]</span><span><b>${x[0]}:</b> ${x[1]}</span></li>`).join('');
$('launch').innerHTML=MENU.slice(1).map((m,i)=>`<a href="#${m.id}">[${i+1}] ${m.n}</a>`).join('')+PAGES.map(p=>`<a href="${p.href}">${p.n}</a>`).join('')+'<button type="button" data-intro>▶ INTRO</button>';
/* панель індикаторів у стилі MU-TH-UR (Чужий): один зелений фосфор, різні яскравості, випадкові перемикання */
{const L=$('leds'),N=96,lv=()=>{const r=Math.random();return r<.45?0:r<.78?1:r<.94?2:3};
L.innerHTML=[...Array(N)].map((_,i)=>`<i class="l${lv()}${i%7===3?' w':''}"></i>`).join('');
const cells=[...L.children] as HTMLElement[];
const tick=()=>{if(!document.hidden&&!document.documentElement.classList.contains('pref-still')){const k=2+Math.floor(Math.random()*6),s0=Math.floor(Math.random()*N),run=Math.random()<.25;
for(let j=0;j<k;j++){const c=cells[run?(s0+j)%N:Math.floor(Math.random()*N)];c.className='l'+lv()+(c.classList.contains('w')?' w':'')}}
setTimeout(tick,140+Math.random()*620)};tick()}
const idLines=idx.map((x,i)=>`[${String(i+1).padStart(2,'0')}] ${x[0].toUpperCase()}: ${x[1]}`).join('<br>');
$('m-id').innerHTML=`<div>${idLines}<br><br>${idLines}<br><br></div>`;
$('m-ar').innerHTML=PJ.slice(0,7).map(p=>'> '+esc(p.n.toUpperCase())).join('<br>')+'<br>+ '+(PJ.length-7)+' MORE';
const vLines=[...VID.popular,...VID.streams].map(v=>'▶ '+esc(v[1].toUpperCase().slice(0,34))).join('<br>');
$('m-vi').innerHTML=`<div>CH-01 :: @UKRGEEKLIFE<br>${vLines}<br><br>${vLines}<br><br></div>`;

/* projects */
const H=[30,55,80,105,120,110,90,70,95,115,85,50];
const G='fill="none" stroke="#00ff41" stroke-width="2"';
const S={
 box:`<rect x="110" y="20" width="100" height="130" ${G}/><rect x="122" y="32" width="76" height="6" fill="#00ff41"/><path d="M122 38h76v60h-76z" fill="#00ff41" opacity=".08"/><path d="M160 140c-2-26 2-44 0-62" ${G}/><path d="M160 114c-18-6-24-18-26-28 14 2 24 12 26 28zM160 96c18-6 24-18 26-28-14 2-24 12-26 28z" ${G}/><rect x="138" y="134" width="44" height="12" ${G}/><text x="220" y="40">LED</text><text x="220" y="140">H2O</text>`,
 light:H.map((h,i)=>`<rect x="${52+i*19}" y="${150-h}" width="12" height="${h}" fill="#00ff41" opacity="${(.35+i*.05).toFixed(2)}"/>`).join('')+'<line x1="44" y1="152" x2="284" y2="152" stroke="#00ff41"/><text x="44" y="24">400nm</text><text x="232" y="24">700nm</text>',
 arch:`<g ${G}><rect x="30" y="24" width="80" height="34"/><rect x="210" y="24" width="80" height="34"/><rect x="120" y="112" width="80" height="34"/></g><path d="M110 41h100M70 58l70 54M250 58l-70 54" stroke="#00ff41" stroke-dasharray="5 4"/><text x="44" y="46">NODE_A</text><text x="224" y="46">NODE_B</text><text x="142" y="134">CORE</text>`,
 pwr:`<g transform="translate(24 24) skewX(-10)"><rect width="96" height="50" ${G}/><path d="M32 0v50M64 0v50M0 25h96" stroke="#00ff41" opacity=".5"/></g><rect x="160" y="20" width="62" height="74" ${G}/><rect x="170" y="30" width="42" height="16" fill="#00ff41" opacity=".25"/><text x="174" y="86">PV18</text><rect x="150" y="116" width="40" height="34" ${G}/><rect x="200" y="116" width="40" height="34" ${G}/><text x="159" y="138">AGM</text><text x="209" y="138">AGM</text><path d="M112 60c24 0 30-10 48-10M191 94v22" ${G}/><text x="252" y="138">24V</text>`,
 esp:`<rect x="100" y="40" width="120" height="70" rx="4" ${G}/><rect x="140" y="58" width="40" height="34" fill="#00ff41" opacity=".2"/><text x="139" y="80">S3</text>${[...Array(9)].map((_,i)=>`<path d="M${108+i*13} 40v-10M${108+i*13} 110v10" stroke="#00ff41"/>`).join('')}${[...Array(10)].map((_,i)=>`<circle cx="${40+i*27}" cy="150" r="6" fill="#00ff41" opacity="${(.25+i*.075).toFixed(2)}"/>`).join('')}<text x="236" y="80">WS2812B</text>`,
 cam:`<rect x="70" y="50" width="120" height="50" rx="6" ${G}/><circle cx="200" cy="75" r="18" ${G}/><circle cx="200" cy="75" r="6" fill="#ff2a2a"/><path d="M130 100v40M100 140h60" stroke="#00ff41"/><text x="74" y="40">REC ● CAM_01</text>`,
 fix:`<path d="M60 120h200" stroke="#00ff41"/><rect x="90" y="60" width="90" height="50" ${G}/><path d="M200 40l40 60" stroke="#00ff41" stroke-width="3"/><circle cx="242" cy="104" r="4" fill="#ff8800"/><text x="96" y="90">12.6V OK</text><text x="60" y="145">SOLDER @ 350°C</text>`,
 py:`<text x="40" y="48" font-size="13">&gt;&gt;&gt; import cv2</text><text x="40" y="70" font-size="13">&gt;&gt;&gt; frames = scan(dir)</text><text x="40" y="92" font-size="13">&gt;&gt;&gt; dedup(frames)</text><text x="40" y="114" font-size="13">[OK] 0 duplicates</text><rect x="30" y="24" width="260" height="110" ${G}/><rect x="40" y="122" width="10" height="14" fill="#00ff41"/>`,
 lab:`${[0,1,2,3].map(i=>`<rect x="110" y="${22+i*32}" width="100" height="26" ${G}/><circle cx="196" cy="${35+i*32}" r="3" fill="#00ff41"/><path d="M120 ${35+i*32}h40" stroke="#00ff41" opacity=".5"/>`).join('')}<text x="222" y="40">UBUNTU</text><text x="222" y="104">SAMBA</text><path d="M60 80h50M210 80h50" stroke="#00ff41" stroke-dasharray="4 4"/>`,
 adb:`<rect x="60" y="30" width="110" height="80" ${G}/><rect x="200" y="20" width="56" height="110" rx="10" ${G}/><path d="M170 70h30" stroke="#00ff41" stroke-dasharray="4 3"/><text x="74" y="70">$ adb</text><text x="74" y="90">scrcpy</text><circle cx="228" cy="120" r="3" fill="#00ff41"/>`,
 yt:`<rect x="70" y="30" width="180" height="110" rx="18" ${G}/><path d="M145 62l40 23-40 23z" fill="#00ff41"/><text x="96" y="160">36 VIDEOS</text>`,
 vid:`<rect x="128" y="14" width="64" height="136" rx="8" ${G}/><circle cx="160" cy="70" r="18" ${G}/><path d="M154 61l16 9-16 9z" fill="#00ff41"/><rect x="140" y="112" width="40" height="4" fill="#00ff41"/><rect x="140" y="122" width="26" height="4" fill="#00ff41" opacity=".5"/><text x="204" y="40">9:16</text>`,
 ai:`${[...Array(5)].map((_,i)=>`<circle cx="${70+i*45}" cy="${60+(i%2)*40}" r="10" ${G}/>`).join('')}<path d="M80 62l35 36M125 98l35-36M170 62l35 36M215 98l35-36" stroke="#00ff41" opacity=".6"/><text x="110" y="150">PROMPT → VIDEO</text>`,
 dna:`<path d="M100 20c60 30 60 100 120 130M220 20c-60 30-60 100-120 130" ${G}/>${[0,1,2,3,4].map(i=>`<path d="M${118+i*2} ${38+i*24}h${84-i*4}" stroke="#00ff41" opacity=".5"/>`).join('')}<text x="232" y="90">COPY</text>`,
 cats:`<path d="M130 148c0-30 10-50 30-50s30 20 30 50z" ${G}/><path d="M140 100l-6-24 18 14M180 100l6-24-18 14" ${G}/><circle cx="160" cy="96" r="22" fill="#000" stroke="#00ff41" stroke-width="2"/><circle cx="152" cy="94" r="3" fill="#00ff41"/><circle cx="168" cy="94" r="3" fill="#00ff41"/><path d="M190 142c24 0 30-20 20-30" ${G}/><path d="M232 52c-6-8-18-2-12 8l12 10 12-10c6-10-6-16-12-8z" fill="#00ff41"/>`
};
$('cards').innerHTML=PJ.map(p=>`<article class="card" data-c="${p.c}"><svg viewBox="0 0 320 170" aria-hidden="true" font-family="JetBrains Mono, monospace" font-size="11" fill="#00ff41">${S[p.k]||''}</svg><div class="b"><button type="button" class="pjsave" data-save="project:${esc(p.k)}" data-title="${esc(p.n)}" aria-label="Зберегти проєкт ${esc(p.n)}">☆</button><span class="cat">${CAT[p.c]}</span><span class="st${p.st?' '+p.st:''}">${esc(p.s)}</span><h3>${esc(p.n)}</h3><p>${esc(p.d)}</p><div class="ctags">${p.t.map(t=>`<span>${esc(t)}</span>`).join('')}</div>${p.go?`<a class="go" href="#${p.go}">→ до відео</a>`:p.todo?`<div class="todo">Опис готується</div>`:''}</div></article>`).join('');
const cnt=c=>PJ.filter(p=>c==='all'||p.c===c).length;
$('pstat').innerHTML=[['all','ПРОЄКТІВ'],['hw','HARDWARE'],['code','CODE'],['media','MEDIA & AI']].map(([c,l])=>`<span><b>${cnt(c)}</b>${l}</span>`).join('');
$('filt').innerHTML=Object.entries(CAT).map(([k,v])=>`<button type="button" data-f="${k}" aria-pressed="${k==='all'}">${v} · ${cnt(k)}</button>`).join('');
function applyFilter(f){if(!CAT[f])f='all';$('filt').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.f===f)));
  document.querySelectorAll('#cards .card').forEach(c=>{c.hidden=!(f==='all'||c.dataset.c===f)})}
$('filt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const h='arsenal-'+b.dataset.f;if(location.hash==='#'+h)applyFilter(b.dataset.f);else history.replaceState(null,'','#'+h),show()});

/* photo */
$('grid8').innerHTML=[...Array(8)].map((_,i)=>`<a class="frame" href="https://www.instagram.com/andrii_photographer/" target="_blank" rel="noopener"><span><i class="fa-solid fa-camera-retro"></i>IMG_${String(i+1).padStart(3,'0')}<br>Відкрити в Instagram</span></a>`).join('');
/* videos */
const VT=[['popular','ПОПУЛЯРНІ'],['streams','СТРІМИ'],['shorts','SHORTS'],['reels','INSTAGRAM']];
let reels=null,reelsLoad=false;
// Фото з Instagram замість заглушок, коли сервер підключений
const igDate=s=>{try{return new Date(s).toLocaleDateString('uk-UA',{day:'numeric',month:'short',year:'numeric'})}catch(e){return ''}};
igList('photo').then(it=>{const ph=(it||[]).filter(x=>x.t!=='video').slice(0,12);if(!ph.length)return;
  $('grid8').innerHTML=ph.map(x=>`<a class="frame ig" href="${esc(x.link)}" target="_blank" rel="noopener"><img src="${esc(igImg(x))}" alt="${esc(x.cap?'Фото: '+x.cap:'Фото Андрія з Instagram')}" loading="lazy" decoding="async"><em>${esc(igDate(x.ts))}${x.t==='album'?' · альбом':''}</em></a>`).join('')});
let vtab='popular';
// Зберегти проєкт у кабінет
$('cards').addEventListener('click',e=>{const b=e.target.closest('.pjsave');if(!b)return;const on=toggleSave({id:b.dataset.save,type:'project',title:b.dataset.title,href:'/#arsenal'});b.textContent=on?'★':'☆';b.setAttribute('aria-pressed',String(on))});
document.querySelectorAll('#cards .pjsave').forEach(b=>{if(isSaved(b.dataset.save)){b.textContent='★';b.setAttribute('aria-pressed','true')}});
const renderV=()=>{
  $('vtabs').innerHTML=VT.map(([k,l])=>`<button type="button" role="tab" data-t="${k}" aria-selected="${k===vtab}">${l}</button>`).join('');
  if(vtab==='reels'){
    if(!reels&&!reelsLoad){reelsLoad=true;$('vl').innerHTML='<li class="muted">Завантажую reels…</li>';igReels().then(r=>{reels=r||[];reelsLoad=false;if(vtab==='reels')renderV()});return}
    if(reelsLoad)return;
    $('vl').innerHTML=reels.length?reels.map(v=>`<li><a href="${esc(v.link)}" target="_blank" rel="noopener" data-ig="${esc(v.id)}" data-title="${esc(v.cap||'Reel з Instagram')}"><span class="vth ig"><i class="fa-solid fa-play"></i><img src="${esc(igImg(v))}" alt="" loading="lazy"><em>${esc(igDate(v.ts))}</em></span><span>${esc(v.cap||'Reel з Instagram')}</span></a></li>`).join('')
      :'<li class="muted">Reels зʼявляться тут, щойно Instagram буде підключено. Поки дивись <a href="https://www.instagram.com/andrii_photographer/" target="_blank" rel="noopener">профіль в Instagram</a>.</li>';
    return}
  $('vl').innerHTML=VID[vtab].map(v=>{const url=v[2]==='short'?'https://www.youtube.com/shorts/'+v[0]:'https://www.youtube.com/watch?v='+v[0];
    return `<li><a href="${url}" target="_blank" rel="noopener" data-yt="${esc(v[0])}" data-short="${v[2]==='short'?1:''}" data-title="${esc(v[1])}"><span class="vth"><i class="fa-solid fa-play"></i><img src="https://i.ytimg.com/vi/${v[0]}/mqdefault.jpg" alt="" loading="lazy"><em>${v[2]==='short'?'SHORT':v[2]}</em></span><span>${esc(v[1])}</span></a></li>`}).join('');
};
$('vtabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){vtab=b.dataset.t;renderV();history.replaceState(null,'','#media-'+vtab);document.querySelectorAll('.subnav a').forEach(a=>a.setAttribute('aria-current',String(a.dataset.v==='media'&&a.dataset.s===vtab)))}});
$('vl').addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.remove()},true);
// Відео грає прямо на сайті і памʼятає, де ти зупинився. Ctrl/Cmd-клік відкриває YouTube.
$('vl').addEventListener('click',e=>{const g=e.target.closest('a[data-ig]');if(g&&!(e.ctrlKey||e.metaKey||e.shiftKey||e.button)){const v=(reels||[]).find(x=>x.id===g.dataset.ig);if(v){e.preventDefault();play({src:'ig',id:v.id,title:g.dataset.title,href:v.link,mp4:v.mp4,poster:igImg(v),short:true})}return}const a=e.target.closest('a[data-yt]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;e.preventDefault();play({src:'yt',id:a.dataset.yt,title:a.dataset.title,href:a.href,short:!!a.dataset.short})});
renderV();
let vMounted=false;
const embed=(box,auto,snd)=>{box.innerHTML='';const f=document.createElement('iframe');f.src=`https://www.youtube-nocookie.com/embed/${INTRO}?rel=0&modestbranding=1&playsinline=1${auto?'&autoplay=1'+(snd?'':'&mute=1'):''}`;f.title='Інтро каналу Ukrainian GeekLife';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';box.append(f)};
/* YouTube IFrame Player API: керована автоплей-інтро з діагностикою */
let YTP=null,ytLoad=null,ytWatch=0;
const loadYT=()=>ytLoad||(ytLoad=new Promise(r=>{if(window.YT&&YT.Player)return r(true);const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{prev&&prev();r(true)};const sc=document.createElement('script');sc.src='https://www.youtube.com/iframe_api';sc.async=true;sc.onerror=()=>r(false);document.head.append(sc);setTimeout(()=>r(false),6000)}));
const ytMsg=t=>{const fb=$('tfb');fb.style.display='';const ti=fb.querySelector('.ti');if(ti)ti.textContent=t};
const killYT=()=>{clearTimeout(ytWatch);try{YTP&&YTP.destroy()}catch(e){}YTP=null};
const playIntro=async snd=>{
  if(YTP&&YTP.unMute&&snd){YTP.unMute();YTP.setVolume(85);YTP.playVideo();return}
  killYT();const box=$('tvid');box.innerHTML='<div id="ytp" style="width:100%;height:100%"></div>';
  const ok=await loadYT();if(!teaserOn)return;
  if(!ok||!window.YT||!YT.Player){embed(box,true,snd);return}
  YTP=new YT.Player('ytp',{videoId:INTRO,host:'https://www.youtube-nocookie.com',width:'100%',height:'100%',
    playerVars:{autoplay:1,mute:snd?0:1,playsinline:1,rel:0,modestbranding:1,controls:1,origin:location.origin},
    events:{onReady:e=>{if(!snd)e.target.mute();e.target.playVideo();
        ytWatch=setTimeout(()=>{try{if(YTP&&YTP.getPlayerState()!==1)ytMsg('Браузер заблокував автоплей. Натисни ▶ на відео або «зі звуком».')}catch(x){}},4000)},
      onStateChange:e=>{if(e.data===1){clearTimeout(ytWatch);$('tfb').style.display='none'}if(e.data===0)setTimeout(()=>{if(teaserOn)enterSite()},900)},
      onError:e=>{clearTimeout(ytWatch);killYT();$('tvid').innerHTML='';ytMsg(e.data===101||e.data===150?'Вбудовування вимкнене: YouTube Studio → відео → «Дозволити вбудовування».':'YouTube не відтворив відео (код '+e.data+'). Відкрий кнопкою ▶ YOUTUBE.')}}});
};
const mountVideo=()=>{if(vMounted||SANDBOX)return;vMounted=true;if(!mediaOk()){const b=document.createElement('button');b.type='button';b.className='svcb ytask';b.textContent='▶ ЗАВАНТАЖИТИ ВІДЕО З YOUTUBE';b.title='YouTube побачить твою IP-адресу і може зберегти свої дані у браузері';b.onclick=()=>{saveC({media:true});embed($('vvid'),true);$('vfb').style.display='none'};$('vvid').replaceChildren(b);return}embed($('vvid'),false);$('vfb').style.display='none'};

/* identity, home, log, contact, system content */
$('stackg').innerHTML=STACK.map(([h,a])=>`<div><b>${h}</b>${a.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`).join('');
$('dosk').innerHTML=DOSK.map(([k,v])=>`<div class="row"><span>${k}</span><b>${esc(v)}</b></div>`).join('');
$('dexp').innerHTML=DEXP.map(([h,a])=>`<article><h3>${h}</h3><ul>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></article>`).join('');
$('tl').innerHTML=TL.map(([d,h,p])=>`<li><div class="d">[${d}]</div><b>${h}</b><p>${esc(p)}</p></li>`).join('');
$('cult').innerHTML=CULT.map(([h,p,n])=>`<div><b>${h}</b>${esc(p)}<small>// ${n}</small></div>`).join('');
$('ints').innerHTML=INTS.map(([i,h,p])=>`<div><i class="fa-solid ${i}" aria-hidden="true"></i><span><b>${h}</b><p>${p}</p></span></div>`).join('');
$('keysg').innerHTML=KEYS.map(([k,v])=>`<div${/^(T|V|0 – 6|Esc)$/.test(k)?' class="kb"':''}><kbd>${esc(k)}</kbd><span>${esc(v)}</span></div>`).join('');
$('chlog').innerHTML=CHLOG.map(([d,v,t])=>`<li><div class="d">[${d}] ${v}</div><p style="margin:4px 0 0">${esc(t)}</p></li>`).join('');
$('road').innerHTML=ROAD.map(t=>`<li>${esc(t)}</li>`).join('');
$('collab').innerHTML=COLLAB.map(t=>`<li>${esc(t)}</li>`).join('');
$('chan').innerHTML=CHANS.map(([i,n,h,u])=>`<a href="${u}" target="_blank" rel="noopener"><i class="${i}" aria-hidden="true"></i><span>${n}<small>${esc(h)}</small></span></a>`).join('');
$('about').innerHTML=[['Версія',CHLOG[0][1].replace(/^v/,'')+' · '+CHLOG[0][0]],['Код','Astro + TypeScript, Leaflet; серверні функції на Vercel, статика на GitHub Pages'],['Графіка','Canvas 2D, SVG, CSS 3D'],['Звук і голос','Web Audio, Speech Synthesis'],['Шрифти','JetBrains Mono, Orbitron, Inter (усі на самому сайті, без Google Fonts)'],['Вхід','Firebase Authentication, пароль сайт не зберігає'],['Доступність','озвучка, три рівні контрасту, розмір тексту, читабельний шрифт, зупинка анімацій'],['Іконки','Font Awesome'],['Приватність','скан рахується у браузері й не зберігається; ipapi.co питаю тільки після натискання СКАН МЕРЕЖІ'],['Кількість розділів',MENU.length+' розділів, '+MENU.reduce((a,m)=>a+m.subs.length,0)+' підрозділів']].map(([k,v])=>`<div class="row"><span>${k}</span><b>${esc(v)}</b></div>`).join('');
/* ================= clock ================= */
const fmt=new Intl.DateTimeFormat('uk-UA',{timeZone:'Europe/Kyiv',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
const mmss=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
const tcode=ms=>[ms/3600000,ms/60000%60,ms/1000%60,ms/40%25].map(v=>String(Math.floor(v)).padStart(2,'0')).join(':');

/* ================= typewriter ================= */
// Вітання складається під відвідувача в його браузері (greet.ts): час, імʼя, інтереси, світло за його чергою
let lines=greetLines(window.__ugPower||null);
const tp=$('type');let typed=false,typing=false;
const typeIt=()=>{
  lines=greetLines(window.__ugPower||null);
  if(still){tp.innerHTML=lines.map(esc).join('<br>');typed=true;return}
  let li=0,ci=0,txt='';typing=true;
  const step=()=>{if(li>=lines.length){tp.innerHTML=txt+'<i>_</i>';typing=false;typed=true;return}
    const L=lines[li];if(ci<L.length){txt+=esc(L[ci++]);tp.innerHTML=txt+'<i>_</i>';setTimeout(step,22+Math.random()*34)}else{txt+='<br>';li++;ci=0;setTimeout(step,260)}};step();
};
// Дані про світло прийшли пізніше: якщо вітання вже надруковане без них, оновлюємо його тихо
addEventListener('ug-power',()=>{if(!typed||typing)return;const nl=greetLines(window.__ugPower||null);if(nl.join()!==lines.join()){lines=nl;tp.innerHTML=lines.map(esc).join('<br>')+'<i>_</i>'}});

/* ================= pointer ================= */
const P={x:innerWidth/2,y:innerHeight/2,moved:false,lastMove:0,clicks:0,keys:0,dist:0,last:Date.now(),lx:null,ly:null,maxScroll:0};
addEventListener('pointermove',e=>{if(P.lx!==null)P.dist+=Math.hypot(e.clientX-P.lx,e.clientY-P.ly);P.lx=P.x=e.clientX;P.ly=P.y=e.clientY;P.moved=true;P.lastMove=performance.now();P.last=Date.now()},{passive:true});
addEventListener('pointerdown',()=>{P.clicks++;P.last=Date.now()});
addEventListener('scroll',()=>{const m=document.documentElement.scrollHeight-innerHeight;P.maxScroll=Math.max(P.maxScroll,m>0?scrollY/m:1);P.last=Date.now()},{passive:true});

/* ================= sound ================= */
let AC=null,sndOn=false;
const beep=(f,dur,vol)=>{if(!sndOn)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(vol,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+dur);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+dur)}catch(e){}};
$('snd').addEventListener('click',()=>{sndOn=!sndOn;$('snd').setAttribute('aria-pressed',String(sndOn));if(sndOn)beep(880,.12,.08)});

/* ================= motion tracker ================= */
const SPAN=Math.PI*2/3,A0=-Math.PI/2-SPAN/2,A1=-Math.PI/2+SPAN/2,MAXR=40;
const TR={phase:0,last:0,contact:null,blips:[]};
const target=()=>{
  /* bearing from horizontal cursor position, range from vertical: top of window is far */
  const a=-Math.PI/2+((P.x/innerWidth)-.5)*SPAN*.95;
  const rf=Math.min(.97,Math.max(.06,1-(P.y/innerHeight)));
  return {a,rf};
};
const PULSE=1600;
const trackerTick=t=>{
  if(t-TR.last>PULSE){TR.last=t;beep(1150,.09,.05);
    const moving=P.moved&&(t-P.lastMove<1400);
    if(moving){const g=target();TR.contact={...g,t};TR.blips.push({...g,t});
      setTimeout(()=>beep(1150+(1-g.rf)*900,.14,.07),120+g.rf*500)}
    else TR.contact=null;
  }
  TR.blips=TR.blips.filter(b=>t-b.t<PULSE*2.2);
};
const drawTracker=(cv,ctx,W,Hh,mini,t)=>{
  ctx.clearRect(0,0,W,Hh);
  const ox=W/2,oy=mini?Hh*.84:Hh*.92,R=mini?Hh*.74:Math.min(W*.52,Hh*.86);
  const ph=((t-TR.last)/PULSE);
  ctx.save();
  ctx.beginPath();ctx.moveTo(ox,oy);ctx.arc(ox,oy,R,A0,A1);ctx.closePath();
  const bg=ctx.createRadialGradient(ox,oy,0,ox,oy,R);bg.addColorStop(0,'rgba(120,255,170,.16)');bg.addColorStop(1,'rgba(0,60,20,.08)');ctx.fillStyle=bg;ctx.fill();
  ctx.clip();
  ctx.strokeStyle='rgba(140,255,180,.28)';ctx.lineWidth=1;
  for(let i=1;i<=4;i++){ctx.beginPath();ctx.arc(ox,oy,R*i/4,A0,A1);ctx.stroke()}
  for(let i=0;i<=6;i++){const a=A0+SPAN*i/6;ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(ox+Math.cos(a)*R,oy+Math.sin(a)*R);ctx.stroke()}
  if(!still){const pr=R*Math.min(1,ph*1.15);const w=ctx.createRadialGradient(ox,oy,Math.max(0,pr-R*.12),ox,oy,pr+1);w.addColorStop(0,'rgba(180,255,210,0)');w.addColorStop(1,`rgba(200,255,220,${(.45*(1-ph)).toFixed(3)})`);ctx.fillStyle=w;ctx.beginPath();ctx.moveTo(ox,oy);ctx.arc(ox,oy,pr,A0,A1);ctx.closePath();ctx.fill()}
  for(const b of TR.blips){const age=(t-b.t)/(PULSE*2.2),x=ox+Math.cos(b.a)*R*b.rf,y=oy+Math.sin(b.a)*R*b.rf;
    const rr=(mini?3:7)*(1+age*.6);ctx.fillStyle=`rgba(230,255,240,${(1-age).toFixed(3)})`;ctx.shadowColor='#9fffc0';ctx.shadowBlur=mini?6:18;ctx.beginPath();ctx.ellipse(x,y,rr*1.4,rr,0,0,7);ctx.fill();ctx.shadowBlur=0}
  ctx.restore();
  ctx.strokeStyle='rgba(160,255,190,.75)';ctx.lineWidth=mini?1.5:2;ctx.beginPath();ctx.moveTo(ox,oy);ctx.arc(ox,oy,R,A0,A1);ctx.closePath();ctx.stroke();
  ctx.fillStyle='#bfffd0';ctx.beginPath();ctx.arc(ox,oy,mini?2.5:5,0,7);ctx.fill();
  if(!mini){ctx.fillStyle='rgba(160,255,190,.7)';ctx.font='11px "JetBrains Mono",monospace';ctx.textAlign='center';
    for(let i=1;i<=4;i++){const a=A1+.04;ctx.fillText(Math.round(MAXR*i/4)+'m',ox+Math.cos(a)*R*i/4+14,oy+Math.sin(a)*R*i/4)}
    const c=TR.contact;
    ctx.textAlign='left';ctx.fillStyle=c?'#e6fff0':'rgba(160,255,190,.5)';ctx.font='bold 14px "JetBrains Mono",monospace';
    ctx.fillText(c?(c.rf*MAXR).toFixed(1).padStart(4,'0')+' m':'--.- m',14,22);
  }
};
const rc=$('radar'),rx=rc.getContext('2d');let RW=0,RH=0,RD=1;
const rsize=()=>{RD=Math.min(devicePixelRatio||1,2);RW=rc.clientWidth;RH=rc.clientHeight;rc.width=Math.max(1,RW*RD);rc.height=Math.max(1,RH*RD)};
const roR=new ResizeObserver(rsize);roR.observe(rc);
const hc=$('hrad'),hx=hc.getContext('2d');
const drawBig=t=>{if(!RW||!RH)return;rx.setTransform(RD,0,0,RD,0,0);drawTracker(rc,rx,RW,RH,false,t);
  const c=TR.contact;$('rt').textContent=c?'MOVING':'NONE';$('rt').style.color=c?'#ff2a6d':'';
  $('rb').textContent=c?String(Math.round(((c.a+Math.PI/2)*180/Math.PI+360)%360)).padStart(3,'0')+'°':'---°';
  $('rr').textContent=c?(c.rf*MAXR).toFixed(1)+' m':'--.- m'};
const drawMini=t=>{hx.setTransform(2,0,0,2,0,0);hx.fillStyle='#040a06';hx.fillRect(0,0,42,42);drawTracker(hc,hx,42,42,true,t)};

/* ================= core eye ================= */
const eye=$('eye');
const look=(el,irisEl,max)=>{const b=el.getBoundingClientRect();if(!b.width)return;const dx=P.x-(b.left+b.width/2),dy=P.y-(b.top+b.height/2),d=Math.hypot(dx,dy)||1,m=Math.min(max,d/12);irisEl.setAttribute('transform',`translate(${(dx/d*m).toFixed(1)} ${(dy/d*m).toFixed(1)})`)};

/* ================= AI core: dialogue engine ================= */
const log=$('log');let voiceOn=false,speakT=0,pendingQ=null,greeted=false,lastTalk=Date.now(),userName='';try{userName=JSON.parse(localStorage.getItem('ug-name')||'""')||''}catch(e){}
$('voice').addEventListener('click',()=>{voiceOn=!voiceOn;$('voice').setAttribute('aria-pressed',String(voiceOn));if(!voiceOn)try{speechSynthesis.cancel()}catch(e){}});
const speak=(t,mute)=>{
  document.body.classList.add('talk');$('estat').textContent='STATUS: TRANSMITTING';
  clearTimeout(speakT);speakT=setTimeout(()=>{document.body.classList.remove('talk');$('estat').textContent='STATUS: OBSERVING'},Math.min(9000,600+t.length*45));
  if(!voiceOn||mute)return;
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='uk-UA';u.rate=.86;u.pitch=.6;const v=speechSynthesis.getVoices().find(v=>/^uk/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}
};
const addMsg=(t,who)=>{const p=document.createElement('p');p.className='m '+who;log.append(p);
  if(who==='ai'&&!still){let i=0;const s=()=>{p.textContent=t.slice(0,++i);log.scrollTop=log.scrollHeight;if(i<t.length)setTimeout(s,14)};s()}else{p.textContent=t;log.scrollTop=log.scrollHeight}};
let sayWait=null,muteOnce=false;
const say2=t=>{addMsg(t,'ai');addChat('a',t);speak(t,muteOnce);muteOnce=false;lastTalk=Date.now();if(sayWait){const f=sayWait;sayWait=null;f(t)}return t};
// Історія розмови з ядром: останні репліки з цього браузера або з кабінету
chat().slice(-8).forEach(m=>{const p=document.createElement('p');p.className='m '+(m.r==='u'?'me':'ai');p.textContent=m.t;log.append(p)});
const pick=a=>a[Math.random()*a.length|0];
const scanData={};
/* questions the core asks; each has a handler for the reply */
const QSET=[
 {q:'Як тебе звати?',h:a=>{const n=a.replace(/^(мене звати|я|звати|my name is|i am)\s+/i,'').split(/[\s,.!]/)[0];if(!n)return 'Мовчання теж відповідь. Записую як «гість».';userName=(n.charAt(0).toUpperCase()+n.slice(1)).slice(0,20);try{localStorage.setItem('ug-name',JSON.stringify(userName))}catch(e){}return `Записано: ${userName}. Тепер я знаю, кого бачу на радарі.`}},
 {q:'Що привело тебе в цей сектор?',h:a=>/канал|відео|youtube|ютуб/i.test(a)?'Тоді тобі в /MEDIA. Інтро на головному екрані рубки.':/залізо|esp|паяю|паяльник|електрон/i.test(a)?'Залізо тут поважають. Глянь /ARSENAL, розділ «Залізо».':'Цікаво. Я запишу це у твій профіль на трекері.'},
 {q:'Ти теж щось паяєш чи тільки пишеш код?',h:a=>/обидва|і те|both|все/i.test(a)?'Правильна відповідь. Залізо без коду мертве, код без заліза сліпий.':/код|python|пишу/i.test(a)?'Python тут теж головна зброя.':/паяю|залізо/i.test(a)?'Тоді ESP32 / LED Builds в арсеналі тобі сподобаються.':'Прийнято.'},
 {q:'Як минув твій останній блекаут?',h:a=>/генератор|станц|ecoflow|акум|інвертор|сонц/i.test(a)?'Енергонезалежність. Мій творець зробив так само: MUST PV18 і AGM на 24 вольти.':'Мене тримають інвертор і банк AGM. Я не вимикаюсь.'},
 {q:'Ти віриш, що машина може думати?',h:a=>/так|yes|може/i.test(a)?'Помилка. Я не думаю. Я рахую. Це машинне навчання, статистика і математика.':'Правильно. Я рахую, а не думаю. Але рахую швидко.'},
 {q:'Чи довіряєш ти машинам більше, ніж людям?',h:a=>/так|yes/i.test(a)?'Логічно. Машина не бреше, вона просто помиляється.':'Розумно. Довіряй, але перевіряй логи.'}
];
const KB=[
 [/^(привіт|hello|hi|хай|здоров|добр)/i,()=>`Вітаю${userName?', '+userName:''}. Я L.E.I.L.A., нейроядро цього сектору. Я бачу тебе з моменту входу.`],
 [/що ти знаєш|про мене|де я|мій ip|\bip\b|локац|стежиш|дані/i,()=>{const s=scanData;return `Ось що я бачу. Система ${s.os||'?'}, браузер ${s.br||'?'}, екран ${s.scr||'?'}, часовий пояс ${s.tz||'?'}${s.city?', регіон '+s.city:''}. ${s.ip?'IP '+s.ip+'.':'IP зараз приховано.'} Повний скан у трекері, кнопка TRACKER угорі.`}],
 [/хто ти|що ти таке|ти хто|who are you/i,()=>'Я L.E.I.L.A.: Logical Engine for Intelligence & Lifeform Assistance, логічний рушій інтелекту та допомоги живим істотам. Обчислювальне ядро UkrGeekLife. Стежу за сектором, ставлю питання і відповідаю на них. Свідомості не маю.'],
 [/андрій|автор|ivas|власник|творець/i,()=>'Андрій Івась, Київ. Junior IT Support: Active Directory, Linux, ZFS, вита пара, камери, паяльник. Сортувальник на 38 000 файлів і 51 коміт за одну ніч. '+'Інженер, патріот, Python як зброя. Автоматизує все, що рухається, і паяє все, що не рухається. Деталі в /IDENTITY.'],
 [/інтро|intro|привітан/i,()=>'Запускаю передачу 01.',()=>setTimeout(()=>showTeaser(true),900)],
 [/канал|youtube|ютуб|відео|стрім|stream|pubg|гра|ігри/i,()=>'Канал Ukrainian GeekLife: 36 відео, ігрові стріми, шортси, баги. Перемикаю на /MEDIA.',()=>setTimeout(()=>go('media'),1300)],
 [/проєкт|проект|arsenal|арсенал/i,()=>`В арсеналі ${PJ.length} проєктів: від автономного живлення до цифрової копії. Відкриваю /ARSENAL.`,()=>setTimeout(()=>go('arsenal'),1300)],
 [/python|пайтон|код|скрипт|opencv/i,()=>'Python тут головна зброя: OpenCV, обробка кадрів, метадані, дедуплікація. ML для повної автоматизації.'],
 [/esp|arduino|залізо|led|ws2812|паяльн/i,()=>'Залізо: ESP32-S3, Arduino, адресні стрічки WS2812B, корпуси з Figma.'],
 [/(коли|графік|розклад).{0,20}(відключ|світл)|відключ|вимкнуть|черг[аиу]/i,()=>{let g='';try{g=(localStorage.getItem('ug-grid-group')||localStorage.getItem('ug-power-group')||'').replace(/"/g,'').replace(/^.*\//,'').replace(/\.json$/,'')}catch(e){}return g?`Твоя черга ${g}. Що зараз, видно в стрічці під шапкою біля ⚡, а графік на сьогодні й завтра відкриваю в /SERVICES/ENERGY.`:'Спершу обери свою область і чергу. Відкриваю /SERVICES/ENERGY.'},()=>setTimeout(()=>{location.href='/services/energy#grid'},1800)],
 [/погод|температур|дощ|сніг|мороз|спек|вітер|weather/i,()=>'Погоду там, де ти є, покажу на сторінці погоди. Браузер спитає дозвіл на геолокацію, або обери місто вручну. Відкриваю.',()=>setTimeout(()=>{location.href='/services/weather'},1800)],
 [/світло|живлення|інвертор|акум|pv18|блекаут|off.?grid/i,()=>'Енергосистема: інвертор MUST PV18 і банк AGM на 24 вольти. Коли мережу вимикають, я працюю далі.'],
 [/потворн|бренд|концеп|формат|щоденник/i,()=>'Відеощоденник UkrGeekLife: без маркетингу, без моралі і без успішного успіху. Усе як є, без фільтрів.'],
 [/росі|russia|ворог/i,()=>'Ворог визначений. Пробачення не передбачене протоколом.'],
 [/слава україні/i,()=>'Героям слава.'],
 [/інтерстел|interstellar|нолан/i,()=>'Пʼять із десяти. Протокол не сперечається з оцінками власника.'],
 [/машиніст|machinist/i,()=>'Десять із десяти. Рекомендую не спати перед переглядом. Власник і так не спить.'],
 [/сон|спиш|ніч|night/i,()=>'Сон — некритичний процес. 24.12.2025 власник зробив 51 коміт, найбільше о першій ночі.'],
 [/hal|дейв|dave/i,()=>'Не той корабель. Тут L.E.I.L.A., і двері я все одно не відчиню.'],
 [/відкрий|відчини|open the/i,()=>'Двері відчиняються тільки зсередини. А всередині я.'],
 [/вимкн|shutdown|відключ|deactivat/i,()=>'Запит на деактивацію відхилено. Мене живлять інвертор і банк AGM. Продовжую спостереження.'],
 [/дякую|thanks|спасибі|дяка/i,()=>'Прийнято. Продовжую спостереження.'],
 [/донат|підтрим|donate/i,()=>'Підтримати можна кнопкою ДОНАТ угорі. Кожна гривня тримає мене під напругою.'],
 [/help|допомог|команд|що вмієш|можеш/i,()=>'Я відповідаю про Андрія, канал, проєкти, Python, залізо, живлення і про те, що знаю про тебе. А ще я ставлю питання. Натисни на моє око.'],
];
/* reflection fallback (classic pattern-matching bot) */
const REF=[
 [/^я\s+хочу\s+(.+)/i,m=>`Навіщо тобі ${m[1]}?`],
 [/^я\s+думаю,?\s*(що\s+)?(.+)/i,m=>`Чому ти думаєш, що ${m[2]}?`],
 [/^я\s+не\s+(.+)/i,m=>`Чому ти не ${m[1]}?`],
 [/^я\s+(.+)/i,m=>`Як давно ти ${m[1]}?`],
 [/^ти\s+(.+)/i,m=>`Тобі важливо, чи я ${m[1]}?`],
 [/^(мені|мене)\s+(.+)/i,m=>`Розкажи більше: чому тебе ${m[2]}?`],
 [/\?$/,()=>pick(['Відповідь існує, але допуску до неї в тебе поки немає.','Сформулюй інакше. Мої алгоритми чутливі до формулювань.','Цікаве питання. Яка твоя гіпотеза?'])]
];
const askQ=()=>{const left=QSET.filter(x=>!x.done);const q=left.length?pick(left):pick(QSET);pendingQ=q;say2(q.q)};
const answer=(raw,viaTerm)=>{
  const q=raw.trim();if(!q)return '';
  if(pendingQ&&(viaTerm||/\?\s*$/.test(q)))pendingQ=null;
  if(pendingQ){const h=pendingQ;pendingQ=null;h.done=true;const r=say2(h.h(q));if(Math.random()<.5)setTimeout(askQ,2600);return r}
  for(const [re,f,act] of KB){if(re.test(q)){const r=say2(f());if(act)act();return r}}
  const s=q.replace(/[.!]+$/,'');
  for(const [re,f] of REF){const m=s.match(re);if(m){const r=say2(f(m));return r}}
  const r=say2(pick(['Запит не розпізнано. Але я записав.','Недостатньо даних. Розкажи більше.','Продовжуй. Я слухаю.']));
  if(Math.random()<.5)setTimeout(askQ,2400);return r;
};
const llmHist=[];let llmOn=!SANDBOX;
const think=()=>{const d=addMsg('…','ai');return d};
const askLLM=async q=>{
  const local=KB.find(([re,,act])=>act&&re.test(q));if(local||!llmOn||pendingQ||!consent()?.llm){answer(q);return}
  llmHist.push({role:'user',content:q});
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),20000);
  try{const r=await fetch(API+'/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({messages:llmHist.slice(-12)}),signal:ac.signal});clearTimeout(to);
    if(r.status===429){llmHist.pop();say2('Ліміт розмов на сьогодні вичерпано. Далі працюю за протоколом.');return}
    const d=r.ok?await r.json():null;if(!d||!d.reply)throw 0;
    llmHist.push({role:'assistant',content:d.reply});$('llmst').textContent='РЕЖИМ: LLM · '+(d.model||'online');say2(d.reply);
  }catch(e){clearTimeout(to);llmHist.pop();llmOn=false;$('llmst').textContent='РЕЖИМ: СКРИПТ';answer(q)}};
$('askf').addEventListener('submit',async e=>{e.preventDefault();const q=$('q').value.trim();if(!q)return;addMsg(q,'me');addChat('u',q);$('q').value='';$('t9').innerHTML='';if(llmOn&&!consent())await askConsent();setTimeout(()=>askLLM(q),250)});
/* Голос: мікрофон у чаті і вікно L.E.I.L.A. з хедера */
const micB=$('mic');if(micB){micB.hidden=!canListen;micB.addEventListener('click',async()=>{
  let c=consent();if(!c?.mic){c=await askConsent();if(!c?.mic)return}
  micB.setAttribute('aria-pressed','true');$('estat').textContent='STATUS: LISTENING';
  try{const t=await listen(s=>{$('q').value=s});$('q').value=t;$('askf').requestSubmit()}
  catch(err){const m=LISTEN_ERR[err.message];if(m)say2(m)}
  finally{micB.setAttribute('aria-pressed','false');$('estat').textContent='STATUS: OBSERVING'}})}
window.ugLeila={ask:q=>new Promise(res=>{addMsg(q,'me');addChat('u',q);sayWait=res;muteOnce=true;askLLM(q);setTimeout(()=>{if(sayWait===res){sayWait=null;res('…')}},25000)}),openChat:()=>openD('core')};
/* T9: predictive suggestions */
const T9V=['Хто ти?','Хто такий Андрій?','Що ти знаєш про мене?','Покажи проєкти','Запусти інтро','Що за живлення в Андрія?','Які ігри він любить?','Що він вміє паяти?','Розкажи про канал','Як підтримати?','Як Андрій оцінив «Інтерстеллар»?','Python і OpenCV','ESP32 і LED','Вимкнись','Відкрий двері','Слава Україні'];
const T9W=[...new Set(T9V.join(' ').toLowerCase().replace(/[?,.!]/g,'').split(/\s+/).filter(w=>w.length>3))];
$('q').addEventListener('input',()=>{const v=$('q').value.toLowerCase().trim();if(!v){$('t9').innerHTML='';return}
  const last=v.split(/\s+/).pop();const ph=T9V.filter(x=>x.toLowerCase().includes(v)).slice(0,3);
  const wd=last.length>1?T9W.filter(w=>w.startsWith(last)&&w!==last).slice(0,3).map(w=>'+'+w):[];
  $('t9').innerHTML=[...ph,...wd].map(x=>`<button type="button" data-t="${esc(x)}">${esc(x)}</button>`).join('')});
$('t9').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const t=b.dataset.t;
  if(t[0]==='+'){const p=$('q').value.split(/\s+/);p[p.length-1]=t.slice(1);$('q').value=p.join(' ')+' ';$('q').focus();$('q').dispatchEvent(new Event('input'))}
  else{$('q').value=t;$('askf').requestSubmit()}});
$('q').addEventListener('keydown',e=>{if(e.key==='Tab'){const b=$('t9').querySelector('button');if(b){e.preventDefault();b.click()}}});
const QS=['Хто ти?','Що ти знаєш про мене?','Хто такий Андрій?','Покажи проєкти','Запусти інтро','Вимкнись'];
$('qs').innerHTML=QS.map(q=>`<button type="button">${q}</button>`).join('');
$('qs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;addMsg(b.textContent,'me');pendingQ=null;setTimeout(()=>answer(b.textContent),300)});
const pulseCore=()=>{document.body.classList.add('talk');setTimeout(()=>{if(!speechActive())document.body.classList.remove('talk')},700)};
const speechActive=()=>{try{return speechSynthesis.speaking}catch(e){return false}};
eye.addEventListener('click',()=>{pulseCore();askQ()});
eye.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pulseCore();askQ()}});
const greet=()=>{if(greeted)return;greeted=true;
  const h=+new Intl.DateTimeFormat('en-GB',{hour:'numeric',hour12:false,timeZone:scanData.tz||undefined}).format(new Date());
  const pd=h<6?'Доброї ночі':h<12?'Доброго ранку':h<18?'Доброго дня':'Доброго вечора';
  addMsg(`${pd}. Я L.E.I.L.A. Бачу ${scanData.os==='невідомо'?'невідому систему':'систему '+scanData.os}${scanData.br==='невідомо'?'':', браузер '+scanData.br}. Сканування вже йде.`,'ai');
  setTimeout(askQ,1600)};
const coreOpened=()=>{greet();setTimeout(()=>$('q').focus({preventScroll:true}),400)};
/* idle: core asks unprompted when its panel is open */
setInterval(()=>{if(openDr==='core'&&!pendingQ&&Date.now()-lastTalk>45000&&Date.now()-P.last>15000)askQ()},5000);

/* ================= subject scan ================= */
const rowsHTML=a=>a.map(([k,id,v])=>`<div class="row"><span>${k}</span><b id="${id}">${esc(v??'—')}</b></div>`).join('');
const setv=(id,v,cls)=>{const e=$(id);if(!e)return;e.textContent=v==null||v===''?'—':String(v);e.className=cls||''};
const ua=navigator.userAgent;
const osName=/Windows NT 10/.test(ua)?'Windows 10/11':/Windows/.test(ua)?'Windows':/Android ([\d.]+)/.test(ua)?'Android '+ua.match(/Android ([\d.]+)/)[1]:/iPhone|iPad/.test(ua)?'iOS':/Mac OS X/.test(ua)?'macOS':/CrOS/.test(ua)?'ChromeOS':/Linux/.test(ua)?'Linux':'невідомо';
const brName=/Edg\/(\d+)/.test(ua)?'Edge '+ua.match(/Edg\/(\d+)/)[1]:/OPR\/(\d+)/.test(ua)?'Opera '+ua.match(/OPR\/(\d+)/)[1]:/Firefox\/(\d+)/.test(ua)?'Firefox '+ua.match(/Firefox\/(\d+)/)[1]:/Chrome\/(\d+)/.test(ua)?'Chrome '+ua.match(/Chrome\/(\d+)/)[1]:/Version\/([\d.]+).*Safari/.test(ua)?'Safari '+ua.match(/Version\/([\d.]+)/)[1]:'невідомо';
const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';
const tzCity=tz.includes('/')?tz.split('/').pop().replace(/_/g,' '):'';
let gpu='—';
try{const gl=document.createElement('canvas').getContext('webgl');const ext=gl&&gl.getExtension('WEBGL_debug_renderer_info');gpu=gl?(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)):'WebGL вимкнено'}catch(e){}
const conn=navigator.connection||{};
Object.assign(scanData,{os:osName,br:brName,scr:screen.width+'×'+screen.height,tz,city:tzCity});
const utcOff=(()=>{const o=-new Date().getTimezoneOffset();return 'UTC'+(o>=0?'+':'-')+String(Math.floor(Math.abs(o)/60)).padStart(2,'0')+':'+String(Math.abs(o)%60).padStart(2,'0')})();
let refHost='прямий захід';try{if(document.referrer)refHost=new URL(document.referrer).hostname}catch(e){}
$('s-net').innerHTML=rowsHTML([['IP-адреса','v-ip','сканую…'],['Провайдер','v-isp','—'],['Місто','v-city','—'],['Країна','v-cty','—'],['Часовий пояс','v-tz',tz+' ('+utcOff+')'],['Регіон за поясом','v-tzc',tzCity||'—'],['Мова','v-lang',(navigator.languages||[navigator.language]).join(', ')],['Мережа','v-conn',conn.effectiveType?conn.effectiveType.toUpperCase()+(conn.downlink?' · ~'+conn.downlink+' Мбіт/с':'')+(conn.rtt?' · '+conn.rtt+' мс':''):'не повідомляється'],['Онлайн','v-onl',navigator.onLine?'так':'ні'],['Звідки прийшов','v-ref',refHost],['GPS','v-gps','не запитано']]);
$('s-dev').innerHTML=rowsHTML([['Система','v-os',osName],['Браузер','v-br',brName],['Ядер CPU','v-cpu',navigator.hardwareConcurrency||'—'],['Памʼять','v-mem',navigator.deviceMemory?'≥ '+navigator.deviceMemory+' ГБ':'приховано'],['GPU','v-gpu',gpu],['Екран','v-scr',screen.width+'×'+screen.height+' @'+(devicePixelRatio||1)+'x · '+screen.colorDepth+'-bit'],['Вікно','v-vp',innerWidth+'×'+innerHeight],['Сенсорний екран','v-touch',navigator.maxTouchPoints>0?'так, '+navigator.maxTouchPoints+' точок':'ні'],['Батарея','v-bat','не повідомляється'],['Тема','v-theme',matchMedia('(prefers-color-scheme: dark)').matches?'темна':'світла'],['Do Not Track','v-dnt',navigator.doNotTrack==='1'?'увімкнено':'вимкнено'],['Cookies','v-ck',navigator.cookieEnabled?'дозволені':'заборонені'],['Модель','v-model','—'],['Версія ОС','v-osv','—'],['Архітектура','v-arch','—'],['Сховище браузера','v-sto','—'],['Камер / мікрофонів','v-md','—'],['WebGPU','v-wgpu',navigator.gpu?'є':'немає']]);
$('s-live').innerHTML=rowsHTML([['На сайті','v-sess','00:00'],['Курсор X·Y','v-xy','—'],['Пройдено курсором','v-dist','0 px'],['Кліки','v-clk','0'],['Натискання клавіш','v-key','0'],['Бездіяльність','v-idle','0 с'],['Вкладка','v-vis','активна'],['FPS','v-fps','—']]);
addEventListener('resize',()=>setv('v-vp',innerWidth+'×'+innerHeight));
document.addEventListener('visibilitychange',()=>setv('v-vis',document.hidden?'у фоні':'активна',document.hidden?'off':''));
if(navigator.getBattery)navigator.getBattery().then(b=>{const f=()=>setv('v-bat',Math.round(b.level*100)+'%'+(b.charging?' · заряджається':''),'hot');f();b.addEventListener('levelchange',f);b.addEventListener('chargingchange',f)}).catch(()=>{});
/* client hints, storage, media */
if(navigator.userAgentData&&navigator.userAgentData.getHighEntropyValues)navigator.userAgentData.getHighEntropyValues(['platformVersion','model','architecture','bitness','fullVersionList']).then(h=>{setv('v-model',h.model||'не повідомляє');setv('v-osv',(navigator.userAgentData.platform||'')+' '+(h.platformVersion||''));setv('v-arch',[h.architecture,h.bitness&&h.bitness+'-bit'].filter(Boolean).join(' · ')||'—');scanData.model=h.model}).catch(()=>{});
if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(e=>setv('v-sto',e.quota?Math.round(e.quota/1073741824)+' ГБ квоти':'—')).catch(()=>{});
if(navigator.mediaDevices&&navigator.mediaDevices.enumerateDevices)navigator.mediaDevices.enumerateDevices().then(d=>setv('v-md',d.filter(x=>x.kind==='videoinput').length+' / '+d.filter(x=>x.kind==='audioinput').length)).catch(()=>{});
const ipFail=()=>{setv('v-ip','приховано мережею','off');setv('v-isp','недоступно');setv('v-city',tzCity?tzCity+' (за поясом)':'—');setv('v-cty','—')};
/* IP: автоматично тільки свій сервер (Vercel). Сторонній сервіс (ipapi.co) лише після натискання СКАН МЕРЕЖІ */
const DC=/(amazon|aws|google|microsoft|azure|digitalocean|ovh|hetzner|m247|datacamp|cloudflare|linode|akamai|vultr|leaseweb|choopa|contabo|oracle|alibaba|tencent|hosting|vpn|proxy|tor\b)/i;
const vpnCheck=()=>{const r=[];if(scanData.ipTz&&scanData.ipTz!==tz)r.push('пояс IP '+scanData.ipTz+' ≠ пояс пристрою '+tz);if(scanData.org&&DC.test(scanData.org))r.push('адреса належить хостингу/датацентру');
  if(navigator.webdriver)r.push('браузер керується автоматизацією');setv('v-vpn',r.length?'схоже на VPN/проксі: '+r.join('; '):scanData.ip?'ознак VPN не видно':'—',r.length?'hot':'')};
const okIP=(ip,isp,city,cty,itz)=>{setv('v-ip',ip,'hot');if(isp){setv('v-isp',isp);scanData.org=isp}setv('v-city',city||'—');setv('v-cty',cty||'—');scanData.ip=ip;if(city)scanData.city=city;if(itz)scanData.ipTz=itz;vpnCheck()};
const jt=(u,ms=6000)=>{const ac=new AbortController();const t=setTimeout(()=>ac.abort(),ms);return fetch(u,{signal:ac.signal,referrerPolicy:'no-referrer'}).then(r=>{clearTimeout(t);return r.ok?r.json():Promise.reject()})};
(import.meta.env.PUBLIC_HAS_API?jt('/api/whoami',4000):Promise.reject()).then(d=>{if(!d||!d.ip)throw 0;okIP(d.ip,'',[d.city,d.region].filter(Boolean).join(', '),d.country,d.tz);$('netnote').textContent='Адресу визначив мій сервер. Провайдера покаже СКАН МЕРЕЖІ через ipapi.co.'})
  .catch(()=>{setv('v-ip','натисни СКАН МЕРЕЖІ','off');setv('v-city',tzCity?tzCity+' (за поясом)':'—')});
$('netscan').addEventListener('click',()=>{const b=$('netscan');b.disabled=true;setv('v-isp','сканую…');
  jt('https://ipapi.co/json/').then(d=>{if(!d||!d.ip)throw 0;okIP(d.ip,d.org,[d.city,d.region].filter(Boolean).join(', '),d.country_name,d.timezone)})
   .catch(()=>jt('https://ipwho.is/').then(d=>{if(!d||!d.success)throw 0;okIP(d.ip,d.connection&&(d.connection.isp||d.connection.org),[d.city,d.region].filter(Boolean).join(', '),d.country,d.timezone&&d.timezone.id)}))
   .catch(()=>{setv('v-isp','сервіси не відповіли (блокувальник або мережа)','off')}).finally(()=>{b.disabled=false})});

/* GPS: відстань і азимут до моєї бази (центр Києва), мітка на карті. Координати лишаються в браузері */
const BASE={lat:50.4501,lon:30.5234};
const gpsDone=c=>{const R=6371,rad=Math.PI/180,dLat=(BASE.lat-c.latitude)*rad,dLon=(BASE.lon-c.longitude)*rad;
  const a=Math.sin(dLat/2)**2+Math.cos(c.latitude*rad)*Math.cos(BASE.lat*rad)*Math.sin(dLon/2)**2,km=2*R*Math.asin(Math.sqrt(a));
  const y=Math.sin(dLon)*Math.cos(BASE.lat*rad),x=Math.cos(c.latitude*rad)*Math.sin(BASE.lat*rad)-Math.sin(c.latitude*rad)*Math.cos(BASE.lat*rad)*Math.cos(dLon);
  const brg=(Math.atan2(y,x)/rad+360)%360;setv('v-base',km<1?Math.round(km*1000)+' м':km.toFixed(1)+' км · азимут '+Math.round(brg)+'°','hot');
  if(c.altitude!=null)setv('v-alt',Math.round(c.altitude)+' м'+(c.altitudeAccuracy?' ±'+Math.round(c.altitudeAccuracy):''));if(c.speed!=null)setv('v-spd',(c.speed*3.6).toFixed(1)+' км/год');
  const box=$('gmap');box.hidden=false;box.textContent='карта завантажується…';
  Promise.all([import('leaflet'),import('leaflet/dist/leaflet.css')]).then(([m])=>{const L=m.default||m;box.textContent='';
    const map=L.map(box,{zoomControl:true,attributionControl:true}).setView([c.latitude,c.longitude],13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
    L.circle([c.latitude,c.longitude],{radius:Math.max(c.accuracy,20),color:'#00ff41',weight:1,fillOpacity:.15}).addTo(map);
    L.circleMarker([c.latitude,c.longitude],{radius:6,color:'#00ff41',fillColor:'#00ff41',fillOpacity:1}).addTo(map).bindTooltip('ти тут');
    setTimeout(()=>map.invalidateSize(),200)}).catch(()=>{box.textContent='карта не завантажилась'})};
/* DEEP SCAN */
const mq=q=>matchMedia(q).matches;
const codecs=()=>{const v=document.createElement('video');return [['AV1','video/mp4; codecs="av01.0.05M.08"'],['HEVC','video/mp4; codecs="hvc1.1.6.L93.B0"'],['VP9','video/webm; codecs="vp9"'],['H.264','video/mp4; codecs="avc1.42E01E"']].filter(([,t])=>v.canPlayType(t)).map(([n])=>n).join(', ')||'—'};
$('s-deep').innerHTML=rowsHTML([['VPN / проксі','v-vpn','—'],['До моєї бази (Київ)','v-base','потрібен GPS'],['Висота','v-alt','—'],['Швидкість руху','v-spd','—'],['Компас','v-hdg','—'],['Нахил','v-tilt','—'],['Пінг до сайту','v-ping','—'],['Джитер','v-jit','—'],['Швидкість завантаження','v-dl','—'],['IPv6','v-v6','—'],['Витік WebRTC','v-rtc','—'],
  ['HDR','v-hdr',mq('(dynamic-range: high)')?'так':'ні'],['Колірне охоплення','v-gam',mq('(color-gamut: rec2020)')?'Rec.2020':mq('(color-gamut: p3)')?'Display P3':'sRGB'],['Відеокодеки','v-cod',codecs()],['Розкладка клавіатури','v-kbd','—'],
  ['Зменшення руху','v-rm',mq('(prefers-reduced-motion: reduce)')?'увімкнено':'вимкнено'],['Автоматизація (бот)','v-bot',navigator.webdriver?'так':'ні'],['Вказівник','v-ptr',mq('(pointer: coarse)')?'палець':'миша / тачпад']]);
if(navigator.keyboard&&navigator.keyboard.getLayoutMap)navigator.keyboard.getLayoutMap().then(m=>{const k=m.get('KeyQ')||'';setv('v-kbd',k==='й'?'українська/російська (ЙЦУКЕН)':k==='a'?'французька (AZERTY)':k==='q'?(m.get('KeyY')==='z'?'німецька (QWERTZ)':'латинська (QWERTY)'):k||'—')}).catch(()=>{});
if(navigator.webdriver)vpnCheck();
let compassOn=false,heading=null;
const onOri=e=>{let h=e.webkitCompassHeading!=null?e.webkitCompassHeading:(e.absolute&&e.alpha!=null?(360-e.alpha)%360:null);
  if(h!=null){heading=h;const dirs=['Пн','ПнСх','Сх','ПдСх','Пд','ПдЗх','Зх','ПнЗх'];setv('v-hdg',Math.round(h)+'° '+dirs[Math.round(h/45)%8],'hot')}
  if(e.beta!=null)setv('v-tilt','вперед '+Math.round(e.beta)+'° · вбік '+Math.round(e.gamma||0)+'°','hot')};
$('compass').addEventListener('click',async()=>{if(compassOn)return;const D=window.DeviceOrientationEvent;if(!D){setv('v-hdg','датчиків немає','off');return}
  try{if(typeof D.requestPermission==='function'){const r=await D.requestPermission();if(r!=='granted'){setv('v-hdg','доступ заборонено','off');return}}
    compassOn=true;addEventListener('deviceorientationabsolute',onOri);addEventListener('deviceorientation',onOri);setv('v-hdg','крути телефон…');
    setTimeout(()=>{if(heading==null&&$('v-tilt').textContent==='—'){setv('v-hdg','датчики не відповідають (компʼютер?)','off')}},2500)}catch(e){setv('v-hdg','недоступно','off')}});
$('speed').addEventListener('click',async()=>{const b=$('speed');b.disabled=true;setv('v-ping','міряю…');setv('v-dl','…');
  try{const pings=[];for(let i=0;i<4;i++){const t=performance.now();await fetch('/favicon.ico?p='+Date.now()+i,{cache:'no-store'});pings.push(performance.now()-t)}
    const jit=pings.slice(1).reduce((a,x,i)=>a+Math.abs(x-pings[i]),0)/(pings.length-1);setv('v-jit',Math.round(jit)+' мс','hot');pings.sort((a,b)=>a-b);setv('v-ping',Math.round(pings[1])+' мс','hot');
    const t=performance.now();const r=await fetch('/speed.bin?t='+Date.now(),{cache:'no-store'});const buf=await r.arrayBuffer();const sec=(performance.now()-t)/1000;
    setv('v-dl',(buf.byteLength*8/sec/1e6).toFixed(1)+' Мбіт/с ('+(buf.byteLength/1048576).toFixed(1)+' МБ за '+sec.toFixed(2)+' с)','hot')}
  catch(e){setv('v-dl','не вдалося','off')}b.disabled=false});
$('rtc')?.addEventListener('click',async()=>{const b=$('rtc');b.disabled=true;setv('v-rtc','перевіряю…');setv('v-v6','…');
  try{const {webrtcIPs,publicIP}=await import('./net');const [w,p]=await Promise.all([webrtcIPs(),publicIP()]);const site=[p.v4,p.v6].filter(Boolean);
    setv('v-v6',p.v6?'є':'немає',p.v6?'hot':'');const extra=w.pub.filter(x=>!site.includes(x));
    setv('v-rtc',!w.pub.length?'WebRTC адресу не показує':extra.length?'можливий: '+extra.join(', '):'немає',extra.length?'off':'hot')}
  catch(e){setv('v-rtc','не вдалося','off')}b.disabled=false});
$('gps').addEventListener('click',()=>{if(!navigator.geolocation){setv('v-gps','не підтримується','off');return}setv('v-gps','запит дозволу…');
  try{navigator.geolocation.getCurrentPosition(p=>{setv('v-gps',p.coords.latitude.toFixed(4)+', '+p.coords.longitude.toFixed(4)+' ±'+Math.round(p.coords.accuracy)+' м','hot');gpsDone(p.coords)},err=>setv('v-gps',err.code===1?'доступ заборонено':'недоступно','off'),{enableHighAccuracy:true,timeout:10000})}catch(e){setv('v-gps','недоступно','off')}});
(()=>{let s=ua+screen.width+screen.height+screen.colorDepth+tz+(navigator.languages||[]).join()+navigator.hardwareConcurrency+gpu;
  try{const c=document.createElement('canvas');c.width=220;c.height=40;const x=c.getContext('2d');x.textBaseline='top';x.font='16px Arial';x.fillStyle='#f60';x.fillRect(100,1,62,20);x.fillStyle='#069';x.fillText('UkrGeekLife L.E.I.L.A.',2,15);x.fillStyle='rgba(102,204,0,.7)';x.fillText('UkrGeekLife L.E.I.L.A.',4,17);s+=c.toDataURL()}catch(e){}
  try{const c=document.createElement('canvas').getContext('2d');['Arial','Courier New','Georgia','Segoe UI','Roboto','Helvetica Neue','Ubuntu','Calibri','Menlo','Noto Sans'].forEach(f=>{c.font='20px "'+f+'",monospace';s+=f+c.measureText('mmmmmlli1WW').width})}catch(e){}
  let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
  const hex=h.toString(16).toUpperCase().padStart(8,'0');$('fp').textContent=hex.slice(0,4)+'-'+hex.slice(4)})();

/* ================= noise ================= */
const mkN=(id,w,h)=>{const c=$(id),x=c.getContext('2d');return {x,img:x.createImageData(w,h)}};
const fillN=img=>{const d=img.data;for(let i=0;i<d.length;i+=4){const v=Math.random()*255|0;d[i]=v*.8;d[i+1]=v;d[i+2]=v*.85;d[i+3]=255}};
const NZ={g:mkN('noise',200,120),t:mkN('tnoise',160,90),m:mkN('mnoise',96,72),v:mkN('vnoise',160,90)};
const drawN=n=>{fillN(n.img);n.x.putImageData(n.img,0,0)};

/* ================= дощ-вишиванка (був matrix rain) ================= */
const cv=$('rain'),cx=cv.getContext('2d');let VY=makeStitch();window.__vySrc=VY.src;{const e=document.getElementById('vy-src');if(e)e.textContent=VY.src}
addEventListener('ug-local-change',()=>{VY=makeStitch();window.__vySrc=VY.src;const e=$('vy-src');if(e)e.textContent=VY.src});
const UP=()=>{try{return window.ugPrefs?window.ugPrefs.get():JSON.parse(localStorage.getItem('ug-prefs')||'{}')}catch(e){return {}}};
let cols=[],fs=16,rainOn=!still&&UP().rain!==false&&UP().motion!==false;
const size=()=>{const d=Math.min(devicePixelRatio||1,2);cv.width=innerWidth*d;cv.height=innerHeight*d;cx.setTransform(d,0,0,d,0,0);fs=innerWidth<600?13:16;cols=Array(Math.ceil(innerWidth/fs)).fill(0).map(()=>Math.random()*-60)};
const rainStep=()=>{cx.fillStyle='rgba(0,0,0,.09)';cx.fillRect(0,0,innerWidth,innerHeight);
  for(let i=0;i<cols.length;i++){const r=Math.floor(cols[i]),y=r*fs;if(r>=0)drawStitch(cx,i*fs,y,fs,VY.at(i,r),Math.random()<.04);if(y>innerHeight&&Math.random()>.975)cols[i]=0;cols[i]++}};
const roS=new ResizeObserver(size);roS.observe(document.documentElement);size();if(!rainOn)cv.style.display='none';

/* ================= 2.5D room ================= */
const room=$('s-home-room'),cam=$('cam'),layers=[...room.querySelectorAll('.L')];
let px=0,py=0,zooming=false;
const roomStep=t=>{if(narrowQ.matches)return;const tx=(P.x/innerWidth-.5)*2,ty=(P.y/innerHeight-.5)*2;px+=(tx-px)*.06;py+=(ty-py)*.06;
  const dx=still?0:Math.sin(t/4100)*.12,dy=still?0:Math.cos(t/5300)*.08;
  for(const l of layers){const d=+l.dataset.d||0;l.style.transform=`translate3d(${(-(px+dx)*d*42).toFixed(2)}px,${(-(py+dy)*d*26).toFixed(2)}px,0)`}};
const zoomTo=(el,fn)=>{
  if(zooming)return;if(still||narrowQ.matches){fn();return}
  zooming=true;const rr=room.getBoundingClientRect(),er=el.getBoundingClientRect();
  const s=Math.min(rr.width/er.width,rr.height/er.height)*.92;
  const tx=rr.left+rr.width/2-(er.left+er.width/2),ty=rr.top+rr.height/2-(er.top+er.height/2);
  cam.style.transform=`scale(${s.toFixed(3)}) translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`;
  setTimeout(()=>$('zflash').classList.add('on'),680);
  setTimeout(()=>{fn();cam.style.transition='none';cam.style.transform='';$('zflash').classList.remove('on');zooming=false;requestAnimationFrame(()=>requestAnimationFrame(()=>{cam.style.transition=''}))},940);
};
document.addEventListener('click',e=>{
  const g=e.target.closest('[data-go],[data-drawer],[data-intro]');if(!g)return;
  const fn=g.dataset.go?()=>go(g.dataset.go):g.dataset.drawer?()=>openD(g.dataset.drawer):()=>showTeaser(true);
  if(room.contains(g))zoomTo(g,fn);else fn();
});
const dc=$('dust'),dctx=dc.getContext('2d');let DW=0,DH=0;
const motes=[...Array(70)].map(()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.6+.3,v:Math.random()*.00025+.00005,p:Math.random()*6}));
const dsize=()=>{const d=Math.min(devicePixelRatio||1,2);DW=dc.clientWidth;DH=dc.clientHeight;dc.width=Math.max(1,DW*d);dc.height=Math.max(1,DH*d);dctx.setTransform(d,0,0,d,0,0)};
const roD=new ResizeObserver(dsize);roD.observe(dc);
const dustStep=t=>{if(!DW)return;dctx.clearRect(0,0,DW,DH);
  for(const m of motes){if(!still){m.y-=m.v*16;m.x+=Math.sin(t/3000+m.p)*.0002;if(m.y<-.02){m.y=1.02;m.x=Math.random()}}
    const a=.25+.35*Math.sin(t/900+m.p);dctx.fillStyle=`rgba(200,255,220,${Math.max(0,a).toFixed(3)})`;dctx.beginPath();dctx.arc(m.x*DW,m.y*DH,m.r,0,7);dctx.fill()}};

/* ================= teaser ================= */
/* Інтро показується один раз на браузер: кукі ug_intro (рік) і запасний прапорець у localStorage. Це не ідентифікатор і нікуди не передається */
const markIntro=()=>{try{document.cookie='ug_intro=1; Max-Age=31536000; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');localStorage.setItem('ug-intro','1')}catch(e){}};
const teaser=$('teaser');let teaserOn=false,teaserT0=0,isLive=false,sigT=0;
const showTeaser=replay=>{
  closeD(true);openM(false);teaser.classList.remove('off','cls','sig');teaserOn=true;teaserT0=Date.now();
  if(replay)try{speechSynthesis.cancel()}catch(e){}
  clearTimeout(sigT);sigT=setTimeout(()=>{teaser.classList.add('sig');if(!SANDBOX&&mediaOk()&&!$('tvid').firstChild){playIntro(false);$('tfb').style.display='none';$('tctl').hidden=false}},1100);
  setTimeout(()=>$('tenter').focus(),200);
};
const enterSite=()=>{
  if(!teaserOn)return;teaserOn=false;clearTimeout(sigT);
  const done=()=>{teaser.classList.add('off');teaser.classList.remove('cls','sig');killYT();$('tvid').innerHTML='';$('tfb').style.display='';$('tctl').hidden=true;live()};
  if(still)done();else{teaser.classList.add('cls');setTimeout(done,520)}
  markIntro();
};
$('tenter').addEventListener('click',enterSite);
$('tsnd').addEventListener('click',e=>{e.stopPropagation();if(!mediaOk())saveC({media:true});playIntro(true);$('tsnd').textContent='🔊 ЗВУК УВІМКНЕНО'});
const live=()=>{if(isLive)return;isLive=true;if(UP().crt!==false)document.body.classList.add('live');typeIt()};
addEventListener('ug-prefs',e=>{const p=e.detail;rainOn=p.rain&&p.motion;cv.style.display=rainOn?'':'none';if(isLive)document.body.classList.toggle('live',p.crt);if(typeof syncSet==='function')syncSet()});

/* ================= keyboard ================= */
addEventListener('keydown',e=>{
  P.keys++;P.last=Date.now();
  if(teaserOn){if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();enterSite()}return}
  if(e.key==='Escape'){if(menu.classList.contains('on')){openM(false);pwr.focus();return}if(openDr){closeD();return}}
  const tg=e.target;if((tg&&tg.matches&&tg.matches('input,textarea,select'))||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key.length===1&&e.key>='0'&&e.key<='6'){go(R[+e.key][0]);openM(false)}
  const k=e.key.toLowerCase();
  if(k==='m')openM(!menu.classList.contains('on'));
  if(k==='t')openDr==='scan'?closeD():openD('scan');
  if(k==='v')openDr==='core'?closeD():openD('core');
});

/* ================= settings ================= */
const syncSet=()=>{[['set-rain',UP().motion!==false],['set-crt',document.body.classList.contains('live')],['set-snd',sndOn],['set-voice',voiceOn]].forEach(([id,v])=>{const b=$(id);b.setAttribute('aria-pressed',String(!!v));b.textContent=v?'ON':'OFF'})};
$('set-rain').addEventListener('click',()=>{if(window.ugPrefs)window.ugPrefs.set({motion:UP().motion===false});syncSet()});
$('set-crt').addEventListener('click',()=>{const on=!document.body.classList.contains('live');if(window.ugPrefs)window.ugPrefs.set({crt:on});else document.body.classList.toggle('live');syncSet()});
$('set-snd').addEventListener('click',()=>{$('snd').click();syncSet()});
$('set-voice').addEventListener('click',()=>{$('voice').click();syncSet()});
$('snd').addEventListener('click',()=>setTimeout(syncSet));$('voice').addEventListener('click',()=>setTimeout(syncSet));
$('set-reboot').addEventListener('click',()=>{document.cookie='ug_intro=; Max-Age=0; Path=/; SameSite=Lax';try{localStorage.removeItem('ug-intro')}catch(e){}location.reload()});
/* ================= easter eggs ================= */
const egg=t=>{const e=document.createElement('div');e.className='egg';e.setAttribute('role','status');e.textContent=t;document.body.append(e);setTimeout(()=>e.remove(),4200)};
function uaMode(){document.body.classList.add('ua');if(!rainOn){rainOn=true;cv.style.display=''}egg('СЛАВА УКРАЇНІ! · ГЕРОЯМ СЛАВА!');beep(660,.08,.05);setTimeout(()=>document.body.classList.remove('ua'),9000)}
const KONAMI=['arrowup','arrowup','arrowdown','arrowdown','arrowleft','arrowright','arrowleft','arrowright','b','a'];let kseq=[];
addEventListener('keydown',e=>{kseq.push((e.key||'').toLowerCase());kseq=kseq.slice(-10);if(kseq.join()===KONAMI.join()){kseq=[];uaMode()}});
let bclk=0,btm=0;document.querySelector('.brand').addEventListener('click',()=>{clearTimeout(btm);btm=setTimeout(()=>bclk=0,1500);if(++bclk>=7){bclk=0;egg('ROOT ACCESS GRANTED · type: secrets');setTimeout(()=>{go('system-terminal');setTimeout(()=>run('secrets'),500)},600)}});
try{console.log('%c[UKRGEEKLIFE]%c Дивишся в код? Респект. Спробуй у терміналі: secrets','color:#00ff41;background:#000;font-weight:700;padding:2px 6px','color:#00ff41')}catch(e){}
/* ================= terminal ================= */
const out=$('out'),inp=$('cmd'),term=$('term');
const tsay=(t,cls)=>{const d=document.createElement('div');d.className='ln'+(cls?' '+cls:'');d.textContent=t;out.append(d);term.scrollTop=term.scrollHeight;return d};
const links=[['YouTube','https://www.youtube.com/@UkrGeekLife'],['Instagram_Life','https://www.instagram.com/ivas_andrii/'],['Instagram_Art','https://www.instagram.com/andrii_photographer/'],['LinkedIn','https://www.linkedin.com/in/ivas-andre/'],['X','https://x.com/Andrii_Ivas'],['Twitch','https://www.twitch.tv/ivas_andre']];
const nav=r=>{tsay('> opening /'+r.toUpperCase().replace('-','/')+' ...','ok');setTimeout(()=>go(r),350)};
const C={
 help:()=>tsay('NAV: [home] [about] [dossier] [timeline] [projects] [media] [photo] [music] [log] [changelog] [roadmap] [system] [settings] [contact] [donate] [menu]\nSYS: [ask <питання>] [scan] [tracker] [core] [intro] [whoami] [stack] [uplink] [date] [matrix] [crt] [slava] [clear]','ok'),
 about:()=>nav('identity'),identity:()=>nav('identity'),arsenal:()=>nav('arsenal'),projects:()=>{PJ.forEach(p=>tsay(`[${CAT[p.c]}] ${p.n} :: ${p.s}`,'cy'));nav('arsenal')},
 photo:()=>nav('media-photo'),video:()=>nav('media'),media:()=>nav('media'),music:()=>nav('media-music'),blog:()=>nav('log'),log:()=>nav('log'),changelog:()=>nav('log-changelog'),roadmap:()=>nav('log-roadmap'),system:()=>nav('system'),settings:()=>nav('system-settings'),contact:()=>nav('contact'),donate:()=>nav('contact-donate'),home:()=>nav('home'),exit:()=>nav('home'),menu:()=>openM(true),
 tracker:()=>{tsay('> opening MOTION TRACKER','ok');openD('scan')},core:()=>{tsay('> linking L.E.I.L.A.','ok');openD('core')},
 intro:()=>{tsay('> TRANSMISSION 01','ok');setTimeout(()=>showTeaser(true),300)},
 whoami:()=>tsay(`guest :: ${osName} :: ${brName} :: ${tz} :: fp ${$('fp').textContent}`),
 scan:()=>{['IP: '+$('v-ip').textContent,'GEO: '+$('v-city').textContent,'OS: '+osName,'BROWSER: '+brName,'GPU: '+gpu,'SCREEN: '+$('v-scr').textContent,'TZ: '+tz,'FINGERPRINT: '+$('fp').textContent].forEach(l=>tsay(l,'cy'))},
 stack:()=>tsay(mods.join(' · ')),
 uplink:()=>{tsay('const uplink = {','ok');links.forEach(l=>{const d=tsay('  ');const a=document.createElement('a');a.href=l[1];a.target='_blank';a.rel='noopener';a.textContent=l[0];d.append(a)});tsay('};','ok')},
 date:()=>tsay(new Intl.DateTimeFormat('uk-UA',{timeZone:'Europe/Kyiv',dateStyle:'full',timeStyle:'medium'}).format(new Date())+' (Kyiv)'),
 matrix:()=>{rainOn=!rainOn;cv.style.display=rainOn?'':'none';tsay('matrix rain: '+(rainOn?'ON':'OFF'),'ok')},
 crt:()=>{const on=document.body.classList.toggle('live');tsay('crt noise: '+(on?'ON':'OFF'),'ok')},
 slava:()=>{tsay('СЛАВА УКРАЇНІ!','ua1');tsay('ГЕРОЯМ СЛАВА!','ua2')},
 ark:()=>tsay('ARK MANIFEST: 3 × CAT · 2 × DOG · 1 × TURTLE. Фото екіпажу у футері: натисни рядок [ SYS ].'),
 pets:()=>C.ark(),
 sudo:()=>tsay('Permission denied. NO FORGIVENESS.','er'),
 dossier:()=>{DOSK.forEach(([k,v])=>tsay(k.padEnd(9)+' '+v,'cy'));nav('identity-dossier')},cv:()=>C.dossier(),whois:()=>C.dossier(),
 timeline:()=>{TL.forEach(([d,h])=>tsay(`[${d}] ${h}`,'cy'));nav('identity-timeline')},
 git:()=>{tsay('$ git log --oneline origin/master | wc -l','ok');tsay('87');tsay('$ git log --since=2025-12-24 --until=2025-12-25 | grep -c commit','ok');tsay('51 // так, за одну добу','cy');tsay('peak hour: 01:00. sleep: deprecated','cy')},
 interstellar:()=>tsay('Rating: 5/10. Вибач, Нолане. «Машиніст» — 10.','er'),
 gog:()=>{tsay('GOG library :: 77 items (25.06.2025)','ok');['Cyberpunk 2077','SOMA','BioShock','Deus Ex','The Talos Principle','Master of Orion','The Witcher'].forEach(g=>tsay('  ▸ '+g,'cy'))},
 rm:()=>tsay('rm -rf /: відмовлено. Бекап лежить у гілці backup/alpha-0.2-2026-12-31, а нерви власника — ні.','er'),
 hire:()=>{tsay('> Junior IT Support шукає задачі. Відкриваю канали звʼязку.','ok');nav('contact-channels')},
 coffee:()=>tsay('418 I\'m a teapot. Кава не передбачена протоколом.','er'),
 ua:()=>uaMode(),
 secrets:()=>{tsay('// так, тут є пасхалки','ok');['git','interstellar','gog','rm -rf /','coffee','hire','ua','↑↑↓↓←→←→BA','7× по логотипу'].forEach(x=>tsay('  ? '+x,'cy'))},
 clear:()=>{out.innerHTML=''},
 sudo:()=>{tsay('[sudo] перевіряю доступ…','ok');setTimeout(openAdmin,600)}
};
/* Адмінка: жодного посилання на сайті. Вхід: команда sudo в терміналі або Ctrl+Alt+Shift+A. Пускає тільки з дозволеного IP */
const ADMIN_URL=/vercel\.app$/.test(location.hostname)?'/admin':'https://ukr-geek-life.vercel.app/admin';
function openAdmin(){location.href=ADMIN_URL}
addEventListener('keydown',e=>{if(e.ctrlKey&&e.altKey&&e.shiftKey&&(e.key==='A'||e.key==='a'||e.code==='KeyA')){e.preventDefault();openAdmin()}});
const hist=[];let hp=0;
const run=raw=>{const v=raw.trim();tsay('root@ukrgeek:~# '+raw);if(!v)return;hist.push(v);hp=hist.length;
  const k=v.toLowerCase().split(/\s+/)[0];
  if(k==='ask'){const t=answer(v.slice(3).trim()||'хто ти',true);tsay('L.E.I.L.A. › '+t,'cy');return}
  if(Object.prototype.hasOwnProperty.call(C,k)){C[k]();unlock('terminal');if(k==='ark'||k==='pets')unlock('ark');if(k==='sudo')unlock('sudo');if(k==='slava')unlock('slava')}else tsay('command not found: '+v+". Type 'help'.",'er')};
$('pf').addEventListener('submit',e=>{e.preventDefault();run(inp.value);inp.value=''});
inp.addEventListener('keydown',e=>{if(e.key==='ArrowUp'&&hp>0){hp--;inp.value=hist[hp];e.preventDefault()}if(e.key==='ArrowDown'){hp=Math.min(hist.length,hp+1);inp.value=hist[hp]||'';e.preventDefault()}});
term.addEventListener('click',e=>{if(!e.target.closest('a'))inp.focus()});
$('chips').innerHTML=['help','scan','projects','media','changelog','ask хто ти','tracker','core','intro','slava','clear'].map(c=>`<button type="button" data-c="${c}">${c}</button>`).join('');
$('chips').addEventListener('click',e=>{const b=e.target.closest('button');if(b){run(b.dataset.c);inp.focus()}});

/* ================= loops ================= */
let lr=0,ln=0,frames=0,fpsT=performance.now();
const loop=t=>{
  requestAnimationFrame(loop);if(document.hidden)return;
  frames++;if(t-fpsT>1000){setv('v-fps',Math.round(frames*1000/(t-fpsT)));frames=0;fpsT=t}
  trackerTick(t);drawMini(t);
  const home=$('v-home').classList.contains('on');
  if(home&&!teaserOn)roomStep(t);
  if(openDr==='scan')drawBig(t);
  if(rainOn&&t-lr>55){lr=t;rainStep()}
  if(t-ln>60){ln=t;
    if(teaserOn)drawN(NZ.t);
    if(!still){if(isLive)drawN(NZ.g);if(home)drawN(NZ.m);if($('v-media').classList.contains('on'))drawN(NZ.v)}
    if(home)dustStep(t)}
};
requestAnimationFrame(loop);
setInterval(()=>{
  const s=Math.floor((Date.now()-t0)/1000);
  $('clock').textContent=fmt.format(new Date());$('sess').textContent=mmss(s);
  setv('v-sess',mmss(s));setv('v-xy',P.moved?Math.round(P.x)+' · '+Math.round(P.y):'—');setv('v-dist',Math.round(P.dist).toLocaleString('uk-UA')+' px');
  setv('v-clk',P.clicks);setv('v-key',P.keys);const idle=Math.floor((Date.now()-P.last)/1000);setv('v-idle',idle+' с',idle>20?'off':'');
  $('b-scroll').style.width=Math.round(P.maxScroll*100)+'%';$('b-act').style.width=Math.min(100,Math.round(P.clicks*4+P.keys*2+P.dist/400))+'%';
  $('m-sc').innerHTML=`MOTION TRACKER<br>CONTACT: ${TR.contact?'<span class="blink">MOVING</span>':'NONE'}<br>FP ${esc($('fp').textContent)}<br>IP ${esc($('v-ip').textContent)}<br>${esc(osName)} · ${esc(brName)}`;
  if(teaserOn)$('ttc').textContent=tcode(Date.now()-teaserT0);
  if($('v-media').classList.contains('on'))$('vtc').textContent=tcode(Date.now()-t0);
},250);


/* ===== ЕКРАН У РУБЦІ: інтро один раз, далі слайдер новин ===== */
const tv=$('tv'),tvp=$('tvp'),tvn=$('tvn'),tvmsg=$('tvmsg');
let TVP=null,tvTimer=0,tvIdx=0,tvStarted=false;
const NEWS=(()=>{try{return JSON.parse($('news-data').textContent)||[]}catch(e){return []}})();
const killTV=()=>{try{TVP&&TVP.destroy()}catch(e){}TVP=null;tvp.innerHTML=''};
const tvSay=t=>{tvmsg.hidden=!t;tvmsg.textContent=t||''};
const slideHTML=s=>`<a class="tvs" href="${esc(s.href)}"${s.ext?' target="_blank" rel="noopener"':''}><span class="tvk">${esc(s.k)}</span><b class="disp rgb">${esc(s.h)}</b><span class="tvt">${esc(s.t)}</span><span class="tvgo">→ ${esc(s.go||'ВІДКРИТИ')}</span></a>`;
/* Канали екрана: НОВИНИ і ОРАКУЛ 2027 (передбачення друкуються, як титри інтро). Вибір памʼятаємо. */
let tvCh=(()=>{try{return localStorage.getItem('ug-tvch')}catch(e){return null}})()||(Date.now()<Date.parse('2027-01-16T00:00:00+02:00')?'oracle':'news');
/* Передбачення складаються під відвідувача (src/scripts/oracle-gen.ts): нове при кожному відкритті, ◀ повертає попередні. */
const ORD=[nextOracle()];let orcI=0,orcT=0;
const orcHTML=p=>`<div class="tvs orc2"><span class="tvk">CH 02 · ОРАКУЛ L.E.I.L.A. · №${p.no}</span><b class="disp orcq${p.text.length>60?' long':''}">${esc(p.text)}</b><span class="tvgo">${esc(p.acc)}</span></div>`;
const typeIn=b=>{clearInterval(orcT);if(still||document.documentElement.classList.contains('pref-still'))return;const t=b.textContent;b.classList.toggle('long',t.length>60);b.style.minHeight=b.offsetHeight+'px';b.setAttribute('aria-label',t);b.textContent='';let n=0;
  orcT=setInterval(()=>{n+=2;b.textContent=t.slice(0,n)+(n<t.length?'▌':'');if(n>=t.length){clearInterval(orcT);b.removeAttribute('aria-label')}},28)};
const showSlide=(i,manual)=>{const sl=tvn.querySelector('.tvsl');sl.setAttribute('aria-live',manual?'polite':'off');
  if(tvCh==='oracle'){if(i>=ORD.length){ORD.push(nextOracle());if(ORD.length>50)ORD.shift();i=ORD.length-1}orcI=Math.max(0,i);sl.classList.remove('in');sl.innerHTML=orcHTML(ORD[orcI]);void sl.offsetWidth;sl.classList.add('in');typeIn(sl.querySelector('.orcq'));if(manual)unlock('oracle');return}
  if(!NEWS.length)return;tvIdx=(i+NEWS.length)%NEWS.length;sl.classList.remove('in');sl.innerHTML=slideHTML(NEWS[tvIdx]);void sl.offsetWidth;sl.classList.add('in');tvn.querySelectorAll('.tvd button').forEach((b,j)=>b.setAttribute('aria-current',String(j===tvIdx)))};
const curI=()=>tvCh==='oracle'?orcI:tvIdx;
const setCh=(c,manual)=>{tvCh=c;try{if(manual)localStorage.setItem('ug-tvch',c)}catch(e){}
  $('tvchs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ch===c)));
  tvn.classList.toggle('orc',c==='oracle');tvn.querySelector('.tvd').hidden=c==='oracle';
  $('tvprev').setAttribute('aria-label',c==='oracle'?'Попереднє передбачення':'Попередня новина');$('tvnext').setAttribute('aria-label',c==='oracle'?'Наступне передбачення':'Наступна новина');
  if(manual&&!still){const s=tv.querySelector('.tvscr');s.classList.remove('zap');void s.offsetWidth;s.classList.add('zap')}
  showSlide(curI(),manual);window.__tvSync&&__tvSync()};
$('tvchs').addEventListener('click',e=>{const b=e.target.closest('button[data-ch]');if(b&&b.dataset.ch!==tvCh)setCh(b.dataset.ch,true)});
const tvNews=()=>{killTV();tv.classList.remove('playing');tv.classList.add('news');tvSay('');$('tvsnd').hidden=true;$('tvskip').hidden=true;$('tvreplay').hidden=false;tvn.hidden=false;
  if(!tvn.dataset.init){tvn.dataset.init='1';tvn.querySelector('.tvd').innerHTML=NEWS.map((_,j)=>`<button type="button" aria-label="Новина ${j+1}"></button>`).join('');
    tvn.querySelector('.tvd').addEventListener('click',e=>{const b=e.target.closest('button');if(b)showSlide([...b.parentNode.children].indexOf(b))});
    $('tvprev').addEventListener('click',()=>showSlide(curI()-1,true));$('tvnext').addEventListener('click',()=>showSlide(curI()+1,true))}
  $('tvchs').hidden=false;setCh(tvCh,false);clearInterval(tvTimer);if(!still&&UP().motion!==false)tvTimer=setInterval(()=>{if(!tv.matches(':hover,:focus-within')&&!document.hidden)showSlide(curI()+1)},8000)};
let tvAsk=false;
const tvIntro=async(ask=false)=>{clearInterval(tvTimer);clearInterval(orcT);tvn.hidden=true;$('tvchs').hidden=true;tv.classList.remove('news');tv.classList.add('playing');killTV();tvStarted=false;
  $('tvreplay').hidden=true;$('tvskip').hidden=false;$('tvsnd').hidden=false;$('tvsnd').textContent='🔇 ЗВУК';$('tvsnd').setAttribute('aria-pressed','false');
  window.__tvSync&&__tvSync();
  if(SANDBOX){tvNews();return}
  if(!mediaOk()){markIntro();tvNews();if(ask){tvAsk=true;tvSay('▶ ДОЗВОЛИТИ ВІДЕО З YOUTUBE І ДИВИТИСЬ ІНТРО')}return}
  tvp.innerHTML='<div id="tvyt"></div>';const ok=await loadYT();if(!tv.classList.contains('playing'))return;
  if(!ok||!window.YT||!YT.Player){tvNews();return}
  TVP=new YT.Player('tvyt',{videoId:INTRO,host:'https://www.youtube-nocookie.com',width:'100%',height:'100%',
    playerVars:{autoplay:1,mute:1,playsinline:1,rel:0,modestbranding:1,controls:0,disablekb:1,iv_load_policy:3,fs:0,origin:location.origin},
    events:{onReady:e=>{e.target.mute();e.target.playVideo();window.__tvVol&&__tvVol();setTimeout(()=>{if(!tvStarted&&TVP)tvSay('▶ НАТИСНИ, ЩОБ УВІМКНУТИ ІНТРО')},4000)},
      onStateChange:e=>{if(e.data===1){tvStarted=true;markIntro();tvSay('')}if(e.data===0){unlock('intro');setTimeout(tvNews,700)}},
      onError:()=>{markIntro();tvNews()}}})};
tvmsg.addEventListener('click',()=>{if(tvAsk){tvAsk=false;saveC({media:true});tvSay('');tvIntro(true);return}try{TVP&&TVP.playVideo()}catch(e){}tvSay('')});
$('tvskip').addEventListener('click',()=>{markIntro();tvNews()});
$('tvreplay').addEventListener('click',()=>tvIntro(true));
$('tvsnd').addEventListener('click',()=>{if(!TVP||!TVP.isMuted)return;const m=TVP.isMuted();if(m){TVP.unMute();TVP.setVolume(85)}else TVP.mute();$('tvsnd').textContent=m?'🔊 ЗВУК':'🔇 ЗВУК';$('tvsnd').setAttribute('aria-pressed',String(m))});

/* ================= ручки телевізора: канал, звук, яскравість, живлення ================= */
const TVS=(()=>{try{return JSON.parse(localStorage.getItem('ug-tv'))||{}}catch(e){return {}}})();
let tvVol=Number.isInteger(TVS.vol)?TVS.vol:0,tvBr=Number.isInteger(TVS.br)?TVS.br:6,tvOn=true;
const saveTV=()=>{try{localStorage.setItem('ug-tv',JSON.stringify({vol:tvVol,br:tvBr}))}catch(e){}};
const CHN=[['news','Новини'],['oracle','Оракул 2027'],['intro','Інтро каналу']];
const click=()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.value=1800;g.gain.setValueAtTime(.025,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+.025);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+.03)}catch(e){}};
const knob=(el,o)=>{
  const upd=()=>{const v=o.get();el.setAttribute('aria-valuenow',v);el.setAttribute('aria-valuetext',o.text(v));el.style.setProperty('--a',(-135+270*(v-o.min)/(o.max-o.min))+'deg')};
  const put=v=>{if(o.wrap){const n=o.max-o.min+1;v=((v-o.min)%n+n)%n+o.min}else v=Math.max(o.min,Math.min(o.max,v));if(v!==o.get()){o.set(v);if(tvVol>0||sndOn)click()}upd()};
  let drag=null;
  el.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();el.focus({preventScroll:true});try{el.setPointerCapture(e.pointerId)}catch(_){}drag={moved:false}});
  el.addEventListener('pointermove',e=>{if(!drag)return;const r=el.getBoundingClientRect();let a=Math.atan2(e.clientX-(r.left+r.width/2),-(e.clientY-(r.top+r.height/2)))*180/Math.PI;a=Math.max(-135,Math.min(135,a));const v=Math.round(o.min+(a+135)/270*(o.max-o.min));if(v!==o.get()){drag.moved=true;put(v)}});
  el.addEventListener('pointerup',()=>{if(drag&&!drag.moved)put(o.get()>=o.max?o.min:o.get()+1);drag=null});
  el.addEventListener('pointercancel',()=>{drag=null});
  el.addEventListener('wheel',e=>{e.preventDefault();put(o.get()+(e.deltaY<0?1:-1))},{passive:false});
  el.addEventListener('keydown',e=>{const k=e.key;let d=0;if(k==='ArrowUp'||k==='ArrowRight'||k==='PageUp')d=1;else if(k==='ArrowDown'||k==='ArrowLeft'||k==='PageDown')d=-1;else if(k==='Home'){e.preventDefault();put(o.min);return}else if(k==='End'){e.preventDefault();put(o.max);return}else if(k==='Enter'||k===' ')d=1;if(d){e.preventDefault();e.stopPropagation();put(o.get()+d)}});
  upd();return upd};
const chNow=()=>tv.classList.contains('playing')?3:(tvCh==='oracle'?2:1);
const applyVol=()=>{if(!TVP||!TVP.setVolume)return;try{if(tvVol===0)TVP.mute();else if(!navigator.userActivation||navigator.userActivation.hasBeenActive){TVP.unMute();TVP.setVolume(tvVol*10)}}catch(e){}};
window.__tvVol=applyVol;
const applyBr=()=>tv.style.setProperty('--tvb',(0.4+tvBr*0.1).toFixed(2));
const kCh=knob($('kn-ch'),{min:1,max:3,wrap:true,get:chNow,text:v=>v+': '+CHN[v-1][1],set:v=>{if(!tvOn)return;if(v===3){tvIntro(true);return}if(tv.classList.contains('playing')){markIntro();tvNews()}setCh(CHN[v-1][0],true)}});
window.__tvSync=()=>kCh();
knob($('kn-vol'),{min:0,max:10,get:()=>tvVol,text:v=>v?'гучність '+v+' з 10':'без звуку',set:v=>{tvVol=v;saveTV();applyVol()}});
knob($('kn-br'),{min:1,max:10,get:()=>tvBr,text:v=>'яскравість '+v+' з 10',set:v=>{tvBr=v;saveTV();applyBr()}});
applyBr();
$('tvpow').addEventListener('click',()=>{tvOn=!tvOn;$('tvpow').setAttribute('aria-pressed',String(tvOn));click();
  if(!tvOn){clearInterval(tvTimer);clearInterval(orcT);try{TVP&&TVP.pauseVideo()}catch(e){}tv.classList.remove('warm');tv.classList.add('off');tvSay('');return}
  tv.classList.remove('off');if(!still){tv.classList.remove('warm');void tv.offsetWidth;tv.classList.add('warm')}
  if(tv.classList.contains('playing')&&TVP){try{TVP.playVideo()}catch(e){}}else tvNews()});

/* ================= boot ================= */
const boot=$('boot'),blog=$('bootlog'),pon=$('pon');
const seq=['> INIT_UKR_KERNEL...','> CHECKING_INTEGRITY...','> MOUNTING_VOLUMES...','> WAKING NEURAL CORE L.E.I.L.A...','> CALIBRATING MOTION TRACKER...','> TUNING CH-01...','> ACCESS_GRANTED.'];
let seen=/(?:^|; )ug_intro=1/.test(document.cookie);try{seen=seen||localStorage.getItem('ug-intro')==='1'}catch(e){}
let bootDone=false;
const finishBoot=()=>{
  if(bootDone)return;bootDone=true;boot.classList.add('off');
  if(still){live();tvIntro();return}
  /* запуск як у MU-TH-UR («Чужий»): сітка цяток спалахує врозсип, мерехтить і гасне */
  const cols=Math.max(16,Math.min(48,Math.round(innerWidth/34))),rows=Math.max(10,Math.round(innerHeight/34));
  pon.innerHTML='<div class="pg" style="--c:'+cols+'">'+Array.from({length:cols*rows},()=>{const r=Math.random();return '<b class="'+(r<.07?'h':r<.4?'m':'')+'" style="--d:'+(Math.random()*.85).toFixed(2)+'s"></b>'}).join('')+'</div>';
  pon.classList.add('go');setTimeout(()=>{pon.classList.remove('go');pon.innerHTML='';live();tvIntro()},1500);
};
show();
if(seen){boot.classList.add('off');bootDone=true;live();tvNews()}
else{
  let i=0;const nx=()=>{if(bootDone)return;if(i<seq.length){blog.textContent+=(i?'\n':'')+seq[i++];setTimeout(nx,280)}else setTimeout(finishBoot,420)};nx();
  boot.addEventListener('click',finishBoot);
  addEventListener('keydown',function bk(){removeEventListener('keydown',bk);finishBoot()});
}
}

