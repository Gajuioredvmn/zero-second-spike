import assert from 'node:assert/strict';
import {League,LeaguePage,PLAN} from '../js/league.js';
import {RIVALS,TEAMS} from '../js/config.js';
import {Book,crew} from '../js/album.js';
import {ORDER} from '../js/faces.js';
const ids=['gale',...RIVALS];
const matchups=new Set();
assert.equal(PLAN.length,14);
for(const d of PLAN){
  assert.deepEqual([...d.flat()].sort(),[...ids].sort());
  for(const [h,a] of d)matchups.add(h+'-'+a);
}
assert.equal(matchups.size,56);
assert.deepEqual(new Set(ORDER),new Set(ids.flatMap(crew)));
assert.equal(ORDER.length,59);
for(const old of [false,true])for(const win of [false,true]){
  const save={d:{won:{},stk:{iron:['i_wave']}},put(){}};
  const book=new Book(save);
  assert(book.has('i_wave'));
  for(const id of RIVALS)assert(Array.isArray(save.d.stk[id]));
  const league=new League(save);
  league.start('normal');
  if(old)delete save.d.lg.format;
  const weeks=old?6:14, teams=old?4:8;
  assert.equal(league.rounds,weeks);
  const rivals={};
  for(let n=0;n<weeks;n++){
    const foe=league.foe();
    assert(foe && !league.final && league.open);
    rivals[foe]=(rivals[foe]||0)+1;
    if(rivals[foe]===2)assert.deepEqual(league.d.mem[foe],{L:.7});
    const r=league.done(win?[11,3]:[3,11],TEAMS.gale.six,{L:.7});
    assert.equal(r.others.length,teams/2-1);
    assert.equal(league.d.day,n+1);
    assert(league.table().every(t=>t.w+t.l===n+1));
    save.d=JSON.parse(JSON.stringify(save.d));
  }
  assert(Object.values(rivals).every(n=>n===2));
  assert.equal(Object.keys(rivals).length,teams-1);
  assert.equal(league.open,win);
  if(win){
    const before=league.table();
    assert.equal(league.foe(),before[1].id);
    assert(league.final);
    league.done([15,11],TEAMS.gale.six);
    assert.deepEqual(league.table(),before);
  }
  assert.equal(league.d.games.length,weeks*teams/2+1);
  assert.equal(league.d.rank,win?1:teams);
  assert.equal(league.d.champ==='gale',win);
  assert(!league.open);
  league.start('hard');
  assert.equal(league.rounds,14);
  assert.equal(league.d.n,2);
  assert.equal(save.d.hist.length,1);
}
console.log('59 portraits, 14 rounds, 56 ordered pairs, old and new saves, home/away fixtures and cup OK');
