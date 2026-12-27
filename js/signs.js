// Hands that say something. A hand shape bends every finger by itself: [knuckle, middle joint, spread] in degrees for the index, middle, ring and little finger (the last joint follows by itself);
// t = thumb: its root [toward the fingers, in front of the palm] and its two joints, optionally followed by saddle opposition. Where the thumb lies on a finger or meets a finger tip, these numbers were worked out so that it touches and nothing goes through anything.
import { ARM } from './joy.js';
const A = [87, 113, -1], B = [84, 113, 0], C = [82, 112, 1], D = [83, 111, 4]; // the four fingers rolled into the palm, side by side
// The grip for a forearm pass, worked out on the real hands (dev/hand/clasp2.mjs): the right hand is a fist, the left hand is wrapped round it, both thumbs lie side by side on top.
// Seen from the two forearms: x toward the left hand, y up, z along the arms. d: left wrist minus right wrist; F: where the fingers point, P: where the palm looks.
export const CLASP = { d: [0.0481, 0.008, -0.0093], L: { F: [0.588, 0.134, 0.798], P: [-0.758, -0.254, 0.601] }, R: { F: [0.099, 0.075, 0.992], P: [0.948, 0.296, -0.117] } };
export const HANDS = {
  fist: { f: [[89.7, 113, -1], [86.9, 113, 0.5], [85.8, 112, 0.3], [92, 111, 2.5]], t: [-20, 10, 64, 15, 56] },
  stack: { f: [[-3,4,-2],[-3,4,-1],[-3,4,1],[-3,4,2]], t:[7,-10,0,0] },
  flat: { f: [[0, 6, -6.6], [-2, 5, -1.9], [-1, 6, 2.9], [2, 8, 7.6]], t: [22, 8, 6, 6] },
  five: { f: [[-3, 7, 9], [-5, 8, 0], [-2, 9, -8], [3, 12, -17]], t: [-16, 2, 6, -12] },
  one: { f: [[-5, 7, 0], B, C, D], t: [20.8, 48, 46, 57.7] },
  two: { f: [[-6, 8, 10], [-5, 7, -6], C, D], t: [38.7, 52, 49, 34] },
  duo: { f: [[-5, 7, -3], [-5, 7, 1], C, D], t: [38.7, 52, 49, 34] },
  three: { f: [[-6, 8, 10], [-5, 7, 0], [-5, 8, -10], [80, 100.2, -.8]], t: [48.2, 56, 61.9, 29.6] },
  four: { f: [[-6, 8, 8], [-5, 7, 2], [-5, 8, -5], [-8, 10, -12]], t: [46, 16, 44, 26] },
  rock: { f: [[-7, 8, 5], B, C, [-9, 9, -9]], t: [41.8, 63, 35, 56] },
  love: { f: [[-7, 8, 5], B, C, [-9, 9, -9]], t: [-20, -4, -6, -12] },
  shaka: { f: [A, B, C, [-9, 9, -13]], t: [-24, -6, -8, -14] },
  thumb: { f: [A, B, C, D], t: [-22, -2, -4, -14] },
  pinky: { f: [A, B, C, [-7, 9, -4]], t: [-10.1, 37.5, 64.9, 69] },
  gun: { f: [[-5, 7, 0], B, C, D], t: [-22, -4, -6, -12] },
  gun2: { f: [[-5, 7, -3], [-5, 7, 1], C, D], t: [-22, -4, -6, -12] },
  ok: { f: [[43.8, 69, 1], [10, 14, 3], [1, 8, -5], [-4, 6, -13]], t: [33.4, 45.2, 22.9, -21.8] },
  fheart: { f: [[72, 62, 2], B, C, D], t: [41.8, 80, 24.9, 12.1] },
  pinch: { f: [[55, 44, 1], [54.8, 68, 0], [60, 54, -2], [66, 62, -4]], t: [40, 59, 42, -20] },
  rake: { f: [[13, 24, 10], [15, 22, 3], [14, 21, -5], [15, 22, -13]], t: [2, 2, 7, 7] },
  claw: { f: [[12, 56, 8], [8, 56, 1], [10, 56, -6], [12, 56, -13]], t: [2, 18, 16, 34] },
  fox: { f: [[-9, 8, 5], [47, 69, 0], [40, 69, 0], [-11, 9, -9]], t: [42, 47.2, 40, -20.2] },
  snap: { f: [[34, 40, 3], [53.5, 71, -8], [74, 92, 0], [80, 96, 2]], t: [44.9, 63.8, 37, -19.7] },
  cup: { f: [[24, 22, -4], [26, 22, -1], [28, 24, 2], [30, 26, 5]], t: [16, 24, 8, 12] },
  arch: { f: [[38, 42, -4], [40, 42, -1], [42, 44, 2], [44, 46, 5]], t: [2, 34, 2, -2] },
  lobe: { f: [[50, 50, -4], [50, 50, -1], [52, 52, 2], [54, 54, 5]], t: [10, 62, 2, -8] },
  cross: { f: [[14, 2, -6], [-16, 38, 5], C, D], t: [38.7, 52, 49, 34] },
  grip: { f: [[60, 72, 0], [62, 74, 0], [64, 75, 1], [66, 76, 3]], t: [12, 54, 20, 34] },
  hook: { f: [[14, 86, 0], B, C, D], t: [20, 47, 47, 55] }, // nine, the way it is counted here
  sev: { f: [[59, 41, 1], [57, 59, -1], C, D], t: [46, 76, 44, -22] }, // seven
  axes: { f: [[-7, 8, 3], [84, 6, 0], C, D], t: [-20, -4, -6, -12] }, // thumb, first and middle finger: up, ahead, across
  beak: { f: [[36, 12, -4], [36, 12, -1], [38, 13, 2], [40, 15, 5]], t: [24, 46, 4, 2] },
  ball: { f: [[16, 30, 11], [12, 33, 2], [14, 33, -6], [18, 35, -14]], t: [-8, 14, 4, 12] }, // round a volleyball
  // A relaxed high five. Blocking uses the wider, braced fan above.
  open: { f: [[-9, 5, -1.3], [2, 6, -1.4], [-4, 9, -.6], [5, 12, -2.1]], t: [13, 6, 12, 8] },
  read: { f: [[5, 11, 4], [9, 14, 1], [13, 21, -2], [22, 22, -7]], t: [4, 17, 8, 3] },
  soft: { f: [[8, 16, 1], [13, 21, 0], [20, 26, 0], [27, 28, -2]], t: [13, 20, 9, 7] },
  cradle: { f: [[8.2, 15.4, 14.2], [6.1, 16.9, 2.6], [7.2, 16.9, -7.8], [9.2, 17.9, -18.1]], t: [10.1, 4.6, -5.6, 3.5] }, // a setter's hand: all finger pads on the ball, the palm off it
  smash: { f: [[4, 12, 6], [3, 12, 1], [4, 13, -4], [6, 14, -10]], t: [-4, 8, 8, 10] }, // the open, firm hand that hits
  pfist: { f: [[74.8, 109.6, -0.5], [73.7, 103.4, 0], [77.5, 92.4, 1], [76.9, 115, 5.1]], t: [15.5, 4.6, -1.9, 0.7] }, // the fist of a forearm pass: thumb straight along the top
  pwrap: { f: [[57, 63.6, 0], [66.7, 54, 0], [74.3, 46.3, 0], [66.1, 84.9, 0.2]], t: [-8.6, 9.1, 34.1, -6.5] }, // the hand that is wrapped round that fist
  small: { f: [[-16, 74, 14], B, C, D], t: [0, 46, 14, 36] }, // one half of a heart made of first fingers and thumbs
};
const D2R = Math.PI / 180; for (const k in HANDS) { const h = HANDS[k]; h.g = [...h.f.map(q => q.map(v => v * D2R)), [h.t[2] * D2R, h.t[3] * D2R, (h.t[4] || 0) * D2R]]; h.e = [0, h.t[0] * D2R, -h.t[1] * D2R]; }

// Fingers that do something by themselves, each one for itself. o: what is added to the shape, for every finger [knuckle, joints, spread] in degrees, o[4] the thumb [round, down, bend];
// x: how far in the movement (radians), a: how big, u: seconds since it began, f: times a second.
const TAU = Math.PI * 2, up_ = (x, k = 1) => Math.max(0, Math.sin(x)) ** k, dip = x => .5 - .5 * Math.cos(x), soft_ = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, four = (o, fn) => { for (let i = 0; i < 4; i++) { const [k, j, s] = fn(i); o[i][0] += k; o[i][1] += j; o[i][2] += s || 0; } }, thumb_ = (o, r, d, b) => { o[4][0] += r; o[4][1] += d; o[4][2] += b; };
// The thumb has to go *around* the index finger. A straight interpolation
// cuts through it, even if both key poses are clear. Sample the same path
// backwards when opening and at fractional times during a replay.
export function rollFist(from, phase, fingers, o, thumb) {
  const to = HANDS.fist;
  // Closing an open palm: the little and ring fingers scoop in at
  // their middle joints first. The index is last under the thumb.
  // Keep the clearance path for signs which start partially folded.
  const open = from === HANDS.open || from === HANDS.five || from === HANDS.read ||
    from === HANDS.flat || from === HANDS.soft || from === HANDS.smash;
  for (let i = 0; i < 4; i++) {
    const a = from.g[i], b = to.g[i];
    const t = open ? soft_(.23 - .051*i, .74 - .046*i, phase)
                   : soft_(.14 - .021*i, .80 - .016*i, phase);
    const bend = open ? soft_(.14 - .043*i, .71 - .052*i, phase) : t;
    // Untangle crossed fingers before the first knuckle bends.
    const spread = from === HANDS.cross && i < 2 ? soft_(0, .16, phase) : t;
    fingers[o+i].set(a[0]+t*(b[0]-a[0]), a[1]+bend*(b[1]-a[1]), a[2]+spread*(b[2]-a[2]), 0);
  }
  const clear = soft_(0, open ? .44 : .34, phase), close = soft_(open ? .63 : .68, 1, phase);
  const arc = (i, via) => {
    const start = from.t[i] || 0;
    const a = start + clear * (via - start);
    return (a + close * (to.t[i] - a)) * D2R;
  };
  // Sweep outside the folded index before settling against the middle finger.
  thumb[0] = arc(0, -12) - 14 * D2R * close * (1 - close);
  thumb[1] = arc(1, 38);
  fingers[o+4].set(arc(2, 16), arc(3, 12), arc(4, 0), 0);
}

export const FX = {
  roll: (o, x, a) => { four(o, i => { const c = up_(x - i * .72) * a; return [60 * c, 80 * c]; }); thumb_(o, 0, 16 * up_(x + .8) * a, 0); }, // one after the other, as on a piano
  wave: (o, x, a) => { four(o, i => { const c = Math.sin(x - i * .85) * a; return [12 * a + 24 * c, 14 * a + 26 * c, 0]; }); thumb_(o, 0, 10 * Math.sin(x + .9) * a, 8 * Math.sin(x + .9) * a); }, // a wave that runs through the open hand
  beck: (o, x, a) => four(o, i => { const c = dip(x - i * .28) * a; return [48 * c, 66 * c]; }), // come here
  bye: (o, x, a) => four(o, i => { const c = dip(x - i * .12) * a; return [68 * c, 24 * c]; }), // four fingers say bye-bye
  pin: (o, x, a) => { const c = dip(x) * a; o[0][0] -= 26 * c; o[0][1] -= 30 * c; o[1][0] -= 10 * c; thumb_(o, -26 * c, -14 * c, -8 * c); }, // open and shut
  heart: (o, x, a) => { const c = up_(x, 3) * a; o[0][0] -= 16 * c; o[0][1] -= 10 * c; o[0][2] += 6 * c; thumb_(o, -14 * c, -10 * c, -4 * c); }, // a little heart that beats
  bun: (o, x, a) => { for (const i of [0, 1]) { const c = up_(x + i * Math.PI) * a; o[i][0] += 24 * c; o[i][1] += 70 * c; } }, // rabbit ears, one after the other
  ears: (o, x, a) => { for (const i of [0, 1]) { const c = dip(x) * a; o[i][0] += 22 * c; o[i][1] += 62 * c; } }, // both together
  sci: (o, x, a) => { const c = dip(x) * a; o[0][2] -= 13 * c; o[1][2] += 9 * c; }, // scissors
  walk: (o, x, a) => { for (const i of [0, 1]) { const s = Math.sin(x + i * Math.PI) * a; o[i][0] += 26 * s + 8 * a; o[i][1] += Math.max(0, -Math.cos(x + i * Math.PI)) * 34 * a; } }, // two legs
  talk: (o, x, a) => { const c = dip(x) * a; four(o, () => [-30 * c, -8 * c]); thumb_(o, 0, -4 * c, -6 * c); }, // a beak that chatters
  petal: (o, x, a, u, f) => { four(o, i => { const k = (1 - soft_(0, .34, u * f - i * .17)) * a; return [90 * k, 104 * k]; }); const k = (1 - soft_(0, .34, u * f - .62)) * a; thumb_(o, 66 * k, 60 * k, 46 * k); }, // a bud opens, petal by petal
  close: (o, x, a, u, f) => { four(o, i => { const k = soft_(0, .34, u * f - (3 - i) * .17) * a; return [90 * k, 104 * k]; }); const k = soft_(0, .34, u * f - .72) * a; thumb_(o, 66 * k, 60 * k, 46 * k); }, // and shuts again, little finger first
  count: (o, x, a, u, f) => { const n = u * f; four(o, i => { const k = 1 - soft_(i - .02, i + .24, n); return [90 * k, 104 * k]; }); const k = 1 - soft_(3.98, 4.24, n); thumb_(o, 74 * k, 66 * k, 48 * k); }, // one, two, three, four, five
  down: (o, x, a, u, f) => { const n = u * f; { const k = soft_(0, .24, n); thumb_(o, 74 * k, 66 * k, 48 * k); } four(o, i => { const k = soft_(4 - i - 0, 4 - i + .24, n); return [90 * k, 104 * k]; }); }, // five, four, three, two, one, nothing
  claw: (o, x, a) => { const c = dip(x) * a; four(o, i => [10 * c, 62 * c, (1.5 - i) * -3 * c]); thumb_(o, 14 * c, 18 * c, 26 * c); }, // the paw of a cat
  drum: (o, x, a) => four(o, i => { const c = up_(x - (3 - i) * .95, 2) * a; return [32 * c, 12 * c]; }), // drumming fingers
  rub: (o, x, a) => { for (const i of [0, 1, 2]) { o[i][0] += 8 * Math.sin(x + i * .5) * a; o[i][1] += 10 * Math.cos(x + i * .5) * a; } thumb_(o, 9 * Math.cos(x) * a, 9 * Math.sin(x) * a, 0); }, // feeling a leaf between the finger tips
  wig: (o, x, a) => { four(o, i => [(8 + 18 * Math.sin(x + i * 1.9)) * a, (10 + 22 * Math.sin(x * 1.31 + i * 2.3)) * a, 6 * Math.sin(x * .7 + i * 1.3) * a]); thumb_(o, 10 * Math.sin(x * .9) * a, 9 * Math.sin(x * 1.2 + 1) * a, 9 * Math.sin(x) * a); }, // each as she likes
  snap: (o, x, a) => { const p = (x / TAU) % 1, k = p < .5 ? soft_(.10, .45, p) : 0, q = p >= .5 ? 1 - soft_(.62, .98, p) : 0; o[1][0] += (10 * k + 22 * q) * a; o[1][1] += (14 * k + 34 * q) * a; o[0][0] -= 18 * q * a; thumb_(o, (8 * k - 26 * q) * a, (6 * k - 4 * q) * a, 6 * k * a); }, // press, and snap
  bang: (o, x, a) => { const p = (x / TAU) % 1, k = Math.exp(-p * 7) * a; o[0][0] -= 12 * k; thumb_(o, 0, 46 * k, 26 * k); }, // the hammer of a finger gun
  hook: (o, x, a) => { const c = dip(x) * a; o[3][0] += 26 * c; o[3][1] += 66 * c; }, // a promise with the little finger
  nod: (o, x, a) => { const c = dip(x) * a; o[0][0] += 34 * c; o[0][1] += 30 * c; }, // one finger bows
  star: (o, x, a) => { const c = dip(x) * a; four(o, i => [6 * c, 8 * c, [-13, -3, 7, 17][i] * c]); thumb_(o, 34 * c, 8 * c, 0); }, // the open hand twinkles
};

// ---- where a hand can be, and which way it looks ----
const CH = 'chest', HD = 'head', HP = 'hips';
// [part of her body, x out, y up, z forward, elbow x, y, z]
export const POS = { // the middle of the hand, not the wrist
  up: [CH, .178, .585, .045, .9, 0, .10], ov: [CH, .072, .600, .070, .95, 0, .25], hi: [CH, .292, .430, .110, .85, -.5, .05], wd: [CH, .445, .420, .060, .5, -.6, .05], sd: [CH, .580, .100, .060, 0, -1, -.35], dn: [CH, .450, -.260, .110, .3, -.6, -.7],
  fr: [CH, .120, .020, .455, .7, -.6, 0], fh: [CH, .180, .290, .350, .75, -.5, 0], fl: [CH, .160, -.120, .390, .5, -.9, 0], fc: [CH, .100, .020, .370, .8, -.6, 0], ch: [CH, .070, .010, .200, .85, -.5, .1], ct: [CH, .050, .000, .265, .8, -.6, 0], cu: [CH, .060, .078, .285, .85, -.5, 0],
  hr: [CH, .0645, .0318, .2536, .85, -.60, .05], pm: [CH, -.030, -.040, .285, .85, -.45, 0], cl: [CH, -.080, .045, .195, .8, -.45, .2], hh: [CH, -.055, -.040, .185, .75, -.65, .2], sh: [CH, -.165, .120, .130, .55, -.6, .45], rb: [CH, .110, -.150, .190, .4, -.8, -.4], bl: [HP, -.040, .165, .190, .8, -.3, .2], lo: [HP, .230, -.050, .180, .7, -.2, -.7],
  arch: [HD, .102, .298, .085, 1, .04, 0],
  bloom: [HD, .110, -.038, .175, .26, -.94, .2],
  mini: [HD, .147, .018, .194, .90, -.65, .2],
  bf: [HD, .195, -.020, .130, .6, -.85, 0], ey: [HD, .070, .040, .168, .75, -.65, .1], tp: [HD, .118, .122, .118, 1, -.15, .15], er: [HD, .182, .070, .012, 1, -.35, -.1], cn: [HD, .024, -.060, .146, .4, -.9, .1], ck: [HD, .116, -.022, .112, .45, -.88, .2], mo: [HD, .030, -.004, .160, .55, -.85, .1], nb: [HD, .052, -.040, .165, .55, -.85, .1], tt: [HD, .035, .236, .020, 1, .1, -.1], gl: [HD, .108, .036, .150, .8, -.6, .1], jw: [HD, .118, -.066, .100, .40, -.90, .15], wn: [HD, .066, .175, .180, .95, -.15, .1], an: [HD, .150, .225, .010, .95, -.3, -.1], fo: [HD, .010, .112, .165, .9, .3, .2],
};
// fingers, then palm: x out, y up, z forward
export const ORI = {
  curve: [-.98, -.20, 0, .20, -.98, 0],
  petal: [.72, .65, -.24, -.35, .67, .76],
  cross: [-.64, .77, .0, .77, .64, .15],
  l: [-.583, .547, .601, -.602, -.788, .133],  u: [0, 1, 0, 0, 0, 1], U: [0, 1, 0, 0, 0, -1], i: [0, 1, 0, -1, 0, 0], o: [0, 1, 0, 1, 0, 0], t: [-.5, .86, 0, 0, 0, 1], T: [.45, .89, 0, 0, 0, 1], v: [-.5, .86, 0, 0, 0, -1], w: [.45, .89, 0, 0, 0, -1],
  H: [.40, .90, .10, -.80, .30, -.50], f: [0, 0, 1, -1, 0, 0], d: [0, 0, 1, 0, -1, 0], D: [0, .1, 1, 0, 1, 0], p: [0, .45, .89, 0, -.89, .45], P: [0, .35, .94, -1, 0, 0],
  c: [-1, 0, 0, 0, 0, -1], C: [-1, 0, 0, 0, 0, 1], a: [-1, 0, 0, 0, -1, 0], A: [-1, 0, 0, 0, 1, 0], x: [1, .1, 0, 0, 0, 1], X: [1, 0, .1, 0, -1, 0], Y: [1, .1, .2, 0, 1, 0],
  j: [-.80, .05, .50, 0, 1, 0], e: [-.80, .30, .45, -.45, 0, -.8], n: [0, -1, 0, 0, 0, -1], N: [0, -1, 0, -1, 0, 0], m: [0, -1, .1, 0, 0, 1], s: [-.80, .34, .30, -.1, -.65, .72], h: [-.35, .93, 0, -.93, -.35, 0], k: [-.75, -.3, -.1, 0, .2, -1], b: [-.85, .45, -.1, 0, -.45, .1], q: [-.6, .5, .6, -.3, -.8, .3],
};
const FISTS = new Set(['fist', 'grip', 'thumb', 'claw', 'pinch', 'snap']), NAMED = { hip: 'hip', hang: 'hang', yes: 'yes', pump: 'pump', crA: 'crossA', crB: 'crossB', back: 'behind', nape: 'nape', knee: 'knee', tuck: 'tuck', wing: 'wing', tail: 'tailb' };
// Optional wrist clearance in millimetres, outward, up and forward.
// Copy named poses so adjustments stay local to this keyframe.
const arm = token => {
  const [name, delta] = token.split(':');
  const pose = wrist(name);
  if (!delta) return pose;
  const offset = delta.split(',').map(Number);
  if (offset.length > 3 || !offset.every(Number.isFinite)) throw Error('wrist offset ' + token);
  const out = pose.slice();
  offset.forEach((mm, i) => { out[i + 1] += mm / 1000; });
  return out;
};
const wrist = q => {
  const [a, b, c] = q.split('.');
  if (NAMED[a]) {
    const r = ARM[NAMED[a]];
    return b && r ? [...r.slice(0, 13), b] : r;
  }
  // Two fingers beside the temple need room to face forward. Otherwise the
  // head clearance roll turns the palm edge-on, hiding one finger behind the
  // other and stacking the folded ring and little fingers over the thumb.
  const temple = a === 'tp' && (c === 'two' || c === 'duo');
  const facing = temple && b === 'a' ? 's' : temple && b === 'i' ? 'u' : b;
  const P = POS[a], O = ORI[facing];
  if (!P || !O || !HANDS[c]) throw Error('sign ' + q);
  const l = Math.hypot(O[0], O[1], O[2]), g = FISTS.has(c) ? .055 : .085;
  let x = P[1] - O[0] / l * g, y = P[2] - O[1] / l * g, z = P[3] - O[2] / l * g;
  if (P[3] > .1) {
    if (P[0] === CH && Math.abs(x) < .22 && y < .14) z = Math.max(z, .170);
    if (P[0] === HP && Math.abs(x) < .20) z = Math.max(z, .175);
    if (P[0] === HD && Math.abs(x) < .10 && y < .20) z = Math.max(z, y < -.07 ? .165 : .150);
  }
  if (temple && (facing === 'u' || facing === 'T')) {
    x = Math.max(x, .130);
    z = Math.max(z, .195);
  }
  return [P[0], x, y, z, ...O, P[4], P[5], P[6], c];
};
const BODY = { p: 'pitch', n: 'nod', r: 'roll', w: 'tw', t: 'tilt', u: 'turn', d: 'drop', h: 'hinge', s: 'side', f: 'fore', l: 'lift', k: 'kneel' };
// what a hand keeps doing until the next key: how far, how often a second
const MOVE = {
  wag: (P, a, s, S) => { if (S.a) P.wa = (P.wa || 0) + a * s; if (S.b) P.wb = (P.wb || 0) - a * s * S.m; }, nodh: (P, a, s, S) => { if (S.a) P.pa = (P.pa || 0) + a * s; if (S.b) P.pb = (P.pb || 0) + a * s * S.m; },
  shake: (P, a, s, S) => { if (S.a) P.oa[0] += a * s; if (S.b) P.ob[0] += a * s * S.m; }, pump: (P, a, s, S) => { if (S.a) P.oa[1] += a * s; if (S.b) P.ob[1] += a * s * S.m; }, push: (P, a, s, S) => { if (S.a) P.oa[2] += a * s; if (S.b) P.ob[2] += a * s * S.m; },
  circ: (P, a, s, S, c) => { if (S.a) { P.oa[0] += a * s; P.oa[1] += a * c; } if (S.b) { P.ob[0] += a * s; P.ob[1] += a * c * S.m; } }, turn: (P, a, s, S, c) => { if (S.a) { P.oa[1] += a * s; P.oa[2] += a * c; } if (S.b) { P.ob[1] += a * s * S.m; P.ob[2] += a * c * S.m; } },
  flut: (P, a, s, S) => { P.fl = [S.a ? a : 0, S.b ? a : 0, S.f]; },
  sway: (P, a, s) => { P.roll = (P.roll || 0) + a * s; P.shift = (P.shift || 0) + a * s * .006; }, bob: (P, a, s) => { P.drop = (P.drop || 0) + a * Math.abs(s); }, twist: (P, a, s) => { P.tw = (P.tw || 0) + a * s; }, nods: (P, a, s) => { P.nod = (P.nod || 0) + a * Math.max(0, s); }, look: (P, a, s) => { P.turn = (P.turn || 0) + a * s; },
};
// One line per celebration: "when own-hand other-hand body... | when ...". A hand is place.direction.shape ("-" leaves it where it is), body letters are degrees or metres,
// ^ a hop, / how long the change takes, + a movement that goes on (b after its name: both hands, m: the other hand the other way round), @ the face.
export function sign(txt, rest) { // rest: where her other hand likes to be while the first one talks
  const k = [], h = [], e = [], mv = [], go = []; let fr = 'u', T = 3.5, cr = false; for (const part of txt.split('|')) {
    const w = part.trim().split(/\s+/), t = +w[0], o = {}; let d = .22, n = 0; for (const q of w.slice(1)) {
      if (q[0] === '@') e.push([t, q.slice(1)]); else if (q[0] === '^') { h.push([t + .04, +q.slice(1)]); if (+q.slice(1) > .2) fr = fr === 'f' ? 'f' : 'a'; } else if (q[0] === '/') d = +q.slice(1); else if (q[0] === '>') { const [x, z] = q.slice(1).split(',').map(Number); go.push([t, x, z, 3]); fr = 'f'; } else if (q[0] === '=') T = +q.slice(1);
      else if (q[0] === '+') { const [, nm, both, a, f] = /^\+([a-z]+?)([BM]?)([\d.]+)x([\d.]+)$/.exec(q); const rate = Math.min(+f, nm === 'flut' ? 3.5 : nm === 'shake' ? 2.2 : 4);
        mv.push([t, MOVE[nm], +a, rate, { a: true, b: both !== '', m: both === 'M' ? -1 : 1, f: rate }]); }
      else if (q[0] === '~') { const [, nm, both, a, f] = /^~([a-z]+?)([BM]?)([\d.]+)x([\d.]+)$/.exec(q); if (!FX[nm]) throw Error('fingers ' + q); mv.push([t, null, +a, +f, { fx: FX[nm], b: both !== '', m: both === 'M' }]); }
      else if (/^[pnrwtudhsflk]-?[\d.]+$/.test(q)) { o[BODY[q[0]]] = +q.slice(1); if (q[0] === 'k' && +q.slice(1) > 0 || q[0] === 'd' && +q.slice(1) > .25) fr = 'f'; } else { if (q !== '-') o[n ? 'b' : 'a'] = arm(n && q === 'hip' && rest ? rest : q); n++; }
    } const over = q => typeof q[13] === 'string' && q[1] + q[4] * .085 < -.01; if (o.a && o.b && over(o.a) && over(o.b) && o.a[0] === o.b[0] && Math.abs(o.a[2] - o.b[2]) < .06) { o.a = o.a.slice(); o.b = o.b.slice(); o.a[2] += .038; o.a[3] += .030; o.b[2] -= .052; } // two arms that cross lie one over the other
    if (o.a && o.b && o.a[3] < -.04 && o.b[3] < -.04 && o.a[0] === o.b[0] && Math.abs(o.a[2] - o.b[2]) < .02) { o.a = o.a.slice(); o.a[2] += .045; o.a[3] -= .024; } // one hand over the other behind her
    // folding the arms and opening them again: one after the other, or they would go through each other
    const X = !!(o.a && o.b) && (w.some(q => /^crA/.test(q)) || o.a[0] === CH && o.a[1] < -.10 && o.b[1] < -.10); if ((X || cr) && o.a && o.b) { const { a, b, ...r } = o; if (X) { const f = a.slice(); f[1] += .12; f[2] += .05; f[3] += .15; k.push([t, d, { ...r, b }], [t + .02, .18, { a: f }], [t + .19, d, { a }]); } else k.push([t, d, { ...r, a }], [t + .15, d, { b }]); } else k.push([t, d, o]); if (o.a && o.b) cr = X;
  }
  const ends = mv.map(([t]) => { const x = k.map(q => q[0]).filter(q => q > t + .01); return x.length ? x[0] : 9; });
  // what the camera should know: hands far out need a wide picture, a hand held up beside the face is worth a close look, and who covers her eyes is no picture of a face
  const P = { a: null, b: null }, Q = k.map(([t, , o]) => { if (o.a) P.a = o.a; if (o.b) P.b = o.b; return [t, P.a, P.b]; }), far = q => q && q[3] > -.05 && (q[0] === CH && q[2] > -.2 || q[0] === HD) ? Math.abs(q[1] + (typeof q[13] === 'string' ? q[4] * .12 : 0)) : 0; let wide = 0; Q.forEach(([t, a, b], i) => { if (Math.max(far(a), far(b)) > .37) wide += Math.min(3.2, Q[i + 1]?.[0] ?? 3.2) - Math.min(3.2, t); });
  if (wide > 1.25 && fr === 'u') fr = 'a'; const face = q => q && typeof q[13] === 'string' && q[0] === HD && q[2] > -.12 && q[2] < .10 && Math.abs(q[1]) < .11 && q[3] > .1, mask = Q.some(([, a, b]) => face(a) && face(b)) || Q.some(([, a]) => a && a[0] === HD && Math.abs(a[1]) < .10 && a[2] > -.06 && a[3] > .1), up = Q.filter(([t]) => t < 1.3).every(([, a]) => a && typeof a[13] === 'string' && (a[0] === HD && Math.abs(a[1]) > .12 && a[3] > .1 || a[0] === CH && a[2] > .10 && a[2] < .46 && a[1] > .10 && a[1] < .32));
  return { sign: true, wide, mask, up, fr, T, k, h, e, go: go.length ? go : undefined, f: mv.length ? (u, P) => { P.oa = [0, 0, 0]; P.ob = [0, 0, 0]; mv.forEach(([t, fn, a, f, S], i) => { if (u < t || u > ends[i] + .15) return; const g = Math.min(1, (u - t) / .18) * Math.min(1, Math.max(0, (ends[i] + .15 - u) / .15)), x = (u - t) * f * Math.PI * 2; if (S.fx) (P.fx = P.fx || []).push([S.fx, a * g, x, S.b, S.m, u - t, f]); else fn(P, a * g, Math.sin(x), S, Math.cos(x)); }); } : undefined };
}
