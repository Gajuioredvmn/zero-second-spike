// In the floor view each ball has its own t=0, at first court contact.
// Rebuild each pose analytically so reverse drags match forward playback.
import * as T from './vendor/three.module.min.js';
import {BALL_R} from './config.js';
import {floorMark} from './ricochet.js';

const up={x:0,y:1,z:0},axis=new T.Vector3(1,0,0);
const clamp=T.MathUtils.clamp;
const smooth=T.MathUtils.smoothstep;
export const beforeFloor=.090;

export function clearPressure(view){
  view.stamp.visible=false;view.lastStrike=null;
  view.pressHandled=false;view.pressAge=0;
  view.rebound.w=0;
}

export function impactMark(parent,metrics){
  const r=metrics.rebound,q=metrics.at(metrics.land);
  const {a,c,life,size,flatten,yaw}=floorMark(r);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const group=new T.Group();
  group.position.set(q.x,.012,q.z);group.rotation.y=-yaw;
  parent.add(group);
  const mat=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,
    side:T.DoubleSide,depthWrite:false});
  const geo=new T.RingGeometry(.87,1,60);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const s=1-.073*Math.sin(i%61*2.57)**4;
    pos.setXY(i,pos.getX(i)*s,pos.getY(i)*s);
  }
  const rim=new T.Mesh(geo,mat(c,.86));
  rim.rotation.x=-Math.PI/2;group.add(rim);
  const rays=[],n=Math.round(3+9*a);
  for(let i=0;i<n;i++){
    const u=(i%2?1:-1)*(.24+1.9*i/n)*(1.26-r.slide*.54);
    const dx=Math.cos(u),dz=Math.sin(u);
    const line=new T.Mesh(new T.OctahedronGeometry(1),mat(i%3?'#ffffff':c,.91));
    line.rotation.z=.31+.42*(i%3);
    line.rotation.order='YXZ';line.rotation.y=-u;
    group.add(line);rays.push({line,dx,dz,rate:.8+(2.3+.86*i%1)*a});
  }
  return t=>{
    group.visible=t>=0&&t<life&&a>.24&&!reduced?.matches;
    if(!group.visible)return;
    const u=clamp(t/life,0,1),w=size*(1-(1-u)**2.4);
    rim.scale.set(w,w*flatten,1);rim.material.opacity=.88*(1-u*u);
    for(const {line,dx,dz,rate} of rays){
      const d=.09+rate*t*(1-t*1.6);
      line.position.set(d*dx,.032+t*(.35+a*.58-t),d*dz);
      line.material.opacity=.93*(1-u*u);
      line.scale.set((.045+.082*a)*(1-u),.007,.01);
    }
  };
}

export function floorPose(q,delta){
  const {metrics:m}=q.rec,r=m.rebound,v=m.velocity(m.land+delta);
  const p=m.at(m.land+delta),view=q.ball;
  clearPressure(view);
  q.c.group.visible=false;q.globe.visible=true;
  view.q.setFromAxisAngle(axis,-delta*(delta<0?m.launch/3.6:r.speed)*1.5);
  const on=Math.abs(delta)<1e-6;
  if(delta>0&&delta<.067)view.compress(up,Math.min(.92,r.vy*.15),true);
  view.update({...p,vx:v.x,vy:v.y,vz:v.z,contact:on,spin:up},0,3,Math.max(delta,0));
  if(on)view.compress(up,Math.min(.92,r.vy*.15),true);
  q.mark(delta);
  return Math.max(0,(p.y-BALL_R)*100);
}

// Same dolly position on both halves. The ball can move relative to that
// centre, even when playback is slowed down or a frame is scrubbed.
export function floorLens(clips,delta){
  const aim=new T.Vector3();
  for(const {rec:{metrics:m}} of clips){
    const follow=delta*(.52+.44*smooth(Math.abs(delta),.02,.14));
    aim.add(m.at(m.land+follow));
  }
  aim.multiplyScalar(1/clips.length);
  aim.y=.38+.66*aim.y;
  return aim;
}
