import * as T from '../js/vendor/three.module.min.js';
import {CONTOURS} from '../js/sculpt.js';
import {Character,loadModel,shared} from '../js/figure.js';
import {fresh,dress} from '../js/career.js';
import {PLAYERS,TEAMS} from '../js/config.js';
import {defaultContour,lookOf,kitOf} from '../js/looks.js';
import {loadMotion} from '../js/motion.js';
import '../js/streetfolk.js';
import {Replay} from '../js/replay.js';
import {FPS,LAST,landingFrames,panelProbe,settle} from './landing-sample.js';

const $=id=>document.getElementById(id);
const canvas=$('view'),player=$('player'),wait=$('loading');
const scene=new T.Scene(),cam=new T.PerspectiveCamera(25,1,.03,20);
const target=new T.Vector3(),framing=new T.Vector3(0,.049,.066),clock=$('timeline'),dpr=Math.min(devicePixelRatio||1,2);
const rates=[1,.5,.25],zero=new T.Vector3(),out={};
const actions={
  hop:{at:77,axis:'上下位移',labels:['站姿','起跳','騰空','觸地','下沉','回彈','回穩']},
  run:{at:31,axis:'上下位移',labels:['站姿','起步','擺臂','換腳','擺臂','換腳','續跑'],times:[0,13,31,40,49,58,85]},
  pass:{at:48,axis:'前片寬差',labels:['站姿','移臂','屈膝','合臂','接球','送球','收勢'],times:[0,16,34,48,62,78,110]},
  dive:{at:66,axis:'前後位移',labels:['站姿','蹬地','救球','落地','滑行','撐起','收勢'],times:[0,28,41,55,78,115,154]}
};
const action=$('action');
// In a dive the court itself supplies the load. Keep a short strip of
// floor visible in the near view so the contact and lift-off read clearly.
const ground=new T.Mesh(new T.PlaneGeometry(36,36),new T.ShaderMaterial({
  vertexShader:`varying vec3 point;
    void main(){point=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`,
  fragmentShader:`varying vec3 point;
    void main(){
      float r=length(point.xz);
      float line=1.-smoothstep(.022,.022+fwidth(point.x),abs(abs(point.x)-1.3));
      vec3 col=mix(vec3(.37,.75,.78),vec3(.83,.94,.94),smoothstep(0.,4.,r));
      gl_FragColor=vec4(mix(col,vec3(.97),.88*line),1.-smoothstep(2.3,6.,r));
    }`,
  transparent:true,depthWrite:false
}));
ground.rotation.x=-Math.PI/2;ground.renderOrder=-1;ground.visible=false;scene.add(ground);
const mark=(t,clip=tape)=>{
  if(action.value==='hop')return t<14?'站姿':t<36?'預備':t<46?'起跳':t<70?'騰空':t<72?'觸地':
    t<=clip.events.dip?'下沉':t<=clip.events.rebound?'回彈':'回穩';
  const {times,labels}=actions[action.value];
  let k=0;
  while(k+1<times.length && t>=times[k+1])k++;
  return labels[k];
};
const clamp=T.MathUtils.clamp, tick=()=>new Promise(r=>requestAnimationFrame(r));
const press=(el,value)=>el.setAttribute('aria-pressed',String(value));
// Direct links to a pose use the same frame as the timeline and replay.
const params=new URLSearchParams(location.search),initial=params.get('frame');
if(Object.hasOwn(actions,params.get('move')))action.value=params.get('move');
let frame=/^\d{1,3}$/.test(initial)&&+initial<=LAST?+initial:actions[action.value].at;
let renderer,key='me',size=100,tension=100,yaw=Math.PI/2,wide=false;
let generation=0,playing=false,firstPlay=true,rate=0,start=0,origin=0,raf,rig,probe,tape,drag;
let loadedKey,loadedSize,loadedAction,mirror,makeRig;
let paired=params.get('pair')==='1';
const comparison=$('pair');
const type=$('contour');
for(const [i,[name]] of CONTOURS.entries())type.add(new Option('胸型 · '+name,i));
let contour=Number(params.get('contour'));
if(!Number.isInteger(contour)||!CONTOURS[contour])contour=0;
type.value=contour;
type.onchange=()=>{contour=+type.value;cache.clear();load();};
const selected=()=>paired?-100:tension;
function controls(){
  document.querySelector('main').classList.toggle('paired',paired);
  press(comparison,paired);
  for(const b of document.querySelectorAll('#tension [data-value]'))press(b,!paired && tension===+b.dataset.value);
  for(const id of ['phase','range'])$(id).hidden=paired;
  for(const id of ['pair-labels','label-low','pair-value','second-dot'])$(id).hidden=!paired;
  const peaks=action.value==='hop'?'下沉和回彈按鈕會跳到低支撐的峰值。':'';
  $('legend').textContent=paired?'左側低支撐看實線，右側高支撐看虛線。兩側都以自己的站姿為基準。'+peaks:
    '實線是球衣前片相對站姿的變化。'+(tension?'虛線為預設支撐。':'');
}
const cache=new Map();
const clubs=new Map([['me','gale']]);
dress({...fresh(),name:'林晨',no:11});
for(const [id,team] of Object.entries(TEAMS)){
  const group=document.createElement('optgroup');
  group.label=team.name;
  for(const k of new Set([...team.six,team.libero,...(team.bench||[])])){
    clubs.set(k,id);
    const p=PLAYERS[k];
    group.append(new Option(team.short+' '+p.no+' '+p.name,k));
  }
  player.append(group);
}
if(clubs.has(params.get('player')))player.value=params.get('player');

// Keep the match interpolation. Only the live camera and ball are absent.
class ActionTape extends Replay {
  orbitView(){}
  constructor(c){
    super(new Map([[key,c]]),LAST/FPS+1);
    this.end=Infinity;this.tc=0;this.rt=0;this.samples=[];
  }
  capture(i,y){
    this.record(i/FPS,zero);
    this.samples.push(y*1000);
  }
  show(i,model){
    // The samples hold local data only. Reassign the playback target
    // without rebuilding the strip or re-running the simulation.
    this.ch[0]=model;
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
  rig.refit(lookOf(key,{size,contour,tension:support}));
  rig.fitY=null;rig.seatMotion=null;
  const move=action.value;
  const actor=settle(rig,key,move);
  const sample=move==='pass'?probe.width:move==='dive'?()=>probe.point().z:()=>probe.point().y;
  const base=sample();
  const clip=new ActionTape(rig);
  clip.capture(0,0);
  let start=performance.now();
  for(let i=1;i<=LAST;i++){
    actor.step(1/FPS);
    clip.capture(i,sample()-base);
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
let chartY;
function graph(){
  const samples=tape.samples,ref=cache.get(paired?100:0).samples;
  const {axis,labels,times}=actions[action.value];
  $('axis').textContent=axis;
  const ticks=times||[0,39,54,70,tape.events.dip,tape.events.rebound,144];
  document.querySelectorAll('[data-frame]').forEach((b,j)=>{
    b.dataset.frame=ticks[j];b.textContent=labels[j];
  });
  $('note').textContent=action.value==='pass'?'曲線向下表示兩側靠近。':action.value==='dive'?'曲線向下表示前片往軀幹靠近。':'曲線向下表示前片下沉。';
  // Fit both traces using a common zero and a margin for the markers.
  const low=Math.min(-10,...samples,...ref), high=Math.max(10,...samples,...ref);
  const y=chartY=mm=>5+44*(high-mm)/(high-low);
  const path=arr=>arr.map((v,i)=>(i?'L':'M')+(i*320/LAST).toFixed(2)+' '+y(v).toFixed(2)).join('');
  for(const [point,id] of [['low','dip'],['high','rebound']]){
    const i=times?samples.indexOf((id==='dip'?Math.min:Math.max)(...samples)):tape.events[id];
    $(point).setAttribute('cx',i*320/LAST);
    $(point).setAttribute('cy',y(samples[i]));
  }
  $('zero').setAttribute('d','M0 '+y(0)+'H320');
  $('trace').setAttribute('d',path(samples));
  $('previous').setAttribute('d',paired||tension?path(ref):'');
  $('span').textContent=(Math.max(...samples)-Math.min(...samples)).toFixed(1)+' mm';
}
function positionCamera(chest,w,h){
  const s=rig.scale;
  // Both panes share one reference joint so a difference in garment
  // support can never be cancelled out by a difference in framing.
  const near=paired?1.14:1.19;
  const width=paired?(action.value==='dive'?.82:.75):1.19*.78;
  const height=s*Math.max(wide?2.84:near,(wide?2.84*.49:width)*h/w);
  const rail=wide?Math.min(.25,56/h):0;
  const field=height/(1-rail);
  const r=field/(2*Math.tan(cam.fov*Math.PI/360));
  ground.visible=action.value==='dive';
  if(wide && ground.visible)target.set(chest.x,.93*s-field*rail/2,chest.z-.14*s);
  else if(wide)target.set(0,1.28*s-field*rail/2,0);
  else target.copy(chest).addScaledVector(framing,s);
  cam.position.set(r*Math.sin(yaw),ground.visible?.145*r:wide?.08*r:0,r*Math.cos(yaw)).add(target);
  cam.aspect=w/h;cam.lookAt(target);cam.updateProjectionMatrix();
}
function paint(){
  if(!tape||!renderer||!rig)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr)){
    renderer.setSize(w,h,false);
  }
  const half=paired?w/2:w;
  const chest=tape.show(frame,rig);
  positionCamera(chest,half,h);
  shared.uRes.value.set(Math.floor(half*dpr),canvas.height);
  rig.shadow.visible=wide||ground.visible;
  if(!paired){
    renderer.setViewport(0,0,w,h);
    renderer.render(scene,cam);
    return;
  }
  const other=cache.get(100);
  other.show(frame,mirror);
  mirror.shadow.visible=rig.shadow.visible;
  renderer.setScissorTest(true);
  try{
    for(const right of [false,true]){
      const x=right?Math.floor(half):0,width=right?w-x:Math.floor(half);
      rig.group.visible=!right;mirror.group.visible=right;
      renderer.setScissor(x,0,width,h);
      renderer.setViewport(x,0,width,h);
      renderer.render(scene,cam);
    }
  }finally{
    rig.group.visible=true;mirror.group.visible=false;
    renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);
  }
}
function distance(mm){
  const v=mm.toFixed(1);
  return (+v>0?'+':'')+(+v===0?'0.0':v)+' mm';
}
function show(n,force=false){
  const i=clamp(Math.round(n),0,LAST);
  if(!force && i===frame)return;
  frame=i;clock.value=i;
  const phase=mark(i);
  $('phase').textContent=phase;
  $('offset').textContent=distance(tape.samples[i]);
  if(paired){
    const other=cache.get(100);
    $('phase-low').textContent=phase;
    $('phase-high').textContent=mark(i,other);
    $('offset-high').textContent=distance(other.samples[i]);
    $('second-dot').style.setProperty('--y',(chartY(other.samples[i])*100/54)+'%');
  }
  $('time').textContent=(i/FPS).toFixed(2)+' 秒';
  const values=paired?'低支撐'+phase+$('offset').textContent+'，高支撐'+$('phase-high').textContent+$('offset-high').textContent:
    phase+'，'+$('offset').textContent;
  clock.setAttribute('aria-valuetext','第'+i+'幀，'+$('time').textContent+'，'+values);
  $('back').disabled=i===0;$('next').disabled=i===LAST;
  for(const el of document.querySelectorAll('[data-frame]'))press(el,+el.dataset.frame===i);
  const f=i/LAST;
  $('plot').style.setProperty('--x','calc('+100*f+'% + '+(8-16*f)+'px)');
  $('needle').style.setProperty('--y',(chartY(tape.samples[i])*100/54)+'%');
  paint();
}
async function load(){
  const id=++generation;
  stop();
  tape=null;
  controls();
  const changed=loadedKey!==player.value;
  key=player.value;
  const original=defaultContour(key);
  type.options[0].textContent=original?'原始 · '+CONTOURS[original][0]:'胸型 · 原始';
  if(changed||!rig||size!==loadedSize||loadedAction!==action.value)cache.clear();
  if(!cache.has(selected())||!cache.has(paired?100:0))loading(true,changed||!rig?'載入球員中…':'比對同一段動作…');
  try{
    if(changed||!rig){
      const style=lookOf(key,{}).style,team=clubs.get(key);
      const [model]=await Promise.all([loadModel(style),loadMotion(),
        document.fonts.load('22px VB','颶風').catch(()=>{}),
        document.fonts.load('24px VN','11').catch(()=>{})]);
      if(id!==generation)return;
      for(const c of [rig,mirror])if(c){scene.remove(c.group);c.free()}
      mirror=null;
      makeRig=()=>new Character(model,lookOf(key,{}),kitOf(team,PLAYERS[key],TEAMS[team].libero===key),{height:PLAYERS[key].h});
      rig=makeRig();
      scene.add(rig.group);probe=panelProbe(rig);loadedKey=key;
    }
    loadedSize=size;loadedAction=action.value;
    for(const value of paired?[-100,100]:[0,tension]){
      await capture(value,id);
      if(id!==generation)return;
    }
    if(paired){
      if(!mirror){
        mirror=makeRig();mirror.group.visible=false;scene.add(mirror.group);
      }
      mirror.refit(lookOf(key,{size,contour,tension:100}));
    }
    tape=cache.get(selected());
    rig.refit(lookOf(key,{size,contour,tension:selected()}));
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
    if(group.id==='size')size=v;else {paired=false;tension=v;}
    for(const b of group.querySelectorAll('button'))press(b,b===el);
    load();
  };
}
comparison.onclick=()=>{
  paired=!paired;
  load();
};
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
player.onchange=()=>{
  // Show each new player's own cut. Retain the pose, size and support.
  contour=0;type.value='0';cache.clear();load();
};
action.onchange=()=>{
  frame=actions[action.value].at;
  firstPlay=true;load();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(new Error('WebGL context lost'))});
try{
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,stencil:true});
  renderer.setPixelRatio(dpr);
  shared.uDpr.value=dpr;
  if(['0','45','90','-90'].includes(params.get('angle')))orbit(Number(params.get('angle'))*Math.PI/180);
  for(const id of ['size','tension']){
    const set=$(id), value=params.get(id);
    if(!value||![...set.querySelectorAll('button')].some(el=>el.dataset.value===value))continue;
    if(id==='size')size=+value;else tension=+value;
    for(const el of set.querySelectorAll('button'))press(el,el.dataset.value===value);
  }
  new ResizeObserver(paint).observe(canvas);
  load();
}catch(e){fail(e)}
