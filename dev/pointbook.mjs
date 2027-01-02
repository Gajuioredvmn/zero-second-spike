// node dev/pointbook.mjs — real rallies, including the last point and untouched serves.
import assert from 'node:assert/strict';
import {PointBook,grid,zone,locate} from '../js/pointbook.js';
import {Match} from '../js/sim.js';
import {BALL_R} from '../js/config.js';
import {Bot} from './bot/bot.mjs';

for(const side of [0,1]){
  for(const [row,order] of [[2,[4,3,2]],[6,[5,6,1]]]){
    for(const [i,id] of order.entries()){
      const s=side?-1:1;
      assert.deepEqual(zone({x:s*(i-1)*3,z:s*row,inn:true}),{side,id});
    }
  }
}
assert.equal(zone({inn:false,x:5,z:8}),null);
assert.equal(zone({inn:true,x:4.6,z:9.1}).id,1);
assert.equal(zone({inn:true,x:4.6,z:-9.1}).id,5);
const n=Number(process.env.N||10);
let count=0,change=0,bounce=0,long=0,miss=0,peak=0;
function run(seed,observe,dt){
 const m=new Match({away:['gale','iron','pine','flare','beat','bolt','tide','crown'][seed%7+1],human:0,level:'normal',seed,target:7});
 const book=new PointBook();
 const bot=new Bot(m,{seed,sig:.046,none:seed%5?0:.9});
 m.pauseLen=.4;m.tmo=[0,0];m.freeze=0;
 const floors=[];
 for(let i=0;i<100000;i++){
   if(m.state==='timeout')m.resume();
   bot.frame(dt);m.update(dt);
   for(const e of m.ev){
     if(e.type==='floor')floors.push([e.pos.x,e.pos.z,e.t,e.inn,e.speed,e.rebound.speed]);
     if(observe)book.see(e);
   }
   if(observe)book.capture(m);
   m.ev=[];
   if(m.over&&m.t-m.stT>.6)break;
 }
 const score=m.score[0]+m.score[1];
 assert(m.over,[seed,m.state,m.t,m.score].join(' '));
 assert.equal(floors.length,score);
 if(observe){
   assert.equal(book.points.length,score,'missing point '+seed+' '+JSON.stringify(book.points.map(r=>r.score)));
   const counts=grid(book.points).flat().reduce((s,q)=>s+q,0);
   assert.equal(counts,floors.filter(f=>f[3]).length);
   const bytes=JSON.stringify(book.points).length;
   assert(bytes/score<200000);peak=Math.max(peak,bytes/score);
   for(const [i,r] of book.points.entries()){
     assert.equal(r.n,i+1);
     const {x,z,t,inn,speed,bounce:v}=r.floor;
     assert.deepEqual([x,z,t,inn,speed,v],floors[i]);
     const p=locate(r,t);
     assert.deepEqual([p.x,p.y,p.z],[x,BALL_R,z]);
     assert(inn===!!zone(r.floor));
     for(const [j,q] of r.track.entries()){
       if(j)assert(q.t>r.track[j-1].t);
       assert(Number.isFinite(q.x+q.y+q.z+q.t));
     }
     assert.equal(r.end,r.track.at(-1).t);
     assert(r.start<=t&&r.end>=t);
     if(r.end>t)bounce++;
     if(r.after.length)change++;
     if(r.touches.length>6)long++;
     if(!r.shot)miss++;
   }
   count+=score;
 }
 return {score:m.score,floors};
}
for(let i=0;i<n;i++){
  const frame=[1/60,1/30,1/24][i%3];
  const observed=run(100+i,true,frame);
  assert.deepEqual(observed,run(100+i,false,frame));
}
assert(change>0&&bounce>0&&long>0&&miss>0);
console.log({count,change,bounce,long,miss,peakKB:Math.round(peak/1000)});

