// Film direction, as in an animated feature: one long take. While the ball is alive the picture never cuts. The camera glides along with the ball,
// keeping the same left/right axis even as the lens rides over the tape, so "left" on the stick is always left on screen, and it keeps whatever matters next (the ring, the landing
// spot, a face) at the same place in the picture: the eye can rest while everything around it rushes by. Power comes from being low and close with a wide
// lens, from pushing in, and from time itself; not from switching. Only a story on the far side of the net gets its own view, faded in softly.
import { NET, BALL_R } from './config.js';
import { SIGNATURE, LOOK as MOVE } from './arts.js';
import * as THREE from './vendor/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const BODY = [0, 2, 5, 8, 9, 15, 16, 21, 22, 25, 26], LIVE = new Set(['rally', 'serveUs', 'serveThem', 'set', 'hitter', 'smash', 'fly', 'wall', 'theirs', 'square', 'dig', 'digLow', 'pan', 'stuff', 'impact', 'soul']), CINE = new Set(['hero', 'win', 'face', 'line', 'push', 'team', 'orb', 'loHero', 'five', 'sorry', 'digLow', 'cel', 'grp']), STAR = new Set(['hitter', 'serveUs', 'dig', 'smash', 'fly', 'soul']);

const v1 = V(), v2 = V(), v3_ = V(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), m4 = new THREE.Matrix4(), UP = V(0, 1, 0), AX = V(1, 0, 0), AY = V(0, 1, 0), AZ = V(0, 0, 1);
// a goal is followed like a weight on a damped spring: speed never jumps, however suddenly the goal changes
const follow = (x, v, goal, w, dt) => { const e = Math.exp(-w * dt); for (const k of ['x', 'y', 'z']) { const d = x[k] - goal[k], c = v[k] + w * d; x[k] = goal[k] + (d + c * dt) * e; v[k] = (v[k] - w * c * dt) * e; } };
// a list of values over a move: K(list, when each is reached, 0..1, easing)
const along = (L, T, u, e) => { if (!Array.isArray(L)) return L; const n = L.length; let i = 0; const at = j => T ? T[j] : j / (n - 1); if (u <= at(0)) return L[0]; while (i < n - 2 && u > at(i + 1)) i++; let x = clamp((u - at(i)) / Math.max(1e-4, at(i + 1) - at(i)), 0, 1); x = e === 'out' ? 1 - (1 - x) ** 3 : e === 'lin' ? x : x * x * (3 - 2 * x); return L[i] + (L[i + 1] - L[i]) * x; };
// Start one seat behind the upper rail, drop along the empty sideline,
// skim the tape, then turn in the lane between the net and the home row.
const FLY_IN=5.8;
const path=points=>new THREE.CatmullRomCurve3(points.map(p=>V(...p)));
const crane=path([
  [-16.64,7.51,10.60],[-15.10,7.66,9.78],[-9.46,6.58,6.35],
  [-5.97,3.99,2.82],[-3.77,2.27,.83],[-2.74,2.016,.72],
  [-1.78,1.96,.94],[-1.18,2.27,1.36],[-1.53,2.12,1.98],
  [-2.56,1.68,2.45],[-3.24,1.42,2.70]
]);
const sight=path([
  [0,6.32,0],[0,4.78,0],[0,2.89,0],[.35,2.04,-.48],[1.5,1.99,-.58],
  [.88,1.84,-.67],[-1.58,1.87,-1.36],[-3.41,1.74,-.43],[-4.13,1.54,2.83],
  [-3.95,1.35,5.1],[-3.60,1.29,5.4]
]);
const reduceMotion=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export class Director {
  arrival(){
    if(this.name!=='line')return false;
    if(!this.o.started){
      this.o.started=true;
      if(!reduceMotion())this.t=-FLY_IN;
    }
    return this.t<0;
  }
  arrivalFrame(c){
    const k=clamp(1+this.t/FLY_IN,0,1), join=ss(.82,1,k), tall=this.portrait();
    const eye=crane.getPoint(k,v1).lerp(c.position,join);
    const at=sight.getPoint(k,v2).lerp(this.l,join);
    c.position.copy(eye);
    c.lookAt(at);
    const rail=ss(.26,.42,k)*(1-ss(.61,.76,k));
    c.quaternion.slerp(this.q,join);
    c.fov=lerp((tall?77:52)+(tall?8:14)*(1-ss(.08,.30,k))+(tall?6:9)*rail,c.fov,ss(.73,1,k));
    c.userData.aperture=.21+rail*.94+.58*join;
  }
  // Only track back on reception. stT changes on the ready whistle, so
  // remember this rally's first frame until the earliest possible release.
  netView(c){
    const m=this.m;
    if(m.serviceBeat || this.handView || this.inbound || this.serviceShot || m.serving!==1 || m.human!==0 || m.hasty || this.free || this.only || m.opt?.drill ||
       (this.name!=='serveThem' && this.name!=='rally') ||
       (m.state!=='preServe' && m.state!=='serveWait' && m.state!=='toss')){
      this.netStart=null;
      return;
    }
    if(m.state==='preServe' && m.t-m.stT<.1 && !reduceMotion())this.netStart=m.stT;
    if(this.netStart==null)return;
    const t=m.t-this.netStart;
    if(t<0 || t>=1.39){this.netStart=null;return;}
    const k=ss(.12,1.39,t), side=m.rally%2?1:-1;
    const eye=v1.set(side*(1.03-.58*t),2.006+.14*t,.81+.44*t);
    const aim=v2.set(-side*.56,2.96,-5.7);
    // Ease back over the blockers' heads, with the server in view.
    eye.lerp(c.position,k);
    eye.y+=1.38*Math.sin(Math.PI*k);
    qA.copy(c.quaternion);
    c.position.copy(eye);
    c.lookAt(aim);
    c.quaternion.slerp(qA,k);
    c.fov=lerp(this.portrait()?84:66,c.fov,k);
    c.userData.aperture=lerp(.68,c.userData.aperture,k);
  }
  constructor(cam, m, fx, chars) { this.cam = cam; this.m = m; this.fx = fx; this.ch = chars; this.p = V(0, 5, 17); this.pv = V(); this.l = V(0, 1.6, 0); this.lv = V(); this.f = 44; this.fv = 0; this.roll = 0; this.ax = 0; this.ay = 0; this.w = 3; this.q = new THREE.Quaternion(); this.wp = V(); this.wl = V(); this.wf = 44; this.wr = 0; this.wx = 0; this.wy = 0; this.k = 3; this.name = 'rally'; this.t = 0; this.o = {}; this.hold = 0; this.queue = []; this.bx = 0; this.bz = 0; this.cuts = 0; this.old = { p: V(), q: new THREE.Quaternion(), f: 44, ok: false }; }
  shot(name, o = {}, cut = false) { if (this.only && LIVE.has(name) && name !== this.only) return; if (this.hold > 0 && !o.force) return; if (name==='serveUs' || name==='serveThem') this.turnover();
    const was = LIVE.has(this.name), is = LIVE.has(name); this.name = name; this.o = o; this.t = 0; this.hold = o.hold || 0; if (!was || !is) this.join = true; }
  // The teams move into their next rotation in one simulation step.
  // Capture the last real pose now, before the rigs take their new
  // positions. A short dissolve clears before the first hand contact.
  turnover(){
    const {m,fx,old}=this;
    if(!old.ok || !fx.keepPicture || !fx.onCourt || m.human!==0 || m.opt?.drill ||
       this.free || this.only || m.state!=='preServe' ||
       (old.state!=='point' && old.state!=='timeout') || this.change===m.rally)return;
    this.change=m.rally;
    fx.keepPicture(fx.scene,this.cam,.28);
    this.heldPicture=true;
  }
  // a run of shots after a point; stops when the next rally begins
  play(list) { this.queue = list.slice(); this.next(); } next() { const s = this.queue.shift(); if (s) { this.hold = 0; this.shot(s[0], { ...s[1], dur: s[2] }); } }
  // pick the angle nearest to the wanted one with nobody standing in the way
  clear(p, a, R, o_) { let best = a, bs = 1e9; for (let k = -9; k <= 9; k++) { const b = a + k * .17, cx = p.x + Math.sin(b) * R, cz = p.z + Math.cos(b) * R; let c = Math.abs(k) * .10; if (Math.abs(cz) < .45 && Math.abs(cx) < 5.2) c += 2; if (cz * p.z < 0) c += .5; if (Math.abs(cx) > 9.6 || Math.abs(cz) > 15) c += 6; for (const [qx, qr] of [[5.35, .5], [-5.35, .5], [6.35, .95]]) { const dx = p.x - cx, dz = p.z - cz, u = clamp(((qx - cx) * dx - cz * dz) / (R * R), 0, 1), d = Math.hypot(cx + dx * u - qx, cz + dz * u); if (u < .95) c += clamp((qr - d) / .3, 0, 1) * 3; } if (o_ && o_.yaw !== undefined) { let e = b - o_.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); c += Math.max(0, Math.abs(e) - .75) * 1.6; } for (const q of this.m.players) { if (q === p) continue; const qx = q.x + q.vx * .5, qz = q.z + q.vz * .5, dx = p.x - cx, dz = p.z - cz, u = ((qx - cx) * dx + (qz - cz) * dz) / (R * R), d = Math.hypot(cx + dx * clamp(u, 0, 1) - qx, cz + dz * clamp(u, 0, 1) - qz); if (u < .92) c += clamp((.95 - d) / .6, 0, 1) * (u < .5 ? 3.2 : 1.8); } if (c < bs) { bs = c; best = b; } } this.free_ = bs; return best; }
  // somebody who runs would drag a camera on a spring behind her: aim just so far ahead that it keeps up
  lead(p, P, L) { const T = this.m.state === 'point' ? 1 : Math.min(1.4, this.m.ts), q = 2 / this.k * T, e = q / 1.35; P.x += p.vx * q; P.z += p.vz * q; L.x += p.vx * e; L.z += p.vz * e; if (p.air) { const v = p.air.v - 9.8 * (this.m.t - p.air.t0); P.y += v * q * .45; L.y += v * e * .85; } this.run = p; }
  // would the camera, on its straight way to a new place, fly through somebody or through the net? Then the pictures melt into each other instead.
  blind(P, L, star) { const a = this.p, dx = P.x - a.x, dy = P.y - a.y, dz = P.z - a.z, l2 = dx * dx + dz * dz + 1e-6; if (l2 > 64) return true; if (a.z * P.z < 0) { const u = a.z / (a.z - P.z); if (a.y + dy * u < 2.65 && Math.abs(a.x + dx * u) < 5.4) return true; } for (const [q, ch] of this.ch) { if (!ch.group.visible) continue; const h = ch.wp[3], u = clamp(((h.x - a.x) * dx + (h.z - a.z) * dz) / l2, 0, 1); if (Math.hypot(a.x + dx * u - h.x, a.z + dz * u - h.z) < (q === star ? .55 : .85) && a.y + dy * u < h.y + .85) return true; } return false; }
  portrait() { return this.cam.aspect < 1; }
  // which side of a pair shows both faces and is not blocked
  side(a, b, q, tall = 0) { const d = Math.atan2(b.x - a.x, b.z - a.z), T = tall > .4; let best = 0, bs = 1e9; for (const an of T ? [d + .42, d - .42, d + Math.PI + .42, d + Math.PI - .42] : [d + Math.PI / 2, d - Math.PI / 2]) { const R = T ? 2.9 : 2.6, cx = q.x + Math.sin(an) * R, cz = q.z + Math.cos(an) * R; let c = Math.abs(cx) > 8.5 ? 2 : 0; if (cz * q.z < 0) c += 1.2; if (Math.abs(cz) < .5) c += 1.5; c += Math.cos(an - (q.z < 0 ? Math.PI : 0)) < 0 ? .8 : 0; if (T && Math.cos(an - d) < 0) c += .5; { let e = an - Math.atan2(this.cam.position.x - q.x, this.cam.position.z - q.z); e = Math.abs(Math.atan2(Math.sin(e), Math.cos(e))); c += e * .35; } for (const p of this.m.players) { if (p === a || p === b) continue; const u = clamp(((p.x - cx) * (q.x - cx) + (p.z - cz) * (q.z - cz)) / (R * R), 0, 1), e = Math.hypot(cx + (q.x - cx) * u - p.x, cz + (q.z - cz) * u - p.z); if (e < .75) c += (1 - e) * (u < .5 ? 2.4 : 1.2); } if (c < bs) { bs = c; best = an; } } return best; }
  // nobody may stand between the lens and the story: bodies (and posts) in the way melt out for that shot
  unblock(dt, cam, star, posts, cut) {
    if (!this.free && this.subject && this.ch.has(this.subject)) star=this.subject;
    const c = cam.position, cine = CINE.has(this.name) || this.free || !!this.subject, T = star ? this.ch.get(star).wp[3] : this.l, tx = T.x - c.x, ty = T.y - c.y, tz = T.z - c.z, L2 = tx * tx + ty * ty + tz * tz + 1e-6; this.seeT = T; this.seeC = cine || STAR.has(this.name);
    // A live block is part of the silhouette of the attack. Switching the
    // follow target must not erase the wall or the hitter on the way down.
    // Still clear a body the lens actually enters, and keep replay framing.
    const rally=!this.free && this.sideOfPlay && (this.m.state==='set' || this.m.state==='pass');
    for (const [p, ch] of this.ch) { if (!ch.group.visible) continue; let want = 1; if (p !== star && !(this.name === 'five' && !this.free && (p === this.o.a || p === this.o.b))) { let near = 9, los = 9, fg = false; const cl_ = this.name === 'cel' && !this.free && this.fit < 1.95, w0 = cl_ ? this.fit * this.cam.aspect * .5 : 0; for (const b of BODY) { const q = ch.wp[b], dx = q.x - c.x, dy = q.y - c.y, dz = q.z - c.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < near) near = d; if (!rally && star && (cine || STAR.has(this.name))) { const u = (dx * tx + dy * ty + dz * tz) / L2; if (u > .04 && u < .86) { const k = Math.sqrt(Math.max(0, d * d - u * u * L2)); if (k < los) los = k; if (cl_ && u < (ch.gone ? .90 : .82) && k < w0 * u + (ch.gone ? .22 : .10)) fg = true; } } } const was = !cut && ch.gone, lim = cine ? .25 : .20; const nl = this.name === 'five' || this.name === 'push' ? .45 : this.name === 'cel' ? .50 : 0; ch.gone = near < (was ? 1.06 : .82) + nl || los < (was ? lim + .10 : lim) || fg; /* nobody stands between the lens and a close picture of her */ want = ch.gone ? 0 : 1; if (this.name === 'grp' && !this.free && !this.o.keep) { const l_ = this.o.K.near || .55; ch.gone = near < (was ? l_ + .2 : l_); want = ch.gone ? 0 : 1; } else if (this.o.keep && !this.free) { let n_ = 9; for (const b of [0, 2, 5]) n_ = Math.min(n_, ch.wp[b].distanceTo(c)); ch.gone = n_ < .36; want = ch.gone ? 0 : 1; } if ((this.name === 'cel' || this.name === 'grp') && !this.free && star && p.team !== star.team && this.fit && this.fit < 1.95) want = 0; /* a close picture is about her: the other side is not in the background with their backs to us */ } else { let n_ = 9; if (p === star && LIVE.has(this.name)) for (const b of [2, 5]) n_ = Math.min(n_, ch.wp[b].distanceTo(c)); ch.gone = n_ < .62; want = ch.gone ? 0 : 1; } if (this.heat && p !== star && ch.wp[3].distanceTo(c) < (this.heatNear || 1.45)) { ch.gone = true; want = 0; } ch.fade(want, cut || this.heat ? 9 : dt * (LIVE.has(this.name) ? 2.2 : 1)); }
    if (posts) for (const q of posts) { const dx = q.x - c.x, dz = q.z - c.z, u = clamp((dx * tx + dz * tz) / (tx * tx + tz * tz + 1e-6), 0, 1), k = Math.hypot(dx - tx * u, dz - tz * u); q.m.visible = !((cine && u < .95 && k < q.r + .22) || Math.hypot(dx, dz) < 1.25 + q.r); if (q.also) q.also.visible = q.m.visible; }
  }

  update(dt, sdt, displayBall) {
    // An early swing, a soft roll and a deflection beyond the end
    // boards may score with no dedicated impact request. Continue
    // from the live lens through the bounce in all three cases.
    if(this.track && this.coverage?.started && this.coverage.rally===this.m.rally &&
       this.m.state==='point' && this.name!=='impact' && !this.free && !this.only &&
       (LIVE.has(this.name) || this.name==='free' && this.o.flight)){
      const {x,z}=this.m.ball;
      this.shot('impact',{q:{x,z},force:true});
    }
    this.t += dt; if (this.hold > 0) this.hold -= dt; if (this.o.dur && this.t > this.o.dur) { this.o.dur = 0; if (this.queue.length) this.next(); }
    const m = this.m, b = m.ball, tall = clamp((1.45 - this.cam.aspect) / .95, 0, 1); this.bx += (b.x - this.bx) * Math.min(1, dt * 4); this.bz += (b.z - this.bz) * Math.min(1, dt * 3.4); this.sx = (this.sx || 0) + ((m.stick?.x || 0) - (this.sx || 0)) * Math.min(1, dt * 7); this.wr = 0; this.k = 3; this.wf = 44; this.wx = 0; this.wy = 0; this.fit = 0; this.run = null; let turn = 1.35; const P = this.wp, L = this.wl, o = this.o, t = this.t;
    const S = {
      rally: () => { const near = ss(3, -5, this.bz); P.set(this.bx * lerp(.30, .46, tall) + 2.05 * (1 - .82 * tall), lerp(2.95, 3.9, near) + tall * 1.35, lerp(11.2, 12.0, near) + tall * .3); L.set(this.bx * lerp(.42, .56, tall), 1.35 + clamp(b.y, 0, 5) * .12, -1.6 + this.bz * .10); this.wy = tall * .26; this.k = 2.7; this.wf = 45; },
      serveUs: () => {
        const p=o.p, up=p.y, hand=p.d?.lefty ? 1 : -1;
        const z=p.z+(this.ch.get(p)?.runwayZ||0);
        // Anticipate the last steps to the baseline. Look over the tossing
        // shoulder so the held ball clears both the body and bottom HUD.
        const hold=!o.go && (m.state==='preServe' || m.state==='serveWait');
        const lead=hold ? clamp((p.goal?.z ?? p.z)-p.z,0,1.25) : 0;
        this.wx=hand*tall*(hold ? .46 : .28);
        this.wy=tall*(hold ? .22 : .14);
        P.set(p.x+hand*(1.27-tall*.18),1.75+up*.60+tall*(hold ? .26 : .70),
          Math.min(16.89,z+lead+3.4+tall*.5));
        L.set(p.x*.72,hold ? 1.57 : 2.05+Math.max(0,b.y-2.6)*.22*(p.air ? .2 : 1),z-6);
        if(z>12.35){
          // Keep both shoes above the end boards. Working diagonally
          // gives room to see the line and the full width of the stride.
          const back=ss(12.35,14.25,z);
          P.x+=hand*(1.54+.27*tall)*back;
          L.lerp(v1.set(p.x-hand*.22,hold?1.36:1.89,z-.50),back);
          this.wx*=1-back;
          this.wy*=1-back;
        }
        this.wf=47;
        this.k=hold ? 5.6 : 4.2;
      },
      // The rivals' balls come straight at us. From the moment the ball leaves their setter's hands the camera stands where it will be needed: behind the one who will
      // take it, on the line from the hitting hand to her arms. Through a long lens the wall fills the picture; when the ball is hit the lens opens, and nothing has to turn.
      serveThem: () => { const u = ss(0, 2.2, t), F = o.go ? this.fire(0) : null; if (F) { const d = F.D + 3.4 + tall * .6; P.set(clamp(F.C.x + F.x * d, -6.2, 6.2), 2.15 + tall * .75, Math.min(13.2, F.C.z + F.z * d)); L.set(F.C.x, 2.3, F.C.z); this.wy = lerp(.24, .44, tall); this.wf = lerp(34, 29, tall); this.k = 3.4; } else { P.set(this.bx * .15 + lerp(-1.5, .6, u), lerp(1.6, 2.5, u) + tall * 1.0, lerp(9.6, 10.0, u) + tall * .7); this.wy = lerp(.10, .36, tall); L.set(this.bx * .55, 2.0, -7); this.wf = lerp(42, 38, u); this.k = 2.4; } },
      set: () => { const c = m.setPlan, T = c ? c.tgt : null, x = T ? T.x : this.bx; P.set(x * lerp(.34, .52, tall) + this.bx * .10 + .90 * (1 - .65 * tall), 2.35 + tall * 1.1, 7.9 + tall * .7); L.set(x, T ? T.y : 2.15, T ? T.z : .8); this.wx = clamp(x * .10, -.2, .2); const Q = c && c.q > .6 && c.opt?.Q?.ok ? c.opt.Q.pc : null; if (Q) { P.x = (x + Q.x) * .5 * lerp(.6, .92, tall); P.z -= 1.0; this.wx = lerp(.12, .34, tall) * Math.sign(x - Q.x); } // a good pass: setter and quick hitter share the picture
        P.x += this.sx * 1.5; this.wx = lerp(this.wx, -this.sx * .42, Math.min(1, Math.abs(this.sx) * 1.2)); // it leans to where the stick points, so it is half way there when the ball goes
        // Establish both wings during the set. In portrait, leave space
        // on either side of the setter before the jump cue appears.
        const space=tall*ss(0,.47,t);
        P.z+=1.52*space;
        L.x*=1-.68*space;
        this.wx*=1-.88*space;
        this.wy=.02+tall*.18;
        this.wf=47+10*space;
        this.k=3.2;
        turn=1.0;
      },
      hitter: () => { // follow her run from behind, low and close; rise as she rises; the ring stays where it is
        const h = o.p, H = m.hit, up = h.y, sd = h.x > 1.4 ? -1 : 1, air = !!h.air, pr = o.press ? ss(0, .30, t - (o.pt || 0)) : 0, wide = Math.abs(h.x) > 1.4 ? 1 : .6; const C = H && H.p === h ? H.pc : m.setPlan?.opt ? Object.values(m.setPlan.opt).find(q => q.p === h)?.pc : null;
        P.set(h.x * .88 + sd * (2.25 - tall * .96) * wide, lerp((air ? 1.42 : 1.15) + up * .65 + tall * .77, .86 + up * .60 + tall * .46, pr), lerp(Math.max(h.z + 3.65, 4.35) + tall * .60, h.z + 2.9 + tall * .48, pr)); if (C) L.set(C.x, C.y - .28, C.z); else L.set(h.x, 2.5, h.z - 1.5); this.wy = lerp(.16 + tall * .14, .05, pr); this.wf = lerp(air ? 53 : 50, 65, pr); this.k = t < .4 ? 9 : air ? 6.4 : 6.2; turn = t < .4 ? 2.2 : 1.7; this.wr = sd * .015; if (o.zero && C) { const q = o.from || (o.from = { x: this.p.x, z: this.p.z }); const u = ss(0, .42, t); P.set(lerp(q.x, C.x + sd * (1.65 - .85 * tall), lerp(.45, .72, u)), lerp(1.65 + tall * .80, 1.1 + tall * .5, u), lerp(Math.min(q.z, C.z + 5.2 + tall * .5), C.z + 2.9 + tall * .6, u)); this.wx = clamp((C.x - P.x) * .20, -.34, .34); this.wy = lerp(.14 + tall * .10, .10 + tall * .06, u); this.wf = lerp(48, 52, u); this.k = 6.4; } },
      soul: () => { // everything goes quiet and the camera walks around her in the air
        const h = o.p, H = m.hit, up = h.y, sd = h.x > 1.4 ? -1 : 1, u = ss(0, o.T || 1.1, t), C = H ? H.pc : h, a = lerp(sd * .95, sd * .22, u), R = lerp(2.9, 3.5, u) + tall * 1.35; P.set(clamp(h.x + Math.sin(a) * R, -6.2, 6.2), lerp(1.15, 2.7, u) + up * .9 + tall * .85, h.z + Math.cos(a) * R); L.set(C.x, C.y - .04, C.z); this.wy = lerp(.06, .20, u); this.wf = lerp(46, 54, u); this.k = 4.6; this.wr = sd * .07 * (1 - u); },
      // --- after her hand has gone through: down with the ball, over the net, to the floor ---
      fly: () => { const e = o.L || (o.L = this.landing()), v = b.path ? b.path.vel(m.t) : { x: 0, y: -1, z: -1 }, l = Math.hypot(v.x, v.y, v.z) || 1, far = e.z < 0; if (far) { P.set(lerp(b.x, e.x, .62) - v.x / l * 1.2, Math.max(1.35 + tall * .4, b.y - v.y / l * 1.1 + .45), Math.max(e.z + 3.6 + tall * .8, b.z - v.z / l * 2.6)); L.set(e.x, .25, e.z); this.wf = 56; this.k = 4.6; } else { P.copy(this.p); L.set(b.x, Math.max(.5, b.y), b.z); this.wf = 52; this.k = 2; } this.wy = .02 + tall * .12; turn = 1.05; if (Math.abs(this.p.z) < .8 && P.y < 2.7) P.y = 2.7; },
      smash: () => { const e = o.L || (o.L = this.landing()), h = o.p; P.set(lerp(h.x, e.x, .4), 3.2 + tall * .8, 3.6 + tall * 1.1); L.set(lerp(b.x, e.x, .6), lerp(b.y, .3, .6), lerp(b.z, e.z, .6)); this.wf = 54; this.k = 3.4; },
      impact: () => {
        const fromPlay=this.track && this.coverage?.started && this.coverage.rally===m.rally;
        if((o.driven || fromPlay || o.entry) && m.state==='point'){
          // Start on the final displayed frame. Let the bounce lead the
          // eye to the defender, even if her dive misses the ball.
          const q=fromPlay && !o.entry ? o.q={x:b.x,z:b.z} : o.q;
          if(o.side===undefined){
            let nearest=fromPlay ? 4.2 : 2.1;
            for(const p of m.players){
              if(!p.on || fromPlay && p.team===m.lastWin)continue;
              const face=this.ch.get(p).wp[5];
              const gap=Math.hypot(face.x-q.x,face.z-q.z);
              if(gap<nearest){nearest=gap;o.defender=p;}
            }
            if(fromPlay || this.orbitAttack && this.orbitAttack===m.attackInfo && this.track){
              const {eye,q:aim,f}=this.track;
              o.entry=eye.clone();
              o.ease=!!fromPlay;
              o.lens=f;
              o.reach=eye.distanceTo(v1.set(q.x,.25,q.z));
              o.bend=this.coverage?.bend || 0;
              o.flow=fromPlay && this.coverage.vel.clone().clampLength(0,8);
              o.guide=this.subject?.team===1 ? this.subject : null;
              o.exit=this.landingView(eye,q,o.defender);
              this.p.copy(eye);
              this.l.set(0,0,-Math.max(1.5,o.reach)).applyQuaternion(aim).add(eye);
              o.facing=this.l.clone();
              this.q.copy(aim);
              if(o.flow)this.pv.copy(o.flow);
              else this.pv.set(0,0,0);
              this.lv.copy(this.pv);
              this.f=f;
              this.fv=this.roll=this.ax=this.ay=0;
              this.join=this.cutNow=this.fade=false;
              this.orbitAttack=null;
              o.side=0;
            }
          }
          if(o.entry){
            if(o.ease){
              // Carry the last velocity through the bounce, then settle
              // on the nearest defender. Deflections can land far beyond
              // the sideline. Keep their real floor contact in the frame.
              const u=ss(0,.78,t), rise=ss(.15,.85,t);
              const reach=Math.min(1,5.6/Math.max(1,o.reach));
              P.lerpVectors(o.entry,o.exit,u*reach).addScaledVector(o.flow,.08*(1-u));
              const cross=ss(1.65,.45,P.z)*ss(-2.65,-.2,P.z);
              P.y=Math.max(P.y,3.42*cross);
              L.set(q.x,.23,q.z);
              L.lerp(b,.43*(1-ss(.08,.26,t)));
              if(o.defender)L.lerp(this.ch.get(o.defender).wp[5],.78*rise);
              else L.y+=.41*rise;
              L.lerp(o.facing,1-ss(0,.19,t));
              const crop=lerp(1,clamp(1.42/this.cam.aspect,1,1.9),.62);
              const lens=lerp(o.lens,Math.max(o.lens-14,lerp(31,47,tall)),u);
              this.wf=2*Math.atan(Math.tan(lens*Math.PI/360)/crop)*180/Math.PI;
              this.k=13;turn=1.32;
              return;
            }
            const u=ss(0,.58,t);
            P.copy(o.entry).lerp(o.exit,.54+.46*u);
            P.y+=1.65*(1-ss(-.7,2.9,-P.z));
            L.set(q.x,.23,q.z);
            if(o.defender)L.lerp(this.ch.get(o.defender).wp[5],.75*u);
            this.wf=42-9*u; this.k=9; turn=2.5;
            return;
          }
          if(o.side===undefined){
            let best=-Infinity;
            for(const a of [1.14,-1.14,.64,-.64,1.72,-1.72]){
              const dx=Math.sin(a),dz=Math.cos(a);
              let gap=1.3;
              for(const p of m.players){
                if(!p.on)continue;
                const body=this.ch.get(p);
                for(const i of [0,3,5,9,16,21,25]){
                  const w=body.wp[i], x=w.x-q.x,z=w.z-q.z;
                  const u=clamp(x*dx+z*dz,0,1.74);
                  gap=Math.min(gap,Math.hypot(x-u*dx,z-u*dz,w.y-(.12+.31*u)));
                }
              }
              const score=gap+.09*dz+.04*Math.sign(q.x)*dx;
              if(score>best){best=score;o.side=a;}
            }
            this.cutNow=true;
          }
          // Once the ball has bounced, settle on the defender. Following
          // its unbounded exit velocity can whip the lens into empty seats.
          const u=ss(.07,.46,t), dist=1.65+1.45*u;
          P.set(q.x+Math.sin(o.side)*dist,.61+.76*u,q.z+Math.cos(o.side)*dist);
          L.set(q.x,.255,q.z);
          if(o.defender)L.lerp(this.ch.get(o.defender).wp[5],.86*u);
          else L.y+=.60*u;
          this.fit=1.16+.40*tall+1.84*u; this.k=12; turn=3.5;
          return;
        }
        const q = o.q, v = o.v ?? (o.v = Math.random()), F_ = n => v * n % 1; P.set(q.x * .86 + (F_(5) - .5) * 2.6, .95 + F_(11) * .95 + tall * .45 + t * .10, q.z + 3.1 + F_(17) * .8 + tall * .7 - Math.min(t, 1) * .25); this.wr = (F_(23) - .5) * .13; L.set(q.x, .35, q.z); this.wf = 52; this.k = 3.4; this.wy = -.04 + tall * .14; if (Math.abs(this.p.z) < .8 && P.y < 2.7 && Math.sign(this.p.z) !== Math.sign(P.z)) P.y = 2.7; },
      theirs: () => { const F = this.fire(1); if (!F) { const x = this.bx; P.set(x * lerp(.50, .66, tall), 2.9 + tall * 1.0, 9.4 + tall * .8); L.set(x * .72, 1.95, -.6); this.wy = tall * .30; this.wf = 44; this.k = 2.9; return; } const bk = o.back !== undefined ? ss(0, .34, t - o.back) : 0, d = F.D + 3.4 + tall * .6; P.set(clamp(F.C.x + F.x * d, -6.4, 6.4), 2.15 + tall * .75, Math.min(13.2, F.C.z + F.z * d)); L.set(F.C.x, F.C.y, F.C.z); this.wy = lerp(.20, .40, tall) + bk * .08; this.wf = lerp(lerp(lerp(34, 29, tall), lerp(29, 24, tall), o.up !== undefined ? ss(0, .45, t - o.up) : 0), 44, bk); this.k = o.back !== undefined ? 5.4 : t < .5 ? 6.6 : 4.4; turn = 1.7; },
      // One of ours has been picked. The camera sinks behind her and waits with her: she stands in front of us, the hitter rises over the net, and the ball grows until it is there.
      square: () => { const q = o.q, F = this.fire(1) || this.F, fx = F ? F.x : 0, fz = F ? F.z : 1, g = q.act.k === 'recv' && q.act.p ? q : q.goal, u = o.hit === undefined ? 0 : ss(0, .30, t - o.hit), back = lerp(3.5, 2.9, u) + tall * .75; if (!o.c) o.c = { x: g.x, z: g.z }; else { const e = 1 - Math.exp(-dt * 5); if (!o.stay) { o.c.x += (g.x - o.c.x) * e; o.c.z += (g.z - o.c.z) * e; } }
        P.set(clamp(o.c.x + fx * back, -6.6, 6.6), lerp(1.75, 1.45, u) + tall * .55, Math.min(13.6, o.c.z + fz * back)); L.set(o.c.x, 1.18, o.c.z); this.wx = -.10 * tall; this.wy = lerp(-.16, -.10, tall); this.wf = lerp(47, 52, u); this.k = o.hit === undefined ? 4.6 : 7; turn = 1.9; },
      dig: () => { const D = m.dig, live = D && D.def === 0 && D.b, p = live ? D.b.p : o.p, C = (live ? p.act.k === 'recv' && p.act.p || D.b.P : p.act?.p) || p, F = live && D.touched ? null : this.fire(2), up = 2.15 + tall * .75, back = 3.4 + tall * .6;
        if (F) P.set(clamp(F.C.x + F.x * (F.D + back), -6.4, 6.4), up, Math.min(13.2, F.C.z + F.z * (F.D + back))); else { if (o.vx === undefined) { v1.set(0, 0, -1).applyQuaternion(this.q); o.vx = clamp(v1.x / (Math.hypot(v1.x, v1.z) || 1), -.45, .45); } P.set(clamp(C.x - o.vx * back, -7, 7), up, Math.min(13.6, C.z + Math.sqrt(1 - o.vx * o.vx) * back)); } // a ball that came off our hands may go anywhere: the camera slides along beside it without turning
        L.set(C.x, clamp(C.y ?? .7, .55, 1.6), C.z); this.wy = -.17 - tall * .04; this.wf = 53; this.k = t < .5 ? 9.5 : 5; turn = 1.9; if (live && m.beat?.kind === 'recv' && !m.beat.done) { v1.set(C.x, C.y ?? .7, C.z).project(this.cam); const off = v1.z > 1 ? 1 : Math.max(Math.abs(v1.x) - .52, -.50 - v1.y, v1.x > .1 ? (v1.x - .1) * .8 + (-.36 - v1.y) : 0); if (off > 0) { const h = Math.min(1, off * 4); this.k = lerp(this.k, 19, h); this.w = Math.max(this.w, this.k * .85); turn = lerp(turn, 3.2, h); } } }, // she must not be dug out from under a button or from beyond the edge: then the camera hurries
      digLow: () => { S.dig(); const D = m.dig, p = D && D.def === 0 && D.b ? D.b.p : o.p; if (p.act.k === 'recv' && p.act.p) o.C = { ...p.act.p }; const C = o.C || (o.C = { ...p }), bt = m.beat, u = o.dn === undefined && bt && bt.kind === 'recv' && !bt.done ? ss(.40, .06, m.realLeft(bt)) : 1; if (u >= 1 || !bt || bt.done) o.dn = 1; if (!o.sd) o.sd = this.p.x > C.x ? 1 : -1; // first find her, then go down to the floor with her
        P.set(lerp(P.x, C.x + o.sd * .65, u), lerp(P.y, .39 + tall * .22, u), lerp(P.z, C.z + 3.65 + tall * .65, u)); L.set(C.x, lerp(L.y, .36, u), C.z); this.wy = lerp(this.wy, -.06 - tall * .08, u); this.wf = 53; this.k = 9; this.wr = o.sd * .06 * u; turn = 1.9; },
      stuff: () => { P.copy(o.P || (o.P = this.p.clone())); P.y += .12 * t; L.set(b.x, Math.max(.4, b.y), b.z); this.wf = 50; this.k = 3.0; },
      pan: () => { P.copy(o.P || (o.P = this.p.clone())); L.set(b.x, Math.max(.6, b.y), b.z); this.wf = 48; this.k = 2.8; }, // stays where it is and turns after the ball
      // --- after a point: our own people celebrate toward us, so the camera simply flies back and finds them ---
      // close pictures are framed from the waist up: fit = how many metres of her height the picture holds
      push: () => { const p = o.p, h = this.ch.get(p).wp[5]; if (o.ca === undefined) o.ca = this.clear(p, o.a ?? .4, 2.6); const u = ss(.5, o.T || 3.6, t), a = o.ca + (o.sw || .22) * (u - .5), R = lerp(3.1, 2.2, u); P.set(p.x + Math.sin(a) * R, lerp(1.18, 1.44, u), p.z + Math.cos(a) * R); this.fit = lerp(1.45, 1.12, u); L.set(h.x, h.y - .60 + this.fit / 2, h.z); this.k = 2.5; this.wr = .03; },
      orb: () => { const p = o.p, h = this.ch.get(p).wp[5]; if (o.ca === undefined) { o.ca = this.clear(p, o.a ?? .5, 2.6); o.d = Math.sin(o.ca) > 0 ? 1 : -1; } const u = ss(.2, 3.9, t), a = o.ca - o.d * (1 - u) * .95 + o.d * .15, R = lerp(2.9, 2.3, u); P.set(p.x + Math.sin(a) * R, lerp(1.25, 1.48, u), p.z + Math.cos(a) * R); this.fit = lerp(1.5, 1.16, u); L.set(h.x, h.y - .60 + this.fit / 2, h.z); this.k = 2.6; this.wr = -o.d * .05 * (1 - u); },
      loHero: () => { const p = o.p, h = this.ch.get(p).wp[5]; if (o.ca === undefined) o.ca = this.clear(p, o.a ?? -.4, 2.2); const a = o.ca + t * .06, R = 2.35 - t * .05; P.set(p.x + Math.sin(a) * R, 1.10 + t * .02, p.z + Math.cos(a) * R); this.fit = 1.38 - t * .05; L.set(h.x, h.y - .60 + this.fit / 2, h.z); this.k = 2.5; this.wr = (Math.sin(o.ca) > 0 ? 1 : -1) * .06; },
      // two hands that meet: on a tall screen over the shoulder of one of them, so that both fit; on a wide one from the side
      five: () => { const A = o.a, B = o.b, K = A.act.k === 'five' && A.act.p, qx = K ? K.x : (A.x + B.x) / 2, qz = K ? K.z : (A.z + B.z) / 2; if (o.ca === undefined) o.ca = this.side(A, B, { x: qx, z: qz }, tall); const u = ss(0, 2.2, t), a = o.ca + (u - .5) * .10, R = lerp(2.9, 2.55, u) + tall * .35; P.set(qx + Math.sin(a) * R, lerp(1.35, 1.52, u), qz + Math.cos(a) * R); this.fit = tall > .4 ? lerp(1.5, 1.36, u) : lerp(1.7, 1.5, u); { const f_ = Math.cos(o.ca - Math.atan2(B.x - A.x, B.z - A.z)) > 0 ? A : B, k_ = tall > .4 ? .34 : 0; L.set(qx + (f_.x - qx) * k_, 2.32 + tall * .11 - this.fit / 2, qz + (f_.z - qz) * k_); } this.k = 3.6; this.wr = -.04; },
      sorry: () => { const p = o.p, h = this.ch.get(p).wp[5]; if (o.ca === undefined) o.ca = this.clear(p, o.a ?? (p.yaw + (p.x > 0 ? -.45 : .45)), 2.4); const a = o.ca - t * .07, R = 2.5 + tall * .5 - t * .13; P.set(p.x + Math.sin(a) * R, 1.22, p.z + Math.cos(a) * R); this.fit = lerp(1.45, 1.15, ss(0, 3.4, t)); L.set(h.x, h.y - .60 + this.fit / 2, h.z); this.k = 2.6; this.wr = .06; },
      // one of the many ways to look at whoever has scored, see joy.js: angles are counted from straight ahead of her
      cel: () => {
        const p = o.p, c = this.ch.get(p), K = o.K, s = c.scale, u = clamp((t + 1.5 / (K.k || 3) * ss(0, .5, t)) / (o.T || 4), 0, 1), D = .0174533, G = (k, d) => { const L_ = K[k]; return L_ === undefined ? d : along(L_, k === 'x' && K.tx || (Array.isArray(L_) && K.t && K.t.length === L_.length ? K.t : null), u, K.e); }, f = p.team ? Math.PI : 0;
        const first = !o.on; if (first) { o.on = 1; o.hy = c.wp[5].y; const last = q => Array.isArray(q) ? q[q.length - 1] : q; let bs = 1e9; for (const m of o.m ? [o.m] : Math.random() < .5 ? [1, -1] : [-1, 1]) { const w = f + m * last(K.a) * D; let d = this.clear(p, w, last(K.r)) - w; d = Math.atan2(Math.sin(d), Math.cos(d)); const e = this.free_ + Math.max(0, Math.abs(d) - .42) * 4; if (e < bs - .25) { bs = e; o.m = m; o.da = clamp(d, -.36, .36); } } } const m_ = o.m;
        const a = f + m_ * G('a', 0) * D + o.da, R = G('r', 2.5) * s, h = c.wp[5]; let ax = h.x, ay = h.y, az = h.z; if (K.at) { const v = K.at.map(q => q === 'hand' ? 1 : 0), w = along(v, K.t, u); const q = c.wp[p.d.lefty ? 10 : 17]; ax = lerp(ax, q.x, w); ay = lerp(ay, Math.max(q.y, ay), w); az = lerp(az, q.z, w); }
        const y = G('y', 1.4) * s + (K.hopk ? (h.y - o.hy) * K.hopk : 0), n = (K.n || 0) * .016, tt = m.rt; P.set(lerp(c.wp[0].x, ax, .5) + Math.sin(a) * R, y, lerp(c.wp[0].z, az, .5) + Math.cos(a) * R); this.fit = G('f', 1.3) * s; const x = G('x', 0) * m_, b_ = G('b', .6) * s; if (c.signs) { // hands that say something stay in the picture
          const lo = ay - b_, D0 = Math.max(.8, Math.hypot(P.x - ax, P.z - az)), sx = Math.cos(a), sz = -Math.sin(a), fx_ = Math.sin(a), fz_ = Math.cos(a), asp = this.cam.aspect; let need = 0; for (const b of [10, 17]) { const q = c.wp[b], w = ss(lo - .02, lo + .10, q.y); if (w <= 0) continue; const dx = q.x - ax, dz = q.z - az, k = D0 / Math.max(.5, D0 - dx * fx_ - dz * fz_); need = Math.max(need, w * (Math.abs(dx * sx + dz * sz) + .075 + Math.abs(x)) * k * 2 / asp, w * ((q.y - lo) * k + .12)); }
          need = Math.min(need, Math.max(1.52 * s, this.fit * 1.12)); const F0 = Math.max(this.fit, need); if (first || o.hf === undefined) o.hf = F0 / this.fit; else o.hf += (F0 / this.fit - o.hf) * (1 - Math.exp(-dt * (F0 / this.fit > o.hf ? 6 : 1.6))); this.fit *= Math.max(1, o.hf); }
        L.set(ax + Math.cos(a) * x, ay - b_ + this.fit / 2, az - Math.sin(a) * x); if (n) { P.x += Math.sin(tt * 2.3) * n + Math.sin(tt * 5.1) * n * .4; P.y += Math.sin(tt * 2.9 + 1) * n; L.x += Math.sin(tt * 3.7 + 2) * n * .8; L.y += Math.sin(tt * 4.3) * n * .7; }
        this.wr = m_ * G('o', 0); this.k = K.k || 3; if (!K.cut) this.k = lerp(5.6, this.k, ss(.5, 1.5, t)); this.lead(p, P, L); P.x = clamp(P.x, -9.6, 9.6); P.z = clamp(P.z, -15, 15); turn = K.turn || 2; if (first && (K.cut || this.blind(P, L, p))) { this.cutNow = true; this.fade = true; this.cuts++; }
      },
      // the whole group: the same idea around a place on the floor (or around someone who runs)
      grp: () => {
        const K = o.K, m_ = o.m || 1, u = clamp((t + 1.8 / (K.k || 3) * ss(0, .4, t)) / (o.T || 3.2), 0, 1), D = .0174533, G = (k, d) => { const L_ = K[k]; return L_ === undefined ? d : along(L_, Array.isArray(L_) && K.t && K.t.length === L_.length ? K.t : null, u, K.e); }, f = o.face || 0; const first = !o.on; o.on = 1; const wide = this.cam.aspect > 1 ? .78 : 1;
        const q = K.follow ? this.ch.get(o.p).wp[0] : o.c, a = f + m_ * G('a', 0) * D, R = G('r', 3.5), sx = m_ * G('sx', 0), sz = G('sz', 0), cx = q.x + sx, cz = q.z + sz * (f ? -1 : 1); P.set(clamp(cx + Math.sin(a) * R, -9.6, 9.6), G('y', 1.3), clamp(cz + Math.cos(a) * R, -15, 15)); L.set(cx, G('l', 1.2), cz); if (K.fov) { this.fit = 0; this.wf = G('fov', 60); } else this.fit = G('f', 2.4) * wide;
        // Frame the hands and all six faces on the plane of the huddle.
        // Keep this lens independent of the portrait court-width correction.
        if (K.up) this.fit = Math.max(1.35, .97 / this.cam.aspect);
        this.wr = m_ * G('o', 0); this.k = K.k || 3; if (!K.cut) this.k = Math.max(this.k, lerp(5.2, this.k, ss(.45, 1.3, t))); turn = K.turn || 2; if (K.follow) this.lead(o.p, P, L); if (first && (K.cut || this.blind(P, L, null))) { this.cutNow = true; this.fade = true; this.cuts++; }
      },
      hero: () => { const p = o.p, R = 2.55 + tall * .5, f = p.team ? Math.PI : 0; if (o.ca === undefined) o.ca = this.clear(p, o.a ?? .5, R); const a = o.ca + t * .22; const y = this.ch.get(p)?.wp[3].y ?? 1.3; P.set(p.x + Math.sin(a + f * 0) * R, .95 + t * .12, p.z + Math.cos(a) * R); L.set(p.x, y + .12, p.z); this.wf = 40; this.k = 3; this.wr = -.05; },
      win: () => { const p = o.p, L_ = this.cam.aspect > 1; if (o.ca === undefined) o.ca = this.clear(p, o.w ? .5 : Math.PI + .5, 3.0); const a = o.ca + Math.sin(t * .35) * .18, sx = Math.cos(a), sz = -Math.sin(a), y = (this.ch.get(p)?.wp[3].y ?? 1.3); P.set(p.x + Math.sin(a) * 2.9, 1.05, p.z + Math.cos(a) * 2.9); L.set(p.x - sx * (L_ ? .72 : 0), y + (L_ ? .02 : -.42), p.z - sz * (L_ ? .72 : 0)); this.wf = 42; this.k = 2.6; this.wr = -.04; },
      face: () => { const p = o.p, c = this.ch.get(p), h = c.wp[5], y = p.yaw + (o.a ?? .35); P.set(h.x + Math.sin(y) * 1.25, h.y + .06, h.z + Math.cos(y) * 1.25); L.set(h.x, h.y + .13, h.z); this.wf = 30; this.k = 4; },
      team: () => { const p = o.p, f = p.team ? Math.PI : 0; if (o.a0 === undefined) { o.a0 = f + (p.x > 0 ? -.34 : .34); o.s = p.x > 0 ? 1 : -1; } const a = o.a0 + o.s * t * .13, R = 3.55 + tall * .9 - ss(0, 2, t) * .35 - t * .05, c = m.heroAt || p; P.set(c.x + Math.sin(a) * R, 1.62 + tall * .15, c.z + Math.cos(a) * R); L.set(c.x, 1.28, c.z); this.wf = 46; this.k = 2.4; },
      orbit: () => { const a = this.m.rt * .11; P.set(Math.sin(a) * 13.2, 3.6 + Math.sin(a * 1.7) * 1.2 + tall * 1.5, Math.cos(a) * 14.4); L.set(this.bx * .3, 1.6, this.bz * .2); this.wf = 46; this.k = 2.2; },
      line: () => {
        // The players face each other. Walk along the net side of
        // our line, leading the spring by a fraction of a name call.
        const q=clamp(t/o.T,0,1)*o.n;
        const i=Math.min(o.n-1,Math.floor(q)), f=q-i;
        const x=o.x0+(i+(i+1<o.n ? ss(.47,.99,f) : 0))*o.dx;
        P.set(x+lerp(.53,.22,tall),1.44,o.z-2.25-tall*.48);
        L.set(x+(1-tall)*.21,1.37-.12*tall,o.z);
        this.wf=35;
        this.k=10;
        this.wr=.015;
      },
      free: () => { if (o.fn) o.fn(P, L, this, t); },
    }; (S[this.name] || S.rally)(); this.glide(dt,P,L); this.ride(tall);
    if(m.serviceBeat && this.serviceShot?.beat!==m.serviceBeat && !this.free &&
       !this.only && !reduceMotion())this.cutNow=this.fade=true;
    { const F = this.fx.panelUp?.(2); this.pw = (this.pw || 0) + ((F && F.tag && tall > .5 && LIVE.has(this.name) ? 1 : 0) - (this.pw || 0)) * (1 - Math.exp(-dt * 7)); if (this.pw > .01) this.wy = lerp(this.wy, Math.min(this.wy, .17), this.pw); }
    // portrait phones get a taller lens so the width of the court still fits
    const need = clamp(1.42 / this.cam.aspect, 1, 1.9), f0 = 2 * Math.atan(Math.tan(this.wf * Math.PI / 360) * lerp(1, need, .62)) * 180 / Math.PI, fv = this.fit ? 2 * Math.atan(this.fit / 2 / Math.max(.8, P.distanceTo(L))) * 57.2958 : f0;
    // A signature swing can switch the underlying shot to its flight
    // preset. Stay on the current rail and never signal a screen cut.
    const rolling=this.coverage?.started && this.coverage.rally===m.rally &&
      (m.state==='pass' || m.state==='set') && !this.free && !this.court &&
      (!this.only || this.only==='square') && (LIVE.has(this.name) || this.o.flight) &&
      !reduceMotion();
    if(rolling)this.join=this.cutNow=this.fade=false;
    if (this.join) { this.join = false; if (!this.cutNow) { v1.copy(L).sub(P).normalize(); v2.set(0, 0, -1).applyQuaternion(this.q); const an = v1.angleTo(v2), d = P.distanceTo(this.p); if (an > 1.05 || d > 17) { this.fade = true; this.cutNow = true; this.cuts++; } } } // too far around: fade over instead of flying there
    if (this.cutNow) { this.fx.cut = true; this.p.copy(P); this.l.copy(L); this.pv.set(0, 0, 0); this.lv.set(0, 0, 0); if (this.slip) { const q = this.slip, n = .55, w = this.k * .9; this.p.addScaledVector(q, -n); this.pv.copy(q).multiplyScalar(n * w * .7); this.l.addScaledVector(q, -n * .75); this.lv.copy(q).multiplyScalar(n * .75 * w * .7); } if (this.run) { const r = this.run, q = 2 / this.k, e = q / 1.35; this.pv.set(r.vx, 0, r.vz); this.lv.copy(this.pv); this.p.x -= r.vx * q; this.p.z -= r.vz * q; this.l.x -= r.vx * e; this.l.z -= r.vz * e; } if (this.slip) { this.pv.addScaledVector(this.slip, 0); this.slip = null; } this.f = fv; this.fv = 0; this.roll = this.wr; this.ax = this.wx; this.ay = this.wy; this.w = this.k; }
    else { this.w += (this.k - this.w) * (1 - Math.exp(-dt * 9)); follow(this.p, this.pv, P, this.w, dt); follow(this.l, this.lv, L, this.w * 1.35, dt); const w = this.w * .9, e = Math.exp(-w * dt), d = this.f - fv, c = this.fv + w * d; this.f = fv + (d + c * dt) * e; this.fv = (this.fv - w * c * dt) * e; const a = 1 - Math.exp(-w * dt); this.roll += (this.wr - this.roll) * a; this.ax += (this.wx - this.ax) * a; this.ay += (this.wy - this.ay) * a; }
    // Impact belongs to the ball, the ink and the controls. Project
    // the actual camera rail, even during a freeze or a landing.
    const c=this.cam;
    c.position.copy(this.p);
    if(this.name!=='grp' || !o.K.up)c.position.y=Math.max(.14,c.position.y);
    c.fov=clamp(this.f,12,104);
    // look so that the focus sits at its place in the picture, and never turn faster than an eye can follow
    v3_.copy(this.l).sub(c.position); if (v3_.lengthSq() < 1e-6) v3_.set(0, 0, -1); m4.lookAt(c.position, this.l, UP); qA.setFromRotationMatrix(m4); const tv = Math.tan(c.fov * Math.PI / 360), th = tv * c.aspect; qA.multiply(qB.setFromAxisAngle(AY, Math.atan(this.ax * th))).multiply(qB.setFromAxisAngle(AX, -Math.atan(this.ay * tv))).multiply(qB.setFromAxisAngle(AZ, this.roll));
    const cut=this.cutNow;
    if (this.cutNow) { this.q.copy(qA); this.cutNow = false; } else { const an = this.q.angleTo(qA), mx = turn * Math.max(dt, 1e-4); if (an > mx) this.q.slerp(qA, mx / an); else this.q.copy(qA); } c.quaternion.copy(this.q);
    { const Z = this.zo || 0, on = LIVE.has(this.name) && m.beat && !m.beat.done; v1.copy(this.wl).sub(c.position).applyQuaternion(qB.copy(this.q).invert()); let need = 0; if (on && v1.z < -.5) { const x = Math.abs(v1.x / v1.z) / c.aspect / .82, y = Math.abs(v1.y / v1.z) / .86; need = clamp(Math.atan(Math.max(x, y)) * 114.6 - c.fov, 0, 30); } this.zo = need > Z ? Z + Math.min((need - Z) * (1 - Math.exp(-dt * 13)), 130 * dt) : need + (Z - need) * Math.exp(-4.5 * dt); if (this.zo > .05) c.fov = clamp(c.fov + this.zo, 12, 104); } // whoever has lost sight of the ball opens the lens until it is found
    this.netClose=0;
    this.sight=this.subject=null;
    if(this.name==='impact' && o.entry)this.subject=o.defender || o.guide;
    let court=false;
    if(rolling){
      // No need to aim a second set of moving close-ups underneath
      // this take. Keep actor selection and public timing marks live.
      this.serviceShot=this.service=this.inbound=this.handView=null;
      this.rise=this.chase=this.duel=this.relay=this.flight=null;
      c.userData.approach=null;
      this.mark=this.cueMark();
      this.rallyFrame(dt,tall,displayBall || b,true);
      this.broadcast(dt,tall,displayBall || b);
    }else{
      court=this.contactView(dt,cut,tall,displayBall);
    }
    c.userData.aperture=this.name==='line' || m.state==='point' ? .79 : .48+.62*this.netClose;
    if(this.name==='line' && this.t<0)this.arrivalFrame(c);
    else if(!court)this.netView(c);
    if(this.name==='impact' && o.ease){
      c.userData.bend=o.bend*(1-ss(0,.44,t));
      if(t<.24){
        // Only cover the first bounce. A loose ball should not tow
        // the viewer away from a missed save and into the stands.
        const rebound=displayBall || b;
        const keep=1-ss(.1,.24,t);
        v1.set(o.q.x,.20,o.q.z).lerp(rebound,keep);
        this.fitRally(v1,null,Math.min(dt,.07));
      }
    }
    if(this.sideOfPlay || this.name==='impact' && o.ease){
      // The horizon stays level even between steeply different sightlines.
      // Slerping upright views alone can roll the image by several degrees.
      this.level();
      if(this.track)this.track.q.copy(c.quaternion);
    }
    this.setView(dt,tall,displayBall || b); this.airView(dt,tall,displayBall || b); this.saveView(dt,tall,displayBall || b);
    if(this.heat && !this.heat(c,dt))this.heat=null; // heat.js: the lens of a great moment
    // The old camera no longer sees the same players once teams reset.
    if(this.heldPicture){
      this.fade=false;
      this.heldPicture=false;
    }
    c.updateProjectionMatrix(); c.updateMatrixWorld();
  }

  // The two moments that have to be read. Ours in the air: from behind her shoulder and a head above the tape you see her arm, their hands with the
  // gaps between them, and the floor behind. Theirs in the air: over the heads of our own wall straight at her, big enough to see which way her
  // shoulders turn. The place is fixed when it starts; only the way there is travelled.
  airView(dt,tall,b){
    const {m,cam:c}=this, h=m.hit, ours=h && h.p.team===0, able=m.human===0 && h && !h.float && !this.free && (!this.only || this.only==='square') && !m.over && (m.state==='set' || m.state==='toss') && !m.opt?.drill;
    const live=able && (ours ? h.p.air || h.zero : h.opt!=='SV' && h.opt!=='D' && (m.cv || m.t>h.tj-.24));
    if(live && this.air?.hit!==h) this.air={hit:h,w:this.air?.w||0,wv:this.air?.wv||0,ours,serve:h.opt==='SV'};
    const A=this.air; if(!A)return;
    const on=live || m.freeze>0 && A.ours && A.w>.5 && m.lastTouch===A.hit.p; this.ease(A,on?1:0,on?A.ours?13:6.5:A.ours?8:13,dt); if(!on && A.w<.004 || m.state==='point' && A.w<.3){this.air=null;return;}
    const C=A.hit.pc, eye=v1, at=v2; let f;
    if(!A.ours){ const x=C.x; eye.set(x*.80,2.72+.34*tall,3.35+.95*tall); at.set(x*.97,NET-.02,C.z); f=lerp(38,54,tall); }
    else if(A.serve){ eye.set(C.x*.9+(A.hit.p.d.lefty?-.62:.62),2.62+.35*tall,C.z+3.05+.75*tall); at.set(C.x*.72,lerp(2.98,2.40,tall),C.z-4.2); f=lerp(52,64,tall); }
    else { const deep=ss(1.4,2.1,Math.abs(C.z)); eye.set(C.x*.93+(A.hit.p.d.lefty?.34:-.34)*(Math.abs(C.x)>1.7?1:.6),NET+.98+.24*tall,C.z+2.75+.80*tall-.35*deep); at.set(C.x*.86,NET-.42-.12*tall,-1.15); f=lerp(47,64,tall); }
    // The palm goes into the ball: the lens is pulled in along her arm for as long as the world stands still, and lets go with the ball.
    const I=m.attackInfo, blow=A.ours && !A.serve && m.freeze>.03 && I && I.p===A.hit.p && I.kind==='spike' && I.hg==='p' && !I.art && !reduceMotion(); A.hot=A.hot||{w:0}; this.ease(A.hot,blow?1:0,blow?13:11,dt);
    if(A.hot.w>.002){ const q=A.hot.w, hd=A.hit.p.d.lefty?-1:1; if(blow || !A.ball)A.ball=(A.ball||V()).copy(b); const B=A.ball; v3_.set(B.x+hd*.80,B.y-.30,B.z+.86+.10*tall); eye.lerp(v3_,q); v3_.set(B.x-hd*.13,B.y-.10,B.z+.02); at.lerp(v3_,q); f=lerp(f,lerp(36,58,tall),q); A.w=Math.max(A.w,q); }
    const w=A.w; m4.lookAt(eye,at,UP); qA.setFromRotationMatrix(m4); c.position.lerp(eye,w); c.quaternion.slerp(qA,w); c.fov=lerp(c.fov,f,w);
    if(on && A.hot.w<.01){ v3_.set(b.x,b.y+BALL_R,b.z).sub(c.position).applyQuaternion(qB.copy(c.quaternion).invert()); if(v3_.z<-.4){ const y=Math.atan(v3_.y/-v3_.z)*57.3+2.5, half=c.fov/2; if(y>half)c.fov+=clamp(y-half,0,A.ours?14:9)*2*(A.serve?1:w); } } // the set may still hang above the picture
  }
  // Our setter is under the ball: from the back court at eye height, near enough to know the faces. When the ball has left her hands the lens goes along with the one who runs up for it.
  setView(dt,tall,b){
    const {m,cam:c}=this, pl=m.setPlan, h=m.hit, run=m.state==='set' && h && h.p.team===0 && h.opt!=='D' && h.opt!=='SV' && !h.zero, up=run && h.p.air, live=m.human===0 && !this.free && (!this.only || this.only==='square') && !m.over && (!m.drill || m.drill.kind==='set') && (m.state==='pass' && pl && pl.i===0 && !pl.choice || run && !up);
    const T=v3_, U=v1; if(live && !this.set_){ this.set_={w:0,wv:0,e:V(),a:V(),f:0,new:true}; } const A=this.set_; if(!A)return; const on=live || up && A.w>.3 || m.freeze>0 && A.w>.5; this.ease(A,on?1:0,on?6.5:7,dt); if(!on && A.w<.004 || m.state==='point' && A.w<.25){this.set_=null;return;}
    if(live){ if(run){ const x=h.pc.x; U.set(x*.80,2.95+.25*tall,Math.max(h.p.z,h.pc.z)+4.3+1.4*tall); T.set(x*.90,2.25,h.pc.z); } else { const P=pl.tgt; U.set(P.x*.55,2.75+.30*tall,P.z+5.6+1.8*tall); T.set(P.x*.72,2.30,P.z-.6); }
      if(A.new){A.new=false; A.e.copy(U); A.a.copy(T);} else { const k=1-Math.exp(-dt*(run?5.5:9)); A.e.lerp(U,k); A.a.lerp(T,k); } }
    const w=A.w; m4.lookAt(A.e,A.a,UP); qA.setFromRotationMatrix(m4); let f=lerp(48,60,tall); v3_.set(b.x,b.y+BALL_R,b.z).sub(A.e).applyQuaternion(qB.copy(qA).invert()); if(v3_.z<-.4){ const y=Math.atan(v3_.y/-v3_.z)*114.6+6; A.f+=(clamp(y-f,0,22)-A.f)*(1-Math.exp(-dt*9)); } f+=A.f;
    c.position.lerp(A.e,w); c.quaternion.slerp(qA,w); c.fov=lerp(c.fov,f,w);
  }
  // how much of a view is mixed in: starts softly, arrives softly
  ease(A,to,k,dt){ const d=A.w-to, c=(A.wv||0)+k*d, e=Math.exp(-k*dt); A.w=clamp(to+(d+c*dt)*e,0,1); A.wv=((A.wv||0)-k*c*dt)*e; }
  // The ball is coming to one of ours: always from behind her, so that she, the ball and the way it takes stay in the picture together.
  saveView(dt,tall,b){
    const {m,cam:c}=this, bt=m.beat, live=m.human===0 && bt && !bt.done && bt.kind==='recv' && bt.who?.act.p && !this.free && (!this.only || this.only==='square') && !this.air?.live, dig=m.drill?.kind==='dig';
    if(live && this.save?.bt!==bt) this.save={bt,p:bt.who,P:V().copy(bt.who.act.p),w:this.save?.w||0,wv:this.save?.wv||0,side:dig?0:Math.sign(b.x-bt.who.act.p.x)||1,e:this.save?.e,a:this.save?.a};
    const A=this.save; if(!A)return; const on=live || dig || m.freeze>0 && m.state!=='point' && A.w>.5 && m.lastTouch===A.p; if(live)A.P.copy(bt.who.act.p);
    const near=live ? ss(1.15,.55,m.lesson?.first ? bt.ideal-m.t : m.realLeft(bt)) : 0; this.ease(A,on?dig?1:live?near:A.w:0,on?dig?6:13:7.5,dt); if(!on && A.w<.004 || m.state==='point' && A.w<.25){this.save=null;return;}
    const P=A.P, eye=v1, at=v2, k=Math.min(1,Math.hypot(b.x-P.x,b.z-P.z)/9); eye.set(lerp(P.x,A.p.x,.35)*.94-A.side*.55,2.28+.52*tall,Math.min(12.4,Math.max(P.z,A.p.z)+3.15+1.0*tall)); at.copy(P); at.y=.95; at.lerp(b,.20+.18*k);
    if(dig){ const j=1-Math.exp(-dt*6); if(!live){at.set(P.x*.6,1.7,P.z-4);} at.y=Math.min(at.y,2.6); if(!A.e){A.e=eye.clone();A.a=at.clone();} eye.copy(A.e.lerp(eye,j)); at.copy(A.a.lerp(at,j)); }
    const w=A.w; m4.lookAt(eye,at,UP); qA.setFromRotationMatrix(m4); c.position.lerp(eye,w); c.quaternion.slerp(qA,w); let f=lerp(46,60,tall);
    v3_.set(b.x,b.y,b.z).sub(eye).applyQuaternion(qB.copy(qA).invert()); if(v3_.z<-.3){ const y=Math.atan(Math.abs(v3_.y)/-v3_.z)*114.6+8, x=2*Math.atan(Math.abs(v3_.x)/-v3_.z/c.aspect*1.18)*57.3; f=clamp(Math.max(f,y,x),f,f+26); } c.fov=lerp(c.fov,f,w);
  }
  contactView(dt,cut,tall,displayBall){
    const {m,cam:c}=this,b=m.ball;
    this.attackFrame(dt,tall,displayBall);
    this.mark=null;
    this.readNet(dt,tall,displayBall || b);
    if (this.rise && m.hit===this.rise.hit) this.rise.lens=c.fov;
    this.serveFrame(dt,tall);
    this.zoom(dt);
    this.followPlay(tall,displayBall || b);
    this.walkWithBall(tall,displayBall || b);
    this.receiveServe(tall,displayBall || b);
    this.rallyFrame(dt,tall,displayBall || b);
    const court=this.courtView(dt,tall,displayBall || b);
    if(!court && !this.serviceView(dt,cut,tall,displayBall || b) &&
       !this.broadcast(dt,tall,displayBall || b))
      this.continuity(dt,cut,displayBall || b);
    return court;
  }
  // Look past the inside shoulder of the wall. Lock the side at takeoff,
  // never when the middle blocker crosses the other player's lane.
  contestView(w,h,shot,step,b,guard,roof){
    const m=this.m;
    if (m.state!=='set' || guard || b.z>.05 || (h && (!h.p.team || h.opt==='SV' || h.opt==='D'))) {
      w.contest=null;
      return null;
    }
    let a=w.contest;
    if(h && a?.play!==h){
      a=w.contest=null;
      const blockers=m.blk?.list || [];
      let count=0, inside=0;
      const C=h.pc;
      const sign=Math.abs(C.x)>1 ? -Math.sign(C.x) : Math.sign(this.track.eye.x-C.x)||1;
      for(const p of blockers){
        if(p.team || !p.air || p.act?.k!=='blk' || Math.abs(p.x-C.x)>1.82)continue;
        count++;
        const at=p.x+(p.vx||0)*clamp(h.th-m.t,0,.32);
        inside=Math.max(inside,sign*(at-C.x));
      }
      if(!count || h.th-m.t>.47 || h.th-m.t<.04)return null;
      // A deeper set already separates the attacking arm and the wall.
      // With a tight set, move farther along the tape to see between them.
      const pair=count>1, z=pair?4.10:4.35;
      const width=.44+clamp(inside,0,.57);
      const slide=clamp(width*(z-C.z)/(.32-C.z),pair?2.94:2.12,pair?4.16:3.14);
      // Leave the attacking eyes clear of the tape at full extension.
      // The farther off the net she jumps, the higher the required eye.
      const y=clamp(1.73+.33*(-C.z-.8)+1.3*(2.95-C.y),1.51,2.08);
      a=w.contest={play:h,weight:0,sign,eye:V(C.x+sign*slide,y,z),
        aim:V(),gain:pair?1:.78,hold:false};
    }
    if(!a)return null;
    if (!h && (shot?.p!==a.play.p || shot.t<a.play.th-.18 || (!roof && m.offBlock))) {
      w.contest=null;
      return null;
    }
    const c=a.play.pc;
    a.hold=!h && !roof && (m.freeze>0 || b.z<-.27 && m.t-shot.t<.035);
    // If the ball beats the block, leave on the first moving frame.
    // The reaction and the landing of a stuff stay on the attacking side.
    if(!h && !roof && !a.hold)return null;
    const strength=roof ? 1-ss(.46,2.35,-b.z)*.71 : 1;
    a.weight+=(strength*a.gain-a.weight)*(1-Math.exp(-step*9));
    a.aim.set(c.x+a.sign*.06,NET+.03,.13);
    if(roof){
      const fall=ss(.15,1.85,-b.z);
      a.aim.lerp(b,fall);
      // While the hands absorb the impact, start rising over the
      // covering players. A straight roof barely travels along z.
      const low=ss(2.67,.4,b.y);
      a.eye.y=lerp(a.eye.y,4.87,1-Math.exp(-step*(2.65+low*3)));
      a.aim.lerp(b,low);
    }
    return a;
  }

  // A live hold commits to the striking shoulder, even on a covered
  // quick. Read the hand in front of us, never the eventual landing.
  chargedView(w,h,shot,cue,drive,step,tall,b){
    const m=this.m;
    if(m.state==='pass' || (h && (h.p.team || h.tip || h.opt==='D'))){
      w.bow=null;
      return null;
    }
    const charging=h && (h.charge || (cue?.kind==='hit' && cue.who===h.p && cue.load));
    if(h && h!==w.bow?.hit){
      w.bow=charging ? {hit:h,side:h.p.d?.lefty ? -1 : 1,w:0,at:V(),eye:V()} : null;
    }
    const bow=w.bow;
    if(!bow)return null;
    // A spike and a roof can resolve in one update. The display
    // still shows the attacking hand before the ball reaches the wall.
    const palm=b.contact && b.impact==='attack' && b.charge>0;
    const out=!h && shot?.p===bow.hit.p && (shot.kind==='spike' || palm) &&
      shot.t>=bow.hit.th-.18 && bow.hit.charge>0;
    // The match clock stays put for the last displayed contact even
    // when the real-time countdown has just crossed zero. Drive the
    // departure from the moving ball, never the wall clock alone.
    if(out && bow.meet==null && (m.freeze>0 || b.contact || this.fx.holdImpact))
      bow.meet=m.t;
    const strike=out && (palm || !m.offBlock && m.t===bow.meet);
    const k=charging ? ss(.026,.75,charging)*ss(.43,.13,h.th-m.t) :
      strike ? ss(.08,1,bow.hit.charge) : 0;
    bow.w+=(k-bow.w)*(1-Math.exp(-step*(k>bow.w?12:10)));
    if(bow.w<.001){
      if(!h && !k)w.bow=null;
      return null;
    }
    // Hold the contact at the centre during a signature orbit. Its
    // handoff starts when the base camera is in control again.
    if(out && !strike && !this.fx.holdImpact && bow.launch==null)bow.launch=m.rt;
    const elapsed=out && bow.launch!=null ? m.rt-bow.launch : 0;
    bow.brake=strike ? ss(.16,.89,bow.w) : 0;
    bow.lead=out && bow.launch!=null ? ss(.57,.35,elapsed) : 0;
    const C=bow.hit.pc, side=bow.side;
    // Tilt up past the playing arm. Keep the tape and defending
    // fingertips behind the contact, and the elbow below it.
    const base=side*lerp(1.34,1.02,tall);
    // The outgoing line only exists once the strike has been judged.
    const advance=out ? ss(0,.147,elapsed) : 0;
    const slope=advance ? clamp(-(m.ball.vx||0)/Math.max(5,-m.ball.vz||0),-.82,.82) : 0;
    // A sharp cross can go almost parallel to the net. Crossing
    // behind the hand too early makes the ball outrun the pan.
    const lateral=advance ? ss(8,17,Math.abs(m.ball.vx||0)) : 0;
    const pin=lerp(base,clamp(2.6*slope,-1.92,1.92),advance*(1-.87*lateral));
    bow.eye.set(C.x+pin,C.y-1.12+.89*advance,C.z+2.61+(.87+1.66*lateral)*advance);
    const head=this.ch.get(bow.hit.p)?.wp[5];
    bow.at.copy(b);
    if(head){
      bow.at.lerp(head,.47);
      // Leave room just ahead of the hand for a one-frame deflection.
      bow.at.x=lerp(bow.at.x,b.x,.35*tall);
    }else bow.at.y-=.25;
    bow.at.y-=.19;
    // Anticipate the lateral part of the committed flight without
    // forcing the camera to reverse on a glancing block.
    if (advance && drive) {
      bow.at.x+=advance*clamp((m.ball.vx||0)*.046,-.78,.78);
      bow.at.z+=advance*clamp((m.ball.vz||0)*.044,-1.2,0);
      bow.at.y-=.06*advance;
    }
    return bow;
  }

  // First reception hands the same eye and lens to the broadcast view.
  // Hold a side of the centre line through the build-up. Borrow distance,
  // not roll or a cut, for a visible opening in the block.
  broadcast(dt,tall,b) {
    const {cam,m,sideOfPlay:view}=this;
    if (!view || !this.track || this.free || this.court || m.drill || m.opt?.drill ||
        m.human!==0 || reduceMotion() || (this.only && this.only!=='square') ||
        !['pass','set'].includes(m.state)) {
      this.coverage=null;
      return false;
    }
    const a=this.track;
    const w=this.coverage?.rally===m.rally ? this.coverage :
      (this.coverage={rally:m.rally,begin:m.rt,eye:V(),vel:V(),look:V(),aim:V(),
        pan:V(),ball:V(),axis:V(),heading:new THREE.Quaternion(),bump:0,energy:0,
        bend:cam.userData.bend||0,half:view.team});
    if(m.rt-w.begin<.10)return false;
    const step=clamp(dt,0,.07);
    const shot=m.attackInfo, h=m.hit, accent=this.accent;
    const setup=m.state==='pass', setting=setup && m.setPlan?.i===view.team;
    const path=m.ball.path;
    const released=!setup && !h && shot && !shot.serve && shot.t<=m.t && path &&
      Math.abs(path.t0-shot.t)<.04;
    const drive=released && shot.kind==='spike';
    const placed=released && (drive || shot.kind==='tip' || shot.kind==='roll');
    const target=this.mark, cue=m.beat && !m.beat.done ? m.beat : null;
    const face=accent && this.ch.get(accent.p)?.wp[5];
    const touch=face && accent.p.on && accent.age<.48 ? 1-ss(.13,.48,accent.age) : 0;
    if (!w.started) {
      w.started=true;
      w.look.set(0,0,-Math.max(2.8,a.eye.distanceTo(w.ball.copy(b))))
        .applyQuaternion(a.q).add(a.eye);
      if (a.motion) w.vel.copy(a.motion).clampLength(0,4);
    }
    // Read the current front row as the setter releases. A lone hand,
    // a late close and a seam are opportunities, never guaranteed kills.
    if (h && h!==w.play) {
      w.play=h;
      const x=h.pc.x;
      const wall=m.blk?.list || [];
      const hands=wall.filter(p=>p.on && Math.abs(p.x-x)<1.27);
      const seam=h.wall==='seam' || wall.length>=2 &&
        Math.abs(wall[0].x-wall[1].x)>1.67 && hands.length<2;
      const open=(!hands.length && h.th-m.t<.64) || !wall.length;
      w.chance=open ? .97 : seam ? .85 : hands.length===1 ? .47 : .18;
      w.bias=(x>0 ? -1 : 1)*(h.p.d?.lefty ? -.48 : .75);
    }
    if (h) {
      const left=h.th-m.t;
      const open=m.blk?.list?.filter(p=>p.on && Math.abs(p.x-h.pc.x)<1.05).length;
      if(left<.37 && open===0)w.chance=1;
      if(left<.37 && open>=2 && h.wall!=='seam')w.chance=.05;
    }
    // Only use an outgoing line after the ball is actually released. No
    // read of a hidden aim or a dig result while a player can still steer.
    if (released && shot!==w.departure) {
      w.departure=shot;
      w.impact=m.rt;
      w.open=0;
      if(placed && b.y>1.7 && Math.abs(path.v0.z)>1){
        const fall=path.tDown(BALL_R);
        const {x,z}=path.at(fall,w.axis);
        let margin=5;
        for(const p of m.players)if(p.on && p.team!==shot.p.team)
          margin=Math.min(margin,Math.hypot(x-p.x,z-p.z));
        if(Math.abs(x)<4.65 && Math.abs(z)<9.3 && z*shot.p.s<0)
          w.open=ss(1.4,2.62,margin);
      }
    }
    // Keep the setter, runner and blocking line together until the
    // approach is visible. A live cue may enter from the side.
    const pre=h ? ss(1.06,.15,h.th-m.t) : 0;
    const read=h && cue && target && (cue.kind==='jump' || cue.kind==='block' || cue.kind==='gamble');
    const allow=read ? .42+.58*ss(.32,0,cue.ideal-m.t) : 1;
    const home=h && !h.p.team;
    const big=h && (m.matchPoint?.()===h.p.team || h.charge>.84 || cue?.load>.87);
    const since=placed ? m.rt-w.impact : 10;
    const finish=drive && shot.p.team===view.team ? 1-ss(.10,.41,since) : 0;
    const chance=Math.min(1,(w.chance||0)*(big ? 1.18 : 1));
    // The seam may close, or a defended swing can find bare floor.
    // Hand the move to the landing half. Keep an incoming receive wide
    // so both the defender and the timing ring remain in frame.
    const opening=placed ? (w.open||0)*(1-ss(.68,1.3,since)) : 0;
    const driveIn=opening*(shot?.p.team===0 ? 1 : .36);
    const push=h ? pre*chance*allow : Math.max(driveIn,finish*chance*.95);
    w.bump+=((touch||0)-w.bump)*(1-Math.exp(-step*7));
    w.energy+=(push-w.energy)*(1-Math.exp(-step*(push>w.energy?5:3.6)));
    w.half+=(view.team-w.half)*(1-Math.exp(-step*4.1));
    const far=w.half, zoom=w.energy;
    const bow=this.chargedView(w,h,shot,cue,drive,step,tall,b);
    const pull=bow?.w || 0;
    const point=h?.pc || (setting && m.setPlan?.tgt) || target;
    const pt=w.ball.copy(b);
    if (point) pt.lerp(point,h ? .50 : .26);
    if (drive && !m.freeze) {
      pt.x+=clamp(m.ball.vx*.092,-1.4,1.4);
      pt.z+=clamp(m.ball.vz*.08,-2.5,2.5);
    }
    const guard=cue?.kind==='recv' && target && view.team===0;
    const depth=ss(2.3,8.2,Math.max(b.z,point?.z||0));
    // A roof goes back to the hitter's court, even though attackInfo.p
    // is still the attacker. The defender is not the next subject.
    const roof=!setup && !h && shot?.kind==='stuff' && shot.p?.team===1;
    const retreat=!setup && !home && !roof && (h || shot?.p.team===1);
    const contest=this.contestView(w,h,shot,step,b,guard,roof);
    const chase=retreat && !h && (released || guard) && !contest?.hold;
    const sx=clamp(pt.x,-5,5);
    const sight=ss(.42,3.84,Math.abs(sx))*sx;
    const rail=w.eye;
    // Keep both teams in one depth axis, with the far camera looking
    // over the white tape. The first two contacts share this dolly.
    rail.set(sight*(.48+.2*tall)+.84*(1-tall)+(w.bias||0)*zoom,
      3.26+.82*tall-.62*far+.67*depth,
      8.24+2.11*tall-(4.85-1.08*tall)*far+depth*3.8);
    // Be on the receiving side before a hard counter has crossed the tape.
    if (retreat) {
      if (chase) rail.z=Math.max(rail.z,11.6+tall);
      else if(h?.p.team) rail.z+=1.22*ss(.61,.05,h.th-m.t);
    }
    const focus=h?.pc || b;
    if (push || zoom) {
      const towards=h ? h.p.team : shot?.p.team;
      const close=focus.z+(towards?3.75:2.95)+.56*tall;
      const aimX=focus.x*.8+(w.bias||0);
      const win=zoom*(chase ? .12 : 1);
      rail.z=lerp(rail.z,Math.min(rail.z,Math.max(towards?2.9:3.42,close)),win);
      const follow=placed && !towards ? ss(-.34,-4.4,b.z) : 0;
      rail.y=lerp(rail.y,towards?1.45:1.52+2.17*follow,win);
      rail.x=lerp(rail.x,aimX,.68*win);
    }
    const wall=contest?.weight || 0;
    if(wall)rail.lerp(contest.eye,wall);
    if(pull)rail.lerp(bow.eye,pull);
    // Take the landing from above the hands on a soft shot, so neither
    // line of blockers has to disappear to show the covering player.
    if(placed && !drive && !shot.p.team) {
      const drop=ss(1.35,-1.42,b.z);
      rail.y=lerp(rail.y,4.93,drop);
      rail.z=lerp(rail.z,Math.max(rail.z,4.48),drop);
    }
    // On a portrait screen the wing can be several metres outside
    // the setter's frame. Share the shot as soon as our flag is up.
    // Never read an opponent's choice or call a setter decision here.
    const pl=setting && !view.team && m.setPlan;
    const call=pl && (pl.choice || pl.pre || pl.steering || pl.suggested);
    const route=call && (m.setRoute ? m.setRoute(pl,call) : call);
    const option=route && pl.opt?.[route];
    const jumping=home && read && cue.kind==='jump' && h.opt!=='SV';
    const partner=jumping ? h.p : option?.ok && !pl.none && !pl.mix && option.p;
    const runner=partner && this.ch.get(partner)?.wp?.[0];
    const passTo=pl?.tgt || b;
    const spread=runner ? Math.abs(passTo.x-runner.x) : 0;
    const lead=runner ? (jumping ? 1 : ss(1.43,.64,pl.ts-m.t)) : 0;
    const narrowShot=ss(1.56,.44,cam.aspect);
    const cross=lead*ss(1.1,5.3,spread);
    if(cross) {
      // Hold room for the first strides. As the ball moves across,
      // return the extra space to the jump without a second camera move.
      rail.z+=(1.26+.82*narrowShot)*cross;
      rail.x=lerp(rail.x,.43*runner.x+.57*passTo.x,.64*cross);
    }
    // The stick can still switch pins at release. Measure the two
    // available wings from their actual positions, not the end of the
    // set. Only back up when the width will not fit a portrait frame.
    const pins=pl && !pl.none && !pl.mix && pl.opt;
    const left=pins?.L?.ok && this.ch.get(pins.L.p)?.wp?.[0];
    const right=pins?.R?.ok && this.ch.get(pins.R.p)?.wp?.[0];
    const openFrame=left && right ? ss(1.44,.62,pl.ts-m.t) : 0;
    let width=0;
    const reserve=Math.max(openFrame,cross*ss(4.1,6.4,spread));
    if(reserve){
      const l=openFrame ? left : runner, r=openFrame ? right : passTo;
      const span=Math.abs(l.x-r.x);
      const space=cam.aspect*Math.tan((43+29*tall+narrowShot*6)*Math.PI/360);
      const pull=(l.z+r.z)*.5+.555*span/space+.36;
      rail.z=lerp(rail.z,clamp(pull,rail.z,17.9),reserve);
      rail.x=lerp(rail.x,.5*(l.x+r.x),.79*reserve);
      width=reserve*ss(3.5,6.85,span);
    }
    // In landscape a back-row runner can approach from just under the
    // lens. Leave depth for the plant while the setter still has the ball.
    const fullStep=lead ? lead*Math.max(ss(.46,1.08,cam.aspect),
      ss(6.02,6.65,runner.z)*.5) : 0;
    if(lead && pins){
      // When the last touch can redirect from the middle to the back
      // row, leave room for the trailing foot. Ease back only where the
      // planned frame is too shallow. The pan stays on the current call.
      const pipe=pins.P?.ok && this.ch.get(pins.P.p)?.wp?.[0];
      const back=Math.max(left?.z || 0,right?.z || 0,pipe?.z || 0);
      const space=6.96-2.28*ss(.98,.42,cam.aspect);
      rail.z+=ss(1.33,.57,pl.ts-m.t)*Math.max(0,back+space-rail.z);
    }
    if(fullStep){
      const gap=runner.z+6.24;
      rail.z+=fullStep*Math.max(0,gap-rail.z);
    }
    // Approach the receiving shoulder only after the ball crosses.
    // Never draw toward a hidden landing prediction. Once she has dug it,
    // keep the platform and the effort in frame through the return stroke.
    const pad=b.cushion && setup && m.lastTouch;
    const reading=drive && !m.offBlock && shot.spd>16 && view.team!==shot.p.team &&
      (guard || m.dig?.def===1 && !m.dig?.out && m.dig?.b?.p?.act.k==='recv');
    const defender=pad || reading && (guard ? cue.who : m.dig.b.p);
    const head=defender && this.ch.get(defender)?.wp?.[5];
    if(head && !roof && !pull && !wall){
      const power=pad ? b.cushion.k : ss(16,25,shot.spd);
      const take=pad ? 1 : ss(2.14,.65,b.y);
      const side=Math.sign(head.x-b.x) || 1;
      const catchView=w.catchView;
      const focus=w.catchView=catchView?.p===defender ? catchView :
        {p:defender,eye:V(),at:V(),side:Math.abs(b.x)>2.5 ? -Math.sign(b.x) : -side};
      focus.at.copy(b).lerp(head,.39);
      focus.at.y+=.18;
      const z=defender.team ? Math.max(1.25,b.z+6.3) : b.z+4.75+.42*tall;
      focus.eye.set(focus.at.x+.98*focus.side,defender.team ? 3.02 : 1.9+.55*tall,z);
      focus.take=(.47+.53*power)*take;
      focus.when=m.rt;
    }
    const caught=w.catchView;
    const hold=caught && !h && !wall && !pull && caught.p.on ?
      caught.take*(1-ss(.008,.31,m.rt-caught.when)) : 0;
    if(hold){
      rail.lerp(caught.eye,.92*hold);
      if(pad)this.subject=pad;
    }
    const followRate=h ? 8.3 : 6.3;
    const t1=step*(chase ? 12.7 : wall ? 10 : lerp(followRate,16.1,ss(0,.14,pull)));
    const limit=chase?17.4:8.8;
    const desired=w.axis.copy(rail).sub(a.eye).multiplyScalar(chase?4.94:3.45+1.08*wall+3.62*pull);
    desired.clampLength(0,limit);
    w.vel.lerp(desired,1-Math.exp(-t1));
    // Brake the dolly at palm contact. Let the shape change read before
    // following the open lane. Do not lock out the first moving frame.
    const brake=bow?.brake || 0;
    if(brake)w.vel.multiplyScalar(Math.pow(1-.93*brake,60*step));
    cam.position.copy(a.eye).addScaledVector(w.vel,step);
    if (cam.position.z<1.8) cam.position.y=Math.max(cam.position.y,
      Math.min(a.eye.y+step*3.6,(NET+.74)*(1-ss(.85,2.6,Math.abs(cam.position.z)))));
    const at=w.aim.set(pt.x*(.64+.22*tall),1.65+.19*(pt.y-1.72),pt.z*.77+.48);
    at.y+=.35*depth+.22*zoom;
    if (h) at.lerp(h.pc,.12+.09*pre);
    if (read) at.x=lerp(at.x,target.x,.28);
    if (touch) at.lerp(face,.28*touch);
    if (guard) at.lerp(target,.21);
    if(wall)at.lerp(contest.aim,wall);
    if(pull)at.lerp(bow.at,pull);
    if(hold)at.lerp(caught.at,.86*hold);
    follow(w.look,w.pan,at,chase?10.3:6.75,step);
    const ray=w.axis.subVectors(b,cam.position);
    const length=ray.length();
    const headroom=ss(6.8,2.2,length);
    const look=w.aim.copy(w.look).lerp(b,.17+.33*headroom);
    if (target && !h) look.lerp(target,.12);
    if (roof)look.lerp(b,.66*ss(2.7,.41,b.y));
    if(pull)look.lerp(bow.at,pull);
    if(hold)look.lerp(caught.at,.69*hold);
    const fired=bow?.lead || 0;
    if(fired && !(m.freeze>0))look.lerp(b,fired*.94);
    // A grazing touch can leave sideways faster than the normal pass
    // can pan. As soon as contact is visible, take the outgoing tangent.
    const brush=!setup && !h && !roof && m.offBlock && shot?.p?.team===1
      ? ss(3.4,9,Math.abs(m.ball.vx)) * ss(4.6,1.25,Math.abs(b.z)) : 0;
    if(brush){
      look.lerp(b,.89*brush);
      look.x+=brush*clamp(m.ball.vx*.043,-.72,.72);
    }
    const speedOut=Math.max(brush,fired);
    // Ease towards the middle of the angular interval between the
    // ball and the runner. Weighting world positions alone misses a
    // take-off much closer to the lens than the ball.
    if (read && cam.position.z>Math.max(b.z,target.z)+.2) {
      const left=Math.atan2(target.x-cam.position.x,cam.position.z-target.z);
      const right=Math.atan2(b.x-cam.position.x,cam.position.z-b.z);
      const yaw=lerp(left,right,.49);
      look.x=lerp(look.x,cam.position.x+Math.tan(yaw)*(cam.position.z-look.z),.73);
    }
    if(lead && cam.position.z>Math.max(b.z,runner.z)+.6){
      const eye=cam.position;
      const actor=Math.atan2(runner.x-eye.x,eye.z-runner.z);
      const ball=Math.atan2(b.x-eye.x,eye.z-b.z);
      const split=lerp(ball,actor,.49);
      // A small change of mind should not sweep to the opposite pin.
      // Keep a short or middle runner in the wider view until release.
      const weight=lead*(jumping ? .64 : .94*ss(.82,2.63,spread))*
        ss(.21-.14*narrowShot,.52-.19*narrowShot,Math.abs(actor-ball));
      look.x=lerp(look.x,eye.x+Math.tan(split)*(eye.z-look.z),weight);
    }
    let need=0;
    if(reserve){
      const eye=cam.position;
      const l=openFrame ? left : runner, r=openFrame ? right : passTo;
      const angle=p=>Math.atan2(p.x-eye.x,eye.z-p.z);
      const x=angle(l), y=angle(r), u=angle(b), v=angle(passTo);
      const lo=Math.min(x,y,u,v), hi=Math.max(x,y,u,v);
      const mid=(hi+lo)*.5;
      look.x=lerp(look.x,eye.x+Math.tan(mid)*(eye.z-look.z),reserve);
      need=Math.atan(Math.tan((hi-lo)*.5)/(.835*cam.aspect))*360/Math.PI;
    }
    // Fit the near foot and ball vertically, accounting for the yaw of
    // the long lens. Use the existing damped tilt and zoom below.
    let floorLens=0;
    if(fullStep){
      const eye=cam.position;
      const x=look.x-eye.x,z=look.z-eye.z,d=Math.hypot(x,z)||1;
      const near=((runner.x-eye.x)*x+(runner.z-eye.z)*z)/d;
      const depthB=((b.x-eye.x)*x+(b.z-eye.z)*z)/d;
      if(near>.5 && depthB>.5){
        const floor=Math.atan2(-eye.y,near-.24);
        const top=Math.atan2(b.y+.22-eye.y,depthB);
        const tilt=Math.atan2(look.y-eye.y,d);
        const center=.5*(floor+top);
        const angle=lerp(tilt,Math.min(tilt,Math.max(center,floor+.31)),fullStep);
        look.y=eye.y+Math.tan(angle)*d;
        floorLens=clamp(Math.max(angle-floor,top-angle)*360/(.83*Math.PI),0,80);
      }
    }
    m4.lookAt(cam.position,look,UP);
    w.heading.setFromRotationMatrix(m4);
    const spin=a.q.angleTo(w.heading);
    const max=step*(1-.993*brake)*Math.min(2.32,(read ? .87 : .68)+.32*zoom+1.12*headroom+(chase ? .5 : 0)+.73*pull+1.49*speedOut);
    cam.quaternion.copy(a.q).slerp(w.heading,Math.min(1-Math.exp(-(8+10*pull+16*speedOut)*step),max/Math.max(1e-6,spin)));
    // A late contact at either pin may first appear off centre. Give
    // the hand breathing room without swinging past it and back.
    if(brake && cam.aspect<1.1){
      const c=v1.copy(b).sub(cam.position).applyQuaternion(qA.copy(cam.quaternion).invert());
      const tx=cam.aspect*Math.tan(cam.fov*Math.PI/360);
      const across=m.offBlock ? 0 : ss(12,20,Math.abs(m.ball.vx));
      const middle=Math.atan(.105*tx);
      // A narrow phone needs extra space for a sharp cross-court exit.
      const room=.13+.105*ss(.51,.38,cam.aspect);
      const centre=room*tx*across*Math.sign(m.ball.vx);
      const yaw=Math.atan2(c.x,-c.z);
      const extra=clamp(yaw+centre,-middle,middle)-centre;
      cam.rotateY(-clamp((yaw-extra)*brake*(1-Math.exp(-25*step)),-1.9*step,1.9*step));
    }
    const narrow=ss(.53,.375,cam.aspect);
    const squeeze=h ? 1 : guard ? .64 : .4+.57*driveIn;
    const takeoff=read ? ss(1.1,3.8,Math.abs(target.x-b.x)) : 0;
    const room=Math.max(7*tall*takeoff,5.7*(1+narrowShot)*cross);
    const nominal=lerp(41,63,tall)+narrow*8+headroom*7+Math.max(room,10.4*width)-zoom*(10+6*tall)*squeeze-w.bump*1.8;
    const base=lerp(nominal,Math.min(nominal,lerp(39,57,tall)+narrow*8),wall);
    const tight=lerp(base,Math.min(base,lerp(36,49,tall)+7*narrow),pull)+speedOut*(3+5*tall);
    const horizontal=lerp(tight,Math.max(tight,Math.min(need,86)),reserve);
    const frame=lerp(horizontal,Math.max(horizontal,floorLens),fullStep);
    const lens=lerp(frame,Math.min(frame,lerp(36,51,tall)+6*narrow),hold);
    cam.fov=a.f+(1-.92*brake)*clamp((lens-a.f)*(1-Math.exp(-4*step)),-21*step,29*step);
    w.bend+=(Math.max(zoom*.11,.094*wall,.215*pull*(1-.93*fired))-w.bend)*(1-Math.exp(-step*6));
    cam.userData.bend=w.bend;
    this.level();
    this.fitRally(b,target,step,false,false);
    this.level();
    const angle=a.q.angleTo(cam.quaternion);
    if(angle>2.36*step){
      cam.quaternion.slerp(a.q,1-2.36*step/angle);
      this.level();
    }
    if(a.motion)a.motion.copy(w.vel);
    a.eye.copy(cam.position);
    a.q.copy(cam.quaternion);
    a.f=cam.fov;
    this.sight=look;
    this.netClose=ss(4.1,1.25,Math.abs(b.z))*(.12+Math.max(.65*zoom,.79*wall,.74*pull));
    return true;
  }

  // The long lens has a fixed end line and a level horizon. Receive, set
  // and approach share it. Only borrow the authored close camera when a
  // player commits, so a new input ring cannot drag the whole court along.
  courtView(dt,tall,ball) {
    const {cam,m,name}=this;
    // Keep a single preference throughout the rally. The standard camera
    // uses the original shoulder rail and the full signature orbit.
    if (!this.court && !reduceMotion()) return false;
    const live=LIVE.has(name) || (name==='free' && this.o.flight);
    if (!live || m.human!==0 || m.opt?.drill || this.free || (this.only && this.only!=='square') ||
        m.state==='timeout' || (m.state==='point' && !this.court)) {
      this.court=null;
      return false;
    }
    const first=!this.court;
    const s=this.court ??= {
      eye:V(),vel:V(),aim:V(),pan:V(),previous:V(),q:new THREE.Quaternion(),
      f:0,bend:0
    };
    const active=m.beat && !m.beat.done;
    const h=m.hit, ownServe=m.serving===0 && (m.state==='preServe' || m.state==='serveWait' ||
      (m.state==='toss' && h?.opt==='SV'));
    const waiting=m.state==='preServe' || m.state==='serveWait';
    const finish=m.state==='point';
    // Hold through hit stop and the bounce. The spectators' insert and
    // next celebration can play without a second dash to the far baseline.
    const hold=finish || (!active && !first && m.freeze>0 && m.attackInfo && !h);
    const scale=.22;
    const mark=this.mark;
    const x=clamp(mark?.x ?? ball.x,-4.7,4.7);
    const followX=Math.sign(x)*Math.max(0,Math.abs(x)-1.25);
    const home=h?.p?.team===0 && h.opt!=='SV' && h.opt!=='D';
    const attack=home && (name==='hitter' || name==='soul' || this.rise);
    const key=attack && (name==='soul' || h.zero || h.charge>=.85 || m.beat?.load>=.85 || m.matchPoint()===0);
    const incoming=this.duel && h===this.duel.hit;
    const edge=attack ? (key ? .83 : .53) : incoming ? .24 : 0;
    const push=edge*scale;
    // Aim at the lane, not the ball's parabola. Give the foreground
    // receiver enough headroom without tilting up and down on every pass.
    const target=v2.set(.64*(1-tall)+followX*(.21+.32*tall),3.53+.44*tall,12.8+1.65*tall);
    const at=v3_.set(followX*(.30+.37*tall),1.62,1.65);
    let fov=lerp(43,79,tall);
    if(ownServe){
      const server=this.o.p || h?.p;
      const hand=server?.d?.lefty ? 1 : -1;
      const sx=server?.x ?? ball.x;
      const offset=this.ch.get(server)?.runwayZ||0;
      target.set(sx*.68+hand*(1.14-.25*tall),waiting ? 2.03 : 2.46,15.8+.45*tall);
      if(offset>.2){
        target.z+=Math.min(.65,offset*.45);
        target.x+=hand*Math.min(1.64,offset*.76);
      }
      // Frame the ball over the inside shoulder, clear of the hit buttons.
      at.set(sx-hand*(waiting ? 1.58 : .80),waiting ? 1.47 : 2.62,6.8);
      if(offset>.2)at.lerp(v1.set(sx-hand*.24,waiting?1.25:1.94,server.z+offset-.65),ss(.2,1.76,offset));
      fov+=waiting ? 6 : 9;
    }else if(push){
      target.lerp(cam.position,push);
      target.z=Math.max(target.z,attack ? h.pc.z+3.4+tall : 10.1+tall);
      at.lerp(h.pc,push);
      at.y-=.36*push;
      fov+=push*6;
    }
    // No hidden targets: only the public ring can lead this adjustment.
    // Keep a little extra room for a deep reception on a narrow phone.
    if(!ownServe && active && m.beat.kind==='recv' && mark){
      const deep=ss(4,8,mark.z);
      target.z+=deep*(.6+1.1*tall);
      at.y-=.80*deep;
      at.x=lerp(at.x,mark.x,.25+.24*tall);
      fov+=deep*5;
    }
    const step=clamp(dt,0,.07);
    if(first){
      s.eye.copy(target);
      s.aim.copy(at);
      s.f=fov;
      if(this.old.ok)this.fade=true;
    }
    if(!hold && step>0){
      const speed=attack ? 6.2 : ownServe ? 4.8 : 3.65;
      s.previous.copy(s.eye);
      follow(s.eye,s.vel,target,speed,step);
      const travel=(key ? 6.8 : attack ? 5.2 : 3.65)*step;
      if(s.eye.distanceToSquared(s.previous)>travel*travel){
        s.eye.sub(s.previous).setLength(travel).add(s.previous);
        s.vel.clampLength(0,travel/step);
      }
      follow(s.aim,s.pan,at,attack ? 6.8 : 4.5,step);
      m4.lookAt(s.eye,s.aim,UP);
      qA.setFromRotationMatrix(m4);
      if(first)s.q.copy(qA);
      else {
        // During a cross-court handoff the narrow lens needs room for
        // the entire timing ring. Ease the return to centre more slowly
        // than the edge correction so the two never cancel each other.
        const narrow=mark && cam.aspect<1;
        const rate=narrow ? Math.min(.32,s.q.angleTo(qA)*3.5) : key ? .72 : .48;
        s.q.rotateTowards(qA,step*rate);
      }
      s.f+=clamp((fov-s.f)*(1-Math.exp(-step*4)),-12*step,14*step);
      const wide=(cam.userData.bend||0)*scale*(key ? .56 : .24);
      s.bend+=(wide-s.bend)*(1-Math.exp(-step*8));
    }
    cam.position.copy(s.eye);
    cam.quaternion.copy(s.q);
    cam.fov=s.f;
    cam.userData.bend=s.bend;
    if(!hold && ball.z<cam.position.z-.15){
      this.fitRally(ball,mark,step,true);
      s.q.copy(cam.quaternion);
      s.f=cam.fov;
    }
    this.netClose*=push;
    this.track=null;
    return true;
  }
  // The dolly has its own momentum. Keep it going across a change of
  // possession, but don't orbit an idle player or anticipate a hidden aim.
  glide(dt,P,L) {
    const {m,name}=this;
    if (m.human!==0 || m.over || m.state==='point' || !LIVE.has(name) || this.free) {
      this.dolly=null;
      return;
    }
    const dolly=this.dolly ??= {yaw:0,push:0};
    const across=Math.tanh(this.bx/3);
    const distance=ss(-7,7,this.bz);
    const serve=name==='serveUs' || name==='serveThem';
    const set=name==='set' || name==='hitter';
    const low=name==='dig' || name==='digLow';
    const slope=serve ? .08 : name==='square' ? .045 : low ? .19 : set ? .23 : .16;
    const angle=slope*(across*.82+(distance-.5)*1.15);
    const push=serve ? .02 : low ? .075 : name==='set' ? -.055 : set ? .105 : .06*distance;
    const w=1-Math.exp(-dt*4.6);
    dolly.yaw+=(angle-dolly.yaw)*w;
    dolly.push+=(push-dolly.push)*w;
    const x=P.x-L.x,z=P.z-L.z, radius=1-dolly.push;
    const a=Math.sin(dolly.yaw)*radius, b=Math.cos(dolly.yaw)*radius;
    P.x=clamp(L.x+b*x+a*z,-9,9);
    P.z=L.z+b*z-a*x;
    P.y-=dolly.push*1.8;
    // Back out with a ricochet that is heading behind the receiver.
    if (low && m.ball.vz>0 && (!m.beat || m.beat.done)) {
      const run=ss(2,6,m.ball.z);
      P.z=Math.max(P.z,m.ball.z+6.4*run);
      L.lerp(m.ball,.85*run);
      P.x=lerp(P.x,m.ball.x+.12*m.ball.vx,.76*run);
    }
    this.wf-=dolly.push*14;
    // Before service the eye can take in the full height of the far end.
    // Feed the normal camera springs so the toss brings the gaze down
    // without any change to the timing window or the landing marker.
    if(!m.opt?.drill && !this.only && !reduceMotion() &&
       (serve || name==='rally') && (m.state==='preServe' || m.state==='serveWait')){
      const own=m.serving===0;
      this.wy=own ? .085 : -.025;
      this.wf+=own ? 5 : 9;
      L.y+=own ? .38 : .58;
    }
  }

  // Check the sightline along the entire approach, including the last
  // few metres where a teammate can hide the diving player.
  landingView(eye,q,defender){
    const start=Math.atan2(eye.x-q.x,eye.z-q.z);
    const end=V(), candidate=V(), origin=V();
    let best=-Infinity;
    for(const offset of [0,-.46,.46,-.92,.92,-1.3,1.3]){
      const a=clamp(start+offset,-1.36,1.36);
      candidate.set(q.x+3.2*Math.sin(a),2.14,q.z+3.2*Math.cos(a));
      let gap=1.25;
      for(const u of [.55,.75,.9,1]){
        origin.lerpVectors(eye,candidate,u);
        origin.y+=1.65*(1-ss(-.7,2.9,-origin.z));
        const dx=origin.x-q.x,dy=origin.y-.30,dz=origin.z-q.z;
        for(const p of this.m.players){
          if(!p.on || p===defender)continue;
          const rig=this.ch.get(p);
          for(const i of [0,3,5]){
            const w=rig.wp[i], x=w.x-q.x,y=w.y-.30,z=w.z-q.z;
            const t=clamp((x*dx+y*dy+z*dz)/(dx*dx+dy*dy+dz*dz),0,1);
            gap=Math.min(gap,Math.hypot(x-t*dx,y-t*dy,z-t*dz));
          }
        }
      }
      const score=gap-.18*Math.abs(a-start);
      if(score>best){best=score;end.copy(candidate);}
    }
    return end;
  }

  // Score the whole circle once per approach. A playable arc has to reach
  // the hitter from the current eye without reversing the control axis.
  angleFor(hit,ball) {
    const {pc}=hit, p=hit.p.x==null ? pc : hit.p, eye=this.cam.position;
    const start=Math.atan2(eye.x-p.x,eye.z-p.z);
    const hand=p.d?.lefty ? -1 : 1;
    const lane=Math.atan2(ball.x-pc.x,ball.z-pc.z);
    let best=0, cost=Infinity;
    for (let i=-18;i<18;i++) {
      const angle=i*Math.PI/18, x=Math.sin(angle), z=Math.cos(angle);
      const travel=Math.acos(Math.cos(angle-start));
      const radius=3.15, ex=p.x+radius*x, ez=p.z+radius*z;
      if (ez<.5 || Math.abs(ex)>8.8 || z<.18) continue;
      const span=Math.abs((pc.x-p.x)*z-(pc.z-p.z)*x);
      const wing=clamp(pc.x/3.7,-1,1);
      let score=.36*travel+1.25*Math.abs(Math.abs(angle)-(.98+.27*Math.abs(wing)-.32*Math.abs(Math.cos(lane))))
        -1.75*wing*x
        -.40*hand*x-.54*Math.min(.7,span)-.34*Math.abs(Math.sin(angle-lane));
      for (const q of this.m.players || []) {
        if (q===p || q.on===false) continue;
        const dx=q.x-p.x,dz=q.z-p.z, along=dx*x+dz*z;
        if (along>.08 && along<radius+.35)
          score+=3*ss(.77,.14,Math.abs(dx*z-dz*x));
      }
      if (score<cost) { best=angle; cost=score; }
    }
    return best;
  }

  // Track the feet from the toss, lower the eye on the plant and close
  // the last metre as the striking arm opens. Keep the live rally camera
  // running underneath so the ball can leave along the same sight line.
  serveFrame(dt,tall) {
    const {m,cam,name}=this, h=m.hit;
    cam.userData.approach=null;
    const run=m.state==='toss' && h?.opt==='SV' && !h.float && h.p.team===0 && !h.p.act.none;
    if(m.human!==0 || this.free || this.only || !LIVE.has(name) || m.over ||
       m.state==='point' || reduceMotion()){
      this.service=null;
      return;
    }
    if(run && this.service?.hit!==h){
      this.service={hit:h,start:h.p.act.t0,eye:V(),aim:V(),q:new THREE.Quaternion(),
        strength:0,exit:0,bend:0,approach:V()};
    }
    const shot=this.service;
    if(!shot) return;
    if(run){
      const p=h.p, side=p.d.lefty ? -1 : 1;
      const z=p.z+(this.ch.get(p)?.runwayZ||0);
      const u=clamp((m.t-shot.start)/Math.max(.25,h.tj-shot.start),0,1);
      // Follow the toss from just off the shoulder. Let the runner
      // get half a stride ahead, then catch her on the closing step.
      // Use the actual takeoff for the lift, even on an early input.
      const flight=h.jumped ? ss(0,1,(m.t-p.act.tj)/Math.max(.15,h.tc-p.act.tj)) : 0;
      const first=ss(0,.52,u), travel=ss(.33,1.02,u);
      const drive=ss(.58,1.05,u), plant=ss(.40,.93,u), close=ss(.02,1,flight);
      const power=clamp(m.beat?.load || h.charge || 0,0,1);
      // Court-space brush marks belong to the approach only. Let the
      // ground settle before the overhead swing takes over.
      if(!h.jumped && u>.35 && u<1)
        cam.userData.approach=shot.approach.set(p.x,z,u);
      const radius=lerp(3.76,3.65,tall)+.50*first-1.37*drive;
      const angle=side*(-.13-.08*first-.72*(1-ss(.17,.97,u))+.61*travel+(p.d.lefty ? .01 : .14)*flight);
      const r=lerp(radius,2.06-.27*power,close);
      shot.eye.set(p.x+r*Math.sin(angle),1.92-.15*first-1.25*plant+1.26*flight,Math.min(16.89,z+r*Math.cos(angle)));
      shot.aim.set(p.x+side*.12*flight,1.55+.06*travel+.96*flight,z-.22);
      m4.lookAt(shot.eye,shot.aim,UP);
      shot.q.setFromRotationMatrix(m4);
      shot.fov=lerp(lerp(59,66,tall)+plant*lerp(22,18,tall),lerp(71,74,tall),flight)
        -close*ss(.16,1,power)*lerp(6.5,10,tall);
      shot.strength=ss(0,.36,u);
      shot.bend=.025*first+.202*drive+(.081+.085*power)*close;
    } else {
      // Ease away from the impact only after the stopped frame. A miss
      // can leave during any phase and must not jump to a new position.
      const served=m.attackInfo?.serve && m.attackInfo.p===shot.hit.p;
      // Unwind the lens during the final tenth of a full-power hold.
      // Its first, still beat stays fixed, and the flight starts on time.
      const unwind=.108*ss(.08,1,shot.hit.charge||0);
      if(!served || !(m.freeze>unwind)) shot.exit+=dt;
      if(shot.exit>=.52){this.service=null;return;}
    }
    const w=shot.strength*(1-ss(0,.52,shot.exit));
    cam.position.lerp(shot.eye,w);
    cam.quaternion.slerp(shot.q,w);
    cam.fov=lerp(cam.fov,shot.fov,w);
    shot.lens=shot.bend*(1-ss(0,.34,shot.exit));
  }

  zoom(dt) {
    const {m,cam,rise,duel}=this;
    const shot=rise || duel;
    let target=0;
    if (shot && !m.over && m.state!=='point') {
      const h=shot.hit;
      const power=h.zero || h.gold || h.mix || shot.heavy || h.hg==='p';
      const strength=rise ? (power ? .39 : shot.fast ? .21 : .30)+.12*(shot.draw||0) : .14;
      const t=m.t-h.th;
      if (m.hit===h || m.freeze>0) target=strength*ss(-.33,-.055,t);
    }
    if(this.service) target=this.service.lens;
    const k=this.bend || 0;
    // A frozen ball can still be released into a signature flight.
    // Start easing back during the last fraction of the hold.
    if (shot && m.freeze>0 && m.hit!==shot.hit) target*=.52+.48*ss(0,.16,m.freeze);
    const rate=target>k ? 10 : 9;
    this.bend=(LIVE.has(this.name) || this.o.flight) && m.state!=='point' ? k+(target-k)*(1-Math.exp(-rate*dt)) : 0;
    cam.userData.bend=this.bend>.001 ? this.bend : 0;
  }
  // The live framing passes share one final camera. Their blends must
  // start from the last displayed pose, including over a frozen contact.
  continuity(dt,cut,ball) {
    const {m,cam}=this;
    const special=this.name==='free' && this.o.flight;
    if (cut && m.state==='point' && this.old.ok) this.fade=true;
    // Respect resets between sequences. A legacy cut flag can also arrive
    // while the signature insert is closing on a still-live attack.
    const reset=cut && !m.attackInfo && !this.mark;
    if ((!special && (reset || !LIVE.has(this.name))) || this.free || (this.only && this.only!=='square') || m.over || m.state==='point') {
      this.track=null;
      return;
    }
    const a=this.track ??= {eye:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov};
    const step=clamp(dt,0,.07);
    // Pull back along the ball's line of flight on a hard return. Start
    // straight back until the receive prompt actually reveals the defender.
    const relay=this.relay && this.relay===m.attackInfo &&
      (this.name==='theirs' || this.name==='dig' || this.name==='digLow');
    const receive=relay && m.beat?.kind==='recv' && !m.beat.done ? this.mark : null;
    const left=receive ? (m.beat.T1 ?? m.rt+.5)-m.rt : 0;
    const pull=relay && !this.sideOfPlay?.close && !m.beat && this.duel?.rail>.35 && a.eye.z<6.6 && !this.sight;
    if (receive && !this.sideOfPlay?.close) {
      // Keep the platform clear of the lower HUD. Let the usual low
      // camera take over again as the defender meets the ball.
      const back=v1.set(receive.x,Math.min(cam.position.y,2.04),receive.z+3.8);
      cam.position.lerp(back,.93*ss(0,.39,left));
    } else if (pull) {
      cam.position.set(a.eye.x,a.eye.y,8.6);
    }
    const move=v2.subVectors(cam.position,a.eye);
    const amount=1-Math.exp(-19*step);
    // The serve can travel 15 m in 0.63 s. Allow the additional
    // speed along its depth axis only, without doubling the pan.
    const chase=this.sight && (this.flight?.info || this.inbound?.launched);
    const speed=chase ? (this.flight?.info && !this.flight.info.serve ? 19.5 : 24) : relay ? lerp(4.8,12,ss(.4,4.4,move.length())) : 12;
    move.multiplyScalar(amount);
    if (chase) {
      move.x=clamp(move.x,-8*step,8*step);
      move.y=clamp(move.y,-8*step,8*step);
    }
    move.clampLength(0,speed*step);
    // On a change of possession the new target can be behind the lens.
    // Bleed off forward speed before pulling back, preserving lateral aim.
    if(this.sideOfPlay && !special && a.motion && step>0){
      const v=a.motion.length();
      if(v>2){
        const opposing=-move.dot(a.motion)/v;
        if(opposing>0){
          const keep=ss(2,12,v);
          move.addScaledVector(a.motion,keep*(opposing/v+.37*step));
          move.clampLength(0,speed*step);
        }
      }
    }
    cam.position.copy(a.eye).add(move);
    // Lift gradually before the tape, spending the same travel
    // budget on the climb and on horizontal motion.
    if (!special && !this.rise && !m.opt?.drill && (a.eye.z<.9 || cam.position.z<.9 || chase)) {
      const height=(NET+.72)*(1-ss(.62,2.87,Math.abs(cam.position.z)));
      if(cam.position.y<height){
        cam.position.y=height;
        cam.position.sub(a.eye).clampLength(0,speed*step).add(a.eye);
      }
    }
    if(this.sight) {
      m4.lookAt(cam.position,this.sight,UP);
      cam.quaternion.copy(qA.setFromRotationMatrix(m4));
    } else if (receive || pull) {
      // Aim from the eye we can reach this frame. Turning toward a marker
      // behind us first would whip across the sideline and back again.
      const at=v1.copy(ball);
      at.y+=clamp((1.86-at.y)*.39,-.45,.42);
      if (receive) at.lerp(receive,.39*ss(.25,2.2,cam.position.z-receive.z));
      m4.lookAt(cam.position,at,UP);
      cam.quaternion.slerp(qA.setFromRotationMatrix(m4),receive ? ss(.02,.25,left) : 1);
      cam.fov=Math.max(cam.fov,lerp(48,69,ss(1,.52,cam.aspect)));
    }
    if(this.sideOfPlay)this.level();
    const angle=a.q.angleTo(cam.quaternion);
    const turn=special ? 2.65 : this.sight ? 2.36 : relay ? 1.16 : 1.75;
    cam.quaternion.slerp(a.q,1-Math.min(1-Math.exp(-24*step),turn*step/Math.max(angle,1e-6)));
    cam.fov=a.f+clamp((cam.fov-a.f)*amount,-58*step,85*step);
    // A hit stop holds the actual displayed pose, not a later target.
    if (this.rise && this.rise.heldAt===m.t && this.rise.contact && !this.mark && !this.sideOfPlay?.close) {
      cam.position.copy(a.eye);
      cam.quaternion.copy(a.q);
      cam.fov=a.f;
    }
    // While the hand and ball are still together, travel on a short arc
    // around that contact, lining up the outgoing lane before it accelerates.
    if (!this.mark && m.attackInfo?.p?.team===0 && !m.attackInfo.serve &&
        (special || this.name==='soul') && m.t-m.attackInfo.t<.075 && (m.freeze>0 || a.stop===m.t)) {
      a.stop=m.t;
      const lane=Math.atan2(-m.ball.vx,-m.ball.vz);
      const offset=v1.copy(a.eye).sub(ball);
      const want=clamp(lane,-.95,.95)-Math.atan2(offset.x,offset.z);
      const limit=step*Math.min(1.53,12/Math.max(.1,offset.length()));
      const turn=clamp(want*(1-Math.exp(-5.75*step)),-limit,limit);
      const q=qB.setFromAxisAngle(AY,turn);
      // A long reach can put the hitter's head directly in the return
      // sightline. Rise above her shoulder while the lens circles the net.
      let tilt=0;
      if(this.orbitAttack===m.attackInfo){
        const head=this.ch.get(m.attackInfo.p)?.wp[5];
        if(head){
          const reach=ss(.52,.86,Math.hypot(head.x-ball.x,head.z-ball.z));
          const radius=Math.hypot(offset.x,offset.z);
          const lift=ss(1.8,1.3,m.freeze)*reach*clamp(.16-offset.y,0,1.4)*(1-Math.exp(-4.2*step));
          tilt=Math.atan2(offset.y,radius)-Math.atan2(offset.y+lift,radius);
          offset.y+=lift;
        }
      }
      cam.position.copy(offset.applyQuaternion(q)).add(ball);
      cam.quaternion.copy(a.q).premultiply(q);
      if(tilt)cam.rotateX(tilt);
      cam.fov=lerp(a.f,Math.max(a.f,66),1-Math.exp(-step*3.1));
    }
    // On a narrow phone let the first instant after contact lead
    // a cross-court ball. Keep the same pan and zoom speed limits.
    if(this.name==='fly' && cam.aspect<.41 && m.attackInfo && !m.attackInfo.serve &&
        m.attackInfo.p?.team===0 && m.t-m.attackInfo.t<.055) {
      const lead=0.34*ss(.41,.375,cam.aspect);
      const at=v1.copy(ball);
      at.x+=m.ball.vx*.031;
      at.y+=m.ball.vy*.031;
      at.z+=m.ball.vz*.031;
      m4.lookAt(cam.position,at,UP);
      cam.quaternion.slerp(qA.setFromRotationMatrix(m4),lead*(1-Math.exp(-4*step)));
    }
    // Reserve the outside edge of the ball for either team, even if
    // a long stride closes the distance to a narrow lens at the line.
    const handoff=this.serviceShot;
    if(ball.held && cam.aspect<.52 && (this.inbound || (this.handView && cam.aspect<.42) ||
       (handoff?.done && handoff.beat && handoff.p===ball.held)))this.fitRally(ball,null,step);
    // A standing float has no jump-serve rail. Keep fitting the whole
    // ball between the end of its toss and the first free-flight frame.
    const palm=m.state==='toss' && !m.hit && m.attackInfo?.style==='float';
    if (!ball.held && m.state!=='point' && (palm || special || this.sight || this.mark || this.rise || this.duel || this.chase || this.service ||
        this.name==='dig' || this.name==='digLow' || this.name==='fly')) {
      // A newly revealed receiver can be across the width of the court.
      // Ease towards the full composition, keeping the ball in shot.
      this.fitRally(ball,this.mark,step,false,relay);
    }
    if(this.sideOfPlay && !special){
      // Framing corrections and rotation use a single angular budget.
      // Let a fast diagonal travel across the frame before it can swing
      // the camera around and keep the lens clear of the tape.
      this.level();
      const cap=2.43*step;
      const angle=a.q.angleTo(cam.quaternion);
      if(angle>cap){
        cam.quaternion.slerp(a.q,1-cap/angle);
        this.level();
      }
    }
    (a.motion??=V()).subVectors(cam.position,a.eye).multiplyScalar(1/Math.max(.001,step));
    a.eye.copy(cam.position);
    a.q.copy(cam.quaternion);
    a.f=cam.fov;
  }
  // A straight blend between opposite baselines can pass through the
  // server. Keep a positive radius around her instead, including when
  // a serve interrupts the spin. No vertical tracking before the toss.
  serviceView(dt,cut,tall,b){
    const {m,cam}=this, p=m.server, beat=m.serviceBeat, touch=b.serveContact;
    const z=p ? p.z+(this.ch.get(p)?.runwayZ||0) : 0;
    const held=b.held===p && (m.state==='preServe' || m.state==='serveWait');
    const tossing=m.state==='toss' && m.hit?.opt==='SV';
    let a=this.serviceShot;
    if(!p || this.free || this.only || m.human!==0 || !LIVE.has(this.name) ||
       m.fast || m.hasty || m.opt?.drill || reduceMotion() || (!held && !tossing)){
      this.serviceShot=null;
      return false;
    }
    const room=Math.hypot(p.x-p.goal.x,p.z-p.goal.z);
    const spin=held && touch?.spinPlan;
    if(a && (a.p!==p || a.rally!==m.rally || a.beat?.skip))a=this.serviceShot=null;
    if(a?.done || !a && !beat && !spin)return false;
    const front=p.team ? 0 : Math.PI;
    if(!a){
      const hand=p.d.lefty ? -1 : 1;
      const angle=beat ? this.clear(p,beat.yaw+hand*(beat.two?1.03:.71),
        3.2,{yaw:beat.yaw}) : front-hand*.19;
      const start=!cut && this.track?.eye;
      const side=start ? Math.atan2(start.x-p.x,start.z-z) : angle;
      const h=!beat && room<.6 ? p.d.h*.756 : beat?.high ? 1.08 : .96;
      a=this.serviceShot={beat,p,rally:m.rally,angle,side,at:V(p.x,h,z),
        radius:start ? Math.hypot(start.x-p.x,start.z-z) : beat ? 3.02 : room>.6 ? 3.46 : 2.07,
        y:start ? start.y : 1.34,f:start ? this.track.f : beat || room>.6 ? 56 : 44};
      a.face=front+Math.sign(Math.sin(angle-front))*.10;
    }
    const step=clamp(dt,0,.07), active=beat && beat.age<beat.end+.04;
    if(touch?.turn)a.seen=true;
    const focus=spin && !(a.seen && !touch.turn);
    const leaving=tossing || (!active && !focus && (!p.team || this.inbound));
    const enter=active ? 0 : ss(5.6,.6,room);
    // Frame both shoulders during the turn. The ball travels from
    // the hip into the hands; only close the lens as they meet.
    const detail=focus ? enter*(.20+.80*(touch.turn?.grip||0)) : 0;
    const dest=leaving ? Math.atan2(cam.position.x-p.x,cam.position.z-z) :
      active ? a.angle : a.face;
    let turn=Math.atan2(Math.sin(dest-a.side),Math.cos(dest-a.side));
    // Commit to one shoulder on a near half-turn, even if the
    // run-up crosses the centre of the frame on the next tick.
    if(leaving && Math.abs(turn)>2.64){
      a.lane??=Math.sign(turn);
      if(turn*a.lane<0)turn+=a.lane*Math.PI*2;
    }
    const rate=tossing ? 2.53 : 2.18;
    a.side+=clamp(turn*(1-Math.exp(-9*step)),-rate*step,rate*step);
    const distance=Math.hypot(cam.position.x-p.x,cam.position.z-z);
    const close=1.98+.25*ss(.55,.42,cam.aspect);
    const radius=leaving ? Math.max(2,distance) : lerp(3.67-.69*tall,close,detail);
    const height=leaving ? cam.position.y : lerp(1.29,1.38,detail);
    // Anticipate the high catch with one stable composition.
    const brow=touch?.turn?.overhead!=null ? .23*detail : 0;
    // A hard bounce can hand the shot back in mid-stride. Match the
    // shoulder target of the walking shot instead of looking downcourt.
    const walking=held && a.beat && !p.team;
    const y=leaving ? (walking ? 1.35 : p.d.h*.756) : lerp(beat?.high ? 1.08 : .96,p.d.h*.756+brow,enter);
    const aim=v1.set(p.x,y,z);
    if(leaving && !walking){
      const look=v2.set(0,0,-distance).applyQuaternion(cam.quaternion).add(cam.position);
      aim.lerp(look,1-ss(.08,1.42,Math.abs(turn)));
    }
    const lens=leaving ? cam.fov : lerp(lerp(45,57,tall)+(beat?.high?4:0),lerp(34,42,tall),detail);
    const k=1-Math.exp(-step*(tossing ? 16 : 10));
    a.radius+=clamp((radius-a.radius)*k,-6*step,7*step);
    a.y+=clamp((height-a.y)*k,-4*step,4*step);
    a.f+=clamp((lens-a.f)*k,-52*step,83*step);
    a.at.lerp(aim,k);
    // The incoming serve aims at the same moving torso. Keep travelling
    // with it until the toss, or the last step lags behind a narrow frame.
    if(!leaving || walking || (this.inbound && held)){a.at.x=p.x;a.at.z=z;}
    const eye=v3_.set(p.x+Math.sin(a.side)*a.radius,a.y,z+Math.cos(a.side)*a.radius);
    if(leaving && Math.abs(turn)<.07 && Math.abs(a.radius-distance)<.15 && Math.abs(a.y-height)<.13){
      a.done=true;
      return false;
    }
    this.subject=p;
    this.sight=a.at;
    // Add the moving player's stride to the orbit before enforcing
    // the rail's travel budget. Pitch and lateral turn share one cap.
    const prev=this.track;
    if(prev && !cut){
      eye.sub(prev.eye).clampLength(0,12*step).add(prev.eye);
    }
    cam.position.copy(eye);
    cam.lookAt(a.at);
    cam.fov=a.f;
    if(prev && !cut){
      const angle=prev.q.angleTo(cam.quaternion);
      if(angle>2.9*step)cam.quaternion.slerp(prev.q,1-2.9*step/angle);
    }
    if(tossing || (held && cam.aspect<.52))this.fitRally(b,null,step);
    const track=this.track??={eye:V(),q:new THREE.Quaternion()};
    track.eye.copy(cam.position);
    track.q.copy(cam.quaternion);
    track.f=cam.fov;
    return true;
  }
  // Move with the dribbling hand, then meet the service camera on the
  // correct shoulder. Use the actual walk, including the apron, as pivot.
  walkWithBall(tall,b){
    const {m,cam}=this, p=m.server, touch=b.serveContact;
    if(!p || b.held!==p || this.free || this.only || m.serviceBeat || reduceMotion() ||
       m.opt?.drill || m.human!==0 || !LIVE.has(this.name) || m.hasty || m.fast ||
       touch?.spinPlan || m.state!=='preServe' || this.serviceShot?.p===p){
      this.handView=null;
      return;
    }
    const room=Math.hypot(p.x-p.goal.x,p.z-p.goal.z);
    const away=p.team, end=away ? 3.4 : .22;
    if(room<=end){this.handView=null;return;}
    const z=p.z+(this.ch.get(p)?.runwayZ||0);
    const side=p.d.lefty ? 1 : -1, a=this.handView??={at:V()};
    const turn=ss(away ? 10.4 : 9.4,end,room);
    const angle=side*lerp(away ? 1.13 : -1.28,away ? -.244 : .83,turn);
    const distance=lerp(3.77,away ? 3.27 : 3.75,turn);
    const height=lerp(1.43,away ? 1.26 : 1.98,turn);
    cam.position.set(p.x+Math.sin(angle)*distance,height,z+Math.cos(angle)*distance);
    a.at.set(p.x,lerp(1.07,away ? p.d.h*.91-.31 : 1.33,turn),z);
    // Leave breathing room on the side of the tossing hand. Follow the
    // shoulder during the bounce so the horizon never bobs with the ball.
    const carry=away ? .31 : .18*(1-ss(.7,1,turn));
    a.at.x+=(b.x-p.x)*carry;
    a.at.z+=(b.z-z)*carry;
    this.sight=a.at;this.subject=p;
    cam.lookAt(a.at);
    cam.fov=lerp(lerp(44,57,tall),away ? lerp(36,49,tall) : lerp(54,73,tall),turn);
    // Frame the floor throughout the visitor’s walk. The wide lens has
    // less vertical room and should not hunt for each downward stroke.
    if(away && !touch?.lob)cam.fov=Math.max(cam.fov,lerp(48,0,tall));
  }
  // Face the visiting server on the same axis that the receiver sees.
  // Follow the actual flight backwards, not the AI's planned landing.
  receiveServe(tall,b) {
    const {m,cam}=this, p=m.server, h=m.hit;
    const ready=m.state==='serveWait' || m.state==='preServe' && p?.goal &&
      Math.hypot(p.x-p.goal.x,p.z-p.goal.z)<3.4;
    const toss=m.state==='toss' && h?.opt==='SV';
    // A serve into the tape still has a flight, even though there is
    // no receiver. Keep retreating with it until the point is called.
    const live=(m.dig?.def===0 || (!m.dig && m.state==='toss')) &&
      m.attackInfo?.serve && m.attackInfo.p===p && !h;
    if(!p || p.team!==1 || m.human!==0 || m.serving!==1 || m.serviceBeat || m.opt?.drill ||
        this.free || this.only || m.over || this.court || reduceMotion() || !LIVE.has(this.name) ||
        (!ready && !toss && !live) || m.state==='point' || m.state==='timeout'){
      this.inbound=null;
      return;
    }
    if(this.inbound?.p!==p || this.inbound.rally!==m.rally){
      this.inbound={p,rally:m.rally,at:V(),side:p.d.lefty?-1:1};
    }
    const a=this.inbound, at=a.at, side=a.side;
    const face=this.ch.get(p)?.wp[5];
    this.sight=at;
    if(!live){
      this.subject=p;
      const head=p.y+p.d.h*.91;
      const z=p.z+(this.ch.get(p)?.runwayZ||0);
      const u=toss ? ss(h.p.act.t0,h.th,m.t) : 0;
      const rise=toss ? ss(1.78,3.60,b.y) : 0;
      const retreat=ss(.36,1,u);
      const turn=ss(0,.68,u);
      // A high toss needs more vertical space, but the jumper catches
      // up with it. Let her grow in frame as she leaves the floor.
      // Start clearing the tape late, without jolting the receiver's view.
      const running=toss && !h.float;
      const lift=running ? ss(.51,.90,u) : 0;
      const power=running ? ss(.12,.60,u) : 0;
      // Move backwards during the approach, before the ball is in
      // flight. Narrow the lens by the same ratio so the athlete stays
      // close through contact. No read of the opponent's intended aim.
      const runway=running ? ss(h.th-.96,h.th+.06,m.t) : 0;
      const trackBack=runway*lerp(6.59,6.24,tall);
      const height=1.26+rise*(.52-.29*power)+.58*retreat+.40*lift;
      const from=this.track?.eye.z ?? this.old.p.z;
      const cross=ss(-7,-2,from);
      const room=rise*(1.45-.55*power)+retreat*(1.57-.84*power)-.53*lift;
      const sideStep=lerp(.79,.38,turn)+.61*power-.40*lift-.28*runway;
      cam.position.set(p.x+side*sideStep,lerp(height,NET+1.21,cross),z+3.17+room+trackBack);
      at.set(p.x,head-.37,z);
      if(toss)at.lerp(b,(.23+.23*rise)*ss(0,.20,u));
      else if(m.state==='preServe'){
        const carry=.31*ss(.22,3.4,Math.hypot(p.x-p.goal.x,p.z-p.goal.z));
        at.x+=(b.x-p.x)*carry;
        at.z+=(b.z-z)*carry;
      }
      at.y+=.06+.20*rise-.21*power;
      cam.fov=lerp(lerp(36,49,tall),lerp(42,61,tall),rise)-lerp(2.8,6.5,tall)*lift;
      if(trackBack>0){
        const coverage=(3.17+room)/(3.17+room+trackBack);
        cam.fov=Math.atan(Math.tan(cam.fov*Math.PI/360)*coverage)*360/Math.PI;
      }
      const walking=m.state==='preServe' && b.held===p && !b.serveContact?.lob &&
        !b.serveContact?.spinPlan && !m.fast && !m.hasty && !this.serviceShot;
      const floor=walking ? (1-ss(0,.68,tall))*ss(.18,1.15,Math.hypot(p.x-p.goal.x,p.z-p.goal.z)) : 0;
      const bounce=!toss && Math.max(floor,b.serveContact?.bouncePlan || (b.held ? ss(.91,.43,b.y) : 0));
      if(bounce){
        at.y=lerp(at.y,1.02,bounce);
        cam.fov=lerp(cam.fov,lerp(47,55,tall),bounce);
      }
      cam.lookAt(at);
      if(toss && b.y>1.9)this.fitRally(b,face);
      return;
    }
    if(!a.launched){
      a.launched=true;
      a.from=(this.track?.eye || cam.position).clone();
      a.origin=V().copy(b);
      a.lens=this.track?.f ?? cam.fov;
    }
    const pick=m.dig?.b, to=pick?.P, receiver=pick?.p;
    const progress=clamp((b.z-a.origin.z)/Math.max(1,(to?.z ?? 8)-a.origin.z),0,1);
    // Keep a lead in front of fast jump serves, then ease to the
    // receiver as the ball falls. Reveal both forearms above the HUD.
    const arrive=ss(.27,.82,progress), arc=ss(0,.36,progress);
    // Pick the open shoulder once, after release. From behind the
    // receiver, a clear timing ring can mask a completely hidden ball.
    // Keep a full view of the platform as she leans in to take the pass.
    if(!a.catchSide && receiver?.goal && to && !m.dig.out) {
      const reach=receiver.goal.x-to.x;
      a.catchSide=Math.abs(reach)>.055 ? -Math.sign(reach) : Math.sign(a.from.x-to.x)||side;
    }
    const clear=a.catchSide ? ss(.16,.88,progress) : 0;
    const lead=lerp(a.from.z-a.origin.z,6.05,ss(.18,.68,progress))-2.18*arrive;
    const open=ss(.035,.69,progress);
    const z=lerp(b.z+lead,(to?.z ?? 7)+4.27,open);
    const early=ss(18,21,Math.abs(b.vz))*ss(0,.46,progress)*(1-ss(.69,.95,progress));
    const y=lerp(lerp(a.from.y,NET+1.04,ss(-6,-1,z)),1.55+.34*tall,ss(1.7,8,z))-.24*early;
    const lane=lerp(b.x,to?.x ?? b.x,.82*open);
    cam.position.set(lerp(a.from.x,lane+side*(.33+.50*arrive),ss(0,.70,progress)),y,z);
    if(clear && to){
      const glide=ss(.64,1,progress);
      const radius=lerp(4.90,4.10,glide);
      const bank=lerp(.55,.977,glide);
      cam.position.x=lerp(cam.position.x,to.x+a.catchSide*radius*Math.sin(bank),clear);
      cam.position.z=lerp(cam.position.z,to.z+radius*Math.cos(bank),clear);
      cam.position.y=lerp(cam.position.y,1.51+.11*tall,clear);
    }
    at.copy(b);
    if(receiver && !m.dig.out && arrive>.12){
      this.subject=receiver;
      const head=this.ch.get(receiver)?.wp[5];
      if(to)at.lerp(to,arrive*.37);
      if(head)at.lerp(head,arrive*.23);
      else if(to)at.y+=arrive*.20;
    }
    if(clear && to) {
      // Blend directions at equal depth so a distant marker cannot
      // jerk the camera ahead of the ball on a short float.
      v1.subVectors(to,cam.position);
      const scale=at.distanceTo(cam.position)/Math.max(.01,v1.length());
      at.lerp(v1.multiplyScalar(scale).add(cam.position),.45*clear*(1-ss(.8,1,progress)));
    }
    at.y+=.11*arrive-.23*early;
    cam.lookAt(at);
    cam.fov=lerp(a.lens,lerp(53,67,tall),arc)-arrive*4+early*(6-4*tall)+clear*(7+4*tall)*(1-ss(.72,1,progress));
  }
  jumpTarget(p){
    // Same runner for the safe frame and the UI. Leave the face and
    // tossing hand clear even as the lens passes the sideline.
    const rig=this.ch.get(p);
    const hip=p.act?.k==='hit' && p.act.run && !p.air && this.m.hit?.opt!=='SV' && rig?.wp?.[0];
    const z=p.z+(rig?.runwayZ||0);
    return (this.jumpMark??=V()).set(hip ? hip.x : p.x,this.m.hit?.opt==='SV' ? .80 : 1.22,hip ? hip.z : z);
  }
  level(){
    const c=this.cam;
    const forward=v3_.set(0,0,-1).applyQuaternion(c.quaternion);
    if(Math.abs(forward.y)>.9998)return;
    m4.lookAt(c.position,forward.add(c.position),UP);
    c.quaternion.setFromRotationMatrix(m4);
  }

  // The displayed ball, rather than the next target in the simulation,
  // hands the frame to the other half. A set, a miss and a stuff block
  // do not grant an early view of a defender across the net.
  rallyFrame(dt,tall,b,wide=false){
    const {m,cam,name}=this, h=m.hit, d=m.dig, pass=m.setPlan;
    if(m.human!==0 || m.opt?.drill || this.free || (this.only && this.only!=='square') ||
       m.over || m.state==='point' || m.state==='timeout' || this.court || reduceMotion() ||
       !(LIVE.has(name) || name==='free' && this.o.flight)){
      this.sideOfPlay=this.accent=null;
      return;
    }
    let shot=this.sideOfPlay;
    const held=m.state==='preServe' || m.state==='serveWait';
    if(!shot || shot.rally!==m.rally){
      shot=this.sideOfPlay={rally:m.rally,team:m.serving,eye:V(),aim:V()};
    }
    const half=b.z<0?1:0;
    if(held || h?.opt==='SV')shot.team=m.serving;
    else if(Math.abs(b.z)>.008)shot.team=half;
    const active=m.beat && !m.beat.done ? m.beat : null;
    const side=shot.team;
    const air=h && h.p.team===side;
    const brush=side && d?.touched && d.def===side && m.lastTouch?.team===side && !air;
    // A block touch can send the ball outside the line with the
    // rally still live. Follow the actual save until the pass leaves.
    const deflected=d?.out && d.touched && !side;
    const reception=d?.def===side && (!d.out || deflected) && d.b?.p?.act.k==='recv' && d.b.p.act.style!=='leave';
    const setting=m.state==='pass' && pass?.i===side;
    const who=held ? m.server : air ? h.p : reception ? d.b.p : setting ? pass.S : m.lastTouch;
    shot.close=false;
    shot.active=who?.team===side ? who : null;
    if(wide){
      this.subject=shot.active;
      this.framePerfect(dt,b,true);
      return;
    }
    if(name!=='stuff')shot.blockSide=null;
    // Keep the lens looking down the same playing axis. Above the net,
    // use the attacker as the far subject and the blocking hands as the
    // foreground. A perfect block can take the foreground before contact.
    if(shot.active && !this.netClose && !this.chase)this.subject=shot.active;
    if(name==='stuff' && m.lastTouch?.team===0 && !h && b.z<0){
      // A roofed attack reverses the flight before it leaves the tape.
      // Stay just inside the blocker and keep her hands on the near edge.
      const w=ss(.12,1.02,-b.z);
      const shoulder=shot.blockSide ??= Math.sign((this.track?.eye||cam.position).x-b.x)||1;
      const rail=shot.eye.set(b.x+shoulder*1.92,1.80,3.09);
      cam.position.lerp(rail,w);
      this.sight=shot.aim.copy(b);
      this.sight.y+=.15*w;
    }else if(setting && pass.S && !h){
      const p=pass.S, face=this.ch.get(p)?.wp[5], at=pass.tgt;
      // Hold the receiver's shoulder through the forearm impact. On
      // a low pass, let the rising ball take us toward the new setter.
      if(shot.platform && pass.passer && shot.receiver?.b?.p===pass.passer && this.track){
        if(shot.platformPass!==pass){
          shot.platformPass=pass;
          shot.holdFrom=this.track.eye.clone();
          shot.holdFov=this.track.f;
          shot.holdAt=m.t;
        }
        const hold=1-ss(.025,.33,m.t-shot.holdAt);
        if(hold>0){
          cam.position.lerp(shot.holdFrom,hold);
          cam.fov=lerp(cam.fov,shot.holdFov,hold);
          const follow=shot.aim.copy(b);
          follow.y+=.13;
          if(this.sight)follow.lerp(this.sight,1-hold);
          this.sight=follow;
          this.subject=pass.passer;
        }
      }
      if(name==='digLow' && pass.passer && this.flight?.pass===pass && m.t-this.flight.t<.18)this.subject=pass.passer;
      const left=pass.ts-m.t, w=ss(.68,.12,left);
      if(at && w>0){
        const lean=p.d?.lefty?-1:1;
        // Dolly with the pass, leaving room above the setter's fingers.
        // Do not retreat on the first frame of a quick set.
        const eye=shot.eye.set(at.x+lean*1.63,side?3.49:2.08,at.z+(side?3.46:2.68));
        cam.position.lerp(eye,w*.89);
        cam.fov=lerp(cam.fov,lerp(40,56,tall),w);
        const aim=shot.aim.copy(b);
        if(face)aim.lerp(face,.38*w);
        aim.y-=.10;
        if(this.sight)aim.lerp(this.sight,1-w);
        this.sight=aim;
      }
    }else if(reception && !m.attackInfo?.serve){
      const p=d.b.p, face=this.ch.get(p)?.wp[5], target=d.b.P;
      const handoff=side || active?.kind==='recv' || p.act.tc-m.t<.19;
      if(target && handoff){
        if(shot.receiver!==d){
          shot.receiver=d;
          shot.narrowPass=false;
          const near=this.track?.eye || cam.position;
          shot.shoulder=Math.sign(near.x-target.x) || 1;
          const across=target.x-(p.goal?.x??p.x);
          shot.platform=!side && p.act.style==='plat' && (p.goal?.z??p.z)-target.z>.22 && Math.abs(across)<.32;
          const crossing=shot.shoulder*across<0;
          if(shot.platform && Math.abs(across)>.10 && crossing){
            // Project the cue from the near-side shoulder if our existing
            // path can reach it. A late cross would lose the incoming ball.
            const depth=Math.abs(near.z-target.z);
            if(Math.abs(near.x-target.x)<1.1 && depth>2.6)shot.shoulder=Math.sign(across);
            else if(depth>2.6)shot.narrowPass=true;
          }
          // When the defender dives towards the tape, look past the
          // outstretched forearm. Choose the exposed shoulder once,
          // without switching sides as the torso slides into the save.
          const front=(p.z-target.z)>.38;
          if(!side && p.act.style==='dive' && front && Math.abs(p.x-target.x)>.24)
            shot.shoulder=Math.sign(target.x-p.x);
        }
        const t=p.act.tc-m.t;
        const close=ss(side?.39:.48,.05,t);
        const w=close*ss(.06,.84,Math.abs(b.z))*(side?ss(.35,.005,t)*.45:1);
        if(w>0){
          const reach=p.act.style==='dive'||p.act.style==='slide';
          const eye=shot.eye.set(target.x+shot.shoulder*(reach?1.78:1.43),
            reach?.71:1.49,target.z+(reach?2.46:2.75));
          if(shot.platform){
            // Move along the visible forearm, never across a joined pair
            // of wrists. Keep the pass above the controls.
            if(shot.narrowPass)eye.set(target.x+shot.shoulder*.6,1.49,target.z+2.75);
            else eye.set(target.x+shot.shoulder*2.16,1.03,target.z+2.18);
          }
          if(deflected){
            // Approach the sideline from inside. Keep an end-line save
            // on its original shoulder as the ball drops behind the court.
            if(Math.abs(target.x)>4)eye.x=target.x-Math.sign(target.x)*1.82;
            eye.z=target.z+3.06;
            eye.y=1.28;
          }
          if(side){
            const tape=ss(-3.12,-1.44,eye.z);
            eye.y=lerp(eye.y,NET+1.03,tape);
            eye.z+=tape*.75;
          }
          // Come over the tape for a standing pass. Stay closer to
          // the shoulder for a dive so the roll stays in frame.
          if(side && name==='free' && this.o.flight){
            eye.x-=shot.shoulder*(reach?2.5:6.5);
            eye.y+=reach?.8:2.62;
          }
          cam.position.lerp(eye,w);
          cam.fov=lerp(cam.fov,deflected ? lerp(50,72,tall) : lerp(41,61,tall),w);
          const focus=shot.aim.copy(b);
          if(face)focus.lerp(face,.22*w);
          if(deflected)focus.lerp(target,.38*w);
          focus.y+=.12*w;
          if(this.sight)focus.lerp(this.sight,1-w);
          this.sight=focus;
          shot.close=true;
        }
      }
    }else if(!h && !held && !setting && (d?.out || !d && m.lastTouch) && !b.held){
      // Keep watching an unplayed toss, shank or missed attack all the
      // way down instead of staying on the last successful pose.
      this.sight=shot.aim.copy(b);
      this.sight.y+=clamp(.35*(1.45-b.y),-.44,.50);
      // The dig can expire a few frames before the ball hits the floor.
      // Coast across the tape on that same line, keeping the defender
      // in focus until the bounce, even though the attacker touched last.
      if(!d && side && m.lastTouch.team===0 && m.attackInfo?.p===m.lastTouch &&
          name==='free' && this.o.flight && this.track){
        const a=this.track, guard=shot.receiver?.b?.p;
        cam.position.copy(a.eye);
        if(a.motion?.z<0)cam.position.addScaledVector(a.motion,.88*clamp(dt,0,.07));
        cam.fov=a.f;
        if(guard?.team===1 && guard.on)this.subject=guard;
      }
      // A mishandled first pass can send the ball deep. Follow it to
      // the floor with no pullback. Only continue past the tape when
      // the flight has carried the eye into the receiving half already.
      if(!d && side && m.lastTouch.team===1 && m.attackInfo?.p?.team===0 && this.track){
        if(shot.loose?.play!==m.attackInfo){
          shot.loose={play:m.attackInfo,eye:this.track.eye.clone(),lens:this.track.f,x:b.x,z:b.z};
        }
        const loose=shot.loose;
        cam.position.copy(loose.eye);
        const drift=1-ss(-.55,.28,loose.eye.z);
        cam.position.x+=.58*drift*(b.x-loose.x);
        cam.position.z+=.65*drift*Math.min(0,b.z-loose.z);
        cam.fov=loose.lens;
        const dive=m.lastTouch.act;
        if(name==='free' && this.o.flight && dive?.style==='dive' &&
            Number.isFinite(dive.tc) && shot.shoulder){
          const t=ss(0,.25,m.t-dive.tc);
          cam.position.x-=shot.shoulder*1.45*t;
          cam.position.y+=.62*t;
          cam.position.z-=.8*t;
        }
      }
    }
    // Look over the back row at a ball dropping beside the setter.
    // Move only once the miss is visible and no play remains.
    if(!d && !h && !side && m.attackInfo?.kind==='drop' && m.state==='set' && this.track && !this.mark){
      const slope=ss(.01,.62,m.t-m.attackInfo.t);
      cam.position.y+=1.96*slope;
      cam.position.z-=2.38*slope;
    }
    if(held && !side && name==='serveUs' && !this.sight && m.server){
      // The longer run-up can start beyond the old back rail. Follow
      // the moving server until her own ball routine takes the lens.
      const p=m.server, z=p.z+(this.ch.get(p)?.runwayZ||0);
      const carry=this.serviceShot;
      const w=carry?.p===p && carry.beat ? 1 : ss(11.5,13.5,z);
      if(w>0){
        this.sight=shot.aim.set(0,0,-3.7).applyQuaternion(cam.quaternion)
          .add(cam.position).lerp(shot.eye.set(p.x,1.35,z),w);
      }
    }
    if(brush && !shot.close){
      // Start tracking the ball again as soon as it glances off the hands.
      // The original hitter's target points down a line that no longer exists.
      this.sight=shot.aim.copy(b);
      this.sight.y-=.12;
    }
    this.framePerfect(dt,b);
  }
  followPerfect(p,kind){
    if(!p || this.m.human!==p.team || reduceMotion())return;
    this.accent={p,kind,age:0,rally:this.m.rally,at:V(),face:V()};
  }
  framePerfect(dt,b,wide=false){
    const a=this.accent;
    if(!a)return;
    const {m,cam,sideOfPlay:shot}=this,{p,kind}=a;
    const jump=kind==='jump', swing=kind==='hit', block=kind==='block';
    const duration=jump?.54:block?.68:swing?.40:.51;
    a.age+=dt;
    if(!p.on || a.age>duration || m.rally!==a.rally ||
       (!block && p.team!==shot.team && a.age>.10)){
      this.accent=null;
      return;
    }
    const head=this.ch.get(p)?.wp[5];
    if(!head)return;
    // Give a short setter-to-hitter link one travelling close-up.
    // The next public prompt is still fitted on the very same frame.
    const next=m.beat && !m.beat.done && m.beat.who!==p;
    const left=next?m.realLeft(m.beat):1;
    const fall=1-ss(jump?.28:.15,duration,a.age);
    const behind=1-ss(block?2.95:jump?2.72:1.23,block?5.2:jump?4.8:3.68,head.distanceTo(b));
    const room=next?ss(.10,.29,left):1;
    const w=fall*room*behind;
    if(w<.02)return;
    this.subject=p;
    if(wide)return;
    const service=this.service && this.service.hit.p===p;
    if(service)return;
    // The fast middle attack already has its own advancing shoulder.
    // On a high set connect the takeoff to that rail in one push.
    const high=jump && (a.high??=this.name==='soul' || (this.track?.f??cam.fov)>82 ||
      (this.name==='hitter' && cam.aspect<.425 && !this.rise?.fast && b.y-head.y>2 && Math.abs(b.x-head.x)>1.25));
    if(jump && this.rise && !high){
      // A back-row attacker is closer than her set. Follow the
      // take-off first so the hands have room at the top of the arc.
      const narrow=ss(.47,.36,cam.aspect)*ss(.6,1.25,head.z-b.z);
      const press=narrow*ss(.08,.25,a.age)*fall*w;
      if(press>0){
        cam.position.lerp(head,.06*press);
        cam.fov-=4*press;
      }
      return;
    }
    const tall=ss(1.46,.51,cam.aspect);
    if(!a.offset){
      a.offset=(this.track?.eye||cam.position).clone().sub(head);
      a.from=this.track?.f ?? cam.fov;
      // Commit once to the shoulder already visible from this side.
      a.side=Math.sign(a.offset.x)||(p.d.lefty?-1:1);
    }
    const enter=ss(0,.14,a.age);
    // A high outside set can start two metres inside the antenna.
    // See the approach along that lane and keep space for both hands.
    const gap=Math.abs(b.x-head.x);
    // For an outside hitter far from the set, commit to her side at
    // take-off. Do not reverse as the ball crosses her striking arm.
    const pin=high && this.name==='hitter' ? (a.pin??=ss(1.65,2.45,gap)*ss(.83,.5,cam.aspect)) : 0;
    if(pin)a.lane??=Math.sign(head.x-b.x);
    const wideJump=high && this.name==='soul' ? ss(1.05,1.64,gap)*ss(.83,.42,cam.aspect) : 0;
    // A deep take-off can hide the head behind the set on a narrow phone.
    const deep=high && this.name==='soul' ? ss(.72,1.42,head.z-b.z)*ss(.53,.385,cam.aspect) : 0;
    const edgeJump=high && this.name==='hitter' ? ss(.55,1.12,gap)*ss(.45,.415,cam.aspect)*ss(102,90,a.from) : 0;
    const angleIn=wideJump*ss(.455,.386,cam.aspect)*ss(.108,.23,a.age);
    // Aim towards the open side *after* contact. Long crosses can
    // leave a narrow phone lens before the first post-freeze sample.
    const impact=swing && m.attackInfo?.p===p && !m.attackInfo.serve && !m.hit;
    const cross=impact ? ss(7,16,Math.abs(m.ball.vx)) : 0;
    const angle=impact ? ss(15,21,Math.abs(m.ball.vx))*ss(.84,.46,cam.aspect) : 0;
    const open=impact ? ss(.038,.151-.046*angle,a.age) : 0;
    const drift=impact ? (open*(.31+.38*angle)+.52*ss(.015,.12,m.t-m.attackInfo.t))*clamp(m.ball.vx*.052,-.9,.9) : 0;
    const k=w*(.69+.31*enter)*(high ? 1-ss(.31+.11*pin,.52+.11*pin,a.age) : 1);
    const face=a.face.copy(head);
    face.y-=block?.05:kind==='recv'?.10:.073;
    // The blockers are closer to the lens than the ball. Frame the
    // angular midpoint instead of averaging world coordinates.
    const width=block ? ss(.38,1.85,Math.abs(face.x-b.x))*tall : 0;
    const origin=this.track?.eye || cam.position;
    const split=block ? origin.distanceTo(b)/Math.max(.01,origin.distanceTo(b)+origin.distanceTo(face)) : swing ? .41 : high ? .60 : .54;
    const peek=swing && this.name==='smash' ? ss(.48,.375,cam.aspect)*ss(2.9,3.7,Math.abs(head.x)) : 0;
    const focus=a.at.copy(b).lerp(face,split+.04*deep+.07*pin-.05*wideJump+.14*peek+.11*angleIn);
    const inside=this.name==='smash' ? ss(2.85,3.72,Math.abs(head.x))*tall : 0;
    focus.x+=drift*(1-.7*inside);
    focus.y-=.21*cross*open;
    if(block)focus.y-=.13;
    else if(kind==='recv')focus.y+=.075;
    const prev=this.sight;
    if(prev)focus.lerp(prev,1-k);
    this.sight=focus;
    const eye=shot.eye.copy(a.offset);
    // Stay with the face when arriving from a very wide high set.
    const push=jump ? .18*ss(.54,.4,cam.aspect)*ss(85,95,a.from)-.26*edgeJump*ss(.11,.22,a.age) : 0;
    const radius=block?2.30:kind==='recv'?2.69:swing?2.16:jump?2.20-push:2.40;
    eye.setLength(clamp(eye.length(),1.95,radius));
    eye.add(head);
    if(high){
      // Lift to the hands as the high ball drops towards the attacker.
      const slim=ss(.45,.37,cam.aspect)*ss(.82,1.44,gap);
      eye.y+=(.45-.7*slim-(.5-.14*slim)*wideJump)*enter-.49*angleIn;
      eye.x+=clamp(.37*(b.x-head.x),-.54,.54)*enter;
      eye.z+=ss(.82,1.42,gap)*.24*enter;
      if(deep){
        eye.x+=clamp((head.x-b.x)*1.5,-1,1)*.36*deep*enter;
        eye.y-=.14*deep*enter;
        eye.z+=.05*deep*enter;
      }
      if(pin){
        eye.x+=a.lane*pin*enter*(1.2+.34*slim);
        eye.y-=pin*.44*slim*enter;
        eye.z+=pin*enter*.43;
      }
      eye.x+=Math.sign(head.x-b.x)*((.4+.17*slim)*wideJump+.48*angleIn+.13*edgeJump)*enter;
      eye.z+=((.65+.06*slim)*wideJump-.30*angleIn+.38*edgeJump*(1-pin))*enter;
    }
    if(impact && this.rise?.fast){
      eye.y=NET+.96;
      eye.z-=.15;
    }
    if(cross){
      eye.z+=.58*cross*open+.12*angle;
      eye.y+=.20*cross*open;
    }
    if(kind==='recv' && shot.platform && !shot.team && this.name==='dig' && head.z>b.z) {
      eye.x=lerp(eye.x,head.x+a.side*2.15,.72);
      eye.y=lerp(eye.y,1.04,.75);
    }
    if(kind==='recv' && head.y<.48 && head.z>b.z && eye.z>head.z) {
      eye.y=Math.max(eye.y,1.27);
    }
    if(block){
      eye.x=lerp(eye.x,head.x+1.28*a.side,.56);
      eye.z=head.z+2.21+.89*width+.49*(1-tall);
      eye.y=lerp(eye.y,Math.max(.85+width*.65,head.y-1.32),.68);
    }
    cam.position.lerp(eye,block ? Math.max(k,.92*enter*fall*room) : k);
    const lens=impact ? lerp(54+5*cross,66+6*cross+6*ss(.015,.12,m.t-m.attackInfo.t),tall) :
      block ? lerp(52,62,tall)+14*width : Math.min(a.from,lerp(37,55,tall));
    cam.fov=lerp(cam.fov,lens+7*deep+4*angle+14*edgeJump*(1-pin)+(14+3*ss(.45,.37,cam.aspect))*wideJump,k);
    shot.close=true;
  }
  // Ride behind the displayed ball. Only the last part of the flight
  // brings the receiving player into focus. Keep the impact hold intact.
  followPlay(tall,b) {
    const {m,cam,name}=this, d=m.dig, pass=m.setPlan;
    if (!LIVE.has(name) || m.human!==0 || m.opt?.drill || this.free || (this.only && this.only!=='square') ||
        m.state==='point' || m.state==='timeout' || m.over || this.court || reduceMotion()) {
      this.flight=null;
      return;
    }
    if (m.state==='pass' && pass && !d) {
      this.passFrame(tall,b);
      return;
    }
    const info=m.attackInfo;
    if (d?.def!==1 || info?.p?.team!==0 || m.hit || this.mark ||
        (name!=='fly' && name!=='rally')) {
      this.flight=null;
      return;
    }
    const pick=d.b, p=pick?.p, from=this.track?.eye || cam.position;
    if (this.flight?.info!==info) {
      // Take the launch position once. A turn of the receiver's wrist
      // should never change which side of the ball we travel along.
      const handed=info.p.d?.lefty ? -1 : 1;
      this.flight={info,start:from.clone(),origin:V().copy(b),side:Math.sign(from.x-b.x)||handed};
    }
    const ride=this.flight;
    if (m.freeze>0 || m.t<=info.t || b.z>=ride.origin.z) {
      if(info.serve && m.freeze<.038 && this.service){
        // Start opening onto the outgoing diagonal during contact.
        // The outgoing velocity is public only once the hand hits.
        const vx=m.ball.vx||0;
        const across=ss(6.2,10,Math.abs(vx))*ss(.63,.38,cam.aspect);
        if(across){
          const t=.017*across*ss(.038,-.036,m.freeze);
          const at=this.gaze??=V();
          this.sight=at.copy(b);
          at.x+=t*vx;
          at.y-=.43;
          cam.fov+=4*across;
        }
      }
      if(!info.serve)ride.start.copy(from);
      return;
    }
    const finish=pick?.P?.z ?? -7;
    const u=clamp((ride.origin.z-b.z)/Math.max(.7,ride.origin.z-finish),0,1);
    const arrive=ss(.40,.99,u);
    const side=ride.side;
    if(!info.serve){
      // Keep the flight in depth on a short, hard diagonal. Diving
      // under the tape to catch up at the last moment costs a second
      // turn and obscures a receiver who is already in the picture.
      const dx=clamp(b.vx??m.ball.vx??0,-22,22);
      const shoulder=Math.abs(dx)>4?Math.sign(dx):side;
      const open=ss(0,.57,u);
      const to=pick?.P;
      const end=to ? to.x : b.x;
      const lane=lerp(b.x,end,arrive*.56);
      const cross=ss(7,16,Math.abs(dx));
      const z=Math.max(-3.7,b.z+4.19+1.66*cross+.86*(1-tall));
      // Once the approach has closed the distance, keep moving
      // towards the net. Pulling back to a preset gap for one frame
      // before chasing the spike makes a visible counter-move.
      const rail=Math.min(z,from.z);
      const over=ss(5,.81,rail);
      cam.position.set(lerp(ride.start.x,lane+shoulder*.78,open),
        lerp(ride.start.y,NET+1.23,over),lerp(Math.min(ride.start.z,from.z),rail,open));
      const at=this.gaze??=V();
      at.copy(b);
      at.x+=dx*.065*(1-ss(.60,.95,u));
      at.y+=lerp(-.18,.33,u);
      this.sight=at;
      cam.fov=lerp(lerp(57,79,tall)+cross*6,lerp(51,59,tall)+cross*10,ss(.46,1,u));
      return;
    }
    // Fly over the tape, then drop into the receiver's half. At a
    // shallow reception stay high enough to see both arms over the net.
    // Close the gap while the jump serve is high. Ease back before the
    // receiver takes the ball so the platform stays in the shot.
    const close=info.style==='jump' ? .84*ss(.04,.56,u)*(1-ss(.76,1,u)) : 0;
    const z=Math.max(-4.6,b.z+lerp(ride.start.z-ride.origin.z,3.48+.35*tall,ss(0,.83,u))-close);
    const top=lerp(ride.start.y,NET+1.05,ss(0,.55,u));
    const y=lerp(top,1.62,ss(-.60,-3.15,z));
    cam.position.set(lerp(ride.start.x,b.x+side*(.32+.55*arrive),ss(0,.68,u)),y,z);
    const at=this.gaze ??= V();
    at.copy(b);
    const face=p && this.ch.get(p)?.wp[5];
    if (p && !d.out && p.act.k==='recv') {
      if (arrive>.33) this.subject=p;
      if (face) at.lerp(face,.25*arrive);
    }
    at.y+=.12*arrive;
    this.sight=at;
    cam.fov=lerp(lerp(48,72,tall),lerp(30,45,tall),ss(.24,.97,u));
  }
  // The receiver owns the first part of the rebound. As the ball
  // rises we pull out along its arc, clearing the tape on the way back.
  passFrame(tall,b) {
    const {m,cam}=this, pass=m.setPlan;
    if (m.state!=='pass' || !pass || this.free || (this.only && this.only!=='square') || m.human!==0 ||
        m.opt?.drill || reduceMotion()) return;
    const home=pass.i===0;
    // A save or serve reception can stay in the low view for the
    // entire contact hold. Catch that pose before handing off to the
    // next setter, who can still be several metres behind the ball.
    const incoming=this.inbound?.launched || (this.flight?.pass===pass && this.flight.reception);
    // The rally may still be framed over the blocker on a quick
    // counter. Start following the rising pass on that same frame.
    const catchShot=home && (this.name==='square' || this.name==='digLow' || this.name==='dig' && incoming);
    if (home ? this.name!=='set' && !catchShot : this.name!=='rally' && this.name!=='fly') return;
    if(this.flight?.pass!==pass) {
      this.flight={pass,t:m.t,from:(this.track?.eye || cam.position).clone(),f:this.track?.f ?? cam.fov,
        reception:home && this.inbound?.launched && this.inbound.catchSide,
        counter:home && this.name==='square'};
    }
    const shot=this.flight, at=this.gaze ??= V();
    const dt=m.t-shot.t, left=pass.ts-m.t;
    const u=Math.max(ss(.065,Math.max(.22,pass.ts-shot.t-.095),dt),ss(.15,.01,left));
    const come=ss(.82,.10,left);
    const s=pass.S, face=s && this.ch.get(s)?.wp[5];
    const x=clamp(b.x,-4,4);
    let eyeWeight=0;
    if(home) {
      // Keep the direction stick's lead on our own set.
      const push=.78*come;
      v1.set(x*.64+.94+(this.sx||0)*.9,2.34,Math.max(b.z+3.35,4.55+.63*tall));
      cam.position.lerp(v1,push);
      cam.fov=lerp(cam.fov,lerp(42,61,tall),push);
      if(shot.counter || shot.reception || dt<.73){
        // Let the new setter's rail pick up gradually from the
        // receiver's shoulder as the ball leaves the platform.
        // Do not chase a locked blocker's old rail to the sideline as
        // the dig already travels infield. Pan before moving to the set.
        const leave=shot.counter ? ss(.28,.86,dt) : ss(.095,.73,dt);
        const stay=(1-leave)*(1-ss(.62,.22,left));
        const open=ss(.005,.34,dt);
        cam.position.lerp(shot.from,stay);
        if(shot.counter){
          const end=(pass.tgt?.x ?? x)+(s?.d?.lefty?-1:1)*1.5;
          cam.position.x=lerp(shot.from.x,end,ss(.21,Math.max(.62,pass.ts-shot.t-.25),dt));
        }
        cam.fov=lerp(cam.fov,shot.f+open*8,stay);
        eyeWeight=.23*(1-open);
      }
    } else {
      const z=Math.max(2.36+.68*tall,b.z+3.95);
      cam.position.set(x*.66+1.10,NET+1.46,z).lerp(shot.from,1-u);
      cam.fov=lerp(shot.f,lerp(39,55,tall)+9*Math.sin(Math.PI*u),u);
    }
    this.subject=come>.38 ? s : dt<.26 ? pass.passer : null;
    at.copy(b);
    // Keep space for the ball to rise without chasing the vertical
    // motion all the way to its apex.
    at.y-=Math.max(0,b.y-1.75)*.42;
    at.y+=.14*(1-u);
    if(face)at.lerp(face,.30*come);
    const receiver=eyeWeight && pass.passer && this.ch.get(pass.passer)?.wp[5];
    if(receiver)at.lerp(receiver,eyeWeight);
    this.sight=at;
    cam.lookAt(at);
  }
  // Follow the visible set to the hitter. Only drop behind the
  // blocking shoulder once the player has actually committed.
  // Only the displayed ball and current, already public contact matter.
  // Never reveal an opponent's intended target ahead of the play.
  cueMark(){
    const {beat,hit,setPlan}=this.m;
    if(!beat || beat.done)return null;
    switch(beat.kind){
      case 'block': case 'gamble': case 'hit': return hit?.pc;
      case 'recv': return beat.who?.act.p;
      case 'set': return setPlan?.tgt;
      case 'jump': return this.jumpTarget(beat.who);
      default: return null;
    }
  }
  readNet(dt,tall,ball) {
    const {m,cam,name}=this, h=m.hit, beat=m.beat;
    if (h || this.relay!==m.attackInfo || (name!=='theirs' && name!=='dig' && name!=='digLow')) this.relay=null;
    if (m.human!==0 || this.free || (this.only && this.only!=='square') || !LIVE.has(name) || m.over || m.state==='point') {
      this.duel=this.relay=null;
      return;
    }
    const active=beat && !beat.done;
    const incoming=h?.p.team===1 && h.opt!=='SV' && h.opt!=='D';
    if (incoming && (name==='theirs' || name==='square')) {
      if (this.duel?.hit!==h) {
        this.duel={hit:h,near:Math.sign((this.track?.eye.x ?? cam.position.x)-h.pc.x)||1,
          rail:0,canRide:!this.only && !m.opt?.drill && !reduceMotion()};
      }
      const shot=this.duel;
      const jumping=m.blk?.list?.some(p=>p.team===0 && p.air && p.act.k==='blk');
      // Start with the public blocking cue. Move past the outside shoulder
      // only if the player actually jumps. A feint keeps the wide defence.
      if(shot.canRide){
        const cue=active && beat.kind==='block';
        const enter=ss(-.96,-.26,m.t-h.th);
        const aim=jumping ? 1 : cue ? .22 : 0;
        shot.rail+=(aim*enter-shot.rail)*(1-Math.exp(-dt*(jumping?15:9)));
      }
    }
    const shot=this.duel;
    if (shot) {
      const released=!incoming && m.attackInfo?.p===shot.hit.p &&
        m.attackInfo.t>=shot.hit.th-.13 && !m.attackInfo.soft;
      if (incoming ? shot.hit!==h || !['theirs','square'].includes(name) :
          !released || (active && beat.kind!=='recv') || !['stuff','theirs','square','dig','digLow'].includes(name)) {
        this.duel=null;
      } else {
        const C=shot.hit.pc;
        if (released && shot.canRide && name!=='stuff') this.relay=m.attackInfo;
        const age=released ? Math.max(0,m.t-m.attackInfo.t) : 0;
        const fade=ss(.015,name==='stuff' ? .31 : .14,age);
        if (shot.canRide && !(active && beat.kind==='recv')) {
          const jumping=(m.blk?.list || []).filter(p=>p.team===0 && p.air && p.act.k==='blk');
          const wall=jumping.length>0;
          const pair=jumping.length>1;
          const track=shot.hit.p;
          const face=this.ch.get(track)?.wp[5];
          // Move down the line of the set, never to the opponent's
          // undisclosed return target. Give the batter the far side of
          // frame and the public blocking cue the near side.
          const lift=ss(-.78,-.24,m.t-shot.hit.th);
          const side=Math.abs(C.x)>1.65 ? -Math.sign(C.x) : shot.near;
          const x=lerp(ball.x,C.x,.39+.29*lift);
          const y=lerp(Math.max(1.7,ball.y-.36),C.y-.45,lift);
          const at=v2.set(x,y,lerp(ball.z,C.z,lift));
          if(face)at.lerp(face,.28*lift);
          const dist=lerp(4.45,2.75+.60*tall,lift);
          const eye=v1.set(.91*x+side*.83,lerp(3.46,2.60,lift),dist);
          // The hard tilt starts on a real jump. Stay on the inside of
          // the antenna, with enough parallax to split hand and face.
          // Delay the push on a wide set until both the rising hands
          // and the ball can share a narrow phone screen.
          const span=Math.abs(ball.x-C.x);
          const rail=wall ? shot.rail*(1-.76*tall*ss(.58,1.72,span)) : 0;
          if (!wall && !active)eye.z=4.5;
          const quick=shot.hit.opt==='Q' || shot.hit.zero;
          if(quick)eye.y+=.39;
          // Start widening at contact on a cross-court ball. Pull back
          // only as far as needed to read both the hands and the cue.
          eye.z+=tall*ss(1.75,4.35,span)*1.6;
          if(rail>0) {
            const rise=ss(-.36,-.075,m.t-shot.hit.th);
            // Two blockers close the outside lane. Line up with
            // the seam between them instead of the second head.
            const offset=side*(pair ? .93 : 1.40);
            const railZ=1.88+.21*tall+(pair ? .56 : 0);
            eye.lerp(v3_.set(C.x+offset,.45+(pair ? .84 : .61)*rise,railZ),rail);
            at.lerp(v3_.set(C.x+side*(pair ? .22 : .04),NET-.13+.16*rise,-.22),rail);
            // Keep the visible contact clear of the blocking arms.
            // A high, deep set puts two bodies on the near side. Lock
            // the exit at take-off, before the camera sees their hands.
            if(shot.lane==null){
              const start=C.x+offset;
              let slide=0, spread=0, back=0;
              const aheadTime=clamp(shot.hit.th-m.t,0,.32);
              for(const p of jumping){
                const rel=side*(p.x+(p.vx||0)*aheadTime-C.x);
                spread=Math.max(spread,rel);
                back=Math.max(back,p.z);
                const ahead=(p.z-C.z)/(railZ-C.z);
                if(ahead<.605 || ahead>1.05)continue;
                const x=lerp(C.x,start,ahead);
                const room=side*(x-p.x);
                if(room<-.20)continue;
                slide=Math.max(slide,(.37-room)/ahead);
              }
              const deep=pair ? ss(1.17,1.94,-C.z) : 0;
              const closed=pair ? 1-ss(.33,.53,spread) : 0;
              const high=ss(.67,1.02,back)*deep;
              const late=!pair && quick ? ss(.79,1.27,back)*(1-ss(.30,.96,Math.abs(C.x-jumping[0].x))) : 0;
              shot.lane=lerp(Math.min(slide,.45)+closed*.20,
                lerp(-.66,.89,closed)+.32*high,deep)-.38*late;
              shot.high=1.38*high+.37*deep*closed+.40*late+deep*(1-closed)*(1-high)*.83;
            }
            eye.x+=side*rail*shot.lane;
            const outside=pair && !quick ? ss(2.9,3.65,Math.abs(C.x))*ss(1.18,.95,-C.z) : 0;
            eye.y+=rail*(shot.high+1.2*outside);
            if(quick)eye.y=Math.max(eye.y,1.9+.26*(1-tall)+rail*shot.high);
            this.netClose=rail;
          }
          cam.position.lerp(eye,1-fade);
          cam.fov=lerp(cam.fov,lerp(lerp(41,62,tall),lerp(51,61,tall)+(pair ? 8 : 0)+11*tall*ss(.38,1.4,span),rail),1-fade);
          // On a quick, a lateral set can cross an entire phone frame
          // before the camera can pan. Allow space on the way *in*,
          // using only the current incoming flight, never the return.
          if(incoming && quick) {
            const lateral=ss(5,9,Math.abs(m.ball.vx||0));
            cam.fov+=(16*ss(1,.45,cam.aspect)+clamp((.5-cam.aspect)*220,0,16))*lateral;
            cam.position.z+=clamp((.45-cam.aspect)*4,0,.38)*lateral;
          }
          if(incoming && name==='square' && cam.aspect>1)
            cam.fov+=5*ss(1,1.7,cam.aspect)*ss(.12,.48,ball.y-C.y);
          this.subject=wall ? jumping[0] : track;
          this.sight=(this.gaze ??= V()).copy(at).lerp(ball,fade);
          cam.lookAt(this.sight);
        }
        if (fade>=1) this.duel=null;
      }
    }
    this.mark=this.cueMark();
    const mark=this.mark;
    if (incoming || this.duel || (mark && beat?.kind!=='hit') || name==='dig' || name==='digLow') {
      this.fitRally(ball,(beat?.kind!=='hit' && mark) || (incoming ? h.pc : null));
    }
  }

  // In a portrait frame a cross-court set can leave one edge while the
  // timing ring enters at the other. Pan by the smallest necessary angle,
  // widening only if the ball and marker cannot fit at once.
  fitRally(ball,mark,guardDt=0,court=false,relay=false) {
    const cam=this.cam;
    // Once the receive cue is public, reserve the bottom of a phone
    // screen for the two buttons. Carry the space through contact even
    // when the next set marker has already replaced the receive marker.
    const dig=!court && guardDt && this.m.human===0 &&
      (this.name==='dig' || this.name==='digLow') && cam.aspect<1;
    const approaching=dig && this.m.beat?.kind==='recv' && !this.m.beat.done;
    const left=approaching ? (this.m.beat.T1 ?? this.m.rt+.52)-this.m.rt : 0;
    const cushion=dig ? ss(1,.68,cam.aspect)*(approaching ? ss(.52,.135,left) :
      this.m.state==='pass' && this.m.setPlan?.i===0 ? 1 : 0) : 0;
    for (let axis=0;axis<2;axis++) {
      const inv=qB.copy(cam.quaternion).invert();
      const b=v2.copy(ball).sub(cam.position).applyQuaternion(inv);
      if (b.z>=-.15) return;
      const r=mark ? v3_.copy(mark).sub(cam.position).applyQuaternion(inv) : null;
      const dual=r && r.z<-.15;
      const scale=axis ? 1 : cam.aspect;
      const t=Math.tan(cam.fov*Math.PI/360)*scale;
      const a=Math.atan2(axis?b.y:b.x,-b.z);
      const y=dual ? Math.atan2(axis?r.y:r.x,-r.z) : a;
      const safe=guardDt ? 1-(cam.userData.bend||0) : 1;
      // Make room for a cross-court exit without snapping the lens
      // to the new heading when the contact hold is released.
      const flight=!court && !dual && this.name==='fly' && this.rise?.face && this.m.t>this.rise.hit.th;
      const ma=guardDt ? (axis ? (a<0 ? .76-.41*cushion : .76) : flight ? .7 : .86)*safe : axis ? (a>0?.54:.62) : .79;
      const edgeY=court ? (y<0 ? .49 : .55) : .72-(approaching && y<0 ? .43*cushion : 0);
      const edgeX=court ? lerp(.47,.81,ss(.55,1,cam.aspect)) : .81;
      const mr=!dual ? ma : guardDt ? (axis ? edgeY : edgeX)*safe : (axis ? (y>0?.39:.43) : .55);
      // Near the lens the ball can take up more room than the usual
      // safety border. Reserve the projected radius, not just its centre.
      const distance=Math.hypot(b.z,axis?b.y:b.x);
      // A bent lens moves the side of the ball further than its centre.
      // On narrow phones keep the entire ink silhouette inside the rail.
      const side=axis ? 1 : 1-ss(.48,.41,cam.aspect)*(1-safe)/(1+cam.aspect*cam.aspect);
      const outer=guardDt && !court ? Math.atan(t*side)-Math.asin(Math.min(1,(BALL_R+.03)/distance)) : Math.PI;
      const l=Math.min(Math.atan(ma*t),Math.max(.02,outer)), k=Math.atan(mr*t);
      const lo=Math.max(a-l,y-k), hi=Math.min(a+l,y+k);
      let delta=clamp(0,lo,hi);
      if (lo>hi) {
        delta=lerp(a,y,l/(l+k));
        const need=Math.max(Math.tan(Math.abs(a-delta))/ma,Math.tan(Math.abs(y-delta))/mr);
        const wide=Math.atan(need/scale)*360/Math.PI;
        if (guardDt && wide>cam.fov+36*guardDt) {
          // During the first few frames the marker may still be moving
          // in from the edge. Preserve the ball without a zoom cut.
          delta=clamp(0,a-l,a+l);
        } else cam.fov=Math.max(cam.fov,Math.min(104,wide));
      }
      if (guardDt && dual) {
        const edge=clamp(0,a-l,a+l);
        const passing=this.flight?.reception && this.flight.pass===this.m.setPlan;
        const limit=(court ? (cam.aspect<1 ? .61 : .48) : relay ? .08+(axis && approaching ? .76*cushion : 0) : passing ? .14 : .84)*guardDt;
        delta=edge+clamp(delta-edge,-limit,limit);
      }
      // Keep the hitting shoulder and face on the inside of a portrait
      // frame. Only use the slack left by the ball and the input ring.
      const orbit=this.orbitAttack && this.orbitAttack===this.m.attackInfo;
      if(!axis && guardDt && !court && this.sideOfPlay && lo<=hi && cam.aspect<.63 &&
         this.rise && ((this.name==='soul' && this.rise.face) || orbit)){
        const head=this.ch.get(this.rise.p)?.wp[5];
        if(head){
          const face=v2.copy(head).sub(cam.position).applyQuaternion(inv);
          const width=Math.atan((this.name==='soul'?.68:.54)*safe*t);
          const yaw=Math.atan2(face.x,-face.z);
          const off=clamp(delta,yaw-width,yaw+width);
          const pace=guardDt*(this.name==='soul'?1:1.55);
          if(face.z<-.4)delta=clamp(delta+clamp(off-delta,-pace,pace),lo,hi);
        }
      }
      if (axis) cam.rotateX(delta);
      else cam.rotateY(-delta);
    }
  }
  // The input camera keeps running underneath. Follow a committed approach
  // from the hitting side, and leave the timing target inside the safe frame.
  attackFrame(dt,tall,ball=this.m.ball) {
    const {m,cam}=this, h=m.hit, info=m.attackInfo;
    const live=LIVE.has(this.name) && m.human===0 && !this.only && !this.free;
    if (!live || m.state==='point' || m.over) {
      this.rise=this.chase=null;
      return;
    }
    if (h && h.p.team===0 && h.opt!=='SV' && h.opt!=='D' && !h.tip && h.th-m.t<.68) {
      if (this.rise?.hit!==h) {
        const p=h.p, fast=h.opt==='Q', heavy=p.key==='ace';
        // The far shoulder can hide the entire hand on an outside set.
        // Choose the striking arm before the approach and keep that
        // side through contact, even if the blockers exchange places.
        const wall=m.blk?.list?.some(q=>q.team!==p.team && q.on!==false);
        const face=wall && !m.opt?.drill && !reduceMotion() && h.pc.z<1.88 && !h.zero;
        const hand=p.d?.lefty ? -1 : 1;
        const angle=face ? hand*.68 : this.angleFor(h,ball);
        this.rise={hit:h,p,fast,heavy,face,age:0,angle,side:Math.sign(angle)||1,
          canRide:!m.opt?.drill && !reduceMotion()};
      }
    }
    const shot=this.rise;
    if (shot) {
      const {hit,p,fast,heavy,side}=shot;
      const following=info?.p===p && info.t>=hit.th-.13 && !info.serve && !info.soft;
      if (hit!==h && (!following || (m.beat && !m.beat.done))) this.rise=null;
      else {
        // Hold the last *displayed* approach frame during hit stop. The sim
        // may already know the rebound. Never lock across an input window.
        if (following && m.freeze>0) shot.heldAt=m.t;
        const hold=following && shot.heldAt===m.t && shot.contact;
        if (hold) {
          cam.position.copy(hold.eye);
          cam.quaternion.copy(hold.q);
          cam.fov=hold.fov;
          this.netClose=hold.netClose??0;
          if (m.freeze>0) this.followSave(tall);
          return;
        }
        shot.age+=dt;
        const after=following?Math.max(0,m.t-info.t):0;
        const cue=SIGNATURE[p.key];
        const rake=cue?.rake ?? .68;
        const tempo=(cue?.beat ?? .045)-.045;
        const lift=ss(fast?-.30:-.45,-.11,m.t-hit.th);
        const snap=ss(fast?-.068:-.081,-.005,m.t-hit.th);
        // Start low, let the hitter climb out of the wide frame, then
        // accelerate past the guiding shoulder in the last part of the swing.
        const drive=ss(0,(fast?.36:.60)+tempo*2,shot.age)*(1-ss(.033,.216,after));
        const open=fast?.88:heavy?.96:.93;
        const C=hit.pc;
        const at=v1.set(lerp(p.x,C.x,.34),lerp(p.y+1.26,C.y,.23+.17*snap),lerp(p.z,C.z,.36));
        if (h===hit) at.x+=.41*(m.ball.x-C.x);
        const arc=rake-.68;
        const chase=ss(.022,.148,after);
        if (following) at.lerp(ball,.83*chase);
        const sweep=ss(-.235,-.02,m.t-hit.th);
        const az=lerp(shot.angle*(.44+.56*lift),shot.angle*.34+.115*C.x,sweep)*(1-.46*chase);
        // Lean into the loaded swing on the existing rail. Keep the
        // hand and ball inside the same framing constraints as a tap.
        const load=h===hit ? m.beat?.load || hit.charge || 0 : hit.charge || 0;
        shot.draw=lerp(shot.draw||0,load,1-Math.exp(-dt*12));
        // Stay off the hitting shoulder until the elbows separate, then
        // follow the turn in. Keep the normal aim axis on an uncharged hit.
        const bow=shot.draw*lift*(1-chase);
        const angle=shot.face ? side*(.31+.24*lift+.10*bow) : az+side*.28*bow*(1-snap);
        const radius=4.45-1.14*lift-.23*snap+.38*chase+.23*arc-(.28+.32*snap)*bow;
        const eye=v2.set(p.x+Math.sin(angle)*radius,
          1.37+p.y*.32+.47*snap-6*tempo-.37*bow,p.z+Math.cos(angle)*radius);
        // See the tape past the swinging shoulder, with the contact above
        // it. A pipe starts further from the net, so keep its real depth.
        const rail=shot.canRide ? ss(-.40,-.064,m.t-hit.th)*(1-chase) : 0;
        if(rail>0){
          const wing=shot.face ? side : Math.abs(C.x)>1.5?Math.sign(C.x):side;
          const shoulder=shot.face ? lerp(1.68,1.04,tall) : lerp(1.56,1.03,tall)+.14*bow;
          eye.x=lerp(eye.x,C.x+wing*shoulder,rail);
          eye.y=lerp(eye.y,NET-.65+.33*snap-.08*bow,rail);
          // A back row spike can leave directly behind the hitter.
          // Climb with take-off so the flight clears the arch of the back.
          eye.y+=1.4*ss(1.82,2.02,C.z)*rail;
          eye.z=lerp(eye.z,Math.max(C.z+1.38,p.z+1.12)+.29*tall,rail);
          at.x=lerp(at.x,C.x,rail);
          at.y=lerp(at.y,NET+.12+.095*snap+(shot.face ? .18*tall : 0),rail);
          if(shot.face){
            eye.z+=rail*(.16+.17*tall);
            // Leave space inside the antenna for a hard diagonal exit.
            // Keep the same framing on a line shot until actual contact.
            const room=ss(2.45,3.7,Math.abs(C.x))*ss(1,.45,cam.aspect);
            at.x-=rail*(wing*.09+Math.sign(C.x)*.22*room);
            eye.z+=rail*room*clamp((.45-cam.aspect)*6,0,.42);
          }
          at.z=lerp(at.z,C.z-.14,rail);
        }
        // On a first-tempo quick the setter still owns the base camera
        // through set stop. Carry that framing across the handoff, rather
        // than moving the timing ring from one side of the net to the other.
        if (hit.zero && !following) {
          const start=shot.start ??= {eye:cam.position.clone(),q:cam.quaternion.clone(),fov:cam.fov};
          cam.position.copy(start.eye);
          cam.quaternion.copy(start.q);
          cam.fov=start.fov;
          eye.z+=.72*lift;
        }
        if(fast && !following && shot.canRide){
          // Start climbing as the first-tempo hitter passes the tape.
          // Looking down the outgoing lane before contact lets the ball
          // clear the head even when hit stop keeps that same view.
          eye.y=lerp(eye.y,NET+.96,ss(-.19,-.024,m.t-hit.th));
        }
        const strength=open*drive;
        this.netClose=rail*strength;
        // Interpolate the gaze point with the eye. Interpolating two
        // rotations instead swings the ring out to the edge mid-travel.
        const look=v3_.set(0,0,-cam.position.distanceTo(at)).applyQuaternion(cam.quaternion)
          .add(cam.position).lerp(at,strength);
        cam.position.lerp(eye,strength);
        const up=v2.copy(UP).applyQuaternion(cam.quaternion).lerp(UP,strength);
        m4.lookAt(cam.position,look,up);
        cam.quaternion.setFromRotationMatrix(m4);
        cam.fov=lerp(cam.fov,lerp(45,60,tall)-lift*4-snap+chase*9+rail*lerp(13,18,tall),strength);
        // Reframe both the ball and contact through the jump-to-hit
        // handoff. Ease the zoom in real time, even during slow motion.
        if (h===hit) {
          this.fitRally(ball,C);
          if (shot.lens!=null) cam.fov=Math.max(cam.fov,shot.lens-dt*(fast?60:40));
          this.keepFlight(ball,this.ch.get(p)?.wp[2] || v1.set(p.x,p.y+1.22,p.z),.61);
        }
        if (!following) {
          const pose=shot.contact ??= { eye: V(), q: new THREE.Quaternion() };
          pose.eye.copy(cam.position);
          pose.q.copy(cam.quaternion);
          pose.fov=cam.fov;
          pose.netClose=this.netClose;
        } else if (!(m.freeze>0)) {
          // The base camera already moved toward the defence under the
          // insert. Ease out of the held framing before it takes over.
          if (shot.contact && shot.heldAt != null) {
            const back=1-ss(0,.102,m.t-shot.heldAt);
            cam.position.lerp(shot.contact.eye,back);
            cam.quaternion.slerp(shot.contact.q,back);
            cam.fov=lerp(cam.fov,shot.contact.fov,back);
          }
          this.keepFlight(ball);
        }
        if (after>=.216) this.rise=null;
      }
    }
    this.followSave(tall);
  }

  // Follow the descending ball after the attack has crossed
  // the tape. Stay on the same side of the line of flight. This shot only
  // belongs to a live opponent dive with no player decision pending.
  followSave(tall) {
    const {m,cam,fx}=this, d=m.dig, pick=d?.b, b=m.ball;
    if (m.beat && !m.beat.done || !['fly','rally'].includes(this.name)) {
      this.chase=null;
      return;
    }
    if (d?.def===1 && !d.out && !d.touched && !d.info?.serve && d.spd>15 &&
        pick && pick.p.act.style==='dive' && pick.P.z< -3.1 && pick.tc>m.t &&
        b.z<-.12 && this.lastDive!==d && m.fate()!=='kill') {
      this.lastDive=d;
      const {p,P,tc}=pick;
      const side=P.x>0?-1:1;
      this.chase={p,tc,side,spot:V().copy(P),rally:m.rally};
      // A reaction glance only on the long, hard chase. Never displace
      // another panel and never let a portrait outlive the dig.
      const c=this.ch.get(p);
      if (!this.fx.onCourt && c && d.spd>=19 && tc-m.t>.24 && !fx.panels.some(x=>x?.l>0)) {
        const eyes=PANEL.eyes(c,MOVE[p.key]?.c || '#c6831e',SIGNATURE[p.key]?.rake);
        eyes.strike=eyes.glance=true;
        const x=.5+.165*side, w=lerp(.20,.318,tall), y=.726;
        const glance=[[x-w,y+.045],[x+w,y+.092],[x+w-.055,y-.022],[x-w,y-.058]];
        fx.panel(1,glance,.185,eyes,{from:side>0?'left':'right',quick:.052});
      }
    }
    const z=this.chase;
    if (!z) return;
    const {p,tc,spot}=z, t=m.t-tc;
    if (t>.315 || z.rally!==m.rally || (d && d!==this.lastDive) || (p.act.k!=='recv' && m.lastTouch!==p)) {
      this.chase=null;
      return;
    }
    // The simulation ball can be over the net already during hit stop.
    // Retain the contact view until release and the last metres of flight.
    if (!z.tracking && (m.freeze>0 || t>0)) return;
    if (!z.tracking && b.z-spot.z>3.8) {
      this.keepFlight(b);
      return;
    }
    z.tracking=true;
    const u=ss(-.18,-.015,t), up=ss(.005,.32,t);
    const root=this.ch.get(p).wp[0];
    // Lead the sliding hand, then let the rebounding ball lift the eye.
    // Keep the rally camera on our side of the net. Lead the gaze
    // towards the dig, with zero weight at both ends of the follow.
    z.begin ??= m.t;
    const w=.68*ss(0,.17,m.t-z.begin)*(1-ss(.025,.30,t));
    const aim=v1.copy(spot).lerp(root,.50).lerp(b,.48-.30*u+.58*up);
    aim.y=Math.max(.60,aim.y+.17);
    m4.lookAt(cam.position,aim,UP);
    cam.quaternion.slerp(qA.setFromRotationMatrix(m4),w);
    cam.fov=lerp(cam.fov,lerp(40,58,tall)+6*up,w);
    this.keepFlight(b,root);
    if ((t>=0 || m.lastTouch===p) && !z.skid) {
      z.skid=true;
      fx.bits.skid(root,spot);
    }
  }
  // The ball can cross most of a narrow display in one frame. Pan the
  // lens only by the excess angle, leaving room for its leading edge.
  keepFlight(b,root,margin=.74) {
    const c=this.cam;
    const local=v3_.copy(b).sub(c.position).applyQuaternion(qB.copy(c.quaternion).invert());
    if (local.z>=-.1) return;
    const yaw=Math.atan2(local.x,-local.z);
    let limit=Math.atan(margin*c.aspect*Math.tan(c.fov*Math.PI/360));
    if (root) {
      // Keep both ends of the play visible even on a diagonal pass.
      local.copy(root).sub(c.position).applyQuaternion(qB);
      const hip=Math.atan2(local.x,-local.z);
      const spread=Math.abs(hip-yaw)*.5;
      if (spread>limit) {
        limit=spread;
        c.fov=Math.min(105,114.592*Math.atan(Math.tan(spread)/(margin*c.aspect)));
      }
      c.rotateY(clamp(0,-limit-Math.min(yaw,hip),limit-Math.max(yaw,hip)));
    } else c.rotateY(clamp(yaw,-limit,limit)-yaw);
  }
  // the line of fire: from the rival's hand (C) toward the spot where her ball will be taken; when = 0 serve in the air or about to be, 1 before the hit, 2 after it
  fire(when) {
    const m = this.m, h = m.hit; if (h && h.pc && h.p.team === 1) this.C0 = { x: h.pc.x, y: h.pc.y, z: h.pc.z }; const C = this.C0; if (!C || m.human !== 0) return null; const w = m.dig && m.dig.def === 0 && m.dig.b ? m.dig.b.p : null, A = when === 2 && w && w.act.k === 'recv' && w.act.p ? w.act.p : when !== 1 && m.dig && m.dig.def === 0 && m.dig.b ? m.dig.b.P : m.hint || (when === 1 && h ? { x: C.x * .45, z: 6.2 } : null); if (!A || when === 1 && !h) return null;
    const f = this.F = this.F || { x: 0, z: 1, D: 7, C }; f.C = C; const dx = A.x - C.x, dz = Math.max(1.2, A.z - C.z), l = Math.hypot(dx, dz), k = clamp((l - 2) / 3, 0, 1); let x = dx / l * k, z = dz / l; const n = Math.hypot(x, z) || 1; f.x = clamp(x / n, -.62, .62); f.z = Math.sqrt(1 - f.x * f.x); f.D = l; return f;
  }
  // The ring is not always in the middle. While it closes it rides with the camera from wherever it came up over to the other side of the picture and stops
  // somewhere else every time. On easy it hardly moves; on normal it has come to rest before the last knock of the count, so the eye can settle; on hard it never rests.
  // The longer the rally, the wider the ride.
  ride(tall) {
    const m = this.m, bt = m.beat, on = bt && !bt.done; if (!on) { this.rb = null; return; } const lv = { easy: 0, hard: 2 }[m.opt.level] ?? 1;
    if (this.rb !== bt) { this.rb = bt; v1.copy(this.wl).project(this.cam); const x0 = v1.z > 1 ? -v1.x : v1.x, from = Math.abs(x0) > .10 ? Math.sign(x0) : -(this.rs || 1), A = [.18, .60, 1.35][lv] * (m.colour(bt) === 'y' || bt.zero ? 0 : 1) * ({ recv: .75, set: .5, jump: .6 }[bt.kind] || 1) * (lv === 2 ? 1 + Math.min(.35, (m.cross || 0) * .05) : 1) * lerp(.6, 1, tall); this.rs = from; this.r1 = [-from * (.20 + Math.random() * .24) * A, (Math.random() * .34 - .14) * A]; this.rT = Math.max(.25, m.realLeft(bt)); }
    const u = clamp(1 - m.realLeft(bt) / this.rT, 0, 1), e = lv === 2 ? u : ss(0, .46, u), X = lerp(.42, .56, tall) * (this.name === 'square' ? .4 : 1); this.wx = clamp(this.wx + this.r1[0] * e * (this.name === 'square' ? .35 : 1), -X, X); if (this.name === 'square') return; this.wy = clamp(this.wy + this.r1[1] * e, lerp(-.34, -.26, tall), .50);
  }
  landing() { const m = this.m, q = m.ball.path; if (!q) return { x: m.ball.x, y: 0, z: m.ball.z }; const T = q.tDown(.105), L = isFinite(T) ? q.at(T) : m.ball; return { x: clamp(L.x, -6, 6), y: 0, z: clamp(L.z, -11, 11) }; }
  // what the picture showed a moment ago, for the soft change
  keep() { const c = this.cam, k = this.old; k.p.copy(c.position); k.q.copy(c.quaternion); k.f = c.fov; k.state=this.m.state; k.ok = true; }
}

// cameras for the comic panels
const F3 = V(), F5 = V(), v3 = V(), v4 = V(), LOOK = [], ARM = [[7, 8], [8, 9], [9, 10], [14, 15], [15, 16], [16, 17]]; for (const a of [.42, .20, .64, 0, .90, 1.20, -.25, -.55]) for (const b of [0, -.28, .26, -.56, -.82]) LOOK.push([a, b]);
// what of the face must stay visible: both eyes, nose, mouth [x, y, z, weight], and how thick the limbs are
const SEEN = [[.033, .000, .090, 1], [-.033, .000, .090, 1], [0, -.030, .105, .7], [0, -.066, .098, .7]], THICK = [.078, .058, .062, .078, .058, .062], PT = SEEN.map(() => V());
// how close a limb comes to the line from a point of the face to the lens (origin o, direction L, one metre long)
const near = (o, L, a, b) => { let m = 9; for (let i = 0; i <= 5; i++) { const u = i / 5, x = a.x + (b.x - a.x) * u - o.x, y = a.y + (b.y - a.y) * u - o.y, z = a.z + (b.z - a.z) * u - o.z, k = clamp(x * L.x + y * L.y + z * L.z, 0, 1.1); if (k > .02) m = Math.min(m, Math.hypot(x - L.x * k, y - L.y * k, z - L.z * k)); } return m; };
const hidden = (c, L) => { let s = 0; for (let i = 0; i < SEEN.length; i++) { let h = 0; for (let j = 0; j < ARM.length; j++) { const [m, n] = ARM[j], r = THICK[j] * c.scale; h = Math.max(h, clamp((r + .022 - near(PT[i], L, c.wp[m], c.wp[n])) / .032, 0, 1)); } s += h * SEEN[i][3]; } return s; };
// which way she is facing (chest and head together), followed softly so that small nods stay visible
const aim = (c, cam, k = .16, hd = 1) => { F3.set(0, 0, 1).applyQuaternion(c.wq[3]); F5.set(0, 0, 1).applyQuaternion(c.wq[5]); const a = Math.atan2(F3.x * .5 + F5.x * hd, F3.z * .5 + F5.z * hd); if (cam.a0 === undefined) return cam.a0 = a; let d = a - cam.a0; d = Math.atan2(Math.sin(d), Math.cos(d)); return cam.a0 += d * k; };
// Hands that say something stay in the picture: the lens opens a little while the lower edge of the picture stays where it is.
const hold = (cam, c) => { if (!c.signs) return; cam.updateMatrixWorld(); const tv = Math.tan(cam.fov * Math.PI / 360), th = tv * cam.aspect; let need = 1; for (const b of [10, 17]) { v3.copy(c.wp[b]).applyMatrix4(cam.matrixWorldInverse); const z = -v3.z; if (z < .3 || v3.y / z < -tv * .90) continue; need = Math.max(need, (Math.abs(v3.x) + .075) / z / th, (v3.y + .10) / z / tv); } need = Math.min(need, 1.34); cam.hk = cam.hk === undefined ? need : cam.hk + (need - cam.hk) * (need > cam.hk ? .11 : .03); if (cam.hk > 1.002) { const a = Math.atan(tv * cam.hk); cam.fov = a * 114.592; cam.rotateX(a - Math.atan(tv)); } };
const only = (c, col, mode, fn, look) => { fn.only = c; fn.col = col; fn.mode = mode; fn.look = look; return fn; };
export const PANEL = {
  // A diving receiver may already face the floor. Keep the panel level
  // with her eyes, leaving room for the jaw and both brow lines.
  flinch: (c,col,rake) => only(c,col,0,cam=>{
    const q=c.wq[5], up=V(0,1,0).applyQuaternion(q), side=V(1,0,0).applyQuaternion(q);
    const eye=((c.m.h.eye?.[1]??1.56)-c.bind[5].y)*c.scale*c.headFit;
    const at=c.wp[5].clone().addScaledVector(up,eye-.024);
    cam.position.set(0,0,.84).applyQuaternion(q).add(at).addScaledVector(side,.18*rake);
    cam.up.copy(up).addScaledVector(side,.055*rake);
    cam.lookAt(at);
    cam.fov=clamp(14.6*c.headFit,12,18);
  }),
  eyes: (c, col, rake=.68) => only(c, col, 0, (cam) => { const h = c.wp[5], q = c.wq[5], f = V(0, 0, 1).applyQuaternion(q), s = V(1, 0, 0).applyQuaternion(q), e = c.m.h.eye || [.04, 1.56, .1], y = (e[1] - c.bind[5].y) * c.scale * c.headFit, u = V(0, 1, 0).applyQuaternion(q); const o = h.clone().addScaledVector(u, y - .004); cam.position.copy(o).addScaledVector(f, .80).addScaledVector(s, .105*rake).addScaledVector(u, -.035); cam.up.copy(u).addScaledVector(s,.075*rake); cam.lookAt(o); cam.fov = clamp(2 * Math.atan(.108 * c.headFit / Math.max(.6, cam.aspect) / .72) * 57.3, 6, 24); }),
  // head and shoulders, turned toward the middle of the screen (sd -1: she looks right, 1: left). The lens looks for
  // the angle nearest to the wanted one from which no arm hides the face.
  bust: (c, sd, col, o = {}) => only(c, col, 1, (cam, k, t) => {
    const h = c.wp[5], q = c.wq[5], f = F3.set(0, 0, 1).applyQuaternion(q), u = F5.set(0, 1, 0).applyQuaternion(q), e = c.m.h.eye || [.04, 1.56, .1], o_ = h.clone().addScaledVector(u, (e[1] - c.bind[5].y) * c.scale * c.headFit - .03).addScaledVector(f, .05), D = o.d || 1.34;
    const y0 = Math.atan2(f.x, f.z), p0 = clamp(Math.asin(clamp(f.y, -1, 1)), -.75, .85); if (cam.y0 === undefined) { cam.y0 = y0; cam.p0 = p0; } let dy = y0 - cam.y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); cam.y0 += dy * .22; cam.p0 += (p0 - cam.p0) * .22;
    const r_ = v4.set(1, 0, 0).applyQuaternion(q), Z = c.scale * c.headFit; SEEN.forEach((e_, i) => PT[i].copy(h).addScaledVector(u, (e[1] - c.bind[5].y + e_[1]) * Z).addScaledVector(r_, e_[0] * Z).addScaledVector(f, e_[2] * Z)); let best = 0, bs = 99; LOOK.forEach(([a, b], i) => { const y = cam.y0 + sd * a, p = clamp(cam.p0 * .8 + b + (o.up || 0), -.7, .95), L = v3.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)); let s = (Math.abs(a - (o.a ?? .42)) + Math.abs(b) * .9) * .8 + (cam.sel === i ? -.22 : 0); const df = f.x * L.x + f.y * L.y + f.z * L.z; s += clamp((.62 - df) / .3, 0, 1) * 1.2; if (s < bs) s += hidden(c, L) * 1.6; if (s < bs) { bs = s; best = i; } }); const [A, B] = LOOK[best]; if (cam.sel === undefined) { cam.A = A; cam.B = B; } cam.sel = best; const kq = t < .10 ? 1 : .16; cam.A += (A - cam.A) * kq; cam.B += (B - cam.B) * kq;
    const y = cam.y0 + sd * cam.A, p = clamp(cam.p0 * .8 + cam.B + (o.up || 0), -.7, .95), d = D - t * .04; cam.position.set(o_.x + Math.sin(y) * Math.cos(p) * d, Math.max(.12, o_.y + Math.sin(p) * d), o_.z + Math.cos(y) * Math.cos(p) * d); cam.up.set(sd * .10, 1, 0); cam.lookAt(o_.x, o_.y + (o.y ?? -.055), o_.z); cam.fov = (o.fov || 20) + 7 * Math.pow(1 - Math.min(1, t / .22), 2); hold(cam, c);
  }),
  // A wide strip with her face in it: from the front, a little from below, eyes and mouth filling the height, the arm she is about to use somewhere beside it.
  // The lens finds an angle from which nothing hides the face, and steps closer with every knock of the count (o.z).
  cut: (c, sd, col, o = {}) => only(c, col, o.gold ? 1 : 0, (cam, k, t) => {
    const h = c.wp[5], q = c.wq[5], f = F3.set(0, 0, 1).applyQuaternion(q), u = F5.set(0, 1, 0).applyQuaternion(q), e = c.m.h.eye || [.04, 1.56, .1], o_ = h.clone().addScaledVector(u, (e[1] - c.bind[5].y) * c.scale * c.headFit - .022).addScaledVector(f, .05), D = 1.30;
    const y0 = Math.atan2(f.x, f.z), p0 = clamp(Math.asin(clamp(f.y, -1, 1)), -.75, .85); if (cam.y0 === undefined) { cam.y0 = y0; cam.p0 = p0; cam.z_ = 0; } let dy = y0 - cam.y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); cam.y0 += dy * .22; cam.p0 += (p0 - cam.p0) * .22;
    const r_ = v4.set(1, 0, 0).applyQuaternion(q), Z = c.scale * c.headFit; SEEN.forEach((e_, i) => PT[i].copy(h).addScaledVector(u, (e[1] - c.bind[5].y + e_[1]) * Z).addScaledVector(r_, e_[0] * Z).addScaledVector(f, e_[2] * Z)); let best = 0, bs = 99; LOOK.forEach(([a, b], i) => { const y = cam.y0 + sd * a, p = clamp(cam.p0 * .8 + b - .10, -.7, .95), L = v3.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)); let s = (Math.abs(a - .30) + Math.abs(b) * .9) * .8 + (cam.sel === i ? -.22 : 0); const df = f.x * L.x + f.y * L.y + f.z * L.z; s += clamp((.72 - df) / .3, 0, 1) * 1.4; if (s < bs) s += hidden(c, L) * 1.8; if (s < bs) { bs = s; best = i; } }); const [A, B] = LOOK[best]; if (cam.sel === undefined) { cam.A = A; cam.B = B; } cam.sel = best; const kq = t < .10 ? 1 : .16; cam.A += (A - cam.A) * kq; cam.B += (B - cam.B) * kq;
    const y = cam.y0 + sd * cam.A, p = clamp(cam.p0 * .8 + cam.B - .10, -.7, .95), wide = clamp((cam.aspect - .9) / 1.3, 0, 1); cam.z_ += ((o.z?.() || 0) - cam.z_) * .30; cam.position.set(o_.x + Math.sin(y) * Math.cos(p) * D, Math.max(.12, o_.y + Math.sin(p) * D), o_.z + Math.cos(y) * Math.cos(p) * D); cam.up.set(sd * .12, 1, 0); const sh = -sd * .085 * wide; cam.lookAt(o_.x + Math.cos(y) * sh, o_.y - (o.strip ? -.012 : .012), o_.z - Math.sin(y) * sh); if (o.strip) { cam.fov = Math.max(4.6, 7.2 - cam.z_ * .7 + 5 * Math.pow(1 - Math.min(1, t / .20), 2)); return; } cam.fov = Math.max(8.5, (o.gold ? 15.5 : 14.5) - .5 * Math.min(2, t) - cam.z_ * (o.gold ? 1.9 : 1.5) + 6 * Math.pow(1 - Math.min(1, t / .22), 2)) * (cam.aspect < 1.3 ? 1.25 : 1);
  }),
  // the whole screen belongs to her: out of the eyes, back to the waist, then a slow push
  splash: (c, col, o = {}) => only(c, col, 1, (cam, k, t) => { const h = c.wp[5], q = c.wp[3], L = cam.aspect > 1, e = 1 - Math.pow(1 - Math.min(1, t / .30), 3), a = aim(c, cam, .08, 0) + (o.a ?? .32) - t * .045, d = lerp(.92, L ? 2.1 : 1.95, e) - t * .055, x = lerp(h.x, q.x * .6 + h.x * .4, e), z = lerp(h.z, q.z * .6 + h.z * .4, e), y = lerp(h.y + .055, L ? h.y - .12 : h.y - .08, e), r = L ? -.52 * e : 0; cam.position.set(x + Math.sin(a) * d + Math.cos(a) * r, y - lerp(.0, .26, e), z + Math.cos(a) * d - Math.sin(a) * r); cam.up.set(lerp(.20, -.07, e), 1, 0); cam.lookAt(x + Math.cos(a) * r, y, z - Math.sin(a) * r); cam.fov = lerp(17, L ? 34 : 33, e); if (t > .30) hold(cam, c); }, true),
  back: (c, col, o = {}) => only(c, col, 1, (cam, k, t) => { const q = c.wp[3], a = aim(c, cam, .1) + Math.PI + (o.a ?? .30) - t * .08; cam.position.set(q.x + Math.sin(a) * 1.65, q.y + .10, q.z + Math.cos(a) * 1.65); cam.up.set(-.06, 1, 0); cam.lookAt(q.x, q.y + .10, q.z); cam.fov = 34 - t * .9; }),
  fist: (c, right, col, o = {}) => only(c, col, 0, (cam, k, t) => { const h = c.wp[right ? 17 : 10], w = c.wp[right ? 15 : 8], x = h.x * .7 + w.x * .3, y = h.y * .7 + w.y * .3, z = h.z * .7 + w.z * .3, a = aim(c, cam, .1) + (right ? .35 : -.35); cam.position.set(x + Math.sin(a) * 1.15, y - .10, z + Math.cos(a) * 1.15); cam.up.set(right ? .10 : -.10, 1, 0); cam.lookAt(x, y, z); cam.fov = 27 - t * 1.2; }),
  feet: (c, side = 1) => (cam) => { const p = c.wp[22], q = c.wp[26], x = (p.x + q.x) / 2, z = (p.z + q.z) / 2, y = Math.min(p.y, q.y); cam.position.set(x + side * 1.25, y + .10, z + .55); cam.up.set(.1 * side, 1, 0); cam.lookAt(x, y + .12, z); cam.fov = 27; },
  hand: (c, r = true) => (cam) => { const h = c.wp[r ? 17 : 10]; cam.position.set(h.x + (r ? 1 : -1) * .7, h.y - .28, h.z + .85); cam.up.set(0, 1, 0); cam.lookAt(h); cam.fov = 30; },
  body: (c, a = .6, d = 2.6, col, versus = false) => only(c, col, 1, (cam) => { const h = c.wp[3]; cam.position.set(h.x + Math.sin(a) * d, h.y - (versus ? .17 : .55), h.z + Math.cos(a) * d); cam.up.set(.05, 1, 0); cam.lookAt(h.x, h.y + (versus ? .115 : .08), h.z); cam.fov = 38; }, versus),
};
