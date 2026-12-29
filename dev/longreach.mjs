// node dev/longreach.mjs [--all] — replay outliers from node dev/reach.mjs 60.
// The gameplay anchor is intentionally unchanged. Measure the posed rig
// against the original ball as well as the one that reaches the screen.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();
import { BALL_R } from '../js/config.js';
import { displayBall } from '../js/contact.js';
import { Match } from '../js/sim.js';
import { touchBall } from '../js/ink7.js';

const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
const p = new THREE.Vector3(), u = p.clone(), v = p.clone();
function gap(a, b, r) {
  u.subVectors(b, a);
  v.subVectors(p, a);
  const t = Math.min(1, Math.max(0, v.dot(u) / (u.lengthSq() || 1)));
  return v.addScaledVector(u, -t).length() - r - BALL_R;
}
function floor(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
function measure(c, pos){
  p.copy(pos)
  const d=[0,1].map(k=>{
    const h=c.handPieces(k)
    return Math.min(...h.a.map((a,i)=>gap(a,h.b[i],h.r[i])))
  })

  for(const j of [8,15])d.push(gap(c.wp[j],c.wp[j+1],.034*c.scale))
  return 1000*Math.min(...d)
}
// Re-find the contacts by player and play. Slower passes change frame
// numbers, and a new rally can produce more than one dive by the same player.
function match(g) {
 const m=new Match({human:0,away:['iron','bolt','crown'][g%3],level:'normal',seed:900+g,target:11})
 m.pauseLen=.05; m.tmo=[0,0]
 return m
}
function drive(m) {
 const b=m.beat
 if(m.state==='timeout')m.resume()
 if(m.state==='serveWait'&&m.serving===0)m.press('hit')
 if(b&&!b.done&&m.realLeft(b)<=0)m.press(m.colour(b)==='b'?'tip':'hit')
}
const limits={attack:.85,plat:1,dive:1.45}
// Track outliers by action instead of pinning frame numbers to the
// old match clock. When attack spacing improves, keep testing one
// stretch in each direction even if none exceeds the original limit.
const swings=new Map([[19,'b_spark'],[44,'ace']])
const fixtures=new Map([
 [4,['b_cannon:dive']], [7,['quick:dive']], [14,['libero:dive']],
 [19,['ace:plat']], [21,['libero:dive']], [32,['quick:dive']],
 [41,['elegant:dive']], [44,['ace:plat','ace:plat']],
])
function find(g) {
 const m=match(g), cases=[]
 let reach=0, swing
 const at=new Map(m.players.map(q=>[q,{}]))
 for(let i=0;!m.over&&i<400000;i++){
  drive(m)
  for(const [q,pos] of at){pos.x=q.x;pos.z=q.z}
  m.update(1/60)
  for(const e of m.ev){
   if(!e.pos || !e.p)continue
   const kind=e.type==='recv'?e.style:e.type==='attack'&&e.p.act.k==='hit'?'attack':null
   if(!limits[kind])continue
   const dist=floor(at.get(e.p),e.pos)
   if(dist>limits[kind])cases.push([i,e.p.key,kind])
   if(kind==='attack' && swings.get(g)===e.p.key && dist>reach){
     reach=dist
     swing=[i,e.p.key,kind,dist]
   }
  }
  m.ev.length=0
 }
 assert(m.over,'incomplete match '+g)
 if(fixtures.has(g))assert.deepEqual(cases.map(([,key,kind])=>key+':'+kind),fixtures.get(g),'check reach sweep for match '+g)
 if(swings.has(g)){
   assert(swing && reach>.4,'missing wide attack '+g)
   if(reach<=limits.attack)cases.push(swing)
 }
 return cases
}
const games=process.argv.includes('--all')?Array.from({length:60},(_,i)=>i):[...fixtures.keys()]
for(const g of games)for(const [frame,key,kind,reach] of find(g)){
 const type=kind==='attack'?'attack':'recv';
 const style=kind==='attack'?null:kind;
 const m=match(g)
 const q=m.players.find(x=>x.key===key),look=lookOf(key)
 const c=new Character(await loadModel(look.style),look,kit,{height:q.d.h})
 let a,found=false,lastWrist,hips,arm
 for(let i=0;!m.over&&i<=frame;i++){
  const t=m.t
  drive(m)
  const prev={x:q.x,z:q.z}
  m.update(1/60)
  if(i>=frame-90){
   if(!a){
    a=new Animator(c,q); a.seed=.3; a.ph=0; a.placeFeet()
   }
   a.update(m.t,m.t-t,1/60,m,m.ball)
   const e=m.ev.find(e=>e.p===q&&e.pos&&['recv','attack'].includes(e.type))
   // Replay dev/reach.mjs inputs, where there is no character renderer.
   // Do not feed one player's render offsets into team separation.
   delete q.ox; delete q.oz
   if (style==='plat' && i>=frame-3) {
    const wrist=c.wp[9];
    if(lastWrist) assert(wrist.distanceTo(lastWrist)<.15,'last-frame reach popped');
    lastWrist=wrist.clone();
   }
   // Check the last steps of the approach too. A correct contact
   // should never come from snapping the wrist back on take-off.
   if(type==='attack' && i>=frame-40) {
    const j=q.d.lefty?7:14
    const relative=c.wp[j+2].clone().sub(c.wp[j])
    if(q.air && hips)assert(c.wp[0].distanceTo(hips)<.125,key+' jump discontinuity')
    if(arm && q.act.k==='hit' && q.act.tc-m.t>.31)
      assert(relative.distanceTo(arm)<.16,key+' late set dropped the arm')
    hips=c.wp[0].clone()
    arm=relative
   }
   if(i===frame){
    assert(e && e.type===type && (e.style||null)===style, key)
    const limit=limits[kind]
    const shown=displayBall(touchBall(e.pos,c,e,BALL_R),[c])
    const hand=measure(c,e.pos), visual=measure(c,shown)
    const moved=new THREE.Vector3().copy(e.pos).distanceTo(shown)*1000
    if(reach)assert(Math.abs(reach-floor(prev,e.pos))<.0001,'attack spacing changed')
    else assert(floor(prev,e.pos)>limit, 'expected the original long play')
    assert(floor(c.wp[0],e.pos)<limit, 'hips did not carry through')
    console.log(key,i,m.t.toFixed(3),'anchor / hips (m)',floor(prev,e.pos).toFixed(3),
      floor(c.wp[0],e.pos).toFixed(3),'hand gap / visible gap / ball shift (mm)',
      hand.toFixed(2),visual.toFixed(2),moved.toFixed(2))
    assert(hand>=0 && hand<2 && visual>=0 && visual<2 && moved<2,key+' missed the original ball');
    assert(c.matchPose && c.matchPose!==c.wp,'keep the match collision pose separate');
    for (const j of [7,8,14,15,20,21,24,25]) {
     const len=c.wp[j].distanceTo(c.wp[j+1]);
     assert(Math.abs(len-c.matchPose[j].distanceTo(c.matchPose[j+1]))<.00001,'stretched limb');
    }
    found=true
   }
  }
  m.ev.length=0
 }
 assert(found,key)
}
