// node dev/charge-impact.mjs — measure the displayed pressure, not the score.
import assert from 'node:assert/strict';
import {Scene, PerspectiveCamera, Vector3} from '../js/vendor/three.module.min.js';
import {BallView} from '../js/arena.js';
import {FX} from '../js/fx.js';
import {Smash} from '../js/smash.js';
import {projectLens} from '../js/lens.js';

const scene=new Scene(), ink=new FX(scene,{}), view=new BallView(scene);
const p={key:'quick',team:0,d:{}}, m={human:0,t:1,matchPoint:()=>-1};
const g={m,onCourt:true,fx:ink,ring:{},ch:new Map([[p,{wp:{2:new Vector3(0,1,0)}}]]),ballV:view};
const smash=new Smash(g), cam=new PerspectiveCamera(60,412/915,.02,90);
ink.resize(412,915);
ink.onCourt=true;
cam.position.set(1,1.86,4);
cam.lookAt(0,2.41,.7);
cam.userData.bend=.23;
cam.updateMatrixWorld();

const fire={type:'attack',p,charge:1,kind:'spike'};
const base=.091;
for(const patch of [{charge:0},{kind:'roll'},{tip:true},{p:{team:1}}])
  assert.equal(smash.strikeHold({...fire,...patch},base),base);
for(const key of ['dr','demo']){
  g[key]=true;
  assert.equal(smash.strikeHold(fire,base),base);
  delete g[key];
}
m.beat={kind:'recv',T1:5};
assert.equal(smash.strikeHold(fire,base),base);
assert.equal(m.beat.T1,5);
m.beat=null;
let prev=base;
for(let i=0;i<=100;i++){
  const t=smash.strikeHold({...fire,charge:i/100},base);
  assert(t>=prev && t<=.23);
  prev=t;
}
const jump={...fire,type:'serve',kind:'serve'};
m.attackInfo={style:'float'};
const float=smash.strikeHold(jump,base);
m.attackInfo.style='jump';
assert(float>base && float<smash.strikeHold(jump,base));
for(const fps of [20,30,60,120])for(const e of [jump,fire]){
  const dt=1/fps, stop=smash.strikeHold(e,base);
  assert(stop>=.19 && stop<=.23 && stop>base*2);
  const b={x:.18,y:2.87,z:.64,vx:9,vy:-3,vz:-22,spin:new Vector3(),contact:true,
    impact:e.type,charge:1,normal:new Vector3(.35,.1,-1).normalize()};
  const meet={...e,time:m.t};
  const before=JSON.stringify(b);
  const xy=projectLens(new Vector3().copy(b).project(cam),cam);
  ink.flash=1;
  let dwell=0,release=0;
  const u=ink.pressInk.material.uniforms;
  for(let i=0;i*dt<.54;i++){
    const t=i*dt;
    const out=t<=stop?b:{...b,contact:false,x:b.x+b.vx*(t-stop),z:b.z+b.vz*(t-stop)};
    m.freeze=stop-t;
    if(t>stop)m.t+=dt;
    view.update(out,t>stop?dt:0,4,dt);
    ink.pressure(m,cam,out,meet,dt,g.ch);
    ink.update(dt,t>stop?dt:0,cam,out,m.t);
    if(!i){
      const f=ink.lu.uHit.value;
      assert(Math.abs(2*f.x-1-xy.x)<1e-6 && Math.abs(2*f.y-1-xy.y)<1e-6);
      assert(ink.pressInk.visible && u.load.value>.95 && !u.leave.value);
      assert(ink.contact.value.z<0);
    }
    if(ink.pressInk.visible && u.leave.value>.5)release++;
    if(view.u.uDn.value.w>.85)dwell++;
    assert.equal(JSON.stringify(b),before,'changed trajectory');
  }
  assert(dwell*dt>.11 && release>0,'missing load or launch');
  assert(!ink.pressInk.visible && !ink.burst && !view.u.uDn.value.w);
  assert.equal(ink.contact.value.z,0);
}
console.log('Charge strength, free returns, one sustained palm contact and release at 20/30/60/120 Hz OK');

// A blocked strike can share one simulation tick. There should be one
// long hit, a flight, and a second, shorter contact with a fresh normal.
const net={act:{},team:1};
p.act={};
const rig=z=>{
  const point=new Vector3(0,2,z);
  return {scale:1,wp:Array.from({length:28},()=>new Vector3(8,0,0)),
    handPieces:()=>({a:[point],b:[point],r:[.03]})};
};
g.ch.set(p,rig(.96));
g.ch.set(net,rig(-.04));
const spike={...fire,pos:new Vector3(0,2,.80),time:m.t};
const wall={p:net,type:'block',hitter:p,result:'stuff',pos:new Vector3(0,2,.12),time:m.t};
const ball={x:0,y:2,z:.12,vx:1,vy:-4,vz:3,spin:new Vector3()};
for(const fps of [20,30,60,120]){
  const dt=1/fps;
  const at=smash.deflect(spike,wall);
  const stop=smash.blockHold(wall);
  assert(at>.20 && at<stop && stop<.25);
  let first=0,second=0,entered=false;
  for(let i=0;i*dt<=stop+dt;i++){
    const b=smash.contact(ball,wall,dt);
    view.update(b,0,3,dt);
    if(b.impact==='attack' && view.u.uDn.value.w>.8)first++;
    if(b.impact==='block'){
      assert(i*dt>=at-.00001);
      if(!entered)assert(view.u.uDn.value.w>.6,'missing second compression');
      entered=true;
      second++;
    }
    assert(!entered || b.impact==='block');
  }
  assert(first*dt>=.14 && second && !smash.pair);
  assert.equal(smash.deflect({...spike,charge:0},wall),.062);
  assert.equal(smash.blockHold(wall),.09);
  assert.equal(smash.deflect({...spike,time:m.t-1},wall),0);
  assert.equal(smash.blockHold(wall),.09);
  assert.equal(ball.z,.12);
}
console.log('Charged hit, deflection and second load in one tick at 20/30/60/120 Hz OK');

// The orbit may hold a frame for several seconds. The second pulse
// belongs to the first free-flight frame, never the middle of the orbit.
for(const fps of [20,60,120]){
  const dt=1/fps, u=ink.pressInk.material.uniforms;
  const at={...spike,time:m.t}, b={...ball,contact:true,charge:1};
  ink.holdImpact=true;
  for(let i=0;i<3.14*fps;i++){
    m.freeze=3.14-i*dt;
    ink.pressure(m,cam,b,at,dt,g.ch);
    assert.equal(u.leave.value,0);
    if(i*dt>.4)assert(!ink.pressInk.visible);
  }
  ink.holdImpact=false;
  m.freeze=.064;
  ink.pressure(m,cam,b,at,dt,g.ch);
  assert.equal(u.leave.value,0);
  for(let i=0;i<.24*fps;i++){
    m.t+=dt;
    m.freeze=0;
    ink.pressure(m,cam,ball,at,dt,g.ch);
    if(!i)assert(ink.pressInk.visible && u.leave.value>.96 && !u.load.value);
  }
  assert(!ink.burst && !ink.pressInk.visible);
}
console.log('Quiet orbit and one departure stroke on the first moving frame OK');

// A wall touch often arrives a few ticks after the hit. Even after
// the attack ink clears, keep the sparks outside the second contact.
for(const rate of [20,30,60,120]){
  const dt=1/rate, m0={t:4,freeze:.224};
  const f=new FX(new Scene(),{});
  f.resize(412,915);
  f.onCourt=true;
  const a={...spike,time:m0.t};
  const netBall={...ball,contact:true,impact:'block',charge:0};
  const hitBall={...ball,z:.8,contact:true,impact:'attack',charge:1};
  f.bits.sparks(0,2,.8,9,1,'#ffaf00');
  f.bits.dust(0,0,2);
  for(let i=0;i*dt<.22;i++){
    f.pressure(m0,cam,hitBall,a,dt,g.ch);
    f.update(dt,0,cam,hitBall,m0.t);
    assert(f.contact.value.z<0);
    assert(!f.pressInk.material.uniforms.leave.value);
    assert(f.bits.s.filter(s=>s.k===1).every(s=>s.l<s.L),'sparks stuck to palm');
  }
  assert.equal(f.bits.s.filter(s=>s.k===0 && s.l===s.L).length,2);
  f.pressure(null,cam,ball,null,dt,g.ch);
  assert(!f.pressInk.visible && !f.burst);
  m0.t+=dt;m0.freeze=.035;
  const block={...wall,time:m0.t};
  f.pressure(m0,cam,netBall,block,dt,g.ch);
  f.update(dt,0,cam,netBall,m0.t);
  const point=new Vector3().copy(netBall).applyMatrix4(cam.matrixWorldInverse);
  assert(point.distanceTo(f.contact.value)<1e-6,'sparks hid the blocking hand');
  f.ring(0,2,.12,1.2,.32,'#fff',{jag:1,n:new Vector3(0,.1,1)});
  f.ring(0,.02,.12,2.6,.5,'#fff',{jag:1});
  assert.equal(f.rings[0].m.material.uniforms.uJag.value,2,'expected aerial arc');
  assert.equal(f.rings[1].m.material.uniforms.uJag.value,1,'ground ring changed');
  for(let i=1;i*dt<.22;i++){
    const flying={...ball,x:ball.x+i*dt*2,z:ball.z+i*dt*3};
    f.update(dt,dt,cam,flying,m0.t+i*dt);
    if(i*dt<.125)assert(new Vector3().copy(flying).applyMatrix4(cam.matrixWorldInverse)
      .distanceTo(f.contact.value)<1e-6,'rebound behind sparks');
  }
  assert.equal(f.contact.value.z,0);
  f.tu.uReduce.value=1;
  f.pressure(m0,cam,hitBall,{...spike,time:m0.t},dt,g.ch);
  assert(!f.pressInk.material.uniforms.load.value && !f.burst.power);
  m0.t+=dt;
  f.pressure(m0,cam,ball,null,dt,g.ch);
  assert(!f.pressInk.material.uniforms.leave.value);
}
console.log('Palm and block stay clear of particles, court dust, pause and reduced motion OK');
