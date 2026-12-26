// Scoring and high fives use the live face rig. Inspect the morph targets,
// ignoring glow, eye sparkle, timing and the identity of the player.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Animator } from '../js/anim.js';
import { Character, loadModel } from '../js/figure.js';
import { Film } from '../js/film.js';
import { Match } from '../js/sim.js';
import { MOODS, pointSmile } from '../js/mimic.js';
import { PLAYERS } from '../js/config.js';
import { lookOf } from '../js/looks.js';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(url,done)=>done(new THREE.Texture());
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
for (const mood of Object.values(MOODS)) assert(!mood.EYE_Extra && !mood.X_EyeExtra_On);
const tested=new Set();
for (const away of ['iron','bolt','crown']) {
  const six=away==='bolt' ? ['setter','tang','quick','xia','ace','han'] : undefined;
  const m=new Match({away,seed:1,six});
  for (const p of m.players) {
    if(tested.has(p.key))continue;
    const seen=new Set(), look=lookOf(p.key);
    const c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
    const team=p.team, g={m:{players:[p]},an:new Map()};
    let memo={}, a;
    p.on=true;
    for(let n=0;n<100;n++) {
      // Start another short match with the serialized film history.
      if(n%9===0){
        memo=JSON.parse(JSON.stringify(memo));
        a=new Animator(c,p);
        a.m=m; a.S={look:0}; a.near=1;
        g.an.set(p,a);
      }
      const film=new Film(g,null,memo);
      m.state='point'; m.lastWin=team; m.stT=(n%9)*10;
      p.act={k:'joy',star:true,t0:m.stT+.12};
      film.mourn(1-team);
      a.face(m.stT+.28,.05);
      assert.equal(memo.smiles[p.key]??0,n);
      a.face(m.stT+1.12,.08);
      assert.deepEqual(a.smile,pointSmile(p.key,n));
      const shape=JSON.stringify(Object.entries(a.smile).filter(([k])=>/^(EYE|MTH|BRW|JAW)/.test(k)));
      assert(!seen.has(shape),p.key+' duplicate at '+n);
      seen.add(shape);
      assert.equal(c.fu.uXe.value,0);
      assert(Object.values(c.face.live).flat().every(Number.isFinite));
      // A transition to a high five is still the same moment.
      p.act={k:'five',t0:m.stT+1.3};
      a.face(m.stT+1.36,.05);
      assert.equal(memo.smiles[p.key],(n+1)%100);
    }
    assert.equal(seen.size,100);
    a.face(m.stT+2,.05);
    assert.equal(memo.smiles[p.key],1);
    a.card={t0:m.stT+2,T:2,J:{paired:true}};
    a.face(m.stT+3.5,.05);
    assert.equal(memo.smiles[p.key],1);
    a.card=null;
    m.lastWin=1-team;
    a.face(m.stT+3.6,.05);
    assert.equal(memo.smiles[p.key],1);
    tested.add(p.key);
  }
}
assert.deepEqual(tested,new Set(Object.keys(PLAYERS)));
console.log(tested.size,'players, 100 unique brow/eye/mouth pairings each, both sides, no XD, skipped/paired reactions preserved');
