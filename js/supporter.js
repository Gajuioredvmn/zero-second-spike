// Spectators share a rig and draw in three batches. Resolution follows
// projected size. Hair, colours, pose and props belong to a seat, not a LOD.
import * as THREE from './vendor/three.module.min.js';
import { FanHeads, headsReady } from './fan-head.js';
import { skin, locks, wardrobe, profiles } from './fan-art.js';
import { was } from './config.js';

const TAU=2*Math.PI, mix=(a,b,x)=>a+(b-a)*x;
const ramp=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const NONE=0, STICKS=1, TOWEL=2, FAN=3, PHONE=4;

// Body, head, and six joints per side. Joint 14 spans the two grips.
// Cross sections are in metres, except limb lengths normalized for IK.
export function fanMesh(level,splitHead=false){
  const near=level===2, far=level===0;
  const g=new THREE.InstancedBufferGeometry(),pos=[],uv=[],parts=[],index=[];
  function loft(bone,tint,n,rings,x=0,z=0,tag=null){
    if(splitHead && bone===1)return;
    for(let j=0;j<rings.length;j++){
      const [y,w,d=w,shift=0,across=0]=rings[j];
      for(let k=0;k<=n;k++){
        const theta=(k/n-.5)*TAU, i=pos.length/3;
        let px=x+across+w*Math.sin(theta),py=y,pz=z+shift+d*Math.cos(theta),u=tag??k/n;
        if(near && tint===4){
          // Keep the front panel flat across the yoke so the collar
          // and chest print don't shrink to a point under the neck.
          const panel=ramp(.36,.44,y)*(1-ramp(.167,.31,Math.abs(u-.5)));
          u=mix(u,.5+px/.99,panel);
          const tuck=1-ramp(.07,.213,y);
          const pleat=tuck*(.004*Math.sin(theta*7+15*y)+.003*Math.sin(theta*5-29*y));
          px+=pleat*Math.sin(theta);pz+=pleat*Math.cos(theta);
          py+=tuck*(.009*Math.sin(theta*2+10*y)+.004*Math.cos(theta*6));
        }
        pos.push(px,py,pz);
        parts.push(bone,tint);
        uv.push(u,(y-rings[0][0])/(rings.at(-1)[0]-rings[0][0]));
        if(k<n && j)index.push(i-n-1,i-n,i,i,i-n,i+1);
      }
    }
  }
  const a=[3,4,8][level],r=[6,8,14][level];
  // Short folds over the waistband, a little drape at the ribs, then
  // an unbroken shoulder line under the two rotating sleeve caps.
  if(near)loft(0,4,24,[
    [-.071,.165,.119],[-.064,.184,.131],[-.046,.182,.129],[.035,.174,.122],
    [.061,.167,.115],[.082,.173,.122],[.142,.156,.109],[.196,.16,.113,.004],
    [.255,.176,.125,.01],[.302,.19,.132,.012],[.341,.2,.125,.008],
    [.384,.207,.113,.004],[.414,.202,.104],[.439,.184,.094],[.455,.146,.082],
    [.468,.102,.074],[.476,.054,.052]]);
  else loft(0,4,r,far?[[-.05,.166,.123],[.38,.213,.129],[.48,.076,.07]]:
    [[-.071,.172,.117],[-.05,.18,.129],[.031,.18,.129],[.062,.173,.121],
     [.101,.177,.127],[.174,.165,.115],
     [.288,.192,.132,.009],[.384,.216,.114],
     [.43,.201,.096],[.45,.16,.085],[.474,.078,.068]]);
  loft(0,0,a,far?[[.438,.082],[.56,.049]]:[[.437,.088,.073],[.479,.060],[.531,.048,.054],[.582,.058,.065]]);
  if(level===1)loft(0,2,r,[[.456,.091,.082],[.473,.081,.072],[.481,.066,.062]]);
  loft(1,5,[7,12,22][level],far?
    [[-.111,.043,.077,.036],[.012,.114,.114],[.118,.091,.102],[.156,0,0]]:
    [[-.116,.013,.029,.055],[-.106,.037,.056,.042],[-.084,.070,.081,.024],
     [-.045,.097,.104,.011],[.013,.108,.116],[.082,.105,.112],[.136,.065,.066],[.156,0,0]]);
  loft(1,6,r,far?[[-.092,.092,.074,-.067],[.09,.13,.129,-.014],[.172,.005]]:
    [[-.086,.053,.038,-.068],[-.036,.115,.093,-.044],[.041,.123,.118,-.024],
     [.089,.121,.129,-.011],[.137,.092,.1,-.009],[.164,.043,.049],[.171,0,0]]);
  if(!far){
    for(const sign of [-1,1]){
      loft(1,0,5,[[-.042,.002],[-.023,.013,.022],[.004,.015,.022],[.017,0]],sign*.102,.007);
      loft(1,16,5,[[-.079,0],[.011,.018,.035],[.084,.027,.052],[.134,0]],sign*.098,.041);
    }
    loft(1,7,8,[[.052,0],[.129,.067],[.185,.074],[.232,.042],[.239,0]],0,-.096);
    loft(1,10,r,[[.057,.128,.132],[.109,.127,.14],[.163,.104],[.192,.031],[.197,0]]);
    loft(1,11,near?12:7,[[.051,.001],[.056,.111,.091],[.066,.113,.093],[.068,.001]],0,.129);
    // Both tails of the knitted scarf follow the chest rather than the arms.
    loft(0,19,r,[[.419,.13,.112],[.453,.126,.115],[.486,.103,.088],[.493,.058,.068]]);
    for(const sign of [-1,1]){
      const end=sign<0?.132:.186;
      loft(0,20,4,[[end,.036,.009,.15],[.271,.043,.012,.15],[.369,.044,.013,.14],[.455,.034,.012,.078]],sign*.094);
    }
  }
  if(near){
    for(let i=-4;i<=4;i++){
      const x=.022*i,z=.101-.003*i*i;
      const h=.061+.009*Math.cos(4*i)-.0022*i*i;
      loft(1,17,5,[[h,0,.001,.024],[h+.02,.011,.009,.017],[.107,.022,.021],[.144,.007,.008,-.041]],x,z);
    }
    // Side locks cross the back of the ear. Stagger the ends around
    // the nape; their roots lie inside the scalp, even in profile.
    for(let i=0;i<12;i++){
      const a=TAU*(.5+(i-5.5)/18), x=Math.sin(a), z=Math.cos(a);
      const end=-.081+.024*Math.sin(22.4*i);
      loft(1,16,4,[[end,0,0,.017*z],[end+.05,.018,.016,.021*z],[.056,.032,.032,.021*z],[.128,.012,.01,-.01*z]],.098*x,-.021+.11*z);
    }
    loft(1,18,9,[[-.217,0,.003,-.075],[-.141,.041,.027,-.046],[.033,.054,.044],[.095,.029],[.111,0]],0,-.117);
    loft(0,3,8,[[-.116,.122,.102],[0,.17,.12]]);
  }
  for(let j=0;j<2;j++){
    const b=2+j*6, sign=j?1:-1;
    if(near){
      // Tag 3 joins the two elbow rings using the same swept section.
      // The sleeve has a rolled hem and the wrist tapers into the heel.
      loft(b,1,12,[[-.258,.002],[-.245,.024],[-.204,.046],[-.135,.062],
        [-.036,.073],[.064,.077],[.19,.075],[.36,.069],[.446,.07],
        [.495,.066],[.548,.070],[.558,.055]]);
      loft(b,2,12,[[.492,.067],[.518,.07],[.552,.071],[.564,.067],[.566,.053]]);
      loft(b,0,10,[[.49,.053],[.598,.055],[.685,.054],[.814,.049],[.918,.044],[1,.043]],0,0,3);
      loft(b+1,0,10,[[0,.043],[.082,.044],[.187,.047],[.322,.045],
        [.575,.036],[.78,.031],[.944,.027],[1.012,.026],[1.07,.020],[1.104,.002]],0,0,3);
      loft(b+1,2,10,[[.724,.034],[.819,.032]],0,0,3);
      // Distinguish palm (-2), thumb (-3) and fingers (-4-index-length).
      // UV.y runs from each knuckle to its tip.
      loft(b+2,0,a,[[-.078,.017,.014],[.043,.025,.020],[.16,.032,.022],
        [.355,.038,.023],[.45,.039,.022],[.54,.038,.018],[.597,.028,.012],[.62,.002,.001]],0,0,-2);
      const thumb=[[0,.006],[.19,.015],[.37,.015],[.59,.012],[.80,.0105],[.91,.009],[.974,.006],[1,.001]];
      loft(b+2,0,8,thumb.map(([u,r])=>[.073+.617*u,r,r*.94,.013*u,-sign*(.015+.039*u)]),0,0,-3);
      for(let f=0;f<4;f++){
        const base=[.516,.539,.52,.477][f],len=[.61,.661,.615,.505][f];
        const radius=[.0102,.0105,.0102,.0094][f];
        const x=sign*(f-1.5)*.0191;
        const rings=[[0,1.06],[.196,.98],[.40,.99],[.565,.90],[.725,.90],[.89,.84],[.965,.62],[1,.05]];
        loft(b+2,0,6,rings.map(([u,r])=>[base+len*u,r*radius,1.08*r*radius,0,x*.127*u]),x,0,-4-f-len);
      }
    }else{
      loft(b,1,a,far?[[-.10,.064],[.59,.071]]:[[-.245,.008],[-.182,.044],[-.038,.069],[.144,.075],[.51,.068],[.612,.074]]);
      if(!far)loft(b,2,a,[[.513,.07],[.571,.073],[.609,.074]]);
      loft(b,0,a,far?[[.56,.052],[1.12,.043]]:[[.53,.056],[.75,.055],[.986,.046],[1.113,.03],[1.159,0]]);
      loft(b+1,0,a,far?[[-.11,.048],[1.05,.029]]:[[-.15,.01],[.02,.045],[.265,.049],[.658,.036],[.93,.028],[1.066,.029]]);
      loft(b+2,0,a,[[-.094,.025,.02],[.45,.038,.022],[.848,.032,.018],[1,0]]);
    }
    if(near){
      // Rounded kneecaps close the ends of both legs, especially where
      // seated fans point their thighs straight towards the camera.
      loft(b+3,3,10,[[-.155,.042],[.045,.097],[.35,.092],[.68,.078],[.84,.07],
        [.955,.071],[1.027,.067],[1.103,.053],[1.142,.029],[1.157,0]]);
      loft(b+4,3,10,[[-.133,0],[-.102,.04],[-.045,.061],[.05,.066],[.179,.063],
        [.283,.067],[.67,.049],[.822,.043],[.877,.047],[.951,.042],[1,.044]]);
    }else{
      loft(b+3,3,a,far?[[-.15,.097],[1.04,.066]]:[[-.15,.059],[.05,.097],[.91,.067],[1.102,.047]]);
      loft(b+4,3,a,[[-.1,.065],[1,.043]]);
    }
    if(!far)loft(b+5,8,near?6:a,[[-.073,.049,.127,.052],[-.02,.059,.129,.053],[.046,.047,.067],[.065,.028]]);
    loft(b+2,9,far?3:7,[[.10,.013],...(near?[[1,.015]]:[]),[3.5,.043],[3.78,.021]],0,.034);
    if(!j){
      loft(b+2,13,far?3:5,[[.12,.012],[2.7,.018]],0,.034);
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
  uniform vec3 homeInk,awayInk;
  uniform highp sampler2D joints;
  varying vec3 N,colour,eye;
  varying vec3 accent;
  varying vec2 coord;
  flat out float tone;
  varying float depth,shade;
  vec4 row(int i){return texelFetch(joints,ivec2(i,gl_InstanceID),0);}
  void main(){
    tone=part.y;
    vec4 style=row(49), gear=row(50);
    float cut=style.w;
    bool off=(tone==7. && cut!=1.) || ((tone==10. || tone==11.) && cut!=2.)
      || (tone==17. && (cut==2. || cut==3. || cut==7.))
      || (tone>=19. && row(46).w<.5) || (tone==18. && cut!=4.)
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
    vec4 cloth=row(46),trim=row(47);
    float build=row(45).w, top=mod(style.z,8.);
    accent=gear.z==0.?homeInk:gear.z==1.?awayInk:mix(cloth.rgb,vec3(1.),.24);
    if(tone==1.)colour=cloth.rgb;
    if(tone==2.)colour=trim.rgb;
    if(tone==3.)colour=row(51).rgb;
    if(tone==5.){
      vec2 faceUV=vec2(.5+1.8*.98*(uv.x-.5),((.99-.98*uv.y)*128.-21.)*1.5/160.);
      coord=(vec2(mod(style.x,8.),floor(style.x/8.)*4.+style.y)+clamp(faceUV,.01,.99))/vec2(8.,12.);
    }
    if(tone==4.)coord=(vec2(mod(style.z,8.),floor(style.z/8.))+vec2(.01+.98*uv.x,.99-.98*uv.y))/vec2(8.,4.);
    if(tone==6. || tone==7. || (tone>=16. && tone<=18.))colour=row(48).rgb;
    if(tone==10. || tone==11.)colour=tone==11.?vec3(.097,.116,.219):accent;
    if(tone==19. || tone==20.)colour=accent;
    // Swept bangs, side-parted bob, cropped spikes, long hair and a tied
    // ponytail. Keep the hairline above the eyes when the face turns.
    float lengthen=cut==0.?1.:cut==5.?.57:cut==9.?.38:0.;
    if(tone==6. || tone==16.){
      float low=1.-smoothstep(-.092,.035,local.y);
      float side=sign(local.x);
      local.x*=1.+lengthen*low*.22;
      local.z-=low*lengthen*.046;
      local.y-=low*lengthen*(tone==6.?.155:.095);
      if(tone==16.){
        float taper=1.-uv.y;
        local.x+=.012*sin(position.z*128.+style.x)*taper;
        if(position.z<0.){
          local.x*=1.+.14*taper;
          local.z-=lengthen*.02*taper;
        }
        local.x+=side*lengthen*.015*pow(1.-uv.y,2.);
        local.z+=lengthen*.024*(1.-uv.y);
        if(cut==3. || cut==8. || cut==2.)local.y+=.072*(1.-uv.y);
      }
      if(tone==6. && (cut==6. || cut==8.)){
        local.x*=1.045;
        local.y+=.021*smoothstep(.061,.16,local.y);
      }
    }
    if(tone==17.){
      // Crown curves away from the brow; avoid a row of parallel spikes.
      local.x*=1.-.40*smoothstep(.085,.144,position.y);
      local.z+=.011*sin(3.14*uv.y);
      local.x+=.009*sin(3.14*uv.y+style.x);
      float tip=1.-uv.y;
      float split=cut==5. || cut==9.?1.:-1.;
      local.y+=tip*(-.005+.022*sin(style.x*3.+position.x*62.));
      local.x+=tip*(.031*split+.013*sin(style.x));
      if(cut==8. || cut==6.){
        local.y+=tip*(.028+.032*sin(position.x*83.));
        local.x+=tip*.021;
        local.z+=.012*tip;
      }
    }
    if(tone==18.)local.x+=(1.-uv.y)*sin(gear.w*.83)*.035;
    if(tone==1. || tone==2. || (tone==0. && part.x>1.)){
      bool fore=part.x==3. || part.x==9.;
      bool upper=part.x==2. || part.x==8.;
      if(fore || upper){
        bool sleeve=top==3. || top==5. || top==7.;
        local.xz*=mix(.58+.42*build,1.,fore?uv.y:0.);
        if(sleeve && tone==0.){
          colour=fore && uv.y>.76?trim.rgb:cloth.rgb;
          local.xz*=1.18; tone=1.;
        }
      }
    }
    if(tone==4.){
      float baggy=top==3. || top==7.?.009:0.;
      local.xz*=1.+baggy*6.;
      local.z+=.18*(build-1.)*(1.-smoothstep(.05,.47,abs(local.y-.15)));
    }
    if(tone==0. && (part.x==4. || part.x==10.)){
      bool handle=gear.x==1. || (gear.x==3. && part.x==4.);
      bool grip=handle || gear.x==2. || gear.x==4.;
      float fist=part.x==4.?row(51).w:row(48).w;
      float bend=handle?1.:max(grip?.87:0.,fist);
      if(handle && uv.x< -4.){
        // Wrap the fingers around a vertical handle. The knuckles run up
        // the shaft, each fingertip stopping clear of the central core.
        float i=floor(-uv.x-4.), t=uv.y;
        float side=part.x==4.?-1.:1., lane=(i-1.5)*.0191;
        float theta=-.94+t*(1.98+1.42*fract(-uv.x));
        float cs=cos(theta),sn=sin(theta);
        vec3 radius=vec3(side*cs,0.,sn);
        float py=.055-side*position.x+.127*lane*t;
        local=vec3(0.,py/length(vec3(x.y,y.y,z.y)),.034)+radius*(.029-position.z);
        norm=mat3(vec3(0.,-.10*side,0.),vec3(-side*sn,0.,cs)*10.,-radius)*norm;
      }else if(uv.x== -3.){
        // Roll the thumb across the knuckles. Sweep round sections along
        // the arc, so the distal joint retains thickness at full flex.
        float t=uv.y, side=part.x==4.?1.:-1.;
        float scale=length(vec3(x.y,y.y,z.y));
        vec3 base=vec3(.015*side,.073,0.);
        vec3 open=vec3(.039*side,.617,.013);
        vec3 b=vec3(.062*side,.355,.005);
        vec3 c=vec3(.055*side,.5,.079);
        vec3 end=vec3(.002*side,.366,.067);
        if(handle){
          b=vec3(.052*side,.44,.016);
          c=vec3(.043*side,.83,.074);
          end=vec3(.012*side,.659,.075);
        }
        vec3 left=mix(mix(base,b,t),mix(b,c,t),t);
        vec3 right=mix(mix(b,c,t),mix(c,end,t),t);
        vec3 center=mix(base+t*open,mix(left,right,t),bend);
        vec3 metric=vec3(1.,scale,1.);
        vec3 tangent=normalize(mix(open,3.*(right-left),bend)*metric);
        vec3 across=normalize(vec3(tangent.y,-tangent.x,0.));
        mat3 basis=mat3(across,tangent,cross(across,tangent));
        vec3 ring=position-(base+t*open);
        local=center+basis*ring/metric;
        norm=metric*(basis*(norm/metric));
      }else if(handle && uv.x== -2.){
        local*=vec3(.88,1.57,.70);
      }else if(uv.x< -4.){
        // Bend around each individual knuckle in metres. The palm and
        // web stay fixed. Rotate the surface normal with the section.
        float scale=length(vec3(x.y,y.y,z.y));
        // Fan out from the knuckles when cheering. Relax the pinky a
        // little more than the index without moving the high-five plane.
        float digit=floor(-uv.x-4.);
        float free=grip?0.:1.-bend;
        float lead=.92*bend, arc=2.93*bend+free*(.117+.042*digit);
        float dist=fract(-uv.x)*uv.y, theta=lead+arc*uv.y;
        float halfAngle=.5*arc*uv.y;
        float reach=dist*(halfAngle>.001?sin(halfAngle)/halfAngle:1.);
        float cs=cos(theta),sn=sin(theta);
        local.x*=1.-.102*bend*uv.y;
        local.x+=(part.x==4.?-1.:1.)*(digit-1.5)*uv.y*free*.007;
        local.y+=reach*cos(lead+halfAngle)-dist-sn*position.z/scale;
        local.z=scale*reach*sin(lead+halfAngle)+cs*position.z;
        norm.yz=mat2(cs,sn/scale,-sn*scale,cs)*norm.yz;
      }else if(uv.x>=0.){
        float tip=smoothstep(.43,1.,position.y);
        local.z+=bend*.033*tip;
        local.y-=tip*bend*.33;
      }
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
    if(uv.x==3.){
      // One continuous bend in world space. At s=0 both bone meshes
      // produce the same positions and normals, including outline ink.
      bool fore=part.x==3. || part.x==9.;
      int other=fore?j-3:j+3;
      vec4 ax=row(other),ay=row(other+1),az=row(other+2);
      vec3 adj=vec3(ax.y,ay.y,az.y);
      vec3 incoming=normalize(fore?adj:b);
      vec3 outgoing=normalize(fore?b:adj);
      vec3 joint=fore?vec3(x.w,y.w,z.w):vec3(ax.w,ay.w,az.w);
      float s=length(b)*(fore?position.y:position.y-1.);
      float width=.078, t=clamp(.5+.5*s/width,0.,1.);
      vec3 axis=normalize(mix(incoming,outgoing,t));
      vec3 center=abs(s)<width ? width*(outgoing*t*t-incoming*(1.-t)*(1.-t)) : axis*s;
      vec3 spoke=fore?vec3(dot(ax.xz,local.xz),dot(ay.xz,local.xz),dot(az.xz,local.xz)):a*local.x+c*local.z;
      spoke-=(incoming+axis)*dot(spoke,axis)/max(.001,1.+dot(incoming,axis));
      vec3 radial=normalize(spoke);
      float squeeze=max(0.,dot(radial,outgoing-incoming))*.5;
      float crease=smoothstep(.37,.97,.5-.5*dot(incoming,outgoing))*squeeze;
      w=joint+center+spoke*(1.-3.35*crease*t*(1.-t));
      N=radial+axis*clamp(s/.035,-1.,1.)*abs(norm.y)/length(b);
    }
    eye=cameraPosition-w;
    depth=length(eye);
    if(tone==4.)shade=.74+.26*smoothstep(.0,.7,uv.y)-.19*smoothstep(.89,1.,uv.y);
    if(tone==0. && part.x==0.)shade=1.-.14*smoothstep(.16,.84,uv.y);
    if(tone==3.)shade=.78+.15*uv.y;
    if(tone==5.){
      shade=.89+.11*smoothstep(.035,.36,uv.y);
      // A tiny nose bridge and a cheek plane, on the same UVs as the eyes.
      float nose=1.-smoothstep(0.,.06,abs(uv.x-.5));
      w+=c*.011*nose*(1.-smoothstep(.01,.112,abs(uv.y-.337)));
    }
    // Fixed pools of light over the front rows, cooling into the
    // shade of the upper deck. Keep neighbouring silhouettes distinct.
    float bay=max(abs(w.x)-11.4,abs(w.z)-17.2);
    float back=smoothstep(.32,4.24,bay);
    float along=abs(w.x)-11.4>abs(w.z)-17.2?w.z:w.x;
    float pool=.5+.5*cos(1.61*along+.21*w.y);
    float upper=smoothstep(5.8,7.,w.y);
    shade*=mix(1.07-.29*back,.79,upper)*(.88+.16*pool);
    shade+=.09*upper*smoothstep(.2,.8,N.y*inversesqrt(max(.001,dot(N,N))));
    #ifdef RIM
      // World-space ink for the close pages only. Only the back faces
      // of the expanded silhouette are drawn, behind the coloured body.
      float edge=part.x==4. || part.x==10.?.00145:.0032;
      w+=N*inversesqrt(max(.001,dot(N,N)))*edge;
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }`;
const fragmentShader=`
  uniform sampler2D faces,shirts;
  uniform float uInk,uDim;
  varying vec3 N,colour,eye;
  varying vec3 accent;
  varying vec2 coord;
  flat in float tone;
  varying float depth,shade;
  void main(){
    vec3 c=colour;
    if(tone==5.){
      vec4 face=texture2D(faces,coord);
      c=face.rgb*mix(accent,vec3(1.),smoothstep(.52,.99,face.a));
    }
    if(tone==4.){
      vec4 shirt=texture2D(shirts,coord,-.45);
      c=mix(colour,shirt.rgb,shirt.a);
    }
    if(tone==12. || tone==14.)c=texture2D(shirts,coord).rgb;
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
    float light=dot(n,normalize(vec3(.41,.76,.49)));
    float lit=smoothstep(-.045,.025,light);
    vec3 shadow=vec3(.68,.65,.79);
    if(tone==0. || tone==5.){
      shadow=vec3(.89,.675,.643);
      if(tone==5.)lit=.5+.5*lit;
    }
    if(tone==1.){
      // Two fine creases converge towards the underarm.
      float cuff=coord.y-.035*sin(6.283*coord.x);
      float fold=smoothstep(.66,.725,cuff)*(1.-smoothstep(.725,.737,cuff));
      float seam=smoothstep(.92,.946,cuff)*(1.-smoothstep(.952,.961,cuff));
      c*=1.-.13*fold-.22*seam;
    }
    if(tone==12. || tone==14.)lit=.82+.18*lit;
    c*=mix(shadow,vec3(1.),lit)*shade;
    if(tone==6. || tone==7. || (tone>=16. && tone<=18.)){
      // Flow the cel highlight along the locks and let the fine ink
      // resolve into the base colour once a strand is subpixel.
      float cap=tone==6. || tone==7. ? 1.:0.;
      float s=coord.x*mix(4.,36.,cap)+.26*sin(4.4*coord.y+coord.x*7.);
      float width=fwidth(s);
      float line=fract(s+.109*sin(4.1*s+coord.y));
      float strand=1.-smoothstep(.025,.09+min(.33,width),abs(line-.50));
      float sheen=1.-smoothstep(.04,.20,abs(n.y-.58+.072*sin(2.7*s)));
      float shine=smoothstep(-.29,.64,light)*sheen;
      float detail=1.-smoothstep(.10,.78,width);
      c*=.84+.16*lit+.10*smoothstep(.2,.68,light);
      c+=mix(vec3(.046,.033,.049),vec3(.167,.137,.116),shine)*smoothstep(.13,.54,light);
      c*=1.+detail*(.052*sin(6.28*s)-.245*strand);
      c+=detail*shine*.099*smoothstep(.55,.76,line);
    }
    if(tone==10.){
      vec2 uv=(coord-.5)*vec2(6.4,1.);
      float d=length(uv);
      if(d<.228)c=d>.172?vec3(.075,.085,.15):vec3(1.);
      if(d<.133)c=accent;
      if(abs(fract(coord.x*6.)-.5)>.487)c*=.82;
    }
    if(tone==19. || tone==20.){
      float x=tone==19.?coord.x*9.:coord.y*3.;
      if(fract(x+.21*coord.x)<.245)c=vec3(.98,.935,.88)*(.82+.18*lit);
      if(tone==20. && coord.y<.108)c=mix(c,vec3(.1,.11,.205),.69);
    }
    float rim=abs(dot(normalize(eye),n));
    float near=1.-smoothstep(3.,14.,depth);
    c=mix(c,vec3(.13,.078,.18),.68*(1.-smoothstep(.035,.235,rim))*near);
    c+=vec3(.092,.071,.051)*smoothstep(.76,1.,n.y)*near;
    c=mix(c,vec3(.73,.825,.94),.21*smoothstep(9.,40.,depth));
    c=mix(c,vec3(.78,.84,.89),uDim*.65);
    gl_FragColor=vec4(mix(c,vec3(.86+.14*lit),uInk),1.);
  }`;

// Precompute the wardrobe and the seats once. No visual decision consumes
// a random number from the match or changes because a camera looked away.
const rgb=color=>new THREE.Color(color).convertLinearToSRGB().toArray();
const pants=['#182238','#3f435f','#303145','#455a71','#513c54','#293048'].map(rgb);
// Body proportions and accessories are constant for the lifetime of a seat.
// Pair only real neighbours. Rows change direction on the far side, so
// "right" here is measured in each spectator's local frame.
const adults=new Set([1,3,6,7,9,11,14,15,17,19,22,23]);
// The smaller silhouettes retain the bun, cap, headband or bob of each profile.
const cutByProfile=[1,2,5,7,9,6,3,2,4,7,4,3,6,9,2,3,5,7,1,2,4,7,3,8];
export function casting(seats,attributes,palettes) {
  const members=[], byLook=Array.from({length:profiles},()=>[]);
  for(let i=0;i<seats.length;i++){
    const [x,y,z,a,row]=seats[i],prev=members[i-1];
    const [r,club,idx,v]=attributes.subarray(i*4,i*4+4);
    const near=prev && prev.y===y && Math.sign(x)===prev.bank &&
      Math.hypot(x-prev.x,z-prev.z)<.64 && Math.abs(prev.co-Math.cos(a))<.01;
    let n=(idx+7*row+Math.floor(r*profiles))%profiles;
    // In a long lens shot two consecutive rows overlap. Avoid repeating
    // a face both along a row and directly behind its first appearance.
    for(let tries=0;tries<profiles;tries++){
      if(!byLook[n].some(q=>(q[0]-x)**2+(q[1]-y)**2+(q[2]-z)**2<2.4))break;
      n=(n+5)%profiles;
    }
    byLook[n].push(seats[i]);
    const style=(Math.floor(v*73)+row*3+idx)%8;
    const group=club===2||r>.89?2:club;
    const [base,trim]=palettes[group][style];
    const prop=club===2?(v<.38?PHONE:NONE):v<.16?STICKS:v<.335?TOWEL:v<.438?FAN:NONE;
    const wide=adults.has(n);
    const cut=cutByProfile[n];
    const height=(wide?.938:.888)+.145*((v*7+r)%1)-(n===12||n===5?.052:0);
    const build=clamp(height*(wide?1.09:.95)+.22*(r-.5),.76,1.19);
    // Offset the scarf, shirt and trouser picks to avoid uniform sets.
    const scarf=club!==2 && (v*43+idx)%1<.244;
    const member={x,y,z,row,r,v,n,club,prop,build,height,pair:0,duet:0,duetSpan:0,bank:Math.sign(x),si:Math.sin(a),co:Math.cos(a),
      style:Float32Array.from([...new THREE.Color(skin[n%8]).toArray(),build,...rgb(base),scarf?1:0,...rgb(trim),height,...new THREE.Color(locks(n)).toArray(),0,
        n,0,group*8+style,cut,prop,idx%3,club,0,...pants[(idx+row)%pants.length],0]),
      bounds:new THREE.Sphere(new THREE.Vector3(x,y+1.2,z),1.48)};
    if(near && !prop && !prev.prop && prev.club===club && !prev.pair){
      const span=(x-prev.x)*member.co-(z-prev.z)*member.si;
      if(Math.abs(span)>.58){
        prev.pair=Math.sign(span);member.pair=-prev.pair;
        prev.duet=member.duet=(r+prev.v*23)%1;
        prev.duetSpan=member.duetSpan=Math.abs(span)*.5;
      }
    }
    members.push(member);
  }
  return members;
}

function buffer(n){
  const tex=new THREE.DataTexture(new Float32Array(STRIDE*4*n),STRIDE,n,THREE.RGBAFormat,THREE.FloatType);
  tex.needsUpdate=true;
  return tex;
}

export class FanRows {
  constructor(parent,seats,attributes,uniforms,home,away,faces,compact=false){
    const {shirts,palettes}=wardrobe(home,away,compact);
    const pigment=t=>({value:new THREE.Color(was(t.id)==='gale' || was(t.id)==='iron'?t.col.acc:t.col.main).convertLinearToSRGB()});
    const homeInk=pigment(home),awayInk=pigment(away);
    this.members=casting(seats,attributes,palettes);
    this.uniforms=uniforms;
    this.detail=[];
    this.frustum=new THREE.Frustum();this.pv=new THREE.Matrix4();
    this.levels=[0,1,2].map(level=>{
      const splitHead=level===2 && headsReady();
      const geo=fanMesh(level,splitHead);
      const joints={value:buffer(32)};
      const mat=new THREE.ShaderMaterial({vertexShader,fragmentShader,side:THREE.DoubleSide,
        uniforms:{joints,homeInk,awayInk,shirts:{value:shirts},faces:{value:faces},uInk:uniforms.uInk,uDim:uniforms.uDim}});
      const mesh=new THREE.Mesh(geo,mat);
      mesh.frustumCulled=false;
      parent.add(mesh);
      if(level===2){
        const pen=new THREE.ShaderMaterial({uniforms:mat.uniforms,defines:{RIM:1},vertexShader,
          side:THREE.BackSide,fragmentShader:`uniform float uInk,uDim;
          void main(){gl_FragColor=vec4(mix(vec3(.117,.071,.15),vec3(.82,.835,.88),uDim*.65),1.);}`});
        const ink=new THREE.Mesh(geo,pen);
        ink.frustumCulled=false;
        parent.add(ink);
      }
      geo.addEventListener('dispose',()=>{joints.value.dispose();if(level===0)shirts.dispose()});
      const heads=splitHead?new FanHeads(parent,joints,homeInk,awayInk):null;
      return {geo,joints,heads,visible:[]};
    });
  }
  frame(cam,playing=false,rangeLimit=Infinity){
    this.frustum.setFromProjectionMatrix(this.pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    for(const l of this.levels)l.visible.length=0;
    const lens=cam.projectionMatrix.elements[5],detail=this.detail;
    detail.length=0;
    for(const member of this.members){
      if(!this.frustum.intersectsSphere(member.bounds))continue;
      const range=cam.position.distanceToSquared(member.bounds.center);
      if(range>rangeLimit*rangeLimit || range<1.36 || (cam.userData.fanTrio && !member.row && member.x>0 &&
          Math.abs(member.z-cam.userData.fanTrio)<.93))continue;
      const size=lens*lens/range;
      // Keep detail on the nearest readable rows on the playing camera,
      // too. Bound the cost when a long lens brings a whole bank close.
      if(size>.0135){
        member.projected=size;
        detail.push(member);
      }else this.levels[size>.0056?1:0].visible.push(member);
    }
    // The playing camera often sees dozens of faces only a few pixels
    // high. Spend the full budget on inserts and readable close rows.
    if(detail.length>24)detail.sort((a,b)=>b.projected-a.projected);
    const tier=cam.userData.frameTier || 0;
    const limit=playing && !cam.userData.inStands && !(detail[24]?.projected>.12)
      ? (tier>1 ? 12 : tier ? 18 : 24) : 56;
    for(let i=0;i<detail.length;i++)this.levels[i<limit?2:1].visible.push(detail[i]);
    for(const {geo,joints,heads,visible} of this.levels){
      const count=geo.instanceCount=visible.length;
      if(!count){heads?.frame(visible,this.uniforms.uTime.value);continue;}
      if(count>joints.value.image.height){
        joints.value.dispose();
        joints.value=buffer(THREE.MathUtils.ceilPowerOfTwo(count));
      }
      const data=joints.value.image.data;
      for(let i=0;i<count;i++)writeFan(visible[i],this.uniforms,data,i*STRIDE*4);
      heads?.frame(visible,this.uniforms.uTime.value);
      joints.value.needsUpdate=true;
    }
  }
}

// Each transform is three affine rows, joint coordinates in seat space.
// One shared clock drives the two chants and the ripple after a point.
export function writeFan(person,u,out,start){
  const {x,y,z,si,co,r,v,n,bank,club,prop,pair=0,duet=0}=person;
  const size=person.height??1, broad=person.build??1;
  const time=u.uTime.value, call=u.uCall.value, reaction=u.uBreak.value;
  const pulse=time*(1.76+.57*v)+r*37, sway=Math.sin(pulse);
  const cue=u.uResponse?.value, flip=cue?.flip, turnNo=cue?.turn??0;
  // Stable temperament, fresh timing each point. Use row height and the
  // landing side for propagation. Paired palms need the same contact time.
  const impulse=(r*3.71+v*2.17+n*.139+turnNo*(.16+.32*v))%1;
  const delay=.035*y+.155*v+.072*r;
  const arrival=reaction.y-.035*y-(bank===u.uOrigin.value?0:.18);
  const win=club===reaction.z, strong=reaction.w>=.8;
  const meetPair=pair && win && strong && (duet+turnNo*.381966)%1<.71;
  const late=flip && impulse>.61 && !meetPair;
  const age=arrival-(meetPair?.12*duet:.055+.265*impulse+.107*r+(late?.24:0));
  const rise=ramp(.025,.31+.26*v,age)*(1-ramp((strong?1.64:.88)+.44*r,(strong?2.94:1.72)+.55*v,age));
  const quiet=ramp(.02+.36*v,.68+.28*r,u.uHush.value);
  const wave=ramp(.75,.98,Math.sin((Math.abs(x)>11?z:x+30)*.115-u.uWave.value.y))*u.uWave.value.x;
  const rally=win || (club===2 && strong && r<.66);
  const eager=impulse*.65+.35*v;
  const seated=!meetPair && (prop===PHONE || eager>(strong?.59:.445));
  const stand=rally?Math.max(rise*(seated?0:1),wave*(seated?.09:.8)):0;
  const slump=rise*(!win && club!==2?(.23+.77*impulse):0);
  // A scramble elicits a short intake of breath, then relief. Stay
  // seated and keep looking at the court while the ball is still live.
  const dt=(cue?.saveAge??10)-.022*y-.17*r-.11*v;
  const catchUp=dt>0 && dt<.43 ? ramp(0,.15,dt)*(1-ramp(.20,.43,dt)) : 0;
  const relief=dt>0 && dt<.86 ? ramp(.14,.36,dt)*(1-ramp(.43,.86,dt))*(1-quiet)*cue.strength : 0;
  const saved=cue?.side===club;
  const release=saved?relief*(.22+.78*impulse):0;
  const phase=call.z-.21*delay, banks=u.uBanks.value;
  const lead=club===0?banks[bank>0?'y':'x']:club===1?banks[bank>0?'w':'z']:0;
  const accent=lead*(.81+.19*Math.sin(phase*TAU*.5+1.15-r*.38));
  const cheer=club===0?u.uCheer.value.x:club===1?u.uCheer.value.y:0;
  const crowdLevel=cheer*(reaction.y<4?ramp(0,.31,age):.38+.58*impulse);
  const extra=flip && win ? rise*Math.sin(Math.max(0,age-.4)*6.8) : 0;
  const charge=(1-quiet)*Math.min(1,Math.max(rally?rise:0,stand,accent,crowdLevel*.66,.65*release));
  const rhythm=.5+.5*Math.cos(phase*TAU+v*1.22);
  const clap=mix(.5+.5*Math.cos(time*(2.1+r)*TAU+v*4),rhythm,lead);
  const pose=(n+Math.floor(9*v))%10, main=n%2;
  const celebrate=(pose+turnNo*(1+n%3))%10;

  // A pair shares a clock but trades the lead each time. Let the eyes
  // turn first, then the shoulders, then the listener nods back. During
  // live play the chant level falls and their attention returns to court.
  let glance=0, talk=0, nod=0, ask=0, five=0, returnClap=0;
  if(pair){
    const cycle=time/(6.6+2.6*duet)+duet;
    const first=pair===(Math.floor(cycle)%2?1:-1);
    const t=(cycle%1)*(6.6+2.6*duet)-(first?0:.285);
    const wait=ramp(.55,.84,Math.max(banks.x,banks.y,banks.z,banks.w))*(1-quiet);
    const check=wait*ramp(0,.36,t)*(1-ramp(1.54,1.96,t));
    const speak=t-(first?.28:.74);
    ask=check*ramp(-.12,.17,speak)*(1-ramp(.46,.86,speak));
    talk=ask;
    nod=check*Math.sin((t-.2)*10)*ramp(.19,.41,t)*(1-ramp(.76,1.26,t))*(first?.35:1);
    // React to a point with a palm slap, a shared grin or consolation.
    // The contact clock is common to both seats, even with one offscreen.
    const q=arrival-.31*duet, back=strong?1.48:1;
    const response=ramp(.22,.48,q)*(1-ramp(back,back+.37,q));
    if(meetPair){
      five=ramp(.44,.826,q)*(1-ramp(.94,1.32,q));
    }else if(win || club!==2){
      const startReply=(duet>.5)===(pair>0) ? .49 : .77;
      const beat=q-startReply;
      const reply=response*ramp(-.13,.04,beat)*(1-ramp(.28,.59,beat));
      talk=Math.max(talk,reply);
      nod+=reply*Math.sin(11*beat);
      returnClap=win?0:reply;
    }
    const look=pair && duet>.56 ? release*ramp(.25,.47,dt)*.59 : 0;
    glance=Math.max(check,response,look);
  }
  const shout=((glance<.5 || stand>.48) && charge>.38+.19*r && Math.sin(pulse*3.3+.46*n)>-.76) || five>.48 || talk>.53;
  // Continuous mouth and lid motion on the close mesh. The four atlas
  // frames below are kept for faces too small to resolve a blink.
  person.call=shout?1:0;
  person.worry=Math.max(slump,quiet*(1-.38*v),catchUp*.86,saved?0:relief*.56);
  const blink=(time+n*.72+r*8)%(2.9+r*3)<.115;
  const frame=blink?2:shout?1:slump>.3||quiet>.38+.46*v?3:0;
  out.set(person.style,start+45*4);
  out[start+49*4+1]=frame;
  out[start+50*4+3]=pulse*2.5;
  function joint(n,px,py,pz,xx,xy,xz,yx,yy,yz,zx,zy,zz){
    const k=start+n*12;
    out[k]=co*xx+si*xz;out[k+1]=co*yx+si*yz;out[k+2]=co*zx+si*zz;out[k+3]=x+co*px+si*pz;
    out[k+4]=xy;out[k+5]=yy;out[k+6]=zy;out[k+7]=y+py;
    out[k+8]=co*xz-si*xx;out[k+9]=co*yz-si*yx;out[k+10]=co*zz-si*zx;out[k+11]=z+co*pz-si*px;
  }
  function limb(n,px,py,pz,dx,dy,dz){
    const len=Math.max(.001,Math.sqrt(dx*dx+dy*dy+dz*dz));
    const xy=Math.max(.001,Math.sqrt(dx*dx+dy*dy)), a=dy/xy,b=-dx/xy;
    joint(n,px,py,pz,a,b,0,dx,dy,dz,b*dz/len,-a*dz/len,xy/len);
  }

  const rest=1-ramp(.05,.54,Math.max(stand,charge,slump));
  const leaning=pose===0 || pose===4 || pose===7;
  const lean=.11+.07*r+rest*((leaning?.203:pose===1?-.146:0)+quiet*(.035+.31*v))
    +(.19+.17*r)*slump-.192*stand+.031*sway*(1-.82*quiet)
    +catchUp*(.095+.145*impulse)-release*(.17+.12*v)+.051*extra;
  const hop=stand*(1-five)*(eager<.43?1:0)*(.014+.078*r)*Math.max(0,Math.sin((age-.32)*(9+r*3)))**2;
  const hx=.019*sway+.015*charge*Math.sin(3*pulse)+rest*(v-.5)*.028;
  const hy=mix(.505,.935+.75*(size-1),stand)+hop,hz=.04+.262*stand;
  const ct=Math.cos(lean),st=Math.sin(lean);
  const ball=person.court || u.uWatch.value;
  const across=Math.atan2(co*(ball.x-x)-si*(ball.z-z),si*(ball.x-x)+co*(ball.z-z));
  const gaze=clamp(across*.76+.108*Math.sin(pulse*.68),-.86,.86);
  const turn=mix(gaze,pair*1.24,glance);
  const yaw=mix(gaze*.14+.051*sway,pair*.40,glance);
  const cy=Math.cos(yaw),ys=Math.sin(yaw);
  const tilt=.024*Math.sin(1.6*pulse)-pair*glance*(.032+.05*ask);
  const cx=Math.cos(tilt),xs=Math.sin(tilt);
  const ux=ys*st-cy*xs*ct,uy=cx*ct,uz=cy*st+ys*xs*ct;
  joint(0,hx,hy,hz,broad*cy*cx,broad*xs,-broad*ys*cx,ux*size,uy*size,uz*size,
    ys*ct+cy*xs*st,-cx*st,cy*ct-ys*xs*st);
  const tx=hx+.398*ux*size,sy=hy+.398*uy*size,sz=hz+.398*uz*size;
  const pitch=.105*catchUp-.16*release+.072*extra+mix(.026+.025*y+.30*slump-.13*charge-.055*ball.y,.052,glance)+.039*Math.sin(pulse*3)+.145*nod;
  const roll=(.051+.066*rest)*Math.sin(1.24*pulse+v)+tilt;
  const cr=Math.cos(roll),sr=Math.sin(roll);
  const cp=Math.cos(pitch),sp=Math.sin(pitch),c=Math.cos(turn),s=Math.sin(turn);
  const width=.917+.14*(n%5)/4, height=.955+.11*r;
  joint(1,hx+.637*ux*size,hy+.637*uy*size,hz+.637*uz*size,
    (cr*c+sr*s*sp)*width,sr*cp*width,(sr*c*sp-cr*s)*width,
    (cr*s*sp-sr*c)*height,cr*cp*height,(cr*c*sp+sr*s)*height,s*cp,-sp,c*cp);

  const towel=prop===TOWEL, sticks=prop===STICKS, phone=prop===PHONE;
  // A towel can stay at lap height or come up to the chest during
  // the rally. Only unfurl it overhead when the point is decided.
  const waveHeight=.15+.24*r+.55*rise;
  const overhead=ramp(.28,.71,charge)*Math.min(1,waveHeight);
  const liftBoth=overhead*(.975+.025*rhythm), tiltCloth=.018*Math.sin(4*pulse)*overhead;
  const bannerY=sy+mix(-.239,.468,liftBoth),bannerZ=sz+mix(.352,.188,liftBoth);
  const phoneX=tx+.076*s,phoneY=sy+.113+.041*quiet+.026*sway,phoneZ=sz+.319;
  if(phone)joint(14,phoneX-.086,phoneY,phoneZ,.172,0,0,0,1,0,0,0,1);
  if(towel)joint(14,tx-.243,bannerY-tiltCloth,bannerZ,.486,2*tiltCloth,0,0,1,0,0,0,1);
  const cheering=clamp(Math.max(stand,accent*.74,release*.67)*(1-quiet),0,1);
  const idleClap=(pose===1 || pose===6)?rest*ramp(-.4,.75,sway)*(1-quiet):0;
  const applause=Math.max(idleClap,returnClap,ramp(.18+.12*v,.51+.16*v,charge));
  const pump=celebrate===2 || celebrate===7 || celebrate===8, tall=celebrate===0 || celebrate===1;
  const callHand=prop===NONE && celebrate===3?charge:0;
  for(let j=0;j<2;j++){
    const sign=j?1:-1, b=2+6*j;
    const hip=hx+.085*sign,kx=(.098+.056*r+.026*stand)*sign,ky=.49*size+hop,kz=.455-.095*stand;
    limb(b+3,hip,hy,hz,kx-hip,ky-hy,kz-hz);
    limb(b+4,kx,ky,kz,0,.08-ky+hop,.32-kz);
    joint(b+5,kx,.075+hop,.32,1,0,0,0,1,0,0,0,1);
    const shoulder=sign*.18*broad;
    const sx=tx+shoulder*cy*cx, ay0=sy+shoulder*xs,az0=sz-shoulder*ys*cx;
    const spare=prop===NONE || prop===FAN && j===1;
    const lift=sticks?cheering*(.57+.30*rhythm):prop===FAN&&!j?cheering*.85:
      tall || (pump && (j===main || celebrate===8))?cheering:0;
    const fist=spare && pump?lift:0;
    const disappointed=prop===NONE && pose%2===0 && j===main?slump*(1-returnClap):0;
    const gasp=spare && j===main && (pose===2 || pose===6 || pose===8)
      ? Math.max(quiet,catchUp)*(1-ask) : 0;
    const meet=pair===sign?five:0;
    const gesture=pair===sign?ask:0;
    const clapW=prop===NONE?applause*(1-ramp(.12,.61,(tall||pump)?cheering:0))*(1-callHand)*(1-ask):0;
    const clapX=.022+.111*clap;
    const clapY=sy+(.093*sway-.06)+(pose===9?.279:0)*charge;
    let wx=mix(mix(tx+sign*(.145+.033*sway),tx+sign*clapX,clapW),
      sign*(.182+.042*Math.sin(pulse*4+j)),lift);
    const reach=pump?.115+.252*(.5+.5*Math.sin(pulse*4.1+j*.6)):.428+.032*Math.sin(3*pulse+j*.73);
    let wy=mix(mix(sy-.333+.024*sway,clapY,clapW),sy+reach,lift);
    let wz=sz+mix(mix(.302,.357,clapW),pump?.21:.118,lift);
    const attend=spare && j===main && (pose===0 || pose===5)?rest*(1-ask):0;
    if(spare){
      const lap=rest*(1-clapW);
      wx=mix(wx,pose===4?hx+.048*sign:kx,lap);
      wy=mix(wy,ky+.134+.037*v,lap);
      wz=mix(wz,.346+.043*r,lap);
      wx=mix(wx,tx+sign*(pose===0?.061:.115)+s*.053,attend);
      wy=mix(wy,sy+(pose===0?.005:.103),attend);
      wz=mix(wz,sz+.216+.056*quiet,attend);
    }
    if(phone){
      wx=phoneX+sign*.087; wy=phoneY-.054; wz=phoneZ-.007;
    }else if(towel){
      wx=tx+sign*.227; wy=bannerY+sign*tiltCloth-.045; wz=bannerZ-.025;
    }else{
      if(sticks || (prop===FAN && !j)){
        wx=tx+sign*(.198+.017*Math.cos(pulse*2)-.04*clap*lift);
        wy+=(.129+.018*sway)*(1-lift);
      }
      const face=Math.max(callHand,disappointed,gasp);
      wx=mix(wx,tx+sign*.116+s*.063,face);
      wy=mix(wy,sy+.071+.15*disappointed,face);
      wz=mix(wz,sz+.194+.043*quiet,face);
      if(pair===sign){
        wx=mix(mix(wx,sign*.209,gesture),sign*(person.duetSpan-.022),meet);
        wy=mix(mix(wy,sy-.04+.044*sway,gesture),1.43+.04*duet,meet);
        wz=mix(mix(wz,sz+.241,gesture),.497,meet);
      }
    }
    // Solve the two equal arm segments on their elbow circle. Keep
    // elbows inside the seat, even when both neighbours applaud.
    let dx=wx-sx,dy=wy-ay0,dz=wz-az0;
    const d2=Math.max(.0001,dx*dx+dy*dy+dz*dz);
    if(d2>.25 && spare){
      const k=.5/Math.sqrt(d2);
      dx*=k;dy*=k;dz*=k;
      wx=sx+dx;wy=ay0+dy;wz=az0+dz;
    }
    const rad2=Math.max(.0001,.25*.25-.25*d2);
    const yz=Math.max(.0001,dy*dy+dz*dz),mid=(sx+wx)*.5;
    const offset=clamp(sign*Math.sqrt(rad2*yz/d2)*(.52+.23*r),-.246-mid,.246-mid);
    const side=offset*dx/yz;
    const arc=Math.sqrt(Math.max(0,rad2-offset*offset*d2/yz)/yz);
    const ex=mid+offset,ey=(ay0+wy)*.5-side*dy-dz*arc,ez=(az0+wz)*.5-side*dz+dy*arc;
    limb(b,sx,ay0,az0,ex-sx,ey-ay0,ez-az0);
    limb(b+1,ex,ey,ez,wx-ex,wy-ey,wz-ez);
    out[start+(j?48:51)*4+3]=fist*(1-meet);
    if(!spare){
      const wag=sticks?-.011*sign*clap*lift:prop===FAN?.009*charge*Math.sin(6*pulse):0;
      const angle=towel?liftBoth:phone?1:lift;
      const depth=mix(.06,.015,angle);
      limb(b+2,wx,wy,wz,wag,Math.sqrt(.01-depth*depth),depth);
    }else{
      // Roll open palms in at the clap. Rotate around the fingers rather
      // than the forearm so the wrist and palm stay on the same path.
      const palm=Math.max(lift,clapW,disappointed,callHand,attend,gesture,gasp);
      const fingerPitch=mix(-.34,1.34+.10*attend,palm);
      // A low clap tilts forward with the forearm, never at right angles.
      const flex=wy<ey && wz>ez?Math.min(fingerPitch,1.24+Math.atan2(wy-ey,wz-ez)):fingerPitch;
      const bend=mix(flex,Math.PI/2,meet);
      const inward=clapW*Math.PI/2 + fist*(.93+.67*v);
      const palmRoll=sign*mix(gesture*.53-(1-gesture)*inward,Math.PI/2,meet);
      const f=Math.cos(palmRoll),g=Math.sin(palmRoll),l=Math.cos(bend),m=Math.sin(bend);
      joint(b+2,wx,wy,wz,f,g*l,-g*m,0,.128*m,.128*l,g,-l*f,m*f);
    }
  }
}
