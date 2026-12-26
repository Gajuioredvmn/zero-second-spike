// First referee on the stand: watches the ball, blows the whistle and shows which side serves next.
import * as THREE from './vendor/three.module.min.js';
import { Builder } from './props.js';
import { Animator } from './anim.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, q = new THREE.Quaternion();
const LIFT = 1.245, YAW = -Math.PI / 2;

// Model the mouthpiece in head space. The two loops join the same ring
// even when the referee turns to follow the ball.
function whistle(ch){
  const b=new Builder(), ink='#18223a', gold='#ffb52b';
  b.rbox(0,0,.014,.021,.013,.036,.003,ink);
  b.rbox(0,0,.036,.029,.022,.028,.004,gold);
  b.box(0,.011,.035,.016,.002,.009,ink);
  b.rod([-.016,-.003,.048],[.016,-.003,.048],.014,ink,14);
  b.rod([-.017,-.003,.048],[.017,-.003,.048],.011,gold,14);
  b.rod([-.018,-.003,.048],[.018,-.003,.048],.005,'#fff6c9',10);
  const pipe=b.mesh();
  pipe.matrixAutoUpdate=true;
  // Three ink ticks flare from the port only in the close whistle shot.
  const breath=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,depthTest:false,uniforms:{strength:{value:0}},
    vertexShader:`varying vec2 uv0;
      void main(){
        vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
        uv0=position.xy;
        uv0.x*=cameraPosition.z<0.?1.:-1.;
        p.xy+=position.xy*vec2(.087,.072);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec2 uv0;
      uniform float strength;
      void main(){
        float x=uv0.x, y=abs(uv0.y);
        float r=length(uv0);
        float d=min(y,abs(y*.8-x*.6));
        float width=.05*(1.-r*.75);
        float a=smoothstep(.20,.29,r)*(1.-smoothstep(.77,.87,r));
        if(x<=0. || a<=0. || d>width+.038)discard;
        vec3 c=mix(vec3(1.,.99,.8),vec3(.48,.21,.025),smoothstep(width-.012,width+.018,d));
        gl_FragColor=vec4(c,a*strength*(1.-smoothstep(width+.018,width+.038,d)));
      }`
  }));
  breath.renderOrder=16;
  breath.position.set(0,.001,.05);
  pipe.add(breath);
  breath.onBeforeRender=(_r,_s,cam)=>{
    breath.material.uniforms.strength.value=cam.userData.whistle ? breath.userData.pulse : 0;
  };
  // Both strands in one dynamic mesh. The lower folds lag the head.
  const rings=7, total=2*rings+4;
  const geo=new THREE.BufferGeometry(), pos=new THREE.BufferAttribute(new Float32Array(total*4*3),3);
  const idx=[];
  for(let j=0;j<total;j++)if(j%rings)for(let i=0;i<4;i++){
    const k=j*4+i, n=j*4+(i+1)%4;
    idx.push(k-4,n-4,n,n,k,k-4);
  }
  geo.setAttribute('position',pos);
  geo.setIndex(idx);
  const cord=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:ink,side:THREE.DoubleSide}));
  cord.frustumCulled=false;
  const lock=new Builder();
  lock.rbox(0,0,0,.016,.022,.012,.003,ink);
  lock.box(0,.002,.006,.013,.006,.002,'#1cd3ce');
  const clasp=lock.mesh();
  clasp.matrixAutoUpdate=true;
  ch.group.add(pipe,cord,clasp);
  const point=V(), ring=V(), lip=V().fromArray(ch.face.mouth).sub(ch.bind[5]).multiplyScalar(ch.scale*ch.headFit);
  return (t,pulse)=>{
    breath.visible=pulse>.02;
    breath.userData.pulse=pulse;
    pipe.position.copy(lip).applyQuaternion(ch.wq[5]).add(ch.wp[5]);
    pipe.quaternion.copy(ch.wq[5]);
    pipe.rotateX(.34-.26*pulse+.024*Math.sin(4*t));
    ring.set(0,-.015,.048).applyQuaternion(pipe.quaternion).add(pipe.position);
    let k=0;
    const loop=p=>{
      const r=.0023;
      pos.setXYZ(k++,p.x+r,p.y,p.z);
      pos.setXYZ(k++,p.x,p.y,p.z+r);
      pos.setXYZ(k++,p.x-r,p.y,p.z);
      pos.setXYZ(k++,p.x,p.y,p.z-r);
    };
    // Both sides meet at a single slider on the polo. Only the short
    // free lead follows the whistle as the official turns his head.
    const base=ch.wp[3], scale=ch.scale, swing=.007*Math.sin(t*4);
    for(const s of [-1,1]){
      const route=(x,y,z)=>loop(point.set(s*x,y,z).multiplyScalar(scale).applyQuaternion(ch.wq[3]).add(base));
      route(.073,.115,-.022);
      route(.080,.119,.042);
      route(.081,.079,.094);
      route(.062,.025,.133);
      route(.041,-.024,.149);
      route(.018+s*swing,-.062,.154);
      route(s*swing,-.081+.008*pulse,.158);
    }
    clasp.position.copy(point);
    clasp.quaternion.copy(ch.wq[3]);
    loop(point);
    const lead=(f,out)=>loop(point.set(0,0,out).applyQuaternion(ch.wq[3])
      .addScaledVector(clasp.position,1-f).addScaledVector(ring,f));
    lead(.31,.033);
    lead(.64,.027);
    loop(ring);
    pos.needsUpdate=true;
  };
}

// Keep the ordinary standing clip and the shared joint limits. Apply the
// official's cues *before* hair, finger springs and the final collision pass.
class OfficialMotion extends Animator {
  choose(t,dt){
    super.choose(t,dt);
    const {signalSide:side,lift,blast,sweep}=this;
    this.S.look=.82;
    this.S.cp={
      pitch:1.4+Math.sin(t*2)*.55-2.1*blast,
      nod:-5.6*blast+2.4*sweep*lift,
      tw:side*lift*(4.6-8*sweep),
      roll:-side*lift*1.6
    };
    if(lift>0)this.S.add=[[side>0?6:13,0,side*lift*8]];
  }

  // Open from the elbow, clearing the rail before the arm extends. On the
  // serve signal the upper arm stays wide as the hand sweeps across the net.
  readyArms(){
    const {signalSide:sd,lift:w,sweep:k,c}=this;
    if(w<=0)return;
    const u=sd>0?7:14, h=u+2, W=c.wp, R=c.wq;
    const upper=V().subVectors(W[u+1],W[u]).normalize();
    const fore=V().subVectors(W[h],W[u+1]).normalize();
    const flex=4*w*(1-w);
    const elbow=upper.clone().lerp(V(-.04-.56*k,-.052-.22*k,sd*(1-.27*k)),w);
    const wrist=fore.clone().lerp(V(-.12-.74*k,.079+.31*k,sd*(1-1.46*k)),w);
    wrist.x-=.54*flex;
    wrist.y+=.30*flex;
    elbow.normalize();
    wrist.normalize();
    R[u].premultiply(q.setFromUnitVectors(upper,elbow));
    R[u+1].premultiply(q.setFromUnitVectors(fore,wrist));
    R[h].premultiply(q);
    W[u+1].copy(W[u]).addScaledVector(elbow,this.Lua);
    W[h].copy(W[u+1]).addScaledVector(wrist,this.Lfa);
    const palm=V(-sd*wrist.z,-.11,sd*wrist.x);
    this.setHand(sd,wrist,palm,ss(0,.90,w),'flat');
  }

  // The whistle is held between the lips. Keep the jaw still, breathe
  // through the mouthpiece and follow the last metres of flight with the eyes.
  face(t,dt){
    const {c,mi,blast,lift,eyeT}=this;
    const gaze=V().subVectors(eyeT,c.wp[5]).applyQuaternion(q.copy(c.wq[5]).invert());
    mi.look=[Math.atan2(gaze.x,Math.max(.12,gaze.z))/.73,
      Math.atan2(gaze.y-.07,Math.hypot(gaze.x,gaze.z))/.60];
    if(blast>.015)mi.next=Math.max(mi.next,.19);
    mi.update(dt,1,{
      MTH_Small:.42,MTH_U:.29+.27*blast,PUFF:.08+.66*blast,
      BRW_Angry:.25+.23*lift,BRW_Close:.22+.28*blast,
      BRW_Up:[.04+.25*blast,.14+.34*blast],EYE_Angry:.16+.15*blast,
      ep:[1,.98,1,0]
    });
  }
}

export class Referee {
  constructor(ch) { this.c = ch; this.p = { d: { m: 'referee', h: 1.74 }, key: 'referee', x: 6.42, z: 0, y: 0, vx: 0, vz: 0, yaw: YAW, s: 1, team: 0, on: true, air: null, landT: -9, down: -9, act: { k: 'idle', t0: 0 }, goal: {}, lx: () => 0 }; this.a = new OfficialMotion(ch, this.p); this.a.placeFeet(); this.sig = null; this.u = 9; this.pipe=whistle(ch); }
  // kind: 'point' = arm out to the side that won, 'serve' = beckon the server, 'whistle' = blow, then signal the winning side
  signal(kind, side = 0) { this.sig = { kind, side }; this.u = 0; }
  update(t, dt, ball) {
    this.u+=dt;
    const c=this.c, a=this.a, s=this.sig, u=this.u;
    const serve=s?.kind==='serve', point=s?.kind==='point';
    const L=point?2.6:serve?1.05:.7;
    a.signalSide=s?.side===0?1:-1;
    a.blast=s&&!point?ss(0,.10,u)*(1-ss(.23,.48,u)):0;
    a.lift=point||serve?ss(.012,.31,u)*(1-ss(L-.34,L,u)):0;
    a.sweep=serve?ss(.29,.665,u):0;
    // The ball can already be rolling under the stand. Meet the second
    // referee's eyes at the whistle, then acknowledge the serving side.
    const at=V(ball.x,ball.y-LIFT,ball.z);
    if(s){
      const turn=serve?1:point?ss(0,.32,u):0;
      const weight=(point?1:ss(0,.18,u))*(1-ss(L-.26,L,u));
      const target=V(-5.95,1.55-LIFT,.62);
      target.lerp(V(0,(serve?1.35:1.63)-LIFT,a.signalSide*(serve?9.4:4.2)),turn);
      at.lerp(target,weight);
    }
    a.update(t,dt,dt,{hit:null},at);
    if(u>L)this.sig=null;
    for(const p of c.wp)p.y+=LIFT;
    this.pipe(t,a.blast);
    c.upload();
  }
}
