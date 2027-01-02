// node dev/impact.mjs — contact geometry and cut-in timing without a renderer.
import assert from 'node:assert/strict';
import * as THREE from '../js/vendor/three.module.min.js';
import { BALL_R } from '../js/config.js';
import { BallView } from '../js/arena.js';
import { Focus } from '../js/focus.js';
import { Smash } from '../js/smash.js';
import { Director } from '../js/camera.js';
import { Ghosts, Streaks } from '../js/drama.js';
import { SIGNATURE } from '../js/arts.js';
import { FORM } from '../js/ink7.js';
import { MOODS } from '../js/mimic.js';
import { PLAYERS } from '../js/config.js';
import { teamOf } from '../js/album.js';

const V=(...v)=>new THREE.Vector3(...v);
// Keep a moving elbow and wrist readable, and remove every ghost at
// contact, on a tip or if a frame stall invalidates the velocity sample.
for(const sd of [-1,1]){
  const ghosts=new Ghosts(new THREE.Scene()), j=sd>0?8:15;
  const c={wp:Array.from({length:17},()=>V()),B:new Float32Array(24)};
  const sweep=(d,tip=false,dt=1/60)=>{
    ghosts.clear();
    c.wp[j+1].x+=.18;
    ghosts.swing(c,{sd,d,tip},dt);
    return ghosts.L.some(g=>g.m.visible);
  };
  assert(!sweep(-.13));
  assert(sweep(-.07));
  assert(ghosts.L.every(({u})=>u.uArm.value===j-1));
  assert(!sweep(0));
  assert(sweep(.05));
  assert(!sweep(.06,true));
  assert(!sweep(.07));
  assert(!sweep(.10,false,.12));
}
const ballV=new BallView(new THREE.Scene());
const p={key:'quick', d:{}};
const b={x:.8,y:2.85,z:0,vx:0,vy:0,vz:0,spin:V(),contact:true,normal:V(.6,0,.8),impact:'attack'};
const before=JSON.stringify(b);
// The service ritual is visual only. A held ball clears compression,
// a palm loads the ball along its normal and a bounce pins it to the floor.
const carry={...b,y:BALL_R,contact:false,serveContact:{floor:1,hand:0}};
ballV.update(carry,.03,7);
assert.equal(ballV.u.uGround.value,1);
assert.equal(ballV.m.position.y,BALL_R);
assert(ballV.u.uDn.value.w>.7);
ballV.update({...carry,serveContact:{hand:1,nx:1,ny:0,nz:0}},.03,7);
assert.equal(ballV.u.uGround.value,0);
assert.equal(ballV.u.uDn.value.x,-1);
assert(ballV.u.uDn.value.w>.5);
ballV.update({...carry,serveContact:{}},.03,7);
assert.equal(ballV.u.uDn.value.w,0);
// A single contact frame must carry into the free ball, whether the
// contact came from the server's ritual, a strike or a live floor bounce.
for(const fps of [20,30,60,120]) {
  const dt=1/fps;
  const view=new BallView(new THREE.Scene());
  const ground={...carry,serveContact:null,vy:5};
  for(const contact of [
    {...b,impact:'serve',charge:1,vz:-21},
    ground,
    {...ground,serveContact:{dribbling:true,floor:1}},
    {...ground,y:1.1,vy:-4,serveContact:{dribbling:true,hand:1,nx:0,ny:-1,nz:0}}
  ]) {
    view.update(contact,dt,7);
    const {uDn,uFree,uGround,uSq}=view.u;
    const axis=V().copy(uDn.value);
    let load=uDn.value.w;
    assert(load>.5 && !uFree.value);
    assert.equal(uGround.value,Number(contact.y===BALL_R));
    const free={...contact,contact:false,serveContact:contact.serveContact ? {dribbling:true}:null};
    for(let i=0;i<Math.ceil(.15*fps);i++){
      free.y+=free.vy*dt;
      free.z+=free.vz*dt;
      const pos=V().copy(free);
      view.update(free,dt,7,dt);
      assert(pos.equals(free) && pos.equals(view.m.position) && pos.equals(view.l.position));
      assert.equal(uGround.value,0);
      const k=uDn.value.w;
      if(i===0) assert(k>0,'compression vanished at separation');
      if(k>0){
        assert(k<load && axis.equals(uDn.value));
        assert.equal(uFree.value,1);
        assert.equal(uSq.value.w,0,'stretch added to compression');
      }
      load=k;
    }
    assert.equal(load,0);
    assert.equal(uFree.value,0);
  }
}
let lastLoad=0;
for(const impact of ['set','recv','attack']){
  ballV.update({...b,contact:false},.02,5);
  ballV.update({...b,impact},.02,5);
  assert(ballV.u.uDn.value.w>lastLoad);
  lastLoad=ballV.u.uDn.value.w;
}
// A held contact should spring back once even if the game clock is frozen.
for (const fps of [20,30,60,120]) {
  ballV.update({...b,contact:false},0,10);
  let last=1;
  for(let i=0;i<=fps*.25;i++){
    ballV.update(b,0,10,1/fps);
    const load=ballV.u.uDn.value.w;
    if(i===0) {
      assert(load>=.75);
      assert(ballV.stamp.visible);
      assert.equal(ballV.stamp.material.uniforms.force.value,.32);
    }
    assert(load<=last);
    last=load;
  }
  assert.equal(last,0);
  assert(!ballV.stamp.visible);
}
ballV.update({...b,impact:'tip'},.015,7);
assert(!ballV.stamp.visible);
ballV.update({...b,impact:'serve',charge:1},.015,7);
const print=ballV.stamp.material.uniforms;
assert(ballV.stamp.visible && print.force.value===1);
ballV.update({...b,x:2.1,contact:false},.03,7);
assert(print.age.value>0 && print.center.value.x===b.x);
ballV.update({...b,contact:false,held:p},.01,7);
assert(!ballV.stamp.visible);
ballV.update({...b,contact:false},0,10);
const fx={
  panels:[],
  panel(i,shape,T,camFn,opts){ this.panels[i]={shape,T,camFn,opts}; },
  dropPanel(i){ this.panels[i]=null; }
};
const g={ballV,fx,display:b,glint:{visible:true},ch:new Map([[p,{}]])};
const area=q=>Math.abs(q.reduce((sum,[x,y],i)=>sum+x*q[(i+1)%4][1]-y*q[(i+1)%4][0],0))*.5;
const smash=new Smash(g);
// The blocker redirects the visible ball within the same frame as a spike.
// Even if the hitter is now far from it, the insert should still show the ball.
for (const sd of [-1,1]) for(const time of [0,.07,.31]) {
  const centre=ballV.m.position;
  const wrist=centre.clone().add(V(.65*sd,-1.25,1.3));
  const c={rootQ:new THREE.Quaternion(),wp:{9:wrist,16:wrist}};
  Object.assign(smash,{c,sd,t:time,T:.35,rake:.72,C:wrist.clone()});
  const cam=smash.look(360,160);
  for(const dir of [V(0,1,0),V(0,-1,0),V(1,0,0),V(-1,0,0)]) {
    const edge=centre.clone().addScaledVector(dir.applyQuaternion(cam.quaternion),BALL_R).project(cam);
    assert(Math.abs(edge.y)<1 && Math.abs(edge.x)<1 && Math.abs(edge.z)<1);
  }
}
for(const [w,h] of [[360,800],[412,824],[768,1024],[844,390],[1280,720]]){
  fx.W=w; fx.H=h;
  smash.hit(p,b,V(6,-12,18),{T:.35});
  assert(!g.glint.visible);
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
  const locked=cam.clone();
  cam.position.x+=.5;
  cam.fov+=7;
  cam.rotateX(.5);
  dir.attackFrame(.05,1);
  for (const freeze of [.03,-.001]) {
    m.freeze=freeze;
    cam.position.z+=.3;
    dir.attackFrame(.05,1);
    assert(cam.position.distanceTo(locked.position)<1e-6);
    assert(cam.quaternion.angleTo(locked.quaternion)<1e-6);
    assert.equal(cam.fov,locked.fov);
  }
  m.freeze=.10;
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
// Use real player metadata, including the reverse cut on a left-hand hit.
// Support inserts are live and disposable. They must lose to every input.
const motions=new Set();
for (const [key,d] of Object.entries(PLAYERS)) {
  const s=SIGNATURE[key];
  assert(s && FORM[key] && MOODS[s.ready] && MOODS[s.release],key);
  assert(s.motion.every(Number.isFinite));
  const path=[s.play,...s.motion].join('/');
  assert(!motions.has(path),key);
  motions.add(path);
  const team=teamOf(key);
  const q={key,d,team:team==='gale'?0:1,act:{k:s.play}};
  g.away=q.team ? team : 'iron';
  g.ch.set(q,{court:true});
  if(s.play==='hit') {
    for (const [W,H] of [[360,800],[844,390]]) {
      Object.assign(fx,{W,H});
      smash.hit(q,b,V(6,-12,18),{T:.4});
      assert.equal(fx.panels[0].opts.from,d.lefty?'left':'right');
      assert(fx.panels.reduce((a,q)=>a+area(q.shape),0)<.112);
      assert(fx.panels.every(x=>x.shape.every(([u,v])=>u>-.01&&u<1.01&&v>0&&v<.93)));
      smash.end();
    }
  } else {
    const m=g.m={human:0,lastTouch:q,t:1,rt:100*motions.size,offBlock:p,attackInfo:{p:q,serve:true,spd:20}};
    g.inkMeet={type:s.play,p:q,time:1,zero:true,dive:true};
    g.glint.visible=false;
    smash.reply();
    assert.equal(fx.panels[1]?.camFn.only,g.ch.get(q),key);
    assert(area(fx.panels[1].shape)<.065);
    m.beat={done:false};
    smash.reply();
    assert(!fx.panels[1]);
    m.lastTouch=null;
    smash.reply();
    m.lastTouch=q;
    m.rt+=2;
    smash.reply();
    assert(!fx.panels[1]);
    delete g.m;
  }
}
console.log(motions.size,'player motions, handed panels and input priority OK');

// A glance must avoid the frozen display ball, even when the simulation
// has already advanced to the opposite end of the court.
for (const aspect of [.5,1.9]) {
  const cam=new THREE.PerspectiveCamera(60,aspect,.01,60);
  cam.updateMatrixWorld();
  g.m={ball:V(0,-2,-4)};
  g.display=V(.01,1.15,-4);
  g.glint.visible=false;
  const panel=fx.panels[1]={l:.2,L:.2,camFn:{glance:true},shape:[[.34,.82],[.98,.82],[.98,.66],[.34,.66]]};
  smash.frameGlance(cam);
  assert(panel.pinned && panel.shape.every(([x])=>x<.48));
  const before=JSON.stringify(panel);
  smash.frameGlance(cam);
  assert.equal(JSON.stringify(panel),before);
  g.m.beat={done:false};
  smash.frameGlance(cam);
  assert(!fx.panels[1]);
}
console.log('Reaction panel leaves the palm and the ball visible');

for (const aspect of [.5,1.9]) {
  const cam=new THREE.PerspectiveCamera(60,aspect,.01,60);
  cam.updateMatrixWorld();
  fx.W=800*aspect;
  fx.H=800;
  const pos=V(0,1.15,-4);
  smash.hit(p,pos,V(4,-8,14),{T:.7,big:true});
  smash.frame(cam);
  const bottom=Math.min(...fx.panels.flatMap(f=>f.shape.map(point=>point[1])));
  const top=pos.clone().add(V(0,BALL_R,0)).project(cam);
  assert(bottom>.5+.5*top.y);
  const held=JSON.stringify(fx.panels);
  smash.frame(cam);
  assert.equal(JSON.stringify(fx.panels),held);
  smash.end();
}
console.log('Paired insert clears the contact and stays fixed');

// A charged swing uses short strokes only, even on the non-dominant side.
for (const sd of [-1,1]) {
  const cam=new THREE.PerspectiveCamera();
  cam.position.z=4;
  const scene=new THREE.Scene(), lines=new Streaks(scene), ghosts=new Ghosts(scene);
  const c={wp:Array.from({length:27},()=>V()),B:new Float32Array(24)};
  for(const d of [-.12,-.08]) {
    const sw={sd,d,charge:1};
    for(const p of c.wp) p.y+=.07;
    ghosts.swing(c,sw,1/60);
    lines.swing(c,sw,1/60,cam);
    lines.update(1/60);
  }
  assert(!ghosts.L.some(q=>q.m.visible));
  assert(lines.m.visible && lines.L.some(s=>s.l>0 && s.dy>.9 && s.w<0));
  assert(lines.A.every(Number.isFinite));
  for(let i=0;i<10;i++) lines.update(0,1/60);
  assert(!lines.m.visible);
}
{
  const p={key:'ace'};
  g.m={human:0,t:1,rt:1e6,lastTouch:p};
  g.ch.set(p,{court:true});
  g.an=new Map([[p,{impact:{t:1,strength:.92}}]]);
  fx.panels=[];
  g.glint.visible=false;
  smash.reply();
  assert(fx.panels[1]?.camFn.glance && area(fx.panels[1].shape)<.055);
  g.m.beat={kind:'set',done:false};
  smash.reply();
  assert(!fx.panels[1]);
}
console.log('Charged ink, hit-stop fade and heavy receive panel priority OK');
