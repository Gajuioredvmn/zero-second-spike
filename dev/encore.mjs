// Test actual gesture tracks, ignoring card id, timing and camera.
import assert from 'node:assert/strict';
import { ENCORE } from '../js/encore.js';
import { PLAYERS } from '../js/config.js';
import { MOODS } from '../js/mimic.js';
import { Film } from '../js/film.js';
import { cardOf, MINE } from '../js/own.js';

const motions=new Set(), faces=new Set();
for(const key of Object.keys(PLAYERS)){
  const ids=ENCORE[key];
  assert(ids.length>=100);
  const memo={}, seen=new Set();
  // Recreate the director and serialize its save every short match.
  const length=MINE[key].filter(id=>id.includes(':')).length;
  assert(length>100);
  assert.equal(new Set(MINE[key]).size,MINE[key].length);
  let film;
  for(let n=0;n<length;n++){
    if(!(n%4))film=new Film({onCourt:true},null,JSON.parse(JSON.stringify(film?.memo||memo)));
    const id=film.card({key},n%9===0);
    assert(!seen.has(id),id);
    seen.add(id);
  }
  for(const id of ids){
    assert(seen.has(id),id);
    const J=cardOf(id);
    const track=JSON.stringify(J.k.map(([, ,o])=>[o.a,o.b]));
    const face=JSON.stringify(J.e.map(([,m])=>{
      assert(MOODS[m],m);
      return MOODS[m];
    }));
    assert(!motions.has(track),id);
    assert(!faces.has(face),id);
    motions.add(track);faces.add(face);
    assert.equal(J.k.length,4);
    assert.equal(J.e.length,4);
    for(let i=0;i<J.k.length;i++){
      const [time,d,{a,b}]=J.k[i];
      assert(a&&b&&time===J.e[i][0] && time+d<(J.k[i+1]?.[0]??J.T),id);
      for(const q of [a,b])assert(q.slice(1,4).every(Number.isFinite),id);
    }
  }
}
console.log(motions.size,'distinct arm sequences,',faces.size,'distinct mood sequences, no repeats across matches');
