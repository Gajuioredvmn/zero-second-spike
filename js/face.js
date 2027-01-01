// The living face. One smooth head for everybody (public-domain sample avatar, reshaped per player), moved by real facial shapes:
// brows, lids, eyes and mouth are separate, left and right can differ, and everything travels on small springs.
import * as THREE from './vendor/three.module.min.js';

export const PT = { skin: 0, ear: 1, scalp: 2, neck: 3, mouth: 4, white: 5, iris: 6, line: 7, lash: 8, brow: 9, extra: 10, teeth: 11, tongue: 12, teethU: 13 };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let FACE = null;
export function loadFace(base = 'assets/') {
  return FACE = FACE || (async () => {
    const j = await (await fetch(base + 'face.json')).json(), h = j.h, s = atob(j.d), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); let o = 0; const nv = h.nv;
    const take = (T, n) => { const a = new T(u.buffer.slice(o, o + n * T.BYTES_PER_ELEMENT)); o += Math.ceil(n * T.BYTES_PER_ELEMENT / 4) * 4; return a; };
    const q = take(Uint16Array, nv * 4), n = take(Int8Array, nv * 4), uv = take(Uint16Array, nv * 2), aj = take(Uint8Array, nv * 4), aw = take(Uint8Array, nv * 4), x = take(Uint8Array, nv * 4), ix = take(Uint16Array, h.nt * 3);
    const P = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = h.lo[k] + q[i * 4 + k] * h.s;
    const M = {}; for (const m of h.morphs) { const id = take(Uint16Array, m.c), d = take(Int16Array, m.c * 3), f = new Float32Array(m.c * 3); for (let i = 0; i < f.length; i++) f[i] = d[i] * m.s; if (!/_[LR]$/.test(m.n)) M[m.n] = { id, d: f }; }
    own(M, P, x, nv); const side = new Float32Array(nv); for (let i = 0; i < nv; i++) side[i] = sm(-.010, .010, P[i * 3]);
    const K = Object.keys(M); return { h, nv, P, M, K, side, part: Uint8Array.from({ length: nv }, (_, i) => x[i * 4]), at: { aN: new THREE.BufferAttribute(n, 4), uv: new THREE.BufferAttribute(uv, 2, true), aJ: new THREE.BufferAttribute(aj, 4), aW: new THREE.BufferAttribute(aw, 4, true), aX: new THREE.BufferAttribute(x, 4), aB: new THREE.BufferAttribute(P, 3) }, index: new THREE.BufferAttribute(ix, 1) };
  })();
}
// Shapes the sample head does not have, made from the geometry itself
function own(M, P, X, nv) {
  const add = (n, f) => { const id = [], d = []; for (let i = 0; i < nv; i++) { const p = X[i * 4], x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], r = f(x, y, z, p); if (r && Math.abs(r[0]) + Math.abs(r[1]) + Math.abs(r[2]) > 2e-5) { id.push(i); d.push(r[0], r[1], r[2]); } } M[n] = { id: Uint16Array.from(id), d: Float32Array.from(d) }; };
  const B = PT.brow, ex = .0465, my = 1.5095, sgn = x => x < 0 ? -1 : 1, inner = x => 1 - sm(.018, .075, Math.abs(x)), chin = (y, z) => sm(1.512, 1.492, y) * sm(1.440, 1.470, y) * sm(.00, .055, z);
  add('BRW_Up', (x, y, z, p) => p === B ? [0, .009, -.0012] : null); add('BRW_Down', (x, y, z, p) => p === B ? [0, -.0065, .0012] : null);
  add('BRW_InUp', (x, y, z, p) => p === B ? [0, .013 * inner(x) - .004 * (1 - inner(x)), 0] : null); add('BRW_InDown', (x, y, z, p) => p === B ? [-.003 * sgn(x) * inner(x), -.010 * inner(x) + .004 * (1 - inner(x)), .001] : null);
  add('BRW_Close', (x, y, z, p) => p === B ? [-.0055 * sgn(x), 0, .001] : null);
  const inn = p => p === PT.mouth || p === PT.teeth || p === PT.tongue || p === PT.teethU;
  add('TEETH', (x, y, z, p) => p === PT.teethU ? [0, -.0042, .0006] : null);
  const lips = (x, y, z, p) => inn(p) || p === PT.skin && z > .06 && Math.abs(x) < .05 && Math.abs(y - my) < .03;
  const near = (x, y) => Math.exp(-((x / .030) ** 2) - (((y - my) / .016) ** 2));
  add('MTH_Wide', (x, y, z, p) => lips(x, y, z, p) ? [x * .42 * near(x, y), 0, -.10 * Math.abs(x) * near(x, y)] : null); add('MTH_Small', (x, y, z, p) => lips(x, y, z, p) ? [-x * .42 * near(x, y), 0, .002 * near(x, y)] : null);
  add('MTH_Side', (x, y, z, p) => lips(x, y, z, p) ? [.009 * near(x, y), .0015 * near(x, y), -.0015 * near(x, y)] : null);
  add('JAW', (x, y, z, p) => { const k = p === PT.skin || p === PT.neck ? chin(y, z) : p === PT.teethU ? 0 : inn(p) ? .55 * sm(my, my - .012, y) : 0; return k ? [0, -.0115 * k, -.0045 * k] : null; }); // a really open jaw
  add('PUFF', (x, y, z, p) => { if (p !== PT.skin) return null; const a = Math.abs(x), k = Math.exp(-(((a - .058) / .024) ** 2) - (((y - 1.512) / .022) ** 2)) * sm(.02, .05, z); return [sgn(x) * .0095 * k, 0, .0055 * k]; });
  add('CHEEK', (x, y, z, p) => { if (p !== PT.skin) return null; const a = Math.abs(x), k = Math.exp(-(((a - .046) / .022) ** 2) - (((y - 1.536) / .014) ** 2)) * sm(.02, .05, z); return [sgn(x) * .001 * k, .0035 * k, .0035 * k]; }); // pushed up by a smile
}

// The same bind-space map carries lid, sclera, lash and iris. Fade
// before the bridge so moving the eyes apart cannot split the midline.
const EX = .0465, EY = 1.575;
export function reshape(s) {
  const {w=0,jaw=0,chin=0,cheek=0,eye=0,eyeH=0,gap=0,eyeY=0,tilt=0,nose=0,
    mw=0,my=0,lip=0,ear=0,brow=0,arch=0,tail=0,lid=0,arc=0,peak=0,crook=0}=s;
  return (x,y,z,o,part) => {
    const sg=x<0?-1:1, u=Math.abs(x);
    const dx=u-EX, dy=y-EY, q=(dx/.043)**2+(dy/.034)**2;
    const f=sm(0,.045,z)*sm(.003,.016,u)/(1+q*q*.53);
    const sn=Math.sin(tilt*f), c=Math.cos(tilt*f);
    const ax=dx*(1+eye*f), ay=dy*(1+(eye+eyeH)*f);
    let X=EX+gap*f+ax*c-ay*sn;
    // A straighter upper lid or a deeper outer corner also carries
    // the lash stroke and the blink. No separate overlay in screen space.
    const rim=sm(.009,.029,Math.abs(dx))*sm(.045,.019,Math.abs(dy));
    let Y=EY+eyeY*f+ax*sn+ay*c+rim*f*(tail*.49-arch*.34);
    // Change the curvature of the lid margins without opening a slit
    // between the closing lids. Carry the sclera and iris along too.
    const vault=sm(.028,.007,Math.abs(dx))*sm(.032,.018,Math.abs(dy));
    Y+=vault*f*(arc*sm(.002,.014,dy)+lid*sm(-.001,-.012,dy));
    let Z=z;
    if(s.cheekZ)Z+=s.cheekZ*sm(.02,.045,u)*sm(.09,.063,u)
      *sm(1.508,1.546,y)*sm(1.568,1.551,y)*sm(.012,.068,z);
    if(part===PT.brow){
      const position=sm(.018+.046*peak,.077+.046*peak,u);
      const lift=brow+arch*4*position*(1-position)+tail*(position-.4);
      X+=(s.browGap||0)+(s.browLength||0)*(u-.045);
      Y+=lift;
      Z-=lift*.23;
    }
    const m=Math.exp(-((x/.032)**2)-(((y-1.51)/.020)**2))*sm(.03,.06,z);
    X*=1+mw*m;
    if(s.lipZ)Z+=s.lipZ*m;
    Y+=(my+(lip+sg*crook)*sm(.002,.016,u))*m;
    // Shape the mandible and the cheek independently. Keep the ear
    // seated and the hairline fixed in its own space at the temple.
    const profile=sm(-.04,.048,z);
    X*=1+w*sm(1.656,1.566,y)*sm(1.40,1.47,y)*(.68+.32*profile)
      +jaw*sm(1.561,1.495,y)*sm(1.40,1.46,y)*profile;
    const pad=cheek*sm(.018,.054,u)*sm(1.563,1.524,y)*sm(1.464,1.501,y);
    X+=pad*profile;
    Z+=pad*.43*profile;
    Y-=chin*sm(1.535,1.475,y)*sm(1.40,1.46,y)*sm(.00,.06,z);
    // A rounded lower edge, a wider chin pad or a longer tapered jaw.
    const curve=sm(1.528,1.477,y)*sm(1.442,1.467,y)*profile;
    Y-=curve*sm(0,.036,u)*(.0018+.038*jaw+cheek*.78);
    Y+=curve*(1-sm(0,.023,u))*(.00145+.020*jaw+cheek*.09);
    Z+=curve*(1-sm(.006,.041,u))*(.27*chin+.022*jaw);
    if(s.tipW)X*=1+s.tipW*curve*sm(.055,.019,u);
    if(s.tipZ)Z+=curve*s.tipZ*sm(.054,.01,u);
    if(s.bridge)Z+=s.bridge*Math.exp(-((x/.014)**2)-(((y-1.561)/.019)**2))*sm(.038,.074,z);
    if(s.noseY||s.noseW){
      const n=Math.exp(-((x/.016)**2)-(((y-1.54)/.014)**2))*sm(.05,.08,z);
      Y+=n*(s.noseY||0);
      X*=1+n*(s.noseW||0);
    }
    Z+=nose*Math.exp(-((x/.012)**2)-(((y-1.543)/.015)**2))*sm(.05,.08,z);
    if(ear && X>.099 && Z<.02)X=.099+(X-.099)*(1+ear);
    o[0]=X*sg; o[1]=Y; o[2]=Z;
  };
}

export class Face {
  constructor(F, shape = {}) {
    this.F = F; const nv = F.nv; this.P0 = new Float32Array(nv * 3); this.J = new Float32Array(nv * 9);
    this.refit(shape);
    this.pos = new THREE.BufferAttribute(Float32Array.from(this.P0), 3).setUsage(THREE.DynamicDrawUsage); this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', this.pos); for (const k in F.at) this.geo.setAttribute(k, F.at[k]); this.geo.setIndex(F.index); const R = F.h.rng, end = R.extra[0] + R.extra[1]; this.geo.setDrawRange(0, end); this.skinEnd = R.neck[0] + R.neck[1];
    this.d = new Float32Array(nv * 3); this.w = {}; this.key = ''; this.eyes = []; this.gaze = [0, 0]; this.iris = 1;
    this.ir = []; for (let i = 0; i < nv; i++) if (F.part[i] === PT.iris) this.ir.push(i);
  }
  // Edit the bind-space shape in place. Ink, skin and the expression
  // controller retain their geometry, weights and gaze between changes.
  refit(shape) {
    const F=this.F,{nv,P}=F,D=reshape(shape),a=[0,0,0],b=[0,0,0],e=6e-4;
    for(let i=0;i<nv;i++) {
      const x=P[i*3], y=P[i*3+1], z=P[i*3+2], part=F.part[i];
      D(x,y,z,a,part);
      this.P0.set(a,i*3);
      for(let k=0;k<3;k++) {
        D(x+(k===0?e:0),y+(k===1?e:0),z+(k===2?e:0),b,part);
        for(let r=0;r<3;r++)this.J[i*9+r*3+k]=Math.min(1.8,Math.max(-1,(b[r]-a[r])/e));
      }
    }
    this.eye??=[0,0,0]; this.mouth??=[0,0,0];
    D(F.h.eye[0],F.h.eye[1],F.h.eye[2],this.eye);
    D(0,F.h.mouth[1],F.h.mouth[2],this.mouth);
    if(this.pos)this.apply(this.active||{},this.gx,this.gy);
  }
  // w: { shape: weight | [right, left] }, gaze in metres on the eyeball
  apply(w, gx = 0, gy = 0) {
    this.active=w; this.gx=gx; this.gy=gy;
    const F = this.F, d = this.d, S = F.side, n = F.nv; d.fill(0);
    for (const k in w) { const m = F.M[k]; if (!m) continue; let v = w[k], r, l; if (typeof v === 'number') r = l = v; else { r = v[0]; l = v[1]; } if (Math.abs(r) + Math.abs(l) < .003) continue; const id = m.id, q = m.d; if (r === l) for (let i = 0, j = 0; i < id.length; i++, j += 3) { const o = id[i] * 3; d[o] += q[j] * r; d[o + 1] += q[j + 1] * r; d[o + 2] += q[j + 2] * r; } else for (let i = 0, j = 0; i < id.length; i++, j += 3) { const vi = id[i], o = vi * 3, a = r + (l - r) * S[vi]; d[o] += q[j] * a; d[o + 1] += q[j + 1] * a; d[o + 2] += q[j + 2] * a; } }
    if (gx || gy) for (const i of this.ir) { const o = i * 3; d[o] += gx; d[o + 1] += gy; d[o + 2] -= (F.P[o] < 0 ? -gx : gx) * .30; } // the eyeball curves away to the side
    const a = this.pos.array, P = this.P0, J = this.J; for (let i = 0, o = 0, j = 0; i < n; i++, o += 3, j += 9) { const x = d[o], y = d[o + 1], z = d[o + 2]; if (x === 0 && y === 0 && z === 0) { a[o] = P[o]; a[o + 1] = P[o + 1]; a[o + 2] = P[o + 2]; } else { a[o] = P[o] + J[j] * x + J[j + 1] * y + J[j + 2] * z; a[o + 1] = P[o + 1] + J[j + 3] * x + J[j + 4] * y + J[j + 5] * z; a[o + 2] = P[o + 2] + J[j + 6] * x + J[j + 7] * y + J[j + 8] * z; } }
    this.pos.needsUpdate = true;
  }
}
