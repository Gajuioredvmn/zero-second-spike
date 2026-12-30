import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {loadMotion} from '../js/motion.js';
import {lookOf} from '../js/looks.js';
import {Match,Path} from '../js/sim.js';
import {Animator} from '../js/anim.js';
import {displayBall} from '../js/contact.js';
import {BALL_R,PLAYERS} from '../js/config.js';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(_,done)=>done(new THREE.Texture());
await loadMotion();
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
Math.random=()=>.35;
import {RIVALS} from '../js/config.js';
import {Smash} from '../js/smash.js';
import {driveLoad} from '../js/exertion.js';

const V=(...args)=>new THREE.Vector3(...args);
const from={type:'attack',kind:'spike',charge:1,p:{team:1}};
const to={type:'recv',p:{team:0},speed:25,style:'plat'};
assert.equal(driveLoad(to,from),1);
assert.equal(driveLoad({...to,speed:9},from),0);
assert.equal(driveLoad({...to,type:'shank'},from),0);
assert.equal(driveLoad({...to,style:'over'},from),0);
assert.equal(driveLoad({...to,serve:true},from),0);
for(const a of [{kind:'roll'},{tip:true},{type:'block'},{p:{team:0}}])
  assert.equal(driveLoad(to,{...from,...a}),0);
const seen=new Set(),samples={};
const fps=+(process.env.FPS||60),dt=1/fps;
function distance(p,x,y,r){
  const d=y.clone().sub(x),a=p.clone().sub(x);
  return a.addScaledVector(d,-Math.min(1,Math.max(0,d.dot(a)/(d.lengthSq()||1)))).length()-r-BALL_R;
}
const roster=RIVALS.map(away=>[away]);
roster.push(['iron',['setter','xia','han','tang','elegant','tower']]);
for(const [away,six] of roster){
 const m=new Match({human:0,seed:1,level:'normal',away,six,target:3});
 for(const p of m.players){
  if(seen.has(p.key))continue;
  seen.add(p.key);
  const look=lookOf(p.key),c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
  const film=Object.assign(Object.create(Smash.prototype),{g:{ch:new Map([[p,c]]),m}});
  for(const [style,how,x,y,z] of [['plat','pass',.16,.82,.60],['dive','dive',.5,.4,.80],['dive','slide',.3,.165,.92]]){
   const dir=p.team?1:-1,pos=V(x*dir,y,p.s*(4-z)),original=pos.clone();
   const act={k:'recv',t0:.6,tc:1,p:pos,style,how,sd:dir,gx:0,gz:4*p.s};
   Object.assign(p,{on:true,x:0,y:0,z:4*p.s,yaw:p.s===1?Math.PI:0,vx:0,vz:0,air:null,down:0,ox:0,oz:0,act,fell:null});
   Object.assign(m,{state:'set',t:.6,rt:.6,beat:null,hold:false,ev:[],lastTouch:null});
   const inc=V(6*dir,-9,16*p.s),out=V(-dir*2,8,-4*p.s);
   m.ball.path=new Path(1,pos,inc,-9.81);m.dig={b:{p,tc:1,P:pos},path:m.ball.path,def:p.team,spd:25,info:{}};
   const a=new Animator(c,p);a.seed=.3;a.ph=0;a.placeFeet();
   const e={p,type:'recv',grade:'g',style,pos,speed:25,q:.7,brace:1};
   const prev={...from,p:{team:1-p.team},charge:p.team};
   for(let n=0;n<12;n++){
     m.t=m.rt=.6+n/30;
     a.update(m.t,1/30,1/30,m,m.ball);
   }
   m.ball.path=new Path(1,pos,out,-9.81);
   Object.assign(m,{t:1,rt:1,state:'pass',lastTouch:p,touches:1,ev:[e]});
   a.absorb(e,1,prev,m);
   const T=a.impact.hold;
   let start,foot,min=2,minHip=2,maxLid=0,maxGap=-10,minHand=2,clear=true;
   let last=0,maxSlide=0,lowest=0;
   for(let n=0;n<=Math.ceil(T*fps);n++){
     m.rt=1+n*dt;
     a.update(1,n===0?1/30:0,dt,m,m.ball);
     if(c.kick)break;
     const view=displayBall(film.contact(pos,e,dt),[c]);
     const b=V().copy(view), w=c.wp;
     if(!n){start=b.clone();foot=[w[22].clone(),w[26].clone()];}
     assert(view.cushion && b.y>=BALL_R);
     assert(pos.equals(original) && m.t===1 && m.lastTouch===p);
     min=Math.min(min,b.y);minHip=Math.min(minHip,w[0].y);
     maxLid=Math.max(maxLid,...c.fu.uSh.value.toArray());
     let gap=1;
     for(const i of [0,1]){
       const j=i?15:8,h=c.handPieces(i);
       gap=Math.min(gap,distance(b,w[j],w[j+1],.034*c.scale));
       for(let k=0;k<h.a.length;k++){
         gap=Math.min(gap,distance(b,h.a[k],h.b[k],h.r[k]));
         minHand=Math.min(minHand,Math.min(h.a[k].y,h.b[k].y)-h.r[k]);
       }
       if(foot[i].y<.19*c.scale)maxSlide=Math.max(maxSlide,foot[i].distanceTo(w[i?26:22]));
     }
     maxGap=Math.max(maxGap,gap);lowest=Math.min(lowest,gap);
     clear&&=a.armsClear();
     last=b.distanceTo(start);
   }
   if(!start)continue;
   const vals={key:p.key,fall:start.y-min,hip:minHip,slide:maxSlide,maxLid,last,maxGap,lowest,minHand,clear};
   const why=how+' '+JSON.stringify(vals);
   assert(maxGap<.002 && lowest>-.0001 && minHand>=0 && clear,why);
   assert(last<.002 && maxLid>.55,why);
   if(style==='plat')assert(vals.fall>.095 && maxSlide<.003,why);
   if(how==='dive')assert(vals.fall>.06,why);
   (samples[how]??=[]).push(vals);
   if(process.env.TRACE)console.log(JSON.stringify({...vals,how}));
   for(let i=1;i<=Math.ceil(.53*fps);i++){
     m.t=1+i*dt;m.rt+=dt;
     a.update(m.t,dt,dt,m,m.ball);
     assert(!c.cushion && Number.isFinite(c.wp[0].y));
   }
   assert(!a.impact && !a.load);
  }
  c.free();
 }
}
assert.equal(seen.size,Object.keys(PLAYERS).length);
assert.equal(samples.pass.length,seen.size);
for(const [k,rows] of Object.entries(samples)){
 const stats={n:rows.length,clear:rows.filter(r=>r.clear).length};
 for(const name of ['fall','hip','maxLid','last','slide','maxGap','lowest','minHand']){
   const v=rows.map(r=>r[name]);stats[name]=[Math.min(...v),Math.max(...v)].map(n=>+n.toFixed(5));
 }
 console.log(k,stats);
}
