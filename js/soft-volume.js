// Reduced soft volumes in the fitted rib frame, in unscaled metres.
// The existing bra support carries the vertical load. Each side also
// responds to gravity, fore/aft acceleration at its own anchor and actual
// contact. The result is a compact deformation field, shared by the ink,
// colour, measured cloth, hand clearance and replay.
import {Vector3, Quaternion, MathUtils} from './vendor/three.module.min.js';
import {G} from './config.js';

const V=()=>new Vector3(), Q=()=>new Quaternion();
const {clamp,smoothstep:smooth}=MathUtils;
const local=V(), extra=V(), edge=V(), delta=V(), force=V(), g=V(), normal=V();
const inv=Q(), invTop=Q(), axes=Q(), predicted=V(), patch=V();
const POINTS=Array.from({length:8},V);
const down=new Vector3(0,-1,0);
const bound=(x,k)=>k*Math.tanh(x/k);
// Two affine fields, contacts, panel loads, suspension and the moving binding.
// Replay interpolates all of them, including the direction of gravity.
export const VOLUME_SIZE=60;
const centroid=V(), spot=V();
const FOCUS_RADIUS=.142;

function side(sign){
  return {sign,at:V(),last:V(),speed:V(),move:V(),rate:V(),target:V(),
    stress:V(),stressRate:V(),pressure:V(),axis:V(),contact:0,
    centre:V(),focus:V(),local:0,
    strain:V(),strainRate:V(),rest:V()};
}

// Sample the outside of the tailored shirt. A few dozen points are
// sufficient to find the pressure patch. The full shell still resolves
// any residual overlap after the jersey yields.
function samples(c){
  const skin=c.garment.shirt, rows=[];
  // Include the bottom of the curved return below the support.
  const low=-5;
  for(let j=low;j<=2;j++){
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
    this.pitch=0;
    this.roundLoad=0;
    this.reduceMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.verticalLoad=0;
    this.fit(c,true);
  }
  fit(c,remeasure){
    if(remeasure)this.points=samples(c);
    this.x=.069+(c.look.spacing||0);
    this.y=1.265+(c.look.level||0)+(.136-c.band.z)-(c.contourDrop||0);
    // Reserve the two slider endpoints even for the shortest stock cut.
    const fit=clamp((c.look.chestDepth-.003)/.048,0,1), edit=c.look.size||0;
    // Only the added material is mobile. Cap local strain separately from
    // mass so the spring never pulls the collar away from its seam.
    const extra=c.extra||0;
    const size=fit+Math.min(1,Math.abs(edit))*((edit>0?1:0)-fit)+.095*extra;
    this.size=size;
    // Graduated give under load. The neutral pattern and the length of
    // the upper straps are unchanged when the player stands still.
    this.give=smooth(c.depth,.060,.177)*(1-.43*(c.look.tension||0));
    // Blend through the original maximum (111 mm) as well as the
    // extended sizes so an older preset cannot retain a pointed turn.
    this.turn=smooth(c.depth,.065,.134);
    this.z=.095+.40*c.depth*c.band.x;
    // Band support limits the range. Compliance changes the time course
    // and amount of local strain without changing the unloaded pattern.
    const hold=c.look.tension||0, soft=c.look.softness||0;
    // The lower panel has slack of its own. Stiffer straps take up the
    // load at the ribs earlier and allow little extra excursion.
    const loose=Math.max(0,-hold);
    this.freeFall=.59*loose*(.63+.37*size)*(1+.12*soft);
    this.freeLimit=.038*loose*(.61+.39*size);
    this.frequency=14-2*size-1.3*loose-.56*soft;
    this.elasticity=clamp(1-.20*hold+.17*soft,.67,1.28);
    this.gain=(.84+.38*size)*this.elasticity;
    // Band tension restrains the whole panel. Compliance controls local
    // inertia, damping and stretch independently, even under a loose band.
    // Normalize spring force by the moving mass relative to the medium
    // cut. Acceleration due to gravity is independent of this mass.
    // See dev/jersey-response.mjs for references and calibration tests.
    const mass=1+.18*(size-.5)+.172*extra;
    this.k=(200+9*hold-30*soft)/mass;
    this.damping=(1.04-.08*size-.22*soft+.03*hold)*Math.sqrt(this.k);
    const compliance=(.83+.30*soft)*(1-.14*hold);
    this.strength=(.63+.37*size)*compliance;
    this.shapeK=705-114*size-123*soft+48*hold;
    this.lag=.254+.107*soft-.044*hold;
    // Only the moving part of the load reaches the free section. The
    // main support at the ribs already responds to the same impulse.
    this.vertical=.363*compliance;
    // Keep the side response and the static cut independent. The band
    // limits excursion even when the outer material follows a little
    // later. Only the rib motion drives this spring (see dev/kit-support).
    this.verticalK=(194-23*size+5*hold-14*soft)/mass;
    this.rollK=705-158*size-112*soft+19*hold;
    this.verticalDrag=(.74-.25*size-.02*soft+.035*extra)*Math.sqrt(this.verticalK);
    this.verticalLag=Math.min(1,.17+.74*size+.045*hold-.03*soft);
    this.gravityShare=.26*this.strength;
    this.droop=.026+.013*size-.005*hold;
    this.lower=.245-.072*hold+.062*soft;
    this.recovery=(251-48*size-11*soft+9*hold)/(1+.11*extra);
    // Dissipation during unloading determines the first rebound, separately
    // from the swing excited by an accelerating torso.
    this.release=(.994-.06*soft+.035*hold)*Math.sqrt(this.recovery);
    this.lateral=.106*compliance;
    this.sway=Math.min(.045,(.030+.014*size)*compliance);
    this.lift=Math.min(.032,(.017+.009*size)*compliance);
    this.reach=Math.min(.033,(.017+.010*size)*compliance);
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
    // At the end of a forward swing the knit pulls diagonally across
    // the ribs. Match both sides to the available stretch at the band.
    this.pitch=smooth(g.z,.19,.70);
    const reach=this.pitch*smooth(-g.y,.11,.50);
    const weight=(.62+.38*this.size)*this.elasticity*reach;
    const f=this.field;
    f[40]=clamp(c.panelHeight()-.034,1.172,1.255);
    f[41]=Math.min(1.07,weight);
    f[42]=clamp(-2.05*g.x,-1,1);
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
    // During push-off and landing a taut band resists side slip. Measure
    // the vertical drive against the pattern's own travel, not a fixed
    // number of mm (a smaller or firmer fit may never reach that value).
    // Release more slowly than the take-up so that a frame of zero speed
    // at the bottom of a landing cannot send the panel sideways.
    const speed=Math.abs(c.fitSpeed||0);
    const rise=smooth(speed,.21,1.05);
    const load=Math.max(rise,.75*smooth(Math.abs(c.travel||0),.17,.63));
    if(reset)this.verticalLoad=0;
    else this.verticalLoad+=(load-this.verticalLoad)*
      (1-Math.exp(-(load>this.verticalLoad?45:8)*dt));
    // Smaller grades have less slack under the armhole. Their power
    // step still drives a full transfer, but a hop should read vertically.
    const grip=1-(.78+.08*(c.look.tension||0)-.09*this.size)*this.verticalLoad;
    this.suspend(c,dt,reset,g);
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
      const f=reset?0:1/(dt*G);
      // A velocity change excites the free surface even when the torso
      // is upright. Keep the impulse integral constant across frame rates.
      // Horizontal travel can continue after the upper body has turned.
      const depth=g.z+.79*bound(force.z,2.4)*f;
      l.rest.set(.019*k*g.x+l.sign*.009*k*Math.max(0,-g.z),
        G*this.gravityShare*(1+g.y)/this.k,0);
      l.target.set(
        l.rest.x+grip*this.lateral*bound(force.x,2.8)*f,
        l.rest.y+.11*travel,
        // Vertical travel can tighten the panel on the way up.
        // Falling alone must never push the front out.
        .019*k*depth-.29*Math.max(0,travel)
      );
      // Difference of the previous and current interval velocities.
      // Their centres straddle the start of this frame. Apply that
      // impulse here so a long frame does not delay the free section.
      l.rate.y+=this.vertical*bound(force.y,3.4);
      this.contacts(c,l,travel,landing);
      // Only a narrow object leaves a local impression. The floor acts
      // on the whole section. Ease a sliding contact in material space
      // and retain the point of release for the first outward overshoot.
      if(reset){l.focus.set(l.sign*this.x,this.y,this.z);l.local=0;}
      if(l.contact>0){
        const a=reset||l.stress.lengthSq()<.0004?1:1-Math.exp(-57*dt);
        if(l.hand)l.focus.lerp(l.centre,a);
        l.local+=((l.hand?1:0)-l.local)*a;
      }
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
        l.strain.setScalar(0);
        l.strainRate.setScalar(0);
      }
    }else{
      const count=Math.ceil(240*dt), h=dt/count;
      // A quiet band should absorb the tail of a landing, but an
      // instant of zero velocity in a repeated jump isn't rest. Use
      // both extension and rate, normalized by nominal band stiffness.
      const drive=c.fitOffset*c.fitOffset+c.fitRate*c.fitRate/310;
      const settle=9-7.2*smooth(drive,.002,.028);
      const step=h*this.k, loss=1/(1+h*this.damping);
      const shape=h*this.shapeK, drag=1/(1+h*1.16*Math.sqrt(this.shapeK));
      const roll=h*this.rollK, rollDrag=1/(1+h*1.16*Math.sqrt(this.rollK));
      for(let i=0;i<count;i++){
        delta.subVectors(L.move,R.move).multiplyScalar(.078);
        for(const l of this.halves){
          // The underband restrains vertical motion. The forward and
          // lateral modes return on distinct paths after a landing.
          extra.subVectors(l.target,l.move).addScaledVector(delta,-l.sign);
          l.rate.x=(l.rate.x+.94*step*extra.x)*loss;
          // Newton's second law in the moving rib frame:
          // y'' = -a_anchor + F_support/m - (c/m)y' + F_coupling/m.
          // Gravity is balanced at the fitted rest pose. The projected
          // change in its direction shifts l.rest. Below equilibrium
          // the knit carries more load. Above it the knit eases off.
          const extension=l.rest.y-l.move.y;
          const load=smooth(extension,0,this.droop);
          const slack=smooth(-extension,0,this.droop);
          const spring=this.verticalK*(extra.y+extension*(this.lower*load-.185*slack));
          // Twice the specific energy (m²/s²). Keep the first rebound
          // compliant, dissipate the tail and brake exceptional impacts.
          const energy=l.rate.y*l.rate.y+this.verticalK*extension*extension;
          const damping=this.verticalDrag*(1+.12*load-.07*slack)
            +settle*(1-smooth(energy,.002,.017))+2.7*smooth(energy,.22,.60);
          l.rate.y=(l.rate.y+h*spring)/(1+h*damping);
          l.rate.z=(l.rate.z+1.28*step*extra.z)*loss;
          l.move.addScaledVector(l.rate,h);
          // A second, faster deformation mode follows the moving load.
          // On reversal the leading edge still rolls while the anchored
          // edge is already unloading. Static gravity must not pump it.
          const v=l.strainRate, e=l.strain;
          v.y=(v.y+roll*(l.move.y-l.rest.y-e.y))*rollDrag;
          v.x=(v.x+shape*(l.move.x-l.rest.x-e.x))*drag;
          e.y+=v.y*h;
          e.x+=v.x*h;
          const push=l.contact>0 && l.pressure.lengthSq()>l.stress.lengthSq();
          // Critical damping while loaded, free rebound once released.
          const k=push?3600:this.recovery;
          l.stressRate.addScaledVector(l.pressure,h*k).addScaledVector(l.stress,-h*k)
            .multiplyScalar(1/(1+h*(push?120:this.release)));
          l.stress.addScaledVector(l.stressRate,h);
        }
      }
    }
    this.write(L,0,c.support.x);
    this.write(R,12,c.support.y);
    // Track the turn in the moving panel instead of pinning it at the
    // fitted height. Both sides share one continuous fabric surface.
    f[46]=c.panelHeight()+.5*(c.support.x+c.support.y)-.036;
    f[47]=this.x;
    // Round the leading edge by spreading the turn over the entire arc.
    // Store the three weights once, shared by the mesh, probes and replay.
    const grade=smooth(c.depth,.058,.152)*smooth(-g.y,.53,.959);
    const bend=grade*smooth(f[44]+f[45],.018,1.29);
    const loose=grade*smooth(-f[48],.003,.025);
    f[49]=.003*loose+.008*bend;
    f[50]=.041*bend+.007*loose;
    f[51]=.037*bend;
    // The outer knit holds its curved section through the whole stride.
    // Drive the correction from the load envelope, not instantaneous speed.
    // Let it go slowly through changes of direction and yield on contact.
    const moving=smooth(Math.max(this.verticalLoad,Math.abs(c.travel||0)),.028,.38);
    if(reset)this.roundLoad=0;
    else this.roundLoad+=(moving-this.roundLoad)*
      (1-Math.exp(-dt*(moving>this.roundLoad?36:4)));
    f[52]=this.roundLoad*smooth(c.depth,.058,.128)*smooth(-g.y,.26,.80)*
      (1-.87*Math.max(L.contact,R.contact));
    f[53]=.013+c.depth*c.band.x;
    f[54]=c.panelHeight()+.5*(c.support.x+c.support.y)+.005;
    f[55]=0;
    // The fabric is a continuous sling. When inertia carries it across
    // the ribs, spread the turn over the lower panel. Sample the mean
    // motion of the two supported areas, not a camera or an action ID.
    const x=this.x,y=f[40]+.020,z=this.z+.055;
    const across=(f[0]-f[12])*x+(f[1]+f[13])*y+(f[2]+f[14])*z+f[3]+f[15];
    const up=(f[4]-f[16])*x+(f[5]+f[17])*y+(f[6]+f[18])*z+f[7]+f[19];
    f[43]=.013*smooth(Math.abs(across),.032,.066)+.015*(smooth(up,-.046,.046)-.5);
    // Trade the local push under the panel for a broad curve in motion.
    const amount=f[52];
    f[50]*=1-.66*amount;
    f[51]*=1-.55*amount;
    f[52]=0;
    warp(f,this.x,f[54],.103+f[53],delta);
    const lift=delta.y+.5*(c.support.x+c.support.y);
    f[55]=Math.tanh(lift/.039);
    f[52]=amount;
    // Estimate motion against the ribs, before the corrective turn. A
    // camera pan, a whole-body translation or a static fit leaves no ink.
    // The state travels with the recorded pose, including slow replays.
    if(reset || dt>.085 || this.reduceMotion?.matches){
      f[56]=f[57]=0;
    }else{
      const blend=1-Math.exp(-dt*75);
      f[56]+=blend*(clamp((lift-f[58])/dt,-2,2)-f[56]);
      f[57]+=blend*(clamp((delta.z-f[59])/dt,-2,2)-f[57]);
    }
    f[58]=lift;
    f[59]=delta.z;
  }

  // A landing loads the lower sling as the torso loses downward speed.
  // Use the velocity lost over each sample (m/s), never height, a clip
  // identifier or the frame number. An upward launch, uniform descent
  // or pause cannot add an impulse. The two sides still respond separately.
  suspend(c,dt,reset,g){
    const descent=Math.max(0,-(c.fitSpeed||0)-.48);
    if(reset||!this.freeLimit){
      this.downSpeed=descent;
      this.extension=this.recoil=this.slip=0;
    }else{
      const impulse=Math.max(0,this.downSpeed-descent);
      this.downSpeed=descent;
      const freq=this.frequency,k=freq*freq;
      // A loose fit lets the rear of the sling catch up after the top.
      this.recoil-=this.freeFall*bound(impulse,4.4)*smooth(-g.y,.35,.94);
      const count=Math.ceil(dt*240),h=dt/count;
      for(let i=0;i<count;i++){
        const brake=1+.55*smooth(Math.abs(this.extension),this.freeLimit,2.7*this.freeLimit);
        this.recoil=(this.recoil-h*k*this.extension)/(1+h*.903*freq*brake);
        this.extension+=h*this.recoil;
        this.slip+=h*13*(this.extension-this.slip);
      }
    }
    const f=this.field;
    f[48]=this.freeLimit?bound(this.slip,this.freeLimit):0;
  }
  // Interpolate between the free section and its trailing edge. Use
  // the same height for arm/floor contact and the rendered surface.
  liftAt(l){
    const y=bound(l.move.y+this.verticalLag*(l.strain.y+l.rest.y-l.move.y),this.lift);
    const taut=this.pitch*this.tensionAt(l);
    // Tension limits upward travel monotonically, including at full stretch.
    return y>0 ? y+taut*(bound(y,.004)-y) : y;
  }

  // A hard swing draws the cloth taut across the ribs. Share the
  // available stretch between shear and projection. Keep both the
  // pressure probes and the surface on the same bounded displacement.
  tensionAt(l){
    return smooth(Math.abs(l.strain.x)+Math.abs(l.strain.y),.032,.089);
  }

  reachAt(l,taut=this.tensionAt(l)){
    return bound(l.move.z,this.reach*(1-(l.move.z>0 ? .55*taut : 0)));
  }

  contacts(c,l,travel,landing){
    const sign=l.sign;
    l.pressure.setScalar(0);
    l.contact=0;
    l.hand=false;
    spot.setScalar(0);
    let total=0;
    const x=sign*this.x+c.u.uDrift.value, y=this.y+travel;
    const z=this.z;
    predicted.set(bound(l.move.x,this.sway),this.liftAt(l),this.reachAt(l));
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
      let best=0, weight=0;
      patch.setScalar(0);
      centroid.setScalar(0);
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
        // Blend at the near edge too. A purely quadratic weight
        // flips the dominant sample when a narrow sleeve moves one
        // row at a time, especially at a low update rate.
        const w=depth*(depth+.025);
        patch.addScaledVector(force,w/force.length());
        centroid.x+=w*sign*v.x;
        centroid.y+=w*v.y;
        centroid.z+=w*v.z;
        weight+=w;
        best=Math.max(depth,best);
      }
      if(best>0){
        const t=clamp(best/(.028+.014*this.size),0,1);
        l.pressure.addScaledVector(patch.normalize(),t*t);
        spot.addScaledVector(centroid,t*t/weight);
        total+=t*t;
        l.contact=Math.max(t,l.contact);
      }
    }
    if(total>0){
      l.pressure.setLength(l.contact);
      l.centre.copy(spot).multiplyScalar(1/total);
      l.centre.x+=c.u.uDrift.value;
      l.centre.y+=travel;
      l.hand=true;
    }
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
    l.hand=false;
    l.pressure.copy(n).multiplyScalar(t);
  }

  // Normal compression, transverse relief. The three principal stretches
  // multiply to one *before* the outer cloth is pinned. Store only the
  // displacement gradient and offset, in three rows per side.
  write(l,o,travel=0){
    const f=this.field, m=l.move;
    const rebound=!l.contact && l.stress.dot(l.axis)<0;
    const stress=Math.min(1,l.stress.length())*(rebound?-1:1);
    normal.copy(l.stress).normalize();
    if(rebound)normal.negate();
    const {x,y,z}=normal;
    const amount=stress*(.17+.09*this.size)*this.elasticity;
    const a=1-amount, b=1/Math.sqrt(a), d=a-b;
    const tension=this.tensionAt(l);
    const dz=this.reachAt(l,tension);
    const taut=tension*smooth(m.z,.002,.024);
    const reach=1+dz*4.2, across=1/Math.sqrt(reach);
    const side=Math.tanh(l.strain.x/.044)*this.strength;
    const rise=Math.tanh(l.strain.y/.036)*this.strength;
    // Side support lets the free edge roll out a little under a broad
    // front load. No extra projection is added on an ordinary stride.
    const spread=.0065*stress*this.elasticity*z*z;
    const tx=bound(m.x+this.lag*(l.strain.x+l.rest.x-m.x),this.sway)+l.sign*(.13*dz+.007*rise+spread);
    // The anchored yoke limits upward travel when the band rides up.
    // Load the free edge in depth instead of bunching it at the collar.
    const ty=this.liftAt(l);
    const cap=Math.max(0,ty)*smooth(travel,-.006,.031);
    const push=(.012+.008*this.size)*stress*this.elasticity;
    const j=o===0?24:32;
    f[j]=l.focus.x; f[j+1]=l.focus.y; f[j+2]=l.focus.z;
    f[j+3]=1/(FOCUS_RADIUS*FOCUS_RADIUS);
    const slope=smooth(l.focus.y-this.y,0,.05);
    const load=-push*l.local*(.77+.12*this.size+.15*slope);
    f[j+4]=load*x; f[j+5]=load*y; f[j+6]=load*z;
    f[j+7]=Math.abs(load);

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
    // The band and straps restrict vertical expansion. Redirect some
    // of the transverse stretch along the free horizontal axis. For a
    // front load it widens the panel. A side load rounds it in depth.
    // The two tangents u and n×u have equal length. Their stretches
    // are reciprocal so the determinant stays one, even for an oblique
    // load. Both terms vanish continuously for a purely vertical force.
    if(amount){
      const h=x*x+z*z, alpha=.41*amount, u=b*alpha, v=u/(1+alpha*h);
      const p=-y*x,q=-y*z;
      const xx=u*z*z-v*p*p, xy=-v*p*h, xz=-u*x*z-v*p*q;
      const yy=-v*h*h, yz=-v*h*q, zz=u*x*x-v*q*q;
      f[o]+=xx*across;
      f[o+1]+=xy*across;
      f[o+2]+=xz*reach;
      f[o+4]+=xy*across;
      f[o+5]+=yy*across;
      f[o+6]+=yz*reach;
      f[o+8]+=xz*across;
      f[o+9]+=yz*across;
      f[o+10]+=zz*reach;
    }
    // A shear, determinant one. Tissue near the rib attachment follows
    // the band first. The outer edge travels further, then rolls back.
    // Multiplying on the left keeps the normal response under pressure.
    // As the support brakes, the lower turn continues briefly. Share
    // the weight between both rib anchors. A contact takes up that slack.
    const loadShare=this.give*smooth(-ty-travel,.006,.055)*(1-l.contact);
    f[44+(o===0?0:1)]=loadShare*this.turn;
    const slack=this.turn*smooth(-ty-travel,.001,.043)*(1-l.contact);
    const sx=tx*2.8, sy=ty*(2.8-2.42*slack)-cap*3.6-.082*(1-slack)*loadShare;
    for(let i=0;i<3;i++){
      const depth=f[o+8+i]+(i===2?1:0);
      f[o+i]+=sx*depth;
      f[o+4+i]+=sy*depth;
    }
    // Spread during compression, narrow while stretching. Opposite
    // changes of section on a lateral turn preserve volume on each side.
    const width=1+.095*rise+.104*l.sign*side-.015*loadShare;
    const height=1-(.125-.102*taut)*rise-.026*l.sign*side-(.023-.011*this.turn)*loadShare;
    const depth=1/(width*height);
    for(let i=0;i<3;i++){
      f[o+i]*=width;
      f[o+4+i]*=height;
      f[o+8+i]*=depth;
    }
    f[o]+=width-1; f[o+5]+=height-1; f[o+10]+=depth-1;
    // Roll over the support. As the front rises, the upper curve
    // retreats before the lower one, keeping the shoulder seam open.
    const roll=-cap*(8.5-3*taut)-.089*rise-.081*this.pitch*tension-(.155-.146*slack)*loadShare;
    const tail=-.20*side;
    for(let i=0;i<3;i++){
      const vertical=f[o+4+i]+(i===1?1:0);
      f[o+i]+=tail*vertical;
      f[o+8+i]+=roll*vertical;
    }
    f[o+3]=tx-push*x;
    f[o+7]=ty-.47*cap-push*y-.005*slack;
    f[o+11]=dz+(.29-.28*taut)*cap-push*z;
    for(let i=o;i<o+12;i+=4)f[i+3]-=f[i]*l.sign*this.x+f[i+1]*this.y+f[i+2]*this.z;
  }
}

// Evaluate in fitted coordinates. This keeps the inverse for a hand
// probe independent of the high/low LOD and the width of a particular
// player's armhole. The same smooth weights are differentiated below.
// The radial kernel integrates to zero on a flat disc. The material
// displaced at the centre feeds the surrounding rim, with zero slope
// at the boundary. Evaluate exactly the same patch in the vertex shader.
function dent(f,j,x,y,z,out,scale){
  if(!scale||f[j+7]<.00001)return;
  const u=((x-f[j])**2+(y-f[j+1])**2+(z-f[j+2])**2)*f[j+3];
  if(u>=1)return;
  const v=scale*(1-u)*(1-u)*(1-4*u);
  out.x+=v*f[j+4];out.y+=v*f[j+5];out.z+=v*f[j+6];
}
function warp(f,x,y,z,out){
  // Carry the contact patch down with the fitted panel so a low cut
  // still yields at its widest point. The hem and collar stay anchored.
  const hang=.52*clamp(1.207-f[46],0,.065);
  const w=smooth(z,.035,.139)*(1-smooth(Math.abs(x),.084,.195))*
    smooth(y+hang,1.055,1.232)*(1-smooth(y,1.263,1.378));
  const l=smooth(x,-.052,.052)*w, r=w-l;
  out.set(
    l*(f[0]*x+f[1]*y+f[2]*z+f[3])+r*(f[12]*x+f[13]*y+f[14]*z+f[15]),
    l*(f[4]*x+f[5]*y+f[6]*z+f[7])+r*(f[16]*x+f[17]*y+f[18]*z+f[19]),
    l*(f[8]*x+f[9]*y+f[10]*z+f[11])+r*(f[20]*x+f[21]*y+f[22]*z+f[23]));
  dent(f,24,x,y,z,out,l);
  dent(f,32,x,y,z,out,r);
  // The side seam's smoothstep has maximum slope 1.5/.111.
  // Limit the raw (unmasked) displacement before that gradient can
  // reverse the panel. The first 42 mm and its derivative are untouched.
  if(w>0){
    const excess=Math.abs(out.x)/w-.042;
    if(excess>0)out.x=Math.sign(out.x)*w*(.042+excess/(1+excess/.012));
  }
  if(f[44] || f[45]){
    const cy=(y-f[46])/.137, cx=(Math.hypot(x,.032)-f[47])/.114;
    const spread=Math.max(0,1-cy*cy-cx*cx);
    const pad=spread*spread*(l*f[44]+r*f[45]);
    out.z+=.002*pad;
    out.y-=.004*pad;
  }
  // Stretch in depth is limited by the front binding. Apply this
  // before gravity is resolved in the leaning torso, so reaching for
  // the ball is still free to rotate the whole panel forward.
  if(out.z>.004){
    const extra=out.z-.004;
    const room=.009+.035*f[41];
    out.z=.004+extra/(1+extra/room);
  }
  if(f[41]){
    const h=(y-f[40])/.116;
    const mask=f[41]*smooth(z,.035,.125)*(1-smooth(Math.abs(x),.082,.172));
    const q=mask*Math.max(0,1-h*h)**2;
    const u=2*smooth(x,-.105,.105)-1, side=u*f[42];
    const centre=Math.max(0,1-(x/.071)**2);
    const upper=mask*smooth(y,f[40]-.026,f[40]+.085)*(1-smooth(y,1.263,1.378));
    out.x+=q*(.005*u-.004*f[42]);
    out.y+=q*(-.021+.009*side+.031*h-.85*f[43]);
    out.z+=q*(-.016+.018*h+f[43]-.012*centre*centre)+upper*(.014-.004*side);
  }
  // Transport the whole lower arc after the volume-preserving roll.
  // The elastic hem and yoke remain fixed. The broad plateau extends
  // below the turning point, so the fabric cannot fold into a tip.
  if(f[48]||f[49]){
    const Y=y+out.y,Z=z+out.z;
    const w=(1-smooth(Math.abs(x),.106,.193))*smooth(Y,.956,1.077)*(1-smooth(Y,1.284,1.377));
    const v=smooth(Z,.114,.28), roll=v*(1-v);
    out.y+=w*(f[48]*smooth(Z,.035,.098)-f[51]*roll);
    out.z+=w*(f[50]*roll-f[49]*v);
  }
  if(f[52]>0 && z>.103){
    // Use the fitted material coordinates so the turn moves with the
    // fabric. Broaden both shoulders of the arc, easing the leading
    // edge back slightly. The rib anchor and printed centre stay smooth.
    const span=f[53], t=clamp((z-.103)/span,0,1);
    const a=1-smooth(Math.abs(x),.090,.189);
    const h=y-f[54],gate=1-smooth(Math.abs(h),.098,.139);
    const amt=f[52]*a*gate*t*t;
    const side=Math.tanh(15*h)*f[55];
    out.z+=span*amt*(.106*(1-t)-.065-.077*side);
    out.y+=amt*(h*(.080+.065*side)-.0027-.0026*f[55]);
  }
  return out;
}
const displacement=V(), probe=V(), residual=V();
const dx=V(),dy=V(),dz=V(),cofactor=V();
export function fitVolume(c,p,inverse=false){
  const {x,y,z}=p;
  if(!c.volume || z<=.035 || y<=.956 || y>=1.378 || Math.abs(x)>=.195)return p;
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
uniform vec4 uVolume[${VOLUME_SIZE/4}];
void pressureFit(vec3 p,vec4 centre,vec4 load,inout vec3 move,inout mat3 grad){
  if(load.w<.00001)return;
  vec3 r=p-centre.xyz;
  float u=dot(r,r)*centre.w;
  if(u>=1.)return;
  move+=load.xyz*((1.-u)*(1.-u)*(1.-4.*u));
  vec3 slope=r*(centre.w*12.*(1.-u)*(2.*u-1.));
  grad[0]+=slope*load.x;grad[1]+=slope*load.y;grad[2]+=slope*load.z;
}
// Diagonal coordinates of the knit relative to the rib frame.
// The cofactor of the full Jacobian also includes the derivatives of
// the fixed edges and left/right interpolation at the sternum.
void softFit(inout vec3 p, inout vec3 n){
  if(p.z<=.035 || p.y<=.956 || p.y>=1.378 || abs(p.x)>=.195)return;
  vec3 rest=p;
  float oldX=p.x;
  vec4 span=vec4(.111,.177,.115,.104);
  float offset=.52*clamp(1.207-uVolume[11].z,0.,.065);
  vec4 u=clamp(vec4(.195-abs(p.x),p.y+offset-1.055,1.378-p.y,p.z-.035)/span,0.,1.);
  vec4 w=u*u*(3.-2.*u), dw=6.*u*(1.-u)/span;
  float m=w.x*w.y*w.z*w.w;
  vec3 dm=vec3(-sign(p.x)*dw.x*w.y*w.z*w.w,
      w.x*(dw.y*w.z-w.y*dw.z)*w.w,w.x*w.y*w.z*dw.w);
  float s=clamp((p.x+.052)/.104,0.,1.), blend=s*s*(3.-2.*s);
  mat3 l=mat3(uVolume[0].xyz,uVolume[1].xyz,uVolume[2].xyz);
  mat3 r=mat3(uVolume[3].xyz,uVolume[4].xyz,uVolume[5].xyz);
  vec3 a=p*l+vec3(uVolume[0].w,uVolume[1].w,uVolume[2].w);
  vec3 b=p*r+vec3(uVolume[3].w,uVolume[4].w,uVolume[5].w);
  pressureFit(p,uVolume[6],uVolume[7],a,l);
  pressureFit(p,uVolume[8],uVolume[9],b,r);
  vec3 d=mix(b,a,blend);
  float dx=max(0.,abs(d.x)-.042);
  float gain=1./(1.+dx/.012);
  d.x-=sign(d.x)*dx*(1.-gain);
  mat3 j=mat3(1.)+m*(blend*l+(1.-blend)*r);
  vec3 seam=(a-b)*(m*6.*s*(1.-s)/.104);
  j[0].x+=seam.x;j[1].x+=seam.y;j[2].x+=seam.z;
  vec3 ex=vec3(1.,0.,0.);
  j[0]=ex+(j[0]-ex)*(gain*gain);
  // Columns are the gradients of the three outputs (J transposed).
  j[0]+=d.x*dm;j[1]+=d.y*dm;j[2]+=d.z*dm;
  vec4 tuck=uVolume[11];
  if(tuck.x+tuck.y>0.){
    float root=length(vec2(p.x,.032));
    float cx=(root-tuck.w)/.114,cy=(p.y-tuck.z)/.137;
    float radius=max(0.,1.-cx*cx-cy*cy);
    float load=mix(tuck.y,tuck.x,blend);
    float pad=load*radius*radius;
    vec3 grad=vec3(-4.*load*radius*cx*p.x/(.114*root)
        +(tuck.x-tuck.y)*6.*s*(1.-s)*radius*radius/.104,-4.*load*radius*cy/.137,0.);
    d.yz+=vec2(-.004,.002)*pad;
    j[1]-=.004*(pad*dm+m*grad);
    j[2]+=.002*(pad*dm+m*grad);
  }
  float push=max(m*d.z-.004,0.);
  float stretch=1./(1.+push/(.009+.035*uVolume[10].y));
  vec3 ez=vec3(0.,0.,1.);
  j[2]=ez+(j[2]-ez)*(stretch*stretch);
  vec4 hang=uVolume[10];
  if(hang.y!=0.){
    float h=(p.y-hang.x)/.116;
    float core=max(0.,1.-h*h);
    vec3 len=vec3(.090,.090,.210);
    vec3 uv=clamp(vec3(.172-abs(p.x),p.z-.035,p.x+.105)/len,0.,1.);
    vec3 t=uv*uv*(3.-2.*uv),dt=6.*uv*(1.-uv)/len;
    float mask=t.x*t.y*hang.y;
    vec3 slope=hang.y*vec3(-sign(p.x)*dt.x*t.y,0.,t.x*dt.y);
    float q=core*core*mask;
    vec3 g=core*core*slope;
    g.y=-4.*h*core*mask/.116;
    float across=2.*t.z-1.,side=across*hang.z;
    float centre=max(0.,1.-p.x*p.x/(.071*.071));
    vec3 drift=vec3(.005*across-.004*hang.z,-.021+.009*side+.031*h-.85*hang.w,
        -.016+.018*h+hang.w-.012*centre*centre);
    j[0]+=g*drift.x;j[0].x+=q*.010*dt.z;
    j[1]+=g*drift.y;j[1].xy+=q*vec2(.018*dt.z*hang.z,.031/.116);
    j[2]+=g*drift.z;j[2].xy+=q*vec2(.048*centre*p.x/(.071*.071),.018/.116);
    // Carry the upper arc into the anchored yoke as the bottom rolls.
    float v=clamp((p.y-hang.x+.026)/.111,0.,1.);
    float ledge=v*v*(3.-2.*v),upper=ledge*w.z,depth=.014-.004*side;
    j[2]+=depth*upper*slope;
    j[2].x-=.008*dt.z*hang.z*mask*upper;
    j[2].y+=depth*mask*(6.*v*(1.-v)*w.z/.111-ledge*dw.z);
    p+=q*drift;
    p.z+=mask*upper*depth;
  }
  p+=m*d;
  p.z-=push*(1.-stretch);
  vec4 sling=uVolume[12];
  if(sling.x!=0.||sling.y>0.){
    vec4 band=vec4(.121,.093,.063,.087);
    vec4 t=clamp(vec4(p.y-.956,1.377-p.y,p.z-.035,.193-abs(oldX))/band,0.,1.);
    vec4 a=t*t*(3.-2.*t),b=6.*t*(1.-t)/band;
    float w=a.x*a.y*a.w;
    float h=clamp((p.z-.114)/.166,0.,1.);
    float v=h*h*(3.-2.*h), roll=v*(1.-v);
    vec3 dv=6.*h*(1.-h)/.166*j[2];
    vec3 grad=(b.x*a.y-a.x*b.y)*a.w*j[1]-sign(oldX)*a.x*a.y*b.w*ex;
    vec2 shift=vec2(sling.x*a.z-sling.w*roll,sling.z*roll-sling.y*v);
    j[1]+=shift.x*grad+w*(sling.x*b.z*j[2]-sling.w*(1.-2.*v)*dv);
    j[2]+=shift.y*grad+w*(sling.z*(1.-2.*v)-sling.y)*dv;
    p.yz+=w*shift;
  }
  vec4 turn=uVolume[13];
  if(turn.x>0. && rest.z>.103){
    float h=rest.y-turn.z;
    vec2 len=vec2(.099,.041);
    vec2 s=clamp((vec2(.189,.139)-abs(vec2(rest.x,h)))/len,0.,1.);
    vec2 m=s*s*(3.-2.*s), dm=-sign(vec2(rest.x,h))*6.*s*(1.-s)/len;
    float t=clamp((rest.z-.103)/turn.y,0.,1.), dt=t<1.?1./turn.y:0.;
    float w=turn.x*m.x*m.y,amt=w*t*t;
    vec3 g=vec3(dm*m.yx*turn.x*t*t,2.*w*t*dt);
    float arc=tanh(15.*h),side=turn.w*arc,slope=15.*turn.w*(1.-arc*arc);
    float k=.080+.065*side;
    vec2 shift=vec2(h*k-.0027-.0026*turn.w,turn.y*(.106*(1.-t)-.065-.077*side));
    p.yz+=amt*shift;
    j[1]+=g*shift.x;j[1].y+=amt*(k+.065*h*slope);
    j[2]+=g*shift.y;j[2].yz-=amt*turn.y*vec2(.077*slope,.106*dt);
  }
  n=normalize(vec3(dot(cross(j[1],j[2]),n),dot(cross(j[2],j[0]),n),dot(cross(j[0],j[1]),n)));
}
`;
