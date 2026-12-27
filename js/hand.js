// Her hands, made from the bones outward: a slim palm, four fingers with three joints each, a thumb that turns at its root so that it can lie across closed fingers,
// nails, and the fine lines inside the palm. Every joint keeps its own length however far it is bent, so a folded finger is exactly as long as a straight one.
// All of this is the left hand as it lies in the resting figure: palm down, fingers along +x, thumb toward +z. The right one is its mirror image.
const D = Math.PI / 180, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const norm = v => { const l = hyp(...v) || 1; return v.map(q => q / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
// index, middle, ring, little finger. k: the knuckle; a: which way it points; L: first joint, second joint, tip, counted from the knuckle; r: how thick it is at these four places
export const FI = [
  { k: [.6245, 1.3842, .0260], a: 4.4 * D, L: [.0516, .0830, .1102], r: [.00845, .00755, .00670, .00595] },
  { k: [.6268, 1.3852, .0084], a: 1.3 * D, L: [.0544, .0874, .1162], r: [.00865, .00775, .00690, .00620] },
  { k: [.6235, 1.3843, -.0092], a: -2.0 * D, L: [.0514, .0824, .1100], r: [.00830, .00740, .00645, .00580] },
  { k: [.6162, 1.3822, -.0255], a: -5.2 * D, L: [.0458, .0708, .0950], r: [.00725, .00655, .00570, .00505] }];
// the thumb: its root, the way it points, which way the nail looks, joints and tip
const TD = norm([.705, -.090, .700]), TR = 48 * D, TU = norm(sub([0, 1, 0], TD.map(q => q * TD[1]))), TO = norm([-TD[2], 0, TD[0]]), TN = norm(add(TU.map(q => q * Math.cos(TR)), TO, Math.sin(TR))), TB = cross(TD, TN);
export const TH = { c: [.5590, 1.3738, .0142], d: TD, n: TN, b: TB, L: [.0466, .0740, .0980], mcpMax: 72 * D, ipMin: -24 * D };
// smooth curve through given points that never overshoots
const curve = (X, Y) => { const n = X.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (Y[i + 1] - Y[i]) / (X[i + 1] - X[i]); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]); return x => { if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1]; let i = 0; while (x > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (x - X[i]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * Y[i + 1] + (t3 - t2) * h * m[i + 1]; }; };

// ---------- shapes: half width, how far up (nail side) and how far down (pad side) at a place along the finger ----------
const CAP = .0068, SH = FI.map(({ L: [p, q, t], r: [a, b, c, e] }) => { const X = [0, .30 * p, .68 * p, p, p + .48 * (q - p), q, q + .46 * (t - q), t - CAP], W = [a * 1.03, a * .99, mix(a, b, .6) * .975, b * 1.015, mix(b, c, .5) * .97, c, c * 1.035, e], u = [.98, .95, .93, .99, .91, .94, .86, .76], d = [1.04, 1.07, 1.04, .95, 1.05, .96, 1.07, 1.0]; return { w: curve(X, W), u: curve(X, W.map((v, i) => v * u[i])), d: curve(X, W.map((v, i) => v * d[i])), r0: a, t, cap: CAP }; });
{ const X = [0, .012, .024, .036, .0466, .058, .0675, .0740, .0835, .0900]; SH.push({ w: curve(X, [.0118, .0138, .0132, .0112, .0096, .0083, .0080, .0081, .0080, .0070]), u: curve(X, [.0106, .0108, .0101, .0092, .0088, .0077, .0073, .0076, .0066, .0056]), d: curve(X, [.0120, .0146, .0143, .0117, .0093, .0086, .0083, .0078, .0084, .0072]), r0: .0110, t: TH.L[2], cap: .0080 }); }
const FR = [...FI.map(({ k, a }) => ({ o: k, x: [Math.cos(a), 0, Math.sin(a)], y: [0, 1, 0], z: [-Math.sin(a), 0, Math.cos(a)] })), { o: TH.c, x: TD, y: TN, z: TB }];
const inF = (f, p) => { const q = sub(p, f.o); return [dot(q, f.x), dot(q, f.y), dot(q, f.z)]; }, outF = (f, q) => add(add(add(f.o, f.x, q[0]), f.y, q[1]), f.z, q[2]);
const size = (s, u) => { const v = clamp(u, 0, s.t - s.cap), k = u < 0 ? Math.sqrt(Math.max(0, 1 - (u / s.r0) ** 2)) : u > s.t - s.cap ? Math.sqrt(Math.max(0, 1 - ((u - s.t + s.cap) / s.cap) ** 2)) : 1; return [s.w(v) * k, s.u(v) * k, s.d(v) * k]; };

// the palm: from the wrist to the webs between the fingers
const PX = [.5345, .540, .550, .562, .576, .592, .608, .622, .632], pc = Y => curve(PX, Y), PM = { b: pc([.0232, .0235, .0247, .0269, .0307, .0329, .0346, .0354, .0358]), z: pc([-.0008, -.0008, -.0005, .0002, .0008, .0008, .0005, .0002, .0002]), y: pc([1.3830, 1.3830, 1.3830, 1.3832, 1.3836, 1.3840, 1.3843, 1.3843, 1.3842]), u: pc([.0163, .0165, .0155, .0145, .0136, .0128, .0121, .0114, .0107]), d: pc([.0163, .0165, .0159, .0163, .0162, .0150, .0136, .0126, .0119]), n: pc([2, 2, 2, 2.06, 2.14, 2.20, 2.25, 2.24, 2.18]) };
const LIP = .625, EDGE = .6375, XE = curve([-.037, -.0255, -.0175, -.0092, 0, .0084, .017, .0260, .0370], [.6195, .6285, .6318, .6360, .6385, .6402, .6394, .6372, .6300]), shift = (x, z) => (XE(z) - EDGE) * ss(.576, .625, x), bump = (a, b, c, x) => ss(a, b, x) * (1 - ss(b, c, x));
const under = (x, z) => .0024 * bump(.556, .582, .618, x) * Math.exp(-(((z + .0185) / .0100) ** 2)) - .0021 * bump(.570, .600, .626, x) * Math.exp(-(((z - .001) / .0085) ** 2)) + .0008 * bump(.605, .624, .642, x), arch = (x, z) => -2.0 * z * z * ss(.566, .612, x);
// how far a place is from the surface of each part (negative inside); near the surface this is a true distance
const slope = (f, p) => { const e = 2e-4, g = [0, 1, 2].map(i => { const a = p.slice(), b = p.slice(); a[i] += e; b[i] -= e; return (f(a) - f(b)) / (2 * e); }); return g; }, dist = (f, p) => { const g = slope(f, p); return (f(p) - 1) / (hyp(...g) || 1); };
const rTube = i => p => { const s = SH[i], [x, y, z] = inF(FR[i], p), u = clamp(x, 0, s.t - s.cap), [w, a, b] = size(s, u), e = x < 0 ? x / s.r0 : x > u ? (x - u) / s.cap : 0; return hyp(y / (y > 0 ? a : b), z / w, e); };
const rPalm = p => { const x = p[0] - shift(p[0], p[2]), X = Math.min(x, LIP), z = p[2] - PM.z(X), y = p[1] - PM.y(X) - arch(X, p[2]), h = y > 0 ? PM.u(X) : PM.d(X) + under(X, p[2]), n = PM.n(X), e = x > LIP ? (x - LIP) / (EDGE - LIP) : 0; return (Math.abs(z / PM.b(X)) ** n + hyp(y / h, e) ** n) ** (1 / n); };
// the skin between thumb and palm: a thin sheet with a hollow edge; every strip of it follows the thumb a little more than the one before
const WS = Array.from({length:13}, (_,i)=>i/12), WA = [14 * D, 45 * D], WR = curve([0, .25, .5, .75, 1], [.0680, .0625, .0570, .0545, .0550]), WY = s => mix(1.3821, 1.3705, s), WW = .0125, WH = .0076, rWeb = p => { const x = p[0] - TH.c[0], z = p[2] - TH.c[2], s = (Math.atan2(z, x) - WA[0]) / (WA[1] - WA[0]), k = clamp(s, 0, 1), o = Math.max(0, -s, s - 1) * 3, e = Math.max(0, hyp(x, z) - WR(k) + WW) / WW; return hyp((p[1] - WY(k)) / WH, e, o); };
const PART = [rTube(0), rTube(1), rTube(2), rTube(3), rTube(4), rWeb, rPalm], NEXT = [[[6, .0062], [5, .005]], [[6, .0062]], [[6, .0062]], [[6, .0062]], [[6, .010], [5, .010]], [[6, .010], [4, .010], [0, .005]], [[0, .0062], [1, .0062], [2, .0062], [3, .0062], [4, .010], [5, .010]]];

// ---------- the mesh of one hand ----------
let built = null;
function build(ring) {
  if (built) return built; const P = [], N = [], T = [], U = [], X = [], I = [], S = [], nail = 12;
  let wrist = 0; // rows of points around something; rows[i][j]; every row closed. lod: which rows a hand far away keeps
  const tube = (rows, id, code, uv, lod, part = 0, close = true) => { const b = P.length, n = rows[0].length; rows.forEach((r, i) => r.forEach((p, j) => { P.push(p); T.push(id); U.push(uv(i, j)); X.push(part); S.push(code); })); const add_ = (L, R, st) => { for (let a = 0; a < R.length - 1; a++) for (let j = 0; j < (close ? n : n - 1); j += st) { const k = close ? (j + st) % n : Math.min(n - 1, j + st), p = b + R[a] * n + j, q = b + R[a] * n + k, r = b + R[a + 1] * n + j, s = b + R[a + 1] * n + k; L.push(p, r, q, q, r, s); } }; add_(I, rows.map((_, i) => i), 1); if (lod) add_(LO, lod, 2); return b; };
  const LO = [], SEG = 12;
  for (let i = 0; i < 5; i++) { const s = SH[i], L = i < 4 ? FI[i].L : TH.L, r0 = s.r0, e = s.t - s.cap, coarse = i < 4 ? [-.96 * r0, -.70 * r0, -.25 * r0, .20 * L[0], .45 * L[0], .70 * L[0], L[0] - .0068, L[0] - .0036, L[0] - .0008, L[0] + .0020, L[0] + .0050, mix(L[0], L[1], .58), L[1] - .0050, L[1] - .0022, L[1] + .0006, L[1] + .0034, mix(L[1], e, .55), e, e + s.cap * .45, e + s.cap * .76, e + s.cap * .94, s.t] : [-.98 * r0, -.72 * r0, -.25 * r0, .008, .016, .025, .034, .0405, .0440, .0475, .0510, .0560, .0625, .0684, .0716, .0746, .0779, .0835, e, e + s.cap * .45, e + s.cap * .76, e + s.cap * .94, s.t], n = i < 4 ? SEG : 14;
    // Extra arcs only across the hinge and thumb pad. Keep the original
    // sample positions for the far index buffer and fingertip contacts.
    const u = [], knots = [];
    const refine = i < 4 ? [2,3,5,6,7,8,9,10,12,13,14,15] : [0,1,2,3,4,5,6,7,8,9,10,13,14,15];
    coarse.forEach((x,k)=>{
      knots.push(u.length);
      u.push(x);
      if (refine.includes(k)) u.push((x + coarse[k+1])*.5);
    });
    const rows = u.map(x => { const [w, a, b] = size(s, x), dy = x > e ? -.0010 * ((x - e) / s.cap) ** 2 : 0; return Array.from({ length: n }, (_, j) => { const f = j / n * 2 * Math.PI, c = Math.cos(f), q = Math.sin(f); return outF(FR[i], [x, (q > 0 ? a : b) * q + dy, w * c]); }); }); tube(rows, i + 1, i, k => [clamp(u[k], 0, .159) / .16, (i + 2.5) / 16], (i < 4 ? [2, 5, 7, 10, 12, 15, 17, 19, 21] : [2, 4, 7, 10, 13, 16, 18, 20, 22]).map(k=>knots[k])); }
  { const n = 28, rows = []; const at = (x, k, e) => Array.from({ length: n }, (_, j) => { const f = j / n * 2 * Math.PI, c = Math.cos(f), q = Math.sin(f), X0 = Math.min(x, LIP), ne = PM.n(X0), m = (Math.abs(c) ** ne + Math.abs(q) ** ne) ** (-1 / ne); let z = PM.z(X0) + PM.b(X0) * c * m * mix(1, .965, e), h = q > 0 ? PM.u(X0) : PM.d(X0) + under(X0, z), y = PM.y(X0) + arch(X0, z) + h * q * m * k; if (ring && x < .5565) { const r = ring(f)[0], w = 1 - ss(.541, .5565, x), k_ = x < .5395 ? .975 : 1; z = mix(z, -.0008 + r * k_ * c, w); y = mix(y, 1.3830 + r * k_ * q, w); } return [x + e * (EDGE - LIP) + shift(x, z), y, z]; });
    for (const x of [.5345, .540, .5465, .554, .558, .562, .566, .571, .576, .581, .586, .592, .597, .602, .6065, .611, .615, .619, .622, LIP]) rows.push(at(x, 1, 0)); for (const a of [11, 22, 32, 42, 51, 60, 68, 76, 83, 90]) rows.push(at(LIP, Math.cos(a * D), Math.sin(a * D)));
    // Palm u is the fraction from the midline to the ulnar edge.
    // This lets the outer side move as one curve.
    wrist = tube(rows, 0, 6, (i, j) => [clamp(rows[i][j][2] / rows[i][n/2][2], 0, 1), 1.5 / 16], [0, 1, 3, 7, 11, 15, 19, 23, 29]); }
  { const at = (k, e, y) => { const f = mix(WA[0], WA[1], k), r = WR(k) + e; return [TH.c[0] + Math.cos(f) * r, WY(k) + y, TH.c[2] + Math.sin(f) * r]; }; tube(WS.map(k => [[-.028, WH * .9], [-.018, WH], ...[72, 45, 20, -20, -45, -72].map(a => [WW * (Math.cos(a * D) - 1), WH * Math.sin(a * D)]), [-.018, -WH], [-.028, -WH * .9]].map(([e, y]) => at(k, e, y))), 6, 5, k => [WS[k], 7.5 / 16], [0, 4, 6, 8, 12]); }
  // where parts meet they flow into each other: the skin rises a little and turns the same way on both sides
  const nf = I.length, G = P.map(() => [0, 0, 0]); const face = () => { for (const g of G) g[0] = g[1] = g[2] = 0; for (let t = 0; t < nf; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]], n = cross(sub(P[b], P[a]), sub(P[c], P[a])); for (const i of [a, b, c]) { G[i][0] += n[0]; G[i][1] += n[1]; G[i][2] += n[2]; } } }; face(); const S0 = P.map((p, i) => hyp(...G[i]) > 1e-12 ? norm(G[i]) : norm(slope(PART[S[i]], p)));
  const near = P.map((p, i) => NEXT[S[i]].map(([j, k]) => [j, k, dist(PART[j], p)]).filter(q => q[2] < q[1])); P.forEach((p, i) => { let up = 0; for (const [, k, d] of near[i]) up = Math.max(up, d > 0 ? (k - d) ** 2 / (4 * k) : k / 4 * Math.exp(3 * d / k)); if (up > 0) P[i] = add(p, S0[i], up); }); face();
  P.forEach((p, i) => { let n = hyp(...G[i]) > 1e-12 ? norm(G[i]) : S0[i]; for (const [j, k] of near[i]) { const d = dist(PART[j], p); if (d > k) continue; const w = d > 0 ? .5 - .5 * d / k : .5 * Math.max(0, 1 + d / (k * .8)), o = norm(slope(PART[j], p)); n = norm([0, 1, 2].map(a => n[a] * (1 - w) + o[a] * w)); } N.push(n); });
  if (ring) for (const [k, w] of [[0, 1], [1, 1], [2, .62], [3, .25]]) for (let j = 0; j < 28; j++) { const i = wrist + k * 28 + j, o = ring(j / 28 * 2 * Math.PI)[1]; N[i] = norm([0, 1, 2].map(a => mix(N[i][a], o[a], w))); } // the light runs on from the forearm without a step
  // nails: thin shells on the back of the last joint, a little longer than the finger
  for (let i = 0; i < 5; i++) { const s = SH[i], th = i > 3, r = th ? .0081 : FI[i].r[2], u0 = s.t - (th ? .0150 : .0118) * (i === 3 ? .88 : 1), u1 = s.t + (th ? .0006 : .00075), A = [0, .10, .32, .58, .82, .94, 1], B = [1, .80, .42, 0, -.42, -.80, -1], hw = s.w(u0) * (th ? .78 : .74), y0 = s.u(u0), pt = (a, b) => { const x = mix(u0, u1, a), g = a < .10 ? mix(.72, .96, a / .10) : a > .58 ? Math.sqrt(Math.max(0, 1 - ((a - .58) / .47) ** 2 * .80)) : 1, z = hw * b * g, y = y0 + .0004 - r * .12 * a - r * .30 * a * a * a - (Math.abs(b * g) ** 2.1) * hw * .44; return outF(FR[i], [x - (1 - g) * 0 - (a < .05 ? 0 : 0) - .0009 * b * b * (a > .5 ? (a - .5) * 2 : 0), y, z]); };
    const rows = A.map(a => B.map(b => pt(a, b))), b0 = tube(rows, i + 1, i, (k, j) => [A[k], (B[j] + 1) / 2], null, nail, false); A.forEach((a, k) => B.forEach((b, j) => { const e = 1e-3, a1 = pt(Math.min(1, a + e), b), a0 = pt(Math.max(0, a - e), b), c1 = pt(a, Math.min(1, b + e)), c0 = pt(a, Math.max(-1, b - e)); let n = cross(sub(c1, c0), sub(a1, a0)); n = hyp(...n) > 1e-14 ? norm(n) : FR[i].y; if (dot(n, FR[i].y) < 0) n = n.map(q => -q); N[b0 + k * B.length + j] = n; })); }
  return built = { P, N, T, U, X, I, LO };
}

export const mesh_ = () => build(null), FILL_ = () => FILL, web_ = () => ({ WS, WA, WR, WY, WW, WH }); // for tests
// ---------- off with the old hands, on with the new ----------
const CUT = .540;
export function graft(m) {
  const { p, n, t, uv, j, w, x, j2, w2, h } = m, nv = p.length / 3, more = [], key = new Map(), sec = [], on = i => Math.abs(p[i * 3]) <= CUT || x[i * 4] !== 0;
  const cut = (a, b, keep) => { const k = Math.min(a, b) * 65536 + Math.max(a, b); if (key.has(k)) return key.get(k); const u = (CUT - Math.abs(p[a * 3])) / (Math.abs(p[b * 3]) - Math.abs(p[a * 3])), q = i => [0, 1, 2].map(c => p[i * 3 + c]), A = q(a), B = q(b), P = A.map((v, i) => v + (B[i] - v) * u), id = nv + more.length; const v = norm([0, 1, 2].map(k => mix(n[a * 4 + k], n[b * 4 + k], u))); more.push({ a, b, u, P, v }); if (P[0] > 0) sec.push([Math.atan2(P[1] - 1.3830, P[2] + .0008), hyp(P[1] - 1.3830, P[2] + .0008), v]); key.set(k, id); return id; };
  const clip = L => { const o = []; for (let i = 0; i < L.length; i += 3) { const T = [L[i], L[i + 1], L[i + 2]], k = T.map(on), c = k.filter(Boolean).length; if (c === 3) { o.push(...T); continue; } if (!c) continue; const Q = []; for (let e = 0; e < 3; e++) { const a = T[e], b = T[(e + 1) % 3]; if (k[e]) Q.push(a); if (k[e] !== k[(e + 1) % 3]) Q.push(k[e] ? cut(a, b) : cut(b, a)); } for (let e = 1; e < Q.length - 1; e++) o.push(Q[0], Q[e], Q[e + 1]); } return o; };
  const ix = clip(m.ix), lo = clip(m.lo); sec.sort((a, b) => a[0] - b[0]); const ring = f => { f = Math.atan2(Math.sin(f), Math.cos(f)); let i = sec.findIndex(q => q[0] >= f); const b = sec[i < 0 ? 0 : i], a = sec[i <= 0 ? sec.length - 1 : i - 1], A = a[0] > f ? a[0] - 2 * Math.PI : a[0], B = b[0] < f ? b[0] + 2 * Math.PI : b[0]; const t = B - A > 1e-6 ? (f - A) / (B - A) : 0; return [mix(a[1], b[1], t), norm([0, 1, 2].map(k => mix(a[2][k], b[2][k], t)))]; };
  const H = build(ring), nh = H.P.length, used = new Int32Array(nv + more.length).fill(-1); let c = 0; for (const L of [ix, lo]) for (const i of L) if (used[i] < 0) used[i] = c++; const n1 = c + nh * 2, o = { p: new Float32Array(n1 * 3), n: new Int8Array(n1 * 4), t: new Int8Array(n1 * 4), uv: new Uint16Array(n1 * 2), j: new Uint8Array(n1 * 4), w: new Uint8Array(n1 * 4), x: new Uint8Array(n1 * 4), j2: new Uint8Array(n1 * 4), w2: new Uint8Array(n1 * 4) };
  for (let i = 0; i < nv + more.length; i++) { const q = used[i]; if (q < 0) continue; const s = i < nv ? i : more[i - nv].a; for (let k = 0; k < 3; k++) o.p[q * 3 + k] = i < nv ? p[i * 3 + k] : more[i - nv].P[k]; for (let k = 0; k < 4; k++) { o.n[q * 4 + k] = n[s * 4 + k]; o.j[q * 4 + k] = j[s * 4 + k]; o.w[q * 4 + k] = w[s * 4 + k]; o.x[q * 4 + k] = x[s * 4 + k]; o.j2[q * 4 + k] = j2[s * 4 + k]; o.w2[q * 4 + k] = w2[s * 4 + k]; } if (i >= nv) { const { v } = more[i - nv]; for (let k = 0; k < 3; k++) o.n[q * 4 + k] = Math.round(v[k] * 127); const R = more[i - nv].P[0] < 0 ? 1 : 0, g = Math.round(255 * ss(.520, .598, CUT)); for (const [J, W] of [[o.j, o.w], [o.j2, o.w2]]) { J.set([R ? 16 : 9, 48 + R, 0, 0], q * 4); W.set([g, 255 - g, 0, 0], q * 4); } } if (x[s * 4]) { o.uv[q * 2] = uv[s * 2]; o.uv[q * 2 + 1] = uv[s * 2 + 1]; } }
  for (const R of [0, 1]) for (let i = 0; i < nh; i++) { const q = c + R * nh + i, P = H.P[i], N = H.N[i], sd = R ? -1 : 1, a = P[0]; o.p[q * 3] = P[0] * sd; o.p[q * 3 + 1] = P[1]; o.p[q * 3 + 2] = P[2]; o.n[q * 4] = Math.round(N[0] * 127 * sd); o.n[q * 4 + 1] = Math.round(N[1] * 127); o.n[q * 4 + 2] = Math.round(N[2] * 127); o.t[q * 4 + 3] = H.T[i] || (a > .566 ? 7 : 0); o.uv[q * 2] = Math.round(clamp(H.U[i][0], 0, 1) * 65535); o.uv[q * 2 + 1] = Math.round(clamp(H.U[i][1], 0, 1) * 65535); const k = Math.round(255 * ss(.520, .598, a)); for (const [J, W] of [[o.j, o.w], [o.j2, o.w2]]) { J[q * 4] = R ? 16 : 9; W[q * 4] = k; J[q * 4 + 1] = 48 + R; W[q * 4 + 1] = 255 - k; } o.x[q * 4] = H.X[i]; o.x[q * 4 + 1] = H.X[i] ? 0 : 200; }
  const join = (L, M) => { const r = new Uint16Array(L.length + M.length * 2); let e = 0; for (const i of L) r[e++] = used[i]; for (let i = 0; i < M.length; i++) r[e++] = c + M[i]; for (let i = 0; i < M.length; i += 3) { r[e++] = c + nh + M[i]; r[e++] = c + nh + M[i + 2]; r[e++] = c + nh + M[i + 1]; } return r; };
  const J = h.j.map(q => q.slice()); for (const [b, s] of [[9, 1], [16, -1]]) { J[b + 1] = [s * .6300, 1.3840, .0060]; J[b + 2] = [s * .6825, 1.3840, .0060]; J[b + 3] = [s * TH.c[0], TH.c[1], TH.c[2]]; } const r = { ...m, ...o, ix: join(ix, H.I), lo: join(lo, H.LO) }; r.h = { ...h, j: J, handStart: c, nv: n1, nt: r.ix.length / 3, nl: r.lo.length / 3 }; return r;
}

// ---------- how it bends ----------
const FILL = .0170, f5 = v => v.toFixed(5), v3 = a => `vec3(${a.map(f5).join(',')})`;
// uFg: fingers 0..3 [knuckle, middle joint, spread, last joint], 4 thumb [second joint, last joint, 0, 0], for the left and (from 5 on) the right hand; 10 and 11: how the root of each thumb is turned (axis times angle)
export const GLSL = /* glsl */`
uniform vec4 uFg[12]; const vec4 FJ[4]=vec4[4](${FI.map(f => `vec4(${[...f.k, f.a].map(f5).join(',')})`).join(',')}); const vec2 FL[4]=vec2[4](${FI.map(f => `vec2(${f5(f.L[0])},${f5(f.L[1])})`).join(',')});
void fold_(inout vec3 p,inout vec3 n,float cx,float cy,float a){ float s=sin(a),k=cos(a),x=p.x-cx,y=p.y-cy; p.x=cx+k*x+s*y; p.y=cy-s*x+k*y; x=n.x; n.x=k*x+s*n.y; n.y=-s*x+k*n.y; }
void turn_(inout vec3 p,inout vec3 n,vec3 c,vec3 r){ float a=length(r); if(a<1e-4) return; vec3 u=r/a, q=p-c; float s=sin(a),k=cos(a); p=c+q*k+cross(u,q)*s+u*dot(u,q)*(1.-k); n=n*k+cross(u,n)*s+u*dot(u,n)*(1.-k); }
// Shared silhouette from wrist to little finger. Round the transition
// into the outgoing finger direction over the last part of the palm.
float ulnarWidth(float x,float angle){
  float u=x-.562, a=max(0.,1.-u/.052);
  float t=clamp((u-.018)/.070,0.,1.);
  float run=.035*t*t+max(u-.088,0.);
  return .0332-.0065*a*a-tan(angle)*run;
}
void fing(inout vec3 p,inout vec3 n){ int f=int(aT.w+.5)-1; if(f<0||f>6||aN.w>.5) return; float sd=p.x<0.?-1.:1.; int h=sd<0.?5:0; p.x*=sd; n.x*=sd;
  // The palm runs a little way up the proximal phalanges when open.
  // Blend between neighbouring knuckles. Withdraw this skin into the
  // palm when one curls, e.g. between the middle and ring fingers in V.
  if(f==6){
    float i=clamp((.026-p.z)/.0174,0.,3.);
    int j=min(2,int(i));
    float a=uFg[h+j].x,b=uFg[h+j+1].x;
    float t=i-float(j), flex=mix(a,b,t);
    float reach=(1.-smoothstep(.18,.71,abs(flex)+abs(a-b)*t*(1.-t)));
    // Let the web span more of the fingers when extended. Keep
    // the crease close to the knuckle as the palm cups the ball.
    float pad=reach*smoothstep(.563,.613,p.x);
    float edge=smoothstep(.589,.626,p.x);
    float spread=mix(FJ[j].w+uFg[h+j].z,FJ[j+1].w+uFg[h+j+1].z,t);
    // Keep the expanded web between the fingers. The outside of
    // the index finger continues the arc of the palm.
    float fan=smoothstep(.015,.38,abs(spread))*(1.-smoothstep(.021,.035,p.z));
    float lip=pad*smoothstep(.608,.638,p.x)*(1.-smoothstep(.023,.037,abs(p.z)));
    p.x+=.021*lip;
    p.y-=.029*flex*lip;
    // A closed hand bunches the palm just behind the folded knuckles.
    // Let the thumb pad meet the heel without changing the pass grip.
    float fist=smoothstep(.35,.95,uFg[h+4].z);
    if(fist>0.){
      float padSide=smoothstep(.0,.009,1.384-p.y);
      float palmBand=smoothstep(.596,.611,p.x)*(1.-smoothstep(.612,.628,p.x));
      float heel=smoothstep(-.008,.016,p.z)*(1.-smoothstep(.026,.035,p.z))
                 *smoothstep(.566,.574,p.x)*(1.-smoothstep(.575,.586,p.x));
      p.y-=fist*padSide*(.010*palmBand+.013*heel);
    }
    // At full extension the radial border runs straight into the
    // index. Leave relaxed and folded fingers free to cup the ball.
    float rim=smoothstep(.020,.035,p.z);
    p.z*=1.+(.088+edge*(.181*fan-.060)-.053*rim)*pad;
    if(uv.x>.35){
      vec4 little=uFg[h+3];
      float openSide=1.-smoothstep(.50,.98,abs(little.x));
      float width=ulnarWidth(p.x,FJ[3].w+little.z);
      p.z=mix(p.z,-width*uv.x,openSide*smoothstep(.35,.84,uv.x));
    }
  }
  else if(f<4){ vec4 g=uFg[f+h], J=FJ[f]; vec2 L=FL[f]; float s=sin(J.w),c=cos(J.w); p-=J.xyz; p.xz=vec2(c*p.x+s*p.z,c*p.z-s*p.x); n.xz=vec2(c*n.x+s*n.z,c*n.z-s*n.x); float x=p.x;
    // Widen only the inside of a V. Fade the soft tissue away before
    // the first joint and before either knuckle folds.
    int nb=clamp(f+(p.z>0.?-1:1),0,3);
    vec4 other=uFg[h+nb];
    float angle=(J.w+g.z-FJ[nb].w-other.z)*float(nb-f);
    float web=smoothstep(.02,.31,angle)*(1.-smoothstep(.20,.60,max(abs(g.x),abs(other.x))));
    float base=(1.-smoothstep(.15,.78,x/L.x))*(1.-smoothstep(.20,.60,abs(g.x)));
    if(f==3 && p.z<0.){
      float a=J.w+g.z, edgeX=J.x+x*cos(a)+.0072*sin(a);
      float extent=(ulnarWidth(edgeX,a)+J.z+x*sin(a))/max(.72,cos(a));
      float radius=mix(.00748,.00653,smoothstep(0.,L.x,x));
      float w=(1.-smoothstep(.010,.042,x))*(1.-smoothstep(.50,.98,abs(g.x)));
      p.z*=mix(1.,extent/radius,w);
    }
    if(f==0 && p.z>0.) p.z*=1.+.24*base;
    p.z*=1.+.52*web*smoothstep(.0,.43,x/L.x)*(1.-smoothstep(.50,.87,x/L.x));
    float cl=smoothstep(1.30,1.85,g.y)*smoothstep(.75,1.25,g.x); if(cl>0.&&p.y<0.) p.y-=cl*(smoothstep(.12,.45,x/L.x)*smoothstep(1.02,.80,x/L.x)*${f5(FILL)}+smoothstep(L.x*1.06,L.x*1.22,x)*smoothstep(L.y*1.02,L.y*.94,x)*.0075)*smoothstep(0.,.0045,-p.y);
    fold_(p,n,L.y,-.0012,g.w*smoothstep(L.y-.0042,L.y+.0042,x)); fold_(p,n,L.x,-.0014,g.y*smoothstep(L.x-.0056,L.x+.0056,x)); fold_(p,n,0.,0.,g.x); float a=J.w+g.z; s=sin(a); c=cos(a); p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z); n.xz=vec2(c*n.x-s*n.z,s*n.x+c*n.z); p+=J.xyz; }
  else { const vec3 C=${v3(TH.c)}, X=${v3(TD)}, Y=${v3(TN)}, Z=${v3(TB)}; vec4 g=uFg[4+h]; vec3 r=uFg[10+(h>0?1:0)].xyz; if(f>4){ p=mix(p,vec3(.5860,1.3780,.0180),smoothstep(.50,.85,g.x)*.80); turn_(p,n,C,r*uv.x); }
    else { vec3 q=p-C; q=vec3(dot(q,X),dot(q,Y),dot(q,Z)); vec3 m=vec3(dot(n,X),dot(n,Y),dot(n,Z)); float x=q.x;
      // Thenar pad tapers into the thumb. It flattens in opposition.
      float fullness=smoothstep(0.,.023,x)*(1.-smoothstep(.025,.046,x))*(1.-smoothstep(.20,.60,max(abs(uFg[h].x),length(r))));
      q.yz*=1.+.26*fullness; fold_(q,m,${f5(TH.L[1])},-.0012,g.y*smoothstep(${f5(TH.L[1] - .0058)},${f5(TH.L[1] + .0058)},x)); fold_(q,m,${f5(TH.L[0])},-.0010,g.x*smoothstep(${f5(TH.L[0] - .0085)},${f5(TH.L[0] + .0085)},x)); p=C+X*q.x+Y*q.y+Z*q.z; n=X*m.x+Y*m.y+Z*m.z; turn_(p,n,C,r);
      // Join the turning thumb pad to the palm in a fist. The directional
      // light can cross this seam without a second shadow or shifting contact.
      float seam=smoothstep(.35,.95,g.z)*(1.-smoothstep(.0,.026,x));
      if(seam>0.) {
        vec3 pad=vec3(min(0.,p.x-.570)*6.,(p.y-1.383)*60.,p.z*15.);
        n=normalize(mix(n,pad/max(length(pad),.0001),.68*seam));
      }
    }
  }
  p.x*=sd; n.x*=sd; }
`;
// lines and warmth of the skin, and the nails (part 12). uv: along the finger, and which part of the hand it is; on a nail along and across it
export const TINT = /* glsl */`
vec3 hand_(vec3 c,vec3 p,vec3 n,vec2 uv,float px){ int k=int(uv.y*16.); float u=uv.x*.16, dn=smoothstep(.15,.55,-n.y); vec3 ink=c*vec3(.86,.60,.57);
  if(k>=2&&k<=5){ vec3 L=k==2?${v3(FI[0].L)}:k==3?${v3(FI[1].L)}:k==4?${v3(FI[2].L)}:${v3(FI[3].L)}; c*=mix(vec3(1.),vec3(1.,.905,.880),smoothstep(L.z-.024,L.z-.002,u)*.75+.45*exp(-pow(abs(u-L.x)/.0055,2.))*(1.-dn)); // A single hooked dash on the inside of each bend.
    float side=n.z*n.z;
    float d=min(abs(u-L.x-.0005+.0015*side),abs(u-L.y-.0003+.0011*side));
    // Short turning creases, soft pads and a little warmth at the tips.
    float pad=smoothstep(L.y,L.z-.006,u), base=1.-smoothstep(.0,.014,abs(u-.031));
    c*=1.-vec3(.0,.067,.065)*dn*(.74*pad+.62*base+.5*(1.-smoothstep(.0,.003,d)));
    // A short broken stroke on the back of a bent knuckle and a
    // second, lighter stroke on the pad side. Keep the middle clean.
    float curl=1.-smoothstep(.001,.008,abs(u-L.x));
    float tick=on(abs(u-L.x-.0012+.0016*side)-.00028,px);
    float cut=smoothstep(-.58,-.15,n.z)*(1.-smoothstep(.14,.47,n.z));
    float inside=on(d-.00036,px)*smoothstep(.55,.98,-n.y);
    c=mix(c,ink,max(inside*.75,tick*cut*smoothstep(.54,.96,n.y)*.60));
    c*=1.-vec3(.01,.08,.07)*curl*smoothstep(.32,.52,abs(n.z)); }
  else if(k==6){ c*=mix(vec3(1.),vec3(1.,.905,.880),smoothstep(${f5(TH.L[1]+.005)},${f5(TH.L[2]-.002)},u)*.75); float s=smoothstep(.2,.6,-dot(vec3(abs(p.x)<.1?0.:n.x*sign(p.x),n.yz),${v3(TN)})); c=mix(c,ink,on(abs(u-${f5(TH.L[1]+.0002)}+.0012*(1.-s))-.00032,px)*s*s*.57); }
  else if(k==1&&n.y<-.25){ float x=abs(p.x), z=p.z, w=1.-smoothstep(-.55,-.25,n.y); // three lines of the palm
    vec2 heel=vec2(x-.588,z-.026)*vec2(32.,51.);
    float warmth=max(1.-smoothstep(.48,1.1,length(heel)),smoothstep(.614,.639,x));
    c*=1.-vec3(.0,.087,.092)*warmth*w;
    // Taper the strokes before the edge of the palm, like a lifting pen.
    float a=abs(length(vec2(x-.5780,(z-.0380)*1.02))-.0380);
    float b=abs(x-(.603+.29*(z+.008)-8.*(z-.006)*(z-.006)));
    float e=abs(x-(.622+.15*z+11.*(z+.008)*(z+.008)));
    float turn=smoothstep(.562,.584,x)*(1.-smoothstep(.599,.613,x));
    float mid=smoothstep(-.019,-.005,z)*(1.-smoothstep(.004,.019,z));
    float tip=smoothstep(-.032,-.024,z)*(1.-smoothstep(-.015,.006,z));
    float line=max(on(a-.00052*turn,px)*turn,max(.64*on(b-.00040*mid,px)*mid,on(e-.00043*tip,px)*tip));
    c=mix(c,ink,line*w*.72); }
  else if(k==1 && n.y>.38) {
    // Suggest the metacarpals with two short, offset, tapered sweeps.
    float x=abs(p.x), z=p.z;
    float a=length(vec2(x-.601,(z-.098)))-.079;
    float b=length(vec2(x-.599,(z+.110)))-.094;
    float lift=smoothstep(.58,.602,x)*(1.-smoothstep(.602,.624,x));
    c=mix(c,ink,on(min(abs(a),abs(b))-.00031*lift,px)*lift*smoothstep(.50,.90,n.y)*.42);
  }
  return c; }
vec3 nail_(vec3 s,vec2 uv,float px){ float a=uv.x, b=abs(uv.y*2.-1.); vec3 c=mix(s*vec3(1.02,.84,.83),vec3(1.,.86,.86),.55); c=mix(c,vec3(1.,.95,.94),smoothstep(.16,.10,a)*.0+smoothstep(.84,.90,a)*.75); c=mix(c,vec3(1.),smoothstep(.10,.05,abs(uv.y-.34))*smoothstep(.14,.24,a)*smoothstep(.80,.66,a)*.75); c=mix(c,s*vec3(.84,.58,.56),max(smoothstep(.86,.95,b),smoothstep(.05,.015,a))*.85); return c; }
`;
// what the joints of the drawing hand do, worked out in numbers (left hand, resting figure): for tests, and to lay the thumb where it belongs
export const LAST = y => y * mix(.66, .42, ss(1.35, 2.0, y)); // the last joint follows the middle one; in a tight fist it lies flat against the palm
export function root(r, d, opposition = 0) { // r: toward the fingers, d: in front of the palm; the pad turns toward the fingers on the way
  const q = (ax, a) => [ax[0] * Math.sin(a / 2), ax[1] * Math.sin(a / 2), ax[2] * Math.sin(a / 2), Math.cos(a / 2)], mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; let Q = mul(mul(q([0, 1, 0], r), q([0, 0, 1], -d)), q(TD, .80 * d + .75 * Math.max(0, r)));
  // As a fist closes, roll the whole first metacarpal toward the palm.
  // The distal joints alone can't bring the thumb saddle down to the index.
  if (opposition) Q = mul(q([1, 0, 0], opposition), Q);
  if (Q[3] < 0) Q = Q.map(v => -v); const s = hyp(Q[0], Q[1], Q[2]), a = 2 * Math.atan2(s, Q[3]); return s < 1e-6 ? [0, 0, 0] : [Q[0] / s * a, Q[1] / s * a, Q[2] / s * a];
}
const spin = (p, c, r) => { const a = hyp(...r); if (a < 1e-6) return p; const u = r.map(v => v / a), q = sub(p, c), s = Math.sin(a), k = Math.cos(a), x = cross(u, q), t = dot(u, q) * (1 - k); return [0, 1, 2].map(i => c[i] + q[i] * k + x[i] * s + u[i] * t); }, bend = (q, cx, cy, a) => { const s = Math.sin(a), k = Math.cos(a), x = q[0] - cx, y = q[1] - cy; return [cx + k * x + s * y, cy - s * x + k * y, q[2]]; };
// where a point of a finger ends up. i: which finger (4 thumb), q: the point in the straight finger [along, up, across], g: how far the joints are bent, r, d: the root of the thumb
export function place(i, q, g, r = 0, d = 0) {
  const x = q[0]; if (i < 4) { const f = FI[i], [a, b, z] = g, c = (g[3] || 0) + LAST(b); q = bend(q, f.L[1], -.0012, c * ss(f.L[1] - .0042, f.L[1] + .0042, x)); q = bend(q, f.L[0], -.0014, b * ss(f.L[0] - .0056, f.L[0] + .0056, x)); q = bend(q, 0, 0, a); const w = f.a + (z || 0), s = Math.sin(w), k = Math.cos(w); return [f.k[0] + k * q[0] - s * q[2], f.k[1] + q[1], f.k[2] + s * q[0] + k * q[2]]; }
  const L = TH.L; q = bend(q, L[1], -.0012, g[1] * ss(L[1] - .0058, L[1] + .0058, x)); q = bend(q, L[0], -.0010, g[0] * ss(L[0] - .0085, L[0] + .0085, x)); return spin(outF(FR[4], q), TH.c, root(r, d, g[2]));
}
// Where knuckles, joints and tips are at this moment, seen from the wrist joint W: what must not go into a head, a shirt or the other hand. U: the twelve rows of the shader, o: 0 left, 5 right (as if it were a left one).
// Eleven places: second joint and tip of the four fingers, then the thumb. Written into the given arrays [x, y, z, how thick], nothing is created.
const RT = [.0092, .0082, .0074];
export function feel(U, o, W, out) {
  for (let i = 0; i < 4; i++) { const f = FI[i], g = U[o + i], L = f.L, a = g.x, b = a + g.y, c = b + g.w, w = f.a + g.z, cw = Math.cos(w), sw = Math.sin(w); let x = L[0] * Math.cos(a), y = -L[0] * Math.sin(a), q = out[i * 2]; q[0] = f.k[0] + cw * x - W.x; q[1] = f.k[1] + y - W.y; q[2] = f.k[2] + sw * x - W.z; q[3] = f.r[1]; x += (L[1] - L[0]) * Math.cos(b) + (L[2] - .006 - L[1]) * Math.cos(c); y -= (L[1] - L[0]) * Math.sin(b) + (L[2] - .006 - L[1]) * Math.sin(c); q = out[i * 2 + 1]; q[0] = f.k[0] + cw * x - W.x; q[1] = f.k[1] + y - W.y; q[2] = f.k[2] + sw * x - W.z; q[3] = f.r[3]; }
  const g = U[o + 4], r = U[10 + (o ? 1 : 0)], L = TH.L, n = Math.hypot(r.x, r.y, r.z), ux = n > 1e-6 ? r.x / n : 0, uy = n > 1e-6 ? r.y / n : 0, uz = n > 1e-6 ? r.z / n : 0, S = Math.sin(n), C = Math.cos(n); let u = L[0], v = 0; for (let k = 0; k < 3; k++) { if (k === 1) { u += (L[1] - L[0]) * Math.cos(g.x); v -= (L[1] - L[0]) * Math.sin(g.x); } else if (k === 2) { const e = L[2] - .0075 - L[1]; u += e * Math.cos(g.x + g.y); v -= e * Math.sin(g.x + g.y); }
    const x = TD[0] * u + TN[0] * v, y = TD[1] * u + TN[1] * v, z = TD[2] * u + TN[2] * v, t = (ux * x + uy * y + uz * z) * (1 - C), q = out[8 + k]; q[0] = TH.c[0] + x * C + (uy * z - uz * y) * S + ux * t - W.x; q[1] = TH.c[1] + y * C + (uz * x - ux * z) * S + uy * t - W.y; q[2] = TH.c[2] + z * C + (ux * y - uy * x) * S + uz * t - W.z; q[3] = RT[k]; }
}
export const thick = (i, u) => size(SH[i], u), away = p => dist(rPalm, p); // [half width, up, down]; how far from the palm
