// A/B the same front panel vertex, pose, rig, clock and studio hop. Units mm, ms.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {lookOf,PLAYERS} from '../js/looks.js';
import '../js/streetfolk.js';
import {fresh,dress} from '../js/career.js';
import {loadMotion} from '../js/motion.js';
import {panelProbe,settle} from './landing-sample.js';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(_,ok)=>ok(new T.Texture());
await loadMotion();
dress({...fresh(),no:11});
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const mm=x=>Math.round(x*10000)/10;
const span=xs=>Math.max(...xs)-Math.min(...xs);
async function check(key){
  const model=await loadModel(lookOf(key).style);
  const c=new Character(model,lookOf(key),kit,{height:PLAYERS[key].h});
  const probe=panelProbe(c);
  function jump(size,tension,softness=0,fps=60){
    c.refit(lookOf(key,{size,tension,softness}));
    const a=settle(c,key), front=probe.front();
    const base=probe.point().clone(), vertical=[],horizontal=[],recovery=[];
    let fall=0,t=0;
    for(let j=1;j<=Math.floor(2.8*fps);j++){
      a.step(1/fps);
      const post=probe.point(),dy=post.y-base.y;
      vertical.push(dy);horizontal.push(post.x-base.x);
      if(j/fps>1.43&&j/fps<1.73)recovery.push(dy);
      if(j/fps>1.12&&dy<fall){fall=dy;t=j/fps}
    }
    return {size,tension,front:mm(front),top:mm(c.restFit+c.band.z),
      vertical:mm(span(vertical)),lateral:mm(span(horizontal)),down:mm(-fall),
      rebound:mm(Math.max(...recovery)),nadir:Math.round(1000*t)};
  }
  // The displacement is a peak-to-peak surface measurement in the torso's
  // frame, not a world-space jump height or an anthropometric target.
  const levels=[-100,0,100];
  const rows=levels.map(s=>levels.map(t=>jump(s,t)));
  for(const row of rows){
    for(const axis of ['front','vertical','lateral','down','rebound']){
      const [lo,mid,hi]=row.map(r=>r[axis]);
      assert(lo>mid && mid>hi && hi>0,'Support should damp '+axis+' at size '+row[0].size);
    }
    assert.equal(span(row.map(r=>r.top)),0,'Shoulder seam moved');
    for(const r of row){
      assert(r.nadir>1200 && r.nadir<1430,'Landing response out of phase');
      assert(r.lateral<r.vertical*.94,'Too much sideways travel in a vertical hop');
    }
  }
  for(const k of [0,1,2]){
    const [small,mid,large]=rows.map(row=>row[k]);
    assert(small.vertical<mid.vertical && mid.vertical<large.vertical,'Lost size response');
    assert(small.front<mid.front && mid.front<large.front,'Lost size grading');
  }
  assert(rows[2][0].front-rows[2][2].front>20,'Compression not visible in profile');
  assert.deepEqual(jump(0,0),rows[1][1],'Preview drift after changing the fit');
  if(key==='me'){
    console.table(rows.flat());
    for(const fps of [24,30,120]){
      for(const target of [rows[0][2],rows[2][0],rows[2][2]]){
        const r=jump(target.size,target.tension,0,fps);
        for(const axis of ['vertical','lateral','down']){
          assert(Math.abs(r[axis]/target[axis]-1)<.07,fps+' Hz motion drift on '+axis);
        }
        assert(Math.abs(r.nadir-target.nadir)<42,fps+' Hz landing timing');
      }
    }
  }
  c.free();
}
const keys=process.env.FULL?Object.keys(PLAYERS):['me'];
for(const key of keys){
  try{await check(key)}
  catch(err){err.message=key+' '+err.message;throw err}
}
console.log(keys.length+' rig(s) × 9 jump conditions. Static fit, vertical landing response, lateral travel and reset OK.');
