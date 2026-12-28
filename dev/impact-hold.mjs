// node dev/impact-hold.mjs
import {strict as assert} from 'node:assert';
import {Scene, PerspectiveCamera, Vector3} from '../js/vendor/three.module.min.js';
import {FX} from '../js/fx.js';
import {Smash} from '../js/smash.js';

const fx=new FX(new Scene(), {}), cam=new PerspectiveCamera();
const ball=new Vector3(0,2,0), p={team:0,key:'ace',d:{}};
const smash=new Smash({fx, onCourt:true, ch:new Map([[p,{wp:{4:ball}}]]),
  ring:{}, m:{matchPoint:()=>-1}, dir:{}, ballV:{u:{uDn:{value:{}}}}});
for(const rate of [20,30,60,120]){
  const step=()=>fx.update(1/rate,0,cam,ball,0);
  const count=k=>fx.bits.s.filter(s=>s.k===k&&s.l>0).length;
  fx.bits.sparks(0,2,0,16,1,'#ffb105');
  fx.bits.dust(0,0,3);
  step();
  assert.equal(count(1),16);
  smash.hit(p,ball,new Vector3(0,-6,-19),{T:2.09,orbit:true});
  step();
  assert.equal(count(1),16);
  for(let i=1;i<.35*rate;i++)step();
  assert.equal(count(1),0);
  assert.equal(count(0),3);
  smash.end();
  fx.bits.sparks(0,2,0,1,1,'#ffb105');
  for(let i=0;i<.4*rate;i++)step();
  assert.equal(count(1),1);
  fx.bits.update(1);
}
console.log('Contact clears in the hold, dust stays on court time at 20/30/60/120 fps.');
