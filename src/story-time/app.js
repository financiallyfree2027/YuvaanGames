{
'use strict';
const $=(s,r=document)=>r.querySelector(s),app=$('#app'),esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const I={prev:'<path d="M22 6L10 16l12 10z" fill="currentColor"/>',next:'<path d="M10 6l12 10-12 10z" fill="currentColor"/>',play:'<path d="M9 5l17 11L9 27z" fill="currentColor"/>',pause:'<path d="M8 6h6v20H8zM18 6h6v20h-6z" fill="currentColor"/>',again:'<path d="M25 16a9 9 0 1 1-3-6.700M23 4v7h-7" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',home:'<path d="M4 16L16 5l12 11M8 14v12h16V14" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',mic:'<rect x="11" y="3" width="10" height="16" rx="5" fill="currentColor"/><path d="M7 15c0 12 18 12 18 0M16 24v5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',ear:'<path d="M4 12h6l8-7v22l-8-7H4z" fill="currentColor"/><path d="M22 11c3 3 3 7 0 10M25.500 7.500c5 5 5 12 0 17" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/>'};
const ic=n=>`<svg viewBox="0 0 32 32" aria-hidden="true">${I[n]}</svg>`;
let ac=null,node=null,turn=0,run=0,buf=null,loading=null;
function audio(){if(!ac){const K=window.AudioContext||window.webkitAudioContext;if(!K)return null;sess('playback');ac=new K()}if(ac.state!=='running')ac.resume().catch(()=>{});return ac}
/*REC*/
function load(){if(!loading){const s=atob(document.getElementById('snd').textContent.trim()),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);loading=new Promise((y,n)=>{const p=audio().decodeAudioData(u.buffer,y,n);if(p&&p.catch)p.catch(n)}).then(b=>buf=b).catch(()=>null)}return loading}
function hush(){turn++;if(node){try{node.stop()}catch(e){}node=null}}
/* play one clip; tick(seconds) runs the word light */
async function say(id,tick){hush();const me=turn;audio();await load();if(me!==turn||!buf)return false;if(ac.state!=='running')await Promise.race([ac.resume().catch(()=>{}),new Promise(r=>setTimeout(r,600))]);if(me!==turn)return false;
 const c=CUES[id];await new Promise(r=>{const n=ac.createBufferSource();n.buffer=buf;n.connect(ac.destination);const t0=ac.currentTime;node={stop(){try{n.stop()}catch(e){}r()}};n.onended=r;n.start(0,c[0],c[1]);setTimeout(r,c[1]*1000+900);
  const f=()=>{if(me!==turn)return;tick&&tick(ac.currentTime-t0);requestAnimationFrame(f)};f()});return me===turn}
const wait=(ms)=>{const me=turn;return new Promise(r=>setTimeout(()=>r(me===turn),ms))};
/* ---------- shelf ---------- */
const KEY='story-shelf-1';let done={};try{done=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
const STAR='<svg class="ok" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#F2B63D" stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/></svg>';
function shelf(){run++;hush();if(recNow)recNow.stop();app.innerHTML=`<div class="shelf">${location.pathname.includes('/story-time/')?`<a class="rb games" href="../" aria-label="All games">${ic('home')}</a>`:''}<div><h1>Story time</h1><div class="cards">${ST.map((s,i)=>`<button class="card" data-i="${i}"><svg viewBox="-100 -90 200 170" aria-hidden="true"><rect x="-100" y="-90" width="200" height="170" fill="${COVERBG[s.id]}"/>${COVER[s.id]()}</svg><span>${esc(s.title)}</span>${done[s.id]?STAR:''}</button>`).join('')}</div></div></div>`;
 app.querySelectorAll('.card').forEach(b=>b.onclick=()=>{audio();open(+b.dataset.i)})}
/* ---------- story ---------- */
let S=null,at=0,auto=true,mine={},steps=[];
function open(i,from=0){run++;S=ST[i];mine={};auto=true;at=0;steps=S.lines.map((t,k)=>({id:S.id+'_'+k,t,sc:k}));steps.push({id:S.id+'_l',t:S.learn,sc:S.lines.length,pre:'u_learn',tag:'What does the story tell us?'},{id:S.id+'_m',t:S.mine,sc:S.lines.length+1,pre:'u_say',tag:'Now say it with me.',me:1});
 app.innerHTML=`<div class="story"><div class="side"><div class="head"><button class="rb homeb" aria-label="All stories">${ic('home')}</button><h2>${esc(S.title)}</h2></div><div class="lines">${steps.map((q,k)=>`${q.tag?`<div class="tag">${q.tag}</div>`:''}<button class="ln${k>=S.lines.length?' lesson':''}" data-k="${k}"><span class="tx">${q.t.split(' ').map(w=>`<span class="w">${esc(w)}</span>`).join(' ')}</span></button>`).join('')}</div></div><div class="stage"><svg id="sv" viewBox="0 0 580 505" aria-hidden="true"></svg></div><div class="ctl"><div class="row"><button class="rb" id="bp" aria-label="Line before">${ic('prev')}</button><button class="rb" id="ba" aria-label="Hear this line again">${ic('again')}</button><button class="rb big" id="bg"></button><button class="rb" id="bn" aria-label="Next line">${ic('next')}</button></div><div class="row" id="me"></div></div></div>`;
 app.querySelectorAll('.ln').forEach(b=>b.onclick=()=>go(+b.dataset.k));
 $('.homeb').onclick=shelf;$('#bp').onclick=()=>{go(at-1)};$('#bn').onclick=()=>at<steps.length-1?go(at+1):end();$('#ba').onclick=()=>go(at);$('#bg').onclick=()=>{auto=!auto;if(auto)go(at===steps.length-1?0:at);else{hush();still();face()}};go(from)}
const cur=()=>app.querySelector('.ln.cur'),note=t=>{const m=$('#msg');if(m)m.textContent=t||''};
const still=()=>app.querySelectorAll('.ln .on').forEach(e=>e.classList.remove('on'));
function face(){const b=$('#bg');if(!b)return;b.innerHTML=ic(auto?'pause':'play');b.setAttribute('aria-label',auto?'Stop':'Play the story')}
const draw=s=>{$('#sv').innerHTML='<g transform="translate(-110 -40)">'+Art.DEFS+SC[S.id][s.sc]()+'</g>'};
/* mark the line that is being told and keep it in view */
const words=(q,k=steps.indexOf(q))=>{app.querySelectorAll('.ln').forEach((b,i)=>{b.classList.toggle('cur',i===k);b.classList.toggle('past',i<k);b.classList.toggle('rec',!!mine[i]);if(i===k)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});const b=cur(),L=$('.lines');if(!b)return;const top=b.offsetTop-(L.clientHeight-b.offsetHeight)/2;L.scrollTo({top:Math.max(0,top),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
function light(id){const el=[...cur().querySelectorAll('.w')],T=CUES[id][2];return t=>{let k=-1;for(let i=0;i<T.length;i++)if(t>=T[i])k=i;el.forEach((e,i)=>{e.classList.toggle('on',i===k);e.classList.toggle('r',i<=k)})}}
async function go(i){if(i<0)i=0;if(!$('#bg')){const m=mine;open(ST.indexOf(S),i);mine=m;words(steps[i]);side();return}run++;if(recNow)recNow.stop();hush();at=i;const s=steps[i],r=run;
 still();$('#bp').disabled=i===0;face();draw(s);words(s);side();
 if(s.pre){if(!await say(s.pre)||r!==run)return;if(!await wait(250)||r!==run)return}
 if(!await say(s.id,light(s.id))||r!==run)return;still();
 if(s.me){auto=false;face();const m=$('.mic');if(m)m.classList.add('glow');else $('#bn').classList.add('glow');return}
 if(auto&&await wait(950)&&r===run&&auto)go(i+1)}
/* his turn: say the line, hear himself */
/* when the buttons below take more room, keep the line he is on in view */
new ResizeObserver(()=>{const L=$('.lines'),b=L&&cur();if(!b)return;const lo=b.offsetTop+b.offsetHeight+6-L.clientHeight;if(L.scrollTop<lo)L.scrollTop=lo}).observe(app);
let fitLine=()=>setTimeout(()=>{const L=$('.lines'),b=L&&cur();if(b)L.scrollTo({top:Math.max(0,b.offsetTop-(L.clientHeight-b.offsetHeight)/2)})},450);
function side(lit){const m=$('#me');if(!m)return;fitLine();$('#bn').classList.remove('glow');m.innerHTML='<span id="msg" aria-live="polite"></span>'+(canRec?`<button class="pill mic">${ic('mic')}<span>My turn</span></button>`:'')+(mine[at]?`<button class="pill" id="hy">${ic('ear')}<span>Hear me</span></button>`:'')+(steps[at].me?`<button class="pill next" id="nx"><span>Finish</span>${ic('next')}</button>`:'');
 if(!canRec&&steps[at].me)$('#msg').textContent='Your turn! Say it out loud.';const b=$('.mic');if(b)b.onclick=()=>recNow?recNow.stop():take(b);const h=$('#hy');if(h)h.onclick=()=>hear();const n=$('#nx');if(n)n.onclick=end}
async function hear(){auto=false;face();const r=run,h=$('#hy');if(h)h.classList.add('lit');const b=mine[at],n=cur().querySelectorAll('.w'),t0=performance.now();draw(steps[at]);
 const iv=setInterval(()=>{const k=Math.min(n.length-1,Math.floor((performance.now()-t0)/(b.duration*1000)*n.length));n.forEach((e,i)=>e.classList.toggle('on',i===k))},60);const ok=await playBuf(b);clearInterval(iv);if(r===run){still();const q=$('#hy');if(q)q.classList.remove('lit')}return ok&&r===run}
async function take(b){hush();auto=false;face();still();const r=run,i=at;b.classList.remove('glow');b.classList.add('on');b.lastChild.textContent='Tap Allow...';let x=null,no=false;
 let mt=null;try{x=await record(12000,v=>{b.style.setProperty('--lv',Math.round(v*16)+'px');mt&&mt.level(v)},()=>{b.lastChild.textContent='Stop';const q=$('#hy');if(q)q.hidden=true;const z=$('#nx');if(z)z.hidden=true;mt=meter();$('#msg').replaceChildren(mt)})}catch(e){no=true}
 if(r!==run)return;if(!x){side();note(no?'The microphone is off. Ask Papa to allow it.':'I did not hear you. Say it again.');if(!no)say('u_retap');return}
 mine[i]=x;words(steps[i]);side();note('This is you!');if(!await hear())return;note('');const g=steps[i].me?$('#nx'):$('#bn');if(g)g.classList.add('glow')}
async function end(){run++;hush();if(recNow)recNow.stop();const r=run;done[S.id]=1;try{localStorage.setItem(KEY,JSON.stringify(done))}catch(e){}const i=ST.indexOf(S),n=ST[(i+1)%ST.length],has=Object.keys(mine).length;
 $('#sv').innerHTML='<g transform="translate(-110 -40)">'+Art.DEFS+SC[S.id][S.lines.length+1]()+conf()+'</g>';
 $('.ctl').innerHTML=`<div class="row" style="flex-wrap:wrap">${has?`<button class="pill" id="ms">${ic('ear')}<span>My story</span></button>`:''}<button class="pill" id="ag">${ic('again')}<span>Again</span></button><button class="pill next glow" id="ns"><span>Next story</span>${ic('next')}</button></div>`;
 $('#ag').onclick=()=>{const m=mine;open(i);mine=m;words(steps[0]);side()};$('#ns').onclick=()=>open(ST.indexOf(n));if(has)$('#ms').onclick=mystory;if(r===run)say('u_next')}
/* the whole story again: his voice where he spoke, the story voice where he did not */
async function mystory(){run++;hush();const r=run,m=mine;$('#ms').classList.add('lit');for(let i=0;i<steps.length;i++){const s=steps[i];draw(s);words(s);let ok;if(m[i]){const n=cur().querySelectorAll('.w'),t0=performance.now(),iv=setInterval(()=>{const k=Math.min(n.length-1,Math.floor((performance.now()-t0)/(m[i].duration*1000)*n.length));n.forEach((e,q)=>{e.classList.toggle('on',q===k);e.classList.toggle('r',q<=k)})},60);ok=await playBuf(m[i]);clearInterval(iv)}else ok=await say(s.id,light(s.id));if(!ok||r!==run)return;still();if(!await wait(450)||r!==run)return}const b=$('#ms');if(b)b.classList.remove('lit')}
addEventListener('keydown',e=>{if(!$('.story')||!$('#bg'))return;if(e.key==='ArrowLeft')$('#bp').click();else if(e.key==='ArrowRight')$('#bn').click()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('#bg')){auto=false;hush();still();face()}});
shelf();
}
