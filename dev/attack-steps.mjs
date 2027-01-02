// node dev/attack-steps.mjs [--all]
// Exercise actual set selection first and then the drawn skeleton at game speed.
import assert from 'node:assert/strict';
import { PLAYERS, RIVALS } from '../js/config.js';
import {readFile} from 'node:fs/promises';
import {loadMotion} from '../js/motion.js';
import {Character,loadModel} from '../js/figure.js';
import {Animator} from '../js/anim.js';
import {lookOf} from '../js/looks.js';
import * as THREE from '../js/vendor/three.module.min.js';
import {Match,RNG} from '../js/sim.js';
import {Bot} from './bot/bot.mjs';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(_,fn)=>fn(new THREE.Texture());
await loadMotion();
const random=new RNG(123); Math.random=()=>random.next();


const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};

// On high outside sets the setter used to cancel an approach that hadn't
// started yet. Check the hand-off on both sides, leaving airborne quicks alone.
const all=process.argv.includes('--all');
const seen=new Set(), sides=new Set(), lanes=new Set();
let hits=0,late=0;
for(let i=0;i<(all?8:3);i++){
  const seed=11174+i;
  const m=new Match({seed,human:0,level:'normal',target:4,turn:seed%6,away:['bolt','crown','iron'][seed%3]});
  const bot=new Bot(m,{sig:.041,eye:.90,blk:.66,seed});
  m.pauseLen=.2;
  m.tmo=[0,0];
  for(let n=0;!m.over&&n<24000;n++){
    bot.frame(1/60);
    const waiting=new Set(m.players.filter(p=>p.act.k==='hit'&&p.act.decoy&&!p.act.run));
    m.update(1/60);
    for(const e of m.ev.splice(0)){
      if(e.type!=='set'||!e.to||e.to.air||e.to.act.k!=='hit'||e.to.act.decoy)continue;
      const p=e.to, a=p.act;
      if(a.tj-m.t<.025)continue;
      assert(a.run && a.start<=m.t, p.key+' fell back to walk on '+a.opt);
      assert.equal(p.goal.arr,a.tj,'take-off deadline changed');
      if(waiting.has(p)){
        assert(a.lateRun,'a pending approach took priority over a team-mate');
        late++;
      }
      sides.add(p.team);
      lanes.add(a.opt);
      hits++;
    }
    if(m.state==='point')m.pauseLen=.6;
  }
  assert(m.over,'unfinished match');
}
assert.equal(sides.size,2);
assert(late>0 && lanes.has('L') && lanes.has('R'));
console.log(hits,'live sets,',late,'with a pending run-up at release');

// A delayed high set may send the wing past the setter in the last
// 220 ms. A newly visible stride must not change the hand-off or feet
// in the simulation. An approach already started keeps its priority.
{
  const m=new Match({seed:56115,human:0,level:'hard',away:'bolt'});
  const [p,q]=m.court(0);
  m.players=[p,q];
  m.state='set';
  m.t=2;
  const yieldAtNet=(run,lateRun)=>{
    for(const [i,r] of [p,q].entries()){
      Object.assign(r,{x:i*.61,z:1,y:0,air:null,ox:0,oz:0,fx:0,fz:0,
        vx:0,vz:0,bvx:0,bvz:0,down:0,tight:0});
      r.act=i?{k:'set',tc:m.t-.1}:{k:'hit',tj:m.t+.21,run,lateRun};
    }
    m.separate(.01);
    // The next lunge uses the match heading, not the pose of the shoulders.
    p.yaw=Math.PI;
    p.goal.face='ball';
    p.vx=2;
    m.ball.x=-2; m.ball.z=0;
    m.turn(p,.01);
    return [p.x,p.z,q.x,q.z,p.yaw];
  };
  const pending=yieldAtNet(false,false);
  assert.deepEqual(yieldAtNet(true,true),pending);
  const active=yieldAtNet(true,false);
  assert.notDeepEqual(active.slice(0,4),pending.slice(0,4));
  assert.notEqual(active[4],pending[4]);
}

const tests=[
  // fps, distance, time before jump, angle, style, lane
  [60,2.20,.90,-.29,'','L'], [60,2.40,.80,.38,'','R'],
  [60,2.45,.75,.98,'slide','R'], [60,3.55,.84,-.28,'','P'],
  [60,1.06,.516,.42,'','Q'], [30,2.87,.66,-.30,'','L'],
  [60,1.57,.89,.512,'','R'], [30,3.86,.811,-.30,'','P'],
  [20,2.4,.82,.28,'','R'], [90,2.5,.80,-.32,'','L'], [120,2.5,.80,.32,'','R'],
];
let approaches=0,frames=0;
const reserves=['setter','xia','han','tang','elegant','tower'];
for(const [away,six] of [...RIVALS.map(k=>[k]),['iron',reserves]]){
  const m=new Match({seed:252,human:0,away,six,level:'normal',turn:0});
  const v=m.ball;
  for(const p of m.players){
    if(seen.has(p.key))continue;
    if(!all&&!['ace','lefty','quick','i_violet'].includes(p.key))continue;
    seen.add(p.key);
    const look=lookOf(p.key);
    const c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
    const r=new Animator(c,p);
    for(const [hz,d,span,angle,how,opt] of tests){
      const tag=[p.key,hz,d,how,opt].join(' ');
      const origin=new THREE.Vector3(0,0,4*p.s);
      const out=new THREE.Vector3(Math.sin(angle)*p.s,0,-Math.cos(angle)*p.s);
      const take=origin.clone().addScaledVector(out,d),tc=1+.39;
      const a={k:'hit',t0:1-span-.26,opt,how,tj:1,tc,start:1-span,decoy:true,fl:.43,
         p:{x:take.x+.18*p.s,y:p.d.h+1.07,z:take.z-.3*p.s}};
      Object.assign(m,{t:0,state:'set',beat:null,hold:false,lastTouch:null,touches:2,ev:[],hit:null});
      Object.assign(p,{act:a,on:true,fell:null,down:-8,air:null,x:0,y:0,z:p.s*4,vx:0,vz:0,yaw:p.s>0?Math.PI:0,ox:0,oz:0,goal:{x:take.x,z:take.z,arr:1}});
      Object.assign(v,{x:0,y:3.51,z:1*p.s,vx:.05,vy:.02,vz:0,path:null});
      r.placeFeet();
      const early=[],late=[];
      let hips=0,back=0,plant=0,closed=0,climb=0;
      const duration=Math.round(span*hz/.72);
      const dt=span/duration;
      for(let i=-6;i<=duration+Math.ceil(.15/dt);i++){
        const t=m.t=1-span+dt*i,u=Math.max(0,Math.min(1,i/duration));
        const v0=(i<0?0:d/span);a.run=i>=0;
        p.x=out.x*d*u;p.z=origin.z+out.z*d*u;
        p.vx=out.x*v0;p.vz=out.z*v0;
        if(u>=.23&&!m.hit){m.hit={p,tj:1,th:tc,pc:a.p,opt};a.decoy=false;a.t0=t;}
        if(i>=duration){a.jumped=true;p.air??={t0:1,v:4.2};p.y=4.2*(t-1)-4.905*(t-1)**2;}
        r.update(t,dt,1/hz,m,v);
        const h=r.attackRun, w=c.wp;

        const root=w[0], raw=c.matchPose;
        assert(w.every(z=>Number.isFinite(z.x+z.y+z.z)),tag+' nonfinite');
        frames++;
        if(!p.air && i>0){
          assert(h && h.u>0 && h.u<=1 && raw,tag+' missing run '+i);
          const spot=root.clone().sub(origin).dot(out);
          const speed=(spot-hips)*hz;
          hips=spot;
          const first=r.left?22:26, last=48-first;
          if(u>.23 && u<.44)early.push(speed);
          if(u>.57 && u<.9)late.push(speed);
          if(u>.59 && u<.83)back=Math.max(back, ...[9,16].map(j=>w[j-2].clone().sub(w[j]).dot(out)));
          if(u>.73 && u<.89 && w[first].y<r.ank+.048*r.s && w[last].y>w[first].y+.015*r.s)plant++;
          if(u>.876 && u<.97 && w[last].y<r.ank+.065*r.s){
            if(!how && w[first].y<r.ank+.07*r.s)closed++;
            if(how && w[first+1].y>w[last+1].y+.025*r.s)climb++;
          }
          if(u>.2){
            for(const j of [23,27])assert(w[j].y>=r.toeH-.015*r.s,tag+' toe below floor');
            for(const j of [7,8,14,15,20,21,24,25]){
              const diff=Math.abs(w[j].distanceTo(w[j+1])-raw[j].distanceTo(raw[j+1]));
              assert(diff<.000001,tag+' stretched limb '+j);
            }
          }
        }
        if(t>1.14)assert(!h,tag+' run leaked into strike');
      }
      assert(Math.max(...late)>Math.max(...early)*1.22,tag+' no drive');
      assert(back>.105*r.s,tag+' no backswing');
      if(!how && hz>=30)assert(plant && closed,tag+' missing foot placement '+plant+','+closed);
      if(how)assert(climb,tag+' slide blocked on two feet');
      // A late set can replace a decoy within the current jump. A new
      // approach before touchdown must never rewind its follow-through.
      if(hz===60 && opt==='L' && !how){
        const revised={...a,tc:tc+.02,swing:tc-.06};
        p.act=revised;
        r.choose(m.t,dt);
        assert.equal(r.airA,revised,tag+' late set ignored');
        const next=p.act={...a,tc:tc+3,decoy:true,run:false};
        r.choose(m.t,dt);
        assert.equal(r.airA,revised,tag+' next set took over in flight');
        revised.done=true;
        r.choose(m.t=tc+.38,dt);
        assert(r.sw.d>.32 && !r.sw.skipInk,tag+' follow-through restarted');
        assert.equal(p.act,next,tag+' next approach was discarded');
      }
      approaches++;
    }
    c.free();
  }
}
if(all)assert.deepEqual(seen,new Set(Object.keys(PLAYERS)));
console.log(seen.size,'athletes,',approaches,'approaches,',frames,'frames');
