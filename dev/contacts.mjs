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

// N=3 FPS=60 node dev/contacts.mjs. This samples the rig near contacts,
// independently of the browser's camera, slow motion and ball squash.
const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
const dt = 1 / Number(process.env.FPS || 60);
const stats = { recv: [], set: [], attack: [] };
const p = new THREE.Vector3(), u = p.clone(), v = p.clone();
function gap(a, b, r) {
  u.subVectors(b, a);
  v.subVectors(p, a);
  const t = Math.min(1, Math.max(0, v.dot(u) / (u.lengthSq() || 1)));
  return v.addScaledVector(u, -t).length() - r - .105;
}
function measure(c, e) {
  p.copy(e.pos);
  const dist = [0, 1].map(k => {
    const h = c.handPieces(k);
    return Math.min(...h.a.map((x, i) => gap(x, h.b[i], h.r[i])));
  });
  if (e.type === 'recv' || e.p.act.how === 'bump') {
    for (const j of [8, 15]) dist.push(gap(c.wp[j], c.wp[j + 1], .034 * c.scale));
  }
  const mm = Math.round(Math.min(...dist) * 1000);
  assert(Number.isFinite(mm));
  stats[e.type].push(mm);
  if (mm < -25 || mm > 40) console.log(e.type, e.p.key, e.style || e.p.act.how, mm);
}

for (let seed = 1; seed <= Number(process.env.N || 3); seed++) {
  const away = ['iron', 'bolt', 'crown'][(seed - 1) % 3];
  const m = new Match({ human: 0, seed, level: 'normal', away, target: 3 });
  m.pauseLen = .1;
  const rig = new Map(), active = new Map();
  for (let n = 0; !m.over && n * dt < 500; n++) {
    const b = m.beat, t = m.t;
    if (m.state === 'serveWait' && m.serving === 0) m.press('hit');
    if (b && !b.done && m.realLeft(b) <= 0) m.press(m.colour(b) === 'b' ? 'tip' : 'hit');
    m.update(dt);
    const events = m.ev.filter(e => Object.hasOwn(stats, e.type));
    for (const e of events) active.set(e.p, m.t + .25);
    for (const q of m.players) {
      if (!(Math.abs(m.t - q.act.tc) < .76 || m.t < active.get(q))) continue;
      if (!rig.has(q)) {
        const look = lookOf(q.key);
        const c = new Character(await loadModel(look.style), look, kit, { height: q.d.h });
        const a = new Animator(c, q);
        a.seed = .3;
        a.ph = 0;
        a.placeFeet();
        rig.set(q, a);
      }
      const a = rig.get(q);
      a.update(m.t, m.t - t, dt, m, m.ball);
      for (const e of events) if (e.p === q) measure(a.c, e);
    }
    m.ev.length = 0;
  }
  assert(m.over);
}
for (const [kind, gaps] of Object.entries(stats)) {
  gaps.sort((a, b) => a - b);
  assert(gaps.length > 0);
  console.log(kind, gaps.length, 'min/median/max mm', gaps[0], gaps[gaps.length >> 1], gaps.at(-1));
}
