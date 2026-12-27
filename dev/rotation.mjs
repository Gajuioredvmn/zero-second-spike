// node dev/rotation.mjs — ordinary points and credited highlights take
// different paths. Exercise both, including the saved rotation across games.
import assert from 'node:assert/strict';
import { PLAYERS } from '../js/config.js';
import { MINE,cardOf } from '../js/own.js';
import { Film } from '../js/film.js';
import { listen, responseCount } from '../js/acknowledge.js';

const arms=J=>{
  const track=J.k.map(([,,o])=>[o.a,o.b]);
  return [JSON.stringify(track),JSON.stringify(track.map(([a,b])=>[b,a]))].sort()[0];
};
let featured=0;
for(const key of Object.keys(PLAYERS)) {
  const p={key,team:0,on:true,d:PLAYERS[key]}, mate={...p,key:key==='ace'?'setter':'ace'};
  const m={score:[0,0],players:[p,mate],opt:{target:11},t:0,teams:[{rot:[p]}]};
  const g={m,an:new Map([[p,{}],[mate,{}]]),ch:new Map([[p,{}],[mate,{}]]),later(){}};
  let memo={}, director;
  const seen=new Set();
  for(let i=0;i<responseCount;i++){
    if(!(i%3))director=new Film(g,{},memo=JSON.parse(JSON.stringify(memo)));
    m.score=[i%3,0];
    const point={win:0,by:p,why:'kill',rally:1};
    const length=director.celebrate(point,.75);
    const a=g.an.get(p).card,b=g.an.get(mate).card;
    assert.equal(length,2.30);
    assert(a.t0<b.t0 && a.J.ack!==b.J.ack);
    for (const {J,t0} of [a,b]) {
      const [t,d]=J.k.at(-1);
      assert(t+d+t0<=length+.75,key+' late gesture');
    }
    seen.add(arms(a.J));
    // Answering another scorer cannot use up a credited reaction.
    director.celebrate({...point,by:mate},.75);
  }
  assert.equal(seen.size,12,key);
  assert.equal(new Set(Array.from({length:6},(_,i)=>arms(listen(key,i)))).size,6);
  const cards=MINE[key].filter(id=>id.includes(':')&&!id.includes(':ack'));
  const shown=new Set();
  for(let i=0;i<cards.length;i++) {
    if(!(i%4))director=new Film(g,{},memo=JSON.parse(JSON.stringify(memo)));
    const id=director.card(p,false,true);
    if(i<44)assert.equal(!!cardOf(id).portrait,i%11===0,id);
    shown.add(id);
  }
  assert.deepEqual(shown,new Set(cards));
  featured+=shown.size;
}
console.log('31 rotations, 12 distinct scoring actions each, 6 background reactions,',featured,'highlights');
for(const team of [0,1]) {
  const [hitter,setter,passer,pal]=Array.from({length:4},()=>({on:true,team}));
  const m={rally:1,pairs:[[hitter,pal]]};
  const f=new Film({m},{});
  const kill={by:hitter,why:'kill'}, set={type:'set',p:setter,to:hitter};
  f.trackTouch({type:'recv',p:passer,dive:true});
  f.trackTouch(set);
  assert.equal(f.partner(hitter,kill),passer);
  assert.equal(f.partner(hitter,{...kill,why:'ace'}),pal);
  assert.equal(f.partner(hitter,{...kill,why:'stuff'}),pal);
  f.trackTouch({type:'recv',p:passer});
  f.trackTouch(set);
  assert.equal(f.partner(hitter,kill),setter);
  f.trackTouch({type:'recv',p:passer,sw:true});
  f.trackTouch(set);
  assert.equal(f.partner(hitter,{...kill,why:'tool'}),passer);
  passer.on=false;
  assert.equal(f.partner(hitter,kill),setter);
  m.rally++;
  assert.equal(f.partner(hitter,kill),pal);
  f.trackTouch(set);
  f.trackTouch({type:'newRally'});
  assert.equal(f.partner(hitter,kill),pal);
}
