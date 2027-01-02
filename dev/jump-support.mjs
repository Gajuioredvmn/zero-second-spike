// Fixed roster, seed and stamina. Only the signed player's equipment
// can discount repeated jumps, never running, diving, or a teammate.
import assert from 'node:assert/strict';
import {fresh,dress} from '../js/career.js';
import {TEAMS} from '../js/config.js';
import {Match} from '../js/sim.js';

const me=fresh();
const six=TEAMS.gale.six.slice();
six[1]='me';
const close=(a,b)=>assert(Math.abs(a-b)<1e-9,[a,b].join(' vs '));
function run(tension,shape={},index=1,drill=false){
  dress({...me,sculpt:{tension,...shape}});
  const m=new Match({six,seed:537,drill,jumpSupport:tension/100});
  m.state='rally';
  const p=m.teams[0].rot[index];
  assert.equal(p.key,six[index]);
  const start=[p.d.pow,p.d.jump,p.d.rec,p.d.spd,p.d.blk,p.sb];
  const at=(t,k,same=false)=>{
    m.t=t;p.act.k=k;
    p.air=k==='idle'?null:same?p.air:{t};
    const before=p.sta;
    m.breathe(0);
    return (before-p.sta)/(1.15-(p.sb||0)*1.6);
  };
  close(at(1,'hit'),drill?0:.044);
  close(at(1.1,'hit',true),0);
  close(at(2,'idle'),0);
  const block=at(2.5,'blk');
  const last=at(6.5,'hit');
  close(at(10.501,'hit'),drill?0:.044);
  m.rally++;
  close(at(11.6,'blk'),drill?0:.024);
  p.down=13;
  close(at(12,'idle'),drill?0:.034);
  return {start,block,last,sta:p.sta};
}
const reference=run(0);
for(const fit of [-100,0,35,100,900]){
  const r=run(fit);
  const factor=1-.08*Math.min(1,Math.max(0,fit/100));
  close(r.block,.024*factor);close(r.last,.044*factor);
  assert.deepEqual(r.start,reference.start);
  for(const n of [-100,100,200])assert.deepEqual(run(fit,{size:n,space:n,level:n,softness:n}),r);
  close(run(fit,{},2).block,.024);
}
close(run(100,{},1,true).sta,1);
console.log('Jump support OK. Same rally, second jump ≤4 s, 0–8% only. No impact on attributes, body, team or drills.');
