// node dev/rally-form.mjs — check the actual phrase selector for every
// player. Approaching, making a contact and recovering stay one choice.
import assert from 'node:assert/strict';
import {PLAYERS} from '../js/config.js';
import {onBall} from '../js/onball.js';
import {rallyForm} from '../js/rallyForm.js';

function sequence(key,seed,kind,animationSeed=0) {
  const p={key,d:PLAYERS[key],on:true,team:0,s:1,x:0,z:3,yaw:Math.PI,down:-1};
  const m={opt:{seed},rally:0,state:'pass',lastTouch:p};
  const rig={p,m,seed:animationSeed,c:{joined:0}};
  const ids=[];
  const read=(t,frame={})=>{
    m.t=t;
    onBall(rig,frame,t);
    return rallyForm(rig,frame);
  };
  for(let i=0;i<36;i++){
    m.rally++;p.vx=i%3?0:i%2?-3:3;
    const tc=3*i+1, t0=tc-1;
    const a=p.act={k:kind==='set'?'set':kind==='dig'?'recv':'hit',style:'plat',
      run:true,fl:.3,t0,tc,tj:tc-.32,start:t0+.1,opt:'L',sd:i%2?1:-1,p:{x:.25,y:.72,z:2.5}};
    m.state=kind==='strike'?'set':'pass';
    let id;
    for(let n=-30;n<=16;n++){
      const t=tc+n/30;
      if(n===-14 && a.k==='hit')p.act={...a};
      if(n===0) {
        if(kind==='set') {p.act={...a,after:true,t0:t};m.state='set';}
        if(kind==='strike')p.act.done=true;
      }
      const form=read(t);
      if(Math.abs(n)<=3)assert(!form);
      if(!form)continue;
      if(!id)id=form.id;
      assert.equal(form.id,id);
      assert(form.id.startsWith(kind+'-'));
      assert(form.pose.length===6 && form.pose.every(Number.isFinite));
      assert([1,-1].includes(form.side));
      assert(!read(t,{ik:{w:1}}));
    }
    assert(id,key+' '+kind+' missing');
    assert(!ids.slice(-4).includes(id),key+' '+kind+' repeated '+id);
    ids.push(id);
  }
  return ids;
}
for(const kind of ['strike','set','dig']){
  for(const key of Object.keys(PLAYERS)){
    const ids=sequence(key,419,kind);
    assert.deepEqual(ids,sequence(key,419,kind));
    assert.notDeepEqual(ids,sequence(key,420,kind));
    assert.equal(new Set(ids).size,6,key+' '+kind);
    assert.deepEqual(sequence(key,419,kind,.68),ids);
    assert.notDeepEqual(sequence(key,undefined,kind,.33),sequence(key,undefined,kind,.71));
  }
  console.log(kind,Object.keys(PLAYERS).length,'profiles, 6 forms each, stable within a play, no repeat in previous four choices');
}

// A hard pass can turn into a seated recovery on the contact tick.
// The live dig controller replaces the landing phrase in that case.
for(const key of Object.keys(PLAYERS)){
  const act={k:'recv',style:'plat',tc:1,t0:0,sd:1,p:{x:.25,y:.72,z:2.5}};
  const p={key,d:PLAYERS[key],on:true,team:0,yaw:Math.PI,down:-1,x:0,z:3,act};
  const m={opt:{seed:1},state:'pass',lastTouch:p,rally:2,dig:{spd:21}};
  const rig={p,m,c:{joined:0,wp:Array(17).fill({y:.74})}};
  let before,after;
  for(let i=0;i<=80;i++){
    m.t=i/30;
    if(i===30){act.style='sit';act.how='sit';p.fell=act;p.down=2.55;}
    const s={nofoot:i>37 && m.t<p.down-.14};
    onBall(rig,s,m.t);
    const form=rallyForm(rig,s);
    if(form?.weight>.18){
      if(i<30)before=form.id;
      else after=form.id;
    }
  }
  assert(before && before===after,key+' changed form on sitting down');
  assert.equal(rig.formBook.dig.count,1);
}
console.log(Object.keys(PLAYERS).length,'hard passes carry one choice through the seated recovery');
