// Run the real player rig without a GPU. Only texture loading is stubbed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();

import { PLAYERS } from '../js/config.js';
import { strike } from '../js/snap.js';
import { sign } from '../js/signs.js';
import { FI } from '../js/hand.js';
const kit={k:Array(8).fill("#ffffff"), s:Array(3).fill("#ffffff")};
const lengths = [], reach = {flat:[], two:[], fist:[]};
for (const [key, d] of Object.entries(PLAYERS)) {
  const look = lookOf(key);
  const c = new Character(await loadModel(look.style),look,kit,{height:d.h});
  lengths.push((FI[1].k[0]-c.bind[9].x+FI[1].L[2])*c.scale/d.h);
  for (const name of Object.keys(reach)) {
    const J=sign('0 bf.u.'+name+' bf.u.'+name+' @smile =99');
    strike(c,key,{J,t:1.15,cam:new THREE.Vector3(0,1.5,3)});
    for (const i of [0,1]) {
      const h = c.handPieces(i);
      for(const j of [0,1]) reach[name].push(h.a[j].distanceTo(h.b[j+8])/c.scale);
    }
  }
}
assert(Math.max(...lengths)-Math.min(...lengths)<.001);
for (const [name,values] of Object.entries(reach)) console.log(name,Math.min(...values),Math.max(...values));
console.log('Hand / height',Math.min(...lengths),Math.max(...lengths));
assert(Math.min(...reach.flat, ...reach.two) > .095);
assert(Math.max(...reach.fist) < .055);
