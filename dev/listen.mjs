import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
import { Match } from '../js/sim.js';
import { PLAYERS, TEAMS } from '../js/config.js';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(url,done)=>done(new THREE.Texture());
await loadMotion();
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const dt=1/Number(process.env.FPS||30);
// Exercise a long tactical timeout with the real bodies, including
// delayed changes of card while the coach is talking.
const seen=new Set(), eyes=new Set(), moves=new Set(), point=new THREE.Vector3(),push=point.clone();
let worst=0, speed=0, headStep=0, count=0, slowest=Infinity;
for (const home of Object.keys(TEAMS)) {
  const extra=['setter','tang','quick','xia','ace','han'];
  for(const six of [TEAMS[home].six,...(home==='gale'?[extra]:[])]) {
    const m=new Match({home,six,seed:7});
    m.timeout(0);
    const tm=m.teams[0], coach={wp:[]};
    coach.wp[5]=new THREE.Vector3(tm.coachAt.x,1.61,tm.coachAt.z);
    for(const p of tm.all) Object.assign(p,{x:p.goal.x,z:p.goal.z,yaw:p.goal.face,vx:0,vz:0});
    for(const p of tm.all) {
      if(seen.has(p.key))continue;
      seen.add(p.key);
      const look=lookOf(p.key), c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
      const a=new Animator(c,p), actions=new Set();
      a.seed=(seen.size*.381966)%1; a.ph=0; a.placeFeet();
      const last=[],ref=c.wp[0].clone(), eyesAt=c.wq[5].clone();
      let spread=0,turn=0;
      for(let i=0;i<22/dt;i++){
        const t=m.t=m.stT+i*dt;
        if(i===0 || i===Math.round(4.8/dt) || i===Math.round(6.7/dt) || i===Math.round(14/dt))
          a.card={nm:'ear'+i,J:{T:i===Math.round(4.8/dt)?3:9},at:coach,t0:t+.17,T:99};
        a.update(t,dt,dt,m,m.ball);
        assert(a.S.listen,p.key);
        count++;
        actions.add(a.S.listen.move);moves.add(a.S.listen.move);
        if(a.S.rest.glance>.45) eyes.add(p.key);
        if(i===20){ref.copy(c.wp[0]);eyesAt.copy(c.wq[5]);}
        if(i>20){
          spread=Math.max(spread,ref.distanceTo(c.wp[0]));
          turn=Math.max(turn,eyesAt.angleTo(c.wq[5]));
          headStep=Math.max(headStep,last[5].angleTo(c.wq[5])/dt);
        }
        last[5]=c.wq[5].clone();
        for(const b of [7,14]){
          const pos=c.wp[b+2].clone().sub(c.wp[b]);
          if(i>20){
            const v=pos.distanceTo(last[b])/dt;
            if(process.env.TRACE && v>Math.max(2,speed)) console.log('speed',p.key,t,b,v,a.S.listen.move);
            speed=Math.max(speed,v);
          }
          last[b]=pos;
          for(let j=3;j<=10;j++){
            const k=j<=5?b:b+1,f=j<=5?j/5:(j-5)/5;
            point.lerpVectors(c.wp[k],c.wp[k+1],f);
            if(c.outOf(point,j<=5?.045-.008*f:.041-.013*f,push,true)){
              if(process.env.TRACE && push.length()>worst) console.log('chest',p.key,b,t,push.length());
              worst=Math.max(worst,push.length());
            }
          }
        }
      }
      assert(actions.size>=3 && spread>.045 && turn>.22,p.key+' barely moved');
      assert.equal(new Set(a.listening.moves).size,6,p.key);
      assert(actions.has(a.listening.moves[0]) || actions.has(a.listening.moves[2]),p.key+' missed role cue');
      slowest=Math.min(slowest,spread);
    }
  }
}
console.log({players:seen.size,frames:count,glances:eyes.size,moves:[...moves],speed,headStep,worst,slowest});
assert.deepEqual(seen,new Set(Object.keys(PLAYERS)));
assert(eyes.size>=25 && moves.size>=15);
assert(worst<.003 && speed<3 && headStep<5);
