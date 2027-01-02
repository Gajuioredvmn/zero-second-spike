// Things that stand round the court: chairs, tables, bottles, bags, ball carts, cameras. All drawn in the same clean flat colours as the hall.
import * as THREE from './vendor/three.module.min.js';
import { shared } from './figure.js';
import { byTeam } from './config.js';

export const col = c => new THREE.Color(c);
// anti-aliased line and haze helpers used by every surface: edges stay razor sharp at any distance
export const GL = `float cov(float d,float w){ float f=max(fwidth(d),1e-5); return clamp((w-abs(d))/f+.5,0.,1.)*min(1.,2.*w/f+.12); }
vec3 air(vec3 c,vec3 w){ float d=length(cameraPosition-w); return mix(c,vec3(.80,.905,.955),smoothstep(12.,46.,d)*.42); }
vec3 focus(vec3 c,float k){ float l=dot(c,vec3(.3,.55,.15)); return mix(c,mix(vec3(l),vec3(1.),.62)*vec3(.93,.985,1.),k); }`;
// Flat, clean cartoon material for props: vertex colours, one soft shade tone, no texture noise
export function propMat(o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uMap: { value: o.map || null }, uTint: { value: col(o.color || '#ffffff') }, uEmit: { value: o.emit || 0 }, uOp: { value: o.opacity ?? 1 }, uRep: { value: new THREE.Vector2(1, 1) } }, transparent: !!o.transparent, side: o.side || THREE.FrontSide, depthWrite: o.depthWrite ?? true, vertexColors: !!o.vc, defines: { ...(o.map ? { MAP: 1 } : {}), ...(o.vc ? { VC: 1 } : {}), ...(o.flat ? { FLAT: 1 } : {}), ...(o.structure ? { STRUCTURE: 1 } : {}), ...(o.daylight ? { DAYLIGHT: 1 } : {}) },
    vertexShader: `varying vec3 vN,vW,vC; varying vec2 vU; uniform vec2 uRep; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vU=uv*uRep;
      #ifdef VC
      vC=color;
      #else
      vC=vec3(1.);
      #endif
      gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `precision highp float; varying vec3 vN,vW,vC; varying vec2 vU; uniform sampler2D uMap; uniform vec3 uTint,uLight; uniform float uEmit,uOp,uInk,uDim; ${GL}
      void main(){ vec3 a=uTint*vC; float al=uOp;
      #ifdef MAP
      vec4 t=texture2D(uMap,vU); a*=t.rgb; al*=t.a; if(al<.02) discard;
      #endif
      vec3 c=a;
      #ifndef FLAT
      vec3 n=normalize(vN); float nl=dot(n,uLight); c=a*mix(vec3(.80,.86,.94),vec3(1.),smoothstep(-.12,.62,nl)); c+=max(n.y,0.)*.03;
      #endif
      c=mix(c,a,uEmit);
      #ifdef STRUCTURE
        // Cool reflected light on the underside, a silver top edge.
        float top=smoothstep(-.06,.50,vN.y), bottom=smoothstep(.03,.85,-vN.y);
        float high=smoothstep(4.3,6.4,vW.y);
        float key=smoothstep(-.3,.86,dot(normalize(vN),uLight));
        c=a*mix(vec3(.58,.66,.79),vec3(1.16,1.10,1.04),key);
        c=mix(c,c*vec3(.42,.51,.68),bottom);
        c+=vec3(.064,.088,.113)*top;
        c+=vec3(.074,.10,.119)*high*key;
        #ifdef DAYLIGHT
        // High windows bounce warm light onto the timber and a soft
        // blue fill into the roof. Only in the small training gym.
        float wall=(1.-high)*(1.-bottom);
        c+=a*vec3(.22,.175,.12)*wall+vec3(.039,.049,.058)*bottom;
        c=mix(c,vec3(.55,.69,.75),.13*smoothstep(18.,50.,length(cameraPosition-vW)));
        #else
        c=mix(c,vec3(.37,.51,.68),smoothstep(12.,48.,length(cameraPosition-vW))*.32);
        #endif
      #elif defined(DAYLIGHT)
        c=mix(c,air(c,vW),.24);
      #else
        c=air(c,vW);
      #endif
      c=focus(c,uDim*(1.-uEmit*.3)); float l=dot(a,vec3(.3,.55,.15)); c=mix(c,vec3(smoothstep(.42,.46,l)),uInk); gl_FragColor=vec4(c,al); }`,
  });
}

export const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t; };
// gives back everything a scene has drawn for itself
export function clearScene(scene) { scene.traverse(o => { if (!o.isMesh) return; if (!o.geometry.attributes.aN) o.geometry.dispose(); const u = o.material.uniforms; if (u) for (const k of ['uMap', 'uEv']) if (u[k]?.value?.isCanvasTexture) u[k].value.dispose(); if (o.material.map?.isCanvasTexture) o.material.map.dispose(); o.material.dispose?.(); }); }
// Static opaque scenery stays in one draw per material. Index runs are
// bounded in the mesh's local space, including all three corners of each
// triangle. Only copy the visible runs when the camera crosses a bound.
// Keep their original order so coplanar trim never changes depth order.
function screenRuns(m) {
  const g=m.geometry, p=g.attributes.position, idx=g.index;
  const src=idx.array.slice(), block=3*96;
  const runs=[], point=new THREE.Vector3();
  for(let start=0;start<src.length;start+=block){
    const box=new THREE.Box3(), end=Math.min(src.length,start+block);
    for(let i=start;i<end;i++)box.expandByPoint(point.fromBufferAttribute(p,src[i]));
    runs.push({box:box.expandByScalar(.08),start,end,seen:true});
  }
  g.computeBoundingSphere();
  idx.setUsage(THREE.DynamicDrawUsage);
  const view=new THREE.Matrix4(), frustum=new THREE.Frustum();
  m.onBeforeRender=(_r,_scene,camera)=>{
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(m.matrixWorld);
    frustum.setFromProjectionMatrix(view);
    let dirty=false;
    for(const r of runs){
      const seen=frustum.intersectsBox(r.box);
      if(seen!==r.seen){r.seen=seen;dirty=true;}
    }
    if(!dirty)return;
    let n=0,start=-1;
    for(let i=0;i<=runs.length;i++){
      if(runs[i]?.seen){
        if(start<0)start=runs[i].start;
      }else if(start>=0){
        const end=runs[i-1].end;
        idx.array.set(src.subarray(start,end),n);
        n+=end-start;
        start=-1;
      }
    }
    g.setDrawRange(0,n);
    if(n){
      idx.clearUpdateRanges();
      idx.addUpdateRange(0,n);
      idx.needsUpdate=true;
    }
  };
  return m;
}
// merge many coloured boxes / cylinders into one mesh
export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  add(g, m, color) { const k = col(color), b = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(k.r, k.g, k.b); this.u.push(0, 0); } if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i); return this; }
  box(x, y, z, w, h, d, c, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), c); }
  cyl(x, y, z, r, h, c, r2 = r, seg = 16, rot) { const m = new THREE.Matrix4(); if (rot) m.makeRotationFromEuler(rot); m.setPosition(x, y, z); return this.add(new THREE.CylinderGeometry(r2, r, h, seg), m, c); }
  // a stick from one point to another
  rod(a, b, r, c, seg = 8, r2 = r) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); return this.add(new THREE.CylinderGeometry(r2, r, L, seg), new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), c); }
  // a box with soft edges
  rbox(x, y, z, w, h, d, r, c, rot) { const g = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2], q = [0, 0, 0], R = Math.min(r, H[0], H[1], H[2]); const f = (v, e) => { const s = Math.sign(v), a = Math.round(Math.abs(v) * 4); return a === 0 ? 0 : a === 1 ? s * (e - R) : s * e; }; for (let i = 0; i < P.count; i++) { q[0] = f(P.getX(i), H[0]); q[1] = f(P.getY(i), H[1]); q[2] = f(P.getZ(i), H[2]); const k = q.map((v, j) => Math.max(-(H[j] - R), Math.min(H[j] - R, v))), n = q.map((v, j) => v - k[j]), l = Math.hypot(...n) || 1; P.setXYZ(i, k[0] + n[0] / l * R, k[1] + n[1] / l * R, k[2] + n[2] / l * R); N.setXYZ(i, n[0] / l, n[1] / l, n[2] / l); } const m = new THREE.Matrix4(); if (rot) m.makeRotationFromEuler(rot); m.setPosition(x, y, z); return this.add(g, m, c); }
  ball(x, y, z, r, c, sx = 1, sy = 1, sz = 1, rot, seg = 14) { const m = new THREE.Matrix4(); if (rot) m.makeRotationFromEuler(rot); m.multiply(new THREE.Matrix4().makeScale(sx, sy, sz)); m.setPosition(x, y, z); return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * .7)), m, c); }
  scenery(o) { return screenRuns(this.mesh(o)); }
  mesh(o) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); const m = new THREE.Mesh(g, propMat({ vc: 1, ...o })); m.matrixAutoUpdate = false; return m; }
}


const E = (x, y, z) => new THREE.Euler(x, y, z), FONT = '"Vb",sans-serif';
// soft contact shadows for everything that stands on the floor: [x, z, half width, half depth, softness, strength, turn]
export function groundShade(list) {
  const p = [], u = [], k = [], ix = []; for (const [x, z, w, d, s = .10, a = .34, r = 0] of list) { const o = p.length / 3, c = Math.cos(r), n = Math.sin(r); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = i * (w + s), Z = j * (d + s); p.push(x + X * c + Z * n, .006, z - X * n + Z * c); u.push(X, Z); k.push(w, d, s, a); } ix.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('k', new THREE.Float32BufferAttribute(k, 4)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...shared }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec4 k; varying vec2 vU; varying vec4 vK; void main(){ vU=uv; vK=k; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'precision mediump float; varying vec2 vU; varying vec4 vK; uniform float uInk; void main(){ vec2 q=abs(vU)-vK.xy+vK.z; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-vK.z; float a=1.-smoothstep(-vK.z,vK.z,d); gl_FragColor=vec4(.07,.25,.40,a*vK.w*(1.-uInk)); }' })); m.renderOrder = 1; m.frustumCulled = false; return m;
}
// spare match balls, one draw call for all of them: [x, y, z]
export function spareBalls(list, R, first=0) {
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.SphereGeometry(R, 22, 16); g.index = b.index; g.setAttribute('position', b.attributes.position); const n = list.length, a = new Float32Array(n * 3), q = new Float32Array(n * 4), t = new THREE.Quaternion(); list.forEach((v, i) => { a.set(v.slice(0, 3), i * 3); t.setFromEuler(E((i+first) * 1.7, (i+first) * 2.9, (i+first) * .8)); q.set([t.x, t.y, t.z, t.w], i * 4); }); g.setAttribute('iP', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('iQ', new THREE.InstancedBufferAttribute(q, 4)); g.instanceCount = n;
  const V = o => `attribute vec3 iP; attribute vec4 iQ; varying vec3 vL,vN,vW; vec3 rot(vec3 v){ return v+2.*cross(iQ.xyz,cross(iQ.xyz,v)+iQ.w*v); } void main(){ vL=normalize(position); mat3 M=mat3(modelMatrix); vec3 n=M*rot(vL); vN=n; vec3 c0=(modelMatrix*vec4(iP,1.)).xyz, w=M*rot(position)+c0; ${o} vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, G = new THREE.Group();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...shared }, vertexShader: V(''), fragmentShader: `precision highp float; varying vec3 vL,vN,vW; uniform vec3 uLight; uniform float uInk,uDim; ${GL} void main(){ ${BALLC} vec3 V=normalize(cameraPosition-vW); c=mix(c,vec3(1.),smoothstep(.955,.975,dot(normalize(vN),normalize(uLight+V)))*.6); c=air(c,vW); c=focus(c,uDim); c=mix(c,vec3(1.),uInk); gl_FragColor=vec4(c,1.); }` })), l = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...shared }, side: THREE.BackSide, vertexShader: V('w+=n*clamp(length(cameraPosition-c0)*.0012,.003,.012);'), fragmentShader: 'void main(){ gl_FragColor=vec4(.20,.13,.22,1.); }' })); // Ball carts, the scorer's table and individual reserve balls are
  // separate clusters. Include the expanded ink silhouette in each bound.
  const bound=new THREE.Sphere().setFromPoints(list.map(v=>new THREE.Vector3(...v)));
  bound.radius+=R+.018;
  m.boundingSphere=l.boundingSphere=bound;
  G.add(m,l);
  return G;
}
export const BALLC = `vec3 p=normalize(vL), a=abs(p); int ax=a.x>a.y?(a.x>a.z?0:2):(a.y>a.z?1:2); float u,v; if(ax==0){u=p.y/a.x;v=p.z/a.x;} else if(ax==1){u=p.z/a.y;v=p.x/a.y;} else {u=p.x/a.z;v=p.y/a.z;} float b=u+.18*sin(v*2.2); float st=(b+1.)*1.5; float k=floor(st); float ln=min(abs(st-1.),abs(st-2.)); float ed=1.-max(abs(u),abs(v)); vec3 A=vec3(1.,.985,.93),B=vec3(1.,.36,.22),D=vec3(.16,.33,.78); vec3 c=k<.5?A:k<1.5?B:D; if(ax==1) c=k<.5?D:k<1.5?A:B; float f=fwidth(st)*.7; float seam=max(1.-smoothstep(.035-f*.5,.035+f,ln),1.-smoothstep(.030-f*.5,.030+f,ed)); float nl=dot(normalize(vN),uLight), lit=smoothstep(-.16,-.08,nl); c=mix(c,c*vec3(.55,.50,.60),seam*.65); c=mix(c*vec3(.80,.80,.92),c,lit);`;

const TEAMC_ = byTeam({ gale: ['#ff6a4f', '#22336f', '#ffffff', '#ff3b1f'], iron: ['#ffc83a', '#2f323b', '#ffffff', '#ffc21a'], bolt: ['#7a4bf0', '#2e1570', '#d9ff3a', '#6d3bea'], tide:['#13a79c','#073343','#8dffce','#087881'], beat:['#fb6a36','#471e34','#fff0be','#ee5428'],
  pine:['#36995b','#0c2630','#f4d07c','#215133'], flare:['#4078ed','#101c4b','#f9a2df','#2045b8'], crown: ['#c5304a', '#4a0a18', '#ffd36b', '#ad1731'] }); export const TEAMC = t => TEAMC_[t.id] || ['#ff6a4f', '#22336f', '#ffffff', '#ff3b1f'];
export const BENCH = { x: -8.9, z: i => 3.55 + i * .74, n: 7 }, TABLE = { x: -8.7, seat: [-9.55, [-1.05, .05, 1.15]] }, TVCAM = [8.65, 9.2], CART = [[9.1, 13.4], [9.1, -13.4]];
export function courtProps(home, away, R) {
  const b = new Builder(), G = new THREE.Group(), S = [], M = '#aebfcc', W = '#ffffff';
  const chair = (x, z, c, towel) => { b.rbox(x, .445, z, .43, .05, .45, .022, c); b.rbox(x - .245, .72, z, .045, .30, .45, .02, c, E(0, 0, .16)); for (const s of [-1, 1]) { b.rod([x + .17, .43, z + s * .19], [x + .21, 0, z + s * .20], .012, M); b.rod([x - .15, .43, z + s * .19], [x - .23, 0, z + s * .20], .012, M); b.rod([x - .18, .43, z + s * .205], [x - .285, .90, z + s * .205], .012, M); } b.rod([x + .19, .14, z - .20], [x + .19, .14, z + .20], .009, M); if (towel) { b.rbox(x - .262, .885, z, .085, .05, .34, .02, towel, E(0, 0, .16)); b.rbox(x - .205, .74, z, .018, .28, .34, .008, towel, E(0, 0, .16)); b.rbox(x - .315, .78, z, .018, .22, .34, .008, towel, E(0, 0, .16)); } S.push([x - .02, z, .20, .20, .13, .34]); };
  const bottle = (x, y, z, c, cap) => { b.cyl(x, y + .075, z, .032, .15, c, .032, 12); b.cyl(x, y + .165, z, .032, .03, c, .016, 12); b.cyl(x, y + .195, z, .017, .035, cap, .015, 10); };
  // two rows of team chairs, with everything that gathers round them
  for (const s of [1, -1]) { const T = TEAMC(s > 0 ? home : away); for (let i = 0; i < BENCH.n; i++) chair(BENCH.x, s * BENCH.z(i), T[0], i === 2 ? W : i === 6 ? T[2] === '#ffffff' ? '#9fdcf2' : T[2] : null); const e = s * (BENCH.z(BENCH.n - 1) + .85); b.rbox(BENCH.x, .20, e, .40, .36, .58, .05, '#4fb3d9'); b.rbox(BENCH.x, .405, e, .42, .07, .60, .03, W); b.rbox(BENCH.x, .455, e, .05, .04, .22, .015, M); S.push([BENCH.x, e, .18, .27, .10, .36]);
    const cr = s * (BENCH.z(2) + .37); for (const q of [BENCH.x + .02, 0].slice(0, 1)) { const cx = BENCH.x - .62, cz = s * (BENCH.z(3)); b.rbox(cx, .06, cz, .28, .10, .42, .02, T[3]); for (let i = 0; i < 6; i++) bottle(cx + (i % 2 ? .065 : -.065), .08, cz + (Math.floor(i / 2) - 1) * .13, i % 3 ? '#d8f1fb' : W, T[3]); b.rod([cx, .10, cz - .19], [cx, .36, cz - .19], .008, M); b.rod([cx, .10, cz + .19], [cx, .36, cz + .19], .008, M); b.rod([cx, .36, cz - .19], [cx, .36, cz + .19], .010, M); S.push([cx, cz, .12, .19, .08, .32]); }
    for (const [i, o] of [[0, .10], [1.25, -.12], [4.3, .06], [5.6, -.05]]) { const x = -9.86 + o * .4, z = s * BENCH.z(i), c = i === 1.25 ? T[1] : i === 5.6 ? T[1] : T[3]; b.rbox(x, .16, z, .30, .29, .58, .11, c, E(0, o, 0)); b.rbox(x, .16, z - .14, .312, .30, .05, .02, W, E(0, o, 0)); b.rbox(x, .16, z + .14, .312, .30, .05, .02, W, E(0, o, 0)); b.rod([x, .32, z - .10], [x, .36, z + .10], .013, T[1]); S.push([x, z, .10, .25, .10, .36, o]); }
    for (const [i, x] of [[1, .30], [3, .34], [5, .27]]) bottle(BENCH.x + x, 0, s * (BENCH.z(i) + .33), i === 3 ? W : '#d8f1fb', T[3]);
    // first aid box, warm-up mats and a roller in the corner square
    b.rbox(BENCH.x + .02, .62, s * BENCH.z(6), .22, .20, .32, .03, W); b.box(BENCH.x + .133, .62, s * BENCH.z(6), .006, .11, .035, '#22b573'); b.box(BENCH.x + .133, .62, s * BENCH.z(6), .006, .035, .11, '#22b573');
    for (const [k, c] of [[0, '#8fd6c6'], [1, '#f7a8b4']]) b.rbox(-9.35 + k * .95, .012, s * 12.5, .62, .024, 1.75, .010, c); b.cyl(-7.45, .075, s * 12.1, .075, .46, '#4a5a86', .075, 18, E(Math.PI / 2, 0, .3)); S.push([-9.35, s * 12.5, .28, .85, .05, .18], [-8.40, s * 12.5, .28, .85, .05, .18], [-7.45, s * 12.1, .05, .20, .06, .3]); }
  // scorer's table
  const tx = TABLE.x; b.rbox(tx, .735, 0, .74, .045, 4.3, .015, W); for (const z of [-2.0, 2.0]) for (const x of [-.28, .28]) b.rod([tx + x, .72, z], [tx + x, 0, z], .020, M); S.push([tx, 0, .28, 2.0, .16, .40]); for (const z of TABLE.seat[1]) chair(TABLE.seat[0], z, '#4b6a8f');
  for (const z of [-1.05, 1.15]) { b.rbox(tx - .06, .768, z, .26, .018, .36, .006, '#c3ccd6'); b.rbox(tx + .125, .885, z, .014, .235, .36, .006, '#b4bfcb', E(0, 0, -.32)); b.box(tx + .134, .888, z, .004, .05, .05, '#ffffff', 0); } b.rbox(tx - .10, .762, .05, .30, .010, .44, .003, '#fffef6', E(0, .06, 0)); b.rbox(tx - .06, .768, .16, .012, .008, .15, .003, '#ff5a3c', E(0, .5, 0)); b.cyl(tx + .22, .785, -.35, .05, .05, '#2c3344', .05, 16); b.ball(tx + .22, .81, -.35, .042, '#ff3b30', 1, .8, 1); b.cyl(tx + .02, .765, .62, .055, .018, '#2c3344', .055, 16); b.rod([tx + .02, .77, .62], [tx - .13, 1.02, .58], .006, '#2c3344'); b.ball(tx - .145, 1.04, .577, .026, '#2c3344', 1, 1.2, 1); for (const [z, c] of [[-1.55, '#ff8a5a'], [.40, '#58c3cf'], [1.62, '#ffc93d']]) bottle(tx + .12, .757, z, '#e4f6fd', c);
  // ball carts by the end boards
  for (const [x, z] of CART) { const f = '#7f93a6'; for (const i of [-1, 1]) for (const j of [-1, 1]) { b.rod([x + i * .30, .16, z + j * .42], [x + i * .36, .92, z + j * .48], .014, f); b.ball(x + i * .30, .06, z + j * .42, .055, '#2f3a4c', .5, 1, 1); b.rod([x + i * .30, .16, z + j * .42], [x + i * .30, .08, z + j * .42], .012, f); } for (const j of [-1, 1]) { b.rod([x - .36, .92, z + j * .48], [x + .36, .92, z + j * .48], .016, f); b.rod([x - .30, .16, z + j * .42], [x + .30, .16, z + j * .42], .012, f); } for (const i of [-1, 1]) { b.rod([x + i * .36, .92, z - .48], [x + i * .36, .92, z + .48], .016, f); b.rod([x + i * .30, .16, z - .42], [x + i * .30, .16, z + .42], .012, f); } for (const i of [-1, 1]) { b.box(x + i * .325, .55, z, .012, .60, .84, '#3f7fc4'); } for (const j of [-1, 1]) b.box(x, .55, z + j * .445, .62, .60, .012, '#3f7fc4'); b.box(x, .27, z, .60, .012, .84, '#3f7fc4'); S.push([x, z, .24, .36, .14, .36]); }
  // wide mops leaning on the boards beside the stand, loudspeakers in the corners
  for (const z of [2.7, -2.7]) { b.rbox(10.28, .03, z, .13, .05, .92, .02, '#3f7fc4'); b.rod([10.28, .05, z], [10.50, 1.30, z + .05], .013, '#e9eef2'); S.push([10.28, z, .04, .42, .06, .3]); } for (const i of [-1, 1]) for (const j of [-1, 1]) { const x = i * 9.95, z = j * 15.35; b.rod([x, 0, z], [x, 1.75, z], .022, '#5b6b7d'); for (const a of [0, 2.1, 4.2]) b.rod([x, .42, z], [x + Math.sin(a) * .36, .01, z + Math.cos(a) * .36], .013, '#5b6b7d'); const ry = Math.atan2(-i, -j); b.rbox(x, 2.08, z, .40, .68, .36, .03, '#39465a', E(0, ry, 0)); const n = [Math.sin(ry), Math.cos(ry)]; b.cyl(x + n[0] * .182, 1.95, z + n[1] * .182, .140, .012, '#6f8196', .140, 20, E(Math.PI / 2, 0, -ry, 'YXZ')); b.cyl(x + n[0] * .182, 2.27, z + n[1] * .182, .060, .012, '#6f8196', .060, 16, E(Math.PI / 2, 0, -ry, 'YXZ')); S.push([x, z, .16, .16, .2, .22]); }
  // tripod of the television camera; the camera itself turns with the ball
  const [cx, cz] = TVCAM; for (const a of [.5, 2.6, 4.7]) b.rod([cx, 1.18, cz], [cx + Math.sin(a) * .52, .01, cz + Math.cos(a) * .52], .018, '#4a5666'); b.cyl(cx, 1.20, cz, .05, .12, '#39465a', .05, 14); S.push([cx, cz, .22, .22, .26, .20]);
  G.add(b.scenery(), groundShade(S));
  let first=0;
  const tray=list=>{ G.add(spareBalls(list,R,first)); first+=list.length; };
  tray([[tx+.16,.757+R,-.72]]);
  for(const [x,z] of CART){
    const balls=[];
    for(let i=0;i<14;i++)balls.push(i<8
      ? [x+(i%2?.165:-.165),.775,z+(Math.floor(i/2)-1.5)*.215]
      : [x+(i%2?.13:-.13),.915+(i%3)*.008,z+(Math.floor((i-8)/2)-1)*.23]);
    tray(balls);
  }
  tray([[-7.55,R,13.1]]);
  tray([[-7.95,R,-13.3],[-7.62,R,-13.62]]);
  const c = new Builder(), D = '#39465a'; c.rbox(0, .13, .02, .17, .20, .46, .03, D); c.rbox(0, .13, .34, .13, .15, .20, .02, '#5b6b7d'); c.cyl(0, .13, .50, .075, .16, '#2b3444', .085, 20, E(Math.PI / 2, 0, 0)); c.cyl(0, .13, .583, .066, .008, '#7fb8e6', .066, 20, E(Math.PI / 2, 0, 0)); c.rbox(.02, .27, -.02, .07, .07, .26, .02, '#5b6b7d'); c.rbox(-.13, .17, -.12, .09, .10, .16, .02, '#5b6b7d'); c.rod([.05, .02, -.15], [.13, -.06, -.52], .012, D); c.rod([-.05, .02, -.15], [-.13, -.06, -.52], .012, D); c.ball(0, .262, .22, .014, '#ff3b30'); const cam = new THREE.Group(), cm = c.mesh(); cam.add(cm); cam.position.set(cx, 1.26, cz); G.add(cam);
  // printed front of the table with a small flip score on top
  const t = canvas(2048, 320, (g, w, h) => { g.fillStyle = '#22407f'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f57a6'; for (let i = -2; i < 14; i++) { g.beginPath(); g.moveTo(i * 180, h); g.lineTo(i * 180 + 110, 0); g.lineTo(i * 180 + 170, 0); g.lineTo(i * 180 + 60, h); g.fill(); } g.fillStyle = '#fff'; g.font = `158px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('企業女子排球聯賽', w / 2, h / 2 + 10); g.fillStyle = '#ffc93d'; g.fillRect(0, h - 22, w, 22); }), f = new THREE.Mesh(new THREE.PlaneGeometry(4.24, .66), propMat({ map: t, flat: 1 })); f.position.set(tx + .372, .385, 0); f.rotation.y = Math.PI / 2; G.add(f); const back = new THREE.Mesh(new THREE.PlaneGeometry(4.24, .66), propMat({ color: '#1b3468' })); back.position.set(tx + .366, .385, 0); back.rotation.y = -Math.PI / 2; G.add(back);
  const fc = document.createElement('canvas'); fc.width = 512; fc.height = 192; const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.NoColorSpace; ft.anisotropy = 8; const fm = propMat({ map: ft, flat: 1 }); const fb = new Builder(); fb.rbox(tx + .20, .885, .05, .05, .235, .60, .012, '#2c3344', E(0, 0, .12)); G.add(fb.mesh()); const fp = new THREE.Mesh(new THREE.PlaneGeometry(.57, .214), fm); fp.position.set(tx + .2275, .888, .05); fp.rotation.set(0, Math.PI / 2, 0); fp.rotateX(-.12); G.add(fp);
  const flip = s => { const g = fc.getContext('2d'), H = TEAMC(home), A = TEAMC(away); g.fillStyle = '#2c3344'; g.fillRect(0, 0, 512, 192); for (const [i, C] of [[1, H], [0, A]]) { const x = i * 262 + 10; g.fillStyle = C[3]; g.fillRect(x, 10, 230, 172); g.fillStyle = C[3] === '#ffc21a' ? '#22242b' : '#ffffff'; g.font = '168px "Vn",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s[i ? 0 : 1], x + 115, 104); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, 94, 230, 4); } ft.needsUpdate = true; }; flip([0, 0]);
  return { g: G, cam, flip };
}
