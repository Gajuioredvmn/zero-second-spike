// node dev/court-view.mjs — exercise the displayed live camera at game and replay rates.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from '../js/vendor/three.module.min.js';
import { Director } from '../js/camera.js';
import { Smash } from '../js/smash.js';
import { projectLens } from '../js/lens.js';

const v=(...xyz)=>new Vector3(...xyz);
for(const aspect of [.45,.5625,1,16/9,2.1])for(const fps of [20,30,60,120]){
  const cam=new PerspectiveCamera(45,aspect,.08,90);
  const m={human:0,state:'preServe',serving:1,matchPoint:()=>-1};
  const dir=new Director(cam,m,{},new Map());
  const tall=Math.max(0,Math.min(1,(1.45-aspect)/.95));
  const step=(name,ball,mark=null)=>{
    const data=JSON.stringify(m);
    dir.name=name;
    dir.mark=mark;
    dir.netClose=0;
    const prev=cam.position.clone();
    const first=!dir.court;
    // Changing a requested angle must not jerk the displayed frame.
    cam.position.set(name==='hitter'?4:0,1.8,name==='hitter'?2:7);
    cam.lookAt(ball);
    cam.fov=67;
    assert(dir.courtView(1/fps,tall,ball));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    assert.equal(data,JSON.stringify(m));
    if(!first)assert(cam.position.distanceTo(prev)<5.21/fps);
    if(m.state!=='point'){
      const b=projectLens(ball.clone().project(cam),cam);
      assert(Math.abs(b.x)<.91 && Math.abs(b.y)<.84 && b.z<1,JSON.stringify(b));
    }
  };
  step('rally',v(0,1,-11));
  const base=cam.clone();
  for(let i=0;i<fps;i++)step('serveThem',v(.6,1.1,-11));
  m.state='toss';
  m.beat={kind:'recv'};
  for(let i=0;i<=fps;i++){
    const u=i/fps;
    step('dig',v(.6-u,1.1+2.5*Math.sin(Math.PI*u),-11+15*u),v(-.4,1,4));
  }
  m.state='pass';
  m.beat.kind='set';
  for(let i=0;i<=fps;i++){
    const u=i/fps;
    step('set',v(u-.4,1+u+1.9*Math.sin(Math.PI*u),4-3*u),v(.6,2,1));
  }
  assert(cam.position.distanceTo(base.position)<.01);
  assert(cam.quaternion.angleTo(base.quaternion)<.01);
  assert(Math.abs(cam.fov-base.fov)<.01);
  m.state='set';
  m.hit={p:{team:0},opt:'R',pc:v(3.8,2.9,.7)};
  for(let i=0;i<=fps;i++){
    const u=i/fps;
    m.beat.kind=u<.5?'jump':'hit';
    const mark=u<.5?v(4.2-u,1.22,3.1-2*u):m.hit.pc;
    step('hitter',v(.6+3.2*u,2+.9*u+1.4*Math.sin(Math.PI*u),1-.3*u),mark);
    if(u>.66){
      const p=projectLens(mark.clone().project(cam),cam);
      assert(Math.abs(p.x)<.85 && Math.abs(p.y)<.62);
    }
  }
  const end=cam.clone();
  m.state='point';m.beat=null;
  for(let i=0;i<fps;i++)step('impact',v(-8,2,-10));
  assert(cam.position.equals(end.position));
  assert(cam.quaternion.angleTo(end.quaternion)<1e-6);
  dir.name='cel';
  assert(!dir.courtView(.04,tall,v()));
  assert.equal(dir.court,null);
}
const hitter={team:0,d:{}};
const game={
  m:{human:0,rally:4,attackInfo:{kind:'spike'}},
  dir:{court:{}},ring:{},fx:{W:768,H:432,panels:[],panel(){}},
  ch:new Map([[hitter,{wp:Array.from({length:18},()=>v(0,2,.7))}]])
};
const smash=new Smash(game);
for(const [point,big] of [[0,true],[-1,true],[0,false],[-1,false]]){
  game.m.matchPoint=()=>point;
  smash.hit(hitter,v(0,2.9,0),v(7,-4,-21),{orbit:true,big,T:2});
  assert.equal(smash.lap.full,point===0 && big);
}
const base=new PerspectiveCamera(46,16/9,.1,90);
base.position.set(1,2,7);
base.lookAt(smash.C);
const c=base.clone(),q=c.quaternion.clone();
for(let i=0;i<=120;i++){
  c.copy(base);
  smash.t=i/60;
  smash.orbit(c);
  assert(c.quaternion.angleTo(q)<.7/60);
  q.copy(c.quaternion);
}
assert(c.position.distanceTo(base.position)<1e-6);
assert(c.quaternion.angleTo(base.quaternion)<1e-6);
console.log('Stable serve, receive and set, wing approach, impact hold and short arc OK');
