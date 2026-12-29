/* ===== Figuras do curso de guitarra =====
   Ilustrações vetoriais (SVG): nítidas em qualquer ecrã, desenhadas para explicar cada conceito.
   As animadas repetem-se sozinhas quando aparecem no ecrã (como um GIF, sem som); o botão ▶ repete com som.
   Carregado antes do curso.js; usa o som do teoria.js (window.guitarKit). */
(function(){
const K=window.guitarKit;
const INK='#14222b',GOLD='#2450b5',ROSE='#b3203f',TEAL='#147a52',PAPER='#f7faf9',DIM='#51616a',LINE='#c6d0ce';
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
 E7:{f:[0,2,0,1,0,0],d:[X,2,X,1,X,X]},
 // power chords (p = primeira casa do diagrama) e acordes com pestana (b = [casa, corda inicial, corda final], índices 0–5)
 E5:{f:[0,2,2,X,X,X],d:[X,1,2,X,X,X]}, A5:{f:[X,0,2,2,X,X],d:[X,X,1,2,X,X]},
 G5:{f:[3,5,5,X,X,X],d:[1,3,4,X,X,X],p:3}, C5:{f:[X,3,5,5,X,X],d:[X,1,3,4,X,X],p:3}, D5:{f:[X,5,7,7,X,X],d:[X,1,3,4,X,X],p:5},
 F:{f:[1,3,3,2,1,1],d:[1,3,4,2,1,1],b:[1,0,5]}, Bm:{f:[X,2,4,4,3,2],d:[X,1,3,4,2,1],b:[2,1,5]},
 'G·3':{n:'G',f:[3,5,5,4,3,3],d:[1,3,4,2,1,1],b:[3,0,5],p:3}, 'C·3':{n:'C',f:[X,3,5,5,5,3],d:[X,1,2,3,4,1],b:[3,1,5],p:3},
 Fm:{f:[1,3,3,1,1,1],d:[1,3,4,1,1,1],b:[1,0,5]}, Cadd9:{f:[X,3,2,0,3,3],d:[X,2,1,X,3,4]},
 // tríades diminuta/aumentada, suspensos e acordes de sétima
 Bdim:{n:'B°',f:[X,2,3,4,3,X],d:[X,1,2,4,3,X]}, Caug:{n:'C+',f:[X,3,2,1,1,0],d:[X,4,3,2,1,X]},
 Dsus2:{f:[X,X,0,2,3,0],d:[X,X,X,1,3,X]}, Dsus4:{f:[X,X,0,2,3,3],d:[X,X,X,1,2,3]},
 G7:{f:[3,2,0,0,0,1],d:[3,2,X,X,X,1]}, C7:{f:[X,3,2,3,1,0],d:[X,3,2,4,1,X]}, B7:{f:[X,2,1,2,0,2],d:[X,2,1,3,X,4]},
 Cmaj7:{f:[X,3,2,0,0,0],d:[X,3,2,X,X,X]}, Fmaj7:{f:[X,X,3,2,1,0],d:[X,X,3,2,1,X]}, Dmaj7:{f:[X,X,0,2,2,2],d:[X,X,X,1,2,3]},
 Am7:{f:[X,0,2,0,1,0],d:[X,X,2,X,1,X]}, Dm7:{f:[X,X,0,2,1,1],d:[X,X,X,2,1,1]}, Em7:{f:[0,2,0,0,0,0],d:[X,2,X,X,X,X]},
 Bm7b5:{n:'Bm7♭5',f:[X,2,3,2,3,X],d:[X,1,3,2,4,X]}, Bdim7:{n:'B°7',f:[X,2,3,1,3,X],d:[X,2,3,1,4,X]}};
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
<linearGradient id="cfPick" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3a712"/><stop offset=".5" stop-color="#a5651d"/><stop offset="1" stop-color="#6e3a10"/></linearGradient>
<marker id="cfArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${GOLD}"/></marker>
<marker id="cfArrI" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${INK}"/></marker>
</defs></svg>`;

/* ---------- braço na horizontal (orientação da tablatura: 1.ª corda em cima) ---------- */
function board({from=1,to=5,x0=96,fw=78,top=30,gap=33,names=true,nums=true}={}){
  const n=to-from+1,W=x0+n*fw+20,yS=s=>top+(s-1)*gap,H=top+5*gap+(nums?46:22);
  let g=`<rect x="${x0}" y="${top-14}" width="${n*fw}" height="${5*gap+28}" rx="3" fill="url(#cfBoard)"/>`;
  for(let f=from;f<=to;f++){const cx=x0+(f-from+.5)*fw,my=top+2.5*gap;  // marcadores
    if([3,5,7,9,15,17].includes(f))g+=`<circle cx="${cx}" cy="${my}" r="7" fill="#e3e9e8" opacity=".85"/>`;
    if(f===12)g+=`<circle cx="${cx}" cy="${my-gap}" r="7" fill="#e3e9e8" opacity=".85"/><circle cx="${cx}" cy="${my+gap}" r="7" fill="#e3e9e8" opacity=".85"/>`}
  for(let k=0;k<=n;k++){const x=x0+k*fw;g+=k===0&&from===1?`<rect x="${x-7}" y="${top-16}" width="9" height="${5*gap+32}" rx="2" fill="#eef2f1" stroke="#b4c1c0"/>`
    :`<rect x="${x-2.5}" y="${top-14}" width="5" height="${5*gap+28}" fill="url(#cfFret)"/>`}
  for(let s=1;s<=6;s++){g+=`<rect x="${x0-24}" y="${yS(s)-strW(s)/2}" width="${n*fw+40}" height="${strW(s)}" fill="${strC(s)}"/>`;
    if(names)g+=t(x0-40,yS(s)+5,`${s}.ª ${SNAME[s]} ${SLET[s]}`,`font-size="13" text-anchor="end" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)}
  if(nums)for(let f=from;f<=to;f++)g+=t(x0+(f-from+.5)*fw,top+5*gap+36,nums==='n'?f:`casa ${f}`,`font-size="13" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`);
  const pos=(s,f)=>[f===0?x0-16:x0+(f-from+.5)*fw,yS(s)];
  return {g,W,H,pos,yS,x0,fw,top,gap}}
// nomes das notas nas duas formas: Dó/C
const PTN=['Dó','Dó♯','Ré','Ré♯','Mi','Fá','Fá♯','Sol','Sol♯','Lá','Lá♯','Si'],L2P={C:'Dó',D:'Ré',E:'Mi',F:'Fá',G:'Sol',A:'Lá',B:'Si'},P2L={};for(const k in L2P)P2L[L2P[k]]=k;
const lt=m=>LET[((m%12)+12)%12].replace('#','♯');
const QPT={'':'maior',m:'menor','7':'com sétima',maj7:'com sétima maior',m7:'menor com sétima','m7♭5':'meio-diminuto',m7b5:'meio-diminuto',mMaj7:'menor com sétima maior','°':'diminuto',dim:'diminuto','°7':'diminuto com sétima','+':'aumentado',aug:'aumentado',sus2:'com 2.ª (sus2)',sus4:'com 4.ª (sus4)',add9:'com 9.ª','5':'só tónica e quinta','6':'com sexta'};
// nome de um acorde em português: Em → Mi menor
function cpt(n){const q=String(n).replace(/·\d$/,'').match(/^([A-G])([#♯♭b]?)([^/]*)(?:\/([A-G])([#♯♭b]?))?$/);if(!q||QPT[q[3]]==null)return '';const sh=c=>c==='#'?'♯':c==='b'?'♭':c;return L2P[q[1]]+sh(q[2])+' '+QPT[q[3]]+(q[4]?`, ${L2P[q[4]]}${sh(q[5])} no baixo`:'')}
// num texto já desenhado, junta a letra em pequeno a cada nota (Dó → Dó C), menos onde já lá está
function dual(root){if(!root)return;const ns=[],w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentNode.closest('svg,pre,script,style,.nl,input,textarea')||n.parentNode.closest('.vv')&&!root.closest('.vv')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});while(w.nextNode())ns.push(w.currentNode);
  const full=ns.map(n=>n.data);ns.forEach((n,i)=>{const T=full[i],re=/(Dó|Ré|Mi|Fá|Sol|Lá|Si)([♯♭#]?)(s?)( sustenido| bemol)?(?![\p{L}♯♭])/gu;let m,at=0,out=null;
    while(m=re.exec(T)){const pre=T.slice(0,m.index)||full[i-1]||'',post=T.slice(re.lastIndex)+' '+(full[i+1]||'');
      if(/[\p{L}]$/u.test(T.slice(0,m.index))||/[A-G][♯♭#]?\S{0,4} \($/.test(pre)||/^( maior| menor)? *(=|\() *[A-G](m(?![a-zà-ÿ])|(?![a-zà-ÿ]))|^, [A-G]\)/.test(post)||m[1]==='Lá'&&/^ (vem|em|est|fora|no )/.test(post)||n.nextSibling&&n.nextSibling.className==='nl'&&re.lastIndex===T.length)continue;
      out=out||document.createDocumentFragment();out.append(T.slice(at,re.lastIndex));at=re.lastIndex;const e=document.createElement('small');e.className='nl';e.textContent=P2L[m[1]]+(m[2]?m[2].replace('#','♯'):m[4]===' sustenido'?'♯':m[4]===' bemol'?'♭':'');out.append(e)}
    if(out){out.append(T.slice(at));n.replaceWith(out)}});
  root.querySelectorAll('.cf-chord>b,.cf-pc>b').forEach(b=>{if(b.nextElementSibling&&b.nextElementSibling.className==='cf-pt')return;const p=cpt(b.textContent);if(p){const e=document.createElement('small');e.className='cf-pt';e.textContent=p;b.after(e)}})}
// bola com o nome de uma nota: os dois nomes, um por cima do outro
const dot=(x,y,txt='',fill=INK,r=12,cls='')=>{const q=r>11&&/^([A-G])([#♯♭]?)$/.exec(txt);if(!q)return dot1(x,y,txt,fill,r,cls);const sh=q[2].replace('#','♯');
  return `<g class="${cls}" transform="translate(${x} ${y})"><circle r="${Math.max(r,15.5)}" fill="${fill}" stroke="#f7faf9" stroke-width="2"/><text y="0" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" font-family="Bricolage Grotesque,serif">${L2P[q[1]]}${sh}</text><text y="11" text-anchor="middle" font-size="11" fill="#fff" font-family="Bricolage Grotesque,serif">${q[1]}${sh}</text></g>`};
const dot1=(x,y,txt='',fill=INK,r=12,cls='')=>`<g class="${cls}" transform="translate(${x} ${y})"><circle r="${r}" fill="${fill}" stroke="#f7faf9" stroke-width="2"/>${txt!==''?`<text y="5" text-anchor="middle" font-size="${r>11?14:12}" font-weight="700" fill="#fff" font-family="Bricolage Grotesque,serif">${txt}</text>`:''}</g>`;
const ring=(x,y,r=10,c=INK)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="2.5"/>`;

/* ---------- diagrama de acorde grande, com o número de cada dedo ---------- */
function chordGeo(){const sx=36,sw=30,top=56,fh=46;return{sx,sw,top,fh,xs:i=>sx+i*sw,yf:f=>top+(f-.5)*fh}}
function chordBase(notes=true){const G=chordGeo();let g='';
  g+=`<rect x="${G.sx-6}" y="${G.top}" width="${G.sw*5+12}" height="${G.fh*4}" fill="#ffffff"/>`;
  g+=`<rect x="${G.sx-3}" y="${G.top-7}" width="${G.sw*5+6}" height="8" rx="2" fill="${INK}"/>`;
  for(let k=1;k<=4;k++)g+=`<line x1="${G.sx}" x2="${G.sx+G.sw*5}" y1="${G.top+k*G.fh}" y2="${G.top+k*G.fh}" stroke="#71828a" stroke-width="2"/>`;
  for(let i=0;i<6;i++)g+=`<line x1="${G.xs(i)}" x2="${G.xs(i)}" y1="${G.top}" y2="${G.top+4*G.fh}" stroke="#51616a" stroke-width="${1+(5-i)*.35}"/>`;
  for(let k=1;k<=4;k++)g+=t(G.sx-20,G.yf(k)+5,k,`font-size="13" fill="${DIM}" text-anchor="middle" font-family="Bricolage Grotesque,serif"`);
  return g}
function chordMarks(f,notes=true){const G=chordGeo();let g='';
  f.forEach((x,i)=>{const cx=G.xs(i);
    if(x==null)g+=t(cx,G.top-18,'×',`font-size="22" text-anchor="middle" fill="${ROSE}" font-family="Bricolage Grotesque,serif"`);
    else if(x===0)g+=ring(cx,G.top-24,7.5,INK);
    if(notes){const A=`font-size="13" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`,m=TUNING[i]+x;g+=t(cx,G.top+4*G.fh+22,x==null?'–':PTN[m%12],A)+(x==null?'':t(cx,G.top+4*G.fh+38,lt(m),A))}});
  return g}
function chordSVG(name,{hl=null,notes=true}={}){const c=CH[name];if(!c)return '';const G=chordGeo(),P=c.p||1,bar=c.b;
  let g=chordBase()+chordMarks(c.f,notes);
  if(P>1){g+=`<rect x="${G.sx-3}" y="${G.top-7}" width="${G.sw*5+6}" height="8" fill="#ffffff"/><line x1="${G.sx}" x2="${G.sx+G.sw*5}" y1="${G.top}" y2="${G.top}" stroke="#71828a" stroke-width="2"/>`;
    for(let k=1;k<=4;k++)g+=`<rect x="${G.sx-30}" y="${G.yf(k)-9}" width="20" height="18" fill="#ffffff"/>`+t(G.sx-20,G.yf(k)+5,P+k-1,`font-size="13" fill="${k===1?GOLD:DIM}" font-weight="${k===1?700:400}" text-anchor="middle" font-family="Bricolage Grotesque,serif"`);
    g+=t(G.sx+G.sw*5+12,G.yf(1)+5,`casa ${P}`,`font-size="13" fill="${GOLD}" font-family="Bricolage Grotesque,serif" font-weight="700"`)}
  if(bar){const y=G.yf(bar[0]-P+1),x1=G.xs(bar[1]),x2=G.xs(bar[2]);g+=`<rect x="${x1-14}" y="${y-14}" width="${x2-x1+28}" height="28" rx="14" fill="${INK}" stroke="#f7faf9" stroke-width="2"/>`+t((x1+x2)/2,y+5,'1 — pestana',`font-size="13" text-anchor="middle" fill="#fff" font-weight="700" font-family="Bricolage Grotesque,serif"`)}
  c.f.forEach((x,i)=>{if(x>0&&!(bar&&x===bar[0]&&i>=bar[1]&&i<=bar[2])){const cx=G.xs(i),cy=G.yf(x-P+1);if(hl!=null&&hl===i)g+=`<circle cx="${cx}" cy="${cy}" r="19" fill="none" stroke="${ROSE}" stroke-width="3" class="cf-pulse"/>`;
    g+=dot(cx,cy,c.d[i]||'',hl===i?ROSE:INK,14)}});
  return `<svg viewBox="0 0 216 290" role="img" aria-label="Acorde ${c.n||name}">${g}</svg>`}
function chordCard(name,how='',opts={}){
  return `<button class="cf-chord" type="button" data-chord="${esc(name)}" aria-label="ouvir ${esc(CH[name]&&CH[name].n||name)}"><b>${esc(CH[name]&&CH[name].n||name)}</b>${chordSVG(name,opts)}${how?`<small>${how}</small>`:''}<span class="cf-hint">${PLAY} ouvir</span></button>`}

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
  g+=`<rect x="822" y="128" width="30" height="124" rx="8" fill="#3b2416"/><rect x="830" y="150" width="4" height="80" fill="#f7faf9"/>`;
  for(let i=0;i<6;i++)g+=`<circle cx="843" cy="${165+i*10}" r="2.6" fill="#e3e9e8"/>`;
  // cabeça e tarraxas
  g+=`<path d="M22 150 L150 160 L150 220 L22 230 Q12 190 22 150Z" fill="url(#cfNeck)" stroke="#2a1a0e" stroke-width="2"/>`;
  [45,85,125].forEach(x=>{g+=`<rect x="${x-5}" y="118" width="10" height="38" fill="#b8b8b8"/><ellipse cx="${x}" cy="114" rx="13" ry="8" fill="#d8d8d8" stroke="#8b8b8b"/>
    <rect x="${x-5}" y="224" width="10" height="38" fill="#b8b8b8"/><ellipse cx="${x}" cy="266" rx="13" ry="8" fill="#d8d8d8" stroke="#8b8b8b"/>
    <circle cx="${x}" cy="170" r="4" fill="#ddd"/><circle cx="${x}" cy="210" r="4" fill="#ddd"/>`});
  // braço
  g+=`<rect x="150" y="162" width="${fx(19)-150}" height="56" fill="url(#cfBoard)"/>`;
  [3,5,7,9,15,17].forEach(n=>g+=`<circle cx="${(fx(n)+fx(n-1))/2}" cy="190" r="4.5" fill="#e3e9e8"/>`);
  g+=`<circle cx="${(fx(12)+fx(11))/2}" cy="178" r="4.5" fill="#e3e9e8"/><circle cx="${(fx(12)+fx(11))/2}" cy="202" r="4.5" fill="#e3e9e8"/>`;
  for(let n=1;n<=19;n++)g+=`<rect x="${fx(n)-1.5}" y="162" width="3" height="56" fill="url(#cfFret)"/>`;
  g+=`<rect x="146" y="160" width="7" height="60" fill="#eef2f1" stroke="#b4c1c0"/>`;
  // cordas (da tarraxa ao cavalete)
  for(let i=0;i<6;i++){const y=167+i*9.2,s=6-i,px=[45,85,125][i%3],py=i<3?170:210;
    g+=`<line x1="${px}" y1="${py}" x2="150" y2="${y}" stroke="${s<=2?'#ddd':'#d8b47a'}" stroke-width="${strW(s)*.55}"/><line x1="150" y1="${y}" x2="843" y2="${165+i*10}" stroke="${s<=2?'#e9e9e9':'#e0bd84'}" stroke-width="${strW(s)*.55}"/>`}
  if(labels){
    const lab=(x,y,tx,ty,txt,anchor='middle')=>`<line x1="${x}" y1="${y}" x2="${tx}" y2="${ty+(ty<y?6:-16)}" stroke="${GOLD}" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="3.5" fill="${GOLD}"/>`
      +t(tx,ty,txt,`font-size="19" text-anchor="${anchor}" fill="${INK}" font-family="Bricolage Grotesque,serif" font-style="italic" font-weight="600"`);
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
  g+=`<rect x="124" y="4" width="10" height="272" rx="2" fill="#eef2f1" stroke="#b4c1c0"/>`;
  for(let s=6;s>=1;s--){g+=`<g data-cfstr="${s}" style="cursor:pointer"><rect x="0" y="${y(s)-20}" width="900" height="40" fill="transparent"/>
    <rect class="cfs${s}" x="120" y="${y(s)-strW(s)/2-.5}" width="600" height="${strW(s)+1}" fill="${strC(s)}"/>
    ${t(20,y(s)+7,`${s}.ª`,`font-size="22" fill="${GOLD}" font-family="Bricolage Grotesque,serif" font-weight="600"`)}
    ${t(740,y(s)+7,`${SNAME[s]} <tspan fill="${DIM}" font-size="16">(${SLET[s]==='e'?'E agudo':SLET[s]==='E'?'E grave':SLET[s]})</tspan>`,`font-size="22" fill="${INK}" font-family="Bricolage Grotesque,serif"`)}
    <circle cx="80" cy="${y(s)}" r="13" fill="none" stroke="${GOLD}" stroke-width="1.5"/><path d="M76 ${y(s)-6} l10 6 l-10 6z" fill="${GOLD}"/></g>`}
  g+=t(410,300,'mais grossa e grave em cima · mais fina e aguda em baixo',`font-size="16" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif" font-style="italic"`);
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
  g+=t(x,y+112,title,`font-size="21" text-anchor="middle" fill="${INK}" font-family="Bricolage Grotesque,serif" font-style="italic" font-weight="600"`);
  return g}
F.maos=b=>{let g=hand(190,170,true,['1','2','3','4','P'],'Mão esquerda — carrega nas casas')+hand(560,170,false,['i','m','a','c','p'],'Mão direita — toca as cordas');
  const sm=`font-size="15" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`;
  g+=t(190,312,'1 indicador · 2 médio · 3 anelar · 4 mindinho',sm)+t(190,332,'P polegar (fica atrás do braço)',sm);
  g+=t(560,312,'p polegar · i indicador · m médio · a anelar',sm)+t(560,332,'(ou só a palheta)',sm);
  return figure(`<svg viewBox="0 0 760 345" role="img" aria-label="Numeração dos dedos">${g}</svg>`,{cap:b.cap||'Nos diagramas de acordes e nas tablaturas, os números dentro das bolas são estes dedos da mão esquerda.'})};

/* --- afinador (animado, sem som) --- */
F.afinador=b=>{let g='';
  g+=`<rect x="20" y="20" width="420" height="250" rx="22" fill="#14222b"/><rect x="34" y="34" width="392" height="222" rx="14" fill="#2a231c"/>`;
  for(let a=-50;a<=50;a+=5){const r=a*Math.PI/180,l=a%25===0?22:12,x1=230+Math.sin(r)*150,y1=230-Math.cos(r)*150,x2=230+Math.sin(r)*(150-l),y2=230-Math.cos(r)*(150-l);
    g+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${a===0?'#6fd38f':'#c9d2d1'}" stroke-width="${a===0?4:2}"/>`}
  g+=t(108,150,'♭',`font-size="34" fill="#e0a85a" text-anchor="middle" font-family="serif"`)+t(352,150,'♯',`font-size="34" fill="#e0a85a" text-anchor="middle" font-family="serif"`);
  g+=`<g class="cf-needle"><line x1="230" y1="230" x2="230" y2="92" stroke="#f05a4a" stroke-width="4" stroke-linecap="round"/></g><circle cx="230" cy="230" r="10" fill="#c9d2d1"/>`;
  g+=`<text class="cf-note" x="230" y="200" text-anchor="middle" font-size="40" font-family="Bricolage Grotesque,serif" font-weight="700">E</text>`;
  g+=`<text class="cf-ok" x="230" y="250" text-anchor="middle" font-size="17" fill="#6fd38f" font-family="Bricolage Grotesque,serif" letter-spacing="3">AFINADO</text>`;
  // tarraxa a rodar
  g+=`<g transform="translate(560 145)"><rect x="-70" y="-14" width="70" height="28" fill="#b8b8b8"/><g class="cf-peg"><ellipse rx="26" ry="44" fill="#d8d8d8" stroke="#8b8b8b" stroke-width="2"/><line x1="0" y1="-38" x2="0" y2="38" stroke="#9b9b9b" stroke-width="3"/></g>
    <path d="M40 -52 A 64 64 0 0 1 40 52" fill="none" stroke="${GOLD}" stroke-width="3" marker-end="url(#cfArr)"/>${t(70,6,'aperta',`font-size="17" fill="${INK}" font-family="Bricolage Grotesque,serif" font-style="italic"`)}</g>`;
  return figure(`<svg viewBox="0 0 680 290" role="img" aria-label="Afinador">${g}</svg>`,{cap:b.cap||'A nota está baixa (♭): aperta a tarraxa devagar até o ponteiro ficar ao centro e aparecer “afinado”.',cls:'cf-tuner'})};

/* --- como segurar a palheta --- */
F.palheta=b=>{let g='';
  g+=`<g transform="translate(250 175)"><path d="M0 -105 C 70 -105 92 -60 70 -10 C 52 32 20 78 0 100 C -20 78 -52 32 -70 -10 C -92 -60 -70 -105 0 -105Z" fill="url(#cfPick)" stroke="#5a2d0b" stroke-width="2"/>
     <path d="M0 -105 C 70 -105 92 -60 70 -10 C 58 16 40 44 26 62 L -26 62 C -40 44 -58 16 -70 -10 C -92 -60 -70 -105 0 -105Z" fill="${INK}" opacity=".16"/>
     <ellipse cx="0" cy="-26" rx="78" ry="66" fill="url(#cfSkin)" stroke="#9a6a4a" stroke-width="2" opacity=".93"/>
     ${t(0,-20,'polegar',`font-size="20" text-anchor="middle" fill="${INK}" font-family="Bricolage Grotesque,serif" font-style="italic" font-weight="600"`)}
     ${t(0,2,'por cima',`font-size="15" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)}
     <line x1="100" y1="62" x2="100" y2="100" stroke="${ROSE}" stroke-width="2" marker-start="url(#cfArrI)" marker-end="url(#cfArrI)"/>
     <line x1="22" y1="62" x2="112" y2="62" stroke="${ROSE}" stroke-dasharray="4 4"/><line x1="0" y1="100" x2="112" y2="100" stroke="${ROSE}" stroke-dasharray="4 4"/>
     ${t(120,86,'2–3 mm de fora',`font-size="18" fill="${ROSE}" font-family="Bricolage Grotesque,serif" font-weight="600"`)}
     ${t(0,138,'↓ esta ponta toca nas cordas',`font-size="15" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif" font-style="italic"`)}</g>`;
  g+=`<g transform="translate(610 70)" font-family="Bricolage Grotesque,serif" font-size="17" fill="${INK}">
     ${['✓ polegar por cima, a direito','✓ lado do indicador por baixo','✓ firme, mas sem apertar','✗ ponta muito de fora: descontrola','✗ dedos todos fechados: prende o pulso'].map((s,i)=>t(0,i*34,s,`fill="${s[0]==='✓'?TEAL:ROSE}"`)).join('')}</g>`;
  return figure(`<svg viewBox="0 0 900 330" role="img" aria-label="Como segurar a palheta">${g}</svg>`,{cap:b.cap||'A palheta fica entre o polegar e o lado do indicador; só a ponta fica de fora.'})};

/* --- palhetada alternada numa corda (animada) --- */
F.palhetada=b=>{let g='';
  g+=`<rect x="40" y="40" width="620" height="200" rx="4" fill="url(#cfBoard)" opacity=".18"/>`;
  for(let s=6;s>=1;s--){const y=60+(6-s)*32;g+=`<rect class="${s===5?'cf-hot cfs5':''}" x="40" y="${y-strW(s)/2}" width="620" height="${strW(s)}" fill="${strC(s)}" opacity="${s===5?1:.5}"/>`}
  g+=t(30,98,'5.ª',`font-size="16" text-anchor="end" fill="${GOLD}" font-family="Bricolage Grotesque,serif" font-weight="700"`);
  g+=`<g class="cf-pk" transform="translate(350 70)"><path d="M0 -26 C 18 -26 23 -15 18 -3 C 13 8 5 19 0 25 C -5 19 -13 8 -18 -3 C -23 -15 -18 -26 0 -26Z" fill="url(#cfPick)" stroke="#5a2d0b" stroke-width="1.5" transform="rotate(180)"/></g>`;
  g+=`<text class="cf-dir" x="460" y="112" font-size="46" fill="${ROSE}" font-family="Bricolage Grotesque,serif">↓</text>`;
  g+=`<g class="cf-cnt">${['1','e','2','e','3','e','4','e'].map((c,i)=>`<g transform="translate(${120+i*62} 272)"><rect x="-24" y="-22" width="48" height="44" rx="4" fill="#ffffff" stroke="${LINE}"/>${t(0,-4,i%2?'↑':'↓','font-size="18" text-anchor="middle" font-family="Bricolage Grotesque,serif"')}${t(0,16,c,`font-size="14" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)}</g>`).join('')}</g>`;
  return figure(`<svg viewBox="0 0 700 310" role="img" aria-label="Palhetada alternada">${g}</svg>`,{cap:b.cap||'Palhetada alternada na 5.ª corda: para baixo (↓) nos números, para cima (↑) nos “e”. Movimento pequeno, do pulso.',anim:'palhetada',play:true,label:'ouvir a 70 bpm'})};
ANIM.palhetada=(el,sound,p,done)=>{const pk=el.querySelector('.cf-pk'),dir=el.querySelector('.cf-dir'),cells=el.querySelectorAll('.cf-cnt>g'),st=el.querySelector('.cfs5');
  const dt=60000/70/2;
  return steps(8,dt,i=>{const down=i%2===0;pk.style.transform=`translate(350px,${down?118:70}px)`;dir.textContent=down?'↓':'↑';
    cells.forEach((c,j)=>c.classList.toggle('on',j===i));if(st){st.classList.remove('vib');void st.getBBox();st.classList.add('vib')}
    if(sound)K.play([45],{vol:down?1:.8})},{reps:sound?3:1,loop:!sound,done})};

/* --- metrónomo (animado) --- */
F.metronomo=b=>{const bpm=b.bpm||60;let g='';
  g+=`<path d="M150 30 L210 30 L250 300 L110 300Z" fill="#6b4425" stroke="#3b2616" stroke-width="3"/><path d="M160 46 L200 46 L232 286 L128 286Z" fill="#f7faf9"/>`;
  for(let k=0;k<9;k++)g+=`<line x1="${170-k*2}" x2="${190+k*2}" y1="${80+k*22}" y2="${80+k*22}" stroke="${LINE}"/>`;
  g+=`<g class="cf-pend" style="transform-origin:180px 268px"><line x1="180" y1="268" x2="180" y2="64" stroke="${INK}" stroke-width="4"/><rect x="168" y="120" width="24" height="30" rx="3" fill="${GOLD}"/></g><circle cx="180" cy="268" r="8" fill="${INK}"/>`;
  g+=t(180,330,`${bpm} bpm`,`font-size="20" text-anchor="middle" fill="${INK}" font-family="Bricolage Grotesque,serif" font-weight="600"`);
  g+=`<g class="cf-beats">${[1,2,3,4].map((n,i)=>`<g transform="translate(${360+i*82} 170)"><circle r="${i?26:32}" fill="#ffffff" stroke="${i?LINE:GOLD}" stroke-width="${i?2:3}"/>${t(0,9,n,`font-size="26" text-anchor="middle" font-family="Bricolage Grotesque,serif" font-weight="700" fill="${INK}"`)}</g>`).join('')}</g>`;
  g+=t(483,250,'o 1 é o tempo forte de cada compasso',`font-size="16" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif" font-style="italic"`);
  return figure(`<svg viewBox="0 0 700 345" role="img" aria-label="Metrónomo">${g}</svg>`,{cap:b.cap||`${bpm} bpm = ${bpm===60?'um clique por segundo':Math.round(bpm/60*10)/10+' cliques por segundo'}. Conta 1 2 3 4 com ele.`,anim:'metronomo',p:{bpm},play:true,label:`ouvir ${bpm} bpm`})};
ANIM.metronomo=(el,sound,p,done)=>{const pd=el.querySelector('.cf-pend'),bs=el.querySelectorAll('.cf-beats>g'),dt=60000/p.bpm;pd.style.transition=`transform ${dt}ms ease-in-out`;
  return steps(4,dt,i=>{pd.style.transform=`rotate(${i%2?-24:24}deg)`;bs.forEach((b,j)=>b.classList.toggle('on',j===i));if(sound)click(i?0:1)},{reps:sound?4:1,loop:!sound,done})};

/* --- onde carregar: junto ao traste --- */
F.traste=b=>{let g='';
  g+=`<rect x="40" y="40" width="820" height="170" rx="4" fill="url(#cfBoard)"/>`;
  [40,320,600,860].forEach((x,i)=>g+=i===0?`<rect x="34" y="34" width="12" height="182" fill="#eef2f1" stroke="#b4c1c0"/>`:`<rect x="${x-4}" y="40" width="8" height="170" fill="url(#cfFret)"/>`);
  [1,2,3,4,5,6].forEach(s=>g+=`<rect x="40" y="${58+(s-1)*27-strW(s)/2}" width="820" height="${strW(s)}" fill="${strC(s)}" opacity=".9"/>`);
  const tip=(x,y,ok,txt,sub,lx)=>`<g transform="translate(${x} ${y})"><ellipse rx="34" ry="24" fill="url(#cfSkin)" stroke="#9a6a4a" stroke-width="2" opacity=".96"/><ellipse cx="-14" rx="12" ry="13" fill="#f6dcc8" opacity=".9"/></g>`
    +`<g transform="translate(${lx} 268)">${t(0,0,`${ok?'✓':'✗'} ${txt}`,`font-size="20" text-anchor="middle" fill="${ok?TEAL:ROSE}" font-family="Bricolage Grotesque,serif" font-weight="700"`)}${t(0,24,sub,`font-size="15" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)}</g>`
    +`<line x1="${x}" y1="${y+26}" x2="${lx}" y2="244" stroke="${ok?TEAL:ROSE}" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  g+=tip(566,112,true,'logo atrás do traste','som limpo, pouca força',730)+tip(440,112,false,'no meio da casa','zumbe, precisa de mais força',450)+tip(600,112,false,'em cima do traste','som abafado',170);
  g+=t(180,30,'casa 1',`font-size="15" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)+t(460,30,'casa 2',`font-size="15" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)+t(730,30,'casa 3',`font-size="15" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`);
  return figure(`<svg viewBox="0 0 900 305" role="img" aria-label="Onde pôr o dedo">${g}</svg>`,{cap:b.cap||'Exemplo na casa 2: o dedo fica do lado da pestana, encostado ao traste da casa 2 — não em cima dele.'})};

/* --- como ler um diagrama de acorde --- */
F['ler-diagrama']=b=>{const G=chordGeo();let g=`<g transform="translate(250 40)">${chordBase()}${chordMarks(CH.Am.f,true)}`;
  CH.Am.f.forEach((x,i)=>{if(x>0)g+=dot(G.xs(i),G.yf(x),CH.Am.d[i],INK,14)});g+='</g>';
  const lab=(x,y,tx,ty,s,anchor)=>`<line x1="${x}" y1="${y}" x2="${tx}" y2="${ty}" stroke="${GOLD}" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="3.5" fill="${GOLD}"/>`+t(tx+(anchor==='end'?-8:8),ty+5,s,`font-size="17" text-anchor="${anchor}" fill="${INK}" font-family="Bricolage Grotesque,serif"`);
  g+=lab(250+G.xs(0),40+G.top+4*G.fh+4,200,370,'6.ª corda (Mi grave)','end')+lab(250+G.xs(5),40+G.top+4*G.fh+4,480,370,'1.ª corda (Mi agudo)','start');
  g+=lab(250+G.xs(5)+6,40+G.top-3,470,62,'pestana: o início do braço','start')+lab(250+G.xs(0)-12,40+G.yf(2),150,150,'casa 2','end');
  g+=lab(250+G.xs(0),40+G.top-18,150,40,'× esta corda não se toca','end')+lab(250+G.xs(1),40+G.top-24,150,80,'○ toca-se solta','end');
  g+=lab(250+G.xs(4)+14,40+G.yf(1),480,140,'bola = onde carregar;','start')+t(488,165,'o número é o dedo (aqui o 1)',`font-size="17" fill="${INK}" font-family="Bricolage Grotesque,serif"`);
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
  for(let k=1;k<=4;k++)g+=`<g class="cf-f cf-f${k}" style="transform:translate(${P0[k]?P0[k][0]:108}px,${P0[k]?P0[k][1]:150}px);opacity:${P0[k]?1:0}">${`<circle r="19" fill="none" stroke="${TEAL}" stroke-width="3" class="cf-anchor" style="opacity:0"/>`}<circle r="14" fill="${INK}" stroke="#f7faf9" stroke-width="2"/><text y="5" text-anchor="middle" font-size="15" font-weight="700" fill="#fff" font-family="Bricolage Grotesque,serif">${k}</text></g>`;
  const names=`<text class="cf-tname" x="108" y="-4" text-anchor="middle" font-size="26" font-family="Bricolage Grotesque,serif" font-weight="700" fill="${INK}">${b.a}</text>`;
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
  g+=`<g class="cf-cnt">${b.strum.map((a,i)=>`<g transform="translate(${80+i*50} 200)"><rect x="-21" y="-26" width="42" height="52" rx="4" fill="${a?'#ffffff':'none'}" stroke="${a?LINE:'#d8cbb0'}" stroke-dasharray="${a?'':'4 3'}"/>${t(0,-2,a||'·',`font-size="22" text-anchor="middle" font-family="Bricolage Grotesque,serif" fill="${a?INK:'#9aa9ae'}"`)}${t(0,19,b.count[i],`font-size="14" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)}</g>`).join('')}</g>`;
  g+=`<text class="cf-miss" x="470" y="100" font-size="15" fill="${DIM}" font-family="Bricolage Grotesque,serif" font-style="italic" opacity="0">a mão passa</text><text class="cf-miss2" x="470" y="118" font-size="15" fill="${DIM}" font-family="Bricolage Grotesque,serif" font-style="italic" opacity="0">sem tocar</text>`;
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
  for(let s=1;s<=6;s++){tg+=`<line x1="40" x2="${tw-10}" y1="${yS(s)}" y2="${yS(s)}" stroke="#71828a" stroke-width="1.2"/>`+t(33,yS(s)+5,`<tspan font-weight="400" font-size="12">${SNAME[s]}</tspan> ${SLET[s]}`,`font-size="15" text-anchor="end" fill="${DIM}" font-family="Bricolage Grotesque,serif" font-weight="600"`)}
  tg+=`<line x1="40" x2="40" y1="${yS(1)}" y2="${yS(6)}" stroke="#71828a" stroke-width="2"/>`;
  ev.forEach((e,i)=>{const x=60+i*cw+cw/2;tg+=`<g class="cf-tn" data-i="${i}"><rect x="${x-12}" y="${yS(e.s)-11}" width="24" height="22" rx="4" fill="${PAPER}"/>${t(x,yS(e.s)+6,e.f,`font-size="17" text-anchor="middle" font-family="Bricolage Grotesque,serif" font-weight="700" fill="${INK}"`)}</g>`});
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
  g+=t(B.x0+B.fw*3,B.top-28,'forma 1 · casas 5 a 8',`font-size="15" text-anchor="middle" fill="${GOLD}" font-family="Bricolage Grotesque,serif" font-weight="600"`);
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
F.shuffle=b=>{const row=(y,label,xs,cls)=>`<g class="${cls}">${t(20,y+6,label,`font-size="17" fill="${INK}" font-family="Bricolage Grotesque,serif" font-weight="600"`)}<line x1="150" x2="690" y1="${y}" y2="${y}" stroke="${LINE}" stroke-width="2"/>`
   +[0,1,2,3].map(k=>`<line x1="${150+k*135}" x2="${150+k*135}" y1="${y-16}" y2="${y+16}" stroke="${LINE}"/>`+t(150+k*135,y+38,k+1,`font-size="14" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)).join('')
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

/* ======================= GUITARRA: figuras das aulas avançadas ======================= */

/* --- braço com notas (escalas e posições); anima a subir --- */
function scaleNotes(b){const out=[];(b.frets||[]).forEach(([s,fs])=>fs.forEach(f=>out.push([s,f])));(b.notes||[]).forEach(n=>out.push(n));
  return out.sort((a,c)=>midiOf(a[0],a[1])-midiOf(c[0],c[1]))}
F.braco=b=>{const ns=scaleNotes(b),fr=ns.map(n=>n[1]).filter(f=>f>0);
  const from=b.from||Math.max(1,Math.min(...fr)-1),to=b.to||Math.max(from+3,Math.max(...fr));
  const B=board({from,to,fw:to-from>8?54:70,nums:to-from>8?'n':true});let g=B.g;
  const pos=b.pos||Math.min(...fr),lab=(s,f)=>{const m=midiOf(s,f),L=LET[m%12];
    return b.label==='q'?'?':b.label==='none'?'':b.label==='dedo'?(f===0?'':Math.min(4,Math.max(1,f-pos+1))):b.label==='grau'?(b.graus||{})[L]||L:L};
  ns.forEach(([s,f],i)=>{const [x,y]=B.pos(s,f),m=midiOf(s,f),root=b.root&&LET[m%12]===b.root;g+=`<g class="cf-bn" data-i="${i}">${dot(x,y,lab(s,f),root?ROSE:INK,14)}</g>`});
  return figure(`<svg viewBox="0 0 ${B.W} ${B.H}" role="img" aria-label="Braço da guitarra">${g}</svg>`,
    {cap:b.cap||'',anim:b.still?'':'braco',p:{ns,gap:(b.gap||.34)*1000,down:b.down!==false},play:!b.still,label:b.label2||'ouvir a subir e a descer'})};
ANIM.braco=(el,sound,p,done)=>{const ds=el.querySelectorAll('.cf-bn'),n=ds.length,seq=[...Array(n).keys()];if(p.down)for(let i=n-2;i>=0;i--)seq.push(i);
  return steps(seq.length,sound?p.gap:Math.max(220,p.gap*.75),k=>{const i=seq[k];ds.forEach((d,j)=>d.classList.toggle('on',j===i));if(sound)K.play([midiOf(...p.ns[i])])},{reps:1,loop:!sound,done})};

/* --- as 5 formas da pentatónica de Lá menor no braço inteiro --- */
const PSH=[
 {n:1,c:'#2450b5',fr:[[6,[5,8]],[5,[5,7]],[4,[5,7]],[3,[5,7]],[2,[5,8]],[1,[5,8]]]},
 {n:2,c:'#147a52',fr:[[6,[8,10]],[5,[7,10]],[4,[7,10]],[3,[7,9]],[2,[8,10]],[1,[8,10]]]},
 {n:3,c:'#b3203f',fr:[[6,[10,12]],[5,[10,12]],[4,[10,12]],[3,[9,12]],[2,[10,13]],[1,[10,12]]]},
 {n:4,c:'#35577a',fr:[[6,[12,15]],[5,[12,15]],[4,[12,14]],[3,[12,14]],[2,[13,15]],[1,[12,15]]]},
 {n:5,c:'#6340a8',fr:[[6,[15,17]],[5,[15,17]],[4,[14,17]],[3,[14,17]],[2,[15,17]],[1,[15,17]]]},
 {n:5,c:'#6340a8',fr:[[6,[3]],[5,[3]],[4,[2]],[3,[2]],[2,[3]],[1,[3]]],low:true}];
F['penta-formas']=b=>{const B=board({from:1,to:17,fw:50,nums:'n',x0:96});let g=B.g;
  PSH.forEach((sh,k)=>{const fs=sh.fr.flatMap(([,f])=>f),lo=Math.min(...fs),hi=Math.max(...fs);
    g+=`<g class="cf-ps" data-k="${sh.low?4:k}"><rect x="${B.x0+(lo-1)*B.fw+3}" y="${B.top-20}" width="${(hi-lo+1)*B.fw-6}" height="${5*B.gap+40}" rx="9" fill="${sh.c}" opacity=".16" stroke="${sh.c}" stroke-width="2.5"/>`
      +(sh.low?'':t(B.x0+((lo+hi)/2-.5)*B.fw,B.top-26,`forma ${sh.n}`,`font-size="15" text-anchor="middle" fill="${sh.c}" font-weight="700" font-family="Bricolage Grotesque,serif"`))+'</g>'});
  const seen={};for(let s=1;s<=6;s++)for(let f=0;f<=17;f++){const m=midiOf(s,f),L=LET[m%12];if(!'A C D E G'.split(' ').includes(L))continue;
    const [x,y]=B.pos(s,f);if(f===0)continue;seen[s+'-'+f]=1;g+=`<g class="cf-pd">${dot(x,y,L,L==='A'?ROSE:INK,11)}</g>`}
  return figure(`<svg viewBox="0 -20 ${B.W} ${B.H+20}" role="img" aria-label="As 5 formas da pentatónica">${g}</svg>`,
    {cap:b.cap||'As cinco formas encaixam umas nas outras como peças de um puzzle: as notas da direita de uma forma são as da esquerda da seguinte. A vermelho, o Lá (tónica). Depois da casa 12 tudo se repete.',
     anim:'pformas',p:{},play:true,label:'ouvir cada forma',min:640})};
ANIM['pformas']=(el,sound,p,done)=>{const bx=el.querySelectorAll('.cf-ps');
  return steps(5,sound?2600:1500,k=>{bx.forEach(b=>b.classList.toggle('on',+b.dataset.k===k));
    if(sound){const sh=PSH[k],ms=sh.fr.slice().reverse().flatMap(([s,fs])=>fs.map(f=>midiOf(s,f))).sort((a,c)=>a-c);ms.forEach((m,i)=>setTimeout(()=>K.play([m],{vol:.8}),i*170))}},{reps:1,loop:!sound,done})};

/* --- tons e meios-tons numa corda (escala maior) --- */
F.tons=b=>{const fr=[3,5,7,8,10,12,14,15],nm=['Dó','Ré','Mi','Fá','Sol','Lá','Si','Dó'],x0=40,fw=56,y=90;let g='';
  g+=`<rect x="${x0}" y="${y-26}" width="${fw*16}" height="52" rx="3" fill="url(#cfBoard)"/>`;
  for(let f=0;f<=16;f++)g+=f===0?`<rect x="${x0-6}" y="${y-28}" width="8" height="56" fill="#eef2f1" stroke="#b4c1c0"/>`:`<rect x="${x0+f*fw-2}" y="${y-26}" width="4" height="52" fill="url(#cfFret)"/>`;
  g+=`<rect x="${x0-10}" y="${y-1.6}" width="${fw*16+20}" height="3.2" fill="url(#cfBronze)"/>`;
  for(let f=1;f<=16;f++)g+=t(x0+(f-.5)*fw,y+48,f,`font-size="13" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`);
  fr.forEach((f,i)=>{const x=x0+(f-.5)*fw;if(i){const px=x0+(fr[i-1]-.5)*fw,half=f-fr[i-1]===1;
      g+=`<path d="M${px+10} ${y-30} Q${(px+x)/2} ${y-(half?52:68)} ${x-10} ${y-30}" fill="none" stroke="${half?ROSE:GOLD}" stroke-width="2.2"/>`
        +t((px+x)/2,y-(half?52:68)-6,half?'M':'T',`font-size="17" text-anchor="middle" font-weight="700" fill="${half?ROSE:GOLD}" font-family="Bricolage Grotesque,serif"`)}
    g+=`<g class="cf-tn2" data-i="${i}">${dot(x,y,'',i===0||i===7?ROSE:INK,13)}</g>`+t(x,y+94,P2L[nm[i]],`font-size="15" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)+t(x,y+76,nm[i],`font-size="17" text-anchor="middle" fill="${INK}" font-family="Bricolage Grotesque,serif" font-weight="600"`)});
  return figure(`<svg viewBox="0 0 ${x0*2+fw*16} 200" role="img" aria-label="Tons e meios-tons da escala maior">${g}</svg>`,
    {cap:b.cap||'A escala de Dó maior numa só corda (a 5.ª). T = tom (2 casas), M = meio-tom (1 casa). A receita de qualquer escala maior: T T M T T T M.',anim:'tons',p:{fr},play:true,label:'ouvir',min:620})};
ANIM.tons=(el,sound,p,done)=>{const ds=el.querySelectorAll('.cf-tn2');
  return steps(8,sound?520:420,i=>{ds.forEach((d,j)=>d.classList.toggle('on',j===i));if(sound)K.play([midiOf(5,p.fr[i])])},{reps:1,loop:!sound,done})};

/* --- forma móvel (power chord / pestana) a deslizar pelo braço --- */
F.deslizar=b=>{const B=board({from:1,to:b.to||10,fw:62,nums:true});let g=B.g;
  const shape=b.shape,r0=b.roots[0][0],strs=shape.map(x=>x[0]);
  let grp='';if(b.barre){const [x,y1]=B.pos(b.barre[0],r0),[,y2]=B.pos(b.barre[1],r0);grp+=`<rect x="${x-13}" y="${y2-14}" width="26" height="${y1-y2+28}" rx="13" fill="${INK}" stroke="#f7faf9" stroke-width="2"/>`+t(x,y2-20,'1',`font-size="14" text-anchor="middle" fill="${INK}" font-weight="700" font-family="Bricolage Grotesque,serif"`)}
  shape.forEach(([s,rel,fi])=>{if(b.barre&&rel===0)return;const [x,y]=B.pos(s,r0+rel);grp+=dot(x,y,fi,s===b.rootString?ROSE:INK,14)});
  g+=`<g class="cf-mv" style="transition:transform .6s cubic-bezier(.5,0,.3,1)">${grp}</g>`;
  g+=`<text class="cf-mvn" x="${B.W/2}" y="${B.top-26}" text-anchor="middle" font-size="26" font-family="Bricolage Grotesque,serif" font-weight="700" fill="${INK}">${esc(b.roots[0][1])}</text>`;
  for(let s=1;s<=6;s++)if(!strs.includes(s)&&!b.barre)g+=t(B.x0-12,B.yS(s)+5,'×',`font-size="16" fill="${ROSE}" text-anchor="middle" font-family="Bricolage Grotesque,serif"`);
  return figure(`<svg viewBox="0 -44 ${B.W} ${B.H+44}" role="img" aria-label="Forma móvel">${g}</svg>`,
    {cap:b.cap||'',anim:'deslizar',p:{roots:b.roots,shape,fw:B.fw,r0,barre:b.barre},play:true,label:b.label||'ouvir'})};
ANIM.deslizar=(el,sound,p,done)=>{const mv=el.querySelector('.cf-mv'),nm=el.querySelector('.cf-mvn');
  return steps(p.roots.length,sound?1400:1300,i=>{const [r,name]=p.roots[i];mv.style.transform=`translateX(${(r-p.r0)*p.fw}px)`;nm.textContent=name;
    if(sound){const fr=[X,X,X,X,X,X];p.shape.forEach(([s,rel])=>fr[6-s]=r+rel);if(p.barre)for(let s=p.barre[1];s<=p.barre[0];s++)if(fr[6-s]==null)fr[6-s]=r;strumF(fr)}},{reps:sound?2:1,loop:!sound,done})};

/* --- técnicas de solo: hammer-on, pull-off, slide, bend --- */
F.tecnicas=b=>{const card=(k,title,tab,sub)=>{const y=70,fx=f=>30+(f-4)*62;let g=`<rect x="20" y="${y-30}" width="250" height="60" rx="3" fill="url(#cfBoard)"/>`;
    [4,5,6,7,8].forEach(f=>g+=`<rect x="${fx(f)-2}" y="${y-30}" width="4" height="60" fill="url(#cfFret)"/>`);
    g+=`<path class="cf-str" d="M10 ${y} L${fx(7.5)} ${y} L280 ${y}" fill="none" stroke="url(#cfSteel)" stroke-width="2.6" style="transition:d .25s"/>`;
    const a=fx(5.5),c=fx(7.5);
    if(k==='h')g+=dot(a,y,'1',INK,13)+`<g class="cf-t2" style="transform:translate(${c}px,${y-44}px);transition:transform .14s ease-in">${dot(0,0,'3',ROSE,13)}</g>`;
    if(k==='p')g+=dot(a,y,'1',INK,13)+`<g class="cf-t2" style="transform:translate(${c}px,${y}px);transition:transform .2s ease-out,opacity .3s">${dot(0,0,'3',ROSE,13)}</g>`;
    if(k==='s')g+=`<g class="cf-t2" style="transform:translate(${a}px,${y}px);transition:transform .22s ease-in-out">${dot(0,0,'3',ROSE,13)}</g>`;
    if(k==='b')g+=`<g class="cf-t2" style="transform:translate(${c}px,${y}px);transition:transform .22s ease-out">${dot(0,0,'3',ROSE,13)}</g>`;
    return `<div class="cf-tq" data-k="${k}"><b>${title}</b><svg viewBox="0 0 290 120">${g}</svg><code>${tab}</code><small>${sub}</small></div>`};
  return figure(`<div class="cf-tqs">${card('h','Hammer-on','5h7','toca a casa 5 e “martela” o dedo na 7, sem palhetar outra vez')+card('p','Pull-off','7p5','com os dois dedos pousados, puxa o de cima para o lado: soa a 5')
    +card('s','Slide','5/7','toca a 5 e desliza até à 7 sem levantar o dedo')+card('b','Bend','7b9','empurra a corda para cima até soar como a casa 9')}</div>`,
    {cap:b.cap||'Na tablatura: h = hammer-on, p = pull-off, / = slide, b = bend. Em todas só se palheta uma vez.',anim:'tecnicas',p:{},play:true,label:'ouvir as quatro'})};
ANIM.tecnicas=(el,sound,p,done)=>{const cs=[...el.querySelectorAll('.cf-tq')],y=70,fx=f=>30+(f-4)*62,a=fx(5.5),c=fx(7.5);let alive=true,tm=[];
  const reset=q=>{const d=q.querySelector('.cf-t2'),k=q.dataset.k,st=q.querySelector('.cf-str');st.setAttribute('d',`M10 ${y} L${c} ${y} L280 ${y}`);st.style.d='';d.style.opacity=1;
    d.style.transform=k==='h'?`translate(${c}px,${y-44}px)`:k==='s'?`translate(${a}px,${y}px)`:`translate(${c}px,${y}px)`};
  const act=(q,i)=>{const d=q.querySelector('.cf-t2'),k=q.dataset.k,st=q.querySelector('.cf-str');q.classList.add('on');
    if(k==='h'){if(sound)K.play([60]);tm.push(setTimeout(()=>{d.style.transform=`translate(${c}px,${y}px)`;if(sound)K.play([62],{vol:.65})},380))}
    if(k==='p'){if(sound)K.play([62]);tm.push(setTimeout(()=>{d.style.transform=`translate(${c+6}px,${y-40}px)`;d.style.opacity=0;if(sound)K.play([60],{vol:.6})},380))}
    if(k==='s'){if(sound)K.play([60],{bend:2,bendAt:.32});tm.push(setTimeout(()=>d.style.transform=`translate(${c}px,${y}px)`,330))}
    if(k==='b'){if(sound)K.play([62],{bend:2,bendAt:.32});tm.push(setTimeout(()=>{d.style.transform=`translate(${c}px,${y-22}px)`;st.style.d=`path("M10 ${y} L${c} ${y-22} L280 ${y}")`},330))}};
  const cycle=()=>{cs.forEach(q=>{q.classList.remove('on');reset(q)});
    cs.forEach((q,i)=>tm.push(setTimeout(()=>{if(alive){cs.forEach(x=>x.classList.remove('on'));act(q,i)}},120+i*1500)));
    tm.push(setTimeout(()=>{if(!alive)return;if(sound){alive=false;done()}else cycle()},120+cs.length*1500+500))};
  cycle();return()=>{alive=false;tm.forEach(clearTimeout)}};

/* --- dedilhado: p i m a nas cordas --- */
const RH={B:'p',3:'i',2:'m',1:'a'};
F.dedilhado=b=>{const pat=b.pat,bass=b.bass||{};let g='';const ys=s=>36+(s-1)*24;
  for(let s=1;s<=6;s++)g+=`<rect class="cf-ds cfs${s}" x="70" y="${ys(s)-strW(s)/2}" width="430" height="${strW(s)}" fill="${strC(s)}"/>`+t(58,ys(s)+5,`${s}.ª`,`font-size="14" text-anchor="end" fill="${DIM}" font-family="Bricolage Grotesque,serif"`);
  g+=`<g class="cf-dpk"></g>`;
  g+=`<g class="cf-cnt">${pat.map((x,i)=>`<g transform="translate(${96+i*50} 226)"><rect x="-21" y="-22" width="42" height="44" rx="4" fill="#ffffff" stroke="${LINE}"/>${t(0,0,RH[x],'font-size="20" text-anchor="middle" font-family="Bricolage Grotesque,serif" font-weight="700"')}${t(0,16,x==='B'?'baixo':`${x}.ª`,`font-size="11" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)}</g>`).join('')}</g>`;
  g+=`<g class="cf-dch" transform="translate(520 0) scale(.62)"></g>`;
  return figure(`<svg viewBox="0 0 660 260" role="img" aria-label="Padrão de dedilhado">${g}</svg>`,
    {cap:b.cap||'p (polegar) toca a corda do baixo do acorde; i, m e a tocam a 3.ª, 2.ª e 1.ª cordas. A mão esquerda mantém o acorde inteiro.',anim:'dedilhado',p:{pat,chords:b.chords,bass,bpm:b.bpm||84},play:true,label:b.label||'ouvir'})};
ANIM.dedilhado=(el,sound,p,done)=>{const cells=el.querySelectorAll('.cf-cnt>g'),pk=el.querySelector('.cf-dpk'),ch=el.querySelector('.cf-dch'),n=p.pat.length,dt=60000/p.bpm/2;let cur='';
  return steps(n*p.chords.length,dt,k=>{const c=p.chords[Math.floor(k/n)],i=k%n,x=p.pat[i],cd=CH[c];if(!cd)return;
    if(c!==cur){cur=c;ch.innerHTML=`<text x="108" y="30" text-anchor="middle" font-size="34" font-family="Bricolage Grotesque,serif" font-weight="700" fill="${INK}">${esc(cd.n||c)}</text>`+chordSVG(c,{notes:false}).replace(/^<svg[^>]*>|<\/svg>$/g,'')}
    const s=x==='B'?(p.bass[c]||(cd.f[0]!=null?6:cd.f[1]!=null?5:4)):+x;cells.forEach((q,j)=>q.classList.toggle('on',j===i));
    const st=el.querySelector('.cfs'+s);if(st){st.classList.remove('vib');void st.getBBox();st.classList.add('vib')}
    pk.innerHTML=dot(90+i*50,36+(s-1)*24,RH[x],x==='B'?GOLD:ROSE,12,'cf-pop');
    const f=cd.f[6-s];if(sound&&f!=null)K.play([midiOf(s,f)],{vol:x==='B'?1:.8})},{reps:sound?2:1,loop:!sound,done})};

/* ======================= FIGURAS DA PRÁTICA ======================= */
const serif='font-family="Bricolage Grotesque,serif"';
/* --- acorde tocado corda a corda --- */
F['corda-a-corda']=b=>figure(`<div class="cf-prog">${b.chords.map(n=>`<div class="cf-pc" data-c="${esc(n)}"><b>${esc(CH[n].n||n)}</b>${chordSVG(n)}</div>`).join('')}</div>`,
  {cap:b.cap||'Uma corda de cada vez, da mais grave para a mais aguda. Se alguma sair abafada, ajusta esse dedo antes de continuar.',anim:'cac',p:{chords:b.chords},play:true,label:'ouvir corda a corda'});
ANIM.cac=(el,sound,p,done)=>{const G=chordGeo(),q=[];p.chords.forEach((n,c)=>CH[n].f.forEach((f,i)=>{if(f!=null)q.push([c,i,f])}));const cs=el.querySelectorAll('.cf-pc'),ls=[...cs].map(c=>{const l=document.createElementNS('http://www.w3.org/2000/svg','line');l.setAttribute('stroke',ROSE);l.setAttribute('stroke-width',5);l.setAttribute('opacity',0);l.setAttribute('y1',G.top);l.setAttribute('y2',G.top+4*G.fh);const s=c.querySelector('svg');[...s.querySelectorAll('.cf-cacl')].forEach(x=>x.remove());l.setAttribute('class','cf-cacl');s.appendChild(l);return l});
  return steps(q.length,520,k=>{const [c,i,f]=q[k];cs.forEach((x,j)=>x.classList.toggle('on',j===c));ls.forEach((l,j)=>{l.setAttribute('opacity',j===c?.7:0);l.setAttribute('x1',G.xs(i));l.setAttribute('x2',G.xs(i))});if(sound)K.play([TUNING[i]+f])},{reps:1,loop:!sound,done})};

/* --- como é uma onda: grave/agudo, forte/fraco, limpo/abafado --- */
F.onda=b=>{const W=250,H=92,path=(fn)=>{let d='';for(let x=0;x<=W;x+=2)d+=(x?'L':'M')+x+' '+(H/2-fn(x/W)*H*.44).toFixed(1);return d};
  const sn=(k,a)=>u=>a*(Math.sin(2*Math.PI*k*u)+.3*Math.sin(4*Math.PI*k*u+.6))/1.2,all=[
   ['Som grave','poucas ondas, largas: a corda vibra devagar',sn(3,1),40],['Som agudo','muitas ondas, apertadas: a corda vibra depressa',sn(12,1),64],
   ['Forte','ondas altas: a corda vibra com mais amplitude',sn(6,1),52],['Fraco','ondas baixas: a mesma nota, com menos força',sn(6,.3),52],
   ['Nota limpa','a onda repete-se sempre igual e apaga-se devagar',u=>sn(9,1)(u)*Math.exp(-u*.9),57],['Nota abafada','morre logo: o dedo está fraco ou longe do traste',u=>sn(9,1)(u)*Math.exp(-u*11),57]];
  return figure(`<div class="cf-ondas">${all.map(([n,d,f,m],i)=>`<button type="button" data-onda="${m}" data-v="${i===3?.25:1}" data-mute="${i===5?1:''}"><b>${n}</b><svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="${LINE}"/><path d="${path(f)}" fill="none" stroke="${[TEAL,ROSE,GOLD][i>>1]}" stroke-width="2.6" stroke-linejoin="round"/></svg><small>${d}</small></button>`).join('')}</div>`,{cap:b.cap||'O som é a corda a empurrar o ar. Carrega em cada desenho para ouvires a diferença.'})};
document.addEventListener('click',e=>{const o=e.target.closest('[data-onda]');if(!o)return;K.stop();K.play([+o.dataset.onda],{vol:+o.dataset.v});if(o.dataset.mute)setTimeout(()=>K.stop(),110)});

/* --- como te enquadrares no vídeo --- */
F['enquadrar-piano']=b=>{const kb=(x,y,k)=>{const K2=kbd({from:48,to:83,labels:'none',ww:14,wh:52,x0:0,y0:0});return `<g transform="translate(${x} ${y}) scale(${k})">${K2.g}</g>`},arm=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#147a52" stroke-width="20" stroke-linecap="round"/><ellipse cx="${x2}" cy="${y2-10}" rx="15" ry="13" fill="url(#cfSkin)" stroke="#9a6a4a" stroke-width="1.5"/>`;
  const box=(x,w,h,ok,txt,inner,id)=>`<g transform="translate(${x} ${20+(170-h)/2})"><clipPath id="cfp${id}"><rect width="${w}" height="${h}" rx="6"/></clipPath><g clip-path="url(#cfp${id})"><rect width="${w}" height="${h}" fill="#e9eeec"/>${inner}</g><rect width="${w}" height="${h}" rx="6" fill="none" stroke="${ok?TEAL:ROSE}" stroke-width="4"/></g>`+txt.map((l,i)=>t(x+w/2,220+i*22,l,`font-size="${i?15:18}" text-anchor="middle" fill="${i?DIM:ok?TEAL:ROSE}" font-weight="${i?400:700}" ${serif}`)).join('');
  return figure(`<svg viewBox="0 0 860 260" role="img" aria-label="Como enquadrar o piano no vídeo">${box(20,310,170,true,['✓ de cima ou de lado','as teclas e as duas mãos à vista'],kb(12,40,.97)+arm(80,190,108,98)+arm(235,190,205,98),1)}${box(400,110,170,false,['✗ na vertical','só cabe uma das mãos'],kb(-90,40,.97)+arm(20,190,25,98),2)}${box(590,250,150,false,['✗ demasiado longe','não se veem os dedos'],kb(95,60,.2)+arm(110,90,112,82).replace('stroke-width="20"','stroke-width="4"').replace('rx="15" ry="13"','rx="3" ry="3"'),3)}</svg>`,{cap:b.cap||'Pousa o telemóvel de lado, um pouco acima das teclas (em cima de uma pilha de livros, por exemplo), com a luz à tua frente e não atrás.',min:560})};
F.enquadrar=b=>{if(b.pn)return F['enquadrar-piano'](b);const person=(x,y,k,cut)=>`<g transform="translate(${x} ${y}) scale(${k})"><circle cx="0" cy="-78" r="22" fill="url(#cfSkin)" stroke="#9a6a4a" stroke-width="2"/><path d="M-44 60 Q-50 -40 0 -50 Q50 -40 44 60Z" fill="#147a52"/>
    <g transform="rotate(-14)"><rect x="-128" y="-6" width="110" height="12" fill="#3a2618"/><rect x="-150" y="-9" width="24" height="18" rx="3" fill="#5a3b24"/><ellipse cx="6" cy="4" rx="30" ry="26" fill="#c98d45" stroke="#5a3416" stroke-width="2"/><ellipse cx="46" cy="8" rx="38" ry="34" fill="#c98d45" stroke="#5a3416" stroke-width="2"/><circle cx="16" cy="3" r="10" fill="#1b120b"/></g>
    <path d="M40 -20 Q66 0 30 8" fill="none" stroke="#147a52" stroke-width="16" stroke-linecap="round"/><circle cx="26" cy="6" r="10" fill="url(#cfSkin)"/><path d="M-38 -20 Q-74 4 -84 22" fill="none" stroke="#147a52" stroke-width="16" stroke-linecap="round"/><circle cx="-86" cy="20" r="10" fill="url(#cfSkin)"/></g>`;
  const box=(x,w,h,ok,txt,inner,id)=>`<g transform="translate(${x} ${20+(170-h)/2})"><clipPath id="cfq${id}"><rect width="${w}" height="${h}" rx="6"/></clipPath><g clip-path="url(#cfq${id})"><rect width="${w}" height="${h}" fill="#e9eeec"/>${inner}</g><rect width="${w}" height="${h}" rx="6" fill="none" stroke="${ok?TEAL:ROSE}" stroke-width="4"/></g>`+txt.map((l,i)=>t(x+w/2,220+i*22,l,`font-size="${i?15:18}" text-anchor="middle" fill="${i?DIM:ok?TEAL:ROSE}" font-weight="${i?400:700}" ${serif}`)).join('');
  return figure(`<svg viewBox="0 0 860 260" role="img" aria-label="Como te enquadrares no vídeo">${box(20,300,170,true,['✓ na horizontal','as duas mãos e o braço todo à vista'],person(165,118,.95),1)}${box(400,110,170,false,['✗ na vertical','o braço fica cortado'],person(60,110,.95),2)}${box(590,250,150,false,['✗ demasiado perto','não se vê a mão esquerda'],person(60,100,2.1),3)}</svg>`,{cap:b.cap||'Pousa o telemóvel ou o computador à altura da guitarra, a um metro e meio, com a luz à tua frente e não atrás de ti.',min:560})};

/* --- capotraste: a mesma forma, outro som --- */
F.capo=b=>{const cp=b.capos||[0,2,5],c0=cp.find(Boolean)||0,sq=b.seq||['G','C','D','G'],B=board({from:1,to:8,fw:70}),g=B.g+`<g class="cf-capo" style="transition:transform .6s cubic-bezier(.5,0,.3,1),opacity .3s;opacity:${c0?1:0};transform:translateX(${(c0-1)*70}px)"><rect x="${B.x0+B.fw*.5-9}" y="${B.top-20}" width="22" height="${5*B.gap+40}" rx="9" fill="#26211d" stroke="#d8d8d8" stroke-width="2"/>${t(B.x0+B.fw*.5+2,B.top-28,'capo',`font-size="15" text-anchor="middle" fill="${INK}" font-weight="700" ${serif}`)}</g>`;
  return figure(`<div class="cf-scroll"><svg viewBox="0 -24 ${B.W} ${B.H+24}" role="img" aria-label="Capotraste no braço">${g}</svg></div><div class="cf-capot"><div><small>tocas a forma de</small><b class="a">${sq[0]}</b></div><i>→</i><div><small>soa</small><b class="z">${LET[(LET.indexOf(sq[0])+c0)%12]} (capo ${c0})</b></div></div>`,
    {cap:b.cap||'Cada casa que o capotraste avança sobe tudo meio-tom. As formas da mão são sempre as mesmas.',anim:'capo',p:{seq:sq,capos:cp},play:true,label:cp.length>1?'ouvir as versões':'ouvir com o capo'})};
ANIM.capo=(el,sound,p,done)=>{const c=el.querySelector('.cf-capo'),a=el.querySelector('.a'),z=el.querySelector('.z'),n=p.seq.length;
  return steps(n*p.capos.length,1300,k=>{const cp=p.capos[Math.floor(k/n)],nm=p.seq[k%n],r=LET.indexOf(nm.match(/^[A-G]#?/)[0]);c.style.opacity=cp?1:0;if(cp)c.style.transform=`translateX(${(cp-1)*70}px)`;a.textContent=nm;z.textContent=LET[(r+cp)%12]+nm.replace(/^[A-G]#?/,'')+(cp?` (capo ${cp})`:' (sem capo)');
    if(sound)K.play(K.midisOf(CH[nm].f).map(m=>m+cp),{gap:.02})},{reps:1,loop:!sound,done})};

/* --- palm mute --- */
F.palmmute=b=>{const pane=(x,ok,ti,sub)=>`<g transform="translate(${x} 0)"><rect x="0" y="16" width="380" height="170" rx="8" fill="#c98d45"/><circle cx="70" cy="101" r="62" fill="#1b120b"/><rect x="262" y="34" width="30" height="134" rx="6" fill="#3b2416"/>${[1,2,3,4,5,6].map(s=>`<rect x="0" y="${52+(6-s)*20-strW(s)/2}" width="278" height="${strW(s)}" fill="${strC(s)}"/>`).join('')}
    <g transform="translate(${ok?250:150} 74)"><ellipse rx="34" ry="52" fill="url(#cfSkin)" stroke="#9a6a4a" stroke-width="2" transform="rotate(12)"/><path d="M-16 -30 Q-70 -44 -84 -18" fill="none" stroke="#d9a27c" stroke-width="20" stroke-linecap="round"/><path d="M-96 -20 l22 -6 l-6 22z" fill="${ROSE}"/></g>
    ${t(190,214,(ok?'✓ ':'✗ ')+ti,`font-size="19" text-anchor="middle" font-weight="700" fill="${ok?TEAL:ROSE}" ${serif}`)}${t(190,238,sub,`font-size="15.5" text-anchor="middle" fill="${DIM}" ${serif}`)}</g>`;
  return figure(`<svg viewBox="0 0 820 250" role="img" aria-label="Posição da mão no palm mute">${pane(10,true,'palma encostada ao cavalete','som curto e grave: “tchug tchug”')}${pane(430,false,'palma longe do cavalete','abafa demais: a nota desaparece')}</svg>`,{cap:b.cap||'No palm mute, o lado da palma pousa ao de leve nas cordas, mesmo junto ao cavalete.',min:560})};

/* --- círculo de quintas (carrega para ouvir) --- */
F.circulo=b=>{const M=['C','G','D','A','E','B','F#','D♭','A♭','E♭','B♭','F'],m=['Am','Em','Bm','F#m','C#m','G#m','D#m','B♭m','Fm','Cm','Gm','Dm'],sg=['0','1♯','2♯','3♯','4♯','5♯','6♯','5♭','4♭','3♭','2♭','1♭'],on=b.on||0;let g='';
  const P=(r,a)=>[230+r*Math.sin(a),230-r*Math.cos(a)],st=Math.PI/6;
  M.forEach((n,i)=>{const a=(i-.5)*st,z=(i+.5)*st,arc=(R,r,c,cls)=>{const [x1,y1]=P(R,a),[x2,y2]=P(R,z),[x3,y3]=P(r,z),[x4,y4]=P(r,a);return `<path class="${cls}" d="M${x1} ${y1}A${R} ${R} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r} ${r} 0 0 0 ${x4} ${y4}Z" fill="${c}" stroke="#c6d0ce" stroke-width="1.5"/>`};
    const [tx,ty]=P(182,i*st),[ux,uy]=P(122,i*st),[vx,vy]=P(82,i*st);
    g+=`<g class="cf-ck" data-i="${i}" data-ck="${i}" style="cursor:pointer">${arc(214,150,'#ffffff','o')}${arc(150,96,'#efe2c4','n')}${t(tx,ty+9,n,`font-size="28" text-anchor="middle" font-weight="700" font-family="Bricolage Grotesque,serif"`)}${t(ux,uy+6,m[i],`font-size="17" text-anchor="middle" ${serif}`)}${t(vx,vy+5,sg[i],`font-size="13" text-anchor="middle" ${serif}`)}</g>`});
  return figure(`<svg class="cf-circ" viewBox="0 0 460 460" role="img" aria-label="Círculo de quintas">${g}<text class="cf-ckt" x="230" y="236" text-anchor="middle" font-size="19" font-style="italic" ${serif}></text></svg>`,{cap:b.cap||'Por fora os acordes maiores, por dentro as relativas menores, ao centro os sustenidos ou bemóis. Uma tonalidade e as vizinhas dos dois lados dão os seis acordes que combinam com ela. Carrega numa hora do relógio.',anim:'circulo',p:{on},play:true,label:'ouvir as quintas'})};
const ckOn=(el,i)=>{el.querySelectorAll('.cf-ck').forEach((c,j)=>{c.classList.toggle('on',j===i);c.classList.toggle('nb',j===(i+1)%12||j===(i+11)%12)});el.querySelector('.cf-ckt').textContent=`em ${NOTE[(i*7)%12].replace('#','♯')} (${lt(i*7)})`};
ANIM.circulo=(el,sound,p,done)=>steps(12,sound?900:1500,i=>{ckOn(el,(p.on+i)%12);if(sound){const r=(p.on+i)*7%12,b=48+r-(r>7?12:0);K.play([b,b+7,b+12,b+16])}},{reps:1,loop:!sound,done});
document.addEventListener('click',e=>{const c=e.target.closest('[data-ck]');if(!c)return;const el=c.closest('.cf'),i=+c.dataset.ck;stopEl(el);ckOn(el,i);const r=i*7%12,b=48+r-(r>7?12:0);K.play([b,b+7,b+12,b+16],{gap:.02})});

/* ======================= PIANO ======================= */
const PK=()=>window.pianoKit;
const BLK=[1,3,6,8,10],isB=m=>BLK.includes(((m%12)+12)%12);
const SOL=['Dó','Dó♯','Ré','Ré♯','Mi','Fá','Fá♯','Sol','Sol♯','Lá','Lá♯','Si'];
const HC={r:ROSE,l:TEAL,g:GOLD,i:INK};
function kbd({from=48,to=72,x0=12,y0=14,ww=40,wh=170,labels='all',en=labels!=='none'}={}){
  if(isB(from))from--;if(isB(to))to++;  // começa e acaba sempre numa branca
  const wh2=[];for(let m=from;m<=to;m++)if(!isB(m))wh2.push(m);
  const bw=ww*.6,bh=wh*.62,X={};wh2.forEach((m,i)=>X[m]=x0+i*ww+ww/2);for(let m=from;m<=to;m++)if(isB(m))X[m]=X[m-1]+ww/2;
  let g=`<rect x="${x0-5}" y="${y0-8}" width="${wh2.length*ww+10}" height="${wh+14}" rx="5" fill="#14222b"/><rect x="${x0-5}" y="${y0-8}" width="${wh2.length*ww+10}" height="6" fill="${ROSE}" opacity=".55"/>`;
  wh2.forEach((m,i)=>{g+=`<rect class="pk w pk${m}" x="${x0+i*ww+1}" y="${y0}" width="${ww-2}" height="${wh}" rx="3"/>`;
    if(labels==='all'||(labels==='c'&&m%12===0))g+=t(X[m],y0+wh-12,SOL[m%12],`font-size="${ww<34?11:14}" text-anchor="middle" fill="${m%12===0?ROSE:DIM}" font-weight="${m%12===0?700:400}" font-family="Bricolage Grotesque,serif" pointer-events="none"`);
    if(en&&(labels==='all'||m%12===0))g+=t(X[m],y0+wh+19,LET[m%12],`font-size="13" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)});
  for(let m=from;m<=to;m++)if(isB(m))g+=`<rect class="pk b pk${m}" x="${X[m]-bw/2}" y="${y0}" width="${bw}" height="${bh}" rx="2"/>`;
  const ky=m=>isB(m)?y0+bh-18:y0+wh-(labels==='none'?24:44);
  return {g,W:x0*2+wh2.length*ww,H:y0+wh+(en?28:10),X,ky,y0,wh,bh,ww}}
const pdot=(K2,m,txt,c,cls='')=>dot(K2.X[m],K2.ky(m),txt,HC[c]||c||INK,K2.ww<34?11:13,cls);
function arcs(K2,list,y){let g='';(list||[]).forEach(([a,z,lab,c])=>{const xa=K2.X[a],xz=K2.X[z],col=HC[c]||c||GOLD;
  g+=`<path d="M${xa} ${y} Q${(xa+xz)/2} ${y+38} ${xz} ${y}" fill="none" stroke="${col}" stroke-width="2.2" marker-end="url(#cfArr)"/>`+(lab?t((xa+xz)/2,y+42,lab,`font-size="14" text-anchor="middle" fill="${col}" font-family="Bricolage Grotesque,serif" font-style="italic" font-weight="600"`):'')});return g}
function evsOf(b){if(b.ev)return b.ev;if(!b.seq)return null;const h=b.hand||'r';return b.seq.map((x,i)=>{const [m,f,d]=Array.isArray(x)?x:[x];return {[h]:[].concat(m),['f'+h]:f!=null?[].concat(f):[],d:d||1,v:(b.vols||[])[i],st:b.staccato}})}
function runKeys(el,sound,p,done,onStep){const kd=el.querySelector('.cf-kd'),beat=60000/p.bpm,n=p.ev.length,dur=i=>(p.ev[i].d||1)*beat;
  return steps(n,j=>j===0?dur(n-1)+(sound?0:700):dur(j-1),i=>{const e=p.ev[i];el.querySelectorAll('.pk.on').forEach(k=>k.classList.remove('on','on-l','on-r'));let h='';
    for(const hd of ['l','r'])(e[hd]||[]).forEach((m,k)=>{const r=el.querySelector('.pk'+m);if(r)r.classList.add('on','on-'+hd);const f=(e['f'+hd]||[])[k];if(f!=null&&p.K2.X[m]!=null)h+=pdot(p.K2,m,f,hd,'cf-pop')});
    (e.hl||[]).forEach(m=>{const r=el.querySelector('.pk'+m);if(r)r.classList.add('on','on-l')});  // baixo a segurar (sem tocar outra vez)
    if(kd)kd.innerHTML=h;if(onStep)onStep(i);
    if(sound){if(e.r&&e.r.length)PK().play(e.r,{dur:dur(i)/1000*(e.st?.35:.93),vol:e.v||1});if(e.l&&e.l.length)PK().play(e.l,{dur:(e.ld?e.ld*beat:dur(i))/1000*.95,vol:.9})}},{reps:sound?(p.reps||1):1,loop:!sound,done})}

/* --- teclado (genérico): notas marcadas, setas e sequência animada --- */
F.teclado=b=>{const K2=kbd({from:b.from||48,to:b.to||72,labels:b.labels||'all',ww:b.ww||40});let g=K2.g,H=K2.H;
  if(b.groups){for(let m=b.from||48;m<=(b.to||72);m++){const pc=m%12;
    if(pc===1&&K2.X[m+2]!=null)g+=`<path d="M${K2.X[m]-10} 6 L${K2.X[m]-10} -2 L${K2.X[m+2]+10} -2 L${K2.X[m+2]+10} 6" fill="none" stroke="${TEAL}" stroke-width="2.5"/>`+t((K2.X[m]+K2.X[m+2])/2,-8,'2',`font-size="15" text-anchor="middle" fill="${TEAL}" font-weight="700" font-family="Bricolage Grotesque,serif"`);
    if(pc===6&&K2.X[m+4]!=null)g+=`<path d="M${K2.X[m]-10} 6 L${K2.X[m]-10} -2 L${K2.X[m+4]+10} -2 L${K2.X[m+4]+10} 6" fill="none" stroke="${GOLD}" stroke-width="2.5"/>`+t((K2.X[m]+K2.X[m+4])/2,-8,'3',`font-size="15" text-anchor="middle" fill="${GOLD}" font-weight="700" font-family="Bricolage Grotesque,serif"`)}}
  (b.marks||[]).forEach(([m,txt,c])=>{if(K2.X[m]!=null)g+=pdot(K2,m,txt??'',c)});
  if(b.arcs){g+=arcs(K2,b.arcs,H+4);H+=56}
  if(b.central&&K2.X[60]!=null){g+=t(K2.X[60],H+14,'▲ Dó central',`font-size="15" text-anchor="middle" fill="${ROSE}" font-weight="700" font-family="Bricolage Grotesque,serif"`);H+=24}
  g+='<g class="cf-kd"></g>';const ev=evsOf(b);
  return figure(`<svg viewBox="0 ${b.groups?-30:0} ${K2.W} ${H+(b.groups?30:0)}" style="max-width:${Math.round(K2.W*1.3)}px;margin:0 auto;display:block" role="img" aria-label="Teclado">${g}</svg>`,
    {cap:b.cap||'',anim:ev?'teclado':'',p:{ev,bpm:b.bpm||80,K2,reps:b.reps},play:!!ev,label:b.label||'ouvir',min:b.min||0})};
ANIM.teclado=(el,sound,p,done)=>runKeys(el,sound,p,done);

/* --- pauta (clave de sol ou de fá) ligada ao teclado --- */
const DIA=[0,0,1,1,2,3,3,4,4,5,5,6],dOf=m=>(Math.floor(m/12)-1)*7+DIA[m%12];
const CLEF={sol:{ch:'𝄞',ref:30,size:80,dy:15},fa:{ch:'𝄢',ref:18,size:46,dy:-2}};
function staffSVG(notes,{clef='sol',time=true,bw=52,names=true,fingers=null,hl=true,bars=true,end=true,meter=4}={}){
  const C=CLEF[clef],gap=14,top=34,bot=top+4*gap,yd=d=>bot-(d-C.ref)*gap/2,x0=14,xs=x0+66+(time?30:0);let beats=0;
  const sp=d=>bw*(d<=.5?.72:d<1?.85:d<=1?1:d<=1.5?1.25:d<=2?1.5:d<=3?1.9:2.2);  // espaço de cada nota (não proporcional, como nas partituras)
  const barX=[];let xx=xs;const xsN=notes.map(([,d])=>{const x=xx+12;xx+=sp(d);beats+=d;if(beats%meter===0)barX.push(xx);return x});const W=xx+28;let g='';
  for(let k=0;k<5;k++)g+=`<line x1="${x0}" x2="${W-8}" y1="${top+k*gap}" y2="${top+k*gap}" stroke="${INK}" stroke-width="1.3"/>`;
  g+=`<line x1="${x0}" x2="${x0}" y1="${top}" y2="${bot}" stroke="${INK}" stroke-width="1.3"/>`;
  g+=t(x0+6,bot+C.dy,C.ch,`font-size="${C.size}" fill="${INK}" font-family="Noto Music,Segoe UI Symbol,Apple Symbols,Bravura,serif"`);
  if(time)g+=t(x0+80,top+gap*1.75,String(meter),`font-size="30" font-weight="700" text-anchor="middle" fill="${INK}" font-family="Bricolage Grotesque,serif"`)+t(x0+80,top+gap*3.75,'4',`font-size="30" font-weight="700" text-anchor="middle" fill="${INK}" font-family="Bricolage Grotesque,serif"`);
  if(bars)barX.slice(0,-1).forEach(x=>{g+=`<line x1="${x}" x2="${x}" y1="${top}" y2="${bot}" stroke="${INK}" stroke-width="1.3"/>`});
  g+=end?`<line x1="${W-14}" x2="${W-14}" y1="${top}" y2="${bot}" stroke="${INK}" stroke-width="1.3"/><line x1="${W-9}" x2="${W-9}" y1="${top}" y2="${bot}" stroke="${INK}" stroke-width="4"/>`
    :`<line x1="${W-9}" x2="${W-9}" y1="${top}" y2="${bot}" stroke="${INK}" stroke-width="1.3"/>`;
  const mid=C.ref+4;
  const REST={4:'𝄻',3:'𝄼',2:'𝄼',1:'𝄽',.5:'𝄾'};
  notes.forEach(([m,d],i)=>{const x=xsN[i];if(m==null){  // pausa
      const r=d>=4?t(x,top+gap*1.05,'▬',`font-size="18" text-anchor="middle" fill="${INK}"`):d>=2?t(x,top+gap*2+1,'▬',`font-size="18" text-anchor="middle" fill="${INK}"`)
        :t(x,top+gap*3.3,REST[d]||'𝄽',`font-size="${d<1?40:44}" text-anchor="middle" fill="${INK}" font-family="Noto Music,Segoe UI Symbol,Apple Symbols,serif"`);
      g+=`<g class="cf-nt">${r}${names?t(x,bot+48,'pausa',`font-size="12" text-anchor="middle" fill="${DIM}" font-style="italic" font-family="Bricolage Grotesque,serif"`):''}</g>`;return}
    const dd=dOf(m),y=yd(dd),filled=d<2,up=dd<mid;let n='';
    for(let L=C.ref-2;L>=dd;L-=2)n+=`<line x1="${x-14}" x2="${x+14}" y1="${yd(L)}" y2="${yd(L)}" stroke="${INK}" stroke-width="1.3"/>`;
    for(let L=C.ref+10;L<=dd;L+=2)n+=`<line x1="${x-14}" x2="${x+14}" y1="${yd(L)}" y2="${yd(L)}" stroke="${INK}" stroke-width="1.3"/>`;
    if(isB(m))n+=t(x-22,y+6,'♯',`font-size="20" text-anchor="middle" fill="${INK}" font-family="Segoe UI Symbol,serif"`);
    n+=`<ellipse cx="${x}" cy="${y}" rx="8.4" ry="6" transform="rotate(-22 ${x} ${y})" fill="${filled?INK:PAPER}" stroke="${INK}" stroke-width="2.2"/>`;
    if(d<4)n+=up?`<line x1="${x+7.6}" x2="${x+7.6}" y1="${y-2}" y2="${y-46}" stroke="${INK}" stroke-width="1.8"/>`:`<line x1="${x-7.6}" x2="${x-7.6}" y1="${y+2}" y2="${y+46}" stroke="${INK}" stroke-width="1.8"/>`;
    if(d===.5)n+=up?`<path d="M${x+7.6} ${y-46} q2 12 12 18 q6 6 1 18" fill="none" stroke="${INK}" stroke-width="2"/>`:`<path d="M${x-7.6} ${y+46} q2 -12 12 -18 q6 -6 1 -18" fill="none" stroke="${INK}" stroke-width="2"/>`;
    if(d===3||d===1.5)n+=`<circle cx="${x+15}" cy="${y-(dd%2?0:4)}" r="2.6" fill="${INK}"/>`;
    if(names)n+=t(x,bot+48,SOL[m%12],`font-size="14" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)+t(x,bot+63,lt(m),`font-size="13" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`);
    if(fingers&&fingers[i]!=null)n+=t(x,top-14,fingers[i],`font-size="14" text-anchor="middle" fill="${GOLD}" font-weight="700" font-family="Bricolage Grotesque,serif"`);
    g+=`<g class="cf-nt">${n}</g>`});
  return {g,W,H:bot+(names?72:40)}}
F.pauta=b=>{const notes=b.notes,rows=[];let cur=null,acc=0;  // linhas de 2 compassos (8 tempos), como numa partitura
  const mt=b.meter||4;notes.forEach((n,i)=>{if(!cur||acc>=mt*2){cur={n:[],f:[]};rows.push(cur);acc=0}cur.n.push(n);cur.f.push(b.fingers?b.fingers[i]:null);acc+=n[1]});
  const Ss=rows.map((r,i)=>staffSVG(r.n,{clef:b.clef||'sol',time:i===0&&b.time!==false,bars:b.time!==false,bw:b.bw||52,fingers:b.fingers?r.f:null,end:i===rows.length-1,meter:mt,names:b.names!==false})),mW=Math.max(...Ss.map(S=>S.W));
  const ms=notes.map(n=>n[0]).filter(m=>m!=null),lo=Math.min(...ms),hi=Math.max(...ms),from=b.from||lo-(lo%12),to=b.to||Math.max(hi-(hi%12)+11,from+11);
  const K2=kbd({from,to,labels:'all',ww:34,wh:130});const h=b.hand||(b.clef==='fa'?'l':'r');
  const ev=notes.map(([m,d],i)=>({[h]:m==null?[]:[m],v:(b.vols||[])[i],['f'+h]:b.fingers&&b.fingers[i]!=null?[b.fingers[i]]:[],d}));
  return figure(`<div class="cf-scroll">${Ss.map(S=>`<svg class="cf-staff" viewBox="0 0 ${S.W} ${S.H}" style="width:${(S.W/mW*100).toFixed(1)}%;max-width:${Math.round(S.W*1.35)}px;min-width:${Math.round(Math.min(S.W,560)*S.W/mW)}px;display:block" role="img" aria-label="Pauta">${S.g}</svg>`).join('')}</div>
    ${b.kb===false?'':`<svg class="cf-kb" viewBox="0 0 ${K2.W} ${K2.H}" style="max-width:${Math.round(Math.min(620,K2.W*1.45))}px" role="img" aria-label="Teclado">${K2.g}<g class="cf-kd"></g></svg>`}`,
    {cap:b.cap??'Cada nota acende na pauta e no teclado ao mesmo tempo.',anim:b.still?'':'pauta',p:{ev,bpm:b.bpm||84,K2},play:!b.still,label:b.label||'ouvir e ver',cls:'cf-pautafig'})};
ANIM.pauta=(el,sound,p,done)=>{const ns=el.querySelectorAll('.cf-nt'),sc=el.querySelector('.cf-scroll');
  return runKeys(el,sound,p,done,i=>{ns.forEach((n,j)=>n.classList.toggle('on',j===i));const n=ns[i];
    if(n&&sc&&sc.scrollWidth>sc.clientWidth){const r=n.getBoundingClientRect(),s=sc.getBoundingClientRect();if(r.left<s.left||r.right>s.right-40)sc.scrollLeft+=r.left-s.left-60}})};

/* --- figuras rítmicas: quanto dura cada nota --- */
F.figuras=b=>{const rows=[['Semibreve',4,'4 tempos'],['Mínima',2,'2 tempos'],['Semínima',1,'1 tempo'],['Colcheia',.5,'½ tempo']];let g='';
  rows.forEach(([n,d,tx],r)=>{const y=58+r*84,x=58,up=true;let s='';
    s+=`<ellipse cx="${x}" cy="${y}" rx="10" ry="7.2" transform="rotate(-22 ${x} ${y})" fill="${d<2?INK:PAPER}" stroke="${INK}" stroke-width="2.4"/>`;
    if(d<4)s+=`<line x1="${x+9}" x2="${x+9}" y1="${y-2}" y2="${y-52}" stroke="${INK}" stroke-width="2"/>`;
    if(d===.5)s+=`<path d="M${x+9} ${y-52} q2 13 13 20 q7 7 1 20" fill="none" stroke="${INK}" stroke-width="2.2"/>`;
    s+=t(104,y-6,n,`font-size="22" fill="${INK}" font-family="Bricolage Grotesque,serif" font-weight="700" font-style="italic"`)+t(104,y+16,tx,`font-size="15" fill="${DIM}" font-family="Bricolage Grotesque,serif"`);
    for(let k=0;k<4;k++)s+=`<rect x="${250+k*92}" y="${y-22}" width="88" height="40" fill="#ffffff" stroke="${LINE}"/>`+t(250+k*92+44,y+5,k+1,`font-size="15" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`);
    const per=d,cnt=4/d;for(let k=0;k<cnt;k++)s+=`<rect class="cf-fb" x="${250+k*per*92+3}" y="${y-18}" width="${per*92-6}" height="32" rx="${per<1?10:4}" fill="${GOLD}" opacity=".18"/>`;
    g+=`<g class="cf-fr" data-d="${d}">${s}</g>`});
  return figure(`<svg viewBox="0 0 640 380" role="img" aria-label="Figuras rítmicas">${g}</svg>`,
    {cap:b.cap||'Num compasso de 4 tempos cabem: 1 semibreve, 2 mínimas, 4 semínimas ou 8 colcheias. A barra dourada mostra quanto tempo a tecla fica carregada.',anim:'figuras',p:{bpm:b.bpm||80},play:true,label:'ouvir as quatro'})};
ANIM.figuras=(el,sound,p,done)=>{const rows=[...el.querySelectorAll('.cf-fr')],beat=60000/p.bpm;let alive=true,tm=[];
  const cycle=()=>{let t0=0;rows.forEach(r=>{const d=+r.dataset.d,bars=[...r.querySelectorAll('.cf-fb')];
      tm.push(setTimeout(()=>{if(!alive)return;rows.forEach(x=>x.classList.toggle('act',x===r));bars.forEach(x=>x.classList.remove('on'))},t0));
      bars.forEach((x,k)=>tm.push(setTimeout(()=>{if(!alive)return;x.classList.add('on');if(sound)PK().play([67],{dur:d*beat/1000*.92})},t0+k*d*beat)));
      for(let k=0;k<4;k++)tm.push(setTimeout(()=>{if(alive&&sound)click(k?0:1)},t0+k*beat));t0+=4*beat+500});
    tm.push(setTimeout(()=>{if(!alive)return;rows.forEach(x=>x.classList.remove('act'));if(sound){alive=false;done()}else cycle()},t0+300))};
  cycle();return()=>{alive=false;tm.forEach(clearTimeout)}};

/* --- tríades no teclado: contar meios-tons --- */
F.triade=b=>{const types=b.types||[['maior',4],['menor',3]],root=b.root||60;
  const rows=types.map(([nm,third],r)=>{const K2=kbd({from:root,to:root+11,labels:'all',ww:38,wh:130,y0:30});const ch=[root,root+third,root+7];
    let g=K2.g+t(8,18,`${SOL[root%12]} ${nm} (${lt(root)}${third===3?'m':''}): ${third} + ${7-third} meios-tons`,`font-size="18" fill="${INK}" font-family="Bricolage Grotesque,serif" font-weight="700" font-style="italic"`);
    ch.forEach((m,i)=>g+=pdot(K2,m,['1','3','5'][i],i===1?(third===4?GOLD:TEAL):ROSE));
    g+=`<g class="cf-kd"></g>`;return {g,K2,ch,third}});
  return figure(rows.map(r=>`<svg viewBox="0 0 ${r.K2.W} ${r.K2.H+20}" class="cf-tri" style="max-width:${Math.round(r.K2.W*1.25)}px;margin:0 auto;display:block" role="img" aria-label="Acorde">${r.g}</svg>`).join(''),
    {cap:b.cap||'1 = fundamental, 3 = terceira, 5 = quinta. Maior: 4 meios-tons + 3. Menor: 3 + 4. A quinta é igual nos dois — só a terceira muda.',anim:'triade',p:{rows:rows.map(r=>({ch:r.ch,third:r.third,K2:r.K2}))},play:true,label:'ouvir e contar'})};
ANIM.triade=(el,sound,p,done)=>{const svgs=el.querySelectorAll('.cf-tri');const seq=[];
  p.rows.forEach((r,ri)=>{const [a,b,c]=r.ch;for(let m=a;m<=c;m++)seq.push({ri,m,cnt:m<=b?m-a:m-b,part:m<=b?0:1});seq.push({ri,chord:true})});
  return steps(seq.length,k=>seq[(k-1+seq.length)%seq.length].chord?1400:300,k=>{const s=seq[k],sv=svgs[s.ri],r=p.rows[s.ri],kd=sv.querySelector('.cf-kd');
    el.querySelectorAll('.pk.on').forEach(x=>x.classList.remove('on','on-r'));el.querySelectorAll('.cf-kd').forEach(x=>x.innerHTML='');
    if(s.chord){r.ch.forEach(m=>sv.querySelector('.pk'+m).classList.add('on','on-r'));if(sound)PK().play(r.ch,{dur:1.2});return}
    sv.querySelector('.pk'+s.m).classList.add('on');if(s.cnt)kd.innerHTML=`<g class="cf-pop">${dot(r.K2.X[s.m],r.K2.y0-14,s.cnt,s.part?GOLD:TEAL,11)}</g>`;if(sound)PK().play([s.m],{dur:.26,vol:.7})},{reps:1,loop:!sound,done})};

/* --- cartões de acordes no teclado (carrega para ouvir) --- */
F['acordes-piano']=b=>`<div class="cf-chords cf-pchords">${b.chords.map(([n,ms,fs,how])=>{const lo=Math.min(...ms),hi=Math.max(...ms);let from=lo-1,to=hi+1;while(from%12!==0&&from%12!==5)from--;while(to%12!==4&&to%12!==11)to++;  // começa em Dó/Fá, acaba em Mi/Si, com o acorde todo lá dentro
  const K2=kbd({from,to,labels:'none',ww:22,wh:96,y0:8});
  let g=K2.g;ms.forEach((m,i)=>{g=g.replace(`class="pk ${isB(m)?'b':'w'} pk${m}"`,`class="pk ${isB(m)?'b':'w'} pk${m} on on-${b.hand||'r'}"`);g+=pdot(K2,m,fs?fs[i]:'',b.hand||'r')});
  return `<button class="cf-chord cf-pc2" type="button" data-ms="${ms.join(',')}" aria-label="ouvir ${esc(n)}"><b>${esc(n)}</b><svg viewBox="0 0 ${K2.W} ${K2.H}">${g}</svg><small>${how||ms.map(m=>SOL[m%12]).join(' · ')}</small><span class="cf-hint">${PLAY} ouvir</span></button>`}).join('')}</div>`;
document.addEventListener('click',e=>{const c=e.target.closest('.cf-pc2');if(c&&PK()){PK().play(c.dataset.ms.split(',').map(Number),{dur:1.6});c.classList.add('hit');setTimeout(()=>c.classList.remove('hit'),300)}});

/* --- mãos ao piano: numeração dos dedos --- */
F['maos-piano']=b=>{let g=hand(190,170,true,['2','3','4','5','1'],'Mão esquerda')+hand(560,170,false,['2','3','4','5','1'],'Mão direita');
  const sm=`font-size="15" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`;
  g+=t(375,318,'Nas duas mãos: 1 polegar · 2 indicador · 3 médio · 4 anelar · 5 mindinho',sm)+t(375,338,'(vistas por cima, pousadas no teclado)',sm);
  return figure(`<svg viewBox="0 0 760 350" role="img" aria-label="Numeração dos dedos no piano">${g}</svg>`,{cap:b.cap||'No piano os dedos contam-se a partir do polegar, que é o 1 — em ambas as mãos. Os números por cima das notas nas partituras são estes.'})};

/* --- postura ao piano (vista de lado) e mão em concha --- */
F['postura-piano']=b=>{const S='#6b5340',lab=(x,y,tx,ty,s,a='start')=>`<line x1="${x}" y1="${y}" x2="${tx}" y2="${ty-5}" stroke="${GOLD}" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="3.5" fill="${GOLD}"/>`+t(tx+(a==='end'?-4:4),ty,s,`font-size="15.5" text-anchor="${a}" fill="${INK}" font-family="Bricolage Grotesque,serif"`);
  let g=`<line x1="20" y1="392" x2="640" y2="392" stroke="${LINE}" stroke-width="2"/>`;
  g+=`<rect x="70" y="262" width="160" height="16" rx="3" fill="#3b2616"/><rect x="82" y="278" width="10" height="114" fill="#3b2616"/><rect x="208" y="278" width="10" height="114" fill="#3b2616"/>`;
  g+=`<rect x="440" y="120" width="190" height="272" rx="4" fill="#14222b"/><rect x="392" y="236" width="70" height="20" rx="2" fill="#ffffff" stroke="#14222b" stroke-width="2"/><rect x="392" y="230" width="58" height="8" fill="#14222b"/>`;
  g+=`<g stroke="${S}" stroke-linecap="round" fill="none"><line x1="160" y1="252" x2="185" y2="140" stroke-width="40"/><line x1="160" y1="262" x2="290" y2="262" stroke-width="32"/>
     <line x1="290" y1="262" x2="306" y2="378" stroke-width="26"/><line x1="300" y1="384" x2="342" y2="384" stroke-width="14"/></g>`;
  g+=`<circle cx="196" cy="92" r="32" fill="${S}"/>`;
  g+=`<g stroke="url(#cfSkin)" stroke-linecap="round" fill="none"><line x1="190" y1="156" x2="232" y2="238" stroke-width="22"/><line x1="232" y1="238" x2="384" y2="232" stroke-width="18"/></g>
     <path d="M378 224 Q404 214 414 238" fill="none" stroke="#d9a27c" stroke-width="13" stroke-linecap="round"/>`;
  g+=lab(232,238,120,330,'cotovelo à altura do teclado','end')+lab(300,232,300,180,'antebraço paralelo ao chão')+lab(408,232,470,90,'pulso solto, nem caído nem levantado')
    +lab(175,190,40,160,'costas direitas,','start')+t(44,178,'um pouco para a frente',`font-size="15.5" fill="${INK}" font-family="Bricolage Grotesque,serif"`)
    +lab(120,262,30,240,'metade da frente do banco')+lab(330,384,360,350,'pés assentes no chão');
  g+=`<g transform="translate(660 120)"><rect x="0" y="0" width="230" height="250" rx="6" fill="#ffffff" stroke="${LINE}"/>
     <rect x="20" y="186" width="190" height="20" fill="#ffffff" stroke="#c0cbca"/><rect x="20" y="178" width="190" height="8" fill="#14222b"/>
     <circle cx="112" cy="132" r="40" fill="none" stroke="${GOLD}" stroke-width="2" stroke-dasharray="6 5"/>
     <path d="M30 96 Q60 70 110 78 Q160 88 170 132 Q174 160 166 184" fill="none" stroke="url(#cfSkin)" stroke-width="22" stroke-linecap="round"/>
     <path d="M30 96 Q60 70 110 78 Q160 88 170 132 Q174 160 166 184" fill="none" stroke="#9a6a4a" stroke-width="1.5" stroke-dasharray="0" opacity=".5"/>
     ${t(115,30,'mão em concha',`font-size="20" text-anchor="middle" fill="${INK}" font-family="Bricolage Grotesque,serif" font-weight="700" font-style="italic"`)}
     ${t(115,232,'como se segurasses uma bola;',`font-size="14" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)}
     ${t(115,246,'toca com a ponta do dedo',`font-size="14" text-anchor="middle" fill="${DIM}" font-family="Bricolage Grotesque,serif"`)}</g>`;
  return figure(`<svg viewBox="0 0 900 400" role="img" aria-label="Postura ao piano">${g}</svg>`,{cap:b.cap||'Senta-te de frente para o Dó central, à distância de ter os cotovelos ligeiramente à frente do corpo.',min:620})};

/* --- piano de cauda (página do curso de piano) --- */
function grand(){  // piano de cauda visto de cima: caixa, tampo harmónico, cordas, ponte, harpa de ferro, estante e teclado
  const body='M30 560 L330 560 L330 430 C330 350 230 320 205 240 C190 190 200 70 140 40 C100 22 46 30 36 62 Z';
  const inner='M48 548 L314 548 L314 436 C314 366 222 334 194 256 C178 208 188 92 136 60 C104 44 62 50 54 76 Z';let g='';
  g+=`<defs><linearGradient id="cfSb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0b66a"/><stop offset="1" stop-color="#b07a35"/></linearGradient></defs>`;
  g+=`<path d="${body}" fill="#14222b" stroke="#0c0906" stroke-width="4"/><path d="${inner}" fill="url(#cfSb)"/><path d="${inner}" fill="none" stroke="#3a2a1a" stroke-width="2"/>`;
  for(let i=0;i<16;i++){const x=64+i*15.5;g+=`<line x1="${x}" y1="500" x2="${x*0.55+40}" y2="${82+i*13}" stroke="#f3e7c9" stroke-width="${i<5?1.6:1.1}" opacity=".85"/>`}
  g+=`<path d="M86 468 C150 420 200 400 296 404" fill="none" stroke="#6b3f18" stroke-width="5" stroke-linecap="round"/>`;  // ponte
  g+=`<path d="M74 120 C66 200 70 300 110 380" fill="none" stroke="#6b3f18" stroke-width="4" stroke-linecap="round" opacity=".8"/>`;
  g+=`<path d="M50 548 L314 548 L314 492 C250 480 140 478 50 492 Z" fill="#c9a24a" stroke="#2450b5" stroke-width="2"/>`;  // harpa (ferro dourado)
  for(let i=0;i<9;i++)g+=`<circle cx="${76+i*28}" cy="514" r="7" fill="#2450b5" opacity=".75"/>`;
  g+=`<rect x="92" y="528" width="180" height="14" rx="3" fill="#0c0906"/>`;  // estante
  g+=`<rect x="30" y="560" width="300" height="46" fill="#0c0906"/>`;
  for(let i=0;i<20;i++)g+=`<rect x="${36+i*14.4}" y="566" width="13" height="36" rx="1.5" fill="#ffffff"/>`;
  for(let i=0;i<20;i++)if([0,1,3,4,5].includes(i%7))g+=`<rect x="${36+i*14.4+9.5}" y="566" width="8" height="22" fill="#0c0906"/>`;
  return `<svg viewBox="0 0 360 620" role="img" aria-label="Piano">${g}</svg>`}

/* ---------- capas das aulas ---------- */
const covCh=(...N)=>N.map((c,i)=>{const w=118,x=210-(N.length*(w+14)-14)/2+i*(w+14);return `<rect x="${x}" y="14" width="${w}" height="152" rx="8" fill="#fff"/>`+chordSVG(c,{notes:false}).replace('<svg ',`<svg x="${x+4}" y="18" width="${w-8}" height="144" `)}).join('');
const COV={
 'primeiros-passos':()=>`<g transform="translate(18 8) scale(.42)">${guitar(false)}</g>`,
 'postura':()=>`<g transform="translate(205 85)"><path d="M0 -58 C 40 -58 52 -34 40 -6 C 30 18 12 44 0 56 C -12 44 -30 18 -40 -6 C -52 -34 -40 -58 0 -58Z" fill="url(#cfPick)" stroke="#5a2d0b" stroke-width="2"/></g>${t(90,110,'↓',`font-size="64" fill="#f7faf9" text-anchor="middle" font-family="Bricolage Grotesque,serif"`)}${t(320,110,'↑',`font-size="64" fill="#f7faf9" text-anchor="middle" font-family="Bricolage Grotesque,serif"`)}`,
 'mao-esquerda':()=>{const B=board({from:1,to:4,fw:70,x0:40,top:28,gap:20,names:false,nums:false});let g=B.g;[[6,1],[5,2],[4,3],[3,4]].forEach(([s,f],i)=>{const [x,y]=B.pos(s,f);g+=dot(x,y,f,ROSE,10)});return `<g transform="translate(40 18)">${g}</g>`},
 'primeiros-acordes':()=>covCh('Em','Am'),
 'acordes-maiores':()=>covCh('D','A','E'),
 'ritmo':()=>['↓','·','↓','↑','·','↑','↓','↑'].map((a,i)=>`<g transform="translate(${50+i*42} 90)"><rect x="-17" y="-30" width="34" height="52" rx="4" fill="${a==='·'?'none':'#f7faf9'}" stroke="#f7faf9" stroke-opacity=".6"/>${t(0,4,a,`font-size="24" text-anchor="middle" fill="${a==='·'?'#f7faf9':INK}" font-family="Bricolage Grotesque,serif"`)}</g>`).join(''),
 'sol-e-do':()=>covCh('G','C'),
 'primeira-cancao':()=>['I','V','vi','IV'].map((r,i)=>`<g transform="translate(${70+i*90} 92)"><circle r="34" fill="#f7faf9"/>${t(0,10,r,`font-size="30" text-anchor="middle" fill="${INK}" font-family="Bricolage Grotesque,serif" font-weight="700" font-style="italic"`)}</g>`).join(''),
 'pentatonica':()=>{const B=board({from:4,to:8,fw:62,x0:40,top:28,gap:20,names:false,nums:false});let g=B.g;[[6,5],[6,8],[5,5],[5,7],[4,5],[4,7],[3,5],[3,7],[2,5],[2,8],[1,5],[1,8]].forEach(([s,f])=>{const[x,y]=B.pos(s,f);g+=dot(x,y,'',LET[midiOf(s,f)%12]==='A'?ROSE:'#f7faf9',8)});return `<g transform="translate(40 18)">${g}</g>`},
 'dedilhado':()=>{let g='';for(let s=1;s<=6;s++)g+=`<rect x="40" y="${36+(s-1)*20}" width="340" height="${strW(s)}" fill="${strC(s)}"/>`;
   [['p',6,90],['i',3,160],['m',2,230],['a',1,300]].forEach(([l,s,x])=>g+=dot(x,36+(s-1)*20,l,l==='p'?GOLD:ROSE,13));return g},
 'power-chords':()=>covCh('G5','C5'),
 'pestana':()=>covCh('F','Bm'),
 'escala-maior':()=>{let g='';['T','T','M','T','T','T','M'].forEach((x,i)=>g+=`<g transform="translate(${54+i*52} 90)"><circle r="22" fill="${x==='M'?ROSE:'#f7faf9'}"/>${t(0,8,x,`font-size="22" text-anchor="middle" fill="${x==='M'?'#fff':INK}" font-family="Bricolage Grotesque,serif" font-weight="700"`)}</g>`);return g},
 'pentatonica-formas':()=>{let g='';PSH.slice(0,5).forEach((sh,k)=>g+=`<rect x="${30+k*72}" y="40" width="84" height="100" rx="8" fill="${sh.c}" opacity=".75" stroke="#f7faf9" stroke-opacity=".5"/>`+t(72+k*72,100,sh.n,`font-size="30" text-anchor="middle" fill="#fff" font-family="Bricolage Grotesque,serif" font-weight="700"`));return g},
 'tecnicas-solo':()=>['5h7','7p5','5/7','7b9'].map((x,i)=>`<g transform="translate(${62+i*98} 90)"><rect x="-42" y="-26" width="84" height="52" rx="4" fill="#f7faf9"/>${t(0,9,x,`font-size="24" text-anchor="middle" fill="${INK}" font-family="ui-monospace,Consolas,monospace" font-weight="700"`)}</g>`).join(''),
 'projeto-final':()=>{let g='';PSH.slice(0,3).forEach((sh,k)=>g+=`<rect x="${60+k*40}" y="${30+k*14}" width="150" height="110" rx="8" fill="${sh.c}" opacity=".7"/>`);return g+t(330,110,'12',`font-size="64" text-anchor="middle" fill="#f7faf9" font-family="Bricolage Grotesque,serif" font-weight="700" font-style="italic"`)},
 'o-teclado':()=>{const K2=kbd({from:48,to:71,labels:'none',ww:24,wh:110,x0:42,y0:40});let g=K2.g;[48,60].forEach(m=>g+=pdot(K2,m,'',ROSE));return g},
 'postura-piano':()=>{const K2=kbd({from:60,to:76,labels:'none',ww:30,wh:110,x0:60,y0:40});let g=K2.g;[60,62,64,65,67].forEach((m,i)=>g+=pdot(K2,m,i+1,ROSE));return g},
 'posicao-de-do':()=>{const K2=kbd({from:60,to:71,labels:'none',ww:40,wh:120,x0:70,y0:30});let g=K2.g;[60,62,64,65,67].forEach((m,i)=>g=g.replace(`pk w pk${m}"`,`pk w pk${m} on on-r"`)+pdot(K2,m,i+1,ROSE));return g},
 'ler-pauta':()=>{const S=staffSVG([[60,1],[62,1],[64,1],[65,1],[67,4]],{names:false});return `<g transform="translate(40 10) scale(1.1)" class="cf-inv">${S.g}</g>`},
 'primeira-melodia':()=>{const S=staffSVG([[64,1],[64,1],[65,1],[67,1],[67,1],[65,1]],{names:false,time:false});return `<g transform="translate(40 10) scale(1.1)" class="cf-inv">${S.g}</g>`},
 'mao-esquerda-piano':()=>{const S=staffSVG([[48,1],[50,1],[52,1],[53,1],[55,4]],{clef:'fa',names:false});return `<g transform="translate(40 10) scale(1.1)" class="cf-inv">${S.g}</g>`},
 'acordes-piano':()=>{const K2=kbd({from:60,to:76,labels:'none',ww:30,wh:120,x0:60,y0:30});let g=K2.g;[60,64,67].forEach((m,i)=>g=g.replace(`pk w pk${m}"`,`pk w pk${m} on on-r"`)+pdot(K2,m,[1,3,5][i],ROSE));return g},
 'maos-juntas':()=>{const K2=kbd({from:48,to:71,labels:'none',ww:24,wh:110,x0:42,y0:40});let g=K2.g;[48,52,55].forEach(m=>g=g.replace(`pk w pk${m}"`,`pk w pk${m} on on-l"`));[64,65,67].forEach(m=>g=g.replace(`pk w pk${m}"`,`pk w pk${m} on on-r"`));return g},
 'escala-de-do':()=>{const K2=kbd({from:60,to:72,labels:'none',ww:36,wh:110,x0:52,y0:20});let g=K2.g;[60,62,64,65,67,69,71,72].forEach((m,i)=>g+=pdot(K2,m,[1,2,3,1,2,3,4,5][i],i===3?GOLD:ROSE));return g+arcs(K2,[[64,65,'',GOLD]],142)},
 'notas-braco':()=>{const B=board({from:1,to:5,fw:68,x0:40,top:28,gap:20,names:false,nums:false});let g=B.g;[[6,1,'F'],[6,3,'G'],[5,3,'C'],[5,5,'D'],[4,2,'E']].forEach(([s,f,l])=>{const [x,y]=B.pos(s,f);g+=dot(x,y,l,s===6?ROSE:INK,10)});return `<g transform="translate(40 18)">${g}</g>`},
 'escala-menor':()=>['Lá','Si','Dó','Ré','Mi','Fá','Sol','Lá'].map((n,i)=>`<g transform="translate(${50+i*46} ${120-i*10})"><circle r="17" fill="${i%7===0?ROSE:'#f7faf9'}"/>${t(0,5,n,`font-size="13" text-anchor="middle" fill="${i%7===0?'#fff':INK}" font-family="Bricolage Grotesque,serif" font-weight="700"`)}</g>`).join(''),
 'campo-harmonico':()=>['I','ii','iii','IV','V','vi','vii°'].map((r,i)=>`<g transform="translate(${46+i*55} 90)"><rect x="-24" y="-30" width="48" height="60" rx="5" fill="${[0,3,4].includes(i)?'#f7faf9':'#cdbb94'}"/>${t(0,9,r,`font-size="22" text-anchor="middle" fill="${INK}" font-family="Bricolage Grotesque,serif" font-weight="700"`)}</g>`).join(''),
 'capotraste':()=>{const B=board({from:1,to:5,fw:68,x0:40,top:28,gap:20,names:false,nums:false});return `<g transform="translate(40 18)">${B.g}<rect x="${B.pos(6,2)[0]-9}" y="20" width="18" height="${5*20+16}" rx="7" fill="#14222b" stroke="#c9a24a" stroke-width="2"/></g>`},
 'ritmo-pausas':()=>{const S=staffSVG([[60,1],[null,1],[64,2],[67,3]],{names:false,meter:3});return `<g transform="translate(40 10) scale(1.1)" class="cf-inv">${S.g}</g>`},
 'sustenidos-bemois':()=>t(140,122,'♯',`font-size="110" text-anchor="middle" fill="#f7faf9" font-family="Segoe UI Symbol,serif"`)+t(280,122,'♭',`font-size="110" text-anchor="middle" fill="#c9a24a" font-family="Segoe UI Symbol,serif"`),
 'dinamicas':()=>['pp','p','mf','f','ff'].map((d,i)=>t(60+i*75,110,d,`font-size="${26+i*9}" text-anchor="middle" fill="#f7faf9" font-style="italic" font-weight="700" font-family="Bricolage Grotesque,serif"`)).join(''),
 'escala-menor-piano':()=>{const K2=kbd({from:57,to:71,labels:'none',ww:28,wh:120,x0:0,y0:0});let g=K2.g;[57,59,60,62,64,65,67,69].forEach(m=>{g=g.replace(`class="pk w pk${m}"`,`class="pk w pk${m} on on-r"`)});return `<g transform="translate(${(420-K2.W)/2} 26)">${g}</g>`},
 'acompanhar':()=>['C','G','Am','F'].map((r,i)=>`<g transform="translate(${70+i*92} 92)"><rect x="-38" y="-32" width="76" height="64" rx="6" fill="#f7faf9"/>${t(0,11,r,`font-size="30" text-anchor="middle" fill="${INK}" font-family="Bricolage Grotesque,serif" font-weight="700"`)}</g>`).join(''),
 'blues':()=>{let g='';['A7','A7','A7','A7','D7','D7','A7','A7','E7','D7','A7','E7'].forEach((c,i)=>{const x=40+(i%4)*84,y=22+Math.floor(i/4)*46;g+=`<rect x="${x}" y="${y}" width="78" height="40" rx="3" fill="#f7faf9" opacity="${c==='A7'?1:.75}"/>`+t(x+39,y+27,c,`font-size="19" text-anchor="middle" fill="${INK}" font-family="Bricolage Grotesque,serif" font-weight="700"`)});return g}};
/* capas das aulas de teoria (iguais nos dois cursos) */
const CT={
 tons:()=>{const nm=['Dó','','Ré','','Mi','Fá','','Sol','','Lá','','Si','Dó'];let g=`<line x1="30" x2="390" y1="100" y2="100" stroke="#f7faf9" stroke-width="2"/>`;
   nm.forEach((n,i)=>{const x=30+i*30;g+=`<line x1="${x}" x2="${x}" y1="${n?84:92}" y2="100" stroke="#f7faf9" stroke-width="${n?2.4:1.4}"/>`+(n?t(x,130,n,`font-size="14" text-anchor="middle" fill="${[4,5,11,12].includes(i)?'#c9a24a':'#f7faf9'}" font-family="Bricolage Grotesque,serif" font-weight="700"`):'')});
   return g+t(210,60,'meio-tom · tom',`font-size="26" text-anchor="middle" fill="#f7faf9" font-style="italic" font-family="Bricolage Grotesque,serif" font-weight="700"`)},
 int:()=>{let g='';[['2ª',2],['3ª',4],['5ª',7],['8ª',12]].forEach(([l,n],i)=>{const x=40+i*95,w=Math.min(80,n*7);g+=`<circle cx="${x}" cy="120" r="9" fill="#f7faf9"/><circle cx="${x+w}" cy="${120-n*5}" r="9" fill="${ROSE}" stroke="#f7faf9"/><path d="M${x} 108 Q${x+w/2} ${70-n*4} ${x+w} ${108-n*5}" fill="none" stroke="#c9a24a" stroke-width="2"/>`+t(x+w/2,160,l,`font-size="22" text-anchor="middle" fill="#f7faf9" font-family="Bricolage Grotesque,serif" font-weight="700"`)});return g},
 tri:()=>{let g='';[['5','#f7faf9',40],['3','#c9a24a',90],['1',ROSE,140]].forEach(([n,c,y])=>g+=`<g transform="translate(210 ${y})"><circle r="22" fill="${c}"/>${t(0,8,n,`font-size="24" text-anchor="middle" fill="${c===ROSE?'#fff':INK}" font-family="Bricolage Grotesque,serif" font-weight="700"`)}</g>`);
   return g+t(100,100,'maior',`font-size="22" text-anchor="middle" fill="#f7faf9" font-style="italic" font-family="Bricolage Grotesque,serif"`)+t(320,100,'menor',`font-size="22" text-anchor="middle" fill="#c9a24a" font-style="italic" font-family="Bricolage Grotesque,serif"`)},
 set:()=>['7','maj7','m7','m7♭5','°7'].map((x,i)=>`<g transform="translate(${50+i*80} ${90+(i%2?16:-16)})"><rect x="-34" y="-24" width="68" height="48" rx="5" fill="${i===0?'#c9a24a':'#f7faf9'}"/>${t(0,8,x,`font-size="22" text-anchor="middle" fill="${INK}" font-family="Bricolage Grotesque,serif" font-weight="700"`)}</g>`).join(''),
 cir:()=>{const ks=['C','G','D','A','E','B','F♯','D♭','A♭','E♭','B♭','F'];let g=`<circle cx="210" cy="90" r="70" fill="none" stroke="#c9a24a" stroke-width="1.5"/>`;
   ks.forEach((k,i)=>{const a=(i/12)*2*Math.PI-Math.PI/2,x=210+70*Math.cos(a),y=90+70*Math.sin(a);g+=`<circle cx="${x}" cy="${y}" r="14" fill="${i===0?ROSE:'#f7faf9'}"/>`+t(x,y+5,k,`font-size="13" text-anchor="middle" fill="${i===0?'#fff':INK}" font-family="Bricolage Grotesque,serif" font-weight="700"`)});return g},
 men:()=>['natural','harmónica','melódica'].map((n,i)=>`<g transform="translate(0 ${42+i*48})"><rect x="60" y="-20" width="300" height="36" rx="5" fill="${i===1?'#c9a24a':'#f7faf9'}" opacity="${1-i*.12}"/>${t(210,6,'Lá menor '+n,`font-size="20" text-anchor="middle" fill="${INK}" font-family="Bricolage Grotesque,serif" font-weight="700" font-style="italic"`)}</g>`).join(''),
 mod:()=>['lídio','jónio','mixolídio','dórico','eólio','frígio','lócrio'].map((n,i)=>{const c=Math.round(243-i*26);return `<g transform="translate(${42+i*56} 90)"><rect x="-25" y="-56" width="50" height="112" rx="4" fill="rgb(${c},${Math.round(c*.96)},${Math.round(c*.89)})"/>${t(0,4,n,`font-size="12" text-anchor="middle" fill="${i<4?INK:'#f7faf9'}" font-family="Bricolage Grotesque,serif" font-weight="700" transform="rotate(-90)"`)}</g>`}).join(''),
 mapa:()=>{const rows=[[0,2,4,5,7,9,11],[0,2,3,5,7,8,10],[0,3,5,7,10],[0,3,5,6,7,10],[0,2,4,6,8,10]];let g='';
   rows.forEach((r,j)=>{for(let k=0;k<12;k++)g+=`<circle cx="${60+k*27}" cy="${32+j*29}" r="${r.includes(k)?9:3}" fill="${r.includes(k)?(k===0?ROSE:'#f7faf9'):'#8a7658'}"/>`});return g},
 arp:()=>[0,1,2,3,2,1,0,1,2,3].map((h,i)=>`<circle cx="${50+i*36}" cy="${140-h*30}" r="13" fill="${h===0?ROSE:h===3?'#c9a24a':'#f7faf9'}"/>`).join('')+`<path d="M50 140 ${[0,1,2,3,2,1,0,1,2,3].map((h,i)=>`L${50+i*36} ${140-h*30}`).join(' ')}" fill="none" stroke="#f7faf9" stroke-opacity=".4" stroke-width="2"/>`,
 rit:()=>{let g='';for(let i=0;i<4;i++){const x=70+i*34;g+=`<ellipse cx="${x}" cy="120" rx="10" ry="7" transform="rotate(-22 ${x} 120)" fill="#f7faf9"/><line x1="${x+9}" x2="${x+9}" y1="118" y2="60" stroke="#f7faf9" stroke-width="2.4"/>`}
   g+=`<rect x="79" y="58" width="102" height="7" fill="#f7faf9"/><rect x="79" y="72" width="102" height="7" fill="#f7faf9"/>`;
   for(let i=0;i<3;i++){const x=250+i*40;g+=`<ellipse cx="${x}" cy="120" rx="10" ry="7" transform="rotate(-22 ${x} 120)" fill="#c9a24a"/><line x1="${x+9}" x2="${x+9}" y1="118" y2="64" stroke="#c9a24a" stroke-width="2.4"/>`}
   return g+`<rect x="259" y="62" width="80" height="7" fill="#c9a24a"/>`+t(299,48,'3',`font-size="24" text-anchor="middle" fill="#c9a24a" font-style="italic" font-family="Bricolage Grotesque,serif" font-weight="700"`)},
 penta:()=>{const K2=kbd({from:60,to:83,labels:'none',ww:22,wh:120,x0:0,y0:0});let g=K2.g;[61,63,66,68,70,73,75,78,80,82].forEach(m=>{g=g.replace(`class="pk b pk${m}"`,`class="pk b pk${m} on on-r"`)});return `<g transform="translate(${(420-K2.W)/2} 30)">${g}</g>`},
};
Object.assign(COV,{'meios-tons':CT.tons,'intervalos':CT.int,'intervalos-piano':CT.int,'construir-acordes':CT.tri,'construir-acordes-piano':CT.tri,
 'acordes-setima':CT.set,'acordes-setima-piano':CT.set,'circulo-quintas':CT.cir,'circulo-quintas-piano':CT.cir,'escalas-menores':CT.men,'escalas-menores-piano':CT.men,
 'modos':CT.mod,'modos-piano':CT.mod,'mapa-escalas':CT.mapa,'mapa-escalas-piano':CT.mapa,'arpejos':CT.arp,'arpejos-piano':CT.arp,'ritmo-avancado':CT.rit,'ritmo-avancado-piano':CT.rit,
 'pentatonica-blues-piano':CT.penta,'campo-harmonico-piano':COV['campo-harmonico']});
function cover(id,big){const f=COV[id];if(!f)return '';return `<svg class="cf-cover" viewBox="0 0 420 180" preserveAspectRatio="xMidYMid meet" role="img" aria-hidden="true"><rect class="cv" width="420" height="180"/>${f()}</svg>`}

/* ---------- estilo ---------- */
const CSS=`
.nl{font-size:.66em;color:var(--gold);font-weight:600;font-style:normal;margin-left:.12em;vertical-align:.42em;line-height:0;letter-spacing:0;text-transform:none}.cz .cf-pt{color:var(--dim);font-size:14px;margin:2px 0 4px;display:block;text-align:center}.pl .nl,.on .nl,.cz-btn .nl{color:inherit}
.cf-ondas{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.cf-ondas button{background:#ffffff;border:1px solid var(--line);padding:10px 14px;cursor:pointer;font:inherit;color:inherit;text-align:center}.cf-ondas button:hover{border-color:var(--gold)}.cf-ondas b{font-family:var(--disp);font-size:22px}.cf-ondas small{display:block;color:var(--dim);font-size:14.5px;line-height:1.4}
.cf-capot{display:flex;gap:22px;justify-content:center;align-items:center;margin-top:8px;text-align:center}.cf-capot small{display:block;color:var(--dim);font-size:14px}.cf-capot b{font-family:var(--disp);font-size:32px;min-height:1.3em;display:block}.cf-capot i{color:var(--gold);font-size:26px;font-style:normal}
.cf .cf-circ{max-width:430px;margin:0 auto}.cf-ck path{transition:fill .25s}.cf-ck text{fill:${INK}}.cf-ck.nb path{fill:#f7dc94}.cf-ck.on path{fill:${GOLD}}.cf-ck.on text{fill:#fff}
.pk.w{fill:#ffffff;stroke:#c0cbca;transition:fill .12s}.pk.b{fill:#14222b;stroke:#000;transition:fill .12s}
.pk.w.on{fill:#f1d28f}.pk.b.on{fill:#a07a35}.pk.w.on-r{fill:#efc2ba}.pk.b.on-r{fill:#b3203f}.pk.w.on-l{fill:#bcd6c4}.pk.b.on-l{fill:#147a52}
.cf-inv line,.cf-inv ellipse{stroke:#f7faf9}.cf-inv ellipse{fill:#f7faf9}.cf-inv text{fill:#f7faf9}.cf-inv path{stroke:#f7faf9}
.cf-nt.on ellipse{fill:${ROSE};stroke:${ROSE}}.cf-nt.on line,.cf-nt.on path{stroke:${ROSE}}.cf-nt.on text{fill:${ROSE};font-weight:700}
.cf-pautafig .cf-kb{max-width:620px;margin:10px auto 0;display:block}
.cf-tri{margin-bottom:10px}
.cf-fr{opacity:.5;transition:opacity .3s}.cf-fr.act{opacity:1}.cf-fb{transition:opacity .15s}.cf-fb.on{opacity:.95}
.cf-bn.on circle,.cf-tn2.on circle{fill:${GOLD}}
.cf-ps{opacity:.45;transition:opacity .4s}.cf-ps.on{opacity:1}.cf-ps.on rect{opacity:.32}
.cf-tqs{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.cf-tq{border:1px solid var(--line);background:#ffffff;padding:10px;text-align:center;transition:border-color .2s,box-shadow .2s}
.cf-tq.on{border-color:var(--gold);box-shadow:0 6px 14px rgba(20,34,43,.15)}.cf-tq b{font-family:var(--disp);font-size:22px;display:block}.cf-tq code{font:700 18px ui-monospace,Consolas,monospace;color:${ROSE}}.cf-tq small{display:block;font-size:14.5px;line-height:1.4;color:var(--dim);margin-top:4px}
.cf-pchords{grid-template-columns:repeat(auto-fill,minmax(170px,1fr))}.cf-pc2 svg{max-width:200px}
@media(max-width:700px){.cf-tqs{grid-template-columns:1fr 1fr}}
.cf{margin:20px 0 30px;padding:18px;background:linear-gradient(170deg,#ffffff,#e9eeec);border:1px solid var(--line);box-shadow:0 6px 18px rgba(20,34,43,.08)}
.cf .cf-svg,.cf .cf-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
.cf svg{display:block;width:100%;height:auto}
.cf figcaption{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:12px;color:var(--dim);font-size:16px;line-height:1.5;}
.cf figcaption .pl{font-style:normal;flex:none}.cf .pl svg,.cf-play svg{width:15px!important;height:15px!important;display:inline-block!important}
.cf .cf-head{font:600 15px var(--sans);color:var(--gold);margin:0 0 8px}
.cf.cf-on{border-color:var(--gold);box-shadow:0 0 0 3px rgba(36,80,181,.18),0 6px 18px rgba(20,34,43,.08)}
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
.cf-chord{display:flex;flex-direction:column;align-items:center;background:linear-gradient(180deg,#ffffff,#e9eeec);border:1px solid var(--line);padding:14px 12px 12px;cursor:pointer;font:inherit;color:inherit;transition:border-color .2s,transform .2s,box-shadow .2s}
.cf-chord:hover,.cf-chord.hit{border-color:var(--gold);transform:translateY(-2px);box-shadow:0 8px 18px rgba(20,34,43,.15)}
.cf-chord>b{font-family:var(--disp);font-size:34px;font-weight:700;line-height:1}
.cf-chord svg{width:100%;max-width:220px;height:auto}
.cf-chord small{display:block;font-size:14px;line-height:1.45;color:var(--dim);margin-top:4px;text-align:center}
.cf-hint{display:flex;align-items:center;gap:6px;margin-top:8px;font:600 14.5px var(--sans);color:var(--gold)}.cf-hint svg{width:13px!important}
.cf-pairs{display:grid;grid-template-columns:1fr 1fr;gap:24px}
.cf-pair{display:flex;align-items:center;gap:8px}.cf-pair .cf-chord{flex:1;min-width:0}.cf-vs{font-size:30px;color:var(--gold)}
.cf-troca{display:flex;flex-direction:column;align-items:center}.cf-troca svg{max-width:250px}
.cf-f{transition:transform .7s cubic-bezier(.5,0,.3,1),opacity .4s}.cf-anchor{transition:opacity .3s}
.cf-seq{display:flex;gap:14px;align-items:center;font-family:var(--disp);font-size:26px;margin-top:4px}.cf-seq span{padding:0 14px;border:1px solid var(--line);color:var(--dim)}.cf-seq span.on{background:var(--ink);color:#f7faf9;border-color:var(--ink)}.cf-seq i{color:var(--gold);font-style:normal}
.cf-prog{display:flex;align-items:center;gap:6px;overflow-x:auto;padding-bottom:4px}
.cf-pc{flex:1;min-width:120px;text-align:center;border:1px solid var(--line);background:#ffffff;padding:8px 4px 2px;transition:transform .25s,border-color .25s,box-shadow .25s}
.cf-pc b{font-family:var(--disp);font-size:26px;font-weight:700}.cf-pc svg{max-width:150px;margin:0 auto}
.cf-pc.on{border-color:var(--gold);transform:translateY(-4px);box-shadow:0 10px 20px rgba(20,34,43,.18);background:#ffffff}
.cf-arr{color:var(--gold);font-size:22px;flex:none}
.cf-tn rect{transition:fill .15s}.cf-tn.on rect{fill:${ROSE}}.cf-tn.on text{fill:#fff}
.cf-pop{animation:cfpop .25s ease-out;transform-box:fill-box;transform-origin:center}@keyframes cfpop{from{transform:scale(.4)}}
.cf-pn{transition:opacity .2s}.cf-pn.on circle{fill:var(--gold)}
.cf-graus{display:grid;grid-template-columns:repeat(7,1fr);gap:8px}
.cf-g{border:1px solid var(--line);background:#ffffff;text-align:center;padding:10px 4px 8px;opacity:.55;transition:transform .25s,background .25s,opacity .25s}
.cf-g.use{opacity:1;border-color:var(--gold)}.cf-g i{display:block;font-family:var(--disp);font-size:22px;font-weight:700;color:var(--gold)}.cf-g b{display:block;font-family:var(--disp);font-size:26px;font-weight:700}
.cf-g small{display:block;font:600 14.5px var(--sans);color:var(--dim)}
.cf-g.on{background:var(--ink);transform:translateY(-4px)}.cf-g.on i,.cf-g.on b,.cf-g.on small{color:#f7faf9}
.cf-struct{display:flex;gap:4px}.cf-struct>div{padding:14px 12px;color:#f7faf9;min-width:0}.cf-struct b{display:block;font-family:var(--disp);font-size:22px;font-weight:700}
.cf-struct span{display:block;font:600 14.5px var(--sans);opacity:.85}.cf-struct small{display:block;font-size:14px;opacity:.85}
.cf-struct .s0{background:#2450b5}.cf-struct .s1{background:#147a52}.cf-struct .s2{background:#b3203f}.cf-struct .s3{background:#14222b}
.cf-blues{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;max-width:640px}
.cf-bar{position:relative;border:1px solid var(--line);background:#ffffff;padding:8px 10px 10px;transition:background .2s}
.cf-bar small{position:absolute;top:4px;left:8px;font:600 14.5px var(--sans);color:var(--dim)}.cf-bar b{display:block;text-align:center;font-family:var(--disp);font-size:28px;font-weight:700;margin:6px 0 6px}
.cf-bar i{display:inline-block;width:calc(25% - 4px);height:5px;margin:0 2px;background:#e2d5b8}.cf-bar i.on{background:var(--gold)}
.cf-bar.on{background:#ffffff;border-color:var(--gold);box-shadow:0 0 0 2px rgba(36,80,181,.25)}
.cf .r1,.cf .r2{opacity:.45;transition:opacity .3s}.cf .r1.act,.cf .r2.act{opacity:1}.cf-sn circle{transition:transform .15s}.cf-sn.on circle{fill:${ROSE}}
.cf-cover{display:block;width:100%;height:100%}.cf-cover .cv{fill:#1b3f92}
@media(max-width:700px){.cf{padding:12px;margin:16px -4px 24px}.cf-pairs{grid-template-columns:1fr}.cf-graus{grid-template-columns:repeat(4,1fr)}.cf-struct{flex-direction:column}.cf-struct>div{flex:none!important}.cf-chords{grid-template-columns:1fr 1fr}}
@media(prefers-reduced-motion:reduce){.cf-tuner .cf-needle,.cf-tuner .cf-peg,.cf-pulse{animation:none}}
.cf{border-radius:16px}
`;
let styled=false;function style(){if(!styled){const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);styled=true}
  if(!document.getElementById('cfDefs')){const d=document.createElement('div');d.id='cfDefs';d.innerHTML=DEFS;document.body.appendChild(d)}}

window.CFIG={dual,cpt,lt,PTN,kbd,pdot,board,dot,chordSVG,midiOf,F,mount(root){style();mount(root)},stop:stopAll,cover,guitar:F.guitarraV,piano:grand,chordCard,CH,style};
})();
