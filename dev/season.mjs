// node dev/season.mjs [club] [position] [season seed]
// Play all regular-season rallies in the same simulation used by the game.
// Recording, an interrupted round, a reload, awards and the signing boundary.
import assert from 'node:assert/strict';
import {Season,club,CLUB_IDS,ROUNDS,leaders,standings} from '../js/season.js';
import {PLAN} from '../js/league.js';
import {Scorebook,Pro} from '../js/pro.js';
import {fresh,join} from '../js/career.js';
import {Box} from '../js/seasonstats.js';
import {TEAMS} from '../js/config.js';
import {Growth} from '../js/growth.js';
import {Bond} from '../js/bond.js';
import {Squad} from '../js/squad.js';
import {Match} from '../js/sim.js';

const [team='iron',spot='W',seed='404']=process.argv.slice(2);
assert(CLUB_IDS.includes(team));
const me={...fresh(),name:'方小羽',no:7,team,spot,build:1,h:176,sculpt:{waist:-32}};
const save={d:{me,won:{},saga:{ch:2,st:1,closet:{wear:{top:1511}}}},put(){this.writes++;},writes:0};
join(me);const name=TEAMS.gale.name;
new Growth(save).check();
new Squad(save).check();
const bond=new Bond(save);
let p=new Pro(save),s=new Season(save,p);
s.d.seed=+seed;
assert.equal(club(team).name,name);
assert(!s.rotation().starter);
assert.equal(s.rotation().six.filter(k=>k==='me').length,0);
assert.equal(new Set(s.rotation().six).size,6);
p.d.trust=37;assert(s.rotation().starter);
save.d.saga.sta={me:.19};assert(!s.rotation().starter);save.d.saga.sta={me:1};p.d.trust=0;
for(const pair of PLAN){
  assert.equal(pair.length,4);
  assert.equal(new Set(pair.flat()).size,8);
}
assert.equal(ROUNDS,14);
let first=true,points=0,rallies=0,subs=0,salaries=0,press=0,final='cpu',matches=0;
for(let i=0;i<ROUNDS+1;i++){
  if(i===7){
    save.d=structuredClone(save.d);
    p=new Pro(save);s=new Season(save,p);
    assert.equal(s.day,i);
    assert.equal(s.team,team);
  }
  const pre=s.token;
  if(i===0){
    const old=structuredClone(s.d);
    await s.prepare();assert.deepEqual(old,s.d);
  }
  const o=await s.next();
  if(!o){assert.equal(i,14);break;}
  const {fixture:fx}=o;
  if(i===14)final='user';
  assert.equal(pre,fx.token);assert.equal(s.day,i);assert(!fx.results.some(a=>[a.a,a.b].includes(team)));
  assert.equal(fx.results.length,i===14?0:3);
  const away=s.awayId;
  assert.notEqual(away,'gale');
  const m=new Match({away,six:fx.six,human:null,target:o.target,cap:o.final?21:17,seed:+seed*31+i*277,know:o.know});
  m.fast=true;m.tmo=[0,0];
  const g={o,m,away,logbook:new Scorebook(),leagueBook:new Box()};
  assert(!s.record(g));
  for(let n=0;n<90000&&!m.over;n++){
    m.rt+=1/30;m.step(1/30);
    for(const e of m.ev){
      g.logbook.see(e,m);g.leagueBook.see(e,m);
      if(e.type==='point'&&!e.over&&!m.teams[0].rot.some(q=>q.key==='me')&&m.score[0]+m.score[1]>=fx.early){
        m.change(0,m.teams[0].rot.find(a=>a.key===fx.standin),'me');subs++;
      }
    }
    m.ev.length=0;
  }
  assert(m.over);assert(g.leagueBook.stat.me,'bench entered match');
  const won=m.score[0]>m.score[1],r=p.finish(g,won);
  for(const k of ['pass','points','aces','assist','block','stuff','sets','play','clean'])
    assert.equal(g.leagueBook.stat.me[k],r.stats[k],k+' divergence');
  if(i<14){
    points+=r.stats.points;
    rallies+=m.stats.rallies.length;
    matches+=4;
  }else matches++;
  assert(s.record(g));assert(!s.record(g));
  salaries+=r.salary;
  if(s.d.interview){
    assert.equal(await s.next(),null);
    const fans=p.d.fans;
    const j=s.d.interview.choices.findIndex(r=>r.fans);
    assert(s.answer(j,bond));assert(p.d.fans>fans);
    assert.equal(s.answer(j,bond),null);press++;
  }else assert(!first);
  first=false;
}
assert(s.finished);assert.equal(s.d.box.me.points,points);
assert.equal(s.d.box.me.games,14);assert.equal(s.d.earnings,salaries);
assert.equal(s.archive.length,1);assert(press>1);
assert.equal(s.d.days.flat().length,56);
assert.equal(new Set(s.d.days.flat().map(g=>g.a+'/'+g.b)).size,56);
assert(s.d.days.flat().every(g=>g.score[0]!==g.score[1]));
assert.equal(standings(s.d).reduce((n,r)=>n+r.w,0),56);
assert(standings(s.d).every(q=>q.w+q.l===14));
assert.equal(s.d.cup.a,s.table[0].id);assert.equal(s.d.cup.b,s.table[1].id);
assert(s.d.offers.length>=2);
assert.equal(s.d.offers[0].team,team);
for(const m of s.d.medals)assert.equal(m.value,leaders(s.d,m.id)[0].value);
assert.equal(s.d.cup.winner,[s.d.cup.a,s.d.cup.b][Number(s.d.cup.score[1]>s.d.cup.score[0])]);
assert(s.d.medals.length>=5);
assert(s.d.days.every(games=>new Set(games.flatMap(g=>[g.a,g.b])).size===8));
const old=JSON.stringify(save.d);
assert.throws(()=>s.sign(team,{setItem(){throw new Error('quota');}}));
assert.equal(JSON.stringify(save.d),old);
assert.equal(s.sign('bogus',{}),false);
const store={setItem(k,v){this[k]=v;},getItem(k){return this[k];}};
const amount=save.d.rpg.money;
const offer=s.d.offers[1];
const desc=[s.d.appear,s.d.starts,s.d.earnings];
assert(s.sign(offer.team,store));
const next=JSON.parse(store.zerospike);
assert.equal(s.d.year,2);assert.equal(s.day,0);assert(!s.sign(team,store));
assert.equal(next.me.team,offer.team);assert.equal(next.me.sculpt.waist,-32);
assert.equal(next.saga.closet.wear.top,1511);assert.equal(next.saga.ch,2);
assert.equal(next.rpg.money,amount+offer.fee);assert.equal(next.saga.archive.length,1);
assert.equal(next.saga.archive[0].team,team);assert.equal(next.saga.archive[0].stats.points,points);
assert.equal(next.saga.season.contract.team,offer.team);
console.log({team,spot,points,rallies,desc,press,subs,final,matches,transfer:offer.team});

