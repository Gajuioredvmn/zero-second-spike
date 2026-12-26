// node dev/arrival.mjs — presentation timing, tap / jump framing and roof.
import assert from 'node:assert/strict';
import * as THREE from '../js/vendor/three.module.min.js';
import { Director } from '../js/camera.js';
import { Animator } from '../js/anim.js';
import { Arena } from '../js/arena.js';
import { Builder } from '../js/props.js';
import { NET } from '../js/config.js';
import { ROWS, Stands } from '../js/stands.js';

const V=(...args)=>new THREE.Vector3(...args);
for(const fps of [20,30,60,120]){
  for(const [k,style] of [['recv','plat'],['recv','dive'],['recv','over'],['set'],['hit'],['blk']]){
    const a={k,style,t0:0,tc:1,tj:.7,run:true,p:V(1,1,1)};
    const p={act:a,x:0,z:1,yaw:0}, c={root:V(),hip:V()};
    const rig=Object.assign(Object.create(Animator.prototype),{p,c,court:true,m:{ball:V()}});
    let last=0, peak=0, lag=0, prev=-1;
    for(let i=0;i<=fps;i++){
      const t=i/fps;
      p.x=Math.min(1,t*1.5);
      p.air=k==='hit' && t>=a.tj;
      c.root.set(p.x,0,p.z);
      rig.m.ball.set(1,1+(1-t)*5,1-(1-t)*10);
      const state=JSON.stringify([p,rig.m]);
      const delay=rig.gather(a,t);
      assert(t-delay>prev);
      prev=t-delay;
      peak=Math.max(peak,delay);
      rig.lastStep({loco:true},t);
      assert(c.root.x>=last-1e-8 && c.root.x<=p.x+1e-8);
      last=c.root.x;
      lag=Math.max(lag,p.x-c.root.x);
      if(t>=(k==='hit'||k==='blk'?a.tj:a.tc)-.04)assert.equal(c.root.x,p.x);
      if(t>=.97)assert.equal(delay,0);
      assert.equal(JSON.stringify([p,rig.m]),state);
    }
    if(k!=='blk')assert(peak>.02);
    assert(lag>.014 && lag<=.241);
    assert.equal(rig.stride,null);
  }
  for(const aspect of [.45,1,2.2])for(const side of [-1,1])for(const jumps of [false,true]){
    const x=side*3.88, pc=V(x,2.96,-.74);
    const m={human:0,state:'set',hit:{p:{team:1},pc,th:1,opt:'L'},
      beat:{kind:'block'},blk:{list:[{team:0,act:{k:'blk'}}]}};
    const c=new THREE.PerspectiveCamera(60,aspect,.08,90);
    const dir=new Director(c,m,{},new Map());
    dir.name='square';
    for(let i=0;i<=fps;i++){
      m.t=i/fps;
      m.ball=V(x*m.t,pc.y+Math.sin(Math.PI*m.t),pc.z);
      m.beat.done=m.t>=.72;
      m.blk.list[0].air=jumps && m.beat.done;
      const old=c.position.clone(), state=JSON.stringify(m);
      c.position.set(x*.4,3,9);
      c.lookAt(0,2,-1);
      c.fov=60;
      dir.readNet(1/fps,aspect<1?1:0,m.ball);
      dir.continuity(1/fps,false,m.ball);
      c.updateProjectionMatrix();c.updateMatrixWorld();
      if(i)assert(c.position.distanceTo(old)<=12/fps+.0001);
      assert(c.position.z>1.45);
      assert.equal(JSON.stringify(m),state);
    }
    if(!jumps)assert(c.position.z>6);
    else{
      assert(c.position.z<2.22);
      const tape=V(x,NET,0).project(c), ball=pc.clone().project(c);
      assert(Math.abs(tape.x)<.86 && Math.abs(tape.y)<.45);
      assert(ball.y>tape.y+.18 && ball.y<.76);
    }
  }
}
// A stationary receiver can shift weight but stays on the chosen foot.
{
  const a={k:'recv',style:'plat',p:V(.01,1,1),t0:0,tc:1};
  const rig=Object.assign(Object.create(Animator.prototype),{
    p:{act:a,x:0,z:1,yaw:0},c:{root:V(),hip:V()}
  });
  for(const t of [.63,.67,.72,.78]){
    const S={};
    rig.lastStep(S,t);
    assert.equal(S.plant[0],1);
    assert.equal(rig.c.root.length(),0);
    a.p.x=-.01;
  }
}
const upper=Object.create(Stands.prototype).places().filter(q=>q[4]>=ROWS+8);
assert(upper.length>500);
const b=new Builder();
const g=new THREE.Group();
const hall=Object.assign(Object.create(Arena.prototype),{g,venue:{light:'#ffefce',trim:'#19688a'}});
hall.roof(b);
const frame=b.mesh();
frame.geometry.computeBoundingBox();
const {min,max}=frame.geometry.boundingBox;
assert(max.y>17 && max.x-min.x>=38 && max.z-min.z>=45);
assert(g.children.some(o=>o.geometry.instanceCount===50));
console.log('Approach, contact clock, live block, roof and upper seats OK');
