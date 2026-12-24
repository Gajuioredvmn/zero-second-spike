// node tools/v3/athlete.mjs > /tmp/athlete.json
import { readFile } from 'node:fs/promises';
import * as THREE from '../../js/vendor/three.module.min.js';
import { Character, loadModel, BN } from '../../js/figure.js';
import { lookOf } from '../../js/looks.js';
globalThis.fetch = async path => ({
  json: async () => path.endsWith('athlete.json') ? null : JSON.parse(await readFile(new URL('../../' + path, import.meta.url))),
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
console.log(JSON.stringify({j:model.h.j,par:c.par,names:Object.keys(BN),count,body:pack(model.geo,model.geo.attributes.position.count),face:pack(c.face.geo,c.face.pos.count)}));
