// Test the ink outline as well as the centre after lens distortion.
// node dev/portrait-rail.mjs
import {strict as assert} from 'node:assert';
import {PerspectiveCamera, Vector3, Quaternion, Matrix4} from '../js/vendor/three.module.min.js';
import {Director} from '../js/camera.js';
import {Smash} from '../js/smash.js';
import {BEAT} from '../js/sim.js';
import {BALL_R} from '../js/config.js';
import {projectLens} from '../js/lens.js';

const v=(...args)=>new Vector3(...args);
const offset=(a,b)=>a.clone().sub(b);
function rim(cam,ball) {
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  let edge=0;
  const axis=offset(cam.position,ball).normalize();
  const east=v(0,1,0).cross(axis).normalize(), up=axis.clone().cross(east);
  const r=BALL_R+.004;
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    const q=ball.clone().addScaledVector(east,r*Math.cos(a)).addScaledVector(up,r*Math.sin(a));
    const pt=projectLens(q.project(cam),cam);
    edge=Math.max(edge,Math.abs(pt.x),Math.abs(pt.y));
  }
  return edge;
}
// No future defensive target. The only information is the visible ball,
// the jumping blocker and the quick set headed for her outside hand.
for(const aspect of [412/915,.415,.4,.375]){
  const player={team:1}, wall={team:0,act:{k:'blk'},air:{},x:.006,z:1.598,vx:.04};
  const b=v(.931,2.909,-.658);
  const m={human:0,t:0,state:'set',ball:{vx:7.728},blk:{list:[wall]},
    hit:{p:player,th:.016,opt:'Q',pc:v(1.058,2.939,-.639)}};
  const cam=new PerspectiveCamera(62,aspect,.03,150);
  const d=new Director(cam,m,{},new Map());
  d.name='theirs';
  d.duel={hit:m.hit,near:-1,rail:.96,canRide:true};
  cam.userData.bend=.1165;
  d.readNet(1/30,1,b);
  // End of the follow pan while the setter is still to the left of frame.
  cam.quaternion.set(-.046,-.1135,-.0053,.9925).normalize();
  assert(rim(cam,b)<.99,'clipped quick set at '+aspect);
}
// Hit held out in front of the head. During the orbit the main camera
// keeps following the strike, and has to be clear when the orbit ends.
for(const fps of [20,30,60])for(const aspect of [.45,.5]){
  const p={team:0}, ball=v(0,2.776,0),head=v(-.20,2.436,.89);
  const m={human:0,state:'set',t:1,freeze:6*BEAT,attackInfo:{p,t:.985},ball:{vx:4.2,vz:-28}};
  const camera=new PerspectiveCamera(73,aspect,.03,150);
  camera.position.set(.88,1.995,2.755);
  camera.lookAt(ball);
  const d=new Director(camera,m,{},new Map([[p,{wp:{5:head}}]]));
  d.name='soul';
  d.orbitAttack=m.attackInfo;
  const smash=Object.assign(Object.create(Smash.prototype),{C:ball,T:m.freeze,
    lap:{side:1,centre:v(-.198,2.362,.873),eye:v(),at:v(),turn:new Quaternion(),look:new Quaternion(),mat:new Matrix4()}});
  let gap=Infinity,maxTurn=0,last=null;
  for(let i=0;i<=Math.ceil(smash.T*fps);i++){
    smash.t=Math.min(i/fps,smash.T);
    m.freeze=smash.T-smash.t;
    d.continuity(1/fps,false,ball);
    camera.userData.bend=.38;
    smash.orbit(camera);
    if(smash.t>smash.T*.72){
      const ray=offset(camera.position,ball).normalize();
      const closest=ball.clone().addScaledVector(ray,Math.max(0,offset(head,ball).dot(ray)));
      gap=Math.min(gap,closest.distanceTo(head));
      if(last)maxTurn=Math.max(maxTurn,last.angleTo(camera.quaternion)*fps);
      last=camera.quaternion.clone();
      assert(Math.abs(camera.matrixWorld.elements[1])<1e-6,'orbit horizon');
    }
  }
  assert(gap>.27,'head occludes return');
  assert(maxTurn<2.9,'orbit whips on return');
}
console.log('Quick-set outline and orbit clearance OK');
// Freeze the camera's working distance across the whole reach. A second
// contact must not zoom the phone lens in and out as the ball crosses.
for(const aspect of [.375,.4,412/915,.5,9/16])for(const hand of [-1,1]){
  const p={d:{lefty:hand<0}}, wall={};
  const centre=v(0,2.43,.964);
  const start=v(.129*hand,2.93,.665), end=v(.599*hand,2.77,.107);
  const smash=Object.assign(Object.create(Smash.prototype),{
    g:{onCourt:true,m:{t:4}},on:true,C:start.clone(),T:6*BEAT,t:0,
    lap:{side:hand,centre,eye:v(),at:v(),turn:new Quaternion(),look:new Quaternion(),mat:new Matrix4()}
  });
  const pause=smash.deflect({p,pos:start,type:'attack',time:4},
    {p:wall,hitter:p,pos:end,type:'block',time:4});
  assert(Math.abs(smash.lap.reach-Math.hypot(end.x,end.z-centre.z))<1e-8);
  const base=new PerspectiveCamera(74,aspect,.03,150), cam=base.clone();
  base.position.set(1.35*hand,2.06,3.6);
  base.lookAt(centre.clone().lerp(end,.54));
  base.userData.bend=.23;
  const n=Math.ceil(60*smash.T);
  let last=base.fov;
  for(let i=0;i<=n;i++){
    smash.t=i*smash.T/n;
    smash.C.lerpVectors(start,end,Math.min(1,Math.max(0,(smash.t/pause-.34)/.66)));
    cam.copy(base);
    smash.orbit(cam);
    assert(Math.abs(cam.fov-last)<1.2,'orbit lens steps');
    assert(Math.abs(cam.matrixWorld.elements[1])<1e-6,'inclined horizon');
    assert(rim(cam,smash.C)<.99,'clipped block at '+aspect+' '+i);
    assert(rim(cam,centre)<.99,'lost hitter at '+aspect+' '+i);
    last=cam.fov;
  }
  assert.equal(cam.fov,base.fov);
}
console.log('Continuous two-contact orbit on both wings OK');

// Coming back from the far side on a quick set. In tall view the
// ball still fits even when the hitter's face is beyond the left edge.
for(const aspect of [.375,.45,.5,9/16])for(const sd of [1,-1]){
  const p={team:0}, head=v(-1.165*sd,2.399,.903), ball=v(-.979*sd,2.868,.604);
  const m={human:0,state:'set',attackInfo:{p},ball};
  const cam=new PerspectiveCamera(74.27,aspect,.03,150);
  const d=new Director(cam,m,{},new Map([[p,{wp:{5:head}}]]));
  d.name='hitter';
  d.orbitAttack=m.attackInfo;
  d.sideOfPlay={team:0};
  d.rise={p};
  cam.userData.bend=.34;
  cam.position.set(.018*sd,3.27,3.688);
  cam.quaternion.set(-.141,.069*sd,.010*sd,.988).normalize();
  if(aspect<.4)cam.rotateY(.04*sd);
  for(let i=0;i<8;i++){
    const q=cam.quaternion.clone();
    d.fitRally(ball,null,1/60);
    assert(q.angleTo(cam.quaternion)<.028,'snapped out of orbit');
    assert(rim(cam,ball)<.99,'ball outside return');
  }
  assert(rim(cam,head)<.93,'hitter outside return at '+aspect);
}

// A missed dig is cleared just before the ball falls. Do not reverse
// into the near attacker or let her reappear in front of the bounce.
for(const fps of [20,30,60,90,120]){
  const hitter={team:0}, guard={team:1,on:true}, ball=v(.1,.42,-6.9);
  const m={human:0,t:1,state:'set',rally:1,lastTouch:hitter,attackInfo:{p:hitter},ball};
  const cam=new PerspectiveCamera(44,.5,.03,150);
  const d=new Director(cam,m,{},new Map());
  d.name='free'; d.o={flight:true,p:hitter};
  const eye=v(-.328,2.18,1.334);
  d.track={eye,motion:v(-.6,-.1,-3.2),f:47};
  d.sideOfPlay={rally:1,team:1,eye:v(),aim:v(),receiver:{b:{p:guard}}};
  cam.position.set(0,2.1,3.7);
  d.rallyFrame(1/fps,1,ball);
  assert.equal(d.subject,guard);
  assert.equal(cam.fov,47);
  assert(cam.position.z<=eye.z && eye.z-cam.position.z<=3.2/fps,'pullback at '+fps);
}
console.log('Missed dig and follow-through OK');
