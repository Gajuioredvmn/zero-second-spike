// Spectators share a rig and draw in three batches. Resolution follows
// projected size. Hair, colours, pose and props belong to a seat, not a LOD.
import * as THREE from './vendor/three.module.min.js';
import { skin, locks, wardrobe, profiles } from './fan-art.js';

const TAU=2*Math.PI, mix=(a,b,x)=>a+(b-a)*x;
const ramp=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const NONE=0, STICKS=1, TOWEL=2, FAN=3, PHONE=4;

// Body, head, and six joints per side. Joint 14 spans the two grips.
// Cross sections are in metres, except limb lengths normalized for IK.
export function fanMesh(level){
  const near=level===2, far=level===0;
  const g=new THREE.InstancedBufferGeometry(),pos=[],uv=[],parts=[],index=[];
  function loft(bone,tint,n,rings,x=0,z=0){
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
  const a=[3,5,10][level],r=[6,8,16][level];
  loft(0,4,r,far?[[-.05,.163,.117],[.39,.20,.125],[.475,.071,.07]]:
    [[-.06,.166,.113],[-.022,.183,.127],[.075,.159,.113],[.19,.147,.112],[.331,.19,.121,.013],[.409,.20,.099],[.444,.163,.085],[.481,.077,.066]]);
  loft(0,0,a,[[.442,.075],[.591,.057]]);
  if(!far)loft(0,2,r,[[.455,.1,.084],[.479,.082,.074],[.487,.067,.065]]);
  loft(1,5,[6,12,22][level],far?
    [[-.119,.056,.07,.04],[.012,.111,.113],[.118,.093,.108],[.156,0,0]]:
    [[-.119,.016,.033,.047],[-.099,.057,.065,.03],[-.051,.094,.098,.013],[.014,.107,.115],[.079,.107,.11],[.124,.082,.091],[.154,0,0]]);
  // The lower rings extend only on longer cuts. A smooth crown surrounds
  // the painted fringe without covering the forehead or the eyes.
  loft(1,6,r,far?[[-.094,.081,.058,-.069],[.087,.119,.121,-.017],[.169,.032]]:
    [[-.093,.078,.054,-.07],[.01,.119,.112,-.018],[.092,.117,.122,-.009],[.137,.093,.094,-.009],[.161,.053,.055],[.17,0,0]]);
  if(!far){
    for(const sign of [-1,1]){
      loft(1,0,a,[[-.048,0],[-.019,.016,.022],[.012,.011],[.016,0]],sign*.104);
      loft(1,16,a,[[-.053,0],[.03,.019,.037],[.097,.024,.052],[.13,0]],sign*.097,.036);
    }
    loft(1,7,r,[[.046,0],[.123,.057],[.182,.071],[.229,.041],[.24,0]],0,-.098);
    loft(1,10,r,[[.065,.123,.133],[.11,.124,.134],[.162,.093],[.19,.017],[.193,0]]);
    loft(1,11,r,[[.053,0],[.059,.106,.094],[.067,.109,.099],[.074,0]],0,.125);
  }
  if(near){
    // Taper each projecting lock individually along the temples.
    for(let i=-4;i<=4;i++){
      const x=.022*i, z=.1-.0031*i*i;
      const h=.062+.013*Math.cos(4*i)-.0022*i*i;
      loft(1,17,5,[[h,0,.001,.024],[h+.02,.011,.007,.016],[.108,.021,.019],[.144,.007,.007,-.044]],x,z);
    }
    loft(1,18,9,[[-.219,0,.003,-.071],[-.161,.038,.027,-.046],[.03,.054,.044],[.094,.029],[.105,0]],0,-.119);
    loft(0,3,9,[[-.10,.122,.102],[0,.168,.119]]);
  }
  for(let j=0;j<2;j++){
    const b=2+j*6, sign=j?1:-1;
    loft(b,1,a,far?[[-.1,.063],[.62,.07]]:[[-.26,.001],[-.13,.058],[.10,.077],[.49,.068],[.65,.072]]);
    if(!far)loft(b,2,a,[[.54,.072],[.615,.074],[.636,.063]]);
    loft(b,0,a,[[.57,.055],[1.10,.043]]);
    loft(b+1,0,a,far?[[-.11,.052],[1.06,.028]]:[[-.17,.019],[.04,.049],[.29,.046],[.80,.031],[1.07,.028]]);
    if(near)loft(b+1,2,a,[[.69,.035],[.84,.034]]);
    loft(b+2,0,a,[[-.12,.026],[.40,.045,.029],[.87,.034,.024],[1,0]]);
    if(near){
      loft(b+2,0,6,[[.02,.005],[.38,.021],[.71,.009],[.76,0]],-sign*.035,.014);
      for(let f=0;f<4;f++){
        const y=[.96,1.026,1,.892][f];
        loft(b+2,0,6,[[.48,.01,.014],[y-.14,.012,.014],[y,.009,.009,.008],[y+.038,0]],sign*(f-1.5)*.019,.015);
      }
    }
    loft(b+3,3,a,far?[[-.15,.097],[1.04,.066]]:[[-.15,.059],[.05,.094],[.91,.064],[1.1,.039]]);
    loft(b+4,3,a,[[-.1,.063],[1,.04]]);
    if(!far)loft(b+5,8,a,[[-.073,.049,.127,.052],[-.02,.059,.129,.053],[.046,.047,.067],[.065,.028]]);
    loft(b+2,9,far?3:7,[[.34,.027],[3.5,.043],[3.78,.021]]);
    if(!j){
      loft(b+2,13,far?3:5,[[.2,.016],[2.7,.018]]);
      const count=[5,10,22][level], k=pos.length/3;
      for(let i=-1;i<count;i++){
        const t=TAU*i/count,h=i<0?0:1;
        pos.push(.124*h*Math.sin(t),3.07+1.05*h*Math.cos(t),.026);
        uv.push(.5+.5*h*Math.sin(t),.5-.5*h*Math.cos(t));parts.push(b+2,14);
        if(i>=0)index.push(k,k+i+1,k+(i+1)%count+1);
      }
    }
  }
  const steps=[2,5,11][level];
  for(let i=0;i<=steps;i++)for(const v of [0,1]){
    const u=i/steps,k=pos.length/3;
    pos.push(u,v,0);uv.push(u,v);parts.push(14,12);
    if(i && v)index.push(k-3,k-2,k,k-3,k,k-1);
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('part',new THREE.Float32BufferAttribute(parts,2));
  g.setIndex(index);g.computeVertexNormals();g.instanceCount=0;
  return g;
}

const STRIDE=52;
const vertexShader=`
  attribute vec2 part;
  uniform highp sampler2D joints;
  varying vec3 N,colour,eye;
  varying vec2 coord;
  flat out float tone;
  varying float depth,shade;
  vec4 row(int i){return texelFetch(joints,ivec2(i,gl_InstanceID),0);}
  void main(){
    tone=part.y;
    vec4 style=row(49), gear=row(50);
    float cut=style.w;
    bool off=(tone==7. && cut!=1.) || ((tone==10. || tone==11.) && cut!=2.)
      || (tone==17. && (cut==2. || cut==3.)) || (tone==18. && cut!=4.)
      || (tone==9. && gear.x!=1.) || (tone==12. && gear.x!=2. && gear.x!=4.)
      || (tone>=13. && tone<=14. && gear.x!=3.);
    if(off){gl_Position=vec4(2.,2.,2.,1.);return;}
    int j=int(part.x)*3;
    vec4 x=row(j),y=row(j+1),z=row(j+2);
    coord=uv;
    colour=row(45).rgb;
    shade=1.;
    vec3 local=position;
    vec3 norm=normal;
    if(tone==1. || tone==4. || tone==10.)colour=row(46).rgb;
    if(tone==2. || tone==11.)colour=row(47).rgb;
    if(tone==3.)colour=row(51).rgb;
    if(tone==5.)coord=(vec2(mod(style.x,8.),floor(style.x/8.)*4.+style.y)+vec2(.01+.98*uv.x,.99-.98*uv.y))/vec2(8.,12.);
    if(tone==4.)coord=(vec2(mod(style.z,8.),floor(style.z/8.))+vec2(.01+.98*uv.x,.99-.98*uv.y))/vec2(8.,4.);
    if(tone==6. || tone==7. || tone>=16.)colour=row(48).rgb;
    float lengthen=cut==0.?1.:cut==5.?.46:cut==6.?.21:0.;
    if(tone==6. || tone==16.){
      float low=1.-smoothstep(-.092,.035,local.y);
      local.x*=1.+low*lengthen*.28;
      local.z-=low*lengthen*.037;
      local.y-=low*lengthen*(tone==6.?.17:.116);
    }
    if(tone==6. && cut==6.)local.x*=1.12;
    if(tone==6. && cut==3.)local.y+=.039*smoothstep(.052,.159,local.y);
    if(tone==17.){
      local.y-=.016*(1.-uv.y)*sin(style.x*3.+position.x*61.);
      local.x+=.017*(1.-uv.y)*sin(style.x);
    }
    if(tone==0. && mod(style.x,5.)==1. && (part.x==2. || part.x==3. || part.x==8. || part.x==9.)){
      colour=row(46).rgb;
      if((part.x==3. || part.x==9.) && uv.y>.78)colour=row(47).rgb;
    }
    if(tone==0. && (part.x==4. || part.x==10.) &&
       (gear.x==1. || gear.x==2. || gear.x==4. || (gear.x==3. && part.x==4.))){
      // Close fingers over the grip instead of waving behind a stick.
      float bend=smoothstep(.39,1.,local.y);
      local.z+=bend*.043;
      local.y-=bend*.23;
    }
    if(tone==8. || tone==13.)colour=vec3(.98,.94,.97);
    if(tone==9.)colour=mix(row(46).rgb,row(47).rgb,part.x>6.?.10:.90);
    if(tone==12. && gear.x==4.){
      tone=15.;
      local.y=(.5-uv.y)*.082;
      local.z=.027;
      norm=vec3(0.,0.,1.);
    }else if(tone==12. || tone==14.){
      coord=(vec2(gear.z*4.+(tone==12.?gear.y:3.),3.)+.018+.964*uv)/vec2(8.,4.);
      if(tone==12.){
        float end=4.*uv.x*(1.-uv.x);
        local.y=(.83-uv.y)*.173-.028*end;
        local.z=(.031+.022*sin(uv.x*10.+gear.w))*end;
        norm=vec3(.39*cos(uv.x*10.+gear.w),0.,1.);
      }
    }
    vec4 p=vec4(local,1.);
    vec3 w=vec3(dot(x,p),dot(y,p),dot(z,p));
    vec3 a=vec3(x.x,y.x,z.x),b=vec3(x.y,y.y,z.y),c=vec3(x.z,y.z,z.z);
    N=a*norm.x/max(dot(a,a),.001)+b*norm.y/max(dot(b,b),.001)+c*norm.z;
    eye=cameraPosition-w;
    depth=length(eye);
    if(tone==4.)shade=.74+.26*smoothstep(.0,.7,uv.y)-.19*smoothstep(.89,1.,uv.y);
    if(tone==0. && part.x==0.)shade=.72;
    if(tone==3.)shade=.78+.15*uv.y;
    if(tone==5.)shade=.83+.17*smoothstep(.04,.37,uv.y);
    shade*=1.-.115*smoothstep(5.,13.,w.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }`;
const fragmentShader=`
  uniform sampler2D faces,shirts;
  uniform float uInk,uDim;
  varying vec3 N,colour,eye;
  varying vec2 coord;
  flat in float tone;
  varying float depth,shade;
  void main(){
    vec3 c=colour;
    if(tone==5.)c=texture2D(faces,coord).rgb;
    if(tone==4. || tone==12. || tone==14.)c=texture2D(shirts,coord).rgb;
    if(tone==15.){
      vec2 p=(coord-.5)*vec2(2.,1.);
      float rim=length(max(abs(p)-vec2(.89,.39),0.));
      if(rim>.11)discard;
      c=mix(vec3(.135,.17,.23),vec3(.64,.71,.83),smoothstep(.065,.11,rim));
      float lens=length(abs(p+vec2(.59,.21))-vec2(.12,0.));
      if(lens<.113)c=vec3(.48,.58,.69);
      if(lens<.085)c=vec3(.04,.048,.09);
    }
    if(tone==9. && (abs(coord.y-.77)<.052 || abs(coord.y-.87)<.02))c=vec3(1.);
    vec3 n=normalize(N);
    float light=dot(n,normalize(vec3(.26,.81,.48)));
    float lit=smoothstep(-.12,.08,light);
    if(tone==5.)lit=.63+.37*lit;
    if(tone==12. || tone==14.)lit=.82+.18*lit;
    c*=mix(vec3(.72,.67,.78),vec3(1.),lit)*shade;
    if(tone==6. || tone==7. || tone>=16.){
      float gleam=smoothstep(.59,.82,light);
      if(tone==6. || tone==17.)gleam*=.48+.52*abs(sin(88.*coord.x+6.*coord.y));
      c+=vec3(.14,.11,.105)*gleam;
    }
    // A thin contour in close-ups. Fade it out when a hand is subpixel.
    float rim=abs(dot(normalize(eye),n));
    c=mix(c,vec3(.12,.09,.18),.72*(1.-smoothstep(.04,.30,rim))*(1.-smoothstep(3.,12.,depth)));
    c=mix(c,vec3(.74,.845,.94),.30*smoothstep(8.,39.,depth));
    c=mix(c,vec3(.78,.84,.89),uDim*.65);
    gl_FragColor=vec4(mix(c,vec3(.86+.14*lit),uInk),1.);
  }`;

// Precompute the wardrobe and the seats once. No visual decision consumes
// a random number from the match or changes because a camera looked away.
const rgb=color=>new THREE.Color(color).convertLinearToSRGB().toArray();
const pants=['#182238','#3f435f','#303145','#455a71','#513c54','#293048'].map(rgb);
export function casting(seats,attributes,palettes) {
  return seats.map(([x,y,z,a,row],i)=>{
    const [r,club,idx,v]=attributes.subarray(i*4,i*4+4);
    const n=(idx+7*row+Math.floor(r*profiles))%profiles;
    const style=(Math.floor(v*73)+row*3+idx)%8;
    const group=club===2||r>.89?2:club;
    const [base,trim]=palettes[group][style];
    const prop=club===2?(v<.38?PHONE:NONE):v<.146?STICKS:v<.32?TOWEL:v<.418?FAN:NONE;
    const cut=(n+Math.floor(7*r))%7;
    return {x,y,z,row,r,v,n,club,prop,bank:Math.sign(x),si:Math.sin(a),co:Math.cos(a),
      style:Float32Array.from([...rgb(skin[n%8]),0,...rgb(base),0,...rgb(trim),0,...rgb(locks(n)),0,
        n,0,group*8+style,cut,prop,idx%3,club,0,...pants[(idx+row)%pants.length],0]),
      bounds:new THREE.Sphere(new THREE.Vector3(x,y+1.2,z),1.48)};
  });
}

function buffer(n){
  const tex=new THREE.DataTexture(new Float32Array(STRIDE*4*n),STRIDE,n,THREE.RGBAFormat,THREE.FloatType);
  tex.needsUpdate=true;
  return tex;
}

export class FanRows {
  constructor(parent,seats,attributes,uniforms,home,away,faces){
    const {shirts,palettes}=wardrobe(home,away);
    this.members=casting(seats,attributes,palettes);
    this.uniforms=uniforms;
    this.frustum=new THREE.Frustum();this.pv=new THREE.Matrix4();
    this.levels=[0,1,2].map(level=>{
      const geo=fanMesh(level);
      const joints={value:buffer(32)};
      const mat=new THREE.ShaderMaterial({vertexShader,fragmentShader,side:THREE.DoubleSide,
        uniforms:{joints,shirts:{value:shirts},faces:{value:faces},uInk:uniforms.uInk,uDim:uniforms.uDim}});
      const mesh=new THREE.Mesh(geo,mat);
      mesh.frustumCulled=false;
      parent.add(mesh);
      geo.addEventListener('dispose',()=>{joints.value.dispose();if(level===0)shirts.dispose()});
      return {geo,joints,visible:[]};
    });
  }
  frame(cam){
    this.frustum.setFromProjectionMatrix(this.pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    for(const l of this.levels)l.visible.length=0;
    const lens=cam.projectionMatrix.elements[5];
    for(const member of this.members){
      if(!this.frustum.intersectsSphere(member.bounds))continue;
      const range=cam.position.distanceToSquared(member.bounds.center);
      if(range<1.36 || (cam.userData.fanTrio && !member.row && member.x>0 &&
          Math.abs(member.z-cam.userData.fanTrio)<.93))continue;
      const size=lens*lens/range;
      this.levels[size>.19?2:size>.050?1:0].visible.push(member);
    }
    for(const {geo,joints,visible} of this.levels){
      const count=geo.instanceCount=visible.length;
      if(!count)continue;
      if(count>joints.value.image.height){
        joints.value.dispose();
        joints.value=buffer(THREE.MathUtils.ceilPowerOfTwo(count));
      }
      const data=joints.value.image.data;
      for(let i=0;i<count;i++)writeFan(visible[i],this.uniforms,data,i*STRIDE*4);
      joints.value.needsUpdate=true;
    }
  }
}

// Each transform is three affine rows, joint coordinates in seat space.
// One shared clock drives the two chants and the ripple after a point.
export function writeFan(person,u,out,start){
  const {x,y,z,si,co,r,v,n,bank,club,prop}=person;
  const time=u.uTime.value, call=u.uCall.value, reaction=u.uBreak.value;
  const pulse=time*(1.76+.57*v)+r*37, sway=Math.sin(pulse);
  const delay=.035*y+.155*v+.072*r;
  const age=reaction.y-delay-(bank===u.uOrigin.value?0:.18);
  const win=club===reaction.z, strong=reaction.w>=.8;
  const rise=ramp(.04,.48+.14*r,age)*(1-ramp(strong?1.86:1.06,strong?3.6:2.1,age));
  const quiet=u.uHush.value;
  const wave=ramp(.75,.98,Math.sin((Math.abs(x)>11?z:x+30)*.115-u.uWave.value.y))*u.uWave.value.x;
  const rally=win || (club===2 && strong && r<.66);
  const stand=rally?Math.max(rise*(strong||v<.65?1:.22),wave*.8):0;
  const slump=rise*(!win && club!==2?1:0);
  const phase=call.z-.21*delay;
  const lead=club===0?u.uBanks.value[bank>0?'y':'x']:club===1?u.uBanks.value[bank>0?'w':'z']:0;
  const accent=lead*(.81+.19*Math.sin(phase*TAU*.5+1.15-r*.38));
  const cheer=club===0?u.uCheer.value.x:club===1?u.uCheer.value.y:0;
  const hop=stand*Math.max(0,Math.sin((age-.32)*(9+r*3)))*.086;
  const charge=(1-quiet)*Math.min(1,Math.max(rally?rise:0,stand,accent,cheer*.66));
  const rhythm=.5+.5*Math.cos(phase*TAU+v*1.22);
  const clap=mix(.5+.5*Math.cos(time*(2.1+r)*TAU+v*4),rhythm,lead);
  const shout=charge>.38+.19*r && Math.sin(pulse*3.3+.46*n)>-.76;
  const blink=(time+n*.72+r*8)%(2.9+r*3)<.115;
  const frame=blink?2:shout?1:slump>.3||quiet>.48?3:0;
  out.set(person.style,start+45*4);
  out[start+49*4+1]=frame;
  out[start+50*4+3]=pulse*2.5;
  const size=.906+.14*((v*7+r)%1), broad=.85+.264*r;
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
  const pose=(n+Math.floor(9*v))%6;
  const rest=1-ramp(.05,.54,Math.max(stand,charge,slump));
  const leaning=pose===0 || pose===4;
  const lean=.11+.07*r+rest*((leaning?.203:pose===1?-.146:0)+quiet*(.087+.211*v))
    +.29*slump-.192*stand+.031*sway;
  const ct=Math.cos(lean),st=Math.sin(lean);
  const hx=.029*sway+.022*charge*Math.sin(3*pulse)+rest*(v-.5)*.05,hy=mix(.505,.935*size,stand)+hop,hz=.04+.262*stand;
  joint(0,hx,hy,hz,broad,0,0,0,ct*size,st*size,0,-st,ct);
  const sy=hy+.398*ct*size, sz=hz+.398*st*size;
  const ball=u.uWatch.value;
  const across=Math.atan2(co*(ball.x-x)-si*(ball.z-z),si*(ball.x-x)+co*(ball.z-z));
  const turn=clamp(across*.76+.125*Math.sin(pulse*.68),-.86,.86);
  const pitch=.026+.025*y+.26*slump-.13*charge+.048*Math.sin(pulse*3)-.055*ball.y;
  const roll=(.051+.066*rest)*Math.sin(1.24*pulse+v);
  const cr=Math.cos(roll),sr=Math.sin(roll);
  const cp=Math.cos(pitch),sp=Math.sin(pitch),c=Math.cos(turn),s=Math.sin(turn);
  const width=.917+.14*(n%5)/4, height=.955+.11*r;
  joint(1,hx,hy+.637*ct*size,hz+.637*st*size,
    (cr*c+sr*s*sp)*width,sr*cp*width,(sr*c*sp-cr*s)*width,
    (cr*s*sp-sr*c)*height,cr*cp*height,(cr*c*sp+sr*s)*height,s*cp,-sp,c*cp);

  const towel=prop===TOWEL, sticks=prop===STICKS, phone=prop===PHONE;
  // Rest the scarf on the lap or lift it clear of the sightline. Avoid
  // parking the cloth at eye height between beats.
  const overhead=ramp(.28,.61,charge);
  const liftBoth=overhead*(.975+.025*rhythm), tilt=.018*Math.sin(4*pulse)*overhead;
  const bannerY=sy+mix(-.239,.468,liftBoth);
  const bannerZ=sz+mix(.352,.188,liftBoth);
  const phoneX=hx+.076*s,phoneY=sy+.113+.041*quiet+.026*sway,phoneZ=sz+.319;
  if(phone)joint(14,phoneX-.086,phoneY,phoneZ,.172,0,0,0,1,0,0,0,1);
  if(towel)joint(14,hx-.243,bannerY-tilt,bannerZ,.486,2*tilt,0,0,1,0,0,0,1);
  for(let j=0;j<2;j++){
    const sign=j?1:-1, b=2+6*j;
    const hip=hx+.085*sign,kx=(.119+.035*r)*sign,ky=.49*size+hop,kz=.455-.095*stand;
    limb(b+3,hip,hy,hz,kx-hip,ky-hy,kz-hz);
    limb(b+4,kx,ky,kz,0,.08-ky+hop,.32-kz);
    joint(b+5,kx,.075+hop,.32,1,0,0,0,1,0,0,0,1);
    const sx=hx+sign*.18*broad;
    const cheering=clamp(Math.max(stand,accent*.74),0,1);

    const tall=pose<2 || (pose===2 && j===n%2);
    const lift=sticks?cheering*(.57+.30*rhythm):prop===FAN&&!j?cheering*.85:tall?cheering:0;
    const spare=prop===NONE || prop===FAN && j===1;
    const callHand=prop===NONE && pose===3?charge:0;
    const disappointed=prop===NONE && pose%2===0 && j===n%2?slump:0;
    const idleClap=pose===1?rest*ramp(-.4,.75,sway)*(1-quiet):0;
    const clapW=prop===NONE?Math.max(idleClap,ramp(.14,.48,charge))*(1-ramp(.15,.64,lift))*(1-callHand):0;
    const clapX=.034+.104*clap;
    let wx=hx+sign*mix(mix(.145+.033*sway,clapX,clapW),.203+.039*Math.sin(pulse*4+j),lift);
    let wy=sy+mix(mix(-.333+.024*sway,-.05+.036*sway,clapW),.45+.045*Math.sin(3*pulse),lift);
    let wz=sz+mix(mix(.302,.403,clapW),.118,lift);
    // Between chants: palms on knees, a chin resting on one hand,
    // leaning in with hands together or bringing a hand to the cheek.
    const attend=spare && j===n%2 && (pose===0 || pose===5)?rest:0;
    if(spare){
      const lap=rest*(1-clapW);
      wx=mix(wx,pose===4?hx+.048*sign:kx,lap);
      wy=mix(wy,ky+.134+.037*v,lap);
      wz=mix(wz,.346+.043*r,lap);
      wx=mix(wx,hx+sign*(pose===0?.061:.115)+s*.053,attend);
      wy=mix(wy,sy+(pose===0?.005:.103),attend);
      wz=mix(wz,sz+.198+.038*quiet,attend);
    }
    if(phone){
      wx=phoneX+sign*.087; wy=phoneY-.054; wz=phoneZ-.007;
    }else if(towel){
      wx=hx+sign*.227; wy=bannerY+sign*tilt-.045; wz=bannerZ-.019;
    }else{
      if(sticks || (prop===FAN && !j)){
        wx=hx+sign*(.198+.017*Math.cos(pulse*2)-.04*clap*lift);
        wy+=.079*lift*(1.-lift);
      }
      const face=Math.max(callHand,disappointed);
      wx=mix(wx,hx+sign*.116+s*.063,face);
      wy=mix(wy,sy+.071+.15*disappointed,face);
      wz=mix(wz,sz+.174+.04*quiet,face);
    }
    // Two 25 cm segments; keep the elbow pole to the outside.
    const dx=wx-sx,dy=wy-sy,dz=wz-sz;
    const d=Math.hypot(dx,dy,dz),k=Math.sqrt(Math.max(.0001,.25*.25-.25*d*d));
    const dot=(dx*sign*.34-dy-.22*dz)/(d*d);
    const ax=sign*.34-dx*dot,ay=-1-dy*dot,az=-.22-dz*dot;
    const h=k/Math.max(.001,Math.hypot(ax,ay,az));
    const ex=(sx+wx)*.5+ax*h,ey=(sy+wy)*.5+ay*h,ez=(sz+wz)*.5+az*h;
    limb(b,sx,sy,sz,ex-sx,ey-sy,ez-sz);
    limb(b+1,ex,ey,ez,wx-ex,wy-ey,wz-ez);
    const grip=sticks || towel || phone || (prop===FAN && !j);
    const palm=grip?1:Math.max(lift,clapW,disappointed,callHand,attend);
    const wag=sticks?-.011*sign*clap*lift:prop===FAN && !j?.009*charge*Math.sin(6*pulse):0;
    limb(b+2,wx,wy,wz,sign*(grip?0:.014-.02*attend)+wag,
      mix(-.044,grip?.10:.128,palm),mix(.124,.015-.028*attend,palm));
  }
}
