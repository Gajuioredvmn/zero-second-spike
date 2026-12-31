// Everybody else in the hall who has a job: coaches, substitutes on their chairs, second referee, line judges, scorers, camera crew, photographers, ball crew.
// They are full figures like the players, moved by hand-made poses and recorded movement, and they live with the match.
import * as THREE from './vendor/three.module.min.js';
import { Character, loadModel } from './figure.js';
import { CLIP, sample, newPose } from './motion.js';
import { Mimic } from './mimic.js';
import { Builder, propMat, BENCH, TABLE, TVCAM, spareBalls } from './props.js';
import { BALL_R, PLAYERS, byTeam, was } from './config.js';
import { lookOf, styleOf, kitOf } from './looks.js';
import { Mascot } from './mascot.js';
import { observe } from './rally-response.js';
import { restBeat } from './ways.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, pick = L => L[Math.random() * L.length | 0], R = (a, b) => a + Math.random() * (b - a);
const PAR = { 7: 6, 8: 7, 9: 8, 14: 13, 15: 14, 16: 15, 20: 0, 21: 20, 22: 21, 24: 0, 25: 24, 26: 25 }, CH = { 7: 8, 8: 9, 14: 15, 15: 16, 20: 21, 21: 22, 24: 25, 25: 26, 9: 10, 16: 17 }, Z1 = V(0, 0, 1), t1 = V(), t2 = V(), q1 = Q(), q2 = Q(), E1 = new THREE.Euler();

// ---------------- poses ----------------
// arms: [upper arm, forearm, hand, roll, finger curl] for left and right, x points away from the body; legs: 'sit', 'back', 'wide', 'stand', 'step', 'kneel', 'crouch'
const down = [[.24, -.94, .24], [-.18, -.42, .89], [-.10, -.55, .83], 0, .5], hang = [[.17, -.98, .02], [.06, -.97, .22], [.02, -.98, .16], 0, .45];
const fist = [[.40, -.80, .30], [.02, .72, .68], [0, .86, .48], 0, 1.5], upArm = [[.42, .88, .12], [.10, .98, .10], [.10, .98, .10], 0, 1.3];
// [bone, spot, elbow, fingers point to, palm faces, curl]
const hipK = [0, [.200, 1.030, .040], [.8, 0, -.5], [-.45, -.62, .55], [-.80, -.10, -.60], .45], mouth = [5, [.088, 1.372, .128], [.8, -.6, .2], [-.20, .96, .08], [-.75, .10, -.65], .22], crown = [5, [.118, 1.70, .060], [.9, .2, .5], [-.78, .30, -.55], [-.50, -.85, -.10], .35], clapO = [2, [.105, 1.225, .285], [.8, -.55, -.1], [-.10, .80, .58], [-1, 0, .05], .06], clapI = [2, [.034, 1.230, .290], [.8, -.55, -.1], [.06, .82, .56], [-1, 0, .05], .05];
const lap = y => [20, [.085, y, .112], [.8, -.2, -.6], [-.42, -.14, .90], [0, -1, .1], .28];
const foldL = [2, [-.075, 1.215, .175], [.75, -.65, .1], [-.90, .28, .20], [-.1, -.2, -1], .5], foldR = [2, [-.060, 1.165, .195], [.75, -.65, .1], [-.95, .10, -.10], [0, -.1, -1], .5], chin = [5, [.030, 1.390, .135], [.75, -.60, .3], [-.30, .92, .10], [-1, -.1, -.2], 1.0];
const POSES = {
  // on a chair
  sit: { sit: 1, arms: [down], ik: [lap(.74), lap(.71)], nod: .05 }, sitBack: { sit: 1, legs: 'back', arms: [down], ik: [lap(.77), lap(.75)], lean: -.10, nod: .10 }, sitLean: { sit: 1, legs: 'wide', arms: [down], ik: [chin, chin], lean: .46 },
  sitKnees: { sit: 1, legs: 'wide', arms: [down], ik: [lap(.61), lap(.61)], lean: .34 }, sitA: { sit: 1, arms: [down], ik: [clapO, clapO], nod: -.05 }, sitB: { sit: 1, arms: [down], ik: [clapI, clapI], nod: -.02 }, sitFist: { sit: 1, arms: [fist], lean: .10, nod: -.06 }, sitUp: { sit: 1, arms: [upArm], arch: .08, nod: -.10 },
  sitSad: { sit: 1, legs: 'wide', arms: [down], ik: [crown, crown], lean: .34, nod: .26 }, sitCall: { sit: 1, arms: [down], ik: [mouth, mouth], lean: .16, nod: -.06 }, sitWrite: { sit: 1, arms: [[[.24, -.84, .46], [-.34, -.02, .94], [-.4, -.3, .87], .2, .5], [[.26, -.86, .42], [-.30, -.04, .95], [-.3, -.4, .87], .3, 1.0]], lean: .20, nod: .34 },
  sitBoard: { sit: 1, arms: [[[.20, -.92, .32], [-.40, .06, .91], [-.5, .1, .86], .4, .7], [[.24, -.90, .36], [-.36, .16, .92], [-.4, -.1, .9], .3, 1.0]], lean: .10, nod: .26 },
  // on their feet
  stand: { arms: [hang] }, hips: { arms: [hang], ik: [hipK, hipK] }, fold: { arms: [hang], ik: [foldL, foldR], arch: .02 }, behind: { arms: [[[.20, -.92, -.34], [-.52, -.62, -.58], [-.7, -.5, -.4], 0, .5]] }, call: { arms: [hang], ik: [mouth, mouth], lean: .14, nod: -.08, legs: 'step' }, call1: { arms: [hang], ik: [mouth, hipK], lean: .10, nod: -.08, tw: -.12, legs: 'step' }, point: { arms: [hang, [[.30, -.05, .95], [.10, .02, .99], [.05, .02, 1], 0, .9]], lean: .10, tw: .16, legs: 'step' },
  low: { arms: [[[.36, -.62, .70], [.0, .10, .99], [0, .25, .97], 1.0, .2]], lean: .22, legs: 'crouch' }, clapA: { arms: [hang], ik: [clapO, clapO] }, clapB: { arms: [hang], ik: [clapI, clapI] }, fist: { arms: [hang, [[.44, .10, .88], [.0, .95, .30], [0, .98, .2], 0, 1.6]], lean: -.04, nod: -.08, legs: 'step' }, fistLow: { arms: [fist], lean: .20, nod: .02, legs: 'crouch' }, upA: { arms: [upArm], arch: .10, nod: -.14 }, upB: { arms: [[[.52, .80, .20], [.02, .96, .22], [.02, .96, .22], 0, 1.3], [[.78, -.34, .50], [.10, .88, .46], [.05, .95, .3], 0, 1.4]], side: .08, tw: .18, nod: -.10 },
  head: { arms: [hang], ik: [crown, crown], lean: .08, nod: .12 }, board: { arms: [[[.22, -.90, .36], [-.44, .10, .90], [-.5, .14, .85], .4, .7], [[.26, -.88, .40], [-.40, .20, .90], [-.4, -.1, .9], .3, 1.0]], nod: .28 },
  // officials
  flagTouch: { arms:[hang], ik:[
    [0,[.002,1.486,.275],[.88,-.65,.1],[-.99,0,.10],[0,-1,0],.05],
    [0,[.112,1.1205,.226],[.42,-1,-.4],[-.24,-.04,.97],[-.97,0,-.24],1.52]
  ] },
  flag: { arms: [[[.14, -.94, .30], [-.22, -.72, .66], [-.3, -.6, .74], 0, 1.2], [[.12, -.95, .28], [-.20, -.74, .64], [-.3, -.6, .74], 0, 1.5]], lean: .16, nod: -.06, legs: 'wideStand' }, flagIn: { arms: [hang, [[.28, -.42, .86], [.05, -.52, .85], [.03, -.55, .83], 0, 1.6]], legs: 'stand' }, flagOut: { arms: [hang, [[.16, .96, .22], [.02, .99, .08], [0, 1, .05], 0, 1.6]], nod: -.04 }, sideL: { arms: [[[.99, .02, .10], [.99, .05, .06], [.99, .05, .05], 0, .05], hang] }, sideR: { arms: [hang, [[.99, .02, .10], [.99, .05, .06], [.99, .05, .05], 0, .05]] }, outSig: { arms: [[[.42, -.42, .80], [.02, .99, .08], [0, .99, -.10], 1.6, .05]] }, inSig: { arms: [hang, [[.18, -.52, .83], [.02, -.42, .90], [0, -.42, .90], 0, .05]] },
  // press and crew
  film: { arms: [[[.34, -.70, .62], [-.16, .42, .89], [-.2, .4, .89], .2, 1.2], [[.34, -.72, .60], [-.14, .30, .94], [-.2, .3, .93], .2, 1.2]], lean: .16, nod: .06, legs: 'step' }, shoot: { arms: [hang], ik: [[5, [.020, 1.465, .235], [.35, -.95, .2], [-.50, .35, .75], [0, 1, .1], .7], [5, [.110, 1.505, .150], [.8, -.6, .1], [-.30, .60, .72], [-1, 0, -.3], .9]], lean: .06, nod: .02, legs: 'kneel' }, check: { arms: [hang], ik: [[2, [.060, 1.20, .28], [.7, -.7, 0], [-.10, .35, .90], [-1, .1, 0], .7], [2, [.080, 1.20, .27], [.7, -.7, 0], [-.10, .35, .90], [-1, .1, 0], .8]], lean: .14, nod: .40, legs: 'kneel' }, hold: { grip: .245, arms: [[[.26, -.92, .20], [-.2, -.16, .96], [-.12, -.10, .97], 1.35, .32]], legs: 'kneel' }, holdUp: { grip: .245, arms: [[[.26, -.92, .20], [-.2, .02, .96], [-.12, .10, .97], 1.35, .32]] },
};
const LEGS = { sit: [[[.20, -.10, .97], [.03, -1, .06]]], back: [[[.18, -.12, .97], [.02, -.95, -.32]], [[.22, -.08, .97], [.04, -.98, .22]]], wide: [[[.42, -.12, .90], [.04, -1, .04]]], stand: [[[.10, -1, .03], [.05, -1, -.03]]], wideStand: [[[.24, -.97, .10], [.10, -.99, -.10]]], step: [[[.12, -.98, .18], [.04, -.99, -.06]], [[.14, -.98, -.10], [.04, -.95, -.28]]], crouch: [[[.28, -.86, .44], [.06, -.92, -.40]]], kneel: [[[.18, -.12, .98], [.02, -1, .04]], [[.16, -.98, .10], [.02, -.22, -.98]]] };
const LIB = {}; export { LIB as lib, build as poseLib }; // every pose is worked out once on the shared skeleton
function build(c) {
  const aim = (b, d, roll = 0) => { c.fk(); const v = V(...d).normalize(), d0 = t1.copy(c.bind[CH[b]]).sub(c.bind[b]).normalize(), W = Q().setFromUnitVectors(d0, v); if (roll) W.premultiply(q1.setFromAxisAngle(v, roll)); c.q[b].copy(c.wq[PAR[b]]).invert().multiply(W); }, sp = (b, x, y = 0, z = 0) => c.q[b].setFromEuler(E1.set(x, y, z)); c.root.set(0, 0, 0); c.rootQ.identity(); const S = c.scale, thumb = (b, s, cu) => { const g = clamp(cu, 0, 1.3); c.q[b].setFromEuler(E1.set(0, s * g * .42, -s * g * .55)); }; c.scale = 1;
  for (const k in POSES) { const P = POSES[k]; c.q.forEach(q => q.identity()); const L = LEGS[P.legs || (P.sit ? 'sit' : 'stand')], thigh = c.bind[20].y - c.bind[21].y, shin = c.bind[21].y - c.bind[22].y, off = c.bind[0].y - c.bind[20].y, foot = c.bind[22].y; let hy = c.bind[0].y; const floor_ = a => { const u = V(...a[0]).normalize(), d = clamp((hy - off + u.y * thigh - foot) / shin, .5, .999); a[1] = [.03, -d, Math.sqrt(1 - d * d) * (a[1][2] < 0 ? -1 : 1)]; }; if (P.sit) hy = .585; else { const drop = s => { const a = L[s] || L[0], u = V(...a[0]).normalize(), v = V(...a[1]).normalize(); return -u.y * thigh - v.y * shin; }; hy = off + foot + (P.legs === 'kneel' ? drop(0) : Math.max(drop(0), drop(1))); if (P.legs === 'kneel') { hy = off + .055 + thigh * .99; floor_(L[0]); } }
    if (P.sit) for (const a of L) floor_(a);
    c.hip.set(0, hy, P.sit ? -.02 : 0); sp(0, P.lean ? P.lean * .35 : 0, P.tw || 0, 0); sp(1, (P.lean || 0) * .3); sp(2, (P.lean || 0) * .35, (P.tw || 0) * .5, P.side || 0); sp(3, P.arch ? -P.arch : 0); sp(4, (P.nod || 0) * .8); sp(5, (P.nod || 0) - (P.lean || 0) * .5, P.turn || 0, P.tilt || 0);
    for (const [s, t, m, f] of [[1, 20, 21, 22], [-1, 24, 25, 26]]) { const a = L[s > 0 ? 0 : 1] || L[0]; aim(t, [s * a[0][0], a[0][1], a[0][2]]); aim(m, [s * a[1][0], a[1][1], a[1][2]]); c.fk(); if (P.legs === 'kneel' && s < 0) c.q[f].setFromEuler(E1.set(.9, 0, 0)); else c.q[f].copy(c.wq[PAR[f]]).invert().multiply(q1.setFromAxisAngle(t1.set(0, 1, 0), s * .16)); }
    [[1, 7, 8, 9, 10, 11], [-1, 14, 15, 16, 17, 18]].forEach(([s, u, f, h, g1, g2], j) => { const a = P.arms[j] || P.arms[0], roll = s * (a[3] || 0); aim(u, [s * a[0][0], a[0][1], a[0][2]]); aim(f, [s * a[1][0], a[1][1], a[1][2]], roll); aim(h, [s * a[2][0], a[2][1], a[2][2]], roll); const cu = a[4] || 0; c.q[g1].setFromAxisAngle(Z1, -s * cu); c.q[g2].setFromAxisAngle(Z1, -s * cu * 1.2); thumb(g2 + 1, s, cu); });
    if (P.ik) { // hands that have to touch something: [bone the spot belongs to, spot (where it is on the standing figure), elbow direction, hand direction, roll, curl]
      c.fk(); P.ik.forEach((k, j) => { let [bn, sp_, pole, hd, roll, cu] = k; if (bn === 20 && j) bn = 24; const s = j ? -1 : 1, u = j ? 14 : 7, S0 = c.wp[u], T = V(s * sp_[0], sp_[1], sp_[2]).sub(c.bind[bn]).applyQuaternion(c.wq[bn]).add(c.wp[bn]), a = c.bind[u].distanceTo(c.bind[u + 1]), b = c.bind[u + 1].distanceTo(c.bind[u + 2]), d = T.clone().sub(S0), L = Math.min(d.length(), (a + b) * .995); d.normalize(); const ca = (a * a + L * L - b * b) / (2 * a * L), sa = Math.sqrt(Math.max(0, 1 - ca * ca)), pl = V(s * pole[0], pole[1], pole[2]); pl.addScaledVector(d, -pl.dot(d)).normalize(); const el = d.clone().multiplyScalar(ca * a).addScaledVector(pl, sa * a), fo = d.clone().multiplyScalar(L).sub(el); aim(u, el.toArray()); aim(u + 1, fo.toArray()); { const h = V(s * hd[0], hd[1], hd[2]).normalize(), n = V(s * roll[0], roll[1], roll[2]); n.addScaledVector(h, -n.dot(h)).normalize(); const B0 = new THREE.Matrix4().makeBasis(V(s, 0, 0), V(0, -1, 0), V(0, 0, -s)), B1 = new THREE.Matrix4().makeBasis(h, n, h.clone().cross(n)), W = Q().setFromRotationMatrix(B1.multiply(B0.transpose())); c.fk(); c.q[u + 2].copy(c.wq[u + 1]).invert().multiply(W); } c.q[u + 3].setFromAxisAngle(Z1, -s * cu); c.q[u + 4].setFromAxisAngle(Z1, -s * cu * 1.2); thumb(u + 5, s, cu); }); }
    if (P.grip) { // both palms rest on the ball
      const base = P.arms[0], set = x => { for (const [s, f, h] of [[1, 8, 9], [-1, 15, 16]]) { const roll = s * (base[3] || 0); aim(f, [s * x, base[1][1], base[1][2]], roll); aim(h, [s * (x + (base[2][0] - base[1][0])), base[2][1], base[2][2]], roll); } c.fk(); return Math.abs(t1.copy(c.wp[9]).lerp(c.wp[10], .75).x - t2.copy(c.wp[16]).lerp(c.wp[17], .75).x); }; let a = -.9, b = .6; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (set(m) > P.grip) b = m; else a = m; } }
    const q = new Float32Array(112); for (let b = 0; b < 28; b++) c.q[b].toArray(q, b * 4); LIB[k] = { q, h: [c.hip.x, c.hip.y, c.hip.z], sit: !!P.sit }; }
  c.scale = S;
}
const UPPER = b => b > 0 && b < 20;
const nl = (o, i, A, B, w) => { const a = i * 4, d = A[a] * B[a] + A[a + 1] * B[a + 1] + A[a + 2] * B[a + 2] + A[a + 3] * B[a + 3], s = d < 0 ? -w : w, v = 1 - w; let x = A[a] * v + B[a] * s, y = A[a + 1] * v + B[a + 1] * s, z = A[a + 2] * v + B[a + 2] * s, c = A[a + 3] * v + B[a + 3] * s; const l = 1 / Math.sqrt(x * x + y * y + z * z + c * c); o[a] = x * l; o[a + 1] = y * l; o[a + 2] = z * l; o[a + 3] = c * l; };

// ---------------- one person ----------------
class Extra {
  constructor(ch, o) {
    this.c = ch; this.o = o; this.role = o.role; this.side = o.side ?? -1; this.x = o.x; this.z = o.z; this.y = o.y || 0; this.yaw = o.yaw; this.hx = this.x; this.hz = this.z; this.hy = this.yaw; this.mi = new Mimic(ch, { base: o.base || 'calm' }); ch.mi = this.mi; this.cur = new Float32Array(112); this.ch = [0, 1, 0]; this.from = new Float32Array(112); this.fh = [0, 1, 0]; this.tg = new Float32Array(112); this.th = [0, 1, 0]; this.p = newPose(); this.st = null; this.t = Math.random() * 9; this.s0 = 0; this.w = 1; this.tb = .3; this.q = []; this.next = 0; this.lx = this.ly = 0; this.acc = 0; this.k = Math.random(); this.n = Math.random() * 3 | 0; this.wait = 0; this.vis = true; this.go(o.idle || 'stand', 0); this.eval(this.cur, this.ch); this.gaze = V(0, 1.2, 0); this.gz = null; this.sit = o.sit;
  }
  // what: pose name | [A, B, rate] for something repeated | {clip, sp, up:1} for recorded movement ('up' keeps the legs on the chair)
  go(what, tb = .32, sec = 0) { this.from.set(this.cur); this.fh = this.ch.slice(); this.st = what; this.s0 = this.t; this.w = tb > 0 ? 0 : 1; this.tb = tb; this.end = sec ? this.t + sec : 0; }
  // a little programme: [[what, seconds, mood], …]
  play(list, wait = 0) { this.q = list.slice(); this.wait = wait; if (wait <= 0) this.step_(); }
  step_() { const s = this.q.shift(); if (!s) { this.end = 0; this.idle(); return; } this.go(s[0], s[3] ?? .26, s[1]); if (s[2]) this.mi.set(s[2], s[1] + .2, 5); }
  idle() { this.go(pick(this.o.rest || [this.o.idle]), .55, 0); this.next = this.t + R(3, 9); }
  eval(q, h) {
    const s = this.st, S = this.c.scale, t = this.t - this.s0; if (typeof s === 'string') { const P = LIB[s]; q.set(P.q); h[0] = P.h[0]; h[1] = P.h[1]; h[2] = P.h[2]; }
    else if (Array.isArray(s)) { const A = LIB[s[0]], B = LIB[s[1]], w = .5 - .5 * Math.cos(t * s[2] * 6.283), u = w * w * (3 - 2 * w); for (let b = 0; b < 28; b++) nl(q, b, A.q, B.q, u); for (let i = 0; i < 3; i++) h[i] = A.h[i] + (B.h[i] - A.h[i]) * u; }
    else { sample(CLIP[s.clip], s.t0 !== undefined ? s.t0 + t * (s.sp || 1) : t * (s.sp || 1), this.p, s.mir); q.set(this.p.q); const leg = this.c.bind[20].y; if (s.up) { const P = LIB[s.up]; for (let b = 0; b < 28; b++) if (!UPPER(b)) for (let i = 0; i < 4; i++) q[b * 4 + i] = P.q[b * 4 + i]; h[0] = P.h[0]; h[1] = P.h[1]; h[2] = P.h[2]; } else { h[0] = this.p.p[0] * leg * .3; h[1] = this.p.p[1] * leg + this.c.bind[0].y - this.c.bind[20].y; h[2] = this.p.p[2] * leg * .3; } const c = this.p.c; for (const [g, k] of [[10, 0], [17, 2]]) { q1.setFromAxisAngle(Z1, (g === 10 ? -1 : 1) * clamp(c[k], 0, 1.5)); q1.toArray(q, g * 4); q1.toArray(q, g * 4 + 4); const sd = g === 10 ? 1 : -1, z = clamp(c[k], 0, 1.3); q1.setFromEuler(E1.set(0, sd * z * .42, -sd * z * .55)).toArray(q, g * 4 + 8); } }
    if (s.hop || this.hop) h[1] += Math.abs(Math.sin(t * 6.283 * .5 * (this.hop || s.hop))) * .16;
  }
  // a few steps to another place, then she turns the way she is meant to stand
  walk(dt) { const T = this.to, dx = T.x - this.x, dz = T.z - this.z, d = Math.hypot(dx, dz), turn = a => { this.yaw += Math.atan2(Math.sin(a - this.yaw), Math.cos(a - this.yaw)) * (1 - Math.exp(-dt * 7)); }; if (d > .02) { if (!this.wk) { this.wk = 1; this.go({ clip: 'walk', sp: 1.05 }, .16); } const v = Math.min(1.1 * dt, d); this.x += dx / d * v; this.z += dz / d * v; turn(Math.atan2(dx, dz)); } else { if (this.wk) { this.wk = 0; this.step_(); } turn(T.yaw); if (Math.abs(Math.sin((T.yaw - this.yaw) / 2)) < .004) { this.yaw = T.yaw; this.to = null; } } }
  // A seated exchange borrows the existing poses, leaving the underlying
  // queue running so cheers, substitutions and timeouts can take over.
  relay() {
    const {start,mate,reply,urgent}=this.signal;
    const t=this.t-start;
    if (t<0 || t>1.08) return;
    const w=ss(0,.21,t)*(1-ss(.70,1.08,t));
    const turn=ss(0,.15,t)*(1-ss(reply?.24:.34,.56,t));
    const pose=LIB[reply ? (urgent?'sitFist':'sitLean') : 'sitCall'];
    const left=mate.z>this.z;
    for (let b=1;b<=17;b++) {
      const rest=b>=6 && (b<13)===left;
      nl(this.cur,b,this.cur,rest ? LIB.sit.q : pose.q,w);
    }
    const nod=reply ? .18*ss(.20,.34,t)*(1-ss(.34,.53,t)) : 0;
    // Mix directions at equal range so a distant ball cannot outweigh
    // the neighbour sitting just a seat away.
    const origin=t1.set(this.x,1.23,this.z);
    this.gaze.sub(origin).setLength(.78).add(origin);
    this.gaze.lerp(t1.set(mate.x+.20,1.23,mate.z),turn);
    return {nod,face:reply?'focus':urgent?'hurry':'open'};
  }
  update(dt, full) {
    if (this.signal && (this.t>this.signal.start+1.08 || this.away || this.signal.mate.away)) this.signal=null;
    const c = this.c; if (this.to) this.walk(dt); this.t += dt; if (this.wait > 0) { if ((this.wait -= dt) <= 0) this.step_(); } else if (this.end && this.t > this.end) this.step_(); this.w = Math.min(1, this.w + (this.tb > 0 ? dt / this.tb : 1)); this.acc += dt; if (!full) return; const d = this.acc; this.acc = 0;
    this.eval(this.tg, this.th); const w = ss(0, 1, this.w), S = c.scale; if (w < 1) { for (let b = 0; b < 28; b++) nl(this.cur, b, this.from, this.tg, w); for (let i = 0; i < 3; i++) this.ch[i] = this.fh[i] + (this.th[i] - this.fh[i]) * w; } else { this.cur.set(this.tg); for (let i = 0; i < 3; i++) this.ch[i] = this.th[i]; }
    const signal=this.signal && this.relay();
    for (let b = 0; b < 28; b++) c.q[b].fromArray(this.cur, b * 4);
    if (this.role==='sub') {
      // Keep the feet planted. During a timeout let the opening applause
      // finish before the reserves shift weight and listen from their chairs.
      const listening=this.rest0 && this.t-this.breakStart>2.95;
      const idle=this.sit && (listening || !this.end) && !this.away && !this.to && !signal && !(this.wait>0);
      this.restWeight=clamp((this.restWeight||0)+d*(idle?3:-8),0,1);
      const beat=this.restWeight && restBeat(this.o.key,this.t*.78,this.k);
      if (beat) {
        const {side,kind,u}=beat;
        const amp=this.restWeight*beat.amount;
        const first=amp*ss(0,.28,u)*(1-ss(.43,.79,u));
        const last=amp*ss(.25,.55,u)*(1-ss(.64,1,u));
        if (kind==='roll' || kind==='loose' || kind==='fingers') {
          c.q[side>0?6:13].premultiply(q1.setFromEuler(E1.set(0,.065*side*last,.11*side*first)));
          c.q[side>0?9:16].multiply(q1.setFromEuler(E1.set(.16*(first-last),0,0)));
        } else if (kind==='neck' || kind==='look') {
          c.q[4].multiply(q1.setFromEuler(E1.set(.085*last,side*.19*first,side*.12*last)));
        } else {
          c.q[1].multiply(q1.setFromEuler(E1.set((kind==='exhale'?-.06:.08)*first,0,side*.07*last)));
          c.q[2].multiply(q1.setFromEuler(E1.set(.046*last,-side*.08*first,0)));
        }
      }
    }
    if (signal?.nod) c.q[4].multiply(q1.setFromEuler(E1.set(signal.nod,0,0)));
    const br = Math.sin(this.t * 1.9 + this.k * 9), sw = Math.sin(this.t * .61 + this.k * 20); c.q[2].multiply(q1.setFromEuler(E1.set(br * .012, sw * .02, sw * .010))); c.q[1].multiply(q1.setFromEuler(E1.set(sw * .008, 0, -sw * .010)));
    // somebody who stands up steps forward from the chair
    const up = this.sit ? clamp((this.ch[1] - .60) / .28, 0, 1) : 0, px = this.x + Math.sin(this.yaw) * up * .34, pz = this.z + Math.cos(this.yaw) * up * .34; c.root.set(px, this.y, pz); c.rootQ.setFromAxisAngle(t1.set(0, 1, 0), this.yaw); c.hip.set(this.ch[0] * S, this.sit ? this.ch[1] * S + (1 - S) * .585 * (1 - up) : this.ch[1] * S, this.ch[2] * S);
    // head and eyes go where the action is
    const g = this.gz || this.gaze, hx = g.x - px, hy = g.y - (this.y + this.ch[1] * S + .62), hz = g.z - pz; let a = Math.atan2(hx, hz) - this.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); const e = Math.atan2(hy, Math.hypot(hx, hz)), lim = this.o.lim ?? 1.15, k = 1 - Math.exp(-d * (signal ? 9 : 5.5)), free = this.st && this.st.clip ? .45 : 1; this.lx += (clamp(a, -lim, lim) * free - this.lx) * k; this.ly += (clamp(e, -.5, .6) * free - this.ly) * k; c.q[3].multiply(q1.setFromEuler(E1.set(-this.ly * .10, this.lx * .18, 0))); c.q[4].multiply(q1.setFromEuler(E1.set(-this.ly * .30, this.lx * .30, 0, 'YXZ'))); c.q[5].multiply(q1.setFromEuler(E1.set(-this.ly * .42, this.lx * .42, 0, 'YXZ'))); this.mi.look = [clamp((a - this.lx * .9) * 1.4, -1, 1), clamp((e - this.ly * .8) * 1.4, -.8, .8)];
    c.fk(); c.sway(Math.min(d, .05)); c.upload(); this.mi.update(d, signal ? 1 : this.near, signal?.face); if (this.item) this.hold(d);
  }
  // things in their hands: placed between the hands, or in one of them
  hold(dt) { const c = this.c, I = this.item;
    if(I.fit)return I.fit(c,this.st,this.w,this.t,dt);
    const a = t1.copy(c.wp[9]).lerp(c.wp[10], .75), b = t2.copy(c.wp[16]).lerp(c.wp[17], .75); if (I.two) I.m.position.copy(a).lerp(b, .5); else I.m.position.copy(I.left ? a : b); const q = c.wq[I.b ?? (I.left ? 9 : 16)]; I.m.quaternion.copy(q); if (I.rel) I.m.quaternion.multiply(I.rel); if (I.off) I.m.position.add(V(...I.off).applyQuaternion(I.m.quaternion)); }
}

// ---------------- who they are ----------------
const man = { eye: -.17, eyeH: -.10, jaw: .085, w: .03, chin: .010, nose: .004, mw: .22, ear: .25 }, lad = { eye: -.08, eyeH: -.06, jaw: .05, w: .02, chin: .006, mw: .12 }, shoes = ['#f4f4f4', '#5a6478', '#ffffff'], DK = '#2a2d38';
const kit = (a, b, c, pants, pat, s = shoes) => ({ k: [a, b, c, DK, pants, pants, DK, DK], s, pat });
const TRACK = byTeam({ gale: ['#22336f', '#ff4a30', '#ffffff', '#22336f'], iron: ['#ffc21a', '#2b2d34', '#2b2d34', '#2b2d34'], bolt: ['#6d3bea', '#d9ff3a', '#d9ff3a', '#2e1570'], tide:['#074e59','#8dffce','#fff','#073343'], beat:['#be3022','#fff0be','#471e34','#471e34'],
  pine:['#215133','#f4d07c','#fff','#0c2630'], flare:['#2045b8','#f9a2df','#fff','#101c4b'], crown: ['#a3132c', '#ffd36b', '#ffd36b', '#33070f'] });
// [hair style, skin, hair, eyes, shape, height, extras]
const FACE = {
  boss: ['slick', '#eec09a', ['#3b2a26', '#5a4038', '#a07c68', '#2b2f3a'], ['#1f1712', '#5c412c', '#c09468'], { eyeH: -.09, jaw: .016, tilt: .045, chin: .003 }, 1.71, { brow: .12, line: .02 }], lady: ['tuck', '#f8dcc8', ['#2e2430', '#43343f', '#7c6674', '#ffffff'], ['#241a18', '#6a4c3c', '#cca088'], { eyeH: -.10, jaw: .015, tilt: .05, chin: .003 }, 1.68, { brow: .08 }],
  aide: ['neat', '#fbdcc8', ['#5a3c2e', '#74503c', '#a87c60', '#c86a50'], ['#2c1a12', '#7e5230', '#e8b880'], { eyeH: -.04, tilt: .02 }, 1.66, {}], s1: ['crop', '#f6d0b0', ['#3a2822', '#6a4230', '#a87458', '#fff'], ['#2a1a10', '#8a5a2c', '#f0c080'], { eye: .05, jaw: .01 }, 1.72, { root: [.5, 1], brow: .10 }], s2: ['shortpony', '#fde2d2', ['#8a4a34', '#a8644a', '#dca080', '#ffffff'], ['#3a2010', '#9a6430', '#ffd28a'], { eye: .06, eyeH: .01 }, 1.67, {}], s3: ['setter', '#fbdcc8', ['#2a2630', '#3a3542', '#6e687c', '#ff5a3c'], ['#1c2030', '#4c5c80', '#b0c4ec'], { eyeH: -.03, tilt: .03 }, 1.75, {}],
  t1: ['inkbob', '#fce0d2', ['#6a3a2a', '#8a523c', '#c08a68', '#fff'], ['#2e180c', '#8a5428', '#f0b870'], { eye: .05 }, 1.70, {}], t2: ['slick', '#f2caa4', ['#2a2628', '#3c3638', '#746a6c', '#fff'], ['#20180e', '#6a4c2c', '#d0a468'], { eyeH: -.06, tilt: .05, jaw: .02 }, 1.78, { brow: .12 }], t3: ['shortpony', '#fbdac6', ['#3c3a58', '#54527a', '#8c8ab8', '#ffffff'], ['#1c1c3c', '#5450a0', '#b8b4f4'], { eye: .04, tilt: .04 }, 1.69, {}],
  ref2: ['tuck', '#f6d4bc', ['#4a3226', '#624536', '#987460', '#22305c'], ['#241812', '#6a4a34', '#cc9c70'], { eye:.065, eyeH:-.006, tilt:.057, jaw:.038 }, 1.66, { brow:.085,iris:1.018 }], line1: ['neat', '#fbe0d0', ['#2c2a34', '#3e3b48', '#747084', '#22305c'], ['#1c2028', '#4c5c74', '#a8bcd4'], { eye:.078, eyeH:.015, tilt:-.027 }, 1.64, { iris:1.025 }], line2: ['ref', '#eec6a4', ['#4a3428', '#634838', '#987660', '#3a3a44'], ['#1c1814', '#4a3a2c', '#a88c6c'], { ...lad,eye:.024,eyeH:-.04,tilt:.065 }, 1.75, { brow: .2, line: .02, lashA: .27, build: .5 }],
  desk1: ['inkbob', '#fbdcca', ['#33282c', '#46383c', '#826e74', '#fff'], ['#241a18', '#6a4c3c', '#cca088'], { eyeH: -.04 }, 1.62, {}], desk2: ['ref', '#e9c09c', ['#b0adb2', '#c8c5ca', '#eceaee', '#6a6472'], ['#1c1814', '#4a3a2c', '#a88c6c'], { ...man, eyeH: -.16 }, 1.70, { brow: .2, browc: '#a5a0a8', line: -.12, lashA: 0, build: .5 }],
  tv: ['slick', '#e8b98e', ['#26222a', '#3a343e', '#6a6470', '#fff'], ['#1c1410', '#5a4028', '#b8905c'], lad, 1.76, { brow: .22, line: -.08, lashA: .1, build: .7 }], ph1: ['crop', '#f0c8a4', ['#4a382c', '#62503e', '#94806a', '#fff'], ['#241a12', '#5e4630', '#c09a70'], lad, 1.74, { root: [2, 3], brow: .2, line: -.06, lashA: .15, build: .6 }], ph2: ['tuck', '#fbdcc8', ['#7a4a34', '#946048', '#cc9878', '#fff'], ['#2c1c10', '#7a5230', '#e0b078'], { eye: .03 }, 1.63, {}],
  ball1: ['shortpony', '#f9d8be', ['#2a262e', '#38343e', '#706c80', '#ffffff'], ['#1c2028', '#4c5c74', '#a8bcd4'], { eye: .03 }, 1.65, {}], ball2: ['crop', '#f0c4a0', ['#2c2422', '#40342e', '#7a665a', '#fff'], ['#241a14', '#5e4630', '#c09a70'], lad, 1.72, { root: [2, 3], brow: .16, line: -.06, lashA: .2, build: .4 }],
};
const UPON = ['fold', 'hips', 'behind', 'stand', ['clapA', 'clapB', 2.4]]; // on their feet beside the chairs
const OFFICIAL = kitOf('ref'), CREW = kit('#19b0a8', '#ffffff', '#ffffff', '#2c3a58', 4), PRESS = kit('#4a5568', '#ffb84a', '#2b3240', '#3a3f4c', 5), PRESS2 = kit('#e8dcc4', '#c49a6a', '#8a6a48', '#4a4640', 5);
function cast(home, away) {
  const L = [], bench = (T, s) => { const id = T.id, k = TRACK[id], tk = kit(k[0], k[1], k[2], k[3], 4, ['#ffffff', k[1], '#f4f4f4']), a = s > 0, z = i => s * BENCH.z(i), boss = a ? 'boss' : 'lady';
    L.push({ role: 'coach', who: boss, side: a ? 0 : 1, kit: tk, wear: 'body_track', x: -6.75, z: s * 5.6, yaw: Math.PI / 2 + s * .22, idle: 'fold', rest: ['fold', 'fold', 'hips', 'behind'], base: 'focus', item: 'board', shy: 1 });
    L.push({ role: 'aide', who: a ? 'aide' : 's2', side: a ? 0 : 1, kit: tk, wear: 'body_track', x: BENCH.x, z: z(1), yaw: Math.PI / 2, sit: 1, idle: 'sitBoard', rest: ['sitBoard', 'sitBoard', 'sitKnees'], base: 'calm', item: 'board' });
    (T.off || (a ? ['s1', 's2', 's3'] : ['t1', 't2', 't3'])).forEach((w, i) => L.push({ role: 'sub', who: w, key: T.off ? w : '', side: a ? 0 : 1, kit: tk, wear: 'body_track', x: BENCH.x, z: z(3 + i), yaw: Math.PI / 2, sit: 1, idle: ['sitLean', 'sit', 'sitBack'][i], rest: ['sit', 'sitLean', 'sitKnees', 'sitBack'], base: ['focus', 'easy', 'calm'][i], n: i })); };
  bench(home, 1); bench(away, -1);
  L.push({ role: 'ref2', who: 'ref2', kit: OFFICIAL, wear: 'body_polo', x: -5.95, z: .62, yaw: Math.PI / 2, idle: 'behind', rest: ['behind', 'behind', 'stand'], base: 'focus' }, { role: 'line', who: 'line1', kit: OFFICIAL, wear: 'body_polo', x: 5.75, z: -10.35, yaw: -.52, idle: 'flag', rest: ['flag'], base: 'focus', item: 'flag', s: -1 }, { role: 'line', who: 'line2', kit: OFFICIAL, wear: 'body_polo', x: -5.75, z: 10.35, yaw: Math.PI - .52, idle: 'flag', rest: ['flag'], base: 'focus', item: 'flag', s: 1 });
  L.push({ role: 'desk', who: 'desk1', kit: OFFICIAL, wear: 'body_polo', x: TABLE.seat[0], z: TABLE.seat[1][0], yaw: Math.PI / 2, sit: 1, idle: 'sitWrite', rest: ['sitWrite', 'sit', 'sitWrite'], base: 'calm' }, { role: 'desk', who: 'desk2', kit: OFFICIAL, wear: 'body_polo', x: TABLE.seat[0], z: TABLE.seat[1][2], yaw: Math.PI / 2, sit: 1, idle: 'sit', rest: ['sitWrite', 'sit', 'sitKnees'], base: 'calm' });
  L.push({ role: 'tv', who: 'tv', kit: PRESS, wear: 'body_polo', x: TVCAM[0], z: TVCAM[1], yaw: 0, idle: 'film', rest: ['film'], base: 'focus', lim: .3 }, { role: 'photo', who: 'ph1', kit: PRESS2, wear: 'body_polo', x: 5.6, z: -15.05, yaw: -.35, idle: 'shoot', rest: ['shoot', 'shoot', 'check'], base: 'focus', item: 'camera', lim: .35 }, { role: 'photo', who: 'ph2', kit: PRESS, wear: 'body_polo', x: -6.4, z: -14.9, yaw: .40, idle: 'shoot', rest: ['shoot', 'shoot', 'check'], base: 'focus', item: 'camera', lim: .35 });
  L.push({ role: 'ball', who: 'ball1', kit: CREW, wear: 'body_track', x: 8.7, z: 11.9, yaw: -2.35, idle: 'hold', rest: ['hold'], base: 'easy', item: 'ball' }, { role: 'ball', who: 'ball2', kit: CREW, wear: 'body_track', x: 8.7, z: -11.9, yaw: -.80, idle: 'hold', rest: ['hold'], base: 'easy', item: 'ball' }); return L;
}
// how somebody looks: one of the people above, or a player in her tracksuit
const who = o => { if (o.key) return [styleOf(o.key), lookOf(o.key), PLAYERS[o.key].h]; const [style, skin, hair, eye, shape, h, ex] = FACE[o.who]; return [style, { skin, hair, eye, shape, ...ex, browW: ex.brow || 0, lineW: ex.line || 0, lashW: 0 }, h]; };
export const loadStaff = (away, off) => Promise.all([...new Set(cast({ id: 'gale', off }, { id: away }).map(e => who(e)[0] + '|' + e.wear))].map(k => loadModel(...k.split('|'))));

// Take the ruling from the floor event, before the rebound. A kill or ace
// that lands outside has come off a defender. Other dead balls have no flag.
export function flagCall(floor){
  if(!floor)return null;
  if(floor.inn)return 'flagIn';
  return ['tool','kill','ace'].includes(floor.why)?'flagTouch':'flagOut';
}

// A real handle, with the fabric stitched to the shaft along its first column.
// The free hem follows the upward stroke and falls back after the hand stops.
function lineFlag(){
  const b=new Builder();
  b.cyl(0,.128,0,.007,.486,'#f9faf2',.007,10);
  b.cyl(0,-.008,0,.012,.186,'#273451',.012,10);
  b.cyl(0,.078,0,.013,.012,'#18b8c9',.013,10);
  b.cyl(0,.374,0,.010,.012,'#263552',.010,10);
  const m=b.mesh(), cols=10, rows=5;
  const g=new THREE.PlaneGeometry(1,1,cols,rows), pos=g.attributes.position;
  pos.setUsage(THREE.DynamicDrawUsage);
  const color=new THREE.BufferAttribute(new Float32Array(pos.count*3),3);
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const trim=j===rows||i===cols;
    color.setXYZ(j*(cols+1)+i,trim?.73:1,trim?.035:.077,trim?.019:.031);
  }
  g.setAttribute('color',color);
  m.add(new THREE.Mesh(g,propMat({vc:true,side:THREE.DoubleSide})));
  const shaft=V(),edge=V(),normal=V(),tip=V(),basis=new THREE.Matrix4();
  const tilt={flag:-1.265,flagIn:-.75,flagOut:1.534,flagTouch:Math.PI/2};
  let previous,drag=0,angle=tilt.flag,from=angle,last,lastW=0,contact=0,was=0;
  function fit(c,st,w,t,dt){
    // A reset can queue the same ready pose twice. Capture the current
    // angle rather than replaying the start of the previous downswing.
    if(st!==last || w<lastW){from=angle;last=st;was=contact;}
    lastW=w;
    const u=ss(0,1,w);
    angle=from+((tilt[st]??tilt.flag)-from)*u;
    // Travel through the forward half circle, clear of the cheek and torso.
    shaft.set(-.27*ss(.72,1.27,-angle),Math.sin(angle),Math.cos(angle)).normalize().applyQuaternion(c.rootQ);
    const scale=c.scale;
    m.position.copy(c.wp[16]).lerp(c.wp[17],.77)
      .add(normal.set(0,-.021*scale,0).applyQuaternion(c.wq[16]));
    contact=was+((st==='flagTouch'?1:0)-was)*u;
    if(contact>0){
      // Place the open palm on top for a touch, leaving the grip in the fist.
      tip.copy(c.wp[9]).lerp(c.wp[10],.86)
        .add(normal.set(0,-.015*scale,0).applyQuaternion(c.wq[9])).sub(m.position);
      shaft.lerp(tip.normalize(),contact).normalize();
    }
    edge.set(-1,0,0).applyQuaternion(c.rootQ);
    normal.crossVectors(edge,shaft).normalize();
    edge.crossVectors(shaft,normal);
    m.quaternion.setFromRotationMatrix(basis.makeBasis(edge,shaft,normal));
    m.scale.setScalar(scale);
    const dy=previous===undefined?0:(m.position.y-previous)/Math.max(.001,dt);
    previous=m.position.y;
    drag+=(clamp(dy*.029,-.086,.086)-drag)*(1-Math.exp(-dt*17));
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const f=i/cols,v=j/rows,tug=f*f,phase=f*8-v*.81-t*3.8;
      const drop=.065*tug+drag*f;
      pos.setXYZ(j*(cols+1)+i,.007+.31*f-drop*drop*1.4,
        .365-v*.265-(shaft.y*drop),f*(.022*Math.sin(phase)+drag*.55)-normal.y*drop);
    }
    pos.needsUpdate=true;
    g.computeVertexNormals();
  }
  return {m,fit};
}

const things = {
  flag: lineFlag,
  board: () => { const b = new Builder(); b.rbox(0, 0, 0, .235, .325, .012, .005, '#3a6fb0'); b.box(0, -.008, .0075, .205, .275, .002, '#fffef6'); b.rbox(0, .148, .010, .09, .03, .014, .005, '#c9d4de'); for (let i = 0; i < 4; i++) b.box(-.02, .07 - i * .045, .0090, .13, .007, .001, '#9fb0c0'); return { m: b.mesh(), left: 1 }; },
  camera: () => { const b = new Builder(), D = '#2c3340'; b.rbox(0, 0, 0, .150, .105, .075, .016, D); b.rbox(0, .062, 0, .06, .035, .05, .010, D); b.cyl(0, -.004, .115, .044, .16, '#454f60', .050, 18, new THREE.Euler(Math.PI / 2, 0, 0)); b.cyl(0, -.004, .196, .043, .006, '#8fc4ea', .043, 18, new THREE.Euler(Math.PI / 2, 0, 0)); b.cyl(0, -.004, .165, .0515, .02, '#ff5a3c', .0515, 18, new THREE.Euler(Math.PI / 2, 0, 0)); return { m: b.mesh(), two: 1, b: 5 }; },
  ball: () => ({ m: spareBalls([[0, 0, 0]], BALL_R), two: 1 }),
};

// ---------------- the whole crew ----------------
export class Staff {
  constructor(scene, arena) { this.scene = scene; this.arena = arena; this.L = []; this.fl = []; for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec2 vU; uniform float uA; void main(){ vU=position.xy*2.; vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.); v.xy+=position.xy*(1.0+.8*uA); gl_Position=projectionMatrix*v; }', fragmentShader: 'precision highp float; varying vec2 vU; uniform float uA; void main(){ vec2 a=abs(vU); float s=max(0.,1.-length(vU))*.7+max(0.,1.-(pow(a.x,.5)+pow(a.y,.5)))*2.6; gl_FragColor=vec4(vec3(1.,.99,.94)*s*uA,1.); }' })); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; m.userData.keep = 1; scene.add(m); this.fl.push(m); } this.phase = 'wait'; this.t = 0; this.fr = 0; this.next = 2; this.say = []; this.snd = null; }
  // Three articulated front-row supporters for the courtside broadcast
  // camera. Reuse the models already loaded for the officials' table.
  async fanRow(){
    this.fans=new THREE.Group();
    this.fans.visible=false;
    this.scene.add(this.fans);
    this.front=[];
    for(const [i,id] of ['line1','desk1','ph1'].entries()){
      const [style,look,h]=who({who:id});
      const model=await loadModel(style,'body_polo');
      const hair=[['#261c27','#422939','#874556'],['#623720','#a45729','#ed9650'],['#24253a','#36375d','#7e87ba']][i];
      const c=new Character(model,{...look,hair:[...hair,'#fff']},kit('#fff','#fff','#fff','#22243e',5),{height:h});
      const e=new Extra(c,{x:11.15,y:.56,z:0,yaw:-Math.PI/2,idle:'stand',lim:.33});
      c.shadow.visible=false;
      c.view(295,true);
      e.near=true;
      this.fans.add(c.group);
      this.front.push(e);
    }
  }
  cheerRow(team,t,dt){
    const z=(team?-1:1)*8.1, id=team?this.arena.away.id:'gale';
    const color=was(id)==='gale'?'#f63824':was(id)==='iron'?'#ffbc13':this.arena.away.col.main;
    const edge=id==='iron'?'#29283d':'#fff';
    this.front.forEach((e,i)=>{
      if(t<=dt+.0001){
        e.z=z+(i-1)*.69;
        e.yaw=-Math.PI/2+.115*(i-1);
        const shirt=e.c.u.uK.value;
        shirt[0].set(i===0?edge:color);
        shirt[1].set(i===0?color:edge);
        shirt[2].set(i===0?color:edge);
        e.go(i===1?'fistLow':'stand',0);
        e.update(.02,true);
        const part=e.part=(i+(this.turn||0)+team)%3;
        e.play([
          [[['clapA','clapB',3.15+.19*i],['upA','upB',1.72],'call'][part],1.5,['laugh','cheer','roar'][part],.18+.04*i]
        ],[.14,.02,.25][part]);
      }
      e.y=.56+(e.part===1?.136*Math.max(0,Math.sin(t*13.4-1.8)):.01*Math.sin(t*16+i));
      e.gz=V(1.5,1.55,z-1.4+Math.sin(6*t+i));
      e.update(dt,true);
    });
  }
  async build(home, away) {
    for (const o of cast(home, away)) { const [style, look, h] = who(o), m = await loadModel(style, o.wear); const c = new Character(m, look, o.kit, { height: h }); if (!LIB.sit) build(c); const e = new Extra(c, o); this.scene.add(c.group); if (o.item) { e.item = things[o.item](); e.item.m.traverse(q => { q.matrixAutoUpdate = true; q.frustumCulled = false; }); this.scene.add(e.item.m); } if (o.sit) c.shadow.visible = false; for (let i = 0; i < 12; i++) e.update(1 / 30, true); this.L.push(e); } this.G = [new Mascot(home.id, 9.35, 5.3, -Math.PI / 2 - .12, 0), new Mascot(away.id, 9.35, -5.3, -Math.PI / 2 + .12, 1)]; for (const g of this.G) { this.scene.add(g.g); g.update(1 / 60); } await this.fanRow(); return this;
  }
  dispose() { for (const e of [...this.L,...(this.front||[])]) e.c.free(); }
  // somebody else sits down on that chair: the one who has just come off, in her tracksuit
  async seat(old, key) { const e = this.L.find(x => x.role === 'sub' && x.o.key === old); if (!e) return; const o = { ...e.o, key, who: key }, [style, look, h] = who(o), c = new Character(await loadModel(style, o.wear), look, o.kit, { height: h }), n = new Extra(c, o); n.o.rest = e.rest0 || o.rest; if (this.phase === 'talk') { n.rest0 = n.o.rest; n.breakStart = n.t; n.o.rest = UPON; n.idle(); } for (let i = 0; i < 6; i++) n.update(1 / 30, true); this.L[this.L.indexOf(e)] = n; this.scene.remove(e.c.group); e.c.free(); this.scene.add(c.group); c.shadow.visible = false; }
  hide(key, v) { const e = this.L.find(x => x.role === 'sub' && x.o.key === key); if (e) e.away = v; } // she is on the court now
  // ---- a break: the coach turns his back to the court and talks, the bench gets up ----
  talk(m) {
    this.phase = 'talk'; for (const s of [0, 1]) { const C = m.teams[s].coachAt, x = this.of('coach', s)[0]; if (!x || !C) continue; x.to = { x: C.x, z: C.z, yaw: -Math.PI / 2 }; x.rest0 = x.rest0 || x.o.rest; x.o.rest = ['board', 'board', 'point', 'call1', ['clapA', 'clapB', 2.6]]; x.gz = V(C.x - 1.4, 1.52, C.z); x.gzT = 1e9; x.bring = 1; x.play([[['clapA', 'clapB', 3.2], 1.2, 'hurry', .25], ['board', 3.0, 'focus', .3], ['point', 1.5, 'hurry', .25], ['board', 2.6, 'focus', .3], ['fist', 1.2, 'roar', .2], ['board', 3, 'focus', .3]]);
      for (const y of this.of('sub', s)) { y.rest0 = y.rest0 || y.o.rest; y.breakStart = y.t; y.o.rest = UPON; y.gz = V(C.x, 1.55, C.z); y.gzT = 1e9; y.play([[['clapA', 'clapB', R(2.6, 3.2)], R(1.6, 2.4), pick(['hurry', 'bold', 'smile']), .35], [pick(UPON), R(3, 6), 'focus', .5]], R(.1, .6)); } }
  }
  untalk() { if (this.phase !== 'talk') return; this.phase = 'wait'; for (const x of this.L) if (x.rest0) { x.o.rest = x.rest0; x.rest0 = null; x.gz = null; x.bring = 0; if (x.role === 'coach') { x.to = { x: x.o.x, z: x.o.z, yaw: x.o.yaw }; x.play([[['clapA', 'clapB', 3.0], 1.6, 'bold', .25], ['fold', 2, 'focus', .5]]); } else x.play([[['clapA', 'clapB', R(2.8, 3.4)], R(1.2, 2.2), 'cheer', .25], ['sit', 3, 'focus', .5]], R(0, .3)); } }
  // the coach opens his mouth: sound, lips and pose belong together
  shout(side, kind, at = 0, p = 1) { if (Math.random() > p) return; const x = this.of('coach', side)[0]; if (!x || !this.snd) return; const r = this.snd.coach(kind, side ? 'coachb' : 'coach', { at, v: side ? .42 : .58 }); if (r?.lip) this.say.push({ x, t: at, v: r.lip }); }
  of(role, side) { return this.L.filter(e => e.role === role && (side === undefined || e.side === side)); }
  // ---- the match, as seen from the side of the court ----
  remind(side,urgent) {
    const row=this.of('sub',side).filter(e=>!e.away && !e.to);
    if (row.length<2 || row.some(e=>e.signal && e.t<e.signal.start+1.10)) return;
    const n=(this.calls ??= [0,0]);
    const lead=n[side]++ % row.length;
    const a=row[lead], b=row[lead===row.length-1 ? lead-1 : lead+1];
    for (const [x,mate,reply] of [[a,b,false],[b,a,true]]) {
      x.gz=null;
      x.signal={start:x.t+(reply?.19:.025),mate,reply,urgent};
    }
  }
  // Give each visible reserve a different part. Rotate the first
  // responder, but keep each player's own pace across substitutions.
  bench(side,kind,big=false) {
    const row=this.of('sub',side).filter(x=>!x.away && !x.to);
    if(!row.length)return;
    const first=((this.turn||0)+side+(this.volley||0))%row.length;
    row.forEach((x,i)=>{
      const rank=(i+row.length-first)%row.length, k=rank%3;
      const pace=.86+.28*x.k;
      const wait=.035+.068*x.k+rank*(big?.142:.094);
      const play=steps=>{ x.gz=null; x.signal=null; x.play(steps,wait); };
      const clap=['sitA','sitB',3.25*pace];
      if(kind==='win'){
        // The first reserve jumps, one applauds from her chair, the
        // late responder looks up before joining in on a big point.
        const cheer={clip:['cheer2','cheer4','hop','bounce'][(i+this.turn)%4],sp:pace,mir:x.k<.5};
        if(k===0)play([[cheer,big?2.35:1.56,x.k<.5?'grin':'roar',.31],
          [['clapA','clapB',2.85*pace],1.14,'smile',.29],['sit',1.9,'easy',.52]]);
        else if(k===1)play([[clap,1.72*pace,'laugh',.21],['sitFist',.78,'proud',.26],['sitLean',1.6,'focus',.46]]);
        else if(big)play([['sitUp',.44,'oh',.21],[['upA','upB',1.7*pace],1.85,'cheer',.34],
          ['fistLow',.74,'warm',.3],['sitBack',1.75,'easy',.49]]);
        else play([['sitFist',.84,'bold',.22],['sitCall',.83,'open',.23],['sit',1.9,'smile',.4]]);
      }else if(kind==='loss'){
        play([[['sitSad','sitBack','sitLean'][k],(big?1.47:1.06)*pace,['bitter','shock','worry'][k],.31],
          [['sitKnees',clap,'sitCall'][k],1.47*pace,['think','warm','hurry'][k],.37],['sit',1.5,'focus',.45]]);
      }else if(kind==='save'){
        play([[['sitFist','sitCall','sitKnees'][k],.42*pace,['bold','open','oh'][k],.18],
          [['sitLean','sitKnees','sitBack'][k],.81,'focus',.29]]);
      }else if(kind==='watch'){
        if(k!==2)play([[k?'sitBack':'sitLean',.73*pace,k?'oh':'think',.24]]);
      }else if(kind==='hold' || k===0){
        play([[['sitLean','sitKnees','sit'][k],1.1*pace,['focus','worry','think'][k],.23+.05*k]]);
      }
    });
  }
  on(e, m) {
    const state=observe(e,m), beat=state?.beat;
    this.turn=state?.turn||0;
    this.volley=m?.cross||0;
    if (e.type==='serve' || e.type==='set') this.remind(1-e.p.team,true);
    if (e.type==='recv' && beat?.kind!=='save') this.remind(e.p.team,false);
    if (['point','newRally','timeout','serveReady'].includes(e.type))
      for (const x of this.of('sub')) x.signal=null;
    if(e.type==='floor')this.landing=e;
    if(e.type==='newRally'||e.type==='serveReady'){
      this.landing=null;
      this.lineCall=null;
    }
    for (const g of this.G) g.react(e); switch (e.type) {
      case 'timeout': this.talk(m); break;
      case 'newRally': case 'serveReady': this.untalk(); this.phase = 'wait'; for (const x of this.L) if (x.role === 'line' || x.role === 'ref2') { if (!x.q.length) x.idle(); } break;
      case 'serve':
        this.phase='rally';
        this.bench(e.p.team,'read');
        break;
      case 'attack':
        if(beat?.kind==='hold' && beat.at===m.t)for(const side of [0,1])this.bench(side,'hold');
        break;
      case 'set': { const s = e.p.team; for (const x of this.of('coach', s)) if (Math.random() < .4) x.play([[pick(['point', 'call1']), 1.2, 'roar', .22]], .1); for (const x of this.of('coach', 1 - s)) if (Math.random() < .5) { x.play([[pick(['low', 'call', 'point']), 1.3, 'hurry', .20]], .05); this.shout(1 - s, 'go', .12, .5); } break; }
      case 'recv':
        if(beat?.kind==='save'){
          this.bench(e.p.team,beat.weight>.5?'save':'hold');
          this.bench(1-e.p.team,'watch');
        }
        break;
      case 'jump':
        for(const side of [0,1]) this.bench(side,beat?.kind==='hold'?'hold':'read');
        break;
      case 'point': this.point(e, m,beat?.kind==='reversal'); break;
    }
  }
  point(e, m,flip=false) {
    this.phase='point';
    const W=e.win, big=flip || e.over || e.special || e.rally>6;
    for (const x of this.of('coach', W)) x.play(big ? [[pick(['fist', 'upA']), 1.1, 'roar', .16], [['clapA', 'clapB', 3.1], 2.6, 'laugh', .24], ['fold', 2, 'proud', .5]] : [[pick(['fist', 'fistLow', 'clapA']), .9, pick(['roar', 'cheer']), .18], [['clapA', 'clapB', 3.0], 1.9, 'smile', .24], ['hips', 2, 'bold', .5]], .12);
    for (const x of this.of('coach', 1 - W)) x.play([[pick(['head', 'hips']), 1.1, pick(['shock', 'tch', 'bitter']), .24], [pick([['clapA', 'clapB', 2.4], 'call']), 1.8, 'hurry', .32], ['fold', 2, 'think', .6]], .22);
    for (const x of this.of('aide', W)) x.play([[pick([['sitA', 'sitB', 3.2], 'sitFist']), 2.2, 'open', .22], ['sitBoard', 3, 'easy', .5]], R(.1, .3)); for (const x of this.of('aide', 1 - W)) x.play([['sitKnees', 1.6, 'worry', .3], ['sitBoard', 3, 'think', .5]], .3);
    this.bench(W,'win',big);
    this.bench(1-W,'loss',big);
    if (!e.over) { this.shout(W, 'good', W ? .9 : 1.5, .55); this.shout(1 - W, 'bad', W ? 2.2 : 2.6, .5); }
    // officials show what they saw: in, out, touched
    const floor=this.landing,sig=flagCall(floor),inn=floor?.inn;
    this.landing=null;
    this.lineCall=null;
    if(sig){
      const {x,z}=floor.pos;
      const judge=this.of('line').sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
      judge.play([[sig,2.1,'focus',sig==='flagIn'?.22:.38],['flag',2,'calm',.46]],.09);
      this.lineCall={judge,sig,x,z,start:judge.t};
    }
    for (const x of this.of('ref2')) x.play([[W === 0 ? 'sideR' : 'sideL', 1.5, 'focus', .22], [sig==='flagOut' ? 'outSig' : inn ? 'inSig' : 'behind', 1.2, 'focus', .26], ['behind', 2, 'calm', .5]], .75);
    for (const x of this.of('desk')) x.play([['sit', 1.2, big ? 'oh' : 'smile', .3], ['sitWrite', 4, 'calm', .45]], R(.1, .4)); for (const x of this.of('ball')) x.next = x.t + 5; for (const x of this.of('photo')) { x.play([['shoot', 2.6, 'focus', .1], ['check', 2.4, 'grin', .4]]); x.flash = .15; }
  }
  // cam: the lens; T: what the lens looks at; cine: a composed shot where nobody may stand in the way
  update(dt, dtR, ball, cam, T, cine, star) {
    for (let i = this.say.length - 1; i >= 0; i--) if ((this.say[i].t -= dtR) <= 0) { const q = this.say.splice(i, 1)[0]; q.x.mi.talk(q.v); }
    this.t += dt; this.fr++; const c = cam.position, kx = Math.tan(cam.fov * .008727), H = shared_.y; cam.updateMatrixWorld(); PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(PM); const tx = T ? T.x - c.x : 0, ty = T ? T.y - c.y : 0, tz = T ? T.z - c.z : 0, L2 = tx * tx + ty * ty + tz * tz + 1e-6;
    // the television camera follows the ball, and the operator walks round it
    const tv = this.L.find(e => e.role === 'tv'), rig = this.arena.props.cam; if (tv) { const want = Math.atan2(ball.x - TVCAM[0], ball.z - TVCAM[1]), el = Math.atan2(ball.y - 1.5, Math.hypot(ball.x - TVCAM[0], ball.z - TVCAM[1])); this.ta = this.ta === undefined ? want : this.ta + Math.atan2(Math.sin(want - this.ta), Math.cos(want - this.ta)) * (1 - Math.exp(-dt * 3.2)); this.te = (this.te || 0) + (clamp(el, -.25, .45) - (this.te || 0)) * (1 - Math.exp(-dt * 3)); rig.rotation.set(-this.te, this.ta, 0, 'YXZ'); tv.yaw = this.ta; tv.x = TVCAM[0] - Math.sin(this.ta) * .74; tv.z = TVCAM[1] - Math.cos(this.ta) * .74; }
    for (const f of this.fl) { const u = f.material.uniforms.uA; u.value *= Math.exp(-(dtR || .016) * 22); f.visible = u.value > .02; }
    for (const g of this.G) { if (this.few) { g.g.visible = false; continue; } const cx = g.x - c.x, cz = g.z - c.z, d = Math.hypot(cx, cz); let v = d > 1.5 + (cine ? .6 : 0); if (v && T && cine) { const u = (cx * tx + (.9 - c.y) * ty + cz * tz) / L2; if (u > .03 && u < .92 && Math.hypot(cx - tx * u, cz - tz * u) < .85) v = false; } g.g.visible = v; g.update(dt); }
    for (const e of this.L) {
      const x = e.c.root.x, z = e.c.root.z, d = Math.hypot(x - c.x, z - c.z), px = 1.75 / (2 * Math.max(d, .5) * kx) * H; SP.center.set(x, 1.0, z); SP.radius = 1.25; const seen = FR.intersectsSphere(SP); e.gaze.set(ball.x, ball.y, ball.z); if (e.role === 'photo') { let a = Math.atan2(ball.x - e.x, ball.z - e.z) - e.hy; a = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -.5, .5); e.yaw += (e.hy + a - e.yaw) * (1 - Math.exp(-dt * 2.4)); if (e.flash > 0 && (e.flash -= dt) <= 0) { const f = this.fl[e.o.who === 'ph1' ? 0 : 1]; f.position.copy(e.item.m.position); f.position.x += Math.sin(e.yaw) * .24; f.position.z += Math.cos(e.yaw) * .24; f.position.y += .05; f.material.uniforms.uA.value = 1; e.flash = Math.random() < .75 ? R(.16, .5) : 0; if (this.phase !== 'point') e.flash = 0; } }
      if (e.next && e.t > e.next && !e.q.length && !e.end) { e.next = e.t + R(4, 10); if (this.phase !== 'point') { e.go(pick(e.o.rest), .6); if (e.role === 'sub' && Math.random() < .35) { const n = this.of('sub', e.side).find(o => o !== e && Math.abs(o.z - e.z) < .9); if (n && this.phase === 'wait') { e.gz = V(n.x, 1.25, n.z); n.gz = V(e.x, 1.25, e.z); e.gzT = n.gzT = e.t + 2.4; n.gzT = n.t + 2.4; e.mi.set(pick(['open', 'smile', 'laugh']), 2.2, 2); n.mi.set(pick(['smile', 'easy', 'grin']), 2.2, 2); } } } } if (e.gz && e.t > e.gzT) e.gz = null;
      // nobody blocks the picture
      let want = 1; const cx = x - c.x, cy = 1.15 - c.y, cz = z - c.z; if (Math.hypot(cx, cz) < 1.05 + (cine ? .5 : 0)) want = 0; else if (T && cine) { const u = (cx * tx + cy * ty + cz * tz) / L2; if (u > .03 && u < .90) { const k = Math.hypot(cx - tx * u, cz - tz * u); if (k < .52) want = 0; } } const ch = e.c; if (e.away || this.few && !(e.side === 0 && /coach|aide|sub/.test(e.role) || e.role === 'ball' && e.hz > 0)) want = 0; ch.fade(want, dtR || .016); if (e.item) e.item.m.visible = seen && ch.fd > .5 && (!e.o.shy || !!e.bring); ch.group.visible = seen && ch.fd > 0; ch.shadow.visible = seen && !e.o.sit && ch.fd > .5 && px > 60;
      ch.view(px, true); if (px < (shared_.lite ? 320 : 110)) ch.line.visible = false; if (shared_.lite) ch.shadow.visible = false; e.near = px > 520 ? 1 : px > 260 ? .6 : .3; const every = (px > 300 ? 1 : px > 150 ? 2 : 3) * (shared_.lite ? 2 : 1);
      const nearBench=this.phase==='talk' && e.side===0 && (e.role==='coach' || e.role==='sub');
      // Watch the landing, then make eye contact with the referee. Keep
      // the signalling arm and flag on the match clock even in a wide shot.
      const call=this.lineCall;
      const active=call?.judge===e && e.t-call.start<2.75;
      if(active){
        e.gaze.set(call.x,0,call.z).lerp(t1.set(6.42,2.8,0),ss(.21,.55,e.t-call.start));
      }
      e.update(dt, active || seen && (nearBench || !!e.signal || (this.fr + e.n) % every === 0));
    }
  }
}
const PM = new THREE.Matrix4(), FR = new THREE.Frustum(), SP = new THREE.Sphere(); export const shared_ = { y: 800, lite: 0 };
