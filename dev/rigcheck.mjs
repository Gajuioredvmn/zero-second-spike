// Run the existing lab's collision checks directly on the rig without a browser.
// node dev/rigcheck.mjs fingercheck   (also jerseycheck, armcross and flips)
import fs from 'node:fs';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import * as looks from '../js/looks.js';

const name = process.argv[2];
if (!['fingercheck','jerseycheck','armcross','flips'].includes(name)) throw Error('Unknown rig check');
globalThis.fetch = async path => ({ json: async () => JSON.parse(await fs.promises.readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
const kit = { k:Array(8).fill('#ffffff'), s:Array(3).fill('#ffffff') };
const C = [];
Object.assign(globalThis, {
  THREE, C, window:globalThis, clear:()=>{ C.length=0; },
  async make(style,look,kit,opt) {
    const c = new Character(await loadModel(style),look,kit,opt);
    c.hip.copy(c.bind[0]).multiplyScalar(c.scale);
    c.fk(); c.sway(1/60); c.upload();
    return C.push(c)-1;
  }
});
// The lab scripts use the browser's absolute /game/ URLs and print shirt
// numbers to a canvas. Neither changes the rig.
const src = fs.readFileSync(new URL('./extra/'+name+'.js',import.meta.url),'utf8')
  .replaceAll("'/game/js/", "'../js/").replace("await import('../js/looks.js')", 'looks');
const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
await new AsyncFunction('p','fs','looks',src)({evaluate:(fn,arg)=>fn(arg)},fs,{...looks,kitOf:()=>kit});
