// Measure the animated high-detail shirt, not the solver coefficients.
// A loose support used to neutralize the compliance slider. A rigid
// translation also passed an excursion test while the width never changed.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {lookOf,PLAYERS} from '../js/looks.js';
import {fresh,dress} from '../js/career.js';
import {loadMotion} from '../js/motion.js';
import {StudioPose} from '../js/studio-view.js';
import {clothPoint,Surface} from './cloth-surface.mjs';
import {fitVolume} from '../js/soft-volume.js';
import {panelProbe} from './landing-sample.js';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(_,ok)=>ok(new T.Texture());
await loadMotion();
dress({...fresh(),no:11});
const V=()=>new T.Vector3(), kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const mm=x=>Math.round(1000*x);
const span=xs=>Math.max(...xs)-Math.min(...xs);
const peak=xs=>xs.indexOf(Math.max(...xs));
async function sample(key,softness,move,fps=60){
  const look=lookOf(key,{size:100,tension:-100,softness,waist:100,hips:100});
  const c=new Character(await loadModel(look.style),look,kit,{height:PLAYERS[key].h});
  const actor=new StudioPose(c,key);
  for(let j=0;j<20;j++)actor.step(1/60);
  const A=c.layers[1][1].attributes, P=A.position;
  const front=new Surface(c).ids.filter(i=>A.aX.getX(i)===28&&P.getZ(i)>.03);
  function measure(x,y){
    let id, best=Infinity;
    for(const i of front){
      const error=(P.getX(i)-x)**2+(P.getY(i)-c.restFit-y)**2;
      if(error<best){best=error;id=i;}
    }
    assert(best<.0005,key+' missing front sample');
    const pre=V(), post=V(), world=V();
    clothPoint(c,id,post,A,pre);
    const start=post.clone();
    return ()=>{
      // A pre-skin sample isolates the knit from the whole body's jump.
      clothPoint(c,id,post,A,pre);
      clothPoint(c,id,world,A);
      return {x:post.x-start.x,y:post.y-start.y,z:post.z-start.z,sceneX:world.x};
    };
  }
  const face=measure(.069,0), top=measure(.070,.067), outside=measure(.123,0);
  const opposite=measure(-.123,0), lower=measure(.113,-.060);
  const up=[], width=[], section=[], lateral=[], recoil=[], ribs=[], edge=[];
  actor.play(move);
  for(let j=1;j<=Math.floor(2.8*fps);j++){
    const t=j/fps;
    actor.step(1/fps);
    const f=face(),r=lower();
    up.push(f.y);
    lateral.push(r.x);
    width.push(outside().x-opposite().x);
    section.push(r.y-top().y);
    if(t>=1.43&&t<1.73)recoil.push(f.y);
    if(t>.73&&t<1.10){ribs.push(c.wp[3].x);edge.push(r.sceneX);}
  }
  const panel=c.volume.field.slice();
  c.updateFit(0);
  assert.deepEqual(c.volume.field,panel,'paused pose');
  c.free();
  return {travel:span(up),width:span(width),shape:span(section),side:span(lateral),
    lag:(peak(edge)-peak(ribs))/fps,rebound:Math.max(...recoil)};
}
let base;
for(const key of ['me','i_cannon','lefty']){
  let prev;
  for(const softness of [-100,0,100]){
    const hop=await sample(key,softness,'hop');
    const shift=await sample(key,softness,'shift');
    if(prev){
      for(const field of ['width','travel','rebound','shape'])
        assert(hop[field]>prev.hop[field]*1.09,key+' indistinct '+field+' at '+softness);
      assert(shift.side>prev.shift.side*1.12,key+' lateral travel');
      assert(shift.lag>prev.shift.lag,key+' reversal');
    }
    if(softness===100){
      assert(hop.width>.028&&hop.width<.060,key+' width');
      assert(hop.shape>.021&&hop.shape<.061,key+' strain');
      assert(shift.lag>.09&&shift.lag<.16,key+' lag');
      assert(hop.rebound>.010&&hop.rebound<.029,key+' landing');
      if(key==='me')base={hop,shift};
    }
    prev={hop,shift};
    console.log(key,softness,'travel, width, recoil, lateral (mm), lag (ms)',
      ...[hop.travel,hop.width,hop.rebound,shift.side,shift.lag].map(mm));
  }
}
for(const hz of [24,30,120]){
  const hop=await sample('me',100,'hop',hz);
  const shift=await sample('me',100,'shift',hz);
  assert(Math.abs(shift.lag-base.shift.lag)<.034,hz+' reversal');
  for(const [a,b] of [[hop.width,base.hop.width],[hop.travel,base.hop.travel],[shift.side,base.shift.side]])
    assert(Math.abs(a/b-1)<.09,hz+' travel');
}

// Controlled vertical stop. All probes are in unscaled metres, in the
// rib frame. They are game samples, not clinical estimates. Principles:
// Cai et al., piecewise elasticity, doi:10.1016/j.jbiomech.2017.11.027
// Risius et al., movement direction, doi:10.1080/17461391.2014.928914
// Williams et al., torso coupling, doi:10.1038/s41598-024-71337-y
function stop(c,hz,speed){
  const {volume:v}=c,p=V();
  c.q.forEach(q=>q.identity());
  const rest=c.bind[0].y;
  const set=t=>{
    c.hip.copy(c.bind[0]);
    c.hip.y=rest+Math.max(0,-t*speed);
    c.hip.multiplyScalar(c.scale);
    c.fk();
  };
  // Starting from rest is an impulse, so give it time to decay before
  // measuring the constant-velocity segment just before the stop.
  const start=Math.floor(2.45*hz);
  set(-start/hz);
  c.updateFit(.2);
  let y=0,velocity=0,low=0,time=0,recoil=0;
  for(let i=-start+1;i<=Math.floor(hz*1.45);i++){
    const t=i/hz;
    set(t);
    c.updateFit(1/hz);
    const q=fitVolume(c,p.set(v.x,v.y+c.support.x,v.z)).y-v.y;
    if((t>=-.25&&t<=0)||!speed)assert(Math.abs(q)<.0001,'drift at constant speed');
    if(t<=0){y=q;continue;}
    velocity=Math.min(velocity,(q-y)*hz);
    if(q<low){low=q;time=t;}
    if(t>.15)recoil=Math.max(recoil,q);
    y=q;
  }
  assert(Math.abs(y)<.0006,'residual motion after settling');
  return {drop:-low,velocity:-velocity,time,recoil};
}
const model=await loadModel(lookOf('me').style);
for(const hz of [24,30,60,120]){
  const c=new Character(model,lookOf('me'),kit,{height:1.74});
  stop(c,hz,0);
  const small=stop(c,hz,.8), hard=stop(c,hz,2.4);
  assert(hard.drop>1.8*small.drop&&hard.velocity>small.velocity,'load response');
  assert(hard.drop>.028&&hard.drop<.036&&hard.time>=.065&&hard.time<.12,'stop delay');
  c.refit(lookOf('me',{size:100,tension:-100,softness:100}));
  const soft=stop(c,hz,2.4);
  c.refit(lookOf('me',{size:100,tension:100,softness:100}));
  const firm=stop(c,hz,2.4);
  assert(soft.drop>firm.drop*1.30&&soft.recoil>firm.recoil*1.5,'band load');
  console.log(hz,'Hz. Drop at 0.8 / 2.4 m/s (mm), time to low point (ms)',
    mm(small.drop),mm(hard.drop),mm(hard.time));
  c.free();
}

// A moving band is different from a single impact. Two measured cycles
// in the reference were about 560 and 455 ms long, with the front panel
// trailing the shoulders by roughly 147 and 177 ms in the torso frame.
// Drive only the skeleton with a sinusoid. No reference animation or
// screen-space amplitude is used. Project the measured response onto
// the input frequency after the initial transient has decayed.
function phaseLag(c,probe,hz,period,amplitude){
  const w=2*Math.PI/period;
  c.q.forEach(q=>q.identity());
  function move(y,dt){
    c.hip.copy(c.bind[0]);
    c.hip.y+=y;
    c.hip.multiplyScalar(c.scale);
    c.fk();c.updateFit(dt);
  }
  move(0,.2);
  const base=probe.point().y;
  let x=0,y=0;
  for(let i=1;i<=Math.floor(6*period*hz);i++){
    const t=i/hz;
    move(amplitude*Math.cos(w*t),1/hz);
    if(t<3*period)continue;
    const dy=probe.point().y-base;
    x+=dy*Math.cos(w*t);
    y+=dy*Math.sin(w*t);
  }
  return 1000*Math.atan2(y,x)/w;
}
{
  const supported=new Character(model,lookOf('me',{size:100,tension:100}),kit,{height:PLAYERS.me.h});
  const probe=panelProbe(supported);
  for(const [period,amplitude,lag] of [[.56,.045,147],[.455,.027,177]]){
    const times=[24,30,60,120].map(hz=>phaseLag(supported,probe,hz,period,amplitude));
    assert(times.every(t=>Math.abs(t-lag)<1000/60),'Panel lag '+period+' s '+times);
    assert(span(times)<9,'Frame-dependent rebound '+times);
    console.log('Vertical cycle',period,'s, lag at 24/30/60/120 Hz (ms)',times.map(Math.round));
  }
  supported.free();
}

// A forearm across two different rows of the jersey. Isolate the
// local contribution at identical bulk compression and check both the
// pushed-in and relieved fabric. Contacts cannot cross the centre seam.
function patch(c,h,hz){
  const {volume:v,scale}=c, f=v.field;
  c.q.forEach(q=>q.identity());
  c.hip.copy(c.bind[0]).multiplyScalar(scale);
  c.fk();c.updateFit(.24);
  const near=offset=>{
    const distance=p=>(p.x-v.x)**2+(p.y-c.restFit-offset)**2;
    return v.points.reduce((a,b)=>distance(a)<distance(b)?a:b);
  };
  const p=near(h), put=(j,x,y,z)=>c.wp[j].set(x,y,z).multiplyScalar(scale);
  put(7,.23,p.y+.15,p.z+.06);
  put(8,p.x+.068,p.y,p.z+.011);
  put(9,Math.max(.043,p.x-.027),p.y,p.z+.011);
  put(10,.047,p.y-.074,p.z+.065);
  for(let n=0;n<hz;n++)c.updateFit(1/hz);
  const sample=(d,sign=1)=>{
    const k=near(d), u=V().set(sign*k.x,k.y+c.support.x,k.z);
    const a=fitVolume(c,u.clone());
    assert(fitVolume(c,a.clone(),true).distanceTo(u)<.00004,'contact inverse');
    const saved=f[31];
    f[31]=0;
    const b=fitVolume(c,u.clone());
    f[31]=saved;
    return b.z-a.z;
  };
  const here=sample(h),far=sample(-2*h);
  assert(here>.007&&here<.015 && sample(-h)<here*.20,'local pressure');
  assert(far<-.00035,'material relief');
  assert.equal(sample(h,-1),0,'unloaded side');
  const paused=f.slice();c.updateFit(0);
  assert.deepEqual(f,paused);
  c.fk();
  let rebound=0;
  for(let n=0;n<hz;n++){
    c.updateFit(1/hz);
    rebound=Math.min(rebound,sample(h));
  }
  assert(rebound<-.0008 && Math.abs(sample(h))<.00015,'release');
  return here;
}
const loose=lookOf('me',{size:100,tension:-100,softness:100});
const dummy=new Character(model,loose,kit,{height:1.74});
for(const h of [-.033,.033]){
  const baseline=patch(dummy,h,120);
  for(const hz of [24,30,60])assert(Math.abs(patch(dummy,h,hz)-baseline)<.00015,'patch timing');
  console.log('Local pressure at',mm(h),'mm, additional displacement',mm(baseline),'mm');
}
dummy.free();
