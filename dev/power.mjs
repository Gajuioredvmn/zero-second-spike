// Run the real player rig without a GPU. Only texture loading is stubbed.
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
import { Charge } from '../js/charge.js';
import { Match } from '../js/sim.js';

// Compare two copies of the SAME jump at the same clock. Suppress only
// the gauge on the control rig, so different trajectories and FX cannot
// make an identical body animation pass this check.
class Plain extends Animator {
  exertion(t,S,m) {
    const h=m.hit;
    super.exertion(t,S,h?.gather ? {...m,hit:{...h,gather:0}} : m);
    if(this.sw) this.sw.charge=0;
  }
}
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const dt=1/60, stats=new Map();
const rigs=new Map();
let crouch=0;
for(const seed of [1,10]){
  const m=new Match({human:0,seed,level:'normal',away:'iron',target:5});
  const hold=new Charge((b,sub,power,aim,assist)=>{
    if(aim) Object.assign(m.stick,aim);
    m.press(b,sub,power,assist);
  },()=>{});
  let count=0, stop=Infinity;
  rigs.clear();
  for(let i=0;i<4200 && !m.over && m.t<stop;i++){
    const t=m.t;
    if(m.state==='serveWait' && !m.serving) hold.down(m,1,'hit',0,m.stick);
    const b=m.beat;
    if(m.state==='set' && m.hit?.p.team===0 && !m.hit.swung &&
        (hold.waiting(m) || b && ['jump','hit'].includes(b.kind) && m.colour(b)!=='b')){
      if(!hold.check(m) && !hold.run) hold.down(m,1,'hit',0,m.stick);
    } else if(b && !b.done && !hold.run){
      const key=m.colour(b)==='b'?'tip':'hit', left=m.realLeft(b);
      if(!hold.check(m) && left>.23 && b.kind==='hit' && key==='hit') hold.down(m,1,key,0,m.stick);
      if(left<=0){
        if(hold.hold) hold.up(m,1,0);
        else m.press(key);
      }
    }
    hold.tick(m,dt);
    m.update(dt);
    for(const p of m.players){
      if(p.team || !['hit','serve'].includes(p.act.k)) continue;
      if(!rigs.has(p)){
        const look=lookOf(p.key), model=await loadModel(look.style);
        rigs.set(p,[Plain,Animator].map(Rig=>{
          const a=new Rig(new Character(model,look,kit,{height:p.d.h}),p);
          a.seed=.3; a.ph=.25; a.effort.phase=a.effort.cycle=.4; a.placeFeet();
          return a;
        }));
      }
      const [light,full]=rigs.get(p);
      for(const a of [light,full]) a.update(m.t,m.t-t,dt,m,m.ball);
      if(m.hit?.p===p && m.hit.gather && p.act.k==='serve')
        crouch=Math.max(crouch,light.c.wp[0].y-full.c.wp[0].y);
      if(!full.sw?.charge || p.act.none || p.act.decoy) continue;
      const {sd,d}=full.sw, j=sd===1?7:14;
      const delta=(a,b)=>{
        const span=c=>c.wp[a].clone().sub(c.wp[b]);
        return Math.round(1000*span(light.c).distanceTo(span(full.c)));
      };
      const key=p.key+'/'+p.act.k;
      if(!stats.has(key)) stats.set(key,{draw:0,leg:0,finish:0});
      const s=stats.get(key);
      if(d<-.06){
        s.draw=Math.max(s.draw,delta(j+2,j));
        s.leg=Math.max(s.leg,delta(22,20),delta(26,24));
      }
      if(d>.05) s.finish=Math.max(s.finish,delta(j+2,j));
    }
    for(const e of m.ev.splice(0)) if(['serve','attack'].includes(e.type) && !e.p.team && ++count===2) stop=m.t+.35;
  }
}
console.log('Maximum relative movement difference (mm)',Object.fromEntries(stats));
for(const key of ['quick/hit','ace/hit','ace/serve']){
  const s=stats.get(key);
  assert(s && s.draw>60,key+' windup');
  assert(s.leg>50 && s.finish>40,key+' legs and finish');
}

console.log('Pre-launch hip descent (mm)',Math.round(crouch*1000));
assert(crouch>.066);
