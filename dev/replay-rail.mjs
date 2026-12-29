// A crosscourt winner used to move the replay eye by a metre in one
// frame. Test both sides, dominant hands and actual viewing rates.
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from '../js/vendor/three.module.min.js';
import {projectLens} from '../js/lens.js';
import {Replay} from '../js/replay.js';
import {BALL_R} from '../js/config.js';

let frames=0,peak=0,margin=1;
let reduced=false;
globalThis.matchMedia=()=>({matches:reduced});
for(const [tc,quiet] of [[.41,false],[.12,false],[.20,true],[.41,true]]){
reduced=quiet;
for(const aspect of [.375,.45,1,16/9])for(const fps of [20,30,60,120]){
  for(const s of [1,-1])for(const lefty of [false,true]){
    for(const lane of [-1.08,-.66,0,.43,.93])for(const front of [true,false]){
      const cam=new PerspectiveCamera(55,aspect);
      const star={s,d:{lefty}}, rep=new Replay(new Map()),ball={};
      rep.keys=[star];
      const x0=-Math.sign(lane||1)*2, z0=front?1.45:3.85;
      const length=front?(Math.abs(lane)>.9?6.86:9.2):10.5;
      const duration=length/25;
      for(let i=0;i<=Math.ceil((tc+duration)*60);i++){
        const t=Math.min(i/60,tc+duration),a=t-tc,u=Math.max(0,a)/duration;
        const x=s*(x0+(lefty?-.2:.2)+(a<=0?-4.5*a*Math.sign(lane||1):length*Math.sin(lane)*u));
        const y=a<=0?3-3.25*a-4.9*a*a:3-.4*u-2.49*u*u;
        const z=s*(z0-.37+(a<=0?-a:-length*Math.cos(lane)*u));
        const body=new Vector3(s*(x0+a*.33),1.61+.68*Math.max(0,1-(a/.40)**2),s*(z0-a));
        rep.f.push({t,x,y,z,p:[body]});
      }
      assert(rep.start(star,tc,'hit',x0>0?-1:1));
      let last;
      while(rep.update(1/fps,cam,ball)){
        const [a,b,u]=rep.sample(rep.t);
        const head=a.p[0].clone().lerp(b.p[0],u);
        head.y+=.28;
        const {position,quaternion,fov}=cam;
        assert(position.distanceTo(head)>.5,'eye crossed the attacker');
        const face=projectLens(head.project(cam),cam);
        if(rep.t<=tc+.025)assert(Math.max(Math.abs(face.x),Math.abs(face.y))<.89,'lost face at contact');
        const spot=projectLens(new Vector3().copy(ball).project(cam),cam);
        const rad=BALL_R/(Math.tan(fov*Math.PI/360)*position.distanceTo(ball)*(1-cam.userData.bend));
        margin=Math.min(margin,1-Math.abs(spot.x)-rad/aspect,1-Math.abs(spot.y)-rad);
        if(reduced)assert.equal(cam.userData.bend,0);
        if(last){
          if(reduced) {
            assert.equal(last.p.distanceTo(position),0);
            assert(last.q.angleTo(quaternion)<1e-6);
            assert.equal(last.f,fov);
          }
          peak=Math.max(peak,last.q.angleTo(quaternion)*fps);
          assert(last.p.distanceTo(position)*fps<24,'replay dolly jump');
          assert(Math.abs(last.f-fov)*fps<52,'replay zoom jump');
        }
        last={p:position.clone(),q:quaternion.clone(),f:fov};
        frames++;
      }
      assert(rep.hit);
    }
  }
}
}
console.log('Replay samples',frames,'nearest ball margin',margin,'peak radians/s',peak);
assert(peak<2.55);
assert(margin>0);
