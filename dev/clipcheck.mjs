// Run the real player rig without a GPU. Only texture loading is stubbed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf, PLAYERS } from '../js/looks.js';
import { CLIP, loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();
const d = PLAYERS.ace, look = lookOf('ace');
const c = new Character(await loadModel(look.style), look, {k:Array(8).fill('#ffffff'), s:Array(3).fill('#ffffff')}, {height:d.h});
const fm = {state:'point', lastWin:0, stats:{rallies:[1]}, over:false, serving:0};
const ball = {x:0,y:.1,z:-6};
for (const clip of Object.values(CLIP)) {
  for (const m of [false,true]) {
    const pl = {key:'ace',d,team:0,s:1,on:true,x:0,z:0,y:0,vx:0,vz:0,yaw:0,air:null,down:-9,landT:-9,act:{k:'joy',t0:0,star:true,v:.5},goal:{x:0,z:0,spd:3}};
    const a = new Animator(c,pl);
    a.seed=.3; a.placeFeet();
    const choose = a.choose.bind(a);
    a.choose = (t,dt) => {
      choose(t,dt);
      a.S.u = a.S.l = {c:clip,t,m};
      a.S.solo = null;
    };
    for (let i=0; i<clip.n; i++) {
      const t=i/clip.fps;
      a.update(t,1/clip.fps,1/clip.fps,fm,ball);
      assert(c.B.every(Number.isFinite), clip.name+' '+t);
      if ((clip.name==='thumb'||clip.name==='wag') && i===clip.fps) {
        const offset=m?0:5;
        assert(c.fg[offset+2].x>1);
        assert.equal(c.fg[offset].x>1,clip.name==='thumb');
      }
    }
  }
}
console.log(Object.keys(CLIP).length,'clips in both directions OK');
// A receive immediately followed by a fall must keep the hands together
// through contact and release them before the player braces on the floor.
const target = { x:0, y:.83, z:.53 };
const fall = { k:'recv', style:'sit', how:'sit', t0:0, tc:1, t1:1, p:target };
const pl = { key:'ace', d, team:0, s:1, on:true, x:0, z:0, y:0, vx:0, vz:0, yaw:0,
  air:null, down:2.55, landT:-9, act:fall, fell:fall, goal:{x:0,z:0,spd:3} };
const a = new Animator(c,pl);
a.placeFeet();
a.choose(1,1/60);
assert.equal(a.S.ik.k,'plat');
assert.equal(a.S.ik.w,1);
assert.equal(a.S.ik.p,target);
a.choose(1.16,1/60);
assert(!a.S.ik);
