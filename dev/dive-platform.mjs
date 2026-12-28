// Run with node dev/dive-platform.mjs. Short slides and waist-high deflections.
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
import {BALL_R} from '../js/config.js';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(_,done)=>done(new THREE.Texture());
await loadMotion();
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const match=new Match({human:0,seed:1,level:'normal',away:'iron',target:3});
Math.random=()=>.35;
let plays=0,maxShift=0,maxAnkle=0;
for(const key of ['setter','tower','lefty','libero','i_goggle']){
  const p=match.players.find(q=>q.key===key),look=lookOf(p.key);
  const c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
  for(const back of [false,true])for(const side of [-1,1])for(const [r,height] of [[.72,.72],[.76,.4],[.92,.4],[.85,.72],[1.54,.4]]){
    const pos=new THREE.Vector3(side*.72*r,height,p.s*(4+(back?1:-1)*.694*r));
    const act={k:'recv',t0:.6,tc:1,p:pos,style:'dive',how:'dive',sd:side,gx:0,gz:4*p.s};
    Object.assign(p,{on:true,x:0,y:0,z:4*p.s,yaw:p.s===1?Math.PI:0,vx:0,vz:0,air:null,
      down:0,ox:0,oz:0,act,fell:null});
    Object.assign(match,{state:'set',t:.6,beat:null,hold:false,ev:[]});
    const incoming=new THREE.Vector3(side*6,-9,16*p.s);
    const outgoing=new THREE.Vector3(-2*side,8,-4*p.s);
    match.ball.path=back?new Path(1,pos,incoming,-9.81):null;
    match.dig=back?{b:{p,tc:1,P:pos},path:match.ball.path,def:p.team,spd:20,info:{}}:null;
    match.lastTouch=null;
    const rig=new Animator(c,p);
    rig.seed=.3;rig.ph=0;rig.placeFeet();
    for(let i=0;i<=18;i++){
      match.t=.6+Math.min(12,i)/30;
      if(back&&i===12){
        match.ball.path=new Path(1,pos,outgoing,-9.81);
        Object.assign(match,{state:'pass',lastTouch:p,touches:1,ev:[{p,type:'recv',style:'dive',pos}]});
      }
      rig.update(match.t,i>12?0:1/30,1/30,match,match.ball);
      if(i<12)continue;
      const event={p,type:'recv',style:'dive',pos};
      const hit=touchBall(pos,c,event,BALL_R);
      const got=displayBall(hit,[c]);
      const label=[key,side,back?'chase':'reach',r,height,i].join(' ');
      const shift=pos.distanceTo(got),w=c.wp,before=c.matchPose;
      maxShift=Math.max(maxShift,shift);
      assert(rig.armsClear(),label+' arm inside jersey');
      if(back) {
        const dir=outgoing.clone().sub(incoming).normalize();
        assert(rig.platformRead,label+' failed to read incoming path');
        assert(hit.normal.y>0,label+' scoop pushed downward');
        assert(hit.normal.dot(dir)>0,label+' reversed deflection');
      }
      assert(shift<.002,label+' ball shift '+shift);
      assert(c.joined>.95&&w[9].distanceTo(w[16])<.06*c.scale,label+' open grip');
      if(!before)continue;
      for(const j of [1,2,3,7,8,14,15,20,21,24,25]){
        const length=w[j].distanceTo(w[j+1]);
        assert(Math.abs(length-before[j].distanceTo(before[j+1]))<1e-5,label+' segment '+j);
      }
      for(const j of [22,26]){
        const lift=Math.abs(w[j].y-before[j].y);
        maxAnkle=Math.max(maxAnkle,lift);
        assert(lift<.002,label+' moved ankle '+lift);
      }
    }
    rig.restoreReach();
    plays++;
  }
}
console.log(plays,'dives, each with six stopped frames. Max ball and ankle change (mm)',maxShift*1000,maxAnkle*1000);
