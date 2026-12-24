// node dev/fit.mjs
import assert from 'node:assert/strict';
import { Character, supportedDepth } from '../js/figure.js';
import { Animator } from '../js/anim.js';
import { CLIP } from '../js/motion.js';
import { LOOKS, PLAYERS } from '../js/looks.js';
import { Quaternion, Vector2, Vector3 } from '../js/vendor/three.module.min.js';

for (const key of Object.keys(PLAYERS)) {
  const depth = supportedDepth(LOOKS[key]);
  assert(depth >= .030 && depth < .090, key);
  for (const fps of [30, 60, 120]) {
    const c = Object.assign(Object.create(Character.prototype), {
      depth, fit: new Vector2(), wp: { 2: new Vector3(0, 1.25, 0) },
      wq: { 2: new Quaternion() }, scale: 1, fitY: null
    });
    const step = y => { c.wp[2].y = y; c.updateFit(1 / fps); };
    step(1.25);
    const rest = c.fit.y;
    assert.equal(c.jerseyDepth(rest), depth);
    assert.equal(c.jerseyDepth(.95), 0);
    for (let i = 1; i <= fps; i++) {
      const t = i / fps;
      step(1.25 + Math.max(0, 4.905 * t * (.4 - t)));
      if (i === Math.round(fps * .2)) assert(c.fit.y > rest);
      if (i === Math.round(fps * .46)) assert(c.fit.y < rest);
      assert(Math.abs(c.fit.y - rest) < .021);
    }
    assert(Math.abs(c.fit.y - rest) < .00001);
    c.wq[2].setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
    step(2);
    assert(c.fit.x > depth && c.fit.y === 1.26);
  }
}
Object.assign(CLIP, { thumb: {}, wag: {} });
for (const m of [false, true]) {
  const a = Object.assign(Object.create(Animator.prototype), {
    S: {}, c: { wq: { 2: new Quaternion() } },
    setHand(...args) { this.call = args; }
  });
  for (const c of [CLIP.thumb, CLIP.wag]) {
    a.clipHands({ c, m, t: 1 });
    const [sd, F, P, w, shape] = a.call;
    assert.equal(sd, m ? 1 : -1);
    assert.equal(w, 1);
    assert.equal(shape, c === CLIP.wag ? 'one' : 'thumb');
    assert(c === CLIP.wag ? F.y > .95 : F.z > .95 && P.x === -sd);
  }
  a.S.ik = {}; a.call = null;
  a.clipHands({ c: CLIP.thumb, m, t: 1 });
  assert.equal(a.call, null);
}
console.log(Object.keys(PLAYERS).length, 'players, 30/60/120 fps and mirrored gestures OK');

for (const name of ['slide', 'dive', 'lunge', 'stepin', 'sserve', 'over2', 'cheer2', 'rally']) {
  CLIP[name] = { m: { hit: 1 }, dur: 1.3 };
  for (const m of [false, true]) {
    const S = { pitch: 0, drop: 0 }, U = { c: CLIP[name], m, t: name === 'dive' ? 2.1 : 1 };
    Animator.prototype.contactPose.call({ p: { act: { k: 'serve' } } }, S, U, U);
    if (['stepin', 'lunge', 'sserve'].includes(name)) assert.equal(S.plant[0], m ? -1 : 1);
    if (['slide', 'dive'].includes(name)) assert(S.kneel > .5 && S.kside === (m ? -1 : 1));
    if (name === 'over2') assert(S.drop > 0 && S.pitch > 0);
    if (['cheer2', 'rally'].includes(name)) assert(S.solo[1].q0 && S.solo[-1].q1);
  }
}
