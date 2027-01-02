// A frame of the flight effect is a function of the ball, with no points
// retained from earlier frames. It must not change simulation coordinates.
import assert from 'node:assert/strict';
import {Scene,Vector3} from '../js/vendor/three.module.min.js';
import {BallView} from '../js/arena.js';
import {BALL_R} from '../js/config.js';

for(const fps of [20,30,60,120]){
  const reduce={matches:false};
  globalThis.matchMedia=()=>reduce;
  const view=new BallView(new Scene()), dt=1/fps;
  const ball={x:1,y:2.95,z:3,vx:0,vy:0,vz:0,spin:new Vector3()};
  const ink=view.ink, axis=view.u.uFlight.value;
  function sample(props){
    const b={...ball,...props};
    const before=[b.x,b.y,b.z,b.vx,b.vy,b.vz];
    view.update(b,dt,6,dt);
    assert.deepEqual([b.x,b.y,b.z,b.vx,b.vy,b.vz],before);
    assert(view.m.position.equals(b)&&view.l.position.equals(b));
    assert.equal(ink.visible,axis.w>0);
    assert(ink.position.lengthSq()===0 && ink.parent===view.m);
    assert(axis.w>=0 && axis.w<=1 && axis.toArray().every(Number.isFinite));
    if(axis.w)assert(new Vector3(b.vx,b.vy,b.vz).normalize().distanceTo(axis)<1e-6);
    return axis.w;
  }
  assert.equal(sample({vz:10}),0);
  const mid=sample({vz:-19});
  assert(mid>.1 && mid<.75);
  assert.equal(sample({vz:29}),1);
  assert.equal(sample({vx:30}),1);
  assert.equal(sample({vx:-30}),1);
  assert(sample({vx:30,y:BALL_R+.025})<.05);
  for(const state of [{held:{}},{serveContact:{}},{contact:true},{y:BALL_R}]){
    assert.equal(sample({vx:30,...state}),0);
  }
  reduce.matches=true;
  assert.equal(sample({vx:30}),0);
  reduce.matches=false;
  assert.equal(sample({vx:30}),1);
  view.compress(new Vector3(0,1,0),1);
  assert(!ink.visible&&!axis.w);
  const hit={vx:25,vy:-9,vz:8,contact:true,impact:'attack',normal:new Vector3(1,0,0)};
  assert.equal(sample(hit),0);
  let prev=0;
  for(let i=0;i<Math.ceil(fps*.15);i++){
    const load=sample({...hit,contact:false});
    assert(load>=prev);
    prev=load;
  }
  assert.equal(prev,1);
  assert.equal(sample({...hit,impact:'block'}),0);
  assert.equal(sample({vx:-10,vy:0}),0);
  view.compress(new Vector3(0,1,0),.85,true);
  assert(!ink.visible&&!axis.w);
}
delete globalThis.matchMedia;
console.log('Flight ink: reversal, net, floor, hand, release, accessibility and timing OK.');

