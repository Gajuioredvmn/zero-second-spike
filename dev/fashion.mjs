// Wardrobe invariants. Rendering and real handoff are tested in extra/wardrobe.js.
import assert from 'node:assert/strict';
import { BASE, SETS, part, CUTS, DYES, PRINTS, total, CATEGORIES, fit, activeFit, casual, closet } from '../js/fashion.js';
import {dressOutside} from '../js/tailoring.js';
for(const key of ['top','pants']){
  const state=new Set(),preset=new Set(),names=new Set();
  const c={court:true,u:{},body:{material:{defines:{}}},lineB:{material:{defines:{}}}};
  for(let id=0;id<total(key);id++){
    const g=part(key,id),a=fit({...BASE,[key]:id});assert.equal(a[key],id);
    assert.ok(g.name&&g.style&&!g.name.includes('undefined'));
    assert.equal(g.cut*PRINTS.length+g.print,id);
    names.add(g.name);preset.add(CUTS[key][g.cut].slice(2,6).join(',')+':'+g.print);
    dressOutside(c,a,true);
    state.add(['uWear','uTrouser','uBlouse','uCuff','uTrim'].flatMap(k=>c.u[k].value.toArray()).join());
    assert.equal(c.u.uTrim.value.z,1);
  }
  for(const set of [state,preset,names])assert.equal(set.size,total(key));
  dressOutside(c,null);assert.equal(c.body.material.defines.CIVIL,undefined);
  assert.ok(names.size>1000);
}
assert.equal(new Set(PRINTS).size,PRINTS.length);
assert.equal(new Set(DYES.map(row=>row[1])).size,DYES.length);
for(const [,look] of SETS){
  assert.deepEqual(fit(look),look);
  const game=activeFit(look,true);
  assert.equal(game.hat,0);assert.equal(game.ear,0);assert.equal(game.top,look.top);
  assert.equal(game.glass,look.glass>=7&&look.glass<12?0:look.glass);
  assert.deepEqual(activeFit(look,false),look);
}
for(const k of ['me','setter','ace','tower','tang'])for(let day=0;day<32;day++){
  const a=casual(k,'hot',day);assert.deepEqual(fit(a),a);
  assert.deepEqual(a,casual(k,'hot',day));
}
for(let day=1;day<=13;day++){
  assert.notEqual(casual('quick','sunny',day).topDye,casual('setter','clever',day).topDye);
}
const d={saga:{closet:{wear:{hat:-1,top:Infinity,glass:'nine',ear:-2},looks:[null,BASE],liked:{pants:[1,1,-1,2,'test',1536]}}}};
const q=closet({d});assert.deepEqual(q.wear,BASE);assert.deepEqual(q.looks[1],BASE);assert.deepEqual(q.liked.pants,[1,2]);
console.log('Verified',Object.fromEntries(Object.keys(CATEGORIES).map(k=>[k,total(k)])),DYES.length,'dyes',SETS.length,'sets');
