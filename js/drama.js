// The signature moments: afterimages of somebody faster than the eye, brush characters,
// a quick change from one picture to the next.
import * as THREE from './vendor/three.module.min.js';
import { SKIN, NB } from './figure.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// Short shutter exposure. Blend the previous and current skin matrices,
// masking out the head, hands and legs. No tint or full-figure doubles.
export class Ghosts {
  constructor(scene) {
    this.prev=new WeakMap();
    this.L=Array.from({length:4},()=>{
      const u={ uArm:{value:0},uB:{value:new Float32Array(NB*12)},uA:{value:0} };
      const m=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.ShaderMaterial({
        uniforms:u, transparent:true, depthWrite:false,
        vertexShader:`${SKIN}
          uniform float uArm;
          varying float vMask;
          void main(){
            // Only the swinging upper arm and forearm leave a trace.
            // Sample skin weights instead of a band across the whole chest.
            vMask=0.;
            for(int i=0;i<4;i++){
              float j=aJ[i]-uArm;
              if(j>-.5 && j<1.5) vMask+=aW[i];
            }
            gl_Position=projectionMatrix*viewMatrix*vec4(skinP(position),1.);
          }`,
        fragmentShader:`precision highp float; varying float vMask; uniform float uA;
          void main(){ float k=uA*vMask; if(k<.009) discard;
            gl_FragColor=vec4(.22,.19,.31,k); }`}));
      m.visible=false; m.frustumCulled=false; m.renderOrder=5;
      scene.add(m);
      return {m,u};
    });
  }
  swing(c,sw,dt){
    const prev=this.prev.get(c);
    if(!sw || sw.tip || sw.charge || sw.d<-.16 || sw.d>.116 || dt<=0 || dt>.065){
      this.prev.delete(c);
      return;
    }
    if(prev && prev.sd===sw.sd && Math.abs(sw.d)>.018){
      const j=sw.sd>0?8:15;
      const speed=Math.max(prev.elbow.distanceTo(c.wp[j]),.63*prev.wrist.distanceTo(c.wp[j+1]))/dt;
      const fade=clamp((sw.d<0 ? .16+sw.d : .116-sw.d)/.055,0,1);
      const power=clamp((speed-1.8)/6,0,1)*fade;
      if(power>.04)for(let i=0;i<this.L.length;i++){
        const {u,m}=this.L[i], a=(i+1)/this.L.length*Math.min(.95,.026/dt);
        for(let n=0;n<c.B.length;n++)u.uB.value[n]=c.B[n]+(prev.B[n]-c.B[n])*a;
        u.uArm.value=j-1;
        u.uA.value=(.24-.057*i)*power;
        m.geometry=c.gL; m.visible=true;
      }
    }
    const snap=prev||{B:new Float32Array(c.B.length),elbow:new THREE.Vector3(),wrist:new THREE.Vector3()};
    snap.sd=sw.sd; snap.wrist.copy(c.wp[sw.sd>0?9:16]);
    snap.B.set(c.B); snap.elbow.copy(c.wp[sw.sd>0?8:15]);
    this.prev.set(c,snap);
  }
  clear(){for(const g of this.L)g.m.visible=false;}
}

// ---------- speed: whoever moves fast leaves lines hanging in the air where she has been ----------
export class Streaks {
  constructor(scene, n = 240) {
    this.n = n; this.i = 0; this.L = Array.from({ length: n }, () => ({ l: 0, T: 1 })); this.A = new Float32Array(n * 12); this.B = new Float32Array(n * 12); this.C = new Float32Array(n * 16); const uv = new Float32Array(n * 8), ix = new Uint16Array(n * 6); for (let i = 0; i < n; i++) { uv.set([0, -1, 0, 1, 1, -1, 1, 1], i * 8); ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6); }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', this.a = new THREE.BufferAttribute(this.A, 3)); g.setAttribute('aE', this.b = new THREE.BufferAttribute(this.B, 3)); g.setAttribute('aC', this.c = new THREE.BufferAttribute(this.C, 4)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); for (const q of [this.a, this.b, this.c]) q.setUsage(THREE.DynamicDrawUsage);
    // Negative widths identify joint strokes in this shared batch. Push
    // their depth behind the athlete along the eye ray, preserving screen
    // coordinates. A hand moving in front of the face cannot paint over it.
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec3 aE; attribute vec4 aC; varying vec2 vU; varying vec4 vC; void main(){ vec4 a=viewMatrix*vec4(position,1.), b=viewMatrix*vec4(aE,1.); a.z=min(a.z,-.08); b.z=min(b.z,-.08); vec2 d=b.xy/-b.z-a.xy/-a.z; float l=length(d); d=l>1e-5?d/l:vec2(1.,0.); vec4 p=mix(a,b,uv.x); p.xy+=vec2(-d.y,d.x)*uv.y*abs(aC.w)*(.25+.75*uv.x); if(aC.w<0.)p.xyz*=1.+.82/max(.08,-p.z); vU=uv; vC=aC; gl_Position=projectionMatrix*p; }', fragmentShader: 'precision mediump float; varying vec2 vU; varying vec4 vC; void main(){ float a=smoothstep(0.,.35,vU.x)*smoothstep(1.,.93,vU.x)*smoothstep(1.,.55,abs(vU.y)); if(a<.02) discard; gl_FragColor=vec4(vC.rgb,a*.92); }' })); this.m.frustumCulled = false; this.m.renderOrder = 4.8; this.m.visible = false; scene.add(this.m); this.acc = new Map(); this.strokes = new WeakMap();
  }
  // One exposure from the actual motion of each joint. Project the
  // velocity onto the image plane. Offset ink away from the limb and
  // behind the opaque silhouette, so neither the face nor fingers smear.
  swing(c,sw,dt,cam) {
    if(!sw?.charge || sw.tip || sw.d<-.36 || sw.d>.21 || dt>.084) {
      this.strokes.delete(c);
      return;
    }
    if(dt<=0) return;
    const j=sw.sd>0?7:14, off=21-j;
    const joints=[j+3,j+2,j+1,j,off+2,off+1,3,0,21,25,22,26];
    let prev=this.strokes.get(c);
    if(!prev) {
      this.strokes.set(c,joints.map(i=>c.wp[i].clone()));
      return;
    }
    const {d,charge}=sw;
    const k=charge*clamp((d+.34)*9,0,1)*clamp((.20-d)*10,0,1);
    const eye=new THREE.Vector3(), dir=new THREE.Vector3(), side=new THREE.Vector3();
    for(let i=0;i<joints.length;i++) {
      const p=c.wp[joints[i]], hand=i<2, core=i===6 || i===7;
      eye.subVectors(cam.position,p).normalize();
      dir.subVectors(p,prev[i]);
      prev[i].copy(p);
      dir.addScaledVector(eye,-dir.dot(eye));
      const v=dir.length()/dt;
      if(v<.43 || v>31 || k<.05 || Math.abs(d)<.018) continue;
      dir.normalize();
      side.crossVectors(eye,dir).normalize();
      const radius=core?.158:i===3?.073:i>=8?.068:hand?.043:.051;
      const length=Math.min(hand?.53:.37,v*(core?.18:.102))*(.50+.50*k);
      if(length<.077) continue;
      // Leave air between the figure and the few bright accents.
      // The dense dark strokes now travel with the player in RushInk.
      const count=hand?2:1;
      for(let n=0;n<count;n++) {
        const h=((i*11+n*13)%17)/17, sd=((n+i)%2?1:-1);
        const gap=sd*radius*(.98+.24*h);
        const trail=(.12+.50*h)*length;
        const s=this.L[this.i=(this.i+1)%this.n];
        s.x=p.x+gap*side.x-eye.x*radius-dir.x*trail;
        s.y=p.y+gap*side.y-eye.y*radius-dir.y*trail;
        s.z=p.z+gap*side.z-eye.z*radius-dir.z*trail;
        s.dx=dir.x; s.dy=dir.y; s.dz=dir.z;
        s.len=length*(.44+.41*h);
        s.w=-.008*(.69+.50*k);
        s.c=n===0?[1,.98,.91]:[1,.72,.25];
        s.T=s.l=.046+Math.min(.05,dt);
        s.swing=true;
      }
    }
  }

  // p: the player, v: her velocity, kind of movement: low for a dive; pal: colours
  emit(p, vx, vz, dt, o) {
    const v = Math.hypot(vx, vz); let q = (this.acc.get(p) || 0) + dt * (v - 2.2) * o.rate; const dx = vx / v, dz = vz / v, h = p.d.h; while (q >= 1) { q--; const r = Math.random, s = this.L[this.i = (this.i + 1) % this.n], sd = r() < .5 ? -1 : 1, off = sd * (.17 + r() * .27), y = p.y + (o.low ? .08 + r() * .55 : (.06 + r() * .92) * h), len = (.45 + .20 * v) * (.55 + r() * .8), f = -.05 - r() * .25; s.x = p.x - dz * off + dx * f; s.y = y; s.z = p.z + dx * off + dz * f; s.dx = dx; s.dy = 0; s.dz = dz; s.swing=false; s.len = len; s.w = (r() < .4 ? .027 : .014) * (o.wide || 1); s.c = o.pal[Math.floor(r() * o.pal.length)]; s.T = s.l = .18 + r() * .16; } this.acc.set(p, q);
  }
  update(dt,frameDt=dt) {
    let on = false; this.L.forEach((s, i) => { const o = i * 12, k = i * 16; if (s.l <= 0) { if (s.on) { s.on = false; this.A.fill(0, o, o + 12); this.B.fill(0, o, o + 12); } return; } s.l -= s.swing ? frameDt : dt; s.on = on = true; const u = Math.max(0, s.l / s.T), t = s.len * Math.pow(u, .7); for (let j = 0; j < 4; j++) { this.A[o + j * 3] = s.x - s.dx * t; this.A[o + j * 3 + 1] = s.y - s.dy * t; this.A[o + j * 3 + 2] = s.z - s.dz * t; this.B[o + j * 3] = s.x; this.B[o + j * 3 + 1] = s.y; this.B[o + j * 3 + 2] = s.z; this.C[k + j * 4] = s.c[0]; this.C[k + j * 4 + 1] = s.c[1]; this.C[k + j * 4 + 2] = s.c[2]; this.C[k + j * 4 + 3] = s.w * (.4 + .6 * u); } });
    this.m.visible = on; this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true;
  }
  clear() { for (const s of this.L) s.l = 0; this.acc.clear(); }
}

// ---------- brush characters on the page ----------
const el = id => document.getElementById(id);
export const Brush = {
  // one more of the four characters is earned: it is written large and light, then flies to its place at the top
  earn(n) { const box = el('stamps'), s = document.createElement('b'), T = el('beats').children[n - 1]; if (!T) return; s.textContent = '一球入魂'[n - 1]; box.append(s); const r = box.getBoundingClientRect(), q = T.getBoundingClientRect(), k = r.width / box.offsetWidth || 1, x = (q.left + q.width / 2 - r.left) / k, y = (q.top + q.height / 2 - r.top) / k; s.style.left = x + 'px'; s.style.top = y + 'px'; const a = s.animate([{ transform: 'translate(-30%,-10%) scale(1.25)', opacity: 0 }, { transform: 'translate(-30%,-10%) scale(1)', opacity: .95, offset: .22 }, { transform: 'translate(-30%,-10%) scale(1)', opacity: .95, offset: .62 }, { transform: 'translate(-50%,-50%) scale(.36)', opacity: .9 }], { duration: 850, easing: 'cubic-bezier(.3,0,.2,1)' }); a.onfinish = a.oncancel = () => s.remove(); },
  // the whole line, top to bottom, beside the action
  line(txt, o = {}) { const box = el('stamps'), d = document.createElement('div'); for (const q of box.querySelectorAll('.col:not(.ct):not(.ct2)')) { const w = q.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'forwards' }); w.onfinish = () => q.remove(); } d.className = 'col' + (o.right ? ' rt' : ''); d.style.color = o.c || ''; [...txt].forEach((c, i) => { const s = document.createElement('i'); s.textContent = c; s.style.animationDelay = (o.step ?? 70) * i + 'ms'; d.append(s); }); box.append(d); const a = d.animate([{ opacity: 1 }, { opacity: 1, offset: .82 }, { opacity: 0 }], { duration: o.ms || 1500 }); a.onfinish = a.oncancel = () => d.remove(); },
  // one character on every beat before the big one: 一, 球, 入; the last is the press itself
  count(n, o = {}) { const box = el('stamps'); let d = box.querySelector('.ct'); if (!d || n === 1) { d?.remove(); d = document.createElement('div'); d.className = 'col ct' + (o.right ? ' rt' : ''); d.style.color = '#ff8a00'; box.append(d); } const s = document.createElement('i'); s.textContent = '一球入魂'[n - 1]; d.append(s); },
  uncount(ms = 160) { const d = el('stamps')?.querySelector('.ct'); if (!d) return; d.classList.remove('ct'); d.classList.add('ct2'); const a = d.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.25)' }], { duration: ms }); a.onfinish = a.oncancel = () => d.remove(); },
  clear() { el('stamps')?.replaceChildren(); },
};
