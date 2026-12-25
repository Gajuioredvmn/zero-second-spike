// node dev/impact.mjs — contact geometry and cut-in timing without a renderer.
import assert from 'node:assert/strict';
import * as THREE from '../js/vendor/three.module.min.js';
import { BALL_R } from '../js/config.js';
import { BallView } from '../js/arena.js';
import { Focus } from '../js/focus.js';
import { Smash } from '../js/smash.js';
import { Director } from '../js/camera.js';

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
  smash.hit(p,b,V(6,-12,18),{T:.70,big:true});
  const coverage=fx.panels.reduce((a,q)=>a+area(q.shape),0);
  assert(coverage>.13 && coverage<.17);
  assert(fx.panels[0].opts.delay>0 && !fx.panels[1].opts.delay);
  smash.end();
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

// Exercise a short set into a dive. The negative freeze remainder after
// release must not suppress the tracking shot. The ball belongs to the sim.
for (const aspect of [9/20, .5, .75, 16/9]) {
  const cam=new THREE.PerspectiveCamera(69,aspect,.02,60);
  const quick={team:0,key:'quick',x:-1.22,y:.72,z:1};
  const hit={p:quick,th:1,opt:'Q',pc:V(-.92,2.90,.65)};
  const defender={act:{k:'recv',style:'dive'}}, root=V(.25,.33,-8);
  const m={human:0,state:'set',hit,ball:V(1,2.08,.85),beat:{kind:'hit'},fate:()=> 'dug'};
  const dir=new Director(cam,m,fx,new Map([[defender,{wp:[root]}]]));
  dir.name='hitter';
  for (let i=0;i<=24;i++) {
    m.t=.83+.17*i/24;
    m.ball.lerpVectors(V(1,2.08,.85),hit.pc,i/24);
    cam.position.set(.1,3.37,7.6);
    cam.lookAt(1,2,1);
    cam.fov=69;
    dir.attackFrame(1/60,Math.min(1,Math.max(0,(1.45-aspect)/.95)));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const chest=V(quick.x,quick.y+1.22,quick.z).project(cam);
    assert(Math.abs(chest.x)<.70);
    for (const point of [m.ball,hit.pc]) {
      const screen=point.clone().project(cam);
      assert(Math.abs(screen.x)<.78 && Math.abs(screen.y)<.69 && screen.z<1);
    }
  }
  let feet=0;
  fx.bits={skid(){feet++;}};
  const P=V(-.18,.28,-7.23);
  dir.name='fly';
  Object.assign(m,{beat:null,hit:null,freeze:.10,t:1.04,ball:V(-.4,1.5,-4.82),
    attackInfo:{p:quick,t:1},dig:{def:1,spd:22,b:{p:defender,P,tc:1.34}}});
  const snapshot=JSON.stringify(m);
  dir.attackFrame(.05,1);
  assert(!dir.chase.tracking);
  assert.equal(JSON.stringify(m),snapshot);
  m.freeze=-.012;
  for (const [t,depth,height] of [[1.09,-1.7,2.40],[1.18,-3.63,1.8],[1.26,-5.2,1.24],[1.31,-6.66,.63]]) {
    m.t=t;
    m.ball.set(-.43,height,depth);
    dir.attackFrame(.05,1);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const flight=m.ball.clone().project(cam);
    assert(flight.z<1 && Math.abs(flight.x)<.75 && Math.abs(flight.y)<.90,JSON.stringify({aspect,t,flight}));
  }
  assert(dir.chase.tracking);
  m.lastTouch=defender;
  m.dig=null;
  m.t=1.35;
  m.ball.copy(P);
  defender.act={k:'hit'};
  dir.attackFrame(.05,1);
  dir.attackFrame(.05,1);
  assert.equal(feet,1);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  const pos=P.clone().project(cam);
  assert(Math.abs(pos.x)<.8 && Math.abs(pos.y)<.7 && pos.z<1);
  m.beat={kind:'block'};
  dir.attackFrame(.05,1);
  assert.equal(dir.chase,null);
  fx.panels.length=0;
}
console.log('Approach framing, freeze, opponent slide and return to controls OK');
