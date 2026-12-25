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
  // Raise and turn the arm under a moving clavicle. The two rendered
  // surfaces share a pivot and the corrective lift ends at the elbow.
  for (let step=0; step<=32; step++) {
    const angle=step*Math.PI/32;
    c.q[3].setFromEuler(new THREE.Euler(.35, -.52, .26));
    for (const [a,side] of [[7,1],[14,-1]]) {
      c.q[a-1].setFromAxisAngle(new THREE.Vector3(0,0,side),.3*step/32);
      c.q[a].setFromEuler(new THREE.Euler(Math.sin(angle)*1.3, .15, side*(angle-1.57), 'ZYX'));
    }
    c.fk();
    const hands=[c.wp[9].clone(),c.wp[16].clone()];
    c.upload();
    for (const [a,shelf] of [[7,40],[14,41]]) {
      const socket=project(shelf,c.bind[a]);
      assert(socket.distanceTo(project(a,c.bind[a])) < 1e-6, key+' shoulder seam');
      assert(project(a,c.bind[a+1]).distanceTo(c.wp[a+1]) < 1e-6, key+' elbow seam');
      assert(project(a+1,c.bind[a+2]).distanceTo(hands[shelf-40]) < 1e-6, key+' wrist');
    }
  }
  if (key==='quick') {
    const hair=m.hair;
    for (const i of hair.index.array)
      assert(hair.attributes.position.getZ(i)>-.19, 'long extensions on bob');
    // Jog toward the baseline, then brake and turn. Allow a little bounce.
    let bounce=0;
    for(let i=0;i<80;i++){
      c.root.z=Math.min(i,36)*.065;
      c.q[5].setFromEuler(new THREE.Euler(.32+.09*Math.sin(i*.35), i>36 ? (i-36)*.07 : 0, 0));
      c.fk();
      c.tuftSway(1/60,0,-9.81,0);
      for (const d of c.u.uSw.value) bounce=Math.max(bounce,d.length());
    }
    assert(bounce>.003 && bounce<.020, 'hair tip excursion '+bounce);
  }
}
console.log('Rest lengths, joint continuity and hair roots OK',Object.keys(PLAYERS).length);
