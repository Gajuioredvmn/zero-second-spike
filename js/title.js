// The title picture is alive: a real rally is played behind the scenes, and its best moments are shown
// one after another with the clock almost stopped and the camera gliding past.
import * as THREE from './vendor/three.module.min.js';
import { TEAMS, BALL_R } from './config.js';
import { touchBall } from './ink7.js';
import { displayBall } from './contact.js';
import { Match } from './sim.js';
import { Animator } from './anim.js';
import { clearScene } from './props.js';
import { Arena, BallView } from './arena.js';
import { FX } from './fx.js';
import { Director } from './camera.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const HIDDEN = 1 / 60, WANT = ['ace', 'libero', 'quick', 'setter', 'lefty', 'elegant'];

export class Title {
  constructor(renderer, cam, get) { this.r = renderer; this.cam = cam; this.get = get; this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#dff1f8'); this.arena = new Arena(this.scene, TEAMS.gale, TEAMS.iron); this.ballV = new BallView(this.scene); this.fx = new FX(this.scene, renderer); this.ch = new Map(); this.seed = 11; this.i = -1; this.ready = false; }
  match() { const m = new Match({ away: 'iron', human: null, level: 'normal', target: 99, seed: this.seed }); m.pauseLen = 1.4; return m; }
  async build() {
    const m = this.match(); this.body = new Map(); for (const p of m.teams[0].all) { const c = await this.get(p.key, 'gale'); this.scene.add(c.group); c.group.visible = false; this.body.set(p.key, c); }
    // look ahead through a couple of minutes of play for moments worth a picture
    const L = []; let g = 0; while (m.t < 150 && g++ < 9500) { m.update(HIDDEN); for (const e of m.ev.splice(0)) { const p = e.p; if (!p || p.team !== 0) continue; const k = p.key; if (e.type === 'attack' && e.kind !== 'roll' && !e.tip && p.air && Math.abs(p.x) < 4.2) L.push({ k, t: m.t, w: 'hit', q: e.tier || 0 }); else if (e.type === 'recv' && e.dive && Math.abs(p.x) < 3.3) L.push({ k, t: m.t, w: 'dive', q: 2 }); else if (e.type === 'set' && k === 'setter' && p.air) L.push({ k, t: m.t, w: 'set', q: 1 }); } if (m.over) break; }
    const pick = []; for (const k of WANT) { const a = L.filter(q => q.k === k && (k !== 'libero' || q.w === 'dive') && (k !== 'setter' || q.w === 'set') && ((k === 'libero' || k === 'setter') || q.w === 'hit')).sort((x, y) => y.q - x.q)[0]; if (a) pick.push(a); } this.list = pick.length ? pick : [{ k: 'ace', t: 6, w: 'hit' }]; this.ready = true; this.next(); return this;
  }
  resize(W, H) { this.W = W; this.H = H; this.fx.resize(W, H); this.frameUp(); }
  // leave room for the logo: the star stands right of centre, or in the upper half on a tall screen
  frameUp() { const W = this.W, H = this.H; if (!W) return; if (W > H) this.cam.setViewOffset(W, H, -W * .185, -H * .02, W, H); else this.cam.setViewOffset(W, H, 0, Math.max(H * .10, (H < 740 ? 306 : 372) - H * .36), W, H); }
  next() {
    this.i = (this.i + 1) % this.list.length; const S = this.now = this.list[this.i], m = this.m = this.match(); let n = 0; while (m.t < S.t - 1.5 && n++ < 9500) { m.update(HIDDEN); m.ev.length = 0; }
    this.ch.clear(); this.an = new Map(); for (const c of this.body.values()) c.group.visible = false; for (const p of m.teams[0].all) { const c = this.body.get(p.key); this.ch.set(p, c); for (const h of c.chains) h.init = false; const a = new Animator(c, p); a.placeFeet(); this.an.set(p, a); } this.star = m.teams[0].all.find(p => p.key === S.k); this.on?.(S.k); const sees = () => { for (const [p, c] of this.ch) c.group.visible = p.on !== false; };
    this.dir = new Director(this.cam, m, this.fx, this.ch); this.dir.free = true; while (m.t < S.t - .20 && n++ < 9900) { this.sim(HIDDEN); m.ev.length = 0; } sees(); this.u = 0; this.cut = true; this.fx.flash = .9; this.sd = this.star.x > 0 ? -1 : 1; this.fx.trail.pts.length = 0; this.vb = V(m.ball.x, m.ball.y, m.ball.z);
  }
  sim(dt) { const m = this.m; m.update(dt); for (const p of m.teams[0].all) if (p.on !== false) this.an.get(p).update(m.t, dt, dt, m, m.ball); }
  frame(dt) {
    if (!this.ready) return; const m = this.m, S = this.now, d = m.t - S.t, T = 5.6; this.u += dt; const u = this.u; let k = u < .32 ? lerp(.55, .045, ss(0, .32, u)) : u < T - .75 ? .022 : lerp(.022, 1, ss(T - .75, T - .15, u)); if (d > .16 && u < T - .75) k = .010; const sdt = dt * k; this.sim(sdt);
    let meet;
    for (const e of m.ev.splice(0)) if (e.p === this.star && (e.type === 'attack' || e.type === 'recv' || e.type === 'set')) { meet=e; this.ballV.hit(0, 0, 1, .4); if (e.type === 'attack') { const q = m.ball.path?.v0; this.fx.ring(e.pos.x, e.pos.y, e.pos.z, .52, .22, '#ffffff', { n: V(q?.x || 0, q?.y || 0, q?.z || -1), jag: 0 }); } }
    if (u > T) { this.next(); return; }
    const p = this.star, c = this.ch.get(p), h = c.wp[3], sd = this.sd, a = u / T, P = this.cam.position, tall = this.W < this.H, R = tall ? 1.06 : 1; let L = V(), f = 40;
    // In the held title shot 4 seconds of camera travel cover only
    // 90 ms of play. Let a small gust pass through the free ends on
    // the shot clock. Sample from the springs afresh on every frame.
    if (sdt>1e-5 && S.w==='hit') {
      const drift=ss(.08,.64,u)*(1-ss(4.64,5.42,u))*c.u.uHairLift.value;
      const phase=u*3.7+.41*Math.sin(1.82*u), bangs=c.u.uBangs.value;
      bangs.x+=.012*drift*Math.sin(phase);
      bangs.y+=.010*drift*Math.sin(phase+.93);
      bangs.z+=.018*drift*Math.sin(phase-.86);
      bangs.w+=.016*drift*Math.sin(phase-.19);
    }
    if (S.w === 'dive') { P.set(h.x + sd * (1.35 + a * .5) * R, .42 + a * .16, h.z - (1.75 - a * .25) * R); L.set(h.x, .46, h.z); f = 44; }
    else if (S.w === 'set') { P.set(h.x - (1.45 - a * .45) * R, 1.25 + a * .25, h.z + (1.75 + a * .2) * R); L.set(h.x + sd * 0, h.y + .40, h.z); f = 50; }
    else {
      // Keep a three-quarter view through the draw. Mirror the arc for
      // a left-handed striker and leave space for the approach of the ball.
      const side = p.d.lefty ? -1 : 1, az = side * (-.38+.59*a);
      const view = V(Math.sin(az),0,Math.cos(az)).applyQuaternion(c.rootQ);
      const D = (2.67-.40*a)*R;
      P.copy(h).addScaledVector(view,D);
      P.y = Math.max(2.90,h.y+.27+a*.12);
      L.set(h.x,h.y+.06,h.z);
      if(tall) {
        const lateral = V().crossVectors(THREE.Object3D.DEFAULT_UP,view);
        const toward = V().copy(m.ball).sub(h).dot(lateral);
        L.addScaledVector(lateral, clamp(toward*.44,-.40,.40)*(1-ss(-.065,0,d)));
      }
      f=41;
    }
    this.cam.up.set(sd * .05, 1, 0); this.cam.fov = f * (tall ? 1.08 : 1); this.cam.lookAt(L); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); this.dir.unblock(dt, this.cam, p, this.arena.posts, this.cut); if (this.cut) { this.fx.cut = true; this.cut = false; }
    const b = displayBall(meet ? touchBall(m.ball,c,meet,BALL_R) : m.ball, this.ch.values());
    this.arena.stands.support.frame(sdt + dt * .25, m, null, this.cam);
    this.arena.update(sdt + dt * .25); this.ballV.update(b, sdt, P.distanceTo(V(b.x, b.y, b.z))); this.fx.trail.set(S.w === 'hit' && d > 0 ? .9 : 0, 1, .10, .16); this.fx.update(dt, sdt + dt * .15, this.cam, b, m.t);
    const r = this.r; r.info.reset(); r.setRenderTarget(null); this.arena.render(r, this.scene, this.cam); this.fx.drawOverlay();
  }
  dispose() { this.cam.clearViewOffset(); clearScene(this.scene); this.fx.free(); for (const c of this.body.values()) c.free(); this.ready = false; }
}
