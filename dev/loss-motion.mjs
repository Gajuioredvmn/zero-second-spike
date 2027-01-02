// node dev/loss-motion.mjs [player ...] — use the actual game rig and
// joint limits. Id, face, handedness and timing never count as a gesture.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import {loadMotion} from '../js/motion.js';
import {Character,loadModel} from '../js/figure.js';
import {lookOf} from '../js/looks.js';
import {PLAYERS} from '../js/config.js';
import '../js/streetfolk.js';
import {fresh,dress} from '../js/career.js';
import {Animator} from '../js/anim.js';
import {Match,Player} from '../js/sim.js';
import {dance,cast,count} from '../js/mistakes.js';
import {verifyJoints,summary} from './joint-limits.mjs';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(url,done)=>done(new THREE.Texture());
dress({...fresh(),name:'林小海',nature:0,no:3});
await loadMotion();
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const keys=process.argv.slice(2);
const hz=Number(process.env.HZ)||12, limit=Number(process.env.SAMPLES)||count;
let cases=0,frames=0,bottom=Infinity,who=null,slide=0,near=Infinity,high=0;
const models=new Map();
for(const key of keys.length?keys:cast){
 const m=new Match({seed:5,away:'iron',human:0,target:11});
 const p=new Player(key,0,'OH');
 m.players=[p];m.teams[0].rot[0]=p;
 m.t=2;m.stT=2;m.state='point';m.stR=0;m.rt=0;m.lastWin=1;m.loss={p,reason:'slip'};m.pairs=null;
 m.ev.length=0;m.ball.held=null;m.ball.free=true;m.ball.y=.105;m.ball.z=6;m.ball.x=4;
 p.on=true;p.x=0;p.z=4.5;p.yaw=Math.PI;p.err_=true;p.look=null;p.goal={x:0,z:4.5,spd:1};
 const look=lookOf(key);
 if(!models.has(look.style))models.set(look.style,await loadModel(look.style));
 const c=new Character(models.get(look.style),look,kit,{height:PLAYERS[key].h});
 c.view(1500,true);
 const trajectories=[];
 let min=Infinity,ids;
 for(let id=0;id<limit;id++){
   const a=new Animator(c,p);
   p.act={k:'sad',t0:2,err:true};a.seed=.3;a.ph=0;a.placeFeet();
   a.card={nm:'sad:'+key+':'+id,J:dance(key,id),t0:2,T:99,at:null};
   let pts=[], planted, raised=0;
   for(let j=0;j<=Math.ceil(2.45*hz);j++){
     m.rt=j/hz;m.t=2+m.rt;
     a.update(m.t,1/hz,1/hz,m,m.ball);
     verifyJoints(a,m);
     if(j>=Math.ceil(hz*.4)){
       planted??=[22,23,26,27].map(i=>c.wp[i].clone());
       for(const [n,b] of [22,23,26,27].entries()){
         const foot=c.wp[b];
         slide=Math.max(slide,Math.hypot(foot.x-planted[n].x,foot.z-planted[n].z));
       }
       for(const b of [9,16])near=Math.min(near,c.wp[b].distanceTo(c.wp[5])/c.scale);
       if(Math.max(c.wp[9].y,c.wp[16].y)>c.wp[4].y)raised++;
     }
     for(const limb of [7,8,9,14,15,16]){
       const v=c.wp[limb];
       assert(Number.isFinite(v.x+v.y+v.z),key+' '+id+' '+j+' bad joints');
       if(limb===9 || limb===16)pts.push(v.x,v.y,v.z);
     }
     frames++;
   }
   if(raised)high++;
   assert(!raised || Math.floor(id/10)===8,'only the forehead wipe reaches the face');
   const distance=prior=>{
     let max=0;
     for(let j=0;j<pts.length;j+=3){
       const dx=pts[j]-prior[j],dy=pts[j+1]-prior[j+1],dz=pts[j+2]-prior[j+2];
       max=Math.max(max,dx*dx+dy*dy+dz*dz);
     }
     return Math.sqrt(max);
   };
   trajectories.forEach((seq,n)=>{const d=distance(seq);if(d<min){min=d;ids=[n,id];}});
   trajectories.push(pts);cases++;
 }
 c.free();
 if(min<bottom){bottom=min;who=[key,...ids];}
 console.log(key,trajectories.length,'nearest pair',ids,Math.round(min*1000),'mm');
 assert(min>.065, key+' indistinct motions '+ids);
}
summary();
console.log(JSON.stringify({cases,frames,closestMM:Math.round(bottom*1000),who,high,slide,near}));
assert(slide<.018,'feet moved during rest');
assert(near>.125,'wrist inside head');
