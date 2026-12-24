// Run the real player rig without a GPU. Only texture loading is stubbed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();
import { Match } from '../js/sim.js';
const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
// Hold both sides of the opening serve long enough to cover a full idle cycle.
for (const fps of [30,60,120]) for (const serving of [0,1]) {
  const m = new Match({ human: 0, seed: 1, level: 'normal', away: 'iron', target: 3 });
  const p = m.players.find(q => q.key === 'quick'), look = lookOf(p.key);
  const c = new Character(await loadModel(look.style), look, kit, { height: p.d.h });
  m.serving = serving;
  m.server = m.players.find(q => q.team === serving && q !== p);
  Object.assign(p,{on:true,act:{k:serving ? 'ready' : 'idle'},vx:0,vz:0});
  const a = new Animator(c,p);
  a.seed = .3;
  a.ph = 0;
  a.fidT = 0;
  a.placeFeet();
  const prev = new Map();
  let peak = 0, turn = 0;
  for(let i=0;i<fps*5;i++) {
    m.state = i < fps ? 'preServe' : 'serveWait';
    m.t = i/fps;
    a.update(m.t,1/fps,1/fps,m,m.ball);
    for (const j of [8,9,15,16]) {
      const pos = c.wp[j].clone().sub(c.wp[0]).applyQuaternion(c.wq[0].clone().invert());
      const rot = c.wq[j-1].clone().invert().multiply(c.wq[j]);
      const last = prev.get(j);
      if(i>fps*.5) {
        peak = Math.max(peak,pos.distanceTo(last.pos)*fps);
        turn = Math.max(turn,rot.angleTo(last.rot)*fps);
      }
      prev.set(j,{pos,rot});
    }
  }
  assert(peak < .06, "opening arm speed relative to hips (m/s)");
  assert(turn < .5, "opening joint speed (rad/s)");
  console.log(fps,serving,peak,turn);
}
