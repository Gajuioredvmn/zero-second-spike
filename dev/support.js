import * as T from '../js/vendor/three.module.min.js';
import {Character,loadModel,shared} from '../js/figure.js';
import {fresh,dress} from '../js/career.js';
import {PLAYERS,TEAMS} from '../js/config.js';
import {lookOf,kitOf} from '../js/looks.js';
import {loadMotion} from '../js/motion.js';
import {Replay} from '../js/replay.js';
import {FPS,LAST,landingFrames,panelProbe,settle} from './landing-sample.js';

const $=id=>document.getElementById(id);
const canvas=$('view'),player=$('player'),wait=$('loading');
const scene=new T.Scene(),cam=new T.PerspectiveCamera(25,1,.03,20);
const target=new T.Vector3(),framing=new T.Vector3(0,.049,.066),clock=$('timeline'),dpr=Math.min(devicePixelRatio||1,2);
const rates=[1,.5,.25],zero=new T.Vector3(),out={};
const mark=t=>t<14?'站姿':t<36?'預備':t<46?'起跳':t<70?'騰空':t<72?'觸地':
  t<=tape.events.dip?'下沉':t<=tape.events.rebound?'回彈':'回穩';
const clamp=T.MathUtils.clamp, tick=()=>new Promise(r=>requestAnimationFrame(r));
const press=(el,value)=>el.setAttribute('aria-pressed',String(value));
// Direct links to a pose use the same frame as the timeline and replay.
const params=new URLSearchParams(location.search),initial=params.get('frame');
let frame=/^\d{1,3}$/.test(initial)&&+initial<=LAST?+initial:77;
let renderer,key='me',size=100,tension=100,yaw=Math.PI/2,wide=false;
let generation=0,playing=false,firstPlay=true,rate=0,start=0,origin=0,raf,rig,probe,tape,drag;
let loadedKey,loadedSize;
const cache=new Map();
const clubs=new Map([['me','gale']]);
dress({...fresh(),name:'林晨',no:11});
for(const [id,team] of Object.entries(TEAMS)){
  const group=document.createElement('optgroup');
  group.label=team.name;
  for(const k of [...team.six,team.libero,...(team.bench||[])]){
    clubs.set(k,id);
    const p=PLAYERS[k];
    group.append(new Option(team.short+' '+p.no+' '+p.name,k));
  }
  player.append(group);
}
if(clubs.has(params.get('player')))player.value=params.get('player');

// Keep the match interpolation. Only the live camera and ball are absent.
class Jump extends Replay {
  orbitView(){}
  constructor(c){
    super(new Map([[key,c]]),LAST/FPS+1);
    this.end=Infinity;this.tc=0;this.rt=0;this.samples=[];
  }
  capture(i,y){
    this.record(i/FPS,zero);
    this.samples.push(y*1000);
  }
  show(i){
    this.t=i/FPS;
    this.update(0,cam,out);
    return this.f[i].p[0];
  }
}
function loading(on,message){
  wait.hidden=!on;
  if(on)wait.textContent=message;
  $('stage').setAttribute('aria-busy',String(on));
  $('controls').disabled=on;
}
function fail(e){
  console.error(e);
  stop();
  loading(true,'這台裝置暫時無法顯示 3D 對照。');
  const link=document.createElement('a');
  link.href='dev/jersey-support.jpg';link.textContent='開啟三段支撐對照圖';
  const retry=document.createElement('button');
  retry.textContent='重新載入';retry.onclick=()=>location.reload();
  wait.append(link,retry);
}
async function capture(support,id){
  if(cache.has(support))return cache.get(support);
  rig.refit(lookOf(key,{size,tension:support}));
  rig.fitY=null;
  const actor=settle(rig,key),base=probe.point().y;
  const clip=new Jump(rig);
  clip.capture(0,0);
  let start=performance.now();
  for(let i=1;i<=LAST;i++){
    actor.step(1/FPS);
    clip.capture(i,probe.point().y-base);
    if(i%6===0&&performance.now()-start>17){
      await tick();
      if(generation!==id)return;
      start=performance.now();
    }
  }
  clip.events=landingFrames(clip.samples);
  cache.set(support,clip);
  return clip;
}
// One scale for all settings, including the largest loose cut.
const chartY=mm=>18.5-mm*.274;
function graph(){
  const samples=tape.samples,ref=cache.get(0).samples;
  const y=chartY;
  const path=arr=>arr.map((v,i)=>(i?'L':'M')+(i*320/LAST).toFixed(2)+' '+y(v).toFixed(2)).join('');
  for(const [point,id] of [['low','dip'],['high','rebound']]){
    const i=tape.events[id];
    $(id).dataset.frame=i;
    $(point).setAttribute('cx',i*320/LAST);
    $(point).setAttribute('cy',y(samples[i]));
  }
  $('zero').setAttribute('d','M0 '+y(0)+'H320');
  $('trace').setAttribute('d',path(samples));
  $('previous').setAttribute('d',tension?path(ref):'');
  $('span').textContent=(Math.max(...samples)-Math.min(...samples)).toFixed(1)+' mm';
}
function paint(){
  if(!tape||!renderer||!rig)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr)){
    renderer.setSize(w,h,false);
    shared.uRes.value.set(canvas.width,canvas.height);
  }
  const chest=tape.show(frame),s=rig.scale;
  // Keep a stable camera distance. Anchor the near view to the ribs, never
  // to a point on the moving fabric. In full view the floor is stationary.
  const height=(wide?2.84:1.19)*s*Math.max(1,(wide?.49:.78)*h/w);
  // Reserve the bottom control rail even on a compact viewport.
  const rail=wide?Math.min(.25,56/h):0;
  const field=height/(1-rail);
  const r=field/(2*Math.tan(cam.fov*Math.PI/360));
  rig.shadow.visible=wide;
  if(wide)target.set(0,1.28*s-field*rail/2,0);
  else target.copy(chest).addScaledVector(framing,s);
  cam.position.set(r*Math.sin(yaw),wide?.08*r:0,r*Math.cos(yaw)).add(target);
  cam.aspect=w/h;cam.lookAt(target);cam.updateProjectionMatrix();
  renderer.render(scene,cam);
}
function show(n,force=false){
  const i=clamp(Math.round(n),0,LAST);
  if(!force && i===frame)return;
  frame=i;clock.value=i;
  const phase=mark(i);
  $('phase').textContent=phase;
  const mm=tape.samples[i].toFixed(1);
  $('offset').textContent=(+mm>0?'+':'')+(+mm===0?'0.0':mm)+' mm';
  $('time').textContent=(i/FPS).toFixed(2)+' 秒';
  clock.setAttribute('aria-valuetext',phase+'，'+$('time').textContent+'，'+$('offset').textContent);
  $('back').disabled=i===0;$('next').disabled=i===LAST;
  for(const el of document.querySelectorAll('[data-frame]'))press(el,+el.dataset.frame===i);
  const f=i/LAST;
  $('needle').style.setProperty('--x','calc('+100*f+'% + '+(8-16*f)+'px)');
  $('needle').style.setProperty('--y',(chartY(tape.samples[i])*100/54)+'%');
  paint();
}
async function load(){
  const id=++generation;
  stop();
  const changed=loadedKey!==player.value;
  key=player.value;
  if(changed||!rig||size!==loadedSize)cache.clear();
  if(!cache.has(tension))loading(true,changed||!rig?'載入球員中…':'比對同一段跳躍…');
  try{
    if(changed||!rig){
      const style=lookOf(key,{}).style,team=clubs.get(key);
      const [model]=await Promise.all([loadModel(style),loadMotion(),
        document.fonts.load('22px VB','颶風').catch(()=>{}),
        document.fonts.load('24px VN','11').catch(()=>{})]);
      if(id!==generation)return;
      if(rig){scene.remove(rig.group);rig.free()}
      rig=new Character(model,lookOf(key,{}),kitOf(team,PLAYERS[key],TEAMS[team].libero===key),{height:PLAYERS[key].h});
      scene.add(rig.group);probe=panelProbe(rig);loadedKey=key;
    }
    loadedSize=size;
    tape=null;
    for(const value of [0,tension]){
      await capture(value,id);
      if(id!==generation)return;
    }
    tape=cache.get(tension);
    rig.refit(lookOf(key,{size,tension}));
    graph();show(frame,true);loading(false);
  }catch(e){if(id===generation)fail(e)}
}
function stop(){
  cancelAnimationFrame(raf);playing=false;
  $('play').textContent=frame===LAST?'重播':'播放';$('play').classList.remove('playing');
}
function play(now){
  if(!playing)return;
  show(origin+(now-start)*FPS*rates[rate]/1000);
  if(frame===LAST)stop();
  else raf=requestAnimationFrame(play);
}
function pauseAt(n){
  firstPlay=false;
  if(playing)stop();
  show(n);
  $('play').textContent=frame===LAST?'重播':'播放';
}
$('play').onclick=()=>{
  if(playing)return stop();
  if(firstPlay||frame===LAST)show(0);
  firstPlay=false;
  origin=frame;playing=true;start=performance.now();
  $('play').textContent='暫停';$('play').classList.add('playing');
  raf=requestAnimationFrame(play);
};
$('rate').onclick=()=>{
  rate=(rate+1)%rates.length;origin=frame;start=performance.now();
  $('rate').textContent=rates[rate]+'×';
};
$('next').onclick=()=>pauseAt(frame+1);
$('back').onclick=()=>pauseAt(frame-1);
clock.oninput=()=>pauseAt(+clock.value);
document.querySelectorAll('[data-frame]').forEach(el=>el.onclick=()=>pauseAt(+el.dataset.frame));
for(const el of document.querySelectorAll('[data-value]')){
  el.onclick=()=>{
    if(el.getAttribute('aria-pressed')==='true')return;
    const v=+el.dataset.value,group=el.parentElement;
    if(group.id==='size')size=v;else tension=v;
    for(const b of group.querySelectorAll('button'))press(b,b===el);
    load();
  };
}
function orbit(a){
  yaw=a;
  for(const b of $('angles').children)press(b,Math.cos(a-Math.PI*+b.dataset.angle/180)>.9999);
  paint();
}
for(const el of $('angles').children)el.onclick=()=>orbit(+el.dataset.angle*Math.PI/180);
$('zoom').onclick=()=>{
  wide=!wide;press($('zoom'),wide);
  $('zoom').textContent=wide?'看上身':'看全身';paint();
};
canvas.onpointerdown=e=>{
  if(!e.isPrimary)return;
  canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,a:yaw,id:e.pointerId};
};
canvas.onpointermove=e=>{
  if(drag?.id===e.pointerId)orbit(drag.a+(drag.x-e.clientX)*Math.PI/canvas.clientWidth);
};
canvas.onlostpointercapture=()=>drag=null;
player.onchange=load;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(new Error('WebGL context lost'))});
try{
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,stencil:true});
  renderer.setPixelRatio(dpr);
  if(['0','45','90'].includes(params.get('angle')))orbit(Number(params.get('angle'))*Math.PI/180);
  for(const id of ['size','tension']){
    const set=$(id), value=params.get(id);
    if(!value||![...set.querySelectorAll('button')].some(el=>el.dataset.value===value))continue;
    if(id==='size')size=+value;else tension=+value;
    for(const el of set.querySelectorAll('button'))press(el,el.dataset.value===value);
  }
  new ResizeObserver(paint).observe(canvas);
  load();
}catch(e){fail(e)}
