// Front plaits must clear fully posed hands and arms during a whole clip.
// Also available in continuous rallies with BRAIDS=1 ALL=1 node dev/contacts.mjs.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { segseg, Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { PLAYERS } from '../js/config.js';

import {CLIP,newPose,loadMotion,sample} from '../js/motion.js';
import {pathToFileURL} from 'node:url';
import {realpathSync} from 'node:fs';

const V=()=>new THREE.Vector3(), a=V(), b=V(), p=V(), out=V();
const mm=d=>(1000*d).toFixed(2);
let frames=0,arm=1,hand=1,shirt=0,segmentCount=0,missed=0;
const bad=[];
export function checkBraids(c,label){
  if(!c.chains.some(r=>r.front))return;
  const w=c.wp, hands=[c.handPieces(0),c.handPieces(1)];
  let fore=1,palm=1,depth=0;
  for(const r of c.chains){
    if(!r.front)continue;
    let start=w[r.b[0]];
    for(let i=0;i<r.p.length;i++){
      const end=r.p[i],L=start.distanceTo(end)/r.L[i];
      assert(L>=.7699 && L<=1.2801,label+' stretched link '+L);
      for(const j of [7,8,14,15]){
        const d=segseg(start,end,w[j],w[j+1],a,b)/c.scale;
        fore=Math.min(fore,d-(j===7||j===14?.060:.049));
      }
      for(const h of hands)for(let j=0;j<h.a.length;j++){
        const d=segseg(start,end,h.a[j],h.b[j],a,b);
        palm=Math.min(palm,(d-h.r[j])/c.scale-.0115);
      }
      // The first link is attached at the nape. The rest is outside
      // the jersey. Its collision volume includes a generous allowance
      // for compressed cloth and moving support.
      if(i)for(let k=1;k<=6;k++){
        p.lerpVectors(start,end,k/6);
        if(c.outOf(p,.013,out,false,true))depth=Math.max(depth,out.length()/c.scale);
      }
      start=end;segmentCount++;
    }
  }
  arm=Math.min(arm,fore);
  hand=Math.min(hand,palm);
  shirt=Math.max(shirt,depth);
  if(fore<0 || palm<0 || depth>.010){
    missed++;
    if(bad.length<10)bad.push([label,mm(fore),mm(palm),mm(depth)]);
  }
  frames++;
}
export function checkBraidStats(){
  console.log({frames,segmentCount,arm:mm(arm),hand:mm(hand),shirtEnvelope:mm(shirt),missed});
  assert(frames>0 && missed===0,JSON.stringify(bad));
}
if(process.argv[1]&&pathToFileURL(realpathSync(process.argv[1])).href===import.meta.url){
  globalThis.fetch = async path => ({
    json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url)))
  });
  THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
  const kit = { k:Array(8).fill('#ffffff'), s:Array(3).fill('#ffffff') };
  await loadMotion();
  const p=newPose();
  for(const key of ['i_cannon','lefty']){
    const d=PLAYERS[key],look=lookOf(key);
    const c=new Character(await loadModel(look.style),look,kit,{height:d.h});
    assert.equal(c.chains.filter(r=>r.front).length,key==='lefty'?1:2);
    for(const fps of [24,30,60])for(const cl of Object.values(CLIP)){
      for(let n=-5;n<=cl.dur*fps;n++){
        sample(cl,Math.max(n,0)/fps,p,!!d.lefty);
        for(let i=0;i<28;i++)c.q[i].fromArray(p.q,i*4);
        c.hip.copy(c.bind[0]).multiplyScalar(c.scale);
        c.fk();c.sway(n===-5?.25:1/fps);c.upload();
        if(n<0)continue;
        checkBraids(c,[key,cl.name,n,fps].join('/'));
        if(!n){
          const pts=c.chains.flatMap(r=>r.p.map(a=>a.clone()));
          c.upload();
          assert.deepEqual(c.chains.flatMap(r=>r.p),pts,'upload must not advance the hair');
        }
      }
    }
  }
  checkBraidStats();
}
