// node dev/offball.mjs. Exercise every live-ball drawing independently of
// rotations. The counts below are coverage tests, not one match's usage.
import assert from 'node:assert/strict';
import { offBall } from '../js/offball.js';
import { PLAYERS } from '../js/config.js';

const makeMatch=()=>({state:'toss',serving:1,rally:0,t:0,players:[],ball:{x:2,z:0}});
function create(key,m=makeMatch()) {
  const p={key,d:PLAYERS[key],team:0,slotNow:m.players.length+1,on:true,
    x:-2+m.players.length,z:5,yaw:Math.PI,vx:0,vz:0,act:{k:'ready'},down:-2,landT:-2};
  m.players.push(p);
  return {m,p};
}
function cue({m,p},k) {
  m.t=0;
  m.dig=m.setPlan=null;
  m.serving=k==='send'?0:1;
  m.state='toss';
  m.hit={p:{team:k==='cover'?0:1},tc:1,th:1};
  p.act={k:'ready'};
  if(['seam','save','recover'].includes(k))m.dig={tl:1,def:k==='recover'?1:0,touched:k==='save'};
  if(['build','offer','read','shade'].includes(k)){
    m.state='pass';
    m.setPlan={ts:1,i:k==='build'||k==='offer'?0:1};
  }
  if(['cover','floor','close'].includes(k))m.state='set';
  if(k==='shade'||k==='close')p.act.k='blkReady';
  if(k==='offer')p.act={k:'hit',start:1};
}
function frame(rig,t,options={}) {
  const S={stand:true,drop:0,spread:[0,0],...options};
  rig.m.t=t;
  offBall(rig,S);
  return S;
}
const stages={send:14,take:14,seam:14,recover:14,offer:9,build:14,read:14,shade:9,close:9,cover:14,floor:14,save:9};
const players=Object.keys(PLAYERS), profiles=new Set();
for(const key of players){
  const rig=create(key), geometry=new Set(), names=new Set(), profile=[];
  for(const [k,n] of Object.entries(stages)){
    for(let i=0;i<n;i++){
      cue(rig,k);
      const before=JSON.stringify(rig.p);
      const start=frame(rig,0);
      assert(!start.offBall && !start.cp);
      const a=frame(rig,.4), b=frame(rig,.79);
      assert.equal(rig.coverBeat.key,k);
      const {name,first,last,w}=a.offBall;
      assert.equal(b.offBall.name,name);
      assert(w>.38 && b.offBall.near>a.offBall.near && b.offBall.far>a.offBall.far);
      assert.notDeepEqual(first,last);
      for(const [near,far,body] of [first,last]){
        assert.equal(body.length,6);
        for(const arm of [near,far]){
          assert.equal(arm.length,6);
          assert(arm.slice(0,5).every(Number.isFinite));
          assert(['soft','read','cradle'].includes(arm[5]));
        }
      }
      assert(Object.values(a.cp).every(Number.isFinite));
      assert.equal(JSON.stringify(rig.p),before);
      names.add(name);
      geometry.add(JSON.stringify([first,last]));
      if(!i)profile.push([name,rig.coverBeat.start,a.offBall.span,a.drop]);
    }
  }
  assert.equal(names.size,148);
  assert.equal(geometry.size,names.size);
  profiles.add(JSON.stringify(profile));
}
assert.equal(profiles.size,31);

// Rotate players with different recent histories into the same lane.
const m=makeMatch(), squad=players.slice(0,6).map(k=>create(k,m));
for(let i=0;i<66;i++) {
  m.rally++;
  cue(squad[0],'take');
  const active=squad.filter((r,j)=>i%4===0 || i%(j+2));
  for(const r of active)frame(r,0);
  const names=active.map(r=>frame(r,.58).offBall.name);
  assert.equal(new Set(names).size,names.length);
}
const sample=(hz,speed)=>{
  const r=create('quick');
  cue(r,'floor');
  r.p.vx=speed;
  for(let i=0;i<hz/2;i++)frame(r,i/hz);
  return frame(r,.5);
};
assert.deepEqual(sample(30,3),sample(60,3));
assert(sample(30,4).offBall.balance<sample(30,0).offBall.balance);
const exclusions=[
  r=>r.p.air={}, r=>r.p.on=false, r=>r.p.down=1, r=>r.p.landT=.35,
  r=>r.p.act={k:'hit',run:true},r=>r.p.act={k:'blk',wait:false},
  r=>r.m.dig={def:0,b:{p:r.p}}, r=>r.m.hold=true, r=>r.m.state='point',
  r=>r.m.state='serveWait', r=>r.m.over=true, r=>r.m.opt={drill:true}
];
for(const stop of exclusions){
  const r=create('libero');
  cue(r,'take');
  frame(r,0);
  stop(r);
  assert(!frame(r,.5).offBall && !r.coverBeat);
}
for(const key of ['ik','cp','exchange','solo','warp','hold','kick','nofoot']){
  const r=create('setter');
  cue(r,'seam');
  frame(r,0);
  assert(!frame(r,.5,{[key]:true}).offBall && !r.coverBeat);
}
console.log(profiles.size,'individual profiles, 12 live situations, 148 distinct responses, timing and exclusions OK');

// Run actual serve receptions through the animator too. Comparing local
// wrists relative to the shoulders rules out movement from running alone.
async function courtTest(){
  const {readFile}=await import('node:fs/promises');
  const THREE=await import('../js/vendor/three.module.min.js');
  const {loadModel,Character}=await import('../js/figure.js');
  const {lookOf}=await import('../js/looks.js');
  const {loadMotion}=await import('../js/motion.js');
  const {Animator}=await import('../js/anim.js');
  const {Match}=await import('../js/sim.js');
  const {TEAMS}=await import('../js/config.js');
  globalThis.fetch=async url=>({json:async()=>JSON.parse(await readFile(new URL('../'+url,import.meta.url)))});
  THREE.TextureLoader.prototype.load=(url,done)=>done(new THREE.Texture());
  await loadMotion();
  const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
  const checked=new Set(), dt=1/30;
  const extra=['setter','tang','quick','xia','ace','han'];
  for(const home of Object.keys(TEAMS)){
    for(const six of home==='gale'?[TEAMS[home].six,extra]:[TEAMS[home].six]){
      for(const turn of [0,3]){
        const away=home==='iron'?'gale':'iron';
        const m=new Match({home,away,six,turn,human:0,seed:1});
        m.serving=1;
        m.placeForServe(true);
        const court=m.court(0), active=[];
        for(const p of court){
          if(checked.has(p.key))continue;
          const look=lookOf(p.key);
          const c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
          const a=new Animator(c,p);
          a.seed=.3;
          a.ph=.22;
          a.placeFeet();
          active.push({a,c,p});
        }
        if(!active.length)continue;
        m.toss('jump');
        for(let n=0;n<32;n++){
          const prev=m.t;
          m.update(dt);
          const distinct=new Set();
          for(const obj of active){
            const {a,c,p}=obj;
            a.update(m.t,m.t-prev,dt,m,m.ball);
            const play=a.S.offBall;
            if(!play || play.w<.5)continue;
            assert(a.S.guard && a.S.cp && !a.S.ik);
            assert(!distinct.has(play.name),play.name);
            distinct.add(play.name);
            const rel=[7,14].map(j=>c.wp[j+2].clone().sub(c.wp[j]));
            if(!obj.first)obj.first=rel;
            const delta=Math.max(...rel.map((v,i)=>v.distanceTo(obj.first[i])));
            assert(Number.isFinite(delta));
            if(delta>.025)checked.add(p.key);
          }
        }
      }
    }
  }
  assert.deepEqual(checked,new Set(players));
  console.log(checked.size,'on-court players with moving wrists during the opposing serve');
}
await courtTest();
