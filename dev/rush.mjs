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
  for(let i=0;i<peak.length;i+=12){
    assert(peak[i+7]>peak[i+1],'Trail must point against travel');
    // The broadest nib must fit inside the forearm at contact. Each
    // quartet holds two edge vertices at the tip and two at the root.
    const width=Math.hypot(peak[i+9]-peak[i+6],peak[i+10]-peak[i+7],peak[i+11]-peak[i+8]);
    assert(width<=.021,'Ink patch obscures the swing');
  }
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

// A separate, lighter set of short marks during the jump serve. They
// spread from moving lower legs and forearms and fade on the double plant.
{
  const c={wp:Array.from({length:28},(_,i)=>new T.Vector3(.01*i,i*.05,0))};
  const mark=u=>{
    ink.clear();
    ink.approach(c,u,1/60,cam);
    return ink.n;
  };
  assert(!mark(.36));
  c.wp[2].x+=.048;
  assert(!mark(.56),'Shirt should stay clean during the run');
  c.wp[22].x+=.09;
  assert(mark(.74)>0,'Fast foot missing its strokes');
  c.wp[26].x-=.10;
  assert(mark(.83)>0);
  c.wp[26].x-=.10;
  assert(!mark(.99),'Strokes should settle just before takeoff');
  ink.clear();
  ink.swing(c,null,1/60,cam);
  assert(!ink.m.visible);
}
console.log('Rush ink OK: approach, both arms, 20/30/60/120 Hz, holds, occlusion, tips, resets');

// A block is a press with both arms. Neither the camera nor a falling
// body should draw hatching through the fingers or the incoming ball.
{
  const c={wp:Array.from({length:28},(_,i)=>new T.Vector3(.02*i,i*.05,0))};
  cam.position.set(0,1,3);
  const draw=(age,dt=1/60)=>{
    ink.clear();
    ink.block(c,age,1,dt,cam);
    return ink.xyz.array.slice(0,ink.n*12);
  };
  const move=(indices,dy)=>indices.forEach(i=>c.wp[i].y+=dy);
  const arms=[8,9,15,16];
  assert(!draw(0).length);
  cam.position.x+=.35;
  move([10,17],.09);
  assert(!draw(.02).length);
  move(arms,.09);
  const strokes=draw(.04);
  assert.equal(ink.n,32);
  for(let i=0;i<strokes.length;i+=12)
    assert(strokes[i+7]>strokes[i+1],'Block strokes must trail the forearms');
  assert.deepEqual(draw(.04,0),strokes);
  move(arms,-.11);
  assert(!draw(.06).length);
  move(arms,.09);
  assert(!draw(0).length,'New jump inherited the last jump');
  assert(!draw(.16,.16).length);
}
console.log('Block strokes OK');
