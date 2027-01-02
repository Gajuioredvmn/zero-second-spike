// node dev/trial.mjs iron S
import assert from 'node:assert/strict';
import {fresh,join} from '../js/career.js';
import {Growth} from '../js/growth.js';
import {Pro} from '../js/pro.js';
import {trial,units,describe} from '../js/trial.js';
import {BALL_R} from '../js/config.js';
const me={...fresh(),spot:process.argv[3]||'W',team:process.argv[2]||'gale',build:1,h:175};
join(me);
const save={d:{saga:{ch:0},me},put(){throw Error('preview must not write');}};
const g=new Growth(save),p=new Pro(save),u=p.up(g).me;
const frozen=JSON.stringify(save.d),sheet=JSON.stringify(u);
for(const id of Object.keys(units)){
  const q=trial(u,id);
  for(const delta of [1,5,10]){
    const r=trial(u,id,delta);
    assert(Math.abs(r.rating-q.rating-delta)<1e-6);
    for(const [k] of units[id])
      assert((['push','stop','spent','ms'].includes(k)?r[k]<q[k]:r[k]>q[k]),[id,delta,k,q[k],r[k]]);
    assert(!/NaN|Infinity|undefined/.test(describe(u,id,delta)));
  }
}
for(const id of ['pow','srv'])for(const depth of [4.2,6.3,8.2]){
  const h=trial(u,id,5,'hall',depth),s=trial(u,id,5,'beach',depth);
  assert.equal(h.launch,s.launch);assert.equal(h.land,s.land);
  assert(h.bounce>s.bounce&&h.height>s.height);
  for(const sim of [h,s]){
    assert.equal(sim.at(sim.land).y,BALL_R);
    const v=sim.velocity(sim.land);
    assert.equal(3.6*Math.hypot(v.x,v.y,v.z),sim.bounce);
    assert(v.y>0&&sim.velocity(sim.land-.0001).y<0);
    assert(Math.abs(sim.at((sim.land+sim.until)/2).y-sim.height-BALL_R)<1e-6);
    assert(Math.abs(sim.at(sim.until).y-BALL_R)<1e-5);
    for(let i=0;i<=50;i++)assert(sim.at(sim.until*i/50).y>BALL_R-1e-6);
  }
}
assert.equal(frozen,JSON.stringify(save.d));assert.equal(sheet,JSON.stringify(u));
console.log(me.team,me.spot,'pass');
