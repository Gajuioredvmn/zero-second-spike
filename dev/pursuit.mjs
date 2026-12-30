// Follow the same lane on both halves with the normal Match target and
// braking curve. No renderer, retiming, or change to the player's goal.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {loadMotion} from '../js/motion.js';
import {lookOf} from '../js/looks.js';
import {Animator} from '../js/anim.js';
import {Match} from '../js/sim.js';
import {PLAYERS} from '../js/config.js';
import {teamOf} from '../js/album.js';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(url,done)=>done(new THREE.Texture());
await loadMotion();
const kit={k:Array(8).fill('#fff'),s:Array(3).fill('#fff')};
const fps=Number(process.env.FPS||30),dt=1/fps;
let tested=0, most=0;
async function lane(key){
  const d=PLAYERS[key];
  const team=teamOf(key), away=team==='gale'?'iron':team;
  const m=new Match({seed:79,level:'normal',human:0,turn:1,away,target:11});
  // Reserves can replace a starter without changing the normal run solver.
  const p=m.players.find(q=>q.key===key) || m.teams[team==='gale'?0:1].rot[0];
  p.key=key; p.d=d; p.spd=4.6+1.8*d.spd;
  const look=lookOf(key);
  const rig=new Character(await loadModel(look.style),look,kit,{height:d.h});
  const dir=-p.s;
  Object.assign(p,{on:true,x:0,z:8.4*p.s,vx:0,vz:0,y:0,yaw:p.team?0:Math.PI,act:{k:'ready',t0:0}});
  Object.assign(p.goal,{x:0,z:p.z,spd:p.spd,face:p.yaw,arr:0});
  Object.assign(m,{state:'pass',hold:false,t:0,rt:0});
  Object.assign(m.ball,{x:.3,y:1.94,z:-1.4*p.s,held:null});
  const a=new Animator(rig,p);
  a.seed=.32;a.ph=.11;a.placeFeet();
  return {m,p,rig,dir,a};
}
for(const key of Object.keys(PLAYERS)){
  const {m,p,rig,dir,a}=await lane(key);
  const head=()=>dir*(rig.wp[5].z-rig.wp[0].z);
  const peak=[0,0],hand=[0,0];
  let run=0,lean=0,anti=0,spread=0,low=1,settle=0,stop=0,arrival=0;
  const prior=rig.wp[5].clone(),vel=new THREE.Vector3();
  for(let frame=0;frame<=fps*2.65;frame++){
    m.rt=m.t=frame*dt;
    if(m.t>.27)p.goal.z=p.s*1.55;
    m.movePlayer(p,dt);
    const state=[p.x,p.z,p.y,p.vz,p.goal.z,p.yaw,m.t,m.rt,m.ts,m.ball.x,m.ball.y,m.ball.z];
    a.update(m.t,dt,dt,m,m.ball);
    assert.deepEqual([p.x,p.z,p.y,p.vz,p.goal.z,p.yaw,m.t,m.rt,m.ts,m.ball.x,m.ball.y,m.ball.z],state,key+' changed simulation');
    if(frame>0)most=Math.max(most,vel.subVectors(rig.wp[5],prior).length()/dt);
    prior.copy(rig.wp[5]);
    if(Math.abs(p.vz)>p.spd*.86 && a.S.recover>.61){
      const legs=rig.wp[22].z-rig.wp[26].z;
      const arms=rig.wp[9].z-rig.wp[16].z;
      if(Math.abs(legs)>.32){
        spread++;
        if(arms*legs<0)anti++;
      }
      for(const i of [0,1]){
        peak[i]=Math.max(peak[i],rig.wp[i?26:22].y/rig.scale);
        hand[i]=Math.max(hand[i],dir*(rig.wp[i?16:9].z-rig.wp[0].z)/rig.scale);
      }
      run++;
      lean+=head()/rig.scale;
    }
    if(m.t>1 && Math.abs(p.vz)<1.55 && Math.abs(p.vz)>.35) {
      low=Math.min(low,head()/rig.scale);
      settle++;
    }
    if(m.t>1 && Math.abs(p.vz)<.12 && !arrival)arrival=m.t;
    if(m.t>2.45)stop=Math.max(stop,rig.u.uDraft.value.length());
  }
  const label=key+' '+fps+' Hz';
  console.log(label,'sprint',run,'lean',Math.round(lean/run*100),'heels',peak.map(x=>Math.round(x*100)),
    'arm travel',hand.map(x=>Math.round(x*100)),'opposite',anti+'/'+spread,'braking',Math.round(low*100),
    'at',arrival.toFixed(2),'residual',stop.toFixed(4));
  assert(run>fps*.23 && lean/run>.065,label+' missing stride');
  assert(Math.min(...peak)>.28 && Math.min(...hand)>.25,label+' incomplete recovery');
  assert(spread>=fps*.1 && anti>=spread*.72,label+' arm and leg on the same side');
  assert(settle>0 && low>.09 && arrival>1 && stop<.04,label+' stop');
  a.placeFeet();
  a.update(m.t,dt,dt,m,m.ball);
  assert.equal(a.pursuit,null,label+' residual stride');
  assert.equal(rig.u.uDraft.value.lengthSq(),0,label+' residual drag');
  rig.free();tested++;
}
assert.equal(tested,Object.keys(PLAYERS).length);
console.log('Chase and braking',tested,'athletes at',fps,'Hz, peak head speed',most.toFixed(2));

// Reproduce the switch from full stride to the attack, set and receive.
// Use player-relative wrist motion: travelling down the lane should not
// hide a discontinuity with an opposite sign on a single frame.
for (const k of ['hit','set','recv']) {
  const {m,p,rig,a}=await lane('quick');
  const wrists=[new THREE.Vector3(),new THREE.Vector3()], v=new THREE.Vector3();
  let worst=0, tilt=0, drop=0, prev=0, peak=0, pitch=0;
  for(let frame=0;frame<fps*1.25;frame++){
    m.rt=m.t=frame*dt;
    if(m.t>.27)p.goal.z=p.s*1.55;
    if(m.t>.42 && p.act.k==='ready'){
      p.act={k,t0:m.t,how:'',start:.948,tj:1.39,tc:k==='hit'?1.735:1.43,run:false,
        decoy:k==='hit',opt:'Q',style:k==='recv'?'plat':undefined,
        p:{x:-.07,y:k==='hit'?2.85:k==='set'?1.96:.79,z:1}};
    }
    if(k==='hit' && m.t>=p.act.start)p.act.run=true;
    m.movePlayer(p,dt);
    a.update(m.t,dt,dt,m,m.ball);
    const w=a.S.pump||0, transit=m.t>.55 && m.t<1.20;
    wrists.forEach((last,i)=>{
      v.subVectors(rig.wp[i?16:9],rig.wp[0]);
      if(transit)worst=Math.max(worst,v.distanceTo(last)/dt);
      last.copy(v);
    });
    if(transit) {
      peak=Math.max(peak,w);
      drop=Math.max(drop,prev-w);
      tilt=Math.max(tilt,Math.abs(a.S.pitch-pitch)/dt);
    }
    prev=w; pitch=a.S.pitch;
  }
  console.log('approach',k,fps,'Hz wrist speed',worst.toFixed(2),'pitch rate',Math.round(tilt));
  assert(peak>.7 && drop<11*dt && prev<.01,k+' lost arm swing');
  assert(worst<7.6 && tilt<270,k+' pose discontinuity');
  rig.free();
}
