// node dev/gait.mjs — real street controller, game clocks, player rigs & foot IK
import {strict as assert} from 'node:assert';
import {readFile} from 'node:fs/promises';
import * as T from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {PLAYERS,lookOf} from '../js/looks.js';
import {loadMotion} from '../js/motion.js';
import {RNG,Match,Player} from '../js/sim.js';
import {World,stickSpeed} from '../js/walk.js';
import {FOLK} from '../js/folk.js';
import {Town} from '../js/town.js';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(_,fn)=>fn(new T.Texture());
const rng=new RNG(45);Math.random=()=>rng.next();
await loadMotion();
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const m=new Match({away:'iron',human:null,seed:11});
Object.assign(m,{players:[],state:'point',stR:0,pauseLen:1e9,hold:true,sched:[]});
Object.assign(m.ball,{held:null,path:null,free:false,x:0,y:-9,z:0});
const town=Object.assign(Object.create(Town.prototype),{rounds:[],high:[],rects:[]});
const world=Object.assign(Object.create(World.prototype),{
  scene:new T.Scene(),m,an:new Map(),keys:{},turn:0,mode:'walk',stick:{x:0,y:0},
  io:{cam:new T.PerspectiveCamera(),snd:{stepS(){}},size:()=>[390,844]},
  town,us:[]
});
m.movePlayer=(p,d)=>world.step(p,d);
async function walker(k,x=0,z=0){
  const l=lookOf(k),p=new Player(k,0,'OH');
  Object.assign(p,{x,z,y:0,on:true,s:1,yaw:0,act:{k:'talk',t0:0,v:.3},tight:.55});
  const c=new Character(await loadModel(l.style),l,kit,{height:PLAYERS[k].h});
  const w={p,c,k,team:'gale'};
  world.anim(w);world.rest(w,0);
  w.steps=0;
  w.a.onStep=()=>w.steps++;
  return w;
}
const knee=(W,j)=>Math.acos(T.MathUtils.clamp(W[j+2].clone().sub(W[j+1]).normalize()
  .dot(W[j+1].clone().sub(W[j]).normalize()),-1,1))*180/Math.PI;
const speed=p=>Math.hypot(p.vx,p.vz);
const avg=q=>q.reduce((a,b)=>a+b,0)/q.length;
const fmt=q=>[Math.min(...q),avg(q),Math.max(...q)].map(v=>+v.toFixed(3)).join('/');
const report=[];
function update(w,dt){
  const {a,c,p}=w,W=c.wp;
  a.update(m.t,dt,dt,m,m.ball);
  assert(a.S.pavement,w.k+' bypassed town IK');
  assert(W.every(q=>Number.isFinite(q.x+q.y+q.z)),'unbounded pose');
  const item={t:m.t,v:speed(p),x:p.x,z:p.z,hip:W[0].y,feet:[],dt};
  for(const j of [20,24]){
    const i=j===20?0:1;
    const k=knee(W,j),heel=c.bind[j+2].clone();
    heel.set(heel.x,0,-.071).sub(c.bind[j+2]).multiplyScalar(c.scale).applyQuaternion(c.wq[j+2]).add(W[j+2]);
    const toe=c.bind[j+2].clone();
    toe.set(toe.x,0,.127).sub(c.bind[j+2]).multiplyScalar(c.scale).applyQuaternion(c.wq[j+2]).add(W[j+2]);
    const foot=a.cityGait.feet[i];
    item.feet.push({k,heel,toe,plant:foot.pin&&Math.abs(foot.q.x)<.008});
    assert(k>=6&&k<144,w.k+' unreachable knee '+k);
  }
  return item;
}
function summarize(key,samples) {
  const leg=samples.flatMap(item=>item.feet),planted=[],rate=[],jerk=[];
  let prev;
  for(const cur of samples){
    if(prev){
      jerk.push(Math.abs(cur.hip-prev.hip)/cur.dt);
      for(const [j,f] of cur.feet.entries()){
        const last=prev.feet[j];
        if(f.plant&&last.plant)planted.push(f.toe.distanceTo(last.toe)/cur.dt);
        rate.push(Math.abs(f.k-last.k)/cur.dt);
      }
    }
    prev=cur;
  }
  const knees=leg.map(f=>f.k),ground=leg.map(f=>Math.min(f.heel.y,f.toe.y));
  const hip=samples.map(o=>o.hip),summary={
    key,v:fmt(samples.map(o=>o.v)),k:fmt(knees),plant:planted.length?fmt(planted):'-',
    y:fmt(ground),pelvis:fmt(hip),dy:fmt(jerk),kRate:fmt(rate)
  };
  report.push(summary);if(process.env.TRACE)console.log(Object.values(summary).join(' '));
  return {knees,ground,hip,rate,jerk,planted};
}
for(let i=1;i<=1000;i++){
  const v=stickSpeed(i/1000),last=stickSpeed((i-1)/1000);
  assert(v>=last && v-last<.008,'discontinuous speed at '+i);
}
assert.equal(stickSpeed(.14),0);assert.equal(stickSpeed(1),5.3);
assert.equal(stickSpeed(Math.SQRT2),5.3);
const violations=[];
const check=(condition,k)=>{if(!condition)violations.push(k);};
const roster=process.env.ROSTER?.split(',')||['setter','ace',FOLK[0]];
for(const [n,key] of roster.entries()){
  const w=world.hero=await walker(key),{p}=w;
  const fps=[60,30,45][n%3];
  for(const v of [0,.57,1.25,1.55,2.2,3.8,5.3,0]){
    const label=key+'/'+v;
    const q=[],base=w.steps;
    for(let i=0;i<fps*1.9;i++){
      const dt=n===2?(i%2?1/30:1/90):1/fps;
      p.dir={x:0,z:v};p.goal.x=0;p.goal.z=p.z+v*.5;p.goal.spd=v;
      m.update(dt);m.ev.length=0;
      const s=update(w,dt);
      if(i>fps*.62)q.push(s);
    }
    const {knees,ground,hip,planted,rate}=summarize(label,q);
    check(Math.min(...ground)>-.012,label+' soles below ground');
    if(!v) {
      check(Math.max(...knees)<21,label+' persistent knee bend');
      check(Math.max(...hip)-Math.min(...hip)<.012,label+' restless hip');
    }else{
      check(w.steps-base>=2,label+' missing steps');
      if(v<=1.55){
        check(Math.max(...hip)-Math.min(...hip)<.064,label+' excessive bob');
        check(avg(knees)<33,label+' crouch walk');
        check(Math.max(...rate)<920,label+' knee snap');
        check(planted.length>4&&avg(planted)<.19,label+' shoe slides');
      }
    }
  }
  world.drop(w);
}
// Constant input should not cause either partner to brake at a path sample.
world.us=await Promise.all(['setter','ace',FOLK[1]].map(k=>walker(k)));
world.hero=world.us[0];world.flank(0);
const party=(seconds,thumb,angle,label)=>{
  const dt=1/45,history=world.us.map(()=>[]);
  world.stick.y=-thumb;world.turn=angle;
  for(let i=0;i<seconds/dt;i++){
    world.drive(dt);m.update(dt);m.ev.length=0;
    world.us.forEach((w,n)=>history[n].push(update(w,dt)));
  }
  return history.map((seq,n)=>{
    const stable=seq.slice(Math.floor(seq.length*.6));
    const r=summarize(label+n,stable);
    if(label==='follow')check(Math.max(...stable.map(q=>Math.abs(q.v-stickSpeed(thumb))))<.14,label+n+' speed surges');
    if(label==='stop')check(Math.max(...r.knees)<22,label+n+' failed to rise');
    if(process.env.TRACE)console.log('transition',label+n,fmt(seq.slice(1).map((q,j)=>Math.abs(q.hip-seq[j].hip)/dt)));
    return seq;
  });
};
party(3,.45,0,'follow');
party(2,.87,Math.PI*.5,'corner');
party(1.7,.98,-Math.PI*.5,'return');
party(2.1,0,0,'stop');
console.log('gait samples',report.length,'walkers',roster,'errors',violations);
assert.equal(violations.length,0,violations.join(', '));
