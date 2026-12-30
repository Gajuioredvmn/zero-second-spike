// Draw an inspection overlay from the same arm radii, hand capsules and
// garment cuts used by Character. The coloured threads follow the animated
// high resolution mesh. No baked silhouettes or generic player cylinders.
import * as THREE from '../js/vendor/three.module.min.js';
import { clothPoint } from './cloth-surface.mjs';
import { BALL_R } from '../js/config.js';
const V=(...args)=>new THREE.Vector3(...args);
const up=V(0,1,0),fwd=V(0,0,1);
const circles=Array.from({length:17},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
const vec=V(),a0=V(),b0=V(),normal=V(),side=V(),tangent=V(),at=V();
class Lines{
  constructor(group,color,count=8000){
    this.p=new THREE.BufferAttribute(new Float32Array(6*count),3).setUsage(THREE.DynamicDrawUsage);
    this.geom=new THREE.BufferGeometry().setAttribute('position',this.p);
    this.line=new THREE.LineSegments(this.geom,new THREE.LineBasicMaterial({color,transparent:true,
      opacity:.91,depthTest:false,depthWrite:false}));
    this.line.renderOrder=30;this.line.frustumCulled=false;group.add(this.line);this.i=0;
  }
  edge(a,b){
    if(this.i+2>this.p.count)return;
    this.p.setXYZ(this.i++,a.x,a.y,a.z);this.p.setXYZ(this.i++,b.x,b.y,b.z);
  }
  finish(){
    this.geom.setDrawRange(0,this.i);
    this.p.needsUpdate=true;this.i=0;
  }
  ring(c,r,x,y){
    let last;
    for(const [u,v] of circles){
      vec.copy(c).addScaledVector(x,r*u).addScaledVector(y,r*v);
      if(last)this.edge(last,vec);
      last=a0.copy(vec);
    }
  }
}
function bone(c,j,out){
  const m=c.B,i=12*j;
  const {x,y,z}=c.bind[j];
  return out.set(m[i]*x+m[i+1]*y+m[i+2]*z+m[i+3],
    m[i+4]*x+m[i+5]*y+m[i+6]*z+m[i+7],m[i+8]*x+m[i+9]*y+m[i+10]*z+m[i+11]);
}
function arm(c,j,lines){
  const end=V();
  bone(c,j,b0);
  bone(c,j+1,end);
  normal.subVectors(end,b0).normalize();
  side.crossVectors(normal,Math.abs(normal.y)>.92?fwd:up).normalize();
  tangent.crossVectors(side,normal);
  const edges=[V(),V(),V(),V()];
  for(let i=0;i<=5;i++){
    const u=i/5,r=c.scale*c.armRadius(j,u);
    at.lerpVectors(b0,end,u);
    lines.ring(at,r,side,tangent);
    for(let a=0;a<4;a++){
      vec.copy(at).addScaledVector(a<2?side:tangent,a%2?r:-r);
      if(i)lines.edge(edges[a],vec);
      edges[a].copy(vec);
    }
  }
}
// Use the nearest skinned textile sample for each profile landmark.
// The visual aid is intentionally sparse to leave the artwork readable.
function weave(c,profile,range,tag){
  const attr=c.layers[1][1].attributes;
  const {position,aX}=attr, candidates=[];
  for(let i=0;i<position.count;i++){
    const id=aX.getX(i),x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    if(y<profile.base-.04||y>profile.top+.04||!tag(id,x,y,z))continue;
    candidates.push({i,x,y,z});
  }
  const steps=profile.r.length/profile.rows;
  const rows=range.map(k=>{
    const row=[],y=profile.base+(profile.top-profile.base)*k/(profile.rows-1);
    for(let j=0;j<steps;j+=2){
      const r=profile.r[k*steps+j],a=j*2*Math.PI/steps;
      const x=profile.centre(y)+r*Math.cos(a),z=r*Math.sin(a);
      let min=.043**2,idx=-1;
      for(const p of candidates){
        const d=(x-p.x)**2+(y-p.y)**2+(z-p.z)**2;
        if(d<min){min=d;idx=p.i;}
      }
      row.push(idx>=0&&r>.01?{pos:V(),i:idx}:null);
    }
    return row;
  });
  return lines=>{
    for(let k=0;k<rows.length;k++) {
      const row=rows[k];
      for(const pt of row)if(pt)clothPoint(c,pt.i,pt.pos);
      for(let j=0;j<row.length;j++){
        if(!row[j])continue;
        const a=row[j].pos, b=row[(j+1)%row.length]?.pos, d=rows[k-1]?.[j]?.pos;
        if(b&&a.distanceToSquared(b)<.010)lines.edge(a,b);
        if(j%2===0&&d&&a.distanceToSquared(d)<.018)lines.edge(a,d);
      }
    }
  };
}
function contours(c){
  const {shirt,hip,left,right}=c.garment;
  const short=t=>t===21;
  return [
    weave(c,shirt,[1,5,10,15,20,25,30,34,38,41],id=>id>=28&&id<=30),
    weave(c,hip,[0,4,7],short),
    ...[left,right].map(r=>weave(c,r,[9,13,16,20],(id,x)=>short(id)&&x*r.side>.005))
  ];
}
export class ShellView {
  constructor(tape){
    const g=this.group=new THREE.Group();
    const pair=tape.ch.slice(0,2);
    this.forms=pair.map(contours);
    this.shirt=new Lines(g,0x00a69a);
    this.arms=new Lines(g,0xf15c19);
    this.palms=new Lines(g,0x8e39c1,12);
    this.sphere=new Lines(g,0x176ae4);
    this.tape=tape;
    const mark=new THREE.Mesh(new THREE.SphereGeometry(.018,14,10),
      new THREE.MeshBasicMaterial({color:0xffe414,depthWrite:false,depthTest:false,transparent:true}));
    mark.renderOrder=31;
    this.dot=mark;g.add(mark);
  }
  show(distances){
    const {arms,shirt,sphere,palms,tape}=this;
    // Measure in 3D; a straight arm viewed head on projects to a dot.
    const {wp,wq}=tape.rigs[0];
    const angles=tape.mode==='stand'?[20,24].map(j=>{
      const thigh=at.subVectors(wp[j+1],wp[j]);
      const shin=normal.subVectors(wp[j+2],wp[j+1]);
      palms.edge(wp[j],wp[j+1]);
      palms.edge(wp[j+1],wp[j+2]);
      return Math.round(thigh.angleTo(shin)*180/Math.PI);
    }):[9,16].map(h=>{
      const fore=at.subVectors(wp[h],wp[h-1]).normalize();
      const hand=normal.set(h===9?1:-1,0,0).applyQuaternion(wq[h]);
      palms.edge(wp[h-1],wp[h]);
      palms.edge(wp[h],vec.copy(wp[h]).addScaledVector(hand,.135*tape.rigs[0].scale));
      return Math.round(fore.angleTo(hand)*180/Math.PI);
    });
    palms.finish();
    if(tape.mode==='stand'){
      this.dot.visible=false;
      return angles;
    }
    for(const [i,draw] of this.forms.entries()){
      const c=tape.ch[i];
      for(const j of [7,8,14,15])arm(c,j,arms);
      for(const fn of draw)fn(shirt);
    }
    const v=tape.ball.m.position;
    for(let j=0;j<4;j++){
      side.set(Math.cos(Math.PI*j/4),0,Math.sin(Math.PI*j/4));
      sphere.ring(v,BALL_R,side,up);
    }
    sphere.ring(v,BALL_R,side.set(1,0,0),fwd);
    for(const l of [arms,shirt,sphere])l.finish();
    const h=distances.reduce((a,b)=>b.gap<a.gap?b:a);
    this.dot.visible=h.gap<.004;
    if(this.dot.visible)this.dot.position.copy(h.spot);
    return angles;
  }
  dispose(){
    this.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
  }
}
