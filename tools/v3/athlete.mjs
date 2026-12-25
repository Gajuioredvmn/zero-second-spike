// node tools/v3/athlete.mjs > /tmp/athlete.json
import { readFile } from 'node:fs/promises';
import * as THREE from '../../js/vendor/three.module.min.js';
import { Character, loadModel, BN } from '../../js/figure.js';
import { lookOf } from '../../js/looks.js';
globalThis.fetch = async path => ({
  json: async () => JSON.parse(await readFile(new URL('../../' + path, import.meta.url))),
});
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
const look = lookOf('quick'), model = await loadModel(look.style);
const c = new Character(model,look,{k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')});
const pack = (g,n) => {
  const {position,aJ,aW,aX} = g.attributes;
  return {p:Array.from(position.array.slice(0,n*3)),j:Array.from(aJ.array.slice(0,n*4)),
    w:Array.from(aW.array.slice(0,n*4)),x:aX && Array.from(aX.array.slice(0,n*4)),ix:Array.from(g.index.array)};
};
const count = Math.min(...model.hair.index.array);
// The current court kit already includes the fitted body and the hand
// graft. Bake the rest drape only. Dynamic support stays on the rig.
const body=pack(model.geo,model.geo.attributes.position.count);
for (let i=0;i<count;i++) {
  const part=body.x[i*4];
  if (part<28 || part>30) continue;
  const [x,y,z]=body.p.slice(i*3,i*3+3);
  const cloth=THREE.MathUtils.clamp((1.23-y)/.25,0,1);
  body.p[i*3]=x*(c.jerseyStretch(y,z)-.119*c.waistTaper(y)+.014*cloth);
  body.p[i*3+1]=y+.003*cloth;
  body.p[i*3+2]=z*(1-.074*c.waistTaper(y)+.030*cloth)+c.jerseyFront(x,y)*THREE.MathUtils.smoothstep(z,.015,.065);
}
console.log(JSON.stringify({court:true,profile:model.h.fit,bind:Array.from(model.geo.attributes.position.array.slice(0,count*3)),j:model.h.j,par:c.par,names:Object.keys(BN),count,body,face:pack(c.face.geo,c.face.pos.count)}));
