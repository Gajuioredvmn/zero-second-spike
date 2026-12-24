// Run the real player rig without a GPU. Only texture loading is stubbed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
import { PLAYERS } from '../js/config.js';
const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
for (const [key,d] of Object.entries(PLAYERS)) {
  const look = lookOf(key), m = await loadModel(look.style);
  const c = new Character(m,look,kit,{height:d.h});
  assert(m.h.fit, key + ' missing Blender profile');
  c.hip.copy(c.bind[0]).multiplyScalar(c.scale);
  c.fk();
  c.upload();
  const project = (i,p) => {
    const v = new THREE.Vector3();
    for (let k=0;k<3;k++) {
      const j = 12*i+4*k;
      v.setComponent(k,c.B[j]*p.x+c.B[j+1]*p.y+c.B[j+2]*p.z+c.B[j+3]);
    }
    return v;
  };
  // The wrist, elbow and hair roots must meet the adjacent segment despite
  // the different scale on either side of each joint.
  for (const b of [8,9,15,16,...m.h.ch.flatMap(chain => chain.b)]) {
    assert(project(c.par[b],c.bind[b]).distanceTo(c.wp[b]) < .00001, key+' joint '+b);
  }
  const width = c.wp[7].distanceTo(c.wp[14])/d.h;
  const reach = c.wp[9].distanceTo(c.wp[16])/d.h;
  assert(width > .17 && width < .19 && reach > .68 && reach < .75, key);
  assert(c.headFit > .8 && c.headFit < .95);
}
console.log('Rest lengths, joint continuity and hair roots OK',Object.keys(PLAYERS).length);
