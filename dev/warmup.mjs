import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
import { Match } from '../js/sim.js';
import { PLAYERS, TEAMS } from '../js/config.js';
import { preparation,warmUp } from '../js/rest-cues.js';

// Check complete rotations too. A real line-up is much shorter than
// six beats. There must be no snap when an arm changes its next target.
for(const key in PLAYERS)for(const seed of [0,.29,.5,.97]){
  const seen=new Set();
  for(let i=0;i<6;i++){
    for(const u of [.01,1.61,3.71]){
      const state={drop:0};
      warmUp({key},3.72*i+u,1,false,seed,state);
      seen.add(state.warm);
      for(const arm of Object.values(state.solo)){
        assert(arm.q0 && arm.q1,key);
        if(u!==1.61)assert.equal(arm.e,0,key);
      }
    }
  }
  assert.deepEqual(seen,new Set(preparation[key]));
}

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(url,done)=>done(new THREE.Texture());
await loadMotion();
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const dt=1/Number(process.env.FPS||30);

const seen=new Set(), sequences=new Set(), cues=new Set();
const point=new THREE.Vector3(), push=point.clone();
let worst=0,speed=0,count=0;
const teams=Object.entries(TEAMS).map(([key,t])=>[key,t.six]);
teams.push(['gale',['setter','tang','quick','xia','ace','han']]);
for(const [home,six] of teams){
  const m=new Match({home,six,seed:7});
  m.state='intro';
  for(const [i,p] of m.teams[0].all.entries()){
    if(seen.has(p.key))continue;
    seen.add(p.key);
    Object.assign(p,{x:1.2*i-3.6,z:5.4,vx:0,vz:0,yaw:0,on:true,act:{k:'pose',t0:0,v:i}});
    const look=lookOf(p.key), c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
    const a=new Animator(c,p);a.court=true;a.seed=(seen.size*.381966)%1;a.ph=0;a.placeFeet();
    const last=[],actions=new Set();
    for(let j=0;j<7/dt;j++){
      const t=m.t=j*dt;
      a.update(t,dt,dt,m,m.ball);
      const name=a.S.warm;
      assert(name && a.S.solo && a.cardE,p.key);
      actions.add(name);cues.add(name);count++;
      for(const b of [7,14]){
        const pos=c.wp[b+2].clone().sub(c.wp[b]);
        if(j*dt>.55){
          const v=pos.distanceTo(last[b])/dt;
          if(process.env.TRACE && v>speed) console.log('speed',p.key,t,b,v,name);
          speed=Math.max(speed,v);
        }
        last[b]=pos;
        for(let k=3;k<=10;k++){
          const n=k<=5?b:b+1,f=k<=5?k/5:(k-5)/5;
          point.lerpVectors(c.wp[n],c.wp[n+1],f);
          if(c.outOf(point,k<=5?.045-.008*f:.041-.013*f,push,true)){
            if(process.env.TRACE && push.length()>worst)console.log('chest',p.key,b,t,push.length(),name);
            worst=Math.max(worst,push.length());
          }
        }
      }
    }
    assert(actions.size>=2,p.key);
    assert.equal(new Set(preparation[p.key]).size,6);
    sequences.add(preparation[p.key].slice(0,2).join());
    // Calling her name leaves stance, wrists and local drill clock alone.
    const {warm,solo,spread}=a.S;
    p.act.on=true;
    p.act.t0=6.71;
    a.choose(7,dt);
    assert.equal(a.S.warm,warm);
    assert.deepEqual(a.S.solo,solo);
    assert.deepEqual(a.S.spread,spread);
    assert(a.S.entry && a.S.look>.4);
  }
}
console.log({players:seen.size,sequences:sequences.size,cues:[...cues],speed,worst,count});
assert.deepEqual(seen,new Set(Object.keys(PLAYERS)));
assert.equal(sequences.size,seen.size);
assert(worst<.003 && speed<4);
