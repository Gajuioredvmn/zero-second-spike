// Two local players keeping a ball up between games. This uses a separate
// ball and clock, never a playable rally, a score event or the match RNG.
import * as THREE from './vendor/three.module.min.js';
import { BallView } from './arena.js';
import { displayBall } from './contact.js';
import { Player } from './sim.js';
import { COURTS } from './town.js';
import { folk } from './folk.js';

const gates=Object.keys(COURTS), gravity=9.81;
const arc=[1.49,1.58,1.63,1.44,1.53,1.55,1.41,1.68];
const lane=[-.72,-.15,.48,.82,.18,-.56,.08,.54];
const pad=[4.72,4.51,4.31,4.63,4.65,4.15,4.38,4.75];
const bump=[false,true,true,false,true,false,false,true];
const sq=(x,z)=>x*x+z*z;
const dir=i=>i%2?-1:1;
const beat=(n,j)=>((n+j)%8+8)%8;

// A repeating contact schedule, anchored to each player's real height.
// Each athlete shuffles to the next lane while her partner takes the ball.
function point(r,n){
  const i=beat(n,r.phase),d=dir(n),{x,z}=r.center;
  const h=r.pair[n%2].p.d.h,low=bump[i];
  return {x:x+lane[i],y:low?h*.56:h+.116,z:z+d*(pad[i]-(low?.55:.31)),low};
}

function cue(r,n,t){
  const actor=r.pair[n%2],p=actor.p,g=p.goal,u=point(r,n);
  const d=dir(n),x=lane[beat(n+1,r.phase)]-lane[beat(n,r.phase)];
  const angle=Math.atan2(x,-d*8.2);
  g.x=u.x-Math.sin(angle)*(u.low?.55:.31);
  g.z=u.z-Math.cos(angle)*(u.low?.55:.31);
  g.face=angle;g.spd=1.34;
  p.act={k:u.low?'recv':'set',tc:t,t0:r.start,p:u,how:u.low?'pass':'set',style:'stand',dir:'front'};
  return u;
}
function step(r){
  const n=r.index++;
  r.start=r.end;
  r.end=r.start+arc[beat(n,r.phase)];
  r.from=r.to;
  r.to=cue(r,n+1,r.end);
  r.queued=false;
}
function reset(r,court,t){
  r.phase=gates.indexOf(court);
  r.center=COURTS[court];r.court=court;r.index=0;r.end=t-.72;r.start=r.end;
  r.to=cue(r,0,r.start);step(r);
  for(const w of r.pair){
    const p=w.p;
    p.x=p.goal.x;p.z=p.goal.z;p.vx=p.vz=0;p.yaw=p.goal.face;
    w.off=true;w.c.group.visible=false;
  }
}
function flight(r,t){
  if(t>=r.end)step(r);
  const T=r.end-r.start,d=t-r.start,f=d/T,from=r.from,to=r.to,b=r.ball;
  b.vx=(to.x-from.x)/T;b.vz=(to.z-from.z)/T;
  b.x=from.x+d*b.vx;b.z=from.z+d*b.vz;
  b.y=from.y+(to.y-from.y)*f+gravity*d*(T-d)*.5;
  b.vy=(to.y-from.y)/T+gravity*(T*.5-d);
  b.spin.x=b.vz*.9;b.spin.z=-b.vx*.93;
  if(!r.queued&&d>.56){
    cue(r,r.index+1,r.end+arc[beat(r.index,r.phase)]);
    r.queued=true;
  }
}
export class Pepper {
  constructor(){
    this.group=new THREE.Group();
    this.pair=[];this.ball={spin:new THREE.Vector3(),x:0,y:0,z:0,vx:0,vy:0,vz:0};
    this.group.visible=false;this.active=false;
  }
  async load(W){
    this.loading=true;
    try{
      // Load in the background only on the first visit to a net.
      for(let i=this.pair.length;i<2;i++){
        if(i)await new Promise(requestAnimationFrame);
        const k=i?'w_h':'w_g',c=await folk(k);
        const p=new Player(k,i,'OH');p.s=dir(i);p.tight=.68;p.shuffle=true;
        const w={k,team:'',c,p,ball:this.ball,off:true};
        // Build each rig on its own frame. Keep both out of the world
        // until the net, ball and both players are ready together.
        W.anim(w,true);
        c.group.visible=false;this.pair.push(w);
      }
      this.view=new BallView(this.group);W.scene.add(this.group);
    }catch(e){
      for(const w of this.pair)w.c.free();
      this.pair.length=0;
      this.unavailable=true;console.warn('Street practice',e);
    }finally{this.loading=false;}
  }
  stop(W){
    if(!this.active)return;
    for(const w of this.pair)W.drop(w,true);
    this.group.visible=this.active=false;this.court=null;
  }
  prepare(W){
    if(W.mode!=='walk'||W.view){this.stop(W);return;}
    const h=W.hero.p;
    let nearby='',least=30*30;
    for(const k of gates){
      const c=COURTS[k],d=sq(c.x-h.x,c.z-h.z);
      if(d<least){least=d;nearby=k;}
    }
    if(!nearby){this.stop(W);return;}
    if(!this.view){if(!this.unavailable&&!W.streetBusy())this.load(W);return;}
    if(!this.active){
      for(const w of this.pair)W.attach(w);
      this.active=true;
    }
    if(nearby!==this.court)reset(this,nearby,W.m.t);
  }
  before(W,dt,frustum,walkers){
    if(!this.active)return;
    this.time=W.m.t;flight(this,this.time);
    // Clear the court as the party steps into the practice lane.
    const c=this.center;
    const occupied=W.present.some(w=>Math.abs(w.p.x-c.x)<2.05&&Math.abs(w.p.z-c.z)<6.05);
    this.bounds??=new THREE.Sphere(new THREE.Vector3(),5.95);
    this.bounds.center.set(c.x,1.7,c.z);
    const visible=frustum.intersectsSphere(this.bounds);
    this.opacity=Math.max(0,Math.min(1,(this.opacity||0)+(occupied?-dt*5:dt*3)));
    this.group.visible=visible&&this.opacity>.48;
    if(visible&&this.opacity>.01)walkers.push(...this.pair);
    else for(const w of this.pair){w.c.group.visible=false;w.off=true;}
  }
  after(cam,dt){
    if(!this.group.visible)return;
    const t=this.time;
    const r=this.pair[(this.index-(t-this.start<this.end-t?1:0))%2];
    const d=Math.abs(t-r.p.act.tc);
    const b=d<.21&&r.c.group.visible?displayBall(this.ball,[r.c]):this.ball;
    if(d<.048&&this.lastContact!==r.p.act.tc){
      this.view.hit(0,1,0,.18);this.lastContact=r.p.act.tc;
    }
    this.view.update(b,dt,cam.position.distanceTo(this.view.m.position));
  }
}
