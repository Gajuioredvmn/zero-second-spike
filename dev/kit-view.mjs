// node dev/kit-view.mjs exercises the same motion recorder, skinned pose,
// player-specific collision lines and seek controls as dev/kit.html.
// FULL=1 also checks every individual practice clip.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character,loadModel } from '../js/figure.js';
import { lookOf,KITS } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { capture,rounds,drills,clubs,members,clubOf } from './kit-motion.js';
import { ShellView } from './kit-lines.js';
import { PLAYERS } from '../js/config.js';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(_,done)=>done(new THREE.Texture());
await loadMotion();
const camera=new THREE.PerspectiveCamera(),spin=['i_cannon','lefty','c_queen','f_dawn'];
const all=clubs.flatMap(members);
assert.deepEqual([...all].sort(),Object.keys(PLAYERS).sort());
const chosen=process.env.FULL?all:[...spin,'quick','han','i_wave','t_wake'];
let n=0,maxGap=0;
async function check(mode,key){
  const models={};
  for(const k of rounds[mode]?.keys||[key])models[k]=await loadModel(lookOf(k).style);
  const tape=await capture(mode,key,p=>{
    const id=clubOf(p.key);
    const c=new Character(models[p.key],lookOf(p.key),KITS[id],{height:p.d.h});
    c.view(1500,true);
    return c;
  });
  const overlay=new ShellView(tape);
  try{
    const mark=tape.tc, tag=mode+' '+(key||tape.keys[0].key), miss=mode==='miss';
    const attack=mode==='spike'||mode==='tip';
    assert(mark>0 && mark<tape.f.at(-1).t,tag);
    let before;
    for(const t of [0,mark,tape.f.at(-1).t,mark-.104,mark+.012,mark]){
      tape.show(t,camera);
      const xyz=tape.ball.m.position;
      assert(tape.ch.every(c=>c.B.every(Number.isFinite))&&Number.isFinite(xyz.length()),tag);
      const hits=tape.distances();
      if(t!==mark){
        if(attack&&Math.abs(t-mark)<.12)
          assert(Math.max(...overlay.show(hits))<40,tag+' hand on approach or release');
        continue;
      }
      const wrists=overlay.show(hits);
      assert(wrists.every(Number.isFinite));
      if(mode==='stand'){
        assert(wrists.every(v=>v>=4&&v<=24),tag+' knees '+wrists);
        assert.equal(tape.f.length,125,tag+' last step missing');
      }
      if(mode==='dive'){
        const c=tape.rigs[0];
        assert(c.wp[9].distanceTo(c.wp[16])<.06*c.scale,tag+' split clasp');
        assert(Math.max(...wrists)<48,tag+' wrist angles '+wrists);
      }
      if(rounds[mode]&&!miss)assert(Math.max(...wrists)<22,tag+' '+wrists);
      if(attack){
        const k=tape.keys[0].d.lefty?0:1;
        assert.equal(hits[0].hand,k,tag+' striking hand');
        assert(wrists[k]<20,tag+' '+wrists);
        if(mode==='tip')assert(hits[0].piece>=8&&hits[0].piece<=11,tag+' finger pad '+hits[0].piece);
      }

      for(const lines of mode==='stand'?[overlay.palms]:[overlay.shirt,overlay.arms,overlay.palms,overlay.sphere]){
        const end=lines.geom.drawRange.count;
        assert(end>0&&end<lines.p.count&&lines.p.array.subarray(0,end*3).every(Number.isFinite),tag);
      }
      const d=hits[0].gap;
      if(miss){
        assert.equal(tape.owner,-1);
        assert(tape.defense&&hits.every(h=>h.gap>.05)&&Math.abs(xyz.z)<.002&&!overlay.dot.visible,tag);
      }else{
        assert.equal(tape.owner,0);
        assert(Math.abs(d)<.004&&(mode==='stand'||overlay.dot.visible),tag+' '+d);
        maxGap=Math.max(maxGap,Math.abs(d));
        if(rounds[mode]){
          assert.equal(tape.kind,rounds[mode].result||mode);
          assert(hits[1].gap>.01&&tape.meet.eventPos.distanceTo(xyz)<.005,tag);
        }
      }
      if(before){
        assert(before.pos.distanceTo(xyz)<1e-6&&Math.abs(before.gap-d)<1e-6,tag+' changed on rewind');
        assert(before.q.angleTo(tape.ball.q)<.0001,tag+' ball panels changed on rewind');
      }
      before={pos:xyz.clone(),gap:d,q:tape.ball.q.clone()};
    }
    if(mode==='serve'){
      const fast=tape.f.filter(f=>Math.abs(f.whirl.w)>.01);
      assert.equal(fast.length>0,spin.includes(key),tag);
    }
    n++;
  }finally{overlay.dispose();tape.dispose();}
}
for(const mode of Object.keys(rounds))await check(mode);
for(const key of chosen)for(const mode of Object.keys(drills))await check(mode,key);
console.log('Contact viewer OK',n,'sequences, maximum gap',(maxGap*1000).toFixed(2),'mm');
