/* ===== Cursos de guitarra e de piano =====
   /curso escolhe o curso; /curso/guitarra e /curso/piano são os índices; /curso/<curso>/<aula> as aulas.
   Carregado só quando se abre /curso (depois do teoria.js, de onde vêm os diagramas e o som).
   Cada pessoa entra com email e password; o progresso fica no Worker (api.joaocostart.com):
   1) teoria  2) perguntas (corrigidas no servidor)  3) parte prática gravada em vídeo.
   A aula seguinte abre quando o vídeo da anterior é enviado; o vídeo é revisto no admin.
   Opcional em cada aula: treinos Intermédio e Avançado, cartões "Vai mais fundo" (lesson.deep) e o Desafio (lesson.hard).
   Estrelas: 1 = vídeo enviado, +1 = todos os treinos intermédios, +1 = todos os avançados e o desafio certo.
   /curso/<curso>/treino é o treino do dia (4 treinos escolhidos pelo Worker). */
(function(){
const K=window.guitarKit;
const PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
const MAXB=25*1024*1024,MAXREC=180;
const STATUS={pending:'Vídeo enviado · a aguardar revisão',approved:'Aprovada ✓',redo:'Para refazer'};
let timers=[],cam=null,st={},outlineC=null;
const CN={guitarra:'Curso de guitarra',piano:'Curso de piano'};
const CBLURB={guitarra:'31 aulas em 7 módulos, com treinos Base, Intermédio e Avançado: notas no braço e meios-tons, todos os intervalos, como se constroem os acordes, sétimas, ritmo, todas as escalas (maior, menores, pentatónicas, blues, modos), campo harmónico, círculo de quintas, pestanas, dedilhado, arpejos e solos.',
  piano:'25 aulas em 7 módulos, com treinos Base, Intermédio e Avançado: o teclado, a pauta e o ritmo, todos os intervalos, acordes e sétimas, todas as escalas (maior, menores, pentatónicas, blues, modos), círculo de quintas, campo harmónico, arpejos e acompanhar canções.'};
const heroFig=c=>window.CFIG?(c==='piano'?CFIG.piano():CFIG.guitar()):'';

/* ---------- utilidades ---------- */
const tok=()=>(acct&&acct.token)||'';
const isStudent=()=>!!(acct&&acct.token&&acct.course);
function saveAcct(a){acct=a;try{a?localStorage.setItem('acct',JSON.stringify(a)):localStorage.removeItem('acct')}catch(e){}window.accLink&&accLink()}
async function call(path,{method='GET',body}={}){
  const h={};if(tok())h.Authorization='Bearer '+tok();
  if(body!==undefined){h['Content-Type']='application/json';body=JSON.stringify(body)}
  let r;try{r=await fetch(API+path,{method,headers:h,body})}catch(e){throw new Error('Sem ligação ao servidor. Tenta outra vez.')}
  if(!r.ok){const e=new Error((await r.text())||'Erro '+r.status);e.status=r.status;throw e}
  return r.status===204?null:r.json()}
const mb=b=>(b/1048576).toFixed(b<10485760?1:0).replace('.',',')+' MB';
const when=t=>t?new Date(t.replace(' ','T')).toLocaleDateString('pt-PT',{day:'numeric',month:'long'}):'';
const two=n=>String(n).padStart(2,'0');
const head=(kick,title='Cursos de guitarra e piano')=>`<div class="sec-head"><span class="mono">${kick}</span><h1 class="disp" style="text-transform:none">${title}</h1><span class="rule"></span></div>`;
function camOff(){if(!cam)return;clearInterval(cam.tick);try{if(cam.mr&&cam.mr.state!=='inactive'){cam.mr.onstop=null;cam.mr.stop()}}catch(e){}
  clearInterval(cam.met);cam.stream.getTracks().forEach(t=>t.stop());window.SOM&&SOM.free('cam');cam=null}
function stop(){timers.forEach(clearTimeout);timers=[];K.stop();window.pianoKit&&pianoKit.stop();window.CFIG&&CFIG.stop();camOff();window.VIVO&&VIVO.stop();if(st.url){URL.revokeObjectURL(st.url);st.url=null}}
function stateOf(p){p=p||{};if(p.video)return p.video.status||'pending';if(p.theory||p.quiz)return 'doing';return 'new'}
function needLogin(next){go('/curso/entrar?next='+encodeURIComponent(next||location.pathname))}

/* ---------- estilo ---------- */
const CSS=`
.cz{max-width:900px;margin:0 auto}
.cz .lede{margin:0;max-width:40em}
.cz-hero{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:6vw;align-items:center;margin-bottom:70px}
.cz-hero .lede{font-size:22px;margin:0 0 26px}
.cz-hero figure{position:relative}.cz-gtr{display:flex;justify-content:center;padding:18px 0;background:radial-gradient(ellipse at 50% 45%,#e3eaf0,transparent 70%)}.cz-gtr svg{height:min(560px,70vh);width:auto;filter:drop-shadow(0 18px 24px rgba(20,34,43,.3))}
.cz-gtr.pn svg{height:auto;width:100%;max-height:420px}
.cz-picks{display:grid;grid-template-columns:1fr 1fr;gap:28px}
.cz-pick{display:grid;grid-template-rows:260px auto;border:1px solid var(--line);text-decoration:none;color:inherit;transition:border-color .3s,transform .4s var(--ease);background:var(--bg2,transparent)}
.cz-pick:hover{border-color:var(--gold);transform:translateY(-3px)}
.cz-pick figure{margin:0;display:flex;align-items:center;justify-content:center;padding:18px;background:radial-gradient(ellipse at 50% 50%,#e3eaf0,transparent 72%);overflow:hidden}
.cz-pick figure svg{max-height:224px;max-width:100%;width:auto;height:auto;filter:drop-shadow(0 12px 16px rgba(20,34,43,.28))}
.cz-pick>div{padding:22px 24px 26px;display:flex;flex-direction:column;gap:8px}.cz-pick .mono{color:var(--gold);font-size:14.5px;}
.cz-pick h2{font-family:var(--disp);font-weight:700;font-size:34px;margin:0}.cz-pick p{margin:0;color:var(--dim);line-height:1.55}
.cz-pick small{color:var(--dim)}.cz-pick .cz-btn{align-self:flex-start;margin-top:10px}
.pf-cr+.pf-cr{margin-top:26px;padding-top:22px;border-top:1px solid var(--line)}.pf-cr h3{margin:0;font-family:var(--disp);font-weight:700;font-size:24px}
@media(max-width:760px){.cz-picks{grid-template-columns:1fr}.cz-pick{grid-template-rows:200px auto}.cz-pick figure svg{max-height:170px}}
.cz-pct{margin:4px 0 22px}.cz-pct .mono{font-size:14.5px;color:var(--dim)}.cz-pct b{color:var(--gold)}.cz-pct .cz-bar{margin:8px 0 0}
.cz-qfig{margin:10px 0 14px;max-width:460px}.cz-qfig .cf{margin:0;padding:12px 14px}.cz-qfig .cf-staff{max-width:260px!important;min-width:0!important;width:260px!important}
.cz-btn{display:inline-block;background:var(--ink);color:var(--bg);border:1px solid var(--ink);padding:13px 24px;cursor:pointer;font:700 14.5px/1.3 var(--sans);text-decoration:none;transition:background .3s,color .3s,border-color .3s}
.cz-btn:hover{background:var(--gold);border-color:var(--gold);color:#f7faf9}
.cz-btn.ghost{background:none;color:var(--gold);border-color:var(--gold)}.cz-btn.ghost:hover{background:var(--gold);color:#f7faf9}
.cz-btn:disabled{opacity:.45;cursor:not-allowed}
.cz-ctas{display:flex;gap:12px 16px;flex-wrap:wrap;align-items:center}
.cz-me{border-left:1px solid var(--gold);padding:4px 0 4px 20px;margin-bottom:26px;color:var(--dim);font-size:17px}
#czpw[hidden]{display:none}.cz-me b{color:var(--ink);font-weight:500}.cz-me a{color:var(--gold);cursor:pointer}
.cz-bar{height:6px;background:var(--bg3);margin:14px 0 6px;overflow:hidden}.cz-bar i{display:block;height:100%;background:var(--gold);transition:width 1s var(--ease)}
.cz-how{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin:0 0 80px;counter-reset:h}
.cz-how div{border-top:1px solid var(--gold);padding-top:14px}
.cz-how b{display:block;font-family:var(--disp);font-size:24px;font-weight:700;line-height:1.2;margin-bottom:6px}
.cz-how b::before{counter-increment:h;content:counter(h,decimal-leading-zero);display:block;font:500 14.5px var(--sans);color:var(--gold);font-style:normal;margin-bottom:6px}
.cz-how span{color:var(--dim);font-size:16px;line-height:1.55;display:block}
.cz-h2{font-family:var(--disp);font-weight:700;font-size:34px;margin:0 0 18px}
.cz-list{list-style:none;padding:0;border-top:1px solid var(--line)}
.cz-row>a,.cz-row>div{display:grid;grid-template-columns:44px 84px minmax(0,1fr) auto;gap:18px;align-items:center;padding:14px 4px;border-bottom:1px solid var(--line);text-decoration:none;color:inherit;transition:background .25s}
.cz-row>a:hover{background:rgba(36,80,181,.07)}
.cz-row .n{font:500 15px var(--sans);color:var(--gold)}
.cz-row .cz-thumb{display:block;width:84px;height:62px;overflow:hidden;outline:1px solid var(--line);background:linear-gradient(180deg,#4a3222,#2c1c11)}.cz-row .cz-thumb svg{width:100%;height:100%}
.cz-row b{display:block;font-family:var(--disp);font-size:24px;font-weight:700;line-height:1.2}
.cz-row small{display:block;color:var(--dim);font-size:15.5px;line-height:1.45}
.cz-badge{font:500 14.5px/1.3 var(--sans);padding:5px 9px;border:1px solid var(--line);color:var(--dim);white-space:nowrap;text-align:center}
.st-approved .cz-badge{background:var(--teal);border-color:var(--teal);color:#f7faf9}
.st-pending .cz-badge{border-color:var(--gold);color:var(--gold)}
.st-redo .cz-badge{background:var(--rose);border-color:var(--rose);color:#f7faf9}
.st-doing .cz-badge{border-color:var(--ink);color:var(--ink)}
.cz-sum{margin:34px 0 10px;padding:20px 24px 14px;background:var(--bg3);border-left:4px solid var(--gold)}.cz-sum .mono{display:block;font-size:14.5px;color:var(--gold);margin-bottom:8px}.cz-sum ul{margin:0;padding-left:20px}.cz-sum li{margin:6px 0;font-size:18px;line-height:1.5}
.st-locked{opacity:.55}.st-locked .cz-thumb{}
.cz-done{text-align:center;border:1px solid var(--gold);padding:28px;margin:0 0 60px}
.cz-done b{display:block;font-family:var(--disp);font-size:36px;font-weight:700}
/* entrar */
.cz-auth{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:start}
.cz-auth h2{font-family:var(--disp);font-weight:700;font-size:32px;margin-bottom:6px}
.cz-auth p.s{color:var(--dim);font-size:16px;margin-bottom:16px}
.cz-auth .cform{display:grid;grid-template-columns:1fr;gap:12px}
.cz-auth .cform label{display:block;color:var(--dim);font-size:15px}
.cz-auth .cform input:not([type=checkbox]){display:block;width:100%;margin-top:4px}
.cz-auth .note{grid-column:1/-1;color:var(--dim);font-size:15px;margin-top:30px;text-align:center}
/* aula */
.cz-top{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;color:var(--dim);margin-bottom:12px}
.cz-top a{color:var(--gold);text-decoration:none}
.cz h1.t{font-size:clamp(32px,4vw,52px);font-weight:500;margin:6px 0 14px}
.cz-steps{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;margin:22px 0 34px;border:1px solid var(--line);position:sticky;top:0;z-index:2;background:var(--bg)}
.cz-steps button{background:none;border:0;border-right:1px solid var(--line);padding:14px 8px;cursor:pointer;color:var(--dim);font:500 14.5px/1.3 var(--sans);transition:background .25s,color .25s}
.cz-steps button:last-child{border-right:0}
.cz-steps button.on{background:var(--ink);color:var(--bg)}
.cz-steps button.ok:not(.on){color:var(--teal)}
.cz-steps button.lock{opacity:.5;cursor:not-allowed}
.cz-panel{font-size:19.5px;line-height:1.8}
.cz-panel h3{font-family:var(--disp);font-weight:700;font-size:30px;margin:40px 0 10px;line-height:1.2}
.cz-panel h3:first-child{margin-top:0}
.cz-panel p{margin:0 0 14px}.cz-panel ul,.cz-panel ol{margin:0 0 16px;padding-left:1.3em}.cz-panel li{margin-bottom:6px}
.cz-panel b{font-weight:600}
.cz-fig{margin:18px 0 26px}.cz-fig img{width:100%;max-height:380px;object-fit:cover;outline:1px solid var(--line)}
.cz-fig figcaption{color:var(--dim);font-size:15px;margin-top:6px}
.cz-ban{position:relative;margin:0 0 30px;height:220px;background:linear-gradient(180deg,#4a3222,#3a2618 50%,#2c1c11);overflow:hidden;}.cz-ban svg{width:100%;height:100%}.cz-ban span{position:absolute;left:18px;bottom:14px;color:#f7faf9;font:700 30px var(--disp);text-shadow:0 2px 8px rgba(0,0,0,.5)}
.cz-tip{border-left:3px solid var(--gold);background:rgba(36,80,181,.08);padding:10px 16px;}
.cz-tip::before{content:"Dica · ";font:600 14.5px var(--sans);color:var(--gold);font-style:normal}
.cz-notes,.cz-act{display:flex;flex-wrap:wrap;gap:10px;margin:8px 0 18px}
.cz-chords{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:14px;margin:10px 0 22px}
.cz-chords .chord{cursor:pointer;font:inherit;color:inherit;text-align:center}
.cz-chords .chord b{font-family:var(--disp);font-size:28px;font-weight:700;line-height:1}
.cz-chords .chord small{display:block;font-size:14.5px;line-height:1.45;color:var(--dim);margin-top:6px}
.cz-chords .chord.hit,.cz-chords .chord:hover{border-color:var(--gold)}
.cz-tab{margin:10px 0 22px}.cz-tab pre{background:#f7faf9;border:1px solid var(--line);padding:14px 16px;overflow-x:auto;font:14.5px/1.5 ui-monospace,Menlo,Consolas,monospace;color:var(--ink);margin-bottom:10px}
.cz-strum{display:inline-grid;grid-auto-flow:column;grid-template-rows:auto auto;border:1px solid var(--line);margin:6px 0 12px;background:#f7faf9}
.cz-strum span{width:46px;text-align:center;padding:4px 0}.cz-strum .a{font-size:26px;line-height:1.2;color:var(--ink)}.cz-strum .c{font:500 14.5px var(--sans);color:var(--dim);border-top:1px solid var(--line)}
.cz-strum span.on{background:var(--gold);color:#f7faf9}
.cz-prog{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0 22px}
.cz-prog i{font-style:normal;font-family:var(--disp);font-size:22px;border:1px solid var(--line);padding:2px 14px;transition:background .2s,color .2s}
.cz-prog i.on{background:var(--gold);color:#f7faf9;border-color:var(--gold)}
.cz-grid{display:grid;grid-template-columns:repeat(4,1fr);border-left:1px solid var(--line);border-top:1px solid var(--line);margin:8px 0 18px;max-width:520px}
.cz-grid span{border-right:1px solid var(--line);border-bottom:1px solid var(--line);padding:8px;text-align:center;font-family:var(--disp);font-size:22px}
.cz-grid span small{display:block;font:500 14.5px var(--sans);color:var(--dim);}
.cz-link{display:inline-block;color:var(--gold);margin:4px 18px 10px 0}
.cz-next{margin-top:36px;padding-top:24px;border-top:1px solid var(--line);display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.cz-msg{color:var(--rose);min-height:1.5em;margin-top:10px}
.cz-msg.good{color:var(--teal)}
/* perguntas */
.cz-q{border:1px solid var(--line);padding:16px 20px 12px;margin:0 0 16px;background:rgba(255,255,255,.5)}
.cz-q legend{font-family:var(--disp);font-size:23px;font-weight:700;padding:0 6px;line-height:1.3}
.cz-q label{display:flex;gap:12px;align-items:flex-start;padding:6px 8px;cursor:pointer;line-height:1.5}
.cz-q label:hover{background:rgba(36,80,181,.08)}
.cz-q input{margin-top:7px;accent-color:var(--gold)}
.cz-q.ok{border-color:var(--teal)}.cz-q.bad{border-color:var(--rose)}
.cz-q label.right{background:rgba(20,122,82,.14)}
.cz-q .why{font-size:16px;color:var(--dim);margin:6px 8px 4px}
.cz-q .mark{font:600 14.5px var(--sans);margin-left:8px}
.cz-q.ok .mark{color:var(--teal)}.cz-q.bad .mark{color:var(--rose)}
.cz-score{border:1px solid var(--gold);padding:14px 18px;margin-bottom:18px}
/* percurso, estrelas e níveis */
.cz-stars{display:inline-flex;gap:2px;font-size:17px;line-height:1}.cz-stars i{font-style:normal;color:var(--line)}.cz-stars i.on{color:#d98e04}.cz-stars.big{font-size:27px}
.cz-end{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.cz-route{display:flex;flex-wrap:wrap;gap:16px 8px;margin:0 0 30px;padding:4px 2px 8px}.cz-route a{flex:1 0 118px;display:block;text-decoration:none;color:var(--dim);line-height:1.25;padding:0 4px 4px}.cz-route .dots{display:flex;gap:3px;margin-bottom:9px}.cz-route .dots i{flex:1;height:10px;background:var(--bg3);border:1px solid var(--line)}.cz-route .dots .t{background:linear-gradient(90deg,var(--gold) 33%,transparent 33%)}.cz-route .dots .q{background:linear-gradient(90deg,var(--gold) 66%,transparent 66%)}.cz-route .dots .v{background:var(--gold);border-color:var(--gold)}.cz-route .dots .cur{outline:2px solid var(--rose);outline-offset:1px}.cz-route b{float:left;font-family:var(--disp);font-size:27px;font-weight:700;color:var(--gold);margin-right:8px;line-height:1}.cz-route .nm{display:block;color:var(--ink);font-size:16px}.cz-route small{font-size:14.5px}.cz-route .here small{color:var(--rose);font-weight:600}.cz-route .ok small{color:var(--teal)}.cz-route a:hover .nm{color:var(--gold)}
.cz-stats{display:grid;grid-template-columns:1.7fr 1fr 1fr 1fr;border:1px solid var(--line);margin:0 0 14px}.cz-stats>div{padding:16px 20px;border-right:1px solid var(--line)}.cz-stats>div:last-child{border:0}.cz-stats .mono{font-size:14.5px;color:var(--gold)}.cz-stats b{display:block;font-family:var(--disp);font-size:31px;font-weight:700;line-height:1.15}.cz-stats em{font-style:normal;font-size:19px;color:var(--dim)}.cz-stats small{display:block;color:var(--dim);font-size:14.5px;line-height:1.4}.cz-stats .cz-bar{margin:8px 0 6px}
.cz-bdg{margin:0 0 64px;border:1px solid var(--line);padding:0 20px}.cz-bdg summary{cursor:pointer;padding:13px 0}.cz-bdg summary b{font-family:var(--disp);font-size:22px;font-weight:700}.cz-bdg summary span{color:var(--dim);font-size:16px;margin-left:6px}.cz-bdg ul{list-style:none;padding:0 0 18px;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px 24px}.cz-bdg li{opacity:.72;line-height:1.35}.cz-bdg li.on{opacity:1}.cz-bdg li b{display:block;font-weight:600}.cz-bdg li.on b{color:var(--teal)}.cz-bdg li small{color:var(--dim);font-size:14.5px}.cz-bdg li .cz-bar{margin:6px 0 2px}.cz-bdg li.on .cz-bar i{background:var(--teal)}
.cz-mod{margin:0 0 54px;scroll-margin-top:90px}.cz-mod .mh{display:flex;justify-content:space-between;align-items:flex-end;gap:12px 30px;flex-wrap:wrap;margin-bottom:12px}.cz-mod .mh .mono{color:var(--gold);font-size:14.5px}.cz-mod .mh h2{margin:0}.cz-mod .mh p,.cz-mod .mh small{color:var(--dim);font-size:16px;margin:0}.cz-mod .pg{min-width:210px}.cz-mod .pg .cz-bar{margin:6px 0 4px}
.cz-way{display:flex;align-items:center;gap:10px 26px;flex-wrap:wrap;margin:26px 0 4px}.cz-way>div{display:flex;flex:4 1 330px;position:relative}.cz-way>.ex{flex:3 1 250px}.cz-way button{flex:1;position:relative;background:none;border:0;padding:0;font:inherit;font-size:14.5px;color:var(--dim);cursor:pointer;line-height:1.3}.cz-way button:disabled{cursor:not-allowed;opacity:.55}.cz-way button+button::before{content:"";position:absolute;top:18px;right:calc(50% + 21px);width:calc(100% - 42px);border-top:2px solid var(--line)}.cz-way .ok+button::before{border-color:var(--teal)}.cz-way .ex button+button::before{border-top-style:dotted}.cz-way button i{display:grid;place-items:center;width:37px;height:37px;margin:0 auto 5px;border-radius:50%;border:2px solid var(--line);font:600 14.5px var(--sans);background:var(--bg)}.cz-way .half i{border-color:var(--gold);color:var(--gold)}.cz-way .ok i{background:var(--teal);border-color:var(--teal);color:#f7faf9}.cz-way .ok{color:var(--ink)}
.cz-deep{margin:44px 0 0}.cz-deep details{border-top:1px solid var(--line)}.cz-deep details:last-child{border-bottom:1px solid var(--line)}.cz-deep summary{cursor:pointer;padding:13px 4px;font-family:var(--disp);font-size:23px;font-weight:700}.cz-deep summary:hover{color:var(--gold)}.cz-deep details>div{padding:0 4px 14px 24px}
.cz-ex{display:block;margin:16px 0 22px;font-size:17px}.cz-ex small{color:var(--dim)}.cz-ex select{display:block;margin-top:6px;font:inherit;width:100%;max-width:460px;padding:9px 10px;background:#ffffff;border:1px solid var(--line);color:var(--ink)}
.cz-dd{display:flex;gap:10px 22px;align-items:center;flex-wrap:wrap;margin:20px 0 24px}.cz-dd p{margin:0}.cz-dots{display:flex;gap:8px}.cz-dots i{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;border:2px solid var(--gold);font-style:normal}.cz-dots .on{background:var(--teal);border-color:var(--teal);color:#f7faf9}
#cztoast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,24px);opacity:0;pointer-events:none;z-index:60;background:var(--ink);color:#f7faf9;padding:11px 22px;font-size:17px;max-width:88vw;text-align:center;transition:opacity .25s,transform .25s}#cztoast.on{opacity:1;transform:translate(-50%,0)}
@media(max-width:860px){.cz-stats{grid-template-columns:1fr 1fr 1fr}.cz-stats .rk{grid-column:1/-1;border-right:0;border-bottom:1px solid var(--line)}.cz-stats>div{padding:13px 12px}.cz-stats b{font-size:25px}.cz-route a{flex-basis:128px}}
/* confirmar email */
.cz-code{max-width:520px;margin:0 auto}.cz-code input[name=code]{font-size:30px;letter-spacing:.3em;text-align:center}.cz-code .lede b{overflow-wrap:anywhere}.cz-code .cz-ctas{margin-top:14px}
/* prática */
.cz-goal{border:1px solid var(--gold);padding:18px 22px;margin:0 0 30px}
.cz-goal .mono{color:var(--gold)}.cz-goal p{font-family:var(--disp);font-size:25px;line-height:1.35;margin:6px 0 0}
.cz-cols{display:grid;grid-template-columns:1fr 1fr;gap:36px}
.cz-check{list-style:none;padding:0!important}.cz-check li{padding-left:28px;position:relative}.cz-check li::before{content:"✓";position:absolute;left:4px;color:var(--gold)}
.cz-video{margin-top:36px;border:1px solid var(--line);background:linear-gradient(160deg,#ffffff,#e9eeec);padding:24px}
.cz-video h3{margin-top:0!important}
.cz-video video{display:block;width:100%;max-height:70vh;background:#14222b;margin:10px 0 14px}
.cz-video video.mirror{transform:scaleX(-1)}
.cz-rec{display:flex;align-items:center;gap:10px;font:600 14px var(--sans);color:var(--rose)}
.cz-rec::before{content:"";width:12px;height:12px;border-radius:50%;background:var(--rose);animation:czb 1s infinite}
@keyframes czb{50%{opacity:.2}}
.cz-up{height:8px;background:var(--bg3);margin:12px 0}.cz-up i{display:block;height:100%;width:0;background:var(--gold);transition:width .2s}
.cz-status{padding:12px 16px;margin-bottom:14px;border-left:3px solid var(--gold);background:rgba(36,80,181,.08)}
.cz-status.approved{border-color:var(--teal);background:rgba(20,122,82,.12)}.cz-status.redo{border-color:var(--rose);background:rgba(179,32,63,.1)}
.cz-status .note{display:block;margin-top:6px;white-space:pre-line}
.cz-small{color:var(--dim);font-size:15px}
.cz-tune{margin:0 0 22px;border:1px solid var(--line);padding:0 16px}.cz-tune summary{cursor:pointer;padding:10px 0;color:var(--gold);font-size:17px}.cz-tune .vv{margin:4px auto 16px}
.cz-jump{display:flex;flex-wrap:wrap;gap:8px 26px;margin:0 0 30px}.cz-jump a{color:var(--gold);text-decoration:none}#czs1,#czs2,#czs3{scroll-margin-top:70px;margin-bottom:44px}#czs1 h3,#czs3 h3{margin-top:0}
.cz-panel .cz-ps{list-style:none;padding:0;counter-reset:p}.cz-ps>li{counter-increment:p;position:relative;padding:0 0 10px 52px;margin:0}.cz-ps>li::before{content:counter(p);position:absolute;left:0;top:-2px;width:34px;height:34px;border-radius:50%;border:1px solid var(--gold);color:var(--gold);display:grid;place-items:center;font-family:var(--disp);font-size:21px}.cz-ps .cf{margin:8px 0 22px}
.cz-ways{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:18px;margin:10px 0 16px}.cz-ways>div{border:1px solid var(--line);background:#ffffff;padding:20px;text-align:center}.cz-ways svg{width:64px;color:var(--ink)}.cz-ways b{display:block;font-family:var(--disp);font-size:26px;line-height:1.2}.cz-ways p{font-size:16px;line-height:1.5;color:var(--dim)}
.cz-cam{position:relative;margin:10px 0}.cz-cam video{margin:0!important}.cz-guide{position:absolute;inset:0;width:100%;height:100%;opacity:.7;pointer-events:none}.cz-gt{position:absolute;left:0;right:0;top:6px;text-align:center;color:#fff;font-size:14px;text-shadow:0 1px 4px #000}
.cz-count{position:absolute;inset:0;display:grid;place-items:center;font:700 140px var(--disp);color:#fff;text-shadow:0 4px 20px #000}.cz-count[hidden],.cz-mb[hidden]{display:none}.cz-mb{position:absolute;bottom:14px;left:0;right:0;display:flex;justify-content:center;gap:12px}.cz-mb i{width:20px;height:20px;border-radius:50%;border:2px solid #fff}.cz-mb i.on{background:#fff}.cz-mb i.on:first-child{background:#e0503f}
.cz-hud{display:flex;gap:12px;align-items:center;margin:0 0 14px}.cz-hud .lv{flex:1;max-width:260px;height:10px;background:var(--bg3)}.cz-hud .lv i{display:block;height:100%;width:0;background:var(--teal)}.cz-hud .lv i.hot{background:var(--rose)}.cz-hud .nt{min-width:44px;font-family:var(--disp);font-size:24px;line-height:1}.cz-hud small{color:var(--dim);font-size:15px}
.cz-met{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px;font-size:16px}.cz-met [type=number]{width:64px;font:inherit;padding:2px 6px;border:1px solid var(--line);background:#ffffff}.cz-met small{color:var(--dim)}
@media(max-width:640px){.cz-ps>li{padding-left:0}.cz-ps>li>p{padding-left:44px;min-height:34px}.cf-ondas{grid-template-columns:1fr}}
.cz-file{position:relative;overflow:hidden}.cz-file input{position:absolute;inset:0;opacity:0;cursor:pointer}
@media(max-width:860px){.cz-hero,.cz-auth,.cz-cols{grid-template-columns:1fr}.cz-hero figure{display:none}.cz-how{grid-template-columns:1fr 1fr}
 .cz-row>a,.cz-row>div{grid-template-columns:34px minmax(0,1fr);gap:4px 12px}.cz-row .cz-thumb{display:none}.cz-row .cz-end{grid-column:2;flex-direction:row;align-items:center;justify-self:start;gap:12px}
 .cz-steps button{font-size:14.5px;padding:12px 4px}}
/* acabamento: cantos, botões e superfícies */
.cz-btn{border-radius:999px;font:600 17px/1.25 var(--sans);padding:14px 24px;background:var(--gold);border-color:var(--gold);color:#fff}.cz-btn:hover{background:var(--ink);border-color:var(--ink);color:#fff}.cz-btn.ghost{border:2px solid var(--gold);padding:13px 23px}.cz-btn.ghost:hover{background:var(--gold);color:#fff}.cz-btn:active{transform:scale(.97)}
.cz h1.t,.cz-h2{letter-spacing:-.035em;line-height:1.05}.cz h1.t{font-weight:800}.cz-panel h3,.cz-pick h2,.cz-auth h2,.cz-stats b,.cz-row b{letter-spacing:-.02em}
.cz-panel p,.cz-panel li{max-width:44em}
.cz-pick,.cz-stats,.cz-bdg,.cz-done,.cz-goal,.cz-q,.cz-sum,.cz-score{border-radius:16px;background:#fff;border:0;box-shadow:0 1px 2px rgba(20,34,43,.12),0 6px 18px rgba(20,34,43,.07)}
.cz-pick{overflow:hidden}.cz-pick figure{background:#dfe8f8}.cz-pick:last-child{--gold:#a12b5e}.cz-pick:last-child figure{background:#f6dfe8}
.cz-gtr{background:radial-gradient(circle closest-side,#dfe8f8 0 99%,transparent)}
.cz-goal{background:var(--gold);color:#fff;padding:22px 26px}.cz-goal .mono{color:#fff;opacity:.9}.cz-goal p{font-weight:600;max-width:none}
.cz-steps{border:0;gap:6px;background:var(--bg);padding:8px 0}.cz-steps button{border:0;border-radius:10px;background:var(--bg2);min-height:48px;color:var(--ink);font-weight:600}.cz-steps button:hover:not(.lock){background:var(--bg3)}.cz-steps button.on{background:var(--ink);color:#fff}
.cz-bar{height:10px;border-radius:5px}.cz-bar i{border-radius:5px}
.cz-row>a,.cz-row>div{padding:14px 10px;border-radius:10px}.cz-thumb{border-radius:8px}.cz-badge{border-radius:999px;padding:5px 12px}
.cz-route .dots i{height:14px;border:0;border-radius:4px}.cz-route .dots .v{background:var(--gold)}
.cz-q.ok{box-shadow:inset 0 0 0 2px var(--teal)}.cz-q.bad{box-shadow:inset 0 0 0 2px var(--rose)}.cz-q legend{float:left;width:100%;padding:0 0 8px;font-weight:700}.cz-q legend+*{clear:both}.cz-q label{border-radius:8px}
.cz-sum{border-left:0;background:#fff3d2}.cz-sum .mono{color:var(--ink);font-weight:700}.cz-tip{border-left:0;border-radius:12px;padding:14px 18px}
.cz-ban{border-radius:16px;background:#1b3f92}.cz-thumb{background:#1b3f92;outline:0}.cz-ban span{text-shadow:none;letter-spacing:-.02em}.cz-back details{border-radius:12px}.cz-goal .mono::first-letter{text-transform:uppercase}.cz-fig img{border-radius:12px}.cz-ex select{border-radius:10px;min-height:48px}#cztoast{border-radius:999px;background:var(--ink);font:600 17px var(--sans)}
.cz-how div{border-top:4px solid var(--gold)}
@media(max-width:560px){.cz-steps button{padding:10px 4px;font-size:14.5px}}
`;
let styled=false;
function style(){K.css();window.CFIG&&CFIG.style();if(!styled){const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);styled=true}}

/* ---------- progresso: estrelas, pontos, percurso, conquistas ---------- */
const starsHTML=(n,big)=>`<span class="cz-stars${big?' big':''}" role="img" aria-label="${n||0} de 3 estrelas">${[1,2,3].map(k=>`<i class="${k<=(n||0)?'on':''}">★</i>`).join('')}</span>`;
const RANKS=[[0,'Curioso'],[.04,'Aprendiz'],[.12,'Músico de quarto'],[.25,'Acompanhador'],[.42,'Músico de palco'],[.62,'Solista'],[.85,'Mestre']];
function rankOf(S){const f=S.max?S.xp/S.max:0;let i=0;while(i<RANKS.length-1&&f>=RANKS[i+1][0])i++;const a=Math.ceil(RANKS[i][0]*S.max),nx=RANKS[i+1],b=nx?Math.ceil(nx[0]*S.max):S.max;return{i,name:RANKS[i][1],next:nx?nx[1]:'',left:Math.max(0,b-S.xp),p:Math.max(0,Math.min(1,(S.xp-a)/Math.max(1,b-a)))}}
const dias=n=>`${n} ${n===1?'dia':'dias'}`;
function statsHTML(S,c){const k=rankOf(S),tr=S.trained[0]+S.trained[1]+S.trained[2],tt=S.trains[0]+S.trains[1]+S.trains[2];
  return `<section class="cz-stats"><div class="rk"><span class="mono">Nível ${k.i+1} de ${RANKS.length}</span><b>${k.name}</b><div class="cz-bar"><i style="width:${k.p*100}%"></i></div><small>${S.xp} pontos${k.next?` · faltam ${k.left} para ${k.next}`:''}</small></div>
   <div><span class="mono">Seguidos</span><b>${dias(S.streak)}</b><small>${S.today?'Hoje já praticaste ✓':S.streak?'Pratica hoje para continuar':'Faz um treino para começar'}${S.best>S.streak?` · recorde ${S.best}`:''}</small></div>
   <div><span class="mono">Estrelas</span><b>${S.stars}<em> / ${S.starsMax}</em></b><small>até 3 por aula</small></div>
   <div><span class="mono">Treinos</span><b>${tr}<em> / ${tt}</em></b><small>${S.trained[1]} intermédios · ${S.trained[2]} avançados</small></div></section>`}
function badges(S,d){const pr=d.progress||{},sent=l=>pr[l]&&pr[l].video,mods=d.modules||[],md=mods.filter(x=>x.ids.every(sent)).length,v=d.lessons.filter(l=>sent(l.id)).length;
  return [['Primeira gravação','Envia o vídeo de uma aula',v,1],['Três dias seguidos','Pratica três dias seguidos',S.best,3],['Uma semana inteira','Pratica sete dias seguidos',S.best,7],['Módulo completo','Acaba todas as aulas de um módulo',md,1],
   ['A subir de nível','Passa 10 treinos intermédios',S.trained[1],10],['Mãos de ferro','Passa 10 treinos avançados',S.trained[2],10],['Cabeça de músico','Acerta 25 perguntas de desafio',S.hard,25],['Rotina','Completa 5 treinos do dia',S.dailies,5],
   ['Aula perfeita','Ganha as três estrelas numa aula',d.lessons.filter(l=>(pr[l.id]||{}).stars===3).length,1],['Curso completo','Envia o vídeo de todas as aulas',v,d.lessons.length]]}
const badgesHTML=(S,d)=>{const b=badges(S,d),n=b.filter(x=>x[2]>=x[3]).length;return `<details class="cz-bdg"><summary><b>Conquistas</b> <span>${n} de ${b.length}</span></summary><ul>${b.map(([t,q,a,z])=>`<li class="${a>=z?'on':''}"><b>${a>=z?'✓ ':''}${t}</b><small>${q}</small><div class="cz-bar"><i style="width:${Math.min(1,a/z)*100}%"></i></div><small>${Math.min(a,z)} de ${z}</small></li>`).join('')}</ul></details>`};
// barra de percurso: um troço por módulo, com uma marca por aula
function routeHTML(d,cur){const pr=d.progress||{};return `<div class="cz-route" role="navigation" aria-label="O teu percurso">${d.modules.map((x,i)=>{const n=x.ids.filter(l=>pr[l]&&pr[l].video).length,here=cur&&x.ids.includes(cur.id);
  return `<a href="#mod${i+1}" class="${n===x.ids.length?'ok':''}${here?' here':''}" style="flex-grow:${x.ids.length}"><span class="dots">${x.ids.map(l=>{const p=pr[l]||{};return `<i class="${p.video?'v':p.quiz&&p.quiz.passed?'q':p.theory?'t':''}${cur&&l===cur.id?' cur':''}" title="${esc((d.lessons.find(y=>y.id===l)||{}).title||'')}"></i>`}).join('')}</span><b>${i+1}</b><span class="nm">${esc(x.t)}</span><small>${here?'estás aqui':n===x.ids.length?'completo':`${n} de ${x.ids.length}`}</small></a>`}).join('')}</div>`}

/* ---------- página inicial do curso ---------- */
async function landing(c){
  const H=()=>head('Música · aprende comigo',CN[c]);
  m.innerHTML=H()+'<div class="cz"><p class="lede" style="text-align:center">A carregar…</p></div>';
  let d;
  try{d=await call('/api/course?c='+c)}catch(e){  // servidor em baixo: mostra na mesma como entrar
    m.innerHTML=H()+`<div class="cz" style="text-align:center"><p class="lede" style="margin:0 auto 26px">${CBLURB[c]} Teoria, perguntas e prática em vídeo.</p>
     <div class="cz-ctas" style="justify-content:center"><a class="cz-btn" href="/curso/entrar">Criar conta e começar</a><a class="cz-btn ghost" href="/curso/entrar">Entrar</a></div>
     <p class="cz-msg">Não foi possível carregar a lista de aulas agora. Tenta daqui a pouco.</p></div>`;return}
  if(location.pathname.split('/')[2]!==c)return;
  outlineC=d;
  if(tok()&&!d.me&&acct&&acct.course){saveAcct({...acct,course:false})}  // sessão terminada
  const prog=d.progress||{},n=d.lessons.length,sent=d.lessons.filter(l=>prog[l.id]&&prog[l.id].video).length,
        ok=d.lessons.filter(l=>prog[l.id]&&prog[l.id].video&&prog[l.id].video.status==='approved').length;
  const ci=d.me?d.lessons.findIndex((l,i)=>i<=d.open&&!(prog[l.id]&&prog[l.id].video)):0,cur=d.me?d.lessons[ci<0?Math.min(d.open,n-1):ci]:null,
        pct=Math.round(d.lessons.reduce((a,l)=>{const p=prog[l.id]||{};return a+(p.theory?1:0)+(p.quiz&&p.quiz.passed?1:0)+(p.video?1:0)},0)/(3*n)*100);
  let top;
  if(d.me){
    top=`<div class="cz-me">Olá, <b>${esc(d.me.name)}</b> · <a href="/conta">o meu perfil</a> · <a data-cz="logout">sair</a>
      <div class="cz-bar"><i style="width:${pct}%"></i></div><small><b>${pct}%</b> do curso · ${sent} de ${n} aulas feitas · ${ok} aprovadas</small></div>
      <div class="cz-ctas"><a class="cz-btn" href="/curso/${c}/${cur.id}">${sent?'Continuar':'Começar'}: aula ${d.lessons.indexOf(cur)+1} →</a>${Object.values(prog).some(p=>p.quiz&&p.quiz.passed)?`<a class="cz-btn ghost" href="/curso/${c}/treino">Treino do dia</a>`:''}</div>`;
  }else if(acct&&acct.token){
    top=`<div class="cz-me">Já estás registado como <b>${esc(acct.name||'')}</b> para comentar. Para fazer o curso só falta juntares um email e uma password.</div>
      <div class="cz-ctas"><a class="cz-btn" href="/curso/entrar">Criar password e começar</a><a class="cz-btn ghost" href="/curso/entrar#entrar">Já tenho conta</a></div>`;
  }else top=`<div class="cz-ctas"><a class="cz-btn" href="/curso/entrar">Criar conta e começar</a><a class="cz-btn ghost" href="/curso/entrar#entrar">Entrar</a></div>`;
  const row=(l,i)=>{const p=prog[l.id],locked=d.me&&i>d.open,s=locked?'locked':stateOf(p);
    const badge=locked?'🔒 Fechada':s==='new'?(d.me?'Por começar':l.minutes+' min'):s==='doing'?'Em curso':STATUS[s];
    const inner=`<span class="n">${two(i+1)}</span><span class="cz-thumb">${window.CFIG?CFIG.cover(l.id):''}</span><div><b>${esc(l.title)}</b><small>${esc(l.short)}</small></div><span class="cz-end"><span class="cz-badge">${badge}</span>${d.me&&!locked?starsHTML(p&&p.stars):''}</span>`;
    return `<li class="cz-row st-${s}">${locked?`<div title="Abre quando enviares o vídeo da aula anterior">${inner}</div>`:`<a href="/curso/${c}/${l.id}">${inner}</a>`}</li>`};
  const other=(d.courses||[]).find(x=>x.id!==c);
  m.innerHTML=H()+`<div class="cz">
   <div class="cz-top mono"><a href="/curso">← todos os cursos</a>${other?`<a href="/curso/${other.id}">${esc(CN[other.id]||other.title)} →</a>`:''}</div>
   ${L==='en'?'<p class="cz-small" style="text-align:center;margin-bottom:20px">This course is in Portuguese.</p>':''}
   ${d.me&&ok===n?`<div class="cz-done"><span class="mono" style="color:var(--gold)">Parabéns</span><b>Terminaste o curso, ${esc(d.me.name.split(' ')[0])}!</b><span class="cz-small">Todas as aulas foram aprovadas. Agora é tocar — e mostrar ao mundo.</span></div>`:''}
   <section class="cz-hero"><div><p class="lede">${esc(d.summary)}</p>${top}</div><figure class="cz-gtr${c==='piano'?' pn':''}">${heroFig(c)}</figure></section>
   ${d.me&&d.stats?`${(d.modules||[]).length?`<h2 class="cz-h2">O teu percurso</h2>${routeHTML(d,cur)}`:''}${statsHTML(d.stats,c)}${badgesHTML(d.stats,d)}`:''}
   <div class="cz-how"><div><b>Cria a tua conta</b><span>Com email e password. O teu progresso fica guardado e continuas em qualquer aparelho.</span></div>
    <div><b>Aprende a teoria</b><span>Textos curtos, diagramas e exemplos que podes ouvir.</span></div>
    <div><b>Responde às perguntas</b><span>Perguntas de escolha múltipla, algumas com figuras (que nota é esta?); precisas de ${Math.round(d.pass*5)} certas para avançar.</span></div>
    <div><b>Treina e grava</b><span>O curso ouve-te pelo microfone, em três níveis: Base, Intermédio e Avançado. Depois gravas um vídeo com um exercício e a aula seguinte abre logo. Eu vejo-o e deixo-te comentários.</span></div></div>
   ${c==='guitarra'?TUNEBOX:''}${(d.modules||[]).length?d.modules.map((x,i)=>{const L=x.ids.map(id=>d.lessons.findIndex(l=>l.id===id)),k=L.filter(j=>(prog[d.lessons[j].id]||{}).video).length,sr=L.reduce((a,j)=>a+((prog[d.lessons[j].id]||{}).stars||0),0);
     return `<section class="cz-mod" id="mod${i+1}"><div class="mh"><div><span class="mono">Módulo ${i+1}</span><h2 class="cz-h2">${esc(x.t)}</h2><p>${esc(x.d)}</p></div>${d.me?`<div class="pg"><small>${k} de ${L.length} aulas · ${sr} de ${3*L.length} ★</small><div class="cz-bar"><i style="width:${k/L.length*100}%"></i></div></div>`:`<small>${L.length} aulas</small>`}</div><ol class="cz-list">${L.map(j=>row(d.lessons[j],j)).join('')}</ol></section>`}).join('')
    :`<h2 class="cz-h2">As ${n} aulas</h2><ol class="cz-list">${d.lessons.map(row).join('')}</ol>`}</div>`;
  document.title=CN[c];const tb=m.querySelector('.cz-tune');if(tb&&window.VIVO)VIVO.mount(tb);
}

/* ---------- escolher o curso ---------- */
async function chooser(){
  const H=head('Música · aprende comigo','Cursos de guitarra e piano');
  const cardC=(c,x)=>{const n=x&&x.total,pct=x&&x.started?(x.pct||0):0;
    return `<a class="cz-pick" href="/curso/${c}"><figure>${heroFig(c)}</figure><div><span class="mono">${c==='piano'?'Teclas':'Cordas'}</span><h2>${CN[c]}</h2>
      <p>${CBLURB[c]}</p>${x&&x.started?`<div class="cz-bar"><i style="width:${pct}%"></i></div><small><b>${pct}%</b> do curso · ${x.sent} de ${n} aulas feitas</small>`:''}
      <span class="cz-btn">${x&&x.started?'Continuar':'Ver o curso'} →</span></div></a>`};
  m.innerHTML=H+`<div class="cz"><div class="cz-picks">${cardC('guitarra')}${cardC('piano')}</div></div>`;
  document.title='Cursos de guitarra e piano';
  let d;try{d=await call('/api/course')}catch(e){return}
  if(location.pathname.replace(/\/+$/,'')!=='/curso')return;
  if(tok()&&!d.me&&acct&&acct.course){saveAcct({...acct,course:false})}
  const by=Object.fromEntries((d.courses||[]).map(x=>[x.id,x]));
  m.innerHTML=H+`<div class="cz">
   ${L==='en'?'<p class="cz-small" style="text-align:center;margin-bottom:20px">These courses are in Portuguese.</p>':''}
   ${d.me?`<div class="cz-me" style="text-align:center;border:0;padding:0">Olá, <b>${esc(d.me.name)}</b> · <a href="/conta">o meu perfil</a> · <a data-cz="logout">sair</a></div>`:''}
   <p class="lede" style="text-align:center;margin:0 auto 30px">Dois cursos, a mesma conta. Cada aula tem teoria com figuras animadas, perguntas, treinos em três níveis de dificuldade que ouvem o que tocas, e um exercício que gravas em vídeo. Eu vejo-o e dou-te feedback. Podes fazer os dois ao mesmo tempo.</p>
   <div class="cz-picks">${cardC('guitarra',by.guitarra)}${cardC('piano',by.piano)}</div>
   ${d.me?'':`<div class="cz-ctas" style="justify-content:center;margin-top:28px"><a class="cz-btn" href="/curso/entrar">Criar conta e começar</a><a class="cz-btn ghost" href="/curso/entrar#entrar">Entrar</a></div>`}</div>`;
}

/* ---------- entrar / criar conta ---------- */
// pede o código enviado por email; o pedido fica nesta janela, para sobreviver a um recarregar da página
const PK_='czpend';
function pend(v){try{if(v===undefined)return JSON.parse(sessionStorage.getItem(PK_)||'null');v?sessionStorage.setItem(PK_,JSON.stringify(v)):sessionStorage.removeItem(PK_)}catch(e){return null}}
function codePage(P,done,back){pend(P);
  m.innerHTML=head('Confirma o teu email')+`<div class="cz"><div class="cz-code"><p class="lede">Enviei um código de 6 números para <b>${esc(P.confirm)}</b>.</p>
   <form class="cform" id="czcf"><label>Código<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="9" required placeholder="000000"></label><div class="row"><button>Confirmar</button></div><p class="cz-msg" aria-live="polite"></p></form>
   <p class="cz-small">Não chegou? Vê no spam ou nas promoções. O código dura 30 minutos.</p><div class="cz-ctas"><button class="cz-btn ghost" type="button" id="czre">Enviar outro código</button><button class="cz-btn ghost" type="button" id="czbk">Mudar o email</button></div></div></div>`;
  const f=$('#czcf'),msg=f.querySelector('.cz-msg'),b=f.querySelector('button'),say=(t,ok)=>{msg.className='cz-msg'+(ok?' good':'');msg.textContent=t},leave=()=>{pend(null);back()};
  const fail=x=>{if(x.status===410){leave();return}say(x.message)};
  f.onsubmit=async e=>{e.preventDefault();if(b.disabled)return;const c=f.code.value.replace(/\D/g,'');if(c.length!==6){say('O código tem 6 números.');return}
    b.disabled=true;say('');try{const r=await call('/api/auth/confirm',{method:'POST',body:{ticket:P.ticket,code:c}});pend(null);done(r);return}catch(x){fail(x)}b.disabled=false};
  f.code.oninput=()=>{if(f.code.value.replace(/\D/g,'').length===6)f.requestSubmit()};
  $('#czre').onclick=async e=>{const q=e.target;q.disabled=true;say('');try{await call('/api/auth/resend',{method:'POST',body:{ticket:P.ticket}});say('Enviei outro código. O anterior já não serve.',true)}catch(x){fail(x)}q.disabled=false};
  $('#czbk').onclick=leave;f.code.focus();document.title='Confirma o teu email';scrollTo(0,0)}
function authPage(){
  const next=new URLSearchParams(location.search).get('next')||'/curso';
  const safeNext=/^\/(curso(\/[\w-]+){0,2}|conta)$/.test(next)?next:'/curso';
  if(isStudent()){go(safeNext);return}
  const done=a=>{saveAcct({uid:a.uid,token:a.token,name:a.name,ig:a.ig,picture:a.picture,email:a.email,course:true});go(safeNext)};
  const wait=pend();if(wait&&wait.ticket&&!wait.change){codePage(wait,done,authPage);return}
  const pre=acct&&acct.token?acct:{};
  m.innerHTML=head('Conta do curso')+`<div class="cz"><div class="cz-auth">
   <div><h2>Criar conta</h2><p class="s">${pre.name?'Já te registaste para comentar — junta um email e uma password e fica tudo na mesma conta.':'Grátis. Só precisas de um email e de uma password.'}</p>
    <form class="cform" id="czsu" autocomplete="on">
     <label>Nome<input name="name" required maxlength="60" autocomplete="name" value="${esc(pre.name||'')}"></label>
     <label>Email<input name="email" type="email" required maxlength="120" autocomplete="email"></label>
     <label>Password (mínimo 8 caracteres)<input name="password" type="password" required minlength="8" autocomplete="new-password"></label>
     <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
     <label class="acc"><input type="checkbox" name="accept" required> <span>Li a <a href="/privacidade" target="_blank">nota de privacidade</a>. Os meus vídeos do curso só são vistos pelo autor do site.</span></label>
     <div class="row"><button>Criar conta</button></div><p class="cz-msg"></p></form></div>
   <div id="entrar"><h2>Entrar</h2><p class="s">Já tens conta? Entra para continuares onde ficaste.</p>
    <form class="cform" id="czli" autocomplete="on">
     <label>Email<input name="email" type="email" required autocomplete="username"></label>
     <label>Password<input name="password" type="password" required autocomplete="current-password"></label>
     <div class="row"><button>Entrar</button></div><p class="cz-msg"></p></form>
    <p class="cz-small">Esqueceste-te da password? Fala comigo pelas redes sociais (no fundo da página) e envio-te uma password temporária.</p></div>
  </div><p class="note"><a class="back" href="/curso">← voltar ao curso</a></p></div>`;
  const wire=(id,path,payload)=>{const f=$(id);f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button'),msg=f.querySelector('.cz-msg');
    b.disabled=true;msg.textContent='';try{const r=await call(path,{method:'POST',body:payload(f)});if(r.confirm){codePage(r,done,authPage);return}done(r)}catch(x){msg.textContent=x.message}b.disabled=false}};
  wire('#czsu','/api/auth/signup',f=>({name:f.name.value,email:f.email.value,password:f.password.value,accept:f.accept.checked,website:f.website.value,token:tok()}));
  wire('#czli','/api/auth/login',f=>({email:f.email.value,password:f.password.value}));
  if(location.hash==='#entrar')$('#czli').email.focus();
  document.title='Entrar · Cursos de guitarra e piano';
}

/* ---------- blocos de teoria ---------- */
const fretsAttr=f=>f.map(x=>x==null?'x':x).join(',');
const parseFrets=s=>s.split(',').map(x=>x==='x'?null:+x);
function block(b){
  const FG=window.CFIG&&CFIG.F;
  if(b.fig&&FG&&FG[b.fig])return FG[b.fig](b);
  if(FG&&b.chords)return FG.acordes(b);
  if(FG&&b.tab&&b.play)return FG.tab(b);
  if(FG&&b.strum)return FG.ritmo(b);
  if(FG&&b.prog)return FG.prog(b);
  if(FG&&b.grid)return FG.blues(b);
  if(FG&&b.metro)return FG.metronomo(b);
  if(b.h)return `<h3>${b.h}</h3>`;
  if(b.p)return `<p>${b.p}</p>`;
  if(b.list)return `<ul>${b.list.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  if(b.steps)return `<ol>${b.steps.map(x=>`<li>${x}</li>`).join('')}</ol>`;
  if(b.tip)return `<p class="cz-tip">${b.tip}</p>`;
  if(b.sum)return `<div class="cz-sum"><span class="mono">Em poucas palavras</span><ul>${b.sum.map(x=>`<li>${x}</li>`).join('')}</ul></div>`;
  if(b.img)return `<figure class="cz-fig"><img loading="lazy" src="/s/teoria/${b.img}.jpg" alt="" onerror="this.parentNode.remove()">${b.cap?`<figcaption>${b.cap}</figcaption>`:''}</figure>`;
  if(b.notes)return `<div class="cz-notes">${b.notes.map(([l,n])=>`<button class="pl" data-note="${n}">${PLAY}<span>${l}</span></button>`).join('')}</div>`;
  if(b.chords)return `<div class="cz-chords">${b.chords.map(([n,f,how])=>`<button class="chord" data-frets="${fretsAttr(f)}" aria-label="ouvir ${n}"><b>${n}</b>${K.diagram(f)}${how?`<small>${how}</small>`:''}</button>`).join('')}</div>`;
  if(b.tab)return `<div class="cz-tab"><pre>${esc(b.tab)}</pre>${b.play?`<button class="pl" data-seq="${b.play.join(',')}" data-gap="${b.gap||.4}">${PLAY}<span>ouvir</span></button>`:''}</div>`;
  if(b.metro)return `<div class="cz-act"><button class="pl" data-metro="${b.metro.join(',')}" data-bpm="${b.bpm||60}" data-bars="${b.bars||2}">${PLAY}<span>${b.label||'metrónomo'}</span></button></div>`;
  if(b.strum)return `<div><div class="cz-strum">${b.strum.map((a,i)=>`<span class="a">${a||'·'}</span><span class="c">${b.count[i]}</span>`).join('')}</div>
    <div class="cz-act"><button class="pl" data-pattern="${b.strum.map(a=>a==='↓'?'d':a==='↑'?'u':'-').join('')}">${PLAY}<span>${b.label||'ouvir'}</span></button></div></div>`;
  if(b.prog)return `<div class="cz-prog">${b.prog.map(([n,f])=>`<i data-frets="${fretsAttr(f)}">${n}</i>`).join('')}<button class="pl" data-prog="${b.beat||2}" data-pat="${b.pattern?1:''}">${PLAY}<span>${b.label||'ouvir'}</span></button></div>`;
  if(b.grid)return `<div class="cz-grid">${b.grid.flat().map((c,i)=>`<span><small>${i+1}</small>${c}</span>`).join('')}</div>`;
  if(b.link)return `<a class="cz-link" href="${b.link}">${b.label} →</a>`;
  return ''}
const FOLK='d-du-udu';
function strumAt(frets,dir,at,vol=1){const ms=K.midisOf(frets);K.play(dir==='u'?ms.slice().reverse().slice(0,4):ms,{gap:.014,at,vol:dir==='u'?vol*.75:vol})}
function playPattern(frets,pat,at,len){const step=len/pat.length;[...pat].forEach((c,i)=>{if(c!=='-')strumAt(frets,c,at+i*step)})}
function onClick(e){
  const b=e.target.closest('button');if(!b||!m.querySelector('.cz'))return;const d=b.dataset;
  const hit=el=>{el.classList.add('hit');setTimeout(()=>el.classList.remove('hit'),260)};
  if(d.note){K.play([+d.note]);hit(b);return}
  if(d.frets&&b.classList.contains('chord')){K.strum(K.midisOf(parseFrets(d.frets)));hit(b);return}
  if(d.seq){K.stop();timers.forEach(clearTimeout);timers=[];K.play(d.seq.split(',').map(Number),{gap:+d.gap});return}
  if(d.metro){K.metro(d.metro.split(',').map(Number),+d.bars,+d.bpm);hit(b);return}
  if(d.pattern){timers.forEach(clearTimeout);timers=[];const box=b.closest('div').previousElementSibling,cells=box.querySelectorAll('.a'),len=60/80*4;
    for(let r=0;r<2;r++){playPattern([0,2,2,0,0,0],d.pattern,r*len,len);
      [...d.pattern].forEach((c,i)=>timers.push(setTimeout(()=>{cells.forEach((x,j)=>x.classList.toggle('on',j===i))},(r*len+i*len/8)*1000)))}
    timers.push(setTimeout(()=>cells.forEach(x=>x.classList.remove('on')),2*len*1000));return}
  if(d.prog){timers.forEach(clearTimeout);timers=[];const chips=[...b.parentNode.querySelectorAll('i')],beat=+d.prog;
    chips.forEach((c,i)=>{const f=parseFrets(c.dataset.frets);
      if(d.pat)playPattern(f,FOLK,i*beat,beat);else strumAt(f,'d',i*beat);
      timers.push(setTimeout(()=>chips.forEach((x,j)=>x.classList.toggle('on',j===i)),i*beat*1000))});
    timers.push(setTimeout(()=>chips.forEach(x=>x.classList.remove('on')),chips.length*beat*1000));return}
}

/* ---------- aula ---------- */
async function lessonPage(c,id){
  if(!tok()){needLogin();return}
  m.innerHTML=head('Música · curso',CN[c])+'<div class="cz"><p class="lede" style="text-align:center">A carregar a aula…</p></div>';
  let d;
  try{d=await call('/api/course/lesson/'+encodeURIComponent(id))}
  catch(e){
    if(e.status===401){saveAcct(acct?{...acct,course:false}:null);needLogin();return}
    m.innerHTML=head('Música · curso',CN[c])+`<div class="cz"><div class="soon"><b>${e.status===404?'Aula não encontrada':'Ainda não'}</b><span>${esc(e.message)}</span><br><a class="back" href="/curso/${c}">← voltar ao curso</a></div></div>`;return}
  if(location.pathname.split('/')[3]!==id)return;  // entretanto mudou de página
  if(d.course&&d.course.id!==c){c=d.course.id;history.replaceState(null,'',`/curso/${c}/${id}`)}
  const P=d.progress||{};
  if(d.stats)st0=d.stats;
  st={c,id,d,P,pct:d.pct||0,tab:P.quiz&&P.quiz.passed?'practice':P.theory?'quiz':'theory',answers:[],res:null,blob:null,url:null};
  const l=d.lesson;
  m.innerHTML=head('Música · curso',CN[c])+`<div class="cz">
   <div class="cz-top mono"><a href="/curso/${c}">← ${CN[c].toLowerCase()}</a><span>Aula ${d.n} de ${d.total} · ${l.minutes} min</span></div>${c==='guitarra'?TUNEBOX:''}
   <h1 class="disp t">${esc(l.title)}</h1><p class="lede">${l.intro}</p>
   <div class="cz-pct"><span class="mono">${CN[c]} · <b id="czpctn">${d.pct||0}%</b> feito</span><div class="cz-bar"><i id="czpct" style="width:${d.pct||0}%"></i></div></div>
   <p class="cz-small">As notas têm dois nomes e aqui vês sempre os dois: Dó é o mesmo que C, Ré é D, Mi é E, Fá é F, Sol é G, Lá é A e Si é B.</p>
   <div class="cz-way" id="czway" role="group" aria-label="Percurso da aula"></div><nav class="cz-steps" id="czsteps"></nav><section class="cz-panel" id="czp"></section>
   <nav class="th-pn mono">${d.prev?`<a href="/curso/${c}/${d.prev.id}">← ${esc(d.prev.title)}</a>`:'<span></span>'}<a href="/curso/${c}">índice do curso</a></nav></div>`;
  document.title=l.title+' · '+CN[c];
  if(window.CFIG)CFIG.dual(m.querySelector('.lede'));
  const tb=m.querySelector('.cz-tune');if(tb&&window.VIVO)VIVO.mount(tb);
  showTab(st.tab,true);
}
const TUNEBOX='<details class="cz-tune"><summary>🎤 Afinador</summary><div data-vivo="tuner"></div></details>';
let st0=null;
// guarda o resultado de um treino (o servidor fica com o melhor)
async function saveTrain(lesson,i,pct,bpm){try{const r=await call(`/api/course/lesson/${lesson}/train`,{method:'POST',body:{i,pct,bpm}});if(!r||!r.progress)return;if(r.stats){gain(r.stats);st0=r.stats}
    if(st.id===lesson){const b=st.P.stars||0;st.P=r.progress;steps();if((st.P.stars||0)>b)toast2(`Ganhaste uma estrela nesta aula: ${'★'.repeat(st.P.stars)}`)}
    if(r.daily&&window.czDaily)czDaily(r.daily);return r}catch(e){}}
function gain(S){if(!st0)return;const a=rankOf(st0),b=rankOf(S);if(b.i>a.i)toast2(`Subiste de nível: ${b.name}!`);else if(S.xp>st0.xp)toast2(`+${S.xp-st0.xp} pontos`)}
let tt=0;function toast2(t){let e=document.getElementById('cztoast');if(!e){e=document.createElement('div');e.id='cztoast';e.setAttribute('role','status');document.body.appendChild(e)}
  e.textContent=e.classList.contains('on')&&e.textContent!==t?`${e.textContent} · ${t}`:t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),3800)}
// percurso da aula: do que é preciso (cheio) ao que é extra (níveis e desafio)
function way(){const el=$('#czway');if(!el)return;const P=st.P,q=!!(P.quiz&&P.quiz.passed),live=st.d.lesson.practice.live||[],T=P.train||{},lv=v=>{const a=live.map((x,i)=>[x,i]).filter(([x])=>(x.lv||1)===v),k=a.filter(([,i])=>T[i]&&T[i][0]>=80).length;return[k,a.length]},b=lv(1),m2=lv(2),a3=lv(3),hn=(st.d.lesson.hard||[]).length,hs=P.hard?P.hard.score:0;
  const it=[['theory','Teoria',P.theory?1:0,1],['quiz','Perguntas',q?1:0,1],['practice','Treino base',b[0],b[1]],['practice','Vídeo',P.video?1:0,1,'czs3']];const ex=[['practice','Intermédio',m2[0],m2[1],2],['practice','Avançado',a3[0],a3[1],3],['hard','Desafio',hs,hn]];
  const one=([k,t,a,z,go],i,x)=>!z?'':`<button type="button" data-way="${k}" data-to="${go||''}" class="${a>=z?'ok':a?'half':''}" ${k!=='theory'&&!(k==='quiz'?P.theory:q)?'disabled':''}><i>${a>=z?'✓':z>1?`${a}/${z}`:'·'}</i><span>${t}</span></button>`;
  el.innerHTML=`<div>${it.map(one).join('')}</div><div class="ex">${ex.map(one).join('')}</div>${starsHTML(P.stars,true)}`}
function steps(){
  way();
  if(st.P&&st.P.pct!=null){st.pct=st.P.pct}const pb=$('#czpct');if(pb){pb.style.width=st.pct+'%';$('#czpctn').textContent=st.pct+'%'}
  const P=st.P,q=!!P.theory,pr=!!(P.quiz&&P.quiz.passed);
  $('#czsteps').innerHTML=[['theory','1 · Teoria',true,!!P.theory],['quiz','2 · Perguntas',q,pr],['practice','3 · Prática',pr,!!P.video],...((st.d.lesson.hard||[]).length?[['hard','★ Desafio',pr,!!(P.hard&&P.hard.passed)]]:[])]
    .map(([k,t,open,ok])=>`<button data-tab="${k}" class="${st.tab===k?'on':''} ${ok?'ok':''} ${open?'':'lock'}" ${open?'':'aria-disabled="true"'}>${open?'':'🔒 '}${t}${ok?' ✓':''}</button>`).join('');
}
function showTab(t,first){
  const P=st.P;
  if(t==='quiz'&&!P.theory||(t==='practice'||t==='hard')&&!(P.quiz&&P.quiz.passed))return;
  K.stop();timers.forEach(clearTimeout);timers=[];if(t!=='practice')camOff();window.VIVO&&VIVO.stop();
  st.tab=t;steps();
  const p=$('#czp');p.innerHTML=t==='theory'?theoryHTML():t==='quiz'?quizHTML():t==='hard'?hardHTML():practiceHTML();
  window.CFIG&&CFIG.stop();if(window.CFIG)CFIG.mount(p);if(window.VIVO)VIVO.mount(p,{live:st.d.lesson.practice.live,lesson:st.id,best:(l,i)=>(st.P.train||{})[i],save:saveTrain});
  // os dois nomes de cada nota (nas perguntas, só quando a letra não é a resposta)
  if(window.CFIG){if(t!=='quiz'&&t!=='hard')CFIG.dual(p);else p.querySelectorAll('.cz-q').forEach(f=>{if(!/(^|[^\wÀ-ÿ])[A-G]([♯♭#m7]|maj|sus|°|\+)*(?![\wÀ-ÿ])|letra|cifra/.test(f.textContent))CFIG.dual(f)})}
  if(t==='quiz')wireQuiz();if(t==='hard')wireHard();if(t==='practice')videoBox();
  if(!first){const s=$('#czsteps');if(s.getBoundingClientRect().top<0)s.scrollIntoView({behavior:'smooth'})}
}
function theoryHTML(){const l=st.d.lesson;
  return `<figure class="cz-ban">${window.CFIG?CFIG.cover(st.id):''}<span>Aula ${st.d.n}</span></figure>${l.theory.map(block).join('')}${(l.deep||[]).length?`<section class="cz-deep"><h3>Vai mais fundo</h3><p class="cz-small">Para quem quer perceber o porquê. Não é preciso para passar, mas ajuda no desafio e nos treinos avançados.</p>${l.deep.map(x=>`<details><summary>${esc(x.t)}</summary><div>${x.b.map(block).join('')}</div></details>`).join('')}</section>`:''}
   <div class="cz-next"><button class="cz-btn" data-go="theory-done">${st.P.theory?'Ir para as perguntas →':'Li a teoria — passar às perguntas →'}</button></div>`}
function quizHTML(){const q=st.d.lesson.quiz,P=st.P,need=Math.ceil(q.length*st.d.pass);
  return `${P.quiz&&P.quiz.passed?`<p class="cz-score">Já passaste nesta parte (${P.quiz.score} de ${P.quiz.total}). Podes responder outra vez ou <a href="#" data-go="practice">seguir para a prática →</a></p>`:''}
   <p>Responde às ${q.length} perguntas. Precisas de pelo menos <b>${need}</b> certas para passar à parte prática. Podes tentar as vezes que quiseres.</p>
   <form id="czq">${q.map((x,i)=>`<fieldset class="cz-q" data-i="${i}"><legend>${i+1}. ${esc(x.q)}<span class="mark"></span></legend>${x.fig&&window.CFIG?`<div class="cz-qfig">${block(x.fig)}</div>`:''}
     ${x.o.map((o,j)=>`<label><input type="radio" name="q${i}" value="${j}" required> <span>${esc(o)}</span></label>`).join('')}<p class="why" hidden></p></fieldset>`).join('')}
   <div class="cz-next"><button class="cz-btn">Corrigir</button><span class="cz-msg" id="czqm"></span></div></form>`}
function hardHTML(){const H=st.d.lesson.hard,h=st.P.hard;
  return `<div class="cz-goal"><span class="mono">Desafio</span><p>${H.length} perguntas difíceis para pensar.</p></div>
   <p>É opcional e podes tentar as vezes que quiseres. Cada resposta certa vale 10 pontos. ${h&&h.passed?'<b>Já acertaste em todas ✓</b>':`Com todas certas e os treinos avançados feitos, ganhas uma estrela.${h?` O teu melhor: <b>${h.score} de ${h.total}</b>.`:''}`}</p>
   <form id="czq">${H.map((x,i)=>`<fieldset class="cz-q" data-i="${i}"><legend>${i+1}. ${esc(x.q)}<span class="mark"></span></legend>${x.o.map((o,j)=>`<label><input type="radio" name="q${i}" value="${j}" required> <span>${esc(o)}</span></label>`).join('')}<p class="why" hidden></p></fieldset>`).join('')}
   <div class="cz-next"><button class="cz-btn">Corrigir</button><span class="cz-msg" id="czqm"></span></div></form>`}
function wireHard(){const f=$('#czq');
  f.onchange=e=>{const fs=e.target.closest('.cz-q');fs.classList.remove('ok','bad');fs.querySelector('.mark').textContent='';fs.querySelectorAll('label').forEach(x=>x.classList.remove('right'));fs.querySelector('.why').hidden=true};
  f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('.cz-btn'),msg=$('#czqm'),answers=st.d.lesson.hard.map((_,i)=>+(f.querySelector(`input[name=q${i}]:checked`)||{value:-1}).value);
    if(answers.includes(-1)){msg.textContent='Responde a todas as perguntas.';return}
    b.disabled=true;msg.className='cz-msg';msg.textContent='';
    try{const r=await call(`/api/course/lesson/${st.id}/hard`,{method:'POST',body:{answers}}),s0=st.P.stars||0;st.P=r.progress;if(r.stats){gain(r.stats);st0=r.stats}
      f.querySelectorAll('.cz-q').forEach((fs,i)=>{const x=r.results[i];fs.classList.remove('ok','bad');fs.classList.add(x.ok?'ok':'bad');fs.querySelector('.mark').textContent=x.ok?'certa':'errada';if(x.ok){fs.querySelectorAll('label')[x.a].classList.add('right');const w=fs.querySelector('.why');w.textContent=x.why;w.hidden=false}});
      msg.className='cz-msg'+(r.passed?' good':'');msg.textContent=r.passed?`${r.score} de ${r.total}: desafio superado!${(st.P.stars||0)>s0?' Ganhaste uma estrela.':''}`:`${r.score} de ${r.total}. A pista pode estar em “Vai mais fundo”, no fim da teoria.`;steps()}
    catch(x){msg.textContent=x.message}
    b.disabled=false}}
function wireQuiz(){const f=$('#czq');
  f.onchange=()=>f.querySelectorAll('.cz-q').forEach(fs=>{fs.classList.remove('ok','bad');fs.querySelector('.mark').textContent='';fs.querySelectorAll('label').forEach(x=>x.classList.remove('right'));fs.querySelector('.why').hidden=true});
  f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('.cz-btn'),msg=$('#czqm');
    const answers=st.d.lesson.quiz.map((_,i)=>{const r=f.querySelector(`input[name=q${i}]:checked`);return r?+r.value:-1});
    if(answers.includes(-1)){msg.textContent='Responde a todas as perguntas.';return}
    b.disabled=true;msg.className='cz-msg';msg.textContent='';
    try{const r=await call(`/api/course/lesson/${st.id}/quiz`,{method:'POST',body:{answers}});st.P=r.progress;if(r.pct!=null)st.pct=r.pct;if(r.stats){gain(r.stats);st0=r.stats}
      f.querySelectorAll('.cz-q').forEach((fs,i)=>{const x=r.results[i];fs.classList.add(x.ok?'ok':'bad');fs.querySelector('.mark').textContent=x.ok?'certa':'errada';
        if(x.why!=null){fs.querySelectorAll('label')[x.a].classList.add('right');const w=fs.querySelector('.why');w.textContent=x.why;w.hidden=false}});
      if(r.passed){msg.className='cz-msg good';msg.innerHTML=`${r.score} de ${r.total} — passaste! <button class="cz-btn" type="button" data-go="practice" style="margin-left:12px">Ir para a prática →</button>`}
      else msg.textContent=`${r.score} de ${r.total}. Precisas de ${Math.ceil(r.total*st.d.pass)}. Revê a teoria e tenta outra vez — as respostas erradas estão assinaladas.`;
      steps()}
    catch(x){msg.textContent=x.message}
    b.disabled=false}}
function practiceHTML(){const pr=st.d.lesson.practice,sf=pr.stepFigs||{},rich=!!(pr.live||pr.stepFigs);  // stepFigs: figura de cada passo, pelo número (0, 1, …)
  const goal=`<div class="cz-goal"><span class="mono">Objetivo</span><p>${pr.goal}</p></div>`,tips=(pr.tips||[]).map(t=>`<p class="cz-tip">${t}</p>`).join(''),chk=`<ul class="cz-check">${pr.video.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  const pick=pr.live?`<label class="cz-ex">Que exercício vais mostrar? <small>(opcional, ajuda-me a comentar)</small><select id="czex"><option value="">Escolher…</option>${[1,2,3].map(v=>`<optgroup label="${['','Base','Intermédio','Avançado'][v]}">${pr.live.map((x,i)=>(x.lv||1)===v&&x.k!=='ouvido'?`<option value="${i}">${esc(x.t)}</option>`:'').join('')}</optgroup>`).join('')}</select></label>`:'';
  if(!rich)return `${goal}<div class="cz-cols"><div><h3>Passo a passo</h3><ol>${pr.steps.map(x=>`<li>${x}</li>`).join('')}</ol></div><div><h3>O vídeo tem de mostrar</h3>${chk}</div></div>${tips}<div class="cz-video" id="czv"></div>`;
  return `${goal}<nav class="cz-jump mono"><a href="#czs1">1 · Vê como se faz</a>${pr.live?'<a href="#czs2">2 · Treina com o microfone</a>':''}<a href="#czs3">${pr.live?3:2} · Grava o vídeo</a></nav>
   <section id="czs1"><h3>Vê como se faz</h3><ol class="cz-ps">${pr.steps.map((x,i)=>`<li><p>${x}</p>${sf[i]?[].concat(sf[i]).map(block).join(''):''}</li>`).join('')}</ol>${tips}</section>
   ${pr.live?'<section id="czs2"><div data-vivo="trainer"></div></section>':''}
   <section id="czs3"><h3>Grava o vídeo</h3><p>Basta <b>um exercício</b>. Não tens de mostrar o afinador nem a aula toda.</p>${chk}${pick}${window.CFIG&&CFIG.F.enquadrar?CFIG.F.enquadrar({pn:st.c==='piano'}):''}<div class="cz-video" id="czv"></div></section>`}

/* ---------- treino do dia ---------- */
async function dailyPage(c){
  if(!tok()){needLogin();return}
  const H=head('Música · curso',CN[c]),top=`<div class="cz-top mono"><a href="/curso/${c}">← ${CN[c].toLowerCase()}</a></div><h1 class="disp t">Treino do dia</h1>`;
  m.innerHTML=H+`<div class="cz">${top}<p class="lede">A escolher os teus treinos…</p></div>`;let d;
  try{d=await call('/api/course/daily?c='+c)}catch(e){if(e.status===401){saveAcct(acct?{...acct,course:false}:null);needLogin();return}m.innerHTML=H+`<div class="cz">${top}<p class="cz-msg">${esc(e.message)}</p></div>`;return}
  if(location.pathname.split('/')[3]!=='treino')return;document.title='Treino do dia · '+CN[c];st0=d.stats;st={c};
  if(!d.items.length){m.innerHTML=H+`<div class="cz">${top}<p class="lede">O treino do dia junta exercícios das aulas que já abriste. Passa primeiro nas perguntas de uma aula e volta aqui.</p><div class="cz-ctas"><a class="cz-btn" href="/curso/${c}">Ver as aulas →</a></div></div>`;return}
  const done=d.items.map(x=>x.done),bar=()=>{const k=done.filter(Boolean).length,n=done.length;$('#czdd').innerHTML=`<div class="cz-dots">${done.map(x=>`<i class="${x?'on':''}">${x?'✓':''}</i>`).join('')}</div><p>${k===n?`<b>Treino de hoje completo!</b> Estás com ${dias(st0.streak)} de prática ${st0.streak===1?'seguido':'seguidos'}. Amanhã há outro.`:`${k} de ${n} feitos. Completa todos para ganhares mais 15 pontos.`}</p>`};
  m.innerHTML=H+`<div class="cz">${top}<p class="lede">${d.items.length} exercícios curtos, escolhidos para ti: o que está mais fraco, algo para rever e algo mais difícil. Cada um conta com 80% ou mais.</p><div class="cz-dd" id="czdd" aria-live="polite"></div>${c==='guitarra'?TUNEBOX:''}<section class="cz-panel" id="czp"><div data-vivo="trainer"></div></section></div>`;
  const B={};d.items.forEach(x=>B[x.lesson+x.i]=x.best);
  window.czDaily=r=>{r.done.forEach((v,i)=>{if(v)done[i]=true});if($('#czdd'))bar()};bar();
  const tb=m.querySelector('.cz-tune');if(tb&&window.VIVO)VIVO.mount(tb);
  if(window.VIVO)VIVO.mount($('#czp'),{live:d.items.map(x=>({...x.x,_l:x.lesson,_i:x.i,_t:x.title})),lesson:'treino',flat:true,best:(l,i)=>B[l+i],save:async(l,i,p,b)=>{const o=B[l+i]||[0,0];B[l+i]=[Math.max(o[0],p),Math.max(o[1]||0,b)];await saveTrain(l,i,p,b);if($('#czdd'))bar()}});
}

/* ---------- vídeo: gravar ou escolher, rever e enviar ---------- */
const MIMES=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
const EXT_TYPE={mp4:'video/mp4',m4v:'video/x-m4v',mov:'video/quicktime',webm:'video/webm','3gp':'video/3gpp',mkv:'video/x-matroska'};
const typeOf=b=>{const t=(b.type||'').split(';')[0];if(t&&t!=='application/octet-stream')return t;const e=((b.name||'').split('.').pop()||'').toLowerCase();return EXT_TYPE[e]||''};
function videoBox(mode){
  const box=$('#czv');if(!box)return;const v=st.P.video,next=st.d.next;
  if(st.url&&mode!=='review'){URL.revokeObjectURL(st.url);st.url=null}
  if(!mode&&v){
    box.innerHTML=`<h3>O teu vídeo</h3><div class="cz-status ${v.status}"><b>${STATUS[v.status]||''}</b> <span class="cz-small">· enviado a ${when(v.t)} · ${mb(v.size)}</span>
      ${v.ex?`<span class="cz-small"><br>Exercício: ${esc(v.ex)}</span>`:''}${v.note?`<span class="note">“${esc(v.note)}”</span>`:''}</div>
      <div id="czmine"></div>
      <div class="cz-ctas"><button class="cz-btn ghost" data-go="mine">Ver o meu vídeo</button><button class="cz-btn ghost" data-go="new">${v.status==='redo'?'Enviar um vídeo novo':'Substituir o vídeo'}</button>
      ${next?`<a class="cz-btn" href="/curso/${st.c}/${next.id}">Aula seguinte →</a>`:`<a class="cz-btn" href="/curso/${st.c}">Ver o curso →</a>`}</div>`;return}
  if(mode==='review'){
    box.innerHTML=`<h3>Rever antes de enviar</h3><video src="${st.url}" controls playsinline></video>
      <p class="cz-small">${mb(st.blob.size)}${st.blob.size>MAXB?' — <b style="color:var(--rose)">passa dos 25 MB</b>: grava um vídeo mais curto ou comprime-o.':''}</p>
      <div class="cz-ctas"><button class="cz-btn" data-go="send" ${st.blob.size>MAXB?'disabled':''}>Enviar vídeo</button><button class="cz-btn ghost" data-go="new">Escolher outro</button></div>
      <div class="cz-up" hidden><i></i></div><p class="cz-msg"></p>`;return}
  const hasCam=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
  const CAM='<svg viewBox="0 0 64 48" aria-hidden="true"><rect x="3" y="9" width="42" height="30" rx="5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M45 20l15-8v24l-15-8z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="24" cy="24" r="7" fill="#b3203f"/></svg>',
   FILE='<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M14 3h24l12 12v30H14z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M32 38V20m-8 8l8-8 8 8" fill="none" stroke="#2450b5" stroke-width="3"/></svg>';
  box.innerHTML=`<h3>Envia a tua prática</h3>
    <div class="cz-ways">${hasCam?`<div>${CAM}<b>Gravar aqui</b><p>Usa a câmara do computador ou do telemóvel. Vês o som a ser ouvido, tens contagem e metrónomo visual, e podes rever antes de enviar.</p><button class="cz-btn" data-go="cam">● Abrir a câmara</button></div>`:''}
     <div>${FILE}<b>Importar um vídeo</b><p>Escolhe um vídeo que já tenhas gravado no telemóvel ou no computador (até 25 MB).</p><label class="cz-btn ghost cz-file">Escolher ficheiro<input type="file" accept="video/*" id="czfile"></label></div></div>
    ${v?'<div class="cz-ctas"><button class="cz-btn ghost" data-go="back">Cancelar</button></div>':''}
    <p class="cz-small" style="margin-top:12px">Gravando aqui, até 3 minutos. Um vídeo de 1 minuto feito com a câmara do telemóvel costuma ter 15–40 MB; se passar dos 25, grava aqui no site, que já fica mais leve.</p><p class="cz-msg"></p>`;
  $('#czfile').onchange=e=>{const f=e.target.files[0];if(!f)return;
    if(!typeOf(f)||!/^video\//.test(typeOf(f))){box.querySelector('.cz-msg').textContent='Esse ficheiro não parece ser um vídeo.';return}
    st.blob=f;st.url=URL.createObjectURL(f);videoBox('review')};
}
async function startCam(facing){
  const box=$('#czv'),face=facing||'user';camOff();
  try{
    const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},facingMode:face},
      audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});  // som natural da guitarra
    if(!box||!box.isConnected){stream.getTracks().forEach(t=>t.stop());return}  // entretanto mudou de página
    cam={stream,face};const cams=(await navigator.mediaDevices.enumerateDevices().catch(()=>[])).filter(x=>x.kind==='videoinput').length;
    if(!cam||cam.stream!==stream)return;
    box.innerHTML=`<h3>Câmara</h3><div class="cz-cam"><video class="${face==='user'?'mirror':''}" autoplay muted playsinline></video><svg class="cz-guide" viewBox="0 0 160 90" preserveAspectRatio="none" aria-hidden="true"><rect x="8" y="14" width="144" height="68" rx="4" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="3 2"/></svg><span class="cz-gt">${st.c==='piano'?'as teclas':'a guitarra'} e as duas mãos dentro da linha</span><b class="cz-count" hidden></b><div class="cz-mb" hidden><i></i><i></i><i></i><i></i></div></div>
      <div class="cz-hud"><span>🎤</span><div class="lv"><i></i></div><b class="nt"></b><small class="tp">A ligar o som…</small></div>
      <div class="cz-ctas"><button class="cz-btn" data-go="rec">● Começar a gravar</button><button class="cz-btn ghost" data-go="cancel">Cancelar</button>${cams>1?'<button class="cz-btn ghost" data-go="flip">Trocar câmara</button>':''}<span class="cz-rec" hidden>0:00</span></div>
      <label class="cz-met"><input type="checkbox"> metrónomo visual <input type="number" min="40" max="160" value="${(st.d.lesson.practice.live||[]).map(x=>x.bpm).find(Boolean)||60}"> bpm <small>(pisca por cima da imagem; não entra no vídeo)</small></label>
      <p class="cz-small" style="margin-top:10px">Depois de carregares em gravar tens 3 segundos para te preparares.${face==='user'?' A imagem aparece em espelho só aqui; o vídeo fica normal.':''}</p>`;
    box.querySelector('video').srcObject=stream;
    if(window.VIVO)VIVO.camHud(box.querySelector('.cz-hud'),stream);
    const mb=box.querySelector('.cz-mb'),ck=box.querySelector('.cz-met [type=checkbox]'),bp=box.querySelector('.cz-met [type=number]'),beat=()=>{clearInterval(cam&&cam.met);mb.hidden=!ck.checked;if(!cam||!ck.checked)return;let k=0;
      cam.met=setInterval(()=>{mb.querySelectorAll('i').forEach((x,j)=>x.classList.toggle('on',j===k%4));k++},60000/Math.max(40,Math.min(160,+bp.value||60)))};
    ck.onchange=bp.onchange=beat;
  }catch(e){camOff();videoBox('pick');const t=box.querySelector('.cz-msg');if(!t)return;
    t.textContent=e&&e.name==='NotAllowedError'?'Não deste autorização para usar a câmara e o microfone. Ativa-os no cadeado ao lado do endereço do site, ou importa um vídeo.':e&&e.name==='NotFoundError'?'Não encontrei câmara ou microfone neste aparelho. Importa um vídeo já gravado.':'Não foi possível abrir a câmara (pode estar a ser usada por outra app). Importa um vídeo já gravado.'}
}
async function record(){
  if(!cam||cam.busy)return;const me=cam,box=$('#czv'),b=box.querySelector('[data-go=rec]'),cd=box.querySelector('.cz-count');
  cam.busy=true;b.disabled=true;const fl=box.querySelector('[data-go=flip]');if(fl)fl.hidden=true;cd.hidden=false;
  for(let k=3;k;k--){cd.textContent=k;await new Promise(r=>setTimeout(r,1000));if(cam!==me)return}
  cd.hidden=true;b.disabled=false;const mime=MIMES.find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
  const mr=new MediaRecorder(cam.stream,mime?{mimeType:mime,videoBitsPerSecond:900000,audioBitsPerSecond:128000}:{videoBitsPerSecond:900000});
  const chunks=[];let size=0;const t0=Date.now(),lab=box.querySelector('.cz-rec');
  mr.ondataavailable=e=>{if(e.data&&e.data.size){chunks.push(e.data);size+=e.data.size;if(size>MAXB-600000&&mr.state==='recording')mr.stop()}};
  mr.onstop=()=>{const type=(mr.mimeType||mime||'video/webm').split(';')[0];st.blob=new Blob(chunks,{type});camOff();st.url=URL.createObjectURL(st.blob);videoBox('review')};
  cam.mr=mr;mr.start(1000);
  lab.hidden=false;b.textContent='■ Parar';b.dataset.go='recstop';box.querySelector('[data-go=cancel]').hidden=true;
  cam.tick=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);lab.textContent=Math.floor(s/60)+':'+two(s%60)+' / 3:00';if(s>=MAXREC&&mr.state==='recording')mr.stop()},250);
}
function send(){
  const box=$('#czv'),bar=box.querySelector('.cz-up'),msg=box.querySelector('.cz-msg'),btns=box.querySelectorAll('button');
  const type=typeOf(st.blob);if(!type){msg.textContent='Formato de vídeo desconhecido.';return}
  btns.forEach(b=>b.disabled=true);bar.hidden=false;msg.textContent='';
  const x=new XMLHttpRequest();x.open('PUT',API+`/api/course/lesson/${st.id}/video${$('#czex')&&$('#czex').value?'?ex='+$('#czex').value:''}`);
  x.setRequestHeader('Authorization','Bearer '+tok());x.setRequestHeader('Content-Type',type);
  x.upload.onprogress=e=>{if(e.lengthComputable)bar.firstChild.style.width=Math.round(e.loaded/e.total*100)+'%'};
  x.onload=()=>{if(x.status>=300){msg.textContent=x.responseText||'Erro '+x.status;btns.forEach(b=>b.disabled=false);bar.hidden=true;return}
    const r=JSON.parse(x.responseText);st.P=r.progress;if(r.pct!=null)st.pct=r.pct;if(r.stats){gain(r.stats);st0=r.stats}st.blob=null;steps();
    const next=st.d.next;
    box.innerHTML=`<h3>Vídeo enviado ✓</h3><p>Obrigado! Vou ver o teu vídeo e deixar-te um comentário aqui na aula.${next?' Entretanto, a aula seguinte já está aberta.':' Esta era a última aula — parabéns por chegares ao fim!'}</p>
      <div class="cz-ctas">${next?`<a class="cz-btn" href="/curso/${st.c}/${next.id}">Aula ${st.d.n+1}: ${esc(next.title)} →</a>`:''}<a class="cz-btn ghost" href="/curso/${st.c}">Ver o meu progresso</a></div>`};
  x.onerror=()=>{msg.textContent='Sem ligação ao servidor. Tenta outra vez.';btns.forEach(b=>b.disabled=false);bar.hidden=true};
  x.send(st.blob)}
async function showMine(){const el=$('#czmine');if(!el)return;el.innerHTML='<p class="cz-small">A carregar o vídeo…</p>';
  const vb=m.querySelector('[data-go=mine]');if(vb)vb.hidden=true;
  try{const r=await fetch(API+`/api/course/lesson/${st.id}/video`,{headers:{Authorization:'Bearer '+tok()}});if(!r.ok)throw new Error(await r.text());
    if(st.url)URL.revokeObjectURL(st.url);st.url=URL.createObjectURL(await r.blob());el.innerHTML=`<video src="${st.url}" controls playsinline></video>`}
  catch(e){el.innerHTML=`<p class="cz-msg">${esc(e.message||'Não foi possível carregar o vídeo.')}</p>`}}

/* ---------- ações ---------- */
async function act(e){
  const a=e.target.closest('[data-go],[data-tab],[data-cz],[data-way]');if(!a||!m.querySelector('.cz'))return;
  if(a.dataset.tab){showTab(a.dataset.tab);return}
  if(a.dataset.way){const to=a.dataset.to;if(st.tab!==a.dataset.way)showTab(a.dataset.way);
    if(a.dataset.way==='practice'){const v=to==='2'||to==='3'?m.querySelector(`[data-vlv="${to}"]`):null;if(v)v.click();const e=$(to==='czs3'?'#czs3':'#czs2');if(e)e.scrollIntoView({behavior:'smooth',block:'start'})}return}
  const g=a.dataset.go,cz=a.dataset.cz;if(a.tagName==='A')e.preventDefault();
  if(g==='theory-done'){a.disabled=true;try{st.P=await call(`/api/course/lesson/${st.id}/theory`,{method:'POST'})}catch(x){a.disabled=false;alert(x.message);return}showTab('quiz')}
  else if(g==='practice')showTab('practice');
  else if(g==='new'){st.blob=null;videoBox('pick')}
  else if(g==='back'){videoBox()}
  else if(g==='cam'){window.SOM&&SOM.shut();startCam()}
  else if(g==='cancel'){camOff();videoBox(st.P.video?undefined:'pick')}
  else if(g==='flip')startCam(cam&&cam.face==='user'?'environment':'user');
  else if(g==='rec')record();
  else if(g==='recstop'){if(cam&&cam.mr&&cam.mr.state==='recording')cam.mr.stop()}
  else if(g==='send')send();
  else if(g==='mine')showMine();
  else if(cz==='logout'){try{await fetch(API+'/api/me/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:tok()})})}catch(x){}saveAcct(null);coursePage()}
}
m.addEventListener('click',onClick);m.addEventListener('click',act);

/* ---------- perfil (/conta): nome, @instagram, foto, email, password, sessões, comentários, apagar conta ---------- */
const PCSS=`
.pf{display:grid;grid-template-columns:260px minmax(0,1fr);gap:56px;align-items:start;max-width:1000px;margin:0 auto}
.pf-side{position:sticky;top:20px;text-align:center}
.pf-av{width:170px;height:170px;margin:0 auto 16px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:var(--ink);color:#f7faf9;font:700 64px var(--disp);outline:1px solid var(--gold);outline-offset:6px;box-shadow:0 12px 26px rgba(20,34,43,.25)}
.pf-av img{width:100%;height:100%;object-fit:cover}
.pf-side b{display:block;font-family:var(--disp);font-size:30px;font-weight:700;line-height:1.15}
.pf-side small{display:block;color:var(--dim);font-size:15px;margin-top:4px;word-break:break-all}
.pf-side .cz-ctas{justify-content:center;margin-top:14px}
.pf-side .cz-btn{padding:8px 14px;font-size:14.5px}
.pf-nav{display:flex;flex-direction:column;gap:2px;margin-top:26px;text-align:left;border-top:1px solid var(--line);padding-top:12px}
.pf-nav a{color:var(--dim);text-decoration:none;padding:5px 2px;font:500 14.5px var(--sans);}
.pf-nav a:hover{color:var(--gold)}
.pf-card{border:1px solid var(--line);background:rgba(255,255,255,.6);padding:24px 28px;margin:0 0 26px;scroll-margin-top:20px}
.pf-card h2{font-family:var(--disp);font-weight:700;font-size:30px;line-height:1.2;margin-bottom:4px}
.pf-card>p.s{color:var(--dim);font-size:16px;margin-bottom:14px}
.pf-card .cform{margin:0;padding:0;border:0;background:none;box-shadow:none;gap:10px 24px}
.pf-card .cform label{display:block;color:var(--dim);font-size:15px}
.pf-card .cform input:not([type=checkbox]){display:block;margin-top:2px}
.pf-card .cform .row{margin-top:8px}
.pf-card.danger{border-color:var(--rose)}
.pf-card.danger h2{color:var(--rose)}
.pf-card.danger .cform button{border-color:var(--rose);color:var(--rose)}.pf-card.danger .cform button:hover{background:var(--rose);color:#f7faf9}
.pf-cm{border-top:1px solid var(--line);padding:12px 0}.pf-cm:first-of-type{border-top:0}
.pf-cm a{color:var(--gold);text-decoration:none;font-family:var(--disp);font-size:20px}
.pf-cm p{margin:4px 0 0;font-size:17px;white-space:pre-line}.pf-cm .rp{color:var(--dim);border-left:2px solid var(--gold);padding-left:10px;margin-top:6px}
.pf-cm small{color:var(--dim);font-size:14.5px;margin-left:8px}
@media(max-width:860px){.pf{grid-template-columns:1fr;gap:20px}.pf-side{position:static}.pf-nav{display:none}.pf-card{padding:20px 18px}.pf-card .cform{grid-template-columns:1fr}}`;
let pstyled=false;
const field=(lab,name,attrs='',val='')=>`<label>${lab}<input name="${name}" ${attrs} value="${esc(val)}"></label>`;
const card=(id,title,sub,html,cls='')=>`<section class="pf-card ${cls}" id="${id}"><h2>${title}</h2>${sub?`<p class="s">${sub}</p>`:''}${html}</section>`;
const formRow=label=>`<div class="row"><button>${label}</button></div><p class="cz-msg"></p>`;
function avatarHTML(p){const i=esc((p.name||'?').trim().charAt(0).toUpperCase());return p.picture?`<img src="${esc(p.picture)}" alt="" data-i="${i}" onerror="this.replaceWith(this.dataset.i)">`:i}
async function accountPage(){
  if(!tok()){go('/curso/entrar?next=%2Fconta');return}
  if(!pstyled){const s=document.createElement('style');s.textContent=PCSS;document.head.appendChild(s);pstyled=true}
  m.innerHTML=head('A tua conta','Perfil')+'<p class="lede" style="text-align:center">A carregar…</p>';
  let p;
  try{p=await call('/api/profile')}catch(e){if(e.status===401){saveAcct(null);go('/curso/entrar?next=%2Fconta');return}
    m.innerHTML=head('A tua conta','Perfil')+`<p class="cz-msg" style="text-align:center">${esc(e.message)}</p>`;return}
  if(location.pathname.replace(/\/+$/,'')!=='/conta')return;
  saveAcct({...acct,name:p.name,ig:p.ig,picture:p.picture,email:p.email,course:p.course});
  const cs=p.courses||[],since=p.created?new Date(p.created).toLocaleDateString('pt-PT',{month:'long',year:'numeric'}):'';
  m.innerHTML=head('A tua conta','Perfil')+`<div class="pf">
   <aside class="pf-side"><div class="pf-av" id="pfav">${avatarHTML(p)}</div><b>${esc(p.name)}</b>
    <small>${p.email?esc(p.email):'sem email'}${p.ig?' · @'+esc(p.ig):''}</small>${since?`<small>membro desde ${since}</small>`:''}
    <div class="cz-ctas"><label class="cz-btn ghost cz-file">${p.picture?'Mudar foto':'Pôr foto'}<input type="file" accept="image/*" id="pfphoto"></label>${p.picture?'<button class="cz-btn ghost" data-pf="nophoto">Remover</button>':''}</div>
    <p class="cz-msg" id="pfphmsg"></p>
    <nav class="pf-nav"><a href="#pf-dados">Dados pessoais</a>${p.course?'<a href="#pf-email">Email</a>':''}<a href="#pf-pw">Password</a><a href="#pf-curso">Curso</a><a href="#pf-cm">Comentários</a><a href="#pf-sess">Sessões</a><a href="#pf-del">Apagar conta</a></nav></aside>
   <div>
    ${card('pf-dados','Dados pessoais','O nome e o @instagram aparecem nos teus comentários.',
      `<form class="cform" data-form="dados">${field('Nome','name','required maxlength="60" autocomplete="name"',p.name)}${field('@instagram (opcional)','ig','maxlength="31" autocapitalize="off" placeholder="@"',p.ig?'@'+p.ig:'')}${formRow('Guardar')}</form>`)}
    ${p.course?card('pf-email','Email','É com ele que entras. Para o mudar, confirma a tua password.',
      `<form class="cform" data-form="email">${field('Email','email','type="email" required maxlength="120" autocomplete="email"',p.email)}${field('Password atual','password','type="password" required autocomplete="current-password"')}${formRow('Mudar email')}</form>`):''}
    ${card('pf-pw','Password',p.course?'Mínimo 8 caracteres.':'A tua conta foi criada só com o nome (para comentar). Junta um email e uma password para fazeres o curso e entrares noutros aparelhos.',
      p.course?`<form class="cform" data-form="pw">${field('Password atual','old','type="password" required autocomplete="current-password"')}${field('Password nova','password','type="password" required minlength="8" autocomplete="new-password"')}${formRow('Mudar password')}</form>`
      :`<form class="cform" data-form="pw">${field('Email','email','type="email" required maxlength="120" autocomplete="email"')}${field('Password (mín. 8)','password','type="password" required minlength="8" autocomplete="new-password"')}${formRow('Criar password')}</form>`)}
    ${card('pf-curso','Cursos','',cs.length?cs.map(pr=>`<div class="pf-cr"><h3>${esc(CN[pr.id]||pr.title)}</h3><div class="cz-bar"><i style="width:${pr.pct||0}%"></i></div><p class="cz-small"><b>${pr.pct||0}%</b> do curso · ${pr.sent} de ${pr.total} aulas feitas · ${pr.approved} aprovadas${pr.stars!=null?` · ${pr.stars} de ${3*pr.total} ★`:''}</p>
      <div class="cz-ctas" style="margin-top:12px"><a class="cz-btn${pr.started?'':' ghost'}" href="/curso/${pr.id}/${pr.next}">${pr.started?'Continuar':'Começar'}: aula ${Math.min(pr.open+1,pr.total)} →</a><a class="cz-btn ghost" href="/curso/${pr.id}">Ver todas as aulas</a></div></div>`).join('')
      :`<p>Ainda não estás inscrito. Cria uma password acima e começa.</p><div class="cz-ctas"><a class="cz-btn ghost" href="/curso">Ver os cursos</a></div>`)}
    ${card('pf-cm','Os meus comentários',p.comments.length?'':'Ainda não comentaste nada.',p.comments.map(c=>`<div class="pf-cm"><a href="/${esc(c.page)}">${esc(c.title||c.page)}</a><small>${fdate(c.t.slice(0,10))}</small><p>${esc(c.text)}</p>${c.reply?`<p class="rp">${esc(c.reply)}</p>`:''}</div>`).join(''))}
    ${card('pf-sess','Sessões',`Tens sessão iniciada em ${p.sessions} ${p.sessions===1?'aparelho':'aparelhos'}.`,
      `<div class="cz-ctas">${p.sessions>1?'<button class="cz-btn ghost" data-pf="others">Sair dos outros aparelhos</button>':''}<button class="cz-btn" data-pf="logout">Sair</button></div><p class="cz-msg" id="pfsmsg"></p>`)}
    ${card('pf-del','Apagar conta','Apaga o teu registo, o progresso no curso, os vídeos e a foto. Não dá para desfazer.',
      `<form class="cform" data-form="del">${p.course?field('Password','password','type="password" required autocomplete="current-password"'):''}
       <label class="acc" style="grid-column:1/-1"><input type="checkbox" name="comments"> <span>Apagar também os meus comentários</span></label>${formRow('Apagar a minha conta')}</form>`,'danger')}
   </div></div>`;
  document.title='Perfil';
  $('#pfphoto').onchange=e=>{const f=e.target.files[0];if(f)uploadPhoto(f)};
  m.querySelectorAll('form[data-form]').forEach(f=>f.onsubmit=ev=>{ev.preventDefault();saveForm(f,p)});
  const h=/^#pf-[a-z]+$/.test(location.hash)&&document.querySelector(location.hash);if(h)requestAnimationFrame(()=>h.scrollIntoView({behavior:'smooth',block:'start'}));
}
async function saveForm(f,p){
  const k=f.dataset.form,msg=f.querySelector('.cz-msg'),b=f.querySelector('button'),v=n=>f[n]?f[n].value:'';
  if(k==='del'&&!confirm('Apagar mesmo a tua conta? Não dá para desfazer.'))return;
  b.disabled=true;msg.className='cz-msg';msg.textContent='';
  try{
    if(k==='dados'){const r=await call('/api/profile',{method:'POST',body:{name:v('name'),ig:v('ig')}});saveAcct({...acct,...r});msg.textContent='Guardado ✓'}
    if(k==='email'){const r=await call('/api/profile/email',{method:'POST',body:{email:v('email'),password:v('password')}});if(r.confirm){codePage({...r,change:1},q=>{saveAcct({...acct,email:q.email});accountPage()},accountPage);return}saveAcct({...acct,email:r.email});f.password.value='';msg.textContent='Email mudado ✓'}
    if(k==='pw'){const r=await call('/api/profile/password',{method:'POST',body:p.course?{old:v('old'),password:v('password')}:{email:v('email'),password:v('password')}});
      if(r&&r.confirm){codePage(r,q=>{saveAcct({uid:q.uid,token:q.token,name:q.name,ig:q.ig,picture:q.picture,email:q.email,course:true});accountPage()},accountPage);return}f.reset();if(!p.course){saveAcct({...acct,email:r.email,course:true});return accountPage()}msg.textContent='Password mudada ✓'}
    if(k==='del'){await call('/api/profile/delete',{method:'POST',body:{password:v('password'),comments:f.comments.checked}});saveAcct(null);go('/');return}
    msg.className='cz-msg good';if(k==='dados')accountPage()}
  catch(x){msg.className='cz-msg';msg.textContent=x.message}
  b.disabled=false}
function uploadPhoto(file){  // recorta ao centro e reduz para 400×400 antes de enviar
  const msg=$('#pfphmsg');msg.className='cz-msg';msg.textContent='A enviar…';
  const img=new Image(),u=URL.createObjectURL(file);
  img.onerror=()=>{URL.revokeObjectURL(u);msg.textContent='Essa imagem não abre. Experimenta outra (jpg ou png).'};
  img.onload=()=>{const s=Math.min(img.naturalWidth,img.naturalHeight),c=document.createElement('canvas');c.width=c.height=400;
    c.getContext('2d').drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)/2,s,s,0,0,400,400);URL.revokeObjectURL(u);
    c.toBlob(async blob=>{try{const r=await fetch(API+'/api/profile/photo',{method:'PUT',headers:{Authorization:'Bearer '+tok(),'Content-Type':'image/jpeg'},body:blob});
      if(!r.ok)throw new Error(await r.text());const d=await r.json();saveAcct({...acct,picture:d.picture});accountPage()}
      catch(e){msg.textContent=e.message||'Erro ao enviar a foto.'}},'image/jpeg',.86)};
  img.src=u}
async function pfAction(e){
  const a=e.target.closest('[data-pf]');if(!a||!m.querySelector('.pf'))return;const k=a.dataset.pf;
  if(k==='nophoto'){try{await fetch(API+'/api/profile/photo',{method:'DELETE',headers:{Authorization:'Bearer '+tok()}});saveAcct({...acct,picture:''})}catch(x){}accountPage()}
  if(k==='others'){await call('/api/profile/logout-all',{method:'POST'}).catch(()=>{});accountPage()}
  if(k==='logout'){try{await fetch(API+'/api/me/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:tok()})})}catch(x){}saveAcct(null);go('/')}
}
m.addEventListener('click',pfAction);
window.accountPage=()=>{stop();style();return accountPage()};


window.coursePage=()=>{stop();style();
  const [,a,b]=location.pathname.replace(/^\/+|\/+$/g,'').split('/');
  if(!a)return chooser();if(a==='entrar')return authPage();
  if(a==='piano'&&window.pianoKit)pianoKit.preload();else K.preload();
  window.czDaily=null;if(CN[a])return b==='treino'?dailyPage(a):b?lessonPage(a,b):landing(a);
  history.replaceState(null,'','/curso/guitarra/'+a);return lessonPage('guitarra',a)};  // endereço antigo: /curso/<aula de guitarra>
window.courseStop=stop;
})();
