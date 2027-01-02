import {seatDrop,rearOffset,panelShift} from '../js/shorts.js';
// QA only. Evaluate the rendered high-detail garment without consulting
// the collision profiles. Includes the shoulder bridge and the moving hem.
import {Vector3,MathUtils,Triangle,Ray} from '../js/vendor/three.module.min.js';
import {fitVolume} from '../js/soft-volume.js';
const smooth=MathUtils.smoothstep;
const tmp=new Vector3(), fabric=new Vector3();
export function clothPoint(c,i,out,vertex=c.layers[1][1].attributes,before,raw=false){
  const {position,aX,aN,aW,aJ,aDrape}=vertex;
  const id=aX.getX(i), shirt=id>=28 && id<=30;
  const a=position.getX(i),b=position.getY(i),d=position.getZ(i);
  const cut=c.cutAt(b),pull=aDrape.getW(i),w=pull===1?c.cloth.x:pull===2?c.cloth.y:c.cloth.z;
  const k=aX.getW(i)*.0118*c.u.uBuild.value/(255*127);
  let x=a*cut.x+aDrape.getX(i)*w+k*aN.getX(i);
  let y=b+aDrape.getY(i)*w+k*aN.getY(i);
  let z=d*cut.y+aDrape.getZ(i)*w+k*aN.getZ(i);
  if(pull===3)y+=.105*(1-c.cloth.y-(c.cloth.x-c.cloth.y)*smooth(a,-.14,.14))*(1-smooth(b,.89,1.19));
  if(shirt){
    if(c.tug.x && d>.01){
      const sign=Math.sign(c.tug.x);
      const t=Math.hypot((a-sign*.057)/.155,(b-1.384)/.162);
      const scale=Math.abs(c.tug.x)*(1-smooth(t,.04,1))*smooth(d,.01,.065);
      x+=sign*.008*scale;y+=.012*scale;z+=.043*scale;
    }
    const breath=c.u.uBreath.value*Math.max(0,1-((b-1.222)/.202)**2)**2;
    x+=a*.027*breath;y+=.005*breath*smooth(d,-.08,.105);z+=d*.058*breath;
    if(b<1.26){
      c.hemOffset(a,b,d,fabric);
      x+=fabric.x;y+=fabric.y;z+=fabric.z;
    }
    const panel=(1-smooth(Math.abs(a),.075,.154))*smooth(d,.035,.101);
    const v=panel*smooth(b,1.066,1.219)*(1-smooth(b,1.286,1.40));
    x+=v*c.u.uDrift.value;
    y+=v*(c.support.y+(c.support.x-c.support.y)*smooth(a,-.062,.062));
    x+=a*(c.jerseyStretch(b,d)-1);
    z+=c.jerseyFront(a,b)*smooth(d,.015,.065);
    // Isolate the soft deformation from bone rotations when testing for
    // inside-out folds at the collar during a swing.
    if(before){
      before.set(x,y,z);
      return fitVolume(c,out.copy(before));
    }
    fitVolume(c,fabric.set(x,y,z));
    x=fabric.x;y=fabric.y;z=fabric.z;
  }
  if(id===21 && c.tug.y && b>.67){
    const side=Math.sign(c.tug.y);
    const k=Math.abs(c.tug.y)*smooth(a*side,.046,.164)*(1-smooth(b,.74,.92));
    x+=side*k*.023;y-=k*.034;z+=k*.005;
  }
  if((id===20||id===21) && b>.684 && b<.982 && d<-.006){
    const shift=panelShift(c,a,b,d,tmp);
    x+=shift.x;y+=shift.y-seatDrop(c,a,b,d);z+=shift.z-rearOffset(c,a,b,d);
  }
  out.set(0,0,0);
  const B=c.B;
  for(let j=i*4;j<i*4+4;j++){
    const wt=aW.array[j];
    if(!wt)continue;
    const q=12*aJ.array[j];
    tmp.set(B[q]*x+B[q+1]*y+B[q+2]*z+B[q+3],B[q+4]*x+B[q+5]*y+B[q+6]*z+B[q+7],B[q+8]*x+B[q+9]*y+B[q+10]*z+B[q+11]);
    out.addScaledVector(tmp,wt/255);
  }
  // Compare the contact shell with the post-skin strap, including the
  // player and shoulder orientation that the renderer interpolates.
  const ax=Math.abs(a);
  if(shirt && c.restFit && b>1.311 && ax>.063){
    const side=Math.sign(a),j=12*(side>0?7:14);
    const lift=side*(B[37]*B[j]+B[41]*B[j+4]+B[45]*B[j+8])
      /(c.scale*Math.hypot(B[j],B[j+4],B[j+8]));
    const raised=smooth(lift,-.54,.96);
    const t=smooth(raised,.21,.98)*smooth(ax,.063,.112)*smooth(b,1.311,1.39);
    if(t){
      const outer=smooth(ax,.083,.144);
      const dx=.013*side,dy=.011+.033*outer,dz=.020*outer*smooth(d,-.018,.047);
      tmp.set(B[36]*dx+B[37]*dy+B[38]*dz,B[40]*dx+B[41]*dy+B[42]*dz,B[44]*dx+B[45]*dy+B[46]*dz);
      out.addScaledVector(tmp,-t);
    }
  }
  if(!raw && out.y<.022 && shirt && c.restFit && b>1.02)
    out.y=.007+.015*MathUtils.clamp((out.y+.008)/.030,0,1)**2;
  return out;
}
const tri=new Triangle(),ray=new Ray(),test=new Vector3(),diff=new Vector3();
export class Surface {
  constructor(c){
    this.c=c;
    const geometry=c.layers[1][1], {position,aX}=geometry.attributes,indices=geometry.index.array;
    this.points=[];this.indices=[];this.shape=[];this.ids=[];
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],d=indices[i+2];
      const tag=aX.getX(a);
      if(!(tag===21 && position.getY(a)>.68 || tag>=28 && tag<=30))continue;
      for(const j of [a,b,d]){
        if(!this.points[j]){
          this.points[j]=new Vector3();
          this.ids.push(j);
        }
        this.indices.push(j);
      }
      this.shape.push(tag);
    }
  }
  pose(){
    for(const i of this.ids)clothPoint(this.c,i,this.points[i]);
    return this;
  }
  // Signed distance to actual triangles. Use a radial ray for a hand
  // beside the body; a ray pointing down an open hem is ambiguous.
  distance(p,axis){
    let best=Infinity,inside=false;
    const v=this.points, ids=this.indices;
    ray.origin.copy(p);
    ray.direction.subVectors(p,axis).normalize();
    for(let t=0;t<ids.length;t+=3){
      const a=v[ids[t]];
      if(a.distanceToSquared(p)>.0225)continue;
      tri.a=a;tri.b=v[ids[t+1]];tri.c=v[ids[t+2]];
      tri.closestPointToPoint(p,test);
      const d=diff.subVectors(test,p).lengthSq();
      if(d<best){
        best=d;
        this.near=ids[t];
      }
      if(!inside && ray.intersectTriangle(tri.c,tri.b,tri.a,true,test))inside=true;
    }
    return Math.sqrt(best)*(inside?-1:1);
  }
}
