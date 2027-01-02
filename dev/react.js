import * as THREE from '../js/vendor/three.module.min.js';
import {Character,loadModel,shared} from '../js/figure.js';
import {kitOf,lookOf,isLibero} from '../js/looks.js';
import {loadMotion} from '../js/motion.js';
import {PLAYERS,TEAMS} from '../js/config.js';
import {Arena} from '../js/arena.js';
import {STREET} from '../js/streetfolk.js';
import {fresh,dress,NATURES} from '../js/career.js';
import {CourtVoice,voiceOf} from '../js/court-voice.js';
import {VIS,MOUTH} from '../js/mimic.js';
import {cast,count,faultNames,styleFor} from '../js/mistakes.js';
import {clubs,members} from './kit-motion.js';
import {exchange,exchanges} from './exchange.js';
import {recital} from './recital.js';

const $=id=>document.getElementById(id);
const {clamp,lerp,smoothstep}=THREE.MathUtils;
const V=(...a)=>new THREE.Vector3(...a);
const state=new URL(location.href).searchParams;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const options=(el,rows)=>el.replaceChildren(...rows.map(row=>new Option(row[1],row[0])));
const pressed=(btn,q)=>btn.setAttribute('aria-pressed',String(q));
const text=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
const waitFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const court=$('court'),stage=$('stage'),panel=$('panel'),squad=$('squad'),player=$('player');
const reason=$('reason'),slot=$('slot'),seek=$('time'),play=$('play');
const teams=[...clubs,...STREET];
const teamOf=k=>teams.find(t=>members(t).includes(k))||'gale';
const crew=id=>cast.filter(k=>k!=='me'&&teamOf(k)===id);
const zero={...fresh(),no:3,name:'自創球員'};
let save;
try{save=JSON.parse(localStorage.getItem('zerospike'))?.me}catch{}
let me={...zero,...save};
try{dress(me)}catch{me=zero;dress(me)}
let mode=Object.hasOwn(exchanges,state.get('shot'))?state.get('shot'):'loss';
let key=cast.includes(state.get('player'))?state.get('player'):'ace';
if(key==='me' && state.has('nature') && NATURES[+state.get('nature')]){
  me.nature=+state.get('nature');dress(me);
}
options(squad,[...teams.map(id=>[id,TEAMS[id].short]),['me','自創']]);
options(reason,Object.entries(faultNames));
reason.value=Object.hasOwn(faultNames,state.get('reason'))?state.get('reason'):'slip';
slot.max=count;slot.value=clamp(Math.floor(+state.get('n')||1),1,count);
function choose(){
  squad.value=key==='me'?'me':teamOf(key);
  player.parentElement.firstElementChild.textContent=key==='me'?'性格':'球員';
  player.setAttribute('aria-label',key==='me'?'自創球員性格':'球員');
  options(player,key==='me'?NATURES.map(([,name],i)=>[i,name]):crew(squad.value).map(k=>[k,PLAYERS[k].name]));
  player.value=key==='me'?me.nature:key;
}
choose();

const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(34,1,.03,58);
let renderer,room,net,tape,serial=0,time=0,lastFrame=0,running=false,token=0;
let yaw=0,pitch=0,zoom=1,rate=1;
const pointer=new Map();
const modes={
  loss:[.23,.08],rush:[.83,.19],clash:[1.15,.29],help:[-.04,1.08]
};
const summary={
  rush:['一傳過網，直接扣回','1 號林曜晴的一傳越過球網。10 號雷恩熙在己方上空直接搶攻。'],
  clash:['網上爭球，同時觸球','7 號方小羽與 10 號雷恩熙同時碰球。雷恩熙把球壓回後，雙方繼續防守。'],
  help:['撲救後補位，再轉進攻','陳颯救起第一球，丁鈴保護空檔。林曜晴把球舉向後排，蘇曼起跳進攻。']
};
function home(){
  [yaw,pitch]=modes[mode];zoom=1;
  if(tape)render();
}
function sync(){
  const url=new URL(location.href),q=url.searchParams;
  for(const k of ['n','reason','player','nature','at','play'])q.delete(k);
  q.set('shot',mode);
  if(mode==='loss'){
    q.set('player',key);q.set('n',slot.value);q.set('reason',reason.value);
    if(key==='me')q.set('nature',me.nature);
  }
  if(url.href!==location.href)history.replaceState(null,'',url);
}
function resize(){
  const w=court.clientWidth,h=court.clientHeight;
  if(!w||!h||!renderer)return;
  const dpr=Math.min(devicePixelRatio,2.5,Math.sqrt(2200000/(w*h)));
  renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false);
  shared.uRes.value.set(w*dpr,h*dpr);shared.uDpr.value=dpr;
  cam.aspect=w/h;cam.updateProjectionMatrix();
  if(tape)render();
}
function setup(){
  renderer=new THREE.WebGLRenderer({canvas:court,alpha:true,antialias:true,stencil:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0,0);
  room=Arena.practiceFloor();
  net=Object.assign(Object.create(Arena.prototype),{g:new THREE.Group()});
  net.net();scene.add(room,net.g);shared.uInk.value=0;
  new ResizeObserver(resize).observe(stage);
  resize();
}
function problem(e){
  console.error(e);pause();
  stage.setAttribute('aria-busy','false');$('busy').hidden=false;
  $('busy').querySelector('b').textContent='這段動作沒有載入，請重試';
  $('busy').querySelector('progress').hidden=true;
  $('retry').hidden=false;
}
function view(){
  const solo=mode==='loss';
  for(const b of document.querySelectorAll('[data-mode]'))pressed(b,b.dataset.mode===mode);
  $('choose').hidden=!solo;$('exchange').hidden=solo;
  $('tag').hidden=true;$('number').hidden=!solo;
  text('index',slot.value);
  if(solo){
    const d=PLAYERS[key],id=teamOf(key),v=styleFor(key,d.voice);
    stage.style.setProperty('--team',TEAMS[id].col.main);
    text('club',(key==='me'?'自創':TEAMS[id].short)+'　'+d.no+' 號');
    text('who',d.name);text('number',d.no);
    text('profile',v.temper);
    text('hobby','喜歡'+v.hobby);
    text('label',faultNames[reason.value]);
    text('tip',v.habit);
  }else{
    stage.style.setProperty('--team','#afe0db');
    text('club','颶風　×　閃電');text('who',exchanges[mode].name);
    const [title,caption]=summary[mode];
    $('exchange').querySelector('h3').textContent=title;
    $('exchange').querySelector('p').textContent=caption;
    text('label','');text('tip','');
  }
}
function markers(){
  if(mode==='loss')return;
  const {pass,set,takeoff,contact,release}=tape.phases;
  const mid=mode==='help'?[['補位',pass+(set-pass)*.53],['舉球',set]]:[];
  const end=mode==='clash'?'壓回':'離手';
  const points=[['一傳',pass],...mid,['起跳',takeoff],['觸球',contact],[end,release]];
  $('moments').replaceChildren(...points.map(([name,t])=>{
    const btn=document.createElement('button');
    btn.textContent=name;btn.dataset.t=t;btn.onclick=()=>jump(t);return btn;
  }));
}
async function load(reset=true,auto=true){
  silence();$('hear').hidden=true;pause();const id=++serial;
  if(tape){scene.remove(tape.scene);tape.dispose();tape=null}
  if(reset)home();
  sync();view();resize();
  const solo=mode==='loss',keys=solo?[key]:exchanges[mode].keys;
  const busy=$('busy'),bar=busy.querySelector('progress');
  $('retry').hidden=true;busy.hidden=false;bar.hidden=false;bar.value=.03;
  busy.querySelector('b').textContent=solo?'準備球員動作':'重跑比賽回合';
  stage.setAttribute('aria-busy','true');
  panel.querySelector('fieldset').disabled=true;
  try{
    const models={};
    await Promise.all([loadMotion(),document.fonts.ready,...keys.map(async k=>models[k]=await loadModel(lookOf(k).style))]);
    if(id!==serial)return;
    let prev=0;
    const tick=async f=>{
      if(id!==serial)throw Error('換場');
      bar.value=.15+.82*f;
      if(performance.now()-prev>36){await waitFrame();prev=performance.now()}
    };
    const make=p=>{
      const id=teamOf(p.key),look=lookOf(p.key);
      const kit=kitOf(id,p.d,!TEAMS[id].street&&isLibero(id,p.key));
      const c=new Character(models[p.key],look,kit,{height:p.d.h});
      c.view(1500,true);
      return c;
    };
    const next=solo?await recital(key,+slot.value-1,reason.value,make,tick)
      :await exchange(mode,key,make,tick);
    if(id!==serial){next.dispose();return}
    tape=next;scene.add(tape.scene);net.g.visible=!solo;
    markers();
    if(reset)rate=solo?1:.5;
    text('rate',rate+'×');
    const start=!auto;
    time=start?(solo?tape.phases[2]:tape.tc):tape.f[0].t;
    render();await waitFrame();
    if(id!==serial)return;
    $('hear').hidden=!solo;busy.hidden=true;stage.setAttribute('aria-busy','false');
    panel.querySelector('fieldset').disabled=false;
    if(auto)resume();
  }catch(e){if(id===serial)problem(e)}
}
const aim=V(),pos=V();
function point(at,height){
  const d=height*.5/Math.tan(cam.fov*Math.PI/360)/zoom,cp=Math.cos(pitch);
  cam.position.set(Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp).multiplyScalar(d).add(at);
  cam.lookAt(at);cam.updateMatrixWorld();
}
function focus([a,b,u]){
  const t=tape.t,dt=t-tape.tc;
  if(mode==='loss'){
    const h=tape.keys[0].d.h;
    point(aim.set(0,.58*h,4.5),Math.max(1.36*h,1.65/cam.aspect));
    const k=tape.info;
    const n=tape.phases.findIndex(v=>v+.08>t);
    const beat=k.order[n-1];
    const habit=k.manner?k.detail:k.habit;
    text('tip',n===0?'第一反應':n<0||n===5?k.reset:beat==='a'?k.opening:beat==='b'?k.answer:habit);
    return;
  }
  for(const b of $('moments').children)pressed(b,Math.abs(t-b.dataset.t)<.017);
  const {pass,set,takeoff,contact,release}=tape.phases;
  const ball=tape.ball.m.position;
  if(mode==='help'){
    point(aim.set(-.22,1.35,4.54),Math.max(12.10,10.7/cam.aspect));
    const i=t<pass+.51?0:t<set-.34?2:t<set+.34?1:3;
    const player=tape.keys[i].d,action=['撲救','舉球','補位','後排進攻'][i];
    text('label',player.no+' 號 '+player.name);
    text('tip',action);
    const v=pos.lerpVectors(a.head[i],b.head[i],u).project(cam),tag=$('tag');
    tag.hidden=Math.abs(v.x)>.95||Math.abs(v.y)>.82;
    text('tag',player.no+' '+action);
    tag.style.left=clamp((v.x+1)*50,13,87)+'%';tag.style.top=(1-v.y)*50-4+'%';
  }else{
    const clash=mode==='clash',mix=smoothstep(dt,-1.38,-.47);
    aim.copy(tape.centre);aim.y-=clash?.45:.56;
    aim.lerp(ball,.73*(1-mix));
    const width=lerp(3.85,clash?2.41:2.02,mix);
    point(aim,Math.max(lerp(5.3,3.95,mix),width/cam.aspect));
    text('label',t<takeoff?'一傳':t<contact-.045?'起跳':t<release?'觸球':'離手');
    text('tip',t<takeoff?(clash?'球落向網中央':'一傳太高，球越過白帶'):
      clash?t<release?'方小羽與雷恩熙同時爭球':'雷恩熙把球壓回':'雷恩熙在網前直接搶攻');
  }
}
// Explicit tap only. This viewer has no match audio or music bus.
// The recording clock also drives the lips while paused or scrubbing.
const hear=$('hear'),say=hear.querySelector('span');
const voice={ok(){return this.ctx?.state==='running'}};
const audio=new CourtVoice(voice), heard=new Map();
const eventNames={bitter:'失誤',ok:'鼓勵',mine:'接球',reach:'救球',saved:'救起',good:'得分',ask:'要球',
  hit:'進攻',set:'舉球',block:'攔網',serve:'發球',ready:'準備',tactics:'戰術',win:'獲勝',
  more:'再來',tip:'提醒',lose:'落敗',co:'配合',bo:'默契',hold:'提醒',sub:'換人'};
let soundToken=0,lip,voiceFrame;
function silence(){
  soundToken++;audio.stopPreview();lip=null;
  say.textContent='試聽';delete hear.dataset.active;
  cancelAnimationFrame(voiceFrame);
}
hear.onclick=async()=>{
  silence();
  const id=soundToken,playerKey=voiceOf(key);
  say.textContent='載入';hear.dataset.active='';
  try{
    if(!voice.ctx){
      voice.ctx=new (window.AudioContext||window.webkitAudioContext)();
      voice.vox=voice.ctx.createGain();voice.vox.gain.value=.84;
      voice.vox.connect(voice.ctx.destination);
    }
    await Promise.all([voice.ctx.resume(),audio.load(playerKey)]);
    if(id!==soundToken)return;
    const rows=audio.castList?.get(playerKey);
    const choices=Object.keys(eventNames).filter(g=>rows?.[g]?.length);
    const n=heard.get(playerKey)||0, g=choices[n%choices.length];
    const frames=g && audio.audition(playerKey,g);
    if(!frames)throw Error('unavailable');
    heard.set(playerKey,n+1);
    lip={frames,at:voice.ctx.currentTime};
    say.textContent=eventNames[g];
    const refresh=()=>{
      if(soundToken!==id)return;
      if(!audio.preview){silence();if(!running)render();return}
      if(!running)render();
      voiceFrame=requestAnimationFrame(refresh);
    };
    refresh();
  }catch{
    if(id===soundToken){silence();say.textContent='重試';if(!running)render()}
  }
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()});
function speakFrame(c){
  const frame=lip.frames[Math.floor((voice.ctx.currentTime-lip.at)/.06)];
  if(!frame)return;
  const f=c.face, w={...f.active};
  for(const n in w)if(MOUTH(n))delete w[n];
  const shapes=VIS[frame[0]]||VIS._, amp=.45+.75*frame[1];
  for(const [name,v] of Object.entries(shapes))w[name]=v*amp;
  c.fu.uMO.value=Math.min(1,amp*(Object.keys(shapes).length?1:0));
  f.apply(w,f.gx,f.gy);
}

function render(){
  if(!tape)return;
  const seq=tape.show(time,cam);
  focus(seq);
  if(lip && mode==='loss')speakFrame(tape.ch[0]);
  for(const c of tape.ch)c.view(1500,true);
  renderer.render(scene,cam);
  const f=tape.f,t0=f[0].t,span=f.at(-1).t-t0;
  seek.value=Math.round(1000*(tape.t-t0)/span);
  const clock=(tape.t-t0).toFixed(2)+' / '+span.toFixed(2)+' 秒';
  text('clock',clock);seek.setAttribute('aria-valuetext',clock);
}
function pause(){
  running=false;cancelAnimationFrame(token);
  play.setAttribute('aria-label','播放');
}
function loop(now){
  if(!running||!tape)return;
  if(lastFrame)time+=rate*clamp((now-lastFrame)/1000,0,.10);
  lastFrame=now;
  const end=tape.f.at(-1).t;
  if(time>end+.42*rate)time=tape.f[0].t;
  render();token=requestAnimationFrame(loop);
}
function resume(){
  if(!tape||running)return;
  lastFrame=0;running=true;play.setAttribute('aria-label','暫停');
  token=requestAnimationFrame(loop);
}
function jump(t){
  if(!tape)return;
  pause();time=clamp(t,tape.f[0].t,tape.f.at(-1).t);render();
}
function step(d){
  if(!tape)return;
  const f=tape.f;
  const v=d<0?f.findLast(q=>q.t<tape.t-1e-5)||f[0]:f.find(q=>q.t>tape.t+1e-5)||f.at(-1);
  jump(v.t);
}
function shift(n){
  slot.value=((+slot.value-1+n+count)%count)+1;load(false);
}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;load()};
squad.onchange=()=>{key=squad.value==='me'?'me':crew(squad.value)[0];choose();load()};
player.onchange=()=>{
  if(key==='me'){me.nature=+player.value;dress(me)}
  else key=player.value;
  load(false);
};
reason.onchange=()=>load(false);
slot.oninput=()=>text('index',slot.value);
slot.onchange=()=>load(false);
$('prev').onclick=()=>shift(-1);$('next').onclick=()=>shift(1);
play.onclick=()=>running?pause():resume();
$('back').onclick=()=>step(-1);$('forward').onclick=()=>step(1);
$('rate').onclick=()=>{rate=rate===1?.25:rate*2;text('rate',rate+'×')};
seek.oninput=()=>{if(tape)jump(lerp(tape.f[0].t,tape.f.at(-1).t,seek.value/1000))};
$('reset').onclick=home;
$('retry').onclick=()=>location.reload();
let pinch;
function distance(){
  const [a,b]=pointer.values();return Math.hypot(a.x-b.x,a.y-b.y);
}
court.onpointerdown=e=>{
  if(!tape)return;
  court.setPointerCapture(e.pointerId);pointer.set(e.pointerId,e);
  if(pointer.size===2)pinch=zoom/(distance()||1);
};
court.onpointermove=e=>{
  const a=pointer.get(e.pointerId);
  if(!a||!tape)return;
  pointer.set(e.pointerId,e);
  if(pointer.size===1){
    yaw-=(e.x-a.x)*.009;pitch=clamp(pitch+(e.y-a.y)*.008,-.14,1.41);
  }else if(pointer.size===2)zoom=clamp(pinch*distance(),.6,2.4);
  if(!running)render();
};
court.onpointerup=court.onpointercancel=court.onlostpointercapture=e=>pointer.delete(e.pointerId);
court.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.6,2.4);if(!running)render()};
court.ondblclick=home;
court.onkeydown=e=>{
  const k=e.key;
  if(k===' ')play.click();
  else if(k==='ArrowLeft'||k==='ArrowRight')step(k==='ArrowLeft'?-1:1);
  else return;
  e.preventDefault();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
court.addEventListener('webglcontextlost',e=>{e.preventDefault();problem(Error('WebGL context lost'))});
court.addEventListener('webglcontextrestored',()=>location.reload());
try{
  setup();
  load(true,state.has('play')?state.get('play')==='1':!reduced);
}catch(e){problem(e)}
