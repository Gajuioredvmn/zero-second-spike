// The marks that shoes leave on the floor when a heavy ball drives somebody back, and the smoke that rises from them.
import * as THREE from './vendor/three.module.min.js';
const N = 4, SEG = 30, HALF = .036, LIFE = 2.6; // skids at once, points per shoe, half the width of a mark (m), seconds until it has faded
export class Skids {
  constructor(scene) {
    const n = N * 2 * SEG; this.pos = new Float32Array(n * 6); this.al = new Float32Array(n * 2); const ix = []; for (let s = 0; s < N * 2; s++) for (let i = 0; i < SEG - 1; i++) { const a = (s * SEG + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('al', new THREE.BufferAttribute(this.al, 1)); g.setIndex(ix);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, vertexShader: 'attribute float al; varying float a; void main(){ a = al; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float a; void main(){ if (a < .01) discard; gl_FragColor = vec4(.03, .20, .25, a); }' }));
    this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 1; scene.add(this.m); this.S = [...Array(N)].map(() => ({ on: false, n: 0, age: 9 })); this.i = 0;
  }
  start(p, c, o) { const s = this.S[this.i = (this.i + 1) % N]; Object.assign(s, { on: true, n: 0, age: 0, p, c, T: o.T, x: o.x, z: o.z, d: o.d, puff: 0 }); return s; }
  // bits: the particle pool of fx.js
  update(dt, bits) {
    let any = false; for (let k = 0; k < N; k++) { const s = this.S[k]; if (s.age > LIFE) { if (s.n) this.wipe(k, s); continue; } any = true; s.age += dt;
      if (s.on) { if (s.age > s.T || s.p.air) s.on = false; else if (dt > 0 && s.n < SEG) { for (const f of [0, 1]) { const w = s.c.wp[f ? 27 : 23], b = (k * 2 + f) * SEG, i = s.n, q = (b + i) * 6; const nx = -s.z * HALF, nz = s.x * HALF; this.pos[q] = w.x - nx; this.pos[q + 1] = .007; this.pos[q + 2] = w.z - nz; this.pos[q + 3] = w.x + nx; this.pos[q + 4] = .007; this.pos[q + 5] = w.z + nz; } s.n++;
          if ((s.puff -= dt) <= 0 && bits) { s.puff = .035; const v = Math.hypot(s.p.vx, s.p.vz); for (const f of [22, 26]) { const w = s.c.wp[f]; bits.add(0, w.x - s.x * .10, .05, w.z - s.z * .10, -s.x * v * .28 + (Math.random() - .5) * .8, .35 + Math.random() * .5, -s.z * v * .28 + (Math.random() - .5) * .8, .10 + .16 * s.d, .30 + Math.random() * .16, '#fff6e6', { gr: 1.6 }); } } } }
      const a = .62 * Math.min(1, .5 + s.d) * (1 - Math.max(0, (s.age - 1.1) / (LIFE - 1.1))); for (const f of [0, 1]) { const b = (k * 2 + f) * SEG; for (let i = 0; i < SEG; i++) { const v = i < s.n ? a * Math.min(1, i / 3) * (s.on ? 1 : Math.min(1, (s.n - 1 - i) / 3 + .15)) : 0, j = Math.min(i, Math.max(0, s.n - 1)); if (i >= s.n && s.n) { const q = (b + i) * 6, r = (b + j) * 6; for (let e = 0; e < 6; e++) this.pos[q + e] = this.pos[r + e]; } this.al[(b + i) * 2] = this.al[(b + i) * 2 + 1] = v; } }
    }
    this.m.visible = any; if (any) { this.g.attributes.position.needsUpdate = true; this.g.attributes.al.needsUpdate = true; }
  }
  wipe(k, s) { s.n = 0; for (const f of [0, 1]) this.al.fill(0, (k * 2 + f) * SEG * 2, (k * 2 + f + 1) * SEG * 2); this.g.attributes.al.needsUpdate = true; }
  clear() { for (const s of this.S) { s.on = false; s.age = 9; } }
  free() { this.m.parent?.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}
