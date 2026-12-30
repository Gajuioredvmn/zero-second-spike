// Run the real player rig without a GPU. Only texture loading is stubbed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();
import { PLAYERS, BALL_R } from '../js/config.js';
import { Match } from '../js/sim.js';

// Exercise both hands and both types of serve through the real input path.
// Measure against the posed fingers, including zero-length wrist capsules.
const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
const axis=new THREE.Vector3(), v=new THREE.Vector3();
function gap(rig,k,ball){
  const {a,b,r}=rig.handPieces(k);
  let min=Infinity;
  for(let i=0;i<a.length;i++){
    v.subVectors(ball,a[i]);
    axis.subVectors(b[i],a[i]);
    const t=THREE.MathUtils.clamp(v.dot(axis)/(axis.lengthSq()||1),0,1);
    min=Math.min(min,v.addScaledVector(axis,-t).length()-r[i]-BALL_R);
  }
  return min;
}
import {beginService,rememberPoint,servicePause} from '../js/serve-routines.js';
import {RushInk} from '../js/rush.js';
import {Director} from '../js/camera.js';
const cam=new THREE.PerspectiveCamera(55,.5,.03,80);
const ink=new RushInk(new THREE.Scene());
cam.position.set(1.5,1.6,8);
function prepare(key,team,tense=false){
  const m=new Match({human:0,seed:79,level:'normal',away:'iron',turn:1,target:11});
  m.serving=team;m.placeForServe(true);
  const p=m.server, d=PLAYERS[key];
  p.key=key;p.d=d;p.x=1;p.z=3.6*p.s;p.yaw=Math.atan2(p.goal.x-p.x,p.goal.z-p.z);
  m.rally=5;m.lastWin=team;m.score=[6,6];m.score[team]=tense?3:8;
  m.streak[1-team]=tense?3:1;
  rememberPoint(m,{win:1-team,rally:1});
  m.streak[1-team]=0;m.streak[team]=tense?1:3;
  rememberPoint(m,{win:team,by:p,rally:4});
  return m;
}
async function make(m){
  const p=m.server,look=lookOf(p.key);
  const c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
  const a=new Animator(c,p);a.seed=.32;a.ph=.33;a.placeFeet();return a;
}
for(const [key,team,tense,two,high] of [
  ['ace',0,true,true,true], ['quick',0,false,false,false],
  ['i_wave',1,true,false,false], ['i_cannon',1,false,true,true],
  ['lefty',0,true,false,false], ['tower',0,true,true,false]
]){
  const m=prepare(key,team,tense),p=m.server,a=await make(m),c=a.c;
  beginService(m);
  const beat=m.serviceBeat;
  assert(beat && beat.tense===tense && beat.two===two && beat.high===high,key);
  const dt=1/24,z=p.z,clock=m.t,events=[],travel=[];
  let foot;
  let contact=0,lines=0,hip=0,low=Infinity,peak=0,eyes=0,caught=false;
  a.onPush=()=>events.push('push');
  a.onBall=q=>{
    events.push('floor');
    foot=q;
    travel.push(p.s*(p.z-z));
    assert(Math.hypot(p.vx,p.vz)>1.1,key+' stopped for a bounce');
  };
  while(servicePause(m,dt)){
    a.update(m.t,dt,dt,m,m.ball);
    const b=a.serveBall,S=a.S;
    ink.clear();
    if(S.stroke)ink.dribble(c,S,a.left?-1:1,dt,cam);
    if(ink.n){assert(S.stroke.hit);lines++}
    if(S.press>.75 || S.trackUp!=null && S.press>.60){
      assert(Math.abs(gap(c,+a.left,b))<.006,key+' palm');
      if(two)assert(Math.abs(gap(c,+!a.left,b))<.006,key+' other palm');
      if(S.trackUp!=null) caught=true;
      contact++;
    }
    if(S.drib===.5){
      assert(Math.abs(b.y-BALL_R)<.001,key+' floor');
      if(foot)assert(b.distanceTo(foot)<.006,key+' footprint');
      foot=null;
    }
    hip=Math.max(hip,c.wp[0].y);low=Math.min(low,c.wp[0].y);
    peak=Math.max(peak,b.y);
    if(b.y>p.d.h)eyes=Math.max(eyes,new THREE.Vector3(0,0,1).applyQuaternion(c.wq[5]).y);
    assert.equal(m.t,clock);
    assert.equal(S.drop,0,key+' squat');
  }
  console.log(key,events,contact,lines,hip-low,peak,eyes,caught);
  assert.deepEqual(events,['push','floor','push','floor']);
  assert(contact>=2 && lines>=4);
  assert(travel[0]>.65 && travel[1]-travel[0]>.55 && p.s*(p.z-z)>travel[1]+.25);
  assert(hip-low<.14,key+' dropped hips');
  if(high)assert(caught && peak>p.d.h+.22 && eyes>.2);
  assert.equal(m.ball.held,p);
  m.update(dt);
  assert.notEqual(z,p.z);
  m.rally++;beginService(m);assert.equal(m.serviceBeat,null);
  p.z=z;
  m.rally++;beginService(m);m.serviceBeat.skip=true;
  assert(!servicePause(m,dt));
  c.free();
}
const quiet=prepare('setter',0,true);
beginService(quiet);
assert.equal(quiet.serviceBeat,null);
for(const [key,team] of [['setter',0],['i_violet',1],['ace',0],['i_cannon',1],['lefty',0]]){
  const m=prepare(key,team),p=m.server,a=await make(m),c=a.c,dt=1/30;
  m.rally=key==='lefty'?4:5;
  if(key==='ace')m.rally=4;
  if(key==='i_violet')m.rally=4;
  p.x=p.goal.x;p.z=2.6*p.s;p.yaw=team?Math.PI:0;
  if(team)m.brain[1].serveStyle=()=> 'jump';
  let toss=0,free=0,rub=0,gapMax=0,lo=9,hi=-9,air=false,catchGap=0,peak=0,last;
  let coast=0,open=0,stop=0,driveGap=0,velocity=0,prior=0;
  for(let n=0;n<182;n++){
    if(m.state==='serveWait'&&!team&&m.t-m.stT>1.62)m.press('hit');
    if(m.state==='toss' && m.t>=p.act.rel)break;
    m.update(dt);a.update(m.t,dt,dt,m,m.ball);
    const S=a.S,b=a.serveBall;
    if(!b)break;
    if(last)peak=Math.max(peak,last.distanceTo(b)/dt);
    last=b.clone();
    if(S.lob){
      if(S.lob.air>.14) {air=true;free=Math.max(free,gap(c,+a.left,b))}
      if(air && S.lob.air===0){toss++;air=false;catchGap=Math.max(catchGap,Math.abs(gap(c,+a.left,b)))}
    }
    if(S.turnBall && S.dribW>.99){
      const angle=a.serveContact.seam;lo=Math.min(lo,angle);hi=Math.max(hi,angle);
      const {speed,phase,release}=S.turnBall;
      const drive=gap(c,+!a.left,b),support=gap(c,+a.left,b);
      gapMax=Math.max(gapMax,Math.abs(support));
      driveGap=Math.max(driveGap,Math.abs(drive-.038*release));
      assert((a.left?1:-1)*(angle-prior)>=-1e-8,key+' reversed');
      velocity=Math.max(velocity,Math.abs(angle-prior)/dt);
      if(release>.98 && drive>.028)open++;
      if(speed>25)coast++;
      if(phase===1 && prior===angle)stop++;
      prior=angle;
      rub++;
    }
  }
  console.log('hand',key,toss,free,catchGap,rub,hi-lo,gapMax,peak);
  if(key==='setter'||key==='i_violet'){
    assert.equal(toss,3,key);
    assert(free>.16 && catchGap<.004,key+' toss');
  }
  if(['i_cannon','lefty'].includes(key)){
    console.log('drive',key,coast,open,stop,driveGap,velocity);
    assert(rub>=28 && hi-lo>6*Math.PI && velocity>27,key+' seam');
    assert(coast>10 && open>6 && stop>5,key+' release and catch');
    assert(gapMax<.006 && driveGap<.006,key+' grip');
  }
  else assert.equal(rub,0,key+' unexpected spin');
  assert(peak<10,key+' premature launch');
  c.free();
}

// Project the displayed ball, including the waist-to-floor travel that
// doesn't exist in m.ball. Check both baselines and both phone orientations.
for(const [key,team,tense,round,spins] of [
  ['i_goggle',1,true,6,false], ['i_wave',1,true,5,false],
  ['i_cannon',1,true,4,false], ['i_cannon',1,false,5,true],
  ['ace',0,true,4,false], ['lefty',0,true,4,true]
]){
  const m=prepare(key,team,tense),p=m.server,dt=1/30;
  m.rally=round;
  p.x=team ? 1.58 : -1.58;
  p.z=p.s*3.7;
  p.yaw=Math.atan2(p.goal.x-p.x,p.goal.z-p.z);
  const a=await make(m);
  const shots=[.45,.577,1.9,.577].map((aspect,i)=>{
    const cam=new THREE.PerspectiveCamera(50,aspect,.02,125);
    const dir=new Director(cam,m,{shake:i===3 ? 1 : 0},new Map([[p,a.c]]));
    dir.shot(team?'serveThem':'serveUs',{p},true);
    dir.cutNow=true;
    return {dir,cam,previous:cam.position.clone(),rotation:cam.quaternion.clone()};
  });
  beginService(m);
  let edge=0,spin=0;
  for(let i=0;i<330;i++){
    const t=m.t,walking=servicePause(m,dt);
    if(!walking)m.update(dt);
    if(m.state==='toss')break;
    const step=walking ? dt : m.t-t;
    a.update(m.t,step,dt,m,m.ball);
    const q=a.serveBall,contact=a.serveContact;
    const b={...m.ball,x:q.x,y:q.y,z:q.z,serveContact:contact};
    if(contact.turn?.speed>25)spin++;
    for(const {dir,cam,previous,rotation} of shots){
      dir.kick=dir.fx.shake;
      dir.update(dt,step,b);
      dir.keep();
      const centre=q.clone().project(cam);
      const r=BALL_R/(cam.position.distanceTo(q)*Math.tan(cam.fov*Math.PI/360));
      edge=Math.max(edge,Math.abs(centre.x)+r/cam.aspect,Math.abs(centre.y)+r);
      assert(Math.abs(centre.z)<1,key+' ball behind lens');
      if(i){
        assert(cam.position.distanceTo(previous)<12.01*dt,key+' camera jump');
        assert(cam.quaternion.angleTo(rotation)<2.91*dt,key+' camera snap');
      }
      previous.copy(cam.position);
      rotation.copy(cam.quaternion);
    }
    const ref=shots[1].cam,impact=shots[3].cam;
    assert(ref.position.distanceTo(impact.position)<1e-6,key+' shake');
    assert(ref.quaternion.angleTo(impact.quaternion)<1e-6,key+' kick');
    if(!team && m.state==='serveWait' && m.t-m.stT>1.9)m.press('hit');
  }
  console.log('serve view',key,round,edge.toFixed(3),spin);
  assert.equal(m.state,'toss');
  assert.equal(spin>10,spins,key+' missing spin or wrong habit');
  assert(edge<.99,key+' cropped ball '+edge);
  a.c.free();
}

// Sample the deformed fingers through every opening roll. The support
// palm must stay on the ball while the other hand releases and catches.
async function inspectSpin(key,fps){
  let maxWrist=0;
  const team=key.includes('_')?1:0;
  const m=prepare(key,team), p=m.server, dt=1/fps;
  p.x=p.goal.x;p.z=p.goal.z;p.yaw=team?0:Math.PI;p.act.opening=true;m.rally=0;
  const a=await make(m),c=a.c,sc=a.s*c.headFit;
  let error=0, lift=-Infinity, low=0,high=0, spin=0;
  for(let n=0;n<fps*2.5;n++){
    m.update(dt); a.update(m.t,dt,dt,m,m.ball);
    const turn=a.S.turnBall,b=a.serveBall;
    if(turn)assert(a.armsClear(),key+' elbow through shirt at '+n);
    if(!turn || !b || a.S.dribW<.99)continue;
    if(turn.speed>0)spin++;
    const head=new THREE.Vector3(0,.122*sc,-.002*a.s).applyQuaternion(c.wq[5]).add(c.wp[5]);
    assert(b.distanceTo(head)>.124*sc+BALL_R+.06,key+' ball too close to face');
    lift=Math.max(lift,(b.y-head.y)/sc);
    for(const [sd,h,k] of [[1,9,0],[-1,16,1]]){
      const arm=new THREE.Vector3().subVectors(c.wp[h],c.wp[h-1]);
      const tan=new THREE.Vector3(sd,0,0).applyQuaternion(c.wq[h]);
      const angle=arm.angleTo(tan)*180/Math.PI;
      maxWrist=Math.max(maxWrist,angle);
      assert(angle<43,key+' bent wrist '+h+' at '+n+'/'+fps+' angle '+angle);
      const target=sd===turn.hand?.038*turn.release:0;
      error=Math.max(error,Math.abs(gap(c,k,b)-target));
      assert(gap(c,k,head)+BALL_R>.124*sc+.035,key+' hand in face');
    }
    const dy=c.wp[9].y-c.wp[16].y;
    low=Math.min(low,dy);high=Math.max(high,dy);
  }
  assert(spin>.46*fps && error<.002,key+' spin contact error '+error);
  if(key==='f_dawn')assert(lift>-.275 && lift<-.19,'ball below eyes');
  if(key==='lefty')assert(high>.21 && low>-.01,'left above right');
  console.log(key,fps,'spin grip error mm',(error*1000).toFixed(2),'wrist angle',maxWrist.toFixed(2));
  c.free();
}

for(const key of ['i_cannon','lefty','c_queen','f_dawn'])
  for(const fps of process.env.FULL?[20,24,30,60,120]:[60])await inspectSpin(key,fps);

// Force both emotional contexts through the real preference table. Some
// players deliberately never use a hard bounce. Check every player who
// does, including single-hand, two-hand and high catches on either end.
if(process.env.FULL){
  const active=new Set(),fore=new THREE.Vector3(),finger=fore.clone();
  const frames={};let both=0,single=0,high=0,worst=0,maxTurn=0;
  let i=0;
  for(const fps of [20,24,30,60,120]){
    frames[fps]=0;
    for(const key of Object.keys(PLAYERS)){
      const team=i++%2;
      for(const tense of [false,true]){
        const m=prepare(key,team,tense);
        if(!tense){
          m.streak[team]=4;
          rememberPoint(m,{win:team,by:m.server,rally:4});
        }
        beginService(m);
        if(!m.serviceBeat)continue;
        active.add(key);
        const beat=m.serviceBeat,a=await make(m),c=a.c,dt=1/fps;
        const players=beat.two?[0,1]:[+a.left];
        const label=[key,team,fps,tense?'reset':'celebrate'].join('/');
        try{
          while(servicePause(m,dt)){
            a.update(m.t,dt,dt,m,m.ball);
            const S=a.S;
            if(!(S.press>.75 || S.trackUp!=null && S.press>.60))continue;
            assert.equal(S.drop,0,label+' power must come from the arm');
            for(const k of players){
              const h=k?16:9;
              const d=gap(c,k,a.serveBall);
              fore.subVectors(c.wp[h],c.wp[h-1]);
              finger.set(k?-1:1,0,0).applyQuaternion(c.wq[h]);
              const turn=fore.angleTo(finger)*180/Math.PI;
              assert(d>=-.0001&&d<.002,label+' palm '+h+' at '+a.t+' gap '+d);
              assert(turn<38,label+' wrist '+h+' at '+a.t+' angle '+turn);
              maxTurn=Math.max(maxTurn,turn);worst=Math.max(worst,d);
              if(beat.two)both++;else single++;
              if(S.trackUp!=null)high++;
              frames[fps]++;
            }
          }
        }finally{c.free();}
      }
    }
  }
  assert(active.size>50&&high>0&&both>0&&single>0);
  console.log('Power bounce',active.size,'servers',frames,'max gap mm',worst*1000,'max wrist angle',maxTurn);
}

// Interrupt an actual dribble or spin with each service button. Merely
// checking the idle pose and final strike misses a wrist snapping through
// the rebound or the spare hand ejecting the ball for a single frame.
async function interruptServe(key,team,fps,delay,button){
  const m=new Match({human:team,seed:79,level:'normal',away:'iron',turn:1,target:11});
  m.serving=team;
  m.placeForServe(true);
  const p=m.server;
  p.key=key;p.d=PLAYERS[key];p.yaw=team?0:Math.PI;
  m.rally=4;
  const spinning=['i_cannon','c_queen','f_dawn','lefty'].includes(key);
  if(spinning)p.act.opening=true;
  const a=await make(m),c=a.c,k=+a.left,h=k?16:9;
  const id=[key,team,fps,delay,button].join('/'),dt=1/fps;
  const ball=new THREE.Vector3(),palm=ball.clone(),last=ball.clone();
  let wait=0,rel=null,close=Infinity,top=0,swing=0,startHeight=Infinity;
  let lastRise=0,reverse=0;
  const jump=button==='hit';
  try{
    for(let n=0;n<fps*5;n++){
      if(m.state==='serveWait' && ++wait===delay+1){
        if(!delay&&spinning)assert(a.S.turnBall,id+' spin');
        startHeight=ball.y;
        m.press(button);
        assert.equal(p.act.style,jump?'jump':'float',id);
        rel=p.act.rel;
        assert(Math.abs(rel-m.t-(jump?.20:.34))<1e-8,id+' release timing');
      }
      const t=m.t;
      m.update(dt);
      a.update(m.t,m.t-t,dt,m,m.ball);
      const centre=a.serveBall;
      assert(centre && centre.y>=BALL_R-1e-6,id+' missing ball '+n);
      palm.subVectors(c.wp[h],c.wp[h-2]);
      if(rel!=null){
        const lag=m.t-rel;
        top=Math.max(top,ball.distanceTo(centre)/dt);
        const rise=centre.y-ball.y;
        if(lastRise*rise<0)reverse=Math.max(reverse,Math.min(Math.abs(rise),Math.abs(lastRise)));
        lastRise=rise;
        if(lag>=-.068&&lag<=0)close=Math.min(close,Math.abs(gap(c,k,centre)));
        if(lag>dt*.45)swing=Math.max(swing,last.distanceTo(palm)/dt);
        if(lag>.30)break;
      }
      last.copy(palm);ball.copy(centre);m.ev.length=0;
    }
    assert(rel!=null && close<.002,id+' toss grip '+close);
    assert(top<11,id+' ball discontinuity '+top);
    assert(reverse<.028,id+' bouncing between hands '+reverse);
    assert(swing<6.5,id+' abrupt backswing '+swing);
    return {top,swing,startHeight};
  }finally{c.free();}
}

let peakThrow=0,peakSwing=0,interrupts=0,atFloor=0;
const starts=[
  ['ace',0,30,[0,12,15,18]], ['ace',1,60,[28,30]], ['quick',1,30,[12]],
  ['lefty',0,60,[0]], ['f_dawn',1,30,[0]], ['t_sail',1,24,[10]]
];
if(process.env.FULL){
  starts.push(['ace',0,20,[8,10]],['ace',1,24,[12]],['ace',0,120,[56,58,60]]);
  for(const key of ['lefty','i_cannon','c_queen','f_dawn']){
    starts.push([key,0,120,[0,1]],[key,1,60,[0,4,12]]);
  }
}
for(const [key,team,fps,delays] of starts){
  for(const delay of delays)for(const button of ['hit','tip']){
    const {top,swing,startHeight}=await interruptServe(key,team,fps,delay,button);
    peakThrow=Math.max(peakThrow,top);peakSwing=Math.max(peakSwing,swing);
    if(startHeight<=BALL_R+.001)atFloor++;
    interrupts++;
  }
}
assert(atFloor>=2,'missing rebound at floor level');
console.log('Interrupted serves',interrupts,'from floor',atFloor,'peak m/s',peakThrow,peakSwing);
