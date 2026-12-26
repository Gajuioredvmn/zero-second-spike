// Run the real player rig without a GPU. Only texture loading is stubbed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel, segseg } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();
const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
import { dialogueTrack } from '../js/comic.js';
import { strike, vec } from '../js/snap.js';
import { STORIES } from '../js/stories.js';
import { PLAYERS, FLAIR } from '../js/config.js';

const styles = new Set();
for (const key of Object.keys(PLAYERS)) {
  assert(FLAIR[key], key);
  styles.add(JSON.stringify(FLAIR[key]));
}
assert.equal(styles.size, Object.keys(PLAYERS).length);
let count = 0, max = 0;
for (const story of Object.values(STORIES)) {
  const pair = story.p[0].who.map(q=>q.k);
  const duration = story.p.reduce((sum,panel)=>sum+panel.duration,0);
  for(const panel of story.p) {
    assert.deepEqual(panel.who.map(q=>q.k),pair);
    assert.equal(panel.bg,story.p[0].bg);
    assert(panel.say[0].t && panel.who[panel.say[0].w]);
  }
  const players = await Promise.all(story.p[0].who.map(async (q,j)=>{
    const look = lookOf(q.k);
    const c = new Character(await loadModel(look.style), look, kit, {height:PLAYERS[q.k].h});
    const J = dialogueTrack(story,j);
    const a = strike(c, q.k, {...q, J, t:.36, at:vec(...q.at)});
    const initial = [9,16].map(id=>c.wp[id].clone());
    return {q,c,a,initial,faces:new Set(),travel:0};
  }));
  const u=vec(), v=vec();
  let gap=Infinity;
  for (let i=0; i<=duration*60; i++) {
    for (const [j,actor] of players.entries()) {
      const {q,a,c,initial,faces}=actor;
      const eye=a.card.at.wp[5], k=1-Math.exp(-6/60);
      eye.lerp(players[1-j].c.wp[5],k);
      eye.y+=.05*k;
      if (i) a.update(.66+i/60, 1/60, 1/60, a.m, {x:0,y:1.5,z:5});
      faces.add(a.mi.name);
      actor.travel=Math.max(actor.travel,...initial.map((v,j)=>v.distanceTo(c.wp[j?16:9])));
      a.wristCap(12,12);
      c.upload();
      for (const h of [9,16]) {
        const arm = c.wp[h].clone().sub(c.wp[h-1]);
        const palm = new THREE.Vector3(h===9?1:-1,0,0).applyQuaternion(c.wq[h]);
        const angle = arm.angleTo(palm)*180/Math.PI;
        assert(angle<=24.001, q.k+' '+angle);
        max = Math.max(max, angle);
        count++;
      }
    }
    // Check all four cross-player hand pairs at the actual staggered times.
    const [left,right]=players.map(({c})=>[c.handPieces(0),c.handPieces(1)]);
    for(const L of left) for(const R of right) {
      if (L.a[0].distanceToSquared(R.a[0])>.30**2) continue;
      for(let n=0;n<L.a.length;n++) for(let m=0;m<R.a.length;m++)
        gap=Math.min(gap,segseg(L.a[n],L.b[n],R.a[m],R.b[m],u,v)-L.r[n]-R.r[m]);
    }
  }
  assert(gap>=0, story.t+' hand gap '+gap);
  for(const [j,{q,c,travel,faces}] of players.entries()){
    assert(travel>.16, q.k+" gesture travel "+travel);
    for(const panel of story.p) assert(faces.has(panel.who[j].f), q.k+' missing '+panel.who[j].f);
    c.free();
  }
}
console.log(styles.size,'styles,',count,'wrist samples, max degrees',max);
