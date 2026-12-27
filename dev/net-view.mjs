import assert from 'node:assert/strict';
import { Director } from '../js/camera.js';
import { Sound } from '../js/audio.js';
import { PerspectiveCamera, Vector3 } from '../js/vendor/three.module.min.js';

for (const aspect of [.45, .5625, 1, 16/9]) {
  const cam=new PerspectiveCamera(39,aspect,.08,90);
  cam.position.set(1,2,8);
  cam.lookAt(1,2,-1);
  const pc=new Vector3(2,2.9,-1), ball=new Vector3(-2,4.7,-1);
  const m={human:0,t:.59,state:'set',hit:{p:{team:1},pc,th:1,opt:'L'},beat:{kind:'block'},blk:{list:[]}};
  const dir=new Director(cam,m,{},new Map());
  const before=JSON.stringify([m,ball]);
  dir.name='square';
  dir.only='square';
  dir.readNet(1/60,aspect<1?1:0,ball);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  for (const [point,pad] of [[ball,.83],[pc,.60]]) {
    const v=point.clone().project(cam);
    assert(Math.abs(v.x)<pad && Math.abs(v.y)<pad && v.z<1);
  }
  assert.equal(JSON.stringify([m,ball]),before);
  dir.free=true;
  dir.readNet(.05,1,ball);
  assert.equal(dir.duel,null);
}

const s=new Sound(),calls=[];
s.ctx={state:'running',currentTime:2};
s.hall={gain:{cancelScheduledValues(){},setTargetAtTime(...args){calls.push(args)}}};
const hit={th:1,opt:'L'};
s.beforeStrike(hit,.72,1);
s.beforeStrike({...hit,tip:true},.9,1);
s.beforeStrike({...hit,opt:'SV'},.9,1);
assert.equal(calls.length,0);
s.beforeStrike(hit,.95,.5);
s.beforeStrike(hit,.96,.5);
assert.equal(calls.length,2);
assert(calls[0][0]<.2 && calls[0][1]===2 && calls[1][0]===1 && Math.abs(calls[1][1]-2.124)<1e-6);
console.log('Ball/marker framing and pre-strike audio OK');

// The live camera must not teleport when the save shot starts or ends.
// Run against a static ball to isolate the transition from framing safeguards.
for (const fps of [20,30,60,120]) {
  const cam=new PerspectiveCamera(60,.5625,.08,90);
  cam.position.set(0,2,7);
  const ball=new Vector3(0,2,-4);
  const m={state:'set',t:1};
  const dir=new Director(cam,m,{},new Map());
  dir.name='fly';
  dir.continuity(1/fps,false,ball);
  const last=cam.clone();
  for (let i=0;i<fps;i++) {
    const sign=i<fps/2 ? 1 : -1;
    cam.position.set(sign*1.3,2,3);
    cam.lookAt(ball);
    cam.fov=sign>0 ? 80 : 57;
    dir.continuity(1/fps,false,ball);
    assert(cam.position.distanceTo(last.position)<=12/fps+1e-6);
    assert(cam.quaternion.angleTo(last.quaternion)<=1.75/fps+1e-6);
    assert(Math.abs(cam.fov-last.fov)<=85/fps+1e-6);
    last.copy(cam);
  }
  dir.rise={heldAt:m.t,contact:{}};
  cam.position.set(4,1,1);
  cam.rotateY(.8);
  cam.fov=90;
  dir.continuity(1/fps,false,ball);
  assert(cam.position.equals(last.position) && cam.fov===last.fov);
  assert(cam.quaternion.angleTo(last.quaternion)<1e-6);
  dir.continuity(1/fps,true,ball);
  assert.equal(dir.track,null);
}
console.log('Live camera travel, turn, lens and impact hold OK');

// Both pins and either hand. The view should follow the arm chosen at
// takeoff even as a second blocker arrives, with the contact in frame.
for(const aspect of [.45,.5625,1,16/9])for(const side of [-1,1])for(const x of [-3,3]){
  const cam=new PerspectiveCamera(62,aspect,.08,90);
  const pc=new Vector3(x,3.04,.72);
  const p={x:x-.25*side,y:.86,z:1,team:0,d:{lefty:side<0},key:'ace'};
  const m={human:0,t:0,state:'set',ball:pc.clone(),hit:{p,pc,th:1,opt:'L',charge:1},blk:{list:[{team:1}]}};
  const dir=new Director(cam,m,{},new Map());
  dir.name='hitter';
  for(let frame=0;frame<=39;frame++){
    m.t=.345+frame/60;
    cam.position.set(0,3,8);
    cam.lookAt(pc);
    cam.fov=62;
    if(frame===16)m.blk.list.push({team:1});
    dir.attackFrame(1/60,aspect<1?1:0,m.ball);
  }
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  assert((cam.position.x-x)*side>.65,'Wrong side of striking arm');
  const b=pc.clone().project(cam);
  assert(Math.abs(b.x)<.55 && Math.abs(b.y)<.65 && b.z<1);
  const head=new Vector3(p.x,p.y+1.65,p.z).project(cam);
  assert((b.x-head.x)*side>.08,'Swing behind the head');
}
console.log('Mirrored pin attacks and head clearance OK');

// Track only the visible pass. In a quick set the underlying camera can
// already have moved to the opposite pin, so use the displayed eye.
{
  const cam=new PerspectiveCamera(62,.5625,.08,90);
  cam.position.set(0,3,11);
  const ball=new Vector3(.2,2.5,-1);
  const m={state:'pass',human:0,t:.99,setPlan:{ts:1,i:1},ball};
  const dir=new Director(cam,m,{},new Map());
  dir.name='rally';
  dir.passFrame(1,ball);
  assert(cam.position.x>1 && cam.position.z<8);
  dir.track={eye:cam.position.clone()};
  cam.position.x=-2;
  dir.name='theirs';
  m.state='set';
  m.hit={th:1.13,p:{team:1},pc:new Vector3(0,3,-.5),opt:'Q'};
  m.beat={kind:'block'};
  dir.readNet(1/30,1,ball);
  assert.equal(dir.duel.near,1);
  for(const opt of [{drill:true},{}]){
    m.state='pass';
    m.opt=opt;
    m.setPlan.i=opt.drill?1:0;
    dir.name='rally';
    const eye=cam.position.clone(),q=cam.quaternion.clone();
    dir.passFrame(1,ball);
    assert(cam.position.equals(eye) && cam.quaternion.equals(q));
  }
}
console.log('Quick-set handoff and pass camera guards OK');
