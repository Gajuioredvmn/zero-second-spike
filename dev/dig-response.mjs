// node dev/dig-response.mjs — response relative to ball contact, not wall time
import assert from 'node:assert/strict';
import { readDig } from '../js/exertion.js';
import { Animator } from '../js/anim.js';
import { SIGNATURE } from '../js/arts.js';

function dig({dir=1,x=.45,brace=0,style='plat',key='libero',skill=.8,speed=26}={}) {
  const p={x:0,z:0,yaw:dir>0?0:Math.PI,act:{k:'recv',style,tc:1,p:{x,z:.45}}};
  const a=Object.assign(Object.create(Animator.prototype),{p,s:1,c:{hip:{}},defence:skill});
  const m={dig:{b:{p},spd:speed},state:'pass'};
  const touch=()=>a.absorb({type:'recv',pos:p.act.p,speed,brace,style,q:.74},1);
  function step(d){
    const S={pitch:0};a.c.hip.y=1;
    readDig(a,1+d,S,m,SIGNATURE[key]);
    return {face:a.digFace,drop:1-a.c.hip.y,pain:a.wince,pitch:S.pitch,add:S.add};
  }
  return {touch,step,m,p};
}
const base=dig(), far=dig({dir:-1}), held=dig({brace:1}), floor=dig({style:'dive'});
const loud=dig({key:'ace'}), cool=dig({key:'c_libero'});
assert(base.step(-.19).pitch>0);
assert.equal(base.step(-.03).pitch,0);
assert.equal(base.step(.09).face,null);
for(const d of [base,far,held,floor,loud,cool]){
  d.touch();
  const touch=d.step(0);
  assert(!touch.drop && !touch.add && !touch.pain);
  assert.deepEqual(touch.face.EYE_Close,[0,0]);
  assert.deepEqual(d.step(.10),d.step(.10));
}
assert.deepEqual(base.step(.10).face.EYE_Close,far.step(.10).face.EYE_Close.reverse());
assert(held.step(.10).pain<base.step(.10).pain);
assert(held.step(.12).drop<base.step(.12).drop);
assert(base.step(.12).drop>.02 && !floor.step(.12).drop);
assert(loud.step(.21).face.MTH_A>cool.step(.21).face.MTH_A);
assert.equal(base.step(.24).pain,0);
assert.equal(base.step(.52).face,null);
const soft=dig({speed:9});
soft.touch();
assert.equal(soft.step(.11).face,null);
held.m.state='point';
assert.equal(held.step(.14).face,null);
console.log('Dig focus, mirrored eye response, brace, dive, breathing and recovery OK');
