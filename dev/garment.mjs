// node dev/garment.mjs — independent probes on the actual high detail
// fabric. The low LOD and contact code must share the same measured cut.
// FULL=1 checks all vertices rather than a rotating subset of vertices.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { PLAYERS } from '../js/config.js';
import '../js/streetfolk.js';

globalThis.fetch = async path => ({
  json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url)))
});
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
const kit = { k:Array(8).fill('#ffffff'), s:Array(3).fill('#ffffff') };
import {CLIP,newPose,loadMotion,sample} from '../js/motion.js';
await loadMotion();
const V=()=>new THREE.Vector3();

import {clothPoint,Surface} from './cloth-surface.mjs';
import {kitShell} from '../js/garment.js';
const table={},pose=newPose(),pt=V(),R=V(),base=V(),up=V(),mo=V();
const mm=t=>+(t*1000).toFixed(2);
let total=0;
const setups=[['rest',null,0],['lift','block',.63],['reach','spike',1.465],['dive','dive',.7],['dig','pass',.97],['slide','slide',.42],['rising','dive',1.51],['breathe',null,0],['pull',null,0],['seam',null,0]];
const keys=process.env.WHO?.split(',')||Object.keys(PLAYERS);
const profiles=new Set(),identities=new Set();
const step=process.env.FULL?1:11;
let clear=0,engaged=0;
for(const key of keys){
 const d=PLAYERS[key],look=lookOf(key),c=new Character(await loadModel(look.style),look,kit,{height:d.h});
 const {position,aX,aT}=c.layers[1][1].attributes;
 const skin=c.garment;
 assert(skin, key+' missing garment');
 profiles.add(skin);
 // The cache is indexed first by the source mesh. Different base meshes
 // in the street roster can legitimately have the same fit parameters.
 identities.add(look.style+'/'+skin.key);
 for(const ring of [skin.shirt,skin.left,skin.right,skin.hip]){
   assert(ring.r.length>100 && ring.crest<.27 && ring.crest>.055,key+' bad contour');
   assert(ring.r.every(v=>v>0 && Number.isFinite(v)),key+' empty slice');
 }
 for(const px of [1100,86,1300]){
   c.view(px,true);
   assert.equal(kitShell(c),skin,key+' changed collision cut between views');
 }
 for(const row of skin.sleeves){
   assert(row.length===21 && row.every(r=>r>.011 && r<.066),key+' bad sleeve');
   for(let i=11;i<19;i++){
     assert(Math.abs(row[i]-row[i-1])<.01,key+' gap at stretched guard');
   }
 }
 assert(skin.patch.chunks.length && skin.patch.seams.length>200,key+' patch empty');
 const mesh=new Surface(c);
 for(const [tag,k,t] of setups){
  if(k){
   sample(CLIP[k],t,pose,!!d.lefty);
   for(let i=0;i<28;i++)c.q[i].fromArray(pose.q,i*4);
  }else for(const q of c.q)q.identity();
  c.hip.copy(c.bind[0]).multiplyScalar(c.scale);
  c.fk();c.hemFit.set(0,0,0,0);c.tug.set(0,0);c.u.uBreath.value=0;
  if(tag==='lift'||tag==='reach')c.hemFit.set(.94,0,0,1);
  if(tag==='pull')c.hemFit.set(0,.93,.86,0);
  if(tag==='seam')c.tug.set(-.94,.91);
  c.sway(.3);
  if(tag==='breathe'){ c.u.uBreath.value=1;c.support.set(.019,-.015);c.u.uDrift.value=.011;c.seat.set(.009,-.010,.004,-.004); }
  c.upload();
  let idx=0;
  for(const i of mesh.ids){
   if((idx++ + (tag.length*7))%step)continue;
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i),part=aX.getX(i);
   if(aT.getW(i)>63.5)continue;
   let section=part===21?(y<.827?'cuff':y<.893?'seat':y<.946?'waist':'belt'):y<.952?'hem':y<1.12?'mid':y<1.32?(z>0?'front':'back'):y<1.397?'arms':'top';
   if(y<.87 && Math.abs(x)<.05 || part===21 && y>.92 && !c.hemFit.x || y<.77 && part===21)continue;
   clothPoint(c,i,pt);
   if(y<.9){
     const j=x>0?20:24;
     base.copy(c.wp[j]).lerp(c.wp[j+1],(.912-y)/.384);
   }else{
     const j=y<1.04?0:y<1.174?1:y<1.312?2:3;
     base.set(0,y-c.bind[j].y,0).multiplyScalar(c.scale).applyQuaternion(c.wq[j]).add(c.wp[j]);
   }
   up.subVectors(pt,base).normalize();
   const h=+process.env.R||.012;
   mo.copy(pt).addScaledVector(up,-.0001*c.scale);
   c.outOf(mo,h,R);
   const err=R.length()/c.scale-h;
   assert(Number.isFinite(err),key+' nonfinite push');
   // Probe outward along the same ray only on exposed, near vertical
   // surfaces. A cuff can have a second panel outside the first one.
   if((section==='front'||section==='back') && y<1.296 && Math.abs(x)<.102 && Math.abs(z)>.078){
     if(err>-.006)engaged++;
     mo.copy(pt).addScaledVector(up,(h+.022)*c.scale);
     assert(!c.outOf(mo,h,R) || R.length()<.010*c.scale,
       key+' '+tag+' hovering '+i+' '+mm(R.length()/c.scale));
     clear++;
   }
   const stat=section;
   const bin=table[stat]??={list:[],lo:0,hi:0};
   const loc=key+'/'+tag+' #'+i+' '+part+' '+[x,y,z].map(mm).join('/');
   if(err<bin.lo){bin.lo=err;bin.a=loc}
   if(err>bin.hi){bin.hi=err;bin.b=loc}
   bin.list.push(mm(err));total++;
  }
 }
}
assert.equal(profiles.size,keys.length);
assert.equal(identities.size,keys.length);
assert(clear>keys.length*20 && engaged>clear*.99);
const report={};
for(const [z,b] of Object.entries(table)){
 const h=b.list.sort((a,b)=>a-b), n=h.length;
 const q=p=>h[Math.floor(p*n)];
 const deep=h.filter(v=>v< -8).length;
 // The clothing is a measured envelope with a small contact allowance.
 // Check the lower tail as well as the centre, so a hole at a seam or
 // an upturned cuff is not averaged out. Report inner folds separately.
 if(z==='front'||z==='top')assert.equal(deep,0,z+' leak '+b.a+' '+mm(b.lo));
 if(z!=='waist'&&z!=='belt'){
   assert(q(.01)>-7 && deep/n<.005,z+' leak '+b.a+' '+mm(b.lo));
   assert(q(.50)>-2 && q(.50)<6,z+' median '+q(.5));
 }
 if(z==='front'||z==='back')assert(q(.95)<12,z+' excessive gap '+b.b);
 report[z]={n,mm01:q(.01),mm50:q(.5),mm95:q(.95),deep};
}
console.table(report);
console.log({players:keys.length,profiles:profiles.size,actions:setups.length,total,clear,engaged});
