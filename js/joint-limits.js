// Adult athlete rig, in metres. The clinical reference arcs, conventions and
// deliberate animation allowances are recorded in dev/joint-limits.md.
// Use measured relative directions: Euler angles of a world bone change
// with the direction of play and make the opposite team bend backwards.
import {Quaternion,Vector3,Euler} from './vendor/three.module.min.js';
const D=Math.PI/180;
const range=(lo,hi)=>Object.freeze([lo*D,hi*D]);
export const ROM=Object.freeze({
  neck:range(-62,45), neckTurn:range(-80,80), neckSide:range(-45,45),
  spine:range(-32,87), spineTurn:range(-52,52), spineSide:range(-32,32),
  // Shoulder measured from arm down, including the scapula.
  shoulder:range(-60,180), shoulderSide:range(-60,180), shoulderTurn:range(-90,90),
  elbow:range(0,150), forearm:range(-80,90),
  wrist:range(-70,76), deviation:range(-45,20), wristCone:range(0,76),
  knuckle:range(-24,93), spread:range(-24,24), middle:range(-7,116), tip:range(-8,80),
  thumb:range(-15,70), thumbTip:range(-24,83),
  hip:range(-30,135), hipSide:range(-25,48), hipTurn:range(-40,60),
  knee:range(0,143), ankle:range(-55,20), loaded:range(-55,45), roll:range(-35,16),
  toe:range(-65,35)
});
// Only open these arcs during a drawing that carries weight or momentum.
// Keep the smaller joints and the elbow/knee extension stops invariant.
export const ACTION_ARC=Object.freeze({
  neck:range(-68,49), neckTurn:range(-84,84), neckSide:range(-49,49),
  spine:range(-47,89), spineTurn:range(-71,71), spineSide:range(-44,44),
  shoulder:range(-71,180), shoulderSide:range(-67,180),
  hip:range(-42,143), hipSide:range(-31,60)
});
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
export function actionArc(c,t,act,sw,ik,air,load=0,brace=0,dt=0){
  // Use the same simulation clock as the drawing, including freezes.
  // Releasing charge must not shrink the pose on the contact frame.
  const d=sw?.d ?? t-act.tc;
  const swing=act.k==='hit'||act.k==='serve';
  const save=ik?.k==='dive'||ik?.k==='slide'||act.k==='recv';
  const jump=act.k==='blk'||act.k==='set';
  let w=0;
  if(Number.isFinite(d)){
    if(swing && !sw?.tip && !act.tip){
      const power=Math.max(load,sw?.charge||0,act.charge||0);
      w=(.52+.48*smooth(power))*smooth((d+.49)/.25)*smooth((.47-d)/.275);
    }else if(save){
      w=(act.style==='plat'?.42:.9)*smooth((d+.375)/.21)*smooth((.61-d)/.35);
    }else if(jump) {
      w=(act.k==='blk'?.80:.40)*smooth((d+.29)/.21)*smooth((.33-d)/.22);
    }
  }
  // Hold the braced hip envelope until the forearm platform opens, even
  // when the next assignment has already changed to an approach.
  if(ik?.k==='plat' && ik.j!=null)w=Math.max(w,.79*smooth(ik.j));
  if(air)w=Math.max(w,(jump?.61:.54)*smooth((t-air.t0)/.138));
  if((swing||act.k==='serveIdle')&&!act.tip)w=Math.max(w,.68*smooth(load));
  if(brace)w=Math.max(w,.95*smooth(brace));
  w=Number.isFinite(w)?smooth(w):0;
  // The gameplay state can already be "ready" while the drawn figure
  // is still following through. Give the ribs time to come back.
  if(c.arcWeight>w)w=Math.max(w,c.arcWeight-6.4*Math.max(0,dt));
  if(c.arcWeight===w)return;
  c.arcWeight=w;
  if(!w){c.arcs=ROM;return;}
  if(!c.sportsArc){
    c.sportsArc={...ROM};
    for(const k in ACTION_ARC)c.sportsArc[k]=[0,0];
  }
  for(const k in ACTION_ARC){
    const a=ROM[k],b=ACTION_ARC[k],r=c.sportsArc[k];
    r[0]=a[0]+w*(b[0]-a[0]);
    r[1]=a[1]+w*(b[1]-a[1]);
  }
  c.arcs=c.sportsArc;
}
const cap=(x,l)=>x<l[0]?l[0]:x>l[1]?l[1]:x;
const ec=Math.cos(ROM.elbow[1]), kc=Math.cos(ROM.knee[1]);
export function minReach(j,l1,l2){
  // Shortest triangle with both original bone lengths. Also used in the
  // candidate foot and inter-hand collision solvers before committing IK.
  return Math.sqrt(l1*l1+l2*l2+2*l1*l2*(j<20?ec:kc));
}
const V=()=>new Vector3(),Q=()=>new Quaternion();
const a=V(),b=V(),local=V(),target=V(),axis=V(),fix=Q(),inv=Q(),rel=Q(),goal=Q(),step=Q();
const euler=new Euler(0,0,0,'YXZ');
const X=V().set(1,0,0);
const eps=1e-6;

function arc(q,f,t,s){
  euler.setFromQuaternion(q,'YXZ');
  const x=cap(euler.x,f),y=cap(euler.y,t),z=cap(euler.z,s);
  if(Math.abs(x-euler.x)+Math.abs(y-euler.y)+Math.abs(z-euler.z)<eps)return false;
  goal.setFromEuler(euler.set(x,y,z,'YXZ'));
  return true;
}
// Distribute the correction around the three spinal pivots. Preserve the
// stance and use the corrected shoulder positions for the upcoming reach.
export function trunk(c){
  const q=c.q,R=c.arcs||ROM;
  rel.copy(q[1]).multiply(q[2]).multiply(q[3]);
  if(!arc(rel,R.spine,R.spineTurn,R.spineSide))return;
  fix.copy(goal).multiply(rel.invert());
  // Insert the same third-turn into the parent frames. The product of
  // the three corrections in pelvis space is exactly the required turn.
  step.identity().slerp(fix,1/3);
  inv.identity();
  for(let j=1;j<=3;j++){
    rel.copy(inv).multiply(q[j]);
    q[j].premultiply(goal.copy(inv).invert().multiply(step).multiply(inv));
    inv.copy(rel);
  }
}
// Rotate a complete branch about a physical joint. This keeps roll,
// local finger curvatures, segment lengths and fingertip probes together.
function rotate(c,j,end,q) {
  const p=c.wp[j];
  c.wq[j].premultiply(q);
  for(let i=j+1;i<=end;i++){
    c.wp[i].sub(p).applyQuaternion(q).add(p);
    c.wq[i].premultiply(q);
  }
}
function hinge(c,j) {
  const p=c.wp;
  a.subVectors(p[j+1],p[j]).normalize();
  b.subVectors(p[j+2],p[j+1]).normalize();
  const co=a.dot(b), limit=j<20?ec:kc;
  if(co>=limit-eps)return false;
  axis.crossVectors(b,a);
  if(axis.lengthSq()<1e-10){
    axis.set(0,j<20?1:0,j<20?0:1).cross(a);
    if(axis.lengthSq()<1e-10)axis.crossVectors(X,a);
  }
  fix.setFromAxisAngle(axis.normalize(),Math.acos(Math.max(-1,co))-(j<20?ROM.elbow[1]:ROM.knee[1]));
  rotate(c,j+1,j+(j<20?5:3),fix);
  return true;
}
// The arm in hand coordinates separates palm flexion from thumb-side
// deviation even when the whole arm rolls over for a dig.
export function fitWrist(c,j,trial){
  const h=j+2, sd=j===7?1:-1;
  // Repeated inverse products in the grip solver amplify sub-ulp errors
  // in a clip. Inversion is a conjugate and requires a unit quaternion.
  if(!trial)c.wq[h].normalize();
  inv.copy(c.wq[h]);
  if(trial) inv.premultiply(trial).normalize();
  local.subVectors(c.wp[h],c.wp[h-1]).normalize().applyQuaternion(inv.invert());
  const f=sd*local.x;
  if(f>.940 && local.z>=-.341)return false;
  const bend=Math.atan2(local.y,f), dev=-Math.asin(Math.max(-1,Math.min(1,local.z)));
  const d=cap(dev,ROM.deviation), co=Math.cos(d);
  // Eliminate the singularity at 90 degrees. Diagonal motion uses the
  // remaining flexion arc after the side bend has been applied.
  const limit=Math.acos(Math.cos(ROM.wristCone[1])/co);
  const x=Math.max(-limit,Math.min(limit,cap(bend,ROM.wrist)));
  if(Math.abs(d-dev)+Math.abs(x-bend)<eps)return false;
  if(trial)return true;
  target.set(sd*co*Math.cos(x),co*Math.sin(x),-Math.sin(d));
  fix.setFromUnitVectors(target,local);
  fix.premultiply(c.wq[h]).multiply(inv);
  rotate(c,h,h+3,fix);
  return true;
}
// A legal range of motion is far too large for a wrist carrying load.
// Constrain the palm in its own plane *after* positional IK. Keep the
// twist and rotate all the fingers about the wrist. Degrees are measured
// from a straight forearm. The second pass is idempotent for contact IK.
export function braceWrist(c,j,flex,side){
  const h=j+2, sd=j===7?1:-1;
  inv.copy(c.wq[h].normalize()).invert();
  local.subVectors(c.wp[h],c.wp[h-1]).normalize().applyQuaternion(inv);
  const f=sd*local.x;
  if(f>Math.cos(Math.min(side,flex)*D))return false;
  const bend=Math.atan2(local.y,f), dev=-Math.asin(Math.max(-1,Math.min(1,local.z)));
  const x=Math.max(-flex*D,Math.min(flex*D,bend));
  const d=Math.max(-side*D,Math.min(side*D,dev)),co=Math.cos(d);
  if(Math.abs(d-dev)+Math.abs(x-bend)<eps)return false;
  target.set(sd*co*Math.cos(x),co*Math.sin(x),-Math.sin(d));
  fix.setFromUnitVectors(target,local).premultiply(c.wq[h]).multiply(inv);
  rotate(c,h,h+3,fix);
  return true;
}
// Carry the hand with the moving forearm. Limit only the *relative*
// change across frames: a hard swing can still go through at full speed.
// Starting from an eased world quaternion instead can turn the palm over
// as the elbow passes through vertical in the follow-through.
export function carryPalm(c,j,rate){
  const h=j+2,prev=c.endPose?.[h],old=c.foreAxis?.[h];
  if(!prev||!old||!(c.dtc>=0&&c.dtc<.11))return false;
  axis.subVectors(c.wp[h],c.wp[h-1]).normalize();
  const hand=c.wq[h].normalize();
  goal.setFromUnitVectors(old,axis).multiply(prev).normalize();
  const arc=goal.angleTo(hand),limit=c.dtc*rate;
  if(arc<limit+eps)return false;
  goal.slerp(hand,limit/arc);
  fix.copy(goal).multiply(inv.copy(hand).invert());
  rotate(c,h,h+3,fix);
  return true;
}
// Humeral elevation with scapular rotation is free up to vertical.
// A backwards reach cannot curl past the back, nor cross behind the
// opposite shoulder. Use a cone so a raised blocking arm has no yaw pole.
function upper(c,j){
  const R=c.arcs||ROM;
  const sd=j===7?1:-1;
  a.subVectors(c.wp[j+1],c.wp[j]).normalize();
  local.copy(a).applyQuaternion(inv.copy(c.wq[3]).invert());
  const minimum=Math.sin(R.shoulder[0]), cross=Math.sin(R.shoulderSide[0]);
  if(local.z>=minimum && local.x*sd>=cross)return false;
  if(local.z<minimum){
    const ratio=Math.cos(R.shoulder[0])/(Math.hypot(local.x,local.y)||1);
    local.set(local.x*ratio,local.y*ratio,minimum);
  }else{
    const ratio=Math.cos(R.shoulderSide[0])/(Math.hypot(local.z,local.y)||1);
    local.set(sd*cross,local.y*ratio,local.z*ratio);
  }
  rotate(c,j,j+5,fix.setFromUnitVectors(a,local.normalize().applyQuaternion(c.wq[3])));
  return true;
}
// A folded knee comes around the shirt as she pushes up after a
// dive. Rotate both leg segments about the hip-to-ankle line so a
// planted shoe and the contact arm remain exactly where they were.
const thighAxis=V(),thighSide=V(),lift=V();
function outsideKnee(c,j){
  const p=c.wp,q=c.wq;
  const flex=lift.subVectors(p[j+1],p[j]).normalize().applyQuaternion(inv.copy(q[0]).invert());
  const high=smooth((Math.atan2(flex.z,-flex.y)-1.40)/.60);
  if(!high)return;
  const forward=a.set(0,1,0).applyQuaternion(q[3]);
  const closed=high*smooth((lift.subVectors(p[j+1],p[0]).dot(forward)/c.scale-.025)/.131);
  if(!closed)return;
  const own=thighSide.set(j===20?1:-1,0,0).applyQuaternion(q[3]);
  const width=own.dot(lift.subVectors(p[j+1],p[3]))/c.scale;
  // In a forearm pass the knee is in front of the hip, already
  // partly clear. Open only enough to ease the fold beside the shirt.
  const bound=c.recoverLeg==='platform'?.247:.277;
  const reach=closed*(bound+.10*(c.fit.x-.071)-width);
  if(reach<=0)return;
  const axis=thighAxis.subVectors(p[j+2],p[j]).normalize();
  lift.subVectors(p[j+1],p[j]);
  const pivot=lift.dot(axis);
  lift.addScaledVector(axis,-pivot);
  const tangent=target.crossVectors(axis,lift);
  const dir=tangent.dot(own);
  const rest=lift.dot(own);
  const arc=Math.atan2(dir,rest);
  const peak=Math.hypot(dir,rest);
  if(peak<.001)return;
  const best=Math.acos(Math.min(1,(rest+reach*c.scale)/peak));
  const angle=Math.sign(arc)*Math.min(.82,Math.max(0,Math.abs(arc)-best));
  if(!angle)return;
  const rise=lift.y*(Math.cos(angle)-1)+tangent.y*Math.sin(angle);
  if(p[j+1].y+rise<.064*c.scale)return;
  turn.setFromAxisAngle(axis,angle);
  p[j+1].sub(p[j]).applyQuaternion(turn).add(p[j]);
  q[j].premultiply(turn);
  q[j+1].premultiply(turn);
}
// At full flexion slide the planted knee sideways around the fixed
// hip–ankle axis. The hip limit is a plane perpendicular to the sagittal
// arc. Find the first point on the knee circle meeting that plane.
function plantedFlex(c,j,bound,sd,R){
  const p=c.wp,q=c.wq;
  const leg=thighAxis.subVectors(p[j+2],p[j]).normalize();
  const radius=lift.subVectors(p[j+1],p[j]);
  const height=leg.dot(radius);
  radius.addScaledVector(leg,-height);
  const tangent=thighSide.crossVectors(leg,radius);
  const plane=target.set(0,Math.sin(bound),Math.cos(bound)).applyQuaternion(q[0]);
  const u=radius.dot(plane),v=tangent.dot(plane),d=-height*leg.dot(plane);
  const amplitude=Math.hypot(u,v);
  if(Math.abs(d)>=amplitude)return false;
  const centre=Math.atan2(v,u),span=Math.acos(d/amplitude);
  const angle=t=>Math.atan2(Math.sin(t),Math.cos(t));
  let x=angle(centre-span),y=angle(centre+span);
  if(Math.abs(y)<Math.abs(x)){const z=x;x=y;y=z;}
  for(const diff of [x,y]){
    if(Math.abs(diff)>.56)continue;
    turn.setFromAxisAngle(leg,diff);
    b.subVectors(p[j+1],p[j]).applyQuaternion(turn);
    if(b.y+p[j].y<.076*c.scale)continue;
    b.normalize().applyQuaternion(inv.copy(q[0]).invert());
    const side=sd*b.x;
    if(side>Math.sin(R.hipSide[1]) || side<Math.sin(R.hipSide[0]) || b.y>0 && b.z<0)continue;
    p[j+1].sub(p[j]).applyQuaternion(turn).add(p[j]);
    q[j].premultiply(turn);q[j+1].premultiply(turn);
    return true;
  }
  return false;
}
// Intersect the hip's playing arc with the floor. Clipping lateral
// abduction in pelvis space can otherwise lower a planted knee again
// when the pelvis is nearly parallel to the floor. Move on the thigh
// sphere, carrying the shin and ankle, never changing segment length.
const vertical=V();
function floorArc(c,j,sd,f,s,R){
  const p=c.wp,L=p[j].distanceTo(p[j+1]);
  const required=(.0702*c.scale-p[j].y)/L;
  const n=vertical.set(0,1,0).applyQuaternion(inv);
  const x=sd*n.x;
  const depth=t=>-n.y*Math.cos(t)+n.z*Math.sin(t);
  if(x*Math.sin(s)+Math.cos(s)*depth(f)>=required)return false;
  let best=-2,bf=f,bs=s;
  const probe=(v,r)=>{
    if(v<R.hip[0]-eps||v>R.hip[1]+eps||r<R.hipSide[0]-eps||r>R.hipSide[1]+eps)return;
    const dot=Math.cos(r)*Math.cos(s)*Math.cos(v-f)+Math.sin(r)*Math.sin(s);
    if(dot>best){best=dot;bf=v;bs=r;}
  };
  // Closest point on the intersection circle.
  local.set(sd*Math.sin(s),-Math.cos(s)*Math.cos(f),Math.cos(s)*Math.sin(f));
  target.copy(local).addScaledVector(n,-n.dot(local));
  if(target.lengthSq()>eps && required<1){
    target.setLength(Math.sqrt(Math.max(0,1-required*required))).addScaledVector(n,required);
    probe(Math.atan2(target.z,-target.y),Math.asin(Math.max(-1,Math.min(1,target.x*sd))));
  }
  // If that point is outside the joint range, test both ends of
  // the feasible arc at each of its four boundaries.
  if(best<-1){
    for(const r of R.hipSide){
      const size=Math.hypot(n.y,n.z)*Math.cos(r);
      const center=Math.atan2(n.z,-n.y);
      const ratio=(required-x*Math.sin(r))/size;
      if(Math.abs(ratio)<=1)for(const sign of [-1,1]){
        const angle=center+sign*Math.acos(ratio);
        probe(Math.atan2(Math.sin(angle),Math.cos(angle)),r);
      }
    }
    for(const v of R.hip){
      const z=depth(v), center=Math.atan2(x,z), ratio=required/Math.hypot(x,z);
      if(Math.abs(ratio)<=1)for(const sign of [-1,1]){
        const angle=center+sign*Math.acos(ratio);
        probe(v,Math.atan2(Math.sin(angle),Math.cos(angle)));
      }
    }
  }
  if(best<-1)return false;
  const co=Math.cos(bs);
  local.set(sd*Math.sin(bs),-co*Math.cos(bf),co*Math.sin(bf));
  rotate(c,j,j+3,fix.setFromUnitVectors(a,local.applyQuaternion(c.wq[0])));
  return true;
}
function thigh(c,j) {
  const R=c.arcs||ROM;
  const sd=j===20?1:-1;
  a.subVectors(c.wp[j+1],c.wp[j]).normalize();
  local.copy(a).applyQuaternion(inv.copy(c.wq[0]).invert());
  const flex=Math.atan2(local.z,-local.y),side=Math.asin(Math.max(-1,Math.min(1,local.x*sd)));
  // At full knee lift the sagittal component can pass through the rear
  // half-plane. Continue over the front instead of flipping at +/- pi.
  const f=flex<-.5*Math.PI && local.y>-.35*local.z?R.hip[1]:cap(flex,R.hip);
  const s=cap(side,R.hipSide);
  if(c.recoverLeg && c.wp[j].y<.61*c.scale && floorArc(c,j,sd,f,s,R))return;
  if(Math.abs(f-flex)+Math.abs(s-side)<eps)return;
  if(c.recoverLeg==='platform' && flex>f && plantedFlex(c,j,f-.0001,sd,R))return;
  const co=Math.cos(s);
  local.set(sd*Math.sin(s),-co*Math.cos(f),co*Math.sin(f));
  rotate(c,j,j+3,fix.setFromUnitVectors(a,local.applyQuaternion(c.wq[0])));
}
export function fitAnkle(c,j) {
  const k=j+2,sd=j===20?1:-1,p=c.wp,w=c.wq;
  w[k].normalize();
  local.subVectors(p[j+1],p[k]).normalize().applyQuaternion(inv.copy(w[k]).invert());
  const flex=Math.atan2(local.z,local.y), side=Math.asin(Math.max(-1,Math.min(1,local.x*sd)));
  const load=Math.max(0,Math.min(1,(.27-p[k].y/c.scale)/.11));
  const max=ROM.ankle[1]+load*load*(3-2*load)*(ROM.loaded[1]-ROM.ankle[1]);
  const f=Math.max(ROM.ankle[0],Math.min(max,flex)),s=cap(side,ROM.roll);
  if(Math.abs(f-flex)+Math.abs(s-side)>eps){
    const co=Math.cos(s);
    target.set(sd*Math.sin(s),co*Math.cos(f),co*Math.sin(f));
    fix.setFromUnitVectors(target,local).premultiply(w[k]).multiply(inv);
    rotate(c,k,k+1,fix);
  }
  rel.copy(w[k]).invert().multiply(w[k+1]);
  const toe=2*Math.atan2(rel.x*Math.sign(rel.w||1),Math.abs(rel.w));
  const angle=cap(toe,ROM.toe);
  if(Math.abs(angle-toe)>eps)w[k+1].copy(w[k]).multiply(fix.setFromAxisAngle(X,angle));
}
// A clip can change its preferred roll by half a turn when it hands
// off to the next one. Only brake the unoccupied hand and a free boot.
// Leave contact and the direction of the forearm itself to the solver.
const turn=Q(), change=Q();
function settle(c,j,free,v){
  const prev=c.endPose?.[j];
  const dt=c.dtc;
  if(!free || !prev || !(dt>=0 && dt<.11))return false;
  const span=prev.angleTo(c.wq[j]),limit=dt*v;
  if(span<=limit)return false;
  turn.copy(c.wq[j]).slerp(prev,1-limit/span);
  change.copy(turn).multiply(inv.copy(c.wq[j]).invert());
  rotate(c,j,j+(j>=20?1:3),change);
  return true;
}
function remember(c,j){
  const last=c.endPose??=[];
  (last[j]??=Q()).copy(c.wq[j]);
}
// Final guard after gesture, spring and contact overrides. Maintain hand
// order if the palms are touching and let the collision solver shift the
// pair as a whole. No input windows, ball physics or score state here.
export function finishJoints(c) {
  const w=c.wq,R=c.arcs||ROM;
  // Re-establish the orthonormal frame after baking, pose blending,
  // contact fitting and hand-offs. Preserve the pivot of every bone.
  for(let i=0;i<28;i++)if(Math.abs(w[i].lengthSq()-1)>1e-9)w[i].normalize();
  rel.copy(w[0]).invert().multiply(w[3]);
  if(arc(rel,R.spine,R.spineTurn,R.spineSide)){
    // The ball-side arm must not leave its contact. The pelvis takes
    // residual rotation added by the final reach or lower-body brace.
    w[0].copy(w[3]).multiply(goal.invert());
  }
  rel.copy(w[3]).invert().multiply(w[5]);
  if(arc(rel,R.neck,R.neckTurn,R.neckSide)){
    fix.copy(w[3]).multiply(goal).multiply(inv.copy(w[5]).invert());
    w[5].premultiply(fix);
    for(let j=28;j<36;j++){
      c.wp[j].sub(c.wp[5]).applyQuaternion(fix).add(c.wp[5]);
      w[j].premultiply(fix);
    }
  }
  for(let j=20;j<=24;j+=4){
    if(c.recoverLeg)outsideKnee(c,j);
    thigh(c,j);
    hinge(c,j);
    const planted=c.plant & (j===20?1:2);
    if(!planted || c.endPose?.[j+2]?.angleTo(c.wq[j+2])>1.45)
      settle(c,j+2,!c.kick,12+9*(c.arcWeight||0));
    fitAnkle(c,j);
    remember(c,j+2);
  }
  let changed=false;
  for(let j=7;j<=14;j+=7){
    if(upper(c,j))changed=true;
    if(hinge(c,j))changed=true;
    if(c.gather){
      if(braceWrist(c,j,40,23))changed=true;
    }else if(c.handsOnBall && !(c.ballTurn && c.handsOnBall===3)){
      const serve=!!(c.handsOnBall & (j===7?1:2));
      if(!serve && carryPalm(c,j,14))changed=true;
      if(braceWrist(c,j,serve?40:28,serve?22:16))changed=true;
    }else if(c.resting && c.wp[j+2].y>.192*c.scale){
      if(carryPalm(c,j,13))changed=true;
      if(braceWrist(c,j,24,13))changed=true;
    }else if(settle(c,j+2,c.freeHand && c.wp[j+2].y>.205*c.scale,
      15+14*(c.arcWeight||0)))changed=true;
    if(fitWrist(c,j))changed=true;
  }
  if(changed){
    c.clearGrip(0,true,true);
    c.clearPlatform();
  }
  const axes=c.foreAxis??=[];
  for(let h=9;h<=16;h+=7)(axes[h]??=V()).subVectors(c.wp[h],c.wp[h-1]).normalize();
  remember(c,9);
  remember(c,16);
}

// Twist about a moving bone in its own rest frame. Measure using an
// unrolled frame transported by the shortest swing, never global yaw.
// Both arm segments point along X in bind, both femurs point down.
const bind=V(), fore=V(), bone=V(), elbow=V(), ref=Q(), lower=Q(), tmp=Q();
const TAU=Math.PI*2;
const prevQ=Q(), prevAxis=V();
function paced(previous,index,base,n,turn,limit,budget,sd){
  if(previous[index] && budget<Math.PI){
    // Carry the previous roll into the new bend plane. Only limit
    // spin around the shaft; a fast arm swing keeps its full speed.
    const old=previous[index];
    prevAxis.copy(n).applyQuaternion(old);
    prevQ.setFromUnitVectors(prevAxis,b.copy(n).applyQuaternion(base)).multiply(old);
    const oldAngle=sd*angle(base,prevQ,n);
    const prev=cap(oldAngle,limit);
    turn=Math.max(prev-budget,Math.min(prev+budget,turn));
  }
  (previous[index]??=Q()).copy(base).multiply(tmp.setFromAxisAngle(n,sd*turn));
  return turn;
}
function angle(base,q,n){
  tmp.copy(base).invert().multiply(q);
  const v=tmp.x*n.x+tmp.y*n.y+tmp.z*n.z;
  return 2*Math.atan2(tmp.w<0?-v:v,Math.abs(tmp.w));
}
function transport(c,j,parent){
  bind.copy(c.off[j+1]).normalize();
  bone.subVectors(c.wp[j+1],c.wp[j]).normalize();
  ref.setFromUnitVectors(a.copy(bind).applyQuaternion(c.wq[parent]),bone).multiply(c.wq[parent]);
}
// Roll is shared between shoulder and forearm. Keep the wrist socket,
// heel of the palm and elbow in exactly the places solved by contact IK.
// No angle is integrated over time, so replay and slow motion agree.
function twistArm(c,i,sd,previous,budget){
  const j=i?14:7, f=j+1, h=j+2, w=c.wq, p=c.wp;
  transport(c,j,3);
  const raw=angle(ref,w[j],bind);
  fore.copy(c.off[h]).normalize();
  elbow.subVectors(p[h],p[f]).normalize();
  lower.setFromUnitVectors(bone,elbow).multiply(ref).multiply(tmp.setFromUnitVectors(fore,bind));
  let turn=angle(lower,w[h],fore)*sd;
  const remembered=c.twl || (c.twl=[0,0]);
  // At the branch cut keep the previous side of the near-straight
  // arm. Never let an almost inverted wrist flip the entire sleeve.
  if(Math.abs(turn-remembered[i])>Math.PI && Math.abs(turn)>2.8)
    turn-=Math.sign(turn)*TAU;
  remembered[i]=turn;
  const desired=cap(raw*sd,ROM.shoulderTurn);
  const share=cap(turn-desired,ROM.forearm);
  const shoulder=paced(previous,i,ref,bind,cap(turn-share,ROM.shoulderTurn),
    ROM.shoulderTurn,budget,sd);
  const wrist=cap(turn-shoulder,ROM.forearm);
  w[j].copy(ref).multiply(tmp.setFromAxisAngle(bind,shoulder*sd));
  w[f].copy(lower).multiply(tmp.setFromAxisAngle(fore,shoulder*sd));
  // The extra skinning bone is on the distal forearm. The pronator
  // rotates the radius toward the hand while the elbow stays put.
  const distal=paced(previous,i+2,w[f],fore,wrist,ROM.forearm,budget*1.28,sd);
  w[48+i].copy(w[f]).multiply(tmp.setFromAxisAngle(fore,distal*sd*.76));
  c.wp[48+i].copy(p[f]);
  c.bind[48+i].copy(c.bind[f]);
}
export function twistSkin(c){
  const previous=c.twistHistory??=[];
  const dt=c.dtc;
  const budget=dt>=0 && dt<.12 ? Math.min(.79,dt*(12+7*(c.arcWeight||0))) : Math.PI;
  for(let i=0;i<2;i++){
    const sd=i?-1:1, j=i?24:20;
    transport(c,j,0);
    const yaw=angle(ref,c.wq[j],bind)*-sd;
    paced(previous,i+4,ref,bind,cap(yaw,ROM.hipTurn),ROM.hipTurn,budget,-sd);
    c.wq[j].copy(previous[i+4]);
    twistArm(c,i,sd,previous,budget);
  }
}
export {upper as fitShoulder};
