// node dev/kit-career.mjs
import assert from 'node:assert/strict';
import {fresh,join} from '../js/career.js';
import {measure,jumpGain} from '../js/reach.js';
import {Growth,PARTNER,HOME,need,TOP,TREE_CAP,savingAt} from '../js/growth.js';
import {GEAR,loadGear,equip} from '../js/equipment.js';
import {Pro,ATTRS} from '../js/pro.js';
import {PLAYERS,TEAMS} from '../js/config.js';
import {Match,Player} from '../js/sim.js';
import {Street} from '../js/street.js';
import '../js/streetfolk.js';
const me={...fresh(),team:'gale',spot:'W',build:1,h:175};
join(me);
const save={d:{saga:{ch:0},me},fail:false,put(){return !this.fail;}};
const g=new Growth(save),p=new Pro(save);
const close=(v,w)=>assert.ok(Math.abs(v-w)<1e-9,v+' vs '+w);
const game=()=>new Match({up:p.up(g),away:'iron',seed:128});
const get=(m,k='me')=>m.teams[0].all.find(a=>a.key===k);
const baseline=structuredClone(PLAYERS.me);
const bare=p.ratings(g);
function costs(k,mode){
  const m=game(),q=get(m,k);
  m.state='rally';
  if(mode==='run')q.vx=5;
  if(mode==='jump')q.air={};
  if(mode==='dive')q.down=m.t+1;
  m.breathe(.2);
  return 1-q.sta+.0004*.2;
}
const actions=['run','dive','jump'],normal=actions.map(a=>costs('me',a));
for(let lv=1;lv<=TOP;lv++){
  assert.equal(g.at('me').lv,lv);
  assert.equal(g.points('me'),Math.min(TREE_CAP,lv));
  for(const [i,a] of actions.entries()){
    close(costs('me',a),normal[i]*(1-savingAt(lv)/100));
    close(costs(PARTNER.me,a),normal[i]);
  }
  assert.deepEqual(p.ratings(g),bare);
  g.give({me:need(lv)});
}
const ready=game(), rested=get(ready);rested.sta=.4;ready.state='timeout';ready.breathe(1);
close(rested.sta,.43);close(rested.d.jump,rested.d0.jump-.04);
assert.equal(g.at('me').lv,TOP);
assert.equal(get(game()).effort,.89);
const money=400;g.d.money=money;
const can=(slot,id,buy=true)=>equip(p,g,slot,id,buy);
assert.equal(can('shoe','dash'),false);
p.d.games=1;save.fail=true;
assert.equal(can('shoe','dash'),false);assert.deepEqual(p.d.gear,loadGear());
save.fail=false;
assert.equal(can('wrist','dash'),false);assert.equal(can('shoe','__proto__'),false);
assert.equal(g.d.money,money);
p.d.trust=12;save.d.saga.ch=1;p.d.visits.park.step=3;p.drill('block',10,1);
let expected=money;
for(const [id,q] of Object.entries(GEAR)){
  const before=structuredClone(p.d.gear);
  g.d.money=q.cost-1;assert.equal(can(q.slot,id),false);assert.deepEqual(p.d.gear,before);
  g.d.money=expected;
  assert.equal(can(q.slot,id),true,id);expected-=q.cost;
  assert.equal(can(q.slot,id),false,id);
  assert.equal(g.d.money,expected);
  const s=p.ratings(g).stats,v=get(game());
  for(const a of Object.keys(ATTRS))assert.equal(Math.round(100*v.d0[a]),s[a]);
  assert.equal(s[q.stat]-bare.stats[q.stat],q.pts);
  assert.equal(can(q.slot,null,false),true);
  assert.equal(can(q.slot,id,false),true);assert.equal(g.d.money,expected);
}
assert.deepEqual(PLAYERS.me,baseline);
assert.deepEqual(loadGear({have:['dash','fake','dash'],worn:{shoe:'flight',knee:'dash'}}),{have:['dash'],worn:{}});
const res={d:structuredClone(save.d),put(){}},pro=new Pro(res),growth=new Growth(res);
assert.deepEqual(pro.d.gear,p.d.gear);
assert.deepEqual(pro.ratings(growth),p.ratings(g));
p.d.job='attack';p.d.trust=50;p.d.mastery.attack=6;
close(get(game()).d0.pow,baseline.pow+.105);
const tally=measure(PLAYERS.me,p.up(g).me),athlete=get(game());
close(athlete.reach+athlete.blkH,tally.block);
const approx=jump=>measure({...baseline,jump});
const a=approx(.8),b=approx(.9);
close((b.spike-a.spike)*100,2.7985);close((b.serve-a.serve)*100,2.813);
close((b.block-a.block)*100,2);close(b.ms-a.ms,6.25869629034);
assert.match(jumpGain(.8,.05),/1.4.*1.0/);
const toss=new Match({up:p.up(g),away:'iron',seed:128});
toss.server=get(toss);toss.toss('jump');
close(toss.hit.pc.y,tally.serve);close(1000*(toss.hit.th-toss.hit.tj),tally.ms);
const capped=new Player('me',0,'OH',0,{pow:1,rec:1,jump:1,n:{}});
for(const a of ['pow','jump','rec']){close(capped.d0[a],1.2);close(capped.u[a],1.2-baseline[a]);}
g.d.got=Object.fromEntries(HOME.map(k=>[k,['near']]));
const m=game(),tm=m.teams[0],starter=get(m),buddy=get(m,PARTNER.me);
assert.equal(starter.near,2);
const other=TEAMS.gale.bench[0];
const off=m.change(0,buddy,other);assert.equal(starter.near,0);
m.change(0,off,buddy.key);assert.equal(starter.near,2);
for(let j=0;j<6;j++){
  tm.rot.forEach(q=>q.slot=q.slot%6+1);
  for(const srv of [0,1]){
    m.serving=srv;m.placeForServe(true);
    for(const q of tm.all)assert.equal(q.near,q.on&&get(m,PARTNER[q.key])?.on?2:0,q.key);
  }
}
const street=game();
new Street(street);
for(const q of street.teams[0].all){
  assert.equal(q.near,get(street,PARTNER[q.key])?2:0);
  close(q.spd,(4.6+1.8*q.d.spd)*1.1);
}
assert.deepEqual(PLAYERS.me,baseline);
console.log('99 levels, 3 costs, rest, stock, 6 purchases, storage failure, reload, caps, substitutions, 12 rotations and street OK');
