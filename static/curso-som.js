/* ===== Ouvir a guitarra: análise do som do microfone =====
   Tudo corre no browser da pessoa; o som nunca sai do aparelho.
   dsp.pitch  → que nota soa (McLeod: procura o período que se repete na onda)
   dsp.chroma → quanto soa de cada uma das 12 notas (para reconhecer acordes)
   dsp.onset  → quando é que a corda foi tocada (para o ritmo)
   Usado pelo curso-vivo.js (afinador, treinos em tempo real) e pela gravação de vídeo. */
(function(){
const LET=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const midiF=f=>69+12*Math.log2(f/440);

/* ---------- altura (uma nota) ---------- */
function pitch(buf,sr,{fmin=70,fmax=1250}={}){
  const q=Math.max(1,Math.round(sr/24000)),r=sr/q,W=1024,T=Math.ceil(r/fmin)+2,n=W+T,need=n*q;
  if(buf.length<need)return{f:0,clarity:0,rms:0};
  const x=new Float32Array(n),o=buf.length-need;let mean=0;
  for(let i=0;i<n;i++){let s=0;for(let k=0;k<q;k++)s+=buf[o+i*q+k];x[i]=s/q;mean+=x[i]}
  mean/=n;let e=0;for(let i=0;i<n;i++){x[i]-=mean;e+=x[i]*x[i]}
  const rms=Math.sqrt(e/n);if(rms<1e-4)return{f:0,clarity:0,rms};
  const d=new Float32Array(T+1);let m1=0,m2=0;for(let i=0;i<W;i++){m1+=x[i]*x[i]}m2=m1;
  for(let t=0;t<=T;t++){if(t){m2+=x[W+t-1]*x[W+t-1]-x[t-1]*x[t-1]}
    let a=0;for(let i=0;i<W;i++)a+=x[i]*x[i+t];d[t]=2*a/(m1+m2+1e-12)}
  // máximos entre passagens por zero; fica o primeiro que chega a 90% do maior
  const pk=[],tmin=Math.max(2,Math.floor(r/fmax));let t=1,best=0;while(t<T&&d[t]>0)t++;
  while(t<T){while(t<T&&d[t]<=0)t++;let b=-1;while(t<T&&d[t]>0){if(t>=tmin&&d[t]>d[t-1]&&d[t]>=d[t+1]&&(b<0||d[t]>d[b]))b=t;t++}
    if(b>0){pk.push(b);best=Math.max(best,d[b])}}
  if(!pk.length||best<.3)return{f:0,clarity:best,rms};
  const par=i=>{const a=d[i-1],b=d[i],c=d[i+1],k=a-2*b+c;return i+(k?.5*(a-c)/k:0)};
  const p0=pk.find(i=>d[i]>=.9*best);let per=par(p0);
  // afina a medida com vários períodos seguidos (importante nas notas agudas)
  for(let k=2;k<=8;k++){const c=Math.round(per*k);if(c>=T-1)break;let j=c;for(let i=Math.max(1,c-2);i<=Math.min(T-1,c+2);i++)if(d[i]>d[j])j=i;
    if(d[j]>.8*d[p0]&&d[j]>=d[j-1]&&d[j]>=d[j+1])per=par(j)/k;else break}
  return{f:r/per,clarity:d[p0],rms}}

/* ---------- FFT ---------- */
const tw={};
function fft(re,im){const n=re.length;let c=tw[n];if(!c){c=tw[n]={cos:new Float64Array(n/2),sin:new Float64Array(n/2)};for(let i=0;i<n/2;i++){c.cos[i]=Math.cos(2*Math.PI*i/n);c.sin[i]=Math.sin(2*Math.PI*i/n)}}
  for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let v=re[i];re[i]=re[j];re[j]=v;v=im[i];im[i]=im[j];im[j]=v}}
  for(let l=2;l<=n;l<<=1){const h=l>>1,s=n/l;for(let i=0;i<n;i+=l)for(let k=0;k<h;k++){const a=i+k,b=a+h,wr=c.cos[k*s],wi=-c.sin[k*s],xr=re[b]*wr-im[b]*wi,xi=re[b]*wi+im[b]*wr;
    re[b]=re[a]-xr;im[b]=im[a]-xi;re[a]+=xr;im[a]+=xi}}}
const wins={},win=n=>wins[n]||(wins[n]=Float32Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(n-1))));
function spectrum(buf,n){const re=new Float64Array(n),im=new Float64Array(n),w=win(n),o=buf.length-n;for(let i=0;i<n;i++)re[i]=buf[o+i]*w[i];fft(re,im);
  const mag=new Float32Array(n/2);for(let i=0;i<n/2;i++)mag[i]=Math.hypot(re[i],im[i])/n*4;return mag}

/* ---------- acordes ---------- */
// notas que soam: picos do espetro, descontando os harmónicos das notas mais graves
function notesOf(buf,sr,n=16384){const mag=spectrum(buf,n),df=sr/n,S=new Float32Array(100);
  const lo=Math.floor(74/df),hi=Math.min(mag.length-2,Math.ceil(2200/df));let mx=0;
  for(let i=lo;i<hi;i++)mx=Math.max(mx,mag[i]);
  if(mx<1e-5)return{notes:S,total:0};
  for(let i=lo;i<hi;i++){const a=mag[i-1],b=mag[i],c=mag[i+1];if(b>a&&b>=c&&b>mx*.006){
    const f=(i+.5*(a-c)/(a-2*b+c||1))*df,m=midiF(f),k=Math.round(m);if(k<100&&Math.abs(m-k)<.45)S[k]=Math.max(S[k],b)}}
  const N=new Float32Array(100),R=Float32Array.from(S);let total=0;
  for(let m=38;m<=79;m++){const v=R[m];if(v<=0)continue;N[m]=Math.sqrt(v/mx);total+=N[m];
    [[12,.75],[19,.65],[24,.55],[28,.5],[31,.4],[34,.3],[36,.3]].forEach(([d,g])=>{if(m+d<100)R[m+d]=Math.max(0,R[m+d]-v*g)})}
  return{notes:N,total}}
function chroma(buf,sr){const{notes,total}=notesOf(buf,sr),c=new Float32Array(12);if(!total)return c;
  for(let m=38;m<=79;m++)c[m%12]+=notes[m];const mx=Math.max(...c)||1;for(let i=0;i<12;i++)c[i]/=mx;return c}
const QUAL={'':[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11],sus2:[0,2,7],sus4:[0,5,7],'5':[0,7],'°':[0,3,6],'+':[0,4,8]};
const sim=(c,set)=>{let on=0,n2=0;for(let i=0;i<12;i++)n2+=c[i]*c[i];set.forEach(p=>on+=c[p%12]);return on/Math.sqrt(n2*set.length||1)};
function guess(c,quals=['','m']){let b={s:0};for(let r=0;r<12;r++)for(const q of quals){const s=sim(c,QUAL[q].map(x=>x+r));if(s>b.s)b={s,r,q,name:LET[r]+q}}return b}
// o acorde esperado (conjunto de notas 0–11) está a soar?
// a terceira e a sétima distinguem os acordes entre si, por isso têm de se ouvir melhor (o 5.º harmónico da tónica imita a terceira maior)
function chordOk(c,pcs,root=pcs[0]){const need=p=>{const d=(p-root+12)%12;return d===4?.36:d===3?.28:d===10||d===11?.2:.12};
  const s=sim(c,pcs),g=guess(c),tones=pcs.map(p=>c[p]),out=Math.max(0,...[...c].filter((_,i)=>!pcs.includes(i)));
  const have=tones.map((v,i)=>v>need(pcs[i]));
  return{ok:have.every(Boolean)&&s>.84&&s>=g.s-.045&&out<(pcs.length<3?.3:.45),s,have,guess:g,out}}

// nota nova com outras cordas ainda a soar (dedilhados, arpejos): compara o espetro de antes do ataque com o de agora
// a nota lo ainda soa e houve um ataque: foi a oitava acima (m) ou outra vez a lo? Na oitava só crescem os harmónicos de m; na repetição crescem também os outros
function octUp(before,after,sr,lo,m){const n=8192,b=spectrum(before,n),c=spectrum(after,n),df=sr/n,f=440*Math.pow(2,(lo-69)/12),r=Math.round(Math.pow(2,(m-lo)/12)),pk=(S,h)=>{const k=h*f/df;let v=0;for(let i=Math.floor(k*.985-1);i<=Math.ceil(k*1.015+1);i++)v=Math.max(v,S[i]||0);return v};
  let ub=0,uc=0,ob=0,oc=0;for(let h=1;h<=2*r+1;h++){if(h%r){ob+=pk(b,h);oc+=pk(c,h)}else{ub+=pk(b,h);uc+=pk(c,h)}}
  octUp.last=[uc/ub,oc/ob];return uc>ub*1.5&&oc<ob*1.1}
function fresh(before,after,sr,m){const n=8192,a=notesOf(after,sr,n),b=spectrum(before,n),c=spectrum(after,n),df=sr/n,f=440*Math.pow(2,(m-69)/12);
  const lv=(g,h)=>{let v=0;const k=f*h/df;for(let i=Math.floor(k-1.5);i<=Math.ceil(k+1.5);i++)v=Math.max(v,g[i]||0);return v};
  if(a.notes[m]<.3)return false;
  // a fundamental tem de ter crescido, e mais do que as notas vizinhas
  const up=lv(c,1)-lv(b,1),side=Math.max(...[-2,-1,1,2].map(d=>{const g=440*Math.pow(2,(m+d-69)/12)/df;return(c[Math.round(g)]||0)-(b[Math.round(g)]||0)}));
  const oct=m-12>=38?a.notes[m-12]:0;
  return up>lv(b,1)*.5&&up>side*1.2&&!(oct>a.notes[m]*1.3&&lv(c,.5)>lv(b,.5)*1.5)}

// notas a mais: soaram com este ataque, não são do acorde pedido e não são harmónicos das notas dele
// (é o que separa G de G7, C de Am7, Dm de Dm7…). Devolve a mais forte: {m, v} (v = força face às notas do acorde)
function extra(before,after,sr,midis,keep=0,ring=[],chr=null){const n=16384,b=spectrum(before,n),c=spectrum(after,n),df=sr/n,pc=midis.map(m=>m%12);
  const lv=(g,m)=>{const k=440*Math.pow(2,(m-69)/12)/df,w=Math.max(1,k*.018);let v=0;for(let i=Math.floor(k-w);i<=Math.ceil(k+w);i++)v=Math.max(v,g[i]||0);return v};
  // só conta um pico verdadeiro e bem no sítio da nota (nas graves, o pico de uma nota "suja" os vizinhos)
  const peak=m=>{const k=440*Math.pow(2,(m-69)/12)/df;let b=0;for(let i=Math.floor(k*.97)-1;i<=Math.ceil(k*1.03)+1;i++){const y=c[i],a=c[i-1],z=c[i+1];if(y>a&&y>=z&&y>c[i-2]&&y>c[i+2]&&Math.abs(midiF((i+.5*(a-z)/(a-2*y+z||1))*df)-m)<.35)b=Math.max(b,y)}return b};
  const ref=midis.map(m=>lv(c,m)).sort((x,y)=>y-x),R=ref[Math.floor(ref.length/2)]||1e-9;let best={m:0,v:0};
  for(let m=40;m<=76;m++){if(pc.includes(m%12))continue;
    const harm=q=>{for(let h=2;h<=9;h++)if(Math.abs(q+12*Math.log2(h)-m)<.55)return true;return false};
    if(ring.includes(m)||midis.some(harm))continue;
    const v=peak(m);if(ring.some(q=>harm(q)&&(v<lv(c,q)*1.3||v<lv(b,m)*2.5)))continue;  // harmónico de uma corda do acorde anterior: nunca é muito mais forte do que ela
    if(m!==keep&&v<lv(b,m)*.4)continue;  // resto do que já soava, a apagar-se
    const u=v/R*(chr&&chr[m%12]>.27?2.2:m<48?.6:1);if(u>best.v)best={m,v:u}}  // a caixa da guitarra ressoa perto dos 110 Hz: nas graves pede-se mais
  return best}

// decide um acorde com várias medições depois do ataque. ring = notas do acorde anterior em cordas que este não toca (podem ficar a soar)
function Judge(midis,root,ring=[]){const pcs=[...new Set(midis.map(m=>m%12))],free=new Set(ring.flatMap(m=>[m%12,(m+7)%12,(m+4)%12]).filter(p=>!pcs.includes(p)));let ok=0,ex=[],keep=0;
  return{pcs,strum(){ok=0;ex=[]},
   push(before,after,sr){const c=chroma(after,sr);free.forEach(p=>c[p]=0);const r=chordOk(c,pcs,root),e=extra(before,after,sr,midis,keep,ring,c);if(r.ok)ok++;ex.push(e);if(ex.length>7)ex.shift();
    const v=ex.map(x=>x.v).sort((a,b)=>a-b)[ex.length>>1],top=ex.reduce((a,b)=>b.v>a.v?b:a),bad=ex.length>2&&v>.2;if(bad)keep=top.m;
    return{yes:!bad&&ex.length>2&&ok>=2,bad:bad?top.m:0,r,c}}}}

/* ---------- ataques (quando se toca) ---------- */
function Onset(sr){const n=1024;let prev=null,hist=[],last=-1,armed=true,lvl=.5;
  return{reset(){prev=null;hist=[];last=-1},
   push(buf,t){const mag=spectrum(buf,n),hi=Math.min(mag.length,Math.floor(4500/(sr/n)));const k=1500*Math.min(8,Math.max(1,.5/lvl));let flux=0,e=0;const cur=new Float32Array(hi);
    for(let i=1;i<hi;i++){cur[i]=mag[i];e+=mag[i];if(prev)flux+=Math.max(0,Math.log1p(k*mag[i])-Math.log1p(k*prev[i]))}
    if(e>.03)lvl=Math.max(e,lvl*.997);  // sensibilidade conforme o volume de quem toca (o silêncio não conta)
    flux/=hi;prev=cur;const s=hist.slice().sort((a,b)=>a-b),med=s.length?s[s.length>>1]:0;hist.push(flux);if(hist.length>30)hist.shift();
    const hit=armed&&flux>.09+med*2.2&&e>.004&&t-last>.09;if(hit){last=t;armed=false}else if(flux<.07+med*1.5)armed=true;
    return{hit,flux,e}}}}

/* ---------- microfone ---------- */
const M={on:false,ctx:null,stream:null,ext:false,users:new Map(),mute:0,frame:null,err:''};
let an=null,src=null,buf=null,ons=null,raf=0,opening=null,recent=[];
const now=()=>performance.now()/1000;
async function open(stream){
  if(stream){if(M.on)shut();return start(stream,true)}
  if(M.on)return true;if(opening)return opening;
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia))throw new Error('Este browser não deixa usar o microfone. Experimenta o Chrome, o Edge, o Firefox ou o Safari atualizados.');
  // sem cancelamento de eco nem redução de ruído: esses filtros "comem" o som da guitarra
  return opening=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
    .then(s=>start(s,false)).catch(e=>{throw e&&e.name==='NotAllowedError'?new Error('Não deste autorização para usar o microfone. Carrega no cadeado ao lado do endereço do site, permite o microfone e tenta outra vez.')
      :e&&e.name==='NotFoundError'?new Error('Não encontrei nenhum microfone neste aparelho.'):new Error('Não foi possível abrir o microfone. Fecha outras apps que o estejam a usar e tenta outra vez.')}).finally(()=>opening=null)}
async function start(stream,ext){
  // o piano desce ao Dó2 (65 Hz); na guitarra esse limite inventava um Dó2 quando o acorde de Dó ficava a soar
  M.fmin=/\/piano(\/|$)/.test(location.pathname)?62:70;
  const C=window.AudioContext||window.webkitAudioContext;M.ctx=M.ctx||new C();if(M.ctx.state!=='running')await M.ctx.resume().catch(()=>{});
  M.stream=stream;M.ext=ext;src=M.ctx.createMediaStreamSource(stream);an=M.ctx.createAnalyser();an.fftSize=32768;
  // corta os agudos acima da guitarra: é aí que vive o clique do metrónomo, por isso o microfone não o ouve
  let nd=src;for(const Q of [.51,.6,.9,2.56]){const lp=M.ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3800;lp.Q.value=20*Math.log10(Q);nd.connect(lp);nd=lp}const hp=M.ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=60;nd.connect(hp);hp.connect(an);
  buf=new Float32Array(an.fftSize);ons=Onset(M.ctx.sampleRate);recent=[];M.on=true;
  const tr=stream.getAudioTracks()[0];if(tr)tr.addEventListener('ended',()=>{if(M.stream===stream)shut()});
  cancelAnimationFrame(raf);loop();return true}
function shut(){if(!M.on)return;M.on=false;cancelAnimationFrame(raf);try{src.disconnect()}catch(e){}
  if(!M.ext)M.stream.getTracks().forEach(t=>t.stop());M.stream=null;M.frame=null;
  const u=[...M.users.values()];M.users.clear();u.forEach(x=>x.onstop&&x.onstop())}
let lastT=0;
function loop(){if(!M.on)return;raf=requestAnimationFrame(loop);const t=now();if(t-lastT<.014)return;lastT=t;
  an.getFloatTimeDomainData(buf);const sr=M.ctx.sampleRate,p=pitch(buf,sr,{fmin:M.fmin}),o=ons.push(buf,t),muted=t<M.mute;
  // mediana dos últimos valores: tira os saltos do ataque
  let midi=null;if(!muted&&p.rms>.0025&&p.clarity>.86&&p.f){recent.push(midiF(p.f));if(recent.length>5)recent.shift();midi=recent.slice().sort((a,b)=>a-b)[recent.length>>1]}else recent=[];
  M.frame={t,rms:p.rms,f:midi==null?0:440*Math.pow(2,(midi-69)/12),midi,note:midi==null?null:Math.round(midi),cents:midi==null?0:Math.round((midi-Math.round(midi))*100),clarity:p.clarity,onset:o.hit&&!muted,flux:o.flux,e:o.e,muted,buf,sr};
  [...M.users.values()].forEach(u=>u.fn(M.frame))}
// clique do metrónomo: um "tic" curto e muito agudo, tocado no instante t (relógio de now())
const clk=new WeakMap();
function click(t,acc,ctx=M.ctx,dest=ctx&&ctx.destination,vol=1){if(!ctx)return;let b=clk.get(ctx);
  // um só tom (8 kHz; 9,2 kHz no tempo 1): mesmo que o altifalante distorça, não cria sons na zona da guitarra
  if(!b){const sr=ctx.sampleRate,n=Math.round(sr*.06);b=ctx.createBuffer(1,n,sr);const d=b.getChannelData(0);for(let i=0;i<n;i++){const u=i/n;d[i]=Math.sin(2*Math.PI*Math.min(8000,sr*.36)*i/sr)*Math.pow(Math.sin(Math.PI*Math.pow(u,.6)),2)}clk.set(ctx,b)}
  const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.playbackRate.value=acc?1.15:1;g.gain.value=(acc?.55:.4)*vol;s.connect(g);g.connect(dest);
  s.start(Math.max(ctx.currentTime,ctx.currentTime+(t-now())-(dest===ctx.destination?(ctx.outputLatency||ctx.baseLatency||0):0)))}
// use(id, fn, onstop): recebe cada medição; free(id) desliga (e fecha o microfone quando ninguém o usa)
function use(id,fn,onstop){M.users.set(id,{fn,onstop})}
function free(id){M.users.delete(id);if(!M.users.size&&M.on)shut()}
window.SOM={dsp:{Judge,extra,pitch,fresh,octUp,spectrum,notesOf,chroma,chordOk,guess,Onset,midiF,LET},open,shut,use,free,M,now,click,
  quiet(s){M.mute=Math.max(M.mute,now()+s)}};  // ignora o som que o próprio site está a tocar
})();
