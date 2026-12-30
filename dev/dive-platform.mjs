import {RIVALS} from '../js/config.js';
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
import {BALL_R,PLAYERS} from '../js/config.js';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(_,done)=>done(new THREE.Texture());
await loadMotion();
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
Math.random=()=>.35;
let plays=0,maxShift=0,maxAnkle=0,worst=1;
const seen=new Set();
const reserves=['setter','xia','han','tang','elegant','tower'];
const full=new Set(['setter','tower','lefty','libero','i_goggle']);
const cases=[[.72,.72],[.76,.4],[.92,.4],[.85,.72],[1.54,.4]];
for(const [away,six] of [...RIVALS.map(k=>[k]),['iron',reserves]]){
  const match=new Match({human:0,seed:1,level:'normal',away,six,target:3});
  for(const p of match.players){
    if(seen.has(p.key))continue;
    seen.add(p.key);
    await checkPlayer(match,p);
  }
}
async function checkPlayer(match,p){
  const key=p.key,look=lookOf(key);
  const c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
  // Keep the height and reach sweep. Also chase both sidelines with every reserve.
  const directions=full.has(key)?[false,true]:[true];
  const targets=full.has(key)?cases:[[.92,.4]];
  for(const back of directions)for(const side of [-1,1])for(const [r,height] of targets){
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
        // A positive dot alone still allows nearly perpendicular returns.
        // The support surface must face up and back towards the net.
        worst=Math.min(worst,hit.normal.dot(dir));
        assert(hit.normal.y>.25,label+' insufficient lift');
        assert(hit.normal.z*p.s<-.25,label+' scoop faces the baseline');
        assert(hit.normal.dot(dir)>.85,label+' misdirected deflection');
        if(i===12){
          assert(before,label+' missing collision pose');
          const grip=w[9].clone().sub(w[16]),old=before[9].clone().sub(before[16]);
          assert(Math.abs(grip.length()-old.length())<1e-6,label+' changed grip');
          for(const j of [7,14]){
            const relative=w[j+2].clone().sub(w[j]);
            assert(relative.distanceTo(before[j+2].clone().sub(before[j]))<1e-6,label+' unhinged wrist');
          }
        }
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

assert.deepEqual(seen,new Set(Object.keys(PLAYERS)));
console.log(seen.size,'players. Worst angle (degrees)',Math.acos(worst)*180/Math.PI);
console.log(plays,'dives, each with six stopped frames. Max ball and ankle change (mm)',maxShift*1000,maxAnkle*1000);
