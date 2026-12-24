// Run the real player rig without a GPU. Only texture loading is stubbed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
import { Match } from '../js/sim.js';
import { displayBall } from '../js/contact.js';
globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();

const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
import { G } from '../js/config.js';
for (const key of ['quick','ace','lefty','elegant']) {
 const look=lookOf(key),model=await loadModel(look.style);
 for(const how of ['quick','slide']) for(const fps of [30,60,120]) {
  const m=new Match({human:0,away:'iron',seed:4,level:'normal',target:3});
  const p=m.players.find(q=>q.key===key), c=new Character(model,look,kit,{height:p.d.h});
  const L=.68, target=new THREE.Vector3(-.18,2.75,.28);
  Object.assign(p,{on:true,x:0,z:0,y:0,yaw:0,vx:0,vz:0,air:{t0:0,v:G*L/2},act:{k:'hit',how,t0:0,tc:.34,p:target,fl:1}});
  const a=new Animator(c,p);a.seed=.3;a.ph=0;a.placeFeet();
  let spread=0,drop=1;
  for(let i=0;i<=fps*L;i++){
   m.t=i/fps;p.y=G*.5*m.t*(L-m.t);
   if(m.t>=.28)p.act.swing=.28;
   a.update(m.t,1/fps,1/fps,m,target);
   if(m.t<.19||m.t>.41)continue;
   const w=c.wp;
   spread=Math.max(spread,Math.abs(w[21].x-w[25].x)/c.scale);
   for(const h of [20,24])drop=Math.min(drop,(w[h].y-w[h+1].y)/w[h].distanceTo(w[h+1]));
  }
  assert(spread < .29 && drop > .7, key + " " + how + " " + fps);
  console.log(key,how,fps,spread.toFixed(3),drop.toFixed(3));
 }
}
