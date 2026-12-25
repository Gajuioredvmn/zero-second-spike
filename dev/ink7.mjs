import { touchBall } from '../js/ink7.js';
// 07 motion check. Use the match's input interface, normal camera-independent
// simulation and a disposable rotation giving the middle back-row touches.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { Animator } from '../js/anim.js';
import { Match } from '../js/sim.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { displayBall } from '../js/contact.js';
import { BALL_R } from '../js/config.js';
globalThis.fetch = async (path) => ({
  json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))),
});
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();
const m = new Match({
  human: 0,
  level: 'normal',
  seed: 304,
  away: 'iron',
  cal: 0.04,
  target: 2,
  six: ['setter', 'ace', 'quick', 'lefty', 'elegant', 'tower'],
  turn: 1,
});
const p = m.players.find((q) => q.key === 'quick'),
  look = lookOf(p.key);
const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
const c = new Character(await loadModel(look.style), look, kit, { height: p.d.h });
const a = new Animator(c, p);
a.seed = 0.3;
a.ph = 0;
a.placeFeet();
const seen = new Set();
for (let i = 0; i < 3500 && !m.over; i++) {
  const beat = m.beat,
    start = m.t;

  if (
    (m.state === 'serveWait' && !m.serving) ||
    (m.state === 'point' && !m.skip && m.rt - m.stR > 1) ||
    (beat && !beat.done && m.t >= beat.ideal - 0.002)
  )
    m.press(beat?.kind==='recv' && beat.who===p && m.colour(beat)==='b'?'tip':'hit');
  m.update(0.05);
  a.update(m.t, m.t - start, 0.05, m, m.ball);
  for (const e of m.ev.splice(0)) {
    if (e.p !== p || !['recv', 'attack', 'set'].includes(e.type)) continue;
    const action = e.style || e.type;
    const ball = displayBall(touchBall(e.pos, c, e, BALL_R), [c]);
    let gap = Infinity;
    const closest = new THREE.Vector3();
    function measure(x, y, r) {
      const v = new THREE.Vector3().subVectors(y, x);
      const t = new THREE.Vector3().subVectors(ball, x).dot(v) / (v.lengthSq() || 1);
      closest.copy(x).addScaledVector(v, Math.max(0, Math.min(1, t)));
      gap = Math.min(gap, closest.distanceTo(ball) - r - BALL_R);
    }
    for (let k = 0; k < 2; k++) {
      const hand = c.handPieces(k);
      hand.a.forEach((x, j) => measure(x, hand.b[j], hand.r[j]));
      if (e.type === 'recv') measure(c.wp[8 + k * 7], c.wp[9 + k * 7], 0.034 * c.scale);
    }
    if(c.kick) measure(c.wp[c.kick],c.wp[c.kick+1],.045*c.scale);
    seen.add(action);
    console.log(i, action, 'gap mm', Math.round(gap * 1000));
    assert(gap >= 0 && gap < 0.005);
    assert(c.wp.every((v) => Number.isFinite(v.x + v.y + v.z)));
  }
}
assert(m.over);
for (const k of ['set', 'plat', 'dive', 'attack']) assert(seen.has(k), k);
