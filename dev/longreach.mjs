// node dev/longreach.mjs — replay the outliers from SHOW=3 node dev/reach.mjs 60.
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
for(const [g,time,key] of [[4,129.2,'b_wall'],[8,190.2,'quick'],[28,113.4,'elegant']]){
 const m=new Match({human:0,away:['iron','bolt','crown'][g%3],level:'normal',seed:900+g,target:11})
 m.pauseLen=.05; m.tmo=[0,0]
 const q=m.players.find(x=>x.key===key),look=lookOf(key)
 const c=new Character(await loadModel(look.style),look,kit,{height:q.d.h})
 let a,found=false
 for(let i=0;!m.over&&i<400000&&m.t<time+.3;i++){
  const t=m.t,b=m.beat
  if(m.state==='timeout')m.resume()
  if(m.state==='serveWait'&&m.serving===0)m.press('hit')
  if(b&&!b.done&&m.realLeft(b)<=0)m.press(m.colour(b)==='b'?'tip':'hit')
  const prev={x:q.x,z:q.z}
  m.update(1/60)
  if(t>time-1.25){
   if(!a){a=new Animator(c,q);a.seed=.3;a.ph=0;a.placeFeet()}
   a.update(m.t,m.t-t,1/60,m,m.ball)
   const e=m.ev.find(e=>e.p===q&&e.pos&&['recv','attack'].includes(e.type))
   if(e && Math.abs(m.t-time)<.1){
    const limit=e.type==='attack' ? .85 : 1.45
    const shown=displayBall(touchBall(m.ball,c,e,BALL_R),[c])
    const hand=measure(c,e.pos), visual=measure(c,shown)
    const moved=new THREE.Vector3().copy(e.pos).distanceTo(shown)*1000
    assert(floor(prev,e.pos)>limit, 'expected the original long play')
    assert(floor(c.wp[0],e.pos)<limit, 'hips did not carry through')
    console.log(key,i,m.t.toFixed(3),'anchor / hips (m)',floor(prev,e.pos).toFixed(3),
      floor(c.wp[0],e.pos).toFixed(3),'hand gap / visible gap / ball shift (mm)',
      hand.toFixed(2),visual.toFixed(2),moved.toFixed(2))
    assert(Math.abs(hand)<2 && visual>=0 && visual<2 && moved<2)
    found=true
   }
  }
  m.ev.length=0
 }
 assert(found,key)
}
