// node dev/finish-plan.mjs
// Compare both hands at both ends of the court. Joint locations stand
// in for the affine matrices recorded by the renderer in a normal rally.
import assert from 'node:assert/strict';
import { Vector3, PerspectiveCamera } from '../js/vendor/three.module.min.js';
import { projectLens } from '../js/lens.js';
import { Replay } from '../js/replay.js';
import { BALL_R } from '../js/config.js';

let count=0,closest=1,rate=0;
const V=(...values)=>new Vector3(...values);
function create(s,lefty,back,corner){
  const p={s,d:{lefty}},c={bind:Array.from({length:28},()=>V()),B:new Float32Array(28*12)};
  const r=new Replay(new Map([[p,c]]));
  const z=back?3.2:.97, x=lefty?3.56:-3.56, dz=corner?-8.7:-4.3, dx=corner?-.92*x:.92*x;
  const reach=lefty?9:16, dur=back?.48:corner?.37:.24;
  function mark(t){
    const u=Math.max(0,t)/dur, jump=Math.max(0,1-((t+.02)/.38)**2);
    const body=V(s*x,1.30+jump,.0);
    body.z=s*(z+.39-2.5*Math.min(.25,t));
    const path=t<=0?V(s*(x+(lefty?-.18:.18)-4*t*Math.sign(x)),3-4*t-8*t*t,s*z):
      V(s*(x+(lefty?-.18:.18)*(1-u)+(dx-x)*u),3+(BALL_R-3)*u+.62*u*(1-u),s*(z+(dz-z)*u));
    const B=new Float32Array(28*12);
    for(let j=0;j<28;j++){
      const q=body.clone();
      if(j===5)q.y+=.22;
      if(j===reach)q.lerp(path,t<=0?Math.max(0,1+t*4):0);
      if(j===reach){q.y=t<=0?Math.min(path.y,body.y+.59):body.y+.57;q.x=body.x+s*(lefty?-.26:.26);}
      if(j>=22){
        q.y=.035+jump+(j%2===0?.079:0);
        q.x+=s*(j<24?.17:-.17);
        q.z+=s*(j%2?.08:.21);
      }
      for(const [i,v] of q.toArray().entries())B[12*j+i*4+3]=v;
    }
    r.f.push({t,...path,path,p:[body],B:[B],impact:t===0?'attack':undefined,contact:t===0||t===dur});
  }
  for(let j=-42;j/60<dur;j++)mark(j/60);
  mark(dur);
  return {p,r,c,reach};
}
for(const s of [1,-1])for(const left of [false,true])for(const back of [false,true])for(const corner of [false,true]){
  const {p,r,reach}=create(s,left,back,corner);
  const source=structuredClone(r.f);
  for(const aspect of [.355,.462,.56,.65])for(const fps of [20,30,60,120]){
    const plan=r.finishPlan(p,0);
    assert.ok(plan);
    assert.ok(plan.finish-plan.slam<=Math.max(.29,(plan.end-plan.tc)*1.07+.065));
    assert.ok(plan.time((plan.exit+plan.finish)*.5)<(plan.time(plan.exit)+plan.end)*.5);
    const cam=new PerspectiveCamera(55,aspect,.035,80);
    let prev=-1,at=null,seq=[];
    for(let j=0;j/fps<=plan.duration;j++){
      const t=plan.sample(j/fps);
      assert.ok(t>=prev-1e-8&&t<=plan.end+1e-7);
      prev=t;
      const [a,b,u]=r.sample(t);
      const ball=V().lerpVectors(a,b,u);
      plan.view(cam,ball);
      cam.updateMatrixWorld();cam.updateProjectionMatrix();
      const k=plan.segment;
      if(plan.change)seq.push(k);
      const bone=j=>V(...[3,7,11].map(i=>(1-u)*a.B[0][12*j+i]+u*b.B[0][12*j+i]));
      const marks=k===0?[22,23,26,27].map(bone):k===1?[ball,bone(5),bone(reach)]:[ball,plan.floor];
      for(const q of marks){
        const point=projectLens(q.clone().project(cam),cam);
        const m=1-Math.max(Math.abs(point.x),Math.abs(point.y));
        assert.ok(m>.035&&point.z>-1&&point.z<1,JSON.stringify({k,t,point,s,left,back,corner,aspect,fps}));
        closest=Math.min(closest,m);
      }
      if(k!==2)assert.ok(cam.position.z*s>.22);
      if(at&&!plan.change)rate=Math.max(rate,cam.quaternion.angleTo(at)*fps);
      at=cam.quaternion.clone();
      count++;
    }
    assert.deepEqual(seq,[0,1,2]);assert.equal(prev,plan.end);
  }
  assert.deepEqual(structuredClone(r.f),source);
  r.f.at(-2).impact='block';assert.equal(r.finishPlan(p,0),null);
  r.f.at(-2).impact=undefined;
  r.f.at(-1).x=8;assert.equal(r.finishPlan(p,0),null);
}
assert.ok(rate<3,rate);
const {r,p}=create(1,true,false,true);
globalThis.matchMedia=()=>({matches:true});
assert.equal(r.finishPlan(p,0),null);
assert.equal(r.start(p,0,'finish',1),true);
assert.ok(r.steady&&!r.tracking);
globalThis.matchMedia=()=>({matches:false});
r.f=r.f.slice(-16);assert.equal(r.finishPlan(p,0),null);
r.clear();assert.ok(!r.tracking);
console.log(count,'samples. Minimum point margin',closest,'maximum angular speed',rate);
