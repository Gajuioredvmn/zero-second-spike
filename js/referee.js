// First referee on the stand: watches the ball, blows the whistle and shows which side serves next.
import * as THREE from './vendor/three.module.min.js';
import { Animator } from './anim.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, q = new THREE.Quaternion();
const LIFT = 1.245, YAW = -Math.PI / 2;

export class Referee {
  constructor(ch) { this.c = ch; this.p = { d: { m: 'referee', h: 1.74 }, key: 'referee', x: 6.42, z: 0, y: 0, vx: 0, vz: 0, yaw: YAW, s: 1, team: 0, on: true, air: null, landT: -9, down: -9, act: { k: 'idle', t0: 0 }, goal: {}, lx: () => 0 }; this.a = new Animator(ch, this.p); this.a.placeFeet(); this.sig = null; this.u = 9; }
  // kind: 'point' = arm out to the side that won, 'serve' = beckon the server, 'whistle' = hand to the mouth
  signal(kind, side = 0) { this.sig = { kind, side }; this.u = 0; }
  arm(sd, tg, pole, w) { const c = this.c, a = this.a, u = sd > 0 ? 7 : 14, rel = q.copy(c.wq[u + 1]).invert().multiply(c.wq[u + 2]).clone(); a.bend(u, u + 1, u + 2, tg, pole, w); c.wq[u + 2].copy(c.wq[u + 1]).multiply(rel); for (const b of [u + 3, u + 4, u + 5]) a.one(b); }
  update(t, dt, ball) {
    const c = this.c; this.a.update(t, dt, dt, { hit: null }, { x: ball.x, y: ball.y - LIFT, z: ball.z }); this.u += dt; const s = this.sig, u = this.u;
    if (s) { // his left is our side of the net
      const sd = s.side === 0 ? 1 : -1, side = V(0, 0, sd), fw = V(-1, 0, 0), S = c.wp[sd > 0 ? 7 : 14], L = s.kind === 'point' ? 2.6 : s.kind === 'serve' ? 1.05 : .7, w = ss(0, .20, u) * (1 - ss(L - .30, L, u)); if (w > .01) {
        if (s.kind === 'point') this.arm(sd, S.clone().addScaledVector(side, .56).addScaledVector(fw, .04).add(V(0, .06, 0)), V(0, -1, 0), w);
        else if (s.kind === 'serve') { const k = ss(.18, .62, u); this.arm(sd, S.clone().addScaledVector(side, .52 - k * .34).addScaledVector(fw, .16 + k * .10).add(V(0, .02 + k * .16, 0)), V(0, -1, 0), w); }
        else this.arm(-1, c.wp[5].clone().addScaledVector(fw, .16).add(V(0, .05, 0)), V(0, -1, 0), w); } if (u > L) this.sig = null; }
    for (const p of c.wp) p.y += LIFT; c.upload();
  }
}
