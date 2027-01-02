// Distinct kit fits follow each player across squads. An explicit edit wins.
import assert from 'node:assert/strict';
import {TEAMS,PLAYERS} from '../js/config.js';
import '../js/streetfolk.js';
import {LOOKS,lookOf,defaultContour} from '../js/looks.js';
import {saveEdit,savedEdit} from '../js/sculpt.js';
import {dress,fresh} from '../js/career.js';

const store=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)
}});
const dist=Array(5).fill(0), keys=Object.keys(PLAYERS);
assert.equal(keys.length,77);
for(const team of Object.values(TEAMS)){
  const members=new Set([...team.six,...team.bench||[],team.libero]);
  assert.equal(new Set([...members].map(defaultContour)).size,team.street?3:5,team.id);
}
for(const key of keys){
  const fit=defaultContour(key);
  assert.ok(fit>=1&&fit<=5,key);
  dist[fit-1]++;
  assert.equal(lookOf(key).contour,fit);
  saveEdit(key,{size:12});
  assert.equal(lookOf(key).contour,fit);
  const other=fit%5+1;
  saveEdit(key,{contour:other,size:12});
  assert.equal(lookOf(key).contour,other);
  assert.equal(lookOf(key,{}).contour,fit);
  assert.equal(savedEdit(key).contour,other);
  saveEdit(key,{});
  assert.equal(lookOf(key).contour,fit);
}
for(const k in LOOKS)if(!PLAYERS[k])assert.equal(defaultContour(k),0);
saveEdit('me',{contour:3});
dress({...fresh(),no:11,sculpt:{contour:4}});
assert.equal(lookOf('me').contour,4);
dress({...fresh(),no:11});
assert.equal(lookOf('me').contour||0,0);
console.log('Career, academy and street fits',dist);
