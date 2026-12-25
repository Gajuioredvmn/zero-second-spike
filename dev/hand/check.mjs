// Check the rounded poses loaded by the game, including contacts within one hand.
import assert from 'node:assert/strict';
import { Vector3, Vector4 } from '../../js/vendor/three.module.min.js';
import { HANDS, CLASP, rollFist } from '../../js/signs.js';
import { FI, TH, place } from '../../js/hand.js';
import { shape, test, pose } from './pen.mjs';
import { between, M, W0 } from './two.mjs';

// Cross-section of the visible palm and little finger in palm view.
// Sample triangle edges because the two meshes have different row spacing.
function outerEdge(skin, fromWrist) {
  const x = W0[0] + fromWrist;
  let width = -Infinity;
  for (let i = 0; i < M.I.length; i += 3) {
    const part = M.T[M.I[i]];
    if (part !== 0 && part !== 4) continue;
    for (let k = 0; k < 3; k++) {
      const a = skin[M.I[i+k]], b = skin[M.I[i+(k+1)%3]];
      if ((a[0] > x) === (b[0] > x)) continue;
      const t = (x-a[0])/(b[0]-a[0]);
      width = Math.max(width, -a[2] + t*(a[2]-b[2]));
    }
  }
  return width;
}

// Compare the actual outlines from the wrist, not just bone lengths:
// each finger starts at a different point. Ignore the nail overhang.
for (const name of ['flat', 'open', 'five']) {
  const { g, r, d } = shape(HANDS[name]);
  const skin = pose(g, r, d);
  const extent = (tag, filter = () => true) => Math.max(...skin
    .filter((p, i) => M.T[i] === tag && M.X[i] !== 12 && filter(p))
    .map(p => p[0] - W0[0]));
  const [index, middle, ring, little] = FI.map((_, i) => extent(i + 1));
  const web = extent(0, p => Math.abs(p[2] - FI[1].k[2]) < .008);
  assert(web / middle > .535 && web / middle < .565, name + ' palm fraction');
  assert(middle > Math.max(index, ring) && little < Math.min(index, ring), name);
  // Allow the edge to flare with the fingers but no abrupt bump or notch
  // at the little knuckle (less than 0.7 mm deviation over a 20 mm span).
  const edge = [.038, .048, .058, .068, .078].map(x => outerEdge(skin, x));
  for (let i = 1; i < edge.length - 1; i++) {
    assert(Math.abs(edge[i] - (edge[i-1] + edge[i+1])/2) < .0007, name + ' little finger edge');
  }
  if (name === 'flat') {
    const lastCrease = place(2, [FI[2].L[1], 0, 0], g[2])[0] - W0[0];
    assert(Math.abs(little - lastCrease) < .007, 'little tip near ring DIP');
    assert(Math.abs(index - ring) < .004, 'index and ring reach');
  }
}

// Closing must bring every finger up to the palm without sinking into it.
{
  const { g, r, d } = shape(HANDS.fist);
  const contacts = test(g, r, d, { tol: -.01, fill: true });
  // From the palm or the front of the fist the saddle is nearly level
  // with the index. The tip rests across the middle, clear of the ring.
  const skin = pose(g, r, d);
  const top = tag => Math.max(...skin.filter((_, i) => M.T[i] === tag).map(p => p[2]));
  assert(Math.abs(top(5) - top(1)) < .006, 'thumb projects above the closed hand');
  const tip = place(4, [TH.L[2], 0, 0], g[4], r, d);
  assert(tip[2] > FI[2].k[2] && tip[2] < FI[1].k[2], 'thumb extends past middle finger');
  for (const finger of ['index','middle']) {
    const mm = Math.max(contacts['thumb>'+finger], contacts[finger+'>thumb']);
    assert(mm >= -1.5 && mm <= 0, 'thumb contact with ' + finger);
  }
  for (const finger of ['index', 'middle', 'ring', 'little']) {
    const mm = contacts[finger + '>palm'];
    assert(mm >= -1.5 && mm <= 0, finger + ' fist gap (mm) ' + (-mm));
  }
}

const vector = xyz => new Vector3(...xyz);
function wrist({ F, P }, side) {
  const x = vector(F).normalize(), y = vector(P).negate();
  const z = x.clone().cross(y).normalize().multiplyScalar(side);
  y.addScaledVector(x, -x.dot(y)).normalize();
  const origin = vector(CLASP.d).multiplyScalar(side / 2);
  return {
    to(p) {
      const d = vector(p).sub(vector(W0));
      return origin.clone().addScaledVector(x, d.x).addScaledVector(y, d.y).addScaledVector(z, d.z).toArray();
    },
    from(p) {
      const d = vector(p).sub(origin);
      return [x, y, z].map((axis, i) => d.dot(axis) + W0[i]);
    }
  };
}
const depth = values => Math.max(0, ...Object.values(values));
let worst = 0;
for (const [name, hand] of Object.entries(HANDS)) {
  const { g, r, d } = shape(hand);
  assert(g[4][0] <= TH.mcpMax && g[4][1] >= TH.ipMin, name + ' thumb clipping');
  const mm = depth(test(g, r, d, { tol: 0 }));
  if (mm > .8) console.log(name, mm);
  worst = Math.max(worst, mm);
}
const overlap = between(shape(HANDS.pwrap), wrist(CLASP.L, 1), shape(HANDS.pfist), wrist(CLASP.R, -1));
console.log(Object.keys(HANDS).length, 'poses, worst self-contact (mm)', worst, 'pass grip (mm)', depth(overlap));
assert.ok(worst <= .8 && depth(overlap) <= .8);

// Test the moving mesh, including the padding added by the vertex shader.
// The reverse path opens the fist. Sample intermediate thumb opposition,
// not just the two poses at either end.
const joints = Array.from({length: 5}, () => new Vector4());
const thumb = [0,0];
// The little finger leads the close and trails the release.
for (const name of ['open','five','flat','read','soft','smash']) {
  rollFist(HANDS[name], .4, joints, 0, thumb);
  for (let i=1; i<4; i++) {
    assert(joints[i].x > joints[i-1].x && joints[i].y > joints[i-1].y, name);
  }
  assert(thumb[0] < 0, name + ' thumb must stay clear until index folds');
}
let peak = 0;
for (const [name, start] of Object.entries(HANDS)) {
  if (name === 'fist') continue;
  for (let i = 0; i <= 30; i++) {
    rollFist(start, i/30, joints, 0, thumb);
    const contacts = test(joints.map(v => v.toArray()), ...thumb, {tol: 0, fill: true});
    const mm = depth(contacts);
    assert(mm <= (i === 30 ? 0 : .8), name+' at '+i+'/30 '+JSON.stringify(contacts));
    peak = Math.max(peak, mm);
  }
}
console.log('Moving hand peak (mm)', peak, 'closed fist (mm) 0');
