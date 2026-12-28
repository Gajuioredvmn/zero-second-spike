import assert from 'node:assert/strict';
import * as T from '../js/vendor/three.module.min.js';
import {Match} from '../js/sim.js';
import {Director} from '../js/camera.js';
import {projectLens} from '../js/lens.js';
import {BALL_R,NET} from '../js/config.js';
let count=0;
for(const fps of [20,30,60]){
const dt=1/fps;
for(const aspect of [.45,.58,1.75])for(const seed of [1,3,8])for(const style of ['jump','float']){
 const cam=new T.PerspectiveCamera(55,aspect,.03,120);
 const m=new Match({human:0,away:'iron',seed,turn:1,target:11,level:'normal'});
 m.serving=1;m.placeForServe(true);m.ev.length=0;
 const p=m.server;m.brain[1].serveStyle=()=>style;
 const d=new Director(cam,m,{shake:0,panels:[]},new Map());
 d.shot('serveThem',{p});d.cutNow=true;
 let hit=false,flight=0,edge=0,mark=0,speed=0,turn=0,face=0,close=0,min=90,bad='',net=99,dist=99;
 for(let i=0;i<fps*9;i++){
   const old=cam.position.clone(),q=cam.quaternion.clone();
   const before=m.t;
   m.update(dt);
   for(const e of m.ev.splice(0)){
     if(e.type==='toss')d.o.go=true;
     if(e.type==='serve'){d.shot('dig',{p:m.dig?.b?.p||p});hit=true;}
   }
   if(hit&&(!m.dig||m.state==='point'))break;
   d.update(dt,m.t-before,m.ball);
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
 const label=[fps,aspect,seed,style,bad,{speed,turn,net,edge,mark,face,close,min}];
 assert(edge<.90 && mark<.87 && min>1.6 && net>NET+0.3,JSON.stringify(label));
 assert(face<3.7 && close>=.29 && speed<24.1 && turn<2.7,JSON.stringify(label));
 count++;
}
}
assert(count>=42);
console.log(count,'opponent serves at 20, 30 and 60 fps');
