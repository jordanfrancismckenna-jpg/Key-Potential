/* Songs: a tab player that follows your own recording (tab 4 of the guitar app).
 * Holds no music itself. Song files and recordings are added by you and stay in this browser (IndexedDB).
 * Song file: {type:'tk-song', v:1, id, title, by, bpm, sections, score, ready:{dur, marks}}. */
(function(){
'use strict';
const $=i=>document.getElementById(i),esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const DB=(()=>{const o=new Promise(res=>{try{const r=indexedDB.open('caged-songs',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch{res(null)}});
 const run=(m,f)=>o.then(d=>d&&new Promise(res=>{try{const t=d.transaction('kv',m),q=f(t.objectStore('kv'));t.oncomplete=()=>res(q.result===undefined?true:q.result);t.onerror=t.onabort=()=>res(null)}catch{res(null)}}));
 return{get:k=>run('readonly',s=>s.get(k)).then(v=>v===true?null:v),put:(k,v)=>run('readwrite',s=>s.put(v,k)),del:k=>run('readwrite',s=>s.delete(k)),songs:()=>run('readonly',s=>s.getAll(IDBKeyRange.bound('song:','song:\uffff'))).then(v=>Array.isArray(v)?v:[])}})();
// play time counts towards the Guitar ring when this runs inside The Key
function logTime(sec){if(sec<5||window.top===window.parent)return;const d=new Date(),p=n=>String(n).padStart(2,'0');
 try{window.top.postMessage({type:'tk-guitar-seconds',sec:Math.round(sec),date:`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`},location.origin)}catch{}}
const num=v=>typeof v==='number'&&isFinite(v);
function check(s){if(!s||s.type!=='tk-song'||s.v!==1||!/^[\w-]{1,80}$/.test(s.id)||typeof s.title!=='string'||!num(s.bpm)||!Array.isArray(s.score)||!s.score.length)throw 0;
 for(const b of s.score)if(!num(b[0])||!Array.isArray(b[1])||!Array.isArray(b[2])||!b[2].length||!b[2].every(e=>num(e[0])&&num(e[1])&&Array.isArray(e[4])&&e[4].every(n=>n[0]>=1&&n[0]<=6&&num(n[1]))))throw 0;
 return s}
let P0=null;
async function add(f){try{const s=check(JSON.parse(await f.text()));const ok=await DB.put('song:'+s.id,s);try{localStorage.setItem('caged:song:last',s.id)}catch{}navigator.storage?.persist?.().catch(()=>{});if(ok){location.reload()}else{$('empty').hidden=true;open(s,[s])}}
 catch{$('emsg').textContent=$('msg').textContent="That isn't a song file this player can read. It should end in .json."}}
for(const i of['add1','add2'])$(i).onchange=e=>{const f=e.target.files[0];if(f)add(f);e.target.value=''};
function open(s,all){$('player').hidden=false;$('title').textContent=s.title;$('by').textContent=s.by||'';$('hint').textContent=s.tapHint||'';$('selfs').hidden=!s.ready;
 if(all.length>1){const k=$('pick');k.hidden=false;k.innerHTML=all.map(x=>`<option value="${esc(x.id)}"${x.id===s.id?' selected':''}>${esc(x.title)}</option>`).join('');k.onchange=()=>{try{localStorage.setItem('caged:song:last',k.value)}catch{}location.reload()}}
 let sure=0;$('rm').onclick=async e=>{if(!sure){sure=1;e.target.textContent='Tap again to remove it';setTimeout(()=>{sure=0;e.target.textContent='Remove this song'},4000);return}P0.pause();await DB.del('audio:'+s.id);await DB.del('song:'+s.id);location.reload()};
 P0=run(s)}
window.SongPlayer={pause(){P0&&P0.pause()},state:()=>P0&&P0.state()};
DB.songs().then(all=>{if(!all.length){$('empty').hidden=false;return}let l='';try{l=localStorage.getItem('caged:song:last')}catch{}open(all.find(s=>s.id===l)||all[0],all)});

function run(SONG){
const D=SONG.score;
const O=[0,64,59,55,50,45,40],K=96,BPM=SONG.bpm,N=D.length,NM=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','B♭','B'];
const SEC=SONG.sections||[];
// flatten score: q in quarter notes
const bs=[0],EV=[],NT=[],CH=[];
D.forEach(([L,ch,ev],b)=>{const q0=bs[b];ch.forEach(([p,c])=>CH.push([q0+p/K,c]));
 for(const[p,d,l,lg,ns]of ev)EV.push({q:q0+p/K,d:d/K,l,lg,b,n:ns.map(([s,f,x,gs,gf])=>({s,f,w:typeof x=='number'?x:0,t:x==='t',g:x==='g'?[gs,gf]:null}))});bs.push(q0+L)});
const END=bs[N],live=[];
for(const e of EV)for(const n of e.n){const m=O[n.s]+n.f+n.w;
 if(n.t){const p=live.findLast(x=>x.m===m&&Math.abs(x.q+x.d-e.q)<.02);if(p){p.d=e.q+e.d-p.q;n.s=p.s;n.f=p.f;n.p=p;continue}n.t=false}
 const x={q:e.q,d:e.d,s:n.s,f:n.f,w:n.w,m,g:n.g,lg:0};n.p=x;live.push(x);NT.push(x)}
{const last={};for(const x of NT){const p=last[x.s];if(p&&p.q<x.q&&p.q+p.d>x.q)p.d=x.q-p.q;last[x.s]=x}}
// tab layout: x position per event
let X=30;EV.forEach((e,i)=>{if(i&&EV[i-1].b!==e.b)X+=20;e.x=X;X+=Math.max(21,31*Math.sqrt(e.d*4))});const XE=X;
const bx=bs.slice(0,N).map((q,b)=>EV.find(e=>e.b===b).x-18);
const at=(a,v,k)=>{let l=0,h=a.length-1;while(l<h){const m=(l+h+1)>>1;(k?a[m][k]:a[m])<=v?l=m:h=m-1}return l};
const xq=q=>{const i=at(EV,q,'q'),e=EV[i],n=EV[i+1];return e.x+((n?n.x:XE)-e.x)*Math.max(0,Math.min(1,(q-e.q)/((n?n.q:END)-e.q)))};
const qx=x=>{const i=at(EV,x,'x'),e=EV[i],n=EV[i+1];return e.q+((n?n.q:END)-e.q)*Math.max(0,Math.min(1,(x-e.x)/((n?n.x:XE)-e.x)))};
const barOf=q=>Math.min(N-1,at(bs,q+1e-4));
// ---- sync map: points {b: bar index, t: seconds}
let P=[],hist=[],key='',mode='syn',rate=1,pos=0,playing=false,loopOn=false,tapB=-1;
const au=$('au'),sv=(k,v)=>{try{localStorage.setItem(k,v)}catch{}},gv=k=>{try{return localStorage.getItem(k)}catch{return null}};
const spb=()=>{if(P.length<3)return 60/BPM;const a=P[Math.max(0,P.length-9)],z=P[P.length-1];return(z.t-a.t)/(bs[z.b]-bs[a.b])};
const spb0=()=>{if(P.length<3)return 60/BPM;const a=P[0],z=P[Math.min(8,P.length-1)];return(z.t-a.t)/(bs[z.b]-bs[a.b])};
function q2t(q){if(!P.length)return q*60/BPM;const a=P[0],z=P[P.length-1];if(q<=bs[a.b])return a.t-(bs[a.b]-q)*spb0();if(q>=bs[z.b])return z.t+(q-bs[z.b])*spb();
 let i=0;while(bs[P[i+1].b]<q)i++;const u=P[i],v=P[i+1];return u.t+(v.t-u.t)*(q-bs[u.b])/(bs[v.b]-bs[u.b])}
function t2q(t){if(!P.length)return t*BPM/60;const a=P[0],z=P[P.length-1];if(t<=a.t)return bs[a.b]-(a.t-t)/spb0();if(t>=z.t)return bs[z.b]+(t-z.t)/spb();
 let i=0;while(P[i+1].t<t)i++;const u=P[i],v=P[i+1];return bs[u.b]+(bs[v.b]-bs[u.b])*(t-u.t)/(v.t-u.t)}
function save(){if(key)sv('caged:song:'+SONG.id+':'+key,JSON.stringify(P));$('cnt').textContent=P.length+(P.length===1?' bar':' bars')+' marked';$('undo').disabled=!hist.length;$('code').value=JSON.stringify(P.map(p=>[p.b+1,+p.t.toFixed(3)]))}
const keep=()=>{hist.push(JSON.stringify(P));if(hist.length>300)hist.shift()};
function pin(b,t){keep();P=P.filter(p=>p.b<b?p.t<t-.1:p.b>b&&p.t>t+.1);P.push({b,t});P.sort((x,y)=>x.b-y.b);save()}
// ---- smooth audio clock
let cT=0,cP=0;const aT=()=>{const t=au.currentTime,n=performance.now();if(t!==cT||au.paused){cT=t;cP=n;return t}return t+Math.min(.3,(n-cP)/1000)*au.playbackRate};
// ---- plucked-string synth
let ac,gain,buf={},act=[],t0=0,q0=0,ni=0;
function pluck(m){if(buf[m])return buf[m];const sr=ac.sampleRate,n=Math.floor(sr*3),b=ac.createBuffer(1,n,sr),o=b.getChannelData(0),f=440*2**((m-69)/12),per=sr/f-.5,L=Math.floor(per),fr=per-L,r=new Float32Array(L+1);
 let lp=0;for(let i=0;i<=L;i++){lp+=.55*(Math.random()*2-1-lp);r[i]=lp}let k=0,pv=0;const damp=.5**(1/(f*1.1))*1;
 const d=new Float32Array(n);for(let i=0;i<n;i++){const a=i<=L?r[i]:0,c=i>L?d[i-L]:0,c1=i>L+1?d[i-L-1]:0;const v=c*(1-fr)+c1*fr;d[i]=a+damp*(.5*v+.5*pv);pv=v}
 let mx=0;for(const v of d)mx=Math.max(mx,Math.abs(v));for(let i=0;i<n;i++)o[i]=d[i]/mx*Math.min(1,(n-i)/2000);return buf[m]=b}
function fire(x,w){const base=x.m-x.w,s=ac.createBufferSource(),g=ac.createGain(),d=Math.max(.06,x.d*60/BPM/rate);s.buffer=pluck(base);
 if(x.w){s.playbackRate.setValueAtTime(1,w);s.playbackRate.linearRampToValueAtTime(2**(x.w/12),w+Math.min(.14,d*.5))}
 g.gain.setValueAtTime(.34,w);g.gain.setValueAtTime(.34,w+d*.95);g.gain.linearRampToValueAtTime(.0001,w+d+.05);s.connect(g).connect(gain);s.start(w);s.stop(w+d+.06);act.push(s);s.onended=()=>act=act.filter(a=>a!==s)}
const hush=()=>{act.forEach(s=>{try{s.stop()}catch{}});act=[]};
function arm(){hush();t0=ac.currentTime+.08;q0=pos;ni=NT.findIndex(n=>n.q>=pos-1e-4);if(ni<0)ni=NT.length}
const synQ=()=>q0+Math.max(0,ac.currentTime-t0)*rate*BPM/60;
const lo=()=>bs[Math.min(+$('la').value,+$('lb').value)-1],hi=()=>bs[Math.max(+$('la').value,+$('lb').value)];
setInterval(()=>{if(!playing||mode!=='syn')return;const lim=synQ()+.2*rate*BPM/60,e=loopOn?hi():1e9;while(ni<NT.length&&NT[ni].q<lim&&NT[ni].q<e-1e-4){const x=NT[ni++];fire(x,Math.max(ac.currentTime,t0+(x.q-q0)*60/BPM/rate))}},30);
// ---- transport
let wl,pt=0;function setPlay(p){if(p&&!playing)pt=Date.now();if(!p&&playing&&pt){logTime((Date.now()-pt)/1000);pt=0}playing=p;$('play').textContent=p?'Pause':'Play';try{if(p)navigator.wakeLock?.request('screen').then(w=>{wl=w;if(!playing)w.release()},()=>{});else wl?.release()}catch{}}
async function play(){if(pos>=END-.05)seek(0);if(loopOn&&(pos<lo()-.01||pos>=hi()-.01))seek(lo());
 if(mode==='syn'){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();gain=ac.createDynamicsCompressor();gain.connect(ac.destination)}await ac.resume();arm();setPlay(true)}
 else try{au.playbackRate=rate;await au.play();setPlay(true)}catch{say("That recording wouldn't play. Try an MP3 version.")}}
function pause(){if(playing)pos=cur();setPlay(false);hush();au.pause()}
const cur=()=>!playing?pos:mode==='syn'?synQ():t2q(aT());
function seek(q){pos=Math.max(0,Math.min(END-.01,q));if(mode==='rec'&&au.src){au.currentTime=Math.max(0,q2t(pos));cT=-1;}else if(playing)arm()}
const say=t=>$('msg').textContent=t;
function setMode(m){if(m==='rec'&&!au.src){say('Choose your recording first, then it will play here.');$('sync').scrollIntoView({block:'start'});$('file').focus({preventScroll:true});return}
 const p=cur();pause();if(m==='syn')endTap();mode=m;$('mSyn').setAttribute('aria-pressed',m==='syn');$('mRec').setAttribute('aria-pressed',m==='rec');seek(p)}
au.onended=()=>{pos=cur();setPlay(false);endTap()};au.onpause=()=>{if(playing&&mode==='rec'&&!au.ended){pos=t2q(au.currentTime);setPlay(false)}};
$('play').onclick=()=>playing?pause():play();
addEventListener('pagehide',()=>{if(playing)pause()});
const step=d=>{const q=cur(),b=barOf(q);seek(bs[Math.max(0,Math.min(N-1,d<0&&q-bs[b]>.6?b:b+d))])};
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('mSyn').onclick=()=>setMode('syn');$('mRec').onclick=()=>setMode('rec');
function setRate(v){const q=cur();rate=v/100;$('rate').value=v;$('rv').textContent=v+'%';au.playbackRate=rate;if(playing&&mode==='syn'){pos=q;arm()}}
au.preservesPitch=au.webkitPreservesPitch=true;$('rate').oninput=e=>setRate(+e.target.value);
$('sec').innerHTML='<option value="">Jump to a section</option>'+SEC.map((s,i)=>`<option value="${i}">${esc(s[0])}, bars ${+s[1]} to ${+s[2]}</option>`).join('');
$('sec').onchange=e=>{if(e.target.value==='')return;const s=SEC[+e.target.value];$('la').value=s[1];$('lb').value=s[2];seek(bs[s[1]-1]);mapD=1};
const setLoop=v=>{loopOn=v;$('loop').setAttribute('aria-pressed',v);mapD=1;if(v){endTap();const q=cur();if(q<lo()||q>=hi())seek(lo())}else if(playing&&mode==='syn'){pos=cur();arm()}};
$('loop').onclick=()=>setLoop(!loopOn);for(const i of['la','lb'])$(i).onchange=e=>{e.target.value=Math.max(1,Math.min(N,Math.round(+e.target.value)||1));mapD=1;if(loopOn)setLoop(true)};
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY/.test(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();if(tapB>=0)doTap();else $('play').click()}if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1);if(e.key==='l')setLoop(!loopOn)});
// ---- recording + sync
// ready-made bar times that came with the song file
const READY=SONG.ready?SONG.ready.marks:[],RD=SONG.ready?SONG.ready.dur:-9,fits=()=>Math.abs(au.duration-RD)<2;
const ready=()=>{keep();P=READY.map(([b,t])=>({b:b-1,t}));save();say('Synced. Every bar is already lined up with this recording, so just press Play.')};
au.onloadedmetadata=()=>{$('rdy').hidden=!fits();if(fits()&&!P.length){const b=pos;ready();hist=[];save();seek(b)}};
let url;function load(f,store){pause();endTap();if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);au.src=url;au.load();key=f.name+'_'+f.size;P=[];hist=[];try{const s=JSON.parse(gv('caged:song:'+SONG.id+':'+key)||'[]');if(Array.isArray(s))P=s}catch{}save();$('tools').hidden=false;
 say(`${f.name} is loaded. `+(P.length?'Your bar marks are back too.':'The tab is following at a rough 58 bpm until you sync it.'));if(store)DB.put('audio:'+SONG.id,{b:f,n:f.name});setMode('rec')}
$('file').onchange=e=>{const f=e.target.files[0];if(f)load(f,true);e.target.value=''};
au.onerror=()=>{if(au.src)say("This browser can't read that file. An MP3 or WAV version should work. Streaming downloads from Spotify or Apple Music are locked and won't.")};
DB.get('audio:'+SONG.id).then(v=>{if(v&&!au.src&&!playing)load(new File([v.b],v.n,{type:v.b.type}),false)});
const lab=()=>{$('tap').textContent=`Tap bar ${tapB+1}`+(D[tapB][0]<4?` (${D[tapB][0]} beats)`:'')};
function endTap(){if(tapB<0)return;tapB=-1;document.body.classList.remove('syncing');$('tap').hidden=$('skip').hidden=true;$('st').textContent='Start syncing';say(P.length?`${P.length} bars marked. Play it back, and fix any bar that drifts.`:'No bars marked yet.')}
$('st').onclick=async()=>{if(tapB>=0){pause();endTap();return}if(mode!=='rec')setMode('rec');pause();if(loopOn)setLoop(false);setRate(100);
 const T0=(SONG.tapFrom||1)-1;tapB=P.length?Math.max(T0,barOf(pos)+1):T0;if(tapB>=N)tapB=T0;const s=P.length?Math.max(0,bs[tapB]-8):0;seek(s);if(!P.length)au.currentTime=0;$('tap').hidden=$('skip').hidden=false;$('st').textContent='Stop syncing';lab();say('Listen, then tap on beat 1 of the bar named on the button.');document.body.classList.add('syncing');$('tap').scrollIntoView({block:'end'});await play()};
const doTap=()=>{if(tapB<0)return;if(!playing){play();return}pin(tapB,aT());tapB++;if(tapB>=N)endTap();else lab()};
$('tap').addEventListener('pointerdown',e=>{e.preventDefault();doTap()});$('tap').addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();doTap()}});
$('skip').onclick=()=>{if(++tapB>=N)endTap();else lab()};
const redo=f=>{const q=cur();f();save();if(!playing&&mode==='rec')pos=t2q(au.currentTime)};
$('undo').onclick=()=>redo(()=>{if(hist.length){P=JSON.parse(hist.pop());if(tapB>=0){tapB=P.length?P[P.length-1].b+1:(SONG.tapFrom||1)-1;lab()}}});
$('pin').onclick=()=>redo(()=>{const t=aT(),q=t2q(t),b=barOf(q),n=b+1<N&&bs[b+1]-q<q-bs[b]?b+1:b;pin(n,t);say(`Bar ${n+1} now starts here.`)});
const shift=d=>redo(()=>{keep();if(!P.length)P=[{b:0,t:0}];P=P.map(p=>({b:p.b,t:p.t+d}));say(d<0?'Tab moved 0.05 s earlier.':'Tab moved 0.05 s later.')});
$('em').onclick=()=>shift(-.05);$('lt').onclick=()=>shift(.05);$('rdy').onclick=()=>redo(()=>{endTap();ready()});$('clr').onclick=()=>redo(()=>{keep();P=[];say('Marks cleared. Undo brings them back.')});
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('code').value);say('Sync code copied.')}catch{$('code').select();say('Select the text and copy it by hand.')}};
$('rest').onclick=()=>{try{const a=JSON.parse($('code').value).map(([b,t])=>({b:b-1,t:+t}));if(!a.every((p,i)=>Number.isInteger(p.b)&&p.b>=0&&p.b<N&&isFinite(p.t)&&(!i||p.b>a[i-1].b&&p.t>a[i-1].t)))throw 0;redo(()=>{keep();P=a});say(`Restored ${a.length} bars.`)}catch{say("That text isn't a valid sync code.")}};
// ---- drawing
const cv={};for(const i of['neck','tab','map']){const c=$(i),o=cv[i]={c,g:c.getContext('2d'),w:0,h:0};const ro=new ResizeObserver(()=>{const r=c.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1);o.w=r.width;o.h=r.height;c.width=r.width*d;c.height=r.height*d;o.g.setTransform(d,0,0,d,0,0);mapD=1});ro.observe(c)}
let mapD=1,vf=0,tf=0,lastQ=-1;const F='-apple-system,system-ui,sans-serif',SC={p:[4,7,9,11,2],b:[4,7,9,10,11,2],m:[4,6,7,9,11,0,2],d:[4,6,7,9,11,1,2]};
const txt=(g,s,x,y,f,c,a='center')=>{g.font=f;g.fillStyle=c;g.textAlign=a;g.textBaseline='middle';g.fillText(s,x,y)};
const dot=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
function neck(q){const{g,w,h}=cv.neck;if(!w)return;const n=Math.max(7,Math.min(22,Math.floor((w-34)/44))),fw=(w-34)/n;
 let a=99,z=0;for(let i=at(EV,q,'q');i<EV.length&&EV[i].q<q+2;i++)for(const m of EV[i].n)if(m.f){a=Math.min(a,m.f);z=Math.max(z,m.f)}
 if(a<99){const c=z-a>=n?0:1;if(c&&(a<tf+1||z>tf+n))tf=Math.round((a+z-n)/2);else if(!c){const e=EV[at(EV,q,'q')].n.find(m=>m.f);if(e&&(e.f<tf+1||e.f>tf+n))tf=e.f-Math.round(n/2)}tf=Math.max(0,Math.min(24-n,tf))}
 vf+=(tf-vf)*.16;if(Math.abs(tf-vf)<.01)vf=tf;
 const T=12,B=h-30,sy=s=>T+12+(s-1)*(B-T-24)/5,fx=f=>34+(f-vf)*fw,nx=f=>f?fx(f-.5):17;
 g.fillStyle='#1e293b';g.fillRect(0,0,w,h);g.fillStyle='#d9a154';g.fillRect(34,T,w-34,B-T);g.fillStyle='#e9bb74';g.fillRect(34,T,w-34,5);g.fillStyle='#b27f39';g.fillRect(34,B-5,w-34,5);
 g.save();g.beginPath();g.rect(34,0,w-34,h);g.clip();
 for(let f=0;f<=24;f++){const x=fx(f);if(x<20||x>w+fw)continue;g.fillStyle=f?'#7d6f5c':'#f8fafc';g.fillRect(x-(f?1.5:4),T,f?3:7,B-T);if(f){const m=[3,5,7,9,15,17,19,21].includes(f);if(m)dot(g,x-fw/2,(T+B)/2,5,'#2b1d0c');if(f%12===0){dot(g,x-fw/2,sy(2)+(sy(3)-sy(2))/2,5,'#2b1d0c');dot(g,x-fw/2,sy(4)+(sy(5)-sy(4))/2,5,'#2b1d0c')}txt(g,f,x-fw/2,h-14,(m||f%12===0?'700':'500')+' 14px '+F,m||f%12===0?'#f8fafc':'#94a3b8')}}
 g.restore();for(let s=1;s<=6;s++){g.fillStyle='#4a4238';g.fillRect(0,sy(s)+1,w,1.2);g.fillStyle='#f3eee4';g.fillRect(0,sy(s)-s*.22,w,.9+s*.3)}
 const inV=f=>!f||fx(f-.5)>36&&fx(f-.5)<w+4,sc=SC[$('scale').value];
 if(sc)for(let s=1;s<=6;s++)for(let f=0;f<=24;f++)if(inV(f)&&sc.includes((O[s]+f)%12)){const r=(O[s]+f)%12===4;dot(g,nx(f),sy(s),8,r?'#8c1f1f':'#5b3a14');txt(g,NM[(O[s]+f)%12],nx(f),sy(s)+.5,'600 10px '+F,'#fff')}
 for(let i=at(EV,q,'q')+1,k=0;i<EV.length&&EV[i].q<q+1&&k<3;i++)if(EV[i].n.some(m=>!m.t)){k++;for(const m of EV[i].n)if(!m.t&&inV(m.f)){g.strokeStyle=`rgba(44,122,82,${1.05-k*.28})`;g.lineWidth=2.5;g.beginPath();g.arc(nx(m.f),sy(m.s),10,0,7);g.stroke()}}
 const bn=barOf(q);for(const x of NT){if(x.q>q+.01)break;if(x.q+x.d<=q||!inV(x.f))continue;const X=nx(x.f),Y=sy(x.s);dot(g,X,Y,13,'#fff');dot(g,X,Y,11.5,'#2c7a52');txt(g,NM[x.m%12],X,Y+.5,'700 12px '+F,'#fff');if(x.w)txt(g,'↑',X+17,Y-7,'700 18px '+F,'#2c7a52')}}
function tab(q){const{g,w,h}=cv.tab;if(!w)return;const cx=Math.min(w*.32,260),ox=cx-xq(q),T=52,sp=19,sy=s=>T+(s-1)*sp,Z=sy(6);g.fillStyle='#1e293b';g.fillRect(0,0,w,h);
 if(loopOn){const a=xq(lo())-9+ox,b=(hi()>=END?XE:bx[bs.indexOf(hi())])+ox;g.fillStyle='#3b4a61';g.fillRect(a,T-12,b-a,Z-T+24)}
 g.fillStyle='#64748b';for(let s=1;s<=6;s++)g.fillRect(Math.max(0,bx[0]+ox),sy(s),Math.min(w,XE+ox)-Math.max(0,bx[0]+ox),1);
 for(let b=0;b<N;b++){const x=bx[b]+ox;if(x<-60||x>w+20)continue;g.fillStyle='#f8fafc';g.fillRect(x,T,2,Z-T);txt(g,b+1,x+3,T-40,'600 13px '+F,mode==='rec'&&P.some(p=>p.b===b)?'#7fd3a6':'#cbd5e1','left')}
 for(const[cq,c]of CH){const x=xq(cq)+ox;if(x>-40&&x<w+40)txt(g,c,x-6,T-20,'700 16px '+F,'#f2bd62','left')}
 const c0=at(EV,q,'q'),i0=Math.max(0,at(EV,-ox-40,'x')),yb=Z+36;
 for(let i=i0;i<EV.length&&EV[i].x+ox<w+30;i++){const e=EV[i],x=e.x+ox,on=i===c0&&e.n.length;if(on){g.fillStyle='#2c7a52';g.fillRect(x-11,T-10,22,Z-T+20)}
  for(const m of e.n){const y=sy(m.s),s=m.t?`(${m.f})`:m.f,fo=(m.t?'600 12px ':'700 16px ')+F;g.font=fo;const tw=g.measureText(s).width;g.fillStyle=on?'#2c7a52':'#1e293b';g.fillRect(x-tw/2-1.5,y-8,tw+3,16);txt(g,s,x,y+1,fo,m.t?'#94a3b8':'#fff');
   if(m.w&&!m.t){g.strokeStyle='#f2bd62';g.lineWidth=1.6;g.beginPath();g.moveTo(x+9,y-2);g.quadraticCurveTo(x+14,y-3,x+14,y-13);g.moveTo(x+11,y-10);g.lineTo(x+14,y-14);g.lineTo(x+17,y-10);g.stroke();if(m.w===1)txt(g,'½',x+21,y-11,'700 12px '+F,'#f2bd62')}}
  const nx=EV[i+1];if(e.lg&&nx&&e.n[0]&&nx.n[0]){const y=sy(Math.min(e.n[0].s,nx.n[0].s))-9;g.strokeStyle='#cbd5e1';g.lineWidth=1.3;g.beginPath();g.moveTo(x+2,y);g.quadraticCurveTo((x+nx.x+ox)/2,y-7,nx.x+ox-2,y);g.stroke()}
  if(e.n.length){g.fillStyle='#cbd5e1';if(e.d<3.9)g.fillRect(x-.7,Z+12+(e.d>=2?12:0),1.4,24-(e.d>=2?12:0));const pv=EV[i-1],bt=v=>Math.floor(v.q+1e-4),J=(u,v)=>u&&v&&u.b===v.b&&bt(u)===bt(v)&&u.n.length&&v.n.length&&u.l&&v.l;
   for(let k=1;k<=e.l;k++){const y=yb-(k-1)*4.5;if(J(e,nx)&&nx.l>=k)g.fillRect(x,y-1,nx.x-e.x,2.6);else if(!(J(pv,e)&&pv.l>=k))g.fillRect(J(pv,e)?x-7:x,y-1,7,2.6)}}
  else if(x>0)txt(g,'–',x,Z+24,'700 16px '+F,'#94a3b8')}
 g.fillStyle='#f2bd62';g.fillRect(cx-1,T-12,2,Z-T+24)}
const mi=document.createElement('canvas');const mg=mi.getContext('2d');
function map(q){const{c,g,w,h}=cv.map;if(!w)return;if(mapD){mapD=0;mi.width=c.width;mi.height=c.height;const d=c.width/w;mg.setTransform(d,0,0,d,0,0);mg.fillStyle='#0f172a';mg.fillRect(0,0,w,h);const u=w-32;
  if(loopOn){mg.fillStyle='#475569';mg.fillRect(16+lo()/END*u,0,(hi()-lo())/END*u,h)}
  D.forEach((b,i)=>{const k=b[2].filter(e=>e[4].length).length,s=SEC.findIndex(s=>i+1<=s[2]);mg.fillStyle=s%2?'#f2bd62':'#cbd5e1';const H=4+Math.min(1,k/48)*(h-12);mg.fillRect(16+bs[i]/END*u,h-4-H,Math.max(1,b[0]/END*u-1),H)})}
 g.drawImage(mi,0,0,w,h);g.fillStyle='#fff';g.fillRect(15+q/END*(w-32),0,3,h)}
const fm=s=>{s=Math.max(0,s);return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')};
const set=(i,t)=>{if($(i).textContent!==t)$(i).textContent=t};
function frame(){let q=cur();if(playing&&drag<0){if(loopOn&&q>=hi()-.005){seek(lo());q=pos}else if(q>=END){pause();q=pos=END-.01}}
 q=Math.max(0,Math.min(END-.01,q));const b=barOf(q);set('bar',`Bar ${b+1} of ${N}`);set('chord',CH[0][0]<=q?CH[at(CH.map(c=>c[0]),q)][1]:'');set('time',fm(mode==='rec'?q2t(q):q*60/BPM));
 neck(q);tab(q);map(q);requestAnimationFrame(frame)}
// ---- drag the tab, tap the map
let drag=-1,dx0=0,dm=false,was=false;const T=$('tab');
T.onpointerdown=e=>{drag=xq(Math.max(0,cur()));dx0=e.clientX;dm=false;was=playing};
T.onpointermove=e=>{if(drag<0)return;const d=e.clientX-dx0;if(!dm&&Math.abs(d)>6){dm=true;T.setPointerCapture(e.pointerId);if(was)pause()}if(dm)pos=Math.max(0,Math.min(END-.01,qx(drag-d)))};
T.onpointerup=e=>{if(drag<0)return;if(!dm)seek(qx(xq(cur())+e.offsetX-Math.min(cv.tab.w*.32,260)+9));else{seek(pos);if(was)play()}drag=-1};T.onpointercancel=()=>{if(dm){seek(pos);if(was)play()}drag=-1};
const M=$('map'),mv=e=>seek(Math.max(0,Math.min(1,(e.offsetX-16)/(cv.map.w-32)))*END);M.onpointerdown=e=>{M.setPointerCapture(e.pointerId);mv(e)};M.onpointermove=e=>{if(M.hasPointerCapture(e.pointerId))mv(e)};
$('la').value=SONG.loop?SONG.loop[0]:1;$('lb').value=SONG.loop?SONG.loop[1]:Math.min(4,N);$('la').max=$('lb').max=N;seek(bs[(SONG.open||1)-1]);
requestAnimationFrame(frame);
return{pause(){pause();endTap()},state:()=>({pos:cur(),playing,mode,marks:P.length})};
}
})();
