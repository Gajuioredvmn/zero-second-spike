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
  ['spike','跳扣'],['block','攔網'],['turn','轉身'],['bend','前傾']];
const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0);

// Use the same arm lengths, finger bends, chest contacts, eyelids and
// secondary motion as the court. One-shots have a short neutral bridge.
export class StudioPose {
  constructor(c,key){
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
    c.view(1500,true);
    c.shadow.visible=false;
    c.group.visible=true;
  }
  play(move){
    mix(this.previous,this.pose,this.pose,0);
    this.move=move;
    this.phase=0;
    this.blend=.24;
  }
  step(dt){
    const {a,c,move,pose}=this;
    this.t+=dt;
    this.phase+=dt;
    const study=move==='bend'||move==='turn';
    const cl=CLIP[study?'idle2':move], time=this.phase%(cl.dur+(move==='hop'?1.3:.88));
    const t=cl.loop?this.phase:time;
    const idle=move==='idle2',run=move==='run';
    const jump=!cl.loop && t>cl.m.tk && t<cl.m.ld;
    const u=jump?(t-cl.m.tk)/(cl.m.ld-cl.m.tk):0;
    const lift=jump?4*u*(1-u)*(move==='spike'?.46:.38):0;
    const speed=jump?4*(1-2*u)*(move==='spike'?.46:.38)/(cl.m.ld-cl.m.tk):0;
    const whip=move==='spike'?Math.exp(-(((t-cl.m.hit)/.115)**2)):0;
    sample(cl,t,pose,move==='spike' && a.left);
    // A standing weight shift or a warm-up bow. Animate the skeleton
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
      mix(pose,this.previous,pose,1-smoothstep(this.blend,0,.24));
    }
    a.pose(pose,0,lift*c.scale,0,0,0);
    c.fk();
    if(idle){
      // Look down the original lens, retaining the breathing cycle.
      c.wq[5].slerp(quiet,.94);
      c.fkFrom(28);
    }
    const turn=Math.sin(t*TAU/CLIP.run.dur);
    c.runWind(dt,0,run?4:0,run?turn:0,false);
    c.liftHair(dt,lift,speed,run?1:0,run?turn:0,whip);
    c.u.uBreath.value=.28+.19*Math.sin(this.t*2.19);
    this.wind.set(0,0,run?-2.7:0);
    this.wind.strike=whip;
    c.sway(dt,this.wind);
    c.clearChest();
    a.wristCap(35,17);
    c.clearGrip(dt,false);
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
    const center=idle?this.kit?-.093+.36*margin:.064+.38*margin:run?-.109:-.034;
    this.aim.copy(c.wp[5]);this.aim.y+=center*s;
    if(!idle){
      this.aim.x*=.38;
      this.aim.y=.55*this.aim.y+.45*s*(run?1.30:study?1.25:1.37);
      this.aim.z*=.55;
    }
    this.target.lerp(this.aim,idle?1:u);
    const h=(idle?this.kit?.953:.508:run?1.19:study?(actor.move==='turn'?1.05:1.39):1.97)*s/this.zoom;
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
