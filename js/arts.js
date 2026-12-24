// The finishing moves as they are seen on the court. Each has a colour, a shape in the air and a way of arriving that belongs to one player alone.
import * as THREE from './vendor/three.module.min.js';
import { shared } from './figure.js';
import { Trail } from './fx.js';
import { BALL_R } from './config.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// n: what is written, c: her colour, c2: its light side, ink: the page of the big hit (ground, two tones, light, dark), page: what is drawn on it (see smash.js)
export const LOOK = {
  ace: { n: '破牆重砲', c: '#ff3018', c2: '#ffb21f', ink: ['#5a120a', '#d8301a', '#ff9a2a', '#fff1dc', '#220604'], page: 5 }, quick: { n: '零秒快攻', c: '#ffc400', c2: '#fff27a', ink: ['#141414', '#4a4a4a', '#ffd91a', '#ffffff', '#000000'], page: 4 },
  lefty: { n: '左手魔彈', c: '#9a3dff', c2: '#e3b8ff', ink: ['#280c50', '#6a2ad6', '#c98bff', '#f7eeff', '#120326'], page: 1 }, elegant: { n: '月弧斜殺', c: '#2f8dff', c2: '#cfe9ff', ink: ['#0a1740', '#2450a8', '#9fd0ff', '#f4fbff', '#040a22'], page: 2 },
  tower: { n: '銀色高牆', c: '#8ea6c8', c2: '#f2f7ff', ink: ['#223047', '#64799b', '#cfdcee', '#ffffff', '#0e1626'], page: 3 }, setter: { n: '二次強襲', c: '#10b8a8', c2: '#bff7ee', ink: ['#06413d', '#12a294', '#7ee8d8', '#f1fffc', '#02201e'], page: 6 }, libero: { n: '貼地飛燕', c: '#22b4ff', c2: '#d6f5ff', ink: ['#083a5c', '#1c8fd0', '#8adcff', '#f2fcff', '#041c30'], page: 7 },
  xia: { n: '海風飄球', c: '#1fb4e6', c2: '#d5f7ff', ink: ['#063a56', '#1686b8', '#86dcf6', '#f1fcff', '#021c2c'], page: 7 }, han: { n: '斷崖', c: '#2f9476', c2: '#d8fbec', ink: ['#0e2f28', '#2f7c66', '#9adcc4', '#f3fffa', '#061612'], page: 3 }, tang: { n: '甜蜜騙局', c: '#ff4f86', c2: '#ffd9e6', ink: ['#5a0f30', '#d83a72', '#ff9ec0', '#fff3f7', '#260412'], page: 6 },
  i_cannon: { n: '怒濤重擊', c: '#ff8a00', c2: '#ffe08a', page: 5 }, i_wall: { n: '鋼鐵天幕', c: '#ffc21a', c2: '#fff2b8', page: 3 }, b_wave: { n: '隨風斜擊', c: '#2fbf87', c2: '#c9ffe6', page: 1 }, b_spark: { n: '落雷快攻', c: '#c2f000', c2: '#f7ffb0', page: 4 }, b_violet: { n: '紫電一閃', c: '#a24bff', c2: '#ecd4ff', page: 4 },
  c_queen: { n: '女王的裁決', c: '#ff1744', c2: '#ffd36b', page: 6 }, c_giant: { n: '雲端高牆', c: '#19b5a5', c2: '#d8fff8', page: 3 }, c_shadow: { n: '無影托球', c: '#5a8dff', c2: '#dbe8ff', page: 6 },
};
const FACE = 'varying vec2 vU; void main(){ vU=(uv-.5)*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const mat = (u, frag, o = {}) => new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: o.vert || FACE, fragmentShader: 'precision highp float; varying vec2 vU; ' + frag });
const HASH = 'float h(float n){ return fract(sin(n*91.7)*43758.5453); } ';

export class Arts {
  constructor(g) {
    this.g = g; this.on = false; this.list = []; const S = g.scene, col = () => ({ value: new THREE.Color() }), one = { value: 0 };
    // a crescent that is cut into the air
    this.moon = this.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat({ uC: col(), uD: col(), uP: { value: 0 }, uA: { value: 0 } }, 'uniform vec3 uC,uD; uniform float uP,uA; void main(){ vec2 p=vU; float a=length(p)-.94, b=length(p-vec2(.34,.10))-.80, an=atan(p.y,p.x)/6.28318+.5, sw=smoothstep(uP,uP-.10,abs(an-.03)*1.02); float body=smoothstep(.012,-.012,a)*smoothstep(-.012,.012,b)*sw; float gl=exp(-abs(max(a,-b))*11.)*sw; vec3 c=mix(uC,mix(uD,vec3(1.),.6),smoothstep(.02,.13,b)*smoothstep(.0,-.10,a)); float al=max(body,gl*.62)*uA; if(al<.012) discard; gl_FragColor=vec4(mix(uC,c,body),al); }')), 6.2);
    // a bolt between two points
    this.bolt = this.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 1), mat({ uC: col(), uD: col(), uS: { value: V() }, uE: { value: V() }, uW: { value: .3 }, uA: { value: 0 }, uZ: { value: 1 }, uT: shared.uTime }, HASH + 'uniform vec3 uC,uD; uniform float uA,uT,uZ; void main(){ float x=vU.x*.5+.5, f=floor(uT*22.), z=0.; for(int i=0;i<3;i++){ float n=i==0?5.:i==1?11.:23., k=x*n+f*3.7, a=floor(k), u=fract(k); z+=(mix(h(a+f),h(a+1.+f),u)-.5)*(i==0?.95:i==1?.55:.28); } z*=uZ*smoothstep(0.,.10,x)*smoothstep(1.,.92,x); float d=abs(vU.y-z), core=smoothstep(.10,.05,d), mid=smoothstep(.22,.12,d), gl=exp(-d*5.)*.55; float al=max(max(core,mid),gl)*uA; if(al<.012) discard; gl_FragColor=vec4(mix(mix(uC,uD,mid),vec3(1.),core),al); }',
      { vert: 'uniform vec3 uS,uE; uniform float uW; varying vec2 vU; void main(){ vU=(uv-.5)*2.; vec4 a=viewMatrix*vec4(uS,1.), b=viewMatrix*vec4(uE,1.); vec2 d=b.xy/-b.z-a.xy/-a.z; float l=length(d); d=l>1e-5?d/l:vec2(1.,0.); vec4 p=mix(a,b,uv.x); p.xy+=vec2(-d.y,d.x)*vU.y*uW; gl_Position=projectionMatrix*p; }' })), 6.3);
    // shafts of light, always turned to the lens
    this.shaft = Array.from({ length: 6 }, (_, i) => this.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat({ uC: col(), uD: col(), uP: { value: 0 }, uA: { value: 0 } }, 'uniform vec3 uC,uD; uniform float uP,uA; void main(){ float x=abs(vU.x), y=vU.y*.5+.5; float b=smoothstep(1.,.80,x), top=smoothstep(uP,uP-.10,y); vec3 c=mix(uC,uD,smoothstep(.75,-.55,vU.x)); c=mix(c,vec3(1.),smoothstep(.10,.0,abs(vU.x+.45))*.8); float al=b*top*uA*(1.-.55*y); if(al<.012) discard; gl_FragColor=vec4(c,al); }')), 1.7 + i * .01));
    // a swallow made of light, seen from above
    { const s = new THREE.Shape(), P = [[0, .62], [.06, .44], [.22, .34], [.60, .20], [1.0, -.10], [.62, .02], [.26, .08], [.10, .02], [.09, -.22], [.24, -.62], [.05, -.36], [0, -.30]]; s.moveTo(...P[0]); for (const q of P.slice(1)) s.lineTo(...q); for (const q of [...P].reverse().slice(1)) s.lineTo(-q[0], q[1]); const geo = new THREE.ShapeGeometry(s); geo.rotateX(Math.PI / 2); const vert = 'uniform float uF,uG; varying vec2 vU; void main(){ vec3 p=position*uG; p.y+=abs(position.x)*uF; vU=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }'; this.bird = new THREE.Group(); const mk = (c, g, y, o) => { const m = new THREE.Mesh(geo, mat({ uC: { value: new THREE.Color(c) }, uD: { value: new THREE.Color('#ffffff') }, uA: { value: 0 }, uF: { value: 0 }, uG: { value: g } }, 'uniform vec3 uC,uD; uniform float uA; void main(){ gl_FragColor=vec4(mix(uC,uD,smoothstep(.75,.05,length(vU*vec2(.9,1.)))),uA); }', { vert })); m.position.y = y; m.renderOrder = o; m.frustumCulled = false; this.bird.add(m); return m; }; this.bA = mk('#0a4f86', 1.12, -.006, 6.0); this.bB = mk('#3cc4ff', 1, .004, 6.1); this.bird.visible = false; S.add(this.bird); }
    // the ball that is not there: what the set looked like it would be
    this.fake = this.add(new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 18, 12), mat({ uC: col(), uA: { value: 0 } }, 'uniform vec3 uC; uniform float uA; void main(){ gl_FragColor=vec4(mix(uC,vec3(1.),.55),uA); }')), 6.0);
    this.tw = [0, 1].map(() => { const t = new Trail(S, 30); t.want = 0; t.k = 0; return t; }); this.t = 0;
  }
  add(m, o) { m.visible = false; m.renderOrder = o; m.frustumCulled = false; this.g.scene.add(m); return m; }
  dispose() { for (const m of [this.moon, this.bolt, this.fake, ...this.shaft, this.bA, this.bB, ...this.tw.map(t => t.m)]) { m.geometry.dispose(); m.material.dispose(); } }
  clear() { this.list.length = 0; for (const m of [this.moon, this.bolt, this.fake, ...this.shaft, this.bird]) m.visible = false; for (const t of this.tw) { t.want = 0; t.k = 0; t.pts.length = 0; } this.fly = null; }
  // f(u, t): called every frame while it lasts, u from 0 to 1; end: tidied up afterwards
  run(sec, f, end) { this.list.push({ t: 0, T: sec, f, end }); }
  paint(m, L) { m.material.uniforms.uC.value.set(L.c); m.material.uniforms.uD?.value.set(L.c2); }

  // ---------- the ball leaves her hand ----------
  hit(e) {
    const g = this.g, m = g.m, fx = g.fx, L = LOOK[e.p.key]; if (!L) return; const P = m.ball.path, tl = P.tDown(BALL_R), at = V(e.pos.x, e.pos.y, e.pos.z), v0 = V(P.v0.x, P.v0.y, P.v0.z).normalize(), end = P.at(tl), us = e.p.team === 0; this.clear(); this.fly = { e, L, P, tl, n: 0, k: e.art }; fx.crackCol?.(L.c);
    if (e.art === 'break') { this.hoops = [.02, .05, .08, .115, .15, .20, .25]; fx.bits.sparks(at.x, at.y, at.z, 26, 1.0, L.c2); }
    else if (e.art === 'flash' || e.art === 'line') { this.boltAt(at, V(end.x, .06, end.z), L, e.art === 'line' ? .22 : .34, .42, e.art === 'line' ? .35 : 1); fx.flash = Math.max(fx.flash, .5); }
    else if (e.art === 'curve') { this.hoops = [.05, .11, .17, .23, .29]; for (const [i, t] of this.tw.entries()) { t.pts.length = 0; t.un.uC.value.set(i ? L.c2 : L.c); t.un.uDark.value = 0; t.w = .075; t.life = .34; t.want = 1; } }
    else if (e.art === 'drift') { this.hoops = [.06, .16, .27, .40]; for (const [i, t] of this.tw.entries()) { t.pts.length = 0; t.un.uC.value.set(i ? L.c2 : L.c); t.un.uDark.value = 0; t.w = .10; t.life = .55; t.want = 1; } this.stars(at, L, 8); }
    else if (e.art === 'moon') { this.crescent(at, L, .92, .75, end.x > at.x ? 1 : -1); this.stars(at, L, 16); fx.nightWant = .62; this.run(.40, () => {}, () => { fx.nightWant = 0; }); }
    else if (e.art === 'high') { this.columns(e.p.x, e.p.z, L, 3, 5.4, .75, .55); }
    else if (e.art === 'trick') { this.crescent(at, L, .62, .42, end.x > at.x ? 1 : -1); this.ghost(e, L); }
    else if (e.art === 'verdict') { this.hoops = [.03, .09, .15, .21]; this.columns(end.x, end.z, L, 4, 4.2, .8, .7); }
  }
  // The lens for the flight: behind her, so that the ball leaves her hand and grows small, and whatever hangs along its way is seen one inside the other like a tunnel.
  view(e) {
    const P0 = this.g.m.ball.path, tl = P0.tDown(BALL_R), B = P0.at(tl), A = { ...e.pos }, d = V(B.x - A.x, 0, B.z - A.z).normalize(), sd = A.x > 0 ? -1 : 1, W = { break: [3.6, 1.95, .55, .50, 50, .30], flash: [3.9, 2.35, .70, .55, 48, .26], curve: [4.2, 4.60, .20, .62, 50, .16], drift: [4.0, 3.10, .45, .58, 50, .22], moon: [3.7, 2.15, .75, .42, 52, .30], high: [3.7, 1.15, .75, .40, 54, .34], trick: [3.8, 2.75, .85, .55, 50, .24] }[e.art] || [3.8, 2.4, .6, .5, 50, .26];
    return (P, L, D, t) => { const tall = D.portrait() ? 1 : 0, back = W[0] + tall * .5 - Math.min(t, 1) * .35; P.set(clamp(A.x - d.x * back + sd * W[2], -7.4, 7.4), W[1] + tall * .35, A.z - d.z * back); L.set(A.x + (B.x - A.x) * W[3], A.y + (.2 - A.y) * W[3] * .9, A.z + (B.z - A.z) * W[3]); D.wy = W[5] * (tall ? 1 : .6); D.wf = W[4]; D.k = 5; D.wr = sd * .05; };
  }
  boltAt(a, b, L, w, sec, z = 1) { const m = this.bolt, u = m.material.uniforms; this.paint(m, L); u.uS.value.copy(a); u.uE.value.copy(b); u.uZ.value = z; m.visible = true; this.run(sec, k => { u.uA.value = 1 - ss(.35, 1, k); u.uW.value = w * (1 - .5 * k); }, () => { m.visible = false; }); }
  // hangs behind her hand and always shows its full face
  crescent(at, L, size, sec, side) { const m = this.moon, u = m.material.uniforms; this.paint(m, L); m.visible = true; const X = V(); this.run(sec, k => { if (this.cam) { m.quaternion.copy(this.cam.quaternion); X.set(side > 0 ? .30 : -.30, -.12, .1).multiplyScalar(size).applyQuaternion(m.quaternion); m.position.copy(at).add(X); } m.rotateZ(side > 0 ? -.55 - .25 * k : Math.PI + .55 + .25 * k); u.uP.value = .62 * (1 - Math.pow(1 - clamp(k / .25, 0, 1), 3)); u.uA.value = 1 - ss(.55, 1, k); m.scale.setScalar(size * (.84 + .26 * k)); }, () => { m.visible = false; }); }
  stars(at, L, n) { const b = this.g.fx.bits; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random() * 1.3; b.add(1, at.x + Math.cos(a) * r, at.y - .2 + Math.random() * .9, at.z + Math.sin(a) * r * .5, (Math.random() - .5) * .5, -.25 - Math.random() * .5, 0, .10 + Math.random() * .09, .7 + Math.random() * .5, i % 3 ? L.c2 : '#ffffff', { d: .4, sx: 1, sy: 1, r: .785 }); } }
  columns(x, z, L, n, h, sec, w) { const cam = this.cam || { position: V(0, 3, 12) }; for (let i = 0; i < n; i++) { const m = this.shaft[i], u = m.material.uniforms, a = i / n * 6.28 + .6, r = n > 3 ? .75 : .38; this.paint(m, L); m.position.set(x + Math.cos(a) * r, h / 2, z + Math.sin(a) * r * .7); m.scale.set(w * (.6 + .5 * ((i * .37) % 1)), h * (.75 + .25 * ((i * .61) % 1)), 1); m.visible = true; this.run(sec, k => { m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z); u.uP.value = 1.12 * (1 - Math.pow(1 - clamp((k - i * .04) / .30, 0, 1), 3)); u.uA.value = .92 * (1 - ss(.50, 1, k)); }, () => { m.visible = false; }); } }
  // everybody sees a set that never happened
  ghost(e, L) { const g = this.g, m = this.fake, o = g.m.setPlan?.opt, q = o && (o.L?.ok ? o.L : o.R) || null, b = q ? q.pc : { x: e.pos.x - 3, y: e.pos.y + .6, z: e.pos.z }, a = e.pos; m.material.uniforms.uC.value.set(L.c); m.visible = true; this.run(.62, k => { m.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + 1.5 * k * (1 - k) * 2, a.z + (b.z - a.z) * k); m.material.uniforms.uA.value = .62 * (1 - ss(.45, 1, k)); }, () => { m.visible = false; }); for (const p of g.m.teams[1 - e.p.team].all) if (p.on && (p.air || p.isFront)) g.fx.mark(g.ch.get(p), 'what', 1.1, { late: .10 + Math.random() * .15, s: .24 }); }

  // ---------- the wall that nobody passes ----------
  giant(p, x) { const g = this.g, L = LOOK[p.key]; this.clear(); g.wall.rise([g.ch.get(p)], { dark: '#5c7191', acc: '#ffffff', sec: .22, life: 1.3, a: .92, z: .42, size: 2.7 }); this.columns(x, .55 * p.s, L, 6, 6.2, .95, .60); }
  // ---------- the swallow: ahead of her along the floor, then up with the ball ----------
  swallow(p, P) {
    const g = this.g, fx = g.fx, L = LOOK[p.key] || LOOK.libero, a = V(p.x, .10, p.z), b = V(P.x, .12, P.z), d = V().subVectors(b, a), far = Math.max(.9, d.length()); d.y = 0; d.normalize(); a.copy(b).addScaledVector(d, -far - .6); this.clear(); const B = this.bird, u = [this.bA, this.bB].map(m => m.material.uniforms), yaw = Math.atan2(d.x, d.z); this.bA.material.uniforms.uC.value.set('#0a4f86'); this.bB.material.uniforms.uC.value.set(L.c); B.visible = true; let last = 0;
    this.run(1.15, (k, t) => { const w = clamp(t / .17, 0, 1), up = clamp((t - .17) / .75, 0, 1), y = .10 + 3.4 * up * up; B.position.set(a.x + (b.x - a.x) * w + d.x * up * .7 + Math.sin(up * 5) * .35 * up, y, a.z + (b.z - a.z) * w - Math.sign(p.s) * up * 1.4); B.rotation.set(-1.0 * ss(0, .5, up), yaw + up * 1.2, Math.sin(up * 5) * .5, 'YXZ'); B.scale.setScalar(.62 + .25 * up); for (const q of u) { q.uF.value = .30 + .42 * Math.sin(t * 26); q.uA.value = (1 - ss(.70, 1, up)) * ss(0, .04, t); } if (t - last > .035 && w < 1) { last = t; fx.ring(B.position.x, .022, B.position.z, .75, .42, L.c2); } }, () => { B.visible = false; });
    for (let i = 0; i < 12; i++) fx.bits.add(1, a.x + (b.x - a.x) * Math.random(), .06 + Math.random() * .25, a.z + (b.z - a.z) * Math.random(), d.x * (3 + Math.random() * 5), .3 + Math.random(), d.z * (3 + Math.random() * 5), .5 + Math.random() * .5, .22 + Math.random() * .16, i % 2 ? L.c2 : L.c, { d: 5, sx: 1, sy: .09, r: Math.PI / 2 - yaw }); fx.ring(b.x, .02, b.z, 1.9, .5, L.c, { jag: 1 });
  }

  // ---------- every frame ----------
  update(dt, sdt, cam) {
    this.cam = cam;
    this.t += dt; for (let i = this.list.length - 1; i >= 0; i--) { const q = this.list[i]; q.t += sdt > 0 ? Math.max(sdt, dt * .5) : dt * .5; const k = Math.min(1, q.t / q.T); q.f(k, q.t); if (k >= 1) { q.end?.(); this.list.splice(i, 1); } }
    const F = this.fly, m = this.g.m, fx = this.g.fx, b = m.ball; if (F && (b.path !== F.P || m.t > F.tl + .02)) { this.fly = null; for (const t of this.tw) t.want = 0; } else if (F) { const u = m.t - F.P.t0, v = F.P.vel(m.t), d = V(v.x, v.y, v.z).normalize(); while (this.hoops && F.n < this.hoops.length && u >= this.hoops[F.n]) { const q = F.P.at(F.P.t0 + this.hoops[F.n]), br = F.k === 'break'; fx.ring(q.x, q.y, q.z, br ? 1.0 + F.n * .10 : .62, br ? .30 : .55, F.n & 1 ? F.L.c2 : F.L.c, { n: d, jag: br ? 1 : 0 }); if (br) fx.bits.sparks(q.x, q.y, q.z, 5, .45, F.L.c2); F.n++; }
      if (F.k === 'drift' && sdt > 0) { const n = V().crossVectors(d, V(0, 1, 0)).normalize(); for (const [i, t] of this.tw.entries()) { const a = u * 13 + i * 2.6; t.push(b.x + n.x * Math.sin(a) * .34, b.y + Math.cos(a * .8) * .24, b.z + n.z * Math.sin(a) * .34, m.t); } } // two ribbons of wind play round it
      if (F.k === 'curve' && sdt > 0) { const n = V().crossVectors(d, V(0, 1, 0)).normalize(), o = V().crossVectors(n, d), r = .20 * ss(0, .06, u) * (1 - .5 * ss(.2, .36, u)); for (const [i, t] of this.tw.entries()) { const a = u * 46 + i * Math.PI; t.push(b.x + (n.x * Math.cos(a) + o.x * Math.sin(a)) * r, b.y + (n.y * Math.cos(a) + o.y * Math.sin(a)) * r, b.z + (n.z * Math.cos(a) + o.z * Math.sin(a)) * r, m.t); } } }
    for (const t of this.tw) if (t.k > .01 || t.want > 0) t.update(cam, m.t, dt); else t.m.visible = false;
  }
  // it comes down: her sign stays on the floor for a moment
  land(q, e) { const L = LOOK[e.p?.key]; if (!L || !e.art) return; const fx = this.g.fx; if (e.art === 'high' || e.art === 'verdict') this.columns(q.x, q.z, L, 5, 2.6, .70, .34); else if (e.art === 'moon') this.stars(V(q.x, .7, q.z), L, 14); else if (e.art === 'curve' || e.art === 'drift') for (const r of [1.0, 1.7, 2.4]) fx.ring(q.x, .02 + r * .002, q.z, r, .55, r > 1.2 ? L.c2 : L.c); fx.ring(q.x, .024, q.z, 3.4, .6, L.c, { jag: 1 }); fx.bits.sparks(q.x, .1, q.z, 18, .9, L.c2); }
}
