import {seatDrop,rearOffset,panelLoad,panelSide,panelShift,rideDepth} from './shorts.js';
// Thin contact shells measured from the *finished* kit, after the Blender
// deltas, tailoring and personal cut. All lengths here are unscaled metres.
// The high detail cut is shared by the arena, close shots and both LODs.
import {Vector3,Quaternion,MathUtils,Triangle} from './vendor/three.module.min.js';
import {fitVolume} from './soft-volume.js';

const V=()=>new Vector3(), smooth=MathUtils.smoothstep;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const TAU=2*Math.PI, STEPS=40, RATE=STEPS/TAU, PITCH=.0125;
const cos=new Float64Array(STEPS),sin=new Float64Array(STEPS);
for(let i=0;i<STEPS;i++){
  cos[i]=Math.cos(i/RATE);
  sin[i]=Math.sin(i/RATE);
}
const cache=new WeakMap();
const inv=new Quaternion(), local=V(), sample=V(), push=V(), axis=V(), origin=V();
const offsets=V(), aux=V(), delta=V(), point=V(), shift=V();
const norm=(v)=>v<0?v+STEPS:v;

// Cut each triangle at horizontal planes, then intersect the line segments
// with rays in that plane. A ray records the OUTSIDE face only, including
// the binding and the edge of the turned cuff. Indexing by radius alone
// would lose the asymmetric front/back depth and the gaps at the armholes.
class Sections {
  constructor(base,n,side=0){
    this.base=base;
    this.rows=n;
    this.top=base+PITCH*(n-1);
    this.side=side;
    this.r=new Float32Array(n*STEPS);
    this.bridge=new Float32Array(n*STEPS);
    this.drape=new Float32Array(n*STEPS);
    this.crest=0;
  }
  centre(y){return this.side*(.074+.015*(.912-y)/.384);}
  cut(a,b,c) {
    const lo=Math.max(0,Math.ceil((a.y-this.base)/PITCH));
    const hi=Math.min(this.rows-1,Math.floor((c.y-this.base)/PITCH));
    if(lo>hi || c.y-a.y<1e-7)return;
    for(let i=lo;i<=hi;i++){
      const y=this.base+i*PITCH, centre=this.centre(y);
      const l=y<b.y?a:b, h=y<b.y?b:c;
      const u=(y-a.y)/(c.y-a.y), v=(y-l.y)/(h.y-l.y||1);
      const x=a.x+u*(c.x-a.x)-centre,z=a.z+u*(c.z-a.z);
      const dx=l.x+v*(h.x-l.x)-centre-x,dz=l.z+v*(h.z-l.z)-z;
      const cross=x*dz-z*dx;
      if(Math.abs(cross)<1e-11)continue;
      const A=norm(Math.atan2(z,x)*RATE), B=norm(Math.atan2(z+dz,x+dx)*RATE);
      const other=B+(A-B>STEPS/2?STEPS:A-B<-STEPS/2?-STEPS:0);
      const j0=Math.ceil(Math.min(A,other)-1e-7), j1=Math.floor(Math.max(A,other)+1e-7);
      for(let j=j0;j<=j1;j++){
        const k=(j+STEPS)%STEPS, id=i*STEPS+k;
        const t=cross/(cos[k]*dz-sin[k]*dx);
        if(!(t>this.r[id] && t<.31))continue;
        // Separate the two trouser legs even on a joined crotch panel.
        if(this.side && this.side*(centre+cos[k]*t)<-.002)continue;
        const w=clamp(Math.abs(dx)>Math.abs(dz)?(cos[k]*t-x)/dx:(sin[k]*t-z)/dz,0,1);
        const d1=a.d+u*(c.d-a.d), d2=l.d+v*(h.d-l.d);
        const f1=a.f+u*(c.f-a.f), f2=l.f+v*(h.f-l.f);
        this.r[id]=t;
        this.drape[id]=d1+w*(d2-d1);
        this.bridge[id]=f1+w*(f2-f1);
      }
    }
  }
  seal(){
    const {r,rows,base,side}=this;
    // Open seams are intentional. Continue the two neighbouring edges
    // across a cut-out, never borrow a width from a different player.
    const filled=r.slice();
    for(let i=0;i<rows;i++){
      const m=i*STEPS,y=base+PITCH*i;
      for(let j=0;j<STEPS;j++){
        const k=m+j;
        if(r[k])continue;
        let l=1,h=1;
        while(l<STEPS && !r[m+(j-l+STEPS)%STEPS])l++;
        while(h<STEPS && !r[m+(j+h)%STEPS])h++;
        if(l<STEPS) {
          const a=m+(j-l+STEPS)%STEPS,b=m+(j+h)%STEPS;
          filled[k]=(h*r[a]+l*r[b])/(l+h);
          this.drape[k]=(h*this.drape[a]+l*this.drape[b])/(l+h);
          this.bridge[k]=(h*this.bridge[a]+l*this.bridge[b])/(l+h);
          // The hip seam ends at the midline between the two tubes.
          if(side*cos[j]<-.1)filled[k]=Math.min(filled[k],Math.abs(this.centre(y)/cos[j]));
        }else{
          for(let n=1;n<rows;n++){
            const v=r[k-n*STEPS]||r[k+n*STEPS];
            if(v){filled[k]=v;break;}
          }
        }
      }
    }
    this.r=filled;
    for(const d of filled)this.crest=Math.max(this.crest,d);
  }
  read(x,y,z){
    const u=clamp((y-this.base)/PITCH,0,this.rows-1.00001), h=u|0;
    const a=norm(Math.atan2(z,x)*RATE), t=(a|0)%STEPS;
    const j=h*STEPS+t, k=t<STEPS-1?j+1:j+1-STEPS;
    const r=this.r, v=u-h,w=a-(a|0);
    const b=r[j]+v*(r[j+STEPS]-r[j]),c=r[k]+v*(r[k+STEPS]-r[k]);
    this.slope=(c-b)*RATE;
    this.dy=((r[j+STEPS]-r[j])*(1-w)+(r[k+STEPS]-r[k])*w)/PITCH;
    this.j=j;this.k=k;this.v=v;this.w=w;
    return b+w*(c-b);
  }
  weight(data){
    const {j,k,v,w}=this;
    return (1-w)*(data[j]+v*(data[j+STEPS]-data[j]))+w*(data[k]+v*(data[k+STEPS]-data[k]));
  }
}

// The torso and the two moving tubes have different pivots. Keep the
// belt and shirt separate so raising one hem uncovers the actual shorts.
function sleeve(c,j,p,X){
  // The guard starts above the elbow. Measure the bare upper arm and
  // the knit together along the two actual bone axes. The open wrist
  // blends into the palm contact pieces in the last centimetres.
  const side=j===7?1:-1, rows=new Float32Array(21);
  const a=c.bind[j], b=c.bind[j+1], d=c.bind[j+2];
  // Intersect the actual sleeve edges with transverse planes. The
  // wrist guard can span several rows with *no vertices* between loops.
  // Filter by bone as well as material to keep the neck out of the cap.
  const J=c.layers[1][1].attributes.aJ.array;
  const start=side*a.x, mid=side*b.x, end=side*d.x;
  const row=x=>x<mid?10*(x-start)/(mid-start):10+10*(x-mid)/(end-mid);
  function cross(i,h){
    let lo=3*i,hi=3*h;
    if(p[lo]*side>p[hi]*side){const t=lo;lo=hi;hi=t;}
    const x=side*p[lo],u=side*p[hi],dx=u-x;
    if(u<start || x>end || dx<1e-7)return;
    const k0=Math.max(0,Math.ceil(row(x)-1e-5));
    const k1=Math.min(20,Math.floor(row(u)+1e-5));
    for(let k=k0;k<=k1;k++){
      const f=k>=10, l=f?b:a,h=f?d:b,t=f?k*.1-1:k*.1;
      const along=((l.x+(h.x-l.x)*t)*side-x)/dx;
      const y=p[lo+1]+(p[hi+1]-p[lo+1])*along;
      const z=p[lo+2]+(p[hi+2]-p[lo+2])*along;
      const r=Math.hypot(y-l.y-(h.y-l.y)*t,z-l.z-(h.z-l.z)*t);
      if(r<=.065 && r>rows[k])rows[k]=r;
    }
  }
  for(const g of c.layers[1]){
    const ids=g.index.array;
    for(let i=0;i<ids.length;i+=3){
      const t=ids[i],tag=X[t*4],m=J[t*4];
      if(tag!==31 && (tag!==20 || m!==j && m!==j+1 && m!==j+2))continue;
      if(p[t*3]*side<.13 || p[t*3+1]<1.25)continue;
      const k=ids[i+1],q=ids[i+2];
      cross(t,k);cross(k,q);cross(q,t);
      // Include the actual folded edge even when it ends just before a slice.
      if(tag===31){
        const at=row(side*p[3*t]), ix=Math.round(at);
        const l=at<10?a:b,hi=at<10?b:d,v=at*.1-(at<10?0:1);
        const r=Math.hypot(p[3*t+1]-l.y-(hi.y-l.y)*v,p[3*t+2]-l.z-(hi.z-l.z)*v);
        if(ix>=0 && ix<20 && r<.065)rows[ix]=Math.max(r,rows[ix]);
      }
    }
  }
  // Interpolate between edge loops, never extrapolate a thick elbow
  // all the way to the wrist even on the far mesh.
  for(let k=0;k<rows.length;k++){
    if(rows[k])continue;
    let h=k+1;
    while(h<rows.length && !rows[h])h++;
    if(!k)rows[k]=rows[h];
    else if(h===rows.length)rows[k]=rows[k-1];
    else rows[k]=rows[k-1]+(rows[h]-rows[k-1])/(h-k+1);
  }
  rows[20]=Math.min(rows[20],.028);
  return rows;
}
// The curved return from shorts to thigh can fold over itself in a
// kneeling save. Keep the actual panel here, with its pelvis/femur
// weights. Collapse adjacent vertices inside a 16 mm cell once, retaining
// the outer face. Only pose the part of the cloth near a hand.
function shortsPatch(c,pts){
  const geo=c.layers[1][1],{position,aJ,aW,aX}=geo.attributes,I=geo.index.array;
  const cells=new Map(), seams=[], ids=[], seen=new Set();
  const table=new Int32Array(pts.length).fill(-1);
  function index(i){
    if(table[i]!==-1)return table[i];
    const v=pts[i],x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const cell=(Math.floor(v.x/.016)*256+Math.floor(y/.016))*256+Math.floor(v.z/.016);
    let id=cells.get(cell);
    if(id==null){id=seams.length;cells.set(cell,id);seams.push({score:-Infinity});}
    const score=v.x*v.x+v.z*v.z+.44*(v.y-.874)**2;
    if(seams[id].score<score){
      let l=0,r=0;
      for(let j=4*i;j<4*i+4;j++){
        if(aJ.array[j]===20)l=aW.array[j]/255;
        if(aJ.array[j]===24)r=aW.array[j]/255;
      }
      const lift=smooth(Math.abs(x),.046,.164)*(1-smooth(y,.74,.92));
      const arch=panelLoad(y,z);
      seams[id]={...v,l,r,score,lift,arch,side:panelSide(x)};
    }
    return table[i]=id;
  }
  for(let i=0;i<I.length;i+=3){
    const t=I[i],b=I[i+1],d=I[i+2];
    if(aX.getX(t)!==21 || !pts[t] || pts[t].y<.727 || pts[t].y>.941)continue;
    const a=index(t),f=index(b),g=index(d);
    if(a===f||a===g||f===g)continue;
    const k=(Math.min(a,f,g)*8192+Math.max(a,f,g))*32768+a+f+g;
    if(seen.has(k))continue;
    seen.add(k);
    ids.push(a,f,g);
  }
  // Blocks stay close to each other in the bind pose. Include the
  // neighbouring triangles so folded edges can roll around the hand.
  const groups=new Map();
  for(let i=0;i<ids.length;i+=3){
    const v=seams[ids[i]],w=seams[ids[i+1]],u=seams[ids[i+2]];
    const x=Math.floor((v.x+w.x+u.x)/.168),y=Math.floor((v.y+w.y+u.y)/.144),z=Math.floor((v.z+w.z+u.z)/.168);
    const at=Math.round((v.l+w.l+u.l-v.r-w.r-u.r)*2);
    const key=((x*32+y)*32+z)*32+at;
    if(!groups.has(key))groups.set(key,{ids:[],v:new Set()});
    const g=groups.get(key);
    for(let j=i;j<i+3;j++){g.ids.push(ids[j]);g.v.add(ids[j]);}
  }
  const chunks=[];
  for(const g of groups.values()){
    let x=0,y=0,z=0,l=0,r=0,d=0,dl=0,dr=0;
    for(const id of g.v){
      const v=seams[id];x+=v.x;y+=v.y;z+=v.z;l+=v.l;r+=v.r;
    }
    const n=g.v.size;
    x/=n;y/=n;z/=n;l/=n;r/=n;
    const dist=(a,b,e)=>Math.sqrt(a*a+b*b+e*e);
    for(const id of g.v){
      const v=seams[id];
      const mw=(a,j)=>Math.abs(a)*dist(x-c.bind[j].x,y-c.bind[j].y,z-c.bind[j].z);
      d=Math.max(d,dist(v.x-x,v.y-y,v.z-z));
      dl=Math.max(dl,mw(l-v.l,20));
      dr=Math.max(dr,mw(r-v.r,24));
    }
    chunks.push({x,y,z,l,r,ids:new Uint16Array(g.ids),pad:d+.0005,dl,dr});
  }
  // Broad-phase centres use the same two leg weights for the entire
  // lifetime of this cut. Store the two offsets in the joint frames once.
  // Contacts on individual triangles still use the exact deformed vertex.
  const centers=new Float64Array(chunks.length*14);
  const a=c.bind[20],b=c.bind[24];
  let i=0;
  for(const v of chunks){
    centers.set([v.x,v.y,v.z,v.pad,v.l,v.r,v.dl,v.dr,
      (v.x-a.x)*v.l,(v.y-a.y)*v.l,(v.z-a.z)*v.l,
      (v.x-b.x)*v.r,(v.y-b.y)*v.r,(v.z-b.z)*v.r],i);
    i+=14;
  }
  return {seams,chunks,centers};
}

function measure(c){
  const geometry=c.layers[1][1], {position,aX,aJ,aW,aDrape}=geometry.attributes;
  const {x,y,z,w}=c.cut;
  const key=[c.depth,c.restFit,c.band.y,c.look.contour||0,c.look.spacing||0,c.projection,c.seatSize,x,y,z,w].join('/');
  const prev=cache.get(geometry);
  if(prev?.key===key)return prev;
  const shirt=new Sections(.9125,44), hip=new Sections(.925,9);
  const left=new Sections(.525,22,1), right=new Sections(.525,22,-1);
  const p=position.array,X=aX.array,J=aJ.array,W=aW.array,D=aDrape.array;
  const pts=new Array(position.count);
  function vertex(i){
    if(pts[i])return pts[i];
    const h=4*i,j=3*i;
    const ax=p[j],y=p[j+1],az=p[j+2], cut=c.cutAt(y);
    const fabric=X[h]>=28 && X[h]<=30;
    let x=ax*cut.x,z=az*cut.y;
    const lower=X[h]===20 || X[h]===21;
    if(lower)z-=rearOffset(c,ax,y,az);
    if(fabric){
      x+=ax*(c.jerseyStretch(y,az)-1)+D[h];
      z+=c.jerseyFront(ax,y)*smooth(az,.015,.065)+D[h+2];
    }
    let f=0;
    for(let a=h;a<h+4;a++)if(J[a]===40 || J[a]===41)f+=W[a]/255;
    const d=fabric?(D[h]*x+D[h+2]*z)/Math.max(.01,Math.hypot(x,z)):0;
    return pts[i]={x,y:y+D[h+1]-(lower?seatDrop(c,ax,y,az):0),z,f,d};
  }
  for(const g of c.layers[1]){
    const ids=g.index.array;
    for(let i=0;i<ids.length;i+=3){
      const t=ids[i],tag=X[4*t];
      if(tag!==20 && tag!==21 && (tag<28 || tag>30))continue;
      if(tag===20 && (p[3*t+1]<.44 || p[3*t+1]>1.19 && Math.abs(p[t*3])>.153))continue;
      let a=vertex(t),b=vertex(ids[i+1]),d=vertex(ids[i+2]);
      if(a.y>b.y){const e=a;a=b;b=e;}
      if(b.y>d.y){const e=b;b=d;d=e;}
      if(a.y>b.y){const e=a;a=b;b=e;}
      if(tag>=28)shirt.cut(a,b,d);
      if(tag===21)hip.cut(a,b,d);
      if(tag===20 && a.y>1.19 && Math.max(Math.abs(a.x),Math.abs(b.x),Math.abs(d.x))<.144)
        shirt.cut(a,b,d);
      if((tag===20 || tag===21) && a.y<.9 && d.y>.5){
        if(a.x>0 || b.x>0 || d.x>0)left.cut(a,b,d);
        if(a.x<0 || b.x<0 || d.x<0)right.cut(a,b,d);
      }
    }
  }
  for(const ring of [shirt,hip,left,right])ring.seal();

  // Precompute the turned strap's local offset once per cut. During IK
  // the current upper-arm elevation drives it, before any GPU upload.
  function strap(x,y,z){
    const ax=Math.abs(x), outer=smooth(ax,.083,.144);
    const k=smooth(ax,.063,.112)*smooth(y,1.311,1.39);
    return V().set(-.013*Math.sign(x),-.011-.033*outer,-.020*outer*smooth(z,-.018,.047)).multiplyScalar(k);
  }
  // Across the top of a shoulder a horizontal slice can have two
  // disjoint intervals. Keep samples of the actual bias tape as well.
  const edges=new Map();
  const brim=new Array(STEPS*4), yoke=Array.from({length:14},()=>[]);
  for(let i=0;i<pts.length;i++){
    const v=pts[i];
    if(!v)continue;
    const tag=X[i*4],x=p[3*i],y=p[3*i+1],z=p[3*i+2];
    if(tag<28 || tag>30)continue;
    if(y>1.283 && (tag===30 || y>1.303) && Math.abs(x)<.18){
      const cell=8192*Math.floor(x/.010)+64*Math.floor((y-1.3)/.010)+Math.floor(z/.010);
      // Keep the outside point in a voxel, not its hidden lining.
      const score=v.x*v.x+v.z*v.z+1.65*(v.y-1.315)**2;
      if((edges.get(cell)?.score??-1)<score)edges.set(cell,{...v,score,fold:strap(x,y,z)});
    }
    // Across the curved upper front the jersey is skinned to the
    // ribs and to a moving strap. Keep the measured blend per vertex.
    // Keep the turned front trim up to the collar, where several
    // points may share the same strap voxel but move with different bones.
    const trim=tag===30 && Math.abs(x)<.089;
    if(y>=1.29 && y<(trim?1.420:1.399) && z>.062 && Math.abs(x)<.168 && !D[4*i+3]){
      let rib=0;
      for(let a=i*4;a<i*4+4;a++)if(J[a]===2)rib+=W[a]/255;
      const breath=Math.max(0,1-((y-1.222)/.202)**2)**2;
      const weight=(1-smooth(Math.abs(x),.075,.154))*smooth(z,.035,.101)*(1-smooth(y,1.286,1.40));
      const cell=clamp(Math.floor(7+x/.024),0,13);
      yoke[cell].push({x:v.x,y:v.y,z:v.z,rib,strap:v.f,ax:x,az:z,
        bx:x*.027*breath,by:.005*breath*smooth(z,-.08,.105),bz:z*.058*breath,
        weight,bias:smooth(x,-.062,.062),fold:strap(x,y,z)});
    }
    if(tag===30 && y<.958){
      const j=Math.floor(norm(Math.atan2(v.z,v.x)*RATE)*4+.5)%brim.length;
      if(!brim[j] || y<brim[j].y)brim[j]={x,y,z,i,dx:v.x-x,dy:v.y-y,dz:v.z-z};
    }
  }
  const straps=Array.from({length:8},()=>[]);
  for(const v of edges.values()){
    const bucket=(v.x>0?4:0)+(v.z>0?2:0)+(v.y>1.397?1:0);
    straps[bucket].push(v);
  }
  const sleeves=[7,14].map(j=>sleeve(c,j,p,X));
  const profile={key,shirt,hip,left,right,straps,brim,yoke,sleeves,patch:shortsPatch(c,pts)};
  cache.set(geometry,profile);
  return profile;
}

// Work in the bone frame of the piece of kit. Blend over the spine seams
// so an elbow crossing two weights does not see a step in the surface.
function relative(c,p,j,out){
  return out.subVectors(p,c.wp[j]).applyQuaternion(inv.copy(c.wq[j]).invert())
    .multiplyScalar(1/c.scale).add(c.bind[j]);
}
const blendQ=new Quaternion(),upperQ=new Quaternion();
const chestPoint=V(),originUpper=V(),trial=V();
// The front is pinned across both ribs (see closePanel). Inverting a
// single spine bone puts a bent player's shirt behind the visible knit.
// Solve the forward blend in the lower rib frame, then undo soft strain.
function frontFrame(c,p){
  const a=relative(c,p,2,chestPoint);
  if(a.z<=.082 || a.y<=1.06 || a.y>=1.42 || Math.abs(a.x)>.201)return;
  const anchor=relative(c,c.wp[3],2,originUpper);
  upperQ.copy(inv).multiply(c.wq[3]);
  sample.copy(a);
  let t=0;
  for(let i=0;i<3;i++){
    t=clamp(.51+1.6*(sample.y-1.28),.24,.72);
    trial.copy(sample).sub(c.bind[3]).applyQuaternion(upperQ).add(anchor).sub(sample);
    sample.copy(a).addScaledVector(trial,-t);
  }
  const pin=smooth(sample.z,.086,.154)*smooth(sample.y,1.136,1.204)*
    (1-smooth(sample.y,1.303,1.375))*(1-smooth(Math.abs(sample.x),.116,.16));
  if(!pin)return;
  local.lerp(sample,pin);
  upperQ.copy(c.wq[2]).slerp(c.wq[3],t);
  blendQ.slerp(upperQ,pin);
}
function ribs(c,p){
  const y=relative(c,p,2,local).y;
  const j=y<1.115 ? 0 : y<1.218 ? 1 : 2;
  if(j!==2)relative(c,p,j,local);
  let h=local.y;
  // At the peak of a reach a low side seam may have risen several
  // centimetres. It is still weighted to the belt, not the chest.
  if(j===0 && h>.94 && h<1.19 && (c.hemFit.x>.03 || c.hemFit.y)){
    const x=clamp(local.x,-.16,.16),z=clamp(local.z,-.13,.13);
    const a=c.hemFit;
    const rest=clamp(h+.019-a.x*.074,.91,1.23);
    c.hemOffset(x,rest,z,offsets);
    h-=offsets.y;
  }
  const w=j===0?smooth(h,.988,1.093):j===1?smooth(h,1.085,1.216):smooth(h,1.196,1.354);
  blendQ.copy(c.wq[j]);
  if(w>0) {
    local.lerp(relative(c,p,j+1,sample),w);
    blendQ.slerp(c.wq[j+1],w);
  }
}
function shoulder(c,side,out){
  const a=side>0?7:14;
  const m=relative(c,c.wp[a],3,out).sub(c.bind[a]);
  const h=aux.subVectors(c.wp[a+1],c.wp[a]).normalize()
    .applyQuaternion(inv.copy(c.wq[3]).invert()).y;
  const lift=clamp(.025+.031*h-m.y,-.012,.022);
  m.y+=lift;
  // shoulderSkin tapers its correction to zero at the elbow. Use the
  // corrected direction of the upper arm, as in shoulderFold.
  const k=lift/Math.abs(c.off[a+1].x);
  const vertical=(h-k)/Math.sqrt(1+k*(k-2*h));
  return smooth(smooth(vertical,-.54,.96),.21,.98);
}
// Convert the local distance and tangential slope to a normal displacement.
// At an open edge, clamp to the nearest ring and roll around its lip.
function collide(ring,p,r,pad,out,braid=false){
  const y=clamp(p.y,ring.base,ring.top),dy=p.y-y, x=p.x-ring.centre(y),z=p.z;
  const square=x*x+z*z, outer=ring.crest+r+Math.max(0,pad);
  if(square>=outer*outer || Math.abs(dy)>=r)return;
  const radius=ring.read(x,y,z)+pad;
  const limit=radius+r;
  if(square>=limit*limit)return;
  const d=Math.sqrt(square), u=d>.0001?x/d:1,v=d>.0001?z/d:0;
  // The lip is a rim, not a flat lid across the opening.
  const extra=dy?Math.sqrt(Math.max(0,r*r-dy*dy)):r;
  const slope=clamp(ring.slope/Math.max(.035,radius),-1.05,1.05);
  const along=dy?0:clamp(ring.dy,-1.18,1.18);
  const f=Math.sqrt(1+slope*slope+along*along);
  const depth=Math.min(.095,(radius-d)/f+extra);
  if(depth<=0 || depth*depth<=out.lengthSq())return;
  let nx=u+v*slope, nz=v-u*slope;
  if(braid && z>0 && y>1.145){
    // Keep the weave on the front of the garment, not in the armpit.
    nz=Math.max(.21,nz);
    nx*=smooth(Math.abs(x),.048,.129);
  }
  const ny=dy ? dy/r : -.36*along;
  out.set(nx,ny,nz).setLength(depth);
}
// A finger can come down almost vertically onto the top of a strap,
// or slide off the turned hem. These contacts need the end of the
// fabric, not an infinitely tall extrusion through the opening.
function edgeHit(dx,dy,dz,r,dist,out){
  const d2=dx*dx+dy*dy+dz*dz;
  if(d2>=dist*dist || d2<1e-11)return dist;
  const d=Math.sqrt(d2);
  out.set(dx,dy,dz).multiplyScalar((r-d)/d);
  return d;
}
// Supplement the sliced contour at the shoulder with the actual shirt
// surface. The final skin matrices still belong to the previous frame
// during IK. Blend the same two current rib frames and shoulder lift here.
const qYoke=new Quaternion(),ribPoint=V(),socket=V(),hit=V(),surface=V();
function yokeHit(c,p,profile,r,out){
  const s=c.scale, reach=r+.0018;
  const min=out.lengthSq()/(s*s);
  if(min>=reach*reach)return;
  const pt=relative(c,p,3,socket);
  if(pt.z<.046-r || pt.z>.242+r || pt.y<1.246-r || pt.y>1.439+r ||
    Math.abs(pt.x)>.185+r)return;
  const q=qYoke.copy(c.wq[3]).invert();
  ribPoint.subVectors(c.wp[2],c.wp[3]).applyQuaternion(q).multiplyScalar(1/s).add(c.bind[3]);
  q.multiply(c.wq[2]);
  const breath=c.u.uBreath.value,support=c.support,drift=c.u.uDrift.value;
  let best=reach-Math.sqrt(min),found=false,lastSide=0,tension=0;
  for(let k=0;k<profile.yoke.length;k++){
    if(Math.abs(pt.x-(k-6.5)*.024)>.053+best)continue;
    const side=k<7?-1:1;
    if(side!==lastSide){tension=shoulder(c,side,shift);lastSide=side;}
    for(const v of profile.yoke[k]){
      if(Math.abs(v.x-pt.x)>.044+best || Math.abs(v.y-pt.y)>.059+best+.044*tension)continue;
      const b=v.weight;
      surface.set(v.x+breath*v.bx+drift*b,v.y+breath*v.by+b*(support.y+(support.x-support.y)*v.bias),v.z+breath*v.bz);
      if(c.tug.x){
        const side=Math.sign(c.tug.x);
        const t=Math.hypot((v.ax-side*.057)/.155,(v.y-1.384)/.162);
        const a=Math.abs(c.tug.x)*(1-smooth(t,.04,1))*smooth(v.az,.01,.065);
        surface.x+=a*side*.008;surface.y+=a*.012;surface.z+=a*.043;
      }
      fitVolume(c,surface);
      if(v.rib)surface.lerp(aux.copy(surface).sub(c.bind[2]).applyQuaternion(q).add(ribPoint),v.rib);
      surface.addScaledVector(shift,v.strap).addScaledVector(v.fold,tension);
      const d2=surface.distanceToSquared(pt);
      if(d2>=best*best)continue;
      best=Math.sqrt(d2);found=true;
      hit.subVectors(pt,surface);
    }
  }
  if(!found)return;
  // Push outward even when the first sample is slightly under a fold.
  if(hit.dot(point.set(pt.x,0,pt.z))<0)hit.negate();
  if(best<.001)hit.copy(point);
  out.copy(hit).setLength((reach-best)*s).applyQuaternion(c.wq[3]);
}
function rim(c,profile,r,braid){
  const h=c.hemFit;
  if(local.y>1.278 && !braid && local.y<1.54+r && Math.abs(local.x)<.21+r){
    const {x,y,z}=local;
    if(Math.abs(x)>.204+r || z>profile.shirt.crest+.050+r || z<-.147-r)return;
    const reach=r+.0031;
    let best=reach-push.length();
    if(best<=0 || Math.abs(z)>profile.shirt.crest+.050+best || Math.abs(x)>.21+best)return;
    for(let k=0;k<8;k++){
      const side=k&4?1:-1;
      if(x*side<-.058-best || z*(k&2?1:-1)<-.075-best)continue;
      if(k&1 ? y<1.31-best : y>1.44+best)continue;
      const tension=shoulder(c,side,shift);
      for(const v of profile.straps[k]){
        let dx=x-v.x-v.f*shift.x-tension*v.fold.x;
        if(Math.abs(dx)>=best+.008*Math.abs(c.tug.x))continue;
        let dy=y-v.y-v.f*shift.y-tension*v.fold.y;
        if(Math.abs(dy)>=best+.012*Math.abs(c.tug.x))continue;
        let dz=z-v.z-v.f*shift.z-tension*v.fold.z;
        if(c.tug.x && v.z>0){
          const t=Math.hypot((v.x-Math.sign(c.tug.x)*.057)/.155,(v.y-1.384)/.162);
          const stretch=Math.abs(c.tug.x)*(1-smooth(t,.04,1))*smooth(v.z,.01,.065);
          dx-=.008*Math.sign(c.tug.x)*stretch;
          dy-=.012*stretch;
          dz-=.043*stretch;
        }
        best=edgeHit(dx,dy,dz,reach,best,push);
      }
    }
  }else if(!braid && local.y>.825-r && local.y<1.041+r && Math.abs(local.x)<.237+r){
    const reach=r+.002, {x,y,z}=local;
    let best=reach-push.length();
    if(best<=0 || x*x+z*z<.005)return;
    const n=profile.brim.length;
    const i=Math.round(norm(Math.atan2(z,x)*RATE)*4);
    const span=Math.ceil(1+186*(r+.012+Math.abs(h.y)*.032));
    for(let j=i-span;j<=i+span;j++){
      const v=profile.brim[(j+n)%n];
      if(!v)continue;
      const cut=c.cutAt(v.y);
      const ax=v.x*cut.x+(v.dx+v.x*(1-cut.x))*c.cloth.z;
      const az=v.z*cut.y+(v.dz+v.z*(1-cut.y))*c.cloth.z;
      if(Math.abs(x-ax)>.029+best || Math.abs(z-az)>.053+best)continue;
      c.hemOffset(v.x,v.y,v.z,point);
      best=edgeHit(x-ax-point.x,y-v.y-v.dy*c.cloth.z-point.y,z-az-point.z,reach,best,push);
    }
  }
}
function shirt(c,profile,r,braid){
  const ring=profile.shirt;
  const x=local.x,y=local.y,z=local.z;
  if(y<.84-r || y>ring.top+.069+r || Math.abs(x)>.234+r || z<-.197-r || z>.285+r)return;
  fitVolume(c,sample.copy(local),true);
  if(y>1.214 && Math.abs(x)>.031){
    ring.read(x,y,z);
    const f=ring.weight(ring.bridge);
    if(f>.002) {
      const m=delta;
      shoulder(c,x,m);
      ring.read(x-f*m.x,y-f*m.y,z-f*m.z);
      sample.addScaledVector(m,-.5*(f+ring.weight(ring.bridge)));
    }
  }
  if(y>1.01 && y<1.46){
    const rib=Math.max(0,1-((y-1.222)/.202)**2);
    const k=c.u.uBreath.value*rib*rib;
    sample.x-=x*.027*k;
    sample.z-=z*.058*k;
    sample.y-=.005*k*smooth(z,-.08,.105);
    if(z>.01){
      const tug=c.tug.x;
      if(tug){
        const side=Math.sign(tug);
        const l=Math.hypot((x-side*.057)/.155,(y-1.384)/.162);
        const stretch=Math.abs(tug)*(1-smooth(l,.04,1))*smooth(z,.01,.065);
        sample.x-=side*stretch*.008;
        sample.y-=stretch*.012;
        sample.z-=stretch*.043;
      }
      const weight=(1-smooth(Math.abs(x),.075,.154))*smooth(z,.035,.101)*
        smooth(y,1.066,1.219)*(1-smooth(y,1.286,1.40));
      const support=c.support;
      sample.x-=c.u.uDrift.value*weight;
      sample.y-=(support.y+(support.x-support.y)*smooth(sample.x,-.062,.062))*weight;
    }
  }
  let pad=.0024;
  if(y<1.26){
    // Undo the very same fold, pull and hem rise used to draw the cloth.
    // At the arm-side seam pull towards that grip only.
    const h=c.hemFit;
    let py=y<1.12?Math.max(.906,y+.024*(1-smooth(y,.928,1.099))-h.x*.064):y;
    if(y<1.128 && (Math.abs(h.y)>.08 || h.x>.21)){
      c.hemOffset(clamp(x,-.16,.16),py,clamp(z,-.131,.131),offsets);
      py=clamp(y-offsets.y,.909,1.195);
    }
    const cut=c.cutAt(py);
    let ax=clamp(x/cut.x,-.169,.169),az=clamp(z/cut.y,-.15,.124);
    if((h.y && py<1.05 && az>.01) || h.x>.22 || py>1 && py<1.125){
      c.hemOffset(ax,py,az,offsets);
      py=clamp(y-offsets.y,.909,1.26);
      ax=clamp((x-offsets.x)/cut.x,-.169,.169);
      az=clamp((z-offsets.z)/cut.y,-.15,.124);
    }
    c.hemOffset(ax,py,az,offsets);
    sample.sub(offsets);
    if(c.cloth.z!==1){
      ring.read(sample.x,sample.y,sample.z);
      pad+=ring.weight(ring.drape)*(c.cloth.z-1);
    }
    // Narrow raised binding at the side seam is smaller than a sector.
    pad+=.0016*smooth(Math.abs(sample.x),.11,.135)*(1-smooth(Math.abs(sample.z),.022,.063));
  }
  collide(ring,sample,r,pad,push,braid);
}
function pelvis(c,profile,r){
  const {x,y,z}=local;
  if(y<.925-r || y>1.044+r || Math.abs(x)>.215+r || Math.abs(z)>.185+r)return;
  sample.copy(local);
  if(z<-.012 && y<.945 && y>.729)sample.sub(panelShift(c,x,y,z,delta));
  collide(profile.hip,sample,r,.0018,push);
}
// Evaluate in the pelvis frame. The local transforms and the deformed
// vertex cache belong to a single rig, never to its shared cut.
const topQ=new Quaternion(), lt=V(), rt=V();
const surfacePoint=V(),direction=V(),ab=V(),ac=V(),cross=V(),nearest=V();
const triangle=new Triangle();
const patchMemo=new WeakMap();
const poseQ=()=>new Quaternion();
// Rotation minus identity in the pelvis frame. This lets a batch of
// spheres share the same two joint transforms without a per-sphere
// quaternion multiplication or a temporary vector.
function rotationDelta(q,m){
  const {x,y,z,w}=q;
  m[0]=-2*(y*y+z*z);m[1]=2*(x*y-z*w);m[2]=2*(x*z+y*w);
  m[3]=2*(x*y+z*w);m[4]=-2*(x*x+z*z);m[5]=2*(y*z-x*w);
  m[6]=2*(x*z-y*w);m[7]=2*(y*z+x*w);m[8]=-2*(x*x+y*y);
}
function patchPose(c,mesh){
  let cache=patchMemo.get(c);
  if(!cache || cache.mesh!==mesh){
    cache={mesh,tick:0,l:poseQ(),r:poseQ(),a:V(),b:V(), flags:new Uint32Array(mesh.seams.length),
      points:mesh.seams.map(()=>V()),data:new Float64Array(4*mesh.chunks.length), box:new Float64Array(6), probes:[],
      left:new Float64Array(9),right:new Float64Array(9)};
    patchMemo.set(c,cache);
  }
  const {l,r,a,b}=cache, q=topQ.copy(c.wq[0]).invert(),s=1/c.scale;
  shift.subVectors(c.wp[20],c.wp[0]).applyQuaternion(q).multiplyScalar(s).add(c.bind[0]);
  delta.subVectors(c.wp[24],c.wp[0]).applyQuaternion(q).multiplyScalar(s).add(c.bind[0]);
  if(cache.tick && l.equals(legTurn.multiplyQuaternions(q,c.wq[20])) &&
     r.equals(legTurn.multiplyQuaternions(q,c.wq[24])) &&
     a.equals(shift) && b.equals(delta) && cache.tug===c.tug.y &&
     cache.sx===c.seat.x && cache.sy===c.seat.y && cache.sz===c.seat.z && cache.sw===c.seat.w)return cache;
  a.copy(shift); b.copy(delta);
  l.multiplyQuaternions(q,c.wq[20]);
  r.multiplyQuaternions(q,c.wq[24]);
  cache.tug=c.tug.y;
  cache.sx=c.seat.x;cache.sy=c.seat.y;cache.sz=c.seat.z;cache.sw=c.seat.w;
  cache.slack=Math.max(Math.abs(cache.sx),Math.abs(cache.sy))+
    Math.abs(cache.sz)+Math.abs(cache.sw)+.042*Math.abs(cache.tug);
  cache.tick++;
  const dl=2*Math.sqrt(Math.max(0,1-cache.l.w**2));
  const dr=2*Math.sqrt(Math.max(0,1-cache.r.w**2));
  const u=mesh.centers,A=cache.left,B=cache.right,data=cache.data;
  rotationDelta(l,A);rotationDelta(r,B);
  const x1=a.x-c.bind[20].x,y1=a.y-c.bind[20].y,z1=a.z-c.bind[20].z;
  const x2=b.x-c.bind[24].x,y2=b.y-c.bind[24].y,z2=b.z-c.bind[24].z;
  let minX=1,maxX=-1,minY=2,maxY=0,minZ=1,maxZ=-1;
  for(let j=0,i=0;j<u.length;j+=14,i+=4){
    const wl=u[j+4],wr=u[j+5],lx=u[j+8],ly=u[j+9],lz=u[j+10],rx=u[j+11],ry=u[j+12],rz=u[j+13];
    const x=u[j]+x1*wl+x2*wr+A[0]*lx+A[1]*ly+A[2]*lz+B[0]*rx+B[1]*ry+B[2]*rz;
    const y=u[j+1]+y1*wl+y2*wr+A[3]*lx+A[4]*ly+A[5]*lz+B[3]*rx+B[4]*ry+B[5]*rz;
    const z=u[j+2]+z1*wl+z2*wr+A[6]*lx+A[7]*ly+A[8]*lz+B[6]*rx+B[7]*ry+B[8]*rz;
    const pad=cache.slack+u[j+3]+u[j+6]*dl+u[j+7]*dr;
    data[i]=x;data[i+1]=y;data[i+2]=z;data[i+3]=pad;
    minX=Math.min(minX,x-pad);maxX=Math.max(maxX,x+pad);
    minY=Math.min(minY,y-pad);maxY=Math.max(maxY,y+pad);
    minZ=Math.min(minZ,z-pad);maxZ=Math.max(maxZ,z+pad);
  }
  cache.box[0]=minX;cache.box[1]=minY;cache.box[2]=minZ;
  cache.box[3]=maxX;cache.box[4]=maxY;cache.box[5]=maxZ;
  return cache;
}
const legTurn=poseQ();
function transform(c,cache,v,out){
  if(v.l)lt.subVectors(out,c.bind[20]).applyQuaternion(cache.l).add(cache.a).sub(out);
  if(v.r)rt.subVectors(out,c.bind[24]).applyQuaternion(cache.r).add(cache.b).sub(out);
  if(v.l)out.addScaledVector(lt,v.l);
  if(v.r)out.addScaledVector(rt,v.r);
}
function placed(c,cache,index){
  const p=cache.points[index];
  if(cache.flags[index]===cache.tick)return p;
  cache.flags[index]=cache.tick;
  const v=cache.mesh.seams[index],h=c.tug.y;
  p.set(v.x,v.y,v.z);
  if(v.arch){
    const k=v.arch,up=cache.sy+(cache.sx-cache.sy)*v.side;
    p.x+=k*cache.sz;
    p.y+=k*up;
    p.z+=k*(cache.sw+rideDepth*up);
  }
  if(h*v.x>0 && v.lift){
    p.x+=.023*h*v.lift;
    p.y-=.034*Math.abs(h)*v.lift;
    p.z+=.005*Math.abs(h)*v.lift;
  }
  transform(c,cache,v,p);
  return p;
}
function foldedPanel(c,p,r,out){
  const f=relative(c,p,0,local);
  if(f.y<.666-r || f.y>1.083+r || Math.abs(f.z)>.235+r)return;
  // Quickly discard a point above the belt, beyond either hip, or
  // down the free part of a leg. Only a folded seam needs triangles.
  const d2=f.x*f.x+f.z*f.z;
  if(d2>(.26+r)**2)return;
  if(d2<.065**2 && f.y>.799 && f.y<.911 && out.lengthSq()>.00025)return;
  const mesh=c.garment.patch,cache=patchPose(c,mesh);
  let near=r+.007,best=near**2,i=0,side=0;
  const bounds=cache.data,box=cache.box;
  if(f.x<box[0]-near || f.x>box[3]+near || f.y<box[1]-near ||
      f.y>box[4]+near || f.z<box[2]-near || f.z>box[5]+near)return;
  // Neighbouring fingertips usually share the same small set of
  // possible patches. Retain it for as long as their transforms match.
  const bits=f.x<0?0:1;
  let set=cache.probes[bits];
  if(!set)set=cache.probes[bits]={p:V(),tick:-1,list:[]};
  const halo=.07;
  if(set.tick!==cache.tick || set.p.distanceToSquared(f)>(halo+set.range-near)**2 || near>halo+set.range){
    set.tick=cache.tick;set.range=near;
    set.p.copy(f);
    set.list.length=0;
    for(let j=0;j<bounds.length;j+=4){
      const bound=near+halo+bounds[j+3];
      const dx=bounds[j]-f.x;
      if(dx>bound || dx< -bound)continue;
      const dy=bounds[j+1]-f.y;
      if(dy>bound || dy< -bound)continue;
      const dz=bounds[j+2]-f.z;
      if(dx*dx+dy*dy+dz*dz<=bound*bound)set.list.push(j);
    }
  }
  for(let z=0;z<set.list.length;z++){
    i=set.list[z];
    const bound=near+bounds[i+3];
    const dx=bounds[i]-f.x;
    if(dx>bound || dx< -bound)continue;
    const dy=bounds[i+1]-f.y;
    if(dy>bound || dy< -bound)continue;
    const dz=bounds[i+2]-f.z;
    if(dx*dx+dy*dy+dz*dz>bound*bound)continue;
    const part=mesh.chunks[i>>2];
    const ids=part.ids;
    for(let k=0;k<ids.length;k+=3){
      const a=placed(c,cache,ids[k]);
      if(a.distanceToSquared(f)>(r+.062)**2)continue;
      triangle.a=a;triangle.b=placed(c,cache,ids[k+1]);triangle.c=placed(c,cache,ids[k+2]);
      triangle.closestPointToPoint(f,surfacePoint);
      const d=surfacePoint.distanceToSquared(f);
      if(d>=best)continue;
      ab.subVectors(triangle.b,a);
      ac.subVectors(triangle.c,a);
      cross.crossVectors(ab,ac);
      if(cross.lengthSq()<1e-12)continue;
      best=d;near=Math.sqrt(d);
      nearest.subVectors(f,surfacePoint);
      side=cross.dot(nearest)<0?-1:1;
      if(d<1e-10)direction.copy(cross);
      else direction.copy(nearest).multiplyScalar(side);
    }
  }
  if(!side)return;
  const depth=(r+.0025-side*near)*c.scale;
  if(depth<=0 || depth*depth<=out.lengthSq())return;
  out.copy(direction).setLength(depth).applyQuaternion(c.wq[0]);
}

function leg(c,p,j,ring,r,out,withShin){
  const s=c.scale;
  // First reject points farther from the bone than the deepest fold.
  const a=c.wp[j], b=c.wp[j+1];
  axis.subVectors(b,a);
  const f=clamp(origin.subVectors(p,a).dot(axis)/(axis.lengthSq()||1),0,1);
  const d=origin.addScaledVector(axis,-f).lengthSq();
  if(d<((ring.crest+.03+r)*s)**2 && f>.137-r*3){
    relative(c,p,j,sample);
    const {x,y,z}=sample;
    if(y>.729 && y<.945 && z<-.012)sample.sub(panelShift(c,x,y,z,delta));
    const side=ring.side,t=c.tug.y;
    if(t*side>0 && y>.675 && y<.92){
      const grip=Math.abs(t)*smooth(x*side,.046,.164)*(1-smooth(y,.74,.92));
      sample.x-=side*grip*.023;
      sample.y+=grip*.034;
      sample.z-=grip*.005;
    }
    push.set(0,0,0);
    collide(ring,sample,r,.002,push);
    if(push.lengthSq()>0){
      push.multiplyScalar(s).applyQuaternion(c.wq[j]);
      if(push.lengthSq()>out.lengthSq())out.copy(push);
    }
  }
  if(!withShin && f<.97)return;
  axis.subVectors(c.wp[j+2],b);
  const u=clamp(origin.subVectors(p,b).dot(axis)/(axis.lengthSq()||1),0,withShin?1:.018);
  const ds=origin.addScaledVector(axis,-u).lengthSq(),rad=(.054-.014*u+r)*s;
  if(ds<rad*rad && ds>1e-10){
    origin.setLength(Math.min(.08*s,rad-Math.sqrt(ds)));
    if(origin.lengthSq()>out.lengthSq())out.copy(origin);
  }
}

// Sample the loaded front after cloth inertia but before the final skin
// matrices exist. Keep material points from the real cut, including
// near the lower turn. Only a player close to the floor needs this grid.
function landingPatch(c) {
  const {position:p,aX:id}=c.layers[1][1].attributes, grid=new Map();
  for(let i=0;i<p.count;i++){
    if(id.getX(i)!==28)continue;
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    if(y<1.035 || y>1.376 || z<.046 || Math.abs(x)>.136)continue;
    const cell=Math.round(x/.020)*64+Math.round((y-1)/.018);
    if((grid.get(cell)?.z??0)<z)grid.set(cell,{i,z});
  }
  return Array.from(grid.values(),v=>v.i);
}
export function landingTilt(c,forward){
  const {position:p,aDrape:d,aJ,aW}=c.layers[1][1].attributes;
  const ids=c.garment.landing??=landingPatch(c);
  const w=c.wp,q=c.wq,s=c.scale, breath=c.u.uBreath.value;
  let tilt=0;
  for(const i of ids){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i), cut=c.cutAt(y);
    const mask=(1-smooth(Math.abs(x),.075,.154))*smooth(z,.035,.101)*
      smooth(y,1.066,1.219)*(1-smooth(y,1.286,1.40));
    const travel=c.support.y+(c.support.x-c.support.y)*smooth(x,-.062,.062);
    const air=breath*Math.max(0,1-((y-1.222)/.202)**2)**2;
    local.set(x*(cut.x+c.jerseyStretch(y,z)-1+.027*air)+d.getX(i)*c.cloth.z+mask*c.u.uDrift.value,
      y+d.getY(i)*c.cloth.z+travel*mask+.005*air*smooth(z,-.08,.105),
      z*(cut.y+.058*air)+d.getZ(i)*c.cloth.z+c.jerseyFront(x,y)*smooth(z,.015,.065));
    if(y<1.26)local.add(c.hemOffset(x,y,z,offsets));
    fitVolume(c,local);
    point.set(0,0,0);
    for(let j=4*i;j<4*i+4;j++){
      const k=aJ.array[j],weight=aW.array[j];
      if(weight)point.addScaledVector(aux.subVectors(local,c.bind[k]).applyQuaternion(q[k])
        .multiplyScalar(s).add(w[k]),weight/255);
    }
    // The follow-through pivots through the pelvis. Some weight
    // remains on the hip, which rises much less than the shoulders.
    const height=point.y/s, arm=point.sub(w[0]).dot(forward)/s;
    const gap=-.007-height;
    const ease=gap<-.01?0:gap<.01?(gap+.01)**2/.04:gap;
    tilt=Math.max(tilt,ease/Math.max(.175,arm+.082));
  }
  return Math.min(.25,tilt);
}

export function kitShell(c){
  return c.court && c.layers && c.cut ? measure(c) : null;
}
export function outsideKit(c,p,r,out,chestOnly=false,braid=false,legsOnly=false,skipLegs=false){
  out.set(0,0,0);
  const s=c.scale, profile=c.garment;
  // Broad phase in world space. These are rejection bounds only: they
  // never move a hand and are deliberately wider than any active cut.
  const hip=p.distanceToSquared(c.wp[0]);
  const top=!legsOnly && p.distanceToSquared(c.wp[2])<((chestOnly?.32:.465)+r)**2*s*s;
  if(top){
    if(chestOnly){
      const pt=relative(c,p,2,local);
      if(pt.y<.987 || pt.y>1.485 || pt.z<-.128 || Math.abs(pt.x)>.226+r || pt.z>.311+r)return false;
    }
    ribs(c,p);
    if(c.volume && local.z>.058 && local.y>1.025)frontFrame(c,p);
    if(chestOnly && (local.y<1.09 || local.y>1.36 || local.z<.005))return false;
    push.set(0,0,0);
    shirt(c,profile,r,braid);
    if(!chestOnly){pelvis(c,profile,r);rim(c,profile,r,braid);}
    if(push.lengthSq()>0)out.copy(push).multiplyScalar(s).applyQuaternion(blendQ);
    if(!braid && local.y>1.239-r && local.y<1.443+r && local.z>.042-r)
      yokeHit(c,p,profile,r,out);
  }
  if(!skipLegs && !chestOnly && hip<((legsOnly?1.055:.606)+r)**2*s*s){
    leg(c,p,20,profile.left,r,out,legsOnly);
    leg(c,p,24,profile.right,r,out,legsOnly);
    if(!braid && hip<((.29+r)*s)**2)foldedPanel(c,p,r,out);
  }
  return out.lengthSq()>1e-8;
}
