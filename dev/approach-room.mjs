// node dev/approach-room.mjs
// Replay a pipe past the setter and the recovering libero on both sides.
// The contact solver must still receive the unshifted drawing.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../js/vendor/three.module.min.js';
import {loadModel,Character,segseg} from '../js/figure.js';
import {lookOf} from '../js/looks.js';
import {loadMotion} from '../js/motion.js';
import {Animator} from '../js/anim.js';
import {Match,RNG} from '../js/sim.js';
import {finishTeams} from '../js/team.js';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(_,done)=>done(new T.Texture());
await loadMotion();
const random=new RNG(504);
Math.random=()=>random.next();
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const V=(...x)=>new T.Vector3(...x), X=V(), Y=V();
const body=[[0,2,.14],[2,4,.144],[5,5,.12],[7,8,.046],[8,9,.035],[9,10,.031],
  [14,15,.046],[15,16,.035],[16,17,.031],[20,21,.074],[21,22,.053],[22,23,.045],
  [24,25,.074],[25,26,.053],[26,27,.045]];
function clearance(C,D){
  const a=C.wp.slice(), b=D.wp.slice();
  a[5]=a[5].clone().add(V(0,.105*C.scale,0));
  b[5]=b[5].clone().add(V(0,.105*D.scale,0));
  let gap=Infinity;
  for(const [i,j,r] of body)for(const [k,l,s] of body)
    gap=Math.min(gap,segseg(a[i],a[j],b[k],b[l],X,Y)-r*C.scale-s*D.scale);
  return gap;
}
const actor=async p=>{
  const l=lookOf(p.key), c=new Character(await loadModel(l.style),l,kit,{height:p.d.h});
  const a=new Animator(c,p);
  a.ph=.13;
  return a;
};
let frames=0,shots=0,near=0,uncovered=0,worst=1,plants=0,checks=0;
for(const team of [0,1]){
  const m=new Match({away:'iron',seed:305,human:0,level:'normal'});
  const [runner,partner]=await Promise.all(
    (team?['i_cannon','i_libero']:['ace','libero']).map(k=>actor(m.players.find(p=>p.key===k))));
  const {p,c}=runner, q=partner.p, s=p.s;
  for(const hz of [20,30,60,90,120])for(const kind of ['set','ready','recv'])for(const early of [false,true,'cover']){
    const decoy=early==='cover';
    if(decoy && kind==='recv')continue;
    const tag=[team,hz,kind,decoy?'cover':early?'early':'full'].join(' ');
    const an=new Map([[p,runner],[q,partner]]);
    const g={an,m};
    const dt=1/hz, begin=.2, jump=begin+1, contact=jump+.38;
    const stride={k:'hit',opt:'P',how:'',tj:jump,tc:contact,t0:0,start:begin,decoy:true,
      run:false,fl:.42,p:{x:.41*s,y:p.d.h+1.06,z:2.85*s}};
    const reset=(a,z)=>{
      const {p}=a;
      Object.assign(p,{on:true,fell:null,air:null,down:-8,y:0,x:0,z:s*z,ox:0,oz:0,vx:0,vz:0,yaw:s===1?Math.PI:0});
      p.goal={x:0,z:p.z};
      p.act={k:'ready',t0:-1};
      a.stepRoom=a.attackRun=null;
      a.placeFeet();
    };
    reset(runner,6.65);
    reset(partner,5.32);
    p.goal={x:.22*s,z:s*3.15,arr:jump};
    p.act=stride;
    Object.assign(m,{t:0,state:'pass',beat:null,hold:false,lastTouch:null,touches:1,ev:[],hit:null});
    Object.assign(m.ball,{x:.33*s,y:3.52,z:2*s,vx:.03,vy:.02,vz:0,path:null});
    let moved=false, lastStep=null, released=false;
    for(let n=0;n<=Math.round((contact+.08)*hz);n++){
      const time=m.t=n/hz, u=Math.min(1,Math.max(0,time-begin));
      stride.run=time>=begin;
      p.x=s*.22*u; p.z=s*(6.65-3.50*u);
      p.vx=u>0?.22*s:0;p.vz=u>0?-3.50*s:0;
      if(decoy && u>.48 && p.act===stride) {
        p.act={k:'ready',cover:true,t0:time};
        p.goal={x:-1.2*s,z:3.15*s};
      }
      if(u>.28 && !m.hit && !decoy){
        m.state='set';
        m.hit={p,tj:jump,th:contact,pc:stride.p,opt:'P'};
        stride.decoy=false;
      }
      const prior=runner.attackRun?.u;
      const launch=!decoy && !p.air && time>=jump-(early?.05:0);
      if(launch){
        stride.jumped=true;
        stride.tj=time;
        p.air={t0:time,v:4.2};
      }
      if(p.air)p.y=4.2*(time-p.air.t0)-4.905*(time-p.air.t0)**2;
      runner.update(time,dt,dt,m,m.ball);
      if(decoy && p.act.k==='ready' && runner.attackRun?.cover)released=true;
      if(early && launch && prior>.91){
        assert(runner.attackRun.u<=prior+dt+.00001,tag+' jumped to the last print');
        assert(runner.attackRun.u<.997,tag+' skipped the take-off');
      }
      // Use a natural waiting rig, then mark the occupied lane for
      // each kind of protected contact independently of the setter IK.
      partner.update(time,dt,dt,m,m.ball);
      const old=q.act;
      q.act={k:kind,tc:time,t0:time-.2};
      const original=c.wp[0].clone(), expected=(c.matchPose||c.wp)[0].clone();
      const still=partner.c.wp[9].clone();
      const pos=[p.x,p.z,p.vx,p.vz,p.goal.arr,q.x,q.z,m.t,m.hit?.p.key];
      const gap=clearance(c,partner.c);
      if(gap<0)uncovered++;
      finishTeams(g,dt);
      assert.deepEqual([p.x,p.z,p.vx,p.vz,p.goal.arr,q.x,q.z,m.t,m.hit?.p.key],pos,tag+' moved the play');
      assert(expected.distanceTo((c.matchPose||c.wp)[0])<1e-6,tag+' leaked into contacts');
      if(kind==='set' || kind==='recv'&&m.state==='pass')
        assert(still.distanceTo(partner.c.wp[9])<1e-6,tag+' moved a fixed hand');
      if(gap<.5){
        const margin=clearance(c,partner.c);
        worst=Math.min(worst,margin);
        assert(margin>=-.002,tag+' overlaps '+margin+' at '+time);
        near++;
      }
      const run=runner.attackRun;
      if(run && !p.air && run.weight>.98){
        const shoe=c.wp[22], h=shoe.y-runner.ank;
        // A shoe that has already landed must not be translated across
        // the floor by the lane offset on the next frame.
        if(lastStep && h<.008 && lastStep.h<.008 && hz>=60 &&
          run.u>.475 && run.u<.565 && !run.release && lastStep.u>.475){
          assert(shoe.distanceTo(lastStep.shoe)<.014,tag+' sliding on the plant '+time);
          plants++;
        }
        if(run.cover && !lastStep?.cover){
          assert(lastStep && lastStep.shoe.distanceTo(shoe)<.09,tag+' shifted into cover');
          checks++;
        }
        lastStep={h,shoe:shoe.clone(),u:run.u,cover:!!run.cover};
      }
      const dx=original.distanceTo(c.wp[0]);
      if(dx>.04)moved=true;
      if(m.hit?.p===p && time>=contact-.1)assert(dx<1e-6,tag+' moved the contact');
      if(n===Math.floor(hz*.65)){
        const poses=[runner,partner].map(a=>a.c.wp[0].clone());
        for(const a of [runner,partner])a.restoreReach();
        // A freeze redraws both poses before finishTeams. Restore
        // the footwork first so only the lane offset is applied again.
        for(const [i,a] of [runner,partner].entries()){
          const back=poses[i].clone().sub(a.stepRoom||V()).sub(a.c.wp[0]);
          for(const joint of a.c.wp.slice(0,40))joint.add(back);
        }
        finishTeams(g,0);
        for(const [i,a] of [runner,partner].entries())
          assert(a.c.wp[0].distanceTo(poses[i])<1e-6,tag+' shifted while frozen');
      }
      frames++;
      q.act=old;
    }
    if(decoy)assert(released && !runner.attackRun,tag+' did not step back into cover');
    assert(moved,tag+' did not step around teammate');
    g.crossSides=new Map();
    runner.stepRoom=V(.28,0,-.15);
    m.state='point';
    finishTeams(g,dt);
    assert(!runner.stepRoom,tag+' offset carried to the next point');
    shots++;
  }
  c.free();partner.c.free();
}
assert(uncovered>100 && near>500);
assert(plants>100 && checks===20);
console.log(plants,'planted-foot samples,',checks,'transitions to cover');
console.log(shots,'crossings,',frames,'frames,',uncovered,'raw overlaps,',near,'near frames, min clearance (mm)',(worst*1000).toFixed(1));
