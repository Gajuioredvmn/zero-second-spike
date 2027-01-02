// A short portrait sequence made entirely from the recorded play. The edit
// follows the last foot to leave the floor, the strike and the first bounce.
// Sample time is a function of screen time, so cuts land at the same instants
// even on devices that cannot draw every frame.
import { Vector3, Quaternion } from './vendor/three.module.min.js';
import { BALL_R, HALF_W, HALF_L } from './config.js';

const vec=(x,y,z)=>new Vector3(x,y,z);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,u)=>a+(b-a)*u;
const ease=x=>x*x*(3-2*x);
const vertical=vec(0,1,0);
const feet=[22,23,26,27];

function joint(c,B,j){
  const {x,y,z}=c.bind[j], i=12*j;
  return vec(B[i]*x+B[i+1]*y+B[i+2]*z+B[i+3],
    B[i+4]*x+B[i+5]*y+B[i+6]*z+B[i+7],
    B[i+8]*x+B[i+9]*y+B[i+10]*z+B[i+11]);
}

function timeline(a,b,ta,tb,va,vb,t){
  const d=tb-ta,u=clamp((t-ta)/d);
  return mix(a,b,ease(u))+d*u*(1-u)*((1-u)*va-u*vb);
}

const centre=(a,b)=>a.clone().lerp(b,.5);
const shoes=(c,B)=>centre(joint(c,B,22),joint(c,B,26));

// A camera looks along -Z. Move it back just far enough to leave room
// around each tracked point at the specified screen margin.
function fit(cam,target,points,margin){
  const q=new Quaternion().copy(cam.quaternion).invert();
  const tan=Math.tan(cam.fov*Math.PI/360)*margin;
  let extra=0;
  for(const [point,r] of points){
    const v=vec().subVectors(point,cam.position).applyQuaternion(q);
    extra=Math.max(extra,v.z+Math.max((Math.abs(v.x)+r)/cam.aspect,Math.abs(v.y)+r)/tan);
  }
  if(extra>0)cam.position.addScaledVector(vec().subVectors(cam.position,target).normalize(),extra);
}

function facing(rep,star,player,lo,hi){
  // Prefer her hitting side, unless a setter, the referee stand or
  // another attacker would obstruct the run-up. Choose once per point.
  const side=(player.d.lefty?-1:1)*player.s;
  function cost(x){
    let score=x===side?0:.22;
    for(const f of rep.f){
      if(f.t<lo||f.t>hi)continue;
      const p=f.p[star];
      for(let i=0;i<f.p.length;i++){
        if(i===star)continue;
        const q=f.p[i], dx=x*(q.x-p.x);
        if(dx<.1||dx>2.6||q.z*player.s<0)continue;
        const gap=Math.abs(q.z-p.z+player.s*dx*.32);
        if(gap<.55)score+=(.55-gap)*.25;
      }
      if(x*p.x>3.1&&Math.abs(p.z)<1.55)score+=.05;
    }
    return score;
  }
  return cost(side)<=cost(-side)?side:-side;
}

export function planFinish(rep,star,tc){
  const i=rep.keys.indexOf(star), c=rep.ch[i], f=rep.f, end=f.at(-1);
  if(!c?.bind?.[27]||!end||!star?.s||!star.d||end.t-tc<.12||end.t-tc>.63||
    end.z*star.s>-.65||Math.abs(end.z)>HALF_L+BALL_R||Math.abs(end.x)>HALF_W+BALL_R||
    Math.abs(end.y-BALL_R)>.015)return null;
  let plant=null,rise=null,hit=null;
  for(const a of f){
    if(a.t<tc-.64)continue;
    if(a.t>=tc-.001&&(a.impact==='block'||a.arc))return null;
    if(Math.abs(a.t-tc)<.04&&a.impact==='attack')hit=a;
    if(a.t>tc-.115||!a.B?.[i])continue;
    const y=Math.min(...feet.map(j=>joint(c,a.B[i],j).y));
    if(y<.097){plant=a;rise=null;}
    else if(plant&&!rise)rise=a;
  }
  if(!plant||!rise||!hit||rise.t-plant.t>.095||tc-rise.t>.56)return null;
  const launch=(plant.t+rise.t)*.5;
  const start=Math.max(f[0].t,launch-.116),cut=launch+.068;
  if(launch-start<.065||tc-cut<.115)return null;
  const delta=vec().subVectors(end,hit);
  // A dig into the stands may also be recorded as a kill. A direct
  // flight is short and its horizontal path has no sudden change of course.
  for(const a of f){
    if(a.t<=tc+.02)continue;
    if(a.t<end.t-.04 && a.vy>1.3)return null;
    const u=(a.t-tc)/(end.t-tc),p=a.path||a;
    if(Math.hypot(p.x-hit.x-u*delta.x,p.z-hit.z-u*delta.z)>.56)return null;
  }
  // Save the slow frames for the plant and the hand. Once clear of the
  // palm the ball crosses the court in close to real time.
  const first=.39, slam=first+clamp((tc-cut)*2,.53,.84);
  const exit=slam+.063, finish=exit+clamp((end.t-tc)*1.06,.218,.57);
  const side=facing(rep,i,star,start,tc);
  return new Finish({i,c,side,s:star.s,start,cut,launch,tc,first,slam,exit,finish,
    frames:f, duration:finish+.13,end:end.t,plant:shoes(c,plant.B[i]),hit:vec().copy(hit),
    floor:vec().copy(end),head:joint(c,hit.B[i],5),wrist:star.d.lefty?9:16,
    centres:new Map(rep.ch.map(ch=>[ch,vec()]))});
}

class Finish {
  constructor(data){
    Object.assign(this,data);
    this.direction=vec().subVectors(this.floor,this.hit).setY(0).normalize();
    this.segment=-1;
  }
  sample(clock){
    const {first,exit}=this;
    const prev=this.segment;
    this.segment=clock<first?0:clock<exit?1:2;
    this.change=this.segment!==prev;
    if(this.change)this.hidden=new Set();
    this.clock=clock;
    return this.time(clock);
  }
  time(clock){
    const {first,slam,exit,finish,tc}=this;
    const release=tc+.011;
    if(clock<first)return timeline(this.start,this.cut,0,first,.51,.38,clock);
    if(clock<slam)return timeline(this.cut,tc,first,slam,.51,.115,clock);
    if(clock<exit)return timeline(tc,release,slam,exit,.115,.34,clock);
    const pace=(this.end-release)/(finish-exit);
    return timeline(release,this.end,exit,finish,.86*pace,1.14*pace,clock);
  }
  // The shot is framed before playback. A single moving fingertip must not
  // pull the camera a metre backwards in one frame. Fit a smooth eye path
  // under a speed limit in each direction, using the whole recorded pose.
  rails(cam){
    this.aspect=cam.aspect;
    const times=[[0,this.first],[this.first,this.exit]];
    this.track=times.map(([a,b],id)=>{
      const data=[],n=Math.ceil((b-a)*40),dt=(b-a)/n;
      let j=0;
      for(let k=0;k<=n;k++){
        const clock=mix(a,b,k/n),time=this.time(clock);
        while(j<this.frames.length-2 && this.frames[j+1].t<time)j++;
        const l=this.frames[j],r=this.frames[j+1],u=clamp((time-l.t)/(r.t-l.t));
        const bone=i=>joint(this.c,l.B[this.i],i).lerp(joint(this.c,r.B[this.i],i),u);
        const at=q=>q.t>this.tc&&q.contact&&q.path?q.path:q;
        const ball=vec().lerpVectors(at(l),at(r),u);
        const v=id?this.strike(bone,ball,k/n):this.sole(bone,k/n);
        data.push(v);
      }
      // Smooth the marks before solving for clearance. Avoid padding the
      // end of a take with a second copy of the release frame.
      const jAt=k=>data[clamp(k,0,n)];
      for(const [k,v]of data.entries()){
        v.target=vec();
        for(let d=-4;d<=4;d++)v.target.addScaledVector(jAt(k+d).anchor,(5-Math.abs(d))/25);
        cam.fov=v.fov;
        cam.position.copy(v.target).add(v.offset);
        cam.lookAt(v.target);cam.rotateZ(v.roll);
        fit(cam,v.target,v.points,.83);
        v.d=cam.position.distanceTo(v.target);
      }
      const rate=id?3.25:1.5;
      for(let k=1;k<=n;k++)data[k].d=Math.max(data[k].d,data[k-1].d-rate*dt);
      for(let k=n-1;k>=0;k--)data[k].d=Math.max(data[k].d,data[k+1].d-rate*dt);
      for(const [k,v]of data.entries()){
        let d=0;
        for(let h=-3;h<=3;h++)d+=jAt(k+h).d*(4-Math.abs(h))/16;
        v.eye=v.target.clone().addScaledVector(v.offset,(d+.034)/v.offset.length());
        v.eye.z=this.s*Math.max(.45,v.eye.z*this.s);
      }
      return {a,b,n,data:data.map(({eye,target,fov,roll,bend})=>({eye,target,fov,roll,bend}))};
    });
  }
  view(cam,ball){
    cam.up.copy(vertical);
    cam.userData.bend=0;
    if(this.segment===2){this.descent(cam,ball);return;}
    if(!this.track||this.aspect!==cam.aspect)this.rails(cam);
    const {a,b,n,data}=this.track[this.segment],t=clamp((this.clock-a)/(b-a))*n;
    const i=Math.min(n-1,Math.floor(t)),v=data[i],w=data[i+1],u=t-i;
    cam.position.lerpVectors(v.eye,w.eye,u);
    cam.fov=mix(v.fov,w.fov,u);
    cam.lookAt(vec().lerpVectors(v.target,w.target,u));
    cam.rotateZ(mix(v.roll,w.roll,u));
    cam.userData.bend=mix(v.bend,w.bend,u);
  }
  visible(ch,cam){
    if(this.segment===2||ch===this.c)return true;
    const p=this.centres.get(ch);
    if(this.hidden.has(ch))return false;
    // A blocker can be on the ball line but should never cross the lens.
    // Evaluate the recorded pose, not the live celebration behind the replay.
    const d=vec().subVectors(this.centres.get(this.c),cam.position).setY(0);
    const h=vec().subVectors(p,cam.position).setY(0);
    const u=h.dot(d)/Math.max(.01,d.lengthSq());
    if(u>=.92||u<-.1||h.addScaledVector(d,-u).length()>.73)return true;
    this.hidden.add(ch);
    return false;
  }
  sole(bone,t){
    const {s,side,plant}=this;
    const current=centre(bone(22),bone(26)),anchor=plant.clone().lerp(current,.76);
    anchor.y=.171+.14*ease(t);
    const front=Math.min(.72,Math.max(.18,anchor.z*s-.73));
    return {anchor,offset:vec(side*(1.32-.22*t),.085-anchor.y,-s*front),
      fov:53,roll:side*s*.055,bend:0,points:feet.map(j=>[bone(j),.108])};
  }
  strike(bone,ball,t){
    const {s,side}=this,u=ease(t);
    const head=bone(5),hand=bone(this.wrist);
    const anchor=head.clone().lerp(ball,.407).lerp(this.head,.09);
    anchor.y+=.106-.105*u;
    const distance=2.50-1.07*u;
    // Let the camera look up into the trusses from inside the near
    // court. Do not cross the tape on a tight set.
    const front=clamp((anchor.z*s-.45)*.61,-.10,.86);
    return {anchor,offset:vec(side*distance,-1.28+.44*u,-s*front),
      fov:56-8*u,roll:side*s*(.105-.062*u),bend:.075*u,
      points:[[head,.185],[hand,.108],[ball,.16]]};
  }
  descent(cam,ball){
    const {floor,hit,direction,side,s}=this;
    const u=ease(clamp((this.clock-this.exit)/(this.finish-this.exit)));
    const target=hit.clone().lerp(floor,.47+.20*u).lerp(ball,.12);
    const pos=target.clone().addScaledVector(direction,-5.65+1.20*u);
    // A small cross-court offset keeps the far receiver and sideline in view.
    pos.x-=direction.z*side*s*(1.68-.34*u);
    pos.z+=direction.x*side*s*(1.68-.34*u);
    pos.y=8.55-1.16*u;
    cam.position.copy(pos);
    cam.fov=58-4*u;
    cam.lookAt(target);
    cam.rotateZ(-side*s*.05*(1-u));
    fit(cam,target,[[ball,.18],[floor,.30]],.84);
  }
}
