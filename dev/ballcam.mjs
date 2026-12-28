// node dev/ballcam.mjs — replay camera only, no renderer or live match needed.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3, Vector4 } from '../js/vendor/three.module.min.js';
import { BALL_R, NET } from '../js/config.js';
import { Replay } from '../js/replay.js';

const v = (...a) => new Vector3(...a);
const tc = 1;
const star = { team:0, s:1, d:{} };
// Only the torso moves. Record it, then leave the live player celebrating
// far from the camera. Visibility in replay must use the recorded position.
function recording(from, to, seconds) {
  const torso = v(), player = {
    wp:{3:torso}, B:[], support:v(), tug:v(), hemFit:new Vector4(), seat:new Vector4(), cloth:v(), fit:v(), face:{},
    fu:Object.fromEntries(['uFx','uEP','uLook','uSh','uSweat','uMO','uXe'].map(k=>[k,{value:v()}])),
    u:{uBreath:{value:0},uFg:{value:[]},uSw:{value:[]},uBangs:{value:new Vector4()},uDraft:{value:new Vector4()},uDrift:{value:0},uHairLift:{value:0}}
  };
  const replay = new Replay(new Map([[star,player]]));
  for (let i=-16; i<=16; i++) {
    const u = i/16, q = from.clone().lerp(to,Math.max(0,u));
    if (u<0) q.y -= u;
    else q.y += .88*u*(1-u);
    const t = tc+seconds*u;
    torso.set(t,2.2,1);
    replay.record(t,q);
  }
  torso.set(-4,1,8);
  return replay;
}
const quick = () => recording(v(-1,2.87,.61),v(1.42,.24,-5.9),.28);
const replay = quick();
assert.equal(replay.ballCam,false);
globalThis.location = { search:'?ballcam=0' };
assert.equal(replay.ballCam,false);
globalThis.location.search = '?dev=1&ballcam=1';
globalThis.matchMedia = query => ({matches:query==='(prefers-reduced-motion: reduce)'});
assert.equal(replay.ballCam,false);
delete globalThis.matchMedia;
assert.equal(replay.ballCam,true);
Replay.choice=false;
assert.equal(replay.ballCam,false);
Replay.choice=true;
globalThis.matchMedia=()=>({matches:true});
assert.equal(replay.ballCam,false);
delete globalThis.matchMedia;
delete Replay.choice;

// Pick more room on a contested landing without adding any camera turns.
const close=quick();
close.keys.push({team:1});
for(const f of close.f)f.p.push(v(1.48,.85,-6.12));
assert(close.start(star,tc,'chase',1));
assert.equal(close.chase.space,1);
const open=quick();
assert(open.start(star,tc,'chase',1));
assert.equal(open.chase.space,0);
const a=new PerspectiveCamera(), b=new PerspectiveCamera();
close.t=close.end;
open.t=open.end;
close.rt=open.rt=2;
close.chaseView(a);
open.chaseView(b);
assert(a.position.distanceTo(b.position)>.5);
assert(a.quaternion.angleTo(b.quaternion)<1e-6);

for (const aspect of [.45,.56,1,16/9,2.16]) {
  for (const sample of [quick, () => recording(v(3.9,3.18,2.8),v(-3.6,.15,-8),.58)]) {
    let reference;
    for (const fps of [20,30,60,120]) {
      const rep = sample(), cam = new PerspectiveCamera(44,aspect,.08,90);
      const ball = {spin:v(4,-22,19)}, dt = 1/fps;
      assert(rep.start(star,tc,'chase',1));
      assert(rep.chase);
      let hit = 0, frame = 0, first, prev;
      while (rep.update(dt,cam,ball)) {
        assert(++frame < 3*fps);
        if (rep.justHit) hit++;
        const player = rep.ch[0];
        assert(Math.abs(rep.chase.centres.get(player).x-rep.t)<1e-6);
        assert.equal(player.wp[3].x,-4);
        first ??= cam.clone();
        assert(cam.quaternion.angleTo(first.quaternion)<1e-6);
        assert(Math.abs(v(1,0,0).applyQuaternion(cam.quaternion).y)<1e-6);
        assert.equal(cam.fov,first.fov);
        assert.equal(cam.userData.bend,0);
        if (prev) assert(cam.position.distanceTo(prev)<14*dt);
        prev = cam.position.clone();
        if (Math.abs(cam.position.z)<.2) assert(cam.position.y>NET);
        if (frame===fps) {
          reference ??= prev;
          assert(prev.distanceTo(reference)<1e-6,'frame rate changed the camera path');
        }
        const top = v(0,BALL_R,0).applyQuaternion(cam.quaternion).add(ball).project(cam);
        assert(top.z<1 && top.y>-1 && Math.abs(top.x)<1,'lost the ball');
      }
      assert.equal(hit,1);
      assert(!rep.on && prev.z<0);
      rep.clear();
      assert(!rep.chase);
    }
  }
}
// A late collision correction on a failed dig cannot deflect the camera.
// Keep the actual flight centre alongside the displayed point.
const clipped = quick(), dig = clipped.f.at(-2);
dig.contact = true;
dig.y += .72;
assert(clipped.start(star,tc,'chase',1));
assert(clipped.chase);
assert.equal(clipped.flightPoint(dig).y,dig.path.y);
assert.notEqual(dig.y,dig.path.y);

// Regular hits, blocks and badly deflected trajectories keep their regular angles.
for (const kind of ['hit','stuff','chase']) {
  const rep = quick();
  if (kind==='chase') rep.f.at(-5).x += 1.5;
  assert(rep.start(star,tc,kind,1));
  assert(!rep.chase);
  const camera=new PerspectiveCamera();
  let seen=0;
  while(rep.update(1/60,camera,{})){
    assert(Math.abs(camera.matrixWorld.elements[1])<1e-6,'replay rolls during '+kind);
    assert(++seen<600,'replay did not exit');
  }
  assert(seen>12);
}
delete globalThis.location;
console.log('Ball camera opt-in, reduced motion, level horizon, framing and replay fallback OK');
