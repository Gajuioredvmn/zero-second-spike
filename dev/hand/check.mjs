// Check the rounded poses loaded by the game, including contacts within one hand.
import assert from 'node:assert/strict';
import { Vector3, Vector4 } from '../../js/vendor/three.module.min.js';
import { HANDS, CLASP, rollFist } from '../../js/signs.js';
import { shape, test } from './pen.mjs';
import { between, W0 } from './two.mjs';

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
for (const name of ['five','flat','read','soft','smash']) {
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
