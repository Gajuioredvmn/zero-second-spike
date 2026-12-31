// Reduced soft volumes in the fitted rib frame, in unscaled metres.
// The existing bra support carries the vertical load. Each side also
// responds to gravity, fore/aft acceleration at its own anchor and actual
// contact. The result is a compact deformation field, shared by the ink,
// colour, measured cloth, hand clearance and replay.
import {Vector3, Quaternion, MathUtils} from './vendor/three.module.min.js';

const V=()=>new Vector3(), Q=()=>new Quaternion();
const {clamp,smoothstep:smooth}=MathUtils;
const local=V(), extra=V(), edge=V(), delta=V(), force=V(), g=V(), normal=V();
const inv=Q(), invTop=Q(), axes=Q(), predicted=V(), patch=V();
const POINTS=Array.from({length:8},V);
const down=new Vector3(0,-1,0);
const bound=(x,k)=>k*Math.tanh(x/k);
export const VOLUME_SIZE=24;

function side(sign){
  return {sign,at:V(),last:V(),speed:V(),move:V(),rate:V(),target:V(),
    stress:V(),stressRate:V(),pressure:V(),axis:V(),contact:0};
}

// Sample the outside of the tailored shirt. A few dozen points are
// sufficient to find the pressure patch. The full shell still resolves
// any residual overlap after the jersey yields.
function samples(c){
  const skin=c.garment.shirt, rows=[];
  for(let j=-2;j<=2;j++){
    const y=c.restFit+.033*j;
    for(let i=0;i<=7;i++){
      const x=Math.cos(.49+.154*i), z=Math.sin(.49+.154*i);
      const r=skin.read(x,y,z);
      if(x*r>.165 || z*r<.049)continue;
      rows.push({x:r*x,y,z:r*z});
    }
  }
  return rows;
}

export class SoftVolume {
  constructor(c){
    this.halves=[side(1),side(-1)];
    this.field=c.u.uVolume.value;
    this.ready=false;
    this.fit(c,true);
  }
  fit(c,remeasure){
    if(remeasure)this.points=samples(c);
    this.x=.069+(c.look.spacing||0);
    this.y=1.265+(c.look.level||0);
    const fit=clamp((c.look.chestDepth-.005)/.044,0,1), edit=c.look.size||0;
    const size=fit+Math.abs(edit)*((edit>0?1:0)-fit);
    this.size=size;
    this.z=.095+.40*c.depth;
    // Band support limits the range. Compliance changes the time course
    // and amount of local strain without changing the unloaded pattern.
    const hold=c.look.tension||0, soft=c.look.softness||0;
    this.elasticity=clamp(1-.20*hold+.17*soft,.67,1.28);
    this.gain=(.84+.38*size)*this.elasticity;
    // Increased compliance allows more travel, but the stretched cloth
    // still carries the returning mass. Stacking all three sliders used
    // to halve the stiffness and add two frames of lag at a reversal.
    this.k=181-21*size+8*hold-6*soft;
    this.damping=(.90-.07*size-.05*soft+.03*hold)*Math.sqrt(this.k);
    this.recovery=251-48*size-11*soft+9*hold;
    // Dissipation during unloading determines the first rebound, separately
    // from the swing excited by an accelerating torso.
    this.release=(.994-.06*soft+.035*hold)*Math.sqrt(this.recovery);
    // The more compliant fits already get extra travel from the band.
    // Share the impulse between the two modes as that travel increases.
    const slack=clamp((this.elasticity-1)/.28,0,1);
    this.lateral=(.119-.017*slack)*this.elasticity;
    this.vertical=(.034-.010*slack)*this.elasticity;
    this.sway=clamp((.031+.017*size)*this.elasticity,.018,.045);
    this.lift=clamp((.020+.009*size)*this.elasticity,.013,.033);
    this.reach=clamp((.017+.009*size)*this.elasticity,.012,.03);
  }

  // External contacts are evaluated at the intended pose, before the
  // joint solver moves an arm out of the way. No force is applied to
  // the ball, the root or a hand target.
  advance(c,dt,reset){
    if(dt<=.0001 && this.ready&&!reset)return;
    const s=c.scale, w=c.wp, q=c.wq, L=this.halves[0], R=this.halves[1];
    axes.copy(q[2]).slerp(q[3],.43).invert();
    inv.copy(q[2]).invert();
    invTop.copy(q[3]).invert();
    g.copy(down).applyQuaternion(axes);
    // Map the actual pose to the two rib frames blended by the kit.
    for(let i=0;i<8;i++){
      const j=i<4?i+7:i+10;
      const p=POINTS[i];
      p.subVectors(w[j],w[2]).applyQuaternion(inv).multiplyScalar(1/s).add(c.bind[2]);
      extra.subVectors(w[j],w[3]).applyQuaternion(invTop).multiplyScalar(1/s).add(c.bind[3]);
      p.lerp(extra,smooth(p.y,1.196,1.354));
    }
    const landing=w[2].y<.36*s && g.z>.25;
    reset=reset || !this.ready;
    this.ready=true;
    for(const l of this.halves){
      // Separate anchors mean a planted torso twist has opposite effects
      // on each side. Project velocity change, never position or camera yaw.
      l.at.set(l.sign*this.x,this.y,this.z).sub(c.bind[2]).applyQuaternion(q[2]).addScaledVector(w[2],1/s);
      extra.set(l.sign*this.x,this.y,this.z).sub(c.bind[3]).applyQuaternion(q[3]).addScaledVector(w[3],1/s);
      l.at.lerp(extra,.43);
      delta.subVectors(l.at,l.last);
      if(reset || delta.lengthSq()>.33){
        l.speed.setScalar(0);
        force.setScalar(0);
      }else{
        delta.multiplyScalar(1/dt);
        force.subVectors(l.speed,delta).applyQuaternion(axes);
        l.speed.copy(delta);
      }
      l.last.copy(l.at);
      if(reset)l.move.setScalar(0);
      const k=this.gain;
      const travel=l.sign===1 ? c.support.x : c.support.y;
      // Upright neutral already bears weight. Leaning redirects the load.
      // The short fabric across the sternum couples, but does not rigidly
      // link, the two sides. The back-lying pose spreads out on the ribs.
      const f=reset?0:1/(dt*9.81);
      // A velocity change excites the free surface even when the torso
      // is upright. Keep the impulse integral constant across frame rates.
      // Horizontal travel can continue after the upper body has turned.
      const depth=g.z+.79*bound(force.z,2.4)*f;
      l.target.set(
        .019*k*g.x+this.lateral*bound(force.x,2.8)*f+l.sign*.009*k*Math.max(0,-g.z),
        .013*k*(1+g.y)+this.vertical*bound(force.y,3.4)*f+.11*travel,
        .019*k*depth-.29*travel
      );
      this.contacts(c,l,travel,landing);
      // Remember which face was loaded. When the spring crosses zero
      // after release, it expands briefly along that same axis.
      if(l.contact>0)l.axis.copy(l.pressure).normalize();
    }
    if(reset){
      for(const l of this.halves){
        l.move.copy(l.target);
        l.rate.setScalar(0);
        l.stress.copy(l.pressure);
        l.stressRate.setScalar(0);
      }
    }else{
      const count=Math.ceil(240*dt), h=dt/count;
      const step=h*this.k, loss=1/(1+h*this.damping);
      for(let i=0;i<count;i++){
        delta.subVectors(L.move,R.move).multiplyScalar(.078);
        for(const l of this.halves){
          // The underband restrains vertical motion. The forward and
          // lateral modes return on distinct paths after a landing.
          extra.subVectors(l.target,l.move).addScaledVector(delta,-l.sign);
          l.rate.x=(l.rate.x+.94*step*extra.x)*loss;
          l.rate.y=(l.rate.y+step*extra.y)*loss;
          l.rate.z=(l.rate.z+1.28*step*extra.z)*loss;
          l.move.addScaledVector(l.rate,h);
          const push=l.contact>0 && l.pressure.lengthSq()>l.stress.lengthSq();
          const k=push?3100:this.recovery;
          l.stressRate.addScaledVector(l.pressure,h*k).addScaledVector(l.stress,-h*k)
            .multiplyScalar(1/(1+h*(push?84:this.release)));
          l.stress.addScaledVector(l.stressRate,h);
        }
      }
    }
    this.write(L,0);
    this.write(R,12);
  }

  contacts(c,l,travel,landing){
    const sign=l.sign;
    l.pressure.setScalar(0);
    l.contact=0;
    const x=sign*this.x+c.u.uDrift.value, y=this.y+travel;
    const z=this.z;
    predicted.set(bound(l.move.x,this.sway),bound(l.move.y,this.lift),bound(l.move.z,this.reach));
    // Test capsules first. Reject the back of the shoulder and loose
    // hands at the waist before touching the fitted surface samples.
    for(let i=0;i<7;i++){
      if(i===3)continue;
      const a=POINTS[i],b=POINTS[i+1];
      if(Math.max(a.z,b.z)<.017 || Math.max(a.y,b.y)<1.095 ||
        Math.min(a.y,b.y)>1.44 || Math.min(sign*a.x,sign*b.x)>.232 ||
        Math.max(sign*a.x,sign*b.x)<-.042)continue;
      edge.subVectors(b,a);
      const u=1/(edge.lengthSq()||1);
      const k=i%4, j=i<4?i+7:i+10;
      const start=k===0?.34:0;
      local.set(x,y,z);
      delta.subVectors(local,a);
      delta.addScaledVector(edge,-clamp(delta.dot(edge)*u,start,1));
      if(delta.lengthSq()>.0361)continue;
      let best=0;
      patch.setScalar(0);
      for(const v of this.points){
        local.set(sign*v.x+c.u.uDrift.value,v.y+travel,v.z).add(predicted);
        delta.subVectors(local,a);
        const t=clamp(delta.dot(edge)*u,start,1);
        delta.addScaledVector(edge,-t);
        const d2=delta.lengthSq();
        if(d2>.004)continue;
        // Street animation uses extra elbow clearance at rest. It is
        // empty space, not sleeve material exerting pressure.
        const r=k===2?.021:c.armRadius(j,t)-(c.armPad||0);
        const depth=r+.002-Math.sqrt(d2);
        if(depth<=0)continue;
        // Point from the supported mass towards the contact. A limb
        // crossing behind the shirt cannot pull the front in reverse.
        force.copy(a).addScaledVector(edge,t);
        if(force.z<.038 || sign*force.x<-.016)continue;
        force.x-=x;force.y-=y;force.z=Math.max(0,force.z-z);
        if(force.lengthSq()<.0001)continue;
        // A forearm bears on a patch, not one vertex. Averaging the
        // loaded normals prevents a tiny height change from switching
        // the force to the other end of the forearm in a single frame.
        patch.addScaledVector(force,depth*depth/force.length());
        best=Math.max(depth,best);
      }
      if(best>0){
        const t=clamp(best/(.028+.014*this.size),0,1);
        l.pressure.addScaledVector(patch.normalize(),t*t);
        l.contact=Math.max(t,l.contact);
      }
    }
    if(l.contact>0)l.pressure.setLength(l.contact);
    if(landing){
      const w=c.wp, q=c.wq, s=c.scale;
      let gap=1;
      for(const v of this.points){
        local.set(sign*v.x+c.u.uDrift.value,v.y+travel,v.z+predicted.z*.34).add(predicted);
        const pitch=smooth(local.y,1.196,1.354);
        const a=delta.subVectors(local,c.bind[2]).applyQuaternion(q[2]).y+w[2].y/s;
        const b=extra.subVectors(local,c.bind[3]).applyQuaternion(q[3]).y+w[3].y/s;
        gap=Math.min(gap,a+pitch*(b-a));
      }
      if(gap<.006){
        this.press(l,g,.006-gap);
        // The floor is a unilateral constraint. It can stop penetration
        // immediately, but cannot pull tissue back down on take-off.
        const t=clamp((.002-gap)/(.029+.010*this.size)/this.elasticity,0,1);
        const diff=t-l.stress.dot(g);
        if(diff>0){
          l.stress.addScaledVector(g,diff);
          l.stressRate.addScaledVector(g,-Math.min(0,l.stressRate.dot(g)));
        }
      }
    }
  }

  press(l,n,depth){
    const t=clamp(depth/(.028+.014*this.size),0,1);
    if(t<=l.contact)return;
    l.contact=t;
    l.pressure.copy(n).multiplyScalar(t);
  }

  // Normal compression, transverse relief. The three principal stretches
  // multiply to one *before* the outer cloth is pinned. Store only the
  // displacement gradient and offset, in three rows per side.
  write(l,o){
    const f=this.field, m=l.move;
    const rebound=!l.contact && l.stress.dot(l.axis)<0;
    const stress=Math.min(1,l.stress.length())*(rebound?-1:1);
    normal.copy(l.stress).normalize();
    if(rebound)normal.negate();
    const {x,y,z}=normal;
    const amount=stress*(.17+.09*this.size)*this.elasticity;
    const a=1-amount, b=1/Math.sqrt(a), d=a-b;
    const dz=bound(m.z,this.reach);
    const reach=1+dz*4.2, across=1/Math.sqrt(reach);
    const tx=bound(m.x,this.sway)+l.sign*.13*dz;
    const ty=bound(m.y,this.lift);
    const push=(.012+.006*this.size)*stress*this.elasticity;

    // Compose two volume-preserving maps without a per-vertex matrix inverse.
    f[o]=(b+d*x*x)*across-1;
    f[o+1]=d*x*y*across;
    f[o+2]=d*x*z*reach;
    f[o+4]=f[o+1];
    f[o+5]=(b+d*y*y)*across-1;
    f[o+6]=d*y*z*reach;
    f[o+8]=d*z*x*across;
    f[o+9]=d*z*y*across;
    f[o+10]=(b+d*z*z)*reach-1;
    // A shear, determinant one. Tissue near the rib attachment follows
    // the band first. The outer edge travels further, then rolls back.
    // Multiplying on the left keeps the normal response under pressure.
    const sx=tx*3.6, sy=ty*4.2;
    for(let i=0;i<3;i++){
      const depth=f[o+8+i]+(i===2?1:0);
      f[o+i]+=sx*depth;
      f[o+4+i]+=sy*depth;
    }
    f[o+3]=tx-push*x;
    f[o+7]=ty-push*y;
    f[o+11]=dz-push*z;
    for(let i=o;i<o+12;i+=4)f[i+3]-=f[i]*l.sign*this.x+f[i+1]*this.y+f[i+2]*this.z;
  }
}

// Evaluate in fitted coordinates. This keeps the inverse for a hand
// probe independent of the high/low LOD and the width of a particular
// player's armhole. The same smooth weights are differentiated below.
function warp(f,x,y,z,out){
  const w=smooth(z,.035,.139)*(1-smooth(Math.abs(x),.084,.195))*
    smooth(y,1.055,1.232)*(1-smooth(y,1.263,1.378));
  const l=smooth(x,-.052,.052)*w, r=w-l;
  return out.set(
    l*(f[0]*x+f[1]*y+f[2]*z+f[3])+r*(f[12]*x+f[13]*y+f[14]*z+f[15]),
    l*(f[4]*x+f[5]*y+f[6]*z+f[7])+r*(f[16]*x+f[17]*y+f[18]*z+f[19]),
    l*(f[8]*x+f[9]*y+f[10]*z+f[11])+r*(f[20]*x+f[21]*y+f[22]*z+f[23]));
}
const displacement=V(), probe=V(), residual=V();
const dx=V(),dy=V(),dz=V(),cofactor=V();
export function fitVolume(c,p,inverse=false){
  const {x,y,z}=p;
  if(!c.volume || z<=.035 || y<=1.055 || y>=1.378 || Math.abs(x)>=.195)return p;
  const f=c.volume.field;
  warp(f,x,y,z,displacement);
  if(!inverse)return p.add(displacement);
  // Small motions converge in one or two fixed-point steps. At the
  // edge of the panel during a landing the derivative can approach one.
  // Finish those probes in the local tangent frame, without allocating.
  if(displacement.lengthSq()<1e-10)return p.sub(displacement);
  probe.copy(p).sub(displacement);
  for(let i=0;i<8;i++){
    const a=probe.x,b=probe.y,d=probe.z;
    warp(f,a,b,d,displacement);
    residual.subVectors(probe,p).add(displacement);
    if(residual.lengthSq()<1e-10)break;
    if(i<3){probe.sub(residual);continue;}
    const h=.00005;
    warp(f,a+h,b,d,dx).sub(displacement).multiplyScalar(1/h); dx.x++;
    warp(f,a,b+h,d,dy).sub(displacement).multiplyScalar(1/h); dy.y++;
    warp(f,a,b,d+h,dz).sub(displacement).multiplyScalar(1/h); dz.z++;
    const det=dx.dot(cofactor.crossVectors(dy,dz));
    if(det<.025){probe.sub(residual);continue;}
    probe.x-=residual.dot(cofactor)/det;
    probe.y-=residual.dot(cofactor.crossVectors(dz,dx))/det;
    probe.z-=residual.dot(cofactor.crossVectors(dx,dy))/det;
  }
  return p.copy(probe);
}

export const SOFT_VERTEX = /* glsl */`
uniform vec4 uVolume[6];
// Diagonal coordinates of the knit relative to the rib frame.
// The cofactor of the full Jacobian also includes the derivatives of
// the fixed edges and left/right interpolation at the sternum.
void softFit(inout vec3 p, inout vec3 n){
  if(p.z<=.035 || p.y<=1.055 || p.y>=1.378 || abs(p.x)>=.195)return;
  vec4 span=vec4(.111,.177,.115,.104);
  vec4 u=clamp(vec4(.195-abs(p.x),p.y-1.055,1.378-p.y,p.z-.035)/span,0.,1.);
  vec4 w=u*u*(3.-2.*u), dw=6.*u*(1.-u)/span;
  float m=w.x*w.y*w.z*w.w;
  vec3 dm=vec3(-sign(p.x)*dw.x*w.y*w.z*w.w,
      w.x*(dw.y*w.z-w.y*dw.z)*w.w,w.x*w.y*w.z*dw.w);
  float s=clamp((p.x+.052)/.104,0.,1.), blend=s*s*(3.-2.*s);
  mat3 l=mat3(uVolume[0].xyz,uVolume[1].xyz,uVolume[2].xyz);
  mat3 r=mat3(uVolume[3].xyz,uVolume[4].xyz,uVolume[5].xyz);
  vec3 a=p*l+vec3(uVolume[0].w,uVolume[1].w,uVolume[2].w);
  vec3 b=p*r+vec3(uVolume[3].w,uVolume[4].w,uVolume[5].w);
  vec3 d=mix(b,a,blend);
  mat3 j=mat3(1.)+m*(blend*l+(1.-blend)*r);
  // Columns are the gradients of the three outputs (J transposed).
  j[0]+=d.x*dm;j[1]+=d.y*dm;j[2]+=d.z*dm;
  vec3 seam=(a-b)*(m*6.*s*(1.-s)/.104);
  j[0].x+=seam.x;j[1].x+=seam.y;j[2].x+=seam.z;
  n=normalize(vec3(dot(cross(j[1],j[2]),n),dot(cross(j[2],j[0]),n),dot(cross(j[0],j[1]),n)));
  p+=m*d;
}
`;
