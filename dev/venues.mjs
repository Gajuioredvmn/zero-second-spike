// node dev/venues.mjs — choosing a venue must not swap the two teams.
import assert from 'node:assert/strict';
import { Arena } from '../js/arena.js';
import { PLAN, League } from '../js/league.js';
import { TEAMS, RIVALS } from '../js/config.js';
import { Stands } from '../js/stands.js';
import { Builder } from '../js/props.js';

const season={day:0,format:8}, league=new League({d:{lg:season}});
const ids=[];
for(const day of PLAN.keys()){
  season.day=day;
  const rival=league.foe();
  ids.push(Arena.hostFor(rival,{league:1},season,PLAN));
  assert.equal(Arena.hostFor(rival,{},season,PLAN),rival);
  assert.equal(Arena.hostFor(rival,{drill:'dig'},season,PLAN),'gale');
  assert.equal(Arena.hostFor(rival,{demo:true},season,PLAN),'gale');
}
assert.equal(ids.filter(id=>id==='gale').length,7);
assert.deepEqual(ids.filter(id=>id!=='gale').sort(),[...RIVALS].sort());
for(const rank of [1,2]){
  const final={day:PLAN.length,rank};
  assert.equal(Arena.hostFor('bolt',{league:1,final:true},final,PLAN),rank===1?'gale':'bolt');
}

for(const hostSide of [0,1]){
  const stands=Object.assign(Object.create(Stands.prototype),{hostSide});
  const counts=[0,0];
  for(const seat of stands.places())counts[stands.section(seat)]++;
  const share=counts[hostSide]/(counts[0]+counts[1]);
  assert(share>.55 && share<.80);
  assert.equal(stands.section([14,1,-8,0,3]),1);
  assert.equal(stands.section([14,1,8,0,3]),0);
  const home=TEAMS.gale, away=TEAMS.iron;
  const board={fillRect(){},fillText(){},beginPath(){},arc(){},fill(){}};
  let shown;
  const a=Object.assign(Object.create(Arena.prototype),{
    host:hostSide?away:home,home,away,pulse:{value:2},
    props:{flip(score){shown=score.slice();}},stx:{},sc:{getContext:()=>board}
  });
  const scores=[0,0];
  a.setScore(scores,0);
  scores[1-hostSide]++;
  a.setScore(scores,1-hostSide);
  assert.equal(a.pulse.value,2);
  assert.deepEqual(shown,scores);
  scores[hostSide]++;
  a.setScore(scores,hostSide);
  assert.equal(a.pulse.value,0);
  a.pulse.value=1;
  a.setScore(scores,hostSide);
  assert.equal(a.pulse.value,1);
}
for(const id of new Set(ids)){
  const b=new Builder();
  Arena.prototype.gallery.call({host:TEAMS[id],venue:{paint:'#faa',light:'#ffa',trim:'#333',frame:'#ccc'}},b);
  assert(b.p.every(Number.isFinite));
  assert(b.i.length/3<5200);
  for(let i=0;i<b.p.length;i+=3)assert(Math.abs(b.p[i])>16 || Math.abs(b.p[i+2])>22);
}
console.log('Fourteen fixtures, single matches, finals, supporter sections, home scoring and roof clearance OK');
