// node dev/offball.mjs. Exercise every live-ball routine independently of
// rotations. The counts below are coverage tests, not one match's usage.
import assert from 'node:assert/strict';
import { offBall, playsBySituation } from '../js/offball.js';
import { poseAt } from '../js/courtSteps.js';
import { PLAYERS } from '../js/config.js';

const makeMatch=()=>({state:'toss',serving:1,rally:0,t:0,players:[],ball:{x:2,z:0}});
function create(key,m=makeMatch()) {
  const p={key,d:PLAYERS[key],team:0,s:1,slotNow:m.players.length+1,on:true,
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
  if(k==='offer')p.act={k:'hit',start:1.3};
}
function frame(rig,t,options={}) {
  const S={stand:true,drop:0,spread:[0,0],...options};
  rig.m.t=t;
  offBall(rig,S);
  return S;
}
const players=Object.keys(PLAYERS), profiles=new Set();
const clips=Object.values(playsBySituation).flat();
assert.equal(Object.keys(playsBySituation).length,12);
assert.equal(clips.length,208);
assert.equal(new Set(clips.map(c=>c.name)).size,clips.length);
assert.equal(new Set(clips.map(c=>c.id)).size,clips.length);
// Use the same court side, direction and normalised times for everyone.
// Neither duration, names, mirror images nor wrist rotations make a new path.
function path(clip,key,k){
  return [.22,.48,.72,.86].flatMap(u=>{
    const d=poseAt(clip,key,k,1,u), b=d.body;
    return [...d.near.slice(0,3),...d.far.slice(0,3),b[0],b[4],b[6],
      ...d.lead.slice(0,2),...d.trail.slice(0,2)];
  });
}
for(const key of players){
  const rig=create(key), geometry=new Set(), ids=new Set();
  for(const [k,bank] of Object.entries(playsBySituation)){
    for(let i=0;i<bank.length;i++){
      cue(rig,k);
      const sim=()=>JSON.stringify({...rig.m,t:0});
      const before=sim(), start=frame(rig,0), beat=rig.coverBeat;
      assert(!start.offBall && !start.cp);
      assert.equal(beat.key,k);
      const clip=bank[beat.index], track=path(clip,key,k);
      assert(track.every(Number.isFinite));
      geometry.add(track.map(n=>Math.round(n*50)).join());
      assert(!ids.has(clip.id),key+' repeated '+clip.id);
      ids.add(clip.id);
      let peak=0, prev=0;
      for(let f=1;f<=30;f++){
        const s=frame(rig,f/30), o=s.offBall;
        if(!o)continue;
        assert.equal(o.id,clip.id);
        assert.equal(s.courtStep.beat,beat);
        assert.equal(s.courtStep.draw,o.draw);
        assert(o.u>prev);
        prev=o.u;
        peak=Math.max(peak,o.w);
        assert(Object.values(s.cp).every(Number.isFinite));
        for(const arm of [o.draw.near,o.draw.far]){
          assert(arm.slice(0,5).every(Number.isFinite));
          assert(['soft','read','cradle'].includes(arm[5]));
        }
      }
      assert(peak>.95 && prev>.90 && beat.complete && beat.done,clip.name);
      assert(!frame(rig,1.1).offBall && rig.coverBeat===beat);
      assert.equal(sim(),before);
    }
  }
  assert.equal(geometry.size,clips.length,key);
  profiles.add(path(playsBySituation.take[0],key,'take').map(n=>Math.round(n*100)).join());
}
assert.equal(profiles.size,59);

// A freeze, an interruption, a short flight or a jump in the clock cannot
// turn a fragment into an entire move. Neither can a new ball on the same lane.
for(const kind of ['freeze','short','cut','replace']){
  const r=create('quick');
  cue(r,'take');
  if(kind==='short')r.m.hit.th=.24;
  frame(r,0);
  const first=r.coverBeat;
  for(let i=1;i<=6;i++)frame(r,i/30);
  if(kind==='short')assert(!frame(r,.2).courtStep);
  if(kind==='freeze'){
    const frames=first.frames;
    for(let i=0;i<30;i++)frame(r,.2);
    assert.equal(first.frames,frames);
  }else if(kind==='replace'){
    r.m.hit={...r.m.hit,th:1.7};
    frame(r,.21);
    assert.notEqual(first,r.coverBeat);
  }else if(kind==='cut')frame(r,1);
  else for(let i=7;i<=30;i++)frame(r,i/30);
  assert(!first.complete);
}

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
assert.deepEqual(sample(30,3).offBall,sample(60,3).offBall);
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
console.log(profiles.size,'individual profiles, 12 live situations, 208 whole routines, timing and exclusions OK');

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
            // Measure the whole shift in one cue, subtracting the court run.
            // A wave or a translating frozen figure cannot pass this test.
            const hip=c.wp[0].clone();
            hip.x-=p.x;
            hip.z-=p.z;
            const stance=c.wp[22].clone().sub(c.wp[26]);
            if(obj.beat!==a.coverBeat) {
              Object.assign(obj,{beat:a.coverBeat,first:rel,hip,stance,arm:0,shift:0,feet:0});
            }
            const delta=Math.max(...rel.map((v,i)=>v.distanceTo(obj.first[i])));
            obj.arm=Math.max(obj.arm,delta);
            obj.shift=Math.max(obj.shift,hip.distanceTo(obj.hip));
            obj.feet=Math.max(obj.feet,stance.distanceTo(obj.stance));
            assert(Number.isFinite(obj.arm+obj.shift+obj.feet));
            if(obj.arm>.025 && obj.shift>.012 && obj.feet>.018)checked.add(p.key);
          }
        }
      }
    }
  }
  assert.deepEqual(checked,new Set(players));
  console.log(checked.size,'on-court players moving wrists, pelvis and feet during the opposing serve');
}
await courtTest();
