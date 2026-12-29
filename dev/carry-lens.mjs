// Run the real player rig without a GPU. Only texture loading is stubbed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();
import { PLAYERS, BALL_R } from '../js/config.js';
import { Director } from '../js/camera.js';
import {projectLens} from '../js/lens.js';
import { Match } from '../js/sim.js';

const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
// Walk into service with the actual animated ball. Include both tossing
// hands, moving dribbles, and the transition to the face-on visitor.
const all=process.argv.includes('--all');
const sample=['setter','lefty','quick','ace','b_wave','c_giant','i_violet'];
let total=0,peak=0,trial=0;
const errors=[];
for (const [key,data] of Object.entries(PLAYERS)) {
  const opp=key.includes('_');
  if(!all && !sample.includes(key))continue;
  const look=lookOf(key);
  const rig=new Character(await loadModel(look.style),look,kit,{height:data.h});
  for(const fps of [20,30,60]){
    const m=new Match({human:0,away:'crown',seed:79,level:'normal',turn:0,target:3});
    m.serving=+opp;
    // One of the left-hander's non-spin routines.
    m.rally=key==='lefty'?3:1;
    m.placeForServe(true);
    const p=m.server;
    p.key=key;p.d=data;p.goal.spd=3.9;
    p.z=p.s*(fps===30?.84:fps===20?3.5:6.6);
    p.x=p.s*(fps===30?-1.8:fps===20?3.72:-3.4);
    p.yaw=(opp?0:Math.PI)+.45;
    const anim=new Animator(rig,p),dt=1/fps;
    anim.ph=.32;anim.seed=.31;anim.placeFeet();
    const views=[.375,.45,.56,1.78].map(aspect=>{
      const cam=new THREE.PerspectiveCamera(48,aspect,.03,155);
      const dir=new Director(cam,m,{shake:0,panels:[]},new Map([[p,rig]]));
      dir.shot(opp?'serveThem':'serveUs',{p},true);
      dir.cutNow=true;
      return dir;
    });
    let margin=1,neck=0,worst='',speed=0,pan=0,steps=0;
    for(let i=0;i<fps*6;i++){
      const t=m.t;
      m.update(dt);
      if(!m.ball.held||m.state==='serveWait' && m.t>m.stT+.35)break;
      anim.update(m.t,m.t-t,dt,m,m.ball);
      const dot=anim.serveBall;
      const b={...m.ball,x:dot.x,y:dot.y,z:dot.z,serveContact:anim.serveContact};
      for(const d of views){
        const {cam}=d;
        const prev=cam.position.clone(),rot=cam.quaternion.clone();
        d.update(dt,m.t-t,b);
        d.keep();
        if(i){
          speed=Math.max(speed,cam.position.distanceTo(prev)/dt);
          pan=Math.max(pan,rot.angleTo(cam.quaternion)/dt);
        }
        // The centre alone can be on screen with half the ball cropped.
        // Bound the projected tangent of the sphere on both axes.
        const head=projectLens(rig.wp[5].clone().project(cam),cam);
        if(cam.aspect<.6)neck=Math.max(neck,Math.abs(head.x),Math.abs(head.y));
        const local=dot.clone().applyMatrix4(cam.matrixWorldInverse);
        const scale=1/Math.tan(cam.fov*Math.PI/360);
        const span=(axis,aspect)=>{
          const r=BALL_R+.006,z=-local.z;
          return z<=r ? 10 : scale*(Math.abs(axis)*z+r*Math.sqrt(z*z+axis*axis-r*r))/(z*z-r*r)/aspect;
        };
        const radius=Math.max(span(local.x,cam.aspect),span(local.y,1));
        const gap=1-radius;
        if(gap<margin){
          margin=gap;
          worst=[fps,cam.aspect,i,anim.serveContact?.spinPlan?'spin':anim.serveContact?.lob?'lob':'carry',m.state,dot.x.toFixed(2),dot.y.toFixed(2)].join(' ');
        }
        if(!Number.isFinite(gap))throw new Error('non-finite frame '+key);
        total++;
      }
      if(m.state==='preServe')steps++;
    }
    peak=Math.max(peak,pan);
    trial++;
    const line=[key,steps,margin.toFixed(3),neck.toFixed(3),pan.toFixed(3),speed.toFixed(3),worst].join(' ');
    if(margin<.025 || pan>3 || speed>12.1 || neck>1 || steps<2) errors.push(line);
  }
  rig.free();
}
console.log({total,trial,peak,errors:errors.length});
for(const s of errors)console.log('bad',s);
assert(!errors.length);
