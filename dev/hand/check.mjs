// Check the rounded poses loaded by the game, including contacts within one hand.
import assert from 'node:assert/strict';
import { Vector3 } from '../../js/vendor/three.module.min.js';
import { HANDS, CLASP } from '../../js/signs.js';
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
