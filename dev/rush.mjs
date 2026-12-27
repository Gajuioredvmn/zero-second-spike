// node dev/rush.mjs — normal/charged, mirrored, hold, release and a moving camera
import assert from 'node:assert/strict';
import * as T from '../js/vendor/three.module.min.js';
import { RushInk } from '../js/rush.js';

const cam=new T.PerspectiveCamera(65,.54,.02,100);
const scene=new T.Scene(), ink=new RushInk(scene);
assert.equal(ink.m.material.depthTest,true);
assert.equal(ink.m.material.depthWrite,false);
assert.equal(scene.children.length,1);

for(const sd of [-1,1])for(const fps of [20,30,60,120]){
  const dt=1/fps, arm=sd>0?7:14;
  const c={scale:1,wp:Array.from({length:28},(_,i)=>new T.Vector3(i*.013,i*.044,0))};
  const swing=(d,time=dt,extra={})=>{
    ink.clear();
    ink.swing(c,{sd,d,...extra},time,cam);
    assert.equal(ink.m.visible,ink.n>0);
    if(ink.n){
      assert.equal(ink.m.geometry.drawRange.count,ink.n*6);
      assert(ink.n*4<=ink.xyz.count);
    }
    return ink.xyz.array.slice(0,ink.n*12);
  };
  cam.position.set(0,1,4);
  assert(!swing(-.23).length);
  cam.position.set(.6,1.3,2);
  assert(!swing(-.18).length,'Camera travel must not paint stationary limbs');
  c.wp[arm+2].y+=dt*7;
  const tap=swing(-.08);
  assert(tap.length,'Short presses need ink too');
  c.wp[arm+2].y+=dt*7;
  const peak=swing(0,dt,{charge:1});
  assert(peak.length);
  assert(peak.every(Number.isFinite));
  for(let i=0;i<peak.length;i+=12)
    assert(peak[i+7]>peak[i+1],'Trail must point against travel');
  assert.deepEqual(swing(0,0,{charge:1}),peak,'Lost the stroke during hit stop');
  assert(!swing(.24).length);
  for(const mask of [{tip:true},{skipInk:true}]){
    swing(-.12);
    c.wp[arm+2].y-=dt*7;
    assert(!swing(-.05,dt,mask).length);
  }
  swing(-.15);
  c.wp[arm+2].y-=1;
  assert(!swing(-.01,.14).length,'Dropped frame left a long smear');
  swing(-.15);
  c.wp.forEach(v=>v.x+=dt*2);
  assert(swing(-.05).length>tap.length,'Legs and torso must contribute their own strokes');
  c.gone=true;
  assert(!swing(0).length);
}
console.log('Rush ink OK: both arms, 20/30/60/120 Hz, holds, occlusion, tips, resets');
