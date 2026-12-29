// node dev/broadcast.mjs
// A wide rally and a live read of a seam share the same camera.
// Re-run each ball against two different arrangements of defenders.
import assert from 'node:assert/strict';
import {PerspectiveCamera, Vector3} from '../js/vendor/three.module.min.js';
import {Director} from '../js/camera.js';
import {Match, Path} from '../js/sim.js';

const v=(...a)=>new Vector3(...a);
let frames=0, peak=0, maxDrift=0;
function shot(hz,aspect,side,seam,empty,kind='spike'){
  const m=new Match({human:0,seed:89,away:'crown'});
  const c=new PerspectiveCamera(aspect<1?62:42,aspect,.04,90);
  const dt=1/hz, s=side?-1:1;
  const p=m.court(side)[1], defence=m.court(1-side);
  const rig=new Map();
  const goal=v(-1, .105, -6*s), contact=v(1,3.18,s*.94);
  const fx={shake:1,panels:[],onCourt:true};
  for(const [i,q] of defence.entries()){
    q.x=i===3 && !empty?goal.x:i===0?(seam?-3:.55):i===1?(seam?3:1.4):2.8;
    q.z=i<2?-.5*s:-6.15*s;
  }
  for(const q of m.players){
    rig.set(q,{wp:Array.from({length:28},()=>v(q.x,1.57,q.z)),scale:1});
  }
  const d=new Director(c,m,fx,rig);
  m.rally=4;m.state='set';m.serving=side;
  m.beat=m.dig=m.setPlan=m.attackInfo=null;
  m.blk={list:defence.slice(0,2)};
  m.ball.held=null;
  const rng=[m.rng.s,m.fun.s,m.routes.s];
  m.hit={p,pc:contact,th:2,tj:1.6,opt:'R',wall:seam?'seam':''};
  m.t=m.rt=.6;
  c.position.set(0,3.4,side?6.4:10.2);
  c.lookAt(0,1.84,s);
  d.track={eye:c.position.clone(),q:c.quaternion.clone(),f:c.fov,motion:v()};
  const b=m.ball;
  function take(point) {
    b.x=point.x;b.y=point.y;b.z=point.z;
    const old=c.quaternion.clone(),last=c.position.clone();
    d.rallyFrame(dt,aspect<1?1:0,b,true);
    if(!d.broadcast(dt,aspect<1?1:0,b))return;
    frames++;
    c.updateProjectionMatrix();c.updateMatrixWorld();
    assert.equal(d.sideOfPlay.team,b.z>0?0:1);
    assert(Math.abs(c.matrixWorld.elements[1])<1e-6,'tilted horizon');
    assert(old.angleTo(c.quaternion)<=2.361*dt,'live jump');
    assert(last.distanceTo(c.position)<17.5*dt,'rushed dolly');
    const xy=point.clone().project(c);
    assert(Math.max(Math.abs(xy.x),Math.abs(xy.y))<.98,'cropped ball');
    peak=Math.max(peak,old.angleTo(c.quaternion)*hz);
  }
  for(let i=0;i<=Math.round(1.4*hz);i++){
    m.rt=m.t=.6+i*dt;
    take(contact);
  }
  const near={f:c.fov,d:c.position.distanceTo(contact),push:d.coverage.energy};
  m.hit=null;
  m.attackInfo={p,t:2,kind,serve:false};
  m.lastTouch=p;
  const path=b.path=Path.to(2,contact,goal,.65);
  b.vx=path.v0.x;b.vz=path.v0.z;
  for(let i=1;i<=Math.floor(.65*hz);i++){
    m.t=m.rt=2+i*dt;
    take(path.at(m.t,v()));
  }
  const flight={f:c.fov,d:c.position.distanceTo(goal),push:d.coverage.energy};
  assert.deepEqual([m.rng.s,m.fun.s,m.routes.s],rng,'camera must not roll gameplay dice');
  // No dedicated impact shot was requested. The old view used to
  // swing away on the first frame of the ricochet.
  const eye=c.position.clone(), heading=c.quaternion.clone(), focus=c.fov;
  m.state='point';m.lastWin=side;m.rt+=dt;m.t+=dt;
  d.shot('free',{flight:true});
  d.update(dt,dt,b);
  assert.equal(d.name,'impact');
  assert(d.o.entry && !d.fade);
  const drift=c.position.distanceTo(eye);
  maxDrift=Math.max(maxDrift,drift);
  // Compare metres per second, including the velocity the camera
  // brought into the landing. At 20 Hz the same move covers 3x the
  // distance of one 60 Hz frame.
  assert(drift<8.5*dt,'first bounce cut');
  assert(c.quaternion.angleTo(heading)<2.36*dt,'landing turn');
  assert(Math.abs(c.fov-focus)<2.2,'impact zoom');
  return {near,flight};
}
for(const hz of [20,30,60])for(const aspect of [.375,.45,16/9])for(const side of [0,1]){
  const covered=shot(hz,aspect,side,false,false);
  const seam=shot(hz,aspect,side,true,false);
  const clear=shot(hz,aspect,side,false,true);
  assert(seam.near.push>covered.near.push+.55);
  // Check the resulting screen size. A landscape shot uses more
  // optical zoom and less dolly travel than the portrait rail.
  const scale=({f,d})=>1/(d*Math.tan(f*Math.PI/360));
  assert(scale(seam.near)>1.25*scale(covered.near),'open block did not bring the hitter closer');
  assert.deepEqual(clear.near,covered.near,'unreleased ball leaked its target');
  assert(clear.flight.push>covered.flight.push+.21,'ignored bare floor after release');
  if(!side) {
    assert(clear.flight.f+2<covered.flight.f,'landing half did not inherit the zoom');
    shot(hz,aspect,side,false,true,'tip');
  }
}
console.log({frames,peak,maxDrift});
