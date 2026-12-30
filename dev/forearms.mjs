import {RIVALS} from '../js/config.js';
// node dev/forearms.mjs — sample both forearms against the original pass
// and the displayed ball. A perfect display gap can hide a moving ball.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
import { Match, RNG, Path } from '../js/sim.js';
import { BALL_R, PLAYERS } from '../js/config.js';
import { displayBall } from '../js/contact.js';
import { touchBall } from '../js/ink7.js';

globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (_, done) => done(new THREE.Texture());
// Reproducible animation phases without changing the match seed.
const animation = new RNG(2618);
Math.random = () => animation.next();
await loadMotion();
const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
const dt = 1 / 30;
const cases = [
  // Pass to a setter, carry into the next attack, or absorb a heavy hit.
  { how: 'pass', x: .14, z: .39, y: .72, next: 'ready' },
  { how: 'stepin', x: .21, z: .54, y: .70, next: 'ready' },
  { how: 'lunge', x: .54, z: .34, y: .72, speed: 3.2, next: 'hit' },
  { how: 'lunge', x: .41, z: .46, y: 1.05, next: 'ready' },
  { how: 'pass', x: .15, z: .39, y: .72, next: 'sit' },
  { how: 'lunge', x: .26, z: .34, y: .72, speed: 1.9, next: 'sit' },
  // A fast cross-court hit, mirrored for both receivers and both sidelines.
  { how: 'pass', x: .15, z: .39, y: .72, next: 'ready', bank: true },
  // At 30 Hz the first drawn frame can be nearly a full tick past contact.
  { how: 'pass', x: .15, z: .39, y: .72, next: 'sit', overshoot: .028 },
  { how: 'pass', x: .15, z: .39, y: .72, next: 'miss' },
];
let plays = 0, misses = 0, maxShift = 0, directed = 0;

function check(m, p, c, side, { how, x, z, y, speed = 0, next, overshoot = 0, bank = false }) {
  const label = [p.key, side, how, next, overshoot].join(' ');
  const pos = new THREE.Vector3(side*x, y, p.s*(4-z));
  const act = { k:'recv', tc:1, t0:.5, style:'plat', how, p:pos, sd:-p.s*side };
  Object.assign(p, { act, on:true, fell:null, down:0, air:null, x:-.5*side*speed, y:0, z:p.s*4,
    vx:side*speed, vz:0, yaw:p.s===1 ? Math.PI : 0, ox:0, oz:0 });
  Object.assign(m, { state:'set', beat:{ kind:'recv', who:p }, hold:false, lastTouch:null, touches:0, ev:[] });
  const incoming = new THREE.Vector3(7*side, -10, 22*p.s);
  const outgoing = new THREE.Vector3(-2.5*side, 7.4, -4.6*p.s);
  m.ball.path = bank ? new Path(1,pos,incoming,-9.81) : null;
  m.dig = bank ? { b:{p, tc:1, P:pos}, path:m.ball.path, def:p.team, spd:25, info:{} } : null;
  const rig = new Animator(c,p);
  rig.seed = side > 0 ? .7 : .3;
  rig.ph = 0;
  rig.placeFeet();
  for (let i=15; i>0; --i) {
    m.t = 1+overshoot-i*dt;
    p.x = (m.t-1)*p.vx;
    rig.update(m.t,dt,dt,m,m.ball);
  }
  p.x = 0;
  m.t = 1+overshoot;
  m.beat = null;
  if (next==='miss') {
    m.ev = [{ p, type:'miss' }];
    rig.update(m.t,dt,dt,m,m.ball);
    assert(rig.S.missedDig && !rig.S.ik && !rig.S.warp && !c.matchPose, label);
    misses++;
    return;
  }
  if (next==='sit') {
    Object.assign(act, { style:'sit', how:'sit', t1:1, slid:true });
    Object.assign(p, { fell:act, down:2.55, vx:0, vz:p.s*1.5 });
  } else {
    p.act = next==='hit' ? { k:'hit', t0:1, tc:3, run:false } : { k:'ready', t0:1 };
  }
  const event = { type:'recv', p, pos, style:act.style, speed:next==='sit' ? 20 : 15 };
  Object.assign(m, { state:'pass', lastTouch:p, touches:1, ev:[event] });
  if (bank) m.ball.path = new Path(1,pos,outgoing,-9.81);
  rig.absorb(event,m.t);
  const w = c.wp, last = w[9].clone();
  for (let frame=0; frame<=3; ++frame) {
    rig.update(m.t,frame ? 0 : dt,dt,m,m.ball);
    m.ev = [];
    const ball = displayBall(touchBall(pos,c,event,BALL_R),[c]);
    const shift = pos.distanceTo(ball);
    assert(shift < .002, label+' ball shift '+shift);
    maxShift = Math.max(maxShift,shift);
    assert(c.matchPose && c.matchPose!==w, label+' missing collision pose');
    for (const i of [22,26]) {
      assert(w[i].distanceTo(c.matchPose[i]) < .001, label+' moved ankle');
      assert(w[i-1].y >= .075*c.scale, label+' knee below floor');
    }
    assert(last.distanceTo(w[9]) < .15, label+' wrist jump');
    last.copy(w[9]);
    assert(c.joined>.95 && w[9].distanceTo(w[16]) < .060*c.scale, label+' split grip');
    const normal = new THREE.Vector3();
    for (const i of [8,15]) {
      const axis = new THREE.Line3(w[i],w[i+1]);
      const contact = axis.closestPointToPoint(pos,true,new THREE.Vector3());
      normal.add(pos.clone().sub(contact).normalize());
      const gap = pos.distanceTo(contact) - BALL_R - .034*c.scale;
      assert(gap >= 0 && gap < .002, label+' forearm gap '+gap);
    }
    if (bank) {
      const impulse = outgoing.clone().sub(incoming).normalize();
      assert(c.passCentre && normal.normalize().dot(impulse) > .74, label+' bank '+normal.dot(impulse));
      assert(normal.z*p.s<0, label+' opening the platform away from the net');
      const forward = new THREE.Vector3(0,0,1).applyQuaternion(c.wq[5]);
      const ballDirection = pos.clone().sub(w[5]).normalize();
      assert(forward.dot(ballDirection) > .87, label+' looking past the ball');
      if (!frame) directed++;
    }
    for (const i of [7,8,14,15,20,21,24,25]) {
      const length = c.matchPose[i].distanceTo(c.matchPose[i+1]);
      assert(Math.abs(w[i].distanceTo(w[i+1])-length)<.00001, label+' limb stretch');
    }
  }
  rig.restoreReach();
  plays++;
}

const reserves = ['setter','xia','han','tang','elegant','tower'];
const seen = new Set();
for (const [away,six] of [...RIVALS.map(k=>[k]),['iron',reserves]]) {
  const m = new Match({ human:0, seed:1, level:'normal', away, six, target:3 });
  for (const p of m.players) {
    if (seen.has(p.key)) continue;
    const look = lookOf(p.key);
    const c = new Character(await loadModel(look.style),look,kit,{ height:p.d.h });
    for (const side of [-1,1]) for (const test of cases) check(m,p,c,side,test);
    seen.add(p.key);
  }
}
assert.deepEqual(seen,new Set(Object.keys(PLAYERS)));
assert.equal(directed, 2*seen.size);
console.log(directed, 'directed passes,',seen.size,'players,',plays,'passes with three frozen frames,',misses,'misses, max shift (mm)',maxShift*1000);
