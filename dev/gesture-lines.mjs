// Run with node dev/gesture-lines.mjs. Check the same grip, face and
// reduced court mesh used by the live director and the album.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { mesh_ } from '../js/hand.js';
import { HANDS } from '../js/signs.js';
import { shape, test } from './hand/pen.mjs';
import { cardOf } from '../js/own.js';
import { Animator } from '../js/anim.js';
import { PLAYERS } from '../js/config.js';

globalThis.fetch = async path => ({json: async () => JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load = (_,done) => done(new THREE.Texture());
const figure=await loadModel(lookOf('quick').style);
const kit=await (await fetch('assets/athlete.json')).json();
assert.deepEqual(figure.h.j[7],kit.shoulder,'body fit must survive resampling the hands');
const H=mesh_();
for (const indices of [H.I,H.LO]) {
  assert(indices.every(i=>i>=0 && i<H.P.length));
  for(let part=0;part<=6;part++) assert(indices.some(i=>H.T[i]===part));
}
assert(H.P.every(v=>v.every(Number.isFinite)) && H.N.every(v=>v.every(Number.isFinite)));
const count=g=>{
  const {aX,position}=g.attributes;
  let n=0;
  for (const i of g.index.array) if (aX.getX(i)===0 && Math.abs(position.getX(i))>.57) n++;
  return n;
};
const near=count(figure.geo),far=count(figure.low);
assert(far>0 && far<near/2);
for (const [name,hand] of Object.entries(HANDS)) {
  const {g,r,d}=shape(hand);
  for (const [pair,depth] of Object.entries(test(g,r,d))) assert(depth<1,name+' '+pair+' '+depth+'mm');
}
console.log(Object.keys(HANDS).length,'signs checked, hand indices near',near,'far',far);
for (const [key,d] of Object.entries(PLAYERS)) {
  const p={key,d,act:{k:'joy'},team:0};
  const m={state:'point',stT:0,lastWin:0};
  let seen;
  const mi={set(){},update(dt,near,expression){seen=expression}};
  const a=Object.assign(Object.create(Animator.prototype),{p,m,mi,c:{},court:true,seed:.31,left:!!d.lefty});
  for(const suffix of [...Array.from({length:24},(_,i)=>'ack'+i),'encore13','photo0']) {
    const nm=key+':'+suffix, J=cardOf(nm);
    a.card={nm,J,t0:2,T:J.T};
    for(const [u,face] of J.e) {
      a.S={drop:0};
      a.play(a.S,a.card,J,u+.01);
      a.face(2+u+.01,1/60);
      assert.equal(seen,face,nm+' at '+u);
    }
  }
}
console.log(Object.keys(PLAYERS).length,'players keep their timed expressions during point celebrations');
