// node dev/orbit.mjs — the contact lens has to rejoin the live camera.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from '../js/vendor/three.module.min.js';
import { Smash } from '../js/smash.js';
import { Director } from '../js/camera.js';
import { projectLens } from '../js/lens.js';
import { BEAT } from '../js/sim.js';

const v=(...xyz)=>new Vector3(...xyz);
const m={human:0,rally:4,attackInfo:{kind:'spike'}};
const p={team:0,d:{}};
const g={m,dir:{},ch:new Map(),fx:{W:396,H:800,panels:[],panel(){}},
  ring:{},ballV:{u:{uDn:{value:{}}}}};
const s=new Smash(g);
const event={p,kind:'spike'};
assert(s.canOrbit(event));
g.onCourt=true;
assert(!s.canOrbit(event,false),'a playable return must stay on the live camera');
assert(s.canOrbit(event,true));
s.lastLap=m.rally-5;
assert(!s.canOrbit(event,true),'too soon for another lap');
s.lastLap=m.rally-6;
assert(s.canOrbit(event,true));
delete s.lastLap;
g.onCourt=false;
for(const patch of [{p:{team:1}},{tip:true},{kind:'roll'},{kind:'serve'}])
  assert(!s.canOrbit({...event,...patch}));
m.beat={done:false};
assert(!s.canOrbit(event));
m.beat=null;
g.demo=true;
assert(!s.canOrbit(event));
g.demo=false;
globalThis.matchMedia=()=>({matches:true});
assert(!s.canOrbit(event));
delete globalThis.matchMedia;
let peak=0, velocity=0, cases=0;
for(const hand of [1,-1])for(const aspect of [.45,.5625,1,16/9])for(const fps of [20,30,60,120]){
  p.d.lefty=hand<0;
  const centre=v(-1.32*hand,2.32,.87), ball=v(-1.11*hand,2.87,.61);
  g.ch.set(p,{wp:Array.from({length:18},()=>centre.clone())});
  const cam=new PerspectiveCamera(aspect<1?64:46,aspect,.02,80);
  cam.position.copy(centre).add(v(-.74*hand,.14,5.53));
  cam.lookAt(centre.clone().lerp(ball,.5));
  cam.userData.bend=.32;
  const base=cam.clone(), prev=cam.clone();
  s.hit(p,ball,v(11,-5,-17),{orbit:true,T:BEAT*9});
  assert.equal(g.dir.orbitAttack,m.attackInfo);
  const n=Math.ceil(fps*s.T);
  let last=Math.atan2(cam.position.x-centre.x,cam.position.z-centre.z), sweep=0;
  for(let i=0;i<=n;i++){
    cam.copy(base);
    s.t=s.T*i/n;
    s.orbit(cam);
    const {x,y,z}=cam.position;
    if(Math.abs(z)<.25)assert(y>3.1);
    const a=Math.atan2(x-centre.x,z-centre.z);
    sweep+=Math.atan2(Math.sin(a-last),Math.cos(a-last));
    last=a;
    const q=projectLens(ball.clone().project(cam),cam);
    assert(Math.abs(q.x)<.86 && Math.abs(q.y)<.76,'lost contact');
    peak=Math.max(peak,cam.quaternion.angleTo(prev.quaternion)*n/s.T);
    velocity=Math.max(velocity,cam.position.distanceTo(prev.position)*n/s.T);
    prev.copy(cam);
  }
  assert(Math.abs(sweep-hand*Math.PI*2)<1e-5);
  assert(cam.position.distanceTo(base.position)<1e-6);
  assert(cam.quaternion.angleTo(base.quaternion)<1e-6);
  assert.equal(cam.fov,base.fov);
  assert.equal(cam.userData.bend,base.userData.bend);
  s.end();
  assert(!s.lap && !s.canOrbit(event));
  m.rally+=2;
  assert(!s.canOrbit(event));
  m.rally++;
  assert(s.canOrbit(event));
  cases++;
}
console.log({cases,peak,velocity});
assert(peak<6 && velocity<22);
s.dispose();

// The next event may report a point while the fast follow is catching
// up. Don't inherit the old reverse-angle impact cut or coast on a
// different rally. Put a standing player right in the default lane.
for(const same of [true,false]){
  const cam=new PerspectiveCamera(72,.45,.03,80);
  cam.position.set(-1,2.68,4.4);
  cam.lookAt(3.7,.3,-5.35);
  const ball=v(3.7,.105,-5.35), o={q:ball,driven:true};
  const defender={on:true}, cover={on:true}, wp=(x,y,z)=>({wp:Array.from({length:26},()=>v(x,y,z))});
  const match={state:'point',ball,players:[defender,cover],attackInfo:{p},rt:35,t:30};
  const chars=new Map([[defender,wp(3.7,.35,-5.35)],[cover,wp(2.83,1.56,-3.55)]]);
  const dir=new Director(cam,match,{shake:0},chars);
  dir.track={eye:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov};
  dir.orbitAttack=same?match.attackInfo:{p};
  dir.shot('impact',o);
  const dt=1/30;
  for(let i=0;i<20;i++){
    const before=cam.clone();
    match.rt+=dt;
    dir.update(dt,dt,ball);
    if(!same){assert(!o.entry);break;}
    assert(o.entry && !dir.fade);
    assert(cam.position.distanceTo(before.position)<.8);
    assert(cam.quaternion.angleTo(before.quaternion)<.13);
    if(Math.abs(cam.position.z)<.3)assert(cam.position.y>2.65);
    if(!i)assert(Math.abs(o.exit.x-2.31)>.5);
  }
}
console.log('Kept the approach across the net on the same attack only');
