// No colours, shirts, hair or expressions in the facial comparison. Use
// deformed geometry in head space, including the lids, brows and lips.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadFace, Face, PT} from '../js/face.js';
import {lookOf} from '../js/looks.js';
import {PLAYERS} from '../js/config.js';
import {MOODS} from '../js/mimic.js';
globalThis.fetch=path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
const src=await loadFace(), styles=new Set(), faces=[], profiles=new Set();
const parts=[PT.skin,PT.iris,PT.brow,PT.line,PT.mouth];
const regions=parts.map(k=>Array.from(src.part.keys()).filter(i=>src.part[i]===k &&
    (k!==PT.skin || src.P[3*i+1]<1.56 && src.P[3*i+2]>.02)));
const distance=(x,y)=>{
  let total=0;
  for(const region of regions){
    let diff=0;
    for(const i of region)for(let a=3*i;a<3*i+3;a++)diff+=(x[a]-y[a])**2;
    total+=diff/region.length;
  }
  return 1000*Math.sqrt(total/regions.length);
};
let nearest=Infinity, pair;
for(const key of Object.keys(PLAYERS)){
  const look=lookOf(key), face=new Face(src,look.shape);
  const id=look.style;
  assert(!styles.has(id),key+' shared style');
  styles.add(id);
  const hair=JSON.parse(await readFile(new URL('../assets/hair_'+id+'.json',import.meta.url)));
  assert(hair.h.ng>0 && !profiles.has(hair.g),key+' missing or repeated cut');
  profiles.add(hair.g);
  for(const [name,pose] of Object.entries(MOODS)){
    face.apply(pose,.004,.003);
    assert(face.pos.array.every(Number.isFinite),key+' '+name);
  }
  face.apply({});
  assert.deepEqual(face.pos.array,face.P0,key+' failed to relax');
  for(const [other,pts] of faces){
    const d=distance(pts,face.P0);
    if(process.env.PAIRS && d<Number(process.env.PAIRS))console.log(key,other,d.toFixed(2));
    if(d<nearest){nearest=d;pair=[key,other];}
  }
  faces.push([key,face.P0]);
}
assert.equal(styles.size,59);
console.log(styles.size,'cuts and neutral faces.',Object.keys(MOODS).length,'base expressions each.');
console.log('Closest neutral pair in five regions (mm RMS)',...pair,nearest.toFixed(3));
assert(nearest>.65,'nearly coincident neutral faces '+pair);
