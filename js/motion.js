// Motion clips: real human movement baked onto a T-pose skeleton (see tools/motion.py).
// A pose is 28 local rotations + hip centre (in leg lengths) + finger curls + foot contacts.
export const BONES = 28;
const MIR = [0, 1, 2, 3, 4, 5, 13, 14, 15, 16, 17, 18, 19, 6, 7, 8, 9, 10, 11, 12, 24, 25, 26, 27, 20, 21, 22, 23];
export const LOWER = new Uint8Array(28); for (const b of [0, 20, 21, 22, 23, 24, 25, 26, 27]) LOWER[b] = 1;

export const CLIP = {}; let main = null, loading = null;
export function loadMotion(base = 'assets/') {
  return loading = loading || (async () => {
    const j = await (await fetch(base + 'motion.json')).json(), s = atob(j.data), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); main = j.bones; const nb = main.length;
    for (const k in j.clips) { const h = j.clips[k], n = h.n; let o = h.o; const q = new Int16Array(u.buffer.slice(o, o + n * nb * 6)); o += n * nb * 6; const p = new Int16Array(u.buffer.slice(o, o + n * 6)); o += n * 6; const c = u.slice(o, o + n * 4); o += n * 4; const f = u.slice(o, o + n);
      const Q = new Float32Array(n * nb * 4); for (let i = 0; i < n * nb; i++) { const x = q[i * 3] / 32767, y = q[i * 3 + 1] / 32767, z = q[i * 3 + 2] / 32767; Q[i * 4] = x; Q[i * 4 + 1] = y; Q[i * 4 + 2] = z; Q[i * 4 + 3] = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)); }
      CLIP[k] = { name: k, n, fps: h.fps, loop: !!h.loop, m: h.m, v: h.v || 0, path: h.path, dur: h.loop ? n / h.fps : (n - 1) / h.fps, Q, P: Float32Array.from(p, v => v / 8192), C: Float32Array.from(c, v => (v - 30) * Math.PI / 180), F: f }; seat(CLIP[k]); }
    return CLIP;
  })();
}

// Different recordings hold their collarbones differently: some stand with the shoulders pulled up to the ears, some let them hang. Here everybody gets
// the same easy shoulders: sloping while the arms hang, rising with them, never beyond what a shoulder can do. The arms keep pointing where they pointed.
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], qr = (q, v) => { const r = qm(qm(q, [v[0], v[1], v[2], 0]), [-q[0], -q[1], -q[2], q[3]]); return [r[0], r[1], r[2]]; }, D = Math.PI / 180;
function seat(cl) {
  const nb = main.length, Q = cl.Q; for (const [c, a, s] of [[6, 7, 1], [13, 14, -1]]) { const ic = main.indexOf(c), ia = main.indexOf(a); if (ic < 0 || ia < 0) continue;
    for (let f = 0; f < cl.n; f++) { const o = (f * nb + ic) * 4, p = (f * nb + ia) * 4, q = [Q[o], Q[o + 1], Q[o + 2], Q[o + 3]], r = [Q[p], Q[p + 1], Q[p + 2], Q[p + 3]], d = qr(q, [.9975 * s, -.0682, .0171]), w = qm(q, r), e = Math.asin(d[1]), ea = Math.asin(Math.max(-1, Math.min(1, qr(w, [.9992 * s, -.0383, -.0096])[1])));
      let h = Math.max(0, Math.min(1, (-20 * D - ea) / (30 * D))); h = h * h * (3 - 2 * h); let t = e + (Math.max(-21 * D, Math.min(-12 * D, e)) - e) * h; t = Math.max(-26 * D, Math.min(38 * D, t)); const g = t - e; if (Math.abs(g) < 1e-3) continue; const l = Math.hypot(d[0], d[2]) || 1, sn = Math.sin(g / 2), R = [-d[2] / l * sn, 0, d[0] / l * sn, Math.cos(g / 2)], n = qm(R, q), m = qm([-n[0], -n[1], -n[2], n[3]], w);
      for (let k = 0; k < 4; k++) { Q[o + k] = n[k]; Q[p + k] = m[k]; } } }
}

export const newPose = () => { const q = new Float32Array(BONES * 4); for (let b = 0; b < BONES; b++) q[b * 4 + 3] = 1; return { q, p: new Float32Array([0, 1, 0]), c: new Float32Array(4), con: 3 }; };
export function copyPose(o, a) { o.q.set(a.q); o.p.set(a.p); o.c.set(a.c); o.con = a.con; return o; }

// read a clip at time t (seconds), optionally left/right mirrored
export function sample(cl, t, o, mir) {
  const n = cl.n; let f = t * cl.fps, i, j; if (cl.loop) { f = ((f % n) + n) % n; i = Math.floor(f); j = (i + 1) % n; } else { f = f < 0 ? 0 : f > n - 1 ? n - 1 : f; i = Math.floor(f); j = Math.min(n - 1, i + 1); } const w = f - Math.floor(f), v = 1 - w, Q = cl.Q, nb = main.length, q = o.q;
  for (let k = 0; k < nb; k++) { const a = (i * nb + k) * 4, b = (j * nb + k) * 4; const d = Q[a] * Q[b] + Q[a + 1] * Q[b + 1] + Q[a + 2] * Q[b + 2] + Q[a + 3] * Q[b + 3], s = d < 0 ? -w : w; let x = Q[a] * v + Q[b] * s, y = Q[a + 1] * v + Q[b + 1] * s, z = Q[a + 2] * v + Q[b + 2] * s, c = Q[a + 3] * v + Q[b + 3] * s; const l = 1 / Math.sqrt(x * x + y * y + z * z + c * c); let bo = main[k]; if (mir) { bo = MIR[bo]; y = -y; z = -z; } bo *= 4; q[bo] = x * l; q[bo + 1] = y * l; q[bo + 2] = z * l; q[bo + 3] = c * l; }
  const P = cl.P, C = cl.C; for (let k = 0; k < 3; k++) o.p[k] = P[i * 3 + k] * v + P[j * 3 + k] * w; for (let k = 0; k < 4; k++) o.c[k] = C[i * 4 + k] * v + C[j * 4 + k] * w; let con = cl.F[w > .5 ? j : i]; if (mir) { o.p[0] = -o.p[0]; const a = o.c[0], b = o.c[1]; o.c[0] = o.c[2]; o.c[1] = o.c[3]; o.c[2] = a; o.c[3] = b; con = (con & 1) << 1 | con >> 1; } o.con = con; return o;
}
// o = a towards b by w; mask 0 = everything, 1 = upper body only, 2 = hips and legs only
export function mix(o, a, b, w, mask = 0) {
  const A = a.q, B = b.q, q = o.q; for (let k = 0; k < BONES; k++) { const i = k * 4, t = mask === 0 ? w : (mask === 2) === !!LOWER[k] ? w : 0; if (t <= 0) { if (o !== a) { q[i] = A[i]; q[i + 1] = A[i + 1]; q[i + 2] = A[i + 2]; q[i + 3] = A[i + 3]; } continue; } const d = A[i] * B[i] + A[i + 1] * B[i + 1] + A[i + 2] * B[i + 2] + A[i + 3] * B[i + 3], s = d < 0 ? -t : t, v = 1 - t; const x = A[i] * v + B[i] * s, y = A[i + 1] * v + B[i + 1] * s, z = A[i + 2] * v + B[i + 2] * s, c = A[i + 3] * v + B[i + 3] * s, l = 1 / Math.sqrt(x * x + y * y + z * z + c * c); q[i] = x * l; q[i + 1] = y * l; q[i + 2] = z * l; q[i + 3] = c * l; }
  const wl = mask === 1 ? 0 : w, wu = mask === 2 ? 0 : w; for (let k = 0; k < 3; k++) o.p[k] = a.p[k] + (b.p[k] - a.p[k]) * wl; for (let k = 0; k < 4; k++) o.c[k] = a.c[k] + (b.c[k] - a.c[k]) * wu; o.con = wl > .5 ? b.con : a.con; return o;
}

// Carries the difference between the old and the new movement and lets it die out like a damped spring,
// so a player can break off any action at any moment without a pop.
export class Inertia {
  constructor() { this.x = new Float32Array(BONES * 3); this.v = new Float32Array(BONES * 3); this.hx = new Float32Array(3); this.hv = new Float32Array(3); this.cx = new Float32Array(4); this.y = new Float32Array(BONES).fill(24); this.yh = 24; this.a = newPose(); this.b = newPose(); this.dt = 1 / 60; this.ok = false; this.now = newPose(); }
  // record what was shown, to know its speed
  shown(p, dt) { if (dt > 1e-5) { copyPose(this.a, this.b); this.dt = dt; } copyPose(this.b, p); }
  // `n` = new target now, `nv` = new target a moment ago (for its speed), half = settling time
  start(n, nv, half, mask, reset) {
    if (!this.ok || reset) { this.x.fill(0); this.v.fill(0); this.hx.fill(0); this.hv.fill(0); this.cx.fill(0); this.ok = true; return; } const A = this.a, B = this.b, y = 1.6782 / half, id = 1 / this.dt;
    for (let k = 0; k < BONES; k++) { if (mask && (mask === 2) !== !!LOWER[k]) continue; const i = k * 4, j = k * 3; rv(B.q, i, n.q, i, r0); rv(B.q, i, A.q, i, r1); rv(n.q, i, nv.q, i, r2); for (let c = 0; c < 3; c++) { this.x[j + c] = r0[c]; let s = (r1[c] - r2[c]) * id; s = s > 9 ? 9 : s < -9 ? -9 : s; this.v[j + c] = s; } this.y[k] = y; }
    if (mask !== 1) { for (let c = 0; c < 3; c++) { this.hx[c] = B.p[c] - n.p[c]; let s = ((B.p[c] - A.p[c]) - (n.p[c] - nv.p[c])) * id; this.hv[c] = s > 3 ? 3 : s < -3 ? -3 : s; } this.yh = y; } if (mask !== 2) for (let c = 0; c < 4; c++) this.cx[c] = B.c[c] - n.c[c];
  }
  apply(p, dt) {
    const q = p.q; for (let k = 0; k < BONES; k++) { const j = k * 3, i = k * 4, X = this.x, VV = this.v, y = this.y[k], e = Math.exp(-y * dt); let m = 0; for (let c = 0; c < 3; c++) { const j1 = VV[j + c] + X[j + c] * y; X[j + c] = e * (X[j + c] + j1 * dt); VV[j + c] = e * (VV[j + c] - j1 * y * dt); m += X[j + c] * X[j + c]; } if (m < 1e-8) continue; m = Math.sqrt(m); const s = Math.sin(m * .5) / m, x = X[j] * s, Y = X[j + 1] * s, z = X[j + 2] * s, w = Math.cos(m * .5), a = q[i], b = q[i + 1], c = q[i + 2], d = q[i + 3]; q[i] = w * a + x * d + Y * c - z * b; q[i + 1] = w * b - x * c + Y * d + z * a; q[i + 2] = w * c + x * b - Y * a + z * d; q[i + 3] = w * d - x * a - Y * b - z * c; }
    const y = this.yh, e = Math.exp(-y * dt); for (let c = 0; c < 3; c++) { const j1 = this.hv[c] + this.hx[c] * y; this.hx[c] = e * (this.hx[c] + j1 * dt); this.hv[c] = e * (this.hv[c] - j1 * y * dt); p.p[c] += this.hx[c]; } const f = Math.exp(-14 * dt); for (let c = 0; c < 4; c++) { this.cx[c] *= f; p.c[c] += this.cx[c]; } return p;
  }
}
const r0 = [0, 0, 0], r1 = [0, 0, 0], r2 = [0, 0, 0];
// rotation vector that turns b into a (a * b^-1)
function rv(A, i, B, j, o) { const ax = A[i], ay = A[i + 1], az = A[i + 2], aw = A[i + 3], bx = -B[j], by = -B[j + 1], bz = -B[j + 2], bw = B[j + 3]; let x = aw * bx + ax * bw + ay * bz - az * by, y = aw * by - ax * bz + ay * bw + az * bx, z = aw * bz + ax * by - ay * bx + az * bw, w = aw * bw - ax * bx - ay * by - az * bz; if (w < 0) { x = -x; y = -y; z = -z; w = -w; } const l = Math.hypot(x, y, z); if (l < 1e-7) { o[0] = o[1] = o[2] = 0; return; } const k = 2 * Math.atan2(l, w) / l; o[0] = x * k; o[1] = y * k; o[2] = z * k; }
