// Articulated spectators in the lower bowl. One palette of transforms and
// one draw per detail level, shared by the end lines and both side stands.
import * as THREE from './vendor/three.module.min.js';

const TAU=2*Math.PI, mix=(a,b,x)=>a+(b-a)*x;
const ramp=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const skin=['#ffdebf','#efb693','#f8ccaa','#bb7e60','#ffe0c6','#f3c19c','#edb090','#ffc9a3'];
const hair=['#302332','#573528','#202339','#3b282b','#864c32','#24202a','#776566','#241e26'];

// The UV seam is at the nape. Paint curved bangs, eyelids, glints, ear
// shadows, lenses and the open mouth onto the head, never onto the arena.
function portraits(){
  const sheet=document.createElement('canvas');
  sheet.width=2048; sheet.height=1024;
  const c=sheet.getContext('2d');
  function oval(x,y,w,h,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill();
  }
  function line(x,y,a,b,u,v,color,w){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);c.stroke();
  }
  for(let i=0;i<16;i++)for(let mood=0;mood<4;mood++){
    const ink='#332133', tint=skin[i%8], locks=hair[(i*3+(i>>3)*5)%8];
    const cheer=mood===1, blink=mood===2, worry=mood===3;
    c.save();c.translate((i%8)*256,((i>>3)*4+mood)*128);
    c.fillStyle=tint;c.fillRect(0,0,256,128);
    c.fillStyle='#a9333930';c.fillRect(0,0,256,55);
    const soft=i%3!==1;
    for(const side of [-1,1]){
      const x=128+side*15, y=76-(i%3);
      oval(x+side*5,87,8,4,'#ef67645c');
      if(blink)line(x-7,y+2,x,y-6,x+7,y+2,ink,2.6);
      else{
        oval(x,y,7.2,soft?6:4.7,'#fffcf4');
        oval(x,y,4.1,soft?6:4.9,ink);
        oval(x,y+2.2,3,2.5,i%3?'#a45838':'#515689');
        oval(x-1.6,y-2.4,1.45,1.65,'white');
        line(x-side*7,y-2,x,y-(soft?11:7),x+side*8,y-3,ink,soft?2.85:2.1);
      }
      const rise=cheer?4:0;
      line(x-side*6,62-rise-(worry?4:0),x,56-rise,x+side*7,60-rise,locks,soft?2:3.5);
      if(i%5===2){
        c.strokeStyle='#312441';c.lineWidth=1.8;
        c.beginPath();c.roundRect(x-10,y-8,20,16,4);c.stroke();
        c.fillStyle='#adcfff25';c.fill();
        line(x+side*10,y-4,x+side*16,y-7,x+side*22,y-7,ink,2);
      }
      if(i%4===0)line(x+side*3,87,x+side*7,88,x+side*11,86,'#ea4138',2);
    }
    if(i%5===2)line(123,72,128,70,133,72,ink,1.8);
    line(128,82,126,86,129,87,'#b55b56',1.3);
    if(cheer){
      oval(128,99,8,9,'#602338'); oval(128,103,5.6,3.4,'#f47973');
      line(121,94,128,96,135,94,'#fff6ec',2.9);
    }else line(121,97,128,worry?93:103,135,97,'#833a41',1.9);
    c.fillStyle=locks;c.fillRect(0,0,256,42);
    c.fillRect(0,0,89,128);c.fillRect(167,0,89,128);
    for(let j=0;j<10;j++){
      const x=87+8*j, d=44+Math.abs(j-5)*3+7*Math.sin(j*21+i);
      const slant=i%2?8:-6;
      c.beginPath();c.moveTo(x-6,26);c.lineTo(x+12,27);
      c.quadraticCurveTo(x+10,d-4,x+slant,d);
      c.quadraticCurveTo(x-2,d-9,x-6,26);c.fill();
      line(x,23,x+1,33,x+slant,39,'#ffffff2b',2);
    }
    if(i%4===3){
      c.fillStyle='#fff3d5';c.fillRect(0,33,256,10);
      c.fillStyle='#f34724';c.fillRect(0,36,256,3);
    }
    c.restore();
  }
  const map=new THREE.CanvasTexture(sheet);
  map.flipY=false;map.anisotropy=2;
  return map;
}

// Each joint carries its own local loft. Rounded ends overlap at elbows,
// wrists and the knee. Torso and head keep their volume when turning.
export function fanMesh(near){
  const g=new THREE.InstancedBufferGeometry(),pos=[],uv=[],parts=[],index=[];
  function loft(bone,tint,n,rings,x=0,z=0){
    const off=pos.length/3;
    for(let j=0;j<rings.length;j++){
      const [y,w,d=w,shift=0]=rings[j];
      for(let k=0;k<=n;k++){
        const theta=(k/n-.5)*TAU, i=pos.length/3;
        pos.push(x+w*Math.sin(theta),y,z+shift+d*Math.cos(theta));
        parts.push(bone,tint);
        uv.push(k/n,(y-rings[0][0])/(rings.at(-1)[0]-rings[0][0]));
        if(k<n && j)index.push(i-n-1,i-n,i,i,i-n,i+1);
      }
    }
  }
  const a=near?8:5, r=near?12:8;
  loft(0,4,r,[[-.06,.151,.105],[.015,.174,.12],[.19,.148,.102],[.33,.188,.117,.012],[.423,.20,.10],[.476,.084,.067]]);
  loft(0,0,a,[[.434,.078],[.55,.057]]);
  loft(0,2,a,[[.457,.099,.08],[.479,.081,.074],[.487,.067,.063]]);
  loft(1,5,near?18:10,[[-.12,.015,.029,.048],[-.092,.063,.071,.029],[-.052,.092,.095,.012],[.017,.107,.111],[.079,.111,.116],[.128,.083,.086],[.154,0,0]]);
  loft(1,6,r,[[-.098,.07,.047,-.07],[.010,.118,.114,-.018],[.092,.114,.12,-.009],[.145,.078,.078,-.012],[.166,0,0]]);
  if(near){
    for(const sign of [-1,1]){
      loft(1,0,6,[[-.057,0],[-.013,.018,.021],[.013,.010],[.018,0]],sign*.101);
      loft(1,6,6,[[-.056,0],[.028,.021,.045],[.098,.023,.043],[.129,0]],sign*.097,.036);
    }
    loft(1,7,8,[[.082,0],[.127,.062],[.182,.078],[.226,.054],[.242,0]],0,-.085);
  }
  for(let j=0;j<2;j++){
    const b=2+j*6;
    loft(b,1,a,[[-.16,0],[.01,.064],[.56,.063],[.65,.070]]);
    loft(b,2,a,[[.58,.073],[.665,.072],[.68,.047]]);
    loft(b,0,a,[[.64,.052],[1,.042],[1.10,.015]]);
    loft(b+1,0,a,[[-.10,.021],[.09,.047],[.95,.028],[1.05,.022]]);
    loft(b+2,0,a,[[-.12,.022],[.39,.043,.027],[.83,.037,.020],[1,0]]);
    if(near)loft(b+2,0,5,[[.08,.013],[.34,.019],[.66,.003]],.037,.015);
    loft(b+3,3,a,[[-.16,.047],[.02,.091],[.90,.062],[1.1,.037]]);
    loft(b+4,3,a,[[-.12,.029],[.09,.062],[1,.039]]);
    loft(b+5,8,a,[[-.073,.048,.124,.05],[-.020,.059,.126,.05],[.046,.047,.067],[.066,.028]]);
    loft(b+2,9,near?8:4,[[.30,.029],[2.51,.047],[2.72,.033],[2.77,0]]);
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('part',new THREE.Float32BufferAttribute(parts,2));
  g.setIndex(index);g.computeVertexNormals();g.instanceCount=0;
  return g;
}

const STRIDE=48; // 14 affine matrices, then skin, club, trim, hair, atlas and motion
const vertexShader=`
  attribute vec2 part;
  uniform highp sampler2D joints;
  varying vec3 N,colour,accent;
  varying vec2 coord;
  flat out float tone,number;
  varying float depth;
  vec4 getRow(int i){return texelFetch(joints,ivec2(i,gl_InstanceID),0);}
  void main(){
    int j=int(part.x)*3;
    vec4 x=getRow(j),y=getRow(j+1),z=getRow(j+2);
    vec4 style=getRow(46);
    tone=part.y;
    coord=uv;
    number=style.z;
    accent=getRow(44).rgb;
    colour=getRow(42).rgb;
    if(tone==1. || tone==4.) colour=getRow(43).rgb;
    if(tone==2.) colour=accent;
    if(tone==3.) colour=vec3(.15,.17,.25);
    if(tone==5.) coord=(vec2(mod(style.x,8.),floor(style.x/8.)*4.+style.y)+vec2(.01+.98*uv.x,.99-.98*uv.y))/8.;
    if(tone==6. || tone==7.) colour=getRow(45).rgb;
    if(tone==8.) colour=vec3(.95,.95,.97);
    if(tone==9.) colour=part.x>6.?getRow(43).rgb:accent;
    if((tone==7. && style.w<.5) || (tone==9. && getRow(47).x<.5)){
      gl_Position=vec4(2.,2.,2.,1.);return;
    }
    vec4 p=vec4(position,1.);
    vec3 w=vec3(dot(x,p),dot(y,p),dot(z,p));
    N=vec3(dot(x.xyz,normal),dot(y.xyz,normal),dot(z.xyz,normal));
    depth=length(w-cameraPosition);
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }`;
const fragmentShader=`
  uniform sampler2D faces;
  uniform float uInk,uDim;
  varying vec3 N,colour,accent;
  varying vec2 coord;
  flat in float tone,number;
  varying float depth;
  void main(){
    vec3 c=colour;
    vec2 p=coord;
    if(tone==5.)c=texture2D(faces,p).rgb;
    if(tone==4.){
      float x=abs(p.x-.5);
      float chevron=abs(p.y-.77-x*1.2);
      float hem=abs(p.y-.13);
      float sash=abs(p.y-.49-(p.x-.5)*.86);
      if(x>.185 || chevron<.027 || hem<.032 || (mod(number,3.)<1. && sash<.085)) c=accent;
      if(x<.11 && p.y>.77+1.75*x)c=vec3(.98,.84,.73);
      // Team crest, two piping lines and a small collar shadow.
      if(length((p-vec2(.559,.685))*vec2(2.,1.))<.049)c=accent;
      if(hem<.010 || chevron<.009)c=colour;
      c*=.93+.07*smoothstep(.01,.15,p.y);
    }
    if(tone==9. && abs(p.y-.77)<.07)c=vec3(1.);
    vec3 n=normalize(N);
    float light=dot(n,normalize(vec3(.26,.81,.48)));
    float lit=smoothstep(-.16,.04,light);
    if(tone==5.) lit=.48+.52*lit;
    c*=mix(vec3(.74,.69,.8),vec3(1.),lit);
    if(tone==6. || tone==7.)c+=vec3(.108,.077,.075)*smoothstep(.56,.86,light);
    c=mix(c,vec3(.8,.895,.96),.46*smoothstep(6.,37.,depth));
    c=mix(c,vec3(.78,.84,.89),uDim*.65);
    gl_FragColor=vec4(mix(c,vec3(.86+.14*lit),uInk),1.);
  }`;

// Geometry in the lower two rows always replaces the same seats. Changing
// the lens never swaps the person, the team colour or the animation phase.
export class FanRows {
  constructor(parent,seats,attributes,uniforms,away){
    const team=away.id==='iron'?['#ffc32b','#242432']:[away.col.main,away.col.acc];
    const home=['#fa503b','#fff7ef'];
    const plain=['#efece2','#6ba6cc','#8a7bcd','#299485','#ea877f','#294978'];
    this.members=[];
    for(let i=0;i<seats.length;i++){
      const [x,y,z,a,row]=seats[i];
      if(row>1)continue;
      const [r,club,idx,v]=attributes.subarray(i*4,i*4+4);
      const colors=club===1?team:home;
      const top=club===2||v>.88?[plain[i%6],'#fff'] : r>.73?[colors[1],colors[0]]:colors;
      const rgb=(c)=>new THREE.Color(c).convertLinearToSRGB().toArray();
      this.members.push({x,y,z,row,r,v,idx,club,bank:Math.sign(x),si:Math.sin(a),co:Math.cos(a),
        colour:[...rgb(skin[idx%8]),0,...rgb(top[0]),0,...rgb(top[1]),0,...rgb(hair[(idx*3+(idx>>3)*5)%8]),0],
        bounds:new THREE.Sphere(new THREE.Vector3(x,y+1.12,z),1.39)});
    }
    this.uniforms=uniforms;
    this.frustum=new THREE.Frustum();this.pv=new THREE.Matrix4();
    const faces=portraits();
    this.levels=[false,true].map(near=>{
      const geo=fanMesh(near);
      const tex=new THREE.DataTexture(new Float32Array(STRIDE*4*this.members.length),STRIDE,this.members.length,
        THREE.RGBAFormat,THREE.FloatType);
      const mat=new THREE.ShaderMaterial({vertexShader,fragmentShader,side:THREE.DoubleSide,
        uniforms:{joints:{value:tex},faces:{value:faces},uInk:uniforms.uInk,uDim:uniforms.uDim}});
      const m=new THREE.Mesh(geo,mat);
      m.frustumCulled=false;parent.add(m);
      geo.addEventListener('dispose',()=>{tex.dispose();if(near)faces.dispose()});
      return {geo,tex};
    });
  }
  frame(cam){
    const u=this.uniforms;
    this.frustum.setFromProjectionMatrix(this.pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    for(const l of this.levels)l.geo.instanceCount=0;
    for(const member of this.members){
      if(!this.frustum.intersectsSphere(member.bounds))continue;
      const range=cam.position.distanceToSquared(member.bounds.center);
      if(range<1.36 || (cam.userData.fanTrio && !member.row && member.x>0 &&
        Math.abs(member.z-cam.userData.fanTrio)<.93)) continue;
      const {geo,tex}=this.levels[+(range<85)];
      writeFan(member,u,tex.image.data,geo.instanceCount++*STRIDE*4);
    }
    for(const l of this.levels)l.tex.needsUpdate=!!l.geo.instanceCount;
  }
}

function writeFan(person,u,out,start){
  const {x,y,z,si,co,r,v,idx,bank,club}=person;
  const time=u.uTime.value, call=u.uCall.value, reaction=u.uBreak.value;
  const pulse=time*(1.8+.51*v)+r*37, sway=Math.sin(pulse);
  const delay=.036*y+.14*v+.045*r;
  const age=reaction.y-delay-(bank===u.uOrigin.value?0:.18);
  const win=club===reaction.z, strong=reaction.w>=.8;
  const rise=ramp(.06,.54,age)*(1-ramp(strong?1.86:1.06,strong?3.6:2.1,age));
  const stand=rise*(win || club===2 && strong?1:0);
  const slump=rise*(!win && club!==2?1:0);
  const phase=call.z-.24*delay, chanting=call.x===club && !reaction.x;
  const lead=chanting && ((bank===call.y)===(phase<4));
  const accent=lead?call.w*(.68+.32*Math.sin(phase*TAU*.5+1.15-r*.38)):0;
  const cheer=club===0?u.uCheer.value.x:club===1?u.uCheer.value.y:0;
  const hop=stand*Math.max(0,Math.sin((age-.24)*(9+r*3)))*.105;
  const charge=reaction.x?0:Math.min(1,Math.max(stand,accent,cheer*.65));
  const clap=(.5+.5*Math.cos((chanting && call.w>.18 ? phase : time*(2.1+r))*TAU+v*1.22));
  const sticks=v<.17 && club!==2;
  const shout=stand>.28 || accent>.39;
  const blink=(time+idx*.72+r*8)%(2.9+r*3)<.115;
  const frame=blink?2:shout?1:slump>.3||reaction.x?3:0;
  out.set(person.colour,start+42*4);
  out.set([idx,frame,idx+(v>.5?1:0),idx%4===1?1:0,sticks?1:0],start+46*4);
  const size=.91+.145*v, broad=.89+.23*r;
  // Bone axes are the three columns of the transform. Compose the local
  // joint directly with the seat yaw and translation.
  function joint(n,px,py,pz,xx,xy,xz,yx,yy,yz,zx,zy,zz){
    const k=start+n*12;
    out[k]=co*xx+si*xz;out[k+1]=co*yx+si*yz;out[k+2]=co*zx+si*zz;out[k+3]=x+co*px+si*pz;
    out[k+4]=xy;out[k+5]=yy;out[k+6]=zy;out[k+7]=y+py;
    out[k+8]=co*xz-si*xx;out[k+9]=co*yz-si*yx;out[k+10]=co*zz-si*zx;out[k+11]=z+co*pz-si*px;
  }
  function limb(n,px,py,pz,dx,dy,dz){
    const len=Math.max(.001,Math.hypot(dx,dy,dz));
    const xy=Math.max(.001,Math.hypot(dx,dy)), a=dy/xy,b=-dx/xy;
    joint(n,px,py,pz,a,b,0,dx,dy,dz,b*dz/len,-a*dz/len,xy/len);
  }
  const lean=.08+.10*r+.16*reaction.x+.32*slump-.21*stand+.024*sway;
  const ct=Math.cos(lean),st=Math.sin(lean);
  const hx=.022*sway+.024*charge*Math.sin(3*pulse),hy=mix(.505,.935*size,stand)+hop,hz=.04+.262*stand;
  joint(0,hx,hy,hz,broad,0,0,0,ct*size,st*size,0,-st,ct);
  const sy=hy+.404*ct*size, sz=hz+.404*st*size;
  const turn=Math.max(-.69,Math.min(.69,Math.atan2(-co*x+si*z,-si*x-co*z)*.66+.14*Math.sin(pulse*.68)));
  const pitch=.10+.26*slump-.20*charge+.05*Math.sin(pulse*3);
  const cp=Math.cos(pitch),sp=Math.sin(pitch),c=Math.cos(turn),s=Math.sin(turn);
  joint(1,hx,hy+.634*ct*size,hz+.634*st*size,c,0,-s,s*sp,cp,c*sp,s*cp,-sp,c*cp);
  for(let j=0;j<2;j++){
    const sign=j?1:-1, b=2+6*j;
    const hip=hx+.085*sign,kx=.14*sign,ky=.49*size+hop,kz=.455-.095*stand;
    limb(b+3,hip,hy,hz,kx-hip,ky-hy,kz-hz);
    limb(b+4,kx,ky,kz,0,.08-ky+hop,.32-kz);
    joint(b+5,kx,.075+hop,.32,1,0,0,0,1,0,0,0,1);
    const sx=hx+sign*.18*broad;
    // Friends in the same row respond together without mirroring poses.
    // Some keep clapping, others throw up a single arm or both.
    const reach=sticks || v<.30 ? 1 : v<.76 ? (j===idx%2 ? .95 : .18) : 0;
    const lift=mix(accent*(v<.6?.74:.19),reach,stand);
    const clapW=ramp(.15,.52,charge)*(1-ramp(.24,.69,lift));
    const clapX=(sticks?.061:.037)+.117*clap;
    const wx=hx+sign*mix(mix(.127+.024*sway,clapX,clapW),.206+.067*Math.sin(pulse*4+j),lift);
    const wy=sy+mix(mix(-.335+.032*sway,-.055+.036*sway,clapW),.44+.06*Math.sin(3*pulse),lift);
    const wz=sz+mix(mix(.304,.405,clapW),.121,lift);
    // Analytic two-bone arm. Bend out and down, then extend above the
    // shoulder. The hands meet in front of the sternum on each clap.
    const dx=wx-sx,dy=wy-sy,dz=wz-sz;
    const d=Math.hypot(dx,dy,dz),k=Math.sqrt(Math.max(.0001,.25*.25-.25*d*d));
    const dot=(dx*sign*.38-dy-.22*dz)/(d*d);
    const ax=sign*.38-dx*dot,ay=-1-dy*dot,az=-.22-dz*dot;
    const h=k/Math.max(.001,Math.hypot(ax,ay,az));
    const ex=(sx+wx)*.5+ax*h,ey=(sy+wy)*.5+ay*h,ez=(sz+wz)*.5+az*h;
    limb(b,sx,sy,sz,ex-sx,ey-sy,ez-sz);
    limb(b+1,ex,ey,ez,wx-ex,wy-ey,wz-ez);
    const palm=sticks?1:Math.max(lift,clapW);
    limb(b+2,wx,wy,wz,sign*(.015+lift*.017),mix(-.044,sticks?.117:.144,palm),mix(.124,.022,palm));
  }
}
