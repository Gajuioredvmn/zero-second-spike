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
const reference=[];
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
  // She should shift her arms, but not snap from one pose to the next.
  // At 30 Hz this permits 10 mm and ~3 degrees per frame.
  assert(peak>.06 && peak<.30, "opening arm speed relative to hips (m/s)");
  assert(turn>0 && turn<1.5, "opening joint speed (rad/s)");
  const base=reference[serving]??={peak,turn};
  assert(Math.abs(peak/base.peak-1)<.05, "frame-rate dependent wrist speed");
  assert(Math.abs(turn/base.turn-1)<.05, "frame-rate dependent joint speed");
  console.log(fps,serving,peak,turn);
}

// The 0–0 serve is a live read on both sides. Keep the front row's hands
// below the face, away from the chest and reacting to the real toss.
for (const seed of [1,79]) {
  const m = new Match({ human:0, seed, away:'iron', level:'normal', turn:1, target:3 });
  const lineup = m.players.filter(p=>p.on && p!==m.server);
  const modes = [new Set(),new Set()];
  const players = await Promise.all(lineup.map(async p=>{
    const look=lookOf(p.key);
    const c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
    const a=new Animator(c,p);
    a.seed=.25;
    a.placeFeet();
    return a;
  }));
  let read=false;
  for(let frame=0;frame<180;frame++){
    if(m.state==='serveWait' && m.serving===0 && m.t-m.stT>=.12){
      m.down(0,'d');m.up();
    }
    const time=m.t;
    m.update(1/30);
    for(const a of players) {
      const {c,p}=a;
      a.update(m.t,m.t-time,1/30,m,m.ball);
      if(frame===23) {
        assert(a.S.guard,p.key+' did not settle');
        modes[p.team].add(a.S.guard.mode);
        for (const j of [9,16]){
          assert(c.wp[j].y<c.wp[5].y-.09,p.key+' hands held by ears');
          assert(c.wp[j].distanceTo(c.wp[j-1])<.30*c.scale);
        }
      }
      if(m.state==='toss' && a.S.guard?.load>.55 && p.team!==m.serving) read=true;
    }
    if(read) break;
  }
  for(const group of modes) assert(group.size>=3,[...group].join(','));
  assert(read);
  for(const a of players) a.c.free();
  console.log('Opening lineups',seed,modes.map(group=>[...group].join(' ')));
}
