// node dev/fan-heads.mjs — exercise production seat selection and player
// mesh loading without a DOM, canvas rasterisation, or a WebGL context.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../js/vendor/three.module.min.js';
import { TEAMS } from '../js/config.js';
import { PT,loadFace } from '../js/face.js';
import { FFRAG } from '../js/figure.js';
import { headsReady,loadFanHeads } from '../js/fan-head.js';
import { profiles } from '../js/fan-art.js';
import { Stands,Supporters,loadCrowd } from '../js/stands.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const files=[],textures=new Map();
globalThis.fetch=async path=>{
  files.push(path);
  return {json:async()=>JSON.parse(read(path))};
};
T.TextureLoader.prototype.load=(path,done)=>{
  if(path==='assets/hair-cels.svg'){
    assert.match(read(path).toString(),/^<svg [^>]*viewBox="0 0 960 360"/);
  }else assert.equal(read(path).toString('ascii',1,4),'PNG');
  const texture=new T.Texture();
  textures.set(path,texture);done(texture);
};
globalThis.Path2D=class {};
globalThis.document={createElement:()=>({getContext(){
  const gradient=()=>({addColorStop(){}});
  return new Proxy({canvas:this,createLinearGradient:gradient,createRadialGradient:gradient},
    {get:(target,key)=>target[key]??(()=>{})});
}})};
function rows(C){
  const stands=Object.assign(Object.create(Stands.prototype),{
    home:TEAMS.gale,away:TEAMS.iron,hostSide:0,g:new T.Group(),support:new Supporters('iron'),C
  });
  stands.people();
  return stands.fans;
}
const placeholder=level=>level.geo.attributes.part.array.some((v,i)=>i%2===0 && v===1);
assert(!headsReady());
const fallback=rows(new T.Texture()).levels[2];
assert(!fallback.heads && placeholder(fallback));
const crowd=await loadCrowd();
await loadFanHeads();
assert(headsReady());
const player=await loadFace();
assert.equal(files.filter(p=>p==='assets/face.json').length,1);
assert.equal(new Set(files).size,files.length);
assert(files.filter(p=>p.startsWith('assets/hair_')).length>=11);
assert(!files.some(p=>p.includes('body')));
const fans=rows(crowd), [far,mid,near]=fans.levels;
assert(!far.heads && !mid.heads && near.heads);
assert(placeholder(far) && placeholder(mid) && !placeholder(near));
const {heads}=near, {batches}=heads;
assert.equal(batches.length,profiles);
const [start,length]=player.h.rng.neck;
const indices=player.index.array.filter((_,i)=>i<start || i>=start+length);
for(const {face,hair,group} of batches){
  assert.deepEqual(face.index.array,indices);
  assert.equal(face.attributes.aB.array,player.P);
  assert.equal(face.attributes.uv.array,player.at.uv.array);
  const [skin,locks,rim,edge]=group.children;
  assert.equal(skin.material.fragmentShader,FFRAG);
  assert.equal(skin.material.uniforms.uInkT.value,textures.get('assets/ink.png'));
  assert.equal(skin.material.uniforms.uHS.value,textures.get('assets/hairshade2.png'));
  const cel=locks.material.uniforms.uHairCel.value;
  assert.equal(cel,textures.get('assets/hair-cels.svg'));
  assert.equal(cel.wrapS,T.RepeatWrapping);
  assert.equal(cel.flipY,false);
  for(const mesh of group.children)assert.equal(mesh.material.uniforms.joints,near.joints);
  assert(skin.geometry===face && rim.geometry===face && locks.geometry===hair && edge.geometry===hair);
  for(const geo of [face,hair]){
    assert(geo.isInstancedBufferGeometry && geo.index.count>0 && geo.index.count%3===0);
    assert(geo.index.array.every(i=>i<geo.attributes.position.count));
    for(const a of Object.values(geo.attributes)){
      assert.equal(a.count,geo.attributes.position.count);
      assert(a.array.every(Number.isFinite));
    }
  }
  assert(hair.attributes.pigment.array.some(v=>v===-2),'real hair sweeps');
  for(const [key,part] of [['call',PT.mouth],['worry',PT.brow],['shut',PT.lash],['laugh',PT.lash]]){
    const delta=face.attributes[key].array;
    assert(delta.some((d,i)=>Math.abs(d)>.001 && player.part[Math.floor(i/3)]===part),key);
  }
}

// A court lens must actually select these heads. A full section viewed
// through a long lens must spill into the next tier without duplicate seats.
const cam=new T.PerspectiveCamera(50,16/9,.05,100);
cam.position.set(0,2,0); cam.lookAt(12,2,0); cam.updateMatrixWorld();
fans.frame(cam);
const limit=56;
assert(fans.detail.length>limit);
assert.equal(near.visible.length,limit);
const visible=fans.levels.flatMap(l=>l.visible);
assert.equal(new Set(visible).size,visible.length);
const ordered=[...fans.detail].sort((a,b)=>b.projected-a.projected);
assert.deepEqual(near.visible,ordered.slice(0,limit));
assert(ordered.slice(limit).every(q=>mid.visible.includes(q)));
assert(near.joints.value.image.height>=limit);
let total=0,triangles=0;
for(const [n,{face,hair,group}] of batches.entries()){
  const count=near.visible.filter(q=>q.n===n).length;
  assert.equal(face.instanceCount,count);assert.equal(hair.instanceCount,count);
  assert.equal(group.visible,count>0);
  total+=count;
  triangles+=count*2*(face.index.count+hair.index.count)/3;
  if(!count)continue;
  const action=face.attributes.action;
  assert(action.isInstancedBufferAttribute && action===hair.attributes.action);
  for(let i=0;i<count;i++){
    const person=near.visible[action.getX(i)];
    assert.equal(person.n,n);
    assert.equal(action.getZ(i),Math.fround(person.worry));
  }
}
assert.equal(total,limit);
assert(triangles<1_000_000,'front-row head and outline budget');
console.log('Submitted triangles for heads including outlines:',triangles);

fans.frame(cam,true);
assert.equal(near.visible.length,24);
assert.equal(fans.levels.reduce((a,b)=>a+b.visible.length,0),visible.length);
cam.userData.inStands=true;
fans.frame(cam,true);
assert.equal(near.visible.length,limit);
cam.userData.inStands=false;

// Repeated identities share an instance buffer, not a facial expression.
const twins=Array.from({length:9},(_,i)=>({n:0,v:0,r:0,call:0,worry:i===0?1:0}));
heads.frame(twins.slice(0,2),0);
const {face,hair}=batches[0];
heads.frame(twins,.081);
const a=face.attributes.action;
assert(a===hair.attributes.action && a.count>=twins.length);
assert.equal(a.getW(0),1);
assert.equal(a.getZ(0),1);assert.equal(a.getZ(1),0);
twins[1].call=1;
heads.frame(twins,.10);
assert(a.getY(1)>0 && a.getY(1)<.5);
heads.frame(twins,.40);
assert(a.getY(1)>.55 && a.getY(0)===0 && a.getW(0)===0);
twins[1].call=0;
heads.frame(twins,1);
assert(a.getY(1)<.001);
cam.position.set(0,50,0);cam.lookAt(0,60,0);cam.updateMatrixWorld();
fans.frame(cam);
assert.equal(near.geo.instanceCount,0);
assert(batches.every(b=>!b.group.visible && !b.face.instanceCount && !b.hair.instanceCount));
console.log(profiles,'profiles share player assets,',total,'near instances, fallback, expressions and culling OK.');
