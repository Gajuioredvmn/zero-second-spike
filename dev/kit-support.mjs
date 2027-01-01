// A/B the same front panel vertex, pose, rig, clock and studio hop. Units mm, ms.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {lookOf,PLAYERS} from '../js/looks.js';
import '../js/streetfolk.js';
import {fresh,dress} from '../js/career.js';
import {loadMotion} from '../js/motion.js';
import {StudioPose} from '../js/studio-view.js';
import {clothPoint,Surface} from './cloth-surface.mjs';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(_,ok)=>ok(new T.Texture());
await loadMotion();
dress({...fresh(),no:11});
const V=()=>new T.Vector3(), kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const mm=x=>Math.round(x*10000)/10;
const span=xs=>Math.max(...xs)-Math.min(...xs);
async function check(key){
  const model=await loadModel(lookOf(key).style);
  const c=new Character(model,lookOf(key),kit,{height:PLAYERS[key].h});
  const A=c.layers[1][1].attributes,P=A.position;
  const panel=new Surface(c).ids.filter(i=>A.aX.getX(i)===28 && P.getZ(i)>.060 && P.getX(i)>.035 && P.getX(i)<.125 && P.getY(i)>1.12 && P.getY(i)<1.38);
  function jump(size,tension,softness=0,fps=60){
    c.refit(lookOf(key,{size,tension,softness}));
    const a=new StudioPose(c,key);
    for(let j=0;j<91;j++)a.step(1/60);
    const pre=V(), post=V();
    const read=i=>clothPoint(c,i,post,A,pre);
    let front=-1, best=Infinity, ref;
    for(const i of panel){
      read(i);
      front=Math.max(front,post.z);
      const err=(P.getY(i)-1.25)**2+(P.getX(i)-.07)**2;
      if(err<best){best=err;ref=i}
    }
    const base=read(ref).clone(), vertical=[],horizontal=[],recovery=[];
    let fall=0,t=0;
    a.play('hop');
    for(let j=1;j<=Math.floor(2.8*fps);j++){
      a.step(1/fps);
      const dy=read(ref).y-base.y;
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
  if(key==='me')console.table(rows.flat());
  c.free();
}
const keys=process.env.FULL?Object.keys(PLAYERS):['me'];
for(const key of keys){
  try{await check(key)}
  catch(err){err.message=key+' '+err.message;throw err}
}
console.log(keys.length+' rigs × 9 jump conditions. Static fit, vertical landing response, lateral travel and reset OK.');
