// Check actual rendered triangles before the final floor easing. A flat
// patch hidden just beneath the shadow can otherwise pass a clearance test.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {lookOf,PLAYERS} from '../js/looks.js';
import '../js/streetfolk.js';
import {fresh,dress} from '../js/career.js';
import {loadMotion} from '../js/motion.js';
import {settle} from './landing-sample.js';
import {Surface,clothPoint} from './cloth-surface.mjs';
import {feel} from '../js/hand.js';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(_,ok)=>ok(new T.Texture());
await loadMotion();
dress({...fresh(),no:11});
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const out=new T.Vector3(), v=new T.Vector3();
const tests=[[200,-100],[200,0],[200,100],[200,-100,-200,-200],[200,-100,200,200],
  [150,-100],[100,100],[0,-100],[-100,-100]];
let worst=0,frames=0;
for(const key of ['me','i_cannon','s_dan']){
  const model=await loadModel(lookOf(key).style),c=new Character(model,lookOf(key),kit,{height:PLAYERS[key].h});
  const a=c.layers[1][1].attributes,p=a.position;
  const ids=new Surface(c).ids.filter(i=>a.aX.getX(i)>=28 && p.getY(i)>1.02 && p.getZ(i)>.025);
  assert(ids.length>100);
  const cases=key==='me'?[...tests]:tests.slice(0,3);
  if(key==='me')for(let i=1;i<=5;i++)cases.push([200,-100,0,0,i],[200,100,0,0,i]);
  for(const [size,tension,level=0,space=0,contour=0] of cases){
    const label=[key,size,tension,level,space,contour];
    c.refit(lookOf(key,{size,tension,level,space,contour}));c.fitY=null;c.seatMotion=null;
    const actor=settle(c,key,'dive');
    let min=Infinity,loss=0;
    for(let frame=1;frame<=103;frame++){
      actor.step(1/60);
      if(frame<42)continue;
      let below=0;
      for(const i of ids){
        const y=clothPoint(c,i,out,a,null,true).y;
        min=Math.min(min,y);
        if(y<.004)below++;
        if(y<.022)assert(clothPoint(c,i,v,a).y>=.007,'shadow cuts through panel');
      }
      const fraction=below/ids.length;
      loss=Math.max(loss,fraction);
      for(let k=0;k<2;k++){
        feel(c.u.uFg.value,5*k,c.bind[9],c.pts[k]);
        const hand=c.handPieces(k);
        let gap=Infinity;
        for(let i=0;i<hand.a.length;i++)
          gap=Math.min(gap,Math.min(hand.a[i].y,hand.b[i].y)-hand.r[i]);
        assert(gap>=0,label+' palm through floor '+[k,frame,gap]);
        if(frame>=64 && frame<=86)assert(gap<.01,label+' lifted palm '+[k,frame,gap]);
      }
      if(frame===78 && size===200 && tension===-100 && !level)
        assert(fraction<.045,label+' flattened at slide '+fraction);
      frames++;
    }
    assert(min>-.013 && loss<.085,label+' penetration '+min+' loss '+loss);
    if(size===200 && !level && !contour)assert(min<.01,label+' floating '+min);
    worst=Math.max(worst,loss);
  }
}
console.log('Dives',frames,'frames, maximum fraction below 4 mm before easing',worst.toFixed(3));
