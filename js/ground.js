// The materials of the town: one ground with a single court atlas, one clean cel material for everything that stands on it, water, sky, and the signs.
// Whatever stands between the lens and the one we follow is thinned out in a fine screen, so nobody ever disappears behind a house.
import { SKY_PAINT,cloudbanks } from './skyline.js';
import { washes,stone } from './pavement.js';
import { courtAtlas } from './courtpaint.js';
import * as THREE from './vendor/three.module.min.js';
import { cullTown } from './districts.js';
import { shared } from './figure.js';
import { Builder, col, GL } from './props.js';

export const TW = { uHiddenProps:{value:new Int32Array(4)}, uStreetView:{value:0}, uGold:{value:0},uDusk:{value:0},uBearing:{value:new THREE.Vector3(.42,.8,.43).normalize()}, uHero: { value: new THREE.Vector3(0, 1, 0) }, uCut: { value: 0 }, uCutR: { value: new THREE.Vector2(2.2, 3.6) }, uSky0: { value: col('#5fb4ee') }, uSky1: { value: col('#e4f5fb') }, uFog: { value: new THREE.Vector2(28, 192) }, uOrg: { value: new THREE.Vector2() },
  uSun: { value: null }, uTop: { value: null }, uSunM: { value: new THREE.Matrix4() }, uTopM: { value: new THREE.Matrix4() }, uHasSun: { value: 0 }, uLeafT: { value: null } };
const undoOrigin=new THREE.Matrix4(), hallKey=new THREE.Vector3();
// Scope lighting to a single render. Photos, previews and indoor matches
// share the same figures and must not inherit outdoor colour or depth maps.
export function paintTown(r,scene,cam,studio=false){
  if(studio || !TW.uHasSun.value)return r.render(scene,cam);
  const {uDayTint,uTownProject,uTreeShade,uLight}=shared;
  const offset=TW.uOrg.value,previous=uTreeShade.value;
  uTownProject.value.copy(TW.uSunM.value).multiply(undoOrigin.makeTranslation(-offset.x,0,-offset.y));
  uTreeShade.value=TW.uSun.value;
  uDayTint.value=TW.uGold.value;
  hallKey.copy(uLight.value);
  uLight.value.copy(TW.uBearing.value);
  try {return r.render(scene,cam);}
  finally {
    uLight.value.copy(hallKey);
    uDayTint.value=-1;
    uTreeShade.value=previous;
  }
}

const uni = o => ({ ...shared, ...TW, ...o });
// how much of a point is left when it hides her: distance from the line between the lens and her
const CUT = `uniform vec3 uHero; uniform float uCut; uniform vec2 uCutR;
float bay(vec2 p){ vec2 q=mod(floor(p),4.); float i=q.x+q.y*4.; vec4 a=vec4(0.,8.,2.,10.), b=vec4(12.,4.,14.,6.), c=vec4(3.,11.,1.,9.), d=vec4(15.,7.,13.,5.); vec4 r=q.y<.5?a:q.y<1.5?b:q.y<2.5?c:d; return ((q.x<.5?r.x:q.x<1.5?r.y:q.x<2.5?r.z:r.w)+.5)/16.; }
void thin(vec3 w){ if(uCut<.01) return; vec3 d=uHero-cameraPosition; float L=max(.001,length(d)); d/=L; float t=dot(w-cameraPosition,d); if(t>L-1.1) return; float r=length(w-cameraPosition-d*t); float k=(1.-smoothstep(uCutR.x,uCutR.y,r))*(1.-smoothstep(L-2.2,L-1.1,t))*uCut; k=max(k,(1.-smoothstep(w.y>1.85?2.4:1.2,w.y>1.85?4.4:2.3,length(w-cameraPosition)))*step(.3,w.y)*1.1); if(k>bay(gl_FragCoord.xy)) discard; }`;
const FOG = `uniform vec3 uSky0,uSky1; uniform vec2 uFog;uniform float uGold,uDusk;
vec3 haze(vec3 c,vec3 w){
  vec3 ray=w-cameraPosition;float d=length(ray);
  float rim=clamp(dot(normalize(ray),vec3(.61,.31,.72)),0.,1.);
  float weight=.13*smoothstep(9.,68.,d)+.46*smoothstep(uFog.x,uFog.y,d)+.33*smoothstep(153.,239.,d);
  vec3 horizon=mix(uSky1,uSky0,.31+.12*clamp(ray.y*.03,0.,1.)-.11*rim);
  c=mix(c,c*vec3(1.02,.915,.795)+vec3(.026,.005,.038),uGold*.56);
  return mix(c,horizon,clamp(weight*(1.+.15*rim),0.,.96));
}`;
// the sun and the open sky, for everything in the town: a map of what the sun sees, and one of what the sky sees. hv: noise in the plane
const SUNL = `uniform vec3 uBearing;precision highp sampler2DShadow; uniform sampler2DShadow uSun,uTop; uniform mat4 uSunM,uTopM; uniform float uHasSun;
float hv(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float nv(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hv(i),hv(i+vec2(1,0)),f.x),mix(hv(i+vec2(0,1)),hv(i+vec2(1,1)),f.x),f.y); }
float sunny(vec3 p,vec3 n){ if(uHasSun<.5) return 1.; vec4 q=uSunM*vec4(p+n*mix(.13,.05,abs(n.y)),1.); vec3 u=q.xyz*.5+.5; float e=max(abs(q.x),abs(q.y)); if(e>.995) return 1.; float t=1./2048., s=0.; u.z-=.0006; for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*t*.85; s+=texture(uSun,vec3(u.xy+o,u.z)); } return mix(smoothstep(.18,.82,s*.25),1.,smoothstep(.90,.99,e)); }
float open_(vec3 p,vec3 n){ if(uHasSun<.5) return 1.; vec4 q=uTopM*vec4(p+n*mix(1.18,.10,abs(n.y))+vec3(0.,(1.-abs(n.y))*.25,0.),1.); vec3 u=q.xyz*.5+.5; float e=max(abs(q.x),abs(q.y)); if(e>.99) return 1.; float a=hv(floor(gl_FragCoord.xy*.5))*.5, s=0., k=1./64., m=1./60.; for(int i=0;i<8;i++){ float w=a+float(i)*.7854, r=(i&1)==0?.38:1.05; vec2 o=vec2(cos(w),sin(w))*r*k; s+=texture(uTop,vec3(u.xy*1.+o*.5,u.z-(.10+r*.55)*m)); } return mix(s/8.,1.,smoothstep(.9,.99,e)); }
vec3 lit3(vec3 a,float sun,float ao){ vec3 sh=a*mix(vec3(.53,.617,.78),vec3(.55,.51,.72),uGold)+vec3(.024,.028,.066);
  vec3 li=a*mix(vec3(1.048,1.016,.95),vec3(1.11,.94,.82),uGold)+vec3(.027,.018,.007); vec3 c=mix(sh,li,sun); return c*mix(vec3(.56,.60,.74),vec3(1.),ao); }`;
// what a pane of glass shows: the sky and the houses across the street on it, a room behind it
const PANE = `vec3 pane(vec3 p,vec3 w,vec3 n,vec4 k,vec2 uv){ vec3 D=normalize(w-cameraPosition); vec3 r=reflect(D,n); float fr=pow(1.-clamp(dot(-D,n),0.,1.),3.); vec3 T=normalize(vec3(n.z,0.,-n.x)+1e-5); float dep=k.w>.5?2.6:1.7, go=dep/max(.12,dot(D,-n)); vec3 q=p+D*go; float u=dot(q,T), y=q.y; bool shop=k.w>.5; vec3 in_;
  if(k.w>1.5){ in_=mix(vec3(.50,.37,.25),vec3(.98,.80,.55),smoothstep(-.4,2.6,y)); float c1=smoothstep(.46,.44,abs(fract(u/2.4)-.5)); in_=mix(vec3(.62,.48,.36),in_,c1); if(y>2.5) in_=mix(in_,vec3(1.,.95,.80),step(.45,fract(u*.7))*.8); if(y<.05) in_=mix(vec3(.50,.40,.32),vec3(.72,.60,.46),step(.5,fract(u*.6))); float ds=step(y,1.05)*step(abs(fract(u/5.2)-.5),.17); in_=mix(in_,vec3(.36,.27,.22),ds); }
  else if(shop){ float wall=nv(vec2(u*.4,3.)); in_=mix(vec3(.44,.31,.20),vec3(.66,.50,.33),wall); float s=fract(y/.52), row=floor(y/.52); float it=floor(u/.19); float hgt=.45+.4*hv(vec2(it,row)); vec3 g=.70+.24*cos(6.28*(hv(vec2(it,row+7.)+floor(p.xz*.12))*.45+vec3(0.,.12,.30))); if(row>=0.&&y<2.0&&hv(vec2(floor(u/1.5),4.))>.3){ in_=mix(in_,g*vec3(.80,.66,.50),step(s,hgt)*step(.14,fract(u/.19))*.72); in_=mix(in_,vec3(.30,.19,.11),step(.93,s)); } if(y>2.35) in_=mix(in_,vec3(1.,.88,.62),.75*step(.5,fract(u*.45))); if(y<0.) in_=vec3(.42,.30,.20); }
  else { in_=mix(vec3(.13,.19,.29),vec3(.22,.29,.38),clamp(y*.12,0.,1.)); float cu=nv(vec2(floor(p.x*.21+p.z*.17),floor(p.y*.3))); in_=mix(in_,vec3(.62,.52,.40),step(.72,cu)*.55); }
  // During the last block of play the sun drops behind the skyline.
  // Work in window coordinates so an occupied room stays lit while walking.
  if(uDusk>.5){
    float home=step(.44,hv(floor((p.xz+n.xz*.43)*.25)+floor(p.y*.34)));
    float glow=shop ? .70 : .51*home;
    in_=mix(in_,in_*vec3(1.08,.85,.73)+vec3(.66,.42,.13),glow);
  }
  vec3 sk=mix(uSky1,uSky0,smoothstep(0.,.75,r.y)); float cl=nv(r.xz/max(.12,r.y)*.9+2.)*.6+nv(r.xz/max(.12,r.y)*2.3)*.4; sk=mix(sk,vec3(1.),smoothstep(.52,.62,cl)*step(.02,r.y)*.8); vec2 b=vec2(atan(r.x,r.z)*9.+p.x*.05,0.); float ho=.05+.13*hv(vec2(floor(b.x),1.)); if(r.y<ho) sk=mix(vec3(.50,.58,.66),vec3(.70,.70,.70),hv(vec2(floor(b.x),2.)))*(r.y<0.?.72:1.);
  vec3 c=mix(in_,sk,clamp((shop?.24:.42)+fr*.7,0.,.92)); float g=uv.x*k.y*.8-uv.y*k.z*.55; float st=smoothstep(.0,.02,fract(g*.55+hv(k.yz)))*smoothstep(.34,.32,fract(g*.55+hv(k.yz))); c=mix(c,vec3(.93,.98,1.),st*(shop?.10:.20)); float e=min(min(uv.x,1.-uv.x)*k.y,min(uv.y,1.-uv.y)*k.z); return c*mix(.62,1.,smoothstep(0.,.11,e)); }`;
const END = `c=focus(c,uDim); c=mix(c,vec3(1.),uInk);`;

export const SKIN = { flat: 0, wall: 1, siding: 2, tile: 3, glass: 5, wood: 6, metal: 7, stone: 8, shop: 9, roof: 10, lamp: 11, apartment: 12 };
export function townMat(o = {}) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: uni({ uMap: { value: o.map || null }, uSway: { value: o.sway || 0 } }), side: o.side ?? THREE.FrontSide, defines: { ...(o.map ? { MAP: 1 } : {}), ...(o.leaf ? { LEAF: 1 } : {}) }, vertexColors: true,
    vertexShader: `uniform highp ivec4 uHiddenProps; uniform float uStreetView; in vec4 k; out vec3 vN,vW,vC,vP; out vec2 vU; flat out vec4 vK; uniform float uSway,uTime; uniform vec2 uOrg; void main(){ vec4 local=vec4(position,1.);vec3 N=normal;vC=color;
    // All vertices of the mesh and its printed faces use the same flag.
    // Keep this object test out of the pixel shader on mobile.
    if(uStreetView>.5 && k.w<0.){
      int id=int(-k.w)-1;
      if((uHiddenProps[id>>5] & (1 << (id&31)))!=0){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
    }
    #ifdef USE_INSTANCING
      local=instanceMatrix*local;N=mat3(instanceMatrix)*N;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vC*=instanceColor;
    #endif
    vN=normalize(mat3(modelMatrix)*N); vec4 w=modelMatrix*local; vP=w.xyz-vec3(uOrg.x,0.,uOrg.y); if(uSway>0.) w.xz+=uSway*smoothstep(.6,5.,w.y)*vec2(sin(uTime*1.3+w.x*.7+w.z*.4),cos(uTime*1.1+w.z*.6))*.05; vW=w.xyz; vU=uv; vK=k; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `precision highp float; in vec3 vN,vW,vC,vP; in vec2 vU; flat in vec4 vK; out vec4 outC; uniform sampler2D uMap,uLeafT; uniform vec3 uLight; uniform float uInk,uDim; ${GL} ${CUT} ${FOG} ${SUNL} ${PANE}
      uniform float uStreetView;
      void main(){ if(vK.w>=0. || uStreetView<.5) thin(vW); vec3 a=vC, p=vP; vec3 n=normalize(vN); float dist=length(cameraPosition-vW), nr=1.-smoothstep(9.,30.,dist); float kd=floor(vK.x+.5); vec3 c;
      #ifdef MAP
      vec4 t=texture(uMap,vU); if(t.a<.5) discard; a=t.rgb;
      #endif
      #ifdef LEAF
      if(kd>.5){ vec4 t=texture(uLeafT,vU); if(t.a<mix(.5,.34,smoothstep(8.,40.,dist))) discard; a*=mix(.80,1.16,t.r); }
      float nl=dot(n,uBearing); float s=sunny(p,n*2.2), br=(nv(p.xz*7.+p.y*5.)-.5)*.34; float kk=nl*.9+br; float f=.05; float ao=open_(p,vec3(0.,1.2,0.));
      float day=smoothstep(-.10-f,-.10+f,kk)*mix(.28,1.,s); c=mix(a*vec3(.38,.58,.62)+vec3(.0,.012,.03),a*vec3(1.05,1.03,.94),day); c=mix(c,a*1.22+vec3(.10,.10,.02),smoothstep(.56-f,.56+f,kk)*s*.75); c+=a*vec3(.20,.24,.02)*pow(max(dot(normalize(vW-cameraPosition),uLight),0.),3.)*(1.-day); c*=mix(.80,1.,ao);
      #else
      float nl=dot(n,uBearing), side=1.-abs(n.y); vec3 T=normalize(vec3(n.z,0.,-n.x)+1e-5); float u=dot(p,T), h_=p.y; float rough=0.;
      #ifdef MAP
      // Shop displays get cool, angle-dependent skylight over warm interiors.
      if(kd==13.){
        vec3 D=normalize(cameraPosition-vW), r=reflect(-D,n);
        float fres=1.-max(0.,dot(n,D));
        float stripe=fract(u*.32-h_*.21+dot(r,T)*.18);
        float spec=smoothstep(.825,.84,stripe)-smoothstep(.965,.98,stripe);
        vec3 sky=mix(vec3(.31,.51,.71),vec3(.85,.95,1.),smoothstep(-.32,.44,r.y));
        c=mix(a*vec3(.97,.93,.94),a*vec3(1.17,.92,.66),uDusk);
        c=mix(c,sky,(.09+fres*fres*.52+.11*spec)*(1.-.68*uDusk));
      }else
      #endif
      if(kd==5.||kd==9.) { c=pane(p,vW,n,vec4(kd,vK.y,vK.z,kd==9.?1.+max(0.,vK.w):0.),vU); c=mix(c*vec3(.72,.78,.92),c,sunny(p,n)*.6+.4); }
      else {
        if(kd==1.&&side>.5){ float m=nv(vec2(u,h_)*.55)*.6+nv(vec2(u,h_)*2.1)*.4; a*=.955+.075*m; a*=1.+(hv(floor(vec2(u,h_)*34.))-.5)*.05*nr; float st=nv(vec2(u*3.1,h_*.12)); a*=1.-.10*smoothstep(.62,.85,st)*smoothstep(.0,2.,mod(h_,3.)); a=mix(a*vec3(.84,.83,.80),a,smoothstep(.05,.9,h_+m*.5)); }
        else if(kd==2.&&side>.5){ float q=h_/.17, r=fract(q); a*=.96+.06*hv(vec2(floor(q),floor(u/2.6+hv(vec2(floor(q),1.))*3.))); float f=fwidth(q); a*=mix(1.,mix(.74,1.04,smoothstep(.0,.16+f,r)),clamp(1.-f*1.2,0.,1.)); }
        else if(kd==3.&&side>.5){ vec2 t=vec2(u,h_)/vec2(.235,.075); t.x+=.5*mod(floor(t.y),2.); vec2 id=floor(t), d=abs(fract(t)-.5)*vec2(.235,.075); float e=min(.1175-d.x,.0375-d.y), f=fwidth(h_)+1e-5; vec3 b=a*(.86+.22*hv(id)); b=mix(b,b*1.06,step(.8,hv(id+5.))); a=mix(b,a*.72+vec3(.10),(1.-smoothstep(.003,.006+f,e))*clamp(1.-f*22.,0.,1.)); }
        else if(kd==6.){ vec2 t=abs(n.y)>.5?p.xz:vec2(u,h_); if(vK.z>vK.y) t=t.yx; float g=nv(t*vec2(1.6,22.))*.6+nv(t*vec2(5.,60.))*.4; a*=.90+.17*g; }
        else if(kd==7.){ a*=.97+.06*nv(vec2(u,h_)*3.); float sp=pow(max(dot(n,normalize(uBearing+normalize(cameraPosition-vW))),0.),36.); rough=sp*.5; }
        else if(kd==8.){ vec2 t=abs(n.y)>.5?p.xz:vec2(u,h_); a*=.93+.09*nv(t*.9)+.05*nv(t*4.); a*=1.+(hv(floor(t*40.))-.5)*.06*nr; }
        else if(kd==10.){ float sp=pow(max(dot(n,normalize(uBearing+normalize(cameraPosition-vW))),0.),20.); rough=sp*.22; a*=.95+.08*nv(p.xz*1.7); }
        else { a*=.975+.05*nv((abs(n.y)>.5?p.xz:vec2(u,h_))*1.3); float sp=pow(max(dot(n,normalize(uBearing+normalize(cameraPosition-vW))),0.),30.); rough=sp*.12; }
        float s=smoothstep(.0,.16,nl)*sunny(p,n), ao=open_(p,n); ao*=mix(1.,mix(.70,1.,smoothstep(0.,.42,h_)),side*step(h_,.6)); c=lit3(a,s,ao); c+=a*vec3(.10,.12,.17)*max(n.y,0.)*(1.-s); c+=a*vec3(.10,.07,.03)*max(-n.y,0.); c+=rough*s;
        if(uDusk>.5){
          if(kd==11.)c=mix(c,a*vec3(.83,.84,.68)+vec3(.64,.43,.18),.89);
          if(kd==12.){
            // Occupancy is fixed per bay and storey, independent of the view.
            vec2 cell=floor(vec2(u*.337+p.x*.021,p.y/3.25+p.z*.02));
            float glow=hv(cell);
            vec3 paneLight=mix(vec3(1.00,.65,.39),vec3(1.05,.93,.64),a.g);
            c=mix(c,paneLight,.83*step(.55,glow));
          }
        }
        // a painted edge: a fine line of light where two faces meet, and a darker line at its foot
        if(min(vK.y,vK.z)>.16){ vec2 q=min(vU,1.-vU)*vK.yz; float e=min(q.x,q.y), f=fwidth(e)+1e-5, w=min(.022,min(vK.y,vK.z)*.06); float in_=clamp(1.-f*26.,0.,1.); c=mix(c,c*1.20+vec3(.035),(1.-smoothstep(w,w+f,e))*in_*.75); c=mix(c,c*vec3(.66,.66,.76),(1.-smoothstep(.0045,.0045+f,e))*in_*.55); }
      }
      #endif
      c=haze(c,vW); ${END} outC=vec4(c,1.); }` });
}
// ---------- the two maps the light comes from: drawn again only when she has walked on some way ----------
const depthM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' });
const leafM = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uLeafT: TW.uLeafT }, vertexShader: 'in vec4 k; out vec2 vU; flat out float vK; void main(){ vU=uv; vK=k.x; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'precision highp float; uniform sampler2D uLeafT; in vec2 vU; flat in float vK; out vec4 o; void main(){ if(vK>.5&&texture(uLeafT,vU).a<.5) discard; o=vec4(1.); }' });
export class Sunlight {
  constructor() { const T = (n) => { const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return new THREE.WebGLRenderTarget(n, n, { depthTexture: d, depthBuffer: true, generateMipmaps: false }); }; this.a = T(2048); this.b = T(1024); this.S = new THREE.OrthographicCamera(-32, 32, 32, -32, 1, 180); this.O = new THREE.OrthographicCamera(-32, 32, 32, -32, 0, 60); this.at = null; TW.uSun.value = this.a.depthTexture; TW.uTop.value = this.b.depthTexture; }
  // x, z in the town; list: what throws a shadow ({ m, leaf })
  look(r, town, x, z, yaw, force) {
    const cx=x+Math.sin(yaw)*15,cz=z+Math.cos(yaw)*15;
    const fresh=!this.at||force||(x>150)!==this.roof;
    const delta=fresh?Infinity:Math.hypot(cx-this.at[0],cz-this.at[1]);
    // During a walk, stagger the two depth passes on adjacent frames.
    // On first entry, lighting changes, fast travel or a street match,
    // refresh both before presenting any colour frame.
    if(!fresh&&!this.pending&&delta<7)return;
    const g=town.g,ox=g.position.x,oz=g.position.z;
    const both=fresh||delta>17;
    const top=!both&&this.pending;
    if(!top){
      this.at=[cx,cz];this.roof=x>150;
    }
    const d=new THREE.Vector3(this.at[0]+ox,0,this.at[1]+oz);
    const rt=r.getRenderTarget(),ac=r.autoClear,parent=g.parent,mw=g.matrixWorldAutoUpdate;
    const vis=this.vis??=[],keep=this.keep??[];
    g.updateMatrixWorld(true);
    for(let i=0;i<g.children.length;i++){
      const m=g.children[i],c=town.cast.get(m);
      vis[i]=m.visible;keep[i]=m.material;
      if(c)m.material=c===2?leafM:depthM;
      else m.visible=false;
    }
    try{
      g.parent=null;g.matrixWorldAutoUpdate=false;r.autoClear=true;
      for(let i=top?1:0;i<=(both||top?1:0);i++){
        const cam=i?this.O:this.S;
        cam.position.copy(d);
        if(i)cam.position.y=56;
        else cam.position.addScaledVector(TW.uBearing.value,70);
        cam.up.set(0,0,-1);cam.lookAt(d);cam.updateMatrixWorld(true);
        cam.updateProjectionMatrix();
        (i?TW.uTopM:TW.uSunM).value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
          .multiply(new THREE.Matrix4().makeTranslation(ox,0,oz));
        cullTown(town,cam,this.roof,true);
        r.setRenderTarget(i?this.b:this.a);
        r.render(g,cam);
      }
      this.pending=!both&&!top;
      TW.uHasSun.value=1;
    }finally{
      g.parent=parent;g.matrixWorldAutoUpdate=mw;
      r.setRenderTarget(rt);r.autoClear=ac;
      for(let i=0;i<g.children.length;i++){
        const m=g.children[i];m.visible=vis[i];
        if(keep[i])m.material=keep[i];
      }
      keep.length=0;
    }
  }
}
// one bunch of leaves, painted once and used for every tree
export function leafPaint() { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.clearRect(0, 0, n, n); for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * n * .37, x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, l = n * (.085 + r() * .05), v = Math.round(96 + i * 3.0 + r() * 20); g.save(); g.translate(x, y); g.rotate(a + (r() - .5) * 1.5); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .72, l, 0); g.quadraticCurveTo(0, l * .72, -l, 0); g.fill(); g.strokeStyle = `rgba(255,255,255,.22)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-l * .8, 0); g.lineTo(l * .8, 0); g.stroke(); g.restore(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; TW.uLeafT.value = t; }

// ---------- the ground: every patch is a polygon with a kind and a colour; later ones lie on earlier ones ----------
export const KIND = { plain: 0, asphalt: 1, tile: 2, grass: 3, sand: 4, dirt: 5, deck: 6, court: 7, zebra: 8, brick: 9, line: 10 };
export class Ground {
  constructor() { this.p = []; this.c = []; this.k = []; this.i = []; }
  poly(kind, color, pts, holes, uv) { const S = new THREE.Shape(pts.map(q => new THREE.Vector2(q[0], q[1]))); for (const h of holes || []) S.holes.push(new THREE.Path(h.map(q => new THREE.Vector2(q[0], q[1])))); const g = new THREE.ShapeGeometry(S), P = g.attributes.position, b = this.p.length / 3, k = col(color); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getY(i), q = uv ? uv(x, z) : [x, z]; this.p.push(x, 0, z); this.c.push(k.r, k.g, k.b); this.k.push(KIND[kind], q[0], q[1]); } const I = g.index; for (let i = 0; i < I.count; i += 3) this.i.push(b + I.getX(i), b + I.getX(i + 2), b + I.getX(i + 1)); g.dispose(); return this; }
  rect(kind, color, x0, z0, x1, z1, uv) { const b = this.p.length / 3, k = col(color); for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) { const q = uv ? uv(x, z) : [x, z]; this.p.push(x, 0, z); this.c.push(k.r, k.g, k.b); this.k.push(KIND[kind], q[0], q[1]); } this.i.push(b, b + 2, b + 1, b, b + 3, b + 2); return this; }
  round(kind, color, x0, z0, x1, z1, r, holes) { return this.poly(kind, color, rr(x0, z0, x1, z1, r), holes); }
  disc(kind, color, x, z, r, sx = 1, n = 40) { return this.poly(kind, color, ring(x, z, r, sx, n)); }
  court(c,index) {
    const start=this.k.length,x=c.x,z=c.z;
    this.rect('court',c.c,x-7.6,z-13.4,x+7.6,z+13.4,(a,b)=>[a-x,b-z]);
    for(let j=start;j<this.k.length;j+=3)this.k[j]+=index/16;
  }
  mesh() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(this.k, 3)); g.setIndex(this.i);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni({uCourts:{value:courtAtlas()},uWash:{value:washes()}}), depthWrite: false, vertexColors: true,
      vertexShader: 'attribute vec3 k; varying vec3 vW,vC,vK; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vC=color; vK=k; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `precision highp float; varying vec3 vW,vC,vK; uniform sampler2D uCourts,uWash; uniform float uInk,uDim; uniform vec2 uOrg; ${GL} ${FOG} ${SUNL}
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        ${stone}
        void main(){ vec2 p=vW.xz-uOrg, q=vK.yz; float k=floor(vK.x+.5), f=max(fwidth(p.x),fwidth(p.y)), nr=1.-smoothstep(.02,.10,f); vec3 c=vC;
          vec3 wash=texture2D(uWash,p/5.1).rgb-.5;
          float big=ns(p*.16)*.65+ns(p*.43)*.35;
          if(k<.5){ c*=.985+.03*big; }
          else if(k<1.5){ c=street(c*(.953+.08*big),p,nr,wash); }
          else if(k<2.5){ c=pave(c,p,f,nr,wash); }
          else if(k<3.5){ float a=ns(p*1.1)*.55+ns(p*3.1)*.45; float f2=max(fwidth(a),.02); c=mix(c*vec3(.86,.92,.90),c,smoothstep(.42-f2,.42+f2,a)); c=mix(c,c*vec3(1.10,1.07,.92),smoothstep(.62-f2,.62+f2,a)); vec2 u=p*vec2(6.,3.4); vec2 id=floor(u); vec2 w=fract(u)-vec2(.2+.6*h(id),.1); float bl=(1.-smoothstep(.0,.07+f*3.,abs(w.x-w.y*.25*(h(id+3.)-.5))))*step(0.,w.y)*(1.-smoothstep(.35,.55,w.y))*step(.62,h(id+9.)); c=mix(c,c*vec3(.78,.88,.80),bl*nr*.8); }
          else if(k<4.5){ float r=sin(p.y*7.+ns(p*.9)*5.+p.x*1.1); c*=.965+.06*big; c=mix(c,c*vec3(.95,.925,.89),smoothstep(.35,.95,r)*smoothstep(.42,.66,ns(p*.35+4.))*.7*nr); c+=(h(floor(p*40.))-.5)*.04*nr; }
          else if(k<5.5){ c*=.94+.10*big; c+=(h(floor(p*20.))-.5)*.05*nr; c=mix(c,c*.90,smoothstep(.60,.72,ns(p*1.7))*.5); }
          else if(k<6.5){ float t=q.x/.18; float e=abs(fract(t)-.5); c*=.95+.09*h(vec2(floor(t),floor(q.y/2.4+h(vec2(floor(t),2.))))); c=mix(c,vC*.66,smoothstep(.5-(.05+f*3.),.5,e)*mix(.4,1.,nr)); }
          else if(k<7.5){
            float court=floor((vK.x-7.)*16.+.5),ax=abs(q.x),az=abs(q.y);
            vec2 tile=vec2(mod(court,3.),floor(court/3.));
            vec2 uv=(tile+.5+q/vec2(15.2,26.8)*vec2(504./512.,888./896.))/vec2(3.,2.);
            c=texture2D(uCourts,uv).rgb;
            c*=.961+.061*big; c+=(h(floor(p*30.))-.5)*.026*nr;
            float f1=max(fwidth(q.x),.0001),f2=max(fwidth(q.y),.0001);
            float ends=cov(az-8.975,.026)*clamp((4.5-ax)/f1+.5,0.,1.);
            float side=cov(ax-4.475,.026)*clamp((9.-az)/f2+.5,0.,1.);
            float L=max(ends,side);
            if(court<4.5){
              float stripe=max(cov(q.y,.026),cov(az-2.975,.026));
              L=max(L,stripe*clamp((4.5-ax)/f1+.5,0.,1.));
              c=mix(c,vec3(1.,.995,.98),L*(.94-.08*ns(p*2.3)));
            }else{
              float ripple=sin(p.y*7.+ns(p*.9)*5.+p.x*1.1);
              c*=.967+.073*big;c=mix(c,c*vec3(.94,.90,.86),smoothstep(.35,.95,ripple)*smoothstep(.42,.66,ns(p*.35+4.))*.7*nr);
              c=mix(c,vec3(.10,.39,.76),L);
            }
          }
          else if(k<8.5){ float s=fract(q.x); float g=fwidth(q.x); c=mix(vec3(.545,.585,.645),vC,clamp((.27-abs(s-.5))/g+.5,0.,1.)*(.93-.10*ns(p*3.))); }
          else if(k<9.5){ vec2 t=p/vec2(.42,.21); t.x+=.5*mod(floor(t.y),2.); vec2 id=floor(t), d=abs(fract(t)-.5)*vec2(.42,.21); float e=min(.21-d.x,.105-d.y); c*=.93+.11*h(id); c=mix(c,vC*.80,(1.-smoothstep(.005,.012+f*.8,e))*mix(.3,.9,nr)); c*=.98+.04*big; }
          else c*=.97+.05*ns(p*3.);
          if(k>=2.5)c+=wash*(k>6.5&&k<8.5?.085:.16);
          vec3 floorP=vec3(p.x,vW.y,p.y),up=vec3(0.,1.,0.);
          float day=sunny(floorP,up),access=open_(floorP,up);
          vec3 glow=mix(vec3(.92,.97,1.),vec3(1.,.79,.62),uGold);
          // Bright, broken reflections from the sky at grazing angles only.
          float ang=1.-max(0.,normalize(cameraPosition-vW).y);
          float reflection=ang*ang*.068*smoothstep(.33,.58,big+wash.g*.7);
          if(k==2.||k==7.||k==9.)c+=glow*(reflection*access*day);
          c=lit3(c,day,access);
          c=haze(c,vW); ${END} gl_FragColor=vec4(c,1.); }` })); m.renderOrder = -20; m.matrixAutoUpdate = true; m.frustumCulled = false; return m;
  }
}
export const ring = (x, z, r, sx = 1, n = 40) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * r * sx, z + Math.sin(a) * r]; });
export const rr = (x0, z0, x1, z1, r) => { const P = []; for (const [cx, cz, a0] of [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 90], [x0 + r, z0 + r, 180], [x1 - r, z0 + r, 270]]) for (let i = 0; i <= 6; i++) { const a = (a0 + i * 15) * Math.PI / 180; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return P; };

// ---------- solid things: a builder that can be turned and moved, and remembers the shadow of what it builds ----------
const SUN = [.22, .26]; // the way the light falls, the same as for the players
export class Solid extends Builder {
  constructor() { super(); this.k = []; this.mk = 0; this.M = new THREE.Matrix4(); this.sh = []; this.stack = []; }
  at(x, z, ry = 0, y = 0) { this.stack.push(this.M); this.M = this.M.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); return this; }
  end() { this.M = this.stack.pop(); return this; }
  // what the next things are made of
  as(k) { this.mk = SKIN[k] ?? 0; return this; }
  add(g, m, c) { const n = g.attributes.position.count, b = this.u.length, q = g.type === 'BoxGeometry' && g.parameters && n === 24 && g.parameters; super.add(g, this.M.clone().multiply(m), c); const U = g.attributes.uv; for (let i = 0; i < n; i++) { if (q) { const f = i >> 2; this.u[b + i * 2] = U.getX(i); this.u[b + i * 2 + 1] = U.getY(i); this.k.push(this.mk, f < 2 ? q.depth : q.width, f === 2 || f === 3 ? q.depth : q.height, 0); } else this.k.push(this.mk, 0, 0, 0); } return this; }
  // a card with a bunch of leaves; n: which way the light should think it looks
  leafs(x, y, z, r, n, q, c) { const b = this.p.length / 3, X = new THREE.Vector3(1, 0, 0).applyQuaternion(q), Y = new THREE.Vector3(0, 1, 0).applyQuaternion(q), k = col(c), N = new THREE.Vector3(...n).transformDirection(this.M), v = new THREE.Vector3(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(x + (X.x * i + Y.x * j) * r, y + (X.y * i + Y.y * j) * r, z + (X.z * i + Y.z * j) * r).applyMatrix4(this.M); this.p.push(v.x, v.y, v.z); this.n.push(N.x, N.y, N.z); this.c.push(k.r, k.g, k.b); this.u.push(i * .5 + .5, j * .5 + .5); this.k.push(1, 0, 0, 0); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); return this; }
  pane(x, y, z, w, h, shop) { const m = this.mk; this.mk = shop ? SKIN.shop : SKIN.glass; const b = this.u.length; this.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], '#ffffff', [0, 0, 1]); for (let i = 0; i < 4; i++) { this.u[b + i * 2] = [0, 1, 1, 0][i]; this.u[b + i * 2 + 1] = [0, 0, 1, 1][i]; this.k[this.k.length - 16 + i * 4 + 3] = shop === 2 ? 1 : 0; this.k[this.k.length - 16 + i * 4 + 1] = w; this.k[this.k.length - 16 + i * 4 + 2] = h; } this.mk = m; return this; }
  // four corners, any colour at each of them: glass, light on a wall
  quad(P, C, n) { const b = this.p.length / 3, v = new THREE.Vector3(), N = new THREE.Vector3(...n).transformDirection(this.M); P.forEach((q, i) => { v.set(...q).applyMatrix4(this.M); this.p.push(v.x, v.y, v.z); this.n.push(N.x, N.y, N.z); const k = col(Array.isArray(C) ? C[i] : C); this.c.push(k.r, k.g, k.b); this.u.push(0, 0); this.k.push(this.mk, 0, 0, 0); }); this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); return this; }
  prism(pts, z0, z1, c, side) { // a shape in x and y pulled along z
    const S = new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(S, { depth: z1 - z0, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, z0); this.add(g, new THREE.Matrix4(), c); g.dispose(); return this; }
  shade(x, z, w, d, h) { const P = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => { const v = new THREE.Vector3(x + a, 0, z + b).applyMatrix4(this.M); return [v.x, v.z]; }); this.sh.push([P, h]); return this; }
  // a box that throws its shadow on the ground
  block(x, y, z, w, h, d, c) { this.box(x, y + h / 2, z, w, h, d, c); return this.shade(x, z, w, d, y + h); }
  done(o) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2], ['k', this.k, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, o || townMat()); m.matrixAutoUpdate = true; return m; }
}
export const hull = P => { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), H = L => { const S = []; for (const p of L) { while (S.length > 1 && x(S.at(-2), S.at(-1), p) <= 0) S.pop(); S.push(p); } S.pop(); return S; }; return [...H(P), ...H(P.reverse())]; };
// the flat shadows of houses and trees; the same stencil as the players' keeps two shadows from adding up
export function shadows(list) {
  const p = [], ix = []; for (const [P, h, round] of list) { const S = round ? P : hull([...P, ...P.map(q => [q[0] - SUN[0] * h, q[1] - SUN[1] * h])]); const b = p.length / 3; for (const q of S) p.push(q[0], .004, q[1]); for (let i = 1; i < S.length - 1; i++) ix.push(b, b + i + 1, b + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeBoundingSphere(); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni({}), transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'precision mediump float; uniform float uInk; void main(){ gl_FragColor=vec4(mix(vec3(.07,.20,.40),vec3(0.),uInk),.30*(1.-uInk)); }' })); m.renderOrder = 0; return m;
}

// ---------- signs: all the writing in the town on one sheet ----------
const F = 'Vb,"Noto Sans TC","PingFang TC",sans-serif';
export class Signs {
  constructor(size = 2048) { this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = size; this.g = this.cv.getContext('2d'); this.y = this.h = 0; this.k=[]; this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.S = size; }
  // a painted board of w x h metres, middle at (x,y,z), turned by ry; draw(g, W, H) paints it
  put(M, x, y, z, w, h, draw, o = {}) {
    // Street furniture, fixtures and bottles share the printed motifs.
    // Allocate each picture once, even if the surfaces have different sizes.
    const k=o.key, cache=k && (this.tiles??=new Map());
    let rect=k && cache.get(k);
    if(!rect) {
      const q=o.px || 110, W=Math.max(1,Math.min(this.S,Math.round(w*q))), H=Math.max(1,Math.round(h*q));
      // Small labels use the space beside other labels, even after a tall
      // storefront has been painted. Never relocate UVs already in the mesh.
      const rows=this.rows??=[];
      let row;
      for(const r of rows)if(r.x+W<=this.S && r.h>=H && (!row||r.h<row.h))row=r;
      if(!row){
        const y=rows.length ? this.y+this.h+5 : 0;
        if(y+H>this.S){this.full=true;console.warn('signs: sheet is full');return;}
        this.y=y;
        this.h=Math.min(this.S-y,Math.ceil(H/8)*8);
        rows.push(row={x:0,y,h:this.h});
      }
      const g=this.g, sx=row.x, sy=row.y;
      g.save(); g.beginPath(); g.rect(sx,sy,W,H); g.clip(); g.translate(sx,sy); draw(g,W,H); g.restore();
      row.x+=W+5;
      const u0=sx/this.S, u1=(sx+W)/this.S, v0=1-(sy+H)/this.S, v1=1-sy/this.S;
      rect=[u0,v0,u1,v1];
      if(k) cache.set(k,rect);
    }
    const [u0,v0,u1,v1]=rect;
    const m = M.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')).setPosition(x, y, z)), N = new THREE.Vector3(0, 0, 1).transformDirection(m), v = new THREE.Vector3(), b = this.p.length / 3; for (const [a, c, s, t] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { v.set(a * w / 2, c * h / 2, 0).applyMatrix4(m); this.p.push(v.x, v.y, v.z); this.n.push(N.x, N.y, N.z); this.c.push(1, 1, 1); this.u.push(s, t); this.k.push(o.glass?13:0,0,0,0); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  // the usual one: a colour, words, a line around it
  board(M, x, y, z, w, h, t, o = {}) { this.put(M, x, y, z, w, h, (g, W, H) => { g.fillStyle = o.bg || '#fff'; g.fillRect(0, 0, W, H); if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = Math.max(4, H * .06); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, W - g.lineWidth, H - g.lineWidth); } g.fillStyle = o.c || '#1b2a5c'; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = o.up ? [...t] : [t], n = L.length; if (o.up) { let s = Math.min(W * .74, H * .92 / n); g.font = `${s}px ${F}`; L.forEach((c, i) => g.fillText(c, W / 2, H * .04 + H * .92 * (i + .5) / n)); } else { let s = H * (o.k || .62); g.font = `${s}px ${F}`; const m = g.measureText(t).width; if (m > W * .88) { s *= W * .88 / m; g.font = `${s}px ${F}`; } g.fillText(t, W / 2 + (o.dx || 0) * W, H * .53); } o.more?.(g, W, H); }, o); }
  mesh() { const t = this.tx = new THREE.CanvasTexture(this.cv); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2], ['k', this.k, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); const mt = townMat({ map: t }); mt.polygonOffset = true; mt.polygonOffsetFactor = -1; mt.polygonOffsetUnits = -2; const m = new THREE.Mesh(g, mt); m.frustumCulled = false; return m; }
}

// ---------- water and sky ----------
export function water(rects) {
  const p = [], e = [], ix = []; for (const [x0, z0, x1, z1, dir] of rects) { const b = p.length / 3; for (const [x, z, s] of [[x0, z0, dir === 'e' ? 0 : dir === 's' ? 0 : 9], [x1, z0, dir === 'e' ? x1 - x0 : 0], [x1, z1, dir === 'e' ? x1 - x0 : z1 - z0], [x0, z1, dir === 'e' ? 0 : z1 - z0]]) { p.push(x, 0, z); e.push(s); } ix.push(b, b + 2, b + 1, b, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 1)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni({}), depthWrite: false, vertexShader: 'attribute float e; varying vec3 vW; varying float vE; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vE=e; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `precision highp float; varying vec3 vW; varying float vE; uniform float uTime,uInk,uDim; uniform vec2 uOrg; ${GL} ${FOG}
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p=vW.xz-uOrg; vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-max(V.y,0.),3.); vec3 c=mix(vec3(.42,.86,.88),vec3(.13,.55,.80),smoothstep(0.,16.,vE)); float a=ns(vec2(p.x*.35+uTime*.25,p.y*1.2+uTime*.12)), b=ns(vec2(p.x*.7-uTime*.2,p.y*2.1)); float w=a*.6+b*.4, f=max(fwidth(w),.02); c=mix(c,c*vec3(.80,.90,.96),1.-smoothstep(.40-f,.40+f,w)); c=mix(c,vec3(.86,.97,1.),smoothstep(.70-f,.70+f,w)*.75); float s=vE+.5*sin(p.x*.5+p.y*.4+uTime*.7)+.35*sin(uTime*.9+p.y*.2); float g=fwidth(s); c=mix(c,vec3(1.),(1.-smoothstep(.30,.42+g,abs(s-.75)))*.85); c=mix(c,vec3(1.),(1.-smoothstep(.10,.18+g,abs(s-2.6-.6*sin(uTime*.6))))*.5); c=mix(c,vec3(.75,.92,.99),fr*.6); c=haze(c,vW); ${END} gl_FragColor=vec4(c,1.); }` })); m.renderOrder = -19; m.frustumCulled = false; return m;
}
export function sky() {
  const g=new THREE.SphereGeometry(1,32,18);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({
    uniforms:uni({uNimbus:{value:cloudbanks()}}),
    glslVersion:THREE.GLSL3,side:THREE.BackSide,depthWrite:false,depthTest:false,
    vertexShader:`out vec3 vD;void main(){
      vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position*40.,1.);
    }`,
    fragmentShader:`${GL}
      ${SKY_PAINT}
      out vec4 frag;
      void main(){vec3 c=focus(paintSky(),uDim);frag=vec4(mix(c,vec3(1.),uInk),1.);}
    `
  }));
  m.renderOrder=-30;m.frustumCulled=false;return m;
}
