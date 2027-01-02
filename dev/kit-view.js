import * as THREE from '../js/vendor/three.module.min.js';
import { Character,loadModel,shared } from '../js/figure.js';
import { kitOf,lookOf,isLibero } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { PLAYERS,TEAMS } from '../js/config.js';
import { Arena } from '../js/arena.js';
import { capture,ribView,clubs,members,clubOf,drills,rounds } from './kit-motion.js';
import { frameWall,wallAngles } from './kit-camera.js';
import { ShellView } from './kit-lines.js';

const $=id=>document.getElementById(id);
const V=(...args)=>new THREE.Vector3(...args);
const {lerp,clamp}=THREE.MathUtils;
const has=(obj,key)=>Object.hasOwn(obj,key);
const marks=$('marks'), stops=[...marks.querySelectorAll('button')];
const soloStops=stops.map(b=>[b.dataset.at,b.textContent]);
const wallStops=[['takeoff','起跳'],['strike','扣球'],['release','離手'],
  ['land','落地'],['cushion','緩衝'],['ready','回防']];
const rescueStops={release:'撲救',land:'撐地',ready:'起身'};
const board=$('board'),canvas=$('court'),loading=$('loading');
const text=(id,value)=>$(id).textContent=value;
const busy=(v)=>board.setAttribute('aria-busy',String(v));
const pressed=(el,value)=>el.setAttribute('aria-pressed',String(value));
const state=new URLSearchParams(location.search);
let shot=has(rounds,state.get('shot'))?state.get('shot'):'stuff';
let action=has(drills,state.get('shot'))?state.get('shot'):'serve';
let key=has(PLAYERS,state.get('player'))?state.get('player'):'i_cannon';
let active=has(drills,state.get('shot'))?'practice':'duel';
let scene,cam,renderer,net,tape,shell,room,frame=-1,playing=false,time=0,rate=.5,serial=0;
let wide=state.get('wide')==='1';
let full=false,wire=state.get('lines')==='1',touched=false;
let yaw=0,pitch=0,zoom=1,angle=0,tilt=0;
const aim=V(),direction=V();
// Optional replay links can start a fixed number of 60 Hz frames
// after contact. Use one camera bearing per selection, never auto-orbit.
let offset=/^-?\d{1,3}$/.test(state.get('after'))?Number(state.get('after')):0;
const sideView=/^-?\d{1,3}$/.test(state.get('side'))?Number(state.get('side')):null;
let profile=false;
const isJump=mode=>mode==='spike'||mode==='tip'||mode==='block';
const reviewing=mode=>!!rounds[mode] || isJump(mode) ||
  mode===state.get('shot') && (sideView!==null || state.has('after'));
const frameAt=t=>Math.round((t-tape.tc)*60);
function atFrame(n){
  // A missed ball can cross the net between recorded samples. Keep the
  // exact crossing at zero and the actual event times on shared links.
  if(!n)return tape.tc;
  const event=Object.values(tape.phases||{}).find(t=>frameAt(t)===n);
  return event??clamp(tape.tc+n/60,tape.f[0].t,tape.f.at(-1).t);
}
function reviewLink(mode){
  profile=false;
  if(!reviewing(mode))return;
  time=atFrame(offset);
  offset=frameAt(time);
  syncUrl();
  if(rounds[mode] || sideView===null || mode!==state.get('shot'))return;
  tape.show(time,cam);
  ribView(tape.ch[0],aim,direction,THREE.MathUtils.degToRad(sideView));
  pitch=Math.asin(clamp(direction.y,-1,1));
  yaw=Math.atan2(direction.x,-direction.z);
  profile=true;
}
// Remember a paused comparison across roster changes and shared links.
// Avoid replacing history on every animation frame or slider input.
function remember(){
  if(!tape||!reviewing(tape.mode))return;
  offset=frameAt(clamp(time,tape.f[0].t,tape.f.at(-1).t));
  state.delete('play');
  syncUrl();
}
const pointer=new Map();
let pinch;
const pauseForPaint=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function options(el,rows){
  el.replaceChildren(...rows.map(([value,label])=>new Option(label,value)));
}
function roster(id){
  options($('name'),members(id).map(k=>[k,PLAYERS[k].no+'  '+PLAYERS[k].name]));
  $('name').value=key;
}
options($('club'),clubs.map(id=>[id,TEAMS[id].short]));
$('club').value=clubOf(key);
roster(clubOf(key));
options($('action'),Object.entries(drills));
$('action').value=action;

function init(){
  renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,stencil:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0,0);
  scene=new THREE.Scene();
  cam=new THREE.PerspectiveCamera(34,1,.036,46);
  room=Arena.practiceFloor();
  net=Object.assign(Object.create(Arena.prototype),{g:new THREE.Group()});
  net.net();
  scene.add(room,net.g);
  shared.uInk.value=0;
  new ResizeObserver(size).observe(board);
  size();
}
function size(){
  if(!renderer)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const dpr=Math.min(devicePixelRatio,2.5,Math.sqrt(2600000/(w*h)));
  renderer.setPixelRatio(dpr);
  renderer.setSize(w,h,false);
  shared.uRes.value.set(w*dpr,h*dpr);
  shared.uDpr.value=dpr;
  cam.aspect=w/h;
  cam.updateProjectionMatrix();
  render();
}
function problem(error){
  console.error(error);
  start(false);busy(false);
  loading.hidden=false;
  loading.querySelector('b').textContent='這一球沒能載入，請重新整理後再試。';
  loading.querySelector('progress').hidden=true;
  loading.querySelector('svg').hidden=true;
  $('retry').hidden=false;
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();problem(new Error('WebGL context lost'));});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
$('retry').onclick=()=>location.reload();
function choices(){
  const duel=active==='duel';
  for(const btn of document.querySelectorAll('[data-mode]'))pressed(btn,btn.dataset.mode===active);
  for(const btn of document.querySelectorAll('[data-shot]'))pressed(btn,btn.dataset.shot===shot);
  $('rallies').hidden=!duel;$('drills').hidden=duel;
  $('player').hidden=duel;$('scoreboard').hidden=!duel;
  text('origin',duel?'測試賽回放':'動作練習');
  text('foot',duel?'用比賽引擎重跑的回合，並非上傳原片。':'練習姿勢沿用比賽骨架。選擇球員即可換人。');
  const jumping=!duel&&isJump(action);
  marks.hidden=!jumping&&!duel;
  $('comment').hidden=!marks.hidden;
  for(const [i,btn] of stops.entries()){
    const [id,label]=(duel?wallStops:soloStops)[i];
    btn.dataset.at=id;
    btn.textContent=duel&&shot==='miss'?(rescueStops[id]||label):label;
  }
  if(jumping)text('foot',action==='block'?'個人練習依身高及彈跳力送球。拖曳可看側面。':
    '緩衝看重心，下沉和回彈看球衣。數字為距觸球的幀數。');
  syncUrl();
}
function syncUrl(){
  const duel=active==='duel',url=new URL(location.href);
  const mode=duel?shot:action;
  url.searchParams.set('shot',mode);
  if(duel)url.searchParams.delete('player');else url.searchParams.set('player',key);
  if(reviewing(mode)){
    url.searchParams.set('after',offset);
    if(!duel && sideView!==null && mode===state.get('shot'))url.searchParams.set('side',sideView);
    else url.searchParams.delete('side');
  }else{
    url.searchParams.delete('after');url.searchParams.delete('side');
  }
  if(wide && (duel || isJump(mode)))url.searchParams.set('wide','1');else url.searchParams.delete('wide');
  if(!state.has('play'))url.searchParams.delete('play');
  if(wire)url.searchParams.set('lines','1');else url.searchParams.delete('lines');
  if(url.href!==location.href)history.replaceState(null,'',url);
  for(const use of document.querySelectorAll('use'))use.setAttribute('href',url.href.split('#')[0]+'#'+use.getAttribute('href').split('#').at(-1));
}
function describe(){
  const kind=tape.mode,hero=tape.keys[0],d=hero.d;
  const h=tape.meet.touch[0];
  const part=h.piece===20?'前臂':(h.hand?'右':'左')+(h.piece<12?'手指尖':h.piece<15?'手拇指':'手掌');
  const num=d.no+' 號 '+d.name;
  text('us',tape.score[0]);text('them',tape.score[1]);
  text('who',d.name);text('jersey',d.no);
  text('job',TEAMS[clubOf(hero.key)].short+' · '+d.pos);
  const lead=$('meet').querySelector('span');
  lead.textContent=kind==='miss'?'過網幀':kind==='serve'?'持球幀':kind==='stand'?'站定幀':'觸球幀';
  if(rounds[kind]){
    const hitter=tape.keys[2].d, other=tape.keys[1].d;
    text('visitor',TEAMS[rounds[kind].away||'iron'].short);
    text('result',hitter.no+' 號 '+hitter.name+' 扣球');
    if(kind==='miss'){
      text('summary','漏過　'+PLAYERS[tape.defense].name+' 後排撲救');
      text('foot','網前兩人都沒起跳。後排 '+tape.keys[3].d.no+' 號撲救。');
    }else{
      const outcome=tape.kind==='stuff'?'攔下':kind==='side'?'打手側彈':'擦手';
      text('summary',num+'　'+outcome);
      text('foot',d.no+' 號'+part+'觸球，'+other.no+' 號沒碰到。');
    }
  }else{
    text('result',TEAMS[clubOf(hero.key)].name+' · '+d.no+' 號');
    const spin=kind==='serve' && tape.f.some(f=>Math.abs(f.whirl.w)>0);
    const bounces=kind==='serve' && tape.f.filter((f,i)=>f.sole&&!tape.f[i-1]?.sole).length;
    text('summary',d.name+'　'+(kind==='stand'?drills.stand:spin?'雙手轉球':bounces?'發球前拍球':drills[kind]));
    const habit={
      i_cannon:'雙手靠近胸前，用掌心撥轉，收住再發。',
      lefty:'左手從上方帶過，接著在低處收住球。',
      c_queen:'雙臂往前送，在身前換手把球轉停。',
      f_dawn:'球舉到臉前，看著球縫轉動再煞住。'
    };
    text('comment',kind==='serve'?(habit[key]||(bounces?
      '看手掌下壓、球落地壓縮，再彈回掌邊。':'注意持球的高度和起手前的重心轉移。')):
      kind==='stand'?'收步後站穩。拖曳看側面，按碰撞線看屈膝角度。':
      kind==='dive'?'雙手合攏迎球，球離手後分開撐地。':
      kind==='set'?'在額頭前上方接球，左右手一起送出。':
      kind==='block'?'看雙臂越過網帶，收手後屈膝緩衝。':
      kind==='spike'?'看'+(d.lefty?'左':'右')+'臂後拉、伸展和觸球後的收勢。':
      kind==='tip'?'起跳後改用'+(d.lefty?'左':'右')+'手指腹，把球輕送過網。':
      '雙臂迎球，髖部下沉後撐起來。');
  }
}

async function load(){
  const id=++serial;
  if(tape && tape.mode!==(active==='duel'?shot:action))offset=0;
  start(false);choices();busy(true);loading.hidden=false;
  marks.disabled=true;
  for(const btn of stops){
    pressed(btn,false);
    delete btn.dataset.frame;
  }
  const bar=loading.querySelector('progress');
  bar.value=0;
  const mode=active==='duel'?shot:action;
  loading.querySelector('b').textContent=rounds[mode]?'正在重跑這一球':'正在準備球員動作';
  const keys=rounds[mode]?.keys||[key],models={};
  if(shell){scene.remove(shell.group);shell.dispose();shell=null;}
  if(tape){scene.remove(tape.scene);tape.dispose();tape=null;}
  text('result','');text('summary','');text('comment','');
  try{
    await Promise.all([loadMotion(),document.fonts.load('20px Vb'),document.fonts.load('24px Vn'),
      ...keys.map(async k=>models[k]=await loadModel(lookOf(k).style))]);
    if(id!==serial)return;
    let prev=0;
    const tick=async f=>{
      if(id!==serial)throw new Error('換場');
      bar.value=.15+.81*f;
      if(performance.now()-prev>24){
        await pauseForPaint();prev=performance.now();
        if(id!==serial)throw new Error('換場');
      }
    };
    const next=await capture(mode,key,p=>{
      const team=clubOf(p.key);
      const c=new Character(models[p.key],lookOf(p.key),kitOf(team,p.d,isLibero(team,p.key)),{height:p.d.h});
      c.view(1500,true);
      return c;
    },tick);
    if(id!==serial){next.dispose();return;}
    tape=next;
    scene.add(tape.scene);
    net.g.visible=!!rounds[mode]||mode==='block';
    describe();
    if(tape.phases){
      for(const btn of stops){
        const delta=frameAt(tape.phases[btn.dataset.at]);
        btn.dataset.frame=delta>0?'+'+delta:String(delta);
        btn.setAttribute('aria-label',btn.textContent+'，'+(mode==='miss'?'過網':rounds[mode]||mode==='block'?'觸球':'擊球')+(delta<0?'前':'後')+Math.abs(delta)+'幀');
      }
    }
    const flip=tape.keys[0].s<0?Math.PI:0;
    const side=tape.keys[0].d.lefty?1:-1;
    angle=flip+(wallAngles[mode]?.[0]??{block:-1.99,spike:side*.57,tip:side*1.02,receive:-.86,dive:-.94,set:-1.66,serve:.44,stand:-2.24}[mode]);
    tilt=wallAngles[mode]?.[1]??{block:.09,spike:-.1,tip:.05,receive:.14,dive:.26,set:.26,serve:.06,stand:.12}[mode];
    full=mode==='stand'||(wide&&!!tape.phases);zoom=1;yaw=angle;pitch=tilt;
    rate=mode==='stand'?1:.5;
    text('rate',rate+'×');
    time=tape.tc;
    reviewLink(mode);
    tools();render();
    bar.value=1;
    await pauseForPaint();
    if(id!==serial)return;
    busy(false);loading.hidden=true;marks.disabled=false;
    if(state.get('play')==='1'&&!reduced)start(true);
  }catch(error){if(id===serial)problem(error);}
}
function tools(){
  pressed($('shell'),wire);pressed($('wide'),full);
  const standing=tape?.mode==='stand';
  $('wide').querySelector('span').textContent=full?(standing?'看腿':'近景'):'全身';
  $('legend').classList.toggle('knees',standing);
  $('legend').hidden=!wire;
  document.querySelector('.hint').hidden=touched||!!tape?.phases;
  if(tape&&wire&&!shell){
    shell=new ShellView(tape);scene.add(shell.group);
  }
  if(shell)shell.group.visible=wire;
}
function render(){
  if(!tape||!cam)return;
  const mode=tape.mode;
  const segment=tape.show(time,cam),[a,b,u]=segment;
  if(wire&&shell){
    const distances=tape.distances(tape.inspect());
    const [left,right]=shell.show(distances);
    text('angles',(mode==='stand'?'屈膝':tape.keys[distances[0].index].d.no+' 號腕角')+'　左 '+left+'°　右 '+right+'°');
    text('gap',distances.map(h=>{
      const mm=Math.max(0,Math.round(h.gap*1000));
      const value=mm<10?mm+' mm':mm<1000?Math.round(mm/10)+' cm':(mm/1000).toFixed(2)+' m';
      return tape.keys[h.index].d.no+' 號 '+value;
    }).join('　'));
  }
  const p=tape.keys[0], isWall=!!rounds[mode], flip=p.s;
  const jumping=isJump(mode);
  const fov=profile&&!full?28:34;
  if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();}
  if(isWall){
    const bar=document.querySelector('.topline'),height=canvas.clientHeight;
    const top=(bar.offsetTop+bar.offsetHeight+5)/height;
    const bottom=wire?1-($('legend').offsetTop-4)/height:.035;
    frameWall(tape,cam,segment,yaw,pitch,full,zoom,top,bottom);
  }else{
    let w,ht;
    aim.lerpVectors(a.head[0],b.head[0],u);
    if(jumping){
      // After release, track the player rather than the now empty
      // contact point over her head. Ease off before the landing.
      const release=THREE.MathUtils.smoothstep(tape.t,tape.tc,tape.landing);
      aim.lerp(tape.centre,.24*(1-release));
      aim.y-=.14+.195*release;
      w=1.64;ht=1.88;
    }else if(mode==='receive'){
      aim.lerp(tape.centre,.33);aim.y-=.18;
      w=1.71;ht=1.63;
    }else if(mode==='dive'){
      aim.lerp(tape.centre,.40);
      w=1.92;ht=1.65;
    }else if(mode==='stand'){
      aim.lerpVectors(a.pelvis[0],b.pelvis[0],u);
      aim.y=.58*tape.ch[0].scale;w=1.06;ht=1.41*tape.ch[0].scale;
    }else if(mode==='serve'){
      aim.y-=.255;aim.z-=flip*.09;w=1.13;ht=1.34;
    }else{
      aim.lerp(tape.centre,.28);aim.y-=.16;
      w=1.39;ht=1.58;
    }
    if(full){
      aim.lerpVectors(a.pelvis[0],b.pelvis[0],u);
      aim.y=mode==='receive'?.89:mode==='dive'?.67:jumping?1.49:1.08;
    }
    if(profile&&!full){
      ribView(tape.ch[0],aim,direction,0);
      w=ht=.86*tape.ch[0].scale;
    }
    if(full&&mode==='stand'){
      aim.y=.943*tape.ch[0].scale;w=1.42;ht=2.38*tape.ch[0].scale;
    }else if(full&&jumping){
      const s=tape.ch[0].scale;
      aim.y=lerp(a.trackY,b.trackY,u);
      w=1.98*s;ht=2.89*s;
    }else if(full){w=1.98;ht=2.74;}
    const margin=jumping&&!profile ? clamp(48/canvas.clientHeight-.085,0,.16) : 0;
    const span=Math.max(ht/(1-margin),w/cam.aspect)/zoom;
    aim.y+=margin*span*.5;
    const r=span*.5/Math.tan(cam.fov*Math.PI/360);
    // Keep the ball and raised fingers below the in-canvas controls,
    // even on a short portrait display. Reserve space in the projection
    // instead of changing the camera angle partway through a swing.
    const cp=Math.cos(pitch);
    cam.position.set(Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp).multiplyScalar(r).add(aim);
    cam.lookAt(aim);
  }
  cam.updateMatrixWorld();
  renderer.render(scene,cam);
  const f=tape.f,min=f[0].t,dt=f.at(-1).t-min;
  const frac=clamp((time-min)/dt,0,1);
  $('seek').value=String(Math.round(1000*frac));
  $('seek').parentNode.style.setProperty('--pos',frac*100+'%');
  $('seek').parentNode.style.setProperty('--mark',(tape.tc-min)/dt*100+'%');
  const n=Math.round((tape.t-tape.tc)*1000);
  if(tape.phases){
    for(const btn of stops){
      const at=Math.abs(tape.phases[btn.dataset.at]-tape.t)<1/120;
      if(btn.getAttribute('aria-pressed')!==String(at))pressed(btn,at);
    }
    const delta=frameAt(tape.t);
    const cue=mode==='miss'?'過網':isWall||mode==='block'?'觸球':'擊球';
    const label=delta===0?(mode==='miss'?'過網幀':'觸球幀'):cue+(delta<0?'前 ':'後 ')+Math.abs(delta)+' 幀';
    if($('origin').textContent!==label)text('origin',label);
  }
  $('seek').setAttribute('aria-valuetext',n===0?'標記幀':(n>0?'後':'前')+Math.abs(n)+' 毫秒');
}
function step(d){
  if(!tape)return;
  start(false);
  if(rounds[tape.mode])return jump(atFrame(frameAt(tape.t)+d));
  const f=tape.f;
  const at=d<0?f.findLast(o=>o.t<tape.t-.0001)||f[0]:f.find(o=>o.t>tape.t+.0001)||f.at(-1);
  time=at.t;remember();render();
}
function start(on){
  playing=!!(on&&tape);
  cancelAnimationFrame(frame);
  $('go').querySelector('use').setAttribute('href',location.href.split('#')[0]+(playing?'#pause':'#play'));
  $('go').setAttribute('aria-label',playing?'暫停':'播放');
  if(!playing)return;
  const t=tape.f,start=t[0].t,end=t.at(-1).t;
  if(time>=end-.02||Math.abs(time-tape.tc)<.001)time=start;
  let last=performance.now();
  function next(stamp){
    if(!playing)return;
    time+=(stamp-last)*.001*rate;last=stamp;
    if(time>end+.45*rate)time=start;
    render();
    frame=requestAnimationFrame(next);
  }
  frame=requestAnimationFrame(next);
}
$('go').onclick=()=>{start(!playing);if(!playing)remember();};
$('back').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
function jump(t){
  if(!Number.isFinite(t))return;
  start(false);time=t;remember();render();
}
$('meet').onclick=()=>jump(tape?.tc);
for(const btn of stops)btn.onclick=()=>jump(tape?.phases?.[btn.dataset.at]);
$('rate').onclick=()=>{
  rate=rate===.5?1:rate===1?.25:.5;
  text('rate',rate+'×');
};
$('seek').oninput=()=>{
  if(!tape)return;
  start(false);
  time=lerp(tape.f[0].t,tape.f.at(-1).t,+$('seek').value*.001);
  render();
};
$('seek').onchange=remember;
$('shell').onclick=()=>{wire=!wire;tools();syncUrl();render();};
$('wide').onclick=()=>{
  full=!full;zoom=1;
  if(tape?.phases){wide=full;syncUrl();}
  tools();render();
};
$('reset').onclick=()=>{profile=false;yaw=angle;pitch=tilt;zoom=1;render();};
const distance=()=>{
  const [p,z]=pointer.values();
  return z?Math.max(1,Math.hypot(z.x-p.x,z.y-p.y)):0;
};
function turn(dx,dy){
  yaw+=dx;
  pitch=clamp(pitch+dy,-.65,1.28);
  touched=true;tools();render();
}
function magnify(z){
  zoom=clamp(z,.62,2.4);
  touched=true;tools();render();
}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  pointer.set(e.pointerId,{x:e.clientX,y:e.clientY});pinch=distance();
};
canvas.onpointermove=e=>{
  const p=pointer.get(e.pointerId);
  if(!p)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;
  p.x=e.clientX;p.y=e.clientY;
  if(pointer.size>1){
    const d=distance();if(pinch)magnify(zoom*d/pinch);
    pinch=d;
  }else turn(dx*4.6/canvas.clientWidth,dy*2.9/canvas.clientHeight);
};
canvas.onlostpointercapture=e=>pointer.delete(e.pointerId);
canvas.onwheel=e=>{e.preventDefault();magnify(zoom*Math.exp(-.0013*e.deltaY));};
canvas.onkeydown=e=>{
  const action={ArrowLeft:()=>turn(-.12,0),ArrowRight:()=>turn(.12,0),ArrowUp:()=>turn(0,.1),
    ArrowDown:()=>turn(0,-.1),' ':()=>start(!playing),'+':()=>magnify(zoom*1.1),'-':()=>magnify(zoom/1.1)}[e.key];
  if(action){action();e.preventDefault();}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)start(false);});
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
  if(active===b.dataset.mode)return;
  active=b.dataset.mode;load();
};
for(const b of document.querySelectorAll('[data-shot]'))b.onclick=()=>{
  if(shot===b.dataset.shot)return;
  shot=b.dataset.shot;load();
};
$('club').onchange=()=>{key=TEAMS[$('club').value].six[0];roster($('club').value);load();};
$('name').onchange=()=>{key=$('name').value;load();};
$('action').onchange=()=>{action=$('action').value;load();};
try {init();load();}catch(e){problem(e);}
