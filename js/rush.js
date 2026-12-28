// A dry brush on the moving figure. All the nibs go through the same
// depth buffer and lens as the player. Camera travel alone leaves no ink.
import * as THREE from './vendor/three.module.min.js';

const V=()=>new THREE.Vector3(), sat=x=>Math.min(1,Math.max(0,x));
const blend=(lo,hi,x)=>THREE.MathUtils.smoothstep(x,lo,hi);
const rand=i=>{const x=Math.sin(i*73.31+12.42)*11584.39;return x-Math.floor(x);};
// Shoulder to wrist, two edges of the jersey, hip, thigh, shin and shoe.
// Radii in metres. A patch is a tuft of split, tapered brush hairs.
function patches(arm) {
  const free=21-arm;
  return [
    [arm,arm+1,.067,5,1], [arm+1,arm+2,.049,6,1],
    [free,free+1,.060,4,.8], [free+1,free+2,.046,4,.8],
    [20,7,.104,6,.91], [24,14,.104,6,.91],
    [20,21,.090,5,.86], [24,25,.090,5,.86],
    [21,22,.061,4,.90], [25,26,.061,4,.90],
    [22,23,.044,2,.66], [26,27,.044,2,.66]
  ];
}
const LEFT=patches(7), RIGHT=patches(14);
const PALM_L=[9,10,.051,4,1],PALM_R=[16,17,.051,4,1];
LEFT.push(PALM_L);
RIGHT.push(PALM_R);
const PUSH=[[8,9,.042,3,.85],PALM_L,[15,16,.042,3,.85],PALM_R];
// Up to three blockers can frame one full-power swing. Reserve a fixed
// budget for each pair of forearms, independent of player iteration order.
const MAX=640+3*32;
const WALL=[[8,9,.044,4,.96],[15,16,.044,4,.96]];
export class RushInk {
  constructor(scene){
    this.samples=new WeakMap();
    this.n=0;
    const g=new THREE.BufferGeometry(), ix=new Uint16Array(MAX*6);
    this.xyz=new THREE.BufferAttribute(new Float32Array(MAX*12),3);
    this.brush=new THREE.BufferAttribute(new Float32Array(MAX*16),4);
    g.setAttribute('position',this.xyz.setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aNib',this.brush.setUsage(THREE.DynamicDrawUsage));
    for(let i=0;i<MAX;i++) {
      const j=i*4;
      ix.set([j,j+1,j+2,j+2,j+1,j+3],i*6);
    }
    g.setIndex(new THREE.BufferAttribute(ix,1));
    this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({
      transparent:true,side:THREE.DoubleSide,depthWrite:false,forceSinglePass:true,
      vertexShader:`attribute vec4 aNib; varying vec4 nib;
        void main(){
          nib=aNib;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec4 nib;
        void main(){
          float x=nib.x, seed=nib.w;
          // Split the brush at its tail and leave uneven flecks at the root.
          // One bowed line per nib. Break only its dry edge, so small
          // hands do not pick up rectangular patches of stipple.
          float tooth=fract(19.57*fract(floor(x*9.)*.34+seed));
          float dry=step(1.,abs(nib.z));
          float y=nib.y+.23*sin(x*4.+seed*17.)+(.045+.19*dry)*(tooth-.5);
          float width=(.045+.76*smoothstep(.04,.70,x))*(1.-smoothstep(.70,1.,x));
          float aa=max(.06,.48*fwidth(y));
          float edge=1.-smoothstep(width-aa,width+aa,abs(y));
          float grain=mix(.90+.10*tooth,.50+.50*tooth,dry);
          float a=(abs(nib.z)-dry)*edge*grain*smoothstep(0.,.22,x);
          vec3 ink=nib.z<0.?vec3(1.,.93,.79):vec3(.144,.078,.132);
          gl_FragColor=vec4(ink,a);
        }`
    }));
    this.m.visible=false;
    this.m.frustumCulled=false;
    this.m.renderOrder=4.7;
    scene.add(this.m);
    this.eye=V();this.axis=V();this.dir=V();this.edge=V();this.across=V();this.p=V();
  }
  clear(){this.n=0;this.m.visible=false;}
  approach(c,u,dt,cam) {
    // Use the same joint history through the plant and takeoff. During
    // the run mark the driving feet and sweeping arms, not the torso.
    const gain=blend(.4,.73,u)*(1-blend(.83,.985,u));
    this.swing(c,{sd:1,d:-.34+.22*u,run:gain},dt,cam);
  }
  block(c,age,close,dt,cam) {
    // Keep the fingertips and space above the tape clear. Only the
    // trailing edge of a fast-rising forearm gets a few broken strokes.
    this.swing(c,{sd:1,d:0,wall:close,age},dt,cam);
  }
  dribble(c,S,sd,dt,cam) {
    // Measure from the moving shoulder so the walk itself leaves no
    // ink. Do not decorate the recovery, the catch or the toss.
    this.swing(c,{sd,d:0,push:S.stroke?.hit ? S.power || .45 : 0,two:S.double},dt,cam);
  }
  swing(c,sw,dt,cam) {
    if(!sw || sw.tip || sw.skipInk || sw.d<-.34 || sw.d>.205 || dt>.085 || c.gone){
      this.samples.delete(c);
      return;
    }
    const {wp}=c, {sd,d}=sw, wall=sw.wall!==undefined, push=sw.push!==undefined;
    let s=this.samples.get(c);
    if(!s || s.sd!==sd || push!==s.push || wall!==s.wall || d<s.time-.05 || (wall && sw.age<s.age)) {
      this.samples.set(c,{sd,time:d,wall,push,age:sw.age,prev:wp.slice(0,28).map(p=>p.clone()),
        v:Array.from({length:28},V)});
      return;
    }
    // Hold the last velocity during hit-stop. A world-space estimate
    // keeps the brush pinned to the turning shoulder as the lens moves.
    if(dt>0){
      for(let i=0;i<28;i++){
        const v=this.axis.subVectors(wp[i],s.prev[i]).multiplyScalar(1/dt);
        s.prev[i].copy(wp[i]);
        if(v.lengthSq()>45*45)s.v[i].set(0,0,0);
        else s.v[i].lerp(v,1-Math.exp(-dt*52));
      }
      s.time=d;s.age=sw.age;
    }
    const charge=sat(sw.charge||0);
    const running=sw.run!==undefined;
    const gain=push ? sw.push : wall ? sw.wall*.94 : running ? sw.run*.84 : blend(-.34,-.10,d)*(1-blend(.055,.205,d))*(.73+.27*charge);
    if(gain<.02)return;
    const {eye,axis,dir,edge,across,p}=this, scale=c.scale||1;
    const parts=push ? PUSH : wall ? WALL : sd>0?LEFT:RIGHT;
    for(let i=0;i<parts.length;i++) {
      if(push && !sw.two && (i<2)!==(sd>0))continue;
      if(running && i<6 && i!==1 && i!==3)continue;
      const [a,b,r,tufts,pressure]=parts[i], radius=r*scale;
      axis.subVectors(wp[b],wp[a]);
      for(let j=0;j<tufts;j++){
        const seed=i*171+j*19, side=j%2 ? -1:1, jersey=i===4||i===5;
        const u=(j+.25+.47*rand(seed))/tufts;
        p.lerpVectors(wp[a],wp[b],u);
        eye.subVectors(cam.position,p).normalize();
        dir.lerpVectors(s.v[a],s.v[b],u);
        const palm=a===9 || a===16;
        if(push)dir.sub(s.v[i<2?7:14]);
        const upward=push ? blend(.21,1.34,-dir.y) : wall ? blend(.52,2.7,dir.y) : 1;
        if(upward<.03)continue;
        dir.addScaledVector(eye,-dir.dot(eye));
        const speed=dir.length();
        if(speed<.20)continue;
        dir.multiplyScalar(1/speed);
        across.crossVectors(eye,dir).normalize();
        edge.crossVectors(eye,axis).normalize();
        // Place ink over the fabric and along the trailing contour.
        // Depth testing still lets the net, ball and nearer arm occlude it.
        const offset=jersey ? .24+.28*rand(seed+1) : .48+.40*rand(seed+1);
        p.addScaledVector(edge,side*offset*radius).addScaledVector(eye,radius*(jersey?1.32:1.08));
        if(push || palm) {
          p.addScaledVector(across,side*radius*(.76+.39*rand(seed+53))).addScaledVector(eye,-radius*1.54);
        }
        const k=push ? upward*(.59+.40*gain) : upward*gain*pressure*(.21+.79*blend(.2,4.8,speed))*(palm?1:i>=6?.74:1);
        // Broad root with a few longer, drier strands at the trailing edge.
        const span=palm ? .28 : wall ? .15 : jersey?.14:i<2?.185:i<4?.132:.115;
        const len=(push ? .10+Math.min(.24,speed*.074) : .079+Math.min(span*1.22,speed*.035))*(.74+.26*charge)*(.74+.47*rand(seed+2));
        for(let h=0;h<(push ? 3 : wall ? 4 : 7) && this.n<MAX;h++) {
          const w=rand(seed+3+h), offset=(h-(wall ? 2 : 3)+w)*.137*radius;
          const dry=!wall && h===3;
          const length=len*(dry?.66:.43+.68*w), lead=len*(.03+.093*rand(seed+30+h));
          const width=scale*(push ? .0044+.0038*w : dry?.010:.0019+.0025*rand(seed+45+h));
          const alpha=push ? k*(h===1 ? -.97 : .91) : wall ? k*(h===0 ? -.87 : .61) : running ? k*(h%3===0 ? .62 : -.91)
            : dry ? 1+k*.46 : k*(h===6?-.57:.53+.23*w);
          const shear=(rand(seed+67+h)-.5)*.15*length;
          const n=this.n++*4;
          for(let t=0;t<4;t++){
            const x=t>>1,y=(t&1)*2-1;
            const f=lead-length*(1-x), l=offset+width*y+shear*(1-x);
            this.xyz.setXYZ(n+t,p.x+dir.x*f+across.x*l,p.y+dir.y*f+across.y*l,p.z+dir.z*f+across.z*l);
            this.brush.setXYZW(n+t,x,y,alpha,w);
          }
        }
      }
    }
    if(this.n){
      this.m.geometry.setDrawRange(0,this.n*6);
      this.xyz.needsUpdate=this.brush.needsUpdate=true;
      this.m.visible=true;
    }
  }
}
