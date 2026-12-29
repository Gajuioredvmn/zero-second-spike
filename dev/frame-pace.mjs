// Exercise the live interval meter without assuming a particular display.
import assert from 'node:assert/strict';
import {FramePace} from '../js/lens.js';
const interval=1000/60;
function fresh(){
  const x=new FramePace();
  x.sample(2000,'play',true,true);
  return x;
}
function frames(x,n,ms=interval,safe=true,between=true){
  let changes=0;
  for(let i=0;i<n;i++)changes+=x.sample(typeof ms==='function'?ms(i):ms,'play',safe,between);
  return changes;
}
for(const hz of [30,50,59.94,60,75,90,120,144,165,240]){
  const x=fresh();
  frames(x,hz*6,1000/hz);
  assert.equal(x.fps,Math.round(hz),'rolling average at '+hz);
  assert.equal(x.tier,hz<55?3:0,'quality at '+hz);
  assert(x.elapsed<3000.1 && x.elapsed>2960);
  assert.equal(x.long,hz<40?x.n:0);
}
const x=fresh();
assert.equal(frames(x,72,interval),0);
assert.equal(x.fps,60);
assert.equal(frames(x,1,310),0);
assert.equal(x.long,1);
assert.equal(frames(x,40),0);
assert(x.fps<60);
assert.equal(x.tier,0);
assert.equal(frames(x,180),0);
assert.equal(x.fps,60);
assert.equal(x.long,0);
assert.equal(frames(x,120,2*interval,false,false),0);
assert.equal(x.tier,0);
assert.equal(x.fps,30);
assert.equal(frames(x,1,2*interval,true,false),1);
assert.equal(x.tier,1);
assert.equal(x.resolution(2.25),2.25);
assert.equal(frames(x,30,2*interval),1);
assert.equal(x.resolution(2.25),1.72);
assert.equal(frames(x,40,2*interval),1);
assert.equal(x.resolution(2.25),1.32);
assert.equal(x.resolution(1),1);
assert.equal(frames(x,660,interval,true,false),0);
assert.equal(frames(x,1,interval),1);
assert.equal(x.tier,2);
assert.equal(frames(x,480),0);
assert.equal(frames(x,750),2);
assert.equal(x.tier,0);
const drops=fresh();
frames(drops,180,i=>i%4===0?2*interval:interval);
assert.equal(drops.fps,48);
assert.equal(drops.long,36);
assert.equal(drops.tier,3);
drops.sample(50000,null,true,true);
assert.equal(drops.fps,0);
assert.equal(drops.long,0);
drops.sample(3200,'play',true,true);
assert.equal(drops.fps,0);
frames(drops,120);
assert.equal(drops.fps,60);
assert.equal(drops.long,0);
drops.sample(46,'title',true,true);
assert.equal(drops.fps,0);
console.log('Frame pacing OK: rolling refresh, slow intervals, pauses, cue protection, recovery and low-DPR screens');
