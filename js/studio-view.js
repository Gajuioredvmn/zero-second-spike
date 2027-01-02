// The editor shares the match renderer, mesh, motion data and spring state.
// Orbit the lens, never the skeleton: dragging the view cannot cause recoil.
import * as THREE from './vendor/three.module.min.js';
import {PLAYERS,TEAMS} from './config.js';
import {Animator} from './anim.js';
import {CLIP,newPose,sample,mix} from './motion.js';
import {shared} from './figure.js';
import {snap} from './snap.js';
import {lookOf} from './looks.js';

const {smoothstep,clamp}=THREE.MathUtils, TAU=Math.PI*2;
const V=()=>new THREE.Vector3();
const quiet=new THREE.Quaternion();
export const EXPRESSIONS=[['calm','自然'],['smile','微笑'],['focus','專注'],['laugh','大笑'],['wink','眨眼']];
export const MOVES=[['idle2','站姿'],['run','跑步'],['hop','落地'],['pass','低接'],
  ['spike','跳扣'],['block','攔網'],['turn','轉身'],['bend','前傾'],['shift','換重心']];
const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0);

// Reference-guided torso travel at 12 Hz, in mm. Four keys of lead-in
// let a planted player load the first step before crossing the midline.
// Only drive the athlete. The fabric and its settling time are never keyed.
// After the final dip give the player a beat to recover before repeating.
const SHIFT_X=[0,-5.1,-7.1,-2.7,1.3,5.7,15.4,24.4,23.1,12.1,2.8,3,11.2,30.6,43.4,49.5,39.1,15.6,-1.9,-5.7,2.4,25.1,34.8,
  48.7,46.1,30.8,19.1,19.1,31.9,43.5,44.5,33,19.5,20.2,19.3,11.1,2.9,-0.3,2,4.9,6.4,8,10.5,16.3,20,17.3,5.8,
  -10.8,-25,-32.4,-27.7,-15.7,-8.5,-0.5,5.4,10.1,16.7,24.5,26.3,20.9,9.4,0.8,6.2,18.8,22.2,22.3,18.9,14.3,
  19.2,34.6,47.1,54,53.1,49,41.1,20.7,-1.5,-12.7,-6,14.8,20.1,35,44.4,44.6,38.1,23.6,-4.6,-27.7,-31.1,-15.4,
  -1.1,5.9,17.5,25.5,29.5,28.4,16.8,-2.8,-12.8,1.7,8.4,6.5,8.1,10.8,10.6,10.8,12.1,12.7,11.6,10.2,7.4,3.7,
  0.7,0,0];
const SHIFT_Y=[0,5.6,2.1,-10.1,-16.3,-8.5,-0.8,2.2,-5.2,-17.4,-19.7,-16.4,-11.3,-2.5,3.3,1.8,-2.6,-5.7,-9.3,-10.1,-0.2,
  6.7,9.8,5.6,-0.1,-5.8,-11,-8.7,3.2,8.4,3.9,-1.9,-1.4,0.6,4.2,10.1,17.9,11.8,-16,-28.6,-17.6,9.5,24.5,23.4,
  0.5,-16.6,-34.2,-16.3,17.1,31.4,26.8,-4.8,-22.2,-24.8,-9.9,15.6,25.4,8.1,-14.3,-17.4,-9.3,14.3,17.5,4.5,
  9.6,18.1,16.2,11.5,-2.9,-10.4,5,18.7,17.4,-5.7,-13.4,-0.4,20,24.9,8.3,-14.5,-9.5,1.8,17.3,9.3,-17.8,-20.9,
  4.1,22.1,23.9,6.7,-7.3,0.3,17.7,27.9,19.4,-4.6,-9.8,7,20,14.8,10.3,12.7,13.3,12.4,12.3,11.6,10.9,8.9,6.6,
  3.8,2.5,2,0.1,0,0];
// The collar and waist do not translate together. Approximate the trunk's
// pitch in milliradians, then let the neck counter-rotate to keep eyes up.
const SHIFT_PITCH=[0,-34,-49.1,-45,-29.7,-17.8,-48.8,-102.7,-118.5,-76.2,-2.4,78,76.3,-1,-103.6,-159.9,-146.2,-91,-16.9,38.1,
  25,-65.5,-149.4,-177,-167.1,-94.2,-10.9,41.2,26.1,-62.9,-141.2,-146.5,-105.9,-59.8,-41.8,-60.8,-71.4,-47.3,
  -33.1,-39.5,-17.4,-4.6,-35.2,-21.7,-16.5,11.8,13.6,36.6,26.1,9.3,14.1,-31.3,-12.1,-9,1,3.4,8.1,16.6,24.7,
  43.5,27.3,28.5,22.4,15.1,4.7,-3.3,-22.6,-25.2,-27.7,-32.6,-6.3,44.1,77.9,57.2,38.3,31.9,36.5,26.8,4.1,-30,
  -5,30.8,93,101.8,72.2,70.1,66.7,52.9,44.8,4.1,-34.1,-10,26.5,68,86.5,51,27.2,37.8,45,27.6,-10.5,-21.5,
  -13.6,-4.5,-2.1,-7.2,-9.4,-5.3,1.6,2.1,-4.7,-9.2,0.1,1,0];
// Shoulder turn in milliradians, leading the last diagonal transfer.
const SHIFT_YAW=[0,-8.8,-18,-30.2,-47.5,-57.2,-57.1,-45,-35.1,-19.9,4.9,36.1,51.5,73.4,59.9,47.5,69,94.1,75.1,60.9,23.2,
  24.8,-44.3,-57.7,11.4,42.7,67.4,77.7,67.1,32.7,2.5,41.1,15,1,-10.1,-17.2,-30,-44.2,-57.8,-54.5,-28.9,5.3,
  18.6,5,-42.1,-72,-96,-114.5,-98.2,-112.7,-105.2,-134.8,-131.6,-97.8,-44.9,-0.5,-4.5,-35.4,-67.6,-69.2,
  -52.6,-28.8,-24.9,-32.7,-46.8,-51.5,-35.1,6.7,47.1,64,81.4,78.7,59.4,38.7,1.8,-28.2,-47.1,-51.2,-23.7,29,
  83,119.6,126,74.1,-5.4,-51.8,-43.3,-27.1,-33.7,-45.6,2.8,53,90.5,84.1,39,-31.7,-69.9,-27.4,17.4,-10.3,
  -35.2,-53.5,-43.7,-33.9,-26.9,-24.9,-28,-29.7,-34.2,-36.2,-34.6,-23.3,-3.3,0,0];
export const SHIFT_LOOP=10.6;
function travel(keys,t){
  if(t<=0 || t>=keys.length-1)return 0;
  const i=Math.floor(t), u=t-i, a=keys[i], b=keys[i+1];
  const da=i ? .5*(b-keys[i-1]) : 0, db=i+2<keys.length ? .5*(keys[i+2]-a) : 0;
  return a+u*(da+u*(3*(b-a)-2*da-db+u*(2*(a-b)+da+db)));
}

// Use the same arm lengths, finger bends, chest contacts, eyelids and
// secondary motion as the court. One-shots have a short neutral bridge.
export class StudioPose {
  constructor(c,key,inTown=false){
    this.c=c;
    this.a=new Animator(c,{key,d:PLAYERS[key],yaw:0,team:0,s:1,on:true});
    this.a.placeFeet();
    this.a.mi.look=[0,0];
    this.a.mi.bl=-1;
    this.a.mi.next=2.6;
    this.move='idle2';
    this.expression='calm';
    this.wind=V();
    this.t=this.phase=0;
    this.previous=newPose();
    this.standing=newPose();
    this.pose=newPose();
    this.turnQ=new THREE.Quaternion();
    this.offsetQ=new THREE.Quaternion();
    this.shift=V();
    this.ankle=V();
    c.view(1500,true);
    if(!inTown)c.shadow.visible=false;
    c.group.visible=true;
  }
  play(move){
    mix(this.previous,this.pose,this.pose,0);
    this.move=move;
    this.phase=0;
    this.blend=.24;
  }
  step(dt,anchor){
    const {a,c,move,pose}=this;
    this.t+=dt;
    this.phase+=dt;
    const study=move==='bend'||move==='turn', shift=move==='shift';
    const cl=CLIP[study||shift?'idle2':move], time=this.phase%(cl.dur+(move==='hop'?1.3:.88));
    const t=cl.loop?this.phase:time;
    const idle=move==='idle2',run=move==='run';
    const jump=!cl.loop && t>cl.m.tk && t<cl.m.ld;
    const u=jump?(t-cl.m.tk)/(cl.m.ld-cl.m.tk):0;
    const lift=jump?4*u*(1-u)*(move==='spike'?.46:.38):0;
    const speed=jump?4*(1-2*u)*(move==='spike'?.46:.38)/(cl.m.ld-cl.m.tk):0;
    const whip=move==='spike'?Math.exp(-(((t-cl.m.hit)/.115)**2)):0;
    sample(cl,shift?0:t,pose,move==='spike' && a.left);
    if(shift){
      // Plant both feet in a soft receiving stance. The trailing knee
      // extends as weight crosses to the other leg.
      sample(CLIP.ready,0,this.standing);
      mix(pose,pose,this.standing,.45,2);
      const frame=12*(t%SHIFT_LOOP-.55)+4;
      // The forearms follow slightly later than the push from the legs.
      const lift=travel(SHIFT_Y,frame-.85), across=travel(SHIFT_X,frame-.85);
      mix(pose,pose,this.standing,.23+.0009*lift,1);
      this.turnQ.fromArray(pose.q,16)
        .multiply(this.offsetQ.setFromAxisAngle(Y,.0014*across)).toArray(pose.q,16);
      const pitch=.001*travel(SHIFT_PITCH,frame), yaw=.001*travel(SHIFT_YAW,frame);
      for(let i=1;i<=4;i++){
        const share=i===1?.64:i===2?.32:i===3?.04:-.62;
        this.turnQ.fromArray(pose.q,4*i)
          .multiply(this.offsetQ.setFromAxisAngle(X,pitch*share))
          .multiply(this.offsetQ.setFromAxisAngle(Y,yaw*share)).toArray(pose.q,4*i);
      }
      // Offset the change in hip height caused by the forward lean.
      this.shift.set(travel(SHIFT_X,frame),travel(SHIFT_Y,frame)+20*pitch,0).multiplyScalar(.001*c.scale);
      pose.p[0]+=this.shift.x/a.leg;
      pose.p[1]+=(this.shift.y+.048*c.scale)/a.leg;
    }
    // A standing turn or a warm-up bow. Animate the skeleton
    // only. All inertia and recovery are driven by the same court solver.
    if(study){
      const q=this.turnQ;
      const rise=(t,start,duration)=>smoothstep(t,start,start+duration);
      const time=t%3.5;
      const forward=move==='bend';
      const angle=forward?.99*(rise(time,.29,.73)-rise(time,1.63,.46)):
        .63*(rise(time,.25,.48)-2*rise(time,.98,.59)+rise(time,1.91,.39));
      for(let i=1;i<=4;i++){
        q.fromArray(pose.q,i*4);
        const weight=i===1?.33:i===2?.4:i===3?.27:forward?-.49:.14;
        q.multiply(this.offsetQ.setFromAxisAngle(forward?X:Y,angle*weight)).toArray(pose.q,i*4);
      }
      if(forward)pose.p[2]-=.117*angle;
    }
    if(!cl.loop){
      const join=smoothstep(t,0,.24)*(1-smoothstep(t,cl.dur-.25,cl.dur+.18));
      sample(CLIP.idle2,this.t,this.standing);
      mix(pose,this.standing,pose,join);
    }
    if(this.blend>0){
      this.blend=Math.max(0,this.blend-dt);
      const gain=1-smoothstep(this.blend,0,.24);
      mix(pose,this.previous,pose,gain);
      if(shift)this.shift.multiplyScalar(gain);
    }
    // Town reuses the walking model. The pose and wind stay in her
    // local frame, independent of the fitting room camera.
    const heading=anchor?.yaw??0;
    a.pose(pose,anchor?.x??0,lift*c.scale,anchor?.z??0,heading,0);
    c.fk();
    if(shift){
      if(heading)this.shift.applyAxisAngle(Y,heading);
      for(const f of a.feet){
        this.ankle.subVectors(c.wp[f.ft],this.shift);
        a.bend(f.th,f.sh,f.ft,this.ankle,null);
        c.wp[f.toe].sub(this.shift);
      }
    }
    if(idle&&!anchor){
      // Look down the original lens, retaining the breathing cycle.
      c.wq[5].slerp(quiet,.94);
      c.fkFrom(28);
    }
    const turn=Math.sin(t*TAU/CLIP.run.dur);
    const forward=run?4:0;
    c.runWind(dt,forward*Math.sin(heading),forward*Math.cos(heading),run?turn:0,false);
    c.liftHair(dt,lift,speed,run?1:0,run?turn:0,whip);
    c.u.uBreath.value=.28+.19*Math.sin(this.t*2.19);
    this.wind.set(0,0,run?-2.7:0);
    if(heading)this.wind.applyAxisAngle(Y,heading);
    this.wind.strike=whip;
    c.sway(dt,this.wind);
    c.clearChest();
    a.wristCap(35,17);
    c.clearGrip(dt,false);
    if(!anchor && a.court)a.supportJersey(0,true);
    c.upload();
    a.mi.update(dt,1,this.expression);
  }
}

// A flat printed court motif, painted once per change of team or aspect.
// The white halftone and the diagonal tape are behind the live model.
function paper(width,height,team){
  const cv=document.createElement('canvas'), s=Math.min(2,1536/Math.max(width,height));
  cv.width=Math.round(width*s); cv.height=Math.round(height*s);
  const g=cv.getContext('2d'), {col}=TEAMS[team], w=width,h=height;
  g.scale(s,s);
  const grad=g.createLinearGradient(0,0,w*.42,h);
  grad.addColorStop(0,'#b5edf2'); grad.addColorStop(.68,'#ecf9f9'); grad.addColorStop(1,'#c4e6ed');
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  const poly=(colour,...pts)=>{
    g.fillStyle=colour;g.beginPath();
    for(let i=0;i<pts.length;i+=2)g.lineTo(w*pts[i],h*pts[i+1]);
    g.closePath();g.fill();
  };
  poly('#ffffff78',0,.89,1,.14,1,.34,0,.94);
  poly('#59cbd96b',0,0,.41,0,0,.14);
  poly('#ffffffed',0,.113,.37,0,.4,0,0,.126);
  poly('#8ed3de',.42,1,1,.63,1,1);
  poly('#29b5c9',.54,1,1,.71,1,1);
  poly('#fbffff',.62,1,1,.78,1,.84,.70,1);
  poly(col.acc,.73,1,1,.84,1,.875,.78,1);
  const r=Math.min(w,h)*.38;
  g.save();g.translate(.91*w,.34*h);
  g.lineWidth=Math.max(2,r*.022);g.strokeStyle='rgba(255,255,255,.65)';
  g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();g.clip();
  for(let i=0;i<3;i++){
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(.20*r,-.39*r,.64*r,-.65*r,1.07*r,-.65*r);g.stroke();
    for(const j of [.31,.62]){
      g.beginPath();g.moveTo(.025*r,j*r-.08*r);
      g.quadraticCurveTo(.42*r,(j-.51)*r,1.16*r,(j-.62)*r);g.stroke();
    }
    g.rotate(TAU/3);
  }
  g.restore();
  g.fillStyle='#ffffffab';
  for(let y=0;y<h;y+=8)for(let x=y%16?4:0;x<w;x+=8){
    const dot=Math.max(0,1-2.4*(x/w)-.76*y/h,1.7*x/w+1.6*y/h-2.5);
    if(dot<.09)continue;
    g.beginPath();g.arc(x,y,2.7*dot,0,TAU);g.fill();
  }
  const texture=new THREE.CanvasTexture(cv);
  texture.minFilter=THREE.LinearFilter;
  texture.generateMipmaps=false;
  return texture;
}

export class StudioView {
  constructor(renderer,el){
    this.R=renderer; this.el=el;
    this.scene=new THREE.Scene();
    this.cam=new THREE.PerspectiveCamera(26,1,.035,15);
    this.target=V();
    this.aim=V();
    this.spin=this.yaw=this.pitch=this.tilt=0;
    this.zoom=1;
    this.elapsed=0;
    this.key='';
    this.kit=false;
    this.paused=false;
  }
  set(c,key,team){
    this.remove();
    this.c=c; this.key=key; this.team=team;
    this.scene.add(c.group);
    this.actor=new StudioPose(c,key);
    this.actor.step(1/60);
    this.paused=false;
    this.move('idle2');
    this.distance=0;
  }
  remove(){
    if(this.c){
      this.scene.remove(this.c.group);
      this.c.free();
      this.actor=this.c=null;
    }
  }
  free(){
    this.remove();
    this.scene.background?.dispose();
    this.scene.background=null;
  }
  move(id){
    if(this.actor?.move!==id)this.actor?.play(id);
    this.paused=false;
    this.zoom=1;
  }
  edit(edit,drag){
    this.c.refit(lookOf(this.key,edit),drag);
  }
  orbit(yaw,pitch=0){
    this.yaw+=Math.atan2(Math.sin(yaw-this.yaw),Math.cos(yaw-this.yaw));
    this.tilt=pitch;
  }
  turn(x,y){
    this.spin=this.yaw-=x*TAU/Math.max(320,this.el.clientWidth*1.68);
    this.pitch=this.tilt=clamp(this.tilt+y*.004,-.25,.25);
  }
  // Derive the thumbnail from this player's customised rig. Sample a
  // neutral pose in a separate instance so a paused spike stays paused.
  async photo(make){
    const c=await make(this.key,this.team);
    try{
      c.refit(this.c.look);
      const actor=new StudioPose(c,this.key);
      actor.expression='easy';
      for(let i=0;i<8;i++)actor.step(1/60);
      const s=new THREE.Scene(),cam=new THREE.PerspectiveCamera(21,.88,.04,6);
      s.add(c.group);
      const at=c.wp[5].clone().addScaledVector(new THREE.Vector3(0,.07,.014),c.scale);
      cam.position.copy(at);cam.position.z+=1.19*c.scale;
      cam.lookAt(at);
      const canvas=snap(this.R,s,cam,160,180,{dpr:1});
      return canvas.toDataURL('image/webp',.91);
    }finally{c.free();}
  }
  frame(dt,W,H){
    const {R,el,c,scene,cam,actor}=this, width=el.clientWidth,height=el.clientHeight;
    if(!width||!height)return;
    const area=[width,height,this.team].join('/');
    if(this.area!==area && this.team){
      scene.background?.dispose();
      scene.background=paper(width,height,this.team);
      this.area=area;
    }
    if(!c)return;
    if(!this.paused)actor.step(dt);
    const u=this.distance?1-Math.exp(-dt*14):1;
    this.spin+=(this.yaw-this.spin)*u;
    this.pitch+=(this.tilt-this.pitch)*u;
    const s=c.scale,idle=actor.move==='idle2',run=actor.move==='run';
    const study=actor.move==='turn'||actor.move==='bend'||actor.move==='hop'||actor.move==='pass';
    const margin=Math.max(0,(76-height*.18)/height);
    const center=idle?this.kit?(this.frameEdit?-.356:-.093)+.36*margin:.064+.38*margin:run?-.109:-.034;
    this.aim.copy(c.wp[5]);this.aim.y+=center*s;
    if(actor.move==='shift'){
      // A steady lens lets the player judge how the fabric follows a stop.
      this.aim.set(0,1.278*s,.07*s);
    }else if(!idle){
      this.aim.x*=.38;
      this.aim.y=.55*this.aim.y+.45*s*(run?1.30:study?1.25:1.37);
      this.aim.z*=.55;
    }
    this.target.lerp(this.aim,idle?1:u);
    const h=(idle?this.kit?(this.frameEdit?1.45:.953):.508:(run||actor.move==='shift')?1.19:study?(actor.move==='turn'?1.05:1.39):1.97)*s/this.zoom;
    const target=h/(2*Math.tan(cam.fov*Math.PI/360))*Math.max(1,(idle?.88:.78)*height/width);
    this.distance+=(target-this.distance)*u;
    const d=this.distance*Math.cos(this.pitch);
    cam.position.set(Math.sin(this.spin)*d,this.distance*Math.sin(this.pitch),Math.cos(this.spin)*d).add(this.target);
    cam.aspect=width/height;
    cam.lookAt(this.target);cam.updateProjectionMatrix();
    // Preserve all shared state for the title, album and gameplay passes.
    const res=shared.uRes.value,x=res.x,y=res.y,hall=shared.uInHall.value;
    const ink=shared.uInk.value,dim=shared.uDim.value,auto=R.autoClear;
    const pixel=R.getPixelRatio();
    try{
      shared.uInHall.value=shared.uInk.value=shared.uDim.value=0;
      res.set(width*pixel,height*pixel);
      R.setRenderTarget(null);R.autoClear=true;
      R.setViewport(el.offsetLeft,H-el.offsetTop-height,width,height);
      R.render(scene,cam);
    }finally{
      R.autoClear=auto;R.setViewport(0,0,W,H);
      res.set(x,y);shared.uInk.value=ink;shared.uDim.value=dim;shared.uInHall.value=hall;
    }
  }
}
