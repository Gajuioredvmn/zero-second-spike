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
  const geo=new THREE.BufferGeometry(), pos=new THREE.BufferAttribute(new Float32Array(2*4*4*3),3);
  const idx=[];
  for(let j=0;j<8;j++)if(j%4)for(let i=0;i<4;i++){
    const k=j*4+i, n=j*4+(i+1)%4;
    idx.push(k-4,n-4,n,n,k,k-4);
  }
  geo.setAttribute('position',pos);
  geo.setIndex(idx);
  const cord=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:ink,side:THREE.DoubleSide}));
  cord.frustumCulled=false;
  ch.group.add(pipe,cord);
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
    for(const s of [-1,1]){
      const base=ch.wp[4];
      loop(point.set(base.x,base.y,base.z+s*.072));
      loop(point.set(base.x-.106,base.y-.096,base.z+s*.074));
      loop(point.set(base.x-.172,base.y-.237+.012*pulse,base.z+s*.042+.01*Math.sin(t*4)));
      loop(ring);
    }
    pos.needsUpdate=true;
  };
}

export class Referee {
  constructor(ch) { this.c = ch; this.p = { d: { m: 'referee', h: 1.74 }, key: 'referee', x: 6.42, z: 0, y: 0, vx: 0, vz: 0, yaw: YAW, s: 1, team: 0, on: true, air: null, landT: -9, down: -9, act: { k: 'idle', t0: 0 }, goal: {}, lx: () => 0 }; this.a = new Animator(ch, this.p); this.a.placeFeet(); this.sig = null; this.u = 9; this.pipe=whistle(ch); }
  // kind: 'point' = arm out to the side that won, 'serve' = beckon the server, 'whistle' = blow, then signal the winning side
  signal(kind, side = 0) { this.sig = { kind, side }; this.u = 0; }
  arm(sd, tg, pole, w) { const c = this.c, a = this.a, u = sd > 0 ? 7 : 14, rel = q.copy(c.wq[u + 1]).invert().multiply(c.wq[u + 2]).clone(); a.bend(u, u + 1, u + 2, tg, pole, w); c.wq[u + 2].copy(c.wq[u + 1]).multiply(rel); for (const b of [u + 3, u + 4, u + 5]) a.one(b); }
  update(t, dt, ball) {
    const c = this.c; this.a.update(t, dt, dt, { hit: null }, { x: ball.x, y: ball.y - LIFT, z: ball.z }); this.u += dt; const s = this.sig, u = this.u;
    const blast=s && s.kind!=='point'?ss(0,.10,u)*(1-ss(.23,.48,u)):0;
    if(blast>0){
      q.setFromAxisAngle(V(1,0,0),-.105*blast);
      c.wq[5].multiply(q);
    }
    if (s) { // his left is our side of the net
      const sd = s.side === 0 ? 1 : -1, side = V(0, 0, sd), fw = V(-1, 0, 0), S = c.wp[sd > 0 ? 7 : 14], L = s.kind === 'point' ? 2.6 : s.kind === 'serve' ? 1.05 : .7, w = ss(0, .20, u) * (1 - ss(L - .30, L, u)); if (w > .01) {
        if (s.kind === 'point') this.arm(sd, S.clone().addScaledVector(side, .56).addScaledVector(fw, .04).add(V(0, .06, 0)), V(0, -1, 0), w);
        else if (s.kind === 'serve') { const k = ss(.18, .62, u); this.arm(sd, S.clone().addScaledVector(side, .52 - k * .34).addScaledVector(fw, .16 + k * .10).add(V(0, .02 + k * .16, 0)), V(0, -1, 0), w); }
      } if (u > L) this.sig = null; }
    for (const p of c.wp) p.y += LIFT; this.pipe(t,blast); c.upload();
  }
}
