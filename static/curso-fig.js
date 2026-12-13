/* ===== Figuras do curso de guitarra =====
   Ilustrações vetoriais (SVG): nítidas em qualquer ecrã, desenhadas para explicar cada conceito.
   As animadas repetem-se sozinhas quando aparecem no ecrã (como um GIF, sem som); o botão ▶ repete com som.
   Carregado antes do curso.js; usa o som do teoria.js (window.guitarKit). */
(function(){
const K=window.guitarKit;
const INK='#2b2119',GOLD='#8b6a2f',ROSE='#7a2e27',TEAL='#3e5a49',PAPER='#f3ead8',DIM='#6f604d',LINE='#c2b08c';
const TUNING=[40,45,50,55,59,64];                 // 6.ª … 1.ª corda (MIDI)
const NOTE=['Dó','Dó#','Ré','Ré#','Mi','Fá','Fá#','Sol','Sol#','Lá','Lá#','Si'];
const LET=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const SNAME={1:'Mi',2:'Si',3:'Sol',4:'Ré',5:'Lá',6:'Mi'},SLET={1:'e',2:'B',3:'G',4:'D',5:'A',6:'E'};
const PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
const STOP='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" fill="currentColor"/></svg>';
const X=null;
// dedilhações (índice 0 = 6.ª corda): casas e dedos
const CH={
 Em:{f:[0,2,2,0,0,0],d:[X,2,3,X,X,X]}, Am:{f:[X,0,2,2,1,0],d:[X,X,2,3,1,X]},
 E:{f:[0,2,2,1,0,0],d:[X,2,3,1,X,X]},  A:{f:[X,0,2,2,2,0],d:[X,X,1,2,3,X]},
 D:{f:[X,X,0,2,3,2],d:[X,X,X,1,3,2]},  Dm:{f:[X,X,0,2,3,1],d:[X,X,X,2,3,1]},
 G:{f:[3,2,0,0,0,3],d:[2,1,X,X,X,3]},  C:{f:[X,3,2,0,1,0],d:[X,3,2,X,1,X]},
 A7:{f:[X,0,2,0,2,0],d:[X,X,2,X,3,X]}, D7:{f:[X,X,0,2,1,2],d:[X,X,X,2,1,3]},
 E7:{f:[0,2,0,1,0,0],d:[X,2,X,1,X,X]}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const t=(x,y,s,a='')=>`<text x="${x}" y="${y}" ${a}>${s}</text>`;
const midiOf=(s,f)=>TUNING[6-s]+f;               // s = 1..6
const strW=s=>[0,1.3,1.7,2.2,2.8,3.3,3.9][s];
const strC=s=>s<=2?'url(#cfSteel)':'url(#cfBronze)';
const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const PARAMS={};let uid=0;
const figure=(svg,{cap='',anim='',p=null,play=false,cls='',label='ouvir',min=0}={})=>{const id='cf'+(++uid);if(p)PARAMS[id]=p;
  return `<figure class="cf ${cls}" id="${id}"${anim?` data-anim="${anim}"`:''}><div class="cf-svg">${min?`<div style="min-width:${min}px">${svg}</div>`:svg}</div>`
   +(play||cap?`<figcaption>${play?`<button class="pl cf-play" type="button">${PLAY}<span>${label}</span></button>`:''}${cap?`<span>${cap}</span>`:''}</figcaption>`:'')+`</figure>`};

/* ---------- defs partilhados (gradientes) ---------- */
const DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="cfSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f4"/><stop offset=".5" stop-color="#a9a9a9"/><stop offset="1" stop-color="#e2e2e2"/></linearGradient>
<linearGradient id="cfBronze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1d8a8"/><stop offset=".5" stop-color="#9c7438"/><stop offset="1" stop-color="#e0be86"/></linearGradient>
<linearGradient id="cfBoard" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3222"/><stop offset=".5" stop-color="#3a2618"/><stop offset="1" stop-color="#2c1c11"/></linearGradient>
<linearGradient id="cfFret" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d8d8d"/><stop offset=".5" stop-color="#f2f2f2"/><stop offset="1" stop-color="#8d8d8d"/></linearGradient>
<radialGradient id="cfBody" gradientUnits="userSpaceOnUse" cx="760" cy="160" r="260"><stop offset="0" stop-color="#e9bb72"/><stop offset=".7" stop-color="#c98d45"/><stop offset="1" stop-color="#9a5f26"/></radialGradient>
<linearGradient id="cfNeck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3b24"/><stop offset="1" stop-color="#3b2615"/></linearGradient>
<linearGradient id="cfSkin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3cfae"/><stop offset="1" stop-color="#d9a27c"/></linearGradient>
<linearGradient id="cfPick" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9a441"/><stop offset=".5" stop-color="#a5651d"/><stop offset="1" stop-color="#6e3a10"/></linearGradient>
<marker id="cfArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${GOLD}"/></marker>
<marker id="cfArrI" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${INK}"/></marker>
</defs></svg>`;

/* ---------- braço na horizontal (orientação da tablatura: 1.ª corda em cima) ---------- */
function board({from=1,to=5,x0=70,fw=78,top=30,gap=26,names=true,nums=true}={}){
  const n=to-from+1,W=x0+n*fw+20,yS=s=>top+(s-1)*gap,H=top+5*gap+(nums?46:22);
  let g=`<rect x="${x0}" y="${top-14}" width="${n*fw}" height="${5*gap+28}" rx="3" fill="url(#cfBoard)"/>`;
  for(let f=from;f<=to;f++){const cx=x0+(f-from+.5)*fw,my=top+2.5*gap;  // marcadores
    if([3,5,7,9,15,17].includes(f))g+=`<circle cx="${cx}" cy="${my}" r="7" fill="#e8dcc0" opacity=".85"/>`;
    if(f===12)g+=`<circle cx="${cx}" cy="${my-gap}" r="7" fill="#e8dcc0" opacity=".85"/><circle cx="${cx}" cy="${my+gap}" r="7" fill="#e8dcc0" opacity=".85"/>`}
  for(let k=0;k<=n;k++){const x=x0+k*fw;g+=k===0&&from===1?`<rect x="${x-7}" y="${top-16}" width="9" height="${5*gap+32}" rx="2" fill="#efe6cf" stroke="#bfae86"/>`
    :`<rect x="${x-2.5}" y="${top-14}" width="5" height="${5*gap+28}" fill="url(#cfFret)"/>`}
  for(let s=1;s<=6;s++){g+=`<rect x="${x0-24}" y="${yS(s)-strW(s)/2}" width="${n*fw+40}" height="${strW(s)}" fill="${strC(s)}"/>`;
    if(names)g+=t(x0-34,yS(s)+5,`${s}.ª ${SLET[s]}`,`font-size="13" text-anchor="end" fill="${DIM}" font-family="EB Garamond,serif"`)}
  if(nums)for(let f=from;f<=to;f++)g+=t(x0+(f-from+.5)*fw,top+5*gap+36,`casa ${f}`,`font-size="13" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif"`);
  const pos=(s,f)=>[f===0?x0-16:x0+(f-from+.5)*fw,yS(s)];
  return {g,W,H,pos,yS,x0,fw,top,gap}}
const dot=(x,y,txt='',fill=INK,r=12,cls='')=>`<g class="${cls}" transform="translate(${x} ${y})"><circle r="${r}" fill="${fill}" stroke="#f3ead8" stroke-width="2"/>${txt!==''?`<text y="5" text-anchor="middle" font-size="${r>11?14:12}" font-weight="700" fill="#fff" font-family="EB Garamond,serif">${txt}</text>`:''}</g>`;
const ring=(x,y,r=10,c=INK)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="2.5"/>`;

/* ---------- diagrama de acorde grande, com o número de cada dedo ---------- */
function chordGeo(){const sx=36,sw=30,top=56,fh=46;return{sx,sw,top,fh,xs:i=>sx+i*sw,yf:f=>top+(f-.5)*fh}}
function chordBase(notes=true){const G=chordGeo();let g='';
  g+=`<rect x="${G.sx-6}" y="${G.top}" width="${G.sw*5+12}" height="${G.fh*4}" fill="#f7efdc"/>`;
  g+=`<rect x="${G.sx-3}" y="${G.top-7}" width="${G.sw*5+6}" height="8" rx="2" fill="${INK}"/>`;
  for(let k=1;k<=4;k++)g+=`<line x1="${G.sx}" x2="${G.sx+G.sw*5}" y1="${G.top+k*G.fh}" y2="${G.top+k*G.fh}" stroke="#9c8c70" stroke-width="2"/>`;
  for(let i=0;i<6;i++)g+=`<line x1="${G.xs(i)}" x2="${G.xs(i)}" y1="${G.top}" y2="${G.top+4*G.fh}" stroke="#6f604d" stroke-width="${1+(5-i)*.35}"/>`;
  for(let k=1;k<=4;k++)g+=t(G.sx-20,G.yf(k)+5,k,`font-size="13" fill="${DIM}" text-anchor="middle" font-family="EB Garamond,serif"`);
  return g}
function chordMarks(f,notes=true){const G=chordGeo();let g='';
  f.forEach((x,i)=>{const cx=G.xs(i);
    if(x==null)g+=t(cx,G.top-18,'×',`font-size="22" text-anchor="middle" fill="${ROSE}" font-family="EB Garamond,serif"`);
    else if(x===0)g+=ring(cx,G.top-24,7.5,INK);
    if(notes)g+=t(cx,G.top+4*G.fh+24,x==null?'–':LET[(TUNING[i]+x)%12],`font-size="13" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif"`)});
  return g}
function chordSVG(name,{hl=null,notes=true}={}){const c=CH[name];if(!c)return '';const G=chordGeo();
  let g=chordBase()+chordMarks(c.f,notes);
  c.f.forEach((x,i)=>{if(x>0){const cx=G.xs(i),cy=G.yf(x);if(hl!=null&&hl===i)g+=`<circle cx="${cx}" cy="${cy}" r="19" fill="none" stroke="${ROSE}" stroke-width="3" class="cf-pulse"/>`;
    g+=dot(cx,cy,c.d[i]||'',hl===i?ROSE:INK,14)}});
  return `<svg viewBox="0 0 216 290" role="img" aria-label="Acorde ${name}">${g}</svg>`}
function chordCard(name,how='',opts={}){
  return `<button class="cf-chord" type="button" data-chord="${name}" aria-label="ouvir ${name}"><b>${name}</b>${chordSVG(name,opts)}${how?`<small>${how}</small>`:''}<span class="cf-hint">${PLAY} ouvir</span></button>`}

/* ---------- som ---------- */
const strumF=(frets,up=false,vol=1)=>{const ms=K.midisOf(frets);K.play(up?ms.slice().reverse().slice(0,4):ms,{gap:.014,vol:up?vol*.7:vol})};
const click=acc=>K.metro([acc],1,600);

/* ---------- animação: repete sem som quando visível; ▶ repete com som ---------- */
const ANIM={},run=new Map();
function stopEl(el){const s=run.get(el);if(s){s.stop();run.delete(el)}el.classList.remove('cf-on');const b=el.querySelector('.cf-play');if(b)b.innerHTML=`${PLAY}<span>${b.dataset.l||'ouvir'}</span>`}
function startEl(el,sound){stopEl(el);const f=ANIM[el.dataset.anim];if(!f)return;
  const stop=f(el,sound,PARAMS[el.id]||{},()=>{run.delete(el);el.classList.remove('cf-on');stopEl(el);if(!rm&&vis.has(el))startEl(el,false)});
  run.set(el,{stop,sound});if(sound){el.classList.add('cf-on');const b=el.querySelector('.cf-play');if(b){b.dataset.l=b.dataset.l||b.querySelector('span').textContent;b.innerHTML=`${STOP}<span>parar</span>`}}}
const vis=new Set();let io=null;
function mount(root){
  if(!document.getElementById('cfDefs')){const d=document.createElement('div');d.id='cfDefs';d.innerHTML=DEFS;document.body.appendChild(d)}
  if(!io&&'IntersectionObserver' in window)io=new IntersectionObserver(es=>es.forEach(e=>{const el=e.target;
    if(e.isIntersecting){vis.add(el);if(!rm&&!run.has(el))startEl(el,false)}else{vis.delete(el);const r=run.get(el);if(r&&!r.sound)stopEl(el)}}),{threshold:.35});
  root.querySelectorAll('.cf[data-anim]').forEach(el=>io&&io.observe(el))}
function stopAll(){[...run.keys()].forEach(stopEl);vis.clear();if(io){io.disconnect();io=null}}
// passos com tempo: step(i) em cada passo; devolve a função para parar
function steps(n,dt,step,{reps=1,loop=false,done}={}){let i=0,r=0,alive=true,tm=null;
  const go=()=>{if(!alive)return;step(i);i++;if(i>=n){i=0;r++;if(!loop&&r>=reps){tm=setTimeout(()=>alive&&done&&done(),typeof dt==='function'?dt(n-1):dt);return}}tm=setTimeout(go,typeof dt==='function'?dt(i):dt)};
  go();return()=>{alive=false;clearTimeout(tm)}}
document.addEventListener('click',e=>{
  const b=e.target.closest('.cf-play');if(b){const el=b.closest('.cf');const r=run.get(el);if(r&&r.sound)stopEl(el);else startEl(el,true);return}
  const c=e.target.closest('.cf-chord');if(c&&CH[c.dataset.chord]){strumF(CH[c.dataset.chord].f);c.classList.add('hit');setTimeout(()=>c.classList.remove('hit'),300);return}
  const s=e.target.closest('[data-cfstr]');if(s){const n=+s.dataset.cfstr;K.play([midiOf(n,0)]);const el=s.closest('svg').querySelector(`.cfs${n}`);
    if(el){el.classList.remove('vib');void el.getBBox();el.classList.add('vib');setTimeout(()=>el.classList.remove('vib'),1400)}}});

/* ======================= FIGURAS ======================= */
const F={};

/* --- a guitarra e as suas partes --- */
function guitar(labels=true){
  const L=690,nut=150,fx=n=>nut+L*(1-Math.pow(2,-n/12));
  let g='';
  // corpo (dois círculos: contorno por baixo, madeira por cima)
  const BODY='M505 190 C505 118 556 74 625 74 C672 74 692 98 716 100 C748 102 762 36 832 36 C922 36 962 110 962 190 C962 270 922 344 832 344 C762 344 748 278 716 280 C692 282 672 306 625 306 C556 306 505 262 505 190Z';
  g+=`<path d="${BODY}" fill="url(#cfBody)" stroke="#5a3416" stroke-width="6"/><path d="${BODY}" fill="none" stroke="#e7cf9c" stroke-width="2" transform="translate(733 190) scale(.975) translate(-733 -190)"/>`;
  g+=`<circle cx="655" cy="190" r="56" fill="none" stroke="#5a3416" stroke-width="6"/><circle cx="655" cy="190" r="50" fill="none" stroke="#e7cf9c" stroke-width="3"/><circle cx="655" cy="190" r="44" fill="#1b120b"/>`;
  g+=`<rect x="822" y="128" width="30" height="124" rx="8" fill="#3b2416"/><rect x="830" y="150" width="4" height="80" fill="#f3ead8"/>`;
  for(let i=0;i<6;i++)g+=`<circle cx="843" cy="${165+i*10}" r="2.6" fill="#e8dcc0"/>`;
  // cabeça e tarraxas
  g+=`<path d="M22 150 L150 160 L150 220 L22 230 Q12 190 22 150Z" fill="url(#cfNeck)" stroke="#2a1a0e" stroke-width="2"/>`;
  [45,85,125].forEach(x=>{g+=`<rect x="${x-5}" y="118" width="10" height="38" fill="#b8b8b8"/><ellipse cx="${x}" cy="114" rx="13" ry="8" fill="#d8d8d8" stroke="#8b8b8b"/>
    <rect x="${x-5}" y="224" width="10" height="38" fill="#b8b8b8"/><ellipse cx="${x}" cy="266" rx="13" ry="8" fill="#d8d8d8" stroke="#8b8b8b"/>
    <circle cx="${x}" cy="170" r="4" fill="#ddd"/><circle cx="${x}" cy="210" r="4" fill="#ddd"/>`});
  // braço
  g+=`<rect x="150" y="162" width="${fx(19)-150}" height="56" fill="url(#cfBoard)"/>`;
  [3,5,7,9,15,17].forEach(n=>g+=`<circle cx="${(fx(n)+fx(n-1))/2}" cy="190" r="4.5" fill="#e8dcc0"/>`);
  g+=`<circle cx="${(fx(12)+fx(11))/2}" cy="178" r="4.5" fill="#e8dcc0"/><circle cx="${(fx(12)+fx(11))/2}" cy="202" r="4.5" fill="#e8dcc0"/>`;
  for(let n=1;n<=19;n++)g+=`<rect x="${fx(n)-1.5}" y="162" width="3" height="56" fill="url(#cfFret)"/>`;
  g+=`<rect x="146" y="160" width="7" height="60" fill="#efe6cf" stroke="#bfae86"/>`;
  // cordas (da tarraxa ao cavalete)
  for(let i=0;i<6;i++){const y=167+i*9.2,s=6-i,px=[45,85,125][i%3],py=i<3?170:210;
    g+=`<line x1="${px}" y1="${py}" x2="150" y2="${y}" stroke="${s<=2?'#ddd':'#d8b47a'}" stroke-width="${strW(s)*.55}"/><line x1="150" y1="${y}" x2="843" y2="${165+i*10}" stroke="${s<=2?'#e9e9e9':'#e0bd84'}" stroke-width="${strW(s)*.55}"/>`}
  if(labels){
    const lab=(x,y,tx,ty,txt,anchor='middle')=>`<line x1="${x}" y1="${y}" x2="${tx}" y2="${ty+(ty<y?6:-16)}" stroke="${GOLD}" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="3.5" fill="${GOLD}"/>`
      +t(tx,ty,txt,`font-size="19" text-anchor="${anchor}" fill="${INK}" font-family="Cormorant Garamond,serif" font-style="italic" font-weight="600"`);
    g+=lab(60,150,60,40,'Cabeça')+lab(125,262,140,345,'Tarraxas')+lab(150,220,215,320,'Pestana')
      +lab(330,165,300,60,'Braço')+lab(fx(5)-1,166,fx(5)+30,105,'Traste')+lab((fx(1)+fx(2))/2,214,(fx(1)+fx(2))/2+120,345,'Casa 2')
      +lab((fx(5)+fx(4))/2,190,(fx(5)+fx(4))/2+95,300,'Marcador')+lab(655,215,650,345,'Boca')+lab(837,232,880,345,'Cavalete')
      +lab(860,85,900,40,'Corpo')+lab(560,176,520,40,'Cordas')}
  return g}
F.anatomia=b=>figure(`<svg viewBox="0 0 980 360" role="img" aria-label="Partes da guitarra">${guitar(true)}</svg>`,{cap:b.cap||'As partes da guitarra. As casas contam-se a partir da pestana: casa 1, casa 2, …',min:620});
F.guitarraV=()=>`<svg viewBox="0 0 380 980" role="img" aria-label="Guitarra"><g transform="translate(380 0) rotate(90)">${guitar(false)}</g></svg>`;

/* --- as seis cordas (carrega para ouvir) --- */
F.cordas=b=>{let g='';const y=s=>30+(6-s)*44;
  g+=`<rect x="130" y="8" width="560" height="264" rx="4" fill="url(#cfBoard)"/>`;
  [210,330,450,570].forEach(x=>g+=`<rect x="${x}" y="8" width="5" height="264" fill="url(#cfFret)"/>`);
  g+=`<rect x="124" y="4" width="10" height="272" rx="2" fill="#efe6cf" stroke="#bfae86"/>`;
  for(let s=6;s>=1;s--){g+=`<g data-cfstr="${s}" style="cursor:pointer"><rect x="0" y="${y(s)-20}" width="900" height="40" fill="transparent"/>
    <rect class="cfs${s}" x="120" y="${y(s)-strW(s)/2-.5}" width="600" height="${strW(s)+1}" fill="${strC(s)}"/>
    ${t(20,y(s)+7,`${s}.ª`,`font-size="22" fill="${GOLD}" font-family="EB Garamond,serif" font-weight="600"`)}
    ${t(740,y(s)+7,`${SNAME[s]} <tspan fill="${DIM}" font-size="16">(${SLET[s]==='e'?'E agudo':SLET[s]==='E'?'E grave':SLET[s]})</tspan>`,`font-size="22" fill="${INK}" font-family="EB Garamond,serif"`)}
    <circle cx="80" cy="${y(s)}" r="13" fill="none" stroke="${GOLD}" stroke-width="1.5"/><path d="M76 ${y(s)-6} l10 6 l-10 6z" fill="${GOLD}"/></g>`}
  g+=t(410,300,'mais grossa e grave em cima · mais fina e aguda em baixo',`font-size="16" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif" font-style="italic"`);
  return figure(`<svg viewBox="0 0 920 310" role="img" aria-label="As seis cordas">${g}</svg>`,{cap:b.cap||'Carrega numa corda para a ouvir. É assim que a vês com a guitarra ao colo, a olhar para ela.',min:480})};

/* --- mãos: numeração dos dedos --- */
function hand(x,y,mirror,labels,title){
  // mão aberta vista de frente: palma + 4 dedos + polegar
  const fingers=[[-46,-118,22,96,-10],[-16,-138,23,112,-3],[14,-132,23,108,4],[42,-108,20,84,12]];
  let g=`<g transform="translate(${x} ${y}) scale(${mirror?-1:1} 1)">`;
  g+=`<rect x="-13" y="-70" width="26" height="84" rx="13" transform="translate(-50 44) rotate(-50)" fill="url(#cfSkin)" stroke="#9a6a4a" stroke-width="2"/>`;
  g+=`<path d="M-62 -40 Q-66 50 -30 78 L34 78 Q66 48 60 -40 Z" fill="url(#cfSkin)" stroke="#9a6a4a" stroke-width="2"/>`;
  fingers.forEach(([fx,fy,w,h,r])=>g+=`<rect x="${fx-w/2}" y="${fy}" width="${w}" height="${h}" rx="${w/2}" transform="rotate(${r} ${fx} ${fy+h})" fill="url(#cfSkin)" stroke="#9a6a4a" stroke-width="2"/>`);

  g+='</g>';
  // rótulos (sem espelho, para o texto ficar direito)
  const sx=mirror?-1:1,tips=[[-46,-118,-10],[-16,-138,-3],[14,-132,4],[42,-108,12]];
  tips.forEach(([fx,fy,r],k)=>{const a=r*Math.PI/180,px=x+sx*(fx+Math.sin(a)*0),py=y+fy+8;g+=dot(x+sx*(fx+ (r*1.4)),py,labels[k],k===labels.length?GOLD:INK,15)});
  g+=dot(x+sx*(-96),y+2,labels[4],GOLD,15);
  g+=t(x,y+112,title,`font-size="21" text-anchor="middle" fill="${INK}" font-family="Cormorant Garamond,serif" font-style="italic" font-weight="600"`);
  return g}
F.maos=b=>{let g=hand(190,170,true,['1','2','3','4','P'],'Mão esquerda — carrega nas casas')+hand(560,170,false,['i','m','a','c','p'],'Mão direita — toca as cordas');
  const sm=`font-size="15" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif"`;
  g+=t(190,312,'1 indicador · 2 médio · 3 anelar · 4 mindinho',sm)+t(190,332,'P polegar (fica atrás do braço)',sm);
  g+=t(560,312,'p polegar · i indicador · m médio · a anelar',sm)+t(560,332,'(ou só a palheta)',sm);
  return figure(`<svg viewBox="0 0 760 345" role="img" aria-label="Numeração dos dedos">${g}</svg>`,{cap:b.cap||'Nos diagramas de acordes e nas tablaturas, os números dentro das bolas são estes dedos da mão esquerda.'})};

/* --- afinador (animado, sem som) --- */
F.afinador=b=>{let g='';
  g+=`<rect x="20" y="20" width="420" height="250" rx="22" fill="#1d1712"/><rect x="34" y="34" width="392" height="222" rx="14" fill="#2a231c"/>`;
  for(let a=-50;a<=50;a+=5){const r=a*Math.PI/180,l=a%25===0?22:12,x1=230+Math.sin(r)*150,y1=230-Math.cos(r)*150,x2=230+Math.sin(r)*(150-l),y2=230-Math.cos(r)*(150-l);
    g+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${a===0?'#6fd38f':'#cfc5b2'}" stroke-width="${a===0?4:2}"/>`}
  g+=t(108,150,'♭',`font-size="34" fill="#e0a85a" text-anchor="middle" font-family="serif"`)+t(352,150,'♯',`font-size="34" fill="#e0a85a" text-anchor="middle" font-family="serif"`);
  g+=`<g class="cf-needle"><line x1="230" y1="230" x2="230" y2="92" stroke="#f05a4a" stroke-width="4" stroke-linecap="round"/></g><circle cx="230" cy="230" r="10" fill="#cfc5b2"/>`;
  g+=`<text class="cf-note" x="230" y="200" text-anchor="middle" font-size="40" font-family="EB Garamond,serif" font-weight="700">E</text>`;
  g+=`<text class="cf-ok" x="230" y="250" text-anchor="middle" font-size="17" fill="#6fd38f" font-family="EB Garamond,serif" letter-spacing="3">AFINADO</text>`;
  // tarraxa a rodar
  g+=`<g transform="translate(560 145)"><rect x="-70" y="-14" width="70" height="28" fill="#b8b8b8"/><g class="cf-peg"><ellipse rx="26" ry="44" fill="#d8d8d8" stroke="#8b8b8b" stroke-width="2"/><line x1="0" y1="-38" x2="0" y2="38" stroke="#9b9b9b" stroke-width="3"/></g>
    <path d="M40 -52 A 64 64 0 0 1 40 52" fill="none" stroke="${GOLD}" stroke-width="3" marker-end="url(#cfArr)"/>${t(70,6,'aperta',`font-size="17" fill="${INK}" font-family="EB Garamond,serif" font-style="italic"`)}</g>`;
  return figure(`<svg viewBox="0 0 680 290" role="img" aria-label="Afinador">${g}</svg>`,{cap:b.cap||'A nota está baixa (♭): aperta a tarraxa devagar até o ponteiro ficar ao centro e aparecer “afinado”.',cls:'cf-tuner'})};

/* --- como segurar a palheta --- */
F.palheta=b=>{let g='';
  g+=`<g transform="translate(250 175)"><path d="M0 -105 C 70 -105 92 -60 70 -10 C 52 32 20 78 0 100 C -20 78 -52 32 -70 -10 C -92 -60 -70 -105 0 -105Z" fill="url(#cfPick)" stroke="#5a2d0b" stroke-width="2"/>
     <path d="M0 -105 C 70 -105 92 -60 70 -10 C 58 16 40 44 26 62 L -26 62 C -40 44 -58 16 -70 -10 C -92 -60 -70 -105 0 -105Z" fill="${INK}" opacity=".16"/>
     <ellipse cx="0" cy="-26" rx="78" ry="66" fill="url(#cfSkin)" stroke="#9a6a4a" stroke-width="2" opacity=".93"/>
     ${t(0,-20,'polegar',`font-size="20" text-anchor="middle" fill="${INK}" font-family="Cormorant Garamond,serif" font-style="italic" font-weight="600"`)}
     ${t(0,2,'por cima',`font-size="15" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif"`)}
     <line x1="100" y1="62" x2="100" y2="100" stroke="${ROSE}" stroke-width="2" marker-start="url(#cfArrI)" marker-end="url(#cfArrI)"/>
     <line x1="22" y1="62" x2="112" y2="62" stroke="${ROSE}" stroke-dasharray="4 4"/><line x1="0" y1="100" x2="112" y2="100" stroke="${ROSE}" stroke-dasharray="4 4"/>
     ${t(120,86,'2–3 mm de fora',`font-size="18" fill="${ROSE}" font-family="EB Garamond,serif" font-weight="600"`)}
     ${t(0,138,'↓ esta ponta toca nas cordas',`font-size="15" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif" font-style="italic"`)}</g>`;
  g+=`<g transform="translate(610 70)" font-family="EB Garamond,serif" font-size="17" fill="${INK}">
     ${['✓ polegar por cima, a direito','✓ lado do indicador por baixo','✓ firme, mas sem apertar','✗ ponta muito de fora: descontrola','✗ dedos todos fechados: prende o pulso'].map((s,i)=>t(0,i*34,s,`fill="${s[0]==='✓'?TEAL:ROSE}"`)).join('')}</g>`;
  return figure(`<svg viewBox="0 0 900 330" role="img" aria-label="Como segurar a palheta">${g}</svg>`,{cap:b.cap||'A palheta fica entre o polegar e o lado do indicador; só a ponta fica de fora.'})};

/* --- palhetada alternada numa corda (animada) --- */
F.palhetada=b=>{let g='';
  g+=`<rect x="40" y="40" width="620" height="200" rx="4" fill="url(#cfBoard)" opacity=".18"/>`;
  for(let s=6;s>=1;s--){const y=60+(6-s)*32;g+=`<rect class="${s===5?'cf-hot cfs5':''}" x="40" y="${y-strW(s)/2}" width="620" height="${strW(s)}" fill="${strC(s)}" opacity="${s===5?1:.5}"/>`}
  g+=t(30,98,'5.ª',`font-size="16" text-anchor="end" fill="${GOLD}" font-family="EB Garamond,serif" font-weight="700"`);
  g+=`<g class="cf-pk" transform="translate(350 70)"><path d="M0 -26 C 18 -26 23 -15 18 -3 C 13 8 5 19 0 25 C -5 19 -13 8 -18 -3 C -23 -15 -18 -26 0 -26Z" fill="url(#cfPick)" stroke="#5a2d0b" stroke-width="1.5" transform="rotate(180)"/></g>`;
  g+=`<text class="cf-dir" x="460" y="112" font-size="46" fill="${ROSE}" font-family="EB Garamond,serif">↓</text>`;
  g+=`<g class="cf-cnt">${['1','e','2','e','3','e','4','e'].map((c,i)=>`<g transform="translate(${120+i*62} 272)"><rect x="-24" y="-22" width="48" height="44" rx="4" fill="#f7efdc" stroke="${LINE}"/>${t(0,-4,i%2?'↑':'↓','font-size="18" text-anchor="middle" font-family="EB Garamond,serif"')}${t(0,16,c,`font-size="14" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif"`)}</g>`).join('')}</g>`;
  return figure(`<svg viewBox="0 0 700 310" role="img" aria-label="Palhetada alternada">${g}</svg>`,{cap:b.cap||'Palhetada alternada na 5.ª corda: para baixo (↓) nos números, para cima (↑) nos “e”. Movimento pequeno, do pulso.',anim:'palhetada',play:true,label:'ouvir a 70 bpm'})};
ANIM.palhetada=(el,sound,p,done)=>{const pk=el.querySelector('.cf-pk'),dir=el.querySelector('.cf-dir'),cells=el.querySelectorAll('.cf-cnt>g'),st=el.querySelector('.cfs5');
  const dt=60000/70/2;
  return steps(8,dt,i=>{const down=i%2===0;pk.style.transform=`translate(350px,${down?118:70}px)`;dir.textContent=down?'↓':'↑';
    cells.forEach((c,j)=>c.classList.toggle('on',j===i));if(st){st.classList.remove('vib');void st.getBBox();st.classList.add('vib')}
    if(sound)K.play([45],{vol:down?1:.8})},{reps:sound?3:1,loop:!sound,done})};

/* --- metrónomo (animado) --- */
F.metronomo=b=>{const bpm=b.bpm||60;let g='';
  g+=`<path d="M150 30 L210 30 L250 300 L110 300Z" fill="#6b4425" stroke="#3b2616" stroke-width="3"/><path d="M160 46 L200 46 L232 286 L128 286Z" fill="#f3ead8"/>`;
  for(let k=0;k<9;k++)g+=`<line x1="${170-k*2}" x2="${190+k*2}" y1="${80+k*22}" y2="${80+k*22}" stroke="${LINE}"/>`;
  g+=`<g class="cf-pend" style="transform-origin:180px 268px"><line x1="180" y1="268" x2="180" y2="64" stroke="${INK}" stroke-width="4"/><rect x="168" y="120" width="24" height="30" rx="3" fill="${GOLD}"/></g><circle cx="180" cy="268" r="8" fill="${INK}"/>`;
  g+=t(180,330,`${bpm} bpm`,`font-size="20" text-anchor="middle" fill="${INK}" font-family="EB Garamond,serif" font-weight="600"`);
  g+=`<g class="cf-beats">${[1,2,3,4].map((n,i)=>`<g transform="translate(${360+i*82} 170)"><circle r="${i?26:32}" fill="#f7efdc" stroke="${i?LINE:GOLD}" stroke-width="${i?2:3}"/>${t(0,9,n,`font-size="26" text-anchor="middle" font-family="EB Garamond,serif" font-weight="700" fill="${INK}"`)}</g>`).join('')}</g>`;
  g+=t(483,250,'o 1 é o tempo forte de cada compasso',`font-size="16" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif" font-style="italic"`);
  return figure(`<svg viewBox="0 0 700 345" role="img" aria-label="Metrónomo">${g}</svg>`,{cap:b.cap||`${bpm} bpm = ${bpm===60?'um clique por segundo':Math.round(bpm/60*10)/10+' cliques por segundo'}. Conta 1 2 3 4 com ele.`,anim:'metronomo',p:{bpm},play:true,label:`ouvir ${bpm} bpm`})};
ANIM.metronomo=(el,sound,p,done)=>{const pd=el.querySelector('.cf-pend'),bs=el.querySelectorAll('.cf-beats>g'),dt=60000/p.bpm;pd.style.transition=`transform ${dt}ms ease-in-out`;
  return steps(4,dt,i=>{pd.style.transform=`rotate(${i%2?-24:24}deg)`;bs.forEach((b,j)=>b.classList.toggle('on',j===i));if(sound)click(i?0:1)},{reps:sound?4:1,loop:!sound,done})};

/* --- onde carregar: junto ao traste --- */
F.traste=b=>{let g='';
  g+=`<rect x="40" y="40" width="820" height="170" rx="4" fill="url(#cfBoard)"/>`;
  [40,320,600,860].forEach((x,i)=>g+=i===0?`<rect x="34" y="34" width="12" height="182" fill="#efe6cf" stroke="#bfae86"/>`:`<rect x="${x-4}" y="40" width="8" height="170" fill="url(#cfFret)"/>`);
  [1,2,3,4,5,6].forEach(s=>g+=`<rect x="40" y="${58+(s-1)*27-strW(s)/2}" width="820" height="${strW(s)}" fill="${strC(s)}" opacity=".9"/>`);
  const tip=(x,y,ok,txt,sub,lx)=>`<g transform="translate(${x} ${y})"><ellipse rx="34" ry="24" fill="url(#cfSkin)" stroke="#9a6a4a" stroke-width="2" opacity=".96"/><ellipse cx="-14" rx="12" ry="13" fill="#f6dcc8" opacity=".9"/></g>`
    +`<g transform="translate(${lx} 268)">${t(0,0,`${ok?'✓':'✗'} ${txt}`,`font-size="20" text-anchor="middle" fill="${ok?TEAL:ROSE}" font-family="EB Garamond,serif" font-weight="700"`)}${t(0,24,sub,`font-size="15" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif"`)}</g>`
    +`<line x1="${x}" y1="${y+26}" x2="${lx}" y2="244" stroke="${ok?TEAL:ROSE}" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  g+=tip(566,112,true,'logo atrás do traste','som limpo, pouca força',730)+tip(440,112,false,'no meio da casa','zumbe, precisa de mais força',450)+tip(600,112,false,'em cima do traste','som abafado',170);
  g+=t(180,30,'casa 1',`font-size="15" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif"`)+t(460,30,'casa 2',`font-size="15" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif"`)+t(730,30,'casa 3',`font-size="15" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif"`);
  return figure(`<svg viewBox="0 0 900 305" role="img" aria-label="Onde pôr o dedo">${g}</svg>`,{cap:b.cap||'Exemplo na casa 2: o dedo fica do lado da pestana, encostado ao traste da casa 2 — não em cima dele.'})};

/* --- como ler um diagrama de acorde --- */
F['ler-diagrama']=b=>{const G=chordGeo();let g=`<g transform="translate(250 40)">${chordBase()}${chordMarks(CH.Am.f,true)}`;
  CH.Am.f.forEach((x,i)=>{if(x>0)g+=dot(G.xs(i),G.yf(x),CH.Am.d[i],INK,14)});g+='</g>';
  const lab=(x,y,tx,ty,s,anchor)=>`<line x1="${x}" y1="${y}" x2="${tx}" y2="${ty}" stroke="${GOLD}" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="3.5" fill="${GOLD}"/>`+t(tx+(anchor==='end'?-8:8),ty+5,s,`font-size="17" text-anchor="${anchor}" fill="${INK}" font-family="EB Garamond,serif"`);
  g+=lab(250+G.xs(0),40+G.top+4*G.fh+4,200,370,'6.ª corda (Mi grave)','end')+lab(250+G.xs(5),40+G.top+4*G.fh+4,480,370,'1.ª corda (Mi agudo)','start');
  g+=lab(250+G.xs(5)+6,40+G.top-3,470,62,'pestana: o início do braço','start')+lab(250+G.xs(0)-12,40+G.yf(2),150,150,'casa 2','end');
  g+=lab(250+G.xs(0),40+G.top-18,150,40,'× esta corda não se toca','end')+lab(250+G.xs(1),40+G.top-24,150,80,'○ toca-se solta','end');
  g+=lab(250+G.xs(4)+14,40+G.yf(1),480,140,'bola = onde carregar;','start')+t(488,165,'o número é o dedo (aqui o 1)',`font-size="17" fill="${INK}" font-family="EB Garamond,serif"`);
  g+=lab(250+G.xs(2),40+G.top+4*G.fh+24,250+G.xs(2)-40,420,'a nota que cada corda dá','end');
  return figure(`<svg viewBox="0 0 760 440" role="img" aria-label="Como ler um diagrama de acorde">${g}</svg>`,{cap:b.cap||'Diagrama do Lá menor (Am): imagina a guitarra de pé, à tua frente, com as cordas na vertical.'})};

/* --- acordes (cartões grandes) --- */
F.acordes=b=>`<div class="cf-chords">${b.chords.map(([n,,how])=>chordCard(n,how||'')).join('')}</div>`;

/* --- maior vs menor --- */
F['maior-menor']=b=>{const pair=(a,bb,i,na,nb)=>`<div class="cf-pair">${chordCard(bb,`menor — ${nb}`,{hl:i})}<span class="cf-vs">→</span>${chordCard(a,`maior — ${na}`,{hl:i})}</div>`;
  return `<figure class="cf"><div class="cf-pairs">${pair('E','Em',3,'3.ª corda na casa 1: Sol#','3.ª corda solta: Sol')}${pair('A','Am',4,'2.ª corda na casa 2: Dó#','2.ª corda na casa 1: Dó')}</div>
    <figcaption><span>Só muda <b>uma nota</b> (a vermelho): a terceira do acorde sobe meio-tom e o acorde passa de triste a alegre. Carrega para comparar.</span></figcaption></figure>`};

/* --- troca de acordes (animada: os dedos mudam de sítio) --- */
F.troca=b=>{const A=CH[b.a],B=CH[b.b],G=chordGeo();
  let g=chordBase(false)+`<g class="cf-marks">${chordMarks(A.f,false)}</g>`;const P0={};A.d.forEach((d,i)=>{if(d)P0[d]=[G.xs(i),G.yf(A.f[i])]});
  for(let k=1;k<=4;k++)g+=`<g class="cf-f cf-f${k}" style="transform:translate(${P0[k]?P0[k][0]:108}px,${P0[k]?P0[k][1]:150}px);opacity:${P0[k]?1:0}">${`<circle r="19" fill="none" stroke="${TEAL}" stroke-width="3" class="cf-anchor" style="opacity:0"/>`}<circle r="14" fill="${INK}" stroke="#f3ead8" stroke-width="2"/><text y="5" text-anchor="middle" font-size="15" font-weight="700" fill="#fff" font-family="EB Garamond,serif">${k}</text></g>`;
  const names=`<text class="cf-tname" x="108" y="-4" text-anchor="middle" font-size="26" font-family="Cormorant Garamond,serif" font-weight="700" fill="${INK}">${b.a}</text>`;
  const legend=`<div class="cf-seq"><span class="a">${b.a}</span><i>⇄</i><span class="b">${b.b}</span></div>`;
  return figure(`<div class="cf-troca"><svg viewBox="0 -34 216 300" role="img" aria-label="Troca ${b.a} para ${b.b}">${names}${g}</svg>${legend}</div>`,
    {cap:b.cap||`Os dedos a passar de ${b.a} para ${b.b}. ${b.anchor?'O círculo verde marca o dedo que <b>não sai do sítio</b> (âncora).':''}`,anim:'troca',p:{a:b.a,b:b.b,anchor:!!b.anchor},play:true,label:'ouvir a troca'})};
ANIM.troca=(el,sound,p,done)=>{const G=chordGeo(),svg=el.querySelector('svg'),marks=svg.querySelector('.cf-marks'),nm=svg.querySelector('.cf-tname'),seq=el.querySelectorAll('.cf-seq span');
  const pos=c=>{const o={};c.d.forEach((d,i)=>{if(d)o[d]=[G.xs(i),G.yf(c.f[i])]});return o};
  const PA=pos(CH[p.a]),PB=pos(CH[p.b]);
  const show=(name,P,O)=>{nm.textContent=name;marks.innerHTML=chordMarks(CH[name].f,false);seq.forEach(s=>s.classList.toggle('on',s.textContent===name));
    for(let k=1;k<=4;k++){const f=svg.querySelector('.cf-f'+k),q=P[k];
      if(q){f.style.transform=`translate(${q[0]}px,${q[1]}px)`;f.style.opacity=1}else{f.style.opacity=0}
      const same=O&&O[k]&&q&&O[k][0]===q[0]&&O[k][1]===q[1];f.querySelector('.cf-anchor').style.opacity=p.anchor&&same?1:0}
    if(sound)strumF(CH[name].f)};
  return steps(2,1700,i=>i?show(p.b,PB,PA):show(p.a,PA,PB),{reps:sound?3:1,loop:!sound,done})};

/* --- progressão (diagramas que acendem por ordem) --- */
const FOLK='d-du-udu';
F.prog=b=>{const names=b.prog.map(x=>x[0]);
  return figure(`<div class="cf-prog">${names.map((n,i)=>`<div class="cf-pc" data-i="${i}"><b>${n}</b>${CH[n]?chordSVG(n,{notes:false}):''}</div>`).join('<span class="cf-arr">→</span>')}</div>`,
    {cap:b.cap||'',anim:'prog',p:{names,beat:b.beat||2.4,pat:!!b.pattern},play:true,label:b.label||'ouvir'})};
ANIM.prog=(el,sound,p,done)=>{const cs=el.querySelectorAll('.cf-pc'),ms=(sound?p.beat:1.2)*1000;
  return steps(p.names.length,ms,i=>{cs.forEach((c,j)=>c.classList.toggle('on',j===i));const c=CH[p.names[i]];
    if(sound&&c){if(p.pat){const st=p.beat/8;[...FOLK].forEach((d,k)=>{if(d!=='-')setTimeout(()=>strumF(c.f,d==='u'),k*st*1000)})}else strumF(c.f)}},{reps:sound?2:1,loop:!sound,done})};

/* --- padrão de ritmo (animado: a palheta passa nas cordas) --- */
F.ritmo=b=>{const pat=b.strum.map(a=>a==='↓'?'d':a==='↑'?'u':'-');let g='';
  for(let s=6;s>=1;s--){const y=40+(6-s)*20;g+=`<rect class="cf-st" x="60" y="${y-strW(s)/2}" width="380" height="${strW(s)}" fill="${strC(s)}"/>`}
  g+=`<g class="cf-pk2" style="transform:translate(250px,20px)"><path d="M0 -18 C 13 -18 16 -10 13 -2 C 9 6 4 13 0 17 C -4 13 -9 6 -13 -2 C -16 -10 -13 -18 0 -18Z" fill="url(#cfPick)" stroke="#5a2d0b" stroke-width="1.5"/></g>`;
  g+=`<g class="cf-cnt">${b.strum.map((a,i)=>`<g transform="translate(${80+i*50} 200)"><rect x="-21" y="-26" width="42" height="52" rx="4" fill="${a?'#f7efdc':'none'}" stroke="${a?LINE:'#d8cbb0'}" stroke-dasharray="${a?'':'4 3'}"/>${t(0,-2,a||'·',`font-size="22" text-anchor="middle" font-family="EB Garamond,serif" fill="${a?INK:'#b3a58a'}"`)}${t(0,19,b.count[i],`font-size="14" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif"`)}</g>`).join('')}</g>`;
  g+=`<text class="cf-miss" x="470" y="100" font-size="15" fill="${DIM}" font-family="EB Garamond,serif" font-style="italic" opacity="0">a mão passa</text><text class="cf-miss2" x="470" y="118" font-size="15" fill="${DIM}" font-family="EB Garamond,serif" font-style="italic" opacity="0">sem tocar</text>`;
  return figure(`<svg viewBox="0 0 560 240" role="img" aria-label="Padrão de ritmo">${g}</svg>`,{cap:b.label||'',anim:'ritmo',p:{pat},play:true,label:'ouvir o padrão em Em'})};
ANIM.ritmo=(el,sound,p,done)=>{const pk=el.querySelector('.cf-pk2'),cells=el.querySelectorAll('.cf-cnt>g'),sts=el.querySelectorAll('.cf-st'),m1=el.querySelector('.cf-miss'),m2=el.querySelector('.cf-miss2'),dt=60000/80/2;
  pk.style.transition=`transform ${dt*.9}ms ease-in-out, opacity .15s`;
  return steps(8,dt,i=>{const down=i%2===0,hitIt=p.pat[i]!=='-';
    pk.style.transform=`translate(${hitIt?250:300}px,${down?160:20}px)`;pk.style.opacity=hitIt?1:.45;m1.setAttribute('opacity',hitIt?0:1);m2.setAttribute('opacity',hitIt?0:1);
    cells.forEach((c,j)=>c.classList.toggle('on',j===i));
    if(hitIt){sts.forEach(s=>{s.classList.remove('vib');void s.getBBox();s.classList.add('vib')});if(sound)strumF(CH.Em.f,!down)}},{reps:sound?4:1,loop:!sound,done})};

/* --- tablatura + braço (animados juntos) --- */
function parseTab(txt){const lines=txt.split('\n'),rows={};let cap=[],head=[];
  lines.forEach(l=>{const m=l.match(/^([eBGDAE])\|(.*)$/);if(m){const s={e:1,B:2,G:3,D:4,A:5,E:6}[m[1]];rows[s]=m[2]}else if(l.trim())(Object.keys(rows).length?cap:head).push(l.trim())});
  const ev=[];for(const s in rows){const r=rows[s];for(let i=0;i<r.length;i++){if(/\d/.test(r[i])&&!/\d/.test(r[i-1]||'')){const n=r.slice(i).match(/^\d+/)[0];ev.push({c:i,s:+s,f:+n})}}}
  ev.sort((a,b)=>a.c-b.c||b.s-a.s);return{ev,head:head.join(' '),cap:cap.join(' ')}}
F.tab=b=>{const {ev,head,cap}=parseTab(b.tab);if(!ev.length)return `<div class="cz-tab"><pre>${esc(b.tab)}</pre></div>`;
  const fr=ev.map(e=>e.f).filter(f=>f>0),lo=fr.length?Math.min(...fr):1,hi=fr.length?Math.max(...fr):4;
  const from=Math.max(1,Math.min(lo,hi-3)),to=Math.max(from+3,hi),pos=b.pos||(from<=1?1:lo);
  const finger=f=>f===0?'':Math.min(4,Math.max(1,f-pos+1));
  // tablatura desenhada (os números acendem)
  const cw=34,tw=60+ev.length*cw+20,yS=s=>24+(s-1)*22;let tg='';
  for(let s=1;s<=6;s++){tg+=`<line x1="40" x2="${tw-10}" y1="${yS(s)}" y2="${yS(s)}" stroke="#9c8c70" stroke-width="1.2"/>`+t(24,yS(s)+5,SLET[s],`font-size="15" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif" font-weight="600"`)}
  tg+=`<line x1="40" x2="40" y1="${yS(1)}" y2="${yS(6)}" stroke="#9c8c70" stroke-width="2"/>`;
  ev.forEach((e,i)=>{const x=60+i*cw+cw/2;tg+=`<g class="cf-tn" data-i="${i}"><rect x="${x-12}" y="${yS(e.s)-11}" width="24" height="22" rx="4" fill="${PAPER}"/>${t(x,yS(e.s)+6,e.f,`font-size="17" text-anchor="middle" font-family="EB Garamond,serif" font-weight="700" fill="${INK}"`)}</g>`});
  const B=board({from,to,fw:to-from>5?62:78});let bg=B.g;
  bg+=`<g class="cf-dots"></g>`;
  const p={ev:ev.map(e=>({...e,x:B.pos(e.s,e.f)[0],y:B.pos(e.s,e.f)[1],d:finger(e.f)})),gap:(b.gap||.4)*1000};
  return figure(`${head?`<p class="cf-head">${esc(head)}</p>`:''}<div class="cf-scroll"><svg class="cf-tabsvg" viewBox="0 0 ${tw} 150" style="min-width:${Math.min(tw,900)}px" role="img" aria-label="Tablatura">${tg}</svg></div>
    <div class="cf-scroll"><svg viewBox="0 0 ${B.W} ${B.H}" role="img" aria-label="Braço da guitarra">${bg}</svg></div>`,
    {cap:cap?esc(cap):'Cada número acende na tablatura e no braço ao mesmo tempo; o número dentro da bola é o dedo.',anim:'tab',p,play:true,label:'ouvir e ver',cls:'cf-tabfig'})};
ANIM.tab=(el,sound,p,done)=>{const ns=el.querySelectorAll('.cf-tn'),dg=el.querySelector('.cf-dots'),sc=el.querySelector('.cf-scroll');
  return steps(p.ev.length,sound?p.gap:Math.max(260,p.gap*.8),i=>{const e=p.ev[i];ns.forEach((n,j)=>n.classList.toggle('on',j===i));
    dg.innerHTML=(e.f===0?`<g transform="translate(${e.x} ${e.y})"><circle r="11" fill="none" stroke="${ROSE}" stroke-width="3"/></g>`:dot(e.x,e.y,e.d,ROSE,14,'cf-pop'));
    const n=ns[i];if(n&&sc&&sc.scrollWidth>sc.clientWidth){const x=n.getBBox().x*(sc.scrollWidth/n.ownerSVGElement.viewBox.baseVal.width);if(x<sc.scrollLeft||x>sc.scrollLeft+sc.clientWidth-60)sc.scrollLeft=x-40}
    if(sound)K.play([midiOf(e.s,e.f)])},{reps:1,loop:!sound,done})};

/* --- pentatónica: a caixa com os nomes das notas --- */
F.penta=b=>{const B=board({from:4,to:9,fw:76});let g=B.g;
  const notes=[[6,5],[6,8],[5,5],[5,7],[4,5],[4,7],[3,5],[3,7],[2,5],[2,8],[1,5],[1,8]];
  g+=`<rect x="${B.x0+(5-4)*B.fw+4}" y="${B.top-20}" width="${B.fw*4-8}" height="${5*B.gap+40}" rx="10" fill="none" stroke="${GOLD}" stroke-width="2.5" stroke-dasharray="7 5"/>`;
  notes.forEach(([s,f])=>{const [x,y]=B.pos(s,f),m=midiOf(s,f),nm=LET[m%12],root=nm==='A';g+=`<g class="cf-pn">${dot(x,y,nm,root?ROSE:INK,15)}</g>`});
  g+=t(B.x0+B.fw*3,B.top-28,'forma 1 · casas 5 a 8',`font-size="15" text-anchor="middle" fill="${GOLD}" font-family="EB Garamond,serif" font-weight="600"`);
  return figure(`<svg viewBox="0 -14 ${B.W} ${B.H+14}" role="img" aria-label="Pentatónica de Lá menor">${g}</svg>`,
    {cap:b.cap||'A vermelho, a tónica (Lá, A). Dedo 1 na casa 5, dedo 3 na casa 7, dedo 4 na casa 8.',anim:'penta',p:{notes},play:true,label:'ouvir a subir'})};
ANIM.penta=(el,sound,p,done)=>{const ds=el.querySelectorAll('.cf-pn');
  return steps(ds.length,sound?380:300,i=>{ds.forEach((d,j)=>d.classList.toggle('on',j===i));const [s,f]=p.notes[i];if(sound)K.play([midiOf(s,f)])},{reps:1,loop:!sound,done})};

/* --- graus da tonalidade (Sol maior) --- */
F.graus=b=>{const cs=[['G','I'],['Am','ii'],['Bm','iii'],['C','IV'],['D','V'],['Em','vi'],['F#°','vii°']],use={G:1,D:2,Em:3,C:4};
  return figure(`<div class="cf-graus">${cs.map(([c,r])=>`<div class="cf-g ${use[c]?'use':''}" data-c="${c}"><i>${r}</i><b>${c}</b>${use[c]?`<small>${use[c]}.º</small>`:''}</div>`).join('')}</div>`,
    {cap:b.cap||'Os 7 acordes de Sol maior. A dourado, os quatro da progressão I – V – vi – IV, pela ordem em que se tocam.',anim:'graus',p:{seq:['G','D','Em','C']},play:true,label:'ouvir I – V – vi – IV'})};
ANIM.graus=(el,sound,p,done)=>steps(4,sound?1500:1100,i=>{el.querySelectorAll('.cf-g').forEach(g=>g.classList.toggle('on',g.dataset.c===p.seq[i]));if(sound)strumF(CH[p.seq[i]].f)},{reps:sound?2:1,loop:!sound,done});

/* --- estrutura da canção --- */
F.estrutura=b=>{const parts=b.parts||[['Introdução',4,'só ↓'],['Verso',8,'padrão de batida'],['Refrão',8,'mais intensidade'],['Final',1,'G a soar']];
  const tot=parts.reduce((a,p)=>a+p[1],0);
  return figure(`<div class="cf-struct">${parts.map(([n,c,s],i)=>`<div style="flex:${Math.max(c,2.2)}" class="s${i}"><b>${n}</b><span>${c} ${c===1?'compasso':'compassos'}</span><small>${s}</small></div>`).join('')}</div>`,{cap:b.cap||`Ao todo ${tot} compassos. Cada compasso = uma vez um acorde da progressão.`})};

/* --- blues de 12 compassos (cursor animado) --- */
F.blues=b=>{const grid=b.grid.flat();
  return figure(`<div class="cf-blues">${grid.map((c,i)=>`<div class="cf-bar" data-i="${i}"><small>${i+1}</small><b>${c}</b>${[0,1,2,3].map(()=>'<i></i>').join('')}</div>`).join('')}</div>`,
    {cap:b.cap||'Cada caixa é um compasso de 4 tempos. Segue o cursor: I7 (A7), IV7 (D7) e V7 (E7).',anim:'blues',p:{grid},play:true,label:'ouvir a forma'})};
ANIM.blues=(el,sound,p,done)=>{const bars=el.querySelectorAll('.cf-bar'),bt=sound?560:220;
  return steps(48,i=>i%4===0?bt*1.0:bt,i=>{const bar=Math.floor(i/4),beat=i%4;bars.forEach((b,j)=>{b.classList.toggle('on',j===bar);b.querySelectorAll('i').forEach((x,k)=>x.classList.toggle('on',j===bar&&k<=beat))});
    const c=CH[p.grid[bar]];if(sound&&c){strumF(c.f,false,beat?0.7:1);setTimeout(()=>strumF(c.f,true,.5),bt*.66)}},{reps:1,loop:!sound,done})};

/* --- normal vs shuffle --- */
F.shuffle=b=>{const row=(y,label,xs,cls)=>`<g class="${cls}">${t(20,y+6,label,`font-size="17" fill="${INK}" font-family="EB Garamond,serif" font-weight="600"`)}<line x1="150" x2="690" y1="${y}" y2="${y}" stroke="${LINE}" stroke-width="2"/>`
   +[0,1,2,3].map(k=>`<line x1="${150+k*135}" x2="${150+k*135}" y1="${y-16}" y2="${y+16}" stroke="${LINE}"/>`+t(150+k*135,y+38,k+1,`font-size="14" text-anchor="middle" fill="${DIM}" font-family="EB Garamond,serif"`)).join('')
   +xs.map((x,i)=>`<g class="cf-sn" transform="translate(${150+x*135} ${y})"><circle r="${i%2?9:13}" fill="${i%2?GOLD:INK}"/></g>`).join('')+'</g>';
  const st=[0,.5,1,1.5,2,2.5,3,3.5],sw=[0,2/3,1,1+2/3,2,2+2/3,3,3+2/3];
  return figure(`<svg viewBox="0 0 720 230" role="img" aria-label="Ritmo normal e shuffle">${row(60,'normal',st,'r1')}${row(160,'shuffle',sw,'r2')}<line class="cf-head2" x1="150" x2="150" y1="30" y2="190" stroke="${ROSE}" stroke-width="3"/></svg>`,
    {cap:b.cap||'Em cima: cada tempo dividido ao meio (1 e 2 e). Em baixo, o shuffle: a primeira parte é mais longa — taa-da taa-da.',anim:'shuffle',p:{st,sw},play:true,label:'ouvir os dois'})};
ANIM.shuffle=(el,sound,p,done)=>{const hd=el.querySelector('.cf-head2'),r1=el.querySelector('.r1'),r2=el.querySelector('.r2'),beat=sound?560:600;let alive=true,tm=[];
  const play=(xs,row,t0)=>{xs.forEach((x,i)=>tm.push(setTimeout(()=>{if(!alive)return;row.querySelectorAll('.cf-sn')[i].classList.add('on');setTimeout(()=>row.querySelectorAll('.cf-sn')[i].classList.remove('on'),180);if(sound)K.play([i%2?57:45],{vol:i%2?.6:1})},t0+x*beat)))};
  const cycle=()=>{if(!alive)return;r1.classList.add('act');r2.classList.remove('act');hd.style.transition='none';hd.setAttribute('transform','translate(0 0)');
    requestAnimationFrame(()=>{hd.style.transition=`transform ${beat*4}ms linear`;hd.setAttribute('transform','translate(540 0)')});
    play(p.st,r1,0);tm.push(setTimeout(()=>{if(!alive)return;r1.classList.remove('act');r2.classList.add('act');hd.style.transition='none';hd.setAttribute('transform','translate(0 0)');
      requestAnimationFrame(()=>{hd.style.transition=`transform ${beat*4}ms linear`;hd.setAttribute('transform','translate(540 0)')});play(p.sw,r2,0)},beat*4+300));
    tm.push(setTimeout(()=>{if(sound){alive=false;done()}else cycle()},beat*8+700))};
  cycle();return()=>{alive=false;tm.forEach(clearTimeout)}};

/* ---------- capas das aulas ---------- */
const COV={
 'primeiros-passos':()=>`<g transform="translate(18 8) scale(.42)">${guitar(false)}</g>`,
 'postura':()=>`<g transform="translate(205 85)"><path d="M0 -58 C 40 -58 52 -34 40 -6 C 30 18 12 44 0 56 C -12 44 -30 18 -40 -6 C -52 -34 -40 -58 0 -58Z" fill="url(#cfPick)" stroke="#5a2d0b" stroke-width="2"/></g>${t(90,110,'↓',`font-size="64" fill="#f3ead8" text-anchor="middle" font-family="EB Garamond,serif"`)}${t(320,110,'↑',`font-size="64" fill="#f3ead8" text-anchor="middle" font-family="EB Garamond,serif"`)}`,
 'mao-esquerda':()=>{const B=board({from:1,to:4,fw:70,x0:40,top:28,gap:20,names:false,nums:false});let g=B.g;[[6,1],[5,2],[4,3],[3,4]].forEach(([s,f],i)=>{const [x,y]=B.pos(s,f);g+=dot(x,y,f,ROSE,10)});return `<g transform="translate(40 18)">${g}</g>`},
 'primeiros-acordes':()=>`<g transform="translate(60 6) scale(.55)">${chordSVG('Em',{notes:false})}</g><g transform="translate(215 6) scale(.55)">${chordSVG('Am',{notes:false})}</g>`,
 'acordes-maiores':()=>['D','A','E'].map((c,i)=>`<g transform="translate(${30+i*120} 10) scale(.5)">${chordSVG(c,{notes:false})}</g>`).join(''),
 'ritmo':()=>['↓','·','↓','↑','·','↑','↓','↑'].map((a,i)=>`<g transform="translate(${50+i*42} 90)"><rect x="-17" y="-30" width="34" height="52" rx="4" fill="${a==='·'?'none':'#f3ead8'}" stroke="#f3ead8" stroke-opacity=".6"/>${t(0,4,a,`font-size="24" text-anchor="middle" fill="${a==='·'?'#f3ead8':INK}" font-family="EB Garamond,serif"`)}</g>`).join(''),
 'sol-e-do':()=>`<g transform="translate(60 6) scale(.55)">${chordSVG('G',{notes:false})}</g><g transform="translate(215 6) scale(.55)">${chordSVG('C',{notes:false})}</g>`,
 'primeira-cancao':()=>['I','V','vi','IV'].map((r,i)=>`<g transform="translate(${70+i*90} 92)"><circle r="34" fill="#f3ead8"/>${t(0,10,r,`font-size="30" text-anchor="middle" fill="${INK}" font-family="Cormorant Garamond,serif" font-weight="700" font-style="italic"`)}</g>`).join(''),
 'pentatonica':()=>{const B=board({from:4,to:8,fw:62,x0:40,top:28,gap:20,names:false,nums:false});let g=B.g;[[6,5],[6,8],[5,5],[5,7],[4,5],[4,7],[3,5],[3,7],[2,5],[2,8],[1,5],[1,8]].forEach(([s,f])=>{const[x,y]=B.pos(s,f);g+=dot(x,y,'',LET[midiOf(s,f)%12]==='A'?ROSE:'#f3ead8',8)});return `<g transform="translate(40 18)">${g}</g>`},
 'blues':()=>{let g='';['A7','A7','A7','A7','D7','D7','A7','A7','E7','D7','A7','E7'].forEach((c,i)=>{const x=40+(i%4)*84,y=22+Math.floor(i/4)*46;g+=`<rect x="${x}" y="${y}" width="78" height="40" rx="3" fill="#f3ead8" opacity="${c==='A7'?1:.75}"/>`+t(x+39,y+27,c,`font-size="19" text-anchor="middle" fill="${INK}" font-family="EB Garamond,serif" font-weight="700"`)});return g}};
function cover(id,big){const f=COV[id];if(!f)return '';return `<svg class="cf-cover" viewBox="0 0 420 180" preserveAspectRatio="xMidYMid meet" role="img" aria-hidden="true"><rect width="420" height="180" fill="url(#cfBoard)"/>${f()}</svg>`}

/* ---------- estilo ---------- */
const CSS=`
.cf{margin:20px 0 30px;padding:18px;background:linear-gradient(170deg,#f8f1e1,#efe4cc);border:1px solid var(--line);box-shadow:0 6px 18px rgba(60,40,15,.08)}
.cf .cf-svg,.cf .cf-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
.cf svg{display:block;width:100%;height:auto}
.cf figcaption{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:12px;color:var(--dim);font-size:16px;line-height:1.5;font-style:italic}
.cf figcaption .pl{font-style:normal;flex:none}.cf .pl svg,.cf-play svg{width:15px!important;height:15px!important;display:inline-block!important}
.cf .cf-head{font:600 15px var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--gold);margin:0 0 8px}
.cf.cf-on{border-color:var(--gold);box-shadow:0 0 0 3px rgba(139,106,47,.18),0 6px 18px rgba(60,40,15,.08)}
.cf .vib{animation:cfvib .09s linear 10}
@keyframes cfvib{0%{transform:translateY(0)}25%{transform:translateY(-1.6px)}75%{transform:translateY(1.6px)}100%{transform:translateY(0)}}
.cf-pk,.cf-pk2{transition:transform .32s ease-in-out}
.cf-cnt>g{transition:opacity .2s}.cf-cnt>g.on rect{fill:var(--gold);stroke:var(--gold)}.cf-cnt>g.on text{fill:#fff}
.cf-beats>g circle{transition:fill .1s}.cf-beats>g.on circle{fill:var(--gold)}.cf-beats>g.on text{fill:#fff}
.cf-tuner .cf-needle{transform-origin:230px 230px;animation:cfneedle 4.5s ease-in-out infinite}
.cf-tuner .cf-peg{animation:cfpeg 4.5s ease-in-out infinite}
.cf-tuner .cf-note{animation:cfnote 4.5s infinite}.cf-tuner .cf-ok{animation:cfok 4.5s infinite}
@keyframes cfneedle{0%,10%{transform:rotate(-38deg)}30%{transform:rotate(-22deg)}45%{transform:rotate(-9deg)}58%{transform:rotate(3deg)}64%,92%{transform:rotate(0)}100%{transform:rotate(-38deg)}}
@keyframes cfpeg{0%,10%{transform:scaleX(1)}20%{transform:scaleX(.15)}30%{transform:scaleX(1)}40%{transform:scaleX(.15)}50%{transform:scaleX(1)}60%,100%{transform:scaleX(1)}}
@keyframes cfnote{0%,60%{fill:#e0a85a}64%,92%{fill:#6fd38f}100%{fill:#e0a85a}}
@keyframes cfok{0%,62%{opacity:0}66%,92%{opacity:1}100%{opacity:0}}
.cf-pulse{animation:cfpulse 1.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes cfpulse{50%{opacity:.25;transform:scale(1.18)}}
.cf-chords{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px;margin:16px 0 26px}
.cf-chord{display:flex;flex-direction:column;align-items:center;background:linear-gradient(180deg,#f8f1e1,#efe4cc);border:1px solid var(--line);padding:14px 12px 12px;cursor:pointer;font:inherit;color:inherit;transition:border-color .2s,transform .2s,box-shadow .2s}
.cf-chord:hover,.cf-chord.hit{border-color:var(--gold);transform:translateY(-2px);box-shadow:0 8px 18px rgba(60,40,15,.15)}
.cf-chord>b{font-family:var(--disp);font-size:34px;font-weight:600;line-height:1}
.cf-chord svg{width:100%;max-width:220px;height:auto}
.cf-chord small{display:block;font-size:14px;line-height:1.45;color:var(--dim);margin-top:4px;text-align:center}
.cf-hint{display:flex;align-items:center;gap:6px;margin-top:8px;font:600 11px var(--sans);letter-spacing:.16em;text-transform:uppercase;color:var(--gold)}.cf-hint svg{width:13px!important}
.cf-pairs{display:grid;grid-template-columns:1fr 1fr;gap:24px}
.cf-pair{display:flex;align-items:center;gap:8px}.cf-pair .cf-chord{flex:1;min-width:0}.cf-vs{font-size:30px;color:var(--gold)}
.cf-troca{display:flex;flex-direction:column;align-items:center}.cf-troca svg{max-width:250px}
.cf-f{transition:transform .7s cubic-bezier(.5,0,.3,1),opacity .4s}.cf-anchor{transition:opacity .3s}
.cf-seq{display:flex;gap:14px;align-items:center;font-family:var(--disp);font-size:26px;margin-top:4px}.cf-seq span{padding:0 14px;border:1px solid var(--line);color:var(--dim)}.cf-seq span.on{background:var(--ink);color:#f3ead8;border-color:var(--ink)}.cf-seq i{color:var(--gold);font-style:normal}
.cf-prog{display:flex;align-items:center;gap:6px;overflow-x:auto;padding-bottom:4px}
.cf-pc{flex:1;min-width:120px;text-align:center;border:1px solid var(--line);background:#f8f1e1;padding:8px 4px 2px;transition:transform .25s,border-color .25s,box-shadow .25s}
.cf-pc b{font-family:var(--disp);font-size:26px;font-weight:600}.cf-pc svg{max-width:150px;margin:0 auto}
.cf-pc.on{border-color:var(--gold);transform:translateY(-4px);box-shadow:0 10px 20px rgba(60,40,15,.18);background:#fff8e8}
.cf-arr{color:var(--gold);font-size:22px;flex:none}
.cf-tn rect{transition:fill .15s}.cf-tn.on rect{fill:${ROSE}}.cf-tn.on text{fill:#fff}
.cf-pop{animation:cfpop .25s ease-out;transform-box:fill-box;transform-origin:center}@keyframes cfpop{from{transform:scale(.4)}}
.cf-pn{transition:opacity .2s}.cf-pn.on circle{fill:var(--gold)}
.cf-graus{display:grid;grid-template-columns:repeat(7,1fr);gap:8px}
.cf-g{border:1px solid var(--line);background:#f8f1e1;text-align:center;padding:10px 4px 8px;opacity:.55;transition:transform .25s,background .25s,opacity .25s}
.cf-g.use{opacity:1;border-color:var(--gold)}.cf-g i{display:block;font-family:var(--disp);font-size:22px;font-weight:700;color:var(--gold)}.cf-g b{display:block;font-family:var(--disp);font-size:26px;font-weight:600}
.cf-g small{display:block;font:600 11px var(--sans);letter-spacing:.12em;color:var(--dim)}
.cf-g.on{background:var(--ink);transform:translateY(-4px)}.cf-g.on i,.cf-g.on b,.cf-g.on small{color:#f3ead8}
.cf-struct{display:flex;gap:4px}.cf-struct>div{padding:14px 12px;color:#f3ead8;min-width:0}.cf-struct b{display:block;font-family:var(--disp);font-size:22px;font-style:italic;font-weight:600}
.cf-struct span{display:block;font:600 12px var(--sans);letter-spacing:.1em;text-transform:uppercase;opacity:.85}.cf-struct small{display:block;font-size:14px;opacity:.85}
.cf-struct .s0{background:#8b6a2f}.cf-struct .s1{background:#3e5a49}.cf-struct .s2{background:#7a2e27}.cf-struct .s3{background:#2b2119}
.cf-blues{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;max-width:640px}
.cf-bar{position:relative;border:1px solid var(--line);background:#f8f1e1;padding:8px 10px 10px;transition:background .2s}
.cf-bar small{position:absolute;top:4px;left:8px;font:600 11px var(--sans);color:var(--dim)}.cf-bar b{display:block;text-align:center;font-family:var(--disp);font-size:28px;font-weight:600;margin:6px 0 6px}
.cf-bar i{display:inline-block;width:calc(25% - 4px);height:5px;margin:0 2px;background:#e2d5b8}.cf-bar i.on{background:var(--gold)}
.cf-bar.on{background:#fff8e8;border-color:var(--gold);box-shadow:0 0 0 2px rgba(139,106,47,.25)}
.cf .r1,.cf .r2{opacity:.45;transition:opacity .3s}.cf .r1.act,.cf .r2.act{opacity:1}.cf-sn circle{transition:transform .15s}.cf-sn.on circle{fill:${ROSE}}
.cf-cover{display:block;width:100%;height:100%}
@media(max-width:700px){.cf{padding:12px;margin:16px -4px 24px}.cf-pairs{grid-template-columns:1fr}.cf-graus{grid-template-columns:repeat(4,1fr)}.cf-struct{flex-direction:column}.cf-struct>div{flex:none!important}.cf-chords{grid-template-columns:1fr 1fr}}
@media(prefers-reduced-motion:reduce){.cf-tuner .cf-needle,.cf-tuner .cf-peg,.cf-pulse{animation:none}}`;
let styled=false;function style(){if(!styled){const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);styled=true}
  if(!document.getElementById('cfDefs')){const d=document.createElement('div');d.id='cfDefs';d.innerHTML=DEFS;document.body.appendChild(d)}}

window.CFIG={F,mount(root){style();mount(root)},stop:stopAll,cover,guitar:F.guitarraV,chordCard,CH,style};
})();
