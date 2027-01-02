// Every club x every position, both sides of the selection match.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {fresh,join,SPOTS} from '../js/career.js';
import {TEAMS,RIVALS,was} from '../js/config.js';
import {ALL,fits} from '../js/squad.js';
import {chapters} from '../js/match-level.js';
import {Growth} from '../js/growth.js';
import {tasks} from '../js/people.js';
import * as R from '../js/road.js';
const [,file,team,spot]=process.argv;
if(!team){
  const reports=[];
  for(const t of ['gale',...RIVALS])for(const s of Object.keys(SPOTS)){
    reports.push(execFileSync(process.execPath,[fileURLToPath(import.meta.url),t,s],{encoding:'utf8'}));
  }
  console.log('32 club & position pairings, 4,480 episodes, 64 tryouts, 8,960 matches, 7 chapters complete.');
  console.log(reports[0]);
  process.exit();
}
const data={me:{...fresh(),team,spot,no:13},saga:{ch:0,st:1}},S=data.saga;
const g=new Growth({d:data,put(){}});join(data.me);
assert.equal(was('gale'),team);
assert(R.ready(S));R.enroll(S);
const senior=R.challenger();
assert(fits(senior,'me'));
for(const win of [false,true]){
  const st=structuredClone(S),a=R.trialTeams(st);
  assert.equal(new Set(a.flat()).size,6);
  assert.equal(a[0].length,3);assert.equal(a[1].length,3);
  assert(a[0].includes('me'));assert(a[1].includes(senior));
  assert.equal(R.agenda(st),'trial');
  assert(!R.ready(st));
  assert(!R.matchDay(st));
  assert(R.settleTrial(st,win,win?[7,2]:[3,7]));
  assert(!R.settleTrial(st,!win,[1,7]));
  for(const k of ALL){
    const std=TEAMS.gale.six;
    if(std.includes(k))continue;
    for(const [i,id] of std.entries())if(fits(id,k)){
      const arranged=std.slice();arranged[i]=k;
      const {six,starter}=R.lineUp(st,arranged);
      assert.equal(starter,win);
      assert.equal(six.includes('me'),win);
      if(!win)assert(six.includes(senior));
      assert(new Set(six).size===6&&six.every((k,i)=>fits(k,std[i])&&ALL.includes(k)));
    }
  }
}
R.settleTrial(S,false,[3,7]);
const lv=[],actionKeys=Object.keys(tasks);
const G=()=>({o:{},m:{stats:{},state:'set',rt:42,stR:22}});
const idle=G();
R.openTrack(idle,S);
for(const state of ['point','intro','timeout','done','serveWait','preServe']){
  idle.m.state=state;R.tick(idle,.04);
}
assert.equal(idle.road.live,0);
idle.m.state='pass';R.tick(idle,.1);
idle.m.stats.press=2;R.onPlay(idle,{type:'point'});
assert.equal(idle.road.time,0);
assert.deepEqual(R.earn(idle,{me:200}),{});
const record=(d,t,success)=>{
  const game=G();
  game.o=R.forGame(data,d);game.away=d.away;
  R.openTrack(game,S);
  R.tick(game,.032);game.m.stats.livePress=1;
  R.onPlay(game,{type:'point',score:[1,0]});
  assert.equal(game.road.time,.032);game.road.time=t;
  game.personal={grade:'B',won:success};
  game.m.score=success?[2,1]:[0,2];
  const val=R.tally(S,game);
  assert.equal(val.value,t);
  assert(!R.tally(S,game));
  g.give(R.earn(game,{me:32}));
  const won=R.settleDay(S,game,success);
  assert(won&&won.won===success);assert(!R.settleDay(S,game,true));
};
for(;S.ch<7;S.ch++){
  for(let i=0;i<20;i++){
    const p=R.current(S);assert.equal(R.agenda(S),'scene');
    const task=actionKeys[i%actionKeys.length];
    assert(!R.choice(S,5,task,1));
    assert(R.choice(S,i%2,task,i%3));
    assert.equal(R.agenda(S),'match');
    const day=R.matchDay(S);
    assert(day.target>=chapters[S.ch]&&day.target<=chapters[S.ch]+12);
    assert(TEAMS[day.away]);
    const a=R.gamePlan(day.plan,day.away);
    assert(a.w&&Object.values(a.w).every(Number.isFinite));
    record(day,1224,i%4!==0);
    assert.equal(R.agenda(S),'practice');
    assert(!R.payoff(S)&&!R.ready(S));
    record(R.matchDay(S,false,i%3),2376,i%3!==0);
    assert.equal(R.agenda(S),'payoff');
    const r=R.payoff(S);assert(r);
    assert(!R.payoff(S));g.give({me:r.xp});
    assert.equal(p.sec,(i+1)*3600);
  }
  assert.equal(R.agenda(S),'rank');assert(R.ready(S));
  lv.push(g.at('me').lv);
}
assert.equal(R.current(S),undefined);assert(R.ready(S));
assert.equal(S.road.years.reduce((a,b)=>a+b.sec,0),504000);
assert(lv.every((n,i)=>n>=chapters[i]+7&&n<=chapters[i]+16));
console.log('20 active hours each, no gym bonus, last levels:',lv);
