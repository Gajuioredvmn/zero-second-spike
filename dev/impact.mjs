// node dev/impact.mjs — contact geometry and cut-in timing without a renderer.
import assert from 'node:assert/strict';
import * as THREE from '../js/vendor/three.module.min.js';
import { BALL_R } from '../js/config.js';
import { BallView } from '../js/arena.js';
import { Focus } from '../js/focus.js';
import { Smash } from '../js/smash.js';

const V=(...v)=>new THREE.Vector3(...v);
const ballV=new BallView(new THREE.Scene());
const p={key:'quick', d:{}};
const b={x:.8,y:2.85,z:0,vx:0,vy:0,vz:0,spin:V(),contact:true,normal:V(.6,0,.8),impact:'attack'};
const before=JSON.stringify(b);
const fx={
  panels:[],
  panel(i,shape,T,camFn,opts){ this.panels[i]={shape,T,camFn,opts}; },
  dropPanel(i){ this.panels[i]=null; }
};
const g={ballV,fx,display:b,ring:{visible:true},ch:new Map([[p,{}]])};
const area=q=>Math.abs(q.reduce((sum,[x,y],i)=>sum+x*q[(i+1)%4][1]-y*q[(i+1)%4][0],0))*.5;
const smash=new Smash(g);
for(const [w,h] of [[360,800],[412,824],[768,1024],[844,390],[1280,720]]){
  fx.W=w; fx.H=h;
  smash.hit(p,b,V(6,-12,18),{T:.35});
  assert(!g.ring.visible);
  assert(fx.panels.every(q=>q.camFn.strike&&!q.opts.full));
  assert(fx.panels.reduce((a,q)=>a+area(q.shape),0)<.112);
  let peak=0;
  for(let i=0;i<21;i++){
    ballV.update(b,0,10);
    smash.update(1/60);
    const d=ballV.u.uDn.value;
    if(d.w>0)assert(V(d.x,d.y,d.z).dot(b.normal)<-.999);
    peak=Math.max(peak,d.w);
  }
  assert(peak>.5 && ballV.u.uDn.value.w<.01);
  smash.end();
  ballV.update(b,0,10);
  assert.equal(ballV.u.uDn.value.w,0,'one compression per touch');
  ballV.update({...b,contact:false},.016,10);
  ballV.update(b,0,10);
  assert(ballV.u.uDn.value.w>0);
  assert(fx.panels.every(x=>!x));
}
assert.equal(JSON.stringify(b),before);
const floor=new Focus(g);
floor.hit({T:.13,floor:true,sq:.78,n:V(0,1,0),big:0,pos:b});
let peak=0;
for(let i=0;i<18;i++){
  ballV.update({...b,contact:false,y:BALL_R},0,17);
  floor.update(1/120,null);
  const q=ballV.u.uDn.value;
  if(q.w>0) {
    assert.equal(ballV.u.uGround.value,1);
    assert.equal(q.y,-1);
    assert.equal(ballV.m.position.y,BALL_R);
    assert.equal(ballV.u.uFar.value,1);
  }
  peak=Math.max(peak,q.w);
}
assert(peak>.7 && ballV.u.uDn.value.w===0);
assert.equal(JSON.stringify(b),before);
console.log('Portrait + landscape panel area, palm axis, grounded squash and release OK');
