/* ===== Curso de guitarra em tempo real =====
   Afinador, "vê o teu som" e treinos que ouvem o microfone (curso-som.js) e dizem se a nota, o acorde ou o ritmo estão certos.
   Os treinos de cada aula estão em worker/src/curso.json, em practice.live:
     {k:'notas', t, seq:[[corda,casa],…], bpm, per}     uma nota de cada vez (per = notas por clique)
     {k:'acordes', t, seq:['Em','Am',…], bpm, beats}    acordes (nomes de CFIG.CH; beats = tempos por acorde)
     {k:'ritmo', t, strum:['↓','',…], count:[…], bpm, bars, per, chords}   ataques comparados com o metrónomo
     {k:'procura', t, seq:[[corda,casa],…], todos}      encontrar notas no braço (todos = por qualquer ordem)
     {k:'livre', t, pcs:['A','C',…], root, from, to, secs}   improviso: que notas são da escala
     {k:'bend', t, seq:[[corda,casa,casaDestino],…]}    subir a afinação até à nota de destino
   No piano (pn:1) as notas são números MIDI (60 = Dó central) e os acordes {n:'C', m:[60,64,67], f:[1,3,5], l:[48], fl:[5]}:
     {k:'notas', pn:1, t, notes:[[midi|null,tempos,dedo],…], hand, staff:'sol'|'fa', hide, meter, vol:['p','f',…]}   null = pausa; hide = ler sem ver os nomes
     {k:'acordes', pn:1, …, inv}   inv = a nota mais grave também conta (inversões)
     {k:'ritmo', pn:1, strum:['●','',…], m}  ·  {k:'procura', pn:1, seq:[midi], any, from, to}  ·  {k:'livre', pn:1, pcs, root, from, to}
   Em qualquer treino: lv 2 = intermédio, 3 = avançado (sem lv = base) · tempo:1 = só com metrónomo e só conta à velocidade pedida (bpm) ou mais
     {k:'notas', eco:1, …}   ouve a frase e repete-a de ouvido (só a primeira nota aparece)
     {k:'ouvido', t, q, set:[[resposta,[[0,4],…]],…], n, harm}   treino de ouvido sem microfone (meios-tons a partir de uma nota ao acaso; harm = ao mesmo tempo)
   As notas aparecem sempre com os dois nomes: Dó e C.
   Carregado depois do curso-fig.js e do curso-som.js, antes do curso.js. */
(function(){
const K=window.guitarKit,C=window.CFIG,S=window.SOM,D=S.dsp,F=C.F,{board,dot,chordSVG,midiOf,CH,kbd,pdot,lt,cpt,dual}=C;
const PT=['Dó','Dó♯','Ré','Ré♯','Mi','Fá','Fá♯','Sol','Sol♯','Lá','Lá♯','Si'],LET=D.LET;
const OPEN=[0,64,59,55,50,45,40],SN={6:'Mi',5:'Lá',4:'Ré',3:'Sol',2:'Si',1:'Mi'},SL={6:'E',5:'A',4:'D',3:'G',2:'B',1:'E'};
const pc=m=>((m%12)+12)%12,nm=m=>`${PT[pc(m)]} (${lt(m)})`,nb=m=>`${PT[pc(m)]}<i class="nl">${lt(m)}</i>`,now=()=>performance.now()/1000;
const cname=n=>typeof n==='object'?n.n:(CH[n]&&CH[n].n)||n.replace('·3','');
const mo=q=>Array.isArray(q)?midiOf(...q):q;                      // nota de um passo: [corda,casa] ou número MIDI
const msOf=n=>typeof n==='object'?[...(n.l||[]),...n.m]:K.midisOf(CH[n].f);  // notas de um acorde
const PK=window.pianoKit;
const $$=(r,s)=>r.querySelector(s);
const PRIV='O som é analisado aqui, no teu browser: não é gravado nem enviado.';
// o que o próprio site toca não conta como se fosses tu
const kp=K.play;K.play=(ms,o={})=>{S.quiet((o.at||0)+(o.gap||0)*ms.length+1.3);return kp(ms,o)};
if(PK){const pp=PK.play;PK.play=(ms,o={})=>{S.quiet((o.at||0)+(o.gap||0)*ms.length+(o.dur||1.3)+.4);return pp(ms,o)}}

/* ---------- onda do som ---------- */
function wave(cv,f,col='#f3a712'){if(!cv)return;const dpr=Math.min(2,devicePixelRatio||1),w=cv.clientWidth*dpr|0,h=cv.clientHeight*dpr|0;if(!w)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const g=cv.getContext('2d');g.clearRect(0,0,w,h);g.strokeStyle=col;g.lineWidth=2*dpr;g.lineJoin='round';g.beginPath();
  if(!f){g.moveTo(0,h/2);g.lineTo(w,h/2);g.globalAlpha=.4;g.stroke();g.globalAlpha=1;return}
  const b=f.buf,n=Math.round(f.sr*.03);let s=b.length-n*2;for(let i=s;i<b.length-n;i++)if(b[i]<0&&b[i+1]>=0){s=i;break}  // começa sempre a subir: a onda fica parada
  let mx=.02;for(let i=s;i<s+n;i++)mx=Math.max(mx,Math.abs(b[i]));const k=h*.44*Math.min(1,.25+mx*4)/mx;
  for(let x=0;x<w;x+=dpr){const y=h/2-b[s+Math.floor(x/w*n)]*k;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
function errBox(el,e){const p=$$(el,'.vv-msg');if(p){p.className='vv-msg bad';p.textContent=e.message||String(e)}}

/* ======================= AFINADOR ======================= */
const IN=5;  // cents
function tunerHTML(){let g='';
  for(let a=-50;a<=50;a+=5){const r=a*1.1*Math.PI/180,l=a%25===0?20:11,p=(R)=>[210+Math.sin(r)*R,196-Math.cos(r)*R],[x1,y1]=p(160),[x2,y2]=p(160-l);
    g+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${Math.abs(a)<=5?'#6fd38f':'#c9d2d1'}" stroke-width="${a===0?4:2}"/>`}
  // cabeça da guitarra vista de frente: 6.ª, 5.ª e 4.ª à esquerda (de baixo para cima), 3.ª, 2.ª e 1.ª à direita (de cima para baixo)
  const pegs={6:[0,150],5:[0,95],4:[0,40],3:[1,40],2:[1,95],1:[1,150]};
  let hd=`<path d="M38 8 Q80 -4 122 8 L116 190 L104 214 L56 214 L44 190Z" fill="url(#cfNeck)" stroke="#2a1a0e" stroke-width="2"/><rect x="54" y="210" width="52" height="8" fill="#eef2f1"/><rect x="56" y="218" width="48" height="26" fill="url(#cfBoard)"/>`;
  for(let s=6;s>=1;s--){const [r,y]=pegs[s],px=r?102:58,nx=60+(6-s)*8,ex=r?142:18;
    hd+=`<g class="vv-peg" data-s="${s}"><rect x="${r?112:22}" y="${y-4}" width="26" height="8" fill="#b8b8b8"/><ellipse class="k" cx="${ex}" cy="${y}" rx="11" ry="16" fill="#d8d8d8" stroke="#8b8b8b"/><text x="${ex}" y="${y+5}" text-anchor="middle" font-size="14" font-weight="700" fill="#14222b" font-family="Bricolage Grotesque,serif">${s}</text><line class="c" x1="${px}" y1="${y}" x2="${nx}" y2="212" stroke="#d8b47a" stroke-width="1.6"/><line class="c" x1="${nx}" y1="212" x2="${nx}" y2="244" stroke="#d8b47a" stroke-width="1.6"/><circle cx="${px}" cy="${y}" r="4.5" fill="#eee"/></g>`}
  return `<div class="vv vv-tuner"><div class="vv-tg"><svg class="vv-gauge" viewBox="0 0 420 232" role="img" aria-label="Afinador">${g}
     <text x="66" y="150" font-size="30" fill="#e0a85a" text-anchor="middle" font-family="serif">♭</text><text x="354" y="150" font-size="30" fill="#e0a85a" text-anchor="middle" font-family="serif">♯</text>
     <g class="vv-nd"><line x1="210" y1="196" x2="210" y2="52" stroke="#f05a4a" stroke-width="4" stroke-linecap="round"/></g><circle cx="210" cy="196" r="9" fill="#c9d2d1"/>
     <text class="vv-tn" x="210" y="150" text-anchor="middle" font-size="52" font-weight="700" fill="#f7faf9" font-family="Bricolage Grotesque,serif">–</text><text class="vv-tc" x="210" y="225" text-anchor="middle" font-size="16" fill="#c9d2d1" font-family="Bricolage Grotesque,serif"></text></svg>
    <svg class="vv-headst" viewBox="0 -8 160 254" role="img" aria-label="Cabeça da guitarra">${hd}</svg></div>
   <canvas class="vv-wave"></canvas><p class="vv-msg" aria-live="polite">Liga o microfone e toca uma corda de cada vez.</p>
   <div class="vv-strs">${[6,5,4,3,2,1].map(s=>`<button type="button" data-vts="${s}" title="Afinar só esta corda (e ouvir a nota)"><small>${s}.ª</small><b>${SN[s]}</b><small class="lt">${SL[s]}</small><i>✓</i></button>`).join('')}</div>
   <div class="cz-ctas"><button class="cz-btn" type="button" data-vv="tuner">🎤 Ligar o afinador</button><button class="cz-btn ghost" type="button" data-vv="auto" hidden>Voltar ao automático</button></div>
   <p class="vv-small">Carrega numa corda para a afinar só a ela e ouvir a nota certa. ${PRIV}</p></div>`}
const TU=new WeakMap();let tuEl=null;
function tunerSet(el,on){const b=$$(el,'[data-vv=tuner]');b.innerHTML=on?'■ Desligar':'🎤 Ligar o afinador';el.classList.toggle('live',on);
  if(!on){wave($$(el,'.vv-wave'),null);if(tuEl===el)tuEl=null}}
async function tunerToggle(el){if(tuEl){const w=tuEl;S.free('tuner');tunerSet(w,false);if(w===el){$$(el,'.vv-msg').textContent='Afinador desligado.';return}}
  const st=TU.get(el)||{lock:0,done:{}};TU.set(el,st);Object.assign(st,{ang:-55,hold:0,seen:0,s:0});
  try{await S.open()}catch(e){errBox(el,e);return}
  if(!el.isConnected){S.free('tuner');return}
  tuEl=el;tunerSet(el,true);const msg=$$(el,'.vv-msg');msg.className='vv-msg';msg.textContent=st.lock?`Toca a ${st.lock}.ª corda (${SN[st.lock]}, ${SL[st.lock]}).`:'Estou a ouvir. Toca uma corda e deixa-a soar.';
  const nd=$$(el,'.vv-nd'),tn=$$(el,'.vv-tn'),tc=$$(el,'.vv-tc'),cv=$$(el,'.vv-wave');
  S.use('tuner',f=>{wave(cv,f);
    if(f.midi==null){if(f.t-st.seen>2.5){st.ang+=(-55-st.ang)*.05;nd.style.transform=`rotate(${st.ang}deg)`;nd.style.opacity=.35}st.hold=0;return}
    st.seen=f.t;nd.style.opacity=1;
    let s=st.lock;if(!s){let b=99;for(let k=1;k<=6;k++){const d=Math.abs(f.midi-OPEN[k]);if(d<b){b=d;s=k}}}
    const c=Math.round((f.midi-OPEN[s])*100),far=Math.abs(c)>=120;st.s=s;
    st.ang+=(Math.max(-55,Math.min(55,c*1.1))-st.ang)*.25;nd.style.transform=`rotate(${st.ang}deg)`;
    el.querySelectorAll('.vv-peg').forEach(p=>p.classList.toggle('on',+p.dataset.s===s));el.querySelectorAll('[data-vts]').forEach(b=>b.classList.toggle('on',+b.dataset.vts===s));
    const ok=Math.abs(c)<=IN;tn.innerHTML=`${PT[pc(f.note)]}<tspan dx="8" font-size="28">${lt(f.note)}</tspan>`;tn.setAttribute('fill',ok?'#6fd38f':'#f7faf9');tc.textContent=`${f.f.toFixed(1).replace('.',',')} Hz · ${c>0?'+':''}${c} cents`;
    if(ok){st.hold++;msg.className='vv-msg good';msg.textContent=`${s}.ª corda (${SN[s]}, ${SL[s]}) afinada ✓`;
      if(st.hold===25){st.done[s]=1;$$(el,`[data-vts="${s}"]`).classList.add('ok');if(Object.keys(st.done).length===6)msg.textContent='As seis cordas estão afinadas. Bom som!'}}
    else{st.hold=0;msg.className='vv-msg';const low=c<0;
      msg.innerHTML=far?`Estás ${low?'muito abaixo':'muito acima'} do ${SN[s]} (${s}.ª corda, ${SL[s]}). ${st.lock?`${low?'Aperta':'Alivia'} a tarraxa aos poucos.`:'Se não é esta a corda que estás a afinar, carrega na corda certa aqui em baixo.'}`
        :`${s}.ª corda (${SN[s]}, ${SL[s]}): está ${Math.abs(c)<15?'um pouco ':''}<b>${low?'baixa — aperta':'alta — alivia'}</b> a tarraxa ${s}${Math.abs(c)<15?' só um bocadinho':' devagar'}.`}
  },()=>tunerSet(el,false))}
F['afinador-vivo']=()=>`<div data-vivo="tuner"></div>`;

/* ======================= VÊ O TEU SOM ======================= */
let seeEl=null;const e_pn=el=>!!el.closest('[data-pn]');
function seeHTML(pn){return `<div class="vv vv-see"><div class="vv-h"><span class="mono">Em tempo real</span><h3>Vê o teu som</h3><p>Toca uma nota: em cima vês a corda a vibrar; em baixo, onde essa nota está ${pn?'no teclado':'no braço'}.</p></div>
  <canvas class="vv-wave big"></canvas><div class="vv-row"><div class="vv-note"><b>–</b><small></small></div><p class="vv-msg" aria-live="polite">${pn?'Experimenta uma tecla grave e depois uma aguda':'Experimenta a 6.ª corda e depois a 1.ª'}: quantas ondas vês em cada uma?</p></div>
  <canvas class="vv-spec"></canvas><p class="vv-small">As barras são os harmónicos: além da nota principal, cada corda faz soar outras mais agudas e mais fracas. É essa mistura que dá o timbre ${pn?'do piano':'da guitarra'}.</p>
  <div class="vv-board">${pn?kb([],36,84).svg:brd([],1,12).svg}</div>
  <div class="cz-ctas"><button class="cz-btn" type="button" data-vv="see">🎤 Ligar o microfone</button></div><p class="vv-small">${PRIV}</p></div>`}
async function seeToggle(el){const b=$$(el,'[data-vv=see]'),off=()=>{b.textContent='🎤 Ligar o microfone';el.classList.remove('live');seeEl=null};
  if(seeEl){S.free('see');off();return}
  try{await S.open()}catch(e){errBox(el,e);return}if(!el.isConnected){S.free('see');return}
  seeEl=el;b.textContent='■ Desligar';el.classList.add('live');const cv=$$(el,'.vv-wave'),sp=$$(el,'.vv-spec'),n=$$(el,'.vv-note b'),hz=$$(el,'.vv-note small'),msg=$$(el,'.vv-msg'),B=e_pn(el)?kb([],36,84):brd([],1,12),live=$$(el,'.vv-live');let last=null,k=0;
  S.use('see',f=>{wave(cv,f);if(++k%3===0)bars(sp,f);if(f.midi==null)return;n.innerHTML=nb(f.note);hz.textContent=Math.round(f.f)+' Hz';
    if(f.note!==last){last=f.note;msg.innerHTML=`A corda vibra <b>${Math.round(f.f)} vezes por segundo</b>. ${f.f<130?'Vibração lenta = som grave.':f.f>300?'Vibração rápida = som agudo.':'Som médio.'}`;live.innerHTML=spots(B,f.note,1,12)}},off)}
function bars(cv,f){const dpr=Math.min(2,devicePixelRatio||1),w=cv.clientWidth*dpr|0,h=cv.clientHeight*dpr|0;if(!w)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const g=cv.getContext('2d'),mag=D.spectrum(f.buf,8192),df=f.sr/8192,n=64;g.clearRect(0,0,w,h);
  for(let i=0;i<n;i++){const a=70*Math.pow(2400/70,i/n),b=70*Math.pow(2400/70,(i+1)/n);let v=0;for(let j=Math.floor(a/df);j<=Math.ceil(b/df);j++)v=Math.max(v,mag[j]);
    const y=Math.max(0,Math.min(1,(20*Math.log10(v+1e-7)+75)/60))*h;g.fillStyle=f.f&&f.f>=a*.98&&f.f<=b*1.02?'#b3203f':'#2450b5';g.fillRect(i*w/n+dpr,h-y,w/n-2*dpr,y)}}
F['som-vivo']=b=>`<div data-vivo="see"${b&&b.pn?' data-pn="1"':''}></div>`;

/* ---------- braço ---------- */
function brd(ns,from,to,lab){const fr=ns.map(n=>n[1]).filter(x=>x>0);from=from||Math.max(1,Math.min(...(fr.length?fr:[1]))-1);to=to||Math.max(from+3,...(fr.length?fr:[4]));
  const B=board({from,to,fw:to-from>8?54:70,nums:to-from>8?'n':true}),seen={};let g=B.g+'<g class="vv-ghosts">';
  ns.forEach(([s,f])=>{if(seen[s+'-'+f])return;seen[s+'-'+f]=1;const [x,y]=B.pos(s,f);g+=dot(x,y,lab===false?'':LET[midiOf(s,f)%12],'#14222b',12,'vv-gh')});
  B.svg=`<svg viewBox="0 0 ${B.W} ${B.H}" style="min-width:${to-from>8?620:420}px" role="img" aria-label="Braço da guitarra">${g}</g><g class="vv-found"></g><g class="vv-live"></g><g class="vv-target"></g></svg>`;B.from=from;B.to=to;B.at=q=>B.pos(...q);return B}
// teclado com as notas ns marcadas (o mesmo que brd, para o piano)
function kb(ns,from,to){if(from==null){from=Math.min(...ns);to=Math.max(...ns);from-=pc(from)<5?pc(from):pc(from)-5;while(![4,11].includes(pc(to))||to-from<11)to++}
  const wh=[...Array(to-from+1).keys()].filter(i=>![1,3,6,8,10].includes(pc(from+i))).length,B=kbd({from,to,ww:wh>21?26:wh>12?34:44,wh:150,labels:wh>21?'c':'all'});let g=B.g+'<g class="vv-ghosts">';[...new Set(ns)].forEach(m=>{const [x,y]=[B.X[m],B.ky(m)];g+=dot(x,y,'','#14222b',7,'vv-gh')});
  B.svg=`<svg viewBox="0 0 ${B.W} ${B.H}" style="min-width:${wh>12?wh*22:0}px;max-width:${B.W*1.35}px;margin:0 auto" role="img" aria-label="Teclado">${g}</g><g class="vv-found"></g><g class="vv-live"></g><g class="vv-target"></g></svg>`;B.from=from;B.to=to;B.kb=true;B.at=m=>[B.X[m],B.ky(m)];return B}
const spots=(B,m,from,to,col='#f3a712')=>{let g='';if(B.kb)return B.X[m]==null?'':dot(B.X[m],B.ky(m),lt(m),col,14,'cf-pop');for(let s=1;s<=6;s++){const f=m-OPEN[s];if(f===0||(f>=from&&f<=to)){const [x,y]=B.pos(s,f);g+=dot(x,y,LET[m%12],col,14,'cf-pop')}}return g};

/* ======================= A CÂMARA VÊ A MÃO (↓ ou ↑) =======================
   Compara cada imagem com a anterior, na zona onde há mais movimento (a mão que toca), e mede se foi para baixo ou para cima.
   O microfone diz quando tocaste; a câmara diz para que lado. As imagens não saem do aparelho. */
const Eye={on:false,tr:[],err:''};
{const W=96,H=72,Z=32;let v=null,st=null,g=null,prev=null,en=null,id=0,tk=0;
 Eye.open=async()=>{if(Eye.on)return;const k=++tk;const s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:320},height:{ideal:240},frameRate:{ideal:60,min:15},facingMode:'user'}});
  if(k!==tk){s.getTracks().forEach(t=>t.stop());return}
  st=s;v=document.createElement('video');v.muted=true;v.playsInline=true;v.srcObject=s;await v.play().catch(()=>{});const c=document.createElement('canvas');c.width=W;c.height=H;g=c.getContext('2d',{willReadFrequently:true});prev=null;en=new Float32Array(W*H);Eye.tr=[];Eye.on=true;Eye.video=v;next()};
 Eye.close=()=>{tk++;if(!Eye.on)return;Eye.on=false;cancelAnimationFrame(id);st.getTracks().forEach(t=>t.stop());v.srcObject=null;Eye.video=null};
 const next=()=>{if(!Eye.on)return;if(v.requestVideoFrameCallback)v.requestVideoFrameCallback((n,md)=>{look(md.captureTime?md.captureTime/1000:n/1000-.05);next()});else{let lt=-1;const f=()=>{if(!Eye.on)return;if(v.currentTime!==lt){lt=v.currentTime;look(now()-.05)}id=requestAnimationFrame(f)};f()}};
 const look=t=>{if(!v.videoWidth)return;g.drawImage(v,0,0,W,H);const d=g.getImageData(0,0,W,H).data,a=new Float32Array(W*H),c=new Float32Array(W*H);for(let i=0;i<W*H;i++)a[i]=(d[i*4]+2*d[i*4+1]+d[i*4+2])/4;
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;c[i]=(a[i]*4+2*(a[i-1]+a[i+1]+a[i-W]+a[i+W])+a[i-W-1]+a[i-W+1]+a[i+W-1]+a[i+W+1])/16}
  if(prev){for(let i=0;i<W*H;i++){const q=Math.abs(c[i]-prev[i]);en[i]=en[i]*.93+(q>7?q:0)}
   let bx=0,by=0,be=0;for(let y=0;y<=H-Z;y+=4)for(let x=0;x<=W-Z;x+=4){let e=0;for(let j=0;j<Z;j+=2)for(let i=0;i<Z;i+=2)e+=en[(y+j)*W+x+i];if(e>be){be=e;bx=x;by=y}}
   const px=[];for(let y=Math.max(8,by);y<Math.min(H-8,by+Z);y++)for(let x=Math.max(5,bx);x<Math.min(W-5,bx+Z);x++){const i=y*W+x;if(Math.abs(c[i]-prev[i])>7)px.push(i)}
   let dy=0;if(px.length>=8){let bs=1e18,b0=0;const S=[];for(let u=-7;u<=7;u++){let m=1e18;for(let w=-4;w<=4;w++){let e=0;for(const i of px)e+=Math.min(60,Math.abs(c[i]-prev[i-u*W-w]));if(e<m)m=e}S.push(m);if(m<bs){bs=m;dy=u}}b0=S[7];
     if(bs>b0*.85)dy=0;else if(dy>-7&&dy<7){const p=S[dy+6],q=S[dy+8],k=p-2*bs+q;if(k>0)dy+=.5*(p-q)/k}}
   Eye.tr.push([t,dy]);while(Eye.tr[0][0]<t-2)Eye.tr.shift()}
  prev=c};
 // para que lado ia a mão quando a corda soou: 1 = baixo, -1 = cima, 0 = não se percebeu
 Eye.dir=t=>{let s=0,m=0;for(const [q,d] of Eye.tr)if(q>t-.1&&q<t+.07){s+=d;m+=Math.abs(d)}return m<1.2||Math.abs(s)<m*.4?0:Math.sign(s)}}

/* ======================= TREINOS ======================= */
let T=null;
const best=()=>{try{return JSON.parse(localStorage.getItem('vv')||'{}')}catch(e){return{}}};
const saveBest=(l,i,p)=>{const b=best();(b[l]=b[l]||{})[i]=Math.max(p,b[l][i]||0);try{localStorage.setItem('vv',JSON.stringify(b))}catch(e){}};
const where=j=>{const x=T.list[j];return[x._l||T.lesson,x._i!=null?x._i:j]};  // aula e número do treino (no treino do dia, cada um vem de uma aula)
const bestOf=j=>{const [l,i]=where(j),a=T.best(l,i);return Math.max(a?a[0]:-1,((best()[l]||{})[i])??-1)};
const LV={1:'Base',2:'Intermédio',3:'Avançado'},lvOf=x=>x.lv||1;
const KIND={notas:'nota a nota',acordes:'acordes',ritmo:'ritmo',procura:'procura no braço',livre:'improviso',bend:'bend',ouvido:'treino de ouvido'};
// melodias do piano: [[midi|null,tempos,dedo],…] → notas a tocar, com a pausa somada à nota anterior
function norm(x){if(!x.notes||x.seq)return x;const o={...x,seq:[],du:[],fg:[],nt:[]};x.notes.forEach(([m,d,f],i)=>{if(m==null){if(o.du.length)o.du[o.du.length-1]+=d;return}o.seq.push(m);o.du.push(d);o.fg.push(f);o.nt.push(i)});return o}
function trainer(el,list,lesson,o={}){list=list.map(norm);T={el,list,lesson,i:0,mode:'free',click:true,eye:true,run:null,flat:!!o.flat,best:o.best||(()=>null),save:o.save||(()=>{})};draw()}
function draw(){const {el,list,i,lesson}=T,x=list[i],ear=x.k==='ouvido',b=list.map((_,j)=>bestOf(j)),lvs=T.flat?[]:[1,2,3].filter(v=>list.some(q=>lvOf(q)===v)),cur=lvOf(x);T.bpm=x.bpm||60;const free=['notas','acordes'].includes(x.k)&&!x.tempo&&!x.eco;if(!free)T.mode=x.k==='ritmo'||x.tempo?'tempo':'free';
  el.innerHTML=`<div class="vv vv-tr"><div class="vv-h"><span class="mono">Treino em tempo real</span><h3>${ear?'Só com os ouvidos':'Toca, que eu oiço'}</h3><p>${ear?'Este treino não usa o microfone: ouve e escolhe a resposta.':`Liga o microfone, ${x.pn?'senta-te ao piano':'pega na guitarra'} e vê logo se está certo. ${PRIV}`}</p></div>
   ${lvs.length>1?`<div class="vv-lvs" role="tablist">${lvs.map(v=>{const q=list.map((y,j)=>[y,j]).filter(([y])=>lvOf(y)===v),ok=q.filter(([,j])=>b[j]>=80).length;return `<button type="button" role="tab" aria-selected="${v===cur}" data-vlv="${v}" class="${v===cur?'on':''}${ok===q.length?' ok':''}"><b>${LV[v]}</b><span>${ok===q.length?'✓ completo':`${ok} de ${q.length}`}</span><i style="width:${ok/q.length*100}%"></i></button>`}).join('')}</div>`:''}
   ${list.length>1?`<div class="vv-tabs">${list.map((q,j)=>!T.flat&&lvOf(q)!==cur?'':`<button type="button" data-vex="${j}" class="${j===i?'on':''}">${T.flat?j+1:list.slice(0,j+1).filter(y=>lvOf(y)===cur).length}. ${q.t}${b[j]>=0?` <em>${b[j]}%${b[j]>=80?' ✓':''}</em>`:''}</button>`).join('')}</div>`:''}
   <div class="vv-ex"><div class="vv-t"><b>${x.t}</b><span>${x.pn&&x.k==='procura'?'procura no teclado':KIND[x.k]}</span></div>${T.flat?`<p class="vv-d">${LV[cur]} · da aula “${x._t}”</p>`:''}${x.d?`<p class="vv-d">${x.d}</p>`:''}${x.tempo||(x.k==='ritmo'&&x.lv)?`<p class="vv-d vv-goal">Para passar: 80% a <b>${x.bpm} bpm</b> ou mais. Podes treinar mais devagar primeiro.</p>`:''}
    <div class="vv-stage">${stage(x)}</div>
    <div class="vv-ear" ${ear?'hidden':''}><div class="vv-note"><b>–</b><small>a tua nota</small></div><canvas class="vv-wave"></canvas></div>
    <p class="vv-cb" hidden></p>
    <p class="vv-msg" aria-live="polite">${ear?'Carrega em “Começar”, ouve e escolhe.':x.eco?'Carrega em “Começar”: toco a frase e depois é a tua vez.':x.k==='ritmo'?'Segue a linha e toca em cada seta.':x.k==='livre'?'Quando começares, toca o que quiseres dentro da escala.':'Carrega em “Começar” quando estiveres pronto.'}</p>
    <div class="vv-prog"><i></i></div>
    <div class="cz-ctas"><button class="cz-btn" type="button" data-vv="go">${goLab(x)}</button>${x.eco?'<button class="cz-btn ghost" type="button" data-vv="again" hidden>▶ Ouvir outra vez</button>':x.k!=='livre'&&x.k!=='procura'&&!ear?'<button class="cz-btn ghost" type="button" data-vv="demo">▶ Ouvir primeiro</button>':''}
     <button class="cz-btn ghost" type="button" data-vv="skip" hidden>Saltar</button>${x.k==='procura'?'<button class="cz-btn ghost" type="button" data-vv="hint" hidden>Mostrar onde está</button>':''}</div>
    ${free||x.k==='ritmo'||x.tempo?`<div class="vv-opts">${free?`<label><input type="radio" name="vvm" value="free" ${T.mode==='free'?'checked':''}> ao meu ritmo</label><label><input type="radio" name="vvm" value="tempo" ${T.mode==='tempo'?'checked':''}> com metrónomo</label>`:''}
     <label class="vv-bpm" ${T.mode==='free'?'hidden':''}><input type="range" min="40" max="${Math.max(120,(x.bpm||60)+30)}" step="2" value="${T.bpm}"> <b>${T.bpm}</b> bpm</label><label class="vv-clk" ${T.mode==='free'?'hidden':''}><input type="checkbox" ${T.click?'checked':''}> clique com som</label>${x.k==='ritmo'&&!x.pn?`<label><input type="checkbox" name="vve" ${T.eye?'checked':''}> ver ↓ e ↑ com a câmara</label>`:''}</div>`:''}
   </div></div>`;
  wave($$(el,'.vv-wave'),null);el.querySelectorAll('.vv-tabs,.vv-t b,.vv-d').forEach(dual)}
const goLab=x=>x&&x.k==='ouvido'?'▶ Começar':'🎤 Começar';
function chips(seq,f){return `<div class="vv-chips">${seq.map((q,j)=>`<span data-j="${j}">${f(q)}</span>`).join('')}</div>`}
const beats=()=>T.mode==='tempo'?`<div class="vv-beats">${'<i></i>'.repeat(T.list[T.i].meter||4)}</div>`:'';
const chip2=q=>{const p=cpt(cname(q));return cname(q)+(p?`<small>${p}</small>`:'')};
// desenho de um acorde: diagrama da guitarra ou teclado (verde = mão esquerda, vermelho = direita)
function csvg(q){if(typeof q!=='object')return chordSVG(q);const all=T.list[T.i].seq.flatMap(msOf),B=kb(all);let g=B.g;
  [['l',q.l||[],q.fl],['r',q.m,q.f]].forEach(([h,ms,fs])=>{if(h==='r'&&q.h)h=q.h;ms.forEach((m,j)=>{g=g.replace(new RegExp(`(class="pk [wb] pk${m})"`),`$1 on on-${h}"`);g+=pdot(B,m,fs&&fs[j]!=null?fs[j]:'',h)})});
  return `<svg viewBox="0 0 ${B.W} ${B.H}" role="img" aria-label="${cname(q)} no teclado">${g}</svg>`}
function stage(x){
  if(x.k==='ouvido')return `<div class="vv-big"><b>${x.q}</b><span class="cnt">${x.n||8} perguntas</span></div><div class="cz-ctas vv-hear"><button class="cz-btn ghost" type="button" data-vv="rehear" disabled>▶ Ouvir outra vez</button></div><div class="vv-ans">${x.set.map(([a],j)=>`<button type="button" data-va="${j}" disabled>${a}</button>`).join('')}</div>`;
  if(x.eco){if(x.pn){const q=kb(x.seq);T.B=kb([],q.from,q.to)}else{const fr=x.seq.map(q=>q[1]).filter(Boolean),a=fr.length?Math.max(1,Math.min(...fr)-1):1;T.B=brd([],a,Math.max(a+4,...fr))}
    return `<div class="vv-big"><b>?</b><span>${x.seq.length} notas</span></div><div class="vv-board">${T.B.svg}</div>${chips(x.seq.map((_,j)=>j),j=>j?'?':nb(mo(x.seq[0])))}`}
  if(x.pn&&x.k==='notas'){T.B=kb(x.seq,x.from,x.to);return `${beats()}${x.staff?F.pauta({notes:x.notes.map(n=>n.slice(0,2)),fingers:x.notes.map(n=>n[2]),clef:x.staff,meter:x.meter||4,names:!x.hide,kb:false,still:true,cap:''}):''}<div class="vv-big"><b>–</b><span></span></div><div class="vv-board">${T.B.svg}</div>${chips(x.seq.map((m,j)=>[m,x.fg&&x.fg[j]]),([m,f])=>x.hide?'?':nb(m)+(f?`<small>dedo ${f}</small>`:''))}`}
  if(x.pn&&x.k==='procura'){T.B=kb([],x.from||48,x.to||84);return `<div class="vv-big"><b>?</b><span>${x.todos?`encontra ${x.seq.length} teclas, pela ordem que quiseres`:''}</span></div><div class="vv-board">${T.B.svg}</div>`}
  if(x.k==='notas'){T.B=brd(x.seq,x.from,x.to);return `${beats()}<div class="vv-big"><b>–</b><span></span></div><div class="vv-board">${T.B.svg}</div>${chips(x.seq,([s,f])=>`${nb(midiOf(s,f))}<small>${s}.ª·${f}</small>`)}`}
  if(x.k==='procura'){T.B=brd([],x.from||1,x.to||12);return `<div class="vv-big"><b>?</b><span>${x.todos?`encontra ${x.seq.length} notas, pela ordem que quiseres`:''}</span></div><div class="vv-board">${T.B.svg}</div>`}
  if(x.k==='acordes')return `${beats()}<div class="vv-chord${x.pn?' vv-pk':''}"><div class="now">${csvg(x.seq[0])}</div><div class="vv-side"><b class="nm">${cname(x.seq[0])}</b><small class="pt">${cpt(cname(x.seq[0]))}</small><div class="vv-tones"></div><small class="nx"></small></div></div>${chips(x.seq,chip2)}`;
  if(x.k==='ritmo'){const n=x.strum.length,w=n*64;return `${beats()}<div class="vv-rs"><svg class="vv-rh" viewBox="0 0 ${w+20} 154" style="min-width:${Math.min(w,460)}px" role="img" aria-label="Padrão de ritmo">${x.strum.map((a,i)=>`<g class="cell" transform="translate(${10+i*64} 8)"><rect x="3" y="0" width="58" height="66" rx="4" fill="${a?'#ffffff':'none'}" stroke="#c6d0ce" ${a?'':'stroke-dasharray="4 3"'}/><text x="32" y="32" text-anchor="middle" font-size="28" fill="${a?'#14222b':'#9aa9ae'}" font-family="Bricolage Grotesque,serif">${a||'·'}</text><text x="32" y="57" text-anchor="middle" font-size="15" fill="#51616a" font-family="Bricolage Grotesque,serif">${x.count[i]}</text>${a?'<line x1="32" x2="32" y1="80" y2="128" stroke="#c6d0ce" stroke-dasharray="3 3"/>':''}</g>`).join('')}<g class="hits"></g><line class="ph" x1="42" x2="42" y1="2" y2="134" stroke="#b3203f" stroke-width="3"/></svg></div><p class="vv-small">Cada bolinha é um ataque teu: em cima da linha = a tempo; à esquerda = cedo; à direita = tarde.${x.pn?'':' A seta por baixo é o que a câmara viu a tua mão fazer.'}</p><div class="vv-eye" hidden><div></div><p class="vv-small">Senta-te de frente para a câmara, com a mão que toca bem visível. As imagens são analisadas só no teu browser: não são gravadas nem enviadas.</p></div>${x.chords?`<div class="vv-big"><b>${cname(x.chords[0])}</b><span></span></div>`:''}`}
  if(x.k==='livre'){const ns=[];if(x.pn){for(let m=x.from;m<=x.to;m++)if(x.pcs.includes(LET[m%12]))ns.push(m);T.B=kb(ns,x.from,x.to)}const a=x.from||5,z=x.to||8;if(!x.pn)for(let s=6;s>=1;s--)for(let f=a;f<=z;f++)if(x.pcs.includes(LET[midiOf(s,f)%12]))ns.push([s,f]);if(!x.pn)T.B=brd(ns,Math.max(1,a-1),z+1);return `<div class="vv-big"><b>${x.secs||30}</b><span>segundos</span></div><div class="vv-board">${T.B.svg}</div><div class="vv-tally">${x.pcs.map(p=>`<span data-p="${p}"><span>${nb(LET.indexOf(p))}</span><i></i></span>`).join('')}</div>`}
  if(x.k==='bend')return `<div class="vv-big"><b>–</b><span></span></div><canvas class="vv-bend"></canvas>`;
  return ''}
const say=(h,c='')=>{const m=$$(T.el,'.vv-msg');m.className='vv-msg '+c;m.innerHTML=h};
const prog=p=>$$(T.el,'.vv-prog i').style.width=Math.round(p*100)+'%';
let demoT=[];function demoStop(){if(demoT.length){demoT.forEach(clearTimeout);demoT=[];K.stop();PK&&PK.stop()}}
function halt(){if(!T||!T.run)return;T.run=null;S.free('trainer');Eye.close();{const e=$$(T.el,'.vv-eye');if(e)e.hidden=true}const b=$$(T.el,'[data-vv=go]');if(b)b.innerHTML=goLab(T.list[T.i]);['skip','hint','again'].forEach(k=>{const q=$$(T.el,`[data-vv=${k}]`);if(q)q.hidden=true});const e=$$(T.el,'.vv-tr');e&&e.classList.remove('live')}
async function go(){if(T.run){halt();say('Parado. Podes recomeçar quando quiseres.');return}
  demoStop();if(T.list[T.i].k==='ouvido')return earGo();const me=T;say('A ligar…');try{await S.open()}catch(e){errBox(T.el,e);return}
  let eye='';const xr=T&&T.list[T.i].k==='ritmo'&&!T.list[T.i].pn&&T.eye;if(xr)try{await Eye.open()}catch(e){eye='Não consegui abrir a câmara, por isso este treino só avalia o tempo e não a direção. Autoriza a câmara no cadeado ao lado do endereço do site.'}
  if(T!==me||!T.el.isConnected||T.run){if(!T||!T.run){Eye.close();if(!S.M.users.size)S.shut()}return}
  const x=T.list[T.i],n=x.seq?x.seq.length:0;$$(T.el,'.vv-stage').innerHTML=stage(x);$$(T.el,'.vv-tr').classList.add('live');
  const R=T.run={x,i:0,n,ok:[],t0:0,on:-9,since:now(),hold:0,wr:0,wn:null,err:false,tempo:T.mode==='tempo',beat:-99,hits:[],dirs:[],pend:[],extra:0,cN:0,trace:[],mt:x.meter||4,lv:[],cb:0,mx:0};combo();
  if(x.k==='ritmo'&&!x.pn){const e=$$(T.el,'.vv-eye');e.hidden=!Eye.on&&!eye;if(Eye.on)e.firstChild.appendChild(Eye.video);if(eye)e.lastChild.textContent=eye}
  $$(T.el,'[data-vv=go]').innerHTML='■ Parar';$$(T.el,'[data-vv=skip]').hidden=R.tempo||x.k==='livre'||!!x.todos;const h=$$(T.el,'[data-vv=hint]');if(h)h.hidden=false;prog(0);
  if(R.tempo){const bt=60/T.bpm;R.bt=bt;R.dt=x.k==='acordes'?bt*(x.beats||4):bt/(x.per||(x.k==='ritmo'?2:1));R.t0=now()+R.mt*bt+.3;if(x.k==='notas'){let c=0;R.st=x.seq.map((_,j)=>{const a=R.t0+c;c+=x.du?x.du[j]*bt:R.dt;return a});R.ln=x.seq.map((_,j)=>x.du?x.du[j]*bt:R.dt)}say(`Prepara-te: ${R.mt} tempos de contagem…`)}
  else say(x.k==='livre'?'Toca! O tempo começa na primeira nota.':'Estou a ouvir…');
  if(x.k==='procura'&&!x.todos)R.order=x.seq.map((_,j)=>j).sort(()=>Math.random()-.5);
  if(x.eco){$$(T.el,'[data-vv=again]').hidden=false;ecoPlay()}
  show();S.use('trainer',frame,()=>{if(T&&T.run){halt();say('O microfone foi desligado.')}})}
// frase para repetir de ouvido: enquanto toca, o microfone é ignorado
function ecoPlay(){const x=T.list[T.i],R=T.run;(x.pn&&PK?PK:K).play(x.seq.map(mo),{gap:.55,dur:.6});say('Ouve com atenção…');const w=x.seq.length*.55+1.3;R.since=now()+w-.2;R.err=R.err||false;clearTimeout(T.ec);T.ec=setTimeout(()=>{if(T&&T.run===R){R.since=now();say(R.i?`Agora tu, a partir da ${R.i+1}.ª nota.`:'Agora tu: repete a frase.')}},w*1000)}
// acertos seguidos
function combo(ok){const R=T.run,e=$$(T.el,'.vv-cb');if(!R||!e)return;if(ok!=null){R.cb=ok?R.cb+1:0;R.mx=Math.max(R.mx,R.cb)}e.hidden=R.cb<4;if(R.cb>=4){e.innerHTML=`<b>${R.cb}</b> seguidas${R.cb>=16?' — imparável!':R.cb>=8?' — que série!':''}`;e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}}
/* treino de ouvido: toca dois sons, um acorde ou uma escala e a pessoa escolhe */
function earGo(){const x=T.list[T.i],n=x.n||8;T.run={x,i:0,n,ok:[],cb:0,mx:0,ear:true};$$(T.el,'.vv-stage').innerHTML=stage(x);$$(T.el,'.vv-tr').classList.add('live');$$(T.el,'[data-vv=go]').innerHTML='■ Parar';prog(0);combo();earNext()}
function earNext(){const R=T.run,x=R.x;let a;do a=Math.random()*x.set.length|0;while(x.set.length>2&&a===R.a);R.a=a;const al=x.set[a][1],iv=al[Math.random()*al.length|0],lo=Math.min(...iv),hi=Math.max(...iv);R.ms=iv.map(v=>v+Math.max(48-lo,Math.min(72-hi,52-lo+(Math.random()*9|0))));R.lock=false;
  $$(T.el,'.vv-big .cnt').textContent=`${R.i+1} de ${R.n}`;T.el.querySelectorAll('.vv-ans button').forEach(b=>{b.disabled=false;b.className=''});$$(T.el,'[data-vv=rehear]').disabled=false;say('Ouve…');earPlay()}
function earPlay(ms){const R=T.run,x=R.x,q=ms||R.ms,I=x.pn&&PK?PK:K;K.stop();PK&&PK.stop();if(x.harm)I.play(q,{dur:1.6});else I.play(q,{gap:q.length>4?.3:q.length>2?.4:.6,dur:.7})}
function earPick(j,b){const R=T.run;if(!R||!R.ear||R.lock)return;R.lock=true;const x=R.x,ok=j===R.a;R.ok[R.i]=ok?1:0;combo(ok);b.classList.add(ok?'ok':'no');const right=T.el.querySelector(`[data-va="${R.a}"]`);right.classList.add('ok');T.el.querySelectorAll('.vv-ans button').forEach(q=>q.disabled=true);
  say(ok?`Certo: ${x.set[R.a][0]} ✓`:`Era <b>${x.set[R.a][0]}</b>. Ouve outra vez:`,ok?'good':'bad');if(!ok)earPlay();R.i++;prog(R.i/R.n);
  setTimeout(()=>{if(!T||T.run!==R)return;if(R.i>=R.n)finish(R.ok.filter(Boolean).length/R.n,`${R.ok.filter(Boolean).length} de ${R.n} certas.`);else earNext()},ok?1000:Math.max(2400,(x.harm?1.8:R.ms.length*.35+1)*1000))}
const tgt=()=>{const R=T.run;return R.x.seq[R.order?R.order[R.i]:R.i]};
function show(){const R=T.run,x=R.x,el=T.el;el.querySelectorAll('.vv-chips span').forEach((c,j)=>{c.classList.toggle('on',j===R.i);c.classList.toggle('ok',R.ok[j]===1);c.classList.toggle('no',R.ok[j]===0)});
  const c=$$(el,'.vv-chips .on');if(c){const p=c.parentNode;p.scrollLeft=c.offsetLeft-p.offsetLeft-p.clientWidth/2+30}
  if(R.i>=R.n)return;const q=tgt(),big=$$(el,'.vv-big b'),sub=$$(el,'.vv-big span');
  if(x.eco){const f=!R.i,[px,py]=T.B.at(q);big.innerHTML=f?nb(mo(q)):'?';sub.textContent=`nota ${R.i+1} de ${R.n}${f?'':' — de ouvido'}`;$$(el,'.vv-live').innerHTML='';$$(el,'.vv-target').innerHTML=f?`<g transform="translate(${px} ${py})"><circle r="20" fill="none" stroke="#f3a712" stroke-width="4" class="cf-pulse"/></g>${dot(px,py,lt(mo(q)),'#b3203f',14)}`:''}
  else if(x.k==='notas'&&x.pn){const j=R.i,m=q,f=x.fg&&x.fg[j],[px,py]=T.B.at(m);big.innerHTML=x.hide?'?':nb(m);sub.textContent=x.hide?'lê a nota na pauta e toca-a':[f?`dedo ${f}`:'',x.hand==='l'?'mão esquerda':x.hand==='r'?'mão direita':'',x.vol?(x.vol[j]==='f'?'forte (f)':'suave (p)'):''].filter(Boolean).join(' · ');
    if(x.staff)el.querySelectorAll('.vv-stage .cf-nt').forEach((c,k)=>c.classList.toggle('on',k===x.nt[j]));$$(el,'.vv-live').innerHTML='';$$(el,'.vv-target').innerHTML=x.hide?'':`<g transform="translate(${px} ${py})"><circle r="20" fill="none" stroke="#f3a712" stroke-width="4" class="cf-pulse"/></g>${dot(px,py,f?String(f):lt(m),x.hand==='l'?'#147a52':'#b3203f',14)}`}
  else if(x.k==='notas'){const [s,f]=q,m=midiOf(s,f),[px,py]=T.B.pos(s,f);big.innerHTML=nb(m);sub.textContent=`${s}.ª corda · ${f?'casa '+f:'solta'}`;$$(el,'.vv-target').innerHTML=`<g transform="translate(${px} ${py})"><circle r="20" fill="none" stroke="#f3a712" stroke-width="4" class="cf-pulse"/></g>${dot(px,py,LET[m%12],'#b3203f',14)}`;$$(el,'.vv-live').innerHTML=''}
  if(x.k==='procura'&&!x.todos&&x.pn){big.innerHTML=nb(q);sub.textContent='encontra esta tecla (em qualquer oitava)';$$(el,'.vv-target').innerHTML=''}
  else if(x.k==='procura'&&!x.todos){const [s,f]=q;big.innerHTML=nb(midiOf(s,f));sub.textContent=`na ${s}.ª corda (${SN[s]}, ${SL[s]}${s===6?' grave':s===1?' agudo':''})`;$$(el,'.vv-target').innerHTML=''}
  if(x.k==='acordes'){$$(el,'.vv-chord .now').innerHTML=csvg(q);$$(el,'.vv-chord .nm').textContent=cname(q);$$(el,'.vv-chord .pt').textContent=cpt(cname(q));const nx=x.seq[R.i+1];$$(el,'.vv-chord .nx').textContent=nx?'a seguir: '+cname(nx):'último acorde';R.pcs=pcsOf(q);if(x.pn)R.J=D.Judge(msOf(q),rootOf(q),[]);else{const pv=R.i&&CH[x.seq[R.i-1]].f,f=CH[q].f;R.J=D.Judge(K.midisOf(f),R.root,pv?pv.map((y,k)=>y!=null&&f[k]==null?midiOf(6-k,y):0).filter(Boolean):[])}R.root=rootOf(q);
    $$(el,'.vv-tones').innerHTML=R.pcs.map(p=>`<span data-p="${p}">${nb(p)}</span>`).join('')}
  if(x.k==='bend'){const [s,a,b]=q;big.textContent=`casa ${a} → som da casa ${b}`;sub.textContent=`${s}.ª corda: ${nm(midiOf(s,a))} sobe até ${nm(midiOf(s,b))}`;R.ph=0;R.trace=[]}}
const pcsOf=n=>[...new Set(msOf(n).map(m=>m%12))];
const rootOf=n=>{const [,a,b]=cname(n).match(/^([A-G])([#♯♭]?)/);return(LET.indexOf(a)+(b==='♭'?11:b?1:0))%12};
function step(ok){const R=T.run;if(R.x.eco){const q=tgt(),[a,b]=T.B.at(q);$$(T.el,'.vv-found').innerHTML+=dot(a,b,lt(mo(q)),ok?'#147a52':'#c25a12',14,'cf-pop');const c=T.el.querySelectorAll('.vv-chips span[data-j]')[R.i];if(c)c.innerHTML=nb(mo(q))}combo(!!ok);R.ok[R.order?R.order[R.i]:R.i]=ok?1:0;R.i++;R.since=now();R.hold=0;R.wr=0;R.err=false;R.cN=0;prog(R.i/R.n);if(R.i>=R.n){show();const v=R.x.vol?force(R):null;finish(R.ok.filter(Boolean).length/R.n*(v?v.k:1),v?v.t:'')}else show()}
// dinâmica: a parte forte soou mesmo mais alto do que a suave?
function force(R){const md=c=>{const a=R.lv.filter(y=>y[0]===c).map(y=>y[1]).sort((p,q)=>p-q);return a.length?a[a.length>>1]:0},p=md('p'),f=md('f'),q=p&&f?f/p:0,s=q.toFixed(1).replace('.',',');return q>=1.6?{k:1,t:`A parte forte soou ${s}× mais alto do que a suave. Boa diferença!`}:{k:.6,t:q?`A parte forte soou só ${s}× mais alto. Exagera: a suave quase a sussurrar, a forte com o peso do braço.`:'Não ouvi as duas partes.'}}
function finish(p,extra=''){const R=T.run,x=R.x,real=Math.round(p*100),tm=T.mode==='tempo'&&!R.ear,slow=(x.tempo||(x.k==='ritmo'&&x.lv))&&T.bpm<x.bpm,pct=slow?Math.min(79,real):real,[wl,wi]=where(T.i);
  saveBest(wl,wi,pct);T.save(wl,wi,pct,tm?T.bpm:0);halt();$$(T.el,'.vv-cb').hidden=true;const nx=T.i+1<T.list.length,up=nx&&!T.flat&&lvOf(T.list[T.i+1])!==lvOf(x),fast=tm&&real>=90&&(x.k==='notas'||x.k==='acordes'||x.k==='ritmo');
  if(slow&&real>=80)extra+=`${extra?' ':''}Limpo a ${T.bpm} bpm! Para o treino contar como passado, faz o mesmo a ${x.bpm}.`;if(R.mx>=8)extra+=`${extra?' ':''}Melhor série: ${R.mx} seguidas.`;
  $$(T.el,'.vv-prog i').style.width='100%';
  say(`<span class="vv-res"><b>${real}%</b><span>${slow&&real>=80?'Boa, já tens os movimentos.':pct>=95?'Excelente, está mesmo limpo!':pct>=80?'Muito bem, treino passado ✓':pct>=50?'Já está a sair. Repete mais devagar e vais ver a diferença.':R.ear?'O ouvido treina-se: canta o que ouves antes de responder.':'Vai com calma: ouve o exemplo, baixa a velocidade e tenta outra vez.'}${extra?`<br>${extra}`:''}</span></span>
   <span class="cz-ctas"><button class="cz-btn ghost" type="button" data-vv="go">↻ Repetir</button>${fast||slow&&real>=80?`<button class="cz-btn ghost" type="button" data-vv="faster">Mais rápido: ${slow?Math.min(x.bpm,T.bpm+8):T.bpm+8} bpm</button>`:''}${nx?`<button class="cz-btn" type="button" data-vex="${T.i+1}">${up?`Subir para ${LV[lvOf(T.list[T.i+1])]} →`:'Treino seguinte →'}</button>`:''}${!T.flat&&lvOf(x)===1&&(up||!nx)?'<button class="cz-btn" type="button" data-vv="tovideo">Gravar o vídeo ↓</button>':''}</span>`,pct>=80?'good':'');tabs()}
// atualiza as percentagens dos separadores sem redesenhar o treino (o resultado fica à vista)
function tabs(){const el=T.el,msg=$$(el,'.vv-ex'),tmp=document.createElement('div'),keep=T.el,bpm=T.bpm,mode=T.mode;T.el=tmp;try{draw()}finally{T.el=keep;T.bpm=bpm;T.mode=mode}['.vv-lvs','.vv-tabs'].forEach(q=>{const a=$$(el,q),b=$$(tmp,q);if(a&&b)a.replaceWith(b)})}
// a nota m foi tocada agora? (nota sozinha, ou nota nova com outras cordas ainda a soar)
const octave=(f,a,lo,m)=>D.octUp(f.buf.subarray(0,f.buf.length-Math.round((a+.05)*f.sr)),f.buf,f.sr,lo,m);
function heard(f,m,from,needOnset){const R=T.run;if(f.muted)return false;const on=R.on>=from-.02;
  if(f.midi!=null&&Math.abs(f.midi-m)<.5&&(!needOnset||on)){if(++R.hold>=3)return true}else if(f.midi!=null)R.hold=0;
  const a=f.t-R.on;if(on&&a>.11&&a<.34&&R.fr!==R.on){const lo=a>.16?R.x.seq.slice(Math.max(0,R.i-3),R.i).map(mo).filter(n=>n<m&&(m-n)%12===0).pop():null;if(lo!=null&&(f.note==null||f.note===lo||f.clarity<.94)&&octave(f,a,lo,m)){R.fr=R.on;return true}
    if(f.clarity>.94&&f.note!=null&&f.note!==m&&(m-f.note)%12===0)return false;
    if(f.t-(R.ft||0)>.035){R.ft=f.t;const cut=Math.round((a+.05)*f.sr);if(D.fresh(f.buf.subarray(0,f.buf.length-cut),f.buf,f.sr,m)){R.fr=R.on;return true}}}
  return false}
function beatUI(R,t){const b=Math.floor((t-R.t0)/R.bt+1e-6);if(b===R.beat||b<-R.mt)return;R.beat=b;const k=((b%R.mt)+R.mt)%R.mt;$$(T.el,'.vv-beats').querySelectorAll('i').forEach((q,j)=>q.classList.toggle('on',j===k));
  if(b<0)say(`<b class="vv-cnt">${b+R.mt+1}</b>`);else if(b===0)say('Toca!');if(T.click)S.click(R.t0+(b+1)*R.bt,k===R.mt-1)}  // marca já o clique seguinte, para sair certo
function frame(f){if(!T||!T.run)return;const R=T.run,x=R.x,el=T.el;wave($$(el,'.vv-wave'),f);const n=$$(el,'.vv-note b');if(f.midi!=null&&x.k!=='acordes'&&f.note!==R.nn){R.nn=f.note;n.innerHTML=nb(f.note)}
  if(f.onset){R.on=f.t;if(x.k==='acordes'){const e=f.buf.length-Math.round(.045*f.sr);R.bf=f.buf.slice(e-16384,e)}}if(R.tempo){beatUI(R,f.t);if(f.t<R.t0-.25)return}
  FR[x.k](f,R,x)}
const FR={
 notas(f,R,x){const m=mo(tgt()),pv=R.i?mo(x.seq[R.i-1]):null,got=()=>{if(x.vol)R.lv.push([x.vol[R.i],f.rms])};
  if(R.tempo){const a=R.st[R.i],l=Math.min(R.ln[R.i],R.dt*2);  // cada nota vale de um pouco antes do seu tempo até pouco antes da seguinte
    if(f.t>a+l*.8){step(0);return}
    if(f.t>a-l*.2&&heard(f,m,a-l*.25,pv===m)){got();step(1)}return}
  if(heard(f,m,R.since,pv===m)){got();say(`${nm(m)} ✓`,'good');step(!R.err);return}
  wrong(f,R,m,pv)},
 procura(f,R,x){
  if(x.todos){let j=x.seq.findIndex((q,i)=>R.ok[i]==null&&f.midi!=null&&Math.abs(f.midi-mo(q))<.4);const oa=f.t-R.on;if(j<0&&f.note!=null&&oa>.16&&oa<.34&&R.ft&&R.on>R.ft&&x.seq.some((q,i)=>R.ok[i]!=null&&mo(q)===f.note)){j=x.seq.findIndex((q,i)=>R.ok[i]==null&&mo(q)>f.note&&(mo(q)-f.note)%12===0&&octave(f,oa,f.note,mo(q)));if(j>=0){R.hj=j;R.hold=9}}if(j<0){R.hold=0;if(R.ft&&R.on>R.ft&&f.t-R.on>.45&&f.t-R.on<1&&f.midi!=null&&x.seq.some((q,i)=>R.ok[i]!=null&&Math.abs(f.midi-mo(q))<.4))say(`Ainda oiço o ${nm(f.note)} que já encontraste. ${x.pn?'Larga essa tecla':'Abafa as cordas com a mão'} e toca o próximo.`);else if(f.note!=null&&f.clarity>.93&&x.seq.every(q=>mo(q)%12!==f.note%12)&&f.t-R.on<1)say(`Isso é um ${nm(f.note)}. Procura um ${nm(mo(x.seq[0]))}.`);return}
    if(R.hj!==j){R.hj=j;R.hold=0}if(++R.hold<5)return;R.hold=0;R.ft=f.t;const m=mo(x.seq[j]);R.ok[j]=R.shown?0:1;$$(T.el,'.vv-found').innerHTML+=spots(T.B,m,1,x.to||12,'#147a52');const c=R.ok.filter(v=>v!=null).length;say(`${nm(m)} encontrado ✓ (${c} de ${R.n})`,'good');prog(c/R.n);
    if(c===R.n)finish(R.ok.filter(Boolean).length/R.n);return}
  const q=tgt();let m=mo(q);if(x.any&&f.note!=null&&(f.note-m)%12===0)m=f.note;if(heard(f,m,R.since,false)){$$(T.el,'.vv-found').innerHTML+=x.pn?spots(T.B,m,0,0,'#147a52'):dot(...T.B.at(q),LET[m%12],'#147a52',14,'cf-pop');say(x.pn?`${nm(m)} ✓`:`${nm(m)} ✓ — ${q[1]?'casa '+q[1]:'corda solta'}`,'good');$$(T.el,'.vv-target').innerHTML='';step(!R.err&&!R.shown);R.shown=false;return}
  wrong(f,R,m,null)},
 acordes(f,R,x){if(f.muted||f.t-(R.ct||0)<.06)return;R.ct=f.t;const st=R.tempo?R.t0+R.i*R.dt:R.since,me=cname(tgt());
  if(R.tempo&&f.t>st+R.dt-.12){step(0);return}
  const a=f.t-R.on,els=T.el.querySelectorAll('.vv-tones span');
  if(R.on<st-.2||f.rms<.0015||!R.bf){if(R.on<st-.2)els.forEach(e=>e.classList.remove('on'));return}
  if(R.jo!==R.on){R.jo=R.on;R.J.strum()}if(a<.28)return;
  const {yes,bad,r,c}=R.J.push(R.bf,f.buf,f.sr);els.forEach((e,j)=>e.classList.toggle('on',r.have[j]));$$(T.el,'.vv-note b').textContent=yes?me:r.guess.s>.8?r.guess.name:'…';
  if(yes&&x.inv){const N=D.notesOf(f.buf,f.sr).notes,lo=Math.min(...msOf(tgt()));let b=38;while(b<84&&!(N[b]>.35))b++;if(b!==lo){if(a>.5&&R.wo!==R.on){R.wo=R.on;R.err=R.wr++>0||R.err;say(`As notas são do acorde, mas esta posição é outra: a mais grave tem de ser o <b>${nm(lo)}</b>.`)}return}}
  if(yes){say(`${me} ✓`,'good');step(!R.err);return}
  if(a<.55||a>.9||R.wo===R.on)return;R.wo=R.on;R.err=R.wr++>0||R.err;  // a primeira falha de cada acorde não conta
  const miss=R.pcs.filter((_,j)=>!r.have[j]).map(nm),g=r.guess,gs=[g.r,(g.r+(g.q?3:4))%12,(g.r+7)%12];
  say(g.s>.85&&g.name!==me&&gs.some(q=>!R.pcs.includes(q)&&c[q]>.4)?`Isto soa a <b>${g.name}</b>, não a ${me}. ${miss.length?`Falta o ${miss.join(', ')}: c`:'C'}onfirma os dedos no diagrama.`
   :bad?`Quase: oiço um <b>${nm(bad)}</b> a mais, que não é do ${me}. ${x.pn?'Vê se um dedo apanhou a tecla do lado.':'Vê se um dedo saiu do sítio ou se tocaste uma corda marcada com ×.'}`
   :miss.length?`Falta ouvir-se: <b>${miss.join(', ')}</b>. ${x.pn?'Carrega em todas as teclas ao mesmo tempo, com o mesmo peso.':'Toca corda a corda e vê qual está abafada.'}`:x.pn?'Quase. Toca outra vez, com as teclas todas ao mesmo tempo, e confirma os dedos no desenho.':'Quase. Toca outra vez, corda a corda, e confirma os dedos no diagrama.')},
 ritmo(f,R,x){const n=x.strum.length,k=(f.t-R.t0)/R.dt,tot=n*(x.bars||4);const ph=$$(T.el,'.ph');if(k>=0)ph.setAttribute('transform',`translate(${(k%n)*64} 0)`);
  const cell=Math.floor(k);if(cell!==R.cell&&cell>=0&&cell<tot){R.cell=cell;T.el.querySelectorAll('.vv-rh .cell').forEach((c,j)=>c.classList.toggle('on',j===cell%n));prog(cell/tot);
    if(cell%n===0){$$(T.el,'.hits').innerHTML='';if(x.chords)$$(T.el,'.vv-big b').textContent=cname(x.chords[Math.floor(cell/n)%x.chords.length])}}
  if(f.onset){const p=(f.t-.035-R.t0)/R.dt;let b=-1,d=9;for(let j=Math.max(0,Math.floor(p)-1);j<=Math.min(tot-1,Math.ceil(p)+1);j++)if(x.strum[j%n]&&Math.abs(p-j)<Math.abs(d)){d=p-j;b=j}
    const ms=d*R.dt;if(b>=0&&Math.abs(ms)<Math.min(.17,R.dt*.55)&&R.hits[b]==null){R.hits[b]=ms;const c=Math.abs(ms)<=.07?'#147a52':'#f3a712';
      $$(T.el,'.hits').innerHTML+=`<circle cx="${42+(b%n)*64+Math.max(-28,Math.min(28,ms*220))}" cy="104" r="8" fill="${c}" stroke="#f7faf9" stroke-width="2"/>`;if(Eye.on)R.pend.push([b,f.t-.035]);say(Math.abs(ms)<=.07?'A tempo ✓':ms<0?'Um pouco cedo':'Um pouco tarde',Math.abs(ms)<=.07?'good':'')}
    else if(p>-.5&&p<tot)R.extra++}
  while(R.pend.length&&f.t>R.pend[0][1]+.2){const [b,t]=R.pend.shift(),d=Eye.dir(t);if(!d)continue;const good=(d>0)===(x.strum[b%n]==='↓');R.dirs[b]=good?1:-1;
    if(Math.floor(b/n)===Math.floor(R.cell/n))$$(T.el,'.hits').innerHTML+=`<text x="${42+(b%n)*64}" y="146" text-anchor="middle" font-size="22" font-weight="700" fill="${good?'#147a52':'#b3203f'}">${d>0?'↓':'↑'}</text>`;
    if(!good)say(`Aí a mão foi para ${d>0?'baixo':'cima'}, e a seta era ${x.strum[b%n]}. Mantém o pêndulo: baixo nos números, cima nos “e”.`)}
  if(k>tot+.4){const dg=R.dirs.filter(y=>y>0).length,dw=R.dirs.filter(y=>y<0).length;const want=[...Array(tot).keys()].filter(j=>x.strum[j%n]),v=want.map(j=>R.hits[j]),got=v.filter(y=>y!=null),pts=v.reduce((a,y)=>a+(y==null?0:Math.abs(y)<=.07?1:.6),0),av=got.length?got.reduce((a,b)=>a+b,0)/got.length*1000:0;
    finish(Math.max(0,(pts-R.extra*.3-dw*.5)/want.length),got.length?`${got.length} de ${want.length} ataques ouvidos${R.extra?`, ${R.extra} a mais`:''}. ${Math.abs(av)<25?'Estás mesmo em cima do tempo.':av<0?`Tendes a adiantar-te (${Math.round(-av)} ms): respira e espera pelo clique.`:`Tendes a atrasar-te (${Math.round(av)} ms): prepara a mão antes do clique.`}${dg+dw?` Direção: ${dg} de ${dg+dw} certas.`:Eye.on?' A câmara não viu bem a tua mão: afasta-te um pouco e confirma a luz.':''}`:`Não ouvi nenhum ataque. Aproxima ${x.pn?'o microfone do piano':'a guitarra do microfone'}.`)}},
 livre(f,R,x){const secs=x.secs||30;if(!R.st){if(f.midi==null)return;R.st=f.t;R.in=0;R.all=0;R.cnt={}}
  const l=secs-(f.t-R.st);$$(T.el,'.vv-big b').textContent=Math.max(0,Math.ceil(l));prog(1-l/secs);
  if(f.midi!=null){R.hold=f.note===R.wn?R.hold+1:0;R.wn=f.note;if(R.hold===4&&(f.note!==R.ln||R.on>R.lt)){R.ln=f.note;R.lt=f.t;R.all++;const p=LET[f.note%12],ok=x.pcs.includes(p);$$(T.el,'.vv-live').innerHTML=spots(T.B,f.note,T.B.from,T.B.to,ok?'#f3a712':'#b3203f');
     if(ok){R.in++;R.cnt[p]=(R.cnt[p]||0)+1;const mx=Math.max(...Object.values(R.cnt));T.el.querySelectorAll('.vv-tally>span').forEach(s=>s.lastChild.style.height=Math.round((R.cnt[s.dataset.p]||0)/mx*46)+'px');say(p===x.root?`${nm(f.note)} — a nota-casa da escala. Bom sítio para acabar uma frase.`:`${nm(f.note)} ✓`,'good')}else say(`${nm(f.note)} não é desta escala. ${x.pn?'Passa para uma das teclas marcadas.':'Desliza uma casa para o lado.'}`)}}
  if(l<=0){const p=LET[(R.ln||0)%12],u=Object.keys(R.cnt).length;finish(R.all>=5?R.in/R.all:0,R.all<5?'Ouvi muito poucas notas. Arrisca mais!':`${R.all} notas, ${R.in} dentro da escala, ${u} das ${x.pcs.length} notas da escala usadas. ${p===x.root?`Acabaste no ${nm(LET.indexOf(p))}, a tónica: soa a final.`:`Experimenta acabar no ${nm(LET.indexOf(x.root))}, a tónica.`}`)}},
 bend(f,R){const [s,a,b]=tgt(),A=midiOf(s,a),B=midiOf(s,b);R.trace.push([f.t,f.midi]);while(R.trace[0][0]<f.t-4)R.trace.shift();
  const cv=$$(T.el,'.vv-bend'),dpr=Math.min(2,devicePixelRatio||1),w=cv.width=cv.clientWidth*dpr|0,h=cv.height=cv.clientHeight*dpr|0,g=cv.getContext('2d'),lo=A-1,hi=B+1,y=m=>h-(m-lo)/(hi-lo)*h;
  g.fillStyle='rgba(20,122,82,.25)';g.fillRect(0,y(B+.25),w,y(B-.25)-y(B+.25));g.font=`${15*dpr}px "Bricolage Grotesque",serif`;for(let m=A;m<=B;m++){g.strokeStyle=m===B?'#147a52':'#c6d0ce';g.lineWidth=dpr;g.beginPath();g.moveTo(0,y(m));g.lineTo(w,y(m));g.stroke();g.fillStyle='#51616a';g.fillText(nm(m)+(m===B?' — chega aqui':m===A?' — começa aqui':''),8*dpr,y(m)-5*dpr)}
  g.strokeStyle='#b3203f';g.lineWidth=3*dpr;g.beginPath();let pen=false;R.trace.forEach(([t,m])=>{if(m==null||m<lo||m>hi){pen=false;return}const px=w-(f.t-t)/4*w;pen?g.lineTo(px,y(m)):g.moveTo(px,y(m));pen=true});g.stroke();
  if(f.midi==null)return;
  if(R.ph===0){if(Math.abs(f.midi-A)<.35){if(++R.hold>=4){R.ph=1;R.hold=0;say('Agora empurra a corda até à zona verde…')}}else{R.hold=0;if(Math.abs(f.midi-B)<.3&&f.onset)say('Começa na nota de baixo e só depois faz o bend.')}}
  else{if(Math.abs(f.midi-B)<.25){if(++R.hold>=6){say('Bend afinado ✓','good');step(!R.err)}}else{R.hold=0;if(f.midi>B+.35){say('Passaste da nota: empurra um pouco menos.');R.err=true}else if(f.midi>A+.4)say(`Falta subir ${Math.max(5,Math.round((B-f.midi)*100))} cents (100 = uma casa).`)}}}};
function wrong(f,R,m,pv){const s=R.x.pn?0:tgt()[0];if(f.midi==null||f.muted||f.clarity<.93||f.note===m||R.on<R.since-.02||f.t-R.on<.13){R.wr=0;return}
  if(f.note!==R.wn){R.wn=f.note;R.wr=0}if(++R.wr!==6||R.wo===R.on||(f.note===pv&&f.t-R.since<.4))return;R.wo=R.on;R.err=true;
  const d=m-f.note,a=Math.abs(d);if(R.x.eco){$$(T.el,'.vv-live').innerHTML=spots(T.B,f.note,T.B.from,T.B.to,'#c25a12');say(d%12===0?`É um ${nm(m)}, mas noutra oitava: ${d>0?'mais agudo':'mais grave'}.`:`Tocaste <b>${nm(f.note)}</b>. A nota certa é ${a<=2?'um pouco ':''}mais ${d>0?'aguda':'grave'}.`,'bad');return}if(T.B)$$(T.el,'.vv-live').innerHTML=spots(T.B,f.note,T.B.from,T.B.to,'#c25a12');
  if(R.x.pn){say(R.x.hide?`Isso é um ${nm(f.note)}. Conta as linhas e os espaços outra vez.`:d%12===0?`É um ${nm(m)}, mas noutra oitava: procura o que está marcado, mais à ${d>0?'direita':'esquerda'}.`:`Tocaste <b>${nm(f.note)}</b>. O ${nm(m)} está ${a<=2?'logo ao lado, ':'mais '}à ${d>0?'direita':'esquerda'}.`,'bad');return}
  say(d%12===0?`É um ${nm(m)}, mas noutra oitava. Procura o da ${s}.ª corda.`:a<=4?`Tocaste <b>${nm(f.note)}</b>. O ${nm(m)} está ${a} ${a===1?'casa':'casas'} ${d>0?'à frente (para o corpo)':'atrás (para a cabeça)'}, na mesma corda.`:`Tocaste <b>${nm(f.note)}</b>. Confirma se estás na ${s}.ª corda.`,'bad')}
function demo(){if(demoT.length){demoStop();return}halt();const x=T.list[T.i],sp=60/(T.bpm||60),at=(t,fn)=>demoT.push(setTimeout(()=>T&&fn(),t*1000)),chip=j=>{T.el.querySelectorAll('.vv-chips span').forEach((c,i)=>c.classList.toggle('on',i===j));const c=$$(T.el,'.vv-chips .on');if(c)c.parentNode.scrollLeft=c.offsetLeft-c.parentNode.offsetLeft-c.parentNode.clientWidth/2};let end=0;
  if(x.pn&&x.k==='notas'){let c=0;x.seq.forEach((m,j)=>{const l=(x.du?x.du[j]:1/(x.per||1))*sp;at(c,()=>{PK.play([m],{dur:l*.92,vol:x.vol?(x.vol[j]==='f'?1:.2):1});chip(j);if(x.staff)T.el.querySelectorAll('.vv-stage .cf-nt').forEach((q,k)=>q.classList.toggle('on',k===x.nt[j]));$$(T.el,'.vv-target').innerHTML=spots(T.B,m,0,0,'#b3203f')});c+=l});end=c}
  else if(x.k==='notas'){const dt=Math.min(.7,sp/(x.per||1));x.seq.forEach(([s,f],j)=>at(j*dt,()=>{K.play([midiOf(s,f)]);chip(j);const [px,py]=T.B.pos(s,f);$$(T.el,'.vv-target').innerHTML=dot(px,py,LET[midiOf(s,f)%12],'#b3203f',14,'cf-pop')}));end=x.seq.length*dt}
  if(x.k==='acordes'){x.seq.forEach((c,j)=>at(j*1.6,()=>{x.pn?PK.play(msOf(c),{dur:1.4}):K.strum(msOf(c));chip(j);$$(T.el,'.vv-chord .now').innerHTML=csvg(c);$$(T.el,'.vv-chord .nm').textContent=cname(c);$$(T.el,'.vv-chord .pt').textContent=cpt(cname(c))}));end=x.seq.length*1.6}
  if(x.k==='ritmo'){const n=x.strum.length,dt=sp/(x.per||2);for(let j=0;j<n*2;j++)at(j*dt,()=>{const a=x.strum[j%n];T.el.querySelectorAll('.vv-rh .cell').forEach((c,i)=>c.classList.toggle('on',i===j%n));$$(T.el,'.ph').setAttribute('transform',`translate(${(j%n)*64} 0)`);if(a&&x.pn)PK.play([x.m||60],{dur:dt*.8});else if(a){const ms=K.midisOf(CH[(x.chords||['Em'])[Math.floor(j/n)%(x.chords||['Em']).length]].f);K.play(a==='↑'?ms.slice(-4).reverse():ms,{gap:.014,vol:a==='↑'?.7:1})}});end=n*2*dt}
  if(x.k==='bend'){x.seq.forEach(([s,a,b],j)=>at(j*1.8,()=>K.play([midiOf(s,a)],{bend:b-a,bendAt:.5})));end=x.seq.length*1.8}
  at(end+.3,()=>{demoT=[];K.stop();PK&&PK.stop();say('Agora tu.')})}

/* ---------- som na gravação de vídeo: nível e nota ---------- */
function camHud(el,stream){let quiet=0,clip=0,any=false;S.open(stream).then(()=>{if(!el.isConnected){S.shut();return}const bar=$$(el,'.lv i'),n=$$(el,'.nt'),tip=$$(el,'.tp');quiet=now();
  S.use('cam',f=>{const db=Math.max(0,Math.min(1,(20*Math.log10(f.rms+1e-6)+60)/50));bar.style.width=Math.round(db*100)+'%';bar.className=f.rms>.35?'hot':'';n.innerHTML=f.midi!=null?nb(f.note):'';
    if(f.rms>.006){quiet=f.t;if(f.midi!=null)any=true}if(f.rms>.35)clip=f.t;tip.textContent=f.t-quiet>4?'Não te estou a ouvir: chega o instrumento mais perto.':clip&&f.t-clip<1.5?'Som muito alto: afasta-te um pouco.':any?'Som bom ✓':'Toca uma nota para testar o som.'})}).catch(()=>{})}

/* ---------- ligar tudo ---------- */
function mount(root,o={}){root.querySelectorAll('[data-vivo]').forEach(e=>{const k=e.dataset.vivo;if(k==='tuner')e.innerHTML=tunerHTML();if(k==='see')e.innerHTML=seeHTML(e.dataset.pn);if(k==='trainer'&&o.live)trainer(e,o.live,o.lesson,o)});
  root.querySelectorAll('.vv-wave').forEach(c=>wave(c,null))}
function stop(){demoStop();halt();T=null;if(tuEl){S.free('tuner');tunerSet(tuEl,false)}if(seeEl){S.free('see');seeEl=null}S.shut()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-vv],[data-vts],[data-vex],[data-vlv],[data-va]');if(!b)return;const w=b.closest('.vv');
  if(b.dataset.vts){const s=+b.dataset.vts,st=TU.get(w)||{done:{}};TU.set(w,st);st.lock=s;st.hold=0;$$(w,'[data-vv=auto]').hidden=false;w.querySelectorAll('[data-vts]').forEach(q=>q.classList.toggle('on',q===b));K.play([OPEN[s]]);const p=$$(w,'.vv-msg');p.className='vv-msg';p.textContent=`É assim que soa o ${SN[s]} (${SL[s]}) da ${s}.ª corda. Toca a tua e compara.`;return}
  if(b.dataset.va){earPick(+b.dataset.va,b);return}
  if(b.dataset.vlv){const v=+b.dataset.vlv,q=T.list.map((y,j)=>j).filter(j=>lvOf(T.list[j])===v);demoStop();halt();T.i=q.find(j=>bestOf(j)<80)??q[0];T.mode='free';draw();return}
  if(b.dataset.vex){demoStop();halt();T.i=+b.dataset.vex;T.mode='free';draw();T.el.scrollIntoView({behavior:'smooth',block:'start'});return}
  const a=b.dataset.vv;if(a==='tuner')tunerToggle(w);else if(a==='see')seeToggle(w);
  else if(a==='auto'){const st=TU.get(w);if(st)st.lock=0;b.hidden=true;$$(w,'.vv-msg').textContent='Automático: toca qualquer corda.'}
  else if(a==='go')go();else if(a==='demo')demo();else if(a==='rehear'){if(T.run&&T.run.ear&&!T.run.lock)earPlay()}else if(a==='again'){if(T.run)ecoPlay()}
  else if(a==='faster'){const x=T.list[T.i],r=$$(T.el,'.vv-bpm input');T.bpm=x.bpm&&T.bpm<x.bpm?Math.min(x.bpm,T.bpm+8):T.bpm+8;if(r){r.max=Math.max(+r.max,T.bpm);r.value=T.bpm;$$(T.el,'.vv-bpm b').textContent=T.bpm}go()}
else if(a==='skip'){if(T.run&&T.run.i<T.run.n)step(0)}
  else if(a==='hint'){if(!T.run)return;T.run.shown=true;const qs=T.run.x.todos?T.run.x.seq.filter((_,j)=>T.run.ok[j]==null):[tgt()];$$(T.el,'.vv-target').innerHTML=qs.map(q=>{const [x,y]=T.B.at(q);return dot(x,y,LET[mo(q)%12],'#b3203f',14,'cf-pulse')}).join('')}
  else if(a==='tovideo'){const v=document.getElementById('czv');v&&v.scrollIntoView({behavior:'smooth',block:'start'})}});
document.addEventListener('input',e=>{const o=e.target.closest('.vv-opts');if(!o||!T)return;
  if(e.target.name==='vvm'){halt();T.mode=e.target.value;o.querySelectorAll('.vv-bpm,.vv-clk').forEach(x=>x.hidden=T.mode==='free')}
  else if(e.target.type==='range'){halt();T.bpm=+e.target.value;$$(o,'.vv-bpm b').textContent=T.bpm}else if(e.target.name==='vve'){halt();T.eye=e.target.checked}else if(e.target.type==='checkbox')T.click=e.target.checked});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&T&&T.run){halt();say('Parei porque saíste da página. Carrega em “Começar” para continuar.')}});

const CSS=`
.vv{margin:20px 0 30px;padding:22px;background:linear-gradient(170deg,#ffffff,#e9eeec);border:1px solid var(--line);box-shadow:0 6px 18px rgba(20,34,43,.08);font-size:18px;line-height:1.55}
.vv.live{border-color:var(--gold);box-shadow:0 0 0 3px rgba(36,80,181,.18),0 6px 18px rgba(20,34,43,.08)}
.vv [hidden]{display:none!important}.vv svg{display:block;width:100%;height:auto}
.vv .vv-h h3{margin:2px 0 4px!important}.vv-h .mono{color:var(--gold);font-size:14.5px}.vv-h p{color:var(--dim);font-size:16.5px;margin:0 0 14px}
.vv-small{color:var(--dim);font-size:14.5px!important;line-height:1.45;margin:10px 0 0!important}
.vv-wave{display:block;width:100%;height:64px;background:#14222b;border-radius:4px}.vv-wave.big{height:130px}.vv-spec{display:block;width:100%;height:80px;margin-top:10px}
.vv-msg{min-height:1.6em;margin:12px 0!important;font-size:19px}.vv-msg.good{color:var(--teal)}.vv-msg.bad{color:var(--rose)}
.vv-tuner{max-width:640px}.vv-tg{display:grid;grid-template-columns:minmax(0,1fr) 150px;gap:16px;background:#14222b;border-radius:14px 14px 4px 4px;padding:16px;margin-bottom:6px}
.vv-headst{align-self:center}.vv-nd{transform-origin:210px 196px;transform:rotate(-55deg);opacity:.35}
.vv-peg .k,.vv-peg .c{transition:fill .15s,stroke .15s}.vv-peg.on .k{fill:#f3a712}.vv-peg.on .c{stroke:#ffd98a;stroke-width:3}
.vv-strs{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:0 0 16px}.vv-strs button{position:relative;padding:8px 2px;background:#ffffff;border:1px solid var(--line);cursor:pointer;color:var(--ink);font:inherit;line-height:1.2}
.vv-strs small{display:block;color:var(--dim);font-size:14.5px}.vv-strs b{font-family:var(--disp);font-size:22px}.vv-strs i{position:absolute;top:2px;right:6px;color:var(--teal);font-style:normal;font-weight:700;opacity:0}
.vv-strs .on{border-color:var(--gold);box-shadow:inset 0 0 0 2px var(--gold)}.vv-strs .ok{background:#d5ebdf}.vv-strs .ok i{opacity:1}
.vv-row,.vv-ear{display:flex;gap:16px;align-items:center;margin-top:12px}.vv-ear .vv-wave{flex:1;min-width:0}
.vv-note{flex:none;width:104px;text-align:center;border:1px solid var(--line);background:#ffffff;padding:6px 4px;line-height:1.1}.vv-note b{display:block;font-family:var(--disp);font-size:34px;font-weight:700;white-space:nowrap}.vv-note small{color:var(--dim);font-size:14.5px}
.vv-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}.vv-tabs button{background:none;border:1px solid var(--line);padding:7px 14px;cursor:pointer;font:inherit;font-size:16px;color:var(--dim);text-align:left}.vv-tabs .on{background:var(--ink);color:#f7faf9;border-color:var(--ink)}.vv-tabs em{font-style:normal;color:var(--gold);font-weight:600}
.vv-lvs{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));grid-auto-flow:column;gap:8px;margin:0 0 14px}.vv-lvs button{position:relative;overflow:hidden;background:#ffffff;border:1px solid var(--line);padding:10px 12px 13px;cursor:pointer;font:inherit;text-align:left;color:var(--dim);line-height:1.2}.vv-lvs b{display:block;font-family:var(--disp);font-size:22px;font-weight:700;color:var(--ink)}.vv-lvs span{font-size:14.5px}.vv-lvs i{position:absolute;left:0;bottom:0;height:4px;background:var(--teal);transition:width .4s}.vv-lvs .on{border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold);background:#ffffff}.vv-lvs .ok span{color:var(--teal)}
.vv-goal b{color:var(--gold)}.vv-cb{margin:10px 0 0!important;color:var(--teal);font-size:17px}.vv-cb b{font-family:var(--disp);font-size:28px}.vv-cb.pop b{display:inline-block;animation:vvp .25s}@keyframes vvp{40%{transform:scale(1.35)}}@media(prefers-reduced-motion:reduce){.vv-cb.pop b{animation:none}}
.vv-hear{justify-content:center;margin:4px 0 14px}.vv-ans{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.vv-ans button{font:inherit;font-size:18px;padding:13px 10px;background:#ffffff;border:1px solid var(--line);color:var(--ink);cursor:pointer}.vv-ans button:hover:not(:disabled){border-color:var(--gold)}.vv-ans button:disabled{cursor:default;color:var(--dim)}.vv-ans .ok{background:#d5ebdf;border-color:var(--teal);color:var(--teal)!important}.vv-ans .no{background:#f8d9de;border-color:var(--rose);color:var(--rose)!important}
.vv-t{display:flex;justify-content:space-between;gap:12px;align-items:baseline;flex-wrap:wrap}.vv-t b{font-family:var(--disp);font-size:26px;font-weight:700;line-height:1.2}.vv-t span{color:var(--gold);font-size:14px;}
.vv-d{color:var(--dim);font-size:16.5px;margin:4px 0 0!important}.vv-stage{margin-top:12px}.vv-board,.vv-rs{overflow-x:auto}
.vv-big{text-align:center;line-height:1.15;margin:4px 0 8px}.vv-big b{display:block;font-family:var(--disp);font-size:44px;font-weight:700}.vv-big span{color:var(--dim)}
.vv-gh{opacity:.32}.vv-chips{display:flex;gap:6px;overflow-x:auto;padding:10px 2px;position:relative}.vv-chips span{flex:none;border:1px solid var(--line);background:#ffffff;padding:3px 10px;text-align:center;line-height:1.2}.vv-chips small{display:block;color:var(--dim);font-size:14.5px}
.vv-chips .ok{background:#d5ebdf;border-color:var(--teal)}.vv-chips .no{background:#f8d9de;border-color:var(--rose)}.vv-chips .on{background:var(--gold);border-color:var(--gold);color:#fff}.vv-chips .on small{color:#fff}
.vv-beats{display:flex;gap:10px;justify-content:center;margin-bottom:8px}.vv-beats i{width:14px;height:14px;border-radius:50%;border:2px solid var(--gold)}.vv-beats i.on{background:var(--gold)}.vv-beats i.on:first-child{background:var(--rose);border-color:var(--rose)}
.vv-cnt{font-family:var(--disp);font-size:44px;line-height:1}
.vv-chord{display:flex;gap:28px;align-items:center;justify-content:center}.vv-chord .now{width:210px;flex:none}.vv-chord .nm{display:block;font-family:var(--disp);font-size:54px;line-height:1}.vv-chord .nx{color:var(--dim)}
.vv-tones{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.vv-tones span{padding:4px 12px;border:1px solid var(--line);border-radius:20px;color:var(--dim);transition:background .12s}.vv-tones .on{background:var(--teal);color:#f7faf9;border-color:var(--teal)}
.vv-chord.vv-pk{flex-direction:column;gap:6px}.vv-chord.vv-pk .now{width:100%!important;max-width:620px}.vv-chord.vv-pk .vv-side{text-align:center}.vv-chord.vv-pk .vv-tones{justify-content:center}.vv-chord .pt{display:block;color:var(--dim);font-size:17px}.vv-strs .lt{color:var(--gold);font-weight:600}.vv-stage .cf{margin:0 0 10px;padding:10px;box-shadow:none}
.vv-rh .cell.on rect{fill:#f7dc94;stroke:var(--gold)}
.vv-eye{display:flex;gap:14px;align-items:center;margin-top:10px}.vv-eye video{display:block;width:150px;transform:scaleX(-1);background:#14222b}
.vv-tally{display:flex;gap:10px;justify-content:center;align-items:flex-end;height:78px}.vv-tally span{display:flex;flex-direction:column-reverse;align-items:center;width:44px}.vv-tally span span{display:block;width:auto;white-space:nowrap}.vv-tally i{display:block;width:26px;height:0;background:var(--gold);transition:height .2s}
.vv-bend{display:block;width:100%;height:220px;background:#ffffff;border:1px solid var(--line)}
.vv-prog{height:6px;background:var(--bg3);margin:0 0 16px}.vv-prog i{display:block;height:100%;width:0;background:var(--teal);transition:width .2s}
.vv-opts{display:flex;flex-wrap:wrap;gap:8px 22px;margin-top:14px;font-size:16px;color:var(--dim)}.vv-opts label{display:flex;gap:7px;align-items:center;flex-wrap:wrap;cursor:pointer}.vv-opts input{accent-color:var(--gold)}.vv-opts b{color:var(--ink)}
.vv-res{display:flex;gap:18px;align-items:center;margin-bottom:14px}.vv-res>b{font-family:var(--disp);font-size:54px;line-height:1}
@media(max-width:640px){.vv{padding:16px 14px}.vv-tn{font-size:64px}.vv-tc{font-size:25px}.vv-tg{grid-template-columns:minmax(0,1fr) 84px;padding:10px;gap:8px}.vv-chord{gap:14px}.vv-chord .now{width:150px}.vv-chord .nm{font-size:42px}.vv-note{width:80px}.vv-strs{gap:4px}}
.vv-ans button,.vv-lvs button,.vv-tabs button,.vv-chips span{border-radius:10px}.vv-tr,.vv-wave{border-radius:16px}.vv-lvs button{min-height:64px}.vv-tabs button,.vv-lvs span{font-family:var(--sans)}.vv-tabs button{min-height:44px;font-weight:500;color:var(--ink)}.vv-tabs button.on{color:#fff}.vv-tabs .on em{color:var(--sun)}
@media(max-width:560px){.vv-lvs b{font-size:17px;letter-spacing:-.02em}.vv-lvs button{padding:10px 9px 13px}}
`;
{const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s)}
window.VIVO={mount,stop,camHud,_t:()=>T};
})();
