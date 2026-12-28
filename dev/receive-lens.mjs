import assert from 'node:assert/strict';
import * as T from '../js/vendor/three.module.min.js';
import {Match} from '../js/sim.js';
import {Director} from '../js/camera.js';
import {projectLens} from '../js/lens.js';
import {BALL_R,NET} from '../js/config.js';
import {readFile} from 'node:fs/promises';
import {Character,loadModel,segseg} from '../js/figure.js';
import {loadMotion} from '../js/motion.js';
import {lookOf} from '../js/looks.js';
import {Animator} from '../js/anim.js';
import {touchBall} from '../js/ink7.js';
import {displayBall} from '../js/contact.js';
let count=0;
for(const fps of [20,30,60]){
const dt=1/fps;
for(const aspect of [.45,.58,1.75])for(const seed of [1,3,8,19,31])for(const style of ['jump','float']){
 const cam=new T.PerspectiveCamera(55,aspect,.03,120);
 const m=new Match({human:0,away:'iron',seed,turn:1,target:11,level:'normal'});
 m.serving=1;m.placeForServe(true);m.ev.length=0;
 const p=m.server;m.brain[1].serveStyle=()=>style;
 const d=new Director(cam,m,{shake:0,panels:[]},new Map());
 // Replay the same play with the old shake and kick signals at full
 // strength. Neither the ball rail nor the framing may react to them.
 const rail=cam.clone(),impact=new Director(rail,m,{shake:1,panels:[]},new Map());
 const pair=[d,impact];
 for(const r of pair){r.shot('serveThem',{p});r.cutNow=true;}
 let hit=false,hitScale=0,flight=0,edge=0,mark=0,speed=0,turn=0,face=0,close=0,min=90,bad='',net=99,dist=99;
 for(let i=0;i<fps*9;i++){
   const old=cam.position.clone(),q=cam.quaternion.clone();
   const before=m.t;
   m.update(dt);
   for(const e of m.ev.splice(0)){
     if(e.type==='toss')for(const r of pair)r.o.go=true;
     if(e.type==='serve'){
       // Half-height of the shot in metres at the server's shoulders,
       // before leaving the hitting view to pick up the ball.
       hitScale=cam.position.distanceTo(new T.Vector3(p.x,p.y+1.40,p.z))*Math.tan(cam.fov*Math.PI/360);
       for(const r of pair)r.shot('dig',{p:m.dig?.b?.p||p});
       hit=true;
     }
   }
   if(hit&&(!m.dig||m.state==='point'))break;
   impact.kick=i%2?1.8:-1.8;
   for(const r of pair)r.update(dt,m.t-before,m.ball);
   assert(cam.position.equals(rail.position) && cam.quaternion.equals(rail.quaternion) &&
     cam.projectionMatrix.equals(rail.projectionMatrix), 'impact destabilised the camera');
   const b=m.ball,center=new T.Vector3(b.x,b.y,b.z);
   if(m.state==='serveWait')face=cam.position.distanceTo(new T.Vector3(p.x,1.32,p.z));
   if(!hit&&m.state!=='toss')continue;
   if(hit)flight++;
   speed=Math.max(speed,old.distanceTo(cam.position)*fps);
   turn=Math.max(turn,q.angleTo(cam.quaternion)*fps);
   min=Math.min(min,cam.position.z-b.z);
   if(Math.abs(cam.position.z)<.66)net=Math.min(net,cam.position.y);
   const u=projectLens(center.clone().project(cam),cam);
   const r=BALL_R/center.distanceTo(cam.position)/Math.tan(cam.fov*Math.PI/360);
   const e=Math.max(Math.abs(u.x)+r/aspect,Math.abs(u.y)+r);
   if(e>edge){bad=[m.state,m.t,b.y,b.z,cam.position.z,u.x,u.y].map(v=>typeof v==='number'?v.toFixed(2):v).join(' ');edge=e}
   if(m.beat?.kind==='recv'&&!m.beat.done){
     const left=m.realLeft(m.beat),pt=m.dig.b.P;
     const v=new T.Vector3().copy(pt).project(cam);
     if(left<=m.ringStart(m.beat)+.06)mark=Math.max(mark,Math.abs(v.x),Math.abs(v.y),Math.abs(v.z)>1?2:0);
     if(cam.position.z-pt.z>1.6 && Math.abs(v.x)<.87 && Math.abs(v.y)<.65)close=Math.max(close,left);
   }
 }
 if(flight<=1)continue; // fault with no return
 const label=[fps,aspect,seed,style,bad,{speed,turn,net,edge,mark,face,close,min,hitScale}];
 if(style==='jump')assert(hitScale<2.15,JSON.stringify(label));
 assert(edge<.90 && mark<.87 && min>1.6 && net>NET+0.3,JSON.stringify(label));
 assert(face<3.7 && close>=.29 && speed<24.1 && turn<2.7,JSON.stringify(label));
 count++;
}
}
assert(count>=42);
console.log(count,'opponent serves at 20, 30 and 60 fps');

// A centred timing circle alone does not guarantee seeing the ball.
// Run actual forearm receptions through impact, the hold, and the pass.
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(url,done)=>done(new T.Texture());
await loadMotion();
const kit={k:Array(8).fill('#fff'),s:Array(3).fill('#fff')};
const v=new T.Vector3(),x=v.clone(),y=v.clone(),h=v.clone();
for(const [seed,style,fps] of [[1,'float',30],[3,'jump',60],[8,'jump',30],[19,'jump',30],[19,'float',20]]){
 const dt=1/fps,cam=new T.PerspectiveCamera(55,.50,.03,120);
 const m=new Match({human:0,away:'iron',seed,turn:1,target:11,level:'normal'});
 m.serving=1;m.placeForServe(true);m.ev.length=0;
 m.brain[1].serveStyle=()=>style;
 const roster=new Map(),d=new Director(cam,m,{shake:0,panels:[]},roster);
 d.shot('serveThem',{p:m.server});d.cutNow=true;
 let anim,c,touch,contact=-1,frames=0,setting=false;
 for(let i=0;i<7*fps;i++){
   const q=cam.quaternion.clone(),before=m.t,b=m.beat;
   if(b?.kind==='recv'&&!b.done&&m.realLeft(b)<=.027)m.press(m.colour(b)==='b'?'tip':'hit',0);
   m.update(dt);
   for(const e of m.ev.splice(0)){
     if(e.type==='toss')d.o.go=true;
     if(e.type==='serve'){
       const p=m.dig.b.p,look=lookOf(p.key);
       c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
       roster.set(p,c);
       anim=new Animator(c,p);anim.seed=.3;anim.ph=.08;anim.placeFeet();
       d.shot('dig',{p});
     }
     if(e.type==='recv'){
       contact=i;touch=e;anim.absorb(e,m.t);d.followPerfect(e.p,'recv');
       m.freeze=.10;
     }
   }
   const age=contact<0 ? -Infinity : (i-contact)*dt;
   if(age>=0 && (m.state!=='pass'||age>1.27))break;
   let ball=m.ball;
   if(anim){
     anim.update(m.t,m.t-before,dt,m,m.ball);
     if(touch && (m.freeze>0 || !age))ball=touchBall(ball,c,touch,BALL_R);
     ball=displayBall(ball,[c]);
   }
   if(age>=.12&&!setting){d.shot('set',{p:m.setPlan.S});setting=true}
   d.update(dt,m.t-before,ball);
   if(!anim)continue;
   const tag=[seed,style,fps,i,anim.p.key].join(' ');
   if(age>=0){
     assert(q.angleTo(cam.quaternion)*fps<2.7,'return pan '+tag);
     v.copy(ball).project(cam);
     assert(Math.abs(v.x)<.83 && Math.abs(v.y)<.76,'lost pass '+tag);
     if(d.mark && m.setPlan.ts-m.t<.35){
       v.copy(d.mark).project(cam);
       assert(Math.abs(v.x)<.82 && Math.abs(v.y)<.74,'late set marker '+tag);
     }
   }
   if(touch ? age>.101 : anim.p.act.tc-m.t>.101)continue;
   const w=c.wp;
   v.lerpVectors(cam.position,ball,.99);
   h.copy(w[5]);h.y+=.09*c.scale;
   for(const [a,b,r] of [[w[0],w[2],.117],[w[2],w[4],.13],[w[4],w[5],.06],[h,h,.132]]){
     assert(segseg(cam.position,v,a,b,x,y)>r*c.scale+.02,'occluded reception '+tag);
   }
   frames++;
 }
 assert(setting && frames>=3,'missing contact '+seed);
}
console.log('5 receiver sightlines and passes clear');
