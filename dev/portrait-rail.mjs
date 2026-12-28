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
