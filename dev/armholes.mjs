// node dev/armholes.mjs — the front neckline and both sleeve openings must be closed in both meshes.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { loadModel } from '../js/figure.js';
import { PLAYERS, lookOf } from '../js/looks.js';
import '../js/streetfolk.js';
import { fresh,dress } from '../js/career.js';

globalThis.fetch = async path => ({
  json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))),
});
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());

function check(g,name) {
  const { position:p, aX, aT, aW, aJ, uv }=g.attributes;
  const edges=new Map(), faces=[0,0], first=g.index.array;
  const stitches=new Set(), binding=new Map(), facing=new Map();
  let turns=0;
  const panel=i=>p.getZ(i)>.025 && p.getY(i)>1.115 && p.getY(i)<1.308;
  const isFacing=i=>aX.getX(i)===30 && aT.getW(i)>63;
  const isLining=i=>aX.getX(i)===29 && aT.getW(i)>63;
  // Include the rig in the key. A coincident seam in the bind pose can
  // split under an overhead stroke if its joint blend differs.
  const keys=new Map();
  function key(i) {
    if(!keys.has(i)) {
      const weights=[];
      for(let k=4*i;k<4*i+4;k++) if(aW.array[k]) weights.push(aJ.array[k]+':'+aW.array[k]);
      keys.set(i,[p.getX(i),p.getY(i),p.getZ(i),...weights.sort()].join());
    }
    return keys.get(i);
  }
  for(let k=0;k<first.length;k+=3) {
    const v=first[k], tag=aX.getX(v);
    if(tag<28 || tag>30) continue;
    const lined=isLining(v);
    const inner=isFacing(v);
    if(inner)turns++;
    if(lined) {
      faces[p.getX(v)>0?0:1]++;
      assert.equal(uv.getX(first[k+2]),1,name);
    }
    for(let j=0;j<3;j++) {
      const i=first[k+j], t=first[k+(j+1)%3];
      assert.equal(lined,isLining(i),name);
      assert.equal(inner,isFacing(i),name+' lining face');
      if(Math.abs(p.getX(i))<.071 && Math.abs(p.getX(t))<.071 &&
          p.getY(i)>1.29 && p.getY(t)>1.29 && p.getZ(i)>.024 && p.getZ(t)>.024){
        const table=inner?facing:binding;
        const id=key(i)+'/'+key(t),rev=key(t)+'/'+key(i);
        if(!table.delete(rev))table.set(id,rev);
      }
      // A split on just one side of a material boundary leaves a
      // T-junction. It opens when the shirt rolls onto the lower row.
      if(panel(i) && panel(t)){
        const id=key(i)+'/'+key(t), reverse=key(t)+'/'+key(i);
        if(!stitches.delete(reverse))stitches.add(id);
      }
      if(!lined && (Math.abs(p.getX(i))<.09 || p.getY(i)<1.25)) continue;
      const id=key(i)+'/'+key(t);
      if(!edges.has(id)) edges.set(id,[]);
      edges.get(id).push(lined);
    }
  }
  // The visible lip needs a reversed edge on the inside. The lining
  // itself ends inside the torso, so it is deliberately open there.
  assert(binding.size>8 && turns===4*binding.size,name+' V opening '+turns+'/'+binding.size);
  for(const rev of binding.values())assert(facing.has(rev),name+' missing V lining '+rev);
  assert.equal(stitches.size,0,name+' open jersey edge '+stitches.values().next().value);
  assert(faces.every(n=>n>=31),name+' missing panel '+faces);
  for(const [id,values] of edges) {
    if(!values.includes(true)) continue;
    assert.equal(values.length,1,name+' duplicate edge');
    const reverse=id.split('/').reverse().join('/');
    assert.equal(edges.get(reverse)?.length,1,name+' open edge '+id);
  }
}
dress({...fresh(),no:11});
for(const id of Object.keys(PLAYERS)) {
  const model=await loadModel(lookOf(id).style);
  check(model.geo,id+' near');
  check(model.low,id+' far');
}
console.log(Object.keys(PLAYERS).length+' players, neckline lined and both underarms closed with matching weights in both LODs');
