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
  const dt=1/24,z=p.z,clock=m.t,events=[];
  let contact=0,lines=0,hip=0,low=Infinity,peak=0,eyes=0,caught=false;
  a.onPush=()=>events.push('push');
  a.onBall=()=>events.push('floor');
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
    if(S.drib===.5)assert(Math.abs(b.y-BALL_R)<.001,key+' floor');
    hip=Math.max(hip,c.wp[0].y);low=Math.min(low,c.wp[0].y);
    peak=Math.max(peak,b.y);
    if(b.y>p.d.h)eyes=Math.max(eyes,new THREE.Vector3(0,0,1).applyQuaternion(c.wq[5]).y);
    assert.equal(m.t,clock);
    assert.equal(p.z,z);
  }
  console.log(key,events,contact,lines,hip-low,peak,eyes,caught);
  assert.deepEqual(events,['push','floor','push','floor']);
  assert(contact>=2 && lines>=4);
  if(two)assert(hip-low>.14);
  if(high)assert(caught && peak>p.d.h+.22 && eyes>.2);
  assert.equal(m.ball.held,p);
  m.update(dt);
  assert.notEqual(z,p.z);
  m.rally++;beginService(m);assert.equal(m.serviceBeat,null);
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
      gapMax=Math.max(gapMax,Math.abs(gap(c,0,b)),Math.abs(gap(c,1,b)));
      rub++;
    }
  }
  console.log('hand',key,toss,free,catchGap,rub,hi-lo,gapMax,peak);
  if(key==='setter'||key==='i_violet'){
    assert.equal(toss,3,key);
    assert(free>.16 && catchGap<.004,key+' toss');
  }
  if(key!=='setter'){
    assert(rub>=28 && hi-lo>=2.2,key+' seam');
    assert(gapMax<.008,key+' grip');
  }
  assert(peak<10,key+' premature launch');
  c.free();
}
