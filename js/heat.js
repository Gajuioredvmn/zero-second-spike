// The moments a rally is remembered for, seen the way an animated film would show them. Only after the ball has left her hand and nobody can change anything any more: no lens here ever takes the ball away from the thumb.
import * as THREE from './vendor/three.module.min.js';
import { BALL_R } from './config.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, out = t => 1 - (1 - clamp(t, 0, 1)) ** 2.4;
const KINDS = ['face', 'floor', 'chase'];

export class Heat {
  constructor(g) { this.g = g; this.last = ''; this.n = 0; }
  // takes over the camera until the ball has bounced; the usual one goes on working underneath and gets the picture back with a cut
  roll(p, fn, near = 1.45) {
    this.g.dir.heatNear = near;
    const g = this.g, m = g.m, rally = m.rally, P = V(), L = V(), D = {}; let t = 0; g.fx.cut = true; g.dir.heat = (cam, dt) => { t += dt; if (g.gone || g.repB || m.rally !== rally || t > 3 || m.state === 'point' && m.rt - m.stR > .60 || m.state !== 'point' && t > .3 && m.ball.path !== g.heatPath) { g.fx.lines.want = 0; g.fx.cut = true; g.dir.cutNow = true; return false; } D.tall = cam.aspect < 1 ? 1 : 0; D.wr = 0; fn(P, L, D, t); cam.position.copy(P); cam.up.set(Math.sin(D.wr), Math.cos(D.wr), 0); cam.lookAt(L); cam.fov = D.wf; cam.userData.approach = null; cam.userData.aperture = 0; cam.userData.bend = 0; return true; }; g.heatPath = m.ball.path; g.dir.subject = p;
  }
  // one of three ways to see a kill, never the same twice running
  spike(e, two) {
    const g = this.g, m = g.m, P0 = m.ball.path; if (!P0) return false; const tl = P0.tDown(BALL_R), T = tl - m.t; if (!(T > .10 && T < 1.1)) return false; const L_ = KINDS.filter(k => k !== this.last), k = this.last = two ? 'face' : L_[Math.random() * L_.length | 0], A = V(e.pos.x, e.pos.y, e.pos.z), B = P0.at(tl), b = V(B.x, 0, B.z), d = V(B.x - A.x, 0, B.z - A.z).normalize(), sd = A.x > 0 ? 1 : -1, c = g.ch.get(e.p), hold = k === 'face' ? two ? .62 : .44 : 0, v = V(); let cut = false;
    g.hero = m.rally; if (hold) { m.film(.10, hold); g.later(hold, () => { if (m.ball.path === P0) m.film(.52, T / .52); }, true); } else m.film(k === 'floor' ? .42 : .50, T / (k === 'floor' ? .42 : .50));
    this.roll(e.p, (P, L, D, t) => {
      const tall = D.tall, q = m.ball, l = Math.hypot(q.vx, q.vy, q.vz) || 1;
      if (k === 'face' && t < hold) { const h = c.wp[3], e_ = out(t / hold), a = lerp(-.62, .34, e_) * (e.p.d.lefty ? -1 : 1), R = lerp(2.7, 2.05, e_) * (two ? 1.22 : 1); P.set(h.x + Math.sin(a) * R, h.y + lerp(-.42, .16, e_), h.z - Math.cos(a) * R); L.set(lerp(h.x, A.x, .25), h.y + .46, lerp(h.z, A.z, .25)); D.wf = tall ? 48 : 40; D.wr = -.06 * sd; return; }
      if (k === 'floor') { const e_ = out(t / (T / .42)); P.set(clamp(b.x + d.x * 1.9 + sd * .5, -6.4, 6.4), lerp(.30, .24, e_), b.z + d.z * lerp(2.3, 1.8, e_)); if (m.state !== 'point' && m.ball.path === P0) this.at = V(lerp(q.x, b.x, .22), Math.max(.35, q.y * .82), lerp(q.z, b.z, .22)); else this.at.lerp(V(b.x - d.x * 3, 1.15, b.z - d.z * 3), .10); L.copy(this.at); /* it has bounced: the eye stays with the one who did it, beyond the net */ D.wf = tall ? 64 : 54; D.wr = .07 * sd; return; }
      if (k === 'face' && !cut) { cut = true; g.fx.cut = true; g.fx.lines.want = .2; } v.set(q.vx, q.vy, q.vz).multiplyScalar(1 / l); if (m.state !== 'point' && m.ball.path === P0) { this.d = v.clone(); this.q = V(q.x, q.y, q.z); } const w = this.d || v, at = this.q || V(q.x, q.y, q.z); const back = 2.35 + 1.6 * clamp((A.y - at.y) / A.y, 0, 1); /* the ball runs away from the lens: whoever throws herself at it stays in front of us */ P.set(at.x - w.x * back - sd * .3, Math.max(1.25, at.y - w.y * back * .8 + .45), at.z - w.z * back); L.set(at.x + w.x * .6, Math.max(.10, at.y + w.y * .6), at.z + w.z * .6); D.wf = tall ? 62 : 52; D.wr = -.05 * sd;
    }); return true;
  }
  // our hands, seen from where the ball comes down
  wall(e) {
    const g = this.g, m = g.m, P0 = m.ball.path; if (!P0) return false; const T = P0.tDown(BALL_R) - m.t; if (!(T > .12 && T < .9)) return false; g.hero = m.rally; const A = V(e.pos.x, e.pos.y, 0), sd = A.x > 0 ? 1 : -1; m.film(.22, .40); g.later(.40, () => { if (m.ball.path === P0) m.film(.6, T); }, true);
    this.roll(e.p, (P, L, D, t) => { const tall = D.tall, u = out(t / 1.0); P.set(clamp(A.x - sd * lerp(1.35, .85, u), -5, 5), lerp(1.25, 1.45, u), -lerp(2.9, 2.4, u)); L.set(lerp(A.x, m.ball.x, .20), lerp(2.50, 2.10, u), -.1); D.wf = tall ? 50 : 42; D.wr = -.07 * sd; }, 2.4); return true;
  }
}
