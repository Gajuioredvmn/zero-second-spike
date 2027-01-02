// Same-tick spike and block, subframe seeks, and the join to normal flight.
import assert from 'node:assert/strict';
import { Vector3,PerspectiveCamera } from '../js/vendor/three.module.min.js';
import { blockFlight, sampleFlight } from '../js/block-flight.js';
import { Path } from '../js/sim.js';
import { Replay } from '../js/replay.js';
import { G } from '../js/config.js';

const V=(...xyz)=>new Vector3(...xyz);
const cam=new PerspectiveCamera(),out={};
const replay=new Replay(new Map());
replay.orbitView=()=>{};
function at(t){
  replay.t=t;
  replay.update(0,cam,out);
  return V().copy(out);
}
for(const fps of [15,30,60,90,120,144,240])for(const strike of ['attack','tip']){
  const t=1,start=V(.4,2.8,-.1),vel=V(-5.2,3,6),path=new Path(t,V(.4,2.8,.14),vel,-G);
  const block={...start,path,impact:'block',contact:true};
  const player={vx:0,vz:.1};
  const wp={8:V(1,1,1),9:V(1,1.3,1),15:V(.53,2.39,.03),16:V(.52,2.7,.02)};
  const handPieces=()=>({a:[wp[16]],b:[V(.53,2.89,.028)],r:[.012]});
  const arc=blockFlight(block,new Map([[player,{wp,handPieces,scale:1}]]),t,player);
  assert(arc && sampleFlight(arc,0,V()).equals(start));
  assert(sampleFlight(arc,1,V()).distanceTo(path.at(t+arc.duration))<1e-6);
  assert.equal(blockFlight({...block,z:.1},new Map(),t),null);
  replay.clear();
  replay.tc=t;replay.rt=0;replay.end=5;
  replay.record(t-1/fps,V(.52,3,-1));
  replay.record(t,{x:.48,y:2.9,z:-.46,contact:true,impact:strike});
  for(let i=0;i<4;i++)replay.record(t,{...block,arc,progress:0});
  assert.equal(replay.f.length,3);
  assert.equal(replay.f[1].impact,strike);
  assert.equal(replay.f[2].impact,'block');
  assert(replay.f[0].t<replay.f[1].t && replay.f[1].t<t);
  let last;
  for(let i=1;i<=Math.ceil(fps*arc.duration);i++){
    const x=t+i/fps,progress=(x-t)/arc.duration;
    last={...(progress>=1?path.at(x):sampleFlight(arc,progress,V())),arc,progress};
    replay.record(x,last);
  }
  assert.equal(replay.f.at(-1).progress,last.progress);
  assert(at(t).distanceTo(start)<1e-7);
  assert.equal(out.impact,'block');
  assert(at(replay.f.at(-1).t).distanceTo(last)<1e-6);
  for(let j=120;j>=0;j--){
    const u=j/120;
    assert(at(t+u*arc.duration).distanceTo(sampleFlight(arc,u,V()))<1e-6);
  }
  replay.record(t+.4,V(0,.2,-2));
  assert.equal(replay.flight(),null);
}
console.log('Same-tick hits, block exit and reverse replay at 15–240 Hz OK');
