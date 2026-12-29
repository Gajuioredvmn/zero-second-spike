// Spike approach, in court metres and match time. Keep the arrival chosen by
// the setter. Shape the run between those marks only on the drawn skeleton.
import {Vector3,Quaternion} from './vendor/three.module.min.js';

const up=new Vector3(0,1,0), across=new Vector3(1,0,0);
const clamp=x=>Math.min(1,Math.max(0,x));
function smooth(a,b,x) {
  const f=clamp((x-a)/(b-a));
  return f*f*(3-2*f);
}
function startRun(r,t) {
  const {p,c,s}=r, g=p.goal, a=p.act;
  const duration=a.tj-t;
  if(duration<.25 || !g?.arr || Math.abs(g.arr-a.tj)>.15 || p.down>t) return;
  const origin=c.wp[0].clone().setY(0);
  const dir=new Vector3(g.x-origin.x,0,g.z-origin.z);
  const d=dir.length();
  if(d<.50 || d>duration*8+.35) return;
  dir.divideScalar(d);
  const net=new Vector3(0,0,-p.s);
  // Turning the torso toward the setter need not turn both knees inward.
  const facing=dir.clone().lerp(net,a.how==='slide' ? .48 : .25).normalize();
  const side=new Vector3(facing.z,0,-facing.x);
  const approachSpeed=d/duration;
  // Do not put a fast runner back into a walking cadence. On a short
  // high set make a decisive first step, then save room for the drive.
  const carried=clamp((p.vx*dir.x+p.vz*dir.z)/approachSpeed);
  const gain=.549-.19*smooth(2.9,5.2,approachSpeed)-.094*carried;
  const travel=u=>u*(1-gain*(1-smooth(.534,.944,u)));
  const stride=clamp((d/s-.45)/1.7), slide=a.how==='slide';
  // The hitting-side leg takes the long penultimate step. The other
  // foot whips round for the short closing step. Mirror for a lefty.
  const legs=r.feet.map(f=>{
    const long=(f.i===0)===r.left;
    const foot=(at,lateral)=>origin.clone().addScaledVector(dir,d*at)
      .addScaledVector(side,s*lateral*f.side);
    const start=c.wp[f.ft].clone().setY(0);
    const end=foot(1,.163).addScaledVector(dir,s*(long?-.108:.107));
    const lead=long?foot(travel(.275),.116):foot(travel(.563),.116);
    let steps=long?
      [[.012,.219,lead,.104],[.363,.819,end,.243]]:
      [[.165,.463,lead,.156],[.581,.897,end,.204]];
    if(duration<.57 || d<1.20*s) {
      steps=long?[[.246,.789,end,.175]]:[[.014,.329,lead,.108],[.53,.892,end,.166]];
    }
    return {f,long,start,steps};
  });
  return {opt:a.opt,scale:s,dir,origin,d,facing,side,stride,legs,slide,travel,
    u:0,time:t,dt:duration,weight:0,shift:new Vector3()};
}

// Swing from a fixed print. Heel leaves first, the toe clears the floor,
// the shin reaches ahead just before the long step, then the sole settles.
function footAt(r,path,leg) {
  const {u,dir,stride,slide}=path;
  const {f,long,steps}=leg, s=r.s;
  let pos=leg.start, lift=0, pitch=0;
  for(const [a,b,to,height] of steps) {
    if(u<=a)break;
    if(u>=b){pos=to;continue;}
    const v=(u-a)/(b-a), h=Math.sin(Math.PI*v);
    const sweep=smooth(b>.65 ? .195 : .06,1,v);
    pos=pos.clone().lerp(to,sweep).addScaledVector(dir,-.075*s*h*(1-v));
    lift=h*h*height*s*(.53+.47*stride);
    pitch=h*(.5+.44*Math.cos(v*Math.PI));
    if(long && b>.7)pitch-=.18*smooth(.6,.84,v)*(1-smooth(.84,1,v));
    break;
  }
  const push=smooth(long ? .926 : .944,1,u);
  if(slide && long) {
    const v=smooth(.795,1,u);
    pos=pos.clone().addScaledVector(dir,.35*s*v);
    lift+=.26*s*v;
    pitch+=.58*v;
  }else {
    lift+=.070*s*push;
    pitch+=.61*push;
  }
  const yaw=Math.atan2(path.facing.x,path.facing.z)+f.side*(.05+.16*smooth(.61,.92,u));
  const q=new Quaternion().setFromAxisAngle(up,yaw)
    .multiply(new Quaternion().setFromAxisAngle(across,pitch));
  const toe=r.c.off[f.toe].clone().multiplyScalar(s).applyQuaternion(q);
  const goal=pos.clone().setY(Math.max(r.ank+lift,r.toeH-toe.y));
  if(push>0 && (!slide || !long)) {
    const flat=r.c.off[f.toe].clone().multiplyScalar(s).applyAxisAngle(up,yaw);
    goal.add(flat.sub(toe).setY(0));
  }
  return {f,goal,q,pole:path.facing.clone().addScaledVector(path.side,.16*f.side)};
}

function stride(r,run,u) {
  const {s,c}=r, {d,origin,dir}=run;
  const steps=run.legs.map(leg=>footAt(r,run,leg));
  // Build momentum before the long step. The blocking foot checks forward
  // speed, loading the hips before driving both arms and knees up together.
  const travel=run.travel(u);
  const shift=run.shift.copy(origin).addScaledVector(dir,travel*d).sub(c.wp[0]).setY(0);
  shift.clampLength(0,.97*s);
  const load=smooth(.56,.813,u)*(1-smooth(.87,1,u));
  const bob=.025*Math.sin(8*Math.PI*(u-.089))*(1-smooth(.54,.75,u));
  const rise=smooth(.912,1,u);
  const base=r.leg+r.ank+s*(-.013+bob-.154*load+.084*rise);
  let y=base;
  for(const {f,goal} of steps) {
    const hip=c.wp[f.th],dx=hip.x+shift.x-goal.x,dz=hip.z+shift.z-goal.z;
    const reach=Math.sqrt(Math.max(0,(r.leg*.994)**2-dx*dx-dz*dz));
    const need=goal.y+reach+c.wp[0].y-hip.y;
    // Start to fold before landing, rather than dropping to the height
    // of a new support on a single frame. A lifted heel does not bear weight.
    const loadFoot=1-smooth(.002,.157,(goal.y-r.ank)/s);
    y=Math.min(y,base-Math.min(.078*s,Math.max(0,base-need))*loadFoot);
  }
  shift.y=Math.max(.746*s,y)-c.wp[0].y;
  run.steps=steps;
}

// Drive the elbows in opposition to the first steps. Both hands sweep
// back on the penultimate stride, then accelerate through the plant. The
// authored jump takes over before release, including tips and quick attacks.
function arms(r,run,w) {
  const {c}=r,{u,facing}=run;
  const wind=smooth(.394,.745,u);
  const rise=smooth(.772,.985,u);
  const strength=w*smooth(.01,.18,u)*(1-smooth(.882,.993,u))*(run.slide ? .6 : .79+.21*smooth(.45,.72,run.dt));
  if(strength<=0)return;
  // A cross-court approach can be close to perpendicular to the chest.
  // Give each elbow its own lane outside the rib cage even while turning.
  const lateral=c.wp[7].clone().sub(c.wp[14]).setY(0).normalize();
  const forward=new Vector3(-lateral.z,0,lateral.x).lerp(facing,.28).normalize();
  for(const index of [7,14]) {
    const sd=index===7 ? 1 : -1, long=(sd>0)===r.left;
    const pump=(long?-1:1)*Math.sin(Math.PI*(u-.026)/.217);
    const swing=.08+.71*pump;
    const upper=swing*(1-wind)-1.29*wind+2.61*rise;
    const lower=upper+1.31-1.07*wind+.19*rise;
    for(let j=index;j<index+2;j++) {
      const a=j===index?upper:lower;
      const v=forward.clone().multiplyScalar(Math.sin(a)).setY(-Math.cos(a))
        .addScaledVector(lateral,sd*(j===index ? .23+.21*wind : .015)).normalize();
      const dir=c.wp[j+1].clone().sub(c.wp[j]).normalize();
      const q=new Quaternion().slerp(new Quaternion().setFromUnitVectors(dir,v),strength);
      c.wq[j].premultiply(q);
      // Keep the palm, fingers and elbow connected as a chain.
      for(let k=j+1;k<=index+5;k++) {
        c.wp[k].sub(c.wp[j]).applyQuaternion(q).add(c.wp[j]);
        c.wq[k].premultiply(q);
      }
    }
  }
}

// Prepare the motion before arm inertia and collision constraints. Apply
// the line of travel and foot IK at draw time, after the contact solver.
export function approachPose(r,t,dt) {
  const p=r.p, a=p.act;
  if(dt>.23 || !p.on || a.k==='recv' || a.k==='set' || a.k==='serve' || a.k==='blk'){
    r.attackRun=null;
    return;
  }
  const moving=a.k==='hit' && a.run && !a.none && !a.whiff && !a.done &&
    !p.air && t>=a.start-.02 && t<a.tj && !a.jumped;
  let run=r.attackRun;
  if(moving && (!run || run.opt!==a.opt || run.out!=null)) run=r.attackRun=startRun(r,t);
  if(!run)return;
  if(moving) {
    // A quick may start before the setter touches the ball. Adapt the
    // remaining fraction to her actual set without restarting either foot.
    run.u+=clamp((t-run.time)/Math.max(1e-5,a.tj-run.time))*(1-run.u);
    run.time=t;
    run.weight=smooth(0,Math.min(.207,.151/run.dt),run.u);
    stride(r,run,run.u);
  }else if(run.out==null) {
    run.out=run.time;
    if(a.k==='ready' && a.cover && !p.air){
      // The other wing got the set. Land the free foot and bring the
      // planted one through into cover instead of sliding both soles
      // back to the ready pose as the approach blends away.
      run.cover=.238+.117*smooth(.08,.70,run.shift.length());
      const [left,right]=run.steps;
      const loose=left.goal.y>right.goal.y ? left : right;
      loose.first=true;
    }
    // An early tap moves tj to *now*. Advance one frame along the
    // existing path and carry the remaining stride into the jump.
    if(p.air && a.k==='hit' && run.u>.91 && run.u<1) {
      run.u=Math.min(1,run.u+Math.max(0,t-run.time)/run.dt);
      stride(r,run,run.u);
    }
  }
  const w=run.weight*(1-smooth(0,p.air ? .126 : run.cover||.18,t-run.time));
  if(w<=0 || (p.air && t>=a.tc-.10)) {
    if(!moving || p.air)r.attackRun=null;
    return;
  }
  arms(r,run,w);
  run.release=run.cover ? clamp((t-run.out)/run.cover) : 0;
  return {run,w};
}

export function attackSteps(r,{run,w}) {
  const release=run.release;
  const {c,p}=r;
  r.saveReach();
  for(let i=0;i<40;i++)c.wp[i].addScaledVector(run.shift,w);
  for(const {f,goal,q,pole,first} of run.steps) {
    const ankle=goal.clone();
    if(p.air)ankle.y+=p.y;
    const axis=c.wp[f.sh].clone().sub(c.wp[f.th]).normalize().lerp(pole,w);
    let weight=w;
    if(release && !p.air){
      const phase=first ? clamp(release/.69) : clamp((release-.094)/.82);
      const u=smooth(.07,.975,phase);
      weight=run.weight*(1-u);
      const swing=Math.sin(Math.PI*phase);
      // The animated ankle already inherits hip travel. Let the
      // trailing toe clear the floor as it passes the support leg.
      ankle.lerp(c.wp[f.ft],1-weight);
      ankle.y+=swing*swing*r.s*(first?.087:.18);
      r.bend(f.th,f.sh,f.ft,ankle,null,1,{dir:axis});
    }else r.bend(f.th,f.sh,f.ft,ankle,null,w,{dir:axis});
    c.wq[f.ft].slerp(q,weight);
    r.one(f.toe);
  }
}
