// node dev/sign-flow.mjs — sample the real hand after all poses, IK and
// mesh corrections. Track motion relative to the wrist, in millimetres.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { PLAYERS } from '../js/config.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
import { cardOf } from '../js/own.js';

globalThis.fetch = async path => ({json: async () => JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load = (_,done) => done(new THREE.Texture());
await loadMotion();
const kit = { k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff') };
async function play(id, hz) {
  const key=id.split(':')[0], d=PLAYERS[key], look=lookOf(key);
  const c=new Character(await loadModel(look.style),look,kit,{height:d.h});
  const p={key,d,team:0,s:1,on:true,x:0,z:0,y:0,vx:0,vz:0,yaw:0,air:null,
    down:-9,landT:-9,act:{k:'joy',t0:0,star:true,v:.5},goal:{x:0,z:0,spd:3}};
  const a=new Animator(c,p), dt=1/hz, J=cardOf(id);
  a.seed=.3;
  a.placeFeet();
  a.card={nm:id,J,t0:.4,T:99,at:'cam'};
  a.camP={x:0,y:1.45,z:4};
  const m={state:'point',lastWin:0,stats:{rallies:[1]},over:false,serving:0};
  const tips=[];
  for(let i=0;i<=J.T*hz+.4*hz;i++){
    a.update(i*dt,dt,dt,m,{x:0,y:.1,z:-6});
    if(i<.4*hz) continue;
    const frame=[];
    for (const side of [0,1]) {
      const w=side?16:9, inv=c.wq[w].clone().invert(), hand=c.handPieces(side);
      for (const j of [8,9,10,11,14]) frame.push(hand.b[j].clone().sub(c.wp[w]).applyQuaternion(inv).multiplyScalar(1000));
    }
    tips.push(frame);
  }
  c.free();
  return tips;
}
function peak(tips,hz,start=.25,end=10) {
  let high=0, at=0, finger=0;
  for(let i=Math.max(1,Math.round(hz*start));i<tips.length&&i<=hz*end;i++)
    tips[i].forEach((tip,j)=>{
      const mm=tip.distanceTo(tips[i-1][j]);
      if(mm>high) { high=mm; at=i/hz;finger=j; }
    });
  return {high,at,finger};
}

const samples=[
  ['quick:encore13',[[.45,.91,32],[1.46,1.93,28],[2.4,2.86,18]]],
  ['lefty:ack0',[[.37,.83,24]]],
  ['i_wall:ack0',[[.46,.92,30]]],
  ['libero:two',[[.38,2.75,1]]],
];
for (const [id,spans] of samples) {
  const base=await play(id,60);
  for(const [start,end,max] of spans){
    const {high,at}=peak(base,60,start,end);
    assert(high<max,id+' tip jump '+high+' mm @ '+at);
    console.log(id,start+'–'+end+'s',high.toFixed(2)+' mm at 60 Hz');
  }
  if(id==='quick:encore13'){
    for(const hz of [30,120]){
      const frames=await play(id,hz);
      let max=0;
      for(let i=10;i<3*30;i++){
        for(let j=0;j<10;j++) max=Math.max(max,base[2*i][j].distanceTo(frames[hz*i/30][j]));
      }
      console.log(id,hz+' Hz vs 60 Hz, maximum difference',max.toFixed(4)+' mm');
      assert(max<.1);
    }
  }
}
