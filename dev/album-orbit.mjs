// node dev/album-orbit.mjs — run the card camera with a borrowed court and a
// simulated render failure. Verify that the card still owns its athlete.
import assert from 'node:assert/strict';
import * as THREE from '../js/vendor/three.module.min.js';
import { Booth } from '../js/album.js';
import { Mimic } from '../js/mimic.js';

const title = new THREE.Scene(), S = new THREE.Scene();
const g = new THREE.Group(), group = new THREE.Group();
title.add(g);
S.add(group);
const renderer = { info: { reset() {} }, setRenderTarget() {} };
let dist = Infinity;
const arena = { g, render(r, scene, cam) {
  assert.equal(r, renderer);
  assert.equal(group.parent, scene);
  assert.equal(g.parent, scene);
  dist = Math.min(dist, cam.position.z);
} };
const V = () => ({ value: new THREE.Vector4() });
const c = { group, shadow: { visible:false }, face:{apply(){}},
  fu:{uXe:V(), uSh:V(), uLook:V(), uFx:V(), uEP:V(), uMO:V()} };
const b = Object.assign(Object.create(Booth.prototype), { c, R:renderer, S });
for (const [width,height] of [[360,800],[720,720],[960,540]]) {
  for (const scale of [.94, 1, 1.11]) {
    c.scale = scale;
    const mi = new Mimic(c, { base:'calm' });
    b.orbit = {arena,scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(28,1,.08,90),
      x:0,z:5,shadow:true,mi};
    b.startOrbit(arena);
    let angle=0, blinks=0;
    for (let i=0;i<250;i++) {
      const before = mi.bl;
      b.frame(1/30,width,height);
      assert.equal(g.parent,title);
      assert.equal(group.parent,S);
      if (i<40) {
        assert.equal(b.orbit.yaw,.13);
        if (mi.bl>=0 && before<0) blinks++;
      }
      assert(b.orbit.yaw>=angle && b.orbit.yaw-angle<.135);
      angle=b.orbit.yaw;
    }
    assert.equal(blinks,1);
    assert(Math.abs(angle-.13-2*Math.PI)<1e-6);
    b.orbit.manual=true;
    b.orbit.yaw=-.68;
    b.frame(.033,width,height);
    assert.equal(b.orbit.yaw,-.68);
    b.startOrbit(arena);
    assert.equal(b.orbit.manual,false);
    assert.equal(b.orbit.t,0);
    b.orbit.arena={g,render(){throw Error('interrupted')}};
    assert.throws(()=>b.frame(.02,width,height),/interrupted/);
    assert.equal(g.parent,title);
    assert.equal(group.parent,S);
    b.stopOrbit();
    assert(c.shadow.visible);
  }
}
assert(dist>0,'camera must stay on the near side of the net');
console.log('9 portrait orbits, first blink, manual drag, replay and scene restoration OK');
