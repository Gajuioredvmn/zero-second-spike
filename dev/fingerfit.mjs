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
const lengths = [], reach = {flat:[], five:[], two:[], fist:[]};
for (const [key, d] of Object.entries(PLAYERS)) {
  const look = lookOf(key);
  const model = await loadModel(look.style);
  const c = new Character(model,look,kit,{height:d.h});
  // Both wrist ends must follow the twist helpers and the correct hand.
  const {position,aJ,aW,aX} = model.geo.attributes;
  const ends = [0,0];
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i), side=Number(x<0);
    if(aX.getX(i)!==20 || Math.abs(x)<.559) continue;
    assert.equal(aJ.getY(i),48+side);
    assert.equal(aJ.getZ(i),side?16:9);
    assert(aW.getZ(i)>.3 && Math.abs(aW.getY(i)+aW.getZ(i)-1)<1e-6);
    ends[side]++;
  }
  assert(ends.every(count=>count>0));
  lengths.push((FI[1].k[0]-c.bind[9].x+FI[1].L[2])*c.scale/d.h);
  for (const name of Object.keys(reach)) {
    const J=sign('0 bf.u.'+name+' bf.u.'+name+' @smile =99');
    strike(c,key,{J,t:1.15,cam:new THREE.Vector3(0,1.5,3)});
    for (const i of [0,1]) {
      const h = c.handPieces(i);
      if(name==='five') {
        // Looking at the palm with the fingers pointing right, the
        // left thumb is above the index. The right palm reverses that.
        const wrist=i?16:9;
        const up=new THREE.Vector3(0,0,i?-1:1).applyQuaternion(c.wq[wrist]);
        const y=piece=>h.b[piece].dot(up);
        const order=[14,8,9,10,11];
        for(let k=1;k<order.length;k++) assert((y(order[k-1])-y(order[k]))*(i?-1:1)>.012*c.scale,key);
      }
      for(const j of [0,1]) reach[name].push(h.a[j].distanceTo(h.b[j+8])/c.scale);
    }
  }
}
assert(Math.max(...lengths)-Math.min(...lengths)<.001);
for (const [name,values] of Object.entries(reach)) console.log(name,Math.min(...values),Math.max(...values));
console.log('Hand / height',Math.min(...lengths),Math.max(...lengths));
assert(Math.min(...reach.flat, ...reach.two) > .095);
assert(Math.max(...reach.fist) < .055);
