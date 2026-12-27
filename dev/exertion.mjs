// node dev/exertion.mjs — the match clock drives skin, kit and hair.
import assert from 'node:assert/strict';
import { Vector3 } from '../js/vendor/three.module.min.js';
import { Exertion } from '../js/exertion.js';

const p={on:true,vx:3,vz:-1,x:1,z:-3,s:1}, m={state:'pass'};
function rally(fps) {
  const e=new Exertion(.32), u=new Vector3();
  const step=(n,player,game)=>{for(let i=0;i<n*fps;i++) e.step(player,game,1/fps,u);};
  step(5,p,{state:'serveWait'});
  assert.equal(u.x,0);
  assert.equal(u.y,0);
  for(let k=0;k<6;k++){
    e.contact({type:k%2 ? 'recv':'attack',charge:1,speed:25},false);
    step(2,p,m);
  }
  assert(u.x>.75 && u.y>.65 && u.y<u.x);
  const atPeak=u.clone(), air={...e.air};
  e.step(p,m,0,u);
  assert.deepEqual(u,atPeak);
  assert.deepEqual(e.air,air);
  step(12,p,{state:'timeout'});
  assert(u.x<.5 && u.y>u.x && u.y<atPeak.y);
  step(90,{...p,on:false},m);
  assert(u.x<.01 && u.y<.01);
  return atPeak;
}
const peak=rally(60);
for(const fps of [20,30,120]) assert(peak.distanceTo(rally(fps))<.01);
const breeze=(speed,tip,left=false)=>{
  const e=new Exertion(.27), u=new Vector3();
  e.contact({type:'attack',speed,tip,charge:tip?0:1},left);
  const hit={...e.step(p,m,.08,u)};
  for(let i=0;i<48;i++) e.step(p,m,1/60,u);
  assert.equal(e.air.strike,0);
  return hit;
};
const right=breeze(28,false);
assert(right.strike>breeze(14,false).strike);
assert(right.strike>breeze(7,true).strike*3);
assert(right.x>0 && breeze(28,false,true).x<0);
console.log('Wet kit, cooling, strike intensity, handedness, pause, FPS and bench OK');

// A button press may interrupt a long wait or start on the very first
// frame. Either way the serve takes one breath, including through hit stop.
for(const fps of [20,30,60,120]) for(const wait of [0,1,4]){
  const e=new Exertion(.44), v=new Vector3(), s={...p,act:{k:'serveIdle'}};
  const g={server:s,state:'serveWait',t:0,stT:0};
  const run=n=>{for(let i=0;i<Math.round(n*fps);++i){g.t+=1/fps;e.step(s,g,1/fps,v);}};
  run(wait);
  if(wait===1) assert(e.lift>.95);
  g.state='toss';s.act={k:'serve',t0:g.t};g.hit={gather:1};
  run(.91);
  assert(e.lift>1.1 && !e.exhale);
  delete g.hit.gather;
  run(.38);
  assert(e.lift>.98);
  e.contact({type:'serve',speed:23,charge:1},false);
  const hold=e.lift;
  e.step(s,g,0,v);
  assert.equal(e.lift,hold);
  g.state='pass';run(.32);
  assert(e.exhale>.94 && e.lift<hold);
  run(.52);
  assert(e.exhale>.62 && e.lift<-.52);
  run(.75);
  assert(e.exhale<.24);
}
const tired=new Exertion(.33), rested=new Exertion(.33), v=new Vector3();
tired.heat=tired.film=1;
let peakOut=0;
for(let i=0;i<120;i++) {
  for(const e of [tired,rested])e.step(p,{state:'timeout'},1/60,v);
  peakOut=Math.max(peakOut,tired.exhale);
}
assert(peakOut>.8 && tired.cycle>rested.cycle+3 && !rested.exhale);
console.log('Breathing on early / late serve, effort, sustained release and pause OK');
