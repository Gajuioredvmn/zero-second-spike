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
const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
import { sign } from '../js/signs.js';
import { strike } from '../js/snap.js';
import { STORIES } from '../js/stories.js';
import { PLAYERS, FLAIR } from '../js/config.js';

const styles = new Set();
for (const key of Object.keys(PLAYERS)) {
  assert(FLAIR[key], key);
  styles.add(JSON.stringify(FLAIR[key]));
}
assert.equal(styles.size, Object.keys(PLAYERS).length);
let count = 0, max = 0;
for (const story of Object.values(STORIES)) for (const panel of story.p) {
  for (const q of panel.who) {
    const look = lookOf(q.k);
    const c = new Character(await loadModel(look.style), look, kit, { height: PLAYERS[q.k].h });
    const J = sign(q.s + ' @' + (q.f || 'calm') + ' =99');
    const t = Math.max(.55, (q.t ?? 1.2) - .50);
    const a = strike(c, q.k, { ...q, J, t, face:q.f, at:'cam' });
    for (let i=0; i<=24; i++) {
      if (i) for (let j=1; j<=5; j++) a.update(t+.3+((i-1)*5+j)/60, 1/60, 1/60, a.m, {x:0,y:1.5,z:5});
      a.wristCap(12,12);
      for (const h of [9,16]) {
        const arm = c.wp[h].clone().sub(c.wp[h-1]);
        const palm = new THREE.Vector3(h===9?1:-1,0,0).applyQuaternion(c.wq[h]);
        const angle = arm.angleTo(palm)*180/Math.PI;
        assert(angle<=24.001, q.k+' '+angle);
        max = Math.max(max, angle);
        count++;
      }
    }
  }
}
console.log(styles.size,'styles,',count,'wrist samples, max degrees',max);
