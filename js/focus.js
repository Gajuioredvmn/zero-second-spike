// Tunnel vision. In the last blink before a touch the hall falls away, from the edges of the picture inward, and only she and the ball are left in front of
// streaming ink; at the touch itself the page bursts and the world stands still; then everything is let go and the picture flies on with the ball.
// The camera never cuts for it: it is the same lens on the same moment.
import * as THREE from './vendor/three.module.min.js';
import { shared } from './figure.js';
import { BALL_R } from './config.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// ground (edge), ground (middle), two inks, light, dark
export const TONE = {
  recv: ['#0b3a78', '#1f86d6', '#56c2f5', '#f2fbff', '#08204a'], dive: ['#06264f', '#1565c0', '#38b6ff', '#eefaff', '#041634'], set: ['#f7b733', '#ffe9a6', '#fff6d6', '#ffffff', '#f08a24'], jump: ['#c9341a', '#ff8a3c', '#ffc35a', '#fff3dc', '#7a1a10'],
  hit: ['#7a1020', '#ff4a2b', '#ffb03a', '#fff1d8', '#2a0a18'], block: ['#0e1433', '#31418f', '#ff5436', '#f4f6ff', '#070a1c'], read: ['#083b4c', '#118ab2', '#7be0f0', '#ffffff', '#04222e'], serve: ['#7a1020', '#ff5a36', '#ffc35a', '#fff1d8', '#2a0a18'], whip: ['#0f6f86', '#2aa9bd', '#7fd6dc', '#f4fdff', '#123a5c'],
  iron: ['#201a10', '#6b5320', '#ffc53a', '#fff2cc', '#0a0805'], bolt: ['#1d1046', '#5a34c8', '#a98bf5', '#f3edff', '#0d0626'], tide:['#032e41','#0b7571','#54d5c3','#eafffb','#031322'],
  beat:['#521c21','#be3623','#ffa36a','#ffffdb','#280813'],
  pine:['#18351e','#226037','#7ec584','#fff9c6','#06180b'],
  flare:['#162054','#2352dc','#84afff','#fff0f8','#090826'], crown: ['#330a18', '#94203c', '#ee8296', '#ffeef1', '#160309'],
};

export class Focus {
  constructor(g) {
    this.g = g; this.a = 0; this.v = 0; this.who = []; this.T = 0; this.hold = null; this.pc = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1); this.page = new THREE.Scene(); this.n = new THREE.Vector3(); this.sq = 0; this.pos = null; this.wa = 0; this.wv = new THREE.Vector2(); this.q0 = new THREE.Quaternion(); this.p0 = new THREE.Vector3(); this.w1 = new THREE.Vector3();
    this.u = { uP: { value: TONE.hit.map(c => new THREE.Color(c)) }, uT: { value: 0 }, uAsp: { value: .45 }, uAng: { value: .5 }, uM: { value: 1 }, uA: { value: 0 }, uB: { value: 0 }, uFl: { value: 0 }, uSoft: { value: 0 }, uC: { value: new THREE.Vector2(.5, .6) }, uS: { value: 1 } };
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 vU; uniform vec3 uP[5]; uniform float uT,uAsp,uAng,uM,uA,uB,uFl,uSoft,uS; uniform vec2 uC;
      float h(float n){ return fract(sin(n*91.7)*43758.5); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec2 p0=(vU-uC)*vec2(uAsp,1.); float r=length(p0), an=atan(p0.y,p0.x)/6.28318+.5; vec3 col; float al;
        if(uM<.5){ // painted strokes that rush by
          vec2 p=(vU-.5)*vec2(uAsp,1.); float c=cos(uAng),s=sin(uAng); vec2 q=vec2(c*p.x+s*p.y,-s*p.x+c*p.y); col=mix(uP[1],uP[0],smoothstep(.0,.7,r)); float t=floor(uT*20.)/20.;
          for(int i=0;i<4;i++){ float fi=float(i), N=i==0?5.5:i==1?13.:i==2?31.:70.; float y=q.y*N+.10*sin(q.x*2.1+fi*3.)+fi*.37, id=floor(y)+fi*57.; float x=q.x*(i==0?.55:i==1?.90:i==2?1.3:1.7)-t*uS*(3.+6.*h(id*1.3))+h(id)*19., g=floor(x), fx=fract(x); float on=step(i==0?.42:i==1?.52:i==2?.60:.66,h2(vec2(id,g))), fy=abs(fract(y)-.5)*2., w=.96-.34*h(id+g*3.1)-.60*pow(abs(fx*2.-1.),4.), e=fwidth(y)*2.; float a=on*smoothstep(w+e,w-e,fy), k=h2(vec2(id*3.7,g+9.)); vec3 b=i==3?(k<.70?uP[3]:uP[4]):k<.36?uP[1]:k<.62?uP[2]:k<.84?uP[3]:uP[4]; col=mix(col,b,a*(i==0?.75:1.)); }
          al=uA*smoothstep(-.10,.55,uA*1.5-.55+r); }
        else { // ink lines that all point at the place where it happens
          float f=floor(uT*14.); col=mix(uP[1],uP[0],smoothstep(.02,.62,r));
          for(int i=0;i<3;i++){ float fi=float(i), n=i==0?44.:i==1?104.:230., id=floor(an*n), q=abs(fract(an*n)-.5), s=h(id+f*17.3+fi*31.), st=(.15+.34*h(id*3.1+f*5.7+fi*13.))*(1.+uSoft*.5), w=(r-st)*(i==0?.85:i==1?.75:.62); float a=step(i==0?.62:.44,s)*step(st,r)*smoothstep(w+.03,w-.03,q); col=mix(col,i==0?uP[4]:i==1?uP[2]:uP[3],a*mix(1.,.62,uSoft)); }
          float R=mix(.78,-.34,uA); al=smoothstep(R,R+.24,r)*smoothstep(.0,.06,uA); }
        if(uB>.01){ float R; if(uSoft>.5){ R=uB*.20; } else { float n=15., id=floor(an*n), q=abs(fract(an*n)-.5)*2., q2=abs(fract(an*n*2.+.3)-.5)*2.; R=uB*(.13+(.09+.15*h(id*1.7))*(1.-q)*(1.-q)+.03*(1.-q2)); } float e=fwidth(r)*1.4, o=.010; vec3 bc=mix(uP[3],mix(uP[2],vec3(1.),.25),smoothstep(R*.70+e,R*.70-e,R-r+R*.0)); float ring=smoothstep(R+e,R,r), out_=smoothstep(R+o+e,R+o,r); vec3 c2=mix(uP[4],mix(uP[2],vec3(1.),step(r,R*.78)),ring); col=mix(col,c2,out_); al=max(al,out_); }
        gl_FragColor=vec4(mix(col,vec3(1.),uFl),clamp(al,0.,1.)); }` })); this.m.position.set(.5, .5, 0); this.m.frustumCulled = false; this.page.add(this.m); this.tone_ = '';
  }
  dispose() { this.m.geometry.dispose(); this.m.material.dispose(); }
  tone(k) { if (this.tone_ === k) return; this.tone_ = k; (TONE[k] || TONE.hit).forEach((c, i) => this.u.uP.value[i].set(c)); }
  clear() { this.sw = null; this.a = this.v = 0; this.hold = null; this.sq = 0; this.wa = 0; this.off = 0; this.who = []; }

  // The touch: everything stops for `T` seconds of real time. n: from the hands into the ball, sq: how flat it gets, soft: a halo instead of a star
  hit(o) { this.hold = { t: 0, sq: .5, soft: 0, big: 1, bg: 0, ...o }; this.n.copy(o.n || this.n.set(0, 1, 0)).normalize(); if (o.tone) this.tone(o.tone); if (o.who) this.who = o.who; this.u.uT.value += 1; }

  // streaks cover the way to the next one: a: which way the lens is torn, m 0: sideways, 1: straight ahead
  sweep(T, a, m = 0, tone = 'whip') { this.sw = { t: 0, T, a, m, tone }; }
  // what is asked for right now (called once per frame): who, tone, how near the touch is (seconds), where it will happen
  update(dt, w) {
    const g = this.g, u = this.u, H = this.hold, B = g.ballV; u.uT.value += dt; let want = 0, k = 9; const W_ = !H && this.sw; if (W_) { W_.t += dt; if (W_.t >= W_.T) this.sw = null; w = { go: 1, a: W_.m ? .86 : .97, m: W_.m, ang: W_.a, tone: W_.tone, who: W_.who || [], s: 1.7, soft: 0, k: 60, pos: W_.pos }; }
    if (H) { H.t += dt; const t = H.t; want = H.bg; k = 30; const q = clamp(t / .075, 0, 1); u.uB.value = H.big * (1 + 1.9 * (q - 1) ** 3 + .9 * (q - 1) ** 2) * (1 + .07 * Math.sin(t * 58) * Math.exp(-t * 9)); u.uFl.value = Math.max(0, 1 - t / .045) * .95 * H.bg; this.sq = H.sq * (1 - Math.pow(1 - clamp(t / .045, 0, 1), 3)) * (1 + .16 * Math.sin(t * 62) * Math.exp(-t * 11)); u.uM.value = 1; u.uSoft.value = H.soft; if (t >= H.T) { this.hold = null; this.off = .10; u.uB.value = 0; u.uFl.value = 0; this.sq = 0; H.done?.(); } }
    else { u.uB.value = 0; u.uFl.value *= Math.exp(-dt * 20); this.sq = 0; if (this.off > 0 && !(w && w.go)) { this.off -= dt; want = 0; k = 17; if (w && w.who) this.who = w.who; } else if (w) { this.off = 0; want = w.a; k = w.k || (want > this.a ? 24 : 12); if (w.who) this.who = w.who; if (w.tone) this.tone(w.tone); u.uM.value = w.m ?? 1; u.uSoft.value = w.soft || 0; if (w.ang !== undefined) u.uAng.value = w.ang; u.uS.value = w.s ?? 1; } }
    this.a += (want - this.a) * (1 - Math.exp(-dt * k)); if (this.a < .006 && !want) this.a = 0; u.uA.value = this.a; const C = H?.pos || w?.pos; if (C) this.pos = C;
    if(H && H.sq>0) {
      const phase=clamp(H.t/H.T,0,1), ground=!!H.floor;
      const press=1-Math.pow(1-Math.min(1,phase/.30),2);
      const recover=1-Math.pow(Math.max(0,(phase-.30)/.70),1.36);
      const normal=ground ? this.n : (g.display?.normal || this.n);
      B.compress(normal,g.display?.cushion?.press ?? H.sq*press*recover,ground);
    }
  }
  get full() { return this.a > .985 && this.u.uM.value > .5; }
  // draws over the picture of the court; afterwards she stands in front of it again
  render(R, cam) {
    if (this.a < .012 && this.u.uB.value < .01) return; const g = this.g, S = g.scene, u = this.u; u.uAsp.value = cam.aspect; if (this.pos) { const v = this.w1.set(this.pos.x, this.pos.y, this.pos.z).project(cam); if (v.z < 1) u.uC.value.set(clamp(v.x * .5 + .5, -.2, 1.2), clamp(v.y * .5 + .5, -.1, 1.1)); }
    const own = this.own_ = this.own_ || new Set(); own.clear(); own.add(g.ballV.m); own.add(g.ballV.l); for (const p of this.who) { const c = g.ch.get(p); if (c) own.add(c.group); } for (const o of g.keep_()) own.add(o);
    const hid = [], bg = S.background, dm = shared.uDim.value, au = R.autoClear, sh = []; for (const o of S.children) if (o.visible && !own.has(o)) { o.visible = false; hid.push(o); } for (const p of this.who) { const c = g.ch.get(p); if (c && c.shadow.visible) { c.shadow.visible = false; sh.push(c.shadow); } } S.background = null; shared.uDim.value = 0; R.setRenderTarget(null); R.autoClear = false; R.render(this.page, this.pc); R.clearDepth(); R.render(S, cam); R.autoClear = au; S.background = bg; shared.uDim.value = dm; for (const o of hid) o.visible = true; for (const o of sh) o.visible = true;
  }
}
