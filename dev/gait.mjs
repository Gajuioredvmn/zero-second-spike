// node dev/gait.mjs — real street controller, game clocks, player rigs & foot IK
import {strict as assert} from 'node:assert';
import {readFile} from 'node:fs/promises';
import * as T from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {PLAYERS,lookOf} from '../js/looks.js';
import {loadMotion} from '../js/motion.js';
import {RNG,Match,Player} from '../js/sim.js';
import {World,stickSpeed} from '../js/walk.js';
import {FOLK,folk} from '../js/folk.js';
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
  const c=FOLK.includes(k)?await folk(k,null):new Character(await loadModel(l.style),l,kit,{height:PLAYERS[k].h});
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
  const dir=new T.Vector3(Math.sin(p.yaw),0,Math.cos(p.yaw));
  const fore=(j,k)=>W[j].clone().sub(W[k]).dot(dir);
  item.lean=Math.atan2(fore(4,0),W[4].y-W[0].y)*180/Math.PI;
  item.stride=fore(22,26);
  item.swing=fore(9,16);
  item.knees=fore(21,25);
  item.elbows=fore(8,15);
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
  const sync=(a,b)=>{
    const dot=(x,y)=>samples.reduce((sum,f)=>sum+f[x]*f[y],0);
    return dot(a,b)/Math.sqrt(dot(a,a)*dot(b,b));
  };
  const hands=sync('stride','swing'),arms=sync('knees','elbows');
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
  return {knees,ground,hip,rate,jerk,planted,hands,arms};
}
for(let i=1;i<=1000;i++){
  const v=stickSpeed(i/1000),last=stickSpeed((i-1)/1000);
  assert(v>=last && v-last<.008,'discontinuous speed at '+i);
}
assert.equal(stickSpeed(.14),0);assert.equal(stickSpeed(1),5.3);
assert.equal(stickSpeed(Math.SQRT2),5.3);
const violations=[];
const check=(condition,k)=>{if(!condition)violations.push(k);};
// The town stride checks limbs once, after the wrist filters. Resample
// the final pose independently, including both hands and all outfit cuts.
async function inspectArms(){
  await import('../js/streetfolk.js');
  const {fit,BASE}=await import('../js/fashion.js');
  const {dressOutside}=await import('../js/tailoring.js');
  const probe=new T.Vector3(),normal=new T.Vector3();
  const list=process.env.ROSTER?.split(',')||Object.keys(PLAYERS);
  const worst=[0,0],hits=[0,0],count=[0,0];
  for(const [ix,k] of list.entries()){
    const w=world.hero=await walker(k),{a,c,p}=w;
    if(c.court)dressOutside(c,fit({...BASE,top:ix%32*48,pants:ix%32*48}));
    const high=[0,0];
    function measure(kind,d){
      count[kind]++;
      high[kind]=Math.max(high[kind],d);
      worst[kind]=Math.max(worst[kind],d);
      if(d>.0005)hits[kind]++;
    }
    const dt=1/30;
    for(const v of [0,1.55,4.8,0])for(let i=0;i<32;i++){
      p.dir={x:0,z:v};p.goal.x=0;p.goal.z=p.z+v*.5;p.goal.spd=v;
      m.update(dt);m.ev.length=0;a.update(m.t,dt,dt,m,m.ball);
      for(const j of [7,14]){
        for(let b=3;b<=10;b++){
          const part=b>5?j+1:j,t=b>5?(b-5)/5:b/5;
          const r=c.armRadius(part,t)-(c.armPad||0);
          probe.lerpVectors(c.wp[part],c.wp[part+1],t);
          measure(0,c.outOf(probe,r,normal)?normal.length():0);
        }
        const hand=c.handPieces(j===7?0:1);
        for(const b of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,19]){
          const r=hand.r[b]/c.scale,pt=hand.b[b];
          const d=c.outOfLeg(pt,r,normal)?normal.length():0;
          measure(1,Math.max(d,c.outOf(pt,r,normal,false,false,true)?normal.length():0));
        }
      }
    }
    if(process.env.TRACE)console.log(k,'arm/hand mm',high.map(q=>(q*1000).toFixed(2)).join('/'));
    check(high.every(q=>q<=.0005),k+' stride clearance');
    world.drop(w);
  }
  console.log('street arms and fingers',{walkers:list.length,count,hits,worst});
  assert.deepEqual(violations,[]);
}
async function inspectStride(){
  if(process.env.ALL==='1'||process.env.ROSTER)await import('../js/streetfolk.js');
  const roster=process.env.ROSTER?.split(',')||(process.env.ALL==='1'?Object.keys(PLAYERS):['setter','ace',...FOLK]);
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
      const {knees,ground,hip,planted,rate,hands,arms}=summarize(label,q);
      check(Math.min(...ground)>-.012,label+' soles below ground');
      if(!v) {
        check(Math.max(...knees)<19,label+' persistent knee bend');
        check(Math.max(...hip)-Math.min(...hip)<.012,label+' restless hip');
      }else{
        check(w.steps-base>=2,label+' missing steps');
        if(v>=1.25){
          if(process.env.TRACE)console.log('counter-swing',label,hands.toFixed(3),arms.toFixed(3));
          check(hands<-.68 && arms<-.38,label+' same-side swing');
        }
        if(v>=3.8){
          const swing=q.map(f=>f.swing),lean=q.map(f=>f.lean);
          if(process.env.TRACE)console.log('run',label,fmt(swing),fmt(lean));
          check(Math.min(...knees)>16,label+' stiff landing');
          check(Math.min(...swing)<-.20&&Math.max(...swing)>.20,label+' hands stuck near waist');
          check(avg(lean)>3,label+' upright run');
        }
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
  // Constant input should move the hero smoothly, with both teammates offstage.
  world.us=await Promise.all(['setter','ace',FOLK[1]].map(k=>walker(k)));
  world.hero=world.us[0];world.on=true;
  const solo=()=>{
    assert.deepEqual(world.present.map(w=>w.k),[world.hero.k]);
    assert.equal(m.players.length,1);
    for(const w of world.us.slice(1)){
      assert.ok(!world.an.has(w.p) && !w.c.group.parent && !w.c.group.visible,'ghost teammate');
      assert.equal(speed(w.p),0);
    }
  };
  world.syncParty();solo();
  const party=(seconds,thumb,angle,label)=>{
    const dt=1/45,history=world.present.map(()=>[]);
    world.stick.y=-thumb;world.turn=angle;
    for(let i=0;i<seconds/dt;i++){
      world.drive(dt);m.update(dt);m.ev.length=0;
      world.present.forEach((w,n)=>history[n].push(update(w,dt)));
    }
    return history.map((seq,n)=>{
      const stable=seq.slice(Math.floor(seq.length*.6));
      const r=summarize(label+n,stable);
      if(label==='follow')check(Math.max(...stable.map(q=>Math.abs(q.v-stickSpeed(thumb))))<.14,label+n+' speed surges');
      if(label==='stop')check(Math.max(...r.knees)<19,label+n+' failed to rise');
      if(process.env.TRACE)console.log('transition',label+n,fmt(seq.slice(1).map((q,j)=>Math.abs(q.hip-seq[j].hip)/dt)));
      return seq;
    });
  };
  party(3,.45,0,'follow');
  party(2,.87,Math.PI*.5,'corner');
  party(1.7,.98,-Math.PI*.5,'return');
  party(2.1,0,0,'stop');
  solo();
  // Rejoin at dialogue marks after travelling, then leave the pavement
  // again on dismissal. No stale drawables or duplicate players on repeat.
  for(const mode of ['talk','foe','talk','foe']){
    world.mode=mode;if(mode==='talk')world.meet();
    world.syncParty();world.syncParty();
    assert.equal(m.players.length,3);
    assert.equal(world.present.length,3);
    for(const [i,w] of world.us.entries()){
      assert.ok(w.c.group.parent && world.an.has(w.p));
      for(const v of world.us.slice(0,i)){
        const d=Math.hypot(v.p.x-w.p.x,v.p.z-w.p.z);
        assert.ok(d>.72&&d<3.4,'teammate placement '+d);
      }
    }
    world.mode='walk';world.syncParty();solo();
  }
  // A close-up can hide a body even while its parent is attached.
  // Recover both the hidden mesh and its draw group when the team regathers.
  town.g=new T.Group();
  const friend=world.us[1].c;
  friend.fade(0,1);
  world.mode='talk';world.meet();world.syncParty();
  assert.ok(friend.mesh.visible&&friend.group.visible&&friend.fd===1);
  world.mode='walk';world.syncParty();solo();
  for(const w of world.us)w.c.fade?.(0,1);
  const team=world.lend(world.us);
  assert.equal(team.size,3);
  assert.equal(m.players.length,0);
  assert.equal(world.an.size,0);
  for(const c of team.values())assert.ok(c.group.visible&&c.fd===1);
  world.back(world.us);world.syncParty();solo();
  // A waiting trio should not all start the same greeting at spawn.
  // Only the intended listener follows the speaker. A challenge breaks
  // off their conversation before anyone starts to run.
  const g={at:[-22,14.5],L:world.us,st:'home'};
  const speakers=new Set();
  let replies=0,prev;
  for(let i=0;i<540;i++){
    world.chatNearby(g,6);
    const talking=g.L.filter(({a})=>a.card?.ambient && a.card.t0+a.card.T>m.t);
    assert(talking.length<=1,'simultaneous ambient gestures');
    if(talking.length){
      const w=talking[0];
      speakers.add(w.k);
      if(prev!==w.a.card){
        assert(g.L.some(v=>v!==w && v.a.townListen?.at===w.c),'listener missed gesture');
        prev=w.a.card;replies++;
      }
    }
    m.t+=1/30;
  }
  assert.equal(speakers.size,3,'missing turn to speak');
  assert(replies>=3);
  g.st='run';
  world.chatNearby(g,4);
  assert(g.L.every(w=>!w.a.card?.ambient&&!w.a.townListen),'ambient pose while chasing');
  console.log('gait samples',report.length,'walkers',roster,'turns',replies,'errors',violations);
  assert.equal(violations.length,0,violations.join(', '));
}
if(process.env.STREET_ARMS)await inspectArms();
else await inspectStride();
