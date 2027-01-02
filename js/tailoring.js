import * as THREE from './vendor/three.module.min.js';
import { CUTS, DYES, part } from './fashion.js';
import { printSheet } from './textile.js';

let sheet;
export function fabrics(){
  if(!sheet&&typeof document!=='undefined'){
    sheet=new THREE.CanvasTexture(printSheet());
    sheet.flipY=false;sheet.needsUpdate=true;
  }
  return sheet;
}
const pair=()=>({value:new THREE.Vector4()});
function threads(){
  return {uWear:pair(),uBlouse:pair(),uTrouser:pair(),uCuff:pair(),uTrim:pair(),
    uCotton:{value:Array.from({length:13},()=>new THREE.Color())},uSwatch:{value:fabrics()}};
}
// The same bind-space construction is used for the colour and the moving
// silhouette. Do not allocate clothing uniforms or compile this variant
// while drawing ordinary league kits. Hair and faces keep their own pass.
export function dressOutside(c,look,playing=false){
  const u=c.u;
  if(!c.court||(!look&&!c.apparel))return;
  if(!u.uWear&&look)Object.assign(u,threads());
  if(!!c.apparel!==!!look){
    for(const mesh of [c.body,c.lineB]){
      const m=mesh.material;
      if(look)m.defines.CIVIL=1;
      else delete m.defines.CIVIL;
      m.needsUpdate=true;
    }
  }
  c.apparel=look;
  if(!look)return;
  const t=part('top',look.top),p=part('pants',look.pants);
  const a=CUTS.top[t.cut],b=CUTS.pants[p.cut];
  u.uWear.value.set(t.cut,p.cut,t.print,p.print);
  u.uBlouse.value.set(a[3],a[4],a[5],a[6]);
  u.uTrouser.value.set(b[2],b[3],b[4],b[5]);
  u.uCuff.value.set(a[2],a[7],b[7],look.band);
  u.uTrim.value.set(look.shoe,look.sock,+playing,b[6]);
  let i=0;
  for(const k of ['top','pants','shoe','sock','band']){
    const d=DYES[look[k+'Dye']];
    for(let j=1;j<=(k==='sock'||k==='band'?2:3);j++)u.uCotton.value[i++].set(d[j]);
  }
}
const FIT=/* glsl */`
uniform vec4 uWear,uBlouse,uTrouser,uCuff,uTrim;
float slength(float x){
  if(uWear.x==15.&&x>0.||uWear.x==31.&&x<0.)return 0.;
  return uBlouse.z;
}
float waist(float x){
  float side=smoothstep(.022,.162,abs(x));
  return uTrouser.y+.008*(side-.48)-(uWear.y==26.?.024*(1.-smoothstep(.0,.146,abs(x))):.0);
}
float tHem(vec3 p) {
  float s=uWear.x;
  return uBlouse.y+(s==28.?.065*smoothstep(.01,.15,p.x):s==27.?.009*sin(55.*p.x):s==13.?.018*p.x/.14:.0);
}
float hemDrop(float y){
  return max(.0,.924-uBlouse.y)*(1.-smoothstep(.918,1.044,y));
}
float endLeg(vec3 p){
  float id=uWear.y,a=abs(p.x);
  if(id==30.&&p.x>0.)return .194;
  float cut=uTrouser.x;
  if(cut>.66){
    float side=smoothstep(.072,.174,a);
    float back=1.-smoothstep(-.105,.065,p.z);
    float runner=id==13.||id==14.||id==24.||id==27.||id==22.?1.:.0;
    float slit=1.-smoothstep(.0,.055,abs(p.z+.009));
    cut+=.009-.018*back+(.014+.020*runner)*side;
    if(id==27.)cut+=.041*(a-.084)/.14;
    if(id==13.||id==22.||id==24.)cut+=.023*slit*side;
  }
  return cut;
}
bool kneeGear(float part,vec3 p){
  return part==25.||(part==21.&&p.y<.60);
}
`;
export const STREET_GEOMETRY=/* glsl */`
#ifdef CIVIL
${FIT}
// Remap the fitted kit's individual front, side and lining panels onto
// a common waist section. Follow the pelvis, not a lifted jersey fold.
// Radii are in metres, the rear curve opens into the seat below the iliac crest.
vec3 midriff(float y){
  float t=clamp((1.071-y)/.204,.0,1.);
  float hip=t*t*(3.-2.*t);
  float rib=smoothstep(1.057,1.226,y);
  float low=1.-smoothstep(.862,.945,y);
  // Blend into the back of the waistband without changing the abdomen.
  float lumbar=.006*(1.-smoothstep(.887,1.015,y));
  float frame=clamp(uBuild,-.5,1.);
  float waistEdit=(.162-uCut.x)*(1.-hip)*(1.-rib);
  float hipEdit=(uCut.z-.043+.076*uSeatSize)*hip;
  return vec3(.112+.004*frame+.057*hip+.024*rib+.125*waistEdit+.155*hipEdit,
              .079+.005*frame+.017*hip+.015*rib+.017*low+.083*waistEdit+.082*hipEdit+lumbar,
             -.003-.012*hip+.012*rib-.011*low-lumbar);
}
void contour(inout vec3 p,inout vec3 n,float part,float w){
  float y=position.y,top=y-tHem(position),belt=waist(position.x)-y;
  vec3 shape=midriff(y);
  vec2 radial=vec2(position.x,position.z-shape.z);
  vec2 dir=radial/shape.xy;
  dir/=max(.0001,length(dir));
  float seam=1.-smoothstep(.0,.012,abs(top-.004));
  float flare=1.-smoothstep(.0,.24,max(.0,top));
  float trim=uBlouse.w*(.55+.45*flare)*(.95+.05*cos(position.x*68.));
  if(uWear.x==4.||uWear.x==20.||uWear.x==26.)trim*=smoothstep(.0,.047,top);
  float ease=(.003+.0025*seam+trim)*smoothstep(-.005,.009,top);
  ease+=.0035*smoothstep(-.004,.004,belt)*(1.-smoothstep(.0,.045,belt));
  // The undershell stays clear of the visible waist. No depth bias or
  // doubled outline where the two source meshes overlap.
  ease+=part==21.?-.006*smoothstep(.909,.936,y):-.006*(1.-smoothstep(.917,.936,y));
  shape.xy+=ease;
  vec2 delta=dir*shape.xy+vec2(0.,shape.z);
  p=mix(p,vec3(delta.x,y,delta.y),w);
  vec3 slope=(midriff(y+.003)-midriff(y-.003))/.006;
  vec2 nx=normalize(dir/shape.xy);
  vec3 normal=normalize(vec3(nx.x,-dot(nx,dir*slope.xy+vec2(0.,slope.z)),nx.y));
  n=normalize(mix(n,normal,w));
}
void streetFit(inout vec3 p,inout vec3 n,float part){
  if(part<19.5)return;
  float a=abs(position.x),y=position.y;
  if(kneeGear(part,position)&&uTrim.z<.5){
    // The stock kneepads are separate closed shells over the legs.
    p.xz=mix(p.xz,vec2(sign(p.x)*.105,.007),.89);return;
  }
  // Blend the upper back into the shoulders in the same bind section
  // as the straps. Keep a shallow blade curve under an open back.
  if(part>=28.&&part<=30.&&position.z<-.026&&y>1.166&&y<1.453){
    float k=smoothstep(1.166,1.294,y)*(1.-smoothstep(1.319,1.453,y));
    float side=1.-smoothstep(.070,.157,a);
    float push=.020*k*smoothstep(.026,.098,-position.z)*side;
    p.z+=push;
    n=normalize(n+push*vec3(sign(p.x)*.8,14.*clamp((1.31-y)/.070,-1.,1.),.0));
  }
  // The competition jersey has a raised piping tube on both sides
  // of a deep V. Seat that tube inside the continuous shoulder mesh.
  // The skin and shell use the same collar profile, including undercuts.
  if(y>1.29&&a<.178&&(part==20.||part>=28.&&part<=30.)){
    float root=1.-smoothstep(.098,.178,a);
    float tip=smoothstep(1.29,1.415,y)*root;
    float end=smoothstep(1.415,1.456,y);
    if(part>=28.){
      float height=clamp((y-1.305)/.15,.0,1.);
      float radius=.095-.067*height*height-.013*height;
      float front=smoothstep(.0,.067,position.z);
      float back=smoothstep(.0,.07,-position.z);
      float outer=radius*(1.-.24*smoothstep(.012,.127,a));
      float visible=1.-smoothstep(.089,.148,a);
      float loose=smoothstep(1.308,1.415,y)*visible;
      float drop=step(29.5,part)*.007;
      float fz=outer-drop+.004;
      float bz=-.084+.032*height+.018*end+drop;
      float fd=min(p.z,fz);
      float bd=max(p.z,bz-.007);
      p.z=mix(p.z,fd,loose*front);
      p.z=mix(p.z,bd,loose*back);
      p.y-=end*(.012+.012*smoothstep(.06,.144,a));
      p.x*=1.-.028*end;
    }else{
      float throat=1.-smoothstep(1.42,1.478,y);
      p.z+=tip*throat*position.z*.156;
    }
  }
  if(part==21.&&y>.878){
    // Preserve the moving rear panel underneath the upper yoke.
    float rear=smoothstep(.023,.090,-position.z);
    float seat=1.-smoothstep(.878,.936,y);
    p.z+=.007*rear*seat;
    contour(p,n,part,mix(smoothstep(.878,.942,y),smoothstep(.891,.962,y),rear));
    return;
  }
  if(part>=28.&&part<=30.){
    float d=y-tHem(position);
    if(uBlouse.y>.965&&y<1.207){
      contour(p,n,part,1.-smoothstep(1.085,1.207,y));
      return;
    }
    if(uBlouse.y<=.965&&y<1.16){
      contour(p,n,part,1.-smoothstep(1.024,1.16,y));
      p.y-=hemDrop(y);
      return;
    }
    if(position.z>.025&&uBlouse.x<1.295&&y>1.19&&y<1.407){
      float line=smoothstep(1.19,1.276,y)*(1.-smoothstep(1.304,1.407,y));
      float depth=(.003+.083*uFit.x)*line*smoothstep(.025,.088,position.z);
      p.z-=depth*(1.-smoothstep(.0,.045,a));
    }
    vec2 outwards=p.xz-vec2(0.,-.015);
    float flare=1.-smoothstep(.0,.28,max(d,.0));
    float edge=1.-smoothstep(.0,.025,abs(d));
    float ease=uBlouse.w*flare*(.86+.14*cos(position.x*73.));
    if(uWear.x==27.)ease*=1.+.33*sin(69.*p.x);
    if(uWear.x==26.||uWear.x==20.||uWear.x==4.)ease*=smoothstep(.0,.047,d);
    float shift=mix(-.005,ease+.003*edge,smoothstep(-.008,.009,d));
    p.xz+=outwards*shift/max(.038,length(outwards));
    p.y-=hemDrop(y);
    return;
  }
  if(y>1.2&&a>.13&&part<32.){
    float d=slength(position.x)-a;
    float lift=smoothstep(-.004,.007,d)*smoothstep(.13,.215,a);
    float r=lift*(.0035+uBlouse.w*.39+.003*(1.-smoothstep(.006,.016,d)));
    vec2 v=p.yz-vec2(1.382,mix(-.012,.002,smoothstep(.18,.5,a)));
    if(a>.252&&a<.331&&part==20.){
      vec2 hub=vec2(1.382,-.009);
      vec2 elbow=normalize(position.yz-hub);
      float width=.032+.0025*uBuild;
      float w=smoothstep(.252,.302,a)*(1.-smoothstep(.31,.331,a));
      p.yz=mix(p.yz,hub+width*elbow,w);
      n=normalize(mix(n,vec3(.04*sign(p.x),elbow),w));
    }
    if(a>.30&&a<.559){
      // Re-use the flexible elbow shell for bare forearms. Its original
      // ribbed cuff must recede *inside* the skin of the wrist.
      float t=smoothstep(.373,.565,a);
      vec2 span=mix(vec2(.033,.035),vec2(.0175,.020),t);
      vec2 hub=vec2(1.382,-.010+.010*t);
      span+=uBuild*vec2(.0025,.003)*(1.-.52*t);
      vec2 ray=(position.yz-hub)/span;
      ray/=max(.0001,length(ray));
      float wt=smoothstep(.287,.323,a)*(1.-smoothstep(.535,.560,a));
      if(part==31.){
        wt=1.;
        span-=.002*(1.-smoothstep(.303,.323,a));
        span-=.005*smoothstep(.51,.54,a);
      }
      p.yz=mix(p.yz,hub+ray*span,wt);
      n=normalize(mix(n,vec3(.075*sign(p.x),ray),wt));
      v=ray;
    }
    p.yz+=v*r/max(length(v),.018);return;
  }
  if((part==24.||part==33.)&&y>.190){
    // The stitched sock bands are separate annuli. Keep them inside
    // the continuous calf so the short sock cannot leave stray rings.
    vec2 shin=vec2(sign(position.x)*.118,-.016);
    p.xz=mix(p.xz,shin,(part==33.?.52:.38)*smoothstep(.190,.216,y));
  }
  if(y>.075&&y<1.08&&part<26.){
    float d=y-endLeg(position);
    if(part==21.&&y>.73&&position.z<-.023){
      // Ease the turned hem into the thigh. The old volleyball shorts
      // have a pronounced rear ledge that would jut through light cuts.
      float rear=smoothstep(.023,.090,-position.z);
      float join=1.-smoothstep(.737,.824,y);
      // Round the transition from the lower back towards the hamstrings.
      // The competition shorts have an inner cuff. Long trousers need a
      // continuous outer tangent here instead of the turned-under return.
      float ease=smoothstep(.747,.823,y)*(1.-smoothstep(.824,.878,y));
      p.z+=rear*(.007+join*(.002+.002*smoothstep(.032,.084,a))-.006*ease);
      // Only flatten the small turned edge, keeping the graded volume
      // above it. The full rear arc must follow the leg on a stride.
      float lip=1.-smoothstep(.762,.813,y);
      float floorZ=-.088-.036*smoothstep(.742,.819,y);
      p.z=mix(p.z,max(p.z,floorZ),.63*rear*lip);
    }
    if(uTrouser.x<=.66&&y>.628&&y<.863&&(part==20.||part==21.)){
      float back=smoothstep(.012,.082,-position.z);
      float blend=smoothstep(.628,.775,y)*(1.-smoothstep(.775,.866,y));
      // Ease the fabric over the upper thigh and lose the edge normal
      // of the hidden cuff. Keep the inner seams on their own legs.
      vec2 spoke=vec2(position.x-sign(position.x)*.098,position.z+.004);
      vec2 outward=spoke/max(.015,length(spoke));
      float aim=blend*smoothstep(.028,.065,length(spoke));
      // Carry a single tension line from the thigh to the hip. This
      // spans the cuff hidden underneath leggings. Let loose trousers
      // bridge a little more than compression fabrics.
      float upper=smoothstep(.670,.782,y)*(1.-smoothstep(.784,.841,y));
      float ease=clamp((uTrouser.w-.003)*60.,0.,1.);
      if(part==20.){
        p.z-=(.010*aim+(.010+.003*ease)*upper)*back;
        p.x+=.006*aim*outward.x*smoothstep(.094,.14,a);
      }else{
        p.z+=.0035*upper*back;
        p.x-=.007*aim*sign(position.x)*smoothstep(.13,.169,a);
      }
      float incline=.16+.41*smoothstep(.67,.788,y);
      vec3 turn=normalize(vec3(outward.x,-incline*back,outward.y)+vec3(0.,.0001,0.));
      n=normalize(mix(n,turn,.92*aim));
    }
    vec2 axis=vec2(sign(position.x)*mix(.122,.09,smoothstep(.10,.83,y)),
      -.021+.023*smoothstep(.24,.53,y)-.020*smoothstep(.60,.90,y));
    vec2 v=p.xz-axis;float amp=mix(uTrouser.z,uTrouser.w,smoothstep(.38,.67,y));
    if(uCuff.z==2.)amp*=.15+.85*smoothstep(.012,.098,d);
    if(uCuff.z==4.)amp*=1.-.92*smoothstep(.0,.37,d);
    if(uCuff.z==5.&&position.x>0.)amp=.002;
    float edge=1.-smoothstep(.004,.021,abs(d));
    amp=(amp+edge*.002)*smoothstep(-.01,.016,d)*(1.-smoothstep(.75,.926,y));
    if(y>.64&&uTrouser.x>.66){
      float drape=clamp((uTrouser.w-.002)*105.,0.,1.);
      float bell=.003+(.003+.005*drape)*(1.-smoothstep(.0,.052,d));
      amp=(.6*uTrouser.w+bell)*smoothstep(-.009,.012,d)*(1.-smoothstep(.787,.878,y));
      if(part==21.)amp+=.002*(1.-smoothstep(.78,.85,y));
    }
    if(part==24.||part==33.)amp-=.002;
    vec2 radial=v/max(length(v),.025);
    if(radial.x*p.x<.0)radial.x*=smoothstep(.0,.066,a);
    p.xz+=amp*radial;
  }
}
#endif
`;

export const STREET_COLOR=/* glsl */`
#ifdef CIVIL
${FIT}
uniform vec3 uCotton[13];
uniform sampler2D uSwatch;
float neckEdge(vec3 p) {
  float n=uCuff.x, a=abs(p.x), y=p.y, b=uBlouse.x;
  if(n==7.)return y-b-.08*a-min(max(a-.147,.0)*1.7,.164);
  if(n==6.)return y-b-.82*p.x;
  if(p.z<-.01){
    if(n==1.||n==9.||n==3.||uWear.x==12.){
      // A separate back cut, independent of the opening at the chest.
      float width=n==9.?.062:.089;
      return min((width-a)*2.4,y-(n==3.?1.285:1.329)-.133*pow(a/width,2.4));
    }
    return min(1.502,y)-1.408-1.55*a;
  }
  float r=n==1.?.090:n==3.?.095:n==8.?.064:n==9.?.074:.072;
  float f=min(2.,a/r);
  if(n==2.||n==5.){
    float cut=y-b-(1.46-b)*f;
    if(n==2.&&uWear.x==12.)cut=y-b-.011-(1.442-b)*pow(f,1.44);
    return cut;
  }
  if(n==3.)return min(y-b-1.86*a*a,(r-a)*3.);
  if(n==4.)return y-b-.78*a-9.*a*a;
  if(n==8.)return min(y-b,(.063-a)*2.);
  return min(y-b-(1.47-b)*f*f*.9,(r-a)*2.);
}
float armHole(vec3 p){
  // Inner binding follows the top of the shoulder into the armhole.
  float r=abs(p.x), n=uCuff.x;
  if(n==6.&&p.x>0.||n==7.)return -1.;
  float w=n==9.?.077:n==3.?.118:n==8.?.085:.127;
  if(uWear.x==21.)w=.147;
  return r-mix(.176,w,smoothstep(1.228,1.415,p.y));
}
float foreSkin(vec3 p,float part){
  float y=p.y,r=abs(p.x);
  float cut=neckEdge(p);
  if(r>.153&&y>1.25&&slength(p.x)>0.)cut=max(cut,r-slength(p.x));
  if(slength(p.x)==0.&&y>1.23)cut=max(cut,armHole(p));
  if(r<.173&&y<1.21)cut=max(cut,min(tHem(p)-y,y-waist(p.x)));
  return cut;
}
float sockTop(vec3 p){
  float s=uTrim.y;
  if(s==8.)return p.x<0.?.16:.498;
  return s==0.?.116:s==1.?.17:s==2.?.222:s==3.?.268:s==4.?.356:s==5.?.426:s==6.?.638:s==7.?.327:.4;
}
vec3 clothBase(float part,vec3 p){
  if(kneeGear(part,p))return mix(uCotton[3],vec3(.13,.11,.19),.58);
  if(part==26.||part==32.||part==33.&&p.y<.17)return uCotton[6];
  if(p.y<.914){
    if(p.y>=endLeg(p))return uCotton[3];
    return p.y<sockTop(p)?uCotton[9]:uSkin;
  }
  if(p.y<tHem(p)&&p.y<waist(p.x))return uCotton[3];
  return foreSkin(p,part)>0.?uSkin:uCotton[0];
}
#ifdef CLOTH_PAINT
vec3 inkPrint(vec3 field,vec3 ink,vec3 rim,float id,vec2 uv,float px){
  if(id<.5)return field;
  vec2 st=clamp(uv,.012,.988);
  vec2 xy=(vec2(mod(id,8.),floor(id/8.))+st)/vec2(8.,6.);
  vec2 marks=texture2D(uSwatch,xy).rg;
  return mix(field,ink,marks.r)+marks.g*(rim-field);
}
vec3 cottonShade(vec3 pigment,float nl,float edge,float px) {
  float fade=smoothstep(-.26-min(.25,px*10.),-.03+min(.20,px*10.),nl);
  vec3 sh=pigment*vec3(.68,.66,.76)+vec3(.012,.009,.018);
  return mix(sh,pigment,fade)*(.962+.038*smoothstep(.18,.76,nl))*(1.-.066*smoothstep(.65,1.,edge));
}
vec3 skinShade(float nl){
  return mix(uSkin*vec3(.72,.52,.50)+vec3(.027,.014,.033),uSkin,smoothstep(-.22,-.054,nl));
}
vec3 streetTop(float part,vec3 p,float nl,float edge,float px){
  float id=uWear.x, n=uCuff.x, r=abs(p.x), s=slength(p.x), y=p.y;
  float hem=y-tHem(p),neck=neckEdge(p);
  float arm=r-s;
  float hole=s==0.?armHole(p):arm;
  float cuff=max(neck,hole);
  float skin=on(-cuff,px);
  vec3 a=uCotton[0],b=uCotton[1],k=uCotton[2],c=a;
  float inside=step(.015,p.z), seam=ln(cuff,.008,px);
  vec3 dermis=skinShade(nl);
  if(r>.148&&y>1.268){
    bool band=uCuff.w>0.&&!((uCuff.w==2.||uCuff.w==5.)&&p.x<.0||(uCuff.w==3.||uCuff.w==6.)&&p.x>.0);
    float trim=uCuff.w;
    if(band&&r>(trim>=4.&&trim<=6.||trim==9.?.34:trim==8.?.488:.472)&&r<(trim==8.?.571:.537)){
      c=uCotton[11];
      if(trim==7.)c=mix(c,b,step(.5,fract(r*55.)));
      if(trim==9.)c=mix(c,a,smoothstep(.33,.537,r));
      c=mix(c,k,.87*ln(r-.525,.003,px));
      return cottonShade(c,nl,edge,px);
    }
  }
  if(skin>=1.){
    float glow=(1.-smoothstep(.044,.112,r))*inside*smoothstep(1.19,1.30,y)*(1.-smoothstep(1.382,1.468,y));
    float armLift=smoothstep(1.28,1.365,y)*smoothstep(.110,.153,r)*(1.-smoothstep(.188,.248,r));
    float shoulder=smoothstep(.005,.045,-p.z)*smoothstep(1.29,1.355,y)*(1.-smoothstep(.064,.128,r));
    float light=max(.79*shoulder,max(.72*glow,.85*armLift));
    vec3 tone=mix(dermis,uSkin,light)*(.92+.08*smoothstep(0.,.016,cuff));
    if(inside>.0&&r<.102&&y<1.424&&uBlouse.x<1.32){
      // Split the light on the upper chest with a taper that follows
      // the moving support. A soft warm return, never a drawn centre line.
      float t=y-uRest;
      float side=r-.012*(1.-smoothstep(-.06,.025,t))-.19*max(.0,t);
      float v=smoothstep(-.069,-.024,t)*(1.-smoothstep(.01,.091,t));
      float fade=v*smoothstep(.028,.078,p.z)*smoothstep(.0,.087,uFit.x);
      float arc=(1.-smoothstep(.0,.027,abs(side)))*fade;
      float rim=(1.-smoothstep(.0,.038,abs(r-.055)))*fade;
      tone*=1.-vec3(.096,.23,.23)*arc;
      tone+=vec3(.042,.031,.022)*rim;
    }
    return tone;
  }
  // The motif is fitted between the binding and the bottom of each cut.
  float ty=mix(1.336,1.311,step(.5,n));
  float top=min(ty,uBlouse.x+.012);
  float h=max(.125,top-uBlouse.y);
  float dh=(top-y)/h;
  float f=step(8.,uWear.z)*step(uWear.z,15.);
  vec2 uv=vec2(.5+(inside>.5?p.x:-p.x)/.303,dh);
  if(f>.5)uv.y=fract((1.401-y)*2.8);
  vec3 mark=inkPrint(a,b,k,uWear.z,uv,px);
  if(f>.5||dh>0.&&dh<1.)c=mark;
  if(y>1.243){
    if(id==1.||id==23.||id==6.||id==29.){
      float rag=r-(.062+(1.47-y)*.49);
      c=mix(c,id==6.?k:b,on(-rag,px));
      c=mix(c,id==6.?b:k,ln(rag,.003,px));
    }else if(r>.153)c=f>.5?mark:a;
    if(s>.0&&r>.213){
      c=mix(c,b,ln(arm+.009,.008,px));
      if(id==2.||id==22.||id==10.||id==26.)c=mix(c,k,ln(arm+.026,.003,px));
    }
  }
  if(id==20.||id==23.||id==29.||id==5.||id==7.||id==25.){
    float stop=(id==20.||id==23.||id==29.)?.8:uBlouse.x-.095;
    float pl=inside*step(stop,y);
    c=mix(c,b,on(r-.012,px)*pl);
    if(id==20.||id==5.)c=mix(c,k,on(r-.002,px)*pl);
    else c=mix(c,a,on(length(vec2(r,mod(uBlouse.x-y,.044)-.021))-.005,px)*pl);
  }
  if(id==4.||id==26.){
    float cord=abs(r-.05-.006*sin(y*43.));
    c=mix(c,b,on(cord-.003,px)*inside*step(1.249,y));
    c=mix(c,k,on(length(vec2(cord,y-1.253))-.006,px)*inside);
  }
  if(id==22.||id==6.||id==7.){
    float flap=min(.133-r,y-(uBlouse.x+.028+.71*r));
    c=mix(c,b,.97*on(-flap,px));
    c=mix(c,k,ln(flap,.003,px));
  }
  if(id==13.)c=mix(c,b,ln(y-uBlouse.x-p.x*.81,.007,px)*inside*step(p.x,.0));
  if(id==18.||id==8.||id==30.){
    // Taper the underarm insert into the piping; a square end read as
    // a second hard shadow right across the stretched front.
    float dart=smoothstep(.108,.158,r)*(1.-smoothstep(1.136,1.334,y-.18*(r-.136)));
    c=mix(c,b,.58*dart);
  }
  if(id==27.)c=mix(c,k,.72*on(hem-.063,px));
  // Rib, return, seam and contact shadow, all on the same moving panel.
  float border=n>=5.&&n!=8.?.005:.009;
  c=mix(c,b,ln(cuff,border,px)*.95);
  if(n==2.||n==8.||id==21.)c=mix(c,k,ln(cuff+.015,.0025,px)*(1.-smoothstep(.08,.115,r)));
  c=mix(c,b,.62*ln(hem-.007,.008,px));
  c=mix(c,k,ln(hem-.018,.0017,px)*.84);
  c*=1.-.19*ln(hem-.002,.0015,px)-.10*ln(cuff+border+.002,.001,px);
  float flank=smoothstep(.069,.143,r)*(1.-smoothstep(1.155,1.296,y));
  float fold=ln(hem-.044-(.13-r)*.27,.003,px)*flank;
  c*=1.-.10*fold-.06*flank;
  vec3 cloth=cottonShade(c,nl,edge,px);
  if(part>=28.&&part<=30.&&uRest>0.&&p.z>-.014){
    float lift=1.-mix(uCloth.y,uCloth.x,smoothstep(-.135,.135,p.x));
    float pull=clamp(4.2*lift,-1.,1.);
    float front=smoothstep(-.014,.077,p.z)*(1.-smoothstep(.143,.17,r))
        *smoothstep(1.034,1.133,y)*(1.-smoothstep(1.357,1.43,y));
    vec3 base=mix(cloth,c,.97*front);
    float loose=smoothstep(.003,.026,uBlouse.w);
    cloth=drape(base,p,px,pull,loose,nl,smoothstep(.005,.035,hem));
  }
  return mix(cloth,dermis*.94,skin);
}

float axialPleat(float rise,float h,float x){
  float f=clamp((uTrouser.w-.002)*93.,.0,1.);
  float seam=1.-smoothstep(.0,.012,abs(.167-x-.43*h));
  return f*seam*smoothstep(.01,.055,h)*(1.-smoothstep(.085,.153,h));
}
vec3 midColour(vec3 p,float nl,float edge,float px){
  float rise=waist(p.x)-p.y,hem=tHem(p)-p.y;
  float front=smoothstep(.007,.062,p.z),back=1.-smoothstep(-.08,-.012,p.z);
  float x=abs(p.x);
  if(rise>.0){
    vec3 a=uCotton[3],b=uCotton[4],k=uCotton[5];
    float elastic=step(.013,uTrouser.w)+step(12.5,uWear.y)*step(uWear.y,14.5);
    float deep=uTrouser.y>.99?.050:.033;
    float band=on(rise-deep,px);
    vec3 c=mix(a,b,.16*band);
    float ribs=ln(mod(rise,.011)-.003,.0008,px);
    float gather=sin(p.x*415.+p.z*252.+1.85*cos(p.x*121.));
    c*=1.-.067*ribs*band-.061*max(.0,gather)*min(1.,elastic)*smoothstep(deep-.009,deep+.004,rise);
    c=mix(c,k,ln(rise-deep,.0012,px)*.29);
    c*=1.-.16*ln(rise-.001,.001,px)-.09*ln(rise-deep-.003,.0015,px);
    return cottonShade(c,nl,edge,px)*(.85+.15*smoothstep(.0,.020,hem));
  }
  vec3 skin=mix(skinShade(nl),uSkin,.59+.28*back+.14*front);
  float shade=.115*(1.-smoothstep(.0,.024,hem))+.067*(1.-smoothstep(.0,.012,-rise));
  float flank=smoothstep(.075,.139,x);
  float hollow=1.-smoothstep(.0,.025,abs(x-.013*(1.-smoothstep(.94,1.095,p.y))));
  float dimple=length((p.xy-vec2(.0,1.028))*vec2(1.,.68));
  shade+=.069*flank+.039*hollow*back+.27*front*on(dimple-.003,px);
  return skin*(1.-vec3(.56,1.12,1.03)*shade);
}
vec3 streetLeg(float part,vec3 p,float nl,float edge,float px){
  float id=uWear.y,y=p.y,x=abs(p.x),h=y-endLeg(p),rise=waist(p.x)-y;
  float side=smoothstep(.119,.162,x);
  vec3 a=uCotton[3],b=uCotton[4],k=uCotton[5],c=a;
  if(kneeGear(part,p)){
    c=mix(uCotton[3],vec3(.13,.11,.19),.74);
    c=mix(c,b,.78*ln(abs(y-.481)-.064,.005,px));
    return cottonShade(c,nl,edge,px);
  }
  if(rise<.0&&y<tHem(p))return skinShade(nl)*.91;
  if(h>=.0){
    float depth=max(.119,uTrouser.y-uTrouser.x-.04);
    vec2 uv=vec2(.5+(x-.102)/.156,(rise-.035)/depth);
    if(depth>.256)uv.y=fract((rise-.032)/min(depth,.315));
    c=inkPrint(a,b,k,uWear.w,uv,px);
    if(x<.035&&rise<.152)c=mix(a,c,smoothstep(.0,.035,x));
    float strip=abs(p.z+.012+.008*sin(22.*y))-.019;
    float racer=smoothstep(.094,.14,x);
    if(id==13.||id==15.||id==8.||id==24.||id==20.||id==31.){
      c=mix(c,b,.79*racer*on(strip,px));
    }
    if(id==13.||id==14.||id==10.||id==8.||id==15.){
      c=mix(c,k,.94*racer*ln(strip,.0023,px));
    }
    if(uTrouser.x>.66){
      float fold=axialPleat(rise,h,x);
      float vent=(1.-smoothstep(.0,.083,h))*smoothstep(.090,.145,x);
      c=mix(c,b,.19*vent);
      c*=1.-.12*fold-.14*vent*ln(strip-.007,.002,px);
    }
    if(id==15.)c=mix(c,k,step(.13,x)*on(length(vec2(x-.143,mod(y,.077)-.043))-.006,px));
    if(id==7.||id==6.||id==11.){
      float bag=max(abs(y-.689)-.060,.116-x);
      c=mix(c,a,on(bag,px)*.86);
      c=mix(c,b,ln(bag,.003,px)+.5*ln(y-.722,.009,px)*step(.116,x));
    }
    if(id==1.||id==0.||id==16.||id==25.||id==5.||id==3.){
      float pocket=rise-.040-1.17*(.145-x);
      c=mix(c,b,.66*ln(pocket,.0025,px)*step(.054,x));
      c=mix(c,k,ln(x-.018,.0017,px)*step(rise,.125));
    }
    if(id==29.||id==8.||id==11.)c=mix(c,b,ln(x-.012-.2*(rise-.018),.003,px)*step(rise,.114)*step(.02,p.z));
    if(id==16.||id==17.||id==12.)c=mix(c,b,.48*on(h-.046,px));
    if(id==9.||id==22.)c=mix(c,b,.64*on(h-.076,px));
    if(y>.638&&p.z<-.025){
      // Warm occlusion under the moving hem, broad plane of light over
      // the cloth. Paint follows the panel even in a low receiving stance.
      float v=smoothstep(.025,.091,-p.z)*smoothstep(.638,.738,y);
      float fall=1.-smoothstep(.771,.898,y-.40*(x-.081)*(x-.081));
      float top=smoothstep(.790,.864,y)*(1.-smoothstep(.868,.932,y));
      float lobe=1.-smoothstep(.025,.090,abs(x-.078));
      float facing=1.-smoothstep(.106,.168,x);
      float crease=(1.-smoothstep(.0,.035,x))*(1.-smoothstep(.792,.893,y));
      // Keep the shadow boundary continuous across triangulated quads,
      // but leave the outer rim and side panels responsive to the sun.
      float contour=y-.801-3.2*(x-.077)*(x-.077);
      float lit=-.135+.38*clamp(contour/.060,-1.,1.)-.068*(1.-facing)+.058*nl;
      float panel=smoothstep(.029,.072,-p.z)*smoothstep(.662,.748,y);
      nl=mix(nl,lit,panel*(.30+.64*facing));
      c*=1.-v*(.185*fall+.123*crease+.057*(1.-facing));
      c+=v*top*lobe*(c*.036+vec3(.017,.013,.019));
    }
    c=mix(c,id==14.||id==13.?b:k,ln(h-.007,.006,px)*.93);
    c*=1.-.206*ln(h-.014,.0015,px);
    return cottonShade(c,nl,edge,px);
  }
  float st=sockTop(p)-y;
  if(st>=.0){
    c=uCotton[9];float f=uTrim.y;
    if(f==1.||f==2.||f==5.||f==8.)c=mix(c,uCotton[10],ln(st-.011,.004,px)+ln(st-.028,.003,px));
    if(f==4.||f==7.)c=mix(c,uCotton[10],ln(mod(st+(f==7.?x*.68:.0),.04)-.018,.007,px));
    if(f==9.)c=mix(c,uCotton[10],step(.0,sin(101.*x)*cos(95.*y)));
    if(f==3.)c*=.87+.13*smoothstep(.0,.016,mod(y,.022));
    return cottonShade(c,nl,edge,px)*(.87+.13*smoothstep(.0,.013,-h));
  }
  return skinShade(nl)*(.83+.17*smoothstep(.0,.021,-h));
}
vec3 streetShoe(float part,vec3 p,float nl,float edge,float px){
  float id=uTrim.x,y=p.y,z=p.z;
  vec3 a=uCotton[6],b=uCotton[7],k=uCotton[8],c=part==26.?mix(a,vec3(.97),.7):part==33.?b:a;
  if(part==26.){
    c=mix(c,id==10.?k:b,ln(y-.012,.003,px));if(id==5.)c=vec3(.92,.89,.86);
  }else{
    float d=z-y*.64;
    if(id==1.||id==8.)c=mix(c,b,on(abs(abs(d-.026)-.016)-.006,px));
    if(id==2.||id==3.||id==11.)c=mix(c,k,smoothstep(.092,.1,y+z*.24));
    if(id==4.)c=mix(c,b,ln(mod(d,.036)-.018,.004,px));
    if(id==6.)c=mix(c,k,ln(y-.041-.013*cos(z*48.),.006,px));
    if(id==7.)c=mix(c,k,on(length(vec2(abs(z-.058),y-.057))-.017,px));
    if(id==9.)c=mix(c,b,step(.0,cos(145.*z)*cos(154.*y)));
    if(id==10.)c=mix(c,k,ln(z*.13+y-.059,.006,px));
  }
  return cottonShade(c,nl,edge,px);
}
vec3 streetPaint(float part,vec3 p,float nl,float edge,float px){
  if(part==26.||part==32.||part==33.&&p.y<.17)return streetShoe(part,p,nl,edge,px);
  // Match the dropped yoke to the lower shell. At the overlap either
  // surface may face the camera after a hip turn. Both carry the same
  // shirt colour down to the actual hem, including the side-tied cut.
  if(part>=28.&&part<=30.)p.y-=hemDrop(p.y);
  if(p.y>=tHem(p)&&(part==21.||part>=28.&&part<=30.))
    return streetTop(part,p,nl,edge,px);
  if(p.y<tHem(p)&&p.y>.882){
    vec3 waistTone=midColour(p,nl,edge,px);
    if(p.y>=.911)return waistTone;
    return mix(streetLeg(part,p,nl,edge,px),waistTone,smoothstep(.882,.911,p.y));
  }
  if(p.y<.914||part==21.)return streetLeg(part,p,nl,edge,px);
  return streetTop(part,p,nl,edge,px);
}
#endif
#endif
`;
