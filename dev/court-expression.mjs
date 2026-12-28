// node dev/court-expression.mjs — visible situation, not the AI's next move.
import assert from 'node:assert/strict';
import { PLAYERS } from '../js/config.js';
import { SIGNATURE } from '../js/arts.js';
import { Exertion, courtExpression } from '../js/exertion.js';
import { Mimic } from '../js/mimic.js';

function face(live, speaking=false) {
  const fu={};
  for(const k of ['uFx','uEP','uLook','uMO','uSh','uXe'])fu[k]={value:{set(){}}};
  const actor={fu,face:{apply(){}}};
  const mi=new Mimic(actor);
  mi.next=1;
  if(speaking)mi.talk([['o',.76]],1);
  for(let i=0;i<5;i++)mi.update(1/30,1,'calm',null,0,0,live);
  const out=actor.face.live;
  for(const w of Object.values(out))assert.ok(w.every(Number.isFinite));
  return out;
}
for(const key of Object.keys(PLAYERS)){
  const cue=SIGNATURE[key];
  assert.ok(cue,key);
  const p={on:true,x:0,z:0,yaw:0}, m={state:'pass'}, rig={m,p,S:{}};
  const read=(act,dt=-.23)=>{
    p.act={tc:3,...act};
    rig.effort=new Exertion(.3);
    return courtExpression(rig,3+dt,cue);
  };
  const after=(type,info={},dt=.09)=>{
    read({k:type,...info});
    rig.effort.contact({p,type,...info},false);
    rig.effort.clock+=dt;
    const exp=courtExpression(rig,4,cue);
    assert.deepEqual(courtExpression(rig,4,cue),exp);
    return exp;
  };
  for(const opt of [{whiff:true},{decoy:true},{style:'leave'}])
    assert.equal(read({k:'recv',...opt}),undefined);
  const normal=read({k:'set'});
  assert.deepEqual(normal,read({k:'set',dir:-1,plan:'fast',target:3}));
  assert.ok(read({k:'set',how:'bump'}).BRW_InUp>normal.BRW_InUp);
  assert.equal(after('set',{T:.32}).phase,'quick');
  assert.equal(after('set',{T:.81}).phase,'send');
  assert.ok(read({k:'recv',style:'dive'}).EYE_Surprised>read({k:'recv'}).EYE_Surprised);
  const loose=after('recv',{speed:9}), fast=after('recv',{speed:25});
  assert.ok(fast.JAW>loose.JAW);
  assert.ok(after('shank').MTH_O>loose.MTH_O);
  const from=x=>after('recv',{pos:{x,z:0}},.01).BRW_Angry;
  assert.deepEqual(from(-1),from(1).reverse());
  const hit=after('attack',{speed:31,charge:1}), tip=after('attack',{tip:true});
  assert.ok(hit.JAW>tip.JAW);
  assert.equal(after('attack',{},.40),undefined);
  assert.equal(after('serve').phase,'strike');
  assert.ok(face(hit).JAW[0]>face(tip).JAW[0]);
  assert.deepEqual(face(hit,true).MTH_O,face(null,true).MTH_O);
  rig.force='calm';
  assert.equal(read({k:'hit'}),undefined);
}
console.log('Court expressions OK',Object.keys(PLAYERS).length,'players');
