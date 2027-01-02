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
import { displayBall } from '../js/contact.js';
import { Director } from '../js/camera.js';
import { Match } from '../js/sim.js';
import { touchBall } from '../js/ink7.js';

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
for(const [turn,button,fps,wait,expected,opponent] of [
  [1,'hit',60,2.52,2], [3,'tip',30,2.28,2],
  [3,'hit',60,1.45,1], [1,'tip',60,1.26,1],
  [2,'hit',30,1.67,2], [0,'tip',60,2.58,0],
  [1,null,30,0,0,'iron'], [1,null,30,0,0,'bolt'], [1,null,30,0,1,'crown']
]){
  const m=new Match({human:0,seed:opponent?1:79,level:'normal',away:opponent||'iron',turn,target:3});
  const p=m.server, look=lookOf(p.key), side=Number(!!p.d.lefty);
  const rig=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
  const a=new Animator(rig,p), dt=1/fps;
  const views=button ? [[360,640],[390,844],[844,390]].map(([w,h])=>{
    const cam=new THREE.PerspectiveCamera(44,w/h,.05,70);
    const d=new Director(cam,m,{shake:0},new Map([[p,rig]]));
    d.shot('serveUs',{p},true);
    return d;
  }) : [];
  a.seed=.3;
  a.placeFeet();
  let bounces=0, hit=false, hands=0, maxGap=0, maxStep=0, last=null;
  a.onBall=q=>{assert.equal(q.y,BALL_R); bounces++;};
  const strikes=[], peaks=[0,0], plants=new Map(), gait=[], beats=[];
  let maxSlip=0, maxLaunch=0, lastToes, waitZ;
  a.onStep=(speed,pos)=>{
    if(p.act.k==='serve' && p.act.style==='jump' && !p.air) {
      strikes.push((pos.x-p.x)*p.s>0 ? 'R':'L');
      beats.push(m.rt);
    }
  };
  for(let i=0;i<fps*6;i++){
    if(button && i===Math.round(wait*fps)){
      m.down(0,button==='tip'?'d':null);m.up();
    }
    if(m.beat&&!m.beat.done&&m.realLeft(m.beat)<=0){
      m.down();m.up();
    }
    const start=m.t;
    m.update(dt);
    const b=m.ball, raw=[b.x,b.y,b.z];
    a.update(m.t,m.t-start,dt,m,b);
    assert.deepEqual([b.x,b.y,b.z],raw);
    if(a.grip?.action && a.finalArms)for(const [k,j] of [[0,7],[1,14]]){
      const visible=v.subVectors(rig.wp[j+2],rig.wp[j]);
      assert(visible.distanceTo(a.finalArms[k].position)<1e-6,'the toss must end at the rendered wrist');
    }
    if(m.state==='serveWait')waitZ=rig.wp[0].z;
    if(p.act.k==='serve' && p.act.style==='jump' && (!p.air || m.t-p.air.t0<.075)){
      const toes=[rig.wp[23],rig.wp[27]];
      if (!p.air && a.runup) {
        const pelvis=rig.wp[0], head=rig.wp[5];
        const reach=arm=>p.s*(rig.wp[arm+2].z-rig.wp[arm].z);
        gait.push({u:a.runup.u,z:pelvis.z,t:m.rt,height:pelvis.y,
          lean:p.s*(pelvis.z-head.z),reach:Math.min(reach(7),reach(14))});
      }
      for(const [j,toe] of toes.entries()){
        if(!p.air) {
          peaks[j]=Math.max(peaks[j],toe.y);
          assert(toe.z*p.s>9,'jump server must plant outside the end line');
          if(a.feet[j].lock){
            if(plants.has(j)) maxSlip=Math.max(maxSlip,plants.get(j).distanceTo(toe));
            else plants.set(j,toe.clone());
          }else plants.delete(j);
        }else if(lastToes) {
          maxLaunch=Math.max(maxLaunch,Math.abs(toe.z-lastToes[j])*fps);
        }
      }
      lastToes=toes.map(t=>t.z);
    }
    const e=m.ev.find(e=>e.type==='serve');
    if(e){
      const impact=displayBall(touchBall(b,rig,e,BALL_R),[rig]);
      const miss=gap(rig,1-side,impact);
      assert(Math.abs(miss)<.002, p.key+' serve missed striking palm');
      assert.equal(bounces,expected);
      if(button==='hit' || !button && m.serveStyle==='jump'){
        console.log(p.key,'approach',strikes.join(''),'max planted slip mm',(maxSlip*1000).toFixed(2));
        assert.equal(strikes.join(''),p.d.lefty ? 'LRLR':'RLRL');
        assert(Math.min(...peaks)>.13);
        assert(maxSlip<.005,'server slid on a planted foot');
        assert(maxLaunch<7);
        // The gameplay root travels steadily. Measure acceleration on
        // the visible pelvis and keep the arms behind the last stride.
        const at=u=>gait.reduce((a,b)=>Math.abs(b.u-u)<Math.abs(a.u-u)?b:a);
        const pace=(a,b)=>p.s*(a.z-b.z)/(b.t-a.t);
        const run=p.s*(waitZ-gait.at(-1).z);
        assert(run>4.25 && run<5.65, p.key+' short or excessive sprint '+run);
        assert(Math.abs(waitZ)<15.20, p.key+' reached the back boards');
        const early=pace(at(.21),at(.46)), late=pace(at(.65),at(.88));
        console.log(p.key,'pace m/s',early.toFixed(2),late.toFixed(2),'backswing m',at(.69).reach.toFixed(2));
        assert(late>1.55*early,'run-up should accelerate before planting');
        assert(beats[3]-beats[2]<.70*(beats[1]-beats[0]),'slow closing step');
        assert(at(.69).reach>.25*rig.scale,'both arms should swing back');
        assert(at(.73).lean>.14*rig.scale,'torso should lean into the run');
        assert(at(.97).height-at(.81).height>.10*rig.scale,'rise out of plant');
      }else assert.equal(strikes.length,0);
      assert(maxGap<.003, p.key+' lost the ball while waiting');
      assert(maxStep<9, p.key+' discontinuous toss');
      console.log(p.key,button||m.serveStyle,fps,'bounces',bounces,'hold / strike gap mm',
        (maxGap*1000).toFixed(2),(miss*1000).toFixed(2));
      hit=true;
      break;
    }
    if(b.held || m.t<b.path?.t0) assert(a.serveBall);
    const q=a.serveBall;
    if(b.held) for(const d of views){
      d.update(dt,m.t-start);
      if(m.state!=='serveWait' || a.S.dribW) continue;
      const v=q.clone().project(d.cam);
      const palm=rig.wp[side?16:9].clone().project(d.cam);
      // NDC, including a margin for the radius of the volleyball.
      for(const {x,y} of [v,palm]){
        assert(Math.abs(x)<.85 && y>-.46 && y<.60,
          [p.key,d.cam.aspect,x,y].join(' '));
      }
    }
    if(q){
      assert(q.y>=BALL_R && Number.isFinite(q.x+q.y+q.z));
      if(last) maxStep=Math.max(maxStep,last.distanceTo(q)*fps);
      last=q.clone();
      if(b.held && !a.S.dribW){
        // From the baseline the original midpoint was hidden by the spine.
        assert((q.x-p.x)*p.s*(side?1:-1)>.22*rig.scale);
        maxGap=Math.max(maxGap,Math.abs(gap(rig,side,q)));
        hands++;
      }
    }
    m.ev.length=0;
  }
  assert(hit && hands>0);
  rig.free();
}

// Use each player's actual rig, including reserves, through the last stretch
// of a walk and an uninterrupted wait. This is a motion test: in competitive
// rotation the libero still replaces a back-row middle and cannot serve.
import { HABIT } from '../js/own.js';
import { prepareServe, SERVE_ROUTINES } from '../js/serve-routines.js';
assert.deepEqual(Object.keys(SERVE_ROUTINES),Object.keys(PLAYERS));
assert.equal(new Set(Object.values(SERVE_ROUTINES).map(r=>JSON.stringify(r))).size,59);
// One complete floor sample for every dribble, even on slower devices.
// Freezing on a floor sample must preserve both phase and hand pressure.
for(const fps of [15,20,24,30,60,120]) for(const [key,r] of Object.entries(SERVE_ROUTINES)) {
  const a={t:0,p:{key,act:{}}};
  let last=0, contacts=0;
  for(let i=0;i<fps*4;i++) {
    a.t=i/fps;
    const S={drop:0};
    prepareServe(a,S,1/fps);
    if(S.drib===.5 && last<.5){
      contacts++;
      const paused={drop:0};
      prepareServe(a,paused,0);
      assert.equal(paused.drib,S.drib);
      assert.equal(paused.press,S.press);
    }
    last=S.drib||0;
  }
  assert.equal(contacts,r.beats.length,key+' floor at '+fps);
}
let walk=0,stand=0,peak=0;
for(const [key,d] of Object.entries(PLAYERS)){
  const r=SERVE_ROUTINES[key];
  assert(HABIT[key].includes(r.cue),key+' uses her own gestures');
  const look=lookOf(key), side=Number(!!d.lefty);
  const m=new Match({human:0,seed:79,level:'normal',away:'iron',turn:1,target:3});
  const p=m.server;
  p.key=key; p.d=d; p.z=2.4; p.yaw=0; p.goal.spd=3.9;
  const c=new Character(await loadModel(look.style),look,kit,{height:d.h});
  const a=new Animator(c,p),dt=1/30;
  a.ph=.32; a.seed=.31; a.placeFeet();
  let onWay=0,atLine=0,hand=0,arm=0,high=0,low=Infinity,last;
  a.onBall=q=>{assert.equal(q.y,BALL_R); if(a.S.carry) onWay++;else atLine++};
  for(let i=0;i<190;i++) {
    const t=m.t;
    m.update(dt);
    a.update(m.t,m.t-t,dt,m,m.ball);
    const q=a.serveBall,h=a.serveContact;
    if(last) peak=Math.max(peak,last.distanceTo(q)/dt);
    last=q.clone();
    assert(q.y>=BALL_R && Number.isFinite(q.x+q.y+q.z));
    assert(Math.abs(Math.hypot(h.nx,h.ny,h.nz)-1)<1e-5);
    if(h.hand>.85) hand++;
    if(a.S.prep?.cue?.w>.86) arm++;
    if(!a.S.carry && a.S.stand){
      // Neither ankle should remain across the other after a half turn.
      axis.set(1,0,0).applyQuaternion(c.wq[0]).setY(0).normalize();
      assert(v.copy(c.wp[22]).sub(c.wp[26]).dot(axis)>.09*a.s,key+' pivot');
    }
    if(!a.S.dribW){
      assert(Math.abs(gap(c,side,q))<.003,key+' grip');
      high=Math.max(high,q.y);low=Math.min(low,q.y);
    }
    m.ev.length=0;
  }
  assert.equal(onWay,r.walk,key+' approaching');
  assert.equal(atLine,r.beats.length,key+' on line');
  assert(hand>=onWay+atLine && arm>4 && high-low>.035,key+' cues');
  walk+=onWay;stand+=atLine;
  c.free();
}
assert(peak<10,'discontinuous carry');
console.log('59 preparations',walk,'walking /',stand,'stationary bounces, top speed',peak.toFixed(2));
