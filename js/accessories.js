// One batched head attachment. Local coordinates use the same head pivot and
// per-character scale as the eyes, so glasses follow even a diving player.
import * as T from './vendor/three.module.min.js';
import { Builder } from './props.js';
import { DYES,fit,casual,activeFit } from './fashion.js';
import { dressOutside } from './tailoring.js';
import { GEAR,SLOTS } from './equipment.js';
import { NATURE } from './anim.js';

const tau=Math.PI*2, glint='#fffbee';
function knit(b,rows,ink,ease=1,off=.0,segments=28){
  // Section of an elliptical crown with a fitted inner return at the edge.
  const g=new T.LatheGeometry(rows.map(([r,h])=>new T.Vector2(r,h)),segments);
  b.add(g,new T.Matrix4().makeScale(ease,1,1).setPosition(0,0,off),ink);
}
function brim(b,s,k,edge,flat){
  const xyz=(x,t,y)=>[x*.143,.177-.02*t-(flat?0:.02*x*x)+y,s*(.027+(.134+t*.083)*Math.sqrt(1-.93*x*x))];
  for(let i=0;i<20;i++){
    const l=i/10-1,r=l+.1,hl=xyz(l,1,-.003),hr=xyz(r,1,-.003);
    b.rod(hl,hr,.0038,edge,5);
    const pts=[];
    for(const t of [0,1])for(const x of [l,r])pts.push(...xyz(x,t,0));
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(s>0?[0,2,1,1,2,3]:[0,1,2,1,3,2]);g.computeVertexNormals();
    b.add(g,new T.Matrix4(),k);
  }
}
function cap(b,id,[,cloth,alt,tape]){
  if(!id)return;
  const turn=id===2?-1:1;
  if(id===8){
    b.ball(.012,.221,.0,.157,cloth,1.10,.54,1.04,new T.Euler(.03,0,-.19),24);
    b.ball(-.012,.307,.0,.012,alt,.7,1,.7);
    knit(b,[[.139,.18],[.155,.18],[.157,.203]],alt,.967);
    b.ball(.094,.226,.149,.013,tape,1.04,1,.44);return;
  }
  if(id===5||id===6){
    knit(b,[[.154,.165],[.158,.195],[.15,.232],[.126,.265],[.087,.302],[.048,.316],[0,.319]],cloth,.96);
    knit(b,[[.149,.157],[.163,.16],[.163,.2],[.151,.208]],alt,.96);
    for(let i=0;i<38;i++){
      const a=tau*i/38,x=.156*Math.cos(a),z=.163*Math.sin(a);
      b.rod([x,.166,z],[x,.196,z],.0016,cloth,5)
    }
    if(id===6)b.ball(0,.334,-.025,.043,tape);
    else b.box(.018,.18,.163,.03,.028,.003,cloth);
    return;
  }
  if([3,4,9,10,12].includes(id)){
    const r=id===10?.253:id===9?.213:id===4?.185:.194;
    const low=id===3?.136:id===4?.125:id===12?.18:.156;
    knit(b,[[.151,.164],[.147,.216],[.135,.265],[.12,.284],[.089,.294],[0,.295]],cloth,.976);
    knit(b,[[.150,.166],[.159,.175],[.155,.206]],alt,.976);
    knit(b,[[.14,.172],[r,low],[r,low+.004],[.151,.181]],id===12?alt:cloth,.967);
    knit(b,[[r-.006,low],[r+.002,low+.001],[r+.002,low+.006]],tape,.967);
    if(id===12)knit(b,[[r,.18],[r+.004,.23],[r-.009,.23],[r-.013,.192]],cloth,.967);
    return;
  }
  if(id!==7){
    knit(b,[[.153,.164],[.155,.185],[.153,.212],[.14,.249],[.119,.271],[.09,.286],[.046,.299],[.0,.302]],cloth,.96);
    for(let i=0;i<6;i++){
      const a=(i+.5)*tau/6,X=Math.sin(a)*.96,Z=Math.cos(a);
      let u=[0,.303,0];
      for(const [x,y] of [[.079,.294],[.12,.272],[.145,.246],[.156,.208],[.156,.18]]){
        let v=[x*X,y,x*Z];b.rod(u,v,.0014,alt,5);u=v;
      }
    }
    b.ball(0,.303,0,.012,alt,1,.74,1);
    b.ball(0,.226,turn*.151,.023,alt,1,1,.25);
    b.ball(0,.228,turn*.156,.012,tape,.62,1,.2);
  }
  knit(b,[[.149,.16],[.158,.165],[.158,id===7?.207:.18]],id===7?cloth:alt,.966);
  brim(b,turn,id===11?alt:cloth,tape,id===11);
}
function frames(b,id,[,rim,,accent],eye){
  if(!id)return;
  const start=b.p.length;
  const sunglass=id>=7&&id<=11, sport=id>=11;
  for(const s of [-1,1]){
    const X=.049*s,y=.103;
    const square=[2,3,6,8,11,12].includes(id),cat=id===4||id===10;
    const tx=cat?.047:.041,tz=id===9?.033:sport?.024:.028;
    const sides=id===5?6:24;
    const pt=i=>{
      const a=i*tau/sides,sign=t=>square?Math.sign(t)*Math.pow(Math.abs(t),.54):t;
      const u=sign(Math.cos(a)),v=sign(Math.sin(a));
      return [X+s*u*tx,y+v*tz+(cat?.014*u:0),.142-.018*u-(.003*u*u)];
    };
    for(let i=0;i<sides;i++){
      const a=pt(i),d=pt(i+1);
      const r=sport?.004:id===6&&i<sides/2?.0052:id===1?.0019:.0031;
      if(id!==3||i<sides/2)b.rod(a,d,r,rim,5);
      if(sunglass){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute([X,y,.145,...a,...d],3));
        g.computeVertexNormals();b.add(g,new T.Matrix4(),i>=2&&i<6?'#484368':'#272641');
      }
    }
    if(sunglass){
      b.rod([X-s*.023,y+.007,.158],[X-s*.012,y+.018,.152],.0028,glint,4);
      b.rod([X-s*.012,y+.006,.152],[X-s*.005,y+.013,.148],.0016,glint,4);
    }
    b.rod(pt(0),[.109*s,y+.001,.059],sport?.006:.0026,rim,5);
    b.rod([.109*s,y+.001,.059],[.117*s,y+.008,-.006],sport?.006:.003,rim,5);
    b.ball(.093*s,y+.003,.119,.0049,accent,1,.78,.86);
  }
  b.rod([-.012,.109,.158],[.012,.109,.158],sport?.009:.0031,rim,6);
  // Bind to the sculpted eyes, not to the eyebrows or the fringe.
  for(let i=start;i<b.p.length;i+=3){
    b.p[i]*=Math.max(.93,Math.min(1.1,eye[0]/.0465));
    b.p[i+1]+=eye[1]-1.506-.104;
    b.p[i+2]=b.p[i+2]*.785+(eye[2]-.0821);
  }
}
function earrings(b,id,[,stone,thread,rim]){
  if(!id)return;
  for(const s of [-1,1]){
    const x=s*.113,y=.023,z=.006;
    b.ball(x,y,z,.008,stone,1,1,.83);b.ball(x-.002,y+.002,z+.005,.003,glint);
    if(id===2||id===7){
      const m=new T.Matrix4().makeRotationY(s*.75).setPosition(x,y-.012,z);
      b.add(new T.TorusGeometry(id===7?.012:.018,.003,5,16,id===7?4.9:tau),m,stone);
    }else if(id===4||id===5||id===8){
      const n=id===8?5:id===4?2:1;
      b.rod([x,y,z],[x,y-.029,z],.0019,thread,5);
      for(let i=0;i<n;i++)b.ball(x,y-(i+1)*.033/n,z,n===5?.005:.009,i%2?rim:stone,1,n===1?1.6:1,.8);
    }else if(id===6||id===3){
      for(let i=0;i<5;i++){
        const a=i*tau/5,v=[x+.012*Math.sin(a),y+.012*Math.cos(a),z];
        if(id===6)b.ball(...v,.006,rim);
        else b.rod([x,y,z],v,.005,stone,6,.0005);
      }
    }
  }
}
// Fit a hat once per haircut, in unscaled head coordinates. A percentile
// keeps a loose high strand, ribbon or ponytail from widening the whole band.
const measurements=new WeakMap();
export function sizeBand(c){
  const geo=c.hairGeo[1];
  if(measurements.has(geo))return measurements.get(geo);
  const {position:p,aX,aJ}=geo.attributes, width=[],length=[];
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    if(y<1.615||y>1.676||aX.getX(i)!==7||aJ.getX(i)!==5)continue;
    width.push(Math.abs(p.getX(i)));
    length.push(Math.abs(p.getZ(i)+.008));
  }
  const pick=(a,f)=>a.sort((a,b)=>a-b)[Math.floor(.974*a.length)]||f;
  const x=T.MathUtils.clamp(pick(width,c.hairX)+.007,.125,.148);
  const z=T.MathUtils.clamp(pick(length,c.hairZ)+.007,.139,.161);
  const y=T.MathUtils.clamp(.134+.17*(c.crown-1.765),.128,.141);
  const fit={x,y,z};
  measurements.set(geo,fit);
  return fit;
}
function fittedCap(b,c,id,dye){
  if(!id)return;
  const {x,y,z}=sizeBand(c);
  const seat=y+(id===8?.009:0);
  const shade=id===7?-1:id===1||id===11||id===10||id===9?.90:id===3||id===4?.76:.29;
  c.u.uCap.value.set(x-.004,z-.004,seat,shade);
  cap(b,id,dye);
  const underside=new T.Color(dye[1]).multiplyScalar(.42);
  knit(b,[[.126,.165],[.141,.158],[.152,.160],[.155,.165]],underside,.96);
  const sx=x/.148, sz=z/.155, sy=id===8?.944:.946;
  for(let i=0;i<b.p.length;i+=3){
    const X=b.p[i]*sx,Z=b.p[i+2]*sz;
    const pitch=Z>0?.041:.078;
    b.p[i]=X;b.p[i+1]=seat+(b.p[i+1]-.16)*sy-pitch*Z;
    b.p[i+2]=Z;
    const n=b.n;
    n[i]/=sx;n[i+1]/=sy;n[i+2]=n[i+2]/sz+n[i+1]*pitch;
    const len=Math.hypot(n[i],n[i+1],n[i+2])||1;
    for(let j=i;j<i+3;j++)n[j]/=len;
  }
}
function attach(c,a){
  const fixed=['neat','goggle'].includes(c.look.style);
  const glass=fixed?0:a?.glass||0;
  const tag=a&&(a.hat||glass||a.ear)?[a.hat,glass,a.ear,a.hatDye,a.glassDye,a.earDye].join('.'):'';
  if(tag===(c.gearTag||''))return;
  c.releaseAccessories?.();if(!tag)return;
  const b=new Builder();
  fittedCap(b,c,a.hat,DYES[a.hatDye]);frames(b,glass,DYES[a.glassDye],c.face.eye);earrings(b,a.ear,DYES[a.earDye]);
  const mesh=b.mesh({side:T.DoubleSide});
  c.gearTag=tag;c.headwear=mesh;
  mesh.frustumCulled=false;mesh.renderOrder=3.4;
  c.mesh.add(mesh);
  c.syncAccessories=()=>{
    mesh.position.copy(c.wp[5]);mesh.quaternion.copy(c.wq[5]);
    mesh.scale.setScalar(c.scale*c.headFit);mesh.updateMatrix();
    mesh.visible=c.seen!==false&&c.fd>.38;
  };
  c.releaseAccessories=()=>{
    c.u.uCap.value.set(0,0,0,0);
    mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();
    c.gearTag='';c.headwear=null;c.syncAccessories=c.releaseAccessories=null;
  };
  c.syncAccessories();
}
export function matchGear(c,worn={}){
  if(!c.u?.uSport)return;
  Object.keys(SLOTS).forEach((slot,i)=>{
    const q=GEAR[worn[slot]],u=c.u.uSport.value[i];
    if(q?.slot!==slot){u.set(0,0,0,0);return;}
    const {r,g,b}=new T.Color(q.color);
    u.set(r,g,b,q.pts-1);
  });
}
export function changeFit(c,look,playing=false){
  if(!c.court)return;
  const a=look&&activeFit(look,playing);
  matchGear(c);
  dressOutside(c,a,playing);
  attach(c,a);
}
export function stylePlayer(c,k,save,playing=false){
  const s=save.d.saga;
  changeFit(c,k==='me'?fit(s?.closet?.wear):casual(k,NATURE[k],s?.day||1),playing);
}
