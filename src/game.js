{
'use strict';
const C=window.Core,A=window.Art,$=(s,r=document)=>r.querySelector(s),ALL=PLACES.flatMap(p=>p.words.map(w=>Object.assign(w,{place:p})));
const W=Object.fromEntries(ALL.map(w=>[w.w,w]));
const app=$('#app'),esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* ---------- what he has done: this browser plus the page's own store ---------- */
const KEY='word-village-1';let S={e:0,w:{},x:{},voice:'amy',vv:2,open:false,t:0},db=null,saveT=0;
const ok=o=>o&&typeof o==='object'&&o.w&&typeof o.w==='object';
function merge(o){if(!ok(o))return;if((o.e||0)>S.e){S=Object.assign({e:0,w:{},x:{},voice:'amy',vv:2,open:false,t:0},JSON.parse(JSON.stringify(o)));if(o.vv!==2){S.voice='amy';S.vv=2}return}if((o.e||0)<S.e)return;
 for(const k in o.w){if(!W[k])continue;const a=S.w[k],b=o.w[k];if(!a||(b.n||0)>(a.n||0))S.w[k]=JSON.parse(JSON.stringify(b))}
 Object.assign(S.x,Object.assign({},o.x,S.x));if((o.t||0)>S.t){if(o.vv===2)S.voice=o.voice||S.voice;S.open=!!o.open;S.t=o.t}}
try{merge(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
function save(){S.t=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}clearTimeout(saveT);saveT=setTimeout(push,900)}
let pushing=false,again=false,ready=false;
async function push(){if(!db||!ready)return;if(pushing){again=true;return}pushing=true;try{await db.doc('progress/main').set(JSON.parse(JSON.stringify(S)))}catch(e){}pushing=false;if(again){again=false;push()}}
const use=n=>{try{return window.claude&&window.claude.use?window.claude.use(n).catch(()=>null):Promise.resolve(null)}catch(e){return Promise.resolve(null)}};
use('db').then(async d=>{if(!d)return;db=d;try{const s=await d.doc('progress/main').get();if(s.exists)merge(s.data());else if(s.metadata&&s.metadata.fromCache)return;ready=true;if(view==='home')home(at);push()}catch(e){}});
const st=w=>S.w[w]||(S.w[w]={n:0,miss:{},said:0,ask:0}),built=w=>!!(S.w[w]&&S.w[w].n),count=p=>p.words.filter(w=>built(w.w)).length;
const opened=i=>i===0||S.open||count(PLACES[i-1])>=4||count(PLACES[i])>0;
/* ---------- voice: recorded clips, with the browser voice as a back-up ---------- */
let ac=null,node=null,turn=0;const bufs={};
function audio(){if(!ac){const K=window.AudioContext||window.webkitAudioContext;if(!K)return null;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}ac=new K()}if(ac.state!=='running')ac.resume().catch(()=>{});return ac}
function load(sec){const id=S.voice+'-'+sec;if(!bufs[id])bufs[id]=fetch('audio/'+id+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((y,n)=>{const p=audio().decodeAudioData(b,y,n);if(p&&p.catch)p.catch(n)})).catch(e=>{delete bufs[id];return null});return bufs[id]}
const secOf=id=>/^[cwf]_/.test(id)?['common','more']:[PLACES[at].id,...PLACES.map(p=>p.id)];
function hush(){turn++;if(node){try{node.stop()}catch(e){}node=null}C.stopSay()}
function play(...ids){hush();const me=turn;return(async()=>{for(const id of ids){if(me!==turn)return;await one(id,me);if(me===turn)await new Promise(r=>setTimeout(r,180))}return me===turn})()}
async function one(id,me){const sec=secOf(id).find(s=>CUES[S.voice][s]&&CUES[S.voice][s][id]);let b=null;if(sec&&audio())b=await Promise.race([load(sec),new Promise(r=>setTimeout(r,8000,null))]);if(me!==turn)return;
 if(!b){await C.say(TEXT[id]||id);return}
 const c=CUES[S.voice][sec][id];await new Promise(r=>{const n=ac.createBufferSource();n.buffer=b;n.connect(ac.destination);n.onended=r;node=n;n.start(0,c[0],c[1]);setTimeout(r,c[1]*1000+400)})}
function pop(f=520){if(!audio())return;try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.6,t+.09);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.15)}catch(e){}}
const sid=t=>'s_'+t.toLowerCase().replace(/[^a-z ]/g,'').trim().replace(/ +/g,'_');
/* ---------- listening to him ---------- */
let mic=null,micCb=null;
/* on an ordinary web site the browser's own speech feature does the listening */
function webMic(){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(window.claude||!R)return null;let p=()=>{},f=()=>{},s=()=>{},r=null;
 return {onPartial:c=>p=c,onFinal:c=>f=c,onState:c=>s=c,start:()=>new Promise((ok,no)=>{const me=new R();r=me;me.lang='en-IN';me.interimResults=true;me.maxAlternatives=1;let begun=false;
  me.onstart=()=>{begun=true;s({state:'listening'});ok()};me.onresult=e=>{if(me!==r)return;for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;e.results[i].isFinal?f({text:t}):p({text:t})}};
  me.onerror=e=>{const x=new Error(e.error);if(/not-allowed|service-not-allowed/.test(e.error))x.code='not_granted';if(!begun||x.code)no(x)};me.onend=()=>{if(me===r){r=null;s({state:'idle',reason:'stopped'})}if(!begun)no(new Error('ended'))};
  try{me.start()}catch(e){no(e)}}),stop:async()=>{try{r&&r.stop()}catch(e){}}}}
use('dictation').then(d=>{d=d||webMic();if(!d)return;mic=d;try{d.onPartial(e=>micCb&&micCb('part',e.text));d.onFinal(e=>micCb&&micCb('final',e.text));d.onState(e=>micCb&&micCb('state',e.state))}catch(e){mic=null}});
/* his own voice: recorded in this page only, played back, then forgotten. Nothing is stored or sent */
let canRec=!window.claude&&!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder),recNow=null;
const PHONE=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1),BOTH=!PHONE&&!!window.chrome;
const sess=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch(e){}};
async function record(max,level,open){const a=audio(),r=run;let st=null,live=true,stopNow=()=>{live=false};const me=recNow={stop:()=>stopNow()};
 const free=()=>{if(st)st.getTracks().forEach(t=>t.stop());st=null;sess('playback');if(recNow===me)recNow=null};
 sess('play-and-record');
 /* echo cancelling puts Android in phone-call sound mode, and the replay then comes out very quiet. Nothing plays while he speaks, so it is not needed */
 try{try{st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true}})}catch(e){if(/NotAllowed|Security|NotFound/.test(e&&e.name))throw e;st=await navigator.mediaDevices.getUserMedia({audio:true})}}catch(e){free();throw e}
 if(!live||r!==run){free();return null}
 open();
 try{if(a.state!=='running')await a.resume()}catch(e){}
 /* raw sound is the main take: no file format to go wrong. A MediaRecorder take is the spare */
 const types=window.chrome?['audio/webm;codecs=opus','audio/mp4']:['audio/mp4','audio/webm;codecs=opus'],type=types.find(t=>{try{return MediaRecorder.isTypeSupported(t)}catch(e){return false}}),bits=[];let m=null;
 try{m=new MediaRecorder(st,type?{mimeType:type}:undefined);m.ondataavailable=e=>e.data&&e.data.size&&bits.push(e.data);m.start()}catch(e){m=null}
 const src=a.createMediaStreamSource(st),pr=a.createScriptProcessor(2048,1,1),mute=a.createGain(),pcm=[];mute.gain.value=0;src.connect(pr);pr.connect(mute);mute.connect(a.destination);
 let spoke=0,quiet=0,floor=1,t0=performance.now(),last=0;
 await new Promise(ok=>{let over=false;const end=()=>{if(over)return;over=true;clearTimeout(cap);setTimeout(ok,80)},cap=setTimeout(end,max+400);stopNow=end;
  pr.onaudioprocess=e=>{const d=new Float32Array(e.inputBuffer.getChannelData(0));pcm.push(d);let s=0;for(const v of d)s+=v*v;s=Math.sqrt(s/d.length);const on=performance.now()-t0,dt=d.length/a.sampleRate*1000;if(on>120)floor=Math.min(floor,Math.max(s,.002));if(on-last>50){last=on;level(Math.min(1,s*9))}
   if(s>Math.max(.01,floor*3)){spoke+=dt;quiet=0}else quiet+=dt;if((spoke>120&&quiet>1100)||(spoke<120&&on>6500))end()}});
 pr.onaudioprocess=null;try{src.disconnect();pr.disconnect();mute.disconnect()}catch(e){}
 const blob=await new Promise(ok=>{if(!m||m.state==='inactive')return ok(null);const t=setTimeout(()=>ok(null),1500);m.onstop=()=>{clearTimeout(t);ok(new Blob(bits,{type:m.mimeType||type}))};try{m.stop()}catch(e){ok(null)}});
 free();await new Promise(q=>setTimeout(q,PHONE?500:300));if(r!==run)return null;
 let x=new Float32Array(pcm.reduce((n,d)=>n+d.length,0)),p0=0,rate=a.sampleRate;pcm.forEach(d=>{x.set(d,p0);p0+=d.length});
 let o=tidy(x,rate);
 if(!o&&blob&&blob.size)try{const raw=await blob.arrayBuffer(),b=await new Promise((y,n)=>{const p=a.decodeAudioData(raw,y,n);if(p&&p.catch)p.catch(n)});o=tidy(b.getChannelData(0),b.sampleRate)}catch(e){}
 recInfo={rate,secs:+(x.length/rate).toFixed(1),top:+x.reduce((n,v)=>Math.max(n,Math.abs(v)),0).toFixed(3),spare:blob?blob.size:0,kept:o?+o.duration.toFixed(1):0};return o}
let recInfo=null;
/* a clear sign that it is recording: red dot, seconds, and bars that move with his voice */
function meter(){const e=document.createElement('div');e.className='meter';e.setAttribute('role','status');e.innerHTML='<i class="rd"></i><b>Recording</b><span class="bars">'+'<i></i>'.repeat(9)+'</span><em>0</em>';const b=[...e.querySelectorAll('.bars i')],h=b.map(()=>0),t=performance.now();
 e.level=v=>{h.push(v);h.shift();b.forEach((q,i)=>q.style.transform='scaleY('+(.12+.88*Math.min(1,h[i]*1.3)).toFixed(2)+')');e.lastChild.textContent=Math.floor((performance.now()-t)/1000)};return e}
/* trim the quiet ends and lift a soft voice */
function tidy(x,rate){const w=Math.round(rate*.02),L=[];let top=0;for(let i=0;i+w<=x.length;i+=w){let s=0;for(let j=i;j<i+w;j++){s+=x[j]*x[j];const q=Math.abs(x[j]);if(q>top)top=q}L.push(Math.sqrt(s/w))}
 const S2=[...L].sort((p,q)=>p-q),base=S2[S2.length>>3]||0,pk=S2[S2.length-1]||0;if(pk<.006||pk<base*2.5)return null;const th=Math.max(.004,base*2,pk*.09),ons=L.filter(v=>v>th).length;if(ons<4)return null;
 let i0=L.findIndex(v=>v>th),i1=L.length-1;while(i1>i0&&L[i1]<=th)i1--;i0=Math.max(0,i0-9)*w;i1=Math.min(x.length,(i1+14)*w);
 const o=ac.createBuffer(1,Math.max(1,i1-i0),rate),y=o.getChannelData(0),on=L.filter(v=>v>th),avg=Math.sqrt(on.reduce((p,v)=>p+v*v,0)/on.length),k=Math.min(40,Math.max(.9/top,.2/avg));for(let i=0;i<y.length;i++){const v=x[i0+i]*k,q=Math.abs(v);y[i]=q<.6?v:Math.sign(v)*(.6+.38*Math.tanh((q-.6)/.38))}return o}
function wav(b){const x=b.getChannelData(0),v=new DataView(new ArrayBuffer(44+x.length*2)),s=(o,t)=>[...t].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));s(0,'RIFF');v.setUint32(4,36+x.length*2,true);s(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,b.sampleRate,true);v.setUint32(28,b.sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,'data');v.setUint32(40,x.length*2,true);x.forEach((q,i)=>v.setInt16(44+i*2,Math.max(-1,Math.min(1,q))*32767,true));return new Blob([v],{type:'audio/wav'})}
/* play his take; if the sound engine is asleep after the microphone closed, use a plain audio player */
async function playBuf(b){hush();const me=turn;audio();if(ac.state!=='running')await Promise.race([ac.resume().catch(()=>{}),new Promise(r=>setTimeout(r,700))]);if(me!==turn)return false;
 const t=ac.currentTime;await new Promise(r=>setTimeout(r,120));if(me!==turn)return false;
 if(ac.state==='running'&&ac.currentTime>t)await new Promise(r=>{const n=ac.createBufferSource();n.buffer=b;n.connect(ac.destination);n.onended=r;node=n;n.start();setTimeout(r,b.duration*1000+500)});
 else{const u=URL.createObjectURL(wav(b)),e=new Audio(u);node={stop:()=>e.pause()};await new Promise(r=>{e.onended=e.onerror=r;e.play().catch(r);setTimeout(r,b.duration*1000+800)});setTimeout(()=>URL.revokeObjectURL(u),2000)}
 return me===turn}
const SAME={bee:['be','b','bees'],eel:['eal','heel','eels'],feet:['feat','foot'],jeep:['jeeps'],ram:['ramm'],pug:['pugs'],ox:['oxe','oaks'],cash:['cache'],rod:['road'],mat:['matt'],top:['tops'],hen:['hens'],sheep:['sheeps'],seed:['seeds'],cub:['cubs'],pen:['pens'],jet:['jets']};
const toks=t=>String(t).toLowerCase().replace(/[^a-z ]/g,' ').split(/ +/).filter(Boolean);
function match(heard,want){const h=toks(heard),w=toks(want).filter((x,i,a)=>a.length===1||!/^(the|a|an|is|are|my|i)$/.test(x));if(!w.length)return 1;return w.filter(x=>h.includes(x)||(SAME[x]||[]).some(y=>h.includes(y))).length/w.length}
/* ---------- scenery ---------- */
const LOOK={home:['#8FD3F4','#FFF3CF','#A5D968','#4E9E3F'],farm:['#FFD9A0','#FFF3CF','#C9D65E','#7FA336'],wood:['#A9E0D2','#E6F7DC','#7DBF62','#3C8B3D'],field:['#8FD3F4','#EAFBFF','#B4E26F','#5DAF47'],market:['#FFC9A8','#FFF0D6','#F0D49A','#CF9F5C'],pond:['#9ADCF0','#E6FAF6','#9FD67A','#4FA344']};
const stall=(x,c)=>`<g transform="translate(${x} 262)"><path d="M-44-52h6V4h-6zM38-52h6V4h-6z" fill="#8A5425"/><path d="M-46-18h92V4h-92z" fill="#C98A4B"/><g fill="${c}"><circle cx="-28" cy="-22" r="8"/><circle cx="-12" cy="-22" r="8"/><circle cx="4" cy="-22" r="8"/><circle cx="20" cy="-22" r="8"/></g><path d="M-54-58L-44-82H44L54-58z" fill="${c}"/><path d="M-28-82h16l-2 24h-20zM12-82h16l6 24H14z" fill="#fff"/><path d="M-54-58h108c0 14-18 14-18 0 0 14-18 14-18 0 0 14-18 14-18 0 0 14-18 14-18 0 0 14-18 14-18 0 0 14-18 14-18 0z" fill="${c}" opacity=".9"/></g>`;
const FEAT={
 home:()=>`<g transform="translate(400 272)"><path d="M-130 0v-92H130V0z" fill="#FFF1D6"/><path d="M60-92h70V0H76z" fill="#E6CDA0"/><path d="M-150-86L-112-146H112L150-86z" fill="#D8603F"/><path d="M60-146h52l38 60H92z" fill="#B0452A"/><path d="M-22 0v-60c0-20 44-20 44 0V0z" fill="#2F7B9E"/><g fill="#7CC7E6" stroke="#B97F2E" stroke-width="5"><path d="M-100-66h44v36h-44zM56-66h44v36H56z"/></g></g>`+A.tree(130,320,1)+A.tree(660,310,.9),
 farm:()=>`<g transform="translate(380 270)"><path d="M-86 0v-78l86-50 86 50V0z" fill="#C93A2C"/><path d="M40-104L86-78V0H56z" fill="#8F2419"/><path d="M-96-74L0-134 96-74" fill="none" stroke="#FFF3DF" stroke-width="10" stroke-linejoin="round"/><path d="M-32 0v-56h64V0z" fill="#8F2419" stroke="#FFF3DF" stroke-width="5"/><path d="M-32 0L32-56M32 0L-32-56" stroke="#FFF3DF" stroke-width="5"/></g>`+[0,1,2,3].map(i=>`<circle cx="${560+i*46}" cy="${262+i%2*8}" r="24" fill="#E9B445"/><circle cx="${560+i*46}" cy="${262+i%2*8}" r="13" fill="none" stroke="#B67C23" stroke-width="3"/>`).join('')+A.tree(120,310,.9),
 wood:()=>[[30,290,1.1],[130,280,1.25],[235,268,.95],[320,262,1.05],[420,262,.95],[510,268,1.1],[620,282,1.25],[735,290,1.1]].map(t=>A.tree(...t)).join(''),
 field:()=>A.farHut(250,246,1.1)+A.farHut(310,240,.8)+A.farHut(520,242,1)+A.tree(660,306,.9)+`<g transform="translate(400 130)"><path d="M0-36L26 0 0 40-26 0z" fill="#E4572E"/><path d="M0-36L26 0H-26z" fill="#F2B63D"/><path d="M0 40c12 24-18 40 4 74" fill="none" stroke="#fff" stroke-width="2.500"/></g>`,
 market:()=>stall(250,'#D8403A')+stall(380,'#2F7BD0')+stall(510,'#3E8A3A')+stall(120,'#F2B02D')+stall(640,'#B92F8B'),
 pond:()=>`<ellipse cx="380" cy="306" rx="330" ry="66" fill="#3F8F3B"/><ellipse cx="380" cy="300" rx="318" ry="58" fill="url(#gaon-pond)"/><path d="M200 280h50M330 264h40M470 276h60M560 300h40M150 304h36" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`+[[240,262],[430,254],[590,276]].map(p=>`<g transform="translate(${p})"><ellipse rx="22" ry="7" fill="#4FA344"/><path d="M0-2c-16-4-14-16-6-16 0-9 12-9 12 0 8 0 10 12-6 16z" fill="#F48BA8"/></g>`).join('')+A.tree(60,320,1)};
function land(p){const c=LOOK[p.id],i=p.id;return `<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[3]}"/></linearGradient></defs>
<rect x="-900" y="-900" width="2560" height="902" fill="${c[0]}"/><rect x="-900" width="2560" height="330" fill="url(#sk)"/><circle cx="215" cy="130" r="110" fill="url(#gaon-sun)"/><circle cx="215" cy="130" r="28" fill="#FFE27A"/>${A.cloud(560,90,1,'a')}${A.cloud(330,120,.7,'b')}${A.cloud(40,110,.9,'b')}${A.cloud(-200,140,1.1,'a')}${A.cloud(900,130,1,'b')}
<path d="M-900 250C-700 150-500 180-300 230-120 160 80 150 260 214 440 150 560 160 700 220 900 150 1200 170 1660 240V340H-900z" fill="url(#gaon-hillA)"/><path d="M-900 260C-500 200-200 230 40 244 260 206 520 214 760 248 1000 210 1300 220 1660 250V360H-900z" fill="url(#gaon-hillB)"/>
<path d="M-900 270C-400 250 100 262 420 256 800 250 1200 262 1660 268V602H-900z" fill="url(#gr)"/><rect x="-900" y="600" width="2560" height="900" fill="${c[3]}"/>${FEAT[i]()}
${i==='market'?'':A.tuft(40,420,'#F48BA8')+A.tuft(160,470)+A.tuft(720,440,'#fff')+A.tuft(590,520)+A.tuft(110,560,'#FFB84D')+A.tuft(660,570,'#F48BA8')+A.tuft(-90,480,'#fff')+A.tuft(860,500,'#FFB84D')}`}
function pic(w){return `<svg data-w="${w}" viewBox="-80 -118 160 138" aria-hidden="true" focusable="false">${A.A[w]}</svg>`}
function fit(root){root.querySelectorAll('svg[data-w]').forEach(s=>{try{const b=s.getBBox();if(b.width)s.setAttribute('viewBox',`${b.x-3} ${b.y-3} ${b.width+6} ${b.height+6}`)}catch(e){}s.setAttribute('preserveAspectRatio','xMidYMax meet')})}
/* ---------- screens ---------- */
let view='start',at=0,live=[],timers=[],run=0;
const later=(f,ms)=>timers.push(setTimeout(f,ms));
function clear(cls,p){run++;if(recNow)recNow.stop();hush();micCb=null;if(mic)try{Promise.resolve(mic.stop()).catch(()=>{})}catch(e){}live.forEach(l=>{try{l.destroy()}catch(e){}});live=[];timers.forEach(clearTimeout);timers=[];
 app.className=cls;app.innerHTML=`<div class="box"><svg class="art" viewBox="0 0 760 600" aria-hidden="true" focusable="false">${land(p)}<g id="back"></g><g id="plot"></g><g id="minty"></g><g id="air"></g></svg><div class="ui"></div></div>`;return $('.ui')}
function el(p,tag,cls,html){const e=document.createElement(tag);e.className=cls;if(tag==='button')e.type='button';if(html!=null)e.innerHTML=html;p.appendChild(e);return e}
function cheer(n=24){const c=['#F2B63D','#E4572E','#3E8A3A','#F48BA8','#FFF3CF','#3F9FC6'];let s='';for(let i=0;i<n;i++)s+=`<g transform="translate(${230+Math.random()*300} ${70+Math.random()*110})"><path class="g-leaf" style="--dx:${Math.random()*120-60}px;--dy:${220+Math.random()*160}px;--r:${Math.random()*720-360}deg;animation-delay:${Math.random()*.5}s" d="M0-8C8-6 8 5 0 9-8 5-8-6 0-8Z" fill="${c[i%6]}"/></g>`;const a=$('#air');a.innerHTML=C.reducedMotion()?'':s;setTimeout(()=>{if(a.isConnected)a.innerHTML=''},3000);const m=$('.mi');if(m){m.classList.remove('g-hop');void m.getBoundingClientRect();m.classList.add('g-hop')}pop(600);setTimeout(pop,130,800)}
const minty=(x,y,s)=>$('#minty').innerHTML=`<g transform="translate(${x} ${y}) scale(${s})"><g class="mi">${A.minti()}</g></g>`;
function start(){view='start';const u=clear('start',PLACES[0]);u.innerHTML='<h1>Word<br>Village</h1>';minty(380,500,1.5);$('#plot').innerHTML=`<g transform="translate(270 440) scale(.9)">${A.A.cat}</g><g transform="translate(494 440) scale(.9)">${A.A.sheep}</g>`;
 const b=el(u,'button','next g-glow','<span>Play</span>'+A.ARROW);b.onclick=()=>{audio();const i=Math.max(0,PLACES.findIndex((p,i)=>opened(i)&&count(p)<p.words.length));home(i,null,true)};
 if(location.pathname.includes('/word-village/')){const h=el(u,'a','games','<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 24 24 8l18 16M12 21v19h24V21" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>');h.href='../';h.setAttribute('aria-label','All games')}}
function home(i,fresh,hello){view='home';at=i;const p=PLACES[i],n=count(p),u=clear('home',p);load('common');load(p.id);
 const next=p.words.find(w=>!built(w.w));
 el(u,'div','title',`${esc(p.name)}<span aria-label="${n} of ${p.words.length}">${n} / ${p.words.length}</span>`);
 const abc=el(u,'button','abc wood','abc');abc.setAttribute('aria-label','Make any word');abc.onclick=()=>board();
 const line=el(u,'div','line','');line.hidden=true;
 const show=w=>{const r=S.w[w.w],t=r.s||w.first;line.hidden=false;line.innerHTML='';const h=el(line,'button','round',A.SPEAKER);h.setAttribute('aria-label','Hear it');h.onclick=()=>play(sid(t));el(line,'span','',esc(t));const a=el(line,'button','round again',A.AGAIN);a.setAttribute('aria-label','Play '+w.w+' again');a.onclick=()=>build(w);return t};
 const g=el(u,'div','spots','');
 p.words.forEach(w=>{const done=built(w.w),b=el(g,'button','spot'+(done?'':w===next?' go':'')+(w.w===fresh?' new':''),done?pic(w.w):'<span class="q wood">?</span>');b.setAttribute('aria-label',done?w.w:w===next?'Build the next word':'Build a word');
  b.onclick=()=>{pop();if(!done)return build(w);b.classList.remove('hop');void b.offsetWidth;b.classList.add('hop');const t=show(w);play('w_'+w.w,sid(t))}});fit(g);
 let fl='';for(let k=0;k<n;k++)fl+=`<g transform="translate(${[222,540,206,556,190,574][k]} ${[352,346,470,474,590,586][k]}) scale(.42)">${A.flower()}</g>`;
 if(n===p.words.length)fl+='<path d="M180 92Q380 150 580 92" fill="none" stroke="#8A5425" stroke-width="3"/>'+[0,1,2,3,4,5,6,7,8,9].map(k=>{const t=(k+.5)/10,x=180+400*t,y=92+116*t*(1-t);return `<path d="M${x-13} ${y}h26l-13 26z" fill="${['#E4572E','#F2B63D','#3F9FC6','#B92F8B'][k%4]}"/>`}).join('');
 $('#back').innerHTML=fl;
 const t=el(u,'div','tabs','');PLACES.forEach((q,j)=>{const o=opened(j),b=el(t,'button',(j===i?'on':'')+(o?'':' lock'),pic(q.words[q.id==='market'||q.id==='field'?0:q.id==='pond'?3:q.id==='farm'?4:0].w));b.setAttribute('aria-label',q.name+(o?'':', opens soon'));b.disabled=!o;b.onclick=()=>{pop();home(j)};if(o&&j===i+1&&n===p.words.length&&!count(q))b.classList.add('g-glow')});fit(t);
 const d=el(u,'button','dot','');d.setAttribute('aria-label','For Papa');d.onclick=papa;
 if(fresh){cheer(40);const full=n===p.words.length&&S.w[fresh].n===1;if(full&&i<5)play('c_back','c_full');else play('c_back')}else if(hello)play('c_hello')}
/* one word: build, find, say, sentence, talk */
function stage(w,cls){view='play';const u=clear('play '+cls,w.place);minty(262,322,.86);const b=el(u,'div','g-bubble','');const h=el(b,'button','round',A.SPEAKER);h.setAttribute('aria-label','Hear it');const t=el(b,'div','g-text','');t.setAttribute('aria-live','polite');
 const x=el(b,'button','','<svg width="26" height="26" viewBox="0 0 26 26"><path d="M6 6l14 14M20 6L6 20" stroke="#5b6b60" stroke-width="4" stroke-linecap="round"/></svg>');x.style.cssText='margin-left:auto;width:44px;height:44px;display:grid;place-items:center;flex:none';x.setAttribute('aria-label','Back to the village');x.onclick=()=>home(at);
 const o={u,hear:h,talk(html,...ids){t.innerHTML=html;h.onclick=()=>{h.classList.remove('g-glow');play(...ids)};return o}};return o}
const put=(html,cls='g-pop',s=1)=>$('#plot').innerHTML=`<g transform="translate(436 ${s===.94?302:318}) scale(${s})"><g class="${cls}">${html}</g></g>`;
const wow=()=>{const m=$('.mi');if(!m)return;m.classList.add('g-wow');later(()=>m.classList.remove('g-wow'),1400)};
const PARCEL='<ellipse cx="6" cy="2" rx="62" ry="8" fill="#23402B" opacity=".2"/><path d="M-54-78H54V0H-54z" fill="#4B82DB"/><path d="M26-78h28V0H34z" fill="#2F5FB3"/><path d="M-60-92H60v22H-60z" fill="#6E9FEB"/><path d="M-10-92h20V0h-20z" fill="#FFD34D"/><path d="M0-92C-34-126-52-96 0-92 52-96 34-126 0-92z" fill="#FFD34D" stroke="#D99B1E" stroke-width="3"/>';
const OPEN='<path d="M-54-62H54V0H-54z" fill="#4B82DB"/><path d="M26-62h28V0H34z" fill="#2F5FB3"/><path d="M-10-62h20V0h-20z" fill="#FFD34D"/><path d="M-54-62l-22 16 12 6 14-12zM54-62l22 16-12 6-14-12z" fill="#6E9FEB"/>';
function build(w){const s=stage(w,'g-build'),rec=st(w.w);load(w.place.id);put(PARCEL,'g-bob');let misses=0;const ask=['w_'+w.w],peek=()=>put(`<g transform="translate(0 -52)">${A.A[w.w]}</g>${OPEN}`,'g-pop');
 s.talk('Listen, and build the word.','c_build',...ask);play('c_build',...ask,...ask);s.hear.classList.add('g-glow');
 const a=el(s.u,'div','g-slots wood',''),t=el(s.u,'div','g-tray','');
 const tb=C.tileBuilder({slotsEl:a,trayEl:t,target:w.t,extras:w.x,
  onPlace(){pop();s.hear.classList.remove('g-glow')},
  onMiss(tile,i){misses++;rec.miss[w.t[i]+' → '+tile]=(rec.miss[w.t[i]+' → '+tile]||0)+1;save();wow();if(misses>1)peek();s.talk(misses>1?'Look in the box!':'Oh! That letter jumped.',...ask);play(misses>1?'c_clue':'c_jump',...ask)},
  onFull(str){const k=W[str]&&str!==w.w;if(!k)return false;misses++;rec.miss[w.w+' → '+str]=(rec.miss[w.w+' → '+str]||0)+1;save();wow();put(A.A[str],'g-drop',1.15);s.talk(`<b>${esc(str)}</b> You made a new one! Now build:`,...ask);play('w_'+str,'c_newone');later(()=>{tb.reset();if(misses>1)peek();else put(PARCEL,'g-bob');play(...ask)},3200);return true},
  onDone(){cheer();s.talk(`<b>${esc(w.w)}</b> You made it!`,...ask);play('c_made',...ask).then(()=>{});const r=run;later(()=>{if(r!==run)return;t.hidden=true;nextBtn(s.u,'Open it',()=>find(w))},900)}});live.push(tb)}
function nextBtn(u,label,f){const b=el(u,'button','next g-glow',`<span>${label}</span>`+A.ARROW);b.onclick=()=>{pop();f()};return b}
function find(w){const s=stage(w,'g-find');put(PARCEL,'g-bob');s.talk(`Find ${w.w==='feet'?'my':'the'} <b>${w.w}</b>`,'f_'+w.w);play('f_'+w.w);
 const rest=w.place.words.filter(o=>o!==w).sort(()=>Math.random()-.5).slice(0,2),opts=[w,...rest].sort(()=>Math.random()-.5),c=el(s.u,'div','g-choices','');
 live.push(C.choices({el:c,answer:w.w,options:opts.map(o=>({word:o.w,svg:pic(o.w),label:o.w})),
  onMiss(o){wow();st(w.w).pic=(st(w.w).pic||0)+1;save();s.talk(`This is <b>${o}</b>. Find <b>${w.w}</b>`,'f_'+w.w);play('w_'+o,'f_'+w.w)},
  onDone(){c.hidden=true;put(A.A[w.w],'g-pop',1.2);cheer(14);play('w_'+w.w);const r=run;later(()=>r===run&&speak(w,w.w,'w_'+w.w,'c_say','Now you say it.',()=>order(w)),1500)}}));fit(c)}
const SITE='https://financiallyfree2027.github.io/YuvaanGames/',VER='16 Dec, 8 pm';
const MIC='<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="17" y="4" width="14" height="25" rx="7" fill="currentColor"/><path d="M10 22c0 18 28 18 28 0M24 36v8M16 44h16" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
/* he speaks. With a microphone the page listens; without one, Papa does */
function speak(w,text,clip,lead,head,done,free,scene,extra){const s=stage(w,'g-speak'),rec=st(w.w);if(scene)put(scene,'',.94);else put(A.A[w.w],'g-bob',1.2);
 s.talk(head,clip);play(lead,clip);
 if(canRec)return echo(w,text,clip,head,done,free,s,extra);
 const box=el(s.u,'div','speak','');el(box,'div','say',esc(text));if(extra)later(()=>extra(box),0);let tries=0,busy=false,got='',timer=0,over=false;const r=run;
 if(window.claude){const n=el(box,'a','full','To record and hear your own voice, open the full game.');n.href=SITE+'word-village/';n.target='_blank';n.rel='noopener'}
 const finish=c=>{if(over||r!==run)return;over=true;rec.said++;save();cheer(12);play(c).then(()=>r===run&&setTimeout(()=>r===run&&done(),250))};
 const hand=el(box,'button','said main','I said it!');hand.onclick=()=>finish('c_heard');
 if(!mic)return;
 hand.className='said';const b=document.createElement('button');b.type='button';b.className='mic g-glow';b.innerHTML=MIC;b.setAttribute('aria-label','Tap and speak');box.insertBefore(b,hand);
 const off=()=>{busy=false;clearTimeout(timer);b.classList.remove('on')};
 const judge=()=>{if(!busy||r!==run)return;off();try{Promise.resolve(mic.stop()).catch(()=>{})}catch(e){}if(!got.trim()){s.talk('Tap, and say it again.',clip);play('c_retap');b.classList.add('g-glow');return}
  tries++;rec.ask++;rec.last=got.trim().slice(0,80);save();const m=match(got,text);
  if(free||m>=.6)return finish(free?'c_heard':'c_clear');
  if(tries>=2)return finish('c_tryon');s.talk('Listen one more time.',clip);play('c_again',clip);b.classList.add('g-glow')};
 b.onclick=()=>{if(over)return;if(busy)return judge();hush();let p;try{p=mic.start()}catch(e){p=Promise.reject(e)}busy=true;got='';b.classList.remove('g-glow');b.classList.add('on');s.talk('I am listening...',clip);let part='';
  micCb=(k,v)=>{if(r!==run||!busy)return;if(k==='part'){part=v||'';if(!got)rec.hear=part;clearTimeout(timer);timer=setTimeout(()=>{got=got||part;judge()},1800)}if(k==='final'){got=(got+' '+(v||'')).trim();clearTimeout(timer);timer=setTimeout(judge,text.length<8?300:1000)}if(k==='state'&&v==='idle')setTimeout(()=>{got=got||part;judge()},300)};
  timer=setTimeout(()=>{got=got||part;judge()},8000);
  Promise.resolve(p).catch(e=>{off();micCb=null;if(e&&(e.code==='not_granted'||/not_granted/.test(String(e.name)+e.message))){mic=null;b.remove();hand.className='said main'}s.talk(head,clip)})}}
/* say it, hear yourself, hear Minty, then go on */
function echo(w,text,clip,head,done,free,s,extra){const rec=st(w.w),r=run,box=el(s.u,'div','speak','');let mine=null,got='',tries=0,over=false,blocked=false;
 const go=()=>{if(over||r!==run)return;over=true;hush();rec.said++;save();cheer(12);done()};
 const ask=()=>{box.innerHTML='';el(box,'div','say',esc(text));if(canRec){const b=el(box,'button','mic g-glow',MIC);b.setAttribute('aria-label','Tap and speak');b.onclick=()=>recNow?recNow.stop():take(b)}
  const h=el(box,'button',canRec&&!blocked?'said':'said main','I said it!');h.onclick=()=>{if(recNow)recNow.stop();play('c_heard').then(k=>k&&go())};if(extra)extra(box);return box.querySelector('.mic')};
 const take=async b=>{hush();got='';b.classList.remove('g-glow');b.classList.add('on');s.talk('Tap Allow, then speak.',clip);
  if(mic&&BOTH){micCb=(k,v)=>{if(k==='part'&&v)got=v;if(k==='final'&&v)got=v};try{Promise.resolve(mic.start()).catch(()=>{})}catch(e){}}
  let x=null,no=false,mt=null;try{x=await record(text.length<8?5000:11000,v=>{b.style.setProperty('--lv',Math.round(v*26)+'px');mt&&mt.level(v)},()=>{s.talk('Speak now! Tap to stop.',clip);box.querySelectorAll('.said').forEach(e=>e.hidden=true);mt=meter();box.appendChild(mt);b.innerHTML='<i class="stop"></i>'})}catch(e){no=true;blocked=true}
  if(mic&&BOTH)try{Promise.resolve(mic.stop()).catch(()=>{})}catch(e){}
  if(r!==run||over)return;
  if(!x){ask();s.talk(no?'The microphone is off. Ask Papa to allow it.':'I did not hear you. Come close and say it again.',clip);if(!no)play('c_retap');return}
  mine=x;tries++;rec.ask++;later(review,BOTH&&mic?350:60)};
 const review=async()=>{const good=got&&match(got,text)>=.6;if(got){rec.last=got.trim().slice(0,80)}save();box.innerHTML='';el(box,'div','say',esc(text));
  const row=el(box,'div','duo',''),you=el(row,'button','vo',A.SPEAKER+'<span>You</span>'),her=free?null:el(row,'button','vo',A.SPEAKER+'<span>Minty</span>');
  const lit=e=>[you,her].forEach(q=>q&&q.classList.toggle('on',q===e));
  const hearYou=async()=>{lit(you);s.talk('Listen! This is you!',clip);const k=await playBuf(mine);if(k)lit(null);return k},hearHer=async()=>{lit(her);s.talk('This is Minty.',clip);const k=await play(clip);if(k)lit(null);return k};
  you.onclick=hearYou;if(her)her.onclick=hearHer;
  const act=el(box,'div','duo','');act.hidden=true;const ag=el(act,'button','said re',MIC+'<span>Again</span>'),nx=el(act,'button','said main','<span>Next</span>'+A.ARROW);
  ag.onclick=()=>take(ask());nx.onclick=go;
  await new Promise(q=>setTimeout(q,250));if(r!==run)return;
  let k=await hearYou();if(k&&r===run)k=await play(good&&!free?'c_clear':'c_heard');if(k&&!free&&r===run)k=await hearHer();
  if(r!==run||over||!box.contains(act))return;act.hidden=false;const retry=got&&!good&&!free&&tries<2;(retry?ag:nx).classList.add('g-glow');s.talk(free?'You said it!':'Say it again, or go next.',clip)};
 ask()}
function order(w){const s=stage(w,'g-say'),rec=st(w.w),ws=w.first.replace('.','').split(' ');let now=w.first,swaps=0,nx=null;put(A.A[ws[1]],'g-bob',1.1);
 s.talk('Put the words in order.',sid(now));play('c_order',sid(now));s.hear.classList.add('g-glow');const a=el(s.u,'div','g-slots wood',''),t=el(s.u,'div','g-tray','');
 const act=x=>{put(A.scene(x[1],String(x[5]).replace(/\W/g,''),'g-bob'),'g-pop',.94)};
 const sw={};if(w.s.length>1)sw[1]=w.s;sw[5]=w.o;
 live.push(C.sentence({slotsEl:a,trayEl:t,words:ws,swaps:sw,onPlace:()=>pop(),
  onMiss(){wow();rec.ord=(rec.ord||0)+1;s.talk('Listen, and try again.',sid(now));play('c_tryorder',sid(now))},
  onDone(){s.hear.classList.remove('g-glow');app.classList.add('g-own');act(ws);cheer();
   const slots=[...a.querySelectorAll('.slot')],pickWord=i=>{slots.forEach((e,j)=>e.classList.toggle('cur',j===i));t.querySelectorAll('.swap-group').forEach(q=>q.hidden=+q.dataset.i!==i)};
   a.addEventListener('click',e=>{const b=e.target.closest('.swap');if(!b)return;e.stopPropagation();e.preventDefault();pop();pickWord(slots.indexOf(b))},true);
   pickWord(w.s.length>1?1:5);s.talk('Now change a yellow word!',sid(now));play(sid(now),'c_change')},
  onSwap(text,arr){now=text;swaps++;pop();act(arr);play(sid(now));s.talk('Look! Change it again, or say it.',sid(now));if(!nx)nx=nextBtn(s.u,'Say it',()=>{const x=now.replace('.','').split(' ');rec.s=now;save();speak(w,now,sid(now),'c_whole','Say the whole line.',()=>talk(w),false,A.scene(x[1],x[5],'g-bob'))})}}))}
function talk(w){const i=PLACES.indexOf(w.place),end=()=>{const x=st(w.w);x.n++;x.d=Date.now();save();home(i,w.w)},r0=()=>speak(w,w.a,'a_'+w.w,'c_tell','You can say:',end,true);
 speak(w,w.q,'q_'+w.w,'c_talk','Let us talk!',()=>{const r=run;s1();play('a_'+w.w).then(k=>k&&r===run&&setTimeout(()=>r===run&&end(),300))},true,null,box=>{const h=el(box,'button','said help','Help me');h.onclick=r0});
 function s1(){const t=$('.g-text');if(t)t.textContent='Minty says:';const b=$('.speak');if(b)b.innerHTML='<div class="say">'+esc(w.a)+'</div>'}}
/* any word he wants to make */
function board(){view='board';const u=clear('board-v',PLACES[at]);const top=el(u,'div','title','Make any word');top.style.right='10px';const bd=el(u,'div','board wood',''),out=el(bd,'output','',''),res=el(bd,'div','res','Tap the letters.'),keys=el(bd,'div','keys',''),row=el(bd,'div','row','');let v='';
 const draw=()=>{out.textContent=v||' '};draw();
 [...'abcdefghijklmnopqrstuvwxyz'].forEach(l=>{const b=el(keys,'button','',l);b.onclick=()=>{if(v.length<12){v+=l;pop();draw()}}});const del=el(keys,'button','w2','Undo');del.onclick=()=>{v=v.slice(0,-1);draw()};
 const bk=el(row,'button','b2','Village');bk.onclick=()=>home(at);const go=el(row,'button','','Look!');
 go.onclick=()=>{if(!v)return;const r=C.checkWord(v),w=r.word||v,mine=W[w];res.innerHTML='';
  const info=t=>{const m=C.words[w]&&C.words[w].meaning;el(res,'div','',`${t}${m?`<small>${esc(w)}: ${esc(m)}</small>`:''}`)};
  if(mine){res.innerHTML=pic(w);fit(res);const b=built(w);info(b?'That one is in your village!':'You can build that one!');play('w_'+w,b?'c_have':'c_can');if(!b&&opened(PLACES.indexOf(mine.place))){const g=el(res,'button','said','Build it');g.onclick=()=>{at=PLACES.indexOf(mine.place);build(mine)}}return}
  if(r.status==='unknown'){info('I do not know this one. Ask Papa!');S.x[w]='ask';save();play('c_papa');return}
  info(r.status==='name'?'That is a name!':'A new word!');S.x[w]='new';save();cheer(10);const me=turn;(play(r.status==='name'?'c_name':'c_new')).then(()=>{if(view!=='board')return;if(CUES[S.voice].more&&CUES[S.voice].more['w_'+w])play('w_'+w);else C.say(w)})}}
/* for Papa */
function papa(){hush();const o=document.createElement('div');o.id='papa';document.body.appendChild(o);const draw=()=>{const done=ALL.filter(w=>built(w.w)),x=Object.entries(S.x);
 const rows=ALL.filter(w=>S.w[w.w]).map(w=>{const r=S.w[w.w],m=Object.entries(r.miss||{}).map(([k,n])=>esc(k)+(n>1?' ×'+(+n||1):'')).join(', ');return `<tr><td><b>${w.w}</b></td><td>${+r.n||0}</td><td>${m||'none'}</td><td>${+r.said||0}${r.last?'<br>heard: '+esc(r.last):''}</td></tr>`}).join('');
 o.innerHTML=`<div><div class="top"><h2>For Papa</h2><button class="b" id="px">Close</button></div><p>${done.length} of ${ALL.length} words are in the village.</p>
<h3>How to play</h3><ul><li>Do 2 or 3 words a day. One word takes about 2 minutes.</li><li>When Minty asks a question, wait. Let him answer in his own words first.</li><li>If he says one word, say the full line back and let him copy you.</li><li>Use the same line later in the day: "Where is the cat?"</li></ul>
<h3>Voice</h3>${[['amy','Amy'],['bf_emma','British voice'],['af_heart','American voice']].map(v=>`<button class="b ${S.voice===v[0]?'on':''}" data-v="${v[0]}">${v[1]}</button>`).join('')}<p>Tap one to hear it. The village then uses that voice.</p>
<h3>Microphone</h3><p>${canRec?'After he speaks, the game plays his own voice back, then Minty says it again. His voice is kept only for that moment. It is not saved or sent by this game.'+(mic&&BOTH?' On this computer, the browser also turns his speech into text to check the words, and it may use an online service for that.':' On this device the game does not check his words, so you are the judge.'):mic?'It is available here. The page turns his speech into text and checks the words. It can mishear a child, so it never stops him from going on.':'Not available in this app or browser. Here, you listen and he taps "I said it!".'}${window.claude?` This copy cannot play his own voice back. For that, open <a href="${SITE}word-village/" target="_blank" rel="noopener">the full game</a> in Chrome.`:''}</p>
${canRec?'<button class="b" id="pt">Test the microphone</button><p id="pu">Tap, say a word, and you should hear it back.</p>':''}
<h3>His words</h3>${rows?`<table><tr><th>Word</th><th>Built</th><th>Letters that slipped</th><th>Said aloud</th></tr>${rows}</table>`:'<p>Nothing yet. Play one word and it will show here.</p>'}
<h3>Words he made himself</h3><p>${x.length?x.map(([k,v])=>esc(k)+(v==='ask'?' (not in my list)':'')).join(', '):'None yet.'}</p>
<h3>Settings</h3><button class="b ${S.open?'on':''}" id="po">${S.open?'All places are open':'Open all places'}</button><button class="b" id="pr">Start the village again</button><p id="pm">A new place opens after 4 words in the one before it.</p><p>Game version: ${VER}</p></div>`;
 $('#px',o).onclick=()=>{o.remove();hush();home(at)};o.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{S.voice=b.dataset.v;save();draw();play('w_'+ALL[0].w,sid(ALL[0].first))});$('#po',o).onclick=()=>{S.open=!S.open;save();draw()};
 const pt=$('#pt',o);if(pt)pt.onclick=async()=>{const m=$('#pu',o);if(recNow)return recNow.stop();m.textContent='Tap Allow if your phone asks.';let mt=null;try{const x=await record(5000,v=>mt&&mt.level(v),()=>{m.textContent='Speak now...';m.appendChild(mt=meter())}),i=recInfo||{},d=` (${i.secs}s at ${i.rate}, loudest ${i.top}, spare ${i.spare}, kept ${i.kept}s, ${ac&&ac.state})`;if(!x){m.textContent='I could not hear a voice.'+d;return}m.textContent='Playing your voice now.'+d;await playBuf(x);m.textContent='Did you hear yourself? If not, send a screenshot of this line.'+d}catch(e){m.textContent='The microphone did not open: '+(e&&e.name||e)}};
 let sure=false;$('#pr',o).onclick=e=>{if(!sure){sure=true;e.target.textContent='Tap again to clear all his words';return}S={e:S.e+1,w:{},x:{},voice:S.voice,vv:2,open:false,t:0};save();at=0;draw()}};draw();$('#px',o).focus()}
/* fit the scene to the window */
function size(){const w=innerWidth,h=innerHeight,z=Math.max(.5,Math.min(w/360,h/600,1.6));app.style.zoom=z;app.style.width=w/z+'px';app.style.height=h/z+'px'}
addEventListener('resize',size);size();start();
document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});
}
