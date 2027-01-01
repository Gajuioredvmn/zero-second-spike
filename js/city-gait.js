// The pavement has a known height. A pedestrian can roll over a planted
// shoe and let the pelvis rise between steps, with no ready-stance offset.
// Distances are in metres, cadence in complete left/right cycles per second.
import {Quaternion,Vector3} from './vendor/three.module.min.js';
import {fitAnkle} from './joint-limits.js';
import {CLIP, sample, mix, newPose} from './motion.js';

const tau=2*Math.PI, X=new Vector3(1,0,0), Y=new Vector3(0,1,0);
const sat=x=>Math.max(0,Math.min(1,x));
const blend=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t);};
const degree=Math.PI/180;
// Endpoint tangents are distances per unit of the segment, so the
// takeoff and touchdown velocities agree with the planted shoe.
function hermite(t,p,q,a,b){
  return p+t*(a+t*(3*(q-p)-2*a-b+t*(2*(p-q)+a+b)));
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const foot=()=>({goal:new Vector3(),dir:new Vector3(),q:new Quaternion(),pin:false});

export class CityGait {
  constructor(a,nature) {
    // A habitual weight-bearing side, consistent even on re-entry. No
    // random switches during a step or in the middle of a conversation.
    let id=a.p.d.no||0;
    for(const letter of a.p.key)id=(id*31+letter.charCodeAt(0))>>>0;
    this.side=a.left?-1:id%2?1:-1;
    this.sway=.85+(id%11)*.027;
    this.energy=['hot','sunny','fierce','prank'].includes(nature)?1:
      ['shy','gentle','dreamy','stoic'].includes(nature)?.15:.54;
    this.offset=(id%79)*.079;
    this.tempo=.97+.071*((id>>>6)%43)/42;
    this.start=((id>>>2)%29)/29;
    this.upper=new Vector3();
    this.lower=new Vector3();
    this.align=new Quaternion();
    this.flat=new Quaternion();
    this.axis=new Vector3();
    this.aim=new Vector3();
    this.feet=[foot(),foot()];
    this.pitch=new Quaternion();
    this.contact=new Vector3();
    this.normal=new Vector3();
    this.hipFrame=new Quaternion();
    this.out=new Vector3();
    this.hipWidth=[.179,.179];
    this.runPose=newPose();
    this.returnPose=newPose();
    this.a=a;
    this.reset();
  }
  reset() {
    this.v=0;
    this.armRun=0;
    this.phase=this.start;
    this.moving=false;
    this.lastLift=null;
    this.quiet=1;
    for(const f of this.feet)f.pin=false;
  }
  cycle(S,idle,v,dt){
    const a=this.a,p=a.p;
    const change=v>this.v?17:22;
    this.v+=(v-this.v)*(1-Math.exp(-dt*change));
    if(this.v<.024 && v<.024)this.v=0;
    const speed=this.v/a.s, run=this.run=smooth(1.68,2.67,speed);
    // Elbows open over several frames when braking. A hard switch to
    // the walking clip would throw a hand across the hip in one step.
    this.armRun+=(run-this.armRun)*(1-Math.exp(-dt*(run>this.armRun?17:12)));
    if(Math.abs(this.armRun-run)<.002)this.armRun=run;
    // Shorter legs take a little-and-often step. A long footfall followed
    // by a straight trailing knee would snap at toe-off on a fast walk.
    const walk=.54+.352*Math.min(2,speed);
    const cadence=blend(walk,1.22+.096*Math.min(5.8,speed),run);
    const preferred=cadence*blend(.97+.058*a.seed,this.tempo,run);
    this.drive=smooth(2.12,5.55,speed);
    const minWalk=this.v/(a.leg*1.755);
    const walking=.5*(preferred+minWalk+Math.hypot(.056,preferred-minWalk));
    this.rate=blend(walking,preferred,run);
    const weight=this.weight=smooth(0,.86,speed);
    // A forward shoe should never reach farther than the leg supports.
    const support=Math.min(.375-.024*speed,.701*a.s*this.rate/Math.max(.1,this.v));
    this.stance=blend(.596-.045*weight,support,run);
    this.moving=this.moving?speed>.075:speed>.15;
    this.bearing(S,dt);
    S.pavement=true;
    S.yaw=p.yaw;
    S.yr=18;
    S.half=.076;
    a.mov=this.moving;
    a.back=false;
    if(!this.moving){
      S.u=S.l=idle;
      S.stand=true;
      return;
    }
    this.phase=(this.phase+dt*this.rate)%1;
    a.ph=this.phase;
    S.loco=true;
    const twist=Math.cos(tau*(this.phase+.095));
    const strength=run*(.6+.4*this.drive);
    S.pitch+=(6.5+this.energy*1.5+this.drive*9.7)*run;
    (S.add??=[]).push([0,0,0,-5*twist*strength],
      [1,0,0,3.2*twist*strength],[2,0,0,2.5*twist*strength],[3,0,0,2*twist*strength],
      [4,-7.1*strength,0,-twist*strength],[5,-10.5*strength,0,-2*twist*strength]);
    S.pr=this.rate;
    S.dx=v>.01?p.vx/v:Math.sin(p.yaw);
    S.dz=v>.01?p.vz/v:Math.cos(p.yaw);
    S.ss=this.v/(this.rate*CLIP.walk.v);
    // Heel strikes in the two recordings are at different source frames.
    // Keep the opposite arm coming forward as the pace changes.
    S.u=S.l={c:CLIP.walk,t:(this.phase+.221)*CLIP.walk.dur,m:false};
    this.idle=idle;
  }
  // Weight rests over one leg at a time. The ankles stay put while
  // pelvis, shoulders and wrists counterbalance the small lateral shift.
  bearing(S,dt){
    const a=this.a,c=a.c;
    const b=c.apparel&&c.u.uBlouse.value;
    // The base kit already accounts for the measured sleeve. Add the
    // volume of the actual street cut, including the width of the cuff.
    c.armPad=b ? .006+b.w*.9+(b.z>.18 ? .0035+.39*b.w : 0) : .007;
    const t=a.t,sg=this.side, e=this.energy;
    const q=a.card,now=a.m.t,chat=q&&now>=q.t0-.18&&now<q.t0+q.T;
    this.quiet+=((chat?0:1)-this.quiet)*(1-Math.exp(-dt*10));
    const w=1-smooth(.045,.97,this.v/a.s), k=w*this.quiet;
    const breathe=Math.sin(t*(1.37+.34*e)+this.offset);
    const stand=w*sg*this.sway*(.78+.22*Math.sin(.73*t+this.offset));
    const r=stand*(.4+.6*this.quiet);
    this.lean=.023*r;
    if(k<.002)return;
    const f=2.25+2*e;
    const raise=(a.c.apparel?1:.68)*k;
    (S.add??=[]).push([1,0,1.22*r,-1.8*r],[3,-.58*breathe*k,.6*r,-1.5*r],
      [4,.44*breathe*k,-.58*r,1.28*r],[5,.34*breathe*k,-.71*r,1.7*r]);
    for(const sd of [1,-1]){
      const j=sd>0?7:14, w=sd===sg?1:-1;
      // The free arm settles a little forward; the other trails.
      S.add.push([j-1,0,sd*(.66*breathe-1.35*w)*k],
        [j,(-f*w-1.52*breathe)*raise,sd*(w*1.25-1.92)*raise,.57*r],
        [j+1,(-2.1-.72*w-.93*breathe)*raise,0,-sd*(3.9+2.5*w)*raise]);
    }
  }
  // The wrist damper can pull a trailing sleeve back into a raised hip.
  // Recheck the fitted arm after smoothing. Swing the bone without
  // detaching the wrist or pushing the whole person off the walking line.
  // Near the side seam a fingertip must pass *around* the folded edge.
  // A closest-triangle normal alone can point back into a pleat. Guide
  // the swing from the shoulder using the outside of each trouser leg.
  passHip(j) {
    const c=this.a.c,sd=j===7?1:-1,h=sd>0?0:1;
    const s=c.scale,hip=c.wp[0],rot=c.wq[0],q=this.contact;
    if(this.rings!==c.garment && c.garment) {
      this.rings=c.garment;
      for(let k=0;k<2;k++){
        const side=k?-1:1,ring=k?c.garment.right:c.garment.left;
        let crest=0;
        for(let i=0;i<=14;i++){
          const y=.70+i*.0125;
          crest=Math.max(crest,Math.abs(ring.centre(y))+ring.read(side,y,0));
        }
        this.hipWidth[k]=crest;
      }
    }
    const cut=c.apparel&&c.u.uTrouser.value;
    const ease=cut?Math.min(.017,cut.w*.77+.003):.001;
    const knee=c.wp[h?25:21],thigh=c.wp[h?24:20];
    q.subVectors(knee,thigh).applyQuaternion(this.hipFrame.copy(rot).invert()).divideScalar(s);
    // Include the raised and abducted thigh as the outside leg passes
    // the resting hand. Ease into that clearance before meeting the seam.
    const outside=Math.max(0,sd*q.x);
    const w=this.hipWidth[h]+ease+.014+Math.min(.018,outside*.24);
    const local=this.hipFrame;
    q.subVectors(c.wp[j+2],hip).applyQuaternion(local).divideScalar(s);
    if(q.y>.18 || sd*q.x>w+.146 || Math.abs(q.z)>.34)return;
    const hand=c.handPieces(h);
    let push=0;
    for(let i=0;i<=19;i++){
      if(i>14&&i<19)continue;
      q.subVectors(hand.b[i],hip).applyQuaternion(local).divideScalar(s);
      const side=sd*q.x;
      if(side<.056 || side>w+.044 || q.y>.09 || q.y<-.368 || Math.abs(q.z)>.185)continue;
      const f=(1-smooth(-.065,.09,q.y))*smooth(-.368,-.211,q.y);
      const depth=q.z+.018;
      const outer=w-2.3*depth*depth;
      const d=outer+hand.r[i]/s-side;
      if(d>0)push=Math.max(push,d*f);
    }
    if(push>.00005){
      const n=this.out.set(sd*push*s*1.08,0,0).applyQuaternion(rot);
      c.swing(j,j+5,c.wp[j+2],n);
    }
  }
  spaceArms(strideOnly){
    const c=this.a.c,wp=c.wp,q=this.contact,n=this.normal;
    for(let j=7;j<=14;j+=7){
      // The finger pieces have already been curled to the current hand.
      // This is also the final thigh and forearm clearance for a stride.
      this.passHip(j);
      if(strideOnly)c.offBody(j===7?0:1);
      for(let k=0;k<3;k++){
        let changed=false;
        for(let i=3;i<=10;i++){
          const b=i>5?j+1:j,u=(i>5?i-5:i)/5;
          q.lerpVectors(wp[b],wp[b+1],u);
          const radius=c.armRadius(b,u);
          if(c.outOf(q,radius,n) && n.lengthSq()>1e-8){
            n.multiplyScalar(1.07);
            c.swing(b,j+5,q,n);
            changed=true;
          }
        }
        if(!changed)break;
        this.passHip(j);
      }
    }
  }
  sampleUpper(T,offset=0) {
    if(!this.moving)return;
    const Q=this.runPose;
    if(this.armRun>0){
      // A runner reaches the opposite arm forward in flight, before
      // landing. The source clip has a strong leading side. Mix in the
      // opposite stride half a cycle later so both arms get a backswing.
      const t=this.phase+.384-offset*this.rate;
      sample(CLIP.run,t*CLIP.run.dur,Q,false);
      sample(CLIP.run,(t+.5)*CLIP.run.dur,this.returnPose,true);
      mix(Q,Q,this.returnPose,.45);
      // Do not carry the walking clip's lateral hip sway into a sprint.
      Q.p[0]*=.85;Q.p[2]*=.38;
      mix(T,T,Q,this.armRun);
    }
    if(this.weight<1) {
      const idle=this.idle;
      sample(idle.c,idle.t-offset,Q,idle.m);
      mix(T,T,Q,1-this.weight);
    }
  }
  // Swing about the shoulder and elbow in the runner's frame. Both
  // rotations carry all five fingers and keep the original bone lengths.
  pointArm(j,end,dir,weight){
    const {wp,wq}=this.a.c,origin=wp[j];
    const old=this.axis.subVectors(wp[j+1],origin).normalize();
    const q=this.align.setFromUnitVectors(old,dir);
    if(weight<1)q.slerp(this.flat,1-weight);
    for(let i=j;i<=end;i++){
      wq[i].premultiply(q);
      if(i>j)wp[i].sub(origin).applyQuaternion(q).add(origin);
    }
  }
  pump(S){
    const a=this.a,c=a.c,w=this.armRun*this.weight;
    if(w<.002||S.solo||S.re||S.hold||S.ik)return;
    const stride=Math.cos(tau*(this.phase+.072));
    const speed=this.drive;
    const arc=19+12*speed+this.energy*2;
    for(let k=0;k<2;k++){
      const sd=k?-1:1,j=k?14:7;
      const u=-sd*stride;
      const bend=90+9*u+this.energy*4-3*speed;
      const sh=(-14+arc*u+sd*this.side*1.7)*degree;
      const fore=sh+bend*degree;
      // Bring the trailing hand past the seam on a broad arc. Waiting
      // for the collision pass would kink the elbow at the reversal.
      const room=smooth(-.24,.91,-u);
      const upper=this.upper.set(sd*(.222-.06*u+.046*room),-Math.cos(sh),Math.sin(sh))
        .normalize().applyQuaternion(c.rootQ);
      const lower=this.lower.set(sd*(-.124-.15*u+.166*room),-Math.cos(fore),Math.sin(fore))
        .normalize().applyQuaternion(c.rootQ);
      this.pointArm(j,j+5,upper,w);
      this.pointArm(j+1,j+5,lower,w);
      a.setHand(sd,lower,this.aim.set(-sd,-.14,.05).applyQuaternion(c.rootQ),w,.64+.24*speed);
    }
  }
  // The foot trails until the heel recovers, then the knee carries the
  // shank through before the shoe unfolds and sweeps BACK into contact.
  runFoot(u,stance,stride,h){
    const s=this.a.s,d=this.drive;
    const front=s*(.171+.04*d),back=front-stride*h;
    if(stance)return front-u*stride*h;
    const tail=-s*(.494+.127*d),pass=-s*(.095+.065*d),lead=front+s*(.054+.043*d);
    const v=-stride*(1-h);
    if(u<.19)return hermite(u/.19,back,tail,v*.19,0);
    if(u<.59)return hermite((u-.19)/.40,tail,pass,0,s*.69);
    if(u<.874)return hermite((u-.59)/.284,pass,lead,s*.49,0);
    return hermite((u-.874)/.126,lead,front,0,v*.126);
  }
  // The shoe rolls from the heel to the forefoot. The support point is
  // locked in world space until liftoff. During swing a Hermite curve
  // joins both planted velocities with a lifted heel and a passing knee.
  plant(f,dt){
    const a=this.a, p=a.p, foot=this.feet[f.i], sd=f.side, s=a.s;
    const r=this.run,w=this.weight,h=this.stance, phase=(this.phase+f.i*.5)%1;
    const stance=phase<h, u=stance?phase/h:(phase-h)/(1-h);
    const yaw=a.yaw, cy=Math.cos(yaw), sy=Math.sin(yaw);
    const stride=this.v/this.rate;
    const swing=Math.sin(Math.PI*u);
    const gait=stance?.5*h-phase:
      h*(u*u*(3-2*u)-.5)-(1-h)*u*(1-u)*(1-2*u);
    const push=blend(.67,.83,r), heel=blend(.20,.067,r);
    const angle=w*smooth(.025,1,Math.sqrt(this.v/s))*(stance
      ? push*smooth(.58,1,u)-heel*(1-smooth(0,.24,u))
      : push+.25*smooth(0,.19,u)+.28*r*smooth(0,.25,u)
        -(push+.25+.28*r+heel)*smooth(.18+.045*r,.865-.118*r,u));
    const splay=sd*blend(.136,.043,w);
    const dx=sd*s*blend(.121,blend(.083,.058,r),w);
    const walkZ=blend((a.seed<.5?sd:-sd)*.039*s-.047*s,-s*blend(.014,.076,smooth(.18,1.32,this.v/s)),w)+stride*gait;
    const dz=blend(walkZ,this.runFoot(u,stance,stride,h),r);
    let x=p.x+cy*dx+sy*dz,z=p.z-sy*dx+cy*dz,yawFoot=yaw+splay;
    if(stance && this.moving){
      if(!foot.pin){
        foot.x=x;foot.z=z;foot.yaw=yawFoot;
        if(this.v>.48 && phase<.15 && a.onStep) {
          f.pos.set(x,0,z);
          a.onStep(this.v,f.pos);
        }
      }
      const error=Math.hypot(foot.x-x,foot.z-z);
      const release=smooth(.034*s,.158*s,error);
      const k=1-Math.exp(-dt*32*release);
      foot.x=blend(foot.x,x,k);foot.z=blend(foot.z,z,k);
      foot.yaw+=wrap(yawFoot-foot.yaw)*Math.max(k,smooth(.14,.47,Math.abs(wrap(yawFoot-foot.yaw))));
      const lock=w*(1-smooth(.69,1,u));
      x=blend(x,foot.x,lock);z=blend(z,foot.z,lock);yawFoot+=lock*wrap(foot.yaw-yawFoot);
    }
    foot.pin=stance && this.moving;
    foot.q.setFromAxisAngle(Y,yawFoot).multiply(this.pitch.setFromAxisAngle(X,angle));
    const co=Math.cos(angle),si=Math.sin(angle);
    const pivot=angle>0?.147*s:-.051*s;
    const roll=pivot*(1-co)+a.ank*si;
    const drive=this.drive;
    const peak=.194+.16*drive;
    const rebound=u<.34 ? peak*smooth(0,.34,u)
      : u<.795 ? blend(peak,.073,smooth(.34,.795,u))
      : .073*(1-smooth(.795,1,u));
    const up=stance?0:w*s*blend(swing*swing*.042,rebound,r);
    const y=a.ank*co+pivot*si+up;
    foot.goal.set(x+Math.sin(yawFoot)*roll,y,z+Math.cos(yawFoot)*roll);
    foot.dir.set(Math.sin(yaw+.12*sd),0,Math.cos(yaw+.12*sd));
    const hip=a.c.wp[f.th],g=foot.goal;
    const span=(g.x-hip.x)**2+(g.z-hip.z)**2;
    // A running leg sweeps back with a soft knee. Reserve the last
    // degrees of extension during the airborne part of both steps.
    const reach=a.leg*blend(.99838,.9976-.0115*r,w);
    const maxdy=Math.sqrt(Math.max(.01,reach*reach-span));
    // While the leg is in the air, lift the heel to clear the toe.
    // Do not use an unloaded foot to pull the body down.
    if(!stance && w>0){
      const step=this.phase*2%1;
      const load=.5+.5*Math.cos(tau*(step-.235));
      const ideal=blend(a.ank+a.leg-.004*s, a.ank+a.leg+s*
        blend(-.009-.037*(1-Math.sin(Math.PI*step)**2),.006-.085*load,r),w);
      const free=ideal+.5*(hip.y-a.c.wp[a.feet[1-f.i].th].y)-maxdy;
      const pull=free-y;
      foot.goal.y+=w*.5*(pull+Math.hypot(.012*s,pull))*smooth(0,.21,swing);
    }
    foot.ceiling=foot.goal.y+maxdy-hip.y;
    f.lock=stance || !this.moving;f.cw=f.lock?1:0;
  }
  solve(dt,S){
    const a=this.a,c=a.c,s=a.s,w=this.weight,r=this.run;
    const [left,right]=this.feet;
    for(const f of a.feet)this.plant(f,dt);
    // The lower of the two ceilings is a geometric reach bound, not a
    // running sum. The soft minimum avoids a snap at weight transfer.
    const a0=left.ceiling,b0=right.ceiling;
    // Rest on the support leg instead of carrying a defensive crouch
    // into town. Keep slight flexion so a change of weight never locks it.
    const y=.5*(a0+b0-Math.hypot(a0-b0,blend(.00092,.006,w)*s));
    const t=this.phase*2%1;
    const compression=blend(.003,.01,r)*Math.sin(Math.PI*smooth(0,.62,t))**2;
    const flight=.027*smooth(.49,.77,t)*(1-smooth(.77,1,t));
    const lift=a.leg+(a.ank-(c.wp[20].y+c.wp[24].y)*.5);
    const stepHeight=blend(-.008,.004,r)-.067*r*(.5+.5*Math.cos(tau*(t-.235)));
    const limit=lift+s*blend(.003,stepHeight+.38*r*flight,w);
    const slack=s*blend(.00009,compression+.001+r*.011,w);
    const desired=.5*(y+limit-Math.hypot(y-limit,blend(.00076,.0025,w)*s))-slack;
    const previous=(this.lastLift??(c.wp[0].y+desired))-c.wp[0].y;
    // A sharp reversal can briefly put a planted shoe out of reach.
    // Shorten the leading step before allowing a vertical discontinuity.
    const bound=s*dt*(.39+.36*r);
    const adjust=Math.max(previous-bound,Math.min(previous+bound,desired));
    this.lastLift=c.wp[0].y+adjust;
    c.hip.y+=adjust;
    for(let j=0;j<40;j++)c.wp[j].y+=adjust;
    for(const f of a.feet){
      const foot=this.feet[f.i],g=foot.goal,hip=c.wp[f.th];
      if(adjust>foot.ceiling){
        const dx=g.x-hip.x,dz=g.z-hip.z;
        const ideal=a.leg*(.9974-.0115*r), reachY=hip.y-g.y;
        if(!foot.pin)g.y=hip.y-Math.sqrt(Math.max(.01,ideal*ideal-dx*dx-dz*dz));
        else if(reachY<ideal) {
          const ratio=Math.sqrt(Math.max(0,(ideal*ideal-reachY*reachY)/(dx*dx+dz*dz+.00001)));
          g.x=hip.x+dx*ratio;g.z=hip.z+dz*ratio;
        }
      }
      a.bend(f.th,f.sh,f.ft,foot.goal,null,1,foot);
      c.wq[f.ft].copy(foot.q);
      c.wq[f.toe].copy(foot.q);
      c.wp[f.toe].copy(c.off[f.toe]).multiplyScalar(s).applyQuaternion(foot.q).add(c.wp[f.ft]);
      fitAnkle(c,f.th);
    }
    a.fresh=false;
  }
}
