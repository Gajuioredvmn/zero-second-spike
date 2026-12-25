// The signature moments: afterimages of somebody faster than the eye, a wall that grows up in front of the spiker, brush characters,
// a quick change from one picture to the next.
import * as THREE from './vendor/three.module.min.js';
import { SKIN, NB, shared } from './figure.js';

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
    if(!sw || sw.tip || sw.d<-.16 || sw.d>.116 || dt<=0 || dt>.065){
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
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec3 aE; attribute vec4 aC; varying vec2 vU; varying vec4 vC; void main(){ vec4 a=viewMatrix*vec4(position,1.), b=viewMatrix*vec4(aE,1.); a.z=min(a.z,-.08); b.z=min(b.z,-.08); vec2 d=b.xy/-b.z-a.xy/-a.z; float l=length(d); d=l>1e-5?d/l:vec2(1.,0.); vec4 p=mix(a,b,uv.x); p.xy+=vec2(-d.y,d.x)*uv.y*aC.w*(.25+.75*uv.x); vU=uv; vC=aC; gl_Position=projectionMatrix*p; }', fragmentShader: 'precision mediump float; varying vec2 vU; varying vec4 vC; void main(){ float a=smoothstep(0.,.35,vU.x)*smoothstep(1.,.93,vU.x)*smoothstep(1.,.55,abs(vU.y)); if(a<.02) discard; gl_FragColor=vec4(vC.rgb,a*.92); }' })); this.m.frustumCulled = false; this.m.renderOrder = 4.8; this.m.visible = false; scene.add(this.m); this.acc = new Map();
  }
  // p: the player, v: her velocity, kind of movement: low for a dive; pal: colours
  emit(p, vx, vz, dt, o) {
    const v = Math.hypot(vx, vz); let q = (this.acc.get(p) || 0) + dt * (v - 2.2) * o.rate; const dx = vx / v, dz = vz / v, h = p.d.h; while (q >= 1) { q--; const r = Math.random, s = this.L[this.i = (this.i + 1) % this.n], sd = r() < .5 ? -1 : 1, off = sd * (.17 + r() * .27), y = p.y + (o.low ? .08 + r() * .55 : (.06 + r() * .92) * h), len = (.45 + .20 * v) * (.55 + r() * .8), f = -.05 - r() * .25; s.x = p.x - dz * off + dx * f; s.y = y; s.z = p.z + dx * off + dz * f; s.dx = dx; s.dz = dz; s.len = len; s.w = (r() < .4 ? .027 : .014) * (o.wide || 1); s.c = o.pal[Math.floor(r() * o.pal.length)]; s.T = s.l = .18 + r() * .16; } this.acc.set(p, q);
  }
  update(dt) {
    let on = false; this.L.forEach((s, i) => { const o = i * 12, k = i * 16; if (s.l <= 0) { if (s.on) { s.on = false; this.A.fill(0, o, o + 12); this.B.fill(0, o, o + 12); } return; } s.l -= dt; s.on = on = true; const u = Math.max(0, s.l / s.T), t = s.len * Math.pow(u, .7); for (let j = 0; j < 4; j++) { this.A[o + j * 3] = s.x - s.dx * t; this.A[o + j * 3 + 1] = s.y; this.A[o + j * 3 + 2] = s.z - s.dz * t; this.B[o + j * 3] = s.x; this.B[o + j * 3 + 1] = s.y; this.B[o + j * 3 + 2] = s.z; this.C[k + j * 4] = s.c[0]; this.C[k + j * 4 + 1] = s.c[1]; this.C[k + j * 4 + 2] = s.c[2]; this.C[k + j * 4 + 3] = s.w * (.4 + .6 * u); } });
    this.m.visible = on; this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true;
  }
  clear() { for (const s of this.L) s.l = 0; this.acc.clear(); }
}

// ---------- the wall: behind every blocker her own shadow rises, more than twice her size, with burning eyes; it does what she does ----------
// Where the two of them leave a hole, light falls through.
export class Wall {
  constructor(scene) {
    this.on = 0; this.g = 0; this.v = 0; this.want = 0; this.l = 0; this.br = 0; this.lw = 0; this.max = 1; this.a = 0; this.lit = 0; this.gap = 99; this.G = Array.from({ length: 3 }, (_, k) => {
      const u = { uB: { value: new Float32Array(NB * 12) }, uPv: { value: new THREE.Vector3() }, uOf: { value: new THREE.Vector3() }, uS: { value: 1 }, uA: { value: 0 }, uBr: { value: 0 }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uTime: shared.uTime };
      const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: true, vertexShader: `${SKIN} uniform vec3 uPv,uOf; uniform float uS,uTime; varying vec3 vN,vP,vV; void main(){ vec3 q=skinP(position), p=uPv+uOf+(q-uPv)*uS; float h=(q.y-uPv.y); p.x+=.035*uS*sin(q.y*9.-uTime*7.)*smoothstep(1.2,.0,h); vN=skinN(aN.xyz/127.); vP=vec3(q.xz-uPv.xz,h); vV=cameraPosition-p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
        fragmentShader: `precision highp float; varying vec3 vN,vP,vV; uniform vec3 uC1,uC2; uniform float uA,uBr,uTime; float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } void main(){ float r=1.-max(dot(normalize(vN),normalize(vV)),0.); vec3 c=mix(uC1,uC1+vec3(.07,.07,.10),step(.62,fract((vP.x*1.3+vP.z)*8.))); c=mix(c,uC2,smoothstep(.60,.74,r)); float a=uA*smoothstep(.55,1.15,vP.z); if(uBr>0.){ vec2 q=vP.xz*vec2(7.,6.); q+=vec2(sin(q.y*2.1),sin(q.x*1.7))*.35; float n=h2(floor(q)); vec2 f=fract(q); if(n<uBr*1.25-.12) discard; c=mix(c,vec3(1.),step(min(min(f.x,1.-f.x),min(f.y,1.-f.y)),.06)); } if(a<.02) discard; gl_FragColor=vec4(c,a); }` })); m.frustumCulled = false; m.visible = false; m.renderOrder = 1.4 + k * .01; scene.add(m);
      const e = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 vU; uniform vec3 uC1,uC2; uniform float uA,uTime,uBr; void main(){ vec2 p=vU*2.; float d=length(p*vec2(1.05,.92)); float a=smoothstep(.98,.90,d); vec3 c=uC1; vec2 q=vec2(abs(p.x)-.34,p.y-.02-abs(p.x)*.30); float e=max(abs(q.y)-.085*(1.-abs(q.x)/.26),abs(q.x)-.26); c=mix(c,vec3(1.,.93,.72),smoothstep(.02,-.02,e)); float gl=exp(-max(e,0.)*9.)*(.75+.25*sin(uTime*11.)); c+=uC2*gl*.75; a=max(a,gl*.5); a*=uA*(1.-uBr); if(a<.02) discard; gl_FragColor=vec4(c,a); }` })); e.visible = false; e.renderOrder = 1.45 + k * .01; scene.add(e); return { m, e, u, c: null }; });
    // the light in the gap
    this.lu = { uL: { value: 0 }, uTime: shared.uTime }; this.ray = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), new THREE.ShaderMaterial({ uniforms: this.lu, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main(){ vU=vec2(uv.x-.5,uv.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'precision highp float; varying vec2 vU; uniform float uL,uTime; void main(){ float x=abs(vU.x)*2., w=.10+.10*vU.y+.02*sin(uTime*6.); float b=smoothstep(w+.10,w*.4,x), r=smoothstep(.75,.0,x)*.38*(.85+.15*sin(uTime*9.+vU.x*40.)); float a=max(b*.92,r)*uL*smoothstep(1.,.72,vU.y)*smoothstep(.0,.16,vU.y); if(a<.012) discard; gl_FragColor=vec4(mix(vec3(1.,.86,.45),vec3(1.,.99,.92),b),a); }' })); this.ray.renderOrder = 1.6; this.ray.visible = false; scene.add(this.ray);
  }
  // C: the figures who block; o.gap: x of the hole
  rise(C, o = {}) { this.G.forEach((g, i) => { g.c = C[i] || null; g.u.uC1.value.set(o.dark || '#0e0f12'); g.u.uC2.value.set(o.acc || '#ffc21a'); g.u.uBr.value = 0; if (g.c) g.m.geometry = g.c.gL; }); this.gap = o.gap ?? 99; this.lw = o.gap !== undefined ? 1 : 0; this.lit = 0; this.z = o.z ?? -1.0; this.size = o.size || 2.25; this.on = 1; this.br = 0; this.g = 0; this.v = 0; this.want = 1; this.sec = o.sec || .7; this.l = o.life || 9; this.a = 0; this.max = o.a ?? 1; }
  slam() { this.want = 1.25; this.v += 4; this.l = Math.min(this.l, .60); }
  shatter() { if (this.on) { this.br = 1; this.l = Math.min(this.l, .45); } }
  drop(sec = .3) { if (this.on) this.l = Math.min(this.l, sec); }
  update(dt, cam) {
    if (!this.on) return; this.l -= dt; const w = 2.6 / this.sec, d = this.g - this.want, c = this.v + w * d, e = Math.exp(-w * dt); this.g = this.want + (d + c * dt) * e; this.v = (this.v - w * c * dt) * e; this.a += (this.max - this.a) * (1 - Math.exp(-dt * 8)); const A = this.a * clamp(this.l / .28, 0, 1); this.lit += (this.lw - this.lit) * (1 - Math.exp(-dt * 9)); const S = 1 + (this.size - 1) * this.g, on = this.G.filter(g => g.c).sort((a, b) => a.c.wp[0].x - b.c.wp[0].x), mid = on.reduce((s, g) => s + g.c.wp[0].x, 0) / Math.max(1, on.length); // shoulder to shoulder, however close the blockers stand
    for (const g of this.G) { const f = g.c; if (!f) { g.m.visible = g.e.visible = false; continue; } const p = f.wp[0]; g.u.uB.value.set(f.B); g.u.uPv.value.set(p.x, 0, p.z); const i = on.indexOf(g), X = this.lw && this.gap < 90 ? this.gap + Math.sign(p.x - this.gap) * .60 * S : mid + (i - (on.length - 1) / 2) * .47 * S; g.sx = (g.sx === undefined || this.g < .02) ? X : g.sx + (X - g.sx) * (1 - Math.exp(-dt * 7)); g.u.uOf.value.set((g.sx - p.x) * Math.min(1, this.g), -.10 * S, this.z * (.4 + .6 * this.g)); g.u.uS.value = S; g.u.uA.value = A * .96; if (this.br) g.u.uBr.value = Math.min(1, g.u.uBr.value + dt * 2.6); g.m.visible = true;
      const h = f.wp[5], F = this.f_ = this.f_ || new THREE.Vector3(); F.set(0, .13, .055).applyQuaternion(f.wq[5]).add(h); g.e.position.set(p.x + g.u.uOf.value.x + (F.x - p.x) * S, g.u.uOf.value.y + F.y * S, p.z + g.u.uOf.value.z + (F.z - p.z) * S); g.e.quaternion.copy(cam.quaternion); g.e.scale.setScalar(.225 * S); g.e.visible = true; }
    this.lu.uL.value = this.lit * A; this.ray.visible = this.lit > .02; if (this.ray.visible) { this.ray.position.set(this.gap, 4.0, this.z * .5); this.ray.scale.setScalar(.75 + .25 * this.g); }
    if (this.l <= 0) { this.on = 0; this.ray.visible = false; for (const g of this.G) g.m.visible = g.e.visible = false; }
  }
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
