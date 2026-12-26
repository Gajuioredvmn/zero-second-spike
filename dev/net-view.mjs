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
