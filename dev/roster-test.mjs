import { touchBall } from '../js/ink7.js';
// Check all 59 meshes, team schemes and emergency saves in the match engine.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { Animator } from '../js/anim.js';
import { Match } from '../js/sim.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { displayBall } from '../js/contact.js';
import { BALL_R } from '../js/config.js';
globalThis.fetch = async (path) => ({
  json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))),
});
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();

import { FORM } from '../js/ink7.js';
import { CUES } from '../js/remarks.js';
import { PROFILE } from '../js/biography.js';
import {createHash} from 'node:crypto';
import { MINE } from '../js/own.js';
import { PLAYERS, TEAMS } from '../js/config.js';
const keys=Object.keys(PLAYERS), uniforms=new Set(), forms=new Set();
assert.deepEqual(Object.keys(PROFILE).sort(),keys.slice().sort());
for(let i=0;i<3;i++){
  assert.equal(new Set(keys.map(key=>PROFILE[key][i])).size,59);
  assert(keys.every(key=>PROFILE[key][i].length>=3 && PROFILE[key][i].length<=20));
}
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
for(const key of keys) {
  const l=lookOf(key), rig=await loadModel(l.style);
  assert(rig.h.court && FORM[key] && MINE[key]?.length && CUES[key]?.pressure.length===8 && CUES[key]?.rally.length===8,key);
  uniforms.add(createHash('sha256').update(rig.geo.getAttribute('position').array.subarray(0,62000)).digest('hex'));
  forms.add(FORM[key].join(','));
  // Both mirror directions, including an early interruption by the toss.
  for (const score of [1,2]) {
    const match=new Match({human:0,seed:15,away:'iron'});
    const p=match.players.find(p=>p.key==='quick');
    Object.assign(p,{key,d:PLAYERS[key],team:0,on:true,air:null,x:0,y:0,z:0,vx:0,vz:0,
      yaw:0,act:{k:'idle',t0:0},goal:{x:0,z:0,face:0,spd:3}});
    const c=new Character(rig,l,kit,{height:p.d.h}), a=new Animator(c,p);
    a.seed=.3; a.placeFeet();
    Object.assign(match,{server:{},serving:0,state:'preServe',score:[score,0]});
    let touched=false;
    for(let i=0;i<60;i++){
      if(i===34) match.state='toss';
      match.t=i/60;
      a.update(match.t,1/60,1/60,match,match.ball);
      const active=score===1?c.tug.x:c.tug.y;
      if(i<34 && Math.abs(active)>.9){
        assert.equal(Math.sign(active),p.d.lefty?1:-1);
        touched=true;
      }
      assert.equal(score===1?c.tug.y:c.tug.x,0);
      assert(Number.isFinite(c.wp[9].x+c.wp[16].y+c.wp[15].z));
    }
    assert(touched && c.tug.length()<.001,key);
    c.free();
  }
}
assert.equal(forms.size,keys.length);
assert.equal(uniforms.size,keys.length);
console.log('Individual bodies, forms and gestures',forms.size);
const strategies=new Set();
for(const id of Object.keys(TEAMS)){
  const m=new Match({home:id,away:'iron',human:null,seed:7});
  strategies.add(JSON.stringify(m.backRow(0)));
}
assert.equal(strategies.size,8);
// Exercise both low-save surfaces through the regular input interface.
// With reachable blocks only, the two saves occur in different matches.
async function checkSave(seed,expected) {
const m=new Match({human:0,away:'iron',level:'normal',seed,turn:1,cal:.04,target:2});
const rigs=new Map(), seen=new Set();
for(let n=0;n<5000&&!m.over;n++){
  const b=m.beat,t=m.t;
  if(m.state==='serveWait'&&!m.serving||m.state==='point'&&!m.skip&&m.rt-m.stR>1||b&&!b.done&&m.t>=b.ideal-.002)
    m.press(b?.kind==='recv'&&b.who?.key==='quick'&&m.colour(b)==='b'?'tip':'hit');
  m.update(.05);
  for(const p of m.players){
    if(p.act.style!=='dive' && !(p.fell && m.t<p.down))continue;
    if(!rigs.has(p)){
      const l=lookOf(p.key),c=new Character(await loadModel(l.style),l,kit,{height:p.d.h});
      const a=new Animator(c,p); a.seed=.3; a.ph=0; a.placeFeet(); rigs.set(p,a);
    }
    const a=rigs.get(p), c=a.c;
    a.update(m.t,m.t-t,.05,m,m.ball);
    if(a.S.kick||a.S.ik?.fist)assert(c.wp.every(v=>Number.isFinite(v.x+v.y+v.z)));
    const e=m.ev.find(e=>e.p===p&&e.type==='recv');
    if(!e)continue;
    const ball=displayBall(touchBall(e.pos,c,e,BALL_R),[c]);
    let gap=Infinity;
    function surface(a,b,r){
      const near=a.distanceToSquared(b)<1e-14?a:new THREE.Line3(a,b).closestPointToPoint(ball,true,new THREE.Vector3());
      gap=Math.min(gap,near.distanceTo(ball)-BALL_R-r);
    }
    if(c.kick)surface(c.wp[c.kick],c.wp[c.kick+1],.045*c.scale);
    else if(a.S.ik?.fist){
      const hand=c.handPieces(a.S.ik.h==='L'?0:1);
      hand.a.forEach((v,i)=>surface(v,hand.b[i],hand.r[i]));
    }else continue;
    const mode=c.kick?'foot':'fist';seen.add(mode);
    const error=new THREE.Vector3().copy(e.pos).distanceTo(ball);
    console.log(mode,p.key,n,'gap mm',gap*1000,'centre adjustment mm',error*1000);
    assert(gap>=0&&gap<.005);
  }
  m.ev.length=0;
}
for(const a of rigs.values())a.c.free();
assert(m.over,`match with seed ${seed} did not finish`);
assert(seen.has(expected),`seed ${seed}: expected a ${expected} save, saw ${[...seen].join(',') || 'none'}`);
}
await checkSave(10,'foot');
await checkSave(9,'fist');
