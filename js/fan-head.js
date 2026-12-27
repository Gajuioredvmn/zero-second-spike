// Front rows use the athlete head, eyelids, mouth cavity and hair sweeps.
// Bake the shape deltas once per identity, then animate every visible seat
// using four instance values, without running a full player rig per seat.
import * as T from './vendor/three.module.min.js';
import { Face } from './face.js';
import { FFRAG, HAIR_INK, headAssets, shared } from './figure.js';
import { cast, locks, cheekPaint } from './fan-art.js';
import { accessories, fitHeadwear } from './fan-accessory.js';

const cuts=['shortpony','crop','tuck','slick','inkbob','libero','tower','wall',
  'samurai','wall','setter','slick','quick','inkbob','crop','tower',
  'tuck','slick','shortpony','wall','setter','libero','tower','crop'];
const wide=new Set([1,3,6,7,9,11,14,15,17,19,22,23]);
let stock,pending;
export function headsReady(){return !!stock;}
export function loadFanHeads(){
  return pending??=headAssets(cuts).then(({F,ink,hs,hairCel,hair})=>{
    stock=cast.map(([lid,y,gap,iris,lens,joy],i)=>{
      const broad=wide.has(i),sharp=lid==='sharp'||lid==='cat';
      const face=new Face(F,{
        w:broad?.041:(i%4-2)*.014,jaw:broad?.165:.016*(i%5-2),
        eye:broad?-.081:lid==='doe'?.08:.013,eyeH:broad?-.19:sharp?-.04:.01,
        chin:broad?.008:-.001*(i%5),tilt:sharp?.094:lid==='soft'?-.08:.018,
        mw:broad?.13:.045*(i%4-1),eyeY:(73-y)*.0009,gap:(gap-15)*.002
      });
      const poses={};
      function pose(key,m){
        face.apply(m);
        poses[key]=face.pos.array.map((v,j)=>v-face.P0[j]);
      }
      pose('rest',{MTH_Up:[.53,.19,.49,.31][i%4],MTH_Side:i%3===0?.26:0,
        BRW_Fun:.31,BRW_Up:[.06,.06+.12*(i%4)],EYE_Angry:sharp?.16:0});
      pose('call',{MTH_A:joy==='cry'?.85:.52,MTH_Joy:joy==='cry'?.15:.53,
        MTH_Wide:joy==='grin'?.44:.17,TEETH:.42,BRW_Up:.49,BRW_InDown:sharp?.45:0,
        CHEEK:.36,JAW:.20});
      pose('worry',{BRW_InUp:.60,BRW_Close:.34,MTH_O:.26,MTH_Down:.37,EYE_Surprised:.34});
      pose('shut',{EYE_Close:1});
      pose('laugh',{EYE_Joy:1});
      const {neck}=F.h.rng;
      const ix=F.index.array.filter((_,j)=>j<neck[0]||j>=neck[0]+neck[1]);
      const makeFace=()=>{
        const g=new T.InstancedBufferGeometry();
        g.setIndex(new T.BufferAttribute(ix,1));
        // Keep arena buffer lifetime separate from the athletes' VAOs.
        for(const k of ['aX','aB','uv','aN']){
          const a=F.at[k];
          g.setAttribute(k==='aN'?'packedN':k,new T.BufferAttribute(a.array,a.itemSize,a.normalized));
        }
        g.setAttribute('position',new T.BufferAttribute(face.P0,3));
        for(const k in poses)g.setAttribute(k,new T.BufferAttribute(poses[k],3));
        return g;
      };
      const cap=[1,7,14,19].includes(i),band=[3,9,17,21].includes(i);
      const hat=accessories(i,cap,band,lens,[6,19,23].includes(i));
      const hairData=packLocks(hair[i],hat,cap,band);
      const h=hair[i].h.shade, root=new T.Color(locks(i)), eye=new T.Color(iris);
      const highlight=root.clone().lerp(new T.Color('#ffead5'),.45);
      const uniforms={uInkT:ink,uHS:hs,uHairCel:hairCel,uParting:new T.Vector2((i%5-2)*.017,(i%3-1)*.23),uHSr:new T.Vector4(-.105-.210*(h%6),.255+.300*Math.floor(h/6),1/1.26,1/1.8),
        uI0:eye.clone().multiplyScalar(.32),uI1:eye,uI2:eye.clone().lerp(new T.Color('#ffde94'),.58),
        uLash:new T.Color('#291c27'),uBrow:root.clone().multiplyScalar(.72),
        uEP:new T.Vector4(broad?.89:1,1,1,0),uEy:new T.Vector4(0,0,broad?.062:.018,broad?.22:.88),
        uWink:joy==='wink'?1:0,uPaint:cheekPaint.has(i)?(i%2?-1:1):0,
        uFx:new T.Vector4(broad?.05:.32,0,0,0),uLook:new T.Vector2(),uFade:1,uDraw:1,
        uH:[root,root.clone().lerp(highlight,.18),highlight]};
      return {makeFace,hairData,joy,uniforms};
    });
  }).catch(e=>{
    // A missing cosmetic file must not prevent a match from starting.
    pending=null;
    console.warn('Using the portrait atlas for the near seats',e);
  });
}

// Keep only the vertices referenced by the secondary sweep, no player
// bones. Glasses and the brim share the same transform and draw call.
function packLocks(m,hat,cap,band){
  const remap=new Map(),p=[],n=[],color=[],uv=[],ix=[];
  for(const j of m.lo){
    if(!remap.has(j)){
      remap.set(j,p.length/3);
      p.push(...fitHeadwear(m.p[3*j],m.p[3*j+1],m.p[3*j+2],cap,band));
      for(let k=0;k<3;k++)n.push(m.n[j*4+k]/127);
      uv.push(m.uv[j*2]/65535,m.uv[j*2+1]/65535);
      color.push(-2,m.x[j*4+1]/255,m.x[j*4+2]/255);
    }
    ix.push(remap.get(j));
  }
  if(hat){
    const off=p.length/3;
    for(const j of hat.index.array)ix.push(off+j);
    for(const j of hat.attributes.position.array)p.push(j);
    for(const j of hat.attributes.normal.array)n.push(j);
    for(const j of hat.attributes.color.array)color.push(j);
    for(let j=0;j<hat.attributes.position.count;j++)uv.push(0,0);
    hat.dispose();
  }
  return {p:new Float32Array(p),n:new Float32Array(n),c:new Float32Array(color),
    uv:new Float32Array(uv),ix:new Uint16Array(ix)};
}

const transform=`
  uniform highp sampler2D joints;
  attribute vec4 action;
  vec4 row(int i){return texelFetch(joints,ivec2(i,int(action.x)),0);}
  varying vec3 vW,vN,vBind;
  varying vec2 vUv;
  void projectHead(vec3 pos,vec3 norm,float bias,float rim){
    vec4 a=row(3), b=row(4), c=row(5);
    mat3 basis=transpose(mat3(a.xyz,b.xyz,c.xyz));
    vN=normalize(basis*norm);
    vW=vec3(a.w,b.w,c.w)+basis*((pos-vec3(0.,1.60,-.010))*.895);
    vec4 v=viewMatrix*vec4(vW,1.);
    vUv=uv;
    #ifdef BORDER
      v.xyz+=(mat3(viewMatrix)*vN)*rim;
      bias+=.005;
    #endif
    gl_Position=projectionMatrix*v;
    float z=v.z-bias;
    gl_Position.z=(projectionMatrix[2][2]*z+projectionMatrix[3][2])/(-z)*gl_Position.w;
  }
`;
const faceVS=transform+`
  attribute vec4 packedN,aX;
  attribute vec3 rest,call,worry,shut,laugh,aB;
  uniform vec3 homeInk,awayInk;
  uniform float uWink;
  varying float vPart,vDeep,uMO;
  varying vec3 uFwd,uUp,uSkin,vStripe;
  varying vec2 uSh;
  void main(){
    vPart=aX.x;
    float mouth=action.y, tense=action.z, blink=action.w;
    float wink=uWink*smoothstep(.75,.96,mouth);
    uSh=vec2(max(blink,wink),blink);
    float close=mix(uSh.x,uSh.y,smoothstep(-.01,.01,position.x));
    vec3 p=position+mix(mix(rest,worry,tense),call,mouth)+close*mix(shut,laugh,smoothstep(.33,.62,mouth));
    vBind=aB;
    vDeep=p.z;
    uMO=.7*mouth+.24*tense;

    uSkin=row(45).rgb;
    vStripe=row(50).z<.5?homeInk:awayInk;
    uFwd=normalize(vec3(row(3).z,row(4).z,row(5).z));
    uUp=normalize(vec3(row(3).y,row(4).y,row(5).y));
    float bias=vPart==10.?-.010:vPart>=7.&&vPart<=9.?-.0012:vPart>=11.||vPart==4.?.0045:0.;
    projectHead(p,packedN.xyz,bias,.0016*aX.y/255.);
    #ifdef BORDER
      if(vPart>2.5)gl_Position=vec4(2.,0.,0.,1.);
    #endif
  }`;
const locksVS=transform+`
  attribute vec3 pigment;
  uniform vec3 homeInk,awayInk;
  varying vec3 vX;
  void main(){
    vX=pigment;
    vBind=position;
    if(pigment.x< -1.5){
      float swing=(1.-smoothstep(1.41,1.59,position.y))*sin(row(50).w+.83*position.x);
      vBind.x+=.007*swing;
    }else if(pigment.x<0.)vX=row(50).z<.5?homeInk:row(50).z<1.5?awayInk:row(46).rgb;
    else if(position.y<1.52)vBind.y-=action.y*.002;
    projectHead(vBind,normal,0.,pigment.x< -1.5?.0013:.0006);
  }`;
const locksFS=`
  uniform vec3 uH[3],uLight;
  uniform sampler2D uHairCel;
  uniform vec2 uParting;
  uniform float uInk,uDim;
  varying vec3 vW,vN,vBind,vX;
  varying vec2 vUv;
  void main(){
    vec3 N=normalize(vN),V=normalize(cameraPosition-vW),c;
    float nl=dot(N,uLight),fr=1.-max(dot(N,V),0.),y=vBind.y;
    float aa=clamp(fwidth(nl)*.58,.016,.13),light=smoothstep(-.14-aa,-.14+aa,nl);
    if(vX.x< -1.5){
      vec3 alb=mix(uH[0],uH[1],smoothstep(.1,.92,vUv.y))*(.97+.06*vX.y);
      ${HAIR_INK}
    }else c=mix(vX*vec3(.65,.61,.78),vX,light);
    c*=1.-.115*smoothstep(5.,13.,vW.y);
    c=mix(c,vec3(.73,.825,.94),.21*smoothstep(9.,40.,length(cameraPosition-vW)));
    c=mix(c,vec3(.78,.84,.89),uDim*.65);
    gl_FragColor=vec4(mix(c,vec3(.08),uInk),1.);
  }`;
const borderFS=`uniform float uDim;
void main(){gl_FragColor=vec4(mix(vec3(.12,.065,.11),vec3(.82,.84,.89),uDim*.65),1.);}`;

function batch(parent,model,joints,homeInk,awayInk){
  const {hairData:m}=model;
  const hair=new T.InstancedBufferGeometry(),face=model.makeFace();
  hair.setIndex(new T.BufferAttribute(m.ix,1));
  hair.setAttribute('position',new T.BufferAttribute(m.p,3));
  hair.setAttribute('normal',new T.BufferAttribute(m.n,3));
  hair.setAttribute('pigment',new T.BufferAttribute(m.c,3));
  hair.setAttribute('uv',new T.BufferAttribute(m.uv,2));
  const uniforms={...shared,joints,homeInk,awayInk};
  for(const [k,value] of Object.entries(model.uniforms))uniforms[k]={value};
  const group=new T.Group();
  parent.add(group);
  function add(geo,vertexShader,fragmentShader,opts){
    const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,...opts});
    const mesh=new T.Mesh(geo,mat);
    mesh.frustumCulled=false;
    group.add(mesh);
  }
  add(face,faceVS,FFRAG,{defines:{IN_STANDS:1},blending:T.CustomBlending,
    blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
  add(hair,locksVS,locksFS,{side:T.DoubleSide});
  const border={defines:{BORDER:1},side:T.BackSide};
  add(face,faceVS,borderFS,border);
  add(hair,locksVS,borderFS,border);
  return {face,hair,group,slots:[],joy:model.joy};
}

export class FanHeads {
  constructor(parent,joints,homeInk,awayInk){
    this.batches=stock.map(model=>batch(parent,model,joints,homeInk,awayInk));
  }
  frame(visible,time){
    for(const b of this.batches)b.slots.length=0;
    for(let j=0;j<visible.length;j++)this.batches[visible[j].n].slots.push(j);
    for(const b of this.batches){
      const {slots,face,hair,group,joy}=b;
      const count=face.instanceCount=hair.instanceCount=slots.length;
      group.visible=count>0;
      if(!count)continue;
      let attr=face.attributes.action;
      if(!attr||attr.count<count){
        if(attr){face.dispose();hair.dispose();}
        attr=new T.InstancedBufferAttribute(new Float32Array(4*Math.max(4,T.MathUtils.ceilPowerOfTwo(count))),4);
        attr.setUsage(T.DynamicDrawUsage);
        face.setAttribute('action',attr);
        hair.setAttribute('action',attr);
      }
      for(let i=0;i<count;i++){
        const j=slots[i],p=visible[j],v=p.v;
        const dt=Math.max(0,time-(p.lastLook??-1));
        const t=(time+p.n*.72+p.r*8)%(2.9+p.r*3);
        const blink=T.MathUtils.smoothstep(Math.abs(t-.081),0,.079);
        const gain=1-Math.exp(-dt*(p.call?23:13));
        p.open=(p.open??p.call)*(1-gain)+p.call*gain;
        p.lastLook=time;
        const talk=p.open*(.81+.19*Math.sin(time*(16+v*9)+p.r*38));
        const smile=joy==='laugh'?T.MathUtils.smoothstep(p.open,.77,1):0;
        attr.setXYZW(i,j,talk,p.worry,Math.max(1-blink,smile));
      }
      attr.needsUpdate=true;
    }
  }
}
