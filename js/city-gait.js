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
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const foot=()=>({goal:new Vector3(),dir:new Vector3(),q:new Quaternion(),pin:false});

export class CityGait {
  constructor(a) {
    this.feet=[foot(),foot()];
    this.pitch=new Quaternion();
    this.runPose=newPose();
    this.a=a;
    this.reset();
  }
  reset() {
    this.v=0;
    this.phase=this.a.seed<.5?.24:.74;
    this.moving=false;
    this.lastLift=null;
    for(const f of this.feet)f.pin=false;
  }
  cycle(S,idle,v,dt){
    const a=this.a,p=a.p;
    const change=v>this.v?17:22;
    this.v+=(v-this.v)*(1-Math.exp(-dt*change));
    if(this.v<.024 && v<.024)this.v=0;
    const speed=this.v/a.s, run=this.run=smooth(1.68,2.67,speed);
    const cadence=blend(.54+.345*Math.min(2,speed),1.30+.122*Math.min(5.6,speed),run);
    this.rate=cadence*(.97+.058*a.seed);
    const weight=this.weight=smooth(0,.86,speed);
    this.stance=blend(.596-.045*weight,.38-.024*Math.min(5.6,speed),run);
    this.moving=this.moving?speed>.075:speed>.15;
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
    S.pitch+=5.6*run;
    S.pr=this.rate;
    S.dx=v>.01?p.vx/v:Math.sin(p.yaw);
    S.dz=v>.01?p.vz/v:Math.cos(p.yaw);
    S.ss=this.v/(this.rate*CLIP.walk.v);
    // Heel strikes in the two recordings are at different source frames.
    // Keep the opposite arm coming forward as the pace changes.
    S.u=S.l={c:CLIP.walk,t:(this.phase+.183)*CLIP.walk.dur,m:false};
    this.idle=idle;
  }
  sampleUpper(T,offset=0) {
    if(!this.moving)return;
    const Q=this.runPose;
    if(this.run>0){
      sample(CLIP.run,(this.phase+.243-offset*this.rate)*CLIP.run.dur,Q,false);
      mix(T,T,Q,this.run);
    }
    if(this.weight<1) {
      const idle=this.idle;
      sample(idle.c,idle.t-offset,Q,idle.m);
      mix(T,T,Q,1-this.weight);
    }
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
    const push=blend(.67,.79,r), heel=blend(.20,.075,r);
    const angle=w*smooth(.025,1,Math.sqrt(this.v/s))*(stance
      ? push*smooth(.58,1,u)-heel*(1-smooth(0,.24,u))
      : push+.25*smooth(0,.19,u)+.28*r*smooth(0,.25,u)
        -(push+.25+.28*r+heel)*smooth(.18+.045*r,.865-.118*r,u));
    const splay=sd*blend(.136,.043,w);
    const dx=sd*s*blend(.121,.083,w);
    const dz=blend((a.seed<.5?sd:-sd)*.039*s-.047*s,-s*blend(.014,blend(.076,.044,r),smooth(.18,1.32,this.v/s)),w)+stride*gait;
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
    const up=stance?0:w*s*swing*swing*(.042+r*(.053+.144*(1-u)));
    const y=a.ank*co+pivot*si+up;
    foot.goal.set(x+Math.sin(yawFoot)*roll,y,z+Math.cos(yawFoot)*roll);
    foot.dir.set(Math.sin(yaw+.12*sd),0,Math.cos(yaw+.12*sd));
    const hip=a.c.wp[f.th],g=foot.goal;
    const span=(g.x-hip.x)**2+(g.z-hip.z)**2;
    const reach=a.leg*.9976;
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
    const y=.5*(a0+b0-Math.hypot(a0-b0,.006*s));
    const t=this.phase*2%1;
    const compression=blend(.003,.01,r)*Math.sin(Math.PI*smooth(0,.62,t))**2;
    const flight=.027*smooth(.49,.77,t)*(1-smooth(.77,1,t));
    const lift=a.leg+(a.ank-(c.wp[20].y+c.wp[24].y)*.5);
    const stepHeight=blend(-.008,.004,r)-.067*r*(.5+.5*Math.cos(tau*(t-.235)));
    const limit=lift+s*blend(-.002,stepHeight+.38*r*flight,w);
    const slack=s*blend(.00026,compression+.001+r*.011,w);
    const desired=.5*(y+limit-Math.hypot(y-limit,.0025*s))-slack;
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
        const ideal=a.leg*.9974, reachY=hip.y-g.y;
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
