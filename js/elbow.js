// The last look at everybody before the picture is drawn: no forearm and no hand inside a body, neither her own nor that of the one beside her.
// The arm is turned at the shoulder, just far enough, and glides back when there is room again. Checked against the drawn surface with test/clip3.mjs.
import * as THREE from './vendor/three.module.min.js';
const V = () => new THREE.Vector3(), clamp = (v, a, b) => v < a ? a : v > b ? b : v, d1 = V(), d2 = V(), r = V(), c1 = V(), c2 = V(), n = V(), ax = V(), w = V(), q = new THREE.Quaternion(), tip = V();
const ARMS = [[7, 8, 9], [14, 15, 16]], KIN = new WeakMap();

// nearest points of two segments
function nearest(p1, q1, p2, q2) {
  d1.subVectors(q1, p1); d2.subVectors(q2, p2); r.subVectors(p1, p2); const a = d1.lengthSq() + 1e-9, e = d2.lengthSq() + 1e-9, f = d2.dot(r), c = d1.dot(r), b = d1.dot(d2), k = a * e - b * b; let s = k > 1e-9 ? clamp((b * f - c * e) / k, 0, 1) : 0, t = (b * s + f) / e;
  if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); } c1.copy(p1).addScaledVector(d1, s); c2.copy(p2).addScaledVector(d2, t); return c1.distanceTo(c2);
}
const kin = c => { let K = KIN.get(c); if (!K) { K = ARMS.map(([u]) => { const L = []; for (let i = 0; i < c.wp.length; i++) { let j = i, g = 0; while (j >= 0 && j !== u && g++ < 20) j = c.par[j] ?? -1; if (j === u) L.push(i); } return L; }); KIN.set(c, K); } return K; };
function turn(c, k, v) { // the whole arm about its shoulder, by a rotation vector in the world
  const ang = v.length(); if (ang < 1e-4) return; q.setFromAxisAngle(ax.copy(v).divideScalar(ang), ang); const O = c.wp[ARMS[k][0]]; for (const i of kin(c)[k]) { c.wq[i].premultiply(q); if (i !== ARMS[k][0]) c.wp[i].sub(O).applyQuaternion(q).add(O); }
}
const own = new Map(), mates = new Map();
// what is solid of a body: from bone to bone, how thick; the last number lifts the end (the skull sits above its bone)
const TRUNK = [[1, 3, .118, 0, 0], [0, 1, .112, 0, 0]], LEGS = [[20, 21, .072, 0, 0], [24, 25, .072, 0, 0], [21, 22, .048, 0, 0], [25, 26, .048, 0, 0]], MATE = [[0, 3, .125, 0, 0], [3, 4, .10, .03, 0], [5, 5, .108, .03, .13], [7, 8, .040, 0, 0], [14, 15, .040, 0, 0]], e1 = V(), e2 = V();
function push(c, k, o, list, s, out, up = -.6) { // adds up how far the arm has to turn to leave `list` of body `o`
  const [u, f, h] = ARMS[k], S = c.wp[u], F = c.wp[f], H = c.wp[h]; tip.subVectors(H, F).setLength(.085 * s).add(H); let deep = 0;
  for (const [a, b, R, y0, y1] of list) { e1.copy(o.wp[a]); e2.copy(o.wp[b]); e1.y += y0 * s; e2.y += y1 * s; const d = nearest(F, tip, e1, e2), need = R * s + .034 * s - d; if (need <= .001) continue; n.subVectors(c1, c2); if (d < .01) n.subVectors(S, e1); n.normalize(); w.subVectors(c1, S); const l = w.length(); if (l < .05) continue; ax.crossVectors(w, n); let m = ax.length(); if (m < l * .45) { n.y += up; n.normalize(); ax.crossVectors(w, n); m = ax.length(); if (m < l * .1) continue; } /* the arm points straight at her: lift it over */ ax.divideScalar(m); const ang = Math.min(.5, need / (l * Math.max(.45, m / l))); out.addScaledVector(ax, ang); deep = Math.max(deep, need); }
  return deep;
}
const BUSY = { serve: 1, set: 1 }, tmp = V();
export function keepArms(g, dt) {
  const m = g.m, P = m.players; if (g.repB) return;
  for (const p of P) {
    if (!p.on) continue; const a = g.an.get(p), c = a?.c, A = p.act, k = A.k; if (!c?.wp) continue; const T = a.roomArm = a.roomArm || [V(), V()];
    const joined = k === 'recv' && A.style !== 'dive' && A.style !== 'sit', touch = A.tc !== undefined ? Math.abs(m.t - A.tc) : 9, free = k === 'joy' || k === 'sad' || k === 'pose' || k === 'talk' || BUSY[k] ? 0 : k === 'hit' ? (p.air || touch < .5 ? 0 : 1) : k === 'recv' ? clamp((touch - .045) / .05, 0, 1) : k === 'blk' && p.air && A.bt !== undefined && Math.abs(m.t - A.bt) < .10 ? 0 : 1;
    const near = free && (k === 'blk' || k === 'blkReady' || k === 'ready' || k === 'recv' && !joined) ? P.filter(o => o !== p && o.on && o.team === p.team && Math.abs(o.x - p.x) < .95 && Math.abs(o.z - p.z) < .7) : [];
    let moved = false;
    for (let i = 0; i < 2; i++) { const v = T[i]; if (v.lengthSq() > 1e-7) { if (!free) v.multiplyScalar(Math.exp(-dt * 26)); else v.multiplyScalar(Math.exp(-dt * 7)); if (v.lengthSq() > 1e-7) { turn(c, i, v); moved = true; } else v.set(0, 0, 0); } }
    if (free) for (let it = 0; it < 5; it++) {
      let any = 0; const N = [tmp.set(0, 0, 0).clone(), V()]; for (let i = 0; i < 2; i++) { let d = push(c, i, c, LEGS, c.scale, N[i]); if (k !== 'recv' || !joined) d = Math.max(d, push(c, i, c, TRUNK, c.scale, N[i])); for (const o of near) d = Math.max(d, push(c, i, g.ch.get(o), MATE, c.scale, N[i], k === 'blk' || k === 'blkReady' ? 1.1 : -.8)); any = Math.max(any, d); }
      if (any < .002) break; if (joined) { const j = N[0].lengthSq() > N[1].lengthSq() ? N[0] : N[1]; N[0].copy(j); N[1].copy(j); } // both forearms stay together
      for (let i = 0; i < 2; i++) { N[i].multiplyScalar(free); if (N[i].lengthSq() < 1e-8) continue; N[i].clampLength(0, .30); turn(c, i, N[i]); T[i].add(N[i]).clampLength(0, 1.1); moved = true; }
    }
    if (moved) c.upload();
  }
}
