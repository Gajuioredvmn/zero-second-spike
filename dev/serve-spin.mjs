// Measure the signed rotation actually sent to the ball material. The
// game ball must remain still, even on paused frames and cancelled tosses.
import assert from 'node:assert/strict';
import {Scene} from '../js/vendor/three.module.min.js';
import {BallView} from '../js/arena.js';
import {Sound} from '../js/audio.js';
import {PLAYERS} from '../js/config.js';
import {prepareServe} from '../js/serve-routines.js';

function checkSound(){
  // A new region must start at the current hand phase after a mute.
  const s=new Sound(),started=[],stopped=[],grips=[];
  const node={connect(){return this}};
  s.ctx={
    state:'running',currentTime:0,
    createBufferSource:()=>({...node,playbackRate:{},start(t,offset){started.push([t,offset])},
      stop(t){stopped.push(t)}}),
    createGain:()=>({...node,gain:{cancelScheduledValues(){},setTargetAtTime(){}}})
  };
  s.sfx=node;
  s.buf.grip1={};
  s.s=(key,volume,o)=>grips.push([key,s.ctx.currentTime,o.take.span[0]]);
  return {s,started,stopped,grips};
}

const view=new BallView(new Scene());
const players=new Set(),habits=new Set();
let tested=0;
for(const [key,d] of Object.entries(PLAYERS))for(const fps of [15,20,30,60]){
  const dt=1/fps;
  const {s,started,stopped,grips}=checkSound();
  const p={key,d,act:{opening:true}}, rig={p,m:{rally:0},left:d.lefty,t:0};
  const b={held:p,x:0,y:1.2,z:0,vx:0,vy:0,vz:0,spin:{x:0,y:0,z:0}};
  const prev=view.q.clone();
  view.update(b,dt,2);
  let travel=0,peak=0,lock,stop=0;
  const path=[];
  for(let i=0;i<fps*1.75;i++){
    const S={drop:0,pitch:0};
    s.ctx.currentTime=rig.t=i*dt;
    prepareServe(rig,S,dt);
    if(!S.spinPlan)break;
    players.add(key);
    const t=S.turnBall;
    b.serveContact={turn:t,seam:t?.angle,seamYaw:Math.PI};
    view.update(b,dt,2);
    const moved=prev.angleTo(view.q);
    travel+=moved;
    prev.copy(view.q);
    s.turnBall(t);
    if(t?.speed>0){
      if(fps===30)path.push([t.height,t.lane,t.stack,t.exchange,t.tilt].map(x=>Math.round((x||0)*100)));
      peak=Math.max(peak,moved/dt);
      const ink=view.u.uWhirl.value.w;
      assert.equal(Math.sign(ink),d.lefty ? 1:-1,key+' sweep');
      view.update(b,0,2);
      assert(prev.angleTo(view.q)<1e-6,key+' drift on pause');
      assert.equal(view.u.uWhirl.value.w,ink);
    }else{
      assert.equal(view.u.uWhirl.value.w,0,key+' leftover brush strokes');
    }
    if(t?.phase===1)lock??=view.q.clone();
    if(lock){
      stop++;
      assert(lock.angleTo(view.q)<1e-6,key+' turned after catch');
    }
  }
  if(!players.has(key)){
    assert.equal(started.length,0);
    continue;
  }
  assert(travel>4*Math.PI && peak>27 && peak<33 && stop>fps*.5,key+' opening pace');
  assert.equal(started.length,1);
  assert.equal(stopped.length,1);
  assert.equal(grips.length,1);
  assert.equal(grips[0][0],'grip_stop');
  assert(grips[0][1]<.86 && grips[0][2]===1,key+' masked by whistle');
  assert.deepEqual(b.spin,{x:0,y:0,z:0});
  if(fps===30)habits.add(JSON.stringify(path));
  tested++;
}
assert.deepEqual(players,new Set(['i_cannon','lefty','c_queen','f_dawn']));
assert.equal(habits.size,players.size,'two servers using the same hand path');

// An interrupted spin has no closing slap. Resuming in mid-swipe joins
// the sound where the ball is now, without playing the attack twice.
const {s,started,stopped,grips}=checkSound();
const live={phase:.23,speed:27,duration:.85};
s.turnBall(live);
s.ctx.currentTime=.03;
s.turnBall(null);
assert.equal(grips.length,0);
assert(stopped[0]-s.ctx.currentTime<.03);
s.ctx.currentTime=.26;
s.turnBall({...live,phase:.58});
assert(Math.abs(started[1][1]-.58*.79)<.001);
s.turnBall({...live,phase:.98});
s.turnBall({...live,phase:1});
s.turnBall(null);
assert.equal(grips.length,1);
console.log(tested,'opening spins, no recoil, no roll after the catch, audio interrupts OK');
