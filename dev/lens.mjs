// node dev/lens.mjs — input overlays and continuous, two-sided replay.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from '../js/vendor/three.module.min.js';
import { projectLens, receiveCue } from '../js/lens.js';
import { Replay } from '../js/replay.js';
import { Director } from '../js/camera.js';
import { Smash } from '../js/smash.js';

for (const aspect of [.45,9/16,1,16/9]) {
  const cam=new PerspectiveCamera(55,aspect);
  for (const k of [0,.14,.21,.30,.39]) {
    cam.userData.bend=k;
    for (let i=-10;i<=10;i++) for (let j=-10;j<=10;j++) {
      const v=new Vector3(i/10,j/10,.75), out=projectLens(v.clone(),cam);
      const r2=((aspect*out.x)**2+out.y**2)/(1+aspect**2);
      const f=1-k*(1-r2);
      assert(Math.hypot(out.x*f-v.x,out.y*f-v.y)<.0001);
      assert.equal(out.z,v.z);
    }
  }
  for (const s of [-1,1]) for (const fps of [20,60,120]) {
    const star={s}, rep=new Replay(new Map());
    rep.keys=[star];
    for (let j=0;j<=90;j++) {
      const t=j*.01, u=Math.max(0,t-.4);
      rep.f.push({t,p:[new Vector3(1,2,1.1*s)],x:1.3-7*u,y:3-4*u,z:s*(.8-18*u)});
    }
    assert(rep.start(star,.4,'hit',1));
    let prev,peak=0;
    const ball={};
    while (rep.update(1/fps,cam,ball)) {
      if (prev) {
        assert(cam.position.distanceTo(prev.position)<25/fps);
        assert(cam.quaternion.angleTo(prev.quaternion)<4/fps);
      }
      peak=Math.max(peak,cam.userData.bend);
      prev=cam.clone();
    }
    assert(peak>.31);
    assert.equal(cam.userData.bend,0);
  }
}

// Changes of shot do not cancel the operator's angular velocity limit.
for (const fps of [20,30,60,120]) {
  const cam=new PerspectiveCamera(60,.5625);
  cam.position.set(0,2,6);
  const ball=new Vector3(0,2,0), m={state:'set',human:0,t:1,ball};
  const d=new Director(cam,m,{},new Map());
  for (const name of ['serveUs','rally','dig','set','hitter','fly','square']) {
    d.name=name;
    const prev=cam.clone();
    cam.position.x+=name==='hitter' ? -2 : .3;
    cam.lookAt(ball);
    d.continuity(1/fps,false,ball);
    assert(cam.position.distanceTo(prev.position)<=12/fps+1e-6 || name==='serveUs');
  }
}
console.log('Lens projection, camera handoffs and continuous replay OK');

// A reception has a freeze of its own. It must not resume the spike orbit.
{
  const ball=new Vector3(0,1,-8);
  Object.assign(ball,{vx:9,vz:4});
  const m={t:1.9,attackInfo:{p:{team:0},t:1},freeze:.05,state:'pass',ball};
  const cam=new PerspectiveCamera(60,.5625);
  cam.position.set(0,2,6);
  cam.lookAt(ball);
  const d=new Director(cam,m,{},new Map());
  d.name='free';
  d.o={flight:true};
  const before=cam.position.clone();
  d.continuity(.05,false,ball);
  assert(cam.position.distanceTo(before)<1e-6);
}

// Deep pass after a quick. The receiver comes into view from behind the
// lens. No mirrored left/right, scoreboard overlap or division by zero.
for (const [w,h] of [[360,640],[390,844],[844,390]]) {
  const cam=new PerspectiveCamera(70,w/h,.08,90);
  cam.position.set(0,3,7);
  cam.lookAt(0,2.7,0);
  cam.userData.bend=.19;
  cam.updateMatrixWorld();
  for(const x of [-2,2])for(let z=9;z>=2;z-=.125) {
    const target=new Vector3(x,1,z);
    const [sx,sy]=receiveCue(target,cam,w,h);
    assert((sx-.5)*x>0);
    assert(sy>=.18 && (1-sy)*h-.15*Math.min(w,h)>=99);
    if(h>w) {
      assert(sy*h>=148+.09*w-1e-6);
      if(sx*w>=w-135)assert(sy*h>180+.15*w);
    }
  }
  const a=new Vector3(.45,2,0);
  const r=projectLens(a.clone().project(cam),cam);
  assert.deepEqual(receiveCue(a,cam,w,h),[r.x*.5+.5,r.y*.5+.5]);
}
console.log('Deep receive cue and live projection OK');

// The left half has room to line up the timing ring with the forearms.
{
  const cam=new PerspectiveCamera(70,360/640,.08,90);
  const target=new Vector3(-.52,-.42,.95).unproject(cam);
  const [x,y]=receiveCue(target,cam,360,640);
  assert(Math.abs(x-.24)<1e-6 && Math.abs(y-.29)<1e-6);
}

// A deep sideline pass used to meet the ball under the red button.
// Exercise both arms of the handoff, before and during contact stop.
for(const aspect of [.45,.5,9/16,.64])for(const name of ['dig','digLow'])for(const fps of [20,30,60]){
  const cam=new PerspectiveCamera(65,aspect,.08,90);
  const m={human:0,state:'set',rt:0,beat:{kind:'recv',T1:.52}};
  const dir=new Director(cam,m,{},new Map());
  dir.name=name;
  for(const sign of [-1,1]){
    m.state='set';m.beat.kind='recv';m.rt=0;delete m.setPlan;
    cam.quaternion.identity();
    cam.updateMatrixWorld();
    cam.userData.bend=.14;
    const B=new Vector3(sign*.62,-.75,.95).unproject(cam);
    for(let i=0;i<Math.ceil(.52*fps);i++){
      m.rt=i/fps;
      const snap=JSON.stringify(m);
      dir.fitRally(B,B,1/fps,false,true);
      assert.equal(JSON.stringify(m),snap);
    }
    m.state='pass';m.beat.kind='set';m.setPlan={i:0};
    dir.fitRally(B,new Vector3(1,2,-9),1/fps);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const screen=projectLens(B.clone().project(cam),cam);
    assert(screen.y>=-.351 && Math.abs(screen.x)<.90,'button obscures '+name+' '+screen.toArray());
  }
}
console.log('Portrait reception, both sidelines and contact hold OK');

// Impact can compress the ball, never the viewer's horizon. Freeze the
// rail and sample every impact frame, including the ones after the peak.
for (const aspect of [.5, 1.8]) {
  const cam = new PerspectiveCamera(55, aspect, .03, 120);
  cam.position.set(-1, 2, -2);
  cam.lookAt(.5, 2.7, .2);
  cam.updateMatrixWorld();
  const pose = cam.matrixWorld.clone(), lens = cam.projectionMatrix.clone();
  const slam = Object.assign(Object.create(Smash.prototype), {
    g: { onCourt: true, fx: { panels: [] } }, on: true, lap: null, T: .24,
  });
  for (let i = 0; i <= 24; i++) {
    slam.t = i * slam.T / 24;
    slam.frame(cam);
    cam.updateMatrixWorld();
    assert(cam.matrixWorld.equals(pose) && cam.projectionMatrix.equals(lens), 'strike jerked the rail');
  }
}
