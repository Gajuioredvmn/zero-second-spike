// The materials of the town: one painted ground without a single texture, one clean cel material for everything that stands on it, water, sky, and the signs.
// Whatever stands between the lens and the one we follow is thinned out in a fine screen, so nobody ever disappears behind a house.
import * as THREE from './vendor/three.module.min.js';
import { shared } from './figure.js';
import { Builder, col, GL } from './props.js';

export const TW = { uHero: { value: new THREE.Vector3(0, 1, 0) }, uCut: { value: 0 }, uCutR: { value: new THREE.Vector2(2.2, 3.6) }, uSky0: { value: col('#5fb4ee') }, uSky1: { value: col('#e4f5fb') }, uFog: { value: new THREE.Vector2(46, 150) }, uOrg: { value: new THREE.Vector2() } };
const uni = o => ({ ...shared, ...TW, ...o });
// how much of a point is left when it hides her: distance from the line between the lens and her
const CUT = `uniform vec3 uHero; uniform float uCut; uniform vec2 uCutR;
float bay(vec2 p){ vec2 q=mod(floor(p),4.); float i=q.x+q.y*4.; vec4 a=vec4(0.,8.,2.,10.), b=vec4(12.,4.,14.,6.), c=vec4(3.,11.,1.,9.), d=vec4(15.,7.,13.,5.); vec4 r=q.y<.5?a:q.y<1.5?b:q.y<2.5?c:d; return ((q.x<.5?r.x:q.x<1.5?r.y:q.x<2.5?r.z:r.w)+.5)/16.; }
void thin(vec3 w){ if(uCut<.01) return; vec3 d=uHero-cameraPosition; float L=length(d); d/=L; float t=dot(w-cameraPosition,d); if(t>L-1.1) return; float r=length(w-cameraPosition-d*t); float k=(1.-smoothstep(uCutR.x,uCutR.y,r))*smoothstep(L-1.1,L-2.2,t)*uCut; if(k*.94>bay(gl_FragCoord.xy)) discard; }`;
const FOG = `uniform vec3 uSky0,uSky1; uniform vec2 uFog; vec3 haze(vec3 c,vec3 w){ float d=length(cameraPosition-w); return mix(c,mix(uSky1,uSky0,.18),smoothstep(uFog.x,uFog.y,d)*.82); }`;
const END = `c=focus(c,uDim); c=mix(c,vec3(1.),uInk);`;

export function townMat(o = {}) {
  return new THREE.ShaderMaterial({ uniforms: uni({ uMap: { value: o.map || null }, uSway: { value: o.sway || 0 } }), side: o.side ?? THREE.FrontSide, defines: { ...(o.map ? { MAP: 1 } : {}), ...(o.leaf ? { LEAF: 1 } : {}) }, vertexColors: true,
    vertexShader: `varying vec3 vN,vW,vC; varying vec2 vU; uniform float uSway,uTime; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); if(uSway>0.) w.xz+=uSway*smoothstep(1.2,5.,w.y)*vec2(sin(uTime*1.3+w.x*.7+w.z*.4),cos(uTime*1.1+w.z*.6))*.05; vW=w.xyz; vC=color; vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `precision highp float; varying vec3 vN,vW,vC; varying vec2 vU; uniform sampler2D uMap; uniform vec3 uLight; uniform float uInk,uDim; ${GL} ${CUT} ${FOG}
      void main(){ thin(vW); vec3 a=vC;
      #ifdef MAP
      vec4 t=texture2D(uMap,vU); if(t.a<.5) discard; a=t.rgb;
      #endif
      vec3 n=normalize(vN); float nl=dot(n,uLight);
      #ifdef LEAF
      // three painted tones, the edge between them broken up like dabs of a brush
      float br=sin(vW.x*9.+vW.y*7.)*sin(vW.z*8.-vW.y*6.)*.16+sin(vW.x*21.+vW.z*17.)*.05; float k=nl+br; float f=max(fwidth(k),.02);
      vec3 c=mix(a*vec3(.50,.66,.66),a,smoothstep(-.02-f,.02+f,k)); c=mix(c,a*1.13+vec3(.05,.055,.0),smoothstep(.62-f,.62+f,k));
      #else
      float s=smoothstep(-.02,.10,nl); vec3 c=a*mix(vec3(.66,.70,.86),vec3(1.03,1.015,.985),s); c+=max(n.y,0.)*.025; c*=mix(vec3(.80,.82,.90),vec3(1.),smoothstep(0.,.55,vW.y+max(n.y,0.)*.6));
      #endif
      c=haze(c,vW); ${END} gl_FragColor=vec4(c,1.); }` });
}

// ---------- the ground: every patch is a polygon with a kind and a colour; later ones lie on earlier ones ----------
export const KIND = { plain: 0, asphalt: 1, tile: 2, grass: 3, sand: 4, dirt: 5, deck: 6, court: 7, zebra: 8, brick: 9, line: 10 };
export class Ground {
  constructor() { this.p = []; this.c = []; this.k = []; this.i = []; }
  poly(kind, color, pts, holes, uv) { const S = new THREE.Shape(pts.map(q => new THREE.Vector2(q[0], q[1]))); for (const h of holes || []) S.holes.push(new THREE.Path(h.map(q => new THREE.Vector2(q[0], q[1])))); const g = new THREE.ShapeGeometry(S), P = g.attributes.position, b = this.p.length / 3, k = col(color); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getY(i), q = uv ? uv(x, z) : [x, z]; this.p.push(x, 0, z); this.c.push(k.r, k.g, k.b); this.k.push(KIND[kind], q[0], q[1]); } const I = g.index; for (let i = 0; i < I.count; i += 3) this.i.push(b + I.getX(i), b + I.getX(i + 2), b + I.getX(i + 1)); g.dispose(); return this; }
  rect(kind, color, x0, z0, x1, z1, uv) { const b = this.p.length / 3, k = col(color); for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) { const q = uv ? uv(x, z) : [x, z]; this.p.push(x, 0, z); this.c.push(k.r, k.g, k.b); this.k.push(KIND[kind], q[0], q[1]); } this.i.push(b, b + 2, b + 1, b, b + 3, b + 2); return this; }
  round(kind, color, x0, z0, x1, z1, r, holes) { return this.poly(kind, color, rr(x0, z0, x1, z1, r), holes); }
  disc(kind, color, x, z, r, sx = 1, n = 40) { return this.poly(kind, color, ring(x, z, r, sx, n)); }
  mesh() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(this.k, 3)); g.setIndex(this.i);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni({}), depthWrite: false, vertexColors: true,
      vertexShader: 'attribute vec3 k; varying vec3 vW,vC,vK; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vC=color; vK=k; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `precision highp float; varying vec3 vW,vC,vK; uniform float uInk,uDim; uniform vec2 uOrg; ${GL} ${FOG}
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec2 p=vW.xz-uOrg, q=vK.yz; float k=floor(vK.x+.5), f=max(fwidth(p.x),fwidth(p.y)), nr=1.-smoothstep(.02,.10,f); vec3 c=vC;
          float big=ns(p*.16)*.6+ns(p*.43)*.4;
          if(k<.5){ c*=.985+.03*big; }
          else if(k<1.5){ c*=.955+.075*big; float g=h(floor(p*26.)); c+=(g-.5)*.05*nr; }
          else if(k<2.5){ vec2 t=p/.60; vec2 id=floor(t), d=abs(fract(t)-.5); float e=min(.5-d.x,.5-d.y)*.60; c*=.97+.055*h(id); c=mix(c,vC*.80,(1.-smoothstep(.006,.014+f*.7,e))*mix(.35,1.,nr)*.8); c*=.98+.04*big; }
          else if(k<3.5){ float a=ns(p*1.1)*.55+ns(p*3.1)*.45; float f2=max(fwidth(a),.02); c=mix(c*vec3(.86,.92,.90),c,smoothstep(.42-f2,.42+f2,a)); c=mix(c,c*vec3(1.10,1.07,.92),smoothstep(.62-f2,.62+f2,a)); vec2 u=p*vec2(6.,3.4); vec2 id=floor(u); vec2 w=fract(u)-vec2(.2+.6*h(id),.1); float bl=(1.-smoothstep(.0,.07+f*3.,abs(w.x-w.y*.25*(h(id+3.)-.5))))*step(0.,w.y)*(1.-smoothstep(.35,.55,w.y))*step(.62,h(id+9.)); c=mix(c,c*vec3(.78,.88,.80),bl*nr*.8); }
          else if(k<4.5){ float r=sin(p.y*7.+ns(p*.9)*5.+p.x*1.1); c*=.965+.06*big; c=mix(c,c*vec3(.95,.925,.89),smoothstep(.35,.95,r)*smoothstep(.42,.66,ns(p*.35+4.))*.7*nr); c+=(h(floor(p*40.))-.5)*.04*nr; }
          else if(k<5.5){ c*=.94+.10*big; c+=(h(floor(p*20.))-.5)*.05*nr; c=mix(c,c*.90,smoothstep(.60,.72,ns(p*1.7))*.5); }
          else if(k<6.5){ float t=q.x/.18; float e=abs(fract(t)-.5); c*=.95+.09*h(vec2(floor(t),floor(q.y/2.4+h(vec2(floor(t),2.))))); c=mix(c,vC*.66,smoothstep(.5-(.05+f*3.),.5,e)*mix(.4,1.,nr)); }
          else if(k<7.5){ float ax=abs(q.x), az=abs(q.y), g=max(fwidth(q.x),fwidth(q.y)); float in_=clamp((4.5-ax)/g+.5,0.,1.)*clamp((9.-az)/g+.5,0.,1.); vec3 b=vC*vec3(.80,.86,.92); float front=clamp((3.-az)/g+.5,0.,1.); vec3 crt=mix(vC,mix(vC,vec3(1.),.20),front); c=mix(b,crt,in_); c*=.97+.05*big; c+=(h(floor(p*30.))-.5)*.035*nr; c=mix(c,c*vec3(.93,.94,.97),smoothstep(.60,.74,ns(q*.9+3.))*.5);
            float L=0.; if(ax<4.52) L=max(max(cov(az-8.975,.026),cov(q.y,.026)),cov(az-2.975,.026)); if(az<9.0) L=max(L,cov(ax-4.475,.026)); c=mix(c,vec3(1.,.995,.98),L*(.90-.14*ns(p*2.3))); }
          else if(k<8.5){ float s=fract(q.x); float g=fwidth(q.x); c=mix(vec3(.545,.585,.645),vC,clamp((.27-abs(s-.5))/g+.5,0.,1.)*(.93-.10*ns(p*3.))); }
          else if(k<9.5){ vec2 t=p/vec2(.42,.21); t.x+=.5*mod(floor(t.y),2.); vec2 id=floor(t), d=abs(fract(t)-.5)*vec2(.42,.21); float e=min(.21-d.x,.105-d.y); c*=.93+.11*h(id); c=mix(c,vC*.80,(1.-smoothstep(.005,.012+f*.8,e))*mix(.3,.9,nr)); c*=.98+.04*big; }
          else c*=.97+.05*ns(p*3.);
          c=haze(c,vW); ${END} gl_FragColor=vec4(c,1.); }` })); m.renderOrder = -20; m.matrixAutoUpdate = true; m.frustumCulled = false; return m;
  }
}
export const ring = (x, z, r, sx = 1, n = 40) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * r * sx, z + Math.sin(a) * r]; });
export const rr = (x0, z0, x1, z1, r) => { const P = []; for (const [cx, cz, a0] of [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 90], [x0 + r, z0 + r, 180], [x1 - r, z0 + r, 270]]) for (let i = 0; i <= 6; i++) { const a = (a0 + i * 15) * Math.PI / 180; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return P; };

// ---------- solid things: a builder that can be turned and moved, and remembers the shadow of what it builds ----------
const SUN = [.22, .26]; // the way the light falls, the same as for the players
export class Solid extends Builder {
  constructor() { super(); this.M = new THREE.Matrix4(); this.sh = []; this.stack = []; }
  at(x, z, ry = 0, y = 0) { this.stack.push(this.M); this.M = this.M.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); return this; }
  end() { this.M = this.stack.pop(); return this; }
  add(g, m, c) { return super.add(g, this.M.clone().multiply(m), c); }
  // four corners, any colour at each of them: glass, light on a wall
  quad(P, C, n) { const b = this.p.length / 3, v = new THREE.Vector3(), N = new THREE.Vector3(...n).transformDirection(this.M); P.forEach((q, i) => { v.set(...q).applyMatrix4(this.M); this.p.push(v.x, v.y, v.z); this.n.push(N.x, N.y, N.z); const k = col(Array.isArray(C) ? C[i] : C); this.c.push(k.r, k.g, k.b); this.u.push(0, 0); }); this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); return this; }
  prism(pts, z0, z1, c, side) { // a shape in x and y pulled along z
    const S = new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(S, { depth: z1 - z0, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, z0); this.add(g, new THREE.Matrix4(), c); g.dispose(); return this; }
  shade(x, z, w, d, h) { const P = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => { const v = new THREE.Vector3(x + a, 0, z + b).applyMatrix4(this.M); return [v.x, v.z]; }); this.sh.push([P, h]); return this; }
  // a box that throws its shadow on the ground
  block(x, y, z, w, h, d, c) { this.box(x, y + h / 2, z, w, h, d, c); return this.shade(x, z, w, d, y + h); }
  done(o) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, o || townMat()); m.matrixAutoUpdate = true; return m; }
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
  constructor(size = 2048) { this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = size; this.g = this.cv.getContext('2d'); this.x = this.y = this.h = 0; this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.S = size; }
  // a painted board of w x h metres, middle at (x,y,z), turned by ry; draw(g, W, H) paints it
  put(M, x, y, z, w, h, draw, o = {}) {
    const q = o.px || 110, W = Math.min(this.S, Math.round(w * q)), H = Math.round(h * q); if (this.x + W + 4 > this.S) { this.x = 0; this.y += this.h + 4; this.h = 0; } if (this.y + H > this.S) { console.warn('signs: sheet is full'); return; } const g = this.g; g.save(); g.beginPath(); g.rect(this.x, this.y, W, H); g.clip(); g.translate(this.x, this.y); draw(g, W, H); g.restore(); const u0 = this.x / this.S, u1 = (this.x + W) / this.S, v1 = 1 - this.y / this.S, v0 = 1 - (this.y + H) / this.S; this.x += W + 4; this.h = Math.max(this.h, H);
    const m = M.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')).setPosition(x, y, z)), N = new THREE.Vector3(0, 0, 1).transformDirection(m), v = new THREE.Vector3(), b = this.p.length / 3; for (const [a, c, s, t] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { v.set(a * w / 2, c * h / 2, 0).applyMatrix4(m); this.p.push(v.x, v.y, v.z); this.n.push(N.x, N.y, N.z); this.c.push(1, 1, 1); this.u.push(s, t); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  // the usual one: a colour, words, a line around it
  board(M, x, y, z, w, h, t, o = {}) { this.put(M, x, y, z, w, h, (g, W, H) => { g.fillStyle = o.bg || '#fff'; g.fillRect(0, 0, W, H); if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = Math.max(4, H * .06); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, W - g.lineWidth, H - g.lineWidth); } g.fillStyle = o.c || '#1b2a5c'; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = o.up ? [...t] : [t], n = L.length; if (o.up) { let s = Math.min(W * .74, H * .92 / n); g.font = `${s}px ${F}`; L.forEach((c, i) => g.fillText(c, W / 2, H * .04 + H * .92 * (i + .5) / n)); } else { let s = H * (o.k || .62); g.font = `${s}px ${F}`; const m = g.measureText(t).width; if (m > W * .88) { s *= W * .88 / m; g.font = `${s}px ${F}`; } g.fillText(t, W / 2 + (o.dx || 0) * W, H * .53); } o.more?.(g, W, H); }, o); }
  mesh() { const t = this.tx = new THREE.CanvasTexture(this.cv); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); const mt = townMat({ map: t }); mt.polygonOffset = true; mt.polygonOffsetFactor = -1; mt.polygonOffsetUnits = -2; const m = new THREE.Mesh(g, mt); m.frustumCulled = false; return m; }
}

// ---------- water and sky ----------
export function water(rects) {
  const p = [], e = [], ix = []; for (const [x0, z0, x1, z1, dir] of rects) { const b = p.length / 3; for (const [x, z, s] of [[x0, z0, dir === 'e' ? 0 : dir === 's' ? 0 : 9], [x1, z0, dir === 'e' ? x1 - x0 : 0], [x1, z1, dir === 'e' ? x1 - x0 : z1 - z0], [x0, z1, dir === 'e' ? 0 : z1 - z0]]) { p.push(x, 0, z); e.push(s); } ix.push(b, b + 2, b + 1, b, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 1)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni({}), depthWrite: false, vertexShader: 'attribute float e; varying vec3 vW; varying float vE; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vE=e; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `precision highp float; varying vec3 vW; varying float vE; uniform float uTime,uInk,uDim; uniform vec2 uOrg; ${GL} ${FOG}
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p=vW.xz-uOrg; vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-max(V.y,0.),3.); vec3 c=mix(vec3(.42,.86,.88),vec3(.13,.55,.80),smoothstep(0.,16.,vE)); float a=ns(vec2(p.x*.35+uTime*.25,p.y*1.2+uTime*.12)), b=ns(vec2(p.x*.7-uTime*.2,p.y*2.1)); float w=a*.6+b*.4, f=max(fwidth(w),.02); c=mix(c,c*vec3(.80,.90,.96),1.-smoothstep(.40-f,.40+f,w)); c=mix(c,vec3(.86,.97,1.),smoothstep(.70-f,.70+f,w)*.75); float s=vE+.5*sin(p.x*.5+p.y*.4+uTime*.7)+.35*sin(uTime*.9+p.y*.2); float g=fwidth(s); c=mix(c,vec3(1.),(1.-smoothstep(.30,.42+g,abs(s-.75)))*.85); c=mix(c,vec3(1.),(1.-smoothstep(.10,.18+g,abs(s-2.6-.6*sin(uTime*.6))))*.5); c=mix(c,vec3(.75,.92,.99),fr*.6); c=haze(c,vW); ${END} gl_FragColor=vec4(c,1.); }` })); m.renderOrder = -19; m.frustumCulled = false; return m;
}
export function sky() { // a summer sky with big, clear clouds; hills far away
  const g = new THREE.SphereGeometry(1, 40, 20), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni({}), side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+position*40.,1.); gl_Position=p; }',
    fragmentShader: `precision highp float; varying vec3 vD; uniform vec3 uSky0,uSky1; uniform float uTime,uInk,uDim; ${GL}
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ return ns(p)*.5+ns(p*2.1+3.)*.27+ns(p*4.3+9.)*.15+ns(p*8.7)*.08; }
      void main(){ vec3 d=normalize(vD); float y=d.y; vec3 c=mix(uSky1,uSky0,smoothstep(-.02,.55,y)); float an=atan(d.x,-d.z); vec2 q=vec2(an*2.6+uTime*.004,y*5.2);
        float base=.10+.07*sin(an*2.+1.)+.05*sin(an*5.); float cl=fb(q*vec2(1.,1.1)+2.)-abs(y-base-.10)*1.55; float f=.012; float a=smoothstep(.30-f,.30+f,cl); float lit=smoothstep(.0,.16,fb(q*vec2(1.,1.1)+2.+vec2(.10,.16))-fb(q*vec2(1.,1.1)+2.)+.05); c=mix(c,mix(vec3(1.),vec3(.80,.88,.97),lit*.75),a*step(0.,y)); float wi=fb(vec2(an*1.1+uTime*.002,y*14.)+20.); c=mix(c,vec3(1.),smoothstep(.62,.75,wi)*smoothstep(.45,.65,y)*.5);
        float hl=.030+.026*ns(vec2(an*3.,1.))+.020*ns(vec2(an*8.,4.)), h2=.010+.022*ns(vec2(an*5.+9.,2.))+.012*ns(vec2(an*17.,4.)); float g=fwidth(y)+.0006; c=mix(c,vec3(.56,.76,.86),clamp((hl-y)/g+.5,0.,1.)); c=mix(c,vec3(.45,.70,.68),clamp((h2-y)/g+.5,0.,1.)); c=focus(c,uDim); gl_FragColor=vec4(mix(c,vec3(1.),uInk),1.); }` })); m.renderOrder = -30; m.frustumCulled = false; return m;
}
