import {seatSize,rearDepth, REAR_PANEL} from './shorts.js';
import {STREET_COLOR,STREET_GEOMETRY} from './tailoring.js';
import {kitShell,outsideKit} from './garment.js';
import {SoftVolume, SOFT_VERTEX, VOLUME_SIZE} from './soft-volume.js';
import {ROM, minReach, trunk, finishJoints, twistSkin} from './joint-limits.js';
import {CONTOURS} from './sculpt.js';
import { LOOKS } from './looks.js';
import { G } from './config.js';
// Everybody on court: one clean body, one living face, and hair built lock by lock. Drawn as cel animation: one clear shadow tone, thin coloured lines,
// every colour edge computed from the shape itself, so it stays sharp however close the camera gets.
import * as THREE from './vendor/three.module.min.js';
import { loadFace, Face, PT } from './face.js';
import { grow } from './locks.js';
import { GLSL as BEND, TINT, graft, root, LAST, feel, FI, TH } from './hand.js';
THREE.ColorManagement.enabled = false; // colours are authored and shown as plain sRGB values

// the skin of the wrist follows the hand little by little, not all at once, and the thumb pulls only at its own base
function wristed(p, j, w) {
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let i = 0; i < p.length / 3; i++) { const x = Math.abs(p[i * 3]); if (x < .505 || x > .615) continue; const R = p[i * 3] < 0 ? 1 : 0, o = i * 4; let f = 0, h = 0, t = 0, z = 0; for (let k = 0; k < 4; k++) { const b = j[o + k], v = w[o + k]; if (!v) continue; if (b === 8 || b === 15 || b >= 48) f += v; else if (b === 9 || b === 16) h += v; else if (b === 12 || b === 19) t += v; else z += v; } if (z > 40) continue; const T = Math.round(t * ss(.566, .604, x)), r = 255 - T, H = Math.round(r * ss(.520, .598, x)); j[o] = R ? 16 : 9; w[o] = H; j[o + 1] = 48 + R; w[o + 1] = r - H; j[o + 2] = R ? 19 : 12; w[o + 2] = T; j[o + 3] = 0; w[o + 3] = 0; }
}

export const NB = 50, HAIR0 = 28, HEM0 = 36, HALF0 = 40;
export const BN = { hips: 0, spine: 1, chest: 2, upper: 3, neck: 4, head: 5, clavL: 6, armL: 7, foreL: 8, handL: 9, fingL: 10, fing2L: 11, thumbL: 12, clavR: 13, armR: 14, foreR: 15, handR: 16, fingR: 17, fing2R: 18, thumbR: 19, thighL: 20, shinL: 21, footL: 22, toeL: 23, thighR: 24, shinR: 25, footR: 26, toeR: 27 };
export const PARENT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 9, 10, 9, 3, 13, 14, 15, 16, 17, 16, 0, 20, 21, 22, 0, 24, 25, 26, 5, 5, 5, 5, 5, 5, 5, 5, 0, 0, 0, 0];
// Fixed arm proportions in the rest pose. The mesh and IK share these
// multipliers. Hand dimensions and the finger contact model stay unchanged.
const armScale = (i, fit) => i === 7 || i === 14 ? fit?.upper ?? 1.065 :
  i === 8 || i === 15 || i === 48 || i === 49 ? fit?.fore ?? 1.035 : 1;
const HALF = [[3, 7], [3, 14], [7, 8], [14, 15], [0, 20], [0, 24], [20, 21], [24, 25]]; // joints that bend over a bone in between, so shoulders, elbows, hips and knees keep their shape

// Uniforms shared by everything drawn in the world
// The floor and the kit sample the same ceiling bays in world space.
// Restrict this wash to the hall. Portraits, scoring panels and the
// illustrated cut-ins keep their own art direction.
export const roofLight = `float panes(vec3 world,float blur){
  vec2 ray=world.xz+vec2(.22,.26)*(18.45-world.y);
  vec2 pane=abs(mod(ray+vec2(3.5,2.5),vec2(7.,5.))-vec2(3.5,2.5));
  return (1.-smoothstep(.39,1.85+blur,abs(pane.x-2.34)))*smoothstep(.04,1.18+blur,pane.y);
}`;
const kitLight = `${roofLight}
uniform float uInHall,uDayTint;
uniform highp sampler2DShadow uTreeShade;
uniform mat4 uTownProject;
// Project the same canopy/building map as the pavement. World positions
// are rebased to the current net in a street match.
vec3 openAir(vec3 c,vec3 world) {
  vec3 q=(uTownProject*vec4(world,1.)).xyz;
  float edge=max(abs(q.x),abs(q.y));
  vec3 uv=q*.5+.5;
  uv.z-=.00065;
  float s=texture(uTreeShade,uv);
  s=mix(s,1.,smoothstep(.89,.99,edge));
  vec3 sky=c*vec3(.73,.80,.96)+vec3(.016,.015,.041);
  vec3 sun=c*mix(vec3(1.024,1.015,.994),vec3(1.075,.948,.838),uDayTint);
  sun+=vec3(.026,.012,.014)*uDayTint;
  return mix(sky,sun,.12+.88*s);
}
vec3 hallTint(vec3 c,vec3 world) {
  if(uDayTint>=0.)return openAir(c,world);
  if(uInHall<.5)return c;
  float beam=panes(world,.14);
  float ceiling=smoothstep(.24,2.1,world.y);
  float strength=.14*beam+.054*ceiling-.098;
  return c*(vec3(1.)+vec3(1.,.83,.51)*strength);
}`;
// Even when a uniform branch skips the lookup, WebGL requires a real
// depth-comparing texture at draw time, including the very first portrait.
const clearSky=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
clearSky.compareFunction=THREE.LessEqualCompare;
clearSky.needsUpdate=true;
export const shared = {
  uInHall:{value:0}, uDayTint:{value:-1}, uTreeShade:{value:clearSky}, uTownProject:{value:new THREE.Matrix4()},
  uTime: { value: 0 }, uInk: { value: 0 }, uInkCol: { value: new THREE.Color(1, .23, .12) }, uRes: { value: new THREE.Vector2(1280, 720) }, uDpr: { value: 1 },
  uLight: { value: new THREE.Vector3(.42, .80, .43).normalize() }, uRim: { value: new THREE.Vector3(-.5, .35, -.78).normalize() }, uDim: { value: 0 }, uFace: { value: null }, uWarm: { value: new THREE.Color(1, .97, .92) },
};

// Shared by the hair geometry, its outline and the shadow on the brow.
// Keep timing in the simulation's recorded springs, including replays.
const FRINGE = /* glsl */`
uniform vec4 uBangs;
uniform float uHairLift;
uniform vec4 uDraft;
vec2 browFlow(float phase) {
  vec2 lag=mix(uBangs.xy,uBangs.zw,.08+.84*phase);
  vec2 sweep=lag*vec2(1.95,1.33);
  vec2 reach=sweep/vec2(.038,.026);
  return sweep*inversesqrt(1.+reach*reach);
}
`;
export const SKIN = /* glsl */`
uniform vec4 uB[${NB * 3}];
attribute vec4 aJ; attribute vec4 aW; attribute vec4 aN; attribute vec4 aX; attribute vec4 aT; uniform vec3 uSw[12];
// hair that grows on the head swings in twelve bundles, more towards the tips; it slides around the head and never sinks into it
float el_(vec3 q){ return length(q/vec3(.108,q.y>0.?.1195:.145,q.z>0.?.1245:.1255)); }
vec3 swayTuft(vec3 p){ if(aN.w<1.) return p; float a_=(mod(aT.w+.5,64.)-.5)*.2; int i=int(a_+.001); vec3 c=p-vec3(0.,1.628,-.010), q=c+mix(uSw[i%12],uSw[(i+1)%12],a_-float(i))*(aN.w/63.5); float a=el_(c), b=el_(q); if(b<a) q*=a/max(b,1e-5); return q+vec3(0.,1.628,-.010); }
uniform vec4 uRuffle;
uniform vec4 uTousle;
uniform vec4 uPalm;
attribute vec2 aFringe; // signed fringe spread, loose-hair lift
uniform vec2 uFringe;
${FRINGE}
// Head-space combing. Roots stay attached. Neighbouring guides part as
// groups, with different bends at their tips. Never move pins or the cap.
vec3 tuft(vec3 raw) {
  bool split=aT.w<0.;
  if (split && uTousle.x<=0.) return vec3(0.,1.63,0.);
  vec3 p=swayTuft(raw);
  // Keep the silhouette at the crown. Only the lower half of a bob
  // trails behind the head. The ears open a little before the tips.
  // The lift can reach zero while the ends are still swinging forward
  // after a stop. Keep that return arc on the free tips until it settles.
  if (aFringe.y>0.) {
    float t=smoothstep(.40,1.,uv.y);
    float pull=uHairLift*aFringe.y*t;
    float fan=smoothstep(.025,.10,abs(raw.x))*pull;
    p.x+=sign(raw.x)*.035*fan;
    p.y+=(.023+.046*t)*pull;
    p.z-=.061*pull+.012*fan;
    float swept=mix(uBangs.x,uBangs.z,t);
    p.x+=.64*swept*sqrt(aFringe.y)*t*t*smoothstep(0.,.24,uHairLift);
    // Different lengths catch the draught at slightly different times.
    // Pivot just the free ends of the bob; leave the part pinned down.
    float freeEnd=t*t*aFringe.y;
    float curl=mix(uDraft.z,uDraft.w,fract(aT.w*.618034));
    p.x+=freeEnd*(.037*uDraft.x+.009*curl*sign(raw.x));
    p.y+=freeEnd*(.035*curl-.013*uDraft.y);
    p.z+=freeEnd*(.037*uDraft.y-.017*curl);
  }
  if (aFringe.x!=0.) {
    // The shorter locks lead a reversal. The longer tips trail out
    // and arc back. Keep the same phase across every ring of a lock.
    float phase=fract(aT.w*.618034);
    float tip=clamp((uv.y-.18)/.82,0.,1.);
    float bend=tip*tip*(1.86-.86*tip)*(1.-.85*uRuffle.z);
    float center=abs(aFringe.x);
    float air=uHairLift*(.62+.48*phase);
    vec2 flow=browFlow(phase);
    float part=.008*air+.15*abs(flow.y)+.18*abs(uBangs.x-uBangs.z);
    float slide=flow.x*(.64+.36*center)+part*aFringe.x;
    // Lift the free end away from the face before sweeping it sideways.
    // A flatter curve at the hairline keeps the drawn silhouette intact.
    // The hairline stays planted. Let a lock peel up before its end
    // folds over the brow, then spill forward on braking.
    float flick=mix(uDraft.z,uDraft.w,.12+.78*phase);
    float headwind=max(0.,-uDraft.y), brake=max(0.,uDraft.y);
    float liftOff=(.014*headwind+.020*flick)*(.64+.36*phase);
    slide+=(.022*uDraft.x+.017*headwind*aFringe.x+.011*flick*aFringe.x);
    float rise=flow.y+.011*air+.085*abs(slide);
    float up=rise*inversesqrt(1.+pow(abs(rise)/(rise>0. ? .029 : .012),2.));
    float bow=.009*air+.32*max(0.,up)+.20*abs(slide);
    float curtain=1.-smoothstep(1.46,1.56,raw.y);
    p=mix(raw,p,.12+.48*curtain);
    float flex=bend*(1.-.42*curtain);
    p.x+=slide*flex;
    p.y+=(up+liftOff)*flex*(1.-.76*smoothstep(1.56,1.65,raw.y));
    p.z+=(bow+.022*brake+.27*max(0.,liftOff))*flex*(.48+.52*center);
    // A long centre lock curls up as it swings across the eye.
    float eye=smoothstep(.021,.048,abs(p.x))*(1.-smoothstep(.027,.049,abs(raw.x)));
    eye*=smoothstep(1.532,1.56,raw.y)*(1.-smoothstep(1.58,1.613,raw.y));
    p.y+=eye*flex*max(0.,1.590-p.y);
    // Slide across the convex forehead when the head turns. Never
    // let a moving lock disappear into the face halfway to the tip.
    vec2 brow=(p.xy-vec2(0.,1.628))/vec2(.111,.122);
    float front=.129*sqrt(max(0.,1.-dot(brow,brow)))-.010;
    p.z+=max(0.,front-p.z)*smoothstep(.042,.090,raw.z)*smoothstep(1.54,1.60,raw.y)*tip;
  }
  if (uRuffle.w<=0. || aX.x!=7. || aX.w==6. || aJ.x!=5.) return p;
  vec3 rest=p;
  float side=uTousle.y, lag=uTousle.z, spring=uTousle.w, loose=uTousle.x;
  float pick=fract(aX.y*.618034);
  float wave=sin(6.283185*pick);
  float guide=split ? uv.y*.38 : uv.y;
  float tip=smoothstep(.06,.96,max(aN.w/127.,guide));
  float crown=smoothstep(uRuffle.w-.127,uRuffle.w-.014,raw.y);
  float front=smoothstep(.042,.112,raw.z);
  float edge=smoothstep(.057,.113,abs(raw.x));
  float section=sin(52.*raw.x+29.*raw.z+1.3*side);
  float arch=smoothstep(.02,.43,tip)*(1.-.4*tip);
  float fly=smoothstep(.24,.94,pick);
  float grip=crown*smoothstep(.0,.17,guide+.24*tip);
  // Roots are dragged with the palm, ends continue through each reversal.
  p.xz+=grip*(.75+.21*wave)*uRuffle.xy;
  // Lift sections of the existing hair, pulling the sides outward too.
  float lift=loose*(.44*arch+.79*grip)*(.35+.65*fly);
  float volume=lift*(.026+.014*section+.019*wave+.012*spring);
  p.y+=volume*crown;
  p.x+=lift*crown*(.018*section+.025*wave+.012*side+.014*lag);
  p.xz+=vec2(raw.x,raw.z)*volume*4.8;
  p.x+=loose*edge*tip*sign(raw.x)*(.010+.021*fly+.009*spring);
  p.y+=loose*edge*tip*(.009+.015*wave+.009*spring);
  if (split) {
    float s=uv.y, liftOff=smoothstep(.02,.85,loose);
    float bend=sin(2.48*s)*s;
    float free=liftOff*(1.-.79*uRuffle.z);
    p.y+=free*((.015+.023*pick+.010*spring)*bend-.008*s*s)-.026*(1.-free);
    p.x+=free*s*s*(.021*wave+.012*lag+.015*side);
    p.z+=free*.014*bend*cos(6.28*pick);
  }
  if (aFringe.x!=0.) {
    // Sweep each lock around the forehead. The roots stay planted and the
    // ends arc outwards before falling back to the ordinary animated pose.
    float fall=mix(uFringe.x,uFringe.y,.18+.57*tip+.24*pick);
    float opening=loose*front*tip;
    float arc=opening*(aFringe.x*(.30+.047*wave+.056*abs(lag))+.113*lag);
    vec2 v=rest.xz-vec2(0.,-.010);
    float cs=cos(arc), sn=sin(arc);
    vec2 turn=vec2(cs*v.x+sn*v.y,cs*v.y-sn*v.x);
    vec3 parted=rest;
    parted.xz+=turn-v+turn*opening*(.054+.042*fly);
    parted.y+=opening*(.012+.011*fly+.007*wave+.006*abs(lag));
    p=rest+(mix(p,parted,smoothstep(.015,.36,tip))-rest)*fall;
  }
  // Compress only under the moving contact patch. Outside the fingers
  // the bunched hair is free to rise, including during the return pass.
  vec2 d=p.xz-uPalm.xz;
  float along=-d.x*side;
  float across=d.y-.24*along;
  float mask=(1.-smoothstep(.049,.079,abs(across)))*
             (1.-smoothstep(.070,.109,abs(along-.019)));
  float finger=max(0.,along-.010);
  float ceiling=uPalm.y-.013+along*uPalm.w-.065*across-4.6*finger*finger;
  // The thumb rests lower, in front of the rest of the hand.
  float thumb=1.-smoothstep(.016,.044,length(d-vec2(.017*side,.061)));
  ceiling-=.026*thumb;
  mask=max(mask,thumb);
  p.y-=mask*uRuffle.z*max(0.,p.y-ceiling);
  return p;
}

// every finger bends by itself, see hand.js. aT.w of the body says whose finger it is: 1 index .. 4 little finger, 5 thumb, 6 the skin between thumb and palm, 7 upper palm
${BEND}vec3 skinP(vec3 p){ vec3 r=vec3(0.); for(int k=0;k<4;k++){ float w=aW[k]; if(w<.002) continue; int i=int(aJ[k]+.5)*3; vec4 h=vec4(p,1.); r+=w*vec3(dot(uB[i],h),dot(uB[i+1],h),dot(uB[i+2],h)); } return r; }
vec3 skinN(vec3 n){ vec3 r=vec3(0.); for(int k=0;k<4;k++){ float w=aW[k]; if(w<.002) continue; int i=int(aJ[k]+.5)*3; r+=w*vec3(dot(uB[i].xyz,n),dot(uB[i+1].xyz,n),dot(uB[i+2].xyz,n)); } return normalize(r); }
// clothes lie over skin even where the two surfaces brush against each other: what is underneath is filed a little further away
vec4 put(vec3 p,float back){ vec4 v=viewMatrix*vec4(p,1.); vec4 c=projectionMatrix*v; if(back!=0.){ float z=v.z-back; c.z=(projectionMatrix[2][2]*z+projectionMatrix[3][2])/(-z)*c.w; } return c; }
`;
// Keep the print crisp and shade only the trailing edge of fast cloth.
// Both the colour pass and the pen stroke read the same material velocity.
const FOLD_INK = /* glsl */`
varying vec2 vBrush;
void foldInk(){
  vBrush=vec2(0.);
  if(!hair && uRest>0. && aX.x==28.){
    vec2 v=uVolume[14].xy;
    float rate=length(v);
    float area=smoothstep(.05,.105,position.z)*
      smoothstep(1.06,1.16,position.y)*(1.-smoothstep(1.29,1.365,position.y));
    vBrush=area*smoothstep(.40,1.12,rate)*v/max(.001,rate);
  }
}`;
const SMEAR = /* glsl */`
uniform vec4 uSmP,uSmA; varying vec3 vSm; // pivot + strength; axis (unit) times angle + side (1 left, -1 right)
float sh_(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 smear(vec3 p,vec3 n){
  vSm=vec3(0.); if(uSmP.w<.003 || abs(position.x)>.535) return p; float a=0.; for(int k=0;k<4;k++){ float j=aJ[k]; if(uSmA.w<0.?(j>13.5&&j<19.5):(j>6.5&&j<12.5)) a+=aW[k]; } // Fade the ink trail along the forearm, leaving each fingertip intact.
  a*=1.-smoothstep(.435,.535,abs(position.x)); if(a<.02) return p;
  vec3 r=p-uSmP.xyz; float A=length(uSmA.xyz); if(A<.004) return p; vec3 ax=uSmA.xyz/A, v=cross(ax,r); float R=length(v); vec3 d=v/max(R,1e-4); float far=smoothstep(.10,.55,R), back=clamp(.12-dot(n,d)*1.25,0.,1.);
  vec2 q=vec2(R,dot(r,ax))*64.; float h=mix(sh_(floor(q)),sh_(floor(q*.42+7.)),.45), s=a*far*back*(.22+.78*h*h), an=-A*s*uSmP.w; vSm=vec3(a*far*uSmP.w,R,dot(r,ax));
  return uSmP.xyz+r*cos(an)+cross(ax,r)*sin(an)+ax*dot(ax,r)*(1.-cos(an));
}
`;
const COLOR = /* glsl */`
uniform vec3 uSkin,uK[8],uS[3],uH[6]; uniform float uPat; uniform vec4 uSlv; uniform sampler2D uPrint;
float printCover=0.;
vec3 gX,gY; const vec3 X_=vec3(1.,0.,0.),Y_=vec3(0.,1.,0.),Z_=vec3(0.,0.,1.);
float aa(vec3 g){ return (abs(dot(g,gX))+abs(dot(g,gY)))*.6+1e-5; }
float on(float d,float px){ return 1.-smoothstep(-px,px,d); }
float ln(float d,float w,float px){ return 1.-smoothstep(w,w+1.5*px,abs(d)); }
void seam(inout vec3 c,float d,vec3 k,vec3 g,float cut){ float px=aa(g); c=mix(c,k,on(d,px)*cut); c=mix(c,uK[3],ln(d,.00048+.17*px,px)*.53*cut); }
${STREET_COLOR}
${TINT}vec3 dress(float part,vec3 p,vec3 n,vec2 uv,float px){
#ifdef CIVIL
  if(part>=19.5)return clothBase(part,p);
  if(part<.5)return uv.y>.06?hand_(uSkin,p,n,uv,px):uSkin;
#endif
  bool cutPanel=part==28. || part==29.;
  if(part>=19.5){
    if(part<20.5)return uSkin;
    if(part<21.5)return mix(uK[4],uK[1],1.-smoothstep(.733-px,.736+px,p.y));
    if(part<22.5)return uK[2];
    if(part<23.5)return uS[1];
    if(part<24.5)return vec3(.984,.991,1.);
    if(part<25.5)return uK[6];
    if(part<26.5)return vec3(.81,.834,.89);
    if(part<27.5)return vec3(.98,.95,.87);
    if(part>32.5)return uS[2];
    if(part>31.5)return uS[0];
    if(part>30.5)return uSlv.x>1.5||p.x*uSlv.x>0.?uK[5]:uK[2];
    if(part>29.5)return uK[2];
    // Keep the stitched collar, armholes and hem. Print each club's
    // original field, piping, name and number on the cut panels only.
    part=1.;
  }
  if(part>11.5) return nail_(uSkin,uv,px); float ax=abs(p.x),y=p.y,sx=p.x<0.?-1.:1.; if(part<.5){ vec3 c=uSkin; if(uv.y>.06) c=hand_(c,p,n,uv,px); if(uSlv.x!=0.&&ax>uSlv.y&&(uSlv.x>1.5||p.x*uSlv.x>0.)&&y>1.1){ float d=max(uSlv.y-ax,ax-uSlv.z); seam(c,d,uK[5],X_,1.); } return c; }
  if(part>9.5&&part<10.5) return mix(uK[0],uK[2],.30)*vec3(.66,.64,.74);
  if(part<1.5||part>9.5&&part<11.5){ vec3 c=uK[0]; float sd=n.z<0.?-1.:1.; float x=p.x*sd;
    // Club marks are cut across the same bind-space cloth as the original
    // four. Leave the central transfer clear on both sides, even on a twist.
    if(uPat>.05 && uPat<.45) {
      if(uPat<.15) { // Two wakes sweeping round the flanks
        float k=15.*x-.38, d=y-.984-.046*sin(k);
        vec3 g=vec3(-.69*cos(k)*sd,1.,0.);
        seam(c,d,uK[2],g,1.);
        seam(c,abs(d-.012)-.012,uK[1],g,1.);
        seam(c,abs(d+.026)-.004,uK[1],g,1.);
        seam(c,1.434-y-.59*ax,uK[1],vec3(-.59*sx,-1.,0.),1.);
      } else if(uPat<.25) { // Offbeat diagonal bands under the sleeve
        float d=y-1.14-.72*x;
        vec3 g=vec3(-.72*sd,1.,0.);
        float side=.087-ax;
        seam(c,max(side,abs(d)-.045),uK[2],g,1.);
        seam(c,max(side,abs(d-.066)-.009),uK[1],g,1.);
        seam(c,max(side,abs(d-.102)-.004),uK[1],g,1.);
        seam(c,y-.950-.13*x,uK[2],vec3(-.13*sd,1.,0.),1.);
      } else if(uPat<.35) { // Two slopes at the waist and a saddle yoke
        float d=y-1.038+.65*ax;
        vec3 g=vec3(.65*sx,1.,0.);
        seam(c,d,uK[2],g,1.);
        seam(c,abs(d)-.009,uK[1],g,1.);
        seam(c,abs(d+.03)-.003,uK[1],g,1.);
        seam(c,1.423-y-.58*ax,uK[1],vec3(-.58*sx,-1.,0.),1.);
      } else { // Refracted light from shoulder to opposite hip
        float k=abs(y-1.165), d=.125-ax-.21*k;
        vec3 g=vec3(-sx,-.21*sign(y-1.165),0.);
        seam(c,d,uK[2],g,1.);
        seam(c,abs(d-.009)-.006,uK[1],g,1.);
        seam(c,abs(d+.017)-.003,uK[1],g,1.);
        seam(c,abs(y-.957+.34*x)-.009,uK[1],vec3(.34*sd,1.,0.),1.);
      }
    }
    else if(uPat<.5){ float yc=1.004+.50*x+2.4*x*x; vec3 g=vec3(-(.50+4.8*x)*sd,1.,0.); seam(c,abs(y-yc)-(.024+.10*(x+.155)),uK[1],g,1.); seam(c,abs(y-yc+.044+.13*(x+.155))-.0062,uK[2],g,1.);
      float f=1.00+1.15*length(vec2(y-1.09,.025)),cs=cos(f),sn=sin(f),sz=p.z<0.?-1.:1.,ds=ax*cs-abs(p.z-.002)*sn,dr=(ax-(.080+.44*(1.452-y)))*.915,j=smoothstep(1.255,1.330,y),dd=mix(ds,dr,j); vec3 g1=mix(vec3(cs*sx,0.,-sn*sz),vec3(.915*sx,.403,0.),j); // one coloured panel runs from the collar over the sleeve and down the side
      seam(c,-dd,uK[1],g1,1.); seam(c,abs(dd)-.0030,uK[2],g1,1.);
      // Run the binding through the armhole in a continuous arc.
      // The diagonal side dye used to leave a white notch here.
      if(cutPanel && p.z>.015 && y>1.215 && ax>.097){
        float dy=max(0.,1.327-y);
        float corner=.010+.071*dy+2.0*dy*dy;
        float w=clamp(aa(vec3(.44*sx,.071+4.*dy,-.56)),.0006,.006);
        float strip=smoothstep(corner-w,corner+w,.44*ax-.56*p.z);
        c=mix(c,uK[2],strip*(1.-smoothstep(.034,.050,abs(y-1.289))));
      }
    }
    else if(uPat<1.5){ float d=1.262+.34*ax-y; vec3 g=vec3(.34*sx,-1.,0.); seam(c,d,uK[1],g,1.); seam(c,abs(d+.022)-.006,uK[1],g,1.); float h=abs(fract((y+x*.9)*13.)-.5)/13.-.0195; seam(c,max(h,y-.955),uK[1],vec3(.9*sd,1.,0.),1.); }
    else if(uPat<2.5){ float f=fract(y*5.2+.12), z=abs(f-.5)*2., k=step(.5,f), e=ax-.108-.052*z+.030*k; vec3 g=vec3(sx,(k*2.-1.)*-.54,0.); seam(c,max(-e,y-1.33),uK[1],g,1.); seam(c,max(abs(e+.018)-.004,y-1.33),uK[2],g,1.); }
    else if(uPat>3.5){
      if(uPat<4.5){ if(part>10.5) return uK[2]; vec3 g=vec3(.35*sx,-1.,0.); float d=1.292+.35*ax-y; seam(c,d,uK[1],g,1.); seam(c,abs(d+.016)-.0040,uK[2],g,1.); float zz=p.z+.008; if(y>1.375&&ax>.165){ seam(c,abs(zz-.007)-.0035,uK[2],Z_,1.); seam(c,abs(zz+.007)-.0035,uK[2],Z_,1.); } if(p.z>0.&&ax<.03){ float w=aa(X_); c=mix(c,uK[3],on(ax-.0016,w)); c=mix(c,uK[3],on(abs(ax-.0085)-.0004,w)*.5); } seam(c,y-.872,uK[2],Y_,1.); seam(c,.505-ax,uK[2],X_,1.); return part>9.5?c*vec3(.74,.73,.80):c; }
      if(uPat>5.1 && uPat<5.5){
        // Two-colour raglan yoke, tipped cuffs and a stitched league crest.
        // Only the actual whistle casts a cord over the first referee's shirt.
        float d=1.447-y-.51*min(ax,.205);
        vec3 g=vec3(-.51*sx,-1.,0.);
        seam(c,d,uK[2],g,1.);
        c=mix(c,uK[1],on(abs(d-.011)-.005,aa(g)));
        c=mix(c,uK[1],on(abs(ax+.10*(y-1.39)-.246)-.004,aa(X_)));
        if(p.z>0. && ax<.137){
          float w=clamp(px,.00025,.005);
          vec2 b=vec2(p.x-.088,y-1.285);
          float shield=max(max(abs(b.x)-.028,b.y-.032),.58*abs(b.x)-b.y-.037);
          c=mix(c,uK[2],on(shield,w));
          c=mix(c,uK[1],on(abs(shield+.0045)-.0014,w));
          b.y-=.004;
          float ball=length(b);
          c=mix(c,uK[0],on(ball-.016,w));
          float l=abs(length(b-vec2(0.,.022))-.022);
          float m=abs(length(b-vec2(.019,-.011))-.022);
          float r=abs(length(b-vec2(-.019,-.011))-.022);
          float stripe=b.x<0. && b.y>1.73*b.x?l:b.y< -1.73*abs(b.x)?r:m;
          c=mix(c,uK[2],on(max(stripe-.0016,ball-.017),w));
          float placket=max(ax-.012,1.284-y);
          c=mix(c,uK[2],on(abs(placket)-.0008,w)*.62);
          vec2 pin=vec2(ax,min(abs(y-1.353),abs(y-1.308)));
          c=mix(c,uK[2],on(length(pin)-.004,w));
        }
      }
      else if(uPat<5.5){ if(p.z>0.&&ax<.09){ float w=aa(X_); c=mix(c,uK[3],on(max(abs(ax-.0135)-.0005,max(1.275-y,abs(y-1.33)-.055)),w)*.55); c=mix(c,uK[3],on(max(abs(y-1.275)-.0005,ax-.0135),w)*.55); float l=abs(ax-(y-1.175)*.235); c=mix(c,uK[2],on(max(l-.0022,1.185-y),w)); c=mix(c,uK[2],on(max(ax-.0085,abs(y-1.172)-.016),w)); } }
      else if(uPat<6.5){ seam(c,abs(y-1.235)-.030,uK[1],Y_,1.); seam(c,abs(y-1.185)-.0065,uK[2],Y_,1.); }
      else if(uPat<7.5){ if(p.z>0.){ float w=aa(vec3(.7,.7,0.)); c=mix(c,uK[3],on(max(abs(ax-.026-.02*(1.36-y))-.0022,max(1.255-y,y-1.37)),w)); float k=max(max(.930-y,y-1.060),ax-.110+.55*max(0.,y-.985)); c=mix(c,uK[3],ln(k,.0008,w)*.8); } seam(c,y-.888,uK[2],Y_,1.); }
      else if(uPat<8.5){ float a=abs(fract(p.x*sd*11.5)-.5)/11.5-.0125,b=abs(fract(y*11.5)-.5)/11.5-.0125,w=aa(X_),v=aa(Y_); c=mix(c,uK[1],on(a,w)*.55); c=mix(c,uK[1],on(b,v)*.55); c=mix(c,uK[2],on(abs(a-.018)-.0012,w)*.6); c=mix(c,uK[2],on(abs(b-.018)-.0012,v)*.6); if(p.z>0.) c=mix(c,uK[3],on(abs(p.x)-.0009,w)*.7); }
      else { vec2 q=vec2(ax,y-1.215); float h=length(q-vec2(.024,.020))-.030; float k=max((q.x+abs(q.y+.0)*0.)*.75-(q.y+.052)*.72,q.y-.018); h=min(h,max(k,-q.y-.055)); if(p.z>0.) seam(c,h,uK[1],vec3(sx*.7,.7,0.),1.); } }
    else { float v=y-1.205-.95*ax; vec3 g=vec3(-.95*sx,1.,0.); seam(c,abs(v)-.012,uK[1],g,1.); seam(c,abs(v+.034)-.004,uK[1],g,1.); float f=1.02+.95*length(vec2(y-1.09,.025)),cs=cos(f),sn=sin(f),ds=ax*cs-abs(p.z-.002)*sn; seam(c,max(-ds,y-1.285),uK[2],vec3(cs*sx,0.,-sn*(p.z<0.?-1.:1.)),1.); }
    if(uPat<3.5&&(ax<.150||y<1.27)){
      vec2 ink=cutPanel && sd>0. ? uv : p.xy;
      vec2 q=vec2(ink.x*sd,ink.y-(sd>0.?1.196:1.205))/(sd>0.?.25:.31)+.5;
      if(q.x>.0&&q.x<1.&&q.y>0.&&q.y<1.&&abs(n.z)>.28){
        vec2 k=vec2(sd*.5,1.)/(sd>0.?.25:.31);
        vec4 t=textureGrad(uPrint,vec2((q.x+(sd>0.?0.:1.))*.5,q.y),gX.xy*k,gY.xy*k);
        printCover=max(t.g,t.r); c=mix(c,uK[3],t.g); c=mix(c,uK[7],t.r);
      }
    }
    // The tailored kit has its own V binding and sewn armholes.
    if(cutPanel) return c;
    float nr=length(vec2(p.x/.074,(p.z+.008+.20*(y-1.42))/.0665)); seam(c,-.0135-(1.-nr)*.070,uK[2],vec3(p.x*12.8,0.,(p.z+.008+.20*(y-1.42))*15.8)/max(nr,.1),step(1.30,y)*step(ax,.12)); seam(c,(uPat<3.5?.223:.258)-(ax+.10*(y-1.39)),uK[2],X_,1.); seam(c,y-.876,uK[2],Y_,1.);
    if(y>1.30 && ax<.12) {
      // A narrow piping highlight and contact shadow along the ribbed trim.
      c+=vec3(.056,.061,.078)*(1.-smoothstep(.012,.055,abs(nr-1.05)));
      c*=1.-.17*(1.-smoothstep(.01,.09,abs(nr-1.22)));
    }
    return part>9.5&&part<10.5?(y<.80?uK[4]:uK[0])*vec3(.74,.73,.80):c; }
  if(part<2.5&&uPat>3.5){ vec3 c=uK[4]; seam(c,max(abs(p.z+.010)-.0085,.134-ax),uK[5],Z_,step(uPat,4.5)); c=mix(c,uK[3],ln(y-.094,.0006,aa(Y_))*.6); return c; }
  if(part<2.5){ vec3 c=uK[4]; seam(c,max(abs(p.z)-.018-.05*(.80-y),.10-ax),uK[5],Z_,1.); seam(c,y-.700,uK[5],Y_,1.); return c; }
  if(part<3.5){ vec3 c=uK[6]; vec2 e=vec2((ax-.089)/.034,(y-.532)/.047); float d=length(e)-1.; if(p.z>.01) c=mix(c,c*1.9+.05,ln(d*.035,.0012,aa(vec3(e.x*sx,e.y,0.)))*.8); return c; }
  if(part<4.5){ vec3 c=vec3(.985,.985,.98); float w=aa(Y_); c=mix(c,uK[5],on(abs(y-.243)-.0045,w)); c=mix(c,uK[5],on(abs(y-.229)-.0022,w)); return c; }
  vec2 f=vec2(ax-.100,p.z+.020); f=vec2(f.x*.99144-f.y*.13053,f.x*.13053+f.y*.99144); vec3 fz=vec3(.13053*sx,0.,.99144);
  if(part<5.5){ vec3 c=uS[0]; float toe=f.y-.122-.9*f.x*f.x*14.; seam(c,-toe,uS[1],fz,1.); float s=f.y-.020-(y-.05)*.55; float bar=min(abs(s)-.0075,abs(s-.026)-.0055); seam(c,max(bar,max(.030-y,y-.088)),uS[1],fz-Y_*.55,step(.018,abs(f.x))); seam(c,f.y+.052+.25*(y-.05),uS[1],fz+Y_*.25,1.);
    float lz=f.y; if(abs(f.x+.002)<.0195&&lz>.038&&lz<.112&&n.y>.25){ float k=abs(fract((lz-.040)/.0145)-.5)*.0145-.0036,w=aa(fz); c=mix(uS[0]*.86,vec3(1.),on(k,w)); c=mix(c,uK[3],ln(k,.0004+.3*w,w)*.6); } return c; }
  if(part<6.5){ vec3 c=uS[2]; seam(c,abs(y-.0165-.020*pow(clamp((f.y-.115)/.075,0.,1.),2.))-.0032,uS[1],Y_,1.); return c; }
  if(part<7.5){ float t=smoothstep(uH[4].x,uH[4].y,uv.y); return mix(uH[0],uH[1],t); }
  if(part<8.5) return uH[3]; return uS[1];
}
`;
// Fitted jersey in bind space. Keep the original print coordinates and bend the
// normals by the same depth gradient for both lighting and the ink outline.
// One material-space profile for the surface, its normals, and ink.
// Round the seam at the sternum so opposite gradients meet smoothly.
const PROFILE = /* glsl */`
// Give deeper sizes more fabric across each curve, so they transition
// gently into the centre and side seams. Shared by lighting and shape.
float panelGrade(float d) {
  return smoothstep(.053,.070,d)+smoothstep(.070,.101,d);
}
uniform float uSpacing;
// x = retained projection, y = compression, z = upper panel height,
// w = vertical offset from the support to the turn of the front panel.
// Shared between the colour, outline and skin passes.
uniform vec4 uBand;
// Outer radius, lower and upper runout, transverse stretch. The same
// dimensions are used by the contact mesh and the material normals.
uniform vec4 uPanelSpan;
uniform vec2 uContour;
float panelCentre(float grade) { return .078+.003*grade+uSpacing; }
vec2 panelUV(vec2 xy, float grade, float rest) {
  rest-=uBand.w;
  vec2 span=vec2(uPanelSpan.x,xy.y<rest ? uPanelSpan.y : uPanelSpan.z);
  return (vec2(length(vec2(xy.x,.018)),xy.y)-vec2(panelCentre(grade),rest))/span;
}
`;
const FIT = /* glsl */`
${PROFILE}
${SOFT_VERTEX}
attribute vec4 aDrape;
uniform vec3 uSweat;
uniform float uBreath;
uniform vec3 uCloth;
uniform vec4 uHem; // ride, signed grip, draw, airborne exposure
uniform vec2 uTug;
uniform vec4 uCut; // waist width and depth, hip ease, quad volume
uniform float uProjection, uSeatSize;
uniform vec4 uSeat; // vertical L/R, lateral, front/back travel in metres
uniform float uRest;
uniform float uDrift;
uniform vec2 uSupport; // local left and right support travel in metres
uniform vec2 uFit; // added front depth and height of the fullest section, metres
vec2 knitMotion=vec2(0.);
// The rib cage and upper arm are separate meshes. Use one space for
// both, including the interpolated matrices during slow motion or seeking.
vec3 socket=vec3(0.);
void shoulderFold(inout vec3 p){
  float ax=abs(position.x);
  bool liner=aX.x==29. && aT.w>63.5;
  bool strap=aX.x>=28. && aX.x<=30.;
  if((aX.x!=20. && !strap) || uRest<=0. || ax<.063 || ax>.355 || position.y<1.20) return;
  vec3 up=vec3(uB[9].y,uB[10].y,uB[11].y);
  vec3 fwd=vec3(uB[9].z,uB[10].z,uB[11].z);
  vec3 across=vec3(uB[9].x,uB[10].x,uB[11].x)*sign(position.x);
  vec3 arm=position.x>0.?vec3(uB[21].x,uB[22].x,uB[23].x):-vec3(uB[42].x,uB[43].x,uB[44].x);
  float scale2=1./max(.001,dot(up,up));
  vec2 axis=vec2(dot(up,arm),dot(fwd,arm))*sqrt(scale2/max(.001,dot(arm,arm)));
  float raised=smoothstep(-.54,.96,axis.x);
  if(raised<=0.)return;
  // Track the same-side clavicle, with the long fold sweeping towards
  // the elbow. A forward reach opens a different angle than a high block.
  vec3 ribs=vec3(uB[9].w,uB[10].w,uB[11].w);
  vec3 shelf=position.x>0.?vec3(uB[120].w,uB[121].w,uB[122].w):vec3(uB[123].w,uB[124].w,uB[125].w);
  if(strap){
    float tension=smoothstep(.21,.98,raised)*smoothstep(.063,.112,ax);
    float strapLift=tension*smoothstep(1.311,1.39,position.y);
    float outer=smoothstep(.083,.144,ax);
    p-=across*(.013*strapLift);
    p-=up*((.011+.033*outer)*strapLift);
    p-=fwd*(.020*strapLift*outer*smoothstep(-.018,.047,position.z));
    if(!liner)return;
  }
  vec3 v=p-mix(ribs,shelf,.69);
  vec2 yz=vec2(dot(v,up),dot(v,fwd))*scale2-vec2(1.337,.005);
  vec2 tilt=normalize(vec2(1.,.63*axis.y));
  yz=mat2(tilt.x,-tilt.y,tilt.y,tilt.x)*yz;
  socket=vec3(yz,raised);
  if(liner)return;
  // Narrow the side of the shoulder as the arm rises. Keep the anterior
  // and posterior folds, drawing in only the floor of the hollow.
  float side=dot(v,across)*scale2;
  float raise=smoothstep(.13,.99,raised);
  float wall=smoothstep(.092,.143,side);
  float h=yz.x,z=yz.y+.24*h;
  vec2 q=vec2((z-.01)/.039,(h-.009)/.075);
  float hollow=max(0.,1.-dot(q,q));
  float root=1.-smoothstep(.041,.149,abs(h-.031));
  p-=across*(raise*wall*(.024*hollow*hollow+.018*root*smoothstep(.142,.19,side)));
}
void fitJersey(inout vec3 p,inout vec3 n){
  // Pin the cloth near the side of the neckline or the shorts seam.
  // Keep the opposite side fixed, including the leg beneath the hem.
  if (abs(uTug.x)>.0001 && aX.x>=28. && aX.x<=30. && position.z>.01) {
    float d=length((position.xy-vec2(sign(uTug.x)*.057,1.384))/vec2(.155,.162));
    float k=abs(uTug.x)*(1.-smoothstep(.04,1.,d))*smoothstep(.01,.065,position.z);
    p.z+=k*.043;
    p.y+=k*.012;
    p.x+=sign(uTug.x)*k*.008;
  }
  if (abs(uTug.y)>.0001 && aX.x==21. && position.y>.67) {
    float side=sign(uTug.y);
    float k=abs(uTug.y)*smoothstep(.046,.164,position.x*side)*(1.-smoothstep(.74,.92,position.y));
    p.x+=side*k*.023;
    p.y-=k*.034;
    p.z+=k*.005;
  }
  float pull=aDrape.w==1.?uCloth.x:aDrape.w==2.?uCloth.y:uCloth.z;
  p+=aDrape.xyz*pull;
  // Circumferential rib expansion under the jersey, vanishing at
  // collar, armholes and waist. Fabric, trim and print move as one.
  if (aX.x>=28. && aX.x<=30. && position.y>1.02) {
    float h=(position.y-1.222)/.202;
    float rib=max(0.,1.-h*h);
    float k=uBreath*rib*rib;
    vec2 swell=vec2(.027,.058);
    p.xz+=position.xz*swell*k;
    p.y+=.005*k*smoothstep(-.08,.105,position.z);
    n.y+=dot(n.xz,position.xz*swell)*uBreath*4.*h*rib/.202;
    n.xz/=1.+swell*k;
    n=normalize(n);
  }
  // Tension travels down the side seam under the raised arm.
  if(aX.x>=28. && aX.x<=30. && position.y<1.26){
    float side=smoothstep(-.13,.13,position.x);
    float lift=1.-mix(uCloth.y,uCloth.x,side);
    float loose=1.-smoothstep(.98,1.26,position.y);
    float seam=smoothstep(.018,.142,abs(position.x));
    // The lower panel overlaps the shorts, even in a standing overhead pose.
    // Only an airborne attack or block draws it above the waistband.
    float rise=uHem.x;
    float edge=loose*(1.-smoothstep(.95,1.12,position.y));
    float grip=abs(uHem.y)*smoothstep(.01,.08,position.z);
    float dx=(position.x-.095*sign(uHem.y))/.116;
    float pinch=grip*edge*pow(max(0.,1.-dx*dx),2.);
    p.y+=loose*(lift*(.009+.039*seam*rise)+.064*rise)-edge*.024;
    p.y-=pinch*(.006+.039*uHem.z);
    p.z+=pinch*(.028+.007*uHem.z);
    p.x+=pinch*sign(uHem.y)*.009;
    p.xz+=position.xz*(edge*(.062-.126*rise+.12*pinch*uHem.z));
    // Cloth trails the left and right shoulders. Tension straightens
    // the bias folds along the raised side. Taper into the turned hem.
    float bias=uCloth.x-uCloth.y;
    float bow=uCloth.z-1.;
    float slant=13.+39.*bias;
    float phase=(position.y-1.)*55.+position.x*(slant+64.*position.x)-4.*lift+2.4*bow
               -seam*position.z*(18.+110.*position.z);
    float fold=.0074*(1.-.38*uSweat.y*seam)*(.32+.68*seam)*loose*smoothstep(.942,1.02,position.y)
               *clamp(1.-2.1*lift-.45*rise,.28,1.18);
    p.xz+=position.xz*(fold*7.*sin(phase));
    n=normalize(n-fold*cos(phase)*vec3(slant+128.*position.x,55.,0.));
    // The free edge drifts away from the hips. Pulling one side taut
    // transfers the slack to the other. Pin both layers at the grip.
    float freeEdge=edge*(1.-pinch)*(1.-.42*uSweat.y);
    float wave=sin(25.*position.x+11.*position.z-3.5*bow+2.6*bias);
    float air=clamp(abs(bow)+.52*abs(bias),0.,.8);
    p.xz+=position.xz*freeEdge*(.013+.068*air)*(.67+.55*wave);
    p.y+=freeEdge*(.002+.009*air)*(wave-.23);
  }
  if(aDrape.w==3.) {
    float raised=1.-mix(uCloth.y,uCloth.x,smoothstep(-.14,.14,position.x));
    p.y+=raised*.105*(1.-smoothstep(.89,1.19,position.y));
  }
  // Move the fabric panel with its support. Keep collar, side seams,
  // back, hem and printed trim in their original bind coordinates.
  if(uRest>0. && aX.x>=28. && aX.x<=30.) {
    float y=position.y;
    float mask=(1.-smoothstep(.075,.154,abs(position.x)))*smoothstep(.035,.101,position.z);
    mask*=smoothstep(1.066,1.219,y)*(1.-smoothstep(1.286,1.40,y));
    // Same partition of unity as the two auxiliary bones in athlete.py.
    float side=smoothstep(-.062,.062,position.x);
    float travel=mix(uSupport.y,uSupport.x,side);
    knitMotion=vec2(uDrift,travel)*mask;
    p.xy+=knitMotion;
    n=normalize(n+vec3(0.,travel*mask*3.*n.z,0.));
  }
  // The same three C1 curves shape the skin, shorts and shirt. Apply
  // the inverse transpose to normals so the ink follows each turn.
  if(uRest>0. && position.y>.53 && position.y<1.26 &&
     (aX.x<=2. || aX.x==10. || aX.x==20. || aX.x==21. || (aX.x>=28. && aX.x<=30.))) {
    vec3 span=vec3(.193,.168,.136);
    vec3 h=(position.y-vec3(1.063,.811,.677))/span;
    vec3 w=max(vec3(0.),1.-h*h);
    vec3 slope=-4.*h*w/span;
    vec3 sx=vec3(-uCut.x,uCut.z,.68*uCut.w);
    vec3 sz=vec3(-uCut.y,.84*uCut.z,uCut.w);
    // Return gently inside the short hem, with room above the kneepad.
    float cuff=(position.y-.686)/.104;
    float rim=max(0.,1.-cuff*cuff);
    vec2 trim=vec2(.040,.023);
    // Grow the whole seat from the upper thigh through the belt.
    // Pelvis width is a separate slider. Keep jersey and shorts together.
    float pelvis=(position.y-.811)/.186;
    float turn=max(0.,1.-pelvis*pelvis);
    vec2 fullness=vec2(.090,.055)*uSeatSize;
    vec2 scale=1.+vec2(dot(sx,w*w),dot(sz,w*w))-trim*rim*rim+fullness*turn*turn;
    p.xz+=position.xz*(scale-1.);
    n.xz/=scale;
    n.y-=dot(n.xz*position.xz,vec2(dot(sx,slope),dot(sz,slope))+trim*(4.*cuff*rim/.104)-fullness*(4.*pelvis*turn/.186));
    n=normalize(n);
  }
  ${REAR_PANEL}
  if(uFit.x<=0. || (aX.x!=1. && (aX.x<28. || aX.x>30.)) || position.z<=.015) return;
  float d=uFit.x*smoothstep(.015,.065,position.z);
  if(uRest>0.) {
    // Use the bind height throughout. The two supports above have already
    // moved these vertices. Moving the peak again used to double the lift.
    d*=uBand.x;
    float grade=panelGrade(uFit.x);
    vec2 uv=panelUV(position.xy,grade,uRest);
    // One continuous sheet across the two supports. The inner knit
    // spans the gap with horizontal tangents at both ends. The old
    // independent caps hid the print behind a second silhouette.
    float centre=panelCentre(grade);
    float width2=centre*centre-.018*.018;
    float bridge=max(0.,1.-position.x*position.x/width2);
    // Keep the transfer flat. Ease the return into the waist below it.
    // The cubic preserves both slopes across the join.
    float fold=clamp(-uv.y/.57,0.,1.);
    float sag=.26-.055*grade+.274*fold*fold*(3.-2.*fold);
    // The centre transfer spans the supported front. Avoid inflating
    // the ink as the panel draws back towards the rib cage.
    sag*=mix(1.,1./uBand.x,.75);
    float cover=1.-sag*bridge*bridge;
    float outer=max(0.,uv.x);
    float t=outer*outer+uv.y*uv.y, a=max(0.,1.-t);
    // Extra cloth around the lower turn, pinned at the apex, side
    // boundary and waist. Its value and first derivative vanish where
    // it joins the upper panel. Mirror this term in panelDepth for IK.
    float upper=max(0.,uv.y),lower=min(0.,uv.y);
    // Compression spreads the upper turn towards the shoulder. The
    // lower edge returns earlier, without a sharp line at the band.
    vec2 lift=vec2(1.22-.16*uBand.y, .45+.22*uBand.y);
    float cap=1.+t*(1.40+1.15*t+1.13*lower*lower)-lift.x*upper*upper-lift.y*lower*lower;
    // Additional lower runout is a smooth, round turn, not a deeper
    // copy of the old apex. Keep its first derivative zero at rest.
    float extra=smoothstep(.111,.177,uFit.x);
    // The base knit already rounds over the ribs. Grade the *slope*
    // into the collar rather than stacking a second crown on that cut.
    // A taut band draws more cloth up. In a loose fit carry it through
    // the lower return. Both terms vanish at the broadest section.
    float roll=1.76-.99*uBand.y;
    float fall=roll*(.48+1.20*upper)*(1.-upper*upper);
    cap+=extra*((.31-fall)*upper*upper+lower*lower*(1.91+7.0*lower*lower));
    cap+=dot(uContour,vec2(upper*upper,lower*lower));
    float base=max(0.,1.-lower*lower);
    float turn=base*(1.+lower*lower);
    float turn4=turn*turn; turn4*=turn4;
    float turn2=turn*turn;
    float tuck=base*base*turn2*turn*mix(turn2,1.,extra);
    p.z+=d*a*a*cap*cover*tuck;
    float h=uv.y<0. ? uPanelSpan.y : uPanelSpan.z;
    // Analytical negative gradient for both the fill and the ink pass.
    vec2 slope=vec2(1.40+2.30*t+1.13*lower*lower);
    slope.y+=uv.y>0.?-lift.x:1.13*t-lift.y;
    float draw=roll*(.48+1.80*upper-(.96+3.0*upper)*upper*upper);
    slope.y+=extra*(uv.y>0.?.31-draw:1.91+14.*lower*lower);
    slope.y+=uv.y>0.?uContour.x:uContour.y;
    vec2 gradient=2.*d*a*cover*(2.*cap-a*slope)*vec2(outer,uv.y)/vec2(uPanelSpan.x,h);
    gradient.x*=position.x/length(vec2(position.x,.018));
    gradient.x-=d*a*a*cap*4.*sag*bridge*position.x/width2;
    gradient.y-=d*a*a*cap*bridge*bridge*(.274*6./(.57*h))*mix(1.,1./uBand.x,.75)*fold*(1.-fold);
    gradient*=tuck;
    float edge=mix(turn4*(turn+5.*base*lower*lower),turn2*(turn+3.*base*lower*lower),extra);
    gradient.y+=d*a*a*cap*cover*(4.*lower*base*edge/h);
    n.xy+=n.z*gradient;
    float b=max(0.,1.-uv.y*uv.y);
    float expand=uPanelSpan.w*smoothstep(.026,.085,position.z);
    p.x+=position.x*expand*b*b;
    n.x/=1.+expand*b*b;
    n.y+=n.x*position.x*expand*4.*uv.y*b/h;
    n=normalize(n);
    if(aX.x>=28. && aX.x<=30.){
      vec2 before=p.xy;
      softFit(p,n);
      knitMotion+=p.xy-before;
    }
    return;
  }
  float span=position.y<uFit.y ? .190 : .151;
  float x=position.x/.156, y=(position.y-uFit.y)/span;
  float a=max(0.,1.-x*x), b=max(0.,1.-y*y);
  float crossFit=.81+3.95*x*x, panel=a*a*crossFit;
  float slope=(4.*x*a*crossFit-7.90*x*a*a)/.156;
  p.z+=d*b*b*panel;
  n=normalize(n+n.z*d*vec3(slope*b*b,4.*y*b*panel/span,0.));
}
`;
// The two mesh passes have different attributes in aT.w (finger vs lock).
// Compile out the unused deformation, including its dynamic uniform lookups.
const DEFORM = /* glsl */`
#ifdef HAIR_PASS
const bool hair=true;
uniform vec4 uCap;
vec3 deform(inout vec3 n){
  vec3 p=tuft(position);
  if(uCap.z>0.&&aX.x==7.&&position.y>1.57){
    vec3 root=vec3(0.,1.506,-.008);
    vec3 local=p-root;
    float seat=uCap.z-.032*local.z;
    float weight=smoothstep(seat-.040,seat+.012,local.y);
    // Preserve tied hair exiting the back opening. Clamp the crown as
    // the loose strands move, with a soft transition under the band.
    float tail=smoothstep(.082,.144,-local.z)*(1.-smoothstep(.196,.239,local.y));
    if(aJ.x>=27.5)tail=max(tail,1.-smoothstep(-.07,.022,local.z));
    weight*=1.-tail;
    float t=max(.0,(local.y-seat)/.123);
    if(uCap.w>.0){
      local.y-=weight*max(.0,local.y-seat-.072)*.72;
      local.y=min(local.y,seat+.114+tail*.22);
    }
    float cover=uCap.w>.0?sqrt(max(.09,1.-.8*min(t*t,1.))):1.;
    if(uCap.w<.0)weight*=1.-smoothstep(seat+.036,seat+.063,local.y);
    vec2 cap=uCap.xy*cover;
    float r=length(local.xz/cap);
    local.xz*=mix(1.,1./max(1.,r),weight);
    p=root+local;
  }
  return skinP(p);
}
#else
const bool hair=false;
${STREET_GEOMETRY}
vec3 deform(inout vec3 n){
  vec3 p=position;
  fing(p,n);
  p+=n*((aX.x>9.5&&aX.x<10.5?-1.:1.)*aX.w*.0118*uBuild/255.);
  fitJersey(p,n);
#ifdef CIVIL
  streetFit(p,n,aX.x);
#endif
  p=skinP(p);
  shoulderFold(p);
#if defined(KIT_INK) && !defined(CIVIL)
  // A printed transfer stretches less than loose fabric. Measure after
  // skinning so adjacent rows share one tangent through the rib bend.
  // Only UVs use the view ray. Never change the garment's silhouette.
  if(uRest>0. && (aX.x==28. || aX.x==29.) && position.z>.03 && aT.w<=63.5){
    vec4 b0=mix(uB[6],uB[9],.34);
    vec4 b1=mix(uB[7],uB[10],.34);
    vec4 b2=mix(uB[8],uB[11],.34);
    vec3 up=vec3(b0.y,b1.y,b2.y);
    float scale=length(up);
    up/=scale;
    vec3 face=normalize(cross(vec3(b0.x,b1.x,b2.x),up));
    mat3 ribs=mat3(cross(up,face),up,face);
    vec4 anchor=vec4(0.,1.184,.128+.53*uFit.x*uBand.x,1.);
    vec3 centre=vec3(dot(b0,anchor),dot(b1,anchor),dot(b2,anchor));
    vec3 ray=normalize((cameraPosition-centre)*ribs);
    vec3 local=(p-centre)*ribs/scale;
    vec2 target=anchor.xy+local.xy-ray.xy*local.z/max(.29,ray.z);
    float load=min(1.,uVolume[10].y);
    float height=target.y-1.227;
    target.y+=.009+load*(.44*min(height,0.)-.019+.025*smoothstep(1.212,1.309,target.y));
    target.x*=mix(1.,.963,load);
    float weight=(1.-smoothstep(.122,.171,abs(position.x)))*smoothstep(.03,.065,position.z);
    knitMotion=mix(knitMotion,target-position.xy,weight*.91*smoothstep(.105,.30,ray.z));
  }
#endif
  // Resolve the final millimetres in world space, after the interpolated
  // rib and shoulder pivots. Keep a smooth pressure patch on a dive.
  if(p.y<.022 && uRest>0. && aX.x>=28. && aX.x<=30. && position.y>1.02){
    // Keep the knit above the projected shadow plane. The quadratic
    // turns tangent to the court and leaves the untouched slope at 22 mm.
    float u=clamp((p.y+.008)/.030,0.,1.);
    p.y=.007+.015*u*u;
  }
  return p;
}
#endif
// Grazing angles can put a shirt fold and the surface beneath it
// within one depth sample. Give the outer fabric priority there.
float waistBias(){
#ifdef CIVIL
  return 0.;
#endif
  if(hair || aX.x!=21. || uRest<=0.) return 0.;
  return .013*smoothstep(.889,.950,position.y);
}
`;
const VERT = /* glsl */`
#define KIT_INK
${SKIN}
${FIT}
${SMEAR}
attribute vec4 aJ2,aW2; vec3 skinS(vec3 n){ vec3 r=vec3(0.); for(int k=0;k<4;k++){ float w=aW2[k]; if(w<.002) continue; int i=int(aJ2[k]+.5)*3; r+=w*vec3(dot(uB[i].xyz,n),dot(uB[i+1].xyz,n),dot(uB[i+2].xyz,n)); } return normalize(r); }
uniform float uBuild; varying vec3 vN, vW, vBind, vN0, vT; varying float vDye; varying vec3 vSocket; varying vec2 vUv; varying vec4 vX;
${DEFORM}
${FOLD_INK}
void main(){ foldInk(); vec3 n0=aN.xyz/127.; vN0=n0; vec3 nf=n0; vec3 p=deform(nf); vN=skinS(nf); p=smear(p,vN); vW=p; vBind=position; vUv=uv; // Hair needs its tangent. On the body use the rib axis, including in
  // replays, so a head turn cannot reveal or hide the side of the shirt.
  vT=hair?skinN(aT.xyz/127.):normalize(vec3(uB[9].x,uB[10].x,uB[11].x));
  // The transfer is less elastic than the surrounding knit. Retain
  // its bend around the ribs while resisting local stretch on impact.
  // Keep the return's seam UVs and the back print unchanged.
  if((aX.x==28. || aX.x==29.) && aT.w<=63.5)vUv=position.xy+knitMotion;
  vSocket=socket; vDye=aT.w>63.5?1.:0.; vX=vec4(aX.x,aX.yzw/255.); gl_Position=put(p,aX.x>6.5&&aX.x<8.5?0.:aX.z*.06/255.+waistBias()); }`;
// One brush treatment for athletes and spectators, in head bind space.
export const HAIR_INK = /* glsl */`
      // Unroll a single ink drawing around the head in bind space. Take
      // derivatives before wrapping the back seam so mip levels agree.
      vec2 h=vec2(vBind.z+.011,vBind.x);
      float radius=length(h);
      // Offset the part and rake the strokes a little differently for
      // each cut. Lock them to the roots, never to the view vector.
      float rake=uParting.x+uParting.y*(y-1.69);
      float around=atan(h.y,h.x+.000001)*.15915494+.5+rake;
      vec2 roll=vec2(-h.y,h.x)*(.15915494/max(.0001,dot(h,h)));
      vec2 at=vec2(around,(1.80-y)/.36);
      vec3 mark=textureGrad(uHairCel,at,
        vec2(dot(roll,dFdx(h))+dFdx(rake),dFdx(at.y)),vec2(dot(roll,dFdy(h))+dFdy(rake),dFdy(at.y))).rgb;
      float cap=smoothstep(.038,.077,radius)*(1.-smoothstep(.179,.229,radius));
      // Below the crown, long tails and braids carry the pen on their
      // own curves. The sweep follows the lock even when it leaves the neck.
      float seed=vX.y,v=vUv.y;
      float s=mix(vUv.x,1.-vUv.x,step(.5,seed));
      float edge=clamp(fwidth(s)*.56,.002,.28);
      float tip=smoothstep(.05,.40,v)*(1.-smoothstep(.54,1.,v));
      float bend=s-.14-.18*seed-.96*(v-.56)*(v-.56);
      float brush=1.-smoothstep(-edge,edge,abs(bend)-.25*tip);
      float nib=1.-smoothstep(-edge,edge,abs(bend+.07)-.035*tip);
      float split=1.-smoothstep(-edge,edge,abs(bend-.47)-.122*tip);
      float depth=1.-smoothstep(.15,.68,vX.z);
      float tail=1.-cap*smoothstep(1.45,1.54,y);
      float weight=1.-smoothstep(.061,.27,edge);
      float shade=max(.48*depth,mix(mark.r*cap,.57+.22*brush-.23*split,tail));
      shade=max(shade,.44*brush*tip*weight*smoothstep(.57,.84,seed));
      vec3 base=alb*vec3(.985,.926,.908)+vec3(.037,.019,.032);
      float pale=smoothstep(.39,.69,base.g);
      vec3 shadow=base*vec3(.56,.49,.56)+vec3(.023,.011,.026);
      vec3 ink=base*vec3(.213,.153,.214)+vec3(.079,.035,.064);
      vec3 lightPaint=mix(base,uH[2],.44)+vec3(.086,.065,.041);
      lightPaint=mix(lightPaint,vec3(.99,.969,.91),.48*pale);
      float glint=mark.b*cap+tail*.15*split*weight*tip;
      c=mix(base,shadow,shade);
      c=mix(c,lightPaint,glint*(1.-.73*shade)*.87);
      float accent=max(mark.g*cap,nib*weight*tip*mix(.24,.75,tail));
      c=mix(c,ink,.84*accent);
`;

const FRAG = /* glsl */`
precision highp float;
${kitLight}
${PROFILE}
// Distance to the V and the armhole in pattern space. Shared by the
// binding and the soft contact shadow on either side of the cut.
float bindingDistance(float x,float y,float z){
  float front=smoothstep(-.025,.035,z);
  float v=mix(1.433+.24*x,1.315+2.05*x,front);
  float neck=mix(1.,.44,front)*abs(y-v);
  float pit=1.-smoothstep(.011,.084,abs(z-.008));
  float arm=.114+.19*length(vec2(y-1.377,.018))+.014*pit;
  float under=max(0.,1.313-.049*pit-y);
  return min(neck,length(vec2(x-arm,under)));
}
uniform float uDraw;
uniform sampler2D uDrawing, uHairCel;
uniform vec2 uParting;
uniform float uBrace;
uniform float uRest;
uniform vec3 uSweat;
uniform vec3 uCloth;
uniform vec4 uHem; // ride, signed grip, draw, airborne exposure
uniform vec2 uFit;
uniform vec3 uLight, uRim, uInkCol, uGlowCol, uUp, uFwd; uniform float uInk, uDim, uGlow, uFlash, uLit, uFade; uniform vec4 uHead;
varying vec2 vBrush;
varying vec3 vN, vW, vBind, vN0, vSm, vT; varying vec2 vUv; varying vec4 vX; varying float vDye; varying vec3 vSocket;
float h1_(float n){ return fract(sin(n*91.7)*43758.5); }
float n1_(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h1_(i),h1_(i+1.),f); }
#define CLOTH_PAINT
// The front of a top is one piece of stretched fabric. Draw the broad
// wash and the few broken tension lines in the pattern, not from triangle
// normals. Their anchors therefore follow the skinned cloth at every LOD.
// A tapered brush with an offset light edge, softened at screen distance.
float pleat(float t,float d,float width,float px){
  float tip=clamp(4.*t*(1.-t),0.,1.);
  float r=width*tip;
  float dark=1.-smoothstep(.0,r+px,abs(d));
  float lip=1.-smoothstep(.0,.58*r+px,abs(d-r*.83));
  return tip*(dark-.79*lip);
}
vec3 drape(vec3 dye,vec3 p,float px,float pull,float loose,float nl,float strength){
  float front=smoothstep(-.014,.074,p.z)*(1.-smoothstep(.142,.177,abs(p.x)));
  if(front*strength<.001||p.y<1.017||p.y>1.426)return dye;
  float grade=panelGrade(uFit.x),full=.5*grade,x=abs(p.x);
  vec2 uv=panelUV(p.xy,grade,uRest);
  float bias=p.x*clamp(uCloth.y-uCloth.x,-.35,.35);
  float y=p.y-.009*pull-.26*bias;
  // A continuous wash follows the lower turn. The narrowest point
  // moves with the cut, so there is no baked horizontal contour.
  float centre=panelCentre(grade);
  float snug=1.-.61*loose;
  float band=uBand.y;
  float arch=(length(vec2(p.x,.012))-.93*centre)/(.096+.003*grade);
  float arc=arch*arch;
  float inner=1.-smoothstep(.0,.87*centre,x);
  float outer=max(.0,uv.x);
  float depth=uv.y+.378-.61*outer*outer-.293*inner*snug+.077*band*(inner-.74)
             -.061*pull-1.55*bias;
  float w=clamp(px,.00075,.009);
  float fall=smoothstep(1.03,1.16,y);
  float edge=1.-smoothstep(-.086-6.*w,.070+6.*w,depth);
  float shadow=fall*mix(1.-smoothstep(-.31-4.*w,.29+4.*w,depth),edge,.31*snug);
  float dip=inner*snug*(1.-smoothstep(.07,.71,abs(uv.y-.08)));
  float lay=clamp(.6*(uCloth.z-1.)+2.5*abs(bias),0.,1.);
  float rib=1.-smoothstep(.04,.71,abs(uv.y+.08));
  float gutter=(1.-smoothstep(.008,.047,x))*rib;
  float turn=smoothstep(.065,.149,x);
  float light=smoothstep(-.51,.66,nl);
  float line=0.;
  if(w<.007){
    // Alternating, unequal strokes. Lift opens the axilla folds and
    // draws the lower tips towards the raised shoulder.
    float v=y-uRest+uBand.w,dir=p.x<.0?-1.:1.;
    float a=(x-.053)/.094;
    float b=(x-.088)/.059;
    float collar=(x-.014)/.077;
    line+=.54*pleat(collar,v-uBand.w-.055-.041*collar+.024*collar*collar-.009*dir-.013*pull,.006,w);
    line+=.65*pleat(a,v-.63*uBand.w-.026-.054*a*a-.006*dir-.012*pull*a,.008,w);
    line+=.47*pleat(b,v-.70*uBand.w-.014-.029*b-.007*dir-.015*pull*b,.006,w);
    float under=v+.074-.007*dir-.010*pull;
    float c=(x-.022)/.106;
    float d=(x-.048)/.080;
    line+=.65*pleat(c,under+.037-.056*c-.022*c*c,.008,w);
    line+=.40*pleat(d,under+.015-.068*d-.010*d*d,.006,w);
    float e=(x-.046)/.093;
    float hem=y-1.098-.013*dir-.009*(uCloth.z-1.);
    line+=(.53+.18*loose)*pleat(e,hem+.043-.075*e-.019*pull*e,.012,w);
    line+=.34*pleat(b,hem-.007-.041*b-.022*pull*b,.008,w);
    // Tension fans out from the side binding into the lower seam.
    float dart=(x-.064)/.081;
    line+=band*(.57*pleat(dart,v+.067-.039*dart-.017*dart*dart,.007,w)
          +.26*pleat(dart,v+.077-.038*dart-.005*dir,.005,w));
    // Taut jersey above the print. A hard cross-crease over the
    // upper turn reads like a second layer floating off the fabric.
    line*=1.-.80*smoothstep(.068,.167,uFit.x)*smoothstep(.006,.054,v);
    line*=1.-smoothstep(.0022,.007,w);
  }
  float value=shadow*(.73+.24*full-.12*loose+.065*band)+(.33+.15*full)*dip*(1.-shadow)*(1.-.38*band)
             +.74*line+.31*turn*(1.-.60*light);
  float facing=1.-smoothstep(.067,.87,(uv.y-.103)*(uv.y-.103)+arc*.87);
  float glaze=1.-smoothstep(.17,.68,abs(uv.y-.194)+.63*arc);
  // Deep dyes leave less room to darken a crease. Let the turned edge
  // catch a touch of the sky colour, fading it out on light cotton.
  float dark=1.-smoothstep(.10,.53,dot(dye,vec3(.25,.62,.13)));
  vec3 shade=dye*vec3(.674,.676,.793)+vec3(.004,.002,.009);
  shade-=dark*dye*vec3(.10,.098,.071);
  vec3 wash=mix(dye,shade,clamp(value,-.14,1.2));
  vec3 paper=dye*vec3(.944,.944,.988);
  wash=mix(wash,paper,.62*snug*(1.-shadow)*(1.-facing)*(1.-dip)*fall);
  wash+=(dye*.041+vec3(.017,.015,.026))*(.72*facing+.35*glaze)*(1.-shadow)*(.42+.58*light);
  wash+=dark*vec3(.059,.066,.083)*(.39*facing*(1.-shadow)-line);
  // The lower edge turns up towards the centre seam and the side
  // panel. A soft crescent reads in profile even on a dark jersey.
  float across=(x-.90*centre)/(.91*centre);
  float height=y-uRest+uBand.w+.048-.048*across*across;
  float taper=1.-smoothstep(.64,1.23,abs(across));
  float roll=taper*(1.-smoothstep(.006,.031+2.*w,abs(height)));
  float sky=taper*(1.-smoothstep(.010,.055,abs(height-.045)));
  wash*=1.-(.11+.07*band+.19*lay)*gutter-(.065+.086*dark)*roll;
  wash+=vec3(.018,.018,.025)*(.46+.83*dark)*sky;
  wash+=vec3(.015,.014,.022)*(.45+.91*dark)*rib*snug*(1.-smoothstep(.011,.054,abs(x-.074)));
  return mix(dye,wash,front*strength*smoothstep(1.017,1.058,y)*(1.-smoothstep(1.356,1.426,y)));
}
${COLOR}
uniform vec4 uSport[3];
void main(){
  gX=dFdx(vBind); gY=dFdy(vBind); float part=floor(vX.x+.5), px=max(length(dFdx(vBind)),length(dFdy(vBind)))*.75; vec3 N=normalize(vN), V=normalize(cameraPosition-vW); vec3 alb=dress(part,vBind,vN0,part==29. && vDye>.5?vBind.xy:vUv,px); bool hair=part>6.5&&part<7.5, skin=part<.5||(part>11.5&&part<20.5), inner=part>9.5&&part<10.5;
  float fr=1.-max(dot(N,V),0.), nl=dot(N,uLight), lit, sat, ax=abs(vBind.x), y=vBind.y; vec3 c; { float mx=max(alb.r,max(alb.g,alb.b)), mn=min(alb.r,min(alb.g,alb.b)); sat=(mx-mn)/max(mx,.001); }
#ifdef CIVIL
  if(part>=19.5){
    lit=smoothstep(-.14,.12,nl);
    c=streetPaint(part,vBind,nl,fr,clamp(px,.00045,.012));
  }else{
#endif
  if(hair && uDraw>.5){
    // A flat base, including the scalp between locks. Retain the coloured
    // ends of deliberately dip-dyed styles and the separate dyed streaks.
    float dip=1.-smoothstep(.7,.98,uH[4].y);
    float g=mix(.42, smoothstep(uH[4].x,uH[4].y,vUv.y),dip);
    alb=mix(mix(uH[0],uH[1],g),uH[5],step(.5,vDye));
    lit=smoothstep(-.14,.12,nl);
    c=alb;
  }else if(hair){ // fine strands, a colour that runs from root to tip, soft light between the locks and a sheen that wanders with the camera
    float cap=step(abs(vX.w-.0235),.006), jit=vX.y, along=vUv.y, u=vUv.x*(cap>.5?170.:5.)+jit*91., f1=n1_(u*2.3+along*.9), f2=n1_(u*7.1-along*1.3+17.), k1=1.-smoothstep(.30,.95,fwidth(u*2.3)), k2=1.-smoothstep(.30,.95,fwidth(u*7.1)), fine=.5+(f1-.5)*.70*k1+(f2-.5)*.60*k2;
    float g=smoothstep(uH[4].x,uH[4].y,along+(jit-.5)*.22+(fine-.5)*.12); vec3 b=mix(mix(uH[0],uH[1],g),uH[5],step(.5,vDye)); b*=.97+.06*jit; alb=b; b*=.91+.18*fine; float lum=dot(b,vec3(.3,.55,.15));
    float edge=(1.-smoothstep(.02,.20,min(vUv.x,1.-vUv.x)))*(1.-cap), occ=vX.z*(1.-.42*edge)*(.70+.30*smoothstep(.0,.16,along))*(1.-.12*cap); lit=smoothstep(-.45,.70,nl); vec3 dk=b*mix(mix(vec3(.46,.42,.64),vec3(.62,.62,.78),smoothstep(.10,.60,lum)),mix(vec3(.56,.38,.42),vec3(.80,.58,.46),smoothstep(.10,.60,lum)),smoothstep(-.02,.22,b.r-b.b)); occ*=1.-.30*smoothstep(.45,.85,lum)*(1.-fine); c=mix(dk,b*1.06,(.30+.70*lit)*(.32+.68*occ));
    vec3 T=normalize(vT-N*dot(vT,N)+1e-5), H=normalize(uLight*.9+V); float t1=dot(normalize(T+N*(.02+(fine-.5)*.55)),H), t2=dot(normalize(T+N*(-.16+(fine-.5)*.80)),H), up=smoothstep(-.05,.55,dot(N,H)); float s1=pow(max(1.-t1*t1,0.),26.), s2=pow(max(1.-t2*t2,0.),9.);
    c=mix(c,uH[2],min(1.,(s1*.21+s2*.065)*up*(.35+.65*occ)*(.65+.7*fine)*(1.-.45*cap))); float rm=pow(fr,2.6)*(.30+.70*smoothstep(-.15,.55,dot(N,uRim)))*(.35+.65*vX.z); c+=(mix(uH[2],vec3(.75,.86,1.),.45)-c)*rm*.21; c*=1.+.10*smoothstep(.55,1.,along)*vX.z; }
  else {
    if(part>.5&&part<2.5||part>10.5&&part<11.5) nl+=.085*(sin(vBind.x*43.+vBind.y*21.+1.4*sin(vBind.y*35.+vBind.z*17.))*.55+sin(vBind.y*57.-vBind.x*26.+vBind.z*33.)*.45); lit=skin?smoothstep(-.16,.44,nl):smoothstep(-.20,.46,nl);
    // Soft occlusion beneath the curved front panel and at the waist folds.
    if(part==1. && uFit.x>0.){
      float front=smoothstep(.02,.075,vBind.z)*(1.-smoothstep(.11,.16,ax));
      float bow=(ax-.052)/.085;
      float lower=(y-uFit.y+.088-.029*bow*bow)/.052;
      lit*=1.-front*min(.27,.08+3.*uFit.x)*exp(-lower*lower);
      float slack=smoothstep(.90,1.,y)*(1.-smoothstep(1.03,1.16,y));
      float crease=sin(88.*y+18.*vBind.x);
      lit*=1.-slack*.46*smoothstep(.05,.95,-crease);
      lit*=1.-.24*exp(-pow(abs(y-.895)/.010,2.));
      lit+=slack*.08*smoothstep(.6,1.,crease)*(1.-lit);
    }
    // shadows that clothes throw on the skin right below them
    float sw=px+.0035; if(skin&&part<19.5&&y>1.1) lit*=smoothstep(-sw,sw,ax-(uPat<3.5?.250:.286)-.008*sin(atan(vBind.y-1.383,vBind.z)*2.)); if(skin&&y>1.33&&ax<.125) lit=smoothstep(-.55,-.25,dot(uFwd,uLight))*(vBind.z>-.02?smoothstep(-sw,sw,1.4515+10.*ax*ax-y):1.); else if(skin&&part<19.5&&y<1.) lit*=smoothstep(-sw,sw,.664-y+.010*sin(atan(vBind.z,vBind.x-.09*sign(vBind.x))*2.)); if(inner) lit=0.;
    if(skin && y>1.38 && y<1.47 && ax<.08) {
      float edge=length(vec2(vBind.x/.074,(vBind.z+.008+.20*(y-1.42))/.0665));
      float shade=smoothstep(.62,1.,edge)*smoothstep(.0,.035,vBind.z);
      lit*=1.-shade;
      alb*=1.-shade*vec3(.37,.43,.45);
    }
    float white=(1.-smoothstep(.06,.15,sat))*smoothstep(.66,.88,max(alb.r,max(alb.g,alb.b))); vec3 sh=alb*vec3(.68,.62,.80); sh=mix(sh,alb*vec3(.76,.83,.965),white); if(skin) sh=alb*vec3(.925,.745,.735);
    // Two painted shadow values and short, body-anchored hatch marks.
    float cel=.34*smoothstep(.14,.24,lit)+.66*smoothstep(.52,.62,lit);
    lit=mix(lit,cel,skin?.18:.34);
    c=mix(sh,alb,lit);
    float pencil=dot(vBind,vec3(83.,-55.,37.));
    float grain=1.-smoothstep(.055,.13,abs(fract(pencil)-.5));
    c*=1.-grain*.098*(1.-smoothstep(.08,.38,fwidth(pencil)))*(1.-lit);
    if(part==1. && uFit.x>0.){
      // A broad cast shadow from the supported fabric, with side seams
      // and diagonal tension folds leading away from the waist.
      float panel=smoothstep(.01,.06,vBind.z)*(1.-smoothstep(.115,.17,ax));
      float bow=(ax-.052)/.085;
      float rise=y-uFit.y+.088-.029*bow*bow;
      float shade=exp(-rise*rise/.00125)*panel*smoothstep(.005,.058,uFit.x);
      float seam=sin(82.*y-32.*ax+vBind.z*25.);
      float fold=smoothstep(.055,.16,ax)*smoothstep(.88,.98,y)*(1.-smoothstep(1.08,1.22,y));
      c*=1.-vec3(.11,.10,.07)*shade-.14*fold*smoothstep(.12,.93,seam);
      c+=vec3(.06,.067,.08)*fold*smoothstep(.3,.88,-seam);
    }
    if(skin) c=mix(c,alb*vec3(1.03,.885,.845),(1.-abs(lit*2.-1.))*.45); float rim=smoothstep(.45,.98,fr)*smoothstep(-.05,.45,dot(N,uRim)); c=mix(c,min(c*1.20+.10,vec3(1.)),rim*(inner?0.:.80)); }
  if(uDraw>.5){
    // A palette per material, with light and folds anchored to the drawing.
    // Keep the painted shapes stable through the camera orbit.
    float aa7=clamp(fwidth(nl)*.58,.016,.13);
    float light=smoothstep(-.14-aa7,-.14+aa7,nl);
    float stroke=dot(vBind,vec3(47.,-79.,41.));
    float pencil=(1.-smoothstep(.03,.15,abs(fract(stroke)-.5)))*(1.-smoothstep(.16,.42,fwidth(stroke)));
    if(hair){
      ${HAIR_INK}
    }else if(skin){
      // Wide flat fields, a warm transition at the edge of the shadow,
      // and one broken accent instead of a specular lobe on each limb.
      float w=clamp(aa7,.034,.13);
      float side=nl+.044+.047*sin(32.*y-23.*ax+17.*vBind.z);
      float sun=smoothstep(-w,w,side);
      float core=1.-smoothstep(-.66-w,-.56+w,side);
      vec3 cool=uSkin*vec3(.72,.52,.50)+vec3(.027,.014,.033);
      vec3 mid=uSkin*vec3(.877,.713,.725)+vec3(.018,.008,.022);
      vec3 litSkin=uSkin*vec3(1.014,.985,.973);
      c=mix(mix(mid,cool,core),litSkin,sun);
      float edgeL=smoothstep(.77,.91,fr)*smoothstep(-.22,.41,dot(N,uRim));
      // A narrow dry accent at the terminator, away from the outline.
      float trim=(1.-smoothstep(.011,.048+w,abs(side+.040)))*sun;
      c*=1.-trim*vec3(.009,.079,.075);
      float muscle=y-1.426+.042*smoothstep(.17,.31,ax);
      float hairline=1.-smoothstep(.001,.004+px,abs(muscle-.011*sin(42.*ax)));
      float fade=smoothstep(.164,.20,ax)*(1.-smoothstep(.239,.294,ax));
      c+=vec3(.017,.022,.031)*fade*hairline*sun;
      if(uRest>0. && uSweat.x>.025 && y>1.16){
        float sheen=smoothstep(.955,.998,dot(N,normalize(uLight+V)));
        float zone=smoothstep(1.16,1.35,y)*(1.-smoothstep(.27,.48,ax));
        // A broad patch of flat neck normals must retain skin colour.
        float shine=(.13*edgeL+sheen*mix(.22,1.,smoothstep(.065,.153,ax)));
        c=mix(c,vec3(1.,.982,.953),.35*uSweat.x*shine*zone);
        float bead=length(vec2((ax-.154)/.004,(y-1.398+.004*sin(vBind.x*27.))/.006));
        c=mix(c,vec3(1.,.99,.95),zone*smoothstep(.37,.82,uSweat.x)*
          (1.-smoothstep(.18,1.+px*140.,bead))*(1.-smoothstep(.002,.006,px))*.8);
      }
      // Hatch only at the shadow turn. Avoid fine stripes on far figures.
      c*=1.-vec3(.105,.18,.22)*pencil*(1.-sun)*smoothstep(-.29,-.09,side)
        *smoothstep(.06,.15,ax)*(1.-smoothstep(.37,.52,ax));
      // Use a long taper along the outside of each leg and a small
      // brush of shade under the hem. Both stay pinned through a jump.
      if(uRest>0. && part==20.) {
        if(y>.214 && y<.844) {
          float a=clamp(px,.0008,.0065);
          float cuff=.772+.040*smoothstep(.042,.184,ax)-y;
          float t=clamp((y-.551)/.237,0.,1.);
          float high=smoothstep(.477,.56,y);
          float shin=clamp((y-.230)/.247,0.,1.);
          float legX=ax-mix(.114-.024*shin,.089+.017*t,high);
          float curve=vBind.z+.010+.34*legX+.01*sin(29.*y+vBind.x*7.);
          float inner=legX+.045+.01*high+.18*vBind.z;
          float shadow=1.-smoothstep(-a,a,min(curve,inner));
          float width=mix(.82,.92,high);
          vec3 leg=mix(litSkin,mid,width*shadow);
          float along=mix(shin,t,high);
          float tip=smoothstep(.084,.42,along)*(1.-smoothstep(.43,.79,along));
          float line=curve-.022-.017*along+.061*along*along;
          float nib=tip*(1.-smoothstep(.0008*tip,.0074*tip+a,abs(line)));
          leg=mix(leg,mid*vec3(.81,.69,.68),nib*smoothstep(.018,.053,legX)*.87);
          float dropShadow=1.-smoothstep(.009-a,.011+a,cuff+.07*vBind.z);
          leg=mix(leg,mid*.89,.61*dropShadow);
          float mask=smoothstep(.228,.265,y)*(1.-smoothstep(.803,.843,y));
          c=mix(c,leg,mask);
        }
        // A continuous curved shadow from the chin. Keep the bright skin
        // connected all the way across the V on an open collar.
        if(y>1.313 && ax<.104) {
          float a=clamp(px,.0008,.006);
          float x=vBind.x-.010;
          float arc=y-1.425-3.66*x*x-.13*x+.12*(vBind.z-.043);
          float dropShadow=smoothstep(-a,a,arc);
          float front=smoothstep(-.04,.029,vBind.z);
          float under=mix(.19+.57*smoothstep(1.414,1.469,y),dropShadow,front);
          vec3 neck=mix(litSkin,mid,under);
          neck*=1.-vec3(.056,.119,.107)*dropShadow*smoothstep(1.455,1.508,y);
          float weight=smoothstep(1.313,1.353,y)*(1.-smoothstep(.065,.104,ax));
          c=mix(c,neck,weight);
        }
        // One tapered brush stroke on each collarbone.
        if(y>1.337 && y<1.44 && vBind.z>.022) {
          float bone=y-1.379-.28*ax+.008*smoothstep(.028,.078,ax);
          float fade=smoothstep(.005,.029,ax)*(1.-smoothstep(.034,.075,ax));
          c*=1.-vec3(.069,.16,.17)*fade*(1.-smoothstep(.001,.0025+px,abs(bone)));
          c+=vec3(.026,.024,.027)*fade*(1.-smoothstep(.001,.005+px,abs(bone-.007)));
        }
        if(y>1.285 && y<1.465 && ax<.19){
          float d=bindingDistance(ax,y,vBind.z);
          float contact=1.-smoothstep(.002,.006+px,d);
          c*=1.-vec3(.09,.17,.19)*contact;
        }
      }
      // A matte cel for the whole hand, one warm shadow and a fine
      // turning edge. No individual glossy cylinders on curled fingers.
      if(ax>.535 && (part<.5 || part==12.)){
        float paper=smoothstep(.535,.565,ax);
        // Carry a single brush of shadow from the wrist across the
        // heel of the hand, fading before the knuckles.
        float a=clamp(px,.0007,.005);
        float heel=.614-ax+.37*vBind.z-5.*vBind.z*vBind.z;
        float margin=.016+vBind.z-.23*(ax-.600);
        float pad=smoothstep(-a,a,heel)*(1.-smoothstep(-a,a,margin));
        float underside=1.-smoothstep(-.72-aa7,-.39+aa7,nl);
        vec3 paint=mix(litSkin,mid,max(.64*pad,.27*underside));
        float detail=1.-smoothstep(.0016,.0046,px);
        if(vUv.y>.06) paint*=mix(vec3(1.),alb/max(uSkin,vec3(.01)),detail);
        c=mix(c,paint,paper);
      }
      // The shoulder and arm read as one painted shape. Keep the sweep
      // under the triceps long, and break the line at the crease of the pit.
      if(part==20. && uRest>0. && ax>.085 && ax<.372 && y>1.245){
        float a=clamp(px,.00065,.006);
        float upper=smoothstep(.086,.108,ax)*(1.-smoothstep(.332,.372,ax));
        float t=clamp((ax-.121)/.185,0.,1.);
        float bulge=t*(1.-t);
        // One shadow runs down from the binding and hooks under the elbow.
        float pit=1.-smoothstep(.018,.33,t);
        float edge=y-1.351-.086*vBind.z+.023*bulge-.011*pit;
        edge+=.006*smoothstep(.62,.94,t);
        float rim=1.-smoothstep(-a,a,edge);
        float t1=clamp((t-.04)/.28,0.,1.);
        float arc=edge-.014*(1.-t1)*(1.-t1)+.003*t1;
        float taper=4.*t1*(1.-t1);
        float stroke=1.-smoothstep(-a,a,abs(arc)-.0027*taper);
        vec3 plane=mix(litSkin,mid,rim);
        plane=mix(plane,mid*vec3(.74,.62,.65),stroke*taper*.81);
        // Release the old T-pose crescent as this arm lifts.
        plane=mix(plane,litSkin,smoothstep(.02,.74,vSocket.z)*(.96+.04*(1.-smoothstep(.07,.15,vSocket.x))));
        // A trace of reflected pink on the outside of the elbow.
        plane*=1.-vec3(.004,.065,.064)*smoothstep(.63,.90,t);
        c=mix(c,plane,upper);
      }
      // Short deltoid and triceps accents as the hitting elbow extends.
      float armX=vBind.x*sign(uBrace);
      float flex=abs(uBrace)*smoothstep(.16,.21,armX)*(1.-smoothstep(.31,.37,armX));
      flex*=smoothstep(1.28,1.34,y)*(1.-smoothstep(1.425,1.47,y));
      float edge=abs(nl+.33+.14*sin(armX*37.));
      c-=vec3(.17,.125,.10)*flex*(1.-smoothstep(.015,.12+aa7,edge));
      c+=vec3(.045,.04,.028)*flex*smoothstep(.4,.8,nl);
      float jaw=smoothstep(1.449,1.518,y)*(1.-smoothstep(.047,.081,ax));
      c*=mix(vec3(1.),vec3(.94,.83,.79),jaw);
    }else{
      // White knit takes a cool shadow. Saturated stripes keep their hue.
      float white=smoothstep(.69,.92,min(alb.r,min(alb.g,alb.b)));
      vec3 shade=mix(alb*vec3(.56,.52,.68)+vec3(.018,.011,.027),
        vec3(.714,.712,.792),white);
      c=mix(shade,alb,light);
      if(uRest>0. && part>=28. && part<=30.) {
        // A pair of original ink drawings on the flat pattern. Align the
        // shoulder and hem on both cuts and pull the tips of the creases
        // towards the raised arm, with the print pinned to the cloth.
        float back=step(vBind.z,0.);
        float side=1.-2.*back;
        float x=vBind.x*side;
        float lift=1.-mix(uCloth.y,uCloth.x,smoothstep(-.135,.135,vBind.x));
        float pull=clamp(4.2*lift,-1.,1.);
        float flank=smoothstep(.008,.074,abs(vBind.z));
        float slack=1.-smoothstep(1.02,1.34,y);
        float bias=uCloth.x-uCloth.y;
        float bow=uCloth.z-1.;
        float gather=slack*smoothstep(.008,.144,ax);
        float drag=.027*pull*gather+.029*bow*slack;
        float foldY=y-drag+.007*slack*sin(25.*vBind.x+11.*vBind.z-3.5*bow+2.6*bias);
        vec2 uv=vec2((x+.180+.038*side*bias*slack)/.36,(1.465-foldY)/.58);
        uv=clamp(uv,.001,.999);
        uv.x=.5*(back+uv.x);
        vec3 marks=texture2D(uDrawing,uv).rgb;
        float a=clamp(px,.001,.010);
        // One shadow shape for the pinch at the side. No radial lighting
        // across the shirt number or separate ribbons on individual ribs.
        float waist=smoothstep(.905,1.090,y)*(1.-smoothstep(1.127,1.325,y));
        float tuck=ax-.132+.036*waist+.009*side*smoothstep(-.090,.090,x)+.009*pull;
        float edge=smoothstep(-a-.012,a+.006,tuck+.007*waist*sin(33.*foldY+1.8*side));
        // Carry the folds around the side seam in pattern space. Keep
        // the binding still and open the crease below the raised arm.
        float z=vBind.z;
        // The knit is stretched over the upper front. The loose fabric
        // drawing belongs at the waist and on the back only. Fade all
        // three channels together, including the painted highlights.
        float taut=smoothstep(1.048,1.177,y+.027*pull)*smoothstep(-.075,-.008,z);
        marks*=1.-taut;
        float seam=smoothstep(.061,.125,ax)*(1.-smoothstep(.043,.109,abs(z)));
        float swing=foldY+.21*pull*z-.055*bias*vBind.x;
        float upper=swing-1.188+z*(.36-2.7*z);
        float lower=swing-1.031-z*(.41+2.2*z);
        float curl=swing-.976+z*(.18-3.5*z);
        float tuckTop=1.-smoothstep(-a,a,abs(upper)-.018*smoothstep(.008,.10,.11-abs(z)));
        float tuckLow=1.-smoothstep(-a,a,abs(lower)-.016*smoothstep(.0,.087,.11-abs(z-.017)));
        float gatherEdge=1.-smoothstep(.001,.009+a,abs(curl));
        float sideFold=(1.-.43*pull)*(.68*tuckTop+tuckLow+.72*gatherEdge);
        float looseShadow=mix(.46+.25*edge,.005+.14*edge,flank);
        float turn=1.-smoothstep(-.021,.098,z+.013*(1.-edge));
        float sideShadow=mix(looseShadow,.33*turn,taut);
        float falloff=1.-.25*pull*gather;
        float value=max(sideShadow,marks.r*falloff*flank);
        vec3 dye=mix(alb*.856+vec3(.085,.044,.071),alb*vec3(.993,.984,.979),white);
        dye=mix(dye,alb,.54*printCover);
        vec3 halfTone=mix(dye*vec3(.54,.52,.63)+vec3(.018,.008,.019),vec3(.683,.641,.718),white);
        vec3 paint=mix(dye,halfTone,clamp(value,0.,1.)*(1.-.57*printCover));
        vec3 ink=mix(halfTone*.54,vec3(.269,.16,.24),.23);
        float detail=1.-smoothstep(.0024,.008,px);
        paint=mix(paint,ink,.86*flank*marks.g*detail*(1.-.90*printCover));
        paint+=marks.b*flank*detail*(1.-printCover)*vec3(.075,.074,.081);
        float ridge=1.-smoothstep(.001,.009+a,abs(lower-.017));
        float rim=1.-smoothstep(.001,.005+a,abs(upper+.016));
        // The side insert shares part 30 with the collar and tape.
        // Apply the fold after its solid dye, below the armhole only.
        if(part==30.) {
          paint=dye*(.90+.09*smoothstep(-.045,.015,vBind.z));
          // Break the solid tape into a narrow faded lip and its return.
          // Accents end before the V point and the underside of the arm.
          float neckline=y-1.309-1.76*ax;
          float collar=smoothstep(.009,.031,ax)*(1.-smoothstep(.059,.084,ax));
          float facing=1.-smoothstep(.0004,.0038+a,abs(.51*neckline));
          float shoulder=1.-smoothstep(.001,.004+a,abs(ax-.124+.19*(y-1.418)));
          float lift=shoulder*smoothstep(1.323,1.408,y);
          paint+=vec3(.114,.086,.087)*detail*(lift+facing*collar*smoothstep(.043,.088,z));
          paint*=1.-.20*smoothstep(1.34,1.39,y)*(1.-smoothstep(-.010,.028,z));
        }else{
          float bottom=y-.939-.009*smoothstep(.11,.15,ax)+.002*sin(27.*x-1.3*side);
          float tape=min(abs(bottom),max(bindingDistance(ax,y,vBind.z),max(1.27-y,.09-ax)));
          paint=mix(paint,ink,(1.-smoothstep(.0003,.0022+a,tape))*.56);
          paint+=detail*vec3(.033,.031,.044)*(1.-smoothstep(.001,.003+a,abs(tape-.006)));
        }
        float sideKnit=seam*smoothstep(.928,.969,y)*(1.-smoothstep(1.206,1.255,y))*(1.-taut);
        paint*=1.-.24*sideKnit*sideFold;
        paint+=sideKnit*(.92-.26*pull)*detail*(ridge+.72*rim)*vec3(.072,.068,.081);
        c=drape(paint,vBind,a,pull,.0,nl,(1.-.87*printCover)*(.67+.33*taut));
      }
      if(part==31.){
        // Bent knit has one broad underside and two short pinches.
        float s=ax-.359;
        float z=vBind.z+.009;
        float aa=clamp(px,.00075,.009);
        float k=(y-1.382)*.48+.16*z;
        float d=abs(s+.015+k+.009*sin(36.*z));
        float e=abs(s-.012-k*.74);
        float turn=1.-smoothstep(.011,.045,abs(k+.6*z));
        float fold=(1.-smoothstep(.001,.006+aa,d))*turn;
        float line=1.-smoothstep(.0004,.0018+aa,e);
        vec3 litDye=alb*.72+vec3(.077,.061,.076);
        float taper=clamp(s/.178,0.,1.);
        float arc=y-1.365+.30*z-.030*taper*(1.-taper);
        float underside=1.-smoothstep(-aa,aa,arc);
        c=mix(litDye,shade,.85*max(underside,.85*fold));
        c*=1.-line*.43*smoothstep(.002,.031,-z);
        float ridge=abs(z+.021-.17*s+.74*s*s);
        float tip=smoothstep(.006,.046,s)*(1.-smoothstep(.072,.156,s));
        c+=vec3(.045,.049,.063)*tip*(1.-smoothstep(.001,.004+aa,ridge))
           *smoothstep(1.382,1.406,y);
        c*=1.-.22*(1.-smoothstep(.001,.0022+aa,abs(ax-.534)));
      }
      // Keep a simple plane along the thigh and anchor the waistband.
      if(uRest>0. && part==21. && y>.65) {
        float a=clamp(px,.0008,.007);
        vec3 indigo=alb*.55+vec3(.112,.101,.118);
        float curl=y-.833+3.9*(ax-.137)*(ax-.137)-.22*vBind.z;
        float reach=smoothstep(.052,.083,ax)*(1.-smoothstep(.114,.157,ax));
        float ink=1.-smoothstep(.0007,.003*reach+.0008+a,abs(curl));
        float insideLeg=ax-.048+.13*vBind.z-1.75*(y-.84)*(y-.84);
        float turn=y-.806+1.96*(ax-.113)*(ax-.113)+.105*vBind.z;
        float plane=min(insideLeg,turn)-.011*(1.-smoothstep(0.,.045,abs(insideLeg-turn)));
        float folded=1.-smoothstep(-a-.004,a+.004,plane);
        c=mix(indigo,shade,.69*folded);
        c*=1.-.38*ink*reach;
        c*=1.-.12*smoothstep(.88,.955,y);
        // A curved yoke and a split stripe wrap from the back onto
        // the outer thigh. Read the club colours in the same light as
        // the base fabric, including the alternate libero uniform.
        float seam=y-.783-.040*smoothstep(.042,.184,ax);
        float band=y-.879-.021*smoothstep(.024,.174,ax);
        float height=smoothstep(.798,.942,y);
        float inset=abs(vBind.z-.045+.049*height);
        float trim=smoothstep(.125,.161,ax)*(1.-smoothstep(.92,.952,y));
        float inside=inset-(.016+.018*height);
        float w=clamp(px,.0008,.008);
        vec3 tape=uK[1]*(.98-.22*folded);
        // Follow the piece across the seat. The back rises to the hips.
        // A folded yoke casts a narrow shadow with a broken rim of light.
        float rear=smoothstep(.030,.092,-vBind.z);
        float arch=band+rear*(.012-.014*smoothstep(.013,.118,ax));
        c*=1.-.21*smoothstep(-w,w,arch);
        float upperSeat=rear*(1.-smoothstep(.127,.16,ax));
        float yokeEdge=1.-smoothstep(.0004,.0021+w,abs(arch));
        c*=1.-.26*upperSeat*yokeEdge;
        float openArc=1.-smoothstep(.002,.021+w,abs(arch+.025));
        c+=vec3(.030,.026,.039)*openArc*upperSeat*smoothstep(.006,.058,ax);
        float underFold=seam-.017-.26*(ax-.103)-2.4*(ax-.094)*(ax-.094);
        float underside=(1.-smoothstep(-.014-w,.002+w,underFold))*upperSeat;
        c=mix(c,c*vec3(.65,.64,.78),underside);
        c+=vec3(.043,.041,.057)*upperSeat*reach*
           (1.-smoothstep(.001,.0032+w,abs(underFold-.004)));
        c=mix(c,tape,trim*(1.-smoothstep(-w,w,inside))*.93);
        c=mix(c,uK[0],trim*(1.-smoothstep(.001,.004+w,abs(inside-.007)))*.87);
        c+=vec3(.024,.027,.034)*(1.-smoothstep(.001,.003+w,abs(arch+.006)));
        // Only a fine, broken touch along the outside fold.
        float ridge=abs(y-.839+.15*vBind.z+2.4*(ax-.154)*(ax-.154));
        c+=vec3(.027,.024,.041)*reach*(1.-smoothstep(.001,.004+w,ridge));
        float bias=seam-.022-(ax-.112)*.47;
        float tension=smoothstep(.08,.135,ax)*(1.-smoothstep(.138,.184,ax));
        c*=1.-.23*tension*(1.-smoothstep(.001,.005+px,abs(bias)));
        float lip=1.-smoothstep(.001,.004+px,abs(seam));
        c*=1.-.21*lip;
        c+=.021*(1.-smoothstep(.001,.005+px,abs(seam-.005)))*reach;
        // One continuous surface under the moving shirt. The waistband
        // rises at the hip and dips into a shallow V at the front.
        // The lower panel settles at foot contact, leaving a fold to grasp.
        float waist=y-mix(1.066,.905,smoothstep(.0,.52,uHem.w))-.021*smoothstep(.006,.142,ax)+.008*smoothstep(.025,.093,vBind.z);
        float width=clamp(px,.0008,.006);
        float lift=1.-mix(uCloth.y,uCloth.x,smoothstep(-.13,.13,vBind.x));
        float sun=smoothstep(-.50,.63,nl);
        vec3 skinTone=uSkin*mix(vec3(.80,.52,.47),vec3(1.,.99,.97),sun);
        float hemShade=smoothstep(.009,.041,waist-.14*lift);
        skinTone*=mix(vec3(1.),vec3(.84,.62,.61),hemShade*.68);
        vec2 centre=vec2(vBind.x/.005,(y-.947)/.008);
        skinTone*=1.-.36*(1.-smoothstep(.22,1.4,length(centre)))*step(.03,vBind.z);
        float piping=1.-smoothstep(.0002,.0029+width,abs(waist+.006));
        c=mix(c,tape,.70*piping);
        c=mix(c,skinTone,smoothstep(-width,width,waist));
        c*=1.-.39*(1.-smoothstep(.001,.004+width,abs(waist)));
        float hem=.909+.065*uHem.x+lift*(.009+.039*uHem.x)+.009*smoothstep(.035,.14,ax);
        c*=1.-.28*(1.-smoothstep(.003,.033+width,abs(y-hem)));
      }
      if(uRest<=0. && y>.91 && y<1.394 && ax<.20 && !(uPat>5.1 && uPat<5.5 && y>1.19)){
        // Tapered compression folds between the hem and the side seam.
        float tension=1.-mix(uCloth.y,uCloth.x,smoothstep(-.13,.13,vBind.x));
        vec2 h=vec2(ax,y-tension*ax*.67);
        float u=h.y-.96-.31*ax, v=h.y-1.126+.53*ax;
        float m1=abs(u+.012*sin(ax*24.))-.005*max(0.,1.-abs(ax-.094)*13.);
        float m2=abs(v-.014*sin(ax*22.))-.008*max(0.,1.-abs(ax-.12)*11.);
        float m3=abs(y-1.208-.42*ax)-.006*max(0.,1.-abs(ax-.102)*21.);
        float fold=min(min(m1,m2),m3);
        float mask=1.-smoothstep(-px,px+.0005,fold);
        c=mix(c,shade*.92,mask*.67);
        c+=.060*max(0.,1.-abs(u-.008)*171.)*smoothstep(.05,.10,ax);
        c*=1.-.122*pencil*mask;
        // Two irregular shaded wedges, swept from the side seam. The point
        // follows the raised shoulder rather than sliding across the print.
        float reach=clamp((ax-.028)/.115,0.,1.);
        float foldY=h.y-1.035-(.39+.27*sign(vBind.x))*ax+.012*sin(21.*ax);
        float sweep=foldY+.009*reach;
        float width=.025*reach*reach;
        float feather=clamp(px,.0007,.011);
        float paint=(1.-smoothstep(width-feather,width+feather,abs(sweep)))*
          smoothstep(0.,.32,reach)*(1.-smoothstep(.129,.163,ax))*(1.-printCover);
        c=mix(c,shade*.89,.76*paint);
        c*=1.-.34*paint*(1.-smoothstep(.0004,.0019+feather,abs(sweep+width*.70)));
        c+=vec3(.056,.061,.077)*paint*smoothstep(.009,.016,sweep);
      }
    }
    // Leave the underside of the silhouette a little of the pen colour.
    c=mix(c,vec3(.221,.118,.192),smoothstep(.87,.985,fr)*(hair?0.:.087));
  }
  // A glancing view catches the overlapping fabric. Let the arm on
  // this side pull it into view. Use the same gate for both surfaces.
  float sideView=dot(vT,V)*sign(vBind.x);
  float stretch=1.-mix(uCloth.y,uCloth.x,step(0.,vBind.x));
  float peek=smoothstep(.55,.955,sideView)*(.26+.74*smoothstep(-.08,.12,stretch));
  peek*=1.-smoothstep(.003,.008,px);
  // Single-layer knit filters the colour underneath. Keep an opaque
  // depth pass so the far sleeve and the court cannot bleed through.
  // The binding, print area and doubled hem stay dense.
  if(part==28. || part==29.){
    // A tonal athletic liner under the knit. The shoulder bands join
    // higher on the back. Both layers follow the same bind coordinates.
    float aa=clamp(px*1.4,.004,.027);
    float back=1.-smoothstep(-.04,.04,vBind.z);
    float yoke=smoothstep(1.32,1.454,y);
    float band=abs(ax-mix(.096,.037+.033*yoke,back))-mix(.018,.032-.01*yoke,back);
    float strap=1.-smoothstep(-aa,aa,band);
    float top=mix(1.311+.042*smoothstep(.03,.11,ax),1.304+.093*(1.-smoothstep(.007,.125,ax)),back);
    float under=smoothstep(1.158-aa,1.166+aa,y)*max(strap,1.-smoothstep(top-aa,top+aa,y));
    float dye=dot(alb,vec3(.30,.56,.14));
    float through=smoothstep(-.26,.72,-nl)*(.55+.45*smoothstep(-.45,.34,-dot(V,uLight)));
    float thin=smoothstep(.906,.992,y)*(1.-printCover)*(.16+.84*dye);
    float reveal=thin*(.088+.115*through)*(1.-uDraw*.82);
    vec3 base=mix(uSkin*(.66+.27*dye),vec3(.34,.37,.48),under);
    c=mix(c,base,reveal);
    c+=vec3(.98,.92,.81)*thin*through*(.04+.05*dye)*(1.-.82*uDraw);
    if(uSweat.y>.025){
      // Work in pattern coordinates. A continuous wicking front grows
      // out from the neck, shoulder blades and side panels, never the print.
      float wet=uSweat.y, x=vBind.x;
      float edge=.011*sin(88.*x+7.*y)+.005*sin(152.*y+65.*x)+.004*sin(149.*x-98.*y)
                +.0024*sin(313.*x+151.*y)*sin(117.*x-223.*y);
      float upper=length(vec2(x*.86,y-mix(1.361,1.423,back)));
      float pit=length(vec2((ax-.173)*1.39,y-1.268+.27*x));
      float spine=length(vec2((x+.009*sin(32.*y))*1.97,(y-1.28)*.45))+.24*(1.-back);
      float dist=min(upper-.038,min(pit-.026,spine+.014))+edge;
      float dampArea=1.-smoothstep(.139*wet-.016,.139*wet+.013,dist);
      float edgeWick=1.-smoothstep(.139*wet-.05,.139*wet+.033,dist);
      float ink=mix(dampArea,edgeWick,.49)*smoothstep(.02,.46,wet)*(1.-.90*printCover);
      c*=1.-ink*mix(vec3(.37,.346,.293),vec3(.247,.188,.133),dye);
      float glint=smoothstep(.79,.998,dot(N,normalize(V+uLight)));
      c+=ink*(.027+.094*glint)*vec3(.70,.82,1.)*(.55+.45*dye);
    }
  }
  if(part==30. && vDye>.5){
    float lip=smoothstep(.043,.101,vBind.z);
    c=mix(vec3(.073,.077,.135),uK[2]*.74,.48+.42*lip);
  }
  // The return under the strap sits in the same warm half-shadow as
  // the upper arm. The little contact line follows the actual cut edge.
  if(part==29. && vDye>.5) {
    float w=clamp(fwidth(vUv.x),.012,.115);
    float seam=1.-smoothstep(.016-w,.039+w,vUv.x);
    float occlusion=smoothstep(.0,.21,vUv.x);
    vec3 tone=mix(vec3(.83,.651,.625),vec3(.903,.758,.731),occlusion);
    alb=uSkin;
    c=mix(alb*tone,vec3(.30,.135,.178),.81*seam);
  }
  // Shoulder, upper arm and the small return beneath the piping share
  // the same moving creases. The light gap separates the two folds.
  if(uRest>0. && (part==20. || (part==29. && vDye>.5)) && y>1.22 && ax>.064 && ax<.352) {
    float z=vBind.z, a=clamp(px,.0007,.005);
    float h=vSocket.x,f=vSocket.y,open=smoothstep(.12,.965,vSocket.z);
    float reach=smoothstep(.075,.135,ax)*(1.-smoothstep(.285,.341,ax));
    float lift=smoothstep(.5,1.,vSocket.z);
    float u=clamp((h+.056)/(.116+.049*lift),0.,1.);
    // Lead into the arm from the chest. A broken warm accent at the
    // insertion and a softer, shorter shadow across the back fold.
    float ridge=.073-.135*u+.075*u*u;
    float front=f-ridge;
    float taper=smoothstep(.18,.40,u)*(1.-smoothstep(.40,.78,u));
    float edge=1.-smoothstep(.0001,.0018+a,abs(front));
    float shadow=smoothstep(-.041,-.011,front)*(1.-smoothstep(-.004,.010+a,front));
    float sweep=h-.005+.23*f-6.0*f*f;
    float lower=smoothstep(-.049,-.005,f)*(1.-smoothstep(-.005,.032,f));
    float shade=(1.-smoothstep(.0,.031,abs(sweep)))*lower;
    float crease=(1.-smoothstep(.0003,.0036+a,abs(sweep)))*lower;
    float hollow=(1.-smoothstep(.003,.045,abs(h-.018)))*(1.-smoothstep(.008,.054,abs(f-.005)));
    vec3 lightTone=uSkin*vec3(1.014,.985,.973);
    vec3 midTone=uSkin*vec3(.877,.713,.725)+vec3(.018,.008,.022);
    vec3 paint=mix(lightTone,midTone,.46*shadow*taper+.34*shade+.30*hollow);
    paint*=1.-vec3(.19,.29,.30)*(.31*crease+edge*taper);
    c=mix(c,paint,reach*open*smoothstep(-.106,-.045,h)*(1.-smoothstep(.071,.138,h)));
    float frontBand=smoothstep(-.055,-.025,z)*(1.-smoothstep(.144,.175,ax));
    float side=frontBand*(1.-smoothstep(1.341,1.387,y));
    float d=y-1.293-.27*z-4.20*z*max(0.,z)-.012*stretch;
    d+=.0045*step(28.,part)*smoothstep(.002,.047,z);
    d=mix(d,h+.062-.36*f-2.3*f*f,open);
    float tape=1.-smoothstep(-a,a,d);
    float thread=1.-smoothstep(.0002,.0011+a,abs(d+.0035));
    vec3 lining=mix(uK[2]*.54,vec3(.106,.111,.194),.49);
    vec3 tint=mix(c,uSkin*vec3(.986,.941,.894),.84*smoothstep(.019,.069,z));
    float turn=z-.024-4.3*(y-1.316)*(y-1.316)+.17*(y-1.316);
    float brush=1.-smoothstep(.0004,.0022+a,abs(turn));
    float tip=smoothstep(1.286,1.315,y)*(1.-smoothstep(1.326,1.364,y));
    tint*=1.-vec3(.22,.32,.35)*tip*brush*(1.-smoothstep(.01,.45,vSocket.z));
    tint*=1.-vec3(.13,.21,.20)*(1.-smoothstep(.0,.011,abs(d)));
    c=mix(c,tint,peek*side*(1.-vSocket.z*.86));
    float bias=1.-smoothstep(.0005,.008+a,abs(d-.001));
    c*=1.-.15*bias*side;
    float inset=part==29.?smoothstep(0.,.145,vUv.x):1.;
    lining*=.71+.29*inset;
    c=mix(c,lining+thread*vec3(.069,.074,.082)*inset,tape*side);
  }
#ifdef CIVIL
  }
#endif
  // Both street outfits and club kits use the same anatomical panels.
  // Accessory pigment stays in bind coordinates through a dive or jump.
  if(part>=19.5){
    bool shoe=part==32. || part==33.&&y<.17 || part==26.;
    bool pad=part==25. || part==21.&&y<.60;
    bool band=(part==31.||part==20.)&&ax>.471&&ax<.537&&y>1.18;
    vec4 dye=shoe?uSport[0]:pad?uSport[1]:band?uSport[2]:vec4(0.);
    if(dye.a>0.){
      float z=vBind.z;
      float stripe=shoe?z-.53*y-.035:pad?y-.537+abs(ax-.103)*.54:ax-.519;
      float width=shoe?.006:pad?.004:.002;
      float mark=abs(stripe);
      if(dye.a>1.5)mark=min(mark,abs(stripe+(band?.010:.017)));
      float a=clamp(px*.57,.0004,.005);
      float light=.49+.51*smoothstep(-.20,.12,nl);
      vec3 thread=mix(dye.rgb,vec3(1.,.81,.44),.80);
      vec3 paint=mix(dye.rgb,thread,1.-smoothstep(width-a,width+a,mark));
      if(shoe&&part==26.)paint=mix(dye.rgb,vec3(.94),.81);
      c=mix(c,paint*light,.88);
    }
  }
  // The floor blocks the fill light under the loaded jersey. Give the
  // contact patch a short, cool return even on a white uniform.
  if(part>=28. && part<=30. && vW.y<.105){
    float floorShade=1.-smoothstep(.006,.105,vW.y);
    c*=1.-vec3(.215,.189,.143)*floorShade-vec3(.16,.136,.096)*floorShade*floorShade;
  }
  c=hallTint(c,vW);
  { float l=dot(c,vec3(.3,.55,.15)); c=mix(c,mix(vec3(l),vec3(1.),.62)*vec3(.93,.985,1.),uDim*(1.-uLit)); } c=mix(c,uGlowCol,uGlow*smoothstep(.50,.90,fr)*.85);
  if(uInk>.001){ float l=dot(alb,vec3(.3,.55,.15)), k=smoothstep(.40,.44,l*(.72+.28*smoothstep(.40,.60,lit))); vec3 ic=vec3(k); if(!hair&&sat>.55&&alb.r>.5) ic=uInkCol; c=mix(c,ic,uInk); }
  if(part==28. && dot(vBrush,vBrush)>.001){
    vec2 dir=normalize(vBrush);
    float back=smoothstep(-.09,.70,-dot(vN0.yz,dir));
    float ink=length(vBrush)*smoothstep(.48,.90,fr)*(.24+.76*back);
    // Broken dry-brush lines follow the weave at grazing angles. Soften
    // high frequencies as players recede, with no random frame noise.
    float grain=dot(vBind.yz,vec2(-dir.y,dir.x))*101.+vBind.x*16.;
    float pen=max(0.,sin(grain*6.283+.65*sin(grain*2.)));
    float tint=mix(.18,.68*pen*pen,1.-smoothstep(.0018,.006,px));
    c=mix(c,.78*c+vec3(.22,.224,.238),ink*(.72+tint));
  }
  if(vSm.x>.02&&!hair){ // ink strokes along the way she came
    float k=vSm.y*150.+vSm.z*38., id=floor(k), f=abs(fract(k)-.5), r0=h1_(id), al=vBind.y*9.+vBind.x*5.+r0*17.; float on_=step(.63,r0)*smoothstep(.34,.16,f)*smoothstep(.25,.75,fract(al))*smoothstep(1.,.80,fract(al)); c=mix(c,c*vec3(.30,.18,.20),on_*min(1.,vSm.x*1.2)*.85); }
  c=mix(c,vec3(1.),uFlash); gl_FragColor=vec4(c,uFade);
}`;
// contour: the same shape turned inside out and grown by a hair; its colour comes from what it surrounds
const OVERT = /* glsl */`
${SKIN}
${FIT}
${SMEAR}
uniform vec2 uRes; uniform float uDpr, uWide, uBuild; varying vec3 vBind, vN; varying vec2 vUv; varying vec4 vX;
${DEFORM}
${FOLD_INK}
void main(){ foldInk(); vec3 n0=aN.xyz/127.; vec3 nf=n0; vec3 p=deform(nf), n=skinN(nf); p=smear(p,n); vec4 c=projectionMatrix*viewMatrix*vec4(p,1.); vec4 q=projectionMatrix*viewMatrix*vec4(p+n*.02,1.); vec2 d=(q.xy*c.w-c.xy*q.w)*uRes; float l=length(d); d=l>1e-4?d/l:vec2(0.);
  float px=clamp(uRes.y*.0021*uWide*projectionMatrix[1][1]*.42/max(c.w*.22,.30),.72*uDpr,2.6*uDpr); // Pen pressure follows the contour instead of jittering in screen space.
  float pressure=dot(position,vec3(34.,59.,22.));
  float penWidth=px;
  px*=clamp(.79-.32*d.y+.18*sin(pressure)+.10*sin(pressure*2.3),.32,1.27);
  if(!hair && aX.x>=20. && aX.x<=33.){
    float nib=.69-.33*d.y+.17*sin(dot(position,vec3(25.,56.,26.)));
    px=penWidth*mix(nib,.70,.22*abs(d.x));
  }
  // Use one continuous pen across wrist, web and digits. Lift it on
  // upper edges and tips and bear down a little under the palm.
  if(!hair && aX.x<.5 && abs(position.x)>.535) {
    float digit=aT.w>.5 && aT.w<5.5?1.:0.;
    float nib=.56-.115*digit-.19*d.y+.09*sin(pressure*2.);
    if(aT.w>4.5 && aT.w<5.5) nib*=mix(.38,1.,smoothstep(.008,.033,uv.x*.16));
    px=mix(px,penWidth*nib,smoothstep(.535,.588,abs(position.x)));
  }
  if(!hair && aX.x>=28. && aX.x<=30.) px*=aX.x==30.?.58:.98;
  if(dot(vBrush,vBrush)>.001){
    float back=smoothstep(-.09,.70,-dot(n0.yz,normalize(vBrush)));
    vBrush*=.23+.77*back;
    px*=1.-.57*length(vBrush);
  }
  // The folded return is nearly edge-on. A full-width extruded
  // stroke turns its inside faces into black spikes along the leg.
  if(!hair && aX.x==21. && position.y>.65)
    px*=.26+.74*smoothstep(.0,.029,position.y-.779-.040*smoothstep(.042,.184,abs(position.x)));
  // A hidden return on the thigh folds back inside the shorts.
  // Recess its ink in depth only. Keep the silhouette in screen space,
  // even with the legs crossed or a hard crease at the edge of the cuff.
  float lip=!hair && aX.x==20. ? .061*smoothstep(.60,.72,position.y)*(1.-smoothstep(.82,.90,position.y)) : 0.;
  // At a grazing angle the near half of the cloth can silhouette
  // against the *same* printed sheet. Recess that back-face stroke
  // by the span between the supports. Leave the hem, straps, armhole
  // and actual screen-space silhouette in place.
  if(!hair && uRest>0. && aX.x==28.){
    float w=smoothstep(.046,.096,position.z)*(1.-smoothstep(.075,.133,abs(position.x)));
    lip+=.164*w*smoothstep(1.073,1.16,position.y)*(1.-smoothstep(1.31,1.37,position.y));
  }
  if(!hair && aX.x==20. && socket.z>0.) {
    // Recess the cap's hidden edge inside the painted shoulder.
    lip+=.024*socket.z*(1.-smoothstep(.026,.120,abs(socket.x)));
  }
  px*=hair?(aX.x<7.5?.17+.21*aX.w/255.:.9*(aX.y<150.?clamp(uRes.y*projectionMatrix[1][1]/max(.001,c.w)*.0016/uDpr,.0,1.):1.)):aX.y/255.;
  vec4 g=put(p,hair?.010:.004+waistBias()+lip+aX.z*.06/255.+(aX.y<8.?.02:.004));
  g.xy+=d/uRes*px*2.*g.w;
  vN=n0; vBind=position; vUv=uv; vX=vec4(aX.x,aX.yzw/255.); gl_Position=g;
}`;
const OFRAG = /* glsl */`precision highp float; varying vec2 vBrush; uniform float uGlow,uInk,uFade; uniform vec3 uGlowCol; varying vec3 vBind, vN; varying vec2 vUv; varying vec4 vX;
${COLOR}
void main(){ gX=gY=vec3(.0008); float pt=floor(vX.x+.5);
#ifdef CIVIL
  // The varsity binding folds inward at the old V collar, armholes and hem.
  // Keep those hidden returns out of the ink pass when a new cut is worn.
  if(pt==30.||(pt>=28.&&pt<=29.&&((vBind.y>1.26&&abs(vBind.x)<.137)||vBind.y<.96)))discard;
  if(pt>=28.&&pt<=29.&&vBind.y>1.274&&abs(vBind.x)>.112&&foreSkin(vBind,pt)>-.002)discard;
  if(pt==31.||pt==24.&&vBind.y>.195||pt==33.&&vBind.y>.195)discard;
  if(pt==20.&&((vBind.y>1.22&&abs(vBind.x)<.231)||vBind.y<.226||abs(vBind.x)>.51))discard;
#endif
  vec3 a=pt>.5&&pt<1.5?mix(uK[0],uK[2],.35):dress(pt,vBind,vN,pt>=28.?vBind.xy:vUv,.001); vec3 c=pt>6.5&&pt<7.5?a*mix(vec3(.40,.34,.46),vec3(.66,.62,.74),smoothstep(.25,.80,dot(a,vec3(.3,.55,.15)))):mix(a*a*vec3(.52,.46,.52),vec3(.20,.11,.17),.42); if(pt<.5 && abs(vBind.x)>.535) c=mix(vec3(.394,.178,.168),c,.31);
  if(pt==7.)c=mix(a*.42,vec3(.153,.062,.100),.46);
  if(pt>=20.&&pt<=33.) c=mix(c,vec3(.184,.112,.164),pt==20.?.57:.65);
  c=mix(c,a*.84+.16,.67*length(vBrush));
  c=mix(c,vec3(.05,.03,.06),uInk); gl_FragColor=vec4(mix(c,uGlowCol,min(uGlow*1.1,.85)),uFade); }`;

// ---- the face ----
const FVERT = /* glsl */`
${SKIN}
attribute vec3 aB; uniform float uLift; varying vec3 vN, vW, vBind; varying vec2 vUv; varying float vPart, vDeep;
void main(){ vec3 p=skinP(position); vN=skinN(aN.xyz/127.); vW=p; vBind=aB; vUv=uv; vPart=aX.x; vDeep=position.z; float b=aX.x>9.5&&aX.x<10.5?-.010:aX.x>6.5&&aX.x<9.5?-.0012:aX.x>10.5||abs(aX.x-4.)<.5?.0045:aX.x>2.5&&aX.x<3.5?.030*smoothstep(1.480,1.440,position.y):0.; gl_Position=put(p,b-uLift); }`;
export const FFRAG = /* glsl */`
precision highp float;
${kitLight}
uniform float uDraw; uniform sampler2D uInkT, uHS; uniform vec3 uLight, uRim, uInkCol, uGlowCol, uLash, uBrow, uI0, uI1, uI2; uniform float uInk, uDim, uGlow, uFlash, uLit, uFade, uTime, uOver; uniform vec4 uFx, uEP, uHSr, uEy; uniform vec2 uLook; uniform float uXe;
#ifdef IN_STANDS
varying vec3 uSkin, uFwd, uUp, vStripe;
uniform float uPaint;
varying vec2 uSh;
varying float uMO;
#else
${FRINGE}
uniform vec3 uSkin, uFwd, uUp;
uniform vec4 uCap;
uniform vec3 uSweat;
uniform vec4 uMark;
uniform vec2 uPigment;
uniform vec4 uFeatures;
uniform float uRest;
uniform vec2 uSh;
uniform float uMO;
#endif
varying vec3 vN, vW, vBind; varying vec2 vUv; varying float vPart, vDeep;
float on(float d,float px){ return 1.-smoothstep(-px,px,d); }
vec3 sparkle(vec2 q,float r,float k){ vec2 a=abs(q); return vec3(on(pow(a.x,.55)+pow(a.y,.55)-pow(r,.55),k)); }
#ifndef IN_STANDS
// A tapered stroke in the lid's own UV chart. Both edges follow the
// existing morphs so the ink closes with the lids, including in profile.
float flick(vec2 p,vec2 a,vec2 b,float width,float bow,float aa){
  vec2 tangent=b-a;
  float t=clamp(dot(p-a,tangent)/dot(tangent,tangent),0.,1.);
  vec2 d=p-a-t*tangent;
  d.y+=bow*t*(1.-t);
  float w=width*(1.-t*t);
  return on(length(d)-w,aa)*(1.-smoothstep(.82,1.,t));
}
#endif
void main(){
  vec2 penAA=fwidth(vUv);
  vec2 shadeAt=vBind.xy;
  #ifndef IN_STANDS
    // The atlas is in bind space. Move only its fringe shadow and
    // fade that motion at the edges, well inside this player's tile.
    vec2 drift=browFlow(.52);
    drift.x+=.017*uDraft.x;
    drift.y+=.009*uHairLift+.009*max(0.,-uDraft.y)+.009*(uDraft.z+uDraft.w);
    shadeAt-=drift*.61*(1.-smoothstep(.068,.098,abs(vBind.x)))
      *smoothstep(1.54,1.585,vBind.y)*(1.-smoothstep(1.62,1.69,vBind.y));
  #endif
  float part=floor(vPart+.5), px=max(length(dFdx(vBind.xy)),length(dFdy(vBind.xy)))*.75; vec4 ink=texture2D(uInkT,vUv); vec2 iq=(vUv-.5)/.25; float iw=length(fwidth(iq))*.75, hsv=texture2D(uHS,vec2(0.,1.)+vec2(1.,-1.)*(shadeAt-uHSr.xy)*uHSr.zw).r, uw=min(fwidth(vUv.x)*18.3+.004,.42); vec3 N=normalize(vN), V=normalize(cameraPosition-vW), c; float al=1., ax=abs(vBind.x), y=vBind.y;
  float shut=vBind.x<0.?uSh.x:uSh.y; if(part>4.5&&part<6.5&&shut>.86) discard;
  if(part<3.5){ // skin
    vec3 alb=uSkin; float front=smoothstep(.03,.075,vBind.z)*step(part,.5); float bl=exp(-pow((ax-.053)/.0165,2.)-pow((y-1.5405)/.0085,2.))*front; alb=mix(alb,alb*vec3(1.,.77,.76),clamp(bl*(.13+uFx.x*.60),0.,.9)); alb=mix(alb,alb*vec3(1.,.86,.84),exp(-pow((ax-.050)/.027,2.)-pow((y-1.545)/.018,2.))*front*.16); alb=mix(alb,alb*vec3(1.,.74,.74),exp(-pow(ax/.0125,2.)-pow((y-1.5030)/.0052,2.))*front*.12); alb=mix(alb,alb*vec3(1.,.88,.86),exp(-pow(ax/.010,2.)-pow((y-1.541)/.010,2.))*front*.5);
    if(uFx.x>.45){ float s=(ax-.053)+(y-1.541)*.55; float h=abs(fract(s/.0062)-.5)*.0062-.0006; alb=mix(alb,alb*vec3(.93,.52,.52),on(max(h,max(abs(ax-.053)-.0125,abs(y-1.541)-.0042)),px)*smoothstep(.45,.7,uFx.x)*front); }
    vec3 lc=alb*alb*vec3(.60,.34,.36); if(front>.5){ float ex=ax-.0495, cy=1.6012-19.*ex*ex+.050*ex; alb=mix(alb,alb*vec3(.86,.62,.60),on(max(abs(y-cy)-.00042*(1.-smoothstep(.008,.021,abs(ex))),abs(ex)-.0205),px)*.80*(1.-smoothstep(.25,.70,shut))); // nose and lips are drawn with a few strokes
      vec2 nq=vec2(vBind.x+.0004,y-1.5382); float nd=max(max(-nq.x-.0030-nq.y*.45,nq.x*1.0+nq.y*.9-.0006),max(-.0024-nq.y,nq.y-.0040-nq.x*.6)); alb=mix(alb,alb*vec3(.93,.745,.725),on(nd,px*1.5+.0011)*.85); float my=1.5049+.0006*smoothstep(.003,.0125,ax), md=max(abs(y-my)-.00062-.0002*smoothstep(.006,.012,ax),ax-.0131); alb=mix(alb,lc,on(md,px)*.92); alb=mix(alb,alb*vec3(.95,.80,.79),on(max(abs(y-1.4985)-.0004,ax-.0040),px)*.6); }
    if(part>.5&&part<1.5){ float e=length((vec2(vBind.z+.020,y-1.565))/vec2(.0165,.024)); alb=mix(alb,alb*vec3(.93,.76,.74),on((e-.62)*.02,px)*step(.104,ax)); }
    float nl=dot(N,uLight); vec3 f=normalize(vec3(0.)+uFwd); vec3 fr_=cross(uUp,f), q_=normalize(vec3(vBind.x/.070,(y-1.570)*.30/.10,max(vBind.z,.02)/.085)); float fl=dot(q_.x*fr_+q_.y*uUp+q_.z*f,uLight); nl=mix(nl,fl*.62+.20,front*.94); float lit=smoothstep(-.14,.44,nl); if(part>2.5) lit=smoothstep(-.55,-.25,dot(uFwd,uLight))*smoothstep(-px-.0035,px+.0035,1.4515+10.*ax*ax-y); if(part<.5&&vBind.z<.085) lit*=on(1.468-y,px*2.+.004); if(part<.5) lit*=1.-.51*(1.-smoothstep(.22-px*42.,.78+px*42.,1.-hsv));
    float gl=uFx.y*smoothstep(1.525,1.640,y)*front; vec3 sh=alb*vec3(.930,.760,.750); c=mix(sh,alb,lit); c=mix(c,alb*vec3(1.03,.895,.860),(1.-abs(lit*2.-1.))*.45); c=mix(c,c*vec3(.56,.58,.78),gl); if(gl>.02){ float h=abs(fract(vBind.x/.0085)-.5)*.0085-.00055; c=mix(c,vec3(.25,.24,.42),on(max(h,1.592+.012*sin(vBind.x*160.)-y),px)*uFx.y*.55); }
    float fr=1.-max(dot(N,V),0.); c=mix(c,c*vec3(.97,.86,.85),smoothstep(.45,.95,fr)*.55); c=mix(c,min(c*1.18+.10,vec3(1.)),smoothstep(.50,.98,fr)*smoothstep(-.05,.4,dot(N,uRim))*.60);
    if(uDraw>.5){
      float tone=smoothstep(.10,.15,lit);
      c=mix(alb*vec3(.896,.645,.653),alb*vec3(1.026,.997,.977),tone);
      float blush=1.-smoothstep(.006,.037,length(vec2(ax-.059,(y-1.548)*1.7)));
      #ifdef IN_STANDS
      c=mix(c,vec3(.995,.477,.389),mix(.40,.105,step(.19,uEy.z))*blush*front);
      #else
      // A soft cast from the fringe and short tapered cheek accents.
      float fringe=1.-smoothstep(.27,.60,1.-hsv);
      float detailFace=1.-smoothstep(.0017,.0050,px);
      // Keep highlights in the drawing, with a single connected warm
      // shadow below the jaw. This avoids the polygon steps from lighting
      // the long triangles that join the head to the shirt.
      if(part>2.5){
        float jaw=1.454+.25*vBind.x+.24*abs(vBind.x+.014)-.35*(vBind.z-.034);
        float jawShade=smoothstep(-px-.0005,px+.0005,y-jaw);
        c=mix(alb,alb*vec3(.867,.675,.628),jawShade);
        c*=1.-vec3(.14,.21,.19)*on(abs(y-jaw)-.0014,px)*detailFace;
        float edge=y-1.451-.39*ax+.24*(vBind.z-.037);
        c*=1.-vec3(.094,.149,.122)*smoothstep(-px,px,edge)*jawShade;
      }else if(part<1.5 && part>.5){
        vec2 ear=vec2((vBind.z+.021)/.015,(y-1.565)/.023);
        float arch=length(ear);
        float curve=max(abs(arch-.65)-.069,-ear.y-.19+.30*ear.x);
        c=alb*vec3(.978,.94,.922);
        c*=1.-vec3(.20,.36,.34)*on(curve*.015,px)*detailFace;
      }else if(part<.5){
        vec3 base=alb*vec3(1.014,.985,.973);
        float temple=.022+.036*smoothstep(1.544,1.606,y)+.020*(1.-smoothstep(1.474,1.524,y));
        float turn=temple+.20*vBind.x-vBind.z;
        float sideShade=smoothstep(-px-.0004,px+.0004,turn);
        c=mix(base,base*vec3(.912,.749,.753),sideShade);
        // A wedge on the shadow side of the nose and a fine hooked nostril.
        vec2 n=vec2(vBind.x,y-1.538)*vec2(1.-.04*uFeatures.x,1.-.058*uFeatures.x);
        float wedge=max(abs(n.x-.0011+.18*n.y)+.68*abs(n.y)-.0036,n.y-.003);
        float hook=max(abs(n.y+.0026-.26*n.x-46.*n.x*n.x)-.00066,abs(n.x-.0001)-.0030);
        float tip=length((n-vec2(-.0018,.0046))*vec2(1.,.76));
        float facePen=front*detailFace;
        // Pigment follows the cheek, including the laugh and exertion
        // shapes. Fade to the flat cel at ordinary playing distances.
        if(uMark.z>.001){
          float beauty=length(vBind.xy-uMark.xy)-.00165*uMark.z;
          c=mix(c,vec3(.121,.049,.056),on(beauty,px)*facePen*.92);
        }
        if(uMark.w>.001){
          vec2 spot=vec2(ax,y)+vec2(.0,.0018)*sign(vBind.x);
          float d=min(length(spot-vec2(.046,1.544))-.00125,length(spot-vec2(.057,1.541))-.0017);
          d=min(d,min(length(spot-vec2(.066,1.545))-.0012,length(spot-vec2(.034,1.54))-.0011));
          d=min(d,length(spot-vec2(.050,1.536))-.0011);
          c=mix(c,c*vec3(.51,.31,.26),on(d,px)*facePen*.80*uMark.w);
        }
        c*=1.-vec3(.092,.185,.16)*on(wedge,px)*facePen;
        c=mix(c,vec3(.26,.102,.108),on(hook,px)*facePen*.89);
        c=mix(c,vec3(1.,.974,.901),on(tip-.0014,px)*facePen*.14);
        // Split lip line with a dry, lifted centre. The vertices part
        // with the mouth when she speaks or calls for the ball.
        float corner=smoothstep(.003,.013,ax);
        float lipEdge=y-1.5051-(.00052+.00039*uFeatures.y)*corner;
        float lipInk=max(abs(lipEdge)-.00062-uPigment.y*.00032-.00031*corner,ax-.0137-.006*uFeatures.z);
        float under=max(abs(y-1.4983-20.*ax*ax)-.00064,abs(vBind.x+.001)-.0054-.008*uFeatures.z);
        c=mix(c,vec3(.21,.089,.106)+vec3(.16,.028,.035)*uPigment.y,on(lipInk,px)*facePen*(.51+.48*smoothstep(.001,.005,ax)));
        float tintLip=1.-smoothstep(.002,.005,abs(lipEdge)+abs(ax)*.17);
        c=mix(c,vec3(.84,.246,.263),max(0.,uPigment.y)*tintLip*facePen*.35);
        c*=1.-vec3(.19,.37,.35)*on(under,px)*facePen;
      }
      c*=1.-vec3(.104,.186,.196)*fringe*front*smoothstep(1.575,1.613,y);
      // A single hooked shadow from each lid. Leave a sliver of bright
      // cheek underneath. Neither is lit by the stadium speculars.
      float lidX=(ax-.044)/.024;
      float lidY=y-1.582+.008*lidX*lidX-.003*lidX;
      float crescent=max(abs(lidY-.004)-.005*(1.-lidX*lidX),ax-.068);
      c*=1.-vec3(.057,.157,.156)*on(crescent,px)*front*detailFace;
      float dab=length(vec2(ax-.055,1.9*(y-1.548)+.28*(ax-.055)));
      c=mix(c,vec3(1.,.916,.787),on(dab-.0033,px)*front*detailFace*.45);
      vec2 p=vec2(ax-.056,y-1.544);
      float pen=p.x-.94*p.y+12.*p.y*p.y;
      float hatch=abs(fract(pen/.0052+.5)-.5)*.0052;
      float taper=smoothstep(.0,.021,abs(pen));
      float tick=max(hatch-.00064,abs(p.y-.16*p.x)-.0052+.004*taper);
      c=mix(c,c*vec3(.78,.40,.38),on(tick,px)*detailFace*front*(1.-taper)*(.32+.47*smoothstep(.20,.73,uFx.x))*(1.+.64*uPigment.x));
      // A diffuse flush rises with the expression, even on the darker palettes.
      c=mix(c,c*vec3(1.046,.82,.80),blush*front*(.27+.17*clamp(uFx.x,0.,1.))*(1.+uPigment.x));
      #endif
      #ifndef IN_STANDS
      // Work in the unposed facial coordinates. The lip colour stays
      // with the smile and parts with the mouth during a shout.
      if(uRest>0. && front>.0) {
        float detail=1.-smoothstep(.0028,.0075,px);
        if(uSweat.x>.045){
          float wet=uSweat.x;
          float flush=1.-smoothstep(.015,.05,abs(ax-.048)+.95*abs(y-1.535));
          c*=1.+wet*flush*vec3(.037,-.097,-.081);
          float glow=1.-smoothstep(.004,.040,abs(y-1.614)+.39*ax);
          c+=vec3(.127,.144,.147)*wet*glow*front;
          // The two temples shed at different rates. A droplet gathers
          // first, then accelerates, fading before the next cycle.
          float u=fract(uSweat.z*(vBind.x>0.?.241:.183)+.36*step(0.,vBind.x));
          float travel=smoothstep(.31,1.,u);
          vec2 r=vec2(ax-.081+.018*travel,y-1.588+.082*travel);
          float radius=.0026+.0013*wet;
          float bead=length(r*vec2(1.,.61+.21*(1.-travel)))/radius;
          float fade=detail*front*smoothstep(.16,.51,wet)*smoothstep(0.,.18,u)*(1.-smoothstep(.81,1.,u));
          float edge=1.-smoothstep(.8-px/radius,1.15+px/radius,bead);
          vec3 drop=mix(c*vec3(.71,.74,.83),vec3(.80,.91,.99),1.-smoothstep(.29,.95,bead));
          c=mix(c,drop,.82*fade*edge);
          c+=vec3(.38)*fade*(1.-smoothstep(.16,.64+px/radius,length(r/radius-vec2(.18,.40))));
        }
        float lip=y-1.505+.0008-.002*smoothstep(.003,.016,ax);
        float arc=length(vec2(ax/.018,lip/(lip>0.?.0049:.0061)));
        float tint=(1.-smoothstep(.46,1.17,arc))*front*detail;
        // Keep the drawn mouth line and let the lip pick up the complexion.
        c*=1.-vec3(.009,.084,.070)*tint;
      }
      #endif
      c*=1.-.20*gl;
    }
    if(uFx.w>.01){ vec2 s=vec2(vBind.x-.0775,y-1.600+.030*fract(uTime*.28)); float d=length(s*vec2(1.,s.y>0.?.48:1.))-.0070; vec3 sw=mix(vec3(.66,.87,.99),vec3(1.),on(length(s-vec2(-.0016,-.001))-.0018,px)); c=mix(c,mix(vec3(.16,.33,.55),sw,on(d+.0009+px*.4,px)),on(d,px)*uFx.w*front); }
  } else if(part<4.5) c=vec3(.50,.15,.19); else if(part>11.5&&part<12.5) c=vec3(.89,.426,.45); else if(part>10.5) c=vec3(1.,.976,.932);
  if(part>10.5||part>3.5&&part<4.5) c=mix(uSkin*uSkin*vec3(.52,.27,.30),c,smoothstep(.03,.16,uMO));
  if(part>=4.5 && part<5.5){
    c=mix(vec3(1.,.992,.96),vec3(.802,.799,.82),smoothstep(1.581-px,1.581+px,y));
  }else if(part>=5.5 && part<6.5){
    // Flat iris, lid shadow and one pin of white. Keep the gaze, pupil
    // response and the occasional expressive sparkle on their own tracks.
    vec2 q=iq/uEP.x;
    float r=length(q), k=iw/uEP.x;
    if(r>1.+k*2.) discard;
    float lid=q.y+.22*q.x*q.x;
    vec3 deep=uI0*.49;
    c=mix(uI1,deep,smoothstep(.09-k,.09+k,lid));
    c=mix(c,uI2,.48*(1.-smoothstep(-.49-k,-.49+k,q.y-.49*q.x*q.x)));
    float pr=length((q-vec2(0.,.026))/vec2(.42,.54)/uEP.y);
    c=mix(c,deep*.58,1.-smoothstep(1.-2.*k,1.+2.*k,pr));
    c=mix(c,deep,smoothstep(.856-k,.856+k,r));
    #ifndef IN_STANDS
    // Two hand-inked crescents and a small wedge of the iris colour.
    // The pigment is in eye coordinates so it travels with the pupil.
    if(uDraw>.5){
      float fine=1.-smoothstep(.095,.35,k);
      float shade=q.y+.32*q.x*q.x+.07;
      vec3 base=mix(uI1,uI0*.68,smoothstep(-.06-k,-.06+k,shade));
      float warm=1.-smoothstep(-.55-k,-.55+k,q.y-.32*q.x*q.x+.13*q.x);
      base=mix(base,uI2,.61*warm);
      float fleck=length((q-vec2(-.53,-.37))*vec2(1.5,1.));
      base=mix(base,mix(uI2,vec3(1.),.61),on(fleck-.137,k)*.87);
      float crescent=max(abs(q.y+.687-.74*q.x*q.x)-.080,abs(q.x-.065)-.38);
      base=mix(base,mix(uI2,vec3(1.,.93,.73),.49),on(crescent,k)*fine*.82);
      base=mix(base,deep*.63,on((pr-1.)*.46,k));
      base=mix(base,uI0*.68,smoothstep(.868-k,.868+k,r));
      c=mix(c,base,fine);
    }
    #endif
    vec2 g=iq-uLook*3.;
    if(uEP.z>.02){
      float h=length(g-vec2(.30,.35))-.177*uEP.z;
      #ifndef IN_STANDS
      if(uDraw>.5){
        h=length((g-vec2(.367,.28))*vec2(1.04,.90))-.195*uEP.z;
      }
      #endif
      c=mix(c,vec3(1.),on(h,iw));
      if(uFx.z>.02){
        float wet=length((g-vec2(.02*sin(uTime*7.),-.62))*vec2(1.,2.5));
        c=mix(c,vec3(1.),on(wet-.38*uFx.z,iw)*.92);
      }
      if(uEP.w>.01){
        float t=uEP.w*(1.+.12*sin(uTime*9.));
        c=mix(c,vec3(1.),sparkle(g-vec2(.30,.38),.62*t,iw*2.));
        c=mix(c,vec3(1.),sparkle(g-vec2(-.38,-.42),.36*t,iw*2.));
      }
    }
    al=1.-smoothstep(1.-k,1.+k,r);
  }else if(part>=6.5 && part<=10.5) {
    float v=part<7.5?ink.r:part<8.5?ink.g:part<9.5?ink.b:ink.a; float t=part<7.5?uEy.x:part<8.5?uEy.y:part<9.5?uEy.z:0.; al=smoothstep(.5-uw,.5+uw,v+t*smoothstep(.02,.25,v))*smoothstep(.02,.14,v); if(part>7.5&&part<8.5) al*=uEy.w; if(part<7.5&&vBind.y<1.5705) al*=1.-smoothstep(.55,.85,shut); if(part<8.5) al*=1.-uXe; c=part>8.5&&part<9.5?uBrow:uLash; if(part<8.5){ c=mix(c,c*1.0+uBrow*.35,smoothstep(.62,.30,vUv.y)*.8); c=mix(c,uSkin*uSkin*vec3(.50,.19,.18),smoothstep(.018,.040,abs(ax-.0465))*(part<7.5?.62:.45)); }
    #ifndef IN_STANDS
    if(uDraw>.5 && part<9.5){
      float aa=clamp(.5*length(penAA),.003,.069);
      float nearEye=1.-smoothstep(.045,.17,penAA.y);
      float edge=clamp(4.2*aa,.045,.395);
      // Thin the wide atlas stroke into a light inner lid and a
      // heavier outer corner. Its lower edge must still meet the eye.
      float inner=smoothstep(.33,.89,vUv.x);
      float weight=part<7.5 ? .694+.148*inner : .585;
      float inkMask=smoothstep(weight-edge,weight+edge,v+t*smoothstep(.02,.25,v));
      if(part<7.5){
        float lower=1.-smoothstep(.50,.79,shut);
        float lowerInk=flick(vUv,vec2(.327,.545),vec2(.82,.55),.022,.015,aa);
        lowerInk*=smoothstep(.305,.41,vUv.x)*.84*lower;
        inkMask=max(inkMask*mix(1.,lower,step(y,1.5705)),lowerInk);
        al=mix(al,inkMask*(1.-uXe),nearEye);
      }else if(part<8.5){
        // Three unequal strokes grow from the outside of the upper lid.
        float lashes=flick(vUv,vec2(.369,.356),vec2(.194,.053),.039,-.18,aa);
        lashes=max(lashes,flick(vUv,vec2(.282,.329),vec2(.087,.117),.031,-.19,aa));
        lashes=max(lashes,flick(vUv,vec2(.459,.346),vec2(.37,.11),.024,-.13,aa));
        float lift=max(lashes*(.94+uFeatures.w),inkMask*.21);
        al=mix(al*.74,lift*uEy.w*(1.-uXe),nearEye);
      }else{
        al=mix(al,inkMask,nearEye);
      }
      if(part<8.5) c=mix(c,uLash,.59)*vec3(.89,.806,.86)+vec3(.029,.012,.014);
    }
    #endif
    if(uOver>0.) al*=part<8.5?.38:.62; if(al<.01) discard; }
#ifndef IN_STANDS
  if(uCap.z>0.&&vBind.z>.0){
    float level=1.506+uCap.z-.049+.27*abs(vBind.x);
    float fall=smoothstep(level-.009,level+.016,vBind.y);
    c*=1.-vec3(.107,.164,.156)*fall*abs(uCap.w);
  }
#endif
  c=hallTint(c,vW);
  { float l=dot(c,vec3(.3,.55,.15)); c=mix(c,mix(vec3(l),vec3(1.),.62)*vec3(.93,.985,1.),uDim*(1.-uLit)); } c=mix(c,uGlowCol,uGlow*smoothstep(.50,.90,1.-max(dot(N,V),0.))*.85*step(part,3.5));
  if(uInk>.001){ float l=dot(c,vec3(.3,.55,.15)); c=mix(c,vec3(smoothstep(.40,.44,l)),uInk); }
  #ifdef IN_STANDS
    if(part<.5 && uPaint!=0. && vBind.z>.038){
      vec2 f=vec2(vBind.x*uPaint-.058,y-1.535-(ax-.058)*.21);
      float flag=on(max(abs(f.x+.24*f.y)-.014,abs(f.y)-.007),px);
      c=mix(c,mix(vec3(.998,.949,.878),vStripe,smoothstep(-px,px,f.y)),flag*.92);
    }
    c*=1.-.115*smoothstep(5.,13.,vW.y);
    c=mix(c,vec3(.73,.825,.94),.21*smoothstep(9.,40.,length(cameraPosition-vW)));
  #endif
  c=mix(c,vec3(1.),uFlash); gl_FragColor=vec4(c,al*uFade);
}`;
const FOVERT = /* glsl */`
${SKIN}
uniform vec2 uRes; uniform float uDpr, uWide;
void main(){ vec3 p=skinP(position), n=skinN(aN.xyz/127.); vec4 c=projectionMatrix*viewMatrix*vec4(p,1.); vec4 q=projectionMatrix*viewMatrix*vec4(p+n*.02,1.); vec2 d=(q.xy*c.w-c.xy*q.w)*uRes; float l=length(d); d=l>1e-4?d/l:vec2(0.); float px=clamp(uRes.y*.0021*uWide*projectionMatrix[1][1]*.42/max(c.w*.22,.30),.72*uDpr,2.6*uDpr)*(.535-.144*d.y+.095*sin(position.y*83.+position.x*49.))*aX.y/255.; float nk=aX.x>2.5&&aX.x<3.5?smoothstep(1.480,1.440,position.y):0.; px*=1.-smoothstep(.3,.9,nk); vec4 g=put(p,.005+(aX.x>2.5?.012:0.)+.045*nk+.03*(1.-smoothstep(0.,60.,aX.y))); g.xy+=d/uRes*px*2.*g.w; gl_Position=g; }`;
const FOFRAG = /* glsl */`precision mediump float; uniform float uGlow,uInk,uFade; uniform vec3 uGlowCol,uSkin; void main(){ vec3 a=uSkin, c=mix(a*a*vec3(.41,.30,.30),vec3(.303,.129,.156),.50); c=mix(c,vec3(.05,.03,.06),uInk); gl_FragColor=vec4(mix(c,uGlowCol,min(uGlow*1.1,.85)),uFade); }`;
// A narrow contact patch follows each sole independently. Knees, wrists
// and hips use the same pass on low digs. Sample the actual pose buffer
// here, so live, slow motion and replay all agree without another clock.
let contactPlane;
function contactGeometry(){
  if(contactPlane) return contactPlane;
  const corners=[], indices=[];
  for(let i=0;i<8;i++){
    const v=4*i;
    corners.push(-1,-1,i, 1,-1,i, 1,1,i, -1,1,i);
    indices.push(v,v+1,v+2,v,v+2,v+3);
  }
  const g=contactPlane=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(corners,3));
  g.setIndex(indices);
  return g;
}
const CONTACT_V=/* glsl */`
uniform vec4 uB[${NB*3}];
varying vec2 vFloor;
varying vec4 vSize;
varying vec3 vLightFoot;
uniform vec2 uFit;
uniform vec4 uBand;
uniform float uRest;
vec3 anchor(int bone,vec3 p){
  int i=bone*3;
  return vec3(dot(uB[i],vec4(p,1.)),dot(uB[i+1],vec4(p,1.)),dot(uB[i+2],vec4(p,1.)));
}
void main(){
  int part=int(position.z+.5);
  float s=mod(position.z,2.)<.5?1.:-1.;
  vec3 a,b;
  float radius;
  float scale=length(uB[0].xyz);
  if(part<2){
    // Shoe rubber on the fitted kit is bound to the foot, even at
    // the toe. Let a raised heel lose contact before the toe releases.
    int foot=part==0?22:26;
    a=anchor(foot,vec3(.131*s,-.006,-.031));
    b=anchor(foot,vec3(.131*s,-.006, .136));
    radius=.059;
  }else if(part<4){
    a=anchor(part==2?21:25,vec3(.089*s,.528,.012));
    a.y-=.067*scale;
    b=a;
    radius=.076;
  }else if(part<6){
    a=anchor(part==4?9:16,vec3(.594*s,1.382,.001));
    b=anchor(part==4?9:16,vec3(.685*s,1.382,.002));
    a.y-=.018*scale;
    b.y-=.012*scale;
    radius=.042;
  }else if(part==6){
    a=anchor(0,vec3(.082,.891,.0));
    b=anchor(0,vec3(-.082,.891,.0));
    a.y-=.123*scale;
    b.y-=.123*scale;
    radius=.151;
  }else{
    // Broad, soft contact under the front of the jersey on a dive.
    // The same recorded rib transform positions it during replay.
    float y=uRest-uBand.w;
    float z=.104+.89*uFit.x*uBand.x;
    a=anchor(2,vec3(.070,y,z));
    b=anchor(2,vec3(-.070,y,z));
    radius=.088+.19*uFit.x;
  }
  vec2 axis=b.xz-a.xz;
  float len=length(axis);
  axis=len>.001?axis/len:vec2(0.,1.);
  vec2 across=vec2(axis.y,-axis.x);
  vec2 pivot=(a.xz+b.xz)*.5;
  float low=max(0.,min(a.y,b.y));
  float shoe=part<2?1.:0.;
  float range=mix(.35,.68,shoe);
  float extent=radius*scale*2.95+.32*min(range,low)+.062*shoe;
  vec2 local=position.xy*vec2(extent,extent+len*.5);
  vec2 xz=pivot+local.x*across+local.y*axis;
  vec3 eye=normalize(cameraPosition-vec3(pivot.x,0.,pivot.y));
  vFloor=local;
  vSize=vec4(radius*scale,len*.5,max(a.y,0.),max(b.y,0.));
  vLightFoot=vec3(dot(eye.xz,across),dot(eye.xz,axis),part==7?-1.:shoe);
  gl_Position=low<range ? projectionMatrix*viewMatrix*vec4(xz.x,.004,xz.y,1.) : vec4(2.,2.,2.,1.);
}`;
const CONTACT_F=/* glsl */`
precision highp float;
varying vec2 vFloor;
varying vec4 vSize;
varying vec3 vLightFoot;
uniform float uFade,uInk;
uniform vec3 uS[3];
void main(){
  float r=vSize.x, span=vSize.y;
  float t=clamp(.5+.5*vFloor.y/max(span,.001),0.,1.);
  float height=mix(vSize.z,vSize.w,t);
  float shoe=max(0.,vLightFoot.z);
  float sep=length(vec2(vFloor.x,max(0.,abs(vFloor.y)-span)));
  float gap=1.-smoothstep(.003,.081,height);
  float foot=r*(1.-.15*shoe*(1.-smoothstep(.04,.71,t)));
  float aa=clamp(fwidth(sep),.001,.022);
  float core=1.-smoothstep(foot*.91-aa,foot*1.23+aa+.033*height,sep);
  float soft=1.-smoothstep(0.,r*2.94+.33*height,sep);
  float density=.54*core*gap+soft*mix(.36,.53,gap)*(1.-smoothstep(.0,mix(.35,.68,shoe),height));
  // A short brush of reflected shoe colour on the observer's side.
  // Keep it soft and let the varnish break the reflection into strokes.
  vec2 q=vFloor-vLightFoot.xy*.105;
  float spread=length(vec2(q.x,max(0.,abs(q.y)-span*.86)));
  float dry=.83+.17*sin(181.*dot(vFloor,vLightFoot.xy));
  float shine=shoe*gap*dry*(1.-smoothstep(.028,.123,spread))*(1.-core);
  if(vLightFoot.z<0.)density=(.23*core*gap+.51*soft)*(1.-smoothstep(.008,.143,height));
  float alpha=density+.22*shine;
  vec3 pigment=mix(vec3(.064,.085,.17),uS[0],.22*shine/max(.001,alpha));
  gl_FragColor=vec4(pigment,min(alpha,.81)*uFade*(1.-uInk));
}`;
// flat, light shadow on the floor
const SVERT = /* glsl */`
${SKIN}
uniform vec3 uSun; varying float vH; void main(){ vec3 p=skinP(position); float h=max(p.y,0.); p.xz-=uSun.xz/uSun.y*h; vH=h; p.y=.006; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const SFRAG = /* glsl */`precision mediump float; uniform float uInk; varying float vH; void main(){ float a=.39*(1.-smoothstep(.10,2.72,vH)*.66); gl_FragColor=vec4(mix(vec3(.07,.25,.40),vec3(0.),uInk),mix(a,.9,uInk)); }`;
const clampN = (v, a, b) => v < a ? a : v > b ? b : v;
// pushes a point of the ponytail out of a rounded, slightly flat body part that runs from a to b
function keepOut(p, a, b, R, X, flat) {
  const ax = b.x - a.x, ay = b.y - a.y, az = b.z - a.z, u = clampN(((p.x - a.x) * ax + (p.y - a.y) * ay + (p.z - a.z) * az) / (ax * ax + ay * ay + az * az + 1e-9), 0, 1), cx = a.x + ax * u, cy = a.y + ay * u, cz = a.z + az * u; const x = p.x - cx, y = p.y - cy, z = p.z - cz, l = (x * X.x + y * X.y + z * X.z) * flat, qx = x - X.x * l, qy = y - X.y * l, qz = z - X.z * l, d = Math.hypot(qx, qy, qz);
  if (d >= R || d < 1e-5) return; const m = R / d; p.set(cx + x * m, cy + y * m, cz + z * m);
}
const Q = () => new THREE.Quaternion(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tG = V(), tX = V(), tY = V(), t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), t6 = V(), qa = Q(), qb = Q(), qc = Q(), qd = Q();
// The pieces a hand is made of, for telling whether two hands (or a hand and the other arm) go into each other: every finger is three round pieces (knuckle, second joint, third joint, tip),
// the thumb three, the palm four along the bones that lead to the knuckles, and one at the wrist. Knuckles and the root of the thumb never move in the hand's own frame (a left hand, metres from the wrist).
const W0 = [.562, 1.382, .002], KN = FI.map(f => [f.k[0] - W0[0], f.k[1] - W0[1], f.k[2] - W0[2]]), TC = [TH.c[0] - W0[0], TH.c[1] - W0[1], TH.c[2] - W0[2]], NSEG = 20, sA = V(), sB = V(), sR = V(), sU = V(), sM = V();
// the two points where two pieces come nearest to each other (written into c1, c2), and how far apart those are
export function segseg(p1, q1, p2, q2, c1, c2) {
  sA.subVectors(q1, p1); sB.subVectors(q2, p2); sR.subVectors(p1, p2); const a = sA.dot(sA), e = sB.dot(sB), f = sB.dot(sR); let s = 0, u = 0;
  if (a < 1e-12 && e < 1e-12) { /* two points */ } else if (a < 1e-12) u = clampN(f / e, 0, 1); else { const c = sA.dot(sR); if (e < 1e-12) s = clampN(-c / a, 0, 1); else { const b = sA.dot(sB), den = a * e - b * b; s = den > 1e-12 ? clampN((b * f - c * e) / den, 0, 1) : 0; u = (b * s + f) / e; if (u < 0) { u = 0; s = clampN(-c / a, 0, 1); } else if (u > 1) { u = 1; s = clampN((b - c) / a, 0, 1); } } }
  c1.copy(p1).addScaledVector(sA, s); c2.copy(p2).addScaledVector(sB, u); return c1.distanceTo(c2);
}
// Reject a pair of finger capsules only if there is already enough
// space along one axis. Use the translated endpoints each iteration:
// closing a gap at the thumb can bring the little fingers into contact.
function handGap(a,b,c,d,r) {
  const margin=r+1e-9;
  return Math.min(a.x,b.x)-Math.max(c.x,d.x)>margin ||
    Math.min(c.x,d.x)-Math.max(a.x,b.x)>margin ||
    Math.min(a.y,b.y)-Math.max(c.y,d.y)>margin ||
    Math.min(c.y,d.y)-Math.max(a.y,b.y)>margin ||
    Math.min(a.z,b.z)-Math.max(c.z,d.z)>margin ||
    Math.min(c.z,d.z)-Math.max(a.z,b.z)>margin;
}
// how far piece A (a0-a1) has to travel along n until it is rho away from piece B: found by trying (two pieces that lie along each other stay in touch for a long way)
const fA = V(), fB = V(), fC = V(), fD = V(), fE = V(), fF = V(), fG = V(), fH = V(), fI = V(), fN = V(), SPOTS = [8, 9, 10, 11, 4, 5, 6, 7, 0, 1, 2, 3, 14, 13, 12, 19]; // SPOTS: the pieces of a hand whose far end is held against shirt, legs and head: tips first, wrist last
function freeAt(a0, a1, b0, b1, rho, n, t0) {
  const at = t => segseg(fA.copy(a0).addScaledVector(n, t), fB.copy(a1).addScaledVector(n, t), b0, b1, fC, fD) - rho; let lo = 0, hi = Math.max(t0, .002); for (let k = 0; k < 7 && at(hi) < 0; k++) { lo = hi; hi *= 1.7; } if (at(hi) < 0) return hi * 2; for (let k = 0; k < 5; k++) { const m = (lo + hi) * .5; if (at(m) < 0) lo = m; else hi = m; } return hi;
}

const TAU2 = Math.PI * 2;
const zTurn = q => { const a = 2 * Math.atan2(q.z, q.w); return a > Math.PI ? a - TAU2 : a < -Math.PI ? a + TAU2 : a; }; // how far something is turned around its z axis
const bytes = s => { const a = atob(s), u = new Uint8Array(a.length); for (let i = 0; i < u.length; i++) u[i] = a.charCodeAt(i); return u; };
const cache = {}; const get = file => cache[file] = cache[file] || fetch('assets/' + file + '.json', file==='court-kit' ? {cache:'no-cache'} : undefined).then(r => r.json()).then(j => { if (j.g) return grow(j,file.slice(5)); const h = j.h, u = bytes(j.d); let o = 0; const take = (T, n) => { const a = new T(u.buffer.slice(o, o + n * T.BYTES_PER_ELEMENT)); o += Math.ceil(n * T.BYTES_PER_ELEMENT / 4) * 4; return a; }; const nv = h.nv, q = take(Uint16Array, nv * 4), n = take(Int8Array, nv * 4), uv = take(Uint16Array, nv * 2), j4 = take(Uint8Array, nv * 4), w = take(Uint8Array, nv * 4), x = take(Uint8Array, nv * 4), ix = take(Uint16Array, h.nt * 3), lo = take(Uint16Array, h.nl * 3), j2 = h.s2 ? take(Uint8Array, nv * 4) : j4, w2 = h.s2 ? take(Uint8Array, nv * 4) : w; const p = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = h.lo[k] + q[i * 4 + k] * h.s; const m = { h, p, n, t: new Int8Array(nv * 4), uv, j: j4, w, x, ix, lo, j2, w2 }; if (!(h.j && h.j.length > 19)) return m; wristed(p, j4, w); if (w2 !== w) wristed(p, j2, w2); return graft(m); });
// how far the hair stands off the head, to the side and to the back
// Ignore isolated cowlick tips when finding the surface under a resting palm.
function crownHeight(m) {
  const y = [];
  for (let i=0; i<m.h.nv; ++i) {
    if (m.t[4*i+3] >= 0 && m.x[4*i] === 7 && Math.abs(m.p[3*i]) < .04 && Math.abs(m.p[3*i+2]-.006) < .055)
      y.push(m.p[3*i+1]);
  }
  y.sort((a,b) => b-a);
  return y[Math.floor(y.length*.04)] || 1.763;
}
const volume = m => m.vol = m.vol || (() => { let x = 0, z = 0; for (let i = 0; i < m.h.nv; i++) { const st = m.x[i * 4 + 3]; if (m.t[4*i+3]<0 || m.j[i * 4] !== 5 || m.w[i * 4] < 250 || m.x[i * 4] !== 7 || st !== 255 && st !== 6) continue; /* single hairs and points do not count */ if (m.p[i * 3 + 1] > 1.55) x = Math.max(x, Math.abs(m.p[i * 3])); z = Math.max(z, -m.p[i * 3 + 2] - .010); } return [clampN(x - .003, .115, .152), clampN(z - .003, .135, .168), crownHeight(m)]; })();
const texs = {}; const tex = (n, f) => texs[n] = texs[n] || new Promise((a, b) => new THREE.TextureLoader().load('assets/' + n, t => { t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; f?.(t); a(t); }, null, b));
const hairDrawing = () => tex('hair-cels.svg', t => { t.wrapS = THREE.RepeatWrapping; });
// Reuse the same cached head assets without loading an athlete's body.
export async function headAssets(styles) {
  const [F,ink,hs,hairCel,...hair]=await Promise.all([loadFace(),tex('ink.png'),tex('hairshade2.png'),hairDrawing(),
    ...styles.map(style=>get('hair_'+style))]);
  return {F,ink,hs,hairCel,hair};
}

// One shared vertex buffer, separate index lists for clothing and skin.
const fused = {}; function fuse(name, list) {
  return fused[name] = fused[name] || (() => {
    const nv = list.reduce((s, a) => s + a.h.nv, 0), cat = (T, k, m) => { const r = new T(nv * m); let o = 0; for (const a of list) { r.set(a[k], o); o += a[k].length; } return r; }, idx = k => { const n = list.reduce((s, a) => s + a[k].length, 0), r = new (nv > 65535 ? Uint32Array : Uint16Array)(n); let o = 0, b = 0; for (const a of list) { for (let i = 0; i < a[k].length; i++) r[o + i] = a[k][i] + b; o += a[k].length; b += a.h.nv; } return r; };
    const at = { position: new THREE.BufferAttribute(cat(Float32Array, 'p', 3), 3), aN: new THREE.BufferAttribute(cat(Int8Array, 'n', 4), 4), aT: new THREE.BufferAttribute(cat(Int8Array, 't', 4), 4), uv: new THREE.BufferAttribute(cat(Uint16Array, 'uv', 2), 2, true), aJ: new THREE.BufferAttribute(cat(Uint8Array, 'j', 4), 4), aW: new THREE.BufferAttribute(cat(Uint8Array, 'w', 4), 4, true), aX: new THREE.BufferAttribute(cat(Uint8Array, 'x', 4), 4), aJ2: new THREE.BufferAttribute(cat(Uint8Array, 'j2', 4), 4), aW2: new THREE.BufferAttribute(cat(Uint8Array, 'w2', 4), 4, true) };
    const hair=list.at(-1);
    if (hair.fringe) {
      const fringe=new Int8Array(2*nv);
      for(let i=0,j=2*(nv-hair.h.nv);i<hair.h.nv;i++){
        fringe[j++]=hair.fringe[i];
        fringe[j++]=hair.flight[i];
      }
      at.aFringe=new THREE.BufferAttribute(fringe,2,true);
    }
    at.aDrape = new THREE.BufferAttribute(new Float32Array(at.position.count * 4), 4);
    const mk = i => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(i, 1)); return g; }; const all = idx('ix'), n0 = list[0].ix.length + (list.length === 3 ? list[1].ix.length : 0);
    const low = idx('lo'), torso = all.slice(0, n0);
    const cut = list.length > 1 ? low.length - list.at(-1).lo.length : low.length;
    const lowTorso = low.slice(0,cut), hiHair=all.slice(n0), loHair=low.slice(cut);
    // Cull whole triangles once. Sending a vertex off-screen in the
    // outline shader can otherwise create a screen-spanning primitive.
    function outline(indices) {
      const keep = [], x=at.aX.array;
      for (let i=0; i<indices.length; i+=3) {
        const j=indices[i]*4, part=x[j];
        // The officials' wire rims are already drawn by the frame mesh.
        // A second extruded outline hides their eyes at whistle distance.
        if(part===8 && (name==='body_polo|ref'||name==='body_polo|neat'))continue;
        if (part===7 ? !x[j+3] : part!==8 && !x[j+1]) continue;
        keep.push(indices[i],indices[i+1],indices[i+2]);
      }
      return mk(new indices.constructor(keep));
    }
    const out = { geo:mk(all), low:mk(low), torso:mk(torso), lowTorso:mk(lowTorso),
      hair:hiHair.length ? mk(hiHair) : null, lowHair:mk(loHair),
      contours:[[outline(lowTorso),outline(loHair)],[outline(torso),outline(hiHair)]] };
    if (!name.startsWith('body|')) return out;
    // Use the authored bind indices for the floor. The hand and hair
    // silhouettes keep all their far-view joints, including fingertips.
    // The contact pass still follows the live soles and forearms.
    const kit=list[0];
    if (kit.h.shadow) {
      const floor=kit.floor;
      const cast=new low.constructor(floor.length + low.length - kit.lo.length);
      cast.set(floor);
      cast.set(low.subarray(kit.lo.length),floor.length);
      out.shadow=mk(cast);
    }
    const part = at.aX, pos = at.position, drape = at.aDrape;
    // Both sides of a folded cuff move together. Keep the shoulder seams pinned.
    for (let i = 0; i < list[0].p.length / 3; i++) {
      const id = part.getX(i);
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ax = Math.abs(x);
      if (id>=28 && id<=30) {
        // Leave air between the knit and the ribs. The side seams ease
        // outward less than the loose front and back. Keep the grip,
        // lining and face of each seam on the same displacement field.
        const fabric=1-THREE.MathUtils.smoothstep(y,1.045,1.24);
        const belly=band(y,1.083,.143);
        const tuck=band(y,.987,.046);
        const room=.005*fabric+.008*belly+.004*tuck;
        drape.setXYZW(i, x*room*5, .002*fabric-.003*belly, z*room*11, 0);
        continue;
      }
      // Carry the neckline facing and its skin bridge with the folded lip.
      // Fade into the fixed neck ring and shoulder, leaving a shallow V.
      if ((id === 1 || id === 10 || id === 0) && ax < .084 && y > 1.32 && y < 1.47 && z > .016) {
        const v = (1 - ax / .084) * clampN((y - 1.32) / .096, 0, 1) * clampN((z - .016) / .036, 0, 1);
        drape.setXYZW(i, 0, -.041 * v, .031 * v, 3);
      } else if (id !== 1 && id !== 10) continue;
      else if (ax > .185 && y > 1.22) {
        const dy = y - 1.382, dz = z - .002;
        const r = .016 * clampN((ax - .185) / .075, 0, 1) / Math.max(.04, Math.hypot(dy, dz));
        drape.setXYZW(i, 0, dy * r, dz * r, x > 0 ? 1 : 2);
      } else if (y > .855 && y < 1.205) {
        const w = Math.sin(Math.PI * (y - .855) / .35);
        const hem = .010 * Math.exp(-(((y - .889) / .024) ** 2));
        const r = (hem + w * (.019 + .005 * Math.sin(74 * y + 18 * x + 13 * z))) / Math.max(.06, Math.hypot(x, z));
        drape.setXYZW(i, x * r, -.014 * w, z * r, 3);
      }
    }
    function split(indices) {
      const base = [], kit = [];
      for (let i = 0; i < indices.length; i += 3) {
        const dst = [1, 2, 10, 11, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33].includes(part.getX(indices[i])) ? kit : base;
        dst.push(indices[i], indices[i + 1], indices[i + 2]);
      }
      return [mk(new indices.constructor(base)), mk(new indices.constructor(kit))];
    }
    out.layers = [split(lowTorso), split(torso)];
    // The far jersey and body share the shader, depth state and vertex
    // attributes. Keep the original skin-first order in one index list.
    const [base,shirt]=out.layers[0];
    lowTorso.set(base.index.array);
    lowTorso.set(shirt.index.array,base.index.count);
    return out;
  })();
}
// The Blender correction is indexed against the shared mesh after grafting
// the articulated hands. Keep the original cached body available as a fallback.
let fittedBody;
async function courtBody() {
  const [body, fit] = await Promise.all([get('body'),
    fetch('assets/athlete.json').then(r => r.json()).catch(() => null)]);
  if (!fit || !Array.isArray(fit.shoulder) || fit.shoulder.length !== 3 ||
      ![fit.head, fit.upper, fit.fore, fit.neck, ...fit.shoulder].every(Number.isFinite)) return body;
  let delta;
  try { delta = new Int8Array(bytes(fit.delta).buffer); }
  catch { return body; }
  // Grafted fingers follow the original body prefix. The exported fit
  // contains zero padding for the old hands, whose sampling can change.
  const seam = body.h.handStart * 3;
  if (delta.length !== body.p.length &&
      !(delta.length >= seam && delta.length % 3 === 0 && !delta.subarray(seam).some(Boolean))) return body;
  const p = body.p.map((v, i) => i < delta.length ? v + delta[i] / 8000 : v);
  const j = body.h.j.slice();
  j[7] = fit.shoulder;
  j[14] = [-j[7][0], j[7][1], j[7][2]];
  return { ...body, p, h: { ...body.h, j }, fit };
}
// The Blender kit has its own weighted anatomy, sleeveless uniform and equipment.
// Retain the game's articulated grip from the wrist seam out and its animated face.
function handsOnly(body) {
  const fromWrist = indices => {
    const keep=[];
    for (let i=0;i<indices.length;i+=3) {
      const tri=indices.subarray(i,i+3);
      if (tri.every(v=>Math.abs(body.p[v*3])>.536)) keep.push(...tri);
    }
    return new Uint16Array(keep);
  };
  // Keep the full finger arcs and nails for close-ups only.
  return {...body,ix:fromWrist(body.ix),lo:fromWrist(body.lo)};
}
// Independent Blender mesh edits, stored relative to the common bind
// vertices. Only topology and skinning weights are shared. Rebuild smooth
// normals on the edited surface once, before caching the character.
const styles = new Set(Object.entries(LOOKS).filter(([k])=>k!=='ref').map(([,l])=>l.style));
// The side panels have irregular rows, up to 50 mm apart. Fair their
// outline along the grain. Weld only for this calculation so that a change
// of colour cannot pull two copies of the same seam in different directions.
function sideRows({p,x,ix}) {
  const weld=new Map(), nodes=new Map();
  function node(i) {
    if(nodes.has(i)) return nodes.get(i);
    const k=3*i, key=p[k]+','+p[k+1]+','+p[k+2];
    if(!weld.has(key)) weld.set(key,{row:[],up:new Set(),down:new Set()});
    const n=weld.get(key);
    n.row.push(k);
    nodes.set(i,n);
    return n;
  }
  for(let i=0;i<ix.length;i+=3) {
    const a=ix[i], part=x[4*a];
    if(part<28 || part>30 || p[a*3+1]>1.27) continue;
    for(let k=0;k<3;k++) {
      const v=ix[i+k], w=ix[i+(k+1)%3];
      const dy=p[3*w+1]-p[3*v+1];
      if(Math.abs(dy)<.007) continue;
      const hi=node(dy>0?w:v), lo=node(dy>0?v:w);
      hi.down.add(lo); lo.up.add(hi);
    }
  }
  const rows=[];
  for(const {row,up,down} of weld.values()) {
    const k=row[0], y=p[k+1], ax=Math.abs(p[k]);
    const t=THREE.MathUtils.smoothstep(y,.913,.952)*(1-THREE.MathUtils.smoothstep(y,1.16,1.24));
    if(!t || !up.size || !down.size) continue;
    const weight=t*(.42+.36*THREE.MathUtils.smoothstep(ax,.067,.133));
    const indices=set=>Array.from(set,v=>v.row[0]);
    rows.push({row,above:indices(up),below:indices(down),weight});
  }
  return positions=>{
    const q=positions.slice();
    for(const {row,above,below,weight} of rows) {
      const k=row[0];
      for(let d=0;d<=2;d+=2) {
        let up=0, down=0;
        for(const a of above) up+=q[a+d];
        for(const b of below) down+=q[b+d];
        const bend=.5*(up/above.length+down/below.length)-q[k+d];
        for(const j of row) positions[j+d]+=weight*clampN(bend,-.010,.010);
      }
    }
  };
}
// Close the space between the shaped front and the shoulder. The skin
// beneath an armhole used to end several cm short of the lifted knit.
// Weld the cut edges across the three material groups in the source kit,
// before individual builds, print coordinates or extra folds are applied.
function jerseyLining(mesh,surface) {
  const {h,x}=mesh, points=new Map(), weld=new Map(), copies=new Map();
  const nearArm=v=>Math.abs(surface[3*v])>.105 && surface[3*v+1]>1.27;
  function anchor(i) {
    if(weld.has(i)) return weld.get(i);
    const k=surface.subarray(i*3,i*3+3).join();
    if(!points.has(k)) points.set(k,i);
    const v=points.get(k);
    weld.set(i,v);
    return v;
  }
  const left=h.nv, right=left+1;
  let nv=h.nv+2;
  function duplicate(v) {
    if(!copies.has(v)) copies.set(v,nv++);
    return copies.get(v);
  }
  // Follow the actual V opening in either LOD. The front of the top
  // can lift clear of the torso on a dive. Turn the edge in to meet
  // the sternum so a view down the neckline cannot see the court.
  const inside=new Map();
  const nearNeck=v=>Math.abs(surface[3*v])<.071 && surface[3*v+1]>1.29 && surface[3*v+2]>.024;
  function facing(v) {
    const i=duplicate(v);
    if(!inside.has(v))inside.set(v,[i,nv++,nv++]);
    return inside.get(v);
  }
  function lined(indices) {
    const rim=new Map();
    function see(a,b) {
      if(!(nearArm(a) && nearArm(b)) && !(nearNeck(a) && nearNeck(b))) return;
      a=anchor(a); b=anchor(b);
      const key=Math.min(a,b)*h.nv+Math.max(a,b);
      if(!rim.delete(key)) rim.set(key,[a,b]);
    }
    for(let i=0;i<indices.length;i+=3) {
      const a=indices[i], b=indices[i+1], c=indices[i+2];
      if(x[4*a]<28 || x[4*a]>30) continue;
      see(a,b); see(b,c); see(c,a);
    }
    const fill=[];
    for(const [a,b] of rim.values()) {
      if(nearNeck(a)){
        const va=facing(a),vb=facing(b);
        for(let k=0;k<2;k++)
          fill.push(vb[k],va[k],vb[k+1],va[k],va[k+1],vb[k+1]);
      }else fill.push(duplicate(b),duplicate(a),surface[3*a]>0?left:right);
    }
    const out=new Uint16Array(indices.length+fill.length);
    out.set(indices);
    out.set(fill,indices.length);
    return out;
  }
  const ix=lined(mesh.ix), lo=lined(mesh.lo);
  const out={h:{...h,nv,nt:ix.length/3,nl:lo.length/3},ix,lo};
  const extend=(src,stride)=>{
    const dst=new src.constructor(stride*nv);
    dst.set(src);
    for(const [i,v] of copies) dst.set(src.subarray(i*stride,i*stride+stride),v*stride);
    return dst;
  };
  // Separate material vertices let the cut edge stay sharp without an
  // inverted hull inside. Keep the binding's exact four skin weights.
  for(const k of ['x','t','uv','j','w']) out[k]=extend(mesh[k],k==='uv'?2:4);
  for(let i=left;i<nv;i++) {
    out.x.set([29,0,0,0],4*i);
    out.t[4*i+3]=100; // unused tangent byte on the knit, read as vDye
    out.uv[2*i]=i<=right?65535:0;
  }
  for(const i of [left,right]) {
    out.j.set([3,i===left?40:41,2,0],4*i);
    out.w.set([132,93,30,0],4*i);
  }
  for(const row of inside.values()){
    for(const i of row) out.x[4*i]=30;
    for(const i of row.slice(1)){
      out.j[4*i]=3;
      out.w[4*i]=255;
    }
  }
  out.j2=out.j; out.w2=out.w;
  return (positions,normals)=>{
    const p=extend(positions,3), n=extend(normals,4);
    for(const i of [left,right]) {
      const side=i===left?1:-1;
      p.set([.127*side,1.351,.003],3*i);
      n.set([127*side,0,0,0],4*i);
    }
    for(const [v,[rim,mid,base]] of inside){
      const x=p[3*v], y=p[3*v+1], z=p[3*v+2];
      const back=1.389+.56*Math.abs(x);
      // Taper the facing under the trim. Fold it into the body at
      // the inside edge, leaving the nape and clavicles uncovered.
      p.set([x,.54*y+.46*back,.56*z+.020],3*mid);
      p.set([.86*x,back,.033],3*base);
      for(const i of [rim,mid,base])n.set([0,105,72,0],i*4);
    }
    return {...mesh,...out,p,n};
  };
}
// Long edges need intermediate rows before the shader bends the knit.
// Share new vertices between both LODs. Keep the original bind indices
// (including Blender edits) and compute connectivity just once per kit.
function closePanel(kit) {
  const {p,x,ix,h:{nv}}=kit, edge=new Map(), pairs=[];
  function half(a,b) {
    if (a>b) [a,b]=[b,a];
    const key=a*nv+b;
    if (edge.has(key)) return edge.get(key);
    const i=3*a, j=3*b, y=(p[i+1]+p[j+1])*.5;
    const sleeve=x[a*4]===31;
    const elbow=sleeve && Math.abs(p[i]-p[j])>.021 && Math.abs(p[i]+p[j])<.805;
    const front=!sleeve && y>=1.054 && y<=1.404 && p[i+2]+p[j+2]>=.03;
    const side=y>.919 && y<1.25 && Math.abs(p[i]+p[j])>.192 && Math.abs(p[i+1]-p[j+1])>.019;
    const shoulder=y>1.397 && Math.abs(p[i+2]-p[j+2])>.046;
    if (!(elbow || front || side || shoulder) ||
        (p[i]-p[j])**2+(p[i+1]-p[j+1])**2+(p[i+2]-p[j+2])**2<(front?.009:.017)**2) return 0;
    const v=nv+pairs.length;
    pairs.push([a,b]);
    edge.set(key,v);
    return v;
  }
  function split(tris,a,b,c,mid){
    const ab=mid(a,b), bc=mid(b,c), ca=mid(c,a);
    // Rotate so the exceptional edge is always first in a partial split.
    if (ab && bc && ca) tris.push(a,ab,ca, ab,b,bc, ca,bc,c, ab,bc,ca);
    else if (ab && bc) tris.push(b,bc,ab, a,ab,bc, a,bc,c);
    else if (bc && ca) tris.push(c,ca,bc, b,bc,ca, b,ca,a);
    else if (ca && ab) tris.push(a,ab,ca, c,ca,ab, c,ab,b);
    else if (ab) tris.push(a,ab,c, ab,b,c);
    else if (bc) tris.push(b,bc,a, bc,c,a);
    else if (ca) tris.push(c,ca,b, ca,a,b);
    else tris.push(a,b,c);
  }
  function subdivide(index,tags,mid,last=30){
    const tris=[];
    for(let i=0;i<index.length;i+=3){
      const a=index[i],b=index[i+1],c=index[i+2],id=tags[4*a];
      if(id<28 || id>last)tris.push(a,b,c);
      else split(tris,a,b,c,mid);
    }
    return tris;
  }
  // Split the turned front only at match distance. Include trim and
  // side panels so a subdivided edge never opens at a material seam.
  function turn(a,b){
    const i=3*a,k=3*b,y=.5*(p[i+1]+p[k+1]);
    if(y<1.075 || y>1.277 || Math.min(p[i+2],p[k+2])<.064 ||
       Math.abs(p[i+1]-p[k+1])<.024)return 0;
    return half(a,b);
  }
  const near=subdivide(ix,x,half,31),far=subdivide(kit.lo,x,turn);
  const extend=(src,size)=>{
    const dst=new src.constructor((nv+pairs.length)*size);
    dst.set(src);
    pairs.forEach(([a,b],i)=>{
      for(let k=0;k<size;k++) dst[(nv+i)*size+k]=.5*(dst[a*size+k]+dst[b*size+k]);
    });
    return dst;
  };
  const grid=extend(p,3), parts=extend(x,4), stride=nv+pairs.length;
  function vertical(a,b){
    if(a>b)[a,b]=[b,a];
    const i=a*3,k=b*3;
    if(Math.abs(grid[i+1]-grid[k+1])<.014 ||
       Math.min(grid[i+2],grid[k+2])<.044) return 0;
    const y=.5*(grid[i+1]+grid[k+1]);
    if(y<1.082 || y>1.318) return 0;
    const key=a*stride+b;
    if(edge.has(key))return edge.get(key);
    const v=nv+pairs.length;
    pairs.push([a,b]);
    edge.set(key,v);
    return v;
  }
  function lowerArc(a,b){
    const i=3*a,k=3*b,y=.5*(grid[i+1]+grid[k+1]);
    if(y<1.104 || y>1.251 || Math.min(grid[i+2],grid[k+2])<.088)return 0;
    return vertical(a,b);
  }
  edge.clear();
  const tris=subdivide(near,parts,vertical),distant=subdivide(far,parts,lowerArc);
  const count=nv+pairs.length;
  const j=new Uint8Array(count*4), w=new Uint8Array(count*4);
  j.set(kit.j); w.set(kit.w);
  // The Blender forearm continues under the articulated palm. Match
  // its twist and bend to the graft. Turn the cuff with the skin below.
  const ease=(x,a,b)=>{
    const t=clampN((x-a)/(b-a),0,1);
    return t*t*(3-2*t);
  };
  // Give the cloth round the elbow its own intermediate rings. Following
  // the half-angle at the crease avoids a pointed triangular silhouette.
  const elbowWeights=(k,right,ax)=>{
    const half=Math.round(247*(1-ease(Math.abs(ax-.352),0,.055)));
    const fore=Math.round((255-half)*ease(ax,.329,.375));
    j[k]=right?14:7; w[k]=255-half-fore;
    j[k+1]=right?15:8; w[k+1]=fore;
    j[k+2]=right?43:42; w[k+2]=half;
    w[k+3]=0;
  };
  const wrists=[];
  for(let i=0;i<nv;i++) {
    const k=4*i, ax=Math.abs(p[3*i]), right=p[3*i]<0;
    // The half-angle joint preserves the elbow radius in a folded arm.
    // Keep the sleeve and the hidden skin on the same arc at its opening.
    if((x[k]===31 || x[k]===20) && p[3*i+1]>1.26 && ax>.304 && ax<.399) {
      elbowWeights(k,right,ax);
    }
    if((x[k]!==20 && x[k]!==31) || ax<=.495 || j[k]!==(right?15:8)) continue;
    const graft=ease(ax,.495,.545);
    const hand=Math.round(255*graft*ease(ax,.520,.598));
    w[k]=Math.round(255*(1-graft));
    j[k+1]=right?49:48; w[k+1]=255-w[k]-hand;
    j[k+2]=right?16:9; w[k+2]=hand;
    w[k+3]=0;
    if(x[k]===20 && ax>.51) wrists.push([3*i,1-.39*ease(ax,.51,.574)]);
  }
  pairs.forEach((pair,i)=>{
    if(parts[4*pair[0]]===31){
      const mid=(p[3*pair[0]]+p[3*pair[1]])*.5;
      elbowWeights(4*(nv+i),mid<0,Math.abs(mid));
      return;
    }
    const weights=new Map();
    for (const v of pair) for (let k=4*v;k<4*v+4;k++) {
      const bone=j[k];
      if(w[k]) weights.set(bone,(weights.get(bone)||0)+w[k]);
    }
    const top=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4);
    const start=4*(nv+i), total=top.reduce((n,[,v])=>n+v,0);
    let sum=0;
    for(const [k,[bone,value]] of top.entries()) {
      j[start+k]=bone;
      sum+=w[start+k]=Math.round(255*value/total);
    }
    w[start]+=255-sum;
  });
  // Share the bend across three spine joints. A sudden change of slope
  // at the last waist row pinched the side profile during follow-through.
  // Apply the same smooth transition to both mesh levels.
  const surface=extend(p,3);
  for(let i=0;i<count;i++){
    const k=i*4;
    if(i<nv && (x[k]<28 || x[k]>30)) continue;
    const y=surface[3*i+1], z=surface[3*i+2];
    const pin=ease(z,.046,.107)*ease(y,1.10,1.206)*(1-ease(y,1.335,1.410));
    if(!pin) continue;
    let chest=-1, upper=-1, waist=-1, spare=-1;
    for(let r=k;r<k+4;r++){
      if(!w[r]) spare=r;
      else if(j[r]===BN.spine) waist=r;
      else if(j[r]===BN.chest) chest=r;
      else if(j[r]===BN.upper) upper=r;
    }
    if(chest<0 && upper<0) continue;
    if(chest<0 || upper<0){
      if(spare<0) continue;
      j[spare]=chest<0 ? BN.chest : BN.upper;
      if(chest<0) chest=spare;
      else upper=spare;
    }
    let total=w[chest]+w[upper];
    const ax=Math.abs(surface[i*3]);
    const ratio=.51+1.6*(y-1.28);
    const bend=ease(z,.053,.106)*(1-ease(ax,.087,.162))*ease(y,1.10,1.131)*(1-ease(y,1.269,1.309));
    let top=w[upper]*(1-pin)+total*ratio*pin;
    if(waist>=0){
      total+=w[waist];
      const low=total*(1-ease(y,1.103,1.225));
      w[waist]=Math.round(w[waist]+bend*(low-w[waist]));
      total-=w[waist];
    }
    top+=bend*(total*ratio*(.62+.38*ease(y,1.13,1.208))-top);
    w[upper]=Math.min(total,Math.round(top));
    w[chest]=total-w[upper];
    const reach=ease(ax,.071,.108)*(1-ease(ax,.122,.159))*ease(z,.035,.086)*
      ease(y,1.236,1.34)*(1-ease(y,1.344,1.405));
    if(!reach) continue;
    const joint=surface[i*3]>0 ? 40 : 41;
    let shoulder=-1;
    for(let r=k;r<k+4;r++){
      if(j[r]===joint){shoulder=r;break;}
      if(!w[r]) shoulder=r;
    }
    if(shoulder<0) continue;
    j[shoulder]=joint;
    const shift=Math.round(.18*reach*w[upper]);
    w[upper]-=shift;
    w[shoulder]+=shift;
  }
  const mesh={...kit, floor:kit.h.shadow && new Uint16Array(bytes(kit.h.shadow).buffer),
    h:{...kit.h,nv:count,nt:tris.length/3,nl:distant.length/3},
    ix:new Uint16Array(tris),lo:new Uint16Array(distant),
    x:extend(x,4), uv:extend(kit.uv,2), t:extend(kit.t,4), j,w,j2:j,w2:w};
  const fair=sideRows(kit), line=jerseyLining(mesh,surface);
  return (positions,n)=>{
    fair(positions);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
    geo.setIndex(new THREE.BufferAttribute(kit.ix,1));
    geo.computeVertexNormals();
    const normals=geo.getAttribute('normal').array;
    for(let i=0,j=0;i<positions.length;i+=3,j+=4){
      for(let k=0;k<3;k++) n[j+k]=Math.round(127*normals[i+k]);
    }
    geo.dispose();
    const p=extend(positions,3);
    // Roll the front and back corners of the shoulder across the
    // deltoid. Move the piping, inside edge and both panels together.
    for(let v=0;v<count;v++) {
      const tag=mesh.x[4*v], i=3*v, y=p[i+1];
      if(tag<28 || tag>30 || y<1.355) continue;
      const x=p[i], z=p[i+2]+.009;
      const strap=ease(Math.abs(x),.054,.117)*ease(y,1.355,1.426);
      const cap=band(z,0,.077);
      p[i+1]+=strap*(.014*cap-.005);
      p[i]+=Math.sign(x)*strap*(.004*cap-.002);
      p[i+2]+=.075*z*strap*(1.-cap);
    }
    for(const [i,r] of wrists) {
      p[i+1]=1.383+(p[i+1]-1.383)*r;
      p[i+2]*=r;
    }
    return line(p,extend(n,4));
  };
}
// Retain the inner return under each cuff. Both the skin and its covering
// follow the same rising side line, leaving the knee pads and rig intact.
// Work in the rest mesh once per kit so the fill, ink and export agree.
function tailorKit(p, parts) {
  const smooth=THREE.MathUtils.smoothstep;
  for(let i=0,j=0;i<p.length;i+=3,j+=4) {
    const tag=parts[j], x=p[i], y=p[i+1], z=p[i+2], ax=Math.abs(x);
    if(tag===31 && ax<.403){
      // Tuck the opening and round the underside. Leave the wrist
      // seam and all of the hand data in their original positions.
      const tuck=1-smooth(ax,.30,.33);
      const turn=band(ax,.353,.051);
      const widen=1+.15*turn-.088*tuck;
      p[i+1]=1.383+(y-1.383)*widen-.003*tuck;
      p[i+2]=-.009+(z+.009)*widen;
      p[i]+=Math.sign(x)*.004*tuck;
    }
    if(ax>.26) continue;
    if(tag>=28 && tag<=30 && ax>.078 && y>1.185 && y<1.448) {
      // Sweep the horizontal return down under the arm, between the
      // front and back straps. Ease into the shoulder instead of
      // stopping at a square corner. Move lining and tape together.
      const pit=1-smooth(Math.abs(z-.008),.011,.084);
      const edge=smooth(ax,.078,.127);
      const turn=band(y,1.307,.122)*edge;
      const strap=band(y,1.337,.105)*edge*(1-pit);
      // Round the corner of the bias tape into the lower return.
      // Lifting the front and back of the curve leaves fabric under
      // the arm, including on narrow builds and during an overhead hit.
      const corner=turn*band(y,1.296,.063);
      p[i+1]-=(.007+.032*pit)*turn-.014*(1-pit)*corner;
      p[i]-=Math.sign(x)*(.009*strap+.004*turn+.003*corner);
      p[i+2]+=Math.sign(z)*(.005*strap-.004*(1-pit)*corner);
      // Turn the front binding up and back gradually. The flat strip
      // on the source cut projected as a sharp shelf in side view.
      const roll=smooth(z,.038,.091)*edge*band(y,1.308,.071);
      p[i+1]+=.0035*pit*turn+.006*roll*smooth(y,1.309,1.348);
      p[i+2]-=.0075*roll;
      p[i]+=Math.sign(x)*.011*roll;
      // Round both ends of the U where the strap drops into the side seam.
      // Use the same falloff on the separate binding tube and the cut edge.
      const bend=band(y,1.295,.032)*band(Math.abs(z-.014),.065,.019)*edge;
      p[i]+=Math.sign(x)*.003*bend;
      p[i+1]+=.0035*bend;
      p[i+2]-=Math.sign(z)*.003*bend;
      // Round the inside of the armscye. A short, nearly level run
      // between the front and return used to form a point in profile.
      const arc=band(p[i+1],1.301,.047)*smooth(p[i+2],.059,.084)*edge;
      p[i+2]-=Math.min(.008,.56*Math.max(0,p[i+2]-.071))*arc;
      p[i]+=Math.sign(x)*.003*arc;
    }
    if(tag>=28 && tag<=30 && y>1.265 && z>.04) {
      // Recut the V through all three pieces, including the turned edge.
      // Ease its tip forward along the slope of the upper rib cage.
      const neck=smooth(y,1.297,1.362)*(1-smooth(y,1.362,1.452))*(1-smooth(ax,.007,.096))*smooth(z,.04,.089);
      // Roll the tip of the V into the front panel. Move the facing
      // and the fabric together so the fine outline stays continuous.
      const tip=neck*(1-smooth(ax,0,.027));
      p[i+1]+=.002*tip-.033*neck;
      p[i+2]+=.012*neck-.003*tip;
      p[i]*=1+.18*neck;
    }
    if(y<.57 || y>1.12) continue;
    if(tag>=28 && tag<=30) {
      // Reduce the flare over the waistband without taking up the slack
      // needed at the front when leaning over for a pass.
      const hem=1-smooth(y,.914,1.095);
      p[i]*=1-.144*hem;
      p[i+2]*=1-hem*(z<0?.162:.092);
      p[i+1]+=(.019+.011*smooth(ax,.036,.165))*hem;
    }
    if(tag!==20 && tag!==21) continue;
    const edge=smooth(ax,.042,.184);
    const cuff=(.031+.040*edge)*smooth(y,.573,.716)*(1-smooth(y,.722,.983));
    p[i+1]+=cuff;
    const dx=x-Math.sign(x)*.094;
    if(tag===20){
      // The cut edge of the original thigh is uneven. Extend the
      // hidden part inside the return to seal it even on a bent leg.
      p[i+1]+=.047*smooth(y,.641,.718);
      // The quad widens just below the band and narrows towards the knee.
      const muscle=band(y,.689,.136);
      p[i]+=dx*(.194*muscle+.055*band(p[i+1],.757,.084));
      p[i+2]+=z*.106*muscle;
      // The posterior thigh carries the panel down to the knee, while
      // the front and inner edges retain their original clearance.
      const upper=band(p[i+1],.753,.155)*smooth(-z,.020,.072);
      p[i+2]-=(.011+.008*band(p[i+1],.767,.092))*upper;
    }else{
      const rim=(1-smooth(y,.741,.846))*smooth(Math.hypot(dx,z),.052,.083);
      p[i]-=dx*.126*rim*edge;
      p[i+2]-=z*.092*rim;
      // Round the rear panels over the seat and fade out below the belt.
      // Blend the whole rear panel into the sacrum and upper thigh. Two
      // short separate bulges over the leg axes left a ledge in profile.
      const seat=band(p[i+1],.855,.166)*smooth(-z,.016,.107);
      p[i+2]-=.018*seat*(.90+.10*band(Math.hypot(x,.018),.067,.128));
      p[i]+=x*.029*seat;
      // Roll the return over the upper thigh. A high point on the
      // upper rim used to leave an angular shelf under the waistband.
      const leg=band(p[i+1],.785,.069),sacrum=band(p[i+1],.920,.080);
      p[i+2]-=smooth(-z,.023,.088)*(.008*leg+.012*sacrum);
      // Slight rolled return at the actual edge of each leg. Fade out
      // inside the gusset so the two legs can pass during a cross step.
      const roll=band(p[i+1],.783+.040*edge,.012)*smooth(ax,.032,.08);
      p[i]+=dx*.024*roll;
      p[i+2]+=z*.021*roll;
      // Bring the return back towards the hamstring. Ease it out before
      // the widest part so the hem follows the leg without a shelf.
      const returnEdge=(1-smooth(p[i+1],.752,.832))*smooth(-z,.034,.086);
      p[i+2]+=.014*returnEdge;
      // The raised cuff compresses the side panel vertically. Blend its
      // outer arc into the thigh over the corresponding range of heights.
      p[i]*=1-.050*band(p[i+1],.864,.082);
      // The waistband sits underneath the striped shirt, including
      // when the support leg rotates and the shirt twists above it.
      const belt=smooth(y,.833,.975);
      p[i]*=1-.170*belt;
      p[i+2]*=1-.195*belt;
    }
  }
}
function personalKit(kit, style) {
  const refine=kit.refine ??= closePanel(kit);
  const encoded=kit.h.shapes[style];
  const p=kit.p.slice(), n=kit.n.slice();
  if(encoded!==''){
    const delta=new Int8Array(bytes(encoded).buffer);
    if(delta.length!==kit.p.length) throw new Error('Invalid court mesh for '+style);
    for(let i=0;i<p.length;i++) p[i]+=delta[i]*.00025;
  }
  tailorKit(p,kit.x);
  // The source shirt already projects over the upper ribs. Remove that
  // overlap before grading the panel, then derive both LODs and their
  // normals from the same pattern. Pin the armholes and collar binding.
  for(let i=0,j=0;i<p.length;i+=3,j+=4) {
    if(kit.x[j]<28 || kit.x[j]>30) continue;
    const u=Math.abs(p[i]), y=p[i+1], z=p[i+2];
    if(y<.98 || z<.020) continue;
    const front=THREE.MathUtils.smoothstep(z,.056,.12);
    const side=1-THREE.MathUtils.smoothstep(u,.084,.143);
    const top=1-THREE.MathUtils.smoothstep(y,1.355,1.40);
    const ribs=THREE.MathUtils.smoothstep(z,.020,.094)*(1-THREE.MathUtils.smoothstep(u,.087,.170));
    const lap=.009*band(y,1.112,.132)+.004*band(y,1.239,.127);
    const shoulder=.014*band(y,1.320,.084)*THREE.MathUtils.smoothstep(z,.071,.101);
    p[i+2]+=ribs*(lap-shoulder)-.026*band(y,1.306,.125)*front*side*top;
    // Finish the V under the neckline. The seam previously stood off
    // the collarbone when viewed in profile, especially on the far strap.
    if(y>1.346&&u<.112){
      const f=THREE.MathUtils.smoothstep(y,1.346,1.413)*(1-THREE.MathUtils.smoothstep(u,.059,.112));
      const tip=THREE.MathUtils.smoothstep(z,.022,.088)*(1-THREE.MathUtils.smoothstep(y,1.418,1.460));
      p[i+2]-=.025*f*tip;
    }
  }
  return refine(p,n);
}
// UV offset in turns and slope in turns/metre, matched to the scalp part.
const parting = {
  t_chart:[-0.040,0.24], t_wake:[0.030,-0.18], t_reef:[-0.018,0.10], t_sail:[0.051,-0.31],
  t_rill:[0.000,-0.00], t_bank:[-0.052,0.32], t_pearl:[-0.007,0.04], r_tempo:[0.040,-0.24],
  r_brass:[-0.041,0.25], r_sync:[0.000,-0.00], r_echo:[-0.011,0.07], r_swing:[0.015,-0.09],
  r_bass:[0.062,-0.38], r_click:[0.003,-0.01], p_stem:[-0.043,0.26], p_ridge:[0.022,-0.14],
  p_ash:[-0.034,0.20], p_peak:[0.039,-0.23], p_leaf:[0.006,-0.04], p_grove:[0.044,-0.26],
  p_moss:[-0.030,0.18], f_lens:[0.055,-0.33], f_dawn:[-0.021,0.13], f_arc:[-0.003,0.01],
  f_glint:[-0.055,0.33], f_prism:[-0.014,0.08], f_halo:[0.029,-0.17], f_lux:[0.021,-0.13],
  ace:[.022,-.19], setter:[-.047,.24], lefty:[.034,-.28], elegant:[-.063,.11],
  wave:[.042,-.33], neat:[.051,-.32], shortpony:[-.028,.22], halfup:[-.032,-.26],
  slick:[.011,.30], inkbob:[.027,-.19], cloud:[-.035,.26], samurai:[-.036,.32],
  cannon:[0,.28], wall:[.032,.13], violet:[-.045,.33], twin:[.022,.19],
  braidtail:[.039,-.29], sidetail:[-.059,.27], tuck:[-.046,.18], longwave:[-.024,.19]
};
export async function loadModel(style,wear='body') {
  const rebuild=styles.has(style) && wear==='body';
  const [body,hair,F,ink,kit,drawing,hairCel] = await Promise.all([
    wear==='body' ? (fittedBody ??= courtBody()) : get(wear),
    style ? get('hair_'+style) : null,loadFace(),tex('ink.png'),
    rebuild ? get('court-kit') : null,
    rebuild ? tex('jersey-ink.svg') : null,
    style ? hairDrawing() : null
  ]);
  const hs=hair ? await tex(hair.h.shade>=36 ? 'hairshade3.png' : 'hairshade2.png') : null;
  const j=body.h.j.map(a=>a.slice());
  if(hair) hair.h.j.forEach((p,i)=>{j[28+i]=p;});
  const name=wear+'|'+style;
  const geo=fused[name] || fuse(name,kit?[personalKit(kit,style),handsOnly(body),hair]:hair?[body,hair]:[body]);
  return {...geo,drawing,hairCel,vol:hair?volume(hair):null,tufts:hair?hair.sway:null,F,ink,hs,
    h:{court:!!kit,fit:kit?{...body.fit,head:.805,neck:-.005,upper:1.206,fore:1.163}:body.fit,j,ch:hair?hair.h.ch:[],shade:hair?hair.h.shade%36:-1,head:hair?.h.head||[0,1.62,-.01,.16]}};
}

// points of an arm that must stay outside of the head: bone counted from the upper arm, along it, across it, how thick she is there
const HAND = [[0, .20, 0, .042], [1, .02, 0, .040], [1, .09, 0, .034], [1, .16, 0, .030], [1, .22, 0, .026], [2, .045, .026, .0135], [2, .045, -.024, .0135], [2, .063, .021, .0100], [2, .056, -.024, .0095]]; // fingers and thumb: see feel() in hand.js
const UPPER = [[1, .036], [.72, .038]];
const ARM_ = [[.42, .035], [.80, .028], [1.1, .024]], TIPS = [3, 1, 7, 10, 8, 9, 2, 6, 5]; // the same for trunk and thighs: forearm, wrist, palm; tips of middle, index and little finger and of the thumb, both joints of the thumb, and the joints that stick out of a fist
const PALM = [[2, .02, 0, .015], [2, .055, .016, .0115], [2, .055, -.018, .0115]];
// The fitted jersey of a player from the hips up: height, half width, half depth, how far forward its middle is, how square the outline is (2: an ellipse). Fitted to cuts through the
// real cloth of the broadest build (dev/extra/fittrunk.py): below the collarbones the table lies 2 mm inside to 5 mm outside of it, around the collar 4 mm inside to 13 mm outside.
const TRUNK = [[.80, .176, .134, -.005, 2], [.862, .1745, .1330, -.005, 2.2], [.89, .175, .1336, -.0044, 2.3], [.92, .165, .1280, -.004, 2.3], [.95, .160, .1198, -.0033, 2.2], [.98, .1505, .1122, -.0023, 2.2], [1.01, .140, .1058, -.0012, 2.2], [1.04, .135, .1008, 0, 2.1], [1.085, .130, .0973, .0021, 2.1], [1.13, .1325, .0998, .0041, 2.1], [1.19, .140, .1067, .0091, 2.2], [1.26, .1480, .1138, .0132, 2.3], [1.32, .1505, .1086, .0069, 2.3], [1.34, .166, .1072, .0018, 2], [1.36, .179, .1026, -.0017, 1.9], [1.38, .1925, .0940, -.0035, 1.8], [1.395, .186, .0885, -.0063, 1.8], [1.41, .179, .0840, -.0095, 1.8], [1.425, .131, .0765, -.0116, 2], [1.455, .080, .055, -.012, 2]];
// Interpolate the four entries from a single height lookup per probe.
const trunkSample = new Float64Array(5);
function trunkSection(y) {
  let i=1;
  while(i<TRUNK.length-1 && y>TRUNK[i][0])i++;
  const a=TRUNK[i-1], b=TRUNK[i], u=clampN((y-a[0])/(b[0]-a[0]),0,1);
  for(let k=1;k<=4;k++)trunkSample[k]=a[k]+(b[k]-a[k])*u;
  return trunkSample;
}
const NEAR = [[1, .02, .040], [1, .11, .034], [1, .20, .028], [2, .05, .020], [4, .03, .014]]; // elbow, forearm, wrist, palm, fingers
export const detail = { hi: 355, lo: 310 }; // from this height on the screen every single lock is drawn; a slow phone starts later
// Extra projection and compliance share one grade. Keep the base seam
// height, armholes and waist fixed across the two cuts of the jersey.
function fullness(look) {
  const d = look.chestDepth || 0;
  const base=d < .036 ? 0 : .60 + .40 * clampN((d-.036)/.013,0,1);
  return sizeBlend(look,base,0,1);
}
// Vary the two components of the original grade continuously. Editing the
// bust never crosses the pattern-size break at .036 or resizes the waist.
function sizeBlend(look,base,min,max) {
  const t=clampN(look.size||0,-1,1);
  return base+Math.abs(t)*((t>0?max:min)-base);
}
// Use each player's existing frame and jersey measurements. The two
// factors are independent: a broad frame can have either cut of shirt.
export function courtCut(look) {
  const frame=clampN(((look.build||0)+.4)/1.4,0,1);
  const fit=clampN(((look.chestDepth||0)-.005)/.044,0,1);
  const waist=.044+.022*(1-frame)+.012*fit;
  // Distribute a frame edit across adjacent sections, never around a
  // single point. Gameplay height, jump and the bone lengths stay fixed.
  const w=clampN((look.sculpt?.waist||0)/100,-1,1);
  const h=clampN((look.sculpt?.hips||0)/100,-1,1);
  const q=clampN((look.sculpt?.thigh||0)/100,-1,1);
  return new THREE.Vector4(.119+.881*waist-.053*w-.009*h,.074+.64*waist-.036*w-.006*h,
    .025+.017*frame+.019*fit+.044*h+.008*q,.016+.044*frame+.031*q+.008*h);
}
const band=(y,centre,span)=>Math.max(0,1-((y-centre)/span)**2)**2;

export function courtDepth(look) {
  // The first range is the original pattern, including both endpoints.
  // Add a common allowance beyond it, even for stock rigs at the old max.
  const extra=clampN((look.size||0)-1,0,1);
  return look.chestDepth ? sizeBlend(look,.051+.365*look.chestDepth,.040,.079)+.032*fullness(look)+.066*extra : 0;
}
export function supportedDepth(look) {
  // The outer jersey spans the supported bust. Grade its projection by
  // player while leaving the collar, armholes and garment waist fixed.
  return look.chestDepth ? .026 + look.chestDepth * 1.25 : 0;
}
// Only lift the three ink layers over the fringe. Drawing the whole head
// here used to put a second scalp in front of the hair and discard it per pixel.
function fringeInk(face) {
  const geo = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(face.geo.attributes)) geo.setAttribute(name, attr);
  geo.setIndex(face.geo.index);
  const {line, brow} = face.F.h.rng;
  geo.setDrawRange(line[0], brow[0] + brow[1] - line[0]);
  return geo;
}

export class Character {
  // look: { skin, hair:[base,tip,light,ribbon], root:[from,to], eye:[dark,mid,glow], iris, shape, brow, lash, build } ; kit: { k:[8 colours], s:[3 colours], pat, print }
  constructor(model, look, kit, opt = {}) {
    this.m = { h: { ...model.h } }; const h = this.m.h, col = c => new THREE.Color(c); this.court=!!h.court; this.look = look; this.scale = (opt.height || 1.76) / 1.76; this.bind = h.j.map(a => V(...a)); this.q = Array.from({ length: NB }, Q); this.wq = Array.from({ length: NB }, Q); this.wp = Array.from({ length: NB }, () => V()); while (this.bind.length < NB) this.bind.push(V()); this.off = this.bind.slice(0, 40).map((b, i) => PARENT[i] < 0 ? b.clone() : b.clone().sub(this.bind[PARENT[i]]));
    this.headFit = h.fit?.head ?? (kit.illustrated ? .87 : 1);
    for (const i of [8, 9, 15, 16]) this.off[i].x *= armScale(i - 1, h.fit);
    this.wide = kit.illustrated || (opt.wear && opt.wear !== 'body') ? .008 : 0; this.off[5].y += this.wide ? .009 : h.fit?.neck ?? .016; // a slim, visible neck
    [this.hairX, this.hairZ, this.crown = 1.763] = model.vol || [.117, .137]; this.root = V(); this.rootQ = Q(); this.hip = V(); this.B = new Float32Array(NB * 12); this.par = PARENT.slice(); this.chains = []; this.face = new Face(model.F, look.shape || {}); h.eye = this.face.eye; h.mouth = this.face.mouth;
    for (const c of h.ch) { c.b.forEach((b, k) => { this.par[b] = k ? c.b[k - 1] : 5; this.off[b] = this.bind[b].clone().sub(this.bind[this.par[b]]).multiplyScalar(this.headFit); }); const pts = [...c.b.map(b => this.bind[b].clone()), V(...c.tip)]; const L = pts.slice(1).map((p, i) => p.distanceTo(pts[i]) * this.scale * this.headFit); this.chains.push({ b: c.b, front: !!c.front, back: !!c.back, lim: c.lim, kk: c.kk || 1, b0: V(), L, dir: pts.slice(1).map((p, i) => p.clone().sub(pts[i]).normalize()), fr: pts.slice(1).map(p => p.clone().sub(this.bind[3])), p: pts.slice(1).map(() => V()), v: pts.slice(1).map(() => V()), init: false }); const Lc = this.chains[this.chains.length - 1], A = this.bind[4], B = this.bind[0]; Lc.R = pts.slice(1).map(p => { const u = clampN(p.clone().sub(A).dot(t1.copy(B).sub(A)) / t1.lengthSq(), 0, 1); return clampN(p.distanceTo(t2.copy(A).addScaledVector(t1, u)) - .004, .09, .148); }); }
    // The loose curtains beside the ears start above the shoulders.
    // A full torso capsule at the neck spreads them sideways even at
    // rest. Use the fitted head width there, widening over the shoulders.
    for (const c of this.chains) {
      if (!c.lim || c.front || Math.abs(this.bind[c.b[0]].x)<.08) continue;
      c.R[0]=.090*this.headFit;
      c.R[1]=.117*this.headFit;
    }
    this.tufts = (model.tufts || []).map((g, i) => { if (!g) return null; const t = V(...g.t), e = V(...g.t).sub(V(...g.r)).normalize(), n = V(g.t[0] / .0117, (g.t[1] - 1.628) / .0175, (g.t[2] + .010) / .0156).normalize(); n.addScaledVector(e, -n.dot(e)).normalize(); const L = clampN(g.L, .07, .42), w = Math.sqrt(225 * .10 / L) * [1, 1.09, .93, 1.05, .96, 1.11, 1, 1.07, .92, 1.10, .95, 1.04][i]; return { i, t: t.sub(this.bind[5]), e, n, L, k: w * w, c: 2 * .64 * w, lim: Math.min(.36 * Math.min(L, .24), .072) * [.50, .58, .85, 1, 1, 1, 1, 1, 1, 1, .85, .58][i], low: g.t[1] < 1.485, wt: clampN(g.L / .17, .35, 1.7), x: V(), d: V(), u: V(), w: V(), on: false }; }).filter(Boolean);
    // The bob bends from the original scalp guides. Keep its shorter tips
    // close to the nape even on an abrupt stop or change of direction.
    if (look.style === 'quick') for (const t of this.tufts) {
      t.k *= 1.18;
      t.c = 1.08 * Math.sqrt(t.k);
      t.freeLift = Math.min(.051, t.lim * .95);
      t.lim = Math.min(.020, t.lim * .58);
    }
    this.tfill = this.tufts.length ? (model.tufts || []).map((g, i) => g ? null : [i, this.tufts.map(t => t.i).sort((a, b) => Math.min(Math.abs(a - i), 12 - Math.abs(a - i)) - Math.min(Math.abs(b - i), 12 - Math.abs(b - i)))[0]]).filter(Boolean) : [];
    this.fg = Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, 0)); this.pts = [0, 1].map(() => Array.from({ length: 11 }, () => [0, 0, 0, 0])); this.hem = [36, 37, 38, 39].map(b => ({ b, p: V(), v: V(), init: false })); this.used = new Set(h.ch.flatMap(c => c.b)); const H = look.hair || ['#222', '#222', '#555', '#fff'], K = kit.k.map(col), g4 = (a, d) => new THREE.Vector4(...(a || d));
    this.depth = this.wide ? 0 : this.court ? courtDepth(look) : supportedDepth(look);
    this.fullness = this.court && this.depth ? fullness(look) : 0;
    this.band=new THREE.Vector4();
    this.fitBand();
    // Bind-space centre of the contour. Only the weighted front moves.
    this.fit = new THREE.Vector2(this.depth, this.court ? this.fittedHeight() : 1.26 - .37 * this.depth);
    this.restFit = this.court ? this.fit.y : 0;
    this.cut = this.court ? courtCut(look) : null;
    this.section = new THREE.Vector2();
    this.support = new THREE.Vector2();
    this.bank = this.bankSpeed = this.bankOffset = this.bankRate = 0;
    this.supportLag = this.shear = 0;
    this.sideX = this.sideZ = this.sideVX = this.sideVZ = this.drift = this.driftRate = 0;
    this.fitY = null; this.fitSpeed = this.fitOffset = this.fitRate = this.travel = 0;
    this.tug = new THREE.Vector2();
    this.hemFit = new THREE.Vector4(0,0,0,0);
    this.projection=this.court?rearDepth(look):0;
    this.seatSize=this.court?seatSize(look):0;
    this.seat = new THREE.Vector4(0,0,0,0);
    this.cloth = new THREE.Vector3(1, 1, 1);
    // A shared skin swatch keeps the face, fingers, ears, neck and
    // sleeves' cutouts in the same tonal range on the bright court.
    const skin=col(look.skin);
    this.tintSkin(skin);
    this.u = {
      uCap:{value:new THREE.Vector4(0,0,0,0)},
      uSpacing: { value:look.spacing||0 },
      uBand: { value:this.band },
      uPanelSpan: { value:this.span },
      uContour: { value:this.contour },
      uVolume: { value:new Float32Array(VOLUME_SIZE) },
      uParting: { value: new THREE.Vector2(...(parting[look.style] || [0,0])) },
      uDraft: { value:new THREE.Vector4(0,0,0,0) },
      uSport:{value:Array.from({length:3},()=>new THREE.Vector4(0,0,0,0))},
      uBreath: { value:0 }, uSweat: { value: new THREE.Vector3() }, uHairLift: { value:0 }, uBangs: { value:new THREE.Vector4() }, uFringe: { value: new THREE.Vector2() }, uPalm: { value: new THREE.Vector4() }, uTousle: { value: new THREE.Vector4(0,0,0,0) }, uRuffle: { value: new THREE.Vector4(0,0,0,0) }, uBrace:{ value:0 }, uDraw: { value: this.court||kit.illustrated?1:0 }, uCloth: { value: this.cloth }, uTug: { value: this.tug }, uHem: { value: this.hemFit }, uSeat: { value: this.seat }, uProjection:{value:this.projection}, uSeatSize:{value:this.seatSize}, uCut: { value:this.cut || new THREE.Vector4(0,0,0,0) }, uFit: { value: this.fit }, uSupport: { value: this.support }, uDrift: { value: 0 }, uRest: { value: this.restFit }, ...shared, uB: { value: this.B }, uGlow: { value: 0 }, uGlowCol: { value: col('#ff661a') }, uFlash: { value: 0 }, uLit: { value: 0 }, uFade: { value: 1 }, uSmP: { value: new THREE.Vector4(0, 0, 0, 0) }, uSmA: { value: new THREE.Vector4(1, 0, 0, -1) }, uWide: { value: 1 }, uUp: { value: V(0, 1, 0) }, uFwd: { value: V(0, 0, 1) }, uSkin: { value: skin }, uBuild: { value: look.build || 0 }, uK: { value: K }, uS: { value: kit.s.map(col) }, uSw: { value: Array.from({ length: 12 }, () => V()) }, uFg: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uH: { value: [...H.slice(0, 4).map(col), new THREE.Color(...(look.root || [2, 3]), 0), col(H[4] || H[0])] }, uPat: { value: kit.pat || 0 }, uSlv: { value: g4(look.sleeve, [0, 0, 0, 0]) }, uPrint: { value: kit.print || blank() }, uDrawing: { value: model.drawing || blank() }, uHairCel: { value: model.hairCel || blank() }, uHead: { value: new THREE.Vector4(...h.head) } };
    const E = look.eye || ['#2a1a18', '#7a4a2c', '#e8a860']; this.fu = { ...this.u, uInkT: { value: model.ink }, uHS: { value: model.hs || blank() }, uHSr: { value: new THREE.Vector4(0, 0, 0, 0) }, uLash: { value: col(look.lash || '#2a1820') }, uBrow: { value: col(look.browc || H[0]) }, uI0: { value: col(E[0]) }, uI1: { value: col(E[1]) }, uI2: { value: col(E[2]) }, uFx: { value: new THREE.Vector4(0, 0, 0, 0) }, uEP: { value: new THREE.Vector4(look.iris || 1, 1, 1, 0) }, uEy: { value: new THREE.Vector4(look.lineW || 0, look.lashW || 0, look.browW || 0, look.lashA ?? 1) }, uLook: { value: new THREE.Vector2() }, uLift: { value: 0 }, uOver: { value: 0 }, uMO: { value: 0 }, uXe: { value: 0 }, uSh: { value: new THREE.Vector2() } }; if (h.shade >= 0) { const n = 6, i = h.shade; this.fu.uHSr.value.set(-.105 - .210 * (i % n), .255 + .300 * Math.floor(i / n), 1 / (.210 * n), 1 / (.300 * 6)); }
    this.fu.uMark={value:new THREE.Vector4(...(look.shape?.mark||[0,0,0,0]))};
    const traits=look.shape||{};
    this.fu.uPigment={value:new THREE.Vector2(traits.blush||0,traits.lipShade||0)};
    this.fu.uFeatures={value:new THREE.Vector4((traits.nose||0)*1000,
      (traits.lip||0)*1000,traits.mw||0,.12-(traits.stroke||0)*1.55)};
    const mat = (vs, fs, u, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, ...o }), mesh = (g, m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; return o; };
    this.layers = model.layers;
    this.contours = model.contours;
    this.hairGeo = [model.lowHair, model.hair];
    this.lowTorso = model.lowTorso;
    this.body = mesh(this.layers?.[1][0] || model.torso || model.geo, mat(VERT, FRAG, this.u), 3); this.hair = mesh(model.hair || model.geo, mat(VERT, FRAG, this.u, { defines:{ HAIR_PASS:1 }, stencilWrite: true, stencilRef: 64, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }), 3.1); this.hair.visible = !!model.hair; this.skin = mesh(this.face.geo, mat(FVERT, FFRAG, this.fu, { transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }), 3.2);
    this.over = mesh(fringeInk(this.face), mat(FVERT, FFRAG, { ...this.fu, uLift: { value: .055 }, uOver: { value: 1 } }, { transparent: false, depthWrite: false, stencilWrite: true, stencilRef: 64, stencilFunc: THREE.EqualStencilFunc, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), 3.4); // brows and lashes shimmer through the fringe, as in every cartoon
    this.lineHair = mesh(this.contours[1][1],mat(OVERT,OFRAG,this.u,{defines:{ HAIR_PASS:1 },side:THREE.BackSide}),4);
    this.lineB = mesh(this.contours[1][0], mat(OVERT, OFRAG, this.u, { side: THREE.BackSide }), 4); this.lineF = mesh(this.face.geo, mat(FOVERT, FOFRAG, this.fu, { side: THREE.BackSide }), 4);
    this.shadow = mesh(model.shadow || model.low, mat(SVERT, SFRAG, { ...shared, uB: this.u.uB, uSun: { value: V(.22, 1, .26) } }, { transparent: true, depthWrite: false, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 1);
    if(this.court){
      const uniforms={ uB:this.u.uB, uS:this.u.uS, uFade:this.u.uFade, uInk:shared.uInk,
        uFit:this.u.uFit, uBand:this.u.uBand, uRest:this.u.uRest };
      const material=mat(CONTACT_V,CONTACT_F,uniforms,{
        transparent:true, depthWrite:false, side:THREE.DoubleSide,
        polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1
      });
      material.forceSinglePass=true;
      this.contactShade=mesh(contactGeometry(),material,1.1);
      this.shadow.add(this.contactShade);
      // The stencil and contact passes share an object-space bound on
      // the floor. Update from the same skin palette as the vertex pass
      // so a replay never uses the live location of an athlete.
      const floor=new THREE.Sphere(V(),1.67*Math.max(1,this.scale));
      this.shadow.boundingSphere=this.contactShade.boundingSphere=floor;
      // Faces move in the skin palette, not via an Object3D transform.
      const face=new THREE.Sphere(V(),.39*Math.max(1,this.scale));
      for(const layer of [this.lineF,this.skin,this.over]) {
        layer.boundingSphere=face;
        layer.frustumCulled=true;
      }
      this.shadow.frustumCulled=this.contactShade.frustumCulled=true;
    }
    this.mesh = new THREE.Group(); this.mesh.add(this.body, this.hair, this.skin, this.over);
    if (this.layers) {
      this.uniform = mesh(this.layers[1][1], this.body.material, 3);
      this.garment=kitShell(this);
      if(this.garment && this.depth)this.volume=new SoftVolume(this);
      this.mesh.add(this.uniform);
      // Keep the separate layers available for hand/hem fitting.
      this.farBody=mesh(this.lowTorso,this.body.material,3);
      this.farBody.visible=false;
      this.mesh.add(this.farBody);
    }
    this.line = new THREE.Group(); this.line.add(this.lineB, this.lineHair, this.lineF); this.group = new THREE.Group(); this.group.add(this.mesh, this.line, this.shadow); this.blink = 1 + Math.random() * 3; this.expr = { m: 0, e: 0 }; this.fd = 1; this.gH = model.geo; this.gL = model.low; this.gT = model.torso; this.px = 9999; this.seen = true;
  }
  fitBand(){
    // The pattern grade is independent of the support underneath it.
    // Projection is reduced, the lower turn is lifted, while the top
    // of the panel stays on the same seam even at maximum lift.
    const t=this.court ? clampN(.5+.5*(this.look.tension||0),0,1) : 0;
    const grade=THREE.MathUtils.smoothstep(this.depth,.040,.111);
    const rise=t*(.007+.010*grade);
    const ease=this.extra=THREE.MathUtils.smoothstep(this.depth,.111,.177);
    // Keep the upper seam on the ribs. The weight of a larger cut moves
    // the broadest part down inside the panel. A tight band takes up some
    // of that drop. The height control remains an independent adjustment.
    const free=1-t;
    const drop=(.013*grade+.026*ease)*(.30+.70*free);
    const front=1-t*(.204+.118*grade)-.051*ease*free*free;
    const [,depth,width,lower,shift,upperCap,lowerCap]=CONTOURS[this.court && this.look.contour || 0];
    const cut=1-.27*t;
    this.contour??=new THREE.Vector2();
    this.contour.set(upperCap*cut,lowerCap*cut);
    this.contourDrop=shift*cut;
    this.band.set(front*(1+(depth-1)*cut),t,.136-rise,.036+.009*grade+drop+this.contourDrop);

    const g=THREE.MathUtils.smoothstep(this.depth,.053,.070)+THREE.MathUtils.smoothstep(this.depth,.070,.101);
    const high=Math.max(0,(this.look.level||0)-.0125);
    this.span??=new THREE.Vector4();
    this.span.set(.095+.003*g+.016*ease,.166+.022*ease,
      this.band.z+this.band.w+.012*ease-high,.084-.061*t+.072*ease);
    this.span.x*=1+(width-1)*cut;
    this.span.y*=1+(lower-1)*cut;
    this.span.w+=.20*(width-1)*cut;
    this.lever=.095+.032*ease*this.band.x;
    this.halfSpan=.068+(this.look.spacing||0);
    this.rise=this.look.level||0;
  }
  panelHeight(){
    return this.restFit-(this.band?.w||0);
  }
  fittedHeight() {
    return 1.282-.18*(this.depth-.032*this.fullness)+(this.look.level||0)+(.136-this.band.z);
  }
  // The editor uses the same player and the same material instances while
  // adjusting a slider. Remeasure only if the shirt pattern has changed.
  refit(look,drag=false) {
    const before=this.look, H=look.hair, E=look.eye, u=this.fu, s=look.shape;
    this.look=look;
    u.uMark.value.fromArray(s.mark||[0,0,0,0]);
    u.uPigment.value.set(s.blush||0,s.lipShade||0);
    u.uEy.value.y=look.lashW||0;
    const changed=k=>k!=='mark'&&k!=='lipShade'&&k!=='blush'&&s[k]!==before.shape[k];
    if(Object.keys(s).some(changed)||Object.keys(before.shape).some(changed)){
      this.face.refit(s);
      u.uFeatures.value.set((s.nose||0)*1000,(s.lip||0)*1000,s.mw||0,.12-(s.stroke||0)*1.55);
      u.uEy.value.z=look.browW||0;
      u.uEP.value.x=look.iris||1;
    }
    if(H!==before.hair){
      for(let i=0;i<4;i++)if(H[i])u.uH.value[i].set(H[i]);
      u.uH.value[5].set(H[4]||H[0]);
      u.uBrow.value.set(look.browc||H[0]);
    }
    if(E!==before.eye)for(let i=0;i<3;i++)u['uI'+i].value.set(E[i]);
    if(look.skin!==before.skin)this.tintSkin(u.uSkin.value.set(look.skin));
    if(!this.volume)return;
    if(['waist','hips','thigh','projection'].some(id=>look.sculpt?.[id]!==before.sculpt?.[id])){
      this.cut.copy(courtCut(look));
      u.uProjection.value=this.projection=rearDepth(look);
      u.uSeatSize.value=this.seatSize=seatSize(look);
      this.patternDirty=true;
    }
    if(look.contour!==before.contour || look.size!==before.size || look.level!==before.level || look.spacing!==before.spacing || look.tension!==before.tension){
      this.depth=courtDepth(look);
      this.fullness=fullness(look);
      this.fitBand();
      this.restFit=this.fittedHeight();
      u.uRest.value=this.restFit;
      u.uSpacing.value=look.spacing||0;
      this.fit.set(this.depth,this.restFit+(this.support.x+this.support.y)*.5);
      this.patternDirty=true;
      this.volume.fit(this,false);
    }else if(look.softness!==before.softness)this.volume.fit(this,false);
    if(!drag)this.finishFit();
  }
  finishFit() {
    if(!this.patternDirty)return;
    this.garment=kitShell(this);
    this.volume.fit(this,true);
    this.patternDirty=false;
  }
  tintSkin(skin) {
    if(this.court){
      const wash=THREE.MathUtils.smoothstep(skin.g,.42,.87);
      skin.r*=.984-.024*wash;
      skin.g*=.988-.063*wash;
      skin.b*=.974-.102*wash;
    }
  }
  floorBounds() {
    const p=this.bind[1], b=this.B, sun=this.shadow.material.uniforms.uSun.value;
    const h=Math.max(0,b[16]*p.x+b[17]*p.y+b[18]*p.z+b[19])/sun.y;
    this.shadow.boundingSphere.center.set(
      b[12]*p.x+b[13]*p.y+b[14]*p.z+b[15]-sun.x*h, .006,
      b[20]*p.x+b[21]*p.y+b[22]*p.z+b[23]-sun.z*h);
    const head=this.bind[5];
    this.skin.boundingSphere.center.set(
      b[60]*head.x+b[61]*head.y+b[62]*head.z+b[63],
      b[64]*head.x+b[65]*head.y+b[66]*head.z+b[67],
      b[68]*head.x+b[69]*head.y+b[70]*head.z+b[71]);
  }
  // px: how tall she is on the screen; far away a lighter mesh does the same job, and nobody outside the picture is drawn
  view(px, seen) { const hi = px > (this.hi === false ? detail.hi : detail.lo); if (hi !== this.hi) { this.hi = hi; [this.lineB.geometry,this.lineHair.geometry] = this.contours[+hi];
      this.hair.geometry = this.hairGeo[+hi] || this.lowTorso;
      if (this.uniform) [this.body.geometry, this.uniform.geometry] = this.layers[+hi];
      else this.body.geometry = hi ? this.gT : this.lowTorso; } if (this.uniform) this.uniform.visible = seen; this.px = px; this.seen = seen; if(this.headwear)this.headwear.visible=seen; this.body.visible = this.skin.visible = this.lineB.visible = seen; this.lineHair.visible = this.hair.visible = seen && !!this.hairGeo[1]; this.lineF.visible = seen && px > 200; this.over.visible = seen && hi && px > 400;
    if(this.farBody) {
      this.farBody.visible=seen && !hi;
      this.body.visible=this.uniform.visible=seen && hi;
    }
  }
  // gives back what belongs to this figure alone
  free() {
    this.releaseAccessories?.();
    this.contactShade?.material.dispose();
    // The face owns the shared, animated attributes and the index buffer.
    const ink = this.over.geometry;
    for (const k of Object.keys(ink.attributes)) ink.deleteAttribute(k);
    ink.setIndex(null);
    ink.dispose();
    for (const k in this.face.F.at) this.face.geo.deleteAttribute(k); this.face.geo.setIndex(null); this.face.geo.dispose(); for (const o of [this.body, this.hair, this.skin, this.over, this.lineB, this.lineHair, this.lineF, this.shadow]) o.material.dispose(); }
  // someone standing right in front of the lens melts away instead of filling the picture
  fade(want, dt) { const k = this.fd + (want - this.fd) * (1 - Math.exp(-dt * (want < this.fd ? 26 : 9))); this.fd = k > .985 ? 1 : k < .02 ? 0 : k; const t = this.fd < 1, v = this.fd > 0; if (this.body.material.transparent !== t) for (const o of [this.body, this.hair, this.lineB, this.lineHair, this.lineF]) o.material.transparent = t; this.mesh.visible = this.line.visible = v; this.u.uFade.value = this.fd; }

  // forward kinematics: bind pose has every bone unrotated, so a bone's world matrix is just R and its pivot
  fk() {
    if(this.court) trunk(this);
    const s = this.scale; for (let i = 0; i < 40; i++) { const p = this.par[i], wq = this.wq[i], wp = this.wp[i]; if (p < 0) { wq.copy(this.rootQ).multiply(this.q[0]); wp.copy(this.hip).applyQuaternion(this.rootQ).add(this.root); } else { wq.copy(this.wq[p]).multiply(this.q[i]); wp.copy(this.off[i]).multiplyScalar(s).applyQuaternion(this.wq[p]).add(this.wp[p]); } }
  }
  fkFrom(i0) { const s = this.scale; for (let i = i0; i < 40; i++) { const p = this.par[i]; if (p < 0) continue; this.wq[i].copy(this.wq[p]).multiply(this.q[i]); this.wp[i].copy(this.off[i]).multiplyScalar(s).applyQuaternion(this.wq[p]).add(this.wp[p]); } }

  // Recorded people have other bodies than ours, so an elbow or a hand can end up inside the shirt or a thigh. Whatever is inside is turned out again,
  // the upper arm around the shoulder, the forearm around the elbow, just far enough to touch.
  outOf(p, r, o, chestOnly = false, braid = false, clearLegs = false) { // how far a point of the arm, r thick, has to move to be outside of trunk and thighs
    if(this.garment)return outsideKit(this,p,r,o,chestOnly,braid,false,clearLegs);
    const s = this.scale; o.set(0, 0, 0); let b = 2; for (let i = 0; i < 2; i++) { t4.copy(p).sub(this.wp[b]).applyQuaternion(qc.copy(this.wq[b]).invert()).divideScalar(s).add(this.bind[b]); const n = t4.y > 1.33 ? 3 : t4.y > 1.19 ? 2 : t4.y > 1.02 ? 1 : 0; if (n === b) break; b = n; }
    if (chestOnly && (t4.y < 1.09 || t4.y > 1.36 || t4.z < .005)) return false;
    const y = t4.y; if (y > .80 && y < 1.455) { // Enclose the outer fold of the moving jersey as well as the fitted trunk.
      const sectionAtY=trunkSection(y);
      // Allow for the front panel spanning the fitted contours between ribs and waist.
      if (this.uniform && t4.z > 0) r += .007 * clampN(1 - Math.abs(y - 1.22) / .14, 0, 1);
      // The turned hem projects past the waist profile as a hand rises from the hip.
      if (this.uniform && y < 1.02) {
        const section=this.cutAt(y);
        // The flared hem and shaped shorts overlap. Use the outermost
        // surface rather than adding their thickness twice.
        r+=Math.max(.010*clampN(1-Math.abs(y-.89)/.13,0,1),
          sectionAtY[1]*(section.x-1),sectionAtY[2]*(section.y-1));
      }
      if (this.uniform && y > .855 && y < 1.205) r += .032 * this.cloth.z * Math.sin(Math.PI * (y - .855) / .35);
      const w = this.wide || 0, A = sectionAtY[1] * this.jerseyStretch(y,t4.z) + Math.abs(this.u.uDrift.value) + (w ? .015 : .002) + r, B = sectionAtY[2] + (t4.z > 0 ? this.jerseyDepth(y) : 0) + (w ? .014 : .002) + r, pw = sectionAtY[4], x = t4.x, z = t4.z - sectionAtY[3], u = Math.abs(x) / A, v = Math.abs(z) / B, q = u >= 1 || v >= 1 ? 1 : (u ** pw + v ** pw) ** (1 / pw);
      if (q < 1) { let gx = Math.sign(x) * u ** (pw - 1) / A, gz = Math.sign(z) * v ** (pw - 1) / B; const g = Math.hypot(gx, gz), far = .10 - .065 * clampN((y - 1.38) / .05, 0, 1), d = q > .05 ? Math.min((1 - q) * q ** (pw - 1) / g, far) : far; /* near the neck nobody is pushed far */ if (q > .05) { gx /= g; gz /= g; } else { gx = x < 0 ? -1 : 1; gz = 0; } const f = d * s * (1 - clampN((y - 1.425) / .03, 0, 1)) * clampN((y - .80) / .06, 0, 1); o.set(gx * f, 0, gz * f).applyQuaternion(this.wq[b]); } }
    // The rib-cage ellipse can clear the wrist while the thumb still
    // clips the outer curve. Check the nearer moving support as well.
    if (this.restFit && y>1.11 && y<1.427 && t4.z>(braid?.053:.091) && t4.z<.285) {
      const x=t4.x-this.u.uDrift.value;
      const side=THREE.MathUtils.smoothstep(x,-.062,.062);
      const lift=this.support.y+(this.support.x-this.support.y)*side;
      const rx=.097+r, ry=.103+r, rz=.039+this.fit.x+r;
      const u=(Math.abs(x)-.067)/rx, v=(y-this.restFit-.021-lift)/ry, w=(t4.z-.097)/rz;
      const d=1-u*u-v*v-w*w;
      if (d>0 && (w>0 || braid)) {
        // Glide along the front. Across the central seam, don't yank a
        // finger sideways when the closest support changes sides.
        // The loose front braid can straddle the side of the jersey.
        // Blend the shoulder contact in before the guide crosses its
        // centre plane, so it never snaps from one side to the other.
        const gx=Math.sign(x)*Math.max(u,0)/rx, gz=(braid?Math.max(.07,w):w)/rz;
        const cover=braid?THREE.MathUtils.smoothstep(t4.z,.053,.104):1;
        const push=Math.min(.07,d/(2*Math.hypot(gx,gz)))*s*cover;
        if (push*push>o.lengthSq()) o.set(gx,0,gz).setLength(push).applyQuaternion(this.wq[b]);
      }
    }
    if (chestOnly) return o.lengthSq() > 1e-8;
    for (const a of [20, 24]) { const P = this.wp[a], E = this.wp[a + 1], ax = E.x - P.x, ay = E.y - P.y, az = E.z - P.z, u = clampN(((p.x - P.x) * ax + (p.y - P.y) * ay + (p.z - P.z) * az) / (ax * ax + ay * ay + az * az), .12, 1), dx = p.x - P.x - ax * u, dy = p.y - P.y - ay * u, dz = p.z - P.z - az * u, R = (.090 - .036 * u + (this.wide || 0) + r) * s; if (dx*dx+dy*dy+dz*dz > R*R+1e-12) continue; const l = Math.hypot(dx, dy, dz); if (l < R && l > 1e-4) { const k = Math.min(R - l, .08) / l; o.x += dx * k; o.y += dy * k; o.z += dz * k; } }
    return o.lengthSq() > 1e-8;
  }
  outOfLeg(p, r, o) { // the same for a finger and her own legs: thigh and shin, the knee included (a hand on a knee lies on it)
    if(this.garment)return outsideKit(this,p,r,o,false,false,true);
    const s = this.scale; o.set(0, 0, 0); for (const a of [20, 24]) for (let w = 0; w < 2; w++) { const P = this.wp[a + w], E = this.wp[a + w + 1], ax = E.x - P.x, ay = E.y - P.y, az = E.z - P.z, u = clampN(((p.x - P.x) * ax + (p.y - P.y) * ay + (p.z - P.z) * az) / (ax * ax + ay * ay + az * az), w ? 0 : .12, 1), dx = p.x - P.x - ax * u, dy = p.y - P.y - ay * u, dz = p.z - P.z - az * u, R = ((w ? .054 - .014 * u : .090 - .036 * u) + (this.wide || 0) + r) * s; if (dx*dx+dy*dy+dz*dz > R*R+1e-12) continue; const l = Math.hypot(dx, dy, dz); if (l < R && l > 1e-4) { const k = Math.min(R - l, .08) / l; o.x += dx * k; o.y += dy * k; o.z += dz * k; } }
    return o.lengthSq() > 1e-8;
  }
  swing(j, n, p, d) { // turns the bones j..n around joint j so that point p moves by d
    const S = this.wp[j]; t1.copy(p).sub(S); const l = t1.length(); if (l < .02) return; t2.copy(t1).cross(d); const c = t2.length(); if (c < 1e-7) return; qa.setFromAxisAngle(t2.divideScalar(c), Math.min(.6, Math.atan2(c / l, l + t1.dot(d) / l))); for (let b = j; b <= n; b++) { this.wq[b].premultiply(qa); if (b > j) this.wp[b].sub(S).applyQuaternion(qa).add(S); }
  }
  // Our heads are bigger than real ones: a hand that touched its owner's cheek or hair in the recording would be inside the head here. It is brought out
  // to the surface by turning the whole arm around the shoulder and the forearm around the elbow in turn.
  clearHead(a) {
    const F = this.pts[a === 7 ? 0 : 1], s = this.scale, h = a + 2, n = a + 5, sd = a === 7 ? 1 : -1, HP = this.wp[5], hq = qc.copy(this.wq[5]).invert(), ce = t3.set(0, .104 * s, -.002 * s).applyQuaternion(this.wq[5]).add(HP), was = (this.hl = this.hl || {})[a] = this.hl[a] || { on: false, x: 0, y: 0, z: 0 }; if (this.wp[h].distanceToSquared(ce) > .16 * s * s && this.wp[a + 1].distanceToSquared(ce) > .05 * s * s) { was.on = false; return; }
    for (let it = 0; it < 9; it++) {
      let best = .0015, k = -1, nx = 0, ny = 0, nz = 0; for (let i = 0; i < HAND.length + 11; i++) {
        const f = i < HAND.length ? null : F[i - HAND.length], h_ = f || HAND[i], b = f ? 2 : h_[0], x = f ? f[0] : h_[1], z = h_[2], r = h_[3]; t4.set(x * sd * s, f ? f[1] * s : 0, z * s).applyQuaternion(this.wq[a + b]).add(this.wp[a + b]).sub(HP).applyQuaternion(hq).divideScalar(s); const up = b === 0 || b === 1 && x < .1, X = t4.x, Y0 = t4.y - .104, sy = Y0 < 0 ? .9 : 1, Y = Y0 * sy, Z = t4.z + .002, A = (up ? .100 : this.hairX) + r, B = (up ? .140 : .150) + r, C = (up ? .125 : Z < 0 ? this.hairZ : .137) + r, a2 = 1 / (A * A), b2 = 1 / (B * B), c2 = 1 / (C * C), q2 = X * X * a2 + Y * Y * b2 + Z * Z * c2; if (q2 >= 1) continue;
        let gx = X * a2, gy = Y * b2 * sy, gz = Z * c2, g = Math.hypot(gx, gy, gz) || 1; const q = Math.sqrt(q2), deep = Math.min((1 - q) * q / g, .15); if (deep <= best) continue; gx /= g; gy /= g; gz /= g; // straight out; a hand that is deep inside leaves on the side where it was a moment ago, so it slides around the head and never jumps through it
        if (was.on && deep > .02) { const w = Math.min(2.4, (deep - .02) * 45); gx += was.x * w; gy += was.y * w; gz += was.z * w; g = Math.hypot(gx, gy, gz) || 1; gx /= g; gy /= g; gz /= g; }
        const ey = gy * sy, qa2 = gx * gx * a2 + ey * ey * b2 + gz * gz * c2, qb2 = X * gx * a2 + Y * ey * b2 + Z * gz * c2, d = (-qb2 + Math.sqrt(Math.max(0, qb2 * qb2 - qa2 * (q2 - 1)))) / qa2; best = deep; k = i; nx = gx * d; ny = gy * d; nz = gz * d; }
      if (k < 0) break; const f = k < HAND.length ? null : F[k - HAND.length], b = f ? 2 : HAND[k][0], o = tX.set(nx, ny, nz).multiplyScalar(s).applyQuaternion(this.wq[5]); tY.set((f ? f[0] : HAND[k][1]) * sd * s, f ? f[1] * s : 0, (f ? f[2] : HAND[k][2]) * s).applyQuaternion(this.wq[a + b]).add(this.wp[a + b]); if (b < 2 || !(it & 1)) this.swing(a, n, tY, o); else this.swing(a + 1, n, tY, o);
    }
    t4.copy(this.wp[a + 3]).sub(ce).applyQuaternion(hq).normalize(); was.x = t4.x; was.y = t4.y; was.z = t4.z; was.on = true;
  }
  // the same between two people standing close together: this one's arms stay outside of the other one's head and body
  outOfHead(p, r, o) {
    const s = this.scale; t4.copy(p).sub(this.wp[5]).applyQuaternion(qc.copy(this.wq[5]).invert()).divideScalar(s); const X = t4.x, Y = t4.y - .104, Z = t4.z + .002, A = this.hairX + r, B = .150 + r, C = (Z < 0 ? this.hairZ : .137) + r, q = Math.sqrt(X * X / (A * A) + Y * Y / (B * B) + Z * Z / (C * C)); if (q >= 1) return false; const gx = X / (A * A), gy = Y / (B * B), gz = Z / (C * C), g = Math.hypot(gx, gy, gz) || 1, d = Math.min((1 - q) * q / g, .15) * s / g; o.set(gx * d, gy * d, gz * d).applyQuaternion(this.wq[5]); return true;
  }
  clearOther(c) {
    if (Math.abs(this.root.y - c.root.y) > 1.2) return; for (const a of [7, 14]) { const n = a + 5, sd = a === 7 ? 1 : -1; for (let it = 0; it < 3; it++) { let hit = false; for (const [b, x, r] of NEAR) { const p = tY.set(x * sd * this.scale, 0, 0).applyQuaternion(this.wq[a + b]).add(this.wp[a + b]); let on = c.outOfHead(p, r, tX); if (!on) on = c.outOf(p, r, tX) && tX.y * 0 === 0; if (!on || tX.lengthSq() < 4e-6) continue; hit = true; const o = tG.copy(tX); if (b < 1 || it === 0) this.swing(a, n, p, o); else { this.swing(a + 1, n, p, o.multiplyScalar(.6)); p.set(x * sd * this.scale, 0, 0).applyQuaternion(this.wq[a + b]).add(this.wp[a + b]); this.swing(a, n, p, o); } } if (!hit) break; } }
  }
  // where the twenty pieces of hand k (0 left, 1 right) are at this moment: 0-3 knuckle to second joint, 4-7 on to the third joint, 8-11 on to the tip, 12-14 thumb, 15-18 palm, 19 wrist
  handPieces(k) {
    const H = this.hs = this.hs || [0, 1].map(() => ({ a: Array.from({ length: NSEG }, () => V()), b: Array.from({ length: NSEG }, () => V()), r: new Float32Array(NSEG) })), o = H[k], F = this.pts[k], s = this.scale, h = k ? 16 : 9, q = this.wq[h], P = this.wp[h], sx = k ? -1 : 1, put = (v, x, y, z) => v.set(x * sx * s, y * s, z * s).applyQuaternion(q).add(P);
    for (let i = 0; i < 4; i++) { const f = FI[i], K = KN[i], J = F[i * 2], T = F[i * 2 + 1], A = o.a[i], B = o.b[i], D = o.b[4 + i], E = o.b[8 + i]; put(A, K[0], K[1], K[2]); put(B, J[0], J[1], J[2]); put(E, T[0], T[1], T[2]); o.r[i] = (f.r[0] + f.r[1]) * .5 * s; o.r[4 + i] = (f.r[1] + f.r[2]) * .5 * s; o.r[8 + i] = (f.r[2] + f.r[3]) * .5 * s;
      // the third joint lies where the two last bones of known length meet, on the outer side of the bend
      const a = (f.L[1] - f.L[0]) * s, b = (f.L[2] - .006 - f.L[1]) * s, d = B.distanceTo(E); sU.subVectors(E, B); if (d > 1e-6) sU.divideScalar(d); if (d >= a + b - 1e-6) D.copy(B).addScaledVector(sU, a * d / (a + b)); else { const x = (a * a - b * b + d * d) / (2 * (d || 1e-6)), hh = Math.sqrt(Math.max(0, a * a - x * x)); sM.subVectors(B, A); sM.addScaledVector(sU, -sM.dot(sU)); const l = sM.length(); D.copy(B).addScaledVector(sU, x); if (l > 1e-6) D.addScaledVector(sM, hh / l); }
      o.a[4 + i].copy(B); o.a[8 + i].copy(D); put(o.a[15 + i], .024, K[1] * .4, K[2] * .6); o.b[15 + i].copy(A); o.r[15 + i] = .0105 * s; }
    put(o.a[12], TC[0], TC[1], TC[2]); put(o.b[12], F[8][0], F[8][1], F[8][2]); o.r[12] = .0105 * s; o.a[13].copy(o.b[12]); put(o.b[13], F[9][0], F[9][1], F[9][2]); o.r[13] = F[8][3] * s; o.a[14].copy(o.b[13]); put(o.b[14], F[10][0], F[10][1], F[10][2]); o.r[14] = F[10][3] * s; put(o.a[19], .012, 0, 0); o.b[19].copy(o.a[19]); o.r[19] = .0155 * s; return o;
  }
  // Check the final bent fingers, after arm filtering and the grip IK.
  // Separate along the grip axis. Keep the clearance as the fingers open.
  clearGrip(dt, receiving, residual = false) {
    if ((!receiving && this.joined <= .02 && !this.gripGap) || this.wp[9].distanceToSquared(this.wp[16]) > .13) {
      this.gripGap = 0;
      return;
    }
    this.curl();
    for (const k of [0, 1]) feel(this.u.uFg.value, k * 5, this.bind[9], this.pts[k]);
    const axis = fN.subVectors(this.wp[9], this.wp[16]);
    if (axis.lengthSq() < 1e-7) axis.subVectors(this.wp[7], this.wp[14]);
    axis.normalize();
    const left = this.handPieces(0), right = this.handPieces(1);
    // A wrapped finger is already on the far side of the fist. Pulling
    // along the wrist axis would take it *through* the fist and out the
    // other side. Resolve shallow contacts along their own normals first.
    if (this.u.uDraw.value && this.joined>.65) {
      const move = fG.set(0,0,0), normal = fH;
      // At full closure the index, little finger and thumb can take
      // turns being closest for over 48 passes on a low dive. Finish
      // those small corrections before trying the wrist-axis fallback.
      const limit = this.joined > .98 ? 72 : 24;
      for (let iter=0; iter<limit; iter++) {
        let deepest=0;
        for (let i=0; i<NSEG; i++) {
          const a=fE.copy(left.a[i]).add(move), b=fF.copy(left.b[i]).add(move);
          for (let j=0; j<NSEG; j++) {
            const r=left.r[i]+right.r[j]+.00045;
            if(handGap(a,b,right.a[j],right.b[j],r)) continue;
            const depth=r-segseg(a,b,right.a[j],right.b[j],t5,t6);
            if(depth>deepest) { deepest=depth; normal.subVectors(t5,t6); }
          }
        }
        if (!deepest) {
          this.gripGap=0;
          if (move.lengthSq()>1e-12) {
            move.multiplyScalar(.5);
            for(const a of [7,14]) {
              for(let j=a;j<=a+5;j++)this.wp[j].add(move);
              move.negate();
            }
          }
          return;
        }
        if(normal.lengthSq()<1e-12) break;
        move.add(normal.setLength(deepest+.00035));
        if(move.lengthSq()>.026*.026) break;
      }
    }
    // Decay first. Applying the retained offset after the clearance test
    // could move a finger through the next finger of the opposite hand.
    let gap = residual ? 0 : (this.gripGap || 0) * Math.exp(-dt * 24);
    for (let pass = 0; pass < 20; pass++) {
      let step = 0;
      for (let i = 0; i < NSEG; i++) {
        const a = fE.copy(left.a[i]).addScaledVector(axis, gap);
        const b = fF.copy(left.b[i]).addScaledVector(axis, gap);
        for (let j = 0; j < NSEG; j++) {
          const r = left.r[i] + right.r[j] + .0004;
          if(handGap(a,b,right.a[j],right.b[j],r)) continue;
          const d = segseg(a, b, right.a[j], right.b[j], t5, t6);
          if (d >= r) continue;
          step = Math.max(step, freeAt(a, b, right.a[j], right.b[j], r, axis, r - d));
        }
      }
      if (!step) break;
      gap += step;
    }
    if (residual) {
      // Both elbows have already been fitted to the jersey. A second
      // bend would pull them back into it. Preserve those segment angles.
      if (gap > 0) for (const a of [7,14]) {
        const move = (a===7 ? .5 : -.5)*gap;
        for (let j=a; j<=a+5; j++) this.wp[j].addScaledVector(axis, move);
      }
      return;
    }
    this.gripGap = gap;
    if (this.gripGap < .0001) { this.gripGap = 0; return; }
    fG.copy(axis).multiplyScalar(.5 * this.gripGap);
    for (const a of [7, 14]) {
      // At full reach the elbow cannot extend. Protract the shoulder
      // by the residual so that the final wrist reaches the clear point.
      const target = fI.copy(this.wp[a + 2]).add(fG);
      this.shift(a, fG);
      target.sub(this.wp[a + 2]);
      for (let j = a; j <= a + 5; j++) this.wp[j].add(target);
      fG.negate();
    }
  }
  // Two hands that meet touch each other, and a hand on the other arm lies on it: nothing goes into anything.
  // The pass works on where the two hands would have to be moved to (o[0] left, o[1] right; the hands keep the way they point), nothing is turned until the end:
  // 1. each hand against the other forearm and upper arm: only the hand gives way, the arm it touches stays;
  // 2. the two hands as wholes: fingers that are laced or lie across each other cannot be freed pair by pair (what frees one pair pushes the next one in), so one direction is looked
  //    for along which the smallest move frees all of them at once: over the back of either hand, straight apart, or back along the fingers;
  // 3. what is left, pair by pair (each hand gives half).
  handsApart(o) {
    const s = this.scale, TH_ = .0015 * s, A = fE, B = fF, rel = t3; o[0].set(0, 0, 0); o[1].set(0, 0, 0); if (this.joined > .3) return; // a pass: one hand lies in the other on purpose, fitted finger by finger
    const near = this.wp[10].distanceToSquared(this.wp[17]) < .0625 * s * s, /* nothing of a hand is farther than 12.3 cm from the middle of its knuckles */ onArm = [0, 1].map(k => { const ob = k ? 7 : 14, hw = this.wp[k ? 17 : 10]; return segseg(hw, hw, this.wp[ob], this.wp[ob + 1], t5, t6) < .165 * s || segseg(hw, hw, this.wp[ob + 1], this.wp[ob + 2], t5, t6) < .165 * s; }); const onLeg = [0, 1].map(k => { const hw = this.wp[k ? 17 : 10]; for (const a of [20, 24]) if (segseg(hw, hw, this.wp[a], this.wp[a + 1], t5, t6) < .20 * s || segseg(hw, hw, this.wp[a + 1], this.wp[a + 2], t5, t6) < .17 * s) return true; return false; }); /* close enough to a leg for a finger to be in it */ const cross = segseg(this.wp[8], this.wp[9], this.wp[15], this.wp[16], t5, t6) < .085 * s; if (!cross) this.cx = 0; if (!near && !cross && !onArm[0] && !onArm[1] && !onLeg[0] && !onLeg[1]) { this.hq = -1; return; }
    const P = [this.handPieces(0), this.handPieces(1)], L = P[0], R = P[1];
    const C = this.hc = this.hc || [V(), V(), V(), V(), V(), V(), V(), V()], T = this.ht = this.ht || new Float32Array(8); C[0].set(0, 1, 0).applyQuaternion(this.wq[9]); C[1].copy(C[0]).negate(); C[2].set(0, -1, 0).applyQuaternion(this.wq[16]); C[3].copy(C[2]).negate(); C[4].subVectors(this.wp[9], this.wp[16]).normalize(); C[5].subVectors(this.wp[9], this.wp[10]).normalize(); C[6].subVectors(this.wp[17], this.wp[16]).normalize(); C[7].set(0, 0, 1).applyQuaternion(this.wq[3]);
    const fix = [false, false]; // a hand that her body has already pushed back cannot give any more: then the other one makes all the room
    for (let round = 0; round < 5; round++) { let any = false; const g0 = fix[0] === fix[1] ? .5 : fix[0] ? 0 : 1, g1 = 1 - g0;
      // crossed forearms lie one in front of the other. Which one is in front is decided when they meet and stays so until they part
      if (cross) for (let it = 0; it < 4; it++) { const E0 = this.wp[8], E1 = this.wp[15], H0 = fH.copy(this.wp[9]).add(o[0]), H1 = fI.copy(this.wp[16]).add(o[1]), dist = segseg(E0, H0, E1, H1, t5, t6), u0 = t5.distanceTo(E0) / (H0.distanceTo(E0) || 1), u1 = t6.distanceTo(E1) / (H1.distanceTo(E1) || 1), rho = (.061 - .0075 * (u0 + u1)) * s; if (u0 > .97 && u1 > .97) break; /* wrist beside wrist: the hands see to that */
        const n = fN.subVectors(H0, E0).cross(tX.subVectors(H1, E1)); if (n.lengthSq() < 1e-7) break; n.normalize(); if (n.dot(C[7]) < 0) n.negate(); const along = tX.subVectors(t5, t6).dot(n); if (!this.cx) this.cx = along < 0 ? -1 : 1; const inside = u0 > .02 && u0 < .98 && u1 > .02 && u1 < .98, t = inside ? rho - along * this.cx : rho - dist; if (t <= TH_) break;
        if (inside) n.multiplyScalar(this.cx); else n.subVectors(t5, t6).normalize(); const w = Math.min(t, .07 * s) + .0002; o[0].addScaledVector(n, w * g0 / Math.max(.4, u0)); o[1].addScaledVector(n, -w * g1 / Math.max(.4, u1)); any = true; }
      for (const k of [0, 1]) { if (!onArm[k]) continue; const ob = k ? 7 : 14, S_ = this.wp[ob], E_ = this.wp[ob + 1], H_ = this.wp[ob + 2], Q_ = P[k];
        for (let it = 0; it < 6; it++) { let best = TH_, I = -1; for (let i = 0; i < NSEG; i++) for (let w = 0; w < 2; w++) { const A_ = w ? E_ : S_, B_ = w ? H_ : E_, dist = segseg(A.copy(Q_.a[i]).add(o[k]), B.copy(Q_.b[i]).add(o[k]), A_, B_, t5, t6), u = t6.distanceTo(A_) / (B_.distanceTo(A_) || 1); if (w && u > .93) continue; /* her own two wrists side by side are the hands' business */ const d = Q_.r[i] + (w ? .0305 - .0075 * u : .036 - .004 * u) * s - dist; if (d > best && dist > 1e-5) { best = d; I = i; tX.copy(t5).sub(t6); } } if (I < 0) break; o[k].addScaledVector(tX.normalize(), best + .0002); any = true; } }
      if (near) {
        for (let g = 0; g < 4; g++) { T.fill(0); let n = 0; rel.subVectors(o[0], o[1]);
          for (let i = 0; i < NSEG; i++) { A.copy(L.a[i]).add(rel); B.copy(L.b[i]).add(rel); for (let j = 0; j < NSEG; j++) { const rho = L.r[i] + R.r[j];
            if(handGap(A,B,R.a[j],R.b[j],rho)) continue;
            const dist = segseg(A, B, R.a[j], R.b[j], t5, t6); if (rho - dist <= TH_) continue; n++; t4.subVectors(t5, t6); const c2 = dist * dist; for (let q = 0; q < 8; q++) { const b = t4.dot(C[q]), t = freeAt(A, B, R.a[j], R.b[j], rho, C[q], -b + Math.sqrt(Math.max(0, rho * rho - c2 + b * b))); if (t > T[q]) T[q] = t; } } }
          if (n < 2) { if (!n && !g && !round) this.hq = -1; break; } let q = 0; for (let k = 1; k < 8; k++) if (T[k] < T[q]) q = k; if (this.hq >= 0 && T[this.hq] < T[q] * 1.3 + .002 * s) q = this.hq; /* stays with the side it chose while that is not clearly worse */ this.hq = q; const t = Math.min(T[q], .08 * s) + .0002; o[0].addScaledVector(C[q], t * g0); o[1].addScaledVector(C[q], -t * g1); any = true; }
        for (let it = 0; it < 10; it++) { let best = TH_, I = -1, K = -1; rel.subVectors(o[0], o[1]); for (let i = 0; i < NSEG; i++) { A.copy(L.a[i]).add(rel); B.copy(L.b[i]).add(rel); for (let j = 0; j < NSEG; j++) { const rho = L.r[i] + R.r[j];
            if(handGap(A,B,R.a[j],R.b[j],rho)) continue;
            const d = rho - segseg(A, B, R.a[j], R.b[j], t5, t6); if (d > best) { best = d; I = i; K = j; } } } if (I < 0) break;
          A.copy(L.a[I]).add(rel); B.copy(L.b[I]).add(rel); const dist = segseg(A, B, R.a[K], R.b[K], t5, t6), d = tX.copy(t5).sub(t6); let both = true;
          if (dist < .0025 * s) { d.subVectors(L.b[I], L.a[I]).cross(tY.subVectors(R.b[K], R.a[K])); if (d.lengthSq() < 1e-10) d.copy(C[0]); if (d.dot(C[0]) < 0) d.negate(); both = false; } /* the two pieces run right through each other, there is no nearer side: the left hand leaves over its own back, and it alone moves */
          d.setLength(best + .0002); const h0 = both || g0 !== .5 ? g0 : 1; o[0].addScaledVector(d, h0); o[1].addScaledVector(d, h0 - 1); any = true; } }
      if (!any && !onLeg[0] && !onLeg[1]) break; // nothing had to move: the hands are where the earlier passes left them, clear of shirt and head
      let back = false; for (const k of [0, 1]) { const Q_ = P[k], gave = o[k].lengthSq() > 1e-10; if (!gave && !onLeg[k]) continue; if (gave && cross) for (const u of [.5, .8]) { A.copy(this.wp[k ? 16 : 9]).add(o[k]).sub(this.wp[k ? 15 : 8]).multiplyScalar(u).add(this.wp[k ? 15 : 8]); if (this.outOf(A, .0305 - .0075 * u, tX)) { o[k].addScaledVector(tX, 1 / u); back = fix[k] = true; } } for (const i of SPOTS) { const r = Q_.r[i] / s; A.copy(Q_.b[i]).add(o[k]); const leg=onLeg[k] && this.outOfLeg(A, r, tX); if (leg) { o[k].add(tX); A.add(tX); back = fix[k] = true; } if (!gave) continue; if (this.outOf(A, r, tX,false,false,onLeg[k] && !leg)) { o[k].add(tX); A.add(tX); back = fix[k] = true; } if (this.outOfHead(A, r, tX)) { o[k].add(tX); back = fix[k] = true; } } } // what gave way must not end up in her shirt or her head, and a hand on a leg lies on it
      if (!back) break; }
  }
  // A hand that was moved is looked at once more where it really is: what it still carries from a moment ago (it comes back slowly) must not press it into her shirt, her legs or her head.
  offBody(k) {
    const s = this.scale, Q_ = this.handPieces(k), d = fG.set(0, 0, 0), A = fE; let hit = false;
    // All the fingertip endpoints must clear the shirt and both legs.
    // The full-leg call already includes shorts and thigh. Recheck those
    // only if a correction has actually moved this endpoint.
    for(let it=0;it<3;it++){
      let any=false;
      for(const i of SPOTS){
        const r=Q_.r[i]/s;
        A.copy(Q_.b[i]).add(d);
        const leg=this.outOfLeg(A,r,tX);
        if(leg){ d.add(tX); A.add(tX); any=true; }
        if(this.outOf(A,r,tX,false,false,!leg)){ d.add(tX); A.add(tX); any=true; }
        if(this.outOfHead(A,r,tX)){ d.add(tX); any=true; }
      }
      if(!any)break;
      hit=true;
    }
    if (hit) this.shift(k ? 14 : 7, d);
  }
  // moves the wrist of an arm (7 left, 14 right) by d: the elbow opens or folds in the plane it is in, the hand keeps the way it points
  shift(a, d) {
    const S = this.wp[a], E = this.wp[a + 1], H = this.wp[a + 2], l1 = E.distanceTo(S), l2 = H.distanceTo(E), n = fA.copy(H).add(d).sub(S); let L = n.length(); if (L < 1e-6) return; n.divideScalar(L); L = clampN(L, minReach(a,l1,l2), (l1 + l2) * .9985);
    const pl = fB.copy(E).sub(S); pl.addScaledVector(n, -pl.dot(n)); if (pl.lengthSq() < 1e-8) { pl.set(0, -1, 0); pl.addScaledVector(n, -pl.dot(n)); } pl.normalize(); const ca = clampN((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), sa = Math.sqrt(1 - ca * ca), nE = fC.copy(S).addScaledVector(n, ca * l1).addScaledVector(pl, sa * l1), nH = fD.copy(S).addScaledVector(n, L);
    qa.setFromUnitVectors(fE.copy(E).sub(S).normalize(), fF.copy(nE).sub(S).normalize()); this.wq[a].premultiply(qa); fE.copy(H).sub(E).normalize(); qa.setFromUnitVectors(fE, fF.copy(nH).sub(nE).normalize()); this.wq[a + 1].premultiply(qa); fE.copy(nH).sub(H); E.copy(nE); for (let b = a + 2; b <= a + 5; b++) this.wp[b].add(fE);
  }
  armRadius(j,t){
    const upper=j===7 || j===14;
    const base=upper?.045-.008*t:.041-.013*t;
    const rows=this.garment?.sleeves[j<14?0:1];
    if(!rows)return base+(this.armPad||0);
    const at=10*(upper?t:1+t), k=Math.min(19,at|0);
    // A little compression where the inner sleeve touches the shirt.
    const measured=rows[k]+(at-k)*(rows[k+1]-rows[k]);
    return Math.max(base,measured-.002)+(this.armPad||0);
  }
  // IK, gesture smoothing and cinematic overrides can move an elbow back
  // through the shirt after the initial collision pass. Rotate, never stretch.
  // The first half of the upper arm shares the shoulder seam with the
  // jersey. Start at 60% of the humerus, where the cuff ends.
  clearPlatform() {
    for(let pass=0;pass<12;pass++){
      let clear=true;
      for(const a of [7,14])for(let i=3;i<=10;i++){
        const j=i<=5?a:a+1, t=i<=5?i/5:(i-5)/5;
        const point=t3.lerpVectors(this.wp[j],this.wp[j+1],t);
        if(!this.outOf(point,this.armRadius(j,t),tG,true)) continue;
        const push=tG.multiplyScalar(1.15).clampLength(0,.009);
        for(const start of [7,14]) for(let k=start;k<=start+5;k++)this.wp[k].add(push);
        clear=false;
      }
      if(clear)break;
    }
  }
  clearChest() {
    if (!this.uniform) return false;
    let changed = false;
    for (const a of [7,14]) {
      const shoulder = this.wp[a], elbow = this.wp[a+1], wrist = this.wp[a+2];
      for (let pass=0; pass<24; pass++) {
        let moved = false;
        for (let i=3; i<=10; i++) {
          const upper = i<=5, t = upper ? i/5 : (i-5)/5;
          const point = upper ? t3.lerpVectors(shoulder,elbow,t) : t3.lerpVectors(elbow,wrist,t);
          const radius = this.armRadius(upper?a:a+1,t);
          // Resolve against a small margin. Stopping one millimetre inside
          // the shirt left a sliver visible at grazing angles.
          if (!this.outOf(point,radius+.002,tG,true)) continue;
          tG.multiplyScalar(1.13);
          this.swing(i<=6 ? a : a+1,a+5,point,tG);
          changed = moved = true;
        }
        if (!moved) break;
      }
    }
    return changed;
  }
  clearArms() {
    this.curl(); for (const k of [0, 1]) feel(this.u.uFg.value, k * 5, this.bind[9], this.pts[k]);
    if (this.near) for (const c of this.near) this.clearOther(c);
    const p = t3, o = tG; this.clearHead(7); this.clearHead(14); for (const a of [7, 14]) { const S = this.wp[a], E = this.wp[a + 1], H = this.wp[a + 2], F = this.wp[a + 3], n = a + 5;
      for (let i = 0; i < 2; i++) {
        // Repeat only if the first pass moved the pose. Without a
        // correction all shoulder, elbow, wrist and tip probes match.
        let adjusted=false;
        for (const [u, r] of UPPER) { p.copy(S).lerp(E, u); if (this.outOf(p, this.garment?this.armRadius(a,u):r, o)) { this.swing(a, n, p, o); adjusted=true; } }
        for (const [u, r] of ARM_) { if (u > 1) p.copy(H).lerp(F, .8); else p.copy(E).lerp(H, u); if (this.outOf(p, !this.garment||u>1?r:this.armRadius(a+1,u), o)) { this.swing(a + 1, n, p, o); adjusted=true; } }
        for (const k of TIPS) { const f = this.pts[a === 7 ? 0 : 1][k]; p.set(f[0] * (a === 7 ? 1 : -1) * this.scale, f[1] * this.scale, f[2] * this.scale).applyQuaternion(this.wq[a + 2]).add(this.wp[a + 2]); if (this.outOf(p, f[3], o)) { this.swing(a + 1, n, p, o); adjusted=true; } }
        if(!adjusted)break;
      }
    }
    // Hands against the other arm and against each other. What each hand has to give comes quickly and goes slowly, so that a pose which needs a little more in one frame
    // and a little less in the next does not tremble, and a hand that is let go does not snap back.
    const O = this.ho = this.ho || [V(), V()], SM = this.hsm = this.hsm || [V(), V()], HB = this.hbp = this.hbp || [V().copy(this.wp[9]), V().copy(this.wp[16])], dtc = Math.max(this.dtc || 0, 1e-4), aDn = 1 - Math.exp(-dtc / .12); this.handsApart(O);
    for (const k of [0, 1]) { const S_ = SM[k], need = O[k], hw = this.wp[k ? 16 : 9], sp = HB[k].distanceTo(hw) / dtc, aUp = 1 - Math.exp(-dtc / (.032 - .020 * clampN((sp - .10) / .50, 0, 1))); HB[k].copy(hw); /* a hand that arrives fast is met at once; one that is held still is moved calmly, or the push itself would make it restless */ if (this.dtc > 0) S_.lerp(need, need.lengthSq() > S_.dot(need) + 1e-9 ? aUp : aDn); else if (need.lengthSq() > S_.dot(need)) S_.copy(need); /* more is needed that way, or it is needed another way: at once; less of the same: slowly */ if (S_.lengthSq() < 2.5e-9) { S_.set(0, 0, 0); if (this.joined < .3 && hw.y < this.wp[2].y) this.offBody(k); continue; } this.shift(k ? 14 : 7, S_); this.offBody(k); }
  }

  // Fringe, side locks and loose hair: each bundle is a damped spring around the place where the head carries it. It is late when she starts, swings on when she stops,
  // flies up when she falls and drops when she lands. Hair cannot get shorter, so what would push it together lifts it off the head instead.
  // Sample a point on the forehead so a turn, even with stationary
  // feet, carries momentum. Work in metres relative to the moving head.
  fringeSway(dt, wind) {
    if (!(dt>1e-5)) return;
    const b=this.fringeMotion ??= { last:V(), v:V(), short:V(), long:V(), vs:V(), vl:V(), ready:false };
    const out=this.u.uBangs.value, q=this.wq[5];
    const x=t1.set(0,1.608,.116).sub(this.bind[5]).multiplyScalar(this.scale*this.headFit)
      .applyQuaternion(q).add(this.wp[5]);
    if (!b.ready || dt>.10 || x.distanceToSquared(b.last)>.25) {
      b.ready=true; b.last.copy(x);
      for (const v of [b.v,b.short,b.long,b.vs,b.vl]) v.set(0,0,0);
      out.set(0,0,0,0);
      return;
    }
    const v=t2.subVectors(x,b.last).divideScalar(dt*this.scale).clampLength(0,10);
    // Filter in world space before differencing. Small pose corrections
    // and very short slow-motion frames must not kick the spring.
    const impulse=t3.subVectors(b.v,v).multiplyScalar(1-Math.exp(-24*dt));
    b.v.sub(impulse);
    b.last.copy(x);
    impulse.applyQuaternion(qd.copy(q).invert()).clampLength(0,45*dt);
    // A straight stop also lifts the fringe away from the forehead.
    impulse.y+=.53*impulse.z;
    impulse.z=0;
    if(wind){
      const gust=t4.set(wind.x,wind.y,wind.z).applyQuaternion(qd);
      impulse.x+=gust.x*dt*2.8;
      impulse.y+=dt*(1.8*gust.y+1.2*gust.z+10*(wind.strike||0));
    }
    const steps=Math.ceil(dt*144), h=dt/steps;
    for (let i=0;i<2;i++) {
      const d=i?b.long:b.short, w=i?b.vl:b.vs, freq=i?18:31;
      w.addScaledVector(impulse,i?.32:.218);
      for(let n=0;n<steps;n++) {
        w.addScaledVector(d,-freq*freq*h).multiplyScalar(Math.exp(-1.48*freq*h));
        d.addScaledVector(w,h);
      }
      d.clampLength(0,i ? .031 : .020);
    }
    // Short locks catch up first. Longer tips trail across the forehead
    // after the shoulders reverse, with the same samples saved in replays.
    const drift=this.hairDrift||0, trail=this.hairTrail||0;
    // The short side responds to the foot plant. Let the longer ends
    // follow a beat later instead of sliding the entire fringe as one.
    const flutter=drift-trail;
    out.set(b.short.x+.038*drift,b.short.y+.017*Math.abs(drift),
      b.long.x+.062*trail,b.long.y+.029*Math.abs(flutter));
  }
  tuftSway(st, gx, gy, gz) {
    const s = this.scale, Q5 = this.wq[5], P5 = this.wp[5], iq = qd.copy(Q5).invert(), n = Math.ceil(st / .009), h = st / n, out = this.u.uSw.value;
    for (const T of this.tufts) {
      const X = t1.copy(T.t).multiplyScalar(s).applyQuaternion(Q5).add(P5), d = T.d, u = T.u; if (!T.on || X.distanceToSquared(T.x) > .30 || !(d.x * 0 === 0 && d.y * 0 === 0 && d.z * 0 === 0)) { T.x.copy(X); T.w.set(0, 0, 0); d.set(0, 0, 0); u.set(0, 0, 0); T.on = true; }
      const W=t2.subVectors(X,T.x).divideScalar(st).clampLength(0,10);
      const change=t4.subVectors(W,T.w).multiplyScalar(1-Math.exp(-23*st));
      T.x.copy(X);
      T.w.add(change);
      W.copy(T.w);
      change.clampLength(0,52*st);
      u.x-=change.x*.15;
      u.y-=change.y*.175;
      u.z-=change.z*.15;
      const eW = t3.copy(T.e).applyQuaternion(Q5), ge = Math.min(0, gx * eW.x + gy * eW.y + gz * eW.z), fx = (gx - ge * eW.x) * .45 - W.x * .50, fy = (gy - ge * eW.y) * .45 - W.y * .60, fz = (gz - ge * eW.z) * .45 - W.z * .50; // a head that bows does not make hair shorter: it only turns under it
      for (let i = 0; i < n; i++) { u.x += (fx - d.x * T.k - u.x * T.c) * h; u.y += (fy - d.y * T.k - u.y * T.c) * h; u.z += (fz - d.z * T.k - u.z * T.c) * h; d.addScaledVector(u, h); }
      // in the head's own frame: no shorter, no longer, never inward
      const D = t3.copy(d).applyQuaternion(iq), U = t4.copy(u).applyQuaternion(iq), al = D.dot(T.e), o = out[T.i]; const nn = D.dot(T.n) - 0; if (nn < 0) { D.addScaledVector(T.n, -nn); const un = U.dot(T.n); if (un < 0) U.addScaledVector(T.n, -un * 1.15); d.copy(D).applyQuaternion(Q5); u.copy(U).applyQuaternion(Q5); }
      o.copy(D).addScaledVector(T.e, -al); if (al < 0) o.addScaledVector(T.n, -al * .75).addScaledVector(T.e, al * .30); else o.addScaledVector(T.e, Math.min(al * .15, .006));
      // Keep the short cut restrained on a ground turn. Allow the
      // loose ends extra travel only while the jump spring is active.
      const limit=T.freeLift ? THREE.MathUtils.lerp(T.lim,T.freeLift,Math.min(1,this.u.uHairLift.value)) : T.lim;
      const l = o.length(), m = limit * s; if (l > 1e-6) o.multiplyScalar(1 / Math.sqrt(1 + (l / m) * (l / m)) / s); if (T.low) { // long strands rest on shoulders and chest
        const a = t5.copy(o).multiplyScalar(T.wt * s).applyQuaternion(Q5).add(T.x), x0 = a.x, y0 = a.y, z0 = a.z; for (const j of [7, 14]) keepOut(a, this.wp[4], this.wp[j], .062 * s, tX, 0); if (this.outOf(a, .016, t6)) a.add(t6); if (a.x !== x0 || a.y !== y0 || a.z !== z0) o.add(t6.set(a.x - x0, a.y - y0, a.z - z0).applyQuaternion(iq).divideScalar(T.wt * s)); }
      const dl = d.length(), M = m * 1.9; if (dl > M) { d.multiplyScalar(M / dl); const q = u.dot(d) / (M * M); if (q > 0) u.addScaledVector(d, -q); }
    }
    for (const [i, j] of this.tfill) out[i].copy(out[j]);
  }
  // Hair and jersey hem follow with their own inertia. A ponytail has weight: it hangs, it rides along with most of the head's travel, is late for the rest, and comes to
  // rest by itself. Every joint has a bending limit, so hair swings but never folds or tears.
  jerseyDepth(y) {
    if (!this.restFit) {
      const h=(y-this.fit.y)/(y<this.fit.y ? .190 : .151);
      return this.fit.x*Math.max(0,1-h*h)**2;
    }
    // The collision envelope spans both moving sides and the pinned edges.
    const rest=this.panelHeight();
    const lo=rest+Math.min(0,this.support.x,this.support.y);
    const hi=rest+Math.max(0,this.support.x,this.support.y);
    const h=y<lo ? (y-lo)/(this.span?.y??.166) : y>hi ? (y-hi)/(this.span?.z??.136) : 0;
    return this.panelDepth(h*h,h)*(this.band?.x??1);
  }
  panelDepth(t,height=0) {
    const a=Math.max(0,1-t),upper=Math.max(0,height),lower=Math.min(0,height);
    const tension=this.band?.y||0;
    const tuck=Math.max(0,1-lower*lower),turn=tuck*(1+lower*lower);
    const extra=this.extra||0;
    const fall=(1.76-.99*tension)*(.48+1.20*upper)*(1-upper*upper);
    const edge=turn**3*((1-extra)*turn*turn+extra);
    return this.fit.x*a*a*tuck*tuck*edge*(1+t*(1.40+1.15*t+1.13*lower*lower)
      -(1.22-.16*tension)*upper*upper-(.45+.22*tension)*lower*lower
      +extra*((.31-fall)*upper*upper+lower*lower*(1.91+7.0*lower*lower))
      +(this.contour?.x||0)*upper*upper+(this.contour?.y||0)*lower*lower);
  }
  // The Blender exporter and triangle tests use the same cap as panelUV.
  // Input coordinates are in the unposed garment, before support travel.
  // Mirror fitJersey below the print for finger IK and mesh checks.
  hemOffset(x,y,z,out) {
    const smooth=THREE.MathUtils.smoothstep, h=this.hemFit, cloth=this.cloth;
    const lift=1-cloth.y-(cloth.x-cloth.y)*smooth(x,-.13,.13);
    const loose=1-smooth(y,.98,1.26), seam=smooth(Math.abs(x),.018,.142);
    const edge=loose*(1-smooth(y,.95,1.12)), side=Math.sign(h.y);
    const dx=(x-.095*side)/.116;
    const pinch=Math.abs(h.y)*smooth(z,.01,.08)*edge*Math.max(0,1-dx*dx)**2;
    const bias=cloth.x-cloth.y, bow=cloth.z-1;
    const phase=(y-1)*55+x*(13+39*bias+64*x)-4*lift+2.4*bow-seam*z*(18+110*z);
    const fold=.0074*(1-.38*this.u.uSweat.value.y*seam)*(.32+.68*seam)*loose*smooth(y,.942,1.02)
      *clampN(1-2.1*lift-.45*h.x,.28,1.18)*7*Math.sin(phase);
    const freeEdge=edge*(1-pinch)*(1-.42*this.u.uSweat.value.y);
    const wave=Math.sin(25*x+11*z-3.5*bow+2.6*bias);
    const air=Math.min(.8,Math.abs(bow)+.52*Math.abs(bias));
    const scale=edge*(.062-.126*h.x+.12*pinch*h.z)+fold+freeEdge*(.013+.068*air)*(.67+.55*wave);
    return out.set(x*scale+pinch*side*.009,
      loose*(lift*(.009+.039*seam*h.x)+.064*h.x)-edge*.024-pinch*(.006+.039*h.z)
        +freeEdge*(.002+.009*air)*(wave-.23),
      z*scale+pinch*(.028+.007*h.z));
  }
  // Pick the front binding in this kit. It is weighted to the pelvis.
  hemPoint(side,out) {
    const anchors=this.hemAnchors ??= {};
    if (!anchors[side]) {
      const {aX,position:p,aDrape:d}=this.uniform.geometry.attributes;
      let best=Infinity;
      for(let i=0;i<p.count;i++) {
        if(aX.getX(i)!==30 || p.getZ(i)<.04 || p.getY(i)>.965) continue;
        const cost=Math.abs(p.getX(i)-side*.095)*3+Math.abs(p.getY(i)-.93);
        if(cost>=best) continue;
        best=cost;
        anchors[side]={ point:V().fromBufferAttribute(p,i), drape:V().fromBufferAttribute(d,i) };
      }
    }
    const {point,drape}=anchors[side], {x,y,z}=point, cut=this.cutAt(y);
    this.hemOffset(x,y,z,out).add(point).addScaledVector(drape,this.cloth.z);
    out.x+=x*(cut.x-1); out.z+=z*(cut.y-1);
    return out.sub(this.bind[0]).multiplyScalar(this.scale).applyQuaternion(this.wq[0]).add(this.wp[0]);
  }
  jerseyFront(x,y) {
    if (!this.restFit) {
      const u=x/.156;
      return this.jerseyDepth(y)*Math.max(0,1-u*u)**2*(.81+3.95*u*u);
    }
    const grade=THREE.MathUtils.smoothstep(this.fit.x,.053,.070)+THREE.MathUtils.smoothstep(this.fit.x,.070,.101);
    const centre=.078+.003*grade+(this.look?.spacing||0);
    const bridge=Math.max(0,1-x*x/(centre*centre-.018**2));
    const u=Math.max(0,(Math.sqrt(x*x+.018**2)-centre)/(this.span?.x??(.095+.003*grade)));
    const peak=this.panelHeight();
    const v=(y-peak)/(y<peak ? (this.span?.y??.166) : (this.span?.z??.136));
    const t=u*u+v*v;
    const sag=.26-.055*grade+.274*THREE.MathUtils.smoothstep(-v,0,.57);
    const depth=this.band?.x??1;
    return this.panelDepth(t,v)*(depth-sag*bridge*bridge*(.25*depth+.75));
  }
  // Lateral and front/rear multipliers in bind space, as in fitJersey.
  cutAt(y,out=this.section) {
    if (!this.cut) return out.set(1,1);
    const {x:width,y:depth,z:hipEase,w:quad}=this.cut;
    const waist=band(y,1.063,.193), hip=hipEase*band(y,.811,.168), leg=quad*band(y,.677,.136);
    const cuff=band(y,.686,.104);
    const seat=this.seatSize*band(y,.811,.186);
    return out.set(1-width*waist+hip+.68*leg-.040*cuff+.090*seat,
      1-depth*waist+.84*hip+leg-.023*cuff+.055*seat);
  }
  jerseyStretch(y,z) {
    if (!this.restFit || !this.fit.x || z<=.026) return 1;
    const t=clampN((z-.026)/.059,0,1);
    const peak=this.panelHeight();
    const v=(y-peak)/(y<peak ? (this.span?.y??.166) : (this.span?.z??.136));
    return 1+(this.span?.w??(.084-.061*(this.band?.y||0)))*t*t*(3-2*t)*Math.max(0,1-v*v)**2;
  }
  updateFit(dt) {
    if (!this.depth && !this.restFit) return;
    if (dt<=.0001 && this.fitY!==null) return;
    // A supported, damped spring driven by vertical chest acceleration.
    // Project world down into the torso as the player leans forward.
    const q = this.wq[2];
    const up = 1 - 2 * (q.x * q.x + q.z * q.z), front = 2 * (q.y * q.z - q.w * q.x);
    // Differential height of two anchors on the upper ribs, relative to
    // the sternum. Rotation around world up should excite neither side.
    // The guide and striking arms change height at different times.
    // Sample the posed clavicles and upper arms, in metres, so that a
    // turn with a planted trunk still transfers load across the jersey.
    const shoulders = this.restFit && this.wp[14] ? (this.wp[7].y - this.wp[14].y) / this.scale : 0;
    const arms = this.restFit && this.wp[15] ? (this.wp[8].y - this.wp[15].y) / this.scale : 0;
    const bank = (this.halfSpan??.068) * 2 * (q.x * q.y + q.z * q.w) + .18*shoulders + .034*arms;
    // Follow a point in front of the ribs, so an abrupt turn produces
    // sideways inertia even if the player plants both feet. Project the
    // world-space acceleration, never the world position, onto local X.
    const lever=this.lever??.095, rise=this.rise||0, extra=this.extra||0;
    const x=this.wp[2].x/this.scale + 2*lever*(q.x*q.z+q.y*q.w) + 2*rise*(q.x*q.y-q.z*q.w);
    const z=this.wp[2].z/this.scale + lever*(1-2*(q.x*q.x+q.y*q.y)) + 2*rise*(q.y*q.z+q.x*q.w);
    const y=this.wp[2].y/this.scale + rise*up + (lever-.095)*front;
    const dx = x - this.sideX, dz = z - this.sideZ;
    const reset = this.fitY === null || dt > .1 || Math.abs(y - this.fitY) > .25 ||
        (this.restFit && dx*dx + dz*dz > .36);
    if (reset) {
      this.sideVX = this.sideVZ = this.drift = this.driftRate = 0;
      this.fitSpeed = this.fitOffset = this.fitRate = this.travel = 0;
      this.bankSpeed = this.bankOffset = this.bankRate = 0;
      this.supportLag = this.shear = 0;
    } else if (dt > .0001) {
      const vx=dx/dt, vz=dz/dt;
      const across = (this.sideVX-vx)*(1-2*(q.y*q.y+q.z*q.z)) + (this.sideVZ-vz)*2*(q.x*q.z-q.w*q.y);
      const sideLoad = clampN(across, -.60, .60)/(G*dt);
      this.sideVX=vx;
      this.sideVZ=vz;
      const speed = (y - this.fitY) / dt;
      // Split the measured change of velocity between the immediate
      // strap load and the pull over this interval. Their sum is the
      // same impulse at every frame rate. The unfitted rig is unchanged.
      const dv=this.fitSpeed-speed;
      const impulse=this.restFit ? clampN(dv,-3.7,3.7) : clampN(dv,-.85,.70);
      const takeup=this.restFit ? impulse*.5 : 0;
      const target=(impulse-takeup)/(G*dt);
      const tiltSpeed = (bank - this.bank) / dt;
      const tilt = clampN(this.bankSpeed - tiltSpeed, -.48, .48) / (G * dt);
      this.bankSpeed = tiltSpeed;
      this.fitSpeed = speed;
      const steps = Math.ceil(dt * (this.restFit ? 240 : 120)), h = dt / steps;
      const hold=this.look?.tension||0;
      const soft=this.look?.softness||0;
      // Preserve the damping ratio when adding inertia. Never scale g.
      const mass=1+.23*extra;
      const damping=this.restFit ? (22-2*this.fullness+6*hold-2.4*soft)/Math.sqrt(mass) : 30;
      const stiffness=this.restFit ? (310+76*hold-21*soft)/mass : 550;
      const bias = this.restFit ? Math.tanh(5*shoulders + 2.6*arms) : 0;
      this.fitRate+=stiffness*takeup/G;
      for (let i = 0; i < steps; i++) {
        this.fitRate += ((target - this.fitOffset) * stiffness - damping * this.fitRate) * h;
        this.fitOffset += this.fitRate * h;
        if(this.restFit) {
          // Smooth speed limit on the supported panel, in fractions of
          // its travel per second. Integrate with the spring, so even a
          // hard landing must pass through the middle of the range.
          const pull=.57*this.fitOffset;
          const goal=pull/Math.sqrt(Math.sqrt(1+pull**4));
          this.travel+=h*15*Math.tanh((goal-this.travel)*6);
        }
        // A side step or single-arm swing loads the two supports out of
        // phase. Let the trailing side catch up over ~45 ms, independent
        // of render rate. Symmetric jumps retain the common response.
        this.bankRate += ((tilt - this.bankOffset) * 720 - 34 * this.bankRate) * h;
        this.bankOffset += this.bankRate * h;
        this.driftRate += ((sideLoad - this.drift) * 610 - 24 * this.driftRate) * h;
        this.drift += this.driftRate * h;
        if(this.restFit) {
          this.supportLag += h*22*(this.travel-this.supportLag);
          const load = 2.1*this.bankOffset + .34*this.drift + 2.1*bias*(this.supportLag-this.travel);
          const targetShear = .42*Math.tanh(load);
          this.shear += h*8*Math.tanh(4*(targetShear-this.shear));
        }
      }
    }
    this.sideX = x;
    this.sideZ = z;
    this.fitY = y;
    this.bank = bank;
    if (this.restFit) {
      // Limit displacement independently of frame rate. A fast landing
      // has more travel than a shoulder turn. Neither adds idle motion.
      const ease=1-.21*(this.look?.tension||0);
      const lift = up * (.020 + .014 * this.fullness + .004*extra) * ease * (1+.14*Math.min(0,this.look?.softness||0));
      this.u.uDrift.value = (.011 + .004 * this.fullness + .002*extra) * ease * Math.tanh(this.drift);
      // Share the available travel between lift and shear. At full lift
      // the leading side can stop while the other side is still rising.
      // On a loose fit the lower band takes up the load later. The
      // same time filter feeds running, jumps and their transitions.
      const loose = Math.max(0,-(this.look?.tension||0));
      const settle = this.travel + .70*loose*(this.supportLag-this.travel);
      const centre = settle * (1-Math.abs(this.shear));
      const l = lift * (centre + this.shear);
      const r = lift * (centre - this.shear);
      this.support.set(l, r);
      this.fit.set(this.depth, this.restFit + (l + r) * .5);
      this.volume?.advance(this,dt,reset);
      return;
    }
    const travel = Math.min(1.35, .020 / (.37 * this.depth));
    const load = 1 - clampN(this.fitOffset, -travel, travel);
    this.fit.set(this.depth * (1 - .12 * front * load + .065 * up * (1 - load)), 1.26 - .37 * this.depth * up * load);
  }
  // Track the two rear panels in the pelvis frame. A common impulse
  // follows a jump or stop, with a smaller split as each leg plants.
  seatSway(dt) {
    if (!this.court || dt<=.0001) return;
    const s=this.seatMotion ??= {
      last:V(), velocity:V(), pos:new THREE.Vector4(0,0,0,0),
      rate:new THREE.Vector4(0,0,0,0), ready:false, bank:0, speed:0
    };
    const q=this.wq[0], out=this.seat;
    const at=t1.set(0,-.09,-.095).applyQuaternion(q).addScaledVector(this.wp[0],1/this.scale);
    const bank=((this.wp[20].y-this.wp[24].y)*.42+(this.wp[21].y-this.wp[25].y)*.08)/this.scale;
    const d=t2.subVectors(at,s.last);
    s.last.copy(at);
    if (!s.ready || dt>.10 || d.lengthSq()>.36) {
      s.ready=true;
      s.bank=bank;
      s.speed=0;
      s.velocity.set(0,0,0);
      s.pos.set(0,0,0,0);
      s.rate.set(0,0,0,0);
      out.set(0,0,0,0);
      return;
    }
    const speed=(bank-s.bank)/dt;
    const inv=qa.copy(q).invert();
    const dv=t3.copy(s.velocity).sub(d.multiplyScalar(1/dt)).applyQuaternion(inv);
    s.velocity.copy(d);
    // Limit pose discontinuities before they reach the spring. Smooth
    // small IK corrections and integrate in the match clock, not wall time.
    const split=clampN(s.speed-speed,-.74,.74);
    s.speed=speed;
    s.bank=bank;
    const frame=clampN((this.cut.z-.014)/.052,0,1);
    const spring=clampN((this.look.sculpt?.rebound||0)/100,-1,1);
    const give=(1+.46*spring)*(1+.095*this.seatSize);
    // A run loads alternating thighs. Braking loads the trailing fabric
    // in depth. A landing acts on both panels at once. Use the same
    // short spring in preview and on court, including slow-motion shots.
    const stiff=(700-105*frame)*(1-.17*spring)/(1+.11*this.seatSize);
    const drag=21.8-2.1*frame-2.5*spring;
    const steps=Math.ceil(240*dt), h=dt/steps;
    const stride=clampN(bank,-.027,.027);
    for(let i=0;i<4;i++) {
      const vertical=i<2, side=i===1?-1:1;
      const load=vertical ? clampN(dv.y,-2.6,2.6)+side*split*1.35 : clampN(i===2?dv.x:dv.z,-1.85,1.85);
      // Gravity and the stance leg subtly change the contact pressure.
      // Pelvic yaw is already in 'at'. Never feed the camera into this.
      const rest=vertical ? side*stride*.137 : i===2?stride*.071:.0;
      const impulse=give*(load*(vertical?.61:i===2?.41:.47)/dt+stiff*rest);
      const k=stiff*(vertical?1:i===2?1.19:1.08);
      let x=s.pos.getComponent(i), v=s.rate.getComponent(i);
      for(let j=0;j<steps;j++) {
        v+=(impulse-k*x-drag*v)*h;
        x+=v*h;
      }
      s.pos.setComponent(i,x);
      s.rate.setComponent(i,v);
      const limit=(vertical?.0162+.0027*frame:i===2?.00895:.00698)*(1+.28*spring);
      out.setComponent(i,limit*Math.tanh(x/limit));
    }
  }
  // Drive loose ends from actual velocity, not a repeating sine wave.
  // Air resistance builds over the run. The tips carry on during a
  // stop, then fall back. Two damped responses separate the cut layers
  // without vibrating the scalp or making the bangs change length.
  runWind(dt,vx,vz,support,reset) {
    const out=this.u.uDraft.value;
    const d=this.draft??={vx:0,vz:0,side:0,flow:0,short:0,long:0};
    if(reset || dt>.1) {
      d.vx=d.vz=d.side=d.flow=d.short=d.long=0;
      out.set(0,0,0,0);
      return;
    }
    if(!(dt>0))return;
    if(!vx && !vz && out.lengthSq()<1e-9 &&
       Math.abs(d.vx)+Math.abs(d.vz)+Math.abs(d.side)+Math.abs(d.flow)+Math.abs(d.short)+Math.abs(d.long)<1e-4){
      d.vx=d.vz=d.side=d.flow=d.short=d.long=0;
      out.set(0,0,0,0);
      return;
    }
    const v=Math.hypot(vx,vz);
    const pressure=THREE.MathUtils.smoothstep(v,1.50,5.45);
    const local=t1.set(vx,0,vz).applyQuaternion(qd.copy(this.wq[5]).invert());
    const steps=Math.ceil(dt*144), h=dt/steps;
    const blend=1-Math.exp(-11*h), drag=pressure/(v||1);
    for(let i=0;i<steps;i++){
      d.vx+=(vx-d.vx)*blend;
      d.vz+=(vz-d.vz)*blend;
      const accel=t2.set(vx-d.vx,0,vz-d.vz).applyQuaternion(qd);
      const side=clampN(-local.x*drag-.21*accel.x,-1,1);
      const flow=clampN(-local.z*drag-.25*accel.z,-1,1);
      const pulse=pressure*(.16+.76*support*support)+.25*Math.min(1,Math.abs(accel.z)*.30);
      d.side+=h*(475*(side-out.x)-29*d.side);
      d.flow+=h*(550*(flow-out.y)-28*d.flow);
      d.short+=h*(1260*(pulse-out.z)-34*d.short);
      d.long+=h*(520*(out.z-out.w)-21*d.long);
      out.x+=h*d.side;out.y+=h*d.flow;
      out.z+=h*d.short;out.w+=h*d.long;
    }
  }
  // Model jump air resistance separately from the short head jolts
  // in fringeSway. The ends trail the take-off, float on the descent
  // and settle after the feet touch. Replays store the filtered value.
  liftHair(dt, height, vertical, pace=0, support=0, whip=0) {
    const lift=this.u.uHairLift, smooth=THREE.MathUtils.smoothstep;
    const descent=Number.isFinite(vertical) ? smooth(-vertical,.1,3.4) : 0;
    const flight=smooth(height,0,.355)*.98 + descent*smooth(height,0,.15)*.16;
    // A steady run has very little net head acceleration. Give the loose
    // layer sustained drag with a lift on each step. During a strike let
    // it fold back down from the apex, then flare again on the descent.
    const run=pace*(.33+.32*support*support);
    const power=Math.abs(whip);
    const target=Math.min(1.08,Math.max(run,flight*(1-.39*power),.61*power));
    const cross=clampN(.75*pace*support+whip,-1,1);
    if(dt>.10 || this.liftRate===undefined) {
      this.liftRate=0;
      lift.value=target;
      this.hairDrift=this.hairTrail=cross;
      this.hairDriftRate=0;
      return;
    }
    if(!(dt>0))return;
    const steps=Math.ceil(dt*144), h=dt/steps;
    const follow=1-Math.exp(-22*h);
    for(let i=0;i<steps;i++){
      this.hairDriftRate+=h*(680*(cross-this.hairDrift)-31*this.hairDriftRate);
      this.hairDrift+=h*this.hairDriftRate;
      this.hairTrail+=(this.hairDrift-this.hairTrail)*follow;
      this.liftRate+=h*(380*(target-lift.value)-25*this.liftRate);
      lift.value=clampN(lift.value+h*this.liftRate,0,1.08);
      if(lift.value===0 && this.liftRate<0)this.liftRate=0;
    }
  }
  sway(dt, wind, freeStride=false) {
    this.updateFit(dt);
    this.seatSway(dt);
    if (this.uniform && dt > 0) {
      const blend = dt > .1 ? 1 : 1 - Math.exp(-13 * dt);
      const lift = i => clampN((this.wp[i + 1].y - this.wp[i].y) / this.scale, -.28, .28);
      const left = lift(7), right = lift(14), fabric = this.cloth;
      fabric.x += (1 - left * .69 - fabric.x) * blend;
      fabric.y += (1 - right * .69 - fabric.y) * blend;
      const q = this.wq[2], lean = Math.max(0, 2 * (q.w * q.x - q.y * q.z));
      // The loose panel catches air after the shoulders move, then
      // settles under its own weight. Only the resulting cloth vector
      // is needed by the replay, at either mesh resolution.
      const run=Math.min(1,Math.hypot(this.sideVX||0,this.sideVZ||0)/6);
      const wet=this.u.uSweat.value.y, burst=wind?.strike||0;
      const target=clampN(1+.22*lean-.46*(left+right)+.22*clampN(-(this.fitSpeed||0)/3,-1,1)
        +(.22*run+.57*burst)*(1-.46*wet),.63,1.68);
      if(dt>.10 || this.clothRate===undefined) {
        fabric.z=target;
        this.clothRate=0;
      } else {
        const steps=Math.ceil(120*dt), h=dt/steps;
        for(let i=0;i<steps;i++){
          this.clothRate+=((target-fabric.z)*475-(21+9*wet)*this.clothRate)*h;
          fabric.z+=this.clothRate*h;
        }
      }
    }
    this.dtc=dt;
    if(freeStride){
      this.curl();
      for(let k=0;k<2;k++)feel(this.u.uFg.value,k*5,this.bind[9],this.pts[k]);
      if(this.hsm)for(const v of this.hsm)v.set(0,0,0);
    }else this.clearArms();
    const s = this.scale, HQ = this.wq[5], hc = t3.set(0, .122 * s * this.headFit, -.002 * s).applyQuaternion(HQ).add(this.wp[5]), hx = hc.x, hy = hc.y, hz = hc.z, cr = .124 * s * this.headFit, SX = tX.set(1, 0, 0).applyQuaternion(this.wq[2]), HX = tY.set(1, 0, 0).applyQuaternion(this.wq[0]), body = (p, R) => { keepOut(p, this.wp[4], this.wp[1], R * s, SX, .30); keepOut(p, this.wp[1], this.wp[0], R * s, HX, .22); keepOut(p, this.wp[20], this.wp[21], .105 * s, HX, 0); keepOut(p, this.wp[24], this.wp[25], .105 * s, HX, 0); }; const gd = tG.set(0, 9.8, 0).applyQuaternion(HQ), gx = gd.x + (wind ? wind.x : 0), gy = gd.y - 9.8 + (wind ? wind.y : 0), gz = gd.z + (wind ? wind.z : 0); const st = Math.min(dt, .08), n = st > 1e-5 ? Math.ceil(st / .009) : 0, h = st / Math.max(n, 1); // a frozen moment moves nothing
    const floatHair=this.u.uHairLift.value, draft=this.u.uDraft.value;
    for (const c of this.chains) {
      // In the chest frame a front braid opens to the side, clear
      // of the chin. A tied tail catches the air behind the neck.
      const side=Math.sign(this.bind[c.b[0]].x);
      if(c.front && n)this.drapeBraid(c,side);
      // Loose hair at the nape has short links and a much tighter
      // bend limit than a ponytail. Open that cone gradually as the
      // ends catch the air. A braid in front keeps its shoulder guide.
      const loose=!!c.lim && !c.front;
      const drift=this.hairDrift||0, trail=this.hairTrail||0;
      const cross=c.front ? .023*drift : loose ? .205*drift : .168*drift;
      const flare=loose ? Math.min(1,.64*floatHair+.82*Math.abs(trail)) : 0;
      const gust=t6.set(side*(c.front?.083:loose?.061:.023)*floatHair+cross
          +draft.x*(c.front?.021:loose?.078:.158),
        (c.front?.041:loose?.155:.10)*floatHair+draft.z*(c.front?.018:loose?.055:.152),
        (c.front?.042:loose?-.205:-.114)*floatHair+draft.y*(c.front?0:loose?.075:.154))
        .applyQuaternion(c.front?this.wq[3]:HQ).multiplyScalar(s);
      const wx=gust.x, wy=gust.y, wz=gust.z;
      // The last link follows the hand reversal later than the root.
      const late=t6.set(trail+.32*draft.x,.66*Math.abs(trail)+.91*draft.w,
        -.58*Math.abs(trail)+.37*draft.y)
        .applyQuaternion(HQ).multiplyScalar(s);
      const base = this.wp[c.b[0]], F = c.front ? 1 : .30+.15*floatHair; let Dx = base.x - c.b0.x, Dy = base.y - c.b0.y, Dz = base.z - c.b0.z; if (dt>.10 || Dx * Dx + Dy * Dy + Dz * Dz > .30) c.init = false; for (const v of c.p) if (!(v.x * 0 === 0 && v.y * 0 === 0 && v.z * 0 === 0)) c.init = false; if (!c.init) { c.p.forEach((p, k) => { p.copy(c.dir[k]).applyQuaternion(HQ).multiplyScalar(c.L[k]).add(k ? c.p[k - 1] : base); c.v[k].set(0, 0, 0); }); c.init = true; c.b0.copy(base); Dx = Dy = Dz = 0; }
      if (n) { c.b0.copy(base); if (!c.front) for (const p of c.p) { p.x += Dx * (1 - F); p.y += Dy * (1 - F); p.z += Dz * (1 - F); } } const bx = Dx * F / Math.max(st, 1e-5), by = Dy * F / Math.max(st, 1e-5), bz = Dz * F / Math.max(st, 1e-5), ax = -bx / F * .42, ay = -by / F * .42, az = -bz / F * .42; // what the head does to the tail, and the air on the way
      for (let it = 0; it < n; it++) {
        const lag = c.front ? 0 : 1 - (it + 1) / n, B0 = t5.set(base.x - Dx * F * lag, base.y - Dy * F * lag, base.z - Dz * F * lag); qb.copy(HQ); for (let k = 0; k < c.p.length; k++) {
          const p = c.p[k], v = c.v[k], a = k ? c.p[k - 1] : B0, r = t4.copy(c.dir[k]).applyQuaternion(qb); // where this link would point if it just followed the one before
          const rest = c.front ? t1.copy(c.drape[k]).multiplyScalar(s).applyQuaternion(this.wq[3]).add(this.wp[3]) : t1.copy(r).multiplyScalar(c.L[k]).add(a), stiff = c.front ? 260 : (k === 0 ? 150 : k === 1 ? 64 : k === 2 ? 38 : 28) * c.kk, damp = c.front ? 20 : 2 * .56 * Math.sqrt(stiff), gk = c.front ? .1 : c.back ? .36 : 1, air = c.front ? 0 : 1.0, u = k ? c.v[k - 1] : null;
          // The chain solver below still enforces segment lengths,
          // shoulder clearance and the maximum angle per link.
          // A rear elastic holds the hanging locks behind the head. A long
          // chain would otherwise accumulate the full head lean on every link.
          if (c.back && k) {
            const neutral=t2.copy(c.dir[k]).applyQuaternion(HQ).multiplyScalar(c.L[k]).add(a);
            rest.lerp(neutral,.54-.20*floatHair);
          }
          const span=(k+1)/c.b.length;
          const force=c.front?span*span:Math.min(.80,c.L[k]/(.148*s))*(k?.37:.95);
          rest.x+=wx*force; rest.y+=wy*force; rest.z+=wz*force;
          if (!c.front) rest.addScaledVector(late,(loose?.114:.061)*span*span);
          v.x += ((rest.x - p.x) * stiff + gx * gk - (v.x - (c.front ? 0 : u ? u.x : bx)) * damp + (ax - v.x) * air) * h; v.y += ((rest.y - p.y) * stiff + gy * gk - (v.y - (c.front ? 0 : u ? u.y : by)) * damp + (ay - v.y) * air) * h; v.z += ((rest.z - p.z) * stiff + gz * gk - (v.z - (c.front ? 0 : u ? u.z : bz)) * damp + (az - v.z) * air) * h; const ox = p.x, oy = p.y, oz = p.z; p.addScaledVector(v, h);
          if (c.front) { const dx = p.x - rest.x, dy = p.y - rest.y, dz = p.z - rest.z, d = Math.hypot(dx, dy, dz), lm = (.016+.010*floatHair) * s * (k + .42); if (d > lm) { const m = lm / d; p.set(rest.x + dx * m, rest.y + dy * m, rest.z + dz * m); }  }
          else { if (k) { const dx = p.x - hx, dy = p.y - hy, dz = p.z - hz, d = Math.hypot(dx, dy, dz); if (d < cr && d > 1e-5) { const m = cr / d; p.set(hx + dx * m, hy + dy * m, hz + dz * m); } } body(p, c.R[k]); }
          let dx = p.x - a.x, dy = p.y - a.y, dz = p.z - a.z; const d = Math.hypot(dx, dy, dz) || 1; dx /= d; dy /= d; dz /= d; const L = c.front ? clampN(d, c.L[k] * .82, c.L[k] * 1.25) : c.L[k];
          if (!c.front) { const co = dx * r.x + dy * r.y + dz * r.z, lim = (c.lim || (k ? .58 : .66)) * (1.+(k?.08:.32)*floatHair) + (k?.095:.31)*flare, cl = Math.cos(lim); if (co < cl) { let ux = dx - r.x * co, uy = dy - r.y * co, uz = dz - r.z * co; const ul = Math.hypot(ux, uy, uz) || 1, sl = Math.sin(lim) / ul; dx = r.x * cl + ux * sl; dy = r.y * cl + uy * sl; dz = r.z * cl + uz * sl; } }
          p.set(a.x + dx * L, a.y + dy * L, a.z + dz * L); if (!c.front) { body(p, c.R[k]); dx = p.x - a.x; dy = p.y - a.y; dz = p.z - a.z; const m = 1 / (Math.hypot(dx, dy, dz) || 1); dx *= m; dy *= m; dz *= m; p.set(a.x + dx * L, a.y + dy * L, a.z + dz * L); }
          // Collision projection is a positional correction. Feeding all
          // of it back as velocity makes braids bounce at each substep.
          const actual=t1.set(p.x-ox,p.y-oy,p.z-oz).divideScalar(h);
          v.lerp(actual,.39).clampLength(0,7);
          qa.setFromUnitVectors(r, t2.set(dx, dy, dz)); qb.premultiply(qa);
        }
      }
      for (let k = 0; k < c.b.length; k++) { const b = c.b[k], a = k ? c.p[k - 1] : base, par = this.wq[this.par[b]], d = t1.copy(c.p[k]).sub(a).normalize(), r = t2.copy(c.dir[k]).applyQuaternion(par); qa.setFromUnitVectors(r, d); this.wq[b].copy(qa).multiply(par); this.wp[b].copy(a); }
    }
    if (n) {
      if (dt>.10) for (const tuft of this.tufts) tuft.on=false;
      this.tuftSway(st,gx,gy,gz);
      this.fringeSway(dt, wind);
    }
    for (const o of this.hem) { const b = o.b, piv = this.wp[b], rest = t1.set(0, -.16 * s, 0).applyQuaternion(this.wq[0]).add(piv); if (!o.init) { o.p.copy(rest); o.v.set(0, 0, 0); o.init = true; } for (let it = 0; it < n; it++) { o.v.x += ((rest.x - o.p.x) * 210 - o.v.x * 11) * h; o.v.y += ((rest.y - o.p.y) * 210 - o.v.y * 11) * h; o.v.z += ((rest.z - o.p.z) * 210 - o.v.z * 11) * h; o.p.addScaledVector(o.v, h); } const lim = .034 * s; { const ou = t2.copy(this.bind[b]).sub(this.bind[0]); ou.y = 0; ou.normalize().applyQuaternion(this.wq[0]); const c = (o.p.x - rest.x) * ou.x + (o.p.y - rest.y) * ou.y + (o.p.z - rest.z) * ou.z; if (c < -.003 * s) o.p.addScaledVector(ou, -.003 * s - c); } const dx = o.p.x - rest.x, dy = o.p.y - rest.y, dz = o.p.z - rest.z, d = Math.hypot(dx, dy, dz); if (d > lim) { const m = lim / d; o.p.set(rest.x + dx * m, rest.y + dy * m, rest.z + dz * m); } qa.setFromUnitVectors(t2.copy(rest).sub(piv).normalize(), t4.copy(o.p).sub(piv).normalize()); this.wq[b].copy(qa).multiply(this.wq[0]); }
  }


  // A braid rides the collar, drapes over the front panel and slides
  // inwards before the elbow or passing platform can sweep it away.
  drapeBraid(chain,side){
    const a=side>0?7:14,w=this.wp,s=this.scale,q=qc.copy(this.wq[3]).invert();
    const palm=t1.subVectors(w[a+2],w[3]).applyQuaternion(q).divideScalar(s).add(this.bind[3]);
    const elbow=t2.subVectors(w[a+1],w[3]).applyQuaternion(q).divideScalar(s).add(this.bind[3]);
    const smooth=THREE.MathUtils.smoothstep;
    const active=Math.max(smooth(elbow.y,1.12,1.40),smooth(elbow.z,-.04,.17));
    const close=smooth(palm.y,1.015,1.295)*(1-smooth(palm.y,1.53,1.75))
      *smooth(palm.z,-.07,.12)*(1-smooth(palm.z,.305,.46))*(1-smooth(side*palm.x,.15,.315));
    const slide=Math.max(active*.6,close);
    const size=smooth(this.fit.x,.055,.125);
    const long=chain.L[0]/s>.084;
    const ux=clampN(side*palm.x-.089,.021,.081);
    const draw=close*(.091-ux);
    const drape=chain.drape??=chain.fr.map(()=>V());
    const lift=this.support[side>0?'x':'y'];
    drape[0].set((.082-.012*slide)*side,1.47,.004);
    drape[1].set((.086-.012*slide-.70*draw)*side,1.431+.005*close,.106);
    drape[2].set((.117-.036*slide-.76*draw)*side,1.369+.014*close+.70*lift,.194+.023*size);
    drape[3].set((.138-.033*active-1.05*draw)*side,1.274+.016*close+lift-(long?.046:0),.215+.048*size);
    for(const p of drape)p.sub(this.bind[3]);
    chain.slide=slide;
    chain.pending=true;
  }
  // A plait runs through the gap in front of the shoulder even while
  // the arm rises past it. The chain is integrated before the final
  // hand IK. Recheck its swept links against the actual drawn arms.
  guidePlait(chain) {
    if(!chain.pending)return;
    chain.pending=false;
    const w=this.wp,s=this.scale,q=this.wq[3],root=w[chain.b[0]],pts=chain.p;
    const side=Math.sign(this.bind[chain.b[0]].x), arm=side>0?7:14;
    const tools=this.plaitTools??={a:V(),b:V(),d:V(),o:V(),m:V(),x:V(),y:V(),z:V(),tip:V()};
    const {a,b,d,o,m,x,y,z,tip}=tools;
    x.set(side,0,0).applyQuaternion(q);
    y.set(0,1,0).applyQuaternion(q);
    z.set(0,0,1).applyQuaternion(q);
    const guide=chain.slide;
    const shoulder=d.subVectors(w[arm],w[3]);
    const high=THREE.MathUtils.smoothstep(shoulder.dot(y)/s,.070,.133);
    const gap=shoulder.dot(x)-.071*s, opening=shoulder.dot(z);
    const cross=d.subVectors(w[arm+2],w[3]);
    const close=guide*THREE.MathUtils.smoothstep(cross.dot(y)/s,-.19,0)*
      (1-THREE.MathUtils.smoothstep(cross.dot(y)/s,.19,.38))*
      (1-THREE.MathUtils.smoothstep(cross.dot(z)/s,.25,.41));
    const inward=clampN(cross.dot(x)/s-.135,.024,.110)*s;
    for(let k=0;k<3;k++){
      const p=pts[k];
      const out=d.subVectors(p,w[3]).dot(x);
      const u=d.dot(z)-opening;
      const scale=high*(1-THREE.MathUtils.smoothstep(Math.abs(u)/s,.05,.129));
      const pull=Math.max(0,out-gap)*scale;
      const draw=Math.max(0,out-inward-(k===0?.05:k===1?.012:.0)*s)*close;
      p.addScaledVector(x,-Math.max(pull,draw));
      if(!k)p.addScaledVector(y,Math.max(0,(1.466-this.bind[3].y)*s-d.dot(y)));
    }

    // Predict the corridor between an outstretched arm and the chest
    // before projecting the cloth. Otherwise a sleeve can force the
    // plait around the far side of the armpit during the follow-through.
    const near=d.subVectors(w[arm+1],w[3]);
    const closeArm=THREE.MathUtils.smoothstep(near.dot(z)/s,.051,.175)
      *THREE.MathUtils.smoothstep(near.dot(y)/s,-.23,.002);
    const hands=tools.hands??=[];
    hands.length=0;
    // If an elbow flies up during the set, the thumb can cross the
    // tips even though the forearm is clear. Check the drawn grip.
    for(let h=0;h<2;h++){
      const wrist=w[h?16:9];
      if(wrist.distanceToSquared(w[4])<.52*.52*s*s)hands.push(this.handPieces(h));
    }
    // Choose an inside path whenever the same-side shoulder lifts.
    // This affects the collar, not the acceleration of the free end.
    if(closeArm>0){
      for(let k=0;k<3;k++){
        const p=pts[k];
        const out=d.subVectors(p,w[3]).dot(x);
        const back=d.dot(z);
        const room=(k===0?.077:k===1?.083:.099)*s;
        const front=(k===0?-.036:k===1?.085:.201)*s;
        const drift=high*.015*s;
        if(out>room-drift)p.addScaledVector(x,(room-drift-out)*closeArm);
        if(back<front)p.addScaledVector(z,(front-back)*closeArm);
      }
    }
    for(let pass=0;pass<24;pass++){
      let move=0;
      for(let k=0;k<pts.length;k++){
        const start=k?pts[k-1]:root, end=pts[k];
        for(const j of [7,8,14,15]){
          const r=(j===7||j===14?.069:.059)*s;
          if(handGap(start,end,w[j],w[j+1],r))continue;
          const gap=segseg(start,end,w[j],w[j+1],a,b);
          if(gap>=r)continue;
          d.subVectors(a,b);
          if(gap<.00001)d.copy(x).negate();
          else d.divideScalar(gap);
          // Never push through the outside of the shoulder when its
          // elbow sweeps into the camera plane.
          if(guide>.38 && k<=2 && (j===arm||j===arm+1) && d.dot(x)>-.12)
            d.addScaledVector(x,-d.dot(x)-.83).normalize();
          const step=r-gap;
          if(k)start.addScaledVector(d,step);
          end.addScaledVector(d,step);
          move=Math.max(move,step);
        }
        if(k>0){
          for(const H of hands){
            if(handGap(start,end,H.a[19],H.b[19],.21*s))continue;
            for(let h=0;h<NSEG;h++){
              const r=H.r[h]+.0176*s;
              if(handGap(start,end,H.a[h],H.b[h],r))continue;
              const gap=segseg(start,end,H.a[h],H.b[h],a,b);
              if(gap>=r)continue;
              d.subVectors(a,b);
              if(gap<.00001)d.copy(x).negate();
              else d.divideScalar(gap);
              const l=start.distanceTo(end);
              const f=l>.001?clampN(a.distanceTo(start)/l,0,1):1;
              // The thumb rolls over a free braid. A trapped link can
              // slide along the side of the glove instead of stretching
              // along its own axis into the wrist.
              if(close>.20 && d.dot(x)>-.40 && m.subVectors(w[arm+2],w[4]).dot(x)<.255*s && (k<=2 || h<15))
                d.addScaledVector(x,-.7*close).normalize();
              const step=(r-gap)/(f*f+(1-f)*(1-f));
              start.addScaledVector(d,(1-f)*step);
              end.addScaledVector(d,f*step);
              move=Math.max(move,step);
            }
          }
          // The collar brushes the first centimetre of the braid when
          // the shoulder lifts. Test close to its root as well as its tip.
          const steps=k===1?8:6;
          for(let h=1;h<=steps;h++){
            m.lerpVectors(start,end,h/steps);
            if(!this.outOf(m,.018,o,false,true))continue;
            if(k>1 && closeArm>.3 && m.subVectors(m,w[3]).dot(x)>.065*s){
              const sidePush=o.dot(x);
              if(sidePush>0)o.addScaledVector(x,-sidePush).addScaledVector(z,sidePush);
            }
            if(k===1){
              const rise=(1.466-this.bind[3].y)*s-m.subVectors(m,w[3]).dot(y);
              const lift=Math.min(Math.max(0,rise),o.length()*1.25);
              o.multiplyScalar(.63).addScaledVector(y,lift);
            }
            // Slide down the front of the cloth instead of driving a
            // plait sideways under the arm.
            const across=o.dot(x), ahead=o.dot(z);
            if(ahead>0 && across>0 && guide>.2)
              o.addScaledVector(x,-Math.max(.75*guide,closeArm)*across).addScaledVector(z,Math.max(.96*guide,closeArm)*across);
            const f=h/steps;
            if(h!==steps)start.addScaledVector(o,1-f);
            end.addScaledVector(o,f);
            move=Math.max(move,o.length());
          }
        }
        const u=d.subVectors(end,w[3]).dot(x);
        const f=THREE.MathUtils.smoothstep(d.dot(z)/s,.01,.19);
        const free=(.071+.031*f+.021*k/3)*s;
        const clearance=(u-free)*closeArm;
        const press=(u-inward-(k===3?.011:.021)*s)*close;
        if(k>0 && (clearance>0 || press>0)){
          const pull=Math.min(.012*s,Math.max(clearance,.72*press))*(pass<12?1:.10);
          end.addScaledVector(x,-pull);
          move=Math.max(move,pull);
        }
      }
      // Respect the artist's length limits. Spread the correction back
      // toward the root first so the tip never pops through the cloth.
      for(let k=pts.length-1;k>0;k--){
        const L=d.subVectors(pts[k],pts[k-1]).length(), excess=L-chain.L[k]*(pass<12?1.23:1.27);
        if(excess>0){
          d.multiplyScalar(excess/L);
          pts[k-1].addScaledVector(d,.72);
          pts[k].addScaledVector(d,-.28);
        }
      }
      for(let k=0;k<pts.length;k++){
        const start=k?pts[k-1]:root,end=pts[k];
        const L=d.subVectors(end,start).length(), cap=clampN(L,(pass<12?.82:.77)*chain.L[k],(pass<12?1.25:1.28)*chain.L[k]);
        if(Math.abs(cap-L)>1e-9 && L>1e-9){
          end.copy(start).addScaledVector(d,cap/L);
          move=Math.max(move,Math.abs(cap-L));
        }
      }
      if(move<.00038)break;
    }
    for(let k=0;k<pts.length;k++){
      const j=chain.b[k], start=k?pts[k-1]:root;
      const par=this.wq[this.par[j]];
      a.copy(chain.dir[k]).applyQuaternion(par);
      tip.subVectors(pts[k],start).normalize();
      this.wq[j].setFromUnitVectors(a,tip).multiply(par);
      w[j].copy(start);
    }
  }

  // Skin the shoulder girdle in the rib frame. The socket follows the
  // clavicle and reaches forward with the arm, without winding the binding
  // around the humerus. Only add the lift missing from the source pose.
  shoulderSkin() {
    const B = this.B, s = this.scale, ribs = this.wq[3];
    const up = t1.set(0, 1, 0).applyQuaternion(ribs);
    for (const a of [7, 14]) {
      const joint = this.wp[a], bind = this.bind[a];
      const delta = t2.subVectors(bind, this.bind[3]).applyQuaternion(ribs)
        .multiplyScalar(-s).add(joint).sub(this.wp[3]);
      const height = t3.subVectors(this.wp[a+1], joint).normalize().dot(up);
      const lift = clampN((.025 + .031 * height) * s - delta.dot(up), -.012*s, .022*s);
      delta.addScaledVector(up, lift);
      const bridge = a === 7 ? 40 : 41;
      // Taper the extra movement to zero at the elbow. Do not change
      // the IK chain or the contact target of the wrist.
      const span = this.bind[a+1].x - bind.x;
      for (let row = 0; row < 3; row++) {
        const i = a*12 + row*4, j = bridge*12 + row*4, k = 36 + row*4;
        const dy = up.getComponent(row) * lift / span;
        B[i] -= dy;
        B[i+3] += dy * this.bind[a+1].x;
        B[j] = B[k]; B[j+1] = B[k+1]; B[j+2] = B[k+2];
        B[j+3] = B[k+3] + delta.getComponent(row);
      }
    }
  }

  upload() {
    if(this.court) { finishJoints(this); twistSkin(this); }
    for(const chain of this.chains)if(chain.front)this.guidePlait(chain);
    const B = this.B, s = this.scale; for (let i = 0; i < 8; i++) { const [a, b] = HALF[i], q = this.wq[40 + i]; q.copy(this.wq[a]).slerp(this.wq[b], .5); this.wp[40 + i].copy(this.wp[b]); this.bind[40 + i].copy(this.bind[b]); }
    if(!this.court) for (let i = 0; i < 2; i++) { const f = i ? 15 : 8, h = f + 1; qa.copy(this.wq[f]).invert().multiply(this.wq[h]); const L = this.twl = this.twl || [0, 0]; let a = Math.atan2(qa.x, qa.w) * 2; if (a > Math.PI) a -= TAU2; else if (a < -Math.PI) a += TAU2; if (a - L[i] > Math.PI && a - TAU2 > -3.6) a -= TAU2; else if (L[i] - a > Math.PI && a + TAU2 < 3.6) a += TAU2; L[i] = a; qb.set(Math.sin(a * .25), 0, 0, Math.cos(a * .25)); this.wq[48 + i].copy(this.wq[f]).multiply(qb); if (Math.abs(a) > .9) { const e = (Math.abs(a) - .9) * Math.sign(a) * .12; qb.set(Math.sin(e), 0, 0, Math.cos(e)); (this.fk0 = this.fk0 || [Q(), Q()])[i].copy(this.wq[f]); this.wq[f].multiply(qb); this.fkB = (this.fkB || 0) | 1 << i; } this.wp[48 + i].copy(this.wp[f]); this.bind[48 + i].copy(this.bind[f]); } // the forearm turns along with the hand
    for (let i = 0; i < NB; i++) { const q = this.wq[i], p = this.wp[i], b = this.bind[i], x = q.x, y = q.y, z = q.z, w = q.w, o = i * 12; const x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2; const radial = (i === 5 || (i >= 28 && i < 36)) ? s * this.headFit : s; const sx = radial * armScale(i, this.m.h.fit), a = (1 - yy - zz) * sx, bb = (xy - wz) * radial, c = (xz + wy) * radial, d = (xy + wz) * sx, e = (1 - xx - zz) * radial, f = (yz - wx) * radial, g = (xz - wy) * sx, h = (yz + wx) * radial, k = (1 - xx - yy) * radial; B[o] = a; B[o + 1] = bb; B[o + 2] = c; B[o + 3] = p.x - (a * b.x + bb * b.y + c * b.z); B[o + 4] = d; B[o + 5] = e; B[o + 6] = f; B[o + 7] = p.y - (d * b.x + e * b.y + f * b.z); B[o + 8] = g; B[o + 9] = h; B[o + 10] = k; B[o + 11] = p.z - (g * b.x + h * b.y + k * b.z); }
    if (this.court) { this.shoulderSkin(); this.floorBounds(); }
    if (this.fkB) { for (let i = 0; i < 2; i++) if (this.fkB >> i & 1) this.wq[i ? 15 : 8].copy(this.fk0[i]); this.fkB = 0; } // only the drawing sees the turned forearm
    this.u.uFwd.value.set(0, 0, 1).applyQuaternion(this.wq[5]); this.u.uUp.value.set(0, 1, 0).applyQuaternion(this.wq[5]); this.curl(); this.syncAccessories?.();
  }
  // Fingers do not hang on bones of their own: how far the hand as a whole is closed (two bones) and what each finger does by itself (fg) come together here.
  curl() {
    const U = this.u.uFg.value; for (const [sd, h, o] of [[1, 9, 0], [-1, 16, 5]]) { const inv = qa.copy(this.wq[h]).invert(), a = zTurn(qb.copy(inv).multiply(this.wq[h + 1])) * -sd, b = zTurn(qc.copy(this.wq[h + 1]).invert().multiply(this.wq[h + 2])) * -sd, x = t1.set(1, 0, 0).applyQuaternion(qb.copy(inv).multiply(this.wq[h + 3])), d = -sd * Math.asin(clampN(x.y, -1, 1)), r = Math.atan2(-sd * x.z, x.x);
      // Curl and spread use the same pose for skin, collision and replay.
      for (let i = 0; i < 4; i++) {
        const g=this.fg[o+i], y=clampN(g.y+b,...ROM.middle);
        U[o+i].set(clampN(g.x+a,...ROM.knuckle),y,clampN(g.z,...ROM.spread),clampN(LAST(y)+g.w,...ROM.tip));
      }
      const g=this.fg[o+4];
      U[o+4].set(clampN(g.x+.30*a,...ROM.thumb),clampN(g.y+.45*b,...ROM.thumbTip),g.z,0);
      const v = root(r, d, this.fg[o + 4].z); U[10 + (o ? 1 : 0)].set(v[0], v[1], v[2], 0); }
  }
}
let _blank; const blank = () => _blank = _blank || (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); t.needsUpdate = true; return t; })();
