// Compare the same unsupported flight and landing across display rates.
// Measure relative to the chest bone so the jump itself adds no displacement.
import assert from 'node:assert/strict';
import { Quaternion, Vector2, Vector3 } from '../js/vendor/three.module.min.js';
import { Character } from '../js/figure.js';

for (const fps of [30, 60, 120]) {
  const chest = new Vector3(0, 1.25, 0);
  const c = Object.assign(Object.create(Character.prototype), {
    depth: .074, restFit: 1.27, fullness: .6, scale: 1, fitY: null,
    wp: { 2: chest }, wq: { 2: new Quaternion() },
    support: new Vector2(), fit: new Vector2(), u: { uDrift: { value: 0 } }
  });
  c.updateFit(.25);
  const span = .020 + .014 * c.fullness;
  let step = 0, nearLimit = 0;
  for (let frame = 0; frame <= 2 * fps; frame++) {
    const t = frame / fps;
    chest.y = 1.25 + Math.max(0, 4.905 * t * (.82 - t));
    const last = c.support.x;
    c.updateFit(1 / fps);
    const offset = c.support.x;
    assert.equal(offset, c.support.y);
    step = Math.max(step, Math.abs(offset - last));
    if (Math.abs(offset) >= .9 * span) nearLimit++;
    if (frame === Math.round(fps * .41)) {
      assert.ok(offset > .008 && offset < .022);
      c.updateFit(0);
      assert.equal(c.support.x, offset, 'moved during hit stop');
    }
    assert.ok(Math.abs(offset) <= span);
  }
  assert.ok(step <= span * 15 / fps + 1e-8, 'skipped through the middle');
  assert.ok(nearLimit < .18 * fps, 'motion stuck at its limits');
  assert.ok(Math.abs(c.support.x) < .00001, 'failed to settle');
  console.log(fps, 'Hz, largest step', (step * 1000).toFixed(2), 'mm');
}
