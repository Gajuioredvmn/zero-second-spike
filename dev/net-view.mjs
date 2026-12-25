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
