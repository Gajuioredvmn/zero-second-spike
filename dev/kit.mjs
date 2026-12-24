// node dev/kit.mjs — real mesh data, no GPU.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { displayBall } from '../js/contact.js';
import { Replay } from '../js/replay.js';

globalThis.fetch = async path => ({
  json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))),
});
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
const look = lookOf('ace'), model = await loadModel(look.style);
const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
const c = new Character(model, look, kit);
for (const px of [1000, 110, 900]) {
  c.view(px, true);
  const [body, shirt] = [c.body.geometry, c.uniform.geometry];
  const original = c.hi ? model.torso : model.low;
  assert.equal(body.index.count + shirt.index.count, original.index.count);
  assert.equal(body.attributes.position, shirt.attributes.position);
  const { aX, aDrape } = shirt.attributes;
  const zones = new Set(), neckline = new Set();
  for (const g of [body, shirt]) {
    for (let i = 0; i < g.index.count; i += 3) {
      const v = g.index.getX(i);
      assert.equal([1, 2, 10, 11].includes(aX.getX(v)), g === shirt);
      if (g === shirt) zones.add(aDrape.getW(v));
      if (aDrape.getY(v) < -.023 && aDrape.getZ(v) > .017 && aDrape.getW(v) === 3) {
        neckline.add(aX.getX(v));
      }
    }
  }
  assert.deepEqual(neckline, new Set([0, 1, 10]), "V neck, facing and neck bridge");
  assert.deepEqual(zones, new Set([0, 1, 2, 3]));
  c.view(px, false);
  assert(!c.body.visible && !c.uniform.visible);
}
c.hip.copy(c.bind[0]).multiplyScalar(c.scale);
c.fk();
c.sway(1 / 60);
c.upload();
const rep = new Replay(new Map([[{ s: 1 }, c]]));
const clothX = c.cloth.x;
const finger = c.u.uFg.value[0];
finger.x = .2;
const far = { x: 8, y: 2, z: 1 };
rep.record(0, { ...far, contact: true });
finger.x = .8;
c.cloth.set(.7, 1.2, 1.1);
rep.record(.1, far);
assert.equal(rep.f[0].cloth[0].x, clothX);
assert.deepEqual(rep.f[1].cloth[0], c.cloth);
for (let i = 2; i < 12; i++) rep.record(i / 10, {});
assert(rep.start(rep.keys[0], .4, 'stuff', 1));
rep.t = .05;
const ball = {};
assert(rep.update(0, new THREE.PerspectiveCamera(), ball));
assert.equal(finger.x, .5);
assert(ball.contact);
assert.equal(ball.x, far.x);
// Interpolating two clear samples can put a ball inside a forearm.
const middle = c.wp[8].clone().lerp(c.wp[9], .5);
Object.assign(rep.f[0], middle);
Object.assign(rep.f[1], middle);
rep.f[0].z -= .3;
rep.f[1].z += .3;
assert(rep.update(0, new THREE.PerspectiveCamera(), ball));
assert(middle.distanceTo(ball) >= .105 + .034 * c.scale);
assert(rep.rigs[0].wp[9].distanceTo(c.wp[9]) < .00001);
// Opposing blockers can hold the ball between two nearly parallel arms.
const arm = x => {
  const wp = Array.from({ length: 28 }, () => new THREE.Vector3(x, 1, -1));
  wp[8].z = -.2;
  wp[9].z = .2;
  return { wp, scale: 1, handPieces: () => ({ a: [] }) };
};
const trapped = Object.freeze({ x: 0, y: 1, z: 0 });
const out = displayBall(trapped, [arm(-.09), arm(.09)]);
for (const x of [-.09, .09]) assert(Math.hypot(out.x - x, out.y - 1) >= .139);
assert(out.contact);
console.log('Jersey triangles, both cuffs, waist, LOD, visibility and replay OK');
