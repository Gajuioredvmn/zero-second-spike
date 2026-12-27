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

function surfaceGap(c, ball, type) {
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
    if (type === 'recv') measure(c.wp[8 + k * 7], c.wp[9 + k * 7], 0.034 * c.scale);
  }
  if (type === 'recv' && c.kick) measure(c.wp[c.kick], c.wp[c.kick + 1], 0.045 * c.scale);
  return gap;
}

// Changing the defense rules changed the rallies for the original seed.
// Keep that diving test and also run the rotation that gives 07 the set.
const seen = new Set();
for(const [seed,target] of [[304,2],[12,4]]) {
  const m = new Match({
    human: 0,
    level: 'normal',
    seed,
    away: 'iron',
    cal: 0.04,
    target,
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
  for (let i = 0; i < 3500 && !m.over; i++) {
    const beat = m.beat,
      start = m.t;

    if (
      (m.state === 'serveWait' && !m.serving) ||
      (m.state === 'point' && !m.skip && m.rt - m.stR > 1) ||
      (beat && !beat.done && m.t >= beat.ideal - 0.002)
    )
      m.press(beat?.kind==='recv' && m.colour(beat)==='b'?'tip':'hit');
    m.update(0.05);
    a.update(m.t, m.t - start, 0.05, m, m.ball);
    for (const e of m.ev.splice(0)) {
      if (e.p !== p || !['recv', 'attack', 'set'].includes(e.type)) continue;
      const action = e.style || e.type;
      const ball = displayBall(touchBall(e.pos, c, e, BALL_R), [c]);
      const gap = surfaceGap(c, ball, e.type);
      seen.add(action);
      console.log(i, action, 'gap mm', Math.round(gap * 1000));
      assert(gap >= 0 && gap < 0.005);
      assert(c.wp.every((v) => Number.isFinite(v.x + v.y + v.z)));
    }
  }
  assert(m.over);
}
for (const k of ['set', 'plat', 'dive', 'attack']) assert(seen.has(k), k);

// The first attack in 1464 is stuffed. Solve the ball against the three
// moving athletes at the net, after the rebound has started on the same step.
{
  const m = new Match({ seed: 1464, human: 0, target: 3, away: 'iron', level: 'normal', cal: 0.04 });
  const rigs = new Map();
  const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
  for (const key of ['i_wall', 'i_violet', 'ace']) {
    const p = m.players.find(q => q.key === key);
    const look = lookOf(key);
    const c = new Character(await loadModel(look.style), look, kit, { height: p.d.h });
    const a = new Animator(c, p);
    a.seed = 0.3;
    a.ph = 0;
    a.placeFeet();
    rigs.set(p, a);
  }
  const chars = [...rigs.values()].map(a => a.c);
  let block, extension=0;
  for (let i = 0; i < 600 && !block; i++) {
    const b = m.beat, t = m.t;
    if (m.state === 'serveWait' && !m.serving && t - m.stT > 0.68) m.press('hit');
    if (b && !b.done && t >= b.ideal - 0.008) m.press(m.colour(b) === 'b' ? 'tip' : 'hit');
    m.update(1 / 60);
    for (const e of m.ev.splice(0)) {
      const a = rigs.get(e.p);
      a?.effort?.contact(e, a.left);
      if (e.type === 'block') block = e;
    }
    for (const a of rigs.values()) {
      a.update(m.t, m.t - t, 1 / 60, m, m.ball);
      if(a.p.key==='i_wall' && a.S.wall && !block) {
        const w=a.c.wp;
        extension=Math.max(extension,(w[7].z-w[9].z)*a.p.s);
        assert.equal(a.S.wall.give,0,'recoil before contact');
      }
    }
  }
  assert(extension>.20,'blocker must reach over the tape before impact');
  assert.equal(block?.p.key, 'i_wall');
  assert.equal(block.result, 'stuff');
  const c = rigs.get(block.p).c;
  const before = surfaceGap(c, displayBall(m.ball, chars), 'block');
  const pos = new THREE.Vector3().copy(m.ball);
  const ball = displayBall(touchBall(m.ball, c, block, BALL_R), chars);
  const gap = surfaceGap(c, ball, 'block');
  console.log('1464 block gap mm', (before * 1000).toFixed(3), '->', (gap * 1000).toFixed(3));
  assert(gap >= 0 && gap < 0.001);
  for (const other of chars) assert(surfaceGap(other, ball, 'block') >= 0);
  assert(pos.equals(m.ball));
  assert.equal(ball.impact, 'block');
  assert(before<.03,'hands must meet the incoming ball before contact correction');
  let give=0,snap=0;
  for(let i=0;i<10;i++){
    const t=m.t;
    m.update(1/60);
    for(const a of rigs.values()){
      a.update(m.t,m.t-t,1/60,m,m.ball);
      const wall=a.S.wall;
      if(!wall)continue;
      if(a.p!==block.p)assert.equal(wall.give+wall.snap,0,'other blocker flinched');
      else {
        if(wall.snap>0)assert(give>0,'wrist pressed before absorbing the impact');
        give=Math.max(give,wall.give);
        snap=Math.max(snap,wall.snap);
      }
    }
  }
  assert(give>.25 && snap>.75,'missing block recoil or downward press');
  for (const ch of chars) ch.free();
}
