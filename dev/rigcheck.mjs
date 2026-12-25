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
// CARDS=ace:photo0,setter:photo2 limits the same checks to changed cards.
// ENCORE=all for every new card, or ENCORE=sample for a smaller set
// covering every player and every ordered transition between arm poses.
if(process.env.ENCORE){
  const {MINE,cardOf}=await import('../js/own.js');
  const {ENCORE}=await import('../js/encore.js');
  const all=process.env.ENCORE==='all';
  const pending=new Set(), players=new Set(), candidates=[];
  for (const key of Object.keys(MINE)) {
    MINE[key]=all?ENCORE[key]:[];
    if(all)continue;
    players.add(key);
    for(const id of ENCORE[key]) {
      const poses=cardOf(id).k.map(q=>q[2]);
      const cuts=poses.slice(1).map((q,i)=>JSON.stringify([poses[i].a,poses[i].b,q.a,q.b]));
      candidates.push({id,key,cuts});
      cuts.forEach(c=>pending.add(c));
    }
  }
  while(pending.size||players.size){
    let best=0,next;
    for(const q of candidates){
      const n=q.cuts.filter(c=>pending.has(c)).length+(players.has(q.key)?2:0);
      if(n>best){best=n;next=q;}
    }
    MINE[next.key].push(next.id);
    players.delete(next.key);
    next.cuts.forEach(c=>pending.delete(c));
  }
}
const cards = process.env.CARDS?.split(',');
if (cards) {
  const { MINE } = await import('../js/own.js');
  for (const id of cards) if (!Object.values(MINE).some(list => list.includes(id))) throw Error('Unknown card ' + id);
  for (const key in MINE) {
    MINE[key] = MINE[key].filter(id => cards.includes(id));
    if (!MINE[key].length) delete MINE[key];
  }
}
const src = fs.readFileSync(new URL('./extra/'+name+'.js',import.meta.url),'utf8')
  .replaceAll("'/game/js/", "'../js/").replace("await import('../js/looks.js')", 'looks');
const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
await new AsyncFunction('p','fs','looks',src)({evaluate:(fn,arg)=>fn(arg)},fs,{...looks,kitOf:()=>kit});
