// node dev/face-numbers.mjs. Check real shape parameters, not labels.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {designs,chinTips,faceCount,numberCode,numberedFace,numberOf,selected} from '../js/designs.js';
import {features,fresh,dress,STYLES} from '../js/career.js';
import {sculpt} from '../js/sculpt.js';
import {loadFace,reshape} from '../js/face.js';
import {lookOf} from '../js/looks.js';
import {readLook,lookCode,faceNumber,editGroup,pickNose,applyLook,rollLook} from '../js/appearance.js';
globalThis.fetch=s=>({json:()=>JSON.parse(readFileSync(s))});
const mesh=await loadFace();
const groups={
  face:['w','jaw','cheek','chin'],eyes:['eye','eyeH','tilt','gap','eyeY','lid','arc','iris'],
  brows:['brow','arch','tail','peak','stroke'],mouth:['mw','my','lip','crook'],
  nose:['nose','noseY','noseW','bridge'],tip:['tipW']
};
const numbered=n=>numberedFace(numberCode(n));
let count=1;
const base=numbered(14012);
function vertexSample(s){
  const pts=new Float32Array(mesh.P.length),v=[],warp=reshape(s);
  for(let i=0;i<mesh.nv;i++){
    warp(mesh.P[3*i],mesh.P[3*i+1],mesh.P[3*i+2],v,mesh.part[i]);
    pts.set(v,i*3);
  }
  return Buffer.from(pts.buffer).toString('base64');
}
for(const [group,fields] of Object.entries(groups)){
  const params=new Set(),heads=new Set(),rows=group==='tip'?chinTips:designs[group];
  for(const row of rows){
    const a=group==='tip'?{...base,sculpt:{...base.sculpt,tipW:row[1]}}:
      group==='nose'?pickNose(base,row.i):editGroup(base,group,row.i);
    if(group!=='tip')assert.equal(selected(a,group),row.i);
    const shape=sculpt({shape:features(a)},a.sculpt).shape;
    const sample=fields.map(k=>shape[k]||0).join('/');
    assert(!params.has(sample),group+' '+sample);
    params.add(sample);
    for(const [other,fields] of Object.entries(groups)){
      if(other===group)continue;
      const ref=sculpt({shape:features(base)},base.sculpt).shape;
      for(const k of fields)assert.equal(ref[k]||0,shape[k]||0,other+' leaked from '+group);
    }
    heads.add(vertexSample(shape));
  }
  assert.equal(rows.length,heads.size,group+' duplicate fitted vertices');
  count*=params.size;
}
assert.equal(count,1143550272);assert.equal(count,faceCount);
assert.equal(designs.hair.length,STYLES.length);
for(const g of Object.values(designs))assert.equal(g.length,new Set(g.map(x=>x.title)).size);
const model={...fresh(),team:'gale',style:28,skin:4,sculpt:{size:189,eyeLight:37,blush:12,iris:19}};
let samples=0;
for(const n of [1,faceCount,59,59**2,59**3,59**3*58,59**3*58*24,1e9,...Array.from({length:10000},(_,i)=>1+(i*9914419)%count)]){
  const code=numberCode(n),a=readLook(code.toLowerCase(),model);
  assert.equal(numberOf(numbered(n)),code);
  assert.equal(faceNumber(a),code);
  assert.equal(faceNumber(readLook(lookCode(a))),code);
  if(n%15===0){
    const b=applyLook(model,a);dress(b);
    assert.equal(lookOf('me').shape.tipW,numbered(n).sculpt.tipW*.137/100);
    assert.equal(b.style,28);assert.equal(b.sculpt.size,189);assert.equal(b.skin,4);
    assert.equal(b.sculpt.eyeLight,37);assert.equal(b.sculpt.blush,12);
    assert.equal(faceNumber(rollLook(model,code)),code);
  }
  samples++;
}
const older=readLook('305'),fixed=editGroup(older,'face',57);
for(const k of ['eyes','brows','nose','mouth'])for(const name of groups[k])
  assert.equal(features(older)[name],features(fixed)[name]);
assert.deepEqual(features(readLook(lookCode(fixed))),features(fixed));
assert.equal(faceNumber({...base,sculpt:{...base.sculpt,eye:5}}),null);
for(const bad of ['F123','F0000000000','F1143550273','F-1','f9999999999','9999999999'])
  assert.equal(readLook(bad),null);
console.log('Face groups distinct, actual vertex samples OK',count,'codes,',samples,'round trips');
