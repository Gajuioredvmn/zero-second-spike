// Reproduce the last stride, pivot and long wait with the real simulation.
// A pose sampled in isolation never sees the downward correction inherited
// from walking. FULL=1 runs both ends of the court for every player.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {lookOf,KITS} from '../js/looks.js';
import {loadMotion} from '../js/motion.js';
import {Animator} from '../js/anim.js';
import {PLAYERS} from '../js/config.js';
import {Match,RNG} from '../js/sim.js';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(_,fn)=>fn(new THREE.Texture());
const rng=new RNG(276);
Math.random=()=>rng.next();
await loadMotion();
const thigh=new THREE.Vector3(),shin=new THREE.Vector3();
function knee(w,j){
  return thigh.subVectors(w[j+1],w[j]).angleTo(shin.subVectors(w[j+2],w[j+1]))*180/Math.PI;
}
let count=0,wait=0,stroke=0,maxWait=0,maxStroke=0,min=180,stepped=0;
const errors=new Map();
function check(valid,what,id,val){
  if(!valid&&!errors.has(what))errors.set(what,[id,val]);
}
async function checkServer(key,team,fps,walk=true,delay=4.1,button='hit'){
  const m=new Match({human:team,seed:79,level:'normal',away:'bolt',turn:1,target:11});
  m.serving=team;m.score=[2,2];m.placeForServe(true);
  const p=m.server,d=PLAYERS[key],look=lookOf(key);
  p.key=key;p.d=d;
  if(walk){p.z=2.4*p.s;p.yaw=team?Math.PI:0;p.goal.spd=3.9;}
  const c=new Character(await loadModel(look.style),look,KITS.gale,{height:d.h});
  const a=new Animator(c,p),dt=1/fps,id=[key,team,fps,walk?'walk':'line',delay].join('/');
  a.ph=.32;a.seed=.31;
  if(!walk){
    // Line-up, skip and substitution place the feet in a new location.
    // Start with the largest offset that the previous pose could leave.
    a.pdy=.13*c.scale;
    p.act.opening=true;
    p.yaw=team?0:Math.PI;
  }
  a.placeFeet();
  let stable=0,release=-1,prev;
  try{
    for(let n=0;n<(6+delay)*fps;n++){
      // First legal tap after the serve prompt. Down selects a float.
      if(release<0 && m.state==='serveWait' && m.t-m.stT>=Math.max(.12,delay)){
        release=n;m.down(0,button==='tip'?'d':null);m.up();
        assert.equal(m.state,'toss',id+' input');
        assert.equal(p.act.style,button==='hit'?'jump':'float',id+' style');
      }
      const t=m.t;
      m.update(dt);
      a.update(m.t,m.t-t,dt,m,m.ball);
      const w=c.wp,hip=w[0].y/c.scale,l=knee(w,20),r=knee(w,24);
      const info=id+' #'+n;
      check(Number.isFinite(l+r+hip),'finite',info,[l,r,hip]);
      if(!walk && n===0){
        check(Math.max(l,r)<25,'squat on first frame',info,[l,r]);
        check(Math.abs(a.pdy)<.013*c.scale,'stale height on cut',info,a.pdy);
      }
      if(release>=0){
        if(n===release)check(Math.abs(prev-hip)<.009+dt*1.7,'hip step on press',info,hip-prev);
        if(n>release+.21*fps)break;
      }else{
        assert.equal(m.ball.held,p,info);
        if(m.state==='serveWait'&&a.S.stand&&!a.S.carry&&m.t-m.stT>1.05){
          const moving=a.feet.some(f=>f.step||f.up>.002);
          if(moving)stepped++;
          else{
            stable++;
            const bend=Math.max(l,r),low=Math.min(l,r);
            min=Math.min(min,low);
            check(low>3.8,'locked knee',info,low);
            check(bend<25,'retained squat',info,bend);
            check(Math.abs(a.pdy)<.013*c.scale,'retained stride',info,a.pdy);
            for(const j of [23,27]){
              const toe=w[j].y/c.scale;
              check(toe>.023&&toe<.046,'floating foot',info,toe);
            }
            if(a.S.dribW>.01){stroke++;maxStroke=Math.max(maxStroke,bend);}
            else{wait++;maxWait=Math.max(maxWait,bend);}
          }
        }
      }
      prev=hip;m.ev.length=0;
    }
    check(release>=0,'missing serve',id,release);
    if(delay>2)check(stable>fps*.6,'insufficient double support',id,stable);
    count++;
  }finally{c.free();}
}
let i=0;
for(const key of Object.keys(PLAYERS)){
  const first=i++%2;
  await checkServer(key,first,30);
  if(process.env.FULL)await checkServer(key,1-first,24,true,7.7,'tip');
}
for(const fps of [20,24,30,60,120]){
  await checkServer('ace',0,fps,true,0);
  await checkServer('ace',0,fps,true,3.2);
  await checkServer('ace',0,fps,false,0);
  await checkServer('lefty',1,fps,false,4.1,'tip');
}
for(const key of ['tang','xia','han'])await checkServer(key,0,30,false,2.8);
console.log({count,wait,stroke,stepped,min,maxWait,maxStroke});
assert(wait>0&&stroke>0&&stepped>0);
assert.deepEqual(Object.fromEntries(errors),{});
