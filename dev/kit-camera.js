// A reversible camera path for the net drills. Solve against the recorded
// pose (the live Character is already at the end of the rally).
import * as THREE from '../js/vendor/three.module.min.js';
import { BALL_R } from '../js/config.js';

const {lerp,smoothstep}=THREE.MathUtils;
const V=(...args)=>new THREE.Vector3(...args);
// Initial azimuth and elevation in radians, shared with the mobile tests.
export const wallAngles={
  stuff:[.72,.17],low:[-.47,.06],touch:[-.17,.155],side:[.49,.16],miss:[-2.64,.20]
};
export function wallPose(c) {
  return [8,9,15,16,21,22,23,25,26,27].map(i=>c.wp[i].clone());
}

// All points impose linear bounds in the camera basis. The near player's
// shoes, the wrist above the net and the ball can each be at different
// depths. Reserve the space occupied by the scoreboard and legend too.
export function frameWall(tape,cam,[a,b,u],yaw,pitch,full,zoom,top,bottom){
  const settings=[cam.fov,cam.aspect,yaw,pitch,full,zoom,top,bottom];
  let track=tape.wallTrack;
  if(!track || settings.some((v,i)=>v!==track.settings[i])){
    const cp=Math.cos(pitch);
    const out=V(Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp);
    const right=V(out.z,0,-out.x).normalize(),up=V().crossVectors(out,right);
    const tan=Math.tan(cam.fov*Math.PI/360);
    const side=tan*cam.aspect*.94,hi=tan*(1-2*top),lo=tan*(2*bottom-1);
    const miss=tape.mode==='miss';
    const {strike,release}=tape.phases;
    const poses=tape.f.map(f=>{
      let left=Infinity,rightmost=-Infinity,high=-Infinity,low=Infinity;
      function bound(p,r){
        const x=right.dot(p),y=up.dot(p),z=out.dot(p);
        left=Math.min(left,x-r-z*side);
        rightmost=Math.max(rightmost,x+r+z*side);
        high=Math.max(high,y+r+z*hi);
        low=Math.min(low,y-r+z*lo);
      }
      const t=f.t,dt=t-tape.tc;
      // Pan downcourt when the spike passes both blockers.
      // When the defender dives, keep the rescue in view on both zooms.
      const follow=miss?smoothstep(t,tape.tc,release-.02):0;
      const near=V().lerpVectors(f.p[0],f.p[1],.42);
      if(miss)near.lerp(f.p[2],.61);
      near.y+=.08;
      const mark=smoothstep(dt,-.50,-.10)*(1-smoothstep(dt,.10,.53));
      near.lerp(tape.centre,.76*mark);
      if(miss)near.lerp(f.p[3],follow);
      // Start on the approach, then frame the near hands from the
      // strike until release. Avoid a close-up of an empty net while
      // the blockers are still running towards one another.
      const close=full?0:smoothstep(t,strike-.38,strike+.11);
      if(close<1){
        for(let i=0;i<3;i++){
          const fit=(p,q,r)=>{
            const spot=miss?V().lerpVectors(p,q,follow):p;
            bound(close?V().lerpVectors(spot,near,close):spot,r);
          };
          fit(f.head[i],f.head[3],.255);
          fit(f.pelvis[i],f.pelvis[3],.215);
          f.limbs[i].forEach((p,j)=>fit(p,f.limbs[3]?.[j],j===1||j===3?.21:.13));
        }
      }
      if(!full)bound(near,miss?lerp(.91,.74,follow):.80);
      // Let the ball leave the frame after the deflection. Chasing it
      // all the way across court would lose the blockers' landing.
      const weight=smoothstep(t,strike-.35,strike-.10)*(1-smoothstep(t,release+.15,release+.39));
      if(weight)bound(V().lerpVectors(near,f,weight),BALL_R+.07);
      const range=Math.max((rightmost-left)/(2*side),(high-low)/(hi-lo));
      return {x:(left+rightmost)/2,y:(low+high-(hi+lo)*range)/2,z:range,depth:out.dot(near),
        left,rightmost,high,low};
    });
    // Look ahead symmetrically, including when scrubbing backwards.
    const frames=new Map();
    const mid=(hi+lo)/2,height=(hi-lo)/2;
    const smooth=poses.map((pose,i)=>{
      let x=0,y=0,z=0,depth=0,sum=0;
      for(let j=Math.max(0,i-6);j<=Math.min(i+6,poses.length-1);j++){
        const k=7-Math.abs(i-j),p=poses[j];
        x+=k*p.x;y+=k*(p.y+mid*p.z);z+=k*p.z;depth+=k*p.depth;sum+=k;
      }
      x/=sum;y/=sum;
      // Filtering a fast landing can lift the camera too early. Keep
      // the smoothed centre and increase depth to cover the raw pose.
      z=Math.max(z/sum,(pose.rightmost-x)/side,(x-pose.left)/side,
        (pose.high-y)/height,(y-pose.low)/height);
      return {x,y,z,depth:depth/sum};
    });
    smooth.forEach(({x,y,z,depth},i)=>{
      // Ease into the extra distance over the neighbouring frames.
      for(let j=Math.max(0,i-9);j<=Math.min(i+9,smooth.length-1);j++)
        z=Math.max(z,smooth[j].z-.021*(j-i)**2);
      z+=(z-depth)*(1/zoom-1);
      frames.set(tape.f[i],V().addScaledVector(right,x)
        .addScaledVector(up,y-mid*z).addScaledVector(out,z));
    });
    track=tape.wallTrack={settings,frames,out};
  }
  cam.position.lerpVectors(track.frames.get(a),track.frames.get(b),u);
  cam.lookAt(cam.position.clone().sub(track.out));
}
