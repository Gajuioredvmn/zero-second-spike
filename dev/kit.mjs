// node dev/kit.mjs — real mesh data, no GPU.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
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
  const zones = new Set();
  for (const g of [body, shirt]) {
    for (let i = 0; i < g.index.count; i += 3) {
      const v = g.index.getX(i);
      assert.equal([1, 2, 10, 11].includes(aX.getX(v)), g === shirt);
      if (g === shirt) zones.add(aDrape.getW(v));
    }
  }
  assert.deepEqual(zones, new Set([0, 1, 2, 3]));
  c.view(px, false);
  assert(!c.body.visible && !c.uniform.visible);
}
const rep = new Replay(new Map([[{ s: 1 }, c]]));
rep.record(0, {});
c.cloth.set(.7, 1.2, 1.1);
rep.record(.1, {});
assert.equal(rep.f[0].cloth[0].x, 1);
assert.deepEqual(rep.f[1].cloth[0], c.cloth);
console.log('Jersey triangles, both cuffs, waist, LOD, visibility and replay OK');
