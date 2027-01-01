// node dev/pro.mjs [clubId spot] — no GPU, exercises the real rally and rotation code.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import '../js/streetfolk.js';
import { TEAMS, PLAYERS, RIVALS } from '../js/config.js';
import { fresh, join } from '../js/career.js';
import { PARTNER, Growth } from '../js/growth.js';
import { Pro, TASKS, CIRCUIT, Scorebook } from '../js/pro.js';
import { Match } from '../js/sim.js';
import { GOALS, Street } from '../js/street.js';
import { CHAPTERS, PROWL } from '../js/saga.js';
const [club,spot]=process.argv.slice(2);
if(!club){
  for(const team of ['gale',...RIVALS])for(const pos of ['W','M','O','S']){
    const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),team,pos],{stdio:'inherit'});
    assert.equal(child.status,0,team+'/'+pos);
  }
  console.log('8 clubs x 4 positions passed');
  process.exit(0);
}
const me={...fresh(),team:club,spot};join(me);
const save={d:{saga:{ch:7},me},put(){}}, growth=new Growth(save), pro=new Pro(save);
assert.equal(pro.daypart,'早晨');
assert.equal(pro.d.games,0);assert.equal(pro.d.fans,154);assert.ok(PARTNER.me);
const a={team:0,key:'me',on:true},b={team:0,key:PARTNER.me,on:true},c={team:1,key:'other',on:true};
const book=new Scorebook(), see=(type,p,o={})=>book.see({type,p,...o});
see('serve',a);see('set',a,{to:b});see('attack',b);see('block',c,{result:'stuff'});
see('recv',a,{q:.92});see('set',b,{to:a});see('attack',a);see('point',null,{win:0,why:'kill',by:a});
assert.equal(book.stats.assist,0);assert.equal(book.stats.pass,1);assert.equal(book.stats.serve,1);
see('set',a,{to:b});see('attack',b);see('point',null,{win:0,why:'tool',by:b});
assert.equal(book.stats.assist,1);
see('attack',a);see('point',null,{win:0,why:'kill',by:a,info:{kind:'tip'}});
assert.equal(book.stats.points,2);assert.equal(book.stats.attack,1);
let t=0;
for(const key of RIVALS){
  assert.ok(PROWL[key]?.at);
  assert.ok(CHAPTERS.find(q=>q.rival===key).foe.tri.every(p=>PLAYERS[p]));
}
for(const key of [null,...CIRCUIT]){
  const f=key?pro.fixture(key):{team:RIVALS[0]};
  let m=new Match({human:null,away:f.team,up:pro.up(growth),target:3,cap:6,seed:35+t});
  const st=key?new Street(m,f.goal):null;
  m.fast=true;m.tmo=[0,0];
  const g={m,st,away:f.team,o:{street:key?{court:key,tour:true}:null},logbook:new Scorebook()};
  assert.equal(pro.finish(g,false),null);
  for(let n=0;!m.over&&n<18000;n++){
    m.rt+=1/30;m.step(1/30);
    for(const e of m.ev)g.logbook.see(e,m);
    m.ev.length=0;
  }
  assert.ok(m.over,'stuck '+key+'/'+m.state);
  const result=pro.finish(g,st?!!st.won:m.score[0]>m.score[1]);
  assert.equal(pro.finish(g,false),result);
  assert.equal(pro.d.games,++t);assert.ok(result.stats.points<=m.score[0]);
  assert.equal(pro.hour,Math.min(3,t));
  assert.ok(Number.isFinite(pro.ratings(growth).overall));
  if(st)assert.equal(pro.d.visits[key].step,+st.won);
  else assert.ok(g.logbook.played||g.logbook.stats.play||spot==='M');
}
for(const key of CIRCUIT){
  for(let i=0;i<12;i++){
    const f=pro.fixture(key);
    assert.ok(TEAMS[f.team]&&GOALS[f.goal],key+'/'+JSON.stringify(f));
    const g={m:{over:true,score:[3,0]},away:f.team,o:{street:{court:key,tour:true}},logbook:new Scorebook()};
    g.logbook.played=true;
    pro.finish(g,true);
  }
  assert.equal(pro.d.visits[key].step,3);
}
assert.equal(pro.stars,18);assert.equal(pro.d.deals.local.paid,true);
assert.equal(pro.choose('local'),false);
assert.equal(pro.choose('club'),true);
for(const k of Object.keys(TASKS)){
  const base=JSON.stringify(PLAYERS.me);pro.pick(k);
  for(let i=0;i<6;i++){
    const g={m:{over:true,score:[11,2]},o:{defend:true},away:pro.challenger,logbook:new Scorebook()};
    g.logbook.played=true;g.logbook.stats[k]=TASKS[k].goal;
    assert.equal(pro.finish(g,true).met,true);
  }
  assert.equal(pro.skill(),3);assert.ok(pro.up(growth).me[TASKS[k].attr]>=.075);
  assert.equal(base,JSON.stringify(PLAYERS.me));
}
assert.ok(pro.d.deals.club.paid);assert.equal(pro.d.diary.length,10);assert.equal(pro.d.defenses,30);
assert.equal(pro.daypart,'黃昏');
pro.morning();
assert.equal(pro.daypart,'早晨');
const fwd=new Pro({d:{saga:{ch:1,pro:{games:3,sunrise:100}}}});
assert.equal(fwd.hour,0);
assert.deepEqual(new Pro({d:JSON.parse(JSON.stringify(save.d))}).d,pro.d);
console.log(club,spot,pro.d.games,'ok');
