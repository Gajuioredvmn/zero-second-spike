// node dev/kit.mjs — real mesh data, no GPU.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, courtDepth, loadModel } from '../js/figure.js';
import { PLAYERS, lookOf } from '../js/looks.js';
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
  const tags=new Set(), hems=new Set();
  for (const g of [body, shirt]) {
    for (let i = 0; i < g.index.count; i += 3) {
      const v = g.index.getX(i);
      const tag=aX.getX(v);
      assert.equal([1,2,10,11,21,22,23,24,25,26,27,28,29,30,31,32,33].includes(tag),g===shirt);
      if(g===shirt)tags.add(tag);
      if(tag===30 && g.attributes.position.getY(v)>1.30)neckline.add(tag);
      if(tag>=28 && tag<=30 && aDrape.getY(v)>.001)hems.add(tag);
      if (g === shirt) zones.add(aDrape.getW(v));
      if (aDrape.getY(v) < -.023 && aDrape.getZ(v) > .017 && aDrape.getW(v) === 3) {
        neckline.add(aX.getX(v));
      }
    }
  }
  if(c.court){
    // Turning the head must never pull the jersey up over the chin.
    // A triangle spanning arm and chest used to tear on overhead strokes.
    const {aJ,aW,position}=shirt.attributes;
    let caps=0;
    for (const g of [body,shirt]) for(let i=0;i<g.index.count;i+=3){
      let arm=false, chest=false;
      for(let k=0;k<3;k++){
        const v=g.index.getX(i+k), tag=aX.getX(v);
        if(position.getY(v)<1.23) continue;
        for(let j=0;j<4;j++){
          if(!aW.array[4*v+j]) continue;
          const bone=aJ.array[4*v+j];
          if(tag>=28&&tag<=30) {
            const x=position.getX(v);
            const shelf=Math.abs(x)>.066 && (bone===(x>0?40:41));
            assert(bone<=3||shelf,'binding must follow ribs or same-side shoulder shelf');
          }
          if(tag!==20)continue;
          if(bone===7||bone===14)arm=true;
          if(bone<=5)chest=true;
        }
      }
      assert(!(arm&&chest),'triangle stretched across shoulder');
      if(arm)caps++;
    }
    assert(caps>0);
    assert(neckline.has(30) && hems.has(30),'separate neckline and flexible hem');
    for(const part of [21,25,28,30,31,32])assert(tags.has(part),'kit panel '+part);
  }else{
  assert.deepEqual(neckline, new Set([0, 1, 10]), "V neck, facing and neck bridge");
  assert.deepEqual(zones, new Set([0, 1, 2, 3]));
  }
  c.view(px, false);
  assert(!c.body.visible && !c.uniform.visible);
}
c.hip.copy(c.bind[0]).multiplyScalar(c.scale);
c.fk();
c.sway(1 / 60);
c.upload();
// An abrupt take-off and landing must use the supported range without
// changing fitted depth, drifting, or ringing while the player is at rest.
if(c.court){
  const depth=c.fit.x, rest=c.restFit, y=c.wp[2].y;
  assert.equal(depth,courtDepth(look));
  const lineup=Object.keys(PLAYERS).map(key=>lookOf(key)).sort((a,b)=>a.chestDepth-b.chestDepth);
  let prev=0;
  for (const player of lineup) {
    const d=courtDepth(player);
    assert(d>.02 && d<.055 && d>=prev);
    prev=d;
  }
  assert(courtDepth(lookOf('quick'))>.025);
  assert.equal(courtDepth({}),0);
  assert.equal(c.jerseyDepth(rest),depth);
  assert.equal(c.jerseyDepth(1.43),0);
  assert.equal(c.jerseyDepth(1.03),0);
  let high=0, low=0;
  for(let i=0;i<140;i++){
    c.wp[2].y=y+c.scale*(i<12 ? i*.07 : i<24 ? (24-i)*.07 : 0);
    c.updateFit(1/60);
    const delta=c.fit.y-rest;
    assert.equal(c.fit.x,depth);
    assert(Math.abs(delta)<=.020001);
    high=Math.max(high,delta);
    low=Math.min(low,delta);
  }
  assert(high>.019 && low<-.019, JSON.stringify({high,low}));
  assert(Math.abs(c.fit.y-rest)<.00001);
}
// Probe the actual tessellated front rather than just the displacement.
// An already convex base mesh can cancel the relief between the crests.
function frontSection(rig, px) {
  rig.view(px, true);
  const {index, attributes:{position, aX}} = rig.uniform.geometry;
  const y=rig.restFit+.014, ray=new THREE.Ray(), hit=new THREE.Vector3();
  ray.direction.set(0,0,-1);
  const tri=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
  const xs=[-.115,-.07,0,.07,.115], z=xs.map(()=>-Infinity);
  for(let i=0;i<index.count;i+=3){
    const tag=aX.getX(index.getX(i));
    if(tag<28 || tag>30) continue;
    for(let j=0;j<3;j++) tri[j].fromBufferAttribute(position,index.getX(i+j));
    if(tri.every(v=>v.y>y)||tri.every(v=>v.y<y)||tri.every(v=>v.z<=0)) continue;
    for(const v of tri) {
      const {x,y,z}=v;
      v.z+=rig.jerseyFront(x,y)*THREE.MathUtils.smoothstep(z,.015,.065);
      v.x*=rig.jerseyStretch(y,z);
    }
    xs.forEach((x,j)=>{
      ray.origin.set(x,y,1);
      if(ray.intersectTriangle(...tri,false,hit)) z[j]=Math.max(z[j],hit.z);
    });
  }
  assert(z.every(Number.isFinite));
  return Math.min(z[1]-Math.max(z[0],z[2]),z[3]-Math.max(z[4],z[2]));
}
for(const key of Object.keys(PLAYERS)){
  const player=lookOf(key);
  const rig=new Character(await loadModel(player.style),player,kit);
  const near=frontSection(rig,1000), far=frontSection(rig,110);
  assert(Math.min(near,far)>.005, key+' front panel lost its two crests');
  assert(Math.abs(near-far)<.002, key+' front panel popped across LOD');
  rig.free();
}
const rep = new Replay(new Map([[{ s: 1 }, c]]));
const clothX = c.cloth.x;
c.tug.set(.7, 0);
const finger = c.u.uFg.value[0];
finger.x = .2;
const far = { x: 8, y: 2, z: 1 };
rep.record(0, { ...far, contact: true });
finger.x = .8;
c.tug.set(0, -.9);
c.cloth.set(.7, 1.2, 1.1);
rep.record(.1, far);
assert.equal(rep.f[0].tug[0].x, .7);
assert.equal(rep.f[1].tug[0].y, -.9);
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
