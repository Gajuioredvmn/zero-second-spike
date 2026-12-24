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
// Reproduce #9's reaching-side ankle and hand crossing at a low dig.
for (const key of ['lefty','quick','libero']) {
  const look = lookOf(key), model = await loadModel(look.style);
  for (const sd of [1,-1]) for (const fps of [30,60,120]) {
    const m = new Match({human:0, away:'iron', seed:4, level:'normal', target:3});
    const p = m.players.find(q=>q.key===key);
    const target = new THREE.Vector3(.62*sd, .165, .63);
    Object.assign(p, {x:0,z:0,y:0,vx:0,vz:0,yaw:0,act:{k:'recv',style:'dive',how:'slide',p:target,tc:1,t0:0,sd}});
    const c = new Character(model,look,kit,{height:p.d.h}), a = new Animator(c,p);
    a.placeFeet();
    let knee=1, foot=2, palm=1, reach=0, gap=1;
    for (let i=0; i<=1.35*fps; i++) {
      m.t=i/fps;
      a.update(m.t,1/fps,1/fps,m,target);
      if (m.t<.8) continue;
      for (const j of [21,25]) knee=Math.min(knee,c.wp[j].y);
      for (const j of [22,23,26,27]) foot=Math.min(foot,c.wp[j].distanceTo(target));
      const hand=c.handPieces(sd>0?0:1);
      for (let n=0;n<hand.a.length;n++) palm=Math.min(palm,Math.min(hand.a[n].y,hand.b[n].y)-hand.r[n]);
      if (i===fps) {
        const h=sd>0?9:16;
        reach=c.wp[h].distanceTo(c.wp[h-2])/(a.Lua+a.Lfa);
        const ball=displayBall(target,[c]);
        for (let n=0;n<hand.a.length;n++) {
          const segment=new THREE.Line3(hand.a[n],hand.b[n]);
          const closest=segment.distanceSq() < 1e-12 ? segment.start : segment.closestPointToPoint(ball,true,new THREE.Vector3());
          gap=Math.min(gap,closest.distanceTo(ball)-hand.r[n]-.105);
        }
        assert(c.wp[h].distanceTo(target)<.21);
      }
    }
    assert(gap>=0 && gap<.005, key);
    assert(foot>.80 && knee>.05 && palm>=0 && reach>.94, key);
    console.log(key,sd,fps,...[foot,knee,palm,reach,gap].map(x=>x.toFixed(3)));
  }
}
