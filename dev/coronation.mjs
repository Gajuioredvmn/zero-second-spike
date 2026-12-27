// node dev/coronation.mjs — check the captain’s salute after wrist
// smoothing, contact clearance and the final finger pose.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { PLAYERS } from '../js/config.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
import { cardOf } from '../js/own.js';
import { SIGNATURE } from '../js/film.js';
assert.equal(SIGNATURE.c_queen,'salute');

globalThis.fetch = async path => ({json: async () => JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load = (_,done) => done(new THREE.Texture());
await loadMotion();
const kit = { k:Array(8).fill("#ffffff"),s:Array(3).fill("#ffffff") };
const key='c_queen', d=PLAYERS[key], look=lookOf(key);
const c=new Character(await loadModel(look.style),look,kit,{height:d.h});
const p={key,d,team:0,s:1,on:true,x:0,z:0,y:0,vx:0,vz:0,yaw:0,air:null,
  down:-9,landT:-9,act:{k:'joy',t0:0,star:true,v:.5},goal:{x:0,z:0,spd:3}};
const a=new Animator(c,p), J=cardOf('c_queen:salute');
a.seed=.3; a.placeFeet();
a.card={nm:'c_queen:salute',J,t0:.4,T:99,at:'cam'};
a.camP={x:0,y:1.45,z:4};
const m={state:'point',lastWin:0,stats:{rallies:[1]},over:false,serving:0};
const V=(...q)=>new THREE.Vector3(...q), deg=180/Math.PI;
const peak={};
const hz=60;
for(let i=0;i<=(J.T+.4)*hz;i++){
  a.update(i/hz,1/hz,1/hz,m,{x:0,y:.1,z:-6});
  if(i<.4*hz) continue;
  const t=i/hz-.4;
  const face=c.wp[5].clone().add(V(0,.07,.01).applyQuaternion(c.wq[5]));
  for(const [j,s] of [[7,1],[14,-1]]) {
    const upper=V().subVectors(c.wp[j+1],c.wp[j]).normalize();
    const fore=V().subVectors(c.wp[j+2],c.wp[j+1]).normalize();
    const tip=V(s,0,0).applyQuaternion(c.wq[j+2]);
    const palm=V(0,-1,0).applyQuaternion(c.wq[j+2]);
    const h=c.handPieces(j===7?0:1);
    const check=(name,value,max)=>{
      assert(value<max,name+' '+value+' at '+t+'s on arm '+j);
      peak[name]=Math.max(peak[name]||0,value);
    };
    check('shoulder',upper.angleTo(V(0,-1,0))*deg,98);
    check('elbow',fore.angleTo(upper)*deg,125);
    check('wrist',fore.angleTo(tip)*deg,45);
    check('side',Math.abs(Math.asin(fore.dot(V().crossVectors(tip,palm))))*deg,25);
    for(const k of [8,9,10,11,14]) assert(h.b[k].distanceTo(face)>.25,'hand near head at '+t);
    if(t>1.4 && t<2.25){
      if(j===14) assert(tip.y>.8 && palm.z>.85,'palm turns away at '+t);
      else assert(c.wp[j+2].y<c.wp[j+1].y,'support hand raised at '+t);
    }
  }
}
c.free();
console.log('Peak degrees over '+J.T+'s',peak);

// Regression for the previous double V and neighbouring temple signs.
// The two fingertips can be 56 mm apart in depth but overlap on screen.
for (const [id,at,hands,spread] of [
  ['c_queen:coronation',1.82,2,18],
  ['i_goggle:antenna',.90,2,6],
  ['han:twofinger',.47,1,6],
  ['c_goggle:quote',.26,2,18],
]) {
  const key=id.split(':')[0], d=PLAYERS[key], look=lookOf(key);
  const c=new Character(await loadModel(look.style),look,kit,{height:d.h});
  const a=new Animator(c,{...p,key,d,act:{...p.act},goal:{x:0,z:0,spd:3,face:0},lx:()=>0});
  a.seed=.3; a.placeFeet(); a.near=1; c.signs=true;
  const J=cardOf(id);
  a.card={nm:id,J,t0:0,T:J.T,at:'cam'};
  const cam=new THREE.PerspectiveCamera(24,1,.1,20);
  for(let t=0;t<at;){
    const dt=Math.min(.04,at-t); t+=dt;
    const zoom=1-Math.exp(-3.2*t), y=(.93+.49*zoom)*c.scale;
    cam.position.set(0,y+.30,(2.02-.5*zoom)/2/Math.tan(Math.PI/15));
    cam.lookAt(0,y,0); a.camP=cam.position;
    c.view(1500,true); a.update(t,dt,dt,m,cam.position);
  }
  const y=1.29*c.scale;
  cam.position.set(0,y+.045,1.42*c.scale/2/Math.tan(Math.PI/15));
  cam.lookAt(0,y,0); cam.updateMatrixWorld();
  for(let k=0;k<hands;k++){
    const w=k===0?16:9, fingers=c.handPieces(1-k);
    const palm=V(0,-1,0).applyQuaternion(c.wq[w]);
    const gap=fingers.b[8].clone().project(cam).sub(fingers.b[9].clone().project(cam));
    const pixels=Math.hypot(gap.x,gap.y)*320;
    assert(palm.z>.65,id+' palm turned edge-on');
    assert(pixels>spread,id+' fingertip overlap '+pixels+'px');
    console.log(id,at+'s',w,pixels.toFixed(1)+'px separation at 640px');
  }
  c.free();
}
