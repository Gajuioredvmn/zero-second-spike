import assert from 'node:assert/strict';
import {Match} from '../js/sim.js';
import {TEAMS} from '../js/config.js';
import {openSeries,startSet,restoreGame,checkpoint,finishSet,recordPoint,matchBall,sides,setOptions} from '../js/series.js';
import {simulate,Box} from '../js/seasonstats.js';
import {PointBook} from '../js/pointbook.js';
import {Scorebook} from '../js/pro.js';
const copy=o=>JSON.parse(JSON.stringify(o));
let data={lv:'normal'},squad={turn:2,six:TEAMS.gale.six};
const newGame=()=>{
  const o={best:5,seed:52},series=openSeries(data,'iron',o,squad);
  const m=new Match({away:'iron',human:null,...setOptions(series)});
  const g={m,series,o,pointbook:new PointBook(),logbook:new Scorebook(),leagueBook:new Box(),
           xp:{},nice:{},blockPoints:0};
  restoreGame(g);m.fast=true;
  return g;
};
let g=newGame(),events=0,bytes=0,rallies=0,prev,loaded=0,seeds=[];
for(let i=0;i<5;i++){
  let m=g.m;
  const target=m.opt.target;assert.equal(target,i===4?15:25);
  const serve=m.serving;
  if(i&&i<4)assert.equal(serve,1-prev);
  prev=serve;
  assert.equal(sides(g.series,[8,7]),(i%2)^+(i===4));
  assert.equal(matchBall(g.series,0),i>=3);
  seeds.push(m.opt.seed);
  for(let j=0;j<175000&&!m.over;j++){
    const dt=1/45;
    m.rt+=dt;m.step(dt);g.pointbook.capture(m);
    let resume=false;
    for(const e of m.ev){
      g.pointbook.see(e);g.logbook.see(e,m);g.leagueBook.see(e,m);
      if(e.type==='point'){
        recordPoint(g);g.xp.me=(g.xp.me||0)+13;
        if(!m.over){checkpoint(g,data,e.win);resume=rallies%6===2;}
        rallies++;
      }
      events++;
    }
    m.ev.length=0;
    if(resume){
      const active=g,m0=m;
      data=copy(data);g=newGame();m=g.m;loaded++;
      assert.deepEqual(m.score,m0.score);
      assert.equal(m.serving,m0.pendingRot??m0.serving);
      for(let t=0;t<2;t++)for(let n=0;n<6;n++){
        const p=m.teams[t].rot[n],old=m0.teams[t].rot[n];
        assert.equal(p.slot,m0.pendingRot===t?(old.slot+4)%6+1:old.slot);
        assert.equal(p.sta,old.sta);
      }
      assert.deepEqual(g.leagueBook.stat,active.leagueBook.stat);
      assert.deepEqual(g.logbook.stats,active.logbook.stats);
      assert.deepEqual(g.xp,active.xp);
      assert.equal(g.pointbook.points.length,active.pointbook.points.length);
      assert.deepEqual(m.stats,copy(m0.stats));
    }
  }
  assert(m.over&&Math.max(...m.score)>=target&&Math.abs(m.score[1]-m.score[0])>1);
  if(i!==4){
    // Force the test to cover all five intervals and sudden lead changes.
    m.score=i%2?[28,30]:[26,24];
  }
  assert.equal(finishSet(g,data),i===4);
  bytes=Math.max(bytes,JSON.stringify(data).length);
  if(i<4)g=newGame();
}
assert.equal(new Set(seeds).size,5);
assert.equal(g.xp.me,rallies*13);
assert(!data.contests['free-iron']);
assert.equal(g.pointbook.points.length,rallies);
assert.equal(new Set(g.pointbook.points.map(q=>q.n)).size,rallies);
assert(bytes<500000);
for(const best of [1,3,5]){
  const job={a:'gale',b:'bolt',seed:23556,best};
  const a=simulate(job);
  assert.deepEqual(a,simulate(job));
  if(best>1){
    assert.equal(Math.max(...a.score),(best+1)/2);
    assert.equal(a.sets.length,a.score[0]+a.score[1]);
    for(const r of Object.values(a.stat))assert.equal(r.games,1);
  }
}
const s=openSeries(data,'iron',{seed:200,best:3},squad),m=new Match({away:'iron',...setOptions(s)});
startSet(m,s);m.score=[31,30];
m.point(1,'kill',{p:m.teams[1].rot[1],kind:'spike',spd:17,opt:'L'});
assert(!m.over);assert.equal(m.matchPoint(),-1);
console.log('sets OK',{events,loaded,rallies,bytes,seeds});
