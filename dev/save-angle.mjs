import {RIVALS} from '../js/config.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {loadMotion} from '../js/motion.js';
import {lookOf} from '../js/looks.js';
import {Match,Path} from '../js/sim.js';
import {Animator} from '../js/anim.js';
import {touchBall} from '../js/ink7.js';
import {displayBall} from '../js/contact.js';
import {BALL_R,PLAYERS} from '../js/config.js';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(_,done)=>done(new THREE.Texture());
await loadMotion();
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
Math.random=()=>.35;
const V=(...a)=>new THREE.Vector3(...a),fmt=a=>a.toArray().map(y=>+y.toFixed(3)).join(',');
function check(c,p,point,aim,h){
 const b=touchBall(point,c,{p,type:'recv',style:'dive',pos:point},BALL_R);
 const ball=V().copy(displayBall(b,[c])),w=c.wp,shift=ball.distanceTo(point);
 let gap=Infinity,n,m,bot=Infinity;
 function sample(a,z,r,id){
  const u=z.clone().sub(a),o=ball.clone().sub(a);
  o.addScaledVector(u,-Math.min(1,Math.max(0,u.dot(o)/(u.lengthSq()||1))));
  const d=o.length()-BALL_R-r;
  if(d<gap){n=o.normalize();m=id;gap=d}
 }
 for(const i of [0,1]){
   let j=i?15:8,k=i?'R':'L';const x=c.handPieces(i);
   sample(w[j],w[j+1],c.scale*.034,k+'A');
   for(let a=0;a<x.a.length;a++){
     sample(x.a[a],x.b[a],x.r[a],k+a);
     if(k===h)bot=Math.min(bot,Math.min(x.a[a].y,x.b[a].y)-x.r[a]);
   }
 }
 if(c.kick)sample(w[c.kick],w[c.kick+1],c.scale*.045,'foot');
 const u=aim?Math.round(n.angleTo(aim)*180/Math.PI):null;
 return {m,deg:u,n:fmt(n),aim:aim&&fmt(aim),gap:+(gap*1000).toFixed(2),bot:c.kick?'-':+(bot*1000).toFixed(1),shift:+(shift*1000).toFixed(2),net:+(-n.z*p.s).toFixed(3)};
}
let n=0;
 const seen=new Set();
 for(const [away,six] of [...RIVALS.map(k=>[k]),['iron',['setter','xia','han','tang','elegant','tower']]]){
 const m=new Match({human:0,seed:1,level:'normal',away,six,target:3});
 for(const p of m.players){
   if(seen.has(p.key))continue;
   seen.add(p.key);
   const look=lookOf(p.key), c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
   for(const side of [-1,1])for(const [x,y,z,how] of [[.3,.165,.92,'slide'],[.98,.165,.50,'dive'],[.63,.165,-.84,'dive'],[.5,.4,.8,'slide'],[.76,.4,-.7,'slide'],[.21,.4,.38,'roll']]){
    const pos=V(side*x,y,p.s*(4-z));
    const act={k:'recv',t0:.6,tc:1,p:pos,style:'dive',how,sd:side,gx:0,gz:4*p.s};
    Object.assign(p,{on:true,x:0,y:0,z:4*p.s,yaw:p.s===1?Math.PI:0,vx:0,vz:0,air:null,down:0,ox:0,oz:0,act,fell:null});
    Object.assign(m,{state:'set',t:.6,beat:null,hold:false,ev:[],lastTouch:null});
    const inc=V(6*side,-9,16*p.s),out=V(-side*2,8,-4*p.s);
    m.ball.path=new Path(1,pos,inc,-9.81);m.dig={b:{p,tc:1,P:pos},path:m.ball.path,def:p.team,spd:20,info:{}};
    const rig=new Animator(c,p);rig.seed=.3;rig.ph=0;rig.placeFeet();
    for(let i=0;i<=12;i++){
      m.t=.6+i/30;
      if(i===12){m.ball.path=new Path(1,pos,out,-9.81); Object.assign(m,{state:'pass',lastTouch:p,touches:1,ev:[{p,type:'recv',style:'dive',pos}]})}
      rig.update(m.t,1/30,1/30,m,m.ball);
    }

    // The outward normal must send the ball up and towards the setter.
    const q=check(c,p,pos,out.sub(inc).normalize(),rig.S.ik?.h);
    const label=p.key+' '+how+' '+side+' '+JSON.stringify(q);
    assert(q.gap>=0 && q.gap<2 && q.shift<2,label);
    assert(q.deg<=40 && q.net>0 && (q.bot==='-' || q.bot>=0),label);
    assert(rig.armsClear(),label);
    n++;
   }
   c.free();
 }
 }
assert.equal(seen.size,Object.keys(PLAYERS).length);
console.log(seen.size,'players,',n,'defensive contacts checked');
