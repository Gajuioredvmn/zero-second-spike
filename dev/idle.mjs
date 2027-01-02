// Exercise the same feet, arms, eyes and fingers used by an unplayed serve.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
import { Match, RNG } from '../js/sim.js';
import { PLAYERS, TEAMS } from '../js/config.js';
import { restBeat } from '../js/ways.js';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(url,done)=>done(new THREE.Texture());
await loadMotion();
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const dt=1/Number(process.env.FPS||30);
const seen=new Set(), schedules=new Set(), point=new THREE.Vector3(), push=point.clone();
let frames=0, penetration=0, looks=0, largestStep=0;
const extra=['setter','tang','quick','xia','ace','han'];
for (const home of Object.keys(TEAMS)) {
  for (const [turn,six] of [[0,TEAMS[home].six],[3,TEAMS[home].six],...(home==='gale'?[[0,extra],[3,extra]]:[])]) {
    const m=new Match({home,six,turn,seed:1});
    for (const p of m.court(0)) {
      if(seen.has(p.key)) continue;
      const look=lookOf(p.key), c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
      const a=new Animator(c,p), kinds=new Set();
      a.seed=.31; a.ph=.25; a.placeFeet();
      const samples=[], prior=[null,null];
      for(let i=0;i<12/dt;i++) {
        m.t=i*dt;
        m.state=m.t<1?'preServe':'serveWait';
        a.update(m.t,dt,dt,m,m.ball);
        const r=a.S.rest;
        samples.push(r?.kind||'-');
        if (r) {
          assert.equal(r.kind,restBeat(p.key,a.t,a.seed).kind);
          kinds.add(r.kind);
          if(r.mate) {
            assert(r.mate!==p && r.mate.on && r.mate.team===p.team);
            looks++;
          }
        }
        for (const [idx,b] of [[0,7],[1,14]]) {
          const rel=c.wp[b+2].clone().sub(c.wp[b]);
          if(prior[idx]) {
            const step=rel.distanceTo(prior[idx]);
            if (process.env.TRACE && step>.054) console.log(p.key,idx,i,step,r?.kind,a.S.guard?.mode);
            largestStep=Math.max(largestStep,step);
          }
          prior[idx]=rel;
          for(let i=3;i<=10;i++) {
            const j=i<=5?b:b+1, t=i<=5?i/5:(i-5)/5;
            point.lerpVectors(c.wp[j],c.wp[j+1],t);
            if(c.outOf(point,i<=5?.045-.008*t:.041-.013*t,push,true))
              penetration=Math.max(penetration,push.length());
          }
        }
        assert([0,5,9,16,22,26].every(b=>Number.isFinite(c.wp[b].lengthSq())),p.key);
        frames++;
      }
      assert(kinds.size>=2,p.key+' no variation');
      schedules.add(samples.join(','));
      seen.add(p.key);
    }
  }
}
console.log({frames,players:seen.size,schedules:schedules.size,looks,penetration,largestStep});
assert.deepEqual(seen,new Set(Object.keys(PLAYERS)));
assert.equal(schedules.size,seen.size);
assert(looks>0 && penetration<.003);
assert(largestStep<dt*1.65+.004, 'wrist jumped during an unplayed serve');

// A genuine early interruption, with the animation in mid-gesture.
// Check both sides, ball distance, receiver priority and the holding hand.
const match=new Match({seed:7});
const server=match.server;
const look=lookOf(server.key);
const rig=new Character(await loadModel(look.style),look,kit,{height:server.d.h});
const animator=new Animator(rig,server);
animator.placeFeet();
let free=0;
for (let i=0;i<7/dt;i++) {
  const start=match.t;
  match.update(dt);
  animator.update(match.t,match.t-start,dt,match,match.ball);
  if (animator.S.rest) {
    free++;
    assert.equal(animator.S.rest.side,server.d.lefty?1:-1);
  }
  assert.equal(match.ball.held,server);
}
assert(free>0 && match.state==='serveWait');
for (const player of match.players.filter(p=>p.on && p!==server)) {
  const a=new Animator(rig,player);
  a.m=match;
  a.seed=.5;
  a.t=0;
  while(!restBeat(player.key,a.t,a.seed)) a.t+=dt;
  const state=()=>({guard:{call:0,split:0}});
  const waiting=state();
  a.offBall(waiting,dt);
  assert(waiting.rest);
  match.state='pass';
  match.ball.x=player.x+6; match.ball.z=player.z;
  const supporting=state();
  a.offBall(supporting,dt);
  assert(supporting.rest && !supporting.rest.mate);
  match.ball.x=player.x+1;
  const near=state();
  a.offBall(near,dt);
  assert(!near.rest);
  match.state='serveWait';
  for(const extra of [{ik:{k:'plat'}},{solo:{}},{cp:{}}]) {
    const busy={...state(),...extra};
    a.offBall(busy,dt);
    assert(!busy.rest);
  }
}

// Seed 3 against Crown at 22.01 s, mirrored for both directions. Follow
// the elbows as well as the wrists, since a stationary hand can hide a
// flipped elbow when the walk clip hands off to the standing guard.
const poses=new RNG(7303);
Math.random=()=>poses.next();
async function pivot(fps,dir,phase){
  const dt=1/fps,m=new Match({human:0,turn:1,away:'crown',seed:3});
  m.serving=0;m.placeForServe(true);
  const p=m.court(0).find(q=>q.key==='setter'),look=lookOf(p.key);
  assert(p && p!==m.server);
  Object.assign(p,{x:1.13*dir,z:5.915,vx:3.55*dir,vz:.605,yaw:Math.PI});
  Object.assign(p.goal,{x:2.8*dir,z:6.2,spd:3.6});
  Object.assign(p.act,{k:'idle',t0:21.485});
  m.t=m.rt=22.01;m.stT=21.485;
  const c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
  const a=new Animator(c,p);
  a.seed=.30;a.ph=phase;a.placeFeet();
  a.t=m.t-dt;
  a.yaw=dir*1.45;
  let before,steps=0,peak=0;
  for(let i=0;i<fps*1.28;i++){
    if(i){m.t+=dt;m.rt+=dt;m.movePlayer(p,dt);}
    a.update(m.t,dt,dt,m,m.ball);
    const next=[8,9,15,16].map(j=>c.wp[j].clone().sub(c.wp[j<14?7:14]));
    if(a.S.guard&&before){
      for(const [j,v] of next.entries())peak=Math.max(peak,v.distanceTo(before[j])/dt);
      steps++;
    }
    before=next;
  }
  assert(steps>fps*.4,'missing guard');
  assert(peak<2.4,'arm jump on return '+[fps,dir,phase,peak].join('/'));
  return peak;
}
for(const fps of [30,60]){
  let peak=0;
  for(const dir of [1,-1])for(const phase of [.116,.5,.88])peak=Math.max(peak,await pivot(fps,dir,phase));
  console.log(fps+' fps, maximum elbow or wrist speed on return',peak.toFixed(2),'m/s');
}
