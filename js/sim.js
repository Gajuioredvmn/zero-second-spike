// Match simulation: rules, ball flight, both teams' decisions, button timing.
// Pure logic, no rendering. The animator and camera read this state every frame.
//
// World: x across the court, z along it, net at z = 0. Team 0 plays on z > 0, team 1 on z < 0.
// "Local" coordinates (lx, d): lx = to the player's right when facing the net, d = distance from the net.

import { G, NET, BALL_R, HALF_W, HALF_L, PLAYERS, TEAMS, WINDOWS, LEVELS, ART } from './config.js';
import { Brain } from './brain.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot;

export class RNG {
  constructor(seed = 1) { this.s = seed >>> 0 || 1; }
  next() { let t = this.s += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  range(a, b) { return a + (b - a) * this.next(); }
  gauss() { return Math.sqrt(-2 * Math.log(1 - this.next())) * Math.cos(6.283185 * this.next()); }
  chance(p) { return this.next() < p; }
  pick(a) { return a[Math.floor(this.next() * a.length)]; }
  weighted(o) { let s = 0; for (const k in o) s += o[k]; let r = this.next() * s; for (const k in o) if ((r -= o[k]) <= 0) return k; return Object.keys(o)[0]; }
}

// Ball flight with constant acceleration, so every contact can be predicted exactly.
export class Path {
  constructor(t0, p0, v0, ay, ax = 0) { this.t0 = t0; this.p0 = p0; this.v0 = v0; this.ay = ay; this.ax = ax; this.wob = 0; this.T = 1; this.ph = 0; }
  static to(t0, p0, p1, T, ay = -G, ax = 0) {
    const q = new Path(t0, { ...p0 }, { x: (p1.x - p0.x) / T - .5 * ax * T, y: (p1.y - p0.y) / T - .5 * ay * T, z: (p1.z - p0.z) / T }, ay, ax);
    q.T = T; return q;
  }
  at(t, o = {}) {
    const d = t - this.t0;
    o.x = this.p0.x + this.v0.x * d + .5 * this.ax * d * d; o.y = this.p0.y + this.v0.y * d + .5 * this.ay * d * d; o.z = this.p0.z + this.v0.z * d;
    if (this.wob) { const u = clamp(d / this.T, 0, 1), e = Math.sin(Math.PI * u) * u; o.x += this.wob * Math.sin(u * 9 + this.ph) * e; o.y += this.wob * .45 * Math.sin(u * 7 + this.ph * 2) * e; }
    return o;
  }
  vel(t, o = {}) { const d = t - this.t0; o.x = this.v0.x + this.ax * d; o.y = this.v0.y + this.ay * d; o.z = this.v0.z; return o; }
  // time the ball comes down through height y (Infinity when it never gets that high)
  tDown(y) { const a = .5 * this.ay, b = this.v0.y, c = this.p0.y - y, D = b * b - 4 * a * c; return D < 0 ? Infinity : this.t0 + (-b - Math.sqrt(D)) / (2 * a); }
  tNet() { return Math.abs(this.v0.z) < 1e-6 ? Infinity : this.t0 - this.p0.z / this.v0.z; }
}

// how she feels today moves everything she can do a little: 1 a great day, -1 tired
const shaped = (d, f) => { const o = { ...d, form: f }; for (const k of ['pow', 'jump', 'spd', 'rec', 'blk', 'srv']) o[k] = clamp(d[k] + f * .055, .05, 1); return o; };
class Player {
  constructor(key, team, role, form = 0) {
    const d = form ? shaped(PLAYERS[key], form) : PLAYERS[key]; Object.assign(this, { key, team, role, d, s: team ? -1 : 1 });
    this.reach = d.h * 1.165; this.jumpH = lerp(.70, .99, d.jump); this.blkH = lerp(.54, .74, d.jump) + d.blk * .07; this.spd = lerp(4.6, 6.4, d.spd);
    this.x = this.z = this.y = this.vx = this.vz = 0; this.yaw = team ? 0 : Math.PI; this.look = null;
    this.goal = { x: 0, z: 0, spd: 3, t: 0 }; this.act = { k: 'idle', t0: 0 }; this.air = null; this.landT = -9; this.down = -9; this.slot = 0; this.on = true;
  }
  get front() { return this.slot >= 2 && this.slot <= 4; }
  lx() { return this.x * this.s; }
  dd() { return this.z * this.s; }
  hand(t) { return this.reach + this.heightAt(t); }
  heightAt(t) { if (!this.air) return 0; const u = t - this.air.t0; return u < 0 ? 0 : Math.max(0, this.air.v * u - .5 * G * u * u); }
}

const OPT = ['L', 'Q', 'R', 'P'];

const PASS_RATE = .82, APPROACH_RATE = .85, RECOVER = 2.85;
const HIGH = { recv: .92, jump: .98, block: 1, hit: 1, set: PASS_RATE }; // how fast time runs before it leans back for a touch
const BODY = [[5, .10, .125], [5, .27, .115], [3, .05, .14], [2, .04, .14], [1, .02, .14], [0, -.02, .14]]; // head (now, and when she has straightened up), upper chest, chest, belly, hips: bone, metres above it, radius
const SOLID = [[5, 5, .11, .10], [2, 4, .12, 0], [0, 2, .125, 0], [20, 21, .075, 0], [21, 22, .05, 0], [22, 23, .045, 0], [24, 25, .075, 0], [25, 26, .05, 0], [26, 27, .045, 0], [7, 8, .042, 0], [8, 9, .036, 0], [14, 15, .042, 0], [15, 16, .036, 0]]; // what a dead ball bounces off: from bone to bone, radius, metres above
export const BEAT = 60 / 172; // the pulse of the music
export class Match {
  constructor(o) {
    this.opt = { home: 'gale', away: 'iron', human: 0, level: 'normal', target: 11, cap: 17, ...o, seed: o?.seed ?? ((Math.random() * 0x100000000) >>> 0 || 1) };
    this.rng = new RNG(this.opt.seed); this.fun = new RNG((this.opt.seed ^ 0x9e3779b9) >>> 0); /* only for looks, never for results */ this.human = this.opt.human; this.win = WINDOWS[this.opt.level];
    // A separate stream selects feasible lanes. A different number of
    // candidates must not roll the dice again for the dig, wall or error.
    this.routes = new RNG(this.opt.seed ^ 0x4d6f7665);
    this.t = 0; this.rt = 0; this.ts = 1; this.tsWant = 1; this.freeze = 0; this.ev = []; this.sched = []; this.stick = { x: 0, y: 0 }; this.cal = clamp(this.opt.cal || 0, -.02, .11); this.beat = null;
    this.score = [0, 0]; this.serving = this.rng.chance(.5) ? 0 : 1; this.over = false; this.rally = 0; this.touches = 0; this.cross = 0; this.fast = false;
    this.teams = [this.opt.home, this.opt.away].map((id, i) => this.makeTeam(id, i));
    this.players = this.teams.flatMap(t => t.all);
    this.ball = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, path: null, held: null, free: false, spin: { x: 0, y: 0, z: 0 }, tier: 0, squash: 0 };
    this.stats = { rallies: [], kills: [0, 0], blocks: [0, 0], aces: [0, 0], errors: [0, 0], digs: [0, 0], perfect: 0, press: 0, opt: { L: 0, Q: 0, R: 0, P: 0, D: 0 }, longest: 0, best: 0 };
    this.brain = [new Brain(this, 0), new Brain(this, 1)]; if (this.opt.know) this.brain[1].recall(this.opt.know); this.bond = this.opt.bond || {}; this.heat = 0; this.state = 'intro'; this.streak = [0, 0]; this.soul = [0, 0, 0]; this.tmo = [2, this.human === null ? 0 : this.opt.level === 'hard' ? 2 : 1]; this.subs = 3; // time-outs and changes left
    this.placeForServe(true);
  }

  makeTeam(id, i) {
    const T = TEAMS[id], roles = ['S', 'OH', 'MB', 'OPP', 'OH', 'MB'], tm = { id, T, i, s: i ? -1 : 1, ai: T.ai || { time: .06, read: .18, move: 1.05, rec: .68, smart: .6, adapt: .5, dig: .58, blkTime: .05, w: { L: 1.1, Q: 1, R: .9, P: .7 }, tempo: 1, srv: .65, tip: .12 } };
    if (i === 1 && this.human !== null) { const L = LEVELS[this.opt.level], a = tm.ai; tm.ai = { ...a, time: a.time * L.time, read: a.read + L.read, dig: a.dig + L.dig, rec: Math.min(.96, a.rec + L.rec), blkTime: a.blkTime * L.blk, smart: clamp(a.smart + L.smart, .1, .96), adapt: clamp(a.adapt * L.learn, 0, 1), combo: (a.combo || 0) * L.combo, zero: (a.zero || 0) * L.combo, aim: clamp((a.aim ?? .55) + L.aim, .1, 1), move: a.move * L.move, pow: L.pow }; }
    const F = i ? {} : this.opt.form || {}, turn = i ? 0 : this.opt.turn || 0; tm.rot = (!i && this.opt.six || T.six).map((k, n) => { const p = new Player(k, i, roles[n], F[k]); p.slot = (n + 6 - turn) % 6 + 1; return p; });
    tm.lib = new Player(T.libero, i, 'L', F[T.libero]); tm.all = [...tm.rot, tm.lib]; return tm;
  }

  // --- small helpers ---
  emit(type, o = {}) { this.ev.push({ type, t: this.t, ...o }); }
  at(t, fn, tag) { this.sched.push({ t, fn, tag }); }
  cancel(tag) { this.sched = this.sched.filter(e => e.tag !== tag); }
  isHuman(i) { return this.human === i; }
  W(i, lx, d) { const s = i ? -1 : 1; return { x: s * lx, z: s * d }; }
  court(i) { // six players on the floor; the libero stands in for the back-row middle unless that middle is serving
    const tm = this.teams[i]; return tm.rot.map(p => (p.role === 'MB' && !p.front && !(p.slot === 1 && this.serving === i)) ? tm.lib : p);
  }
  func(i) { // who plays where once the ball is live
    const tm = this.teams[i], c = this.court(i), rot = tm.rot, f = {};
    c.forEach((p, n) => { const base = rot[n], fr = base.front; p.isFront = fr; p.slotNow = base.slot; const r = base.role;
      if (r === 'OH') f[fr ? 'LF' : 'BM'] = p; else if (r === 'MB') f[fr ? 'MF' : 'BL'] = p; else f[fr ? 'RF' : 'BR'] = p; });
    f.S = rot[0]; f.OPP = rot[3]; return f;
  }
  go(p, x, z, spd, extra) { if (p.act.k === 'recv' && p.act.p && this.t < p.act.tc - .01 && !extra?.own) return; p.goal.x = x; // whoever is on her way to the ball is not sent elsewhere
    p.goal.z = z; p.goal.spd = spd ?? p.spd * .8; p.goal.arr = extra?.arr || 0; p.goal.face = extra?.face; p.goal.mate = extra?.mate; }
  goL(p, lx, d, spd, extra) { const w = this.W(p.team, lx, d); this.go(p, w.x, w.z, spd, extra); }
  act(p, k, o = {}) { p.act = { k, t0: this.t, ...o }; }

  // --- rally set-up ---
  placeForServe(snap) {
    this.hint = null;
    this.ball.free = false; this.ball.path = null; this.ball.tier = 0; this.touches = 0; this.cross = 0; this.beat = null; this.sy = null; this.sched = []; this.chain = { r: 0, s: 0, j: 0 }; this.tsWant = 1; this.lastTouch = null;
    for (let i = 0; i < 2; i++) {
      const f = this.func(i), on = new Set(this.court(i)), rec = i !== this.serving;
      for (const p of this.teams[i].all) { p.on = on.has(p); p.air = null; p.y = 0; p.down = -9; if (!p.on) { const n = this.teams[i].all.filter(q => !on.has(q)).indexOf(p); this.go(p, -8.1, p.s * (4.6 + n * .9), 3.4, { face: Math.PI / 2 }); this.act(p, 'bench'); } }
      const glad = this.lastWin === i && !snap, glum = this.lastWin === 1 - i && !snap, set = (p, lx, d) => { p.skip = glad && this.fun.chance(.5); p.slump = glum && this.fun.chance(.45); this.goL(p, lx, d, this.hasty ? 5.0 : p.skip ? 2.5 : p.slump ? 2.2 : 3.6); this.act(p, rec ? 'ready' : 'idle'); };
      if (rec) { set(f.LF, -2.9, 5.6); set(f.BL, 0, 6.3); set(f.BM, 2.9, 5.6); set(f.MF, -.9, 1.7); const S = f.S, O = f.OPP; if (S.isFront) { set(S, 1.3, 1.0); set(O, 3.9, 7.5); } else { set(S, 2.0, 3.4); set(O, 3.7, 2.1); } }
      else {
        set(f.LF, -2.7, 1.1); set(f.MF, 0, 1.0); set(f.RF, 2.7, 1.1); set(f.BL, -2.8, 6.2); set(f.BM, .2, 7.4); set(f.BR, 2.8, 6.2);
        this.server = this.court(i).find((p, n) => this.teams[i].rot[n].slot === 1); this.goL(this.server, 1.2, 12.3, this.hasty ? 5.8 : 3.9); this.act(this.server, 'serveIdle');
      }
      if (snap) for (const p of this.teams[i].all) { p.x = p.goal.x; p.z = p.goal.z; p.vx = p.vz = 0; }
    }
    this.ball.held = this.server; this.state = 'preServe'; this.stT = this.t;
  }

  readyToServe() { const p = this.server; return hyp(p.x - p.goal.x, p.z - p.goal.z) < .25; }

  // --- input from the player ---
  press(b, sub = 0, charge = 0, assisted = false) { // b: 'hit' | 'tip'; the stick direction is read from this.stick; sub: seconds since the last picture
    this.stats.press++;
    if (this.over) { this.skip = true; return; }
    if (this.state === 'serveWait' && this.isHuman(this.serving)) return this.toss(b === 'tip' ? 'float' : 'jump');
    if (this.state === 'point') { if (this.rt - this.stR > .9) this.skip = true; return; } // a late swing at the ball is not a wish to skip
    if (this.state === 'serveWait' && this.t - this.stT > .3 && this.srvStyle) { this.cancel('srv'); const s = this.srvStyle; this.srvStyle = null; return this.toss(s); } // no need to wait for the other side's server
    const bt = this.beat; if (!bt || bt.done) return;
    const e = -this.realLeft(bt) + sub;
    if (-e > this.ringStart(bt)) return this.whiff(bt, e);
    const brace = charge > 0 && bt.kind === 'recv' && !bt.cover && !bt.out && (this.dig?.spd >= 16 || this.dig?.special);
    if (!brace && !assisted && Math.abs(e) < .20) this.cal = clamp(this.cal + e * .12, -.02, .11); // a screen, a finger and an eye all take a moment; the game learns how long and draws the ring that much earlier
    let g = this.judge(e, bt); const blue = this.colour(bt) === 'b', off = bt.kind !== 'jump' && !bt.free && !bt.both && blue !== (b === 'tip'); if (off && bt.kind === 'recv') g = 'b';
    // Holding through a heavy receive is reliable. A timed tap can still
    // earn a perfect and build the chain. Wrong colours keep their penalty.
    if ((brace || assisted) && g === 'p') g = 'g';
    // A mistimed release loses the speed bonus but still commits to its lane.
    if (bt.kind === 'hit' && this.hit && charge === 1) this.hit.aimLocked = true;
    if (charge > 0 && !off && (g === 'g' || g === 'p')) {
      if (brace) this.dig.brace = clamp(charge, 0, 1);
      if (bt.kind === 'hit' && this.hit && (b === 'hit' || this.hit.float))
        this.hit.charge = clamp(charge, 0, 1);
    }
    bt.done = true; bt.grade = g; bt.err = e; this.emit('judge', { beat: bt.kind, grade: g, err: e, who: bt.who, off, col: this.colour(bt) }); if (off) this.emit('wrong', { beat: bt.kind, want: blue ? 'b' : 'r' }); if (bt.kind === 'hit' && this.hit) this.hit.gold = this.colour(bt) === 'y'; if (g === 'p') this.stats.perfect++; this.feed(off ? 0 : g === 'p' ? .055 : g === 'g' ? .030 : .008);
    this.beat = null; bt.fn(g, b);
  }
  colour(bt) { return !bt ? 'r' : bt.sw && this.t >= bt.sw.t ? bt.sw.col : bt.col || 'r'; }
  // Share the outer edge with the HUD. A hard or distant ball needs a
  // more precise press, but it never shortens the time to read the prompt.
  windowFor(bt) {
    return bt.kind === 'recv' ? this.win.dig / (bt.tight || 1) : this.win.g;
  }
  // The opening flash and a tap use the same leading edge. Receives
  // already compensate for difficulty and use the unshifted contact clock.
  ringStart(bt) {
    return bt.kind === 'recv' ? this.windowFor(bt) : Math.min(this.win.o, this.win.g + this.cal);
  }
  whiff(bt, err) {
    bt.done = true;
    bt.err = err;
    this.beat = null;
    this.emit('early', { beat: bt.kind, who: bt.who, err });
    if (bt.kind === 'recv' && bt.who?.act?.k === 'recv') bt.who.act.whiff = true;
    const h = this.hit;
    if ((bt.kind === 'hit' || bt.kind === 'jump') && h?.p && h.p === bt.who) {
      h.whiff = true;
      // The arm goes through early. Don't pull it back towards the ball
      // at contact or drop a serve before it has even left the hand.
      if (bt.kind === 'hit') {
        const a = h.p.act;
        a.whiff = true;
        a.tc = Math.min(bt.ideal, Math.max(this.t + .09, (a.rel ?? this.t) + .14));
        a.swing = a.tc - .08;
      }
      this.at(bt.ideal, () => {
        if (this.hit === h && !h.swung) bt.miss?.();
      }, 'hit');
    } else bt.miss?.();
  }
  judge(e, bt = this.beat) {
    const a = Math.abs(e), w = this.win, k = bt?.tight || 1;
    return a <= w.p / k ? 'p' : a <= w.g / k ? 'g' :
      a <= (bt?.kind === 'recv' ? this.windowFor(bt) : w.o) ? 'o' : 'b';
  }
  setBeat(kind, who, ideal, lead, fn, o = {}) { this.beat = { kind, who, ideal, t0: this.t, lead: Math.max(.12, ideal - this.t), fn, done: false, ...o }; return this.beat; }

  // --- serve ---
  toss(style) {
    const p = this.server, i = p.team, w = this.W(i, 0, 1), t = this.t; this.state = 'toss'; this.ball.held = null; this.serveStyle = style; for (const q of this.players) if (q.on && q !== p && q.goal.spd < 4.6) { q.goal.spd = 4.8; q.skip = q.slump = false; }
    if (style === 'jump') {
      const rel = t + .20, th = t + 1.32, v = Math.sqrt(2 * G * p.jumpH), rise = v / G * .93, tj = th - rise, pcD = 8.95, hx = (p.d.lefty ? 1 : -1) * .2, pc = { ...this.W(i, p.lx(), pcD), y: p.reach + p.jumpH * .97 - .05 };
      const from = { x: p.x, y: 1.62, z: p.z - p.s * .52 }; this.setPath(Path.to(rel, from, pc, th - rel)); this.ball.tossT = rel;
      this.act(p, 'serve', { tj, tc: th, style, p: pc, rel }); this.hit = { p, tj, th, v, pc, opt: 'SV', to: this.W(i, p.lx() + hx, 9.75), jumped: false };
      this.goL(p, p.lx() + hx, 9.75, 5.2, { arr: tj });
      if (this.isHuman(i)) this.setBeat('jump', p, tj - .012, 1, (g) => this.jumpNow(g), { miss: () => this.idle() }); else this.at(tj, () => this.jumpNow('g'), 'jump');
    } else {
      const rel = t + .34, th = t + 1.08, d1 = p.dd() - .78, pc = { ...this.W(i, p.lx(), d1 - .30), y: p.reach + .02 }; pc.x = p.x - p.s * (p.d.lefty ? -.20 : .20) * -1; this.setPath(Path.to(rel, { x: p.x + p.s * (p.d.lefty ? .1 : -.1), y: 1.72, z: p.z - p.s * .50 }, pc, th - rel)); this.ball.tossT = rel;
      this.act(p, 'serve', { tj: th, tc: th, style, p: pc, rel }); this.hit = { p, tj: th, th, tc: th, v: 0, pc, opt: 'SV', jumped: true, float: true, jg: 'g' }; this.goL(p, p.lx(), d1, 2.2, { arr: th }); this.at(th + .55, () => { if (p.act.k === 'serve') { this.act(p, 'ready'); this.recover(p, 'serve'); } }, 'land');
      if (this.isHuman(i)) { p.act.swing = th - .09; this.setBeat('hit', p, th - .012, .9, (g) => this.swing(g, 'hit'), { miss: () => this.idle(), col: 'b', free: true }); } else this.aiSwing(this.hit, th);
    }
    if (!this.isHuman(i)) { this.hit.target = this.brain[i].aim(this.hit.pc, { serve: 1, spd: style === 'jump' ? 20 : 13.5 }); this.hint = this.hit.target; } this.emit('toss', { p, style });
  }

  jumpNow(g, small) { // take off for a spike or a jump serve
    const h = this.hit; if (!h || h.jumped) return; const p = h.p, F = { p: 1.0, g: .93, o: .84, b: .76, a: .86 }[g];
    h.jumped = true; h.jg = g; const v = h.v * Math.sqrt(F); const left = Math.max(.16, h.th - this.t);
    p.air = { t0: this.t, v }; const bx = h.pc.x - p.s * (p.d.lefty ? -.22 : .22), bz = h.pc.z + p.s * .28;
    p.vx = clamp((bx - p.x) / left, -4.4, 4.4); p.vz = clamp((bz - p.z) / left, -4.6, 4.6); p.act.tj = this.t; p.act.jumped = true;
    this.emit('jump', { p, grade: g, opt: h.opt });
    if (small) return;
    // the ball is met where the hand can reach it: a weaker jump means a later, lower contact
    let tc = h.th; const q_ = this.ball.path, lim = q_ ? this.t + 2 * v / G - .10 : 0; let best = 9; for (let t = Math.max(h.th - .03, this.t + .16); t < lim; t += .01) { const over = q_.at(t).y - (p.reach + p.heightAt(t) - .02); if (over < best - .002) { best = over; tc = t; } if (over <= 0) break; } // while she is in the air, never after it: if it stays just out of reach she takes it where it comes closest
    if (h.opt === 'Q') tc = h.th; h.tc = tc; p.act.tc = tc;
    if (this.isHuman(p.team)) { if (h.opt !== 'SV') { if (g === 'p') this.chain.j = 1; this.soul[2] = g === 'p' ? 2 : g === 'g' ? 1 : 0; } else this.chain.j = g === 'p' ? 1 : 0; p.act.swing = tc - .085; this.setBeat('hit', p, tc - .012, .4, (gr, b) => this.swing(gr, b), { miss: () => this.idle(), aim: true, ...(h.opt === 'SV' ? { free: true } : this.ringOf(h, tc)) }); }
    else this.aiSwing(h, tc);
  }

  // every clean touch fills the gauge, a quarter for each of the four characters 一球入魂; when all four are there, the whole soul goes into the next spike
  ready() { return this.heat >= .999; }
  feed(v) { const a = Math.floor(this.heat * 4 + .001); this.heat = Math.min(1, this.heat + v); const b = Math.floor(this.heat * 4 + .001); if (b > a) this.emit('soul', { n: b }); }
  ringOf(h, tc) { const shut = h.wall === 'closed'; if (this.ready()) return { col: 'y', both: 1 }; const o = { col: shut ? 'b' : 'r' }; if (this.opt.level === 'hard' && !h.zero && h.wall && h.wall !== 'one' && this.rng.chance(.30)) { o.sw = { t: lerp(this.t, tc - .07, .42), col: o.col }; o.col = shut ? 'r' : 'b'; } return o; } // on the hardest level the wall may close, or open, at the last moment
  wallAhead(h) { const B = this.blk; if (!B || B.def === h.p.team) return; h.wall = B.wall || ''; const L = B.list.filter(p => Math.abs((p.act.tgt ?? p.x) - h.pc.x) < 2.0); this.emit('wall', { p: h.p, kind: h.wall, xs: L.map(p => p.act.tgt ?? p.x), who: L, gap: B.gap, ready: this.ready() }); }
  swing(g, b) { // the player pressed: the arm comes through and meets the ball a moment later
    const h = this.hit; if (!h || h.swung) return; h.swung = true; h.hg = g; h.tip = b === 'tip'; this.tsWant = 1;
    const tc = Math.max(this.t + .010, (h.tc || h.th) - .055), A = h.p.act; A.tc = tc; A.swing = Math.min(A.swing ?? tc, tc - .05); A.tip = h.tip; if (this.ball.path) { h.touch = this.ball.path.at(tc); A.p = { ...h.touch }; } h.aim = { x: this.stick.x, y: this.stick.y };
    this.at(tc, () => this.contact(h), 'hit');
  }
  // Without a press nothing happens: she stays on the floor, or hangs in the air with her arm drawn back, and the ball comes down by itself.
  idle() {
    const h = this.hit; if (!h || h.swung) return; const p = h.p; h.swung = true; this.hit = null; if (!p.act.whiff) { p.act.swing = undefined; p.act.none = this.t; } if (!p.air) { this.act(p, 'ready'); this.go(p, p.x + p.vx * .14, p.z + p.vz * .14, 2.6, { face: 'ball' }); } this.letFall(p);
  }
  fumble(pl) { // the setter's hands were not ready: it slips through her fingers and drops beside her
    const S = pl.S, pos = this.ball.path.at(this.t); let q = null; this.beat = null; this.touches = 2; this.state = 'set'; this.releaseHitters(pl, null); for (let k = 0; k < 12; k++) { const a = this.fun.next() * 6.283, v = 1.3 + k * .12; q = new Path(this.t, { ...pos }, { x: Math.cos(a) * v, y: .9 + this.fun.next(), z: Math.sin(a) * v }, -G); if (this.clearOf(S, q)) break; }
    this.setPath(q); this.ball.spin = { x: 5, y: 2, z: 4 }; S.act.none = this.t; this.lastTouch = S; this.emit('shank', { p: S, pos, speed: 3, slip: true }); this.letFall(S);
  }
  letFall(p) { // what the setter has put up comes down again on our side: a ball nobody hits never goes over by itself
    const q = this.ball.path, s = p.s; p.err_ = true; if (!this.lastTouch || this.state === 'toss') this.lastTouch = p; this.attackInfo = { p, kind: 'drop', spd: 4, tier: 0, serve: false, opt: 'O', t: this.t }; this.loosen(1 - p.team);
    const b = this.ball, T = Math.max(.1, q.tDown(BALL_R) - this.t); b.vz = s * Math.max(s * b.vz, -(s * b.z - .26) / T); b.vx = clamp(b.vx, -4.2, 4.2);
  }
  // From here on it is a loose ball: it bounces off whoever and whatever is in the way, and the first time it meets the floor the rally is over.
  loosen(from) { const b = this.ball, q = b.path, P = q.at(this.t), v = q.vel(this.t); this.cancel('ball'); Object.assign(b, { x: P.x, y: P.y, z: P.z, vx: v.x, vy: v.y, vz: v.z, path: null, free: true }); this.loose = { from, t: this.t }; }
  aiSwing(h, tc) {
    const ai = this.teams[h.p.team].ai, e = Math.abs(this.rng.gauss()) * ai.time; h.hg = e < .03 ? 'p' : e < .08 ? 'g' : 'o'; h.p.act.swing = tc - .1; this.at(tc, () => { h.swung = true; this.contact(h); }, 'hit');
    if (h.opt !== 'SV') this.aiPickCourse(h); // she has made up her mind when she leaves the floor, and changes it only if hands are in the way
    this.at(tc - .12, () => { if (h.opt !== 'SV') { if (!h.tip && this.blockedAt(1 - h.p.team, h, h.target) > .5) { const g = this.court(1 - h.p.team).filter(b => b.act.k === 'blk' && b.air && Math.abs(b.x - h.pc.x) < 1.3).map(b => b.act.g), sees = ai.smart * .85 - (g.includes('p') ? .34 : g.includes('g') ? .15 : 0); if (this.rng.chance(sees)) this.aiPickCourse(h, false, true); } h.p.act.dirYaw = this.aimYaw(h.p, h.target, h.pc); } h.p.act.tip = h.tip; }, 'hit');
  }

  // --- turning a swing into a flight ---
  contact(h) {
    const p = h.p, i = p.team, s = p.s, pos = this.ball.path.at(this.t), human = this.isHuman(i), gf = { p: 1, g: .87, o: .68, b: .5, a: .5 }[h.hg], jf = { p: 1, g: .95, o: .87, b: .8, a: .87 }[h.jg || 'g'];
    const serve = h.opt === 'SV'; let ch = human ? (serve ? (h.jg === 'p' ? 2 : 0) : this.chain.r + this.chain.s + this.chain.j) : (h.aiChain ?? 0); if (h.hg === 'p' && human) ch++;
    const special = human ? !!h.gold && (!h.tip || h.opt === 'D') && !serve && h.hg !== 'a' : !!h.aiSpecial, art = special ? ART[p.key] || 'break' : ''; if (special && h.opt === 'D') h.tip = false; if (special && human) { this.heat = 0; ch = Math.max(ch, 4); } const tier = special ? 3 : Math.min(2, Math.max(0, ch - 1));
    pos.z = Math.sign(pos.z || s) * Math.max(Math.abs(pos.z), .16);
    let tgt = h.target || this.aimTarget(i, h, h.aim || { x: 0, y: 0 }); if (art) tgt = this.artTarget(art, i, h, tgt, pos); const er = (art ? .45 : h.sq ? .35 : 1) * { p: .10, g: .34, o: .75, b: 1.15, a: .55 }[h.hg] * (h.tip ? .7 : 1) * (serve ? 1.25 : 1); if (!h.tip && h.hg === 'a') tgt = { x: tgt.x * .4, z: -s * 6.3 };
    tgt = { x: tgt.x + this.rng.gauss() * er * .55, y: BALL_R, z: tgt.z + this.rng.gauss() * er * .75 };
    let power = (human ? 1 : this.teams[i].ai.pow || 1) * (serve ? p.d.srv : p.d.pow) * (.5 + .5 * gf) * (.55 + .45 * jf) + tier * .045 + (special ? .12 : h.sq ? .10 : 0), ay, ax = 0, T, path, kind = 'spike';
    const dist = hyp(tgt.x - pos.x, tgt.z - pos.z);
    const charge = h.tip ? 0 : h.charge || 0;
    if (charge) p.act.charge = charge;
    if (h.tip) { let top = 0; if (h.hg === 'p' || h.hg === 'g') for (const b of this.court(1 - i)) if (b.act.k === 'blk' && Math.abs((b.act.tgt ?? b.x) - pos.x) < 1.0) top = Math.max(top, b.reach + b.blkH + .16); kind = 'tip'; path = this.clearNet(pos, tgt, .50 + dist * .040, -G, Math.max(.16, top - NET)); power = .15; }
    else if (serve) {
      kind = 'serve'; if (h.float) { path = this.clearNet(pos, tgt, dist / lerp(13.2, 15.2, gf), -G * .86, .2); path.wob = lerp(.18, .5, p.d.srv) * gf; path.ph = this.rng.range(0, 6); }
      else { ay = -(G + 6.5 + power * 3); path = this.clearNet(pos, tgt, dist / lerp(15.5, 23.5, power), ay, .12); if (p.d.lefty) { ax = 5 * s; path = this.clearNet(pos, tgt, path.T, ay, .12, ax); } }
      if (h.hg === 'b' || (h.hg === 'o' && this.rng.chance(.12))) { path = this.rng.chance(.5) ? Path.to(this.t, pos, { x: tgt.x * .4, y: NET - .3, z: 0 }, .5, -G) : this.clearNet(pos, { ...tgt, z: -s * 10.4 }, path.T, ay || -G, .3); }
    } else {
      const sp = lerp(12.5, 26.5, clamp(power, 0, 1.15)); ay = -(G + 7 + power * 5);
      if (h.hg === 'a') { kind = 'roll'; path = this.clearNet(pos, tgt, dist / 9.5, -G, .35); } else {
        if (art === 'curve') ax = (h.bend = Math.abs(tgt.x) > .6 ? Math.sign(tgt.x) : p.d.lefty ? 1 : -1) * 76; path = art === 'trick' ? this.clearNet(pos, tgt, dist / 19, -40, .05) : this.clearNet(pos, tgt, dist / (sp * (art === 'flash' ? 1.28 : art === 'curve' ? 1.08 : art === 'moon' ? .76 : 1)), ay, art === 'moon' ? .02 : .05, ax); if (art === 'drift') { path = this.clearNet(pos, tgt, dist / (sp * .74), -G * 1.25, .12); path.wob = .62; path.ph = this.rng.range(0, 6); }
        if (h.hg === 'b' && !art && this.rng.chance(.3)) path = Path.to(this.t, pos, { x: pos.x * .9, y: NET - .22, z: 0 }, Math.abs(pos.z) / 11 + .02, -G);
      }
    }
    if (charge) {
      // Retime AFTER net clearance. Changing the requested duration beforehand
      // can make clearNet add a step and actually slow down a float serve.
      const k = 1 + charge * (h.float ? .045 : serve ? .085 : .10);
      path.T /= k;
      path.v0.x *= k; path.v0.y *= k; path.v0.z *= k;
      path.ax *= k*k; path.ay *= k*k;
    }
    p.act.dirYaw = this.aimYaw(p, tgt, pos); this.setPath(path); this.offBlock = null; this.ball.tier = tier; this.lastTouch = p; this.hit = null; this.cancel('jump'); this.beat = null;
    const v = path.v0, spd = hyp(v.x, v.y, v.z); this.ball.spin = kind === 'tip' ? { x: -s * 4, y: 0, z: 0 } : h.float ? { x: 0, y: .6, z: 0 } : { x: -s * (18 + 30 * power), y: ax ? ax * 2 : 0, z: 0 };
    if (!serve) this.touches = 3;
    this.emit(serve ? 'serve' : 'attack', { p, kind, speed: spd, charge, tier, special, art, grade: h.hg, opt: h.opt, pos, target: tgt, tip: h.tip, chain: ch, human, zero: !!h.zero, wall: h.wall, sq: h.sq || null });
    this.attackInfo = { p, kind, spd, tier, special, art, mix: !!h.mix, serve, style: serve ? (h.float ? 'float' : 'jump') : '', opt: h.opt, t: this.t, zero: !!h.zero, wall: h.wall, soft: this.sat, hg: h.hg, luck: this.rng.next(), wary: this.brain[1 - i].wary(), read: this.guess?.k === h.opt, sq: h.sq || null };  this.sat = false; if (human && !serve) this.stats.opt[h.opt] !== undefined && this.stats.opt[h.opt]++;
    if (!serve && h.opt !== 'D') this.brain[1 - i].sawBall(tgt, h.opt, p.key, h.tip); p.act.done = true; this.afterCross(path, i);
  }

  // where a finishing move goes; the stick still says to which side
  artTarget(art, i, h, tgt, pos) {
    // Special shots can reshape the flight, but cannot search for a new gap once locked.
    const s = i ? -1 : 1, sx = Math.abs(h.aim?.x || 0) > .3 ? Math.sign(h.aim.x) : 0, D = this.court(1 - i).filter(p => !p.air && p.act.k !== 'blk'), free = L => h.aimLocked ? tgt : L.map(([x, d]) => ({ x, z: -s * d })).sort((a, b) => Math.min(...D.map(p => hyp(p.x - b.x, p.z - b.z))) - Math.min(...D.map(p => hyp(p.x - a.x, p.z - a.z))))[0];
    if (art === 'moon') { const c = sx || Math.sign(free([[-3.95, 2.6], [3.95, 2.6]]).x); return { x: c * 3.95, z: -s * (2.35 + this.rng.next() * .5) }; }
    if (art === 'curve') return sx ? { x: sx * 4.0, z: tgt.z } : free([[-4, 7.6], [4, 7.6], [-4, 5.4], [4, 5.4]]); if (art === 'verdict' || art === 'line' || art === 'trick') return i === this.human && sx ? { x: sx * 3.9, z: -s * 8.0 } : free(art === 'line' ? [[Math.sign(pos.x || 1) * 4.0, 8.2], [Math.sign(pos.x || 1) * 4.0, 6.4]] : [[-3.9, 8.2], [3.9, 8.2], [0, 8.3], [-3.9, 3.4], [3.9, 3.4]]);
    if (art === 'drift') return sx ? { x: sx * 3.6, z: -s * 7.4 } : free([[-3.6, 7.6], [3.6, 7.6], [0, 8.0], [-3.4, 4.8], [3.4, 4.8]]);
    if (art === 'high') return { x: clamp(tgt.x, -3.6, 3.6), z: -s * clamp(Math.abs(tgt.z), 3.6, 6.6) }; return tgt;
  }
  aimYaw(p, w, from) { let d = (Math.atan2(w.x - from.x, w.z - from.z) - (p.s > 0 ? Math.PI : 0)) % 6.283185; if (d > Math.PI) d -= 6.283185; if (d < -Math.PI) d += 6.283185; return clamp(d, -.7, .7) * .6; }
  // slow a flight down (or push it deeper) until it clears the tape
  clearNet(p0, p1, T, ay, gap, ax = 0) {
    let q = Path.to(this.t, p0, p1, T, ay, ax); if (p0.z * p1.z > 0) return q; const need = NET + BALL_R + gap, tg = { ...p1 };
    for (let n = 0; n < 60; n++) { const y = q.at(q.tNet()).y; if (y >= need) break; if (n % 3 === 2 && Math.abs(tg.z) < 8.3) tg.z += Math.sign(tg.z) * .22; else T *= 1.03; q = Path.to(this.t, p0, tg, T, ay, ax); }
    return q;
  }

  neutralAim(h) {
    return { x: h.opt === 'SV' ? 0 : -Math.sign(h.pc.x || 1) * 1.5, z: h.p.s * -6.8 };
  }
  aimTarget(i, h, st) { // stick -> landing spot on the far court (up = deep, down = steep)
    const s = i ? -1 : 1, m = hyp(st.x, st.y), p = h.p;
    if (h.tip) return m < .25 ? this.openSpot(i, true) : { x: clamp(st.x, -1, 1) * 3.9, z: -s * (2.9 + clamp(st.y, -1, 1) * 1.3) };
    // Locking at centre commits to the default marker too. Only an
    // unlocked shot can automatically pick another lane at contact.
    if (m < .25 && h.aimLocked) return this.neutralAim(h);
    if (m < .25) return h.opt === 'SV' ? { x: this.rng.range(-2.6, 2.6), z: -s * 7.2 } : this.openSpot(i, false, h);
    return { x: clamp(st.x * 1.12, -1, 1) * 4.2, z: -s * clamp(6.0 + st.y * 3.0, h.opt === 'SV' ? 4 : 2.9, 8.72) };
  }
  openSpot(i, short, h) { // a sensible default course: decent, but a player who aims does better
    const s = i ? -1 : 1, D = this.court(1 - i).filter(p => !p.air), px = h ? h.pc.x : 0; let best = null, bs = -1e9;
    const bx = short ? clamp(this.hit?.pc?.x ?? 0, -3.4, 3.4) : 0, C = short ? [[bx, 1.7], [bx * .7, 2.1], [bx * .4, 2.6], [-2.6, 2.4], [2.6, 2.4], [0, 3.2]] : [[-3.2, 7.4], [0, 7.8], [3.2, 7.4], [-3.4, 5], [3.4, 5], [-1.6, 6.2], [1.6, 6.2]];
    for (const [x, z] of C) { const w = { x, z: -s * z }; let m = 9; for (const p of D) m = Math.min(m, hyp(p.x - w.x, p.z - w.z)); const b = h ? this.blockedAt(1 - i, h, w) : 0, v = m * .5 - b * 2 + this.rng.gauss() * .6; if (v > bs) { bs = v; best = w; } }
    return best;
  }
  // would a straight ball to `w` run into the hands? 0 = clear, 1 = solid
  blockedAt(def, h, w, tNow = this.t) {
    const c = h.pc, u = Math.abs(c.z) / Math.max(.3, Math.abs(c.z) + Math.abs(w.z)), x = lerp(c.x, w.x, u), y = lerp(c.y, 0, u) + .12; let m = 0;
    for (const b of this.court(def)) { if (b.act.k !== 'blk') continue; const top = b.air ? b.reach + b.blkH : b.reach + b.blkH * .8, dx = Math.abs(x - (b.act.x ?? b.x)); if (dx < .40 && y < top + .08) m = Math.max(m, dx < .24 && y < top - .05 ? 1 : .6); }
    return m;
  }
  preview() { // for the aiming marker on screen
    const h = this.hit; if (!h || !this.isHuman(h.p.team)) return null; const st = this.stick, m = hyp(st.x, st.y); const w = m < .25 ? this.neutralAim(h) : this.aimTarget(h.p.team, h, st);
    return { ...w, free:m<.25, m, block: h.opt === 'SV' ? 0 : this.blockedAt(1 - h.p.team, h, w) };
  }
  aiPickCourse(h, early, again) { // the rival spiker looks at the block, the floor and at who is standing there; most of the time it is the lane she had in mind from the start
    const i = h.p.team, B = this.brain[i], aim = o => B.aim(h.pc, { h, spd: lerp(17, 25, h.p.d.pow), ...o }); if (early) { h.pre = aim({}); if (h.plan) h.soft = B.aim(h.pc, { short: 1, spd: 7 }); this.hint = h.plan ? h.soft : h.pre; this.takeAim(h); return; }
    const sq = !again && this.square(h); if (!sq) { if (h.sq) this.emit('unlock', { p: h.p }); h.sq = null; } h.target = sq || aim({ again, pre: again ? null : h.pre, from: again ? h.target : null }); const nb = this.court(1 - i).filter(p => p.act.k === 'blk' && Math.abs(p.x - h.pc.x) < 1.4).length;
    if (h.sq) ; else if (h.plan !== undefined ? h.plan : this.rng.chance(B.feint(h.opt) * (nb >= 2 ? 1.5 : .7))) { h.tip = true; h.target = h.soft || B.aim(h.pc, { short: 1, spd: 7 }); } this.hint = h.target; if (again) return; B.went(h.target);
    const ai = this.teams[i].ai; h.aiChain = this.rng.chance(.25 + ai.smart * .35) ? 2 : 1; const star = !!h.p.d.star; h.aiSpecial = !h.tip && !h.sq && h.hg === 'p' && star && this.passQ > .7 && this.rng.chance(LEVELS[this.opt.level].star + this.cross * .03); if (h.aiSpecial) this.emit('charge', { p: h.p });
  }

  // Now and then somebody with a heavy arm does not look for a gap. She picks one of ours and hits straight at her, and everybody can see it coming: this one is about standing firm.
  takeAim(h) {
    const p = h.p, i = p.team, o = 1 - i; if (this.human !== o || h.plan || h.zero || h.mix || h.opt === 'Q' || this.passQ < .5 || this.rally < (this.sqR ?? 1)) return; const heavy = clamp((p.d.pow - .58) / .24, 0, 1) * (p.d.star ? 1 : .75); if (!this.rng.chance(.95 * heavy)) return;
    let best = null, bs = -9; for (const q of this.court(o)) { if (q.isFront || q.air || q.down > this.t || q.act.k === 'blk' || q.act.k === 'blkReady') continue; const g = q.goal, d = Math.abs(g.z), dx = Math.abs(g.x - h.pc.x); if (d < 4.6 || d > 8.2 || dx > 5) continue; const v = -Math.abs(d - 6.3) * .3 - dx * .12 + (q.role === 'L' ? .25 : 0) - (q.role === 'S' ? .3 : 0) + this.rng.next() * .5 - this.blockedAt(o, h, this.through(h.pc, g)) * 1.6; if (v > bs) { bs = v; best = q; } }
    if (!best || bs < -2.2) return; h.sq = best; this.sqR = this.rally + 1 + (this.rng.next() * 3 | 0); this.hint = { x: best.goal.x, z: best.goal.z }; this.emit('lock', { p, at: best, T: h.th - this.t });
  }
  // the ball goes through the place where her forearms are and would come down behind her; null if hands or anything else are in the way
  square(h) { const q = h.sq; if (!q || q.air || q.down > this.t || q.act.k === 'blk') return null; const w = this.through(h.pc, q); return this.blockedAt(q.team, h, w) > .5 ? null : w; }
  through(c, q) { const dx = q.x - c.x, dz = q.z - c.z, l = hyp(dx, dz) || 1, e = clamp((8.6 - Math.abs(q.z)) / Math.max(.2, Math.abs(dz) / l), 0, 1.7); return { x: q.x + dx / l * e, z: q.z + dz / l * e }; }

  setPath(p) { this.loose = null; this.ball.path = p; this.ball.free = false; this.ball.held = null; }

  // --- the ball is on its way over the net ---
  afterCross(path, from) {
    const def = 1 - from, tn = path.tNet(), info = this.attackInfo; this.cancel('ball');
    const land = path.tDown(BALL_R), L = path.at(land);
    if (tn > land || tn < this.t) { this.at(land, () => this.floor(path, from), 'ball'); if (info.serve || true) this.readyDefense(def, null); return; }
    const N = path.at(tn);
    if (N.y < NET + BALL_R * .55 || Math.abs(N.x) > HALF_W + .05) { // into the net, or outside the antenna
      if (N.y < NET + BALL_R * .55) { this.at(tn - .006, () => this.intoNet(path, from), 'ball'); return; }
    }
    if (!info.serve) {
      // Only the nearest reachable palm tracks this ball. The second
      // jumper protects the seam without chasing her team-mate's hand.
      const read = this.netReach(def, N, tn);
      this.netWindow(def,path,tn,read);
      if (read) this.wallTarget(read, N, tn);
      this.at(Math.max(this.t, tn - .012), () => { if (!this.checkBlock(path, from, tn)) this.planDefense(path, from, info.spd); }, 'ball'); if (info.kind !== 'tip' && info.kind !== 'roll') this.planDefense(path, from, info.spd, true);
    } else this.planDefense(path, from, info.spd);
  }

  intoNet(path, from) {
    const N = path.at(this.t), v = path.vel(this.t), over = N.y > NET + .02 && this.rng.chance(.5); this.emit('net', { pos: { ...N }, vz: v.z, speed: hyp(v.x, v.y, v.z) });
    const s = from ? -1 : 1, q = new Path(this.t, { ...N, z: over ? -s * .13 : s * .13 }, { x: v.x * .25, y: over ? 1.1 : -.4, z: over ? -s * 1.7 : s * 1.1 }, -G); this.setPath(q); const land = q.tDown(BALL_R); q.T = land - this.t;
    if (over) { this.touches = 0; this.planDefense(q, from, 3); } else this.at(land, () => this.floor(q, from), 'ball');
  }

  // At full extension the raised shoulder sits 10.8 cm off centre,
  // 49.6 cm below reach on the 176 cm rig. The arm is 48 cm, the
  // block clip allows 11% follow-through and the fingertips add 17 cm.
  // Test the combined span, not independent (rectangular) X / Y gates.
  // This is shared with the lens and jump preview, without using a
  // stale, frame-rate-dependent hand pose from the last rendered frame.
  netReach(def, N, tn) {
    const info=this.attackInfo;
    if (info?.serve || info?.art && info.art!=='break' && this.isHuman(1-def)) return null;
    if (N.y<NET+BALL_R*.55 || Math.abs(N.x)>HALF_W+BALL_R) return null;
    let best=null, cost=Infinity;
    for (const p of this.court(def)) {
      if (p.act.k!=='blk' || !p.air || !p.on) continue;
      const rise=tn-p.air.t0, left=2*p.air.v/G-rise;
      if (rise<.115 || left<.095) continue;
      const gold=this.isHuman(def) && this.blk?.big===p && !info?.special;
      // A scheduled strike can land inside the next physics step.
      // Both calls must project from the pose timestamp, not the event
      // timestamp: even 3 mm can make a blocker pull away then reverse.
      const dt=Math.max(0,tn-.012-(this.poseTime??this.t));
      const x=p.x+p.vx*dt, depth=Math.max(.22,(p.z+p.vz*dt)*p.s);
      const lean=p.act.lean||0, side=N.x-x-lean, wide=Math.abs(side);
      const s=p.d.h/1.76, low=p.hand(tn)+.03-N.y;
      if (wide>=(gold ? .54 : .43) || low<=-.07 || p.hand(tn)+.03<=NET+.1 || p.z*p.s<.15) continue;
      const reach=hyp(Math.max(0,wide-.108*s),.496*s+.03-low,Math.max(0,depth-.015*s));
      if (reach>.699*s) continue;
      // The high block still wins a contested ball in its own lane.
      // Neither it nor a second blocker can claim one beyond the fingers.
      // In a tight seam prefer the hand already tracking this ball.
      const score=wide+.45*Math.max(0,reach-.535*s)-(gold ? .22 : 0)-(p.act.bt===tn ? .036 : 0);
      if (score<cost) { cost=score; best={p,side,low,gold,reach}; }
    }
    return best;
  }
  // Keep the shape of a missed swing independent of the render rate.
  // A fast cross-court ball can cover a hand span in a single frame.
  netWindow(def,path,tn,read) {
    const v=Math.max(1,Math.abs(path.v0.z)), x=path.at(tn).x;
    for(const b of this.court(def)) {
      if(b.act.k!=='blk' || Math.abs(b.x-x)>1.55)continue;
      if(b===read?.p){delete b.act.lane;continue;}
      const a=path.at(Math.max(path.t0,tn-.175/v));
      const z=path.at(tn+(read?0:.44/v));
      b.act.lane={a,z,tn,pass:!!read,side:Math.sign(b.x-x)||b.s};
    }
  }
  wallTarget(read,N,tn) {
    const {p}=read;
    // A late shoulder adjustment near the one/two-hand boundary must
    // not send the second wrist backwards at the point of contact.
    const kept=p.act.bt===tn && Math.abs(Math.abs(read.side)-.218)<.032;
    const hand=Math.abs(read.side)>.218 ? (read.side*p.s>0?'R':'L') : 'LR';
    if(!kept||!p.act.wallHand)p.act.wallHand=hand;
    p.act.bt=tn;
    p.act.bp={x:N.x,y:N.y,z:-p.s*.10};
  }
  hands(def) {
    const q=this.ball.path;
    if(!q)return false;
    const tn=q.tNet();
    return tn>=this.t && tn<=this.t+.4 && !!this.netReach(def,q.at(tn),tn);
  }
  checkBlock(path, from, tn) {
    const def=1-from, N=path.at(tn), info=this.attackInfo;
    const read=this.netReach(def,N,tn);
    this.netWindow(def,path,tn,read);
    for(const b of this.court(def)) if(b!==read?.p && b.act.k==='blk' && b.act.bt===tn) {
      delete b.act.bt;
      delete b.act.bp;
      delete b.act.wallHand;
    }
    if(!read)return false;
    this.wallTarget(read,N,tn);
    const {p:hitB,side:bx,low,gold}=read;
    const v = path.vel(tn), s = from ? -1 : 1, a = Math.abs(bx), pw = clamp((info.spd - 13) / 13, 0, 1.2); let type;
    if (gold) type = 'stuff'; else if (info.kind === 'tip') type = low > .12 && a < .3 ? 'stuff' : 'touch';
    else if (a > .27) type = 'side'; else if (low < .055) type = 'touch';
    else { const st = hitB.d.blk * .55 + (hitB.act.g === 'p' ? .42 : hitB.act.g === 'g' ? .26 : .1) + (info.wall === 'closed' && !info.special ? .30 : 0), pb = info.special && this.isHuman(from) ? .985 : clamp((pw + info.tier * .10 + (info.special ? .55 : 0) - st) * .95 + .16, .03, .95); type = this.rng.chance(pb) ? 'touch' : 'stuff'; }
    const P0 = { x: N.x, y: N.y, z: (info.p.s) * .1 }; let q;
    hitB.act.contact={t:this.t,pos:P0,result:type};
    this.lastTouch = hitB; this.offBlock = info.p; this.cancel('ball'); this.touches = 0;
    if (type === 'stuff' && this.isHuman(def)) this.feed(.25); if (type === 'stuff') { const k = lerp(.32, .55, this.rng.next()); q = new Path(this.t, P0, { x: v.x * .5 + bx * 4 + this.rng.gauss() * .8, y: -lerp(3.2, 6.2, this.rng.next()), z: s * Math.max(3.2, Math.abs(v.z) * k * .55) }, -G); this.stats.blocks[def]++; this.wallP = hitB; }
    else if (type === 'side') q = new Path(this.t, { ...P0, z: -s * .12 }, { x: v.x * .35 + Math.sign(bx) * lerp(5.5, 9, this.rng.next()), y: lerp(1.2, 4.2, this.rng.next()), z: v.z * lerp(.18, .45, this.rng.next()) }, -G);
    else if (info.special && this.isHuman(from)) q = new Path(this.t, { ...P0, z: -s * .12 }, { x: v.x * .55 + this.rng.gauss() * 1.3, y: this.rng.range(.5, 2.0), z: v.z * .62 }, -G); // it goes straight through their hands
    else q = new Path(this.t, { ...P0, z: -s * .12 }, { x: v.x * .3 + this.rng.gauss() * .8, y: lerp(3.6, 6, this.rng.next()), z: -s * lerp(3.2, 5.6, this.rng.next()) }, -G);
    q.T = q.tDown(BALL_R) - this.t; this.setPath(q); this.ball.spin = { x: s * 14, y: this.rng.range(-10, 10), z: this.rng.range(-8, 8) };
    this.emit('block', { p: hitB, big: gold, art: info.art, result: type, pos: { ...P0 }, blast: type !== 'stuff' && info.special && this.isHuman(from), wall: info.wall, special: info.special, speed: info.spd, hitter: info.p, human: this.isHuman(def) });
    if (info.art === 'break') for (const b of this.court(def)) if (b.act.k === 'blk' && b.air && Math.abs(b.x - hitB.x) < 1.5) { b.vz = b.s * (b === hitB ? 3.4 : 2.0); b.vx = clamp((b.x - hitB.x) * 2.2, -1.6, 1.6); b.blown = this.t; } // thrown back
    if (type === 'stuff') this.planCover(q, from, def); else this.planDefense(q, from, hyp(q.v0.x, q.v0.y, q.v0.z), false, true);
    return true;
  }

  // Who can get to a ball coming to team `def`, and where would they play it
  bestDigger(path, def, spd, opt = {}) {
    const slow = spd < 11, hC = slow ? .95 : .62, tl = path.tDown(BALL_R), info = this.attackInfo; let best = null;
    for (const p of this.court(def)) {
      if (opt.skip === p) continue; if (p.air && p.air.t0 + 2 * p.air.v / G > tl - .1) continue; let tc = path.tDown(hC + .1); if (!isFinite(tc) || tc < this.t) tc = tl - .02;
      if (p.down > tc - .05) continue; const P = path.at(tc); if (Math.abs(P.x) > 8.1 || Math.abs(P.z) > 14.8) continue; const busy = p.down > this.t ? p.down - this.t : p.air ? p.air.t0 + 2 * p.air.v / G - this.t + .12 : p.act.k === 'blk' ? .1 : 0, ai = this.teams[def].ai, react = info?.art && !opt.touched ? (this.isHuman(def) ? .16 : { flash: .34, trick: .47, moon: .25, curve: .30, high: .22, drift: .36 }[info.art] || .2) : opt.touched ? .16 : opt.dump ? .34 : info?.zero ? lerp(.30, .20, p.d.rec) - (info.read ? .08 : 0) : info?.mix ? lerp(.31, .22, p.d.rec) /* her weight is on the wrong foot: she went with the first runner */ : info?.kind === 'tip' && !this.isHuman(def) ? lerp(.40, .20, this.teams[def].ai.smart) + (info.wall === 'closed' ? .16 : 0) - .16 * (info.wary || 0) : info?.soft && this.isHuman(def) ? .02 : lerp(.17, .10, p.d.rec), av = Math.max(0, tc - this.t - react - busy);
      const own = this.isHuman(def) && p.role === 'L' && (this.bond[p.key] || 0) >= 1 ? .22 : 0, run = p.spd * av * (.55 + .45 * Math.min(1, av / .5)) * (this.isHuman(def) ? LEVELS[this.opt.level].our : ai.move), dist = hyp(P.x - p.x, P.z - p.z), stand = .62 + p.d.rec * .22, dive = 1.0 + p.d.rec * .45 + own, m = run + stand - dist;
      const sc = m + (p.role === 'L' ? .15 : 0) - (p.role === 'S' ? .35 : 0) + (info?.sq === p && !opt.touched ? .8 : 0); if (!best || sc > best.sc) best = { p, sc, m, dive, tc, P, dist, run };
    } return best;
  }

  planDefense(path, from, spd, provisional, touched) {
    const def = 1 - from, info = this.attackInfo, tl = path.tDown(BALL_R), L = path.at(tl), out = Math.abs(L.x) > HALF_W + BALL_R || Math.abs(L.z) > HALF_L + BALL_R || L.z * (def ? -1 : 1) < 0;
    let b = this.bestDigger(path, def, spd, { touched, dump: info.opt === 'D' }); if (this.isHuman(def) && this.ready() && !out) b = this.swallow(path, b, info) || b; if (!provisional) this.cancel('ball');
    if (this.dig && provisional) return; const margin = b ? b.m : -9, hum = this.isHuman(def), far = Math.max(Math.abs(L.x) - HALF_W, Math.abs(L.z) - HALF_L);
    this.dig = { path, from, def, spd, b, out, far, tl, touched, info, tier: info.tier, special: info.special && (!touched || this.isHuman(from)) };
    if (!b) { this.at(tl, () => this.floor(path, from), 'ball'); return; }
    // leave a ball that is sailing out, unless we touched it on the block
    const judge = !touched && out && (hum ? far > .12 : far > .1 + this.rng.next() * .35 * (1.2 - this.teams[def].ai.smart));
    const old = this.lastDig; if (old && old !== b.p && old.act.k === 'recv' && this.t < old.act.tc) this.act(old, 'ready'); this.lastDig = b.p; const was = b.p.act.k === 'recv' ? b.p.act : null;
    const l_ = hyp(b.P.x - b.p.x, b.P.z - b.p.z) || 1, back = Math.max(0, -(b.p.vx * (b.P.x - b.p.x) + b.p.vz * (b.P.z - b.p.z)) / l_); /* she is still running the other way */ const dive = b.sw || margin - (l_ > .4 ? back * .34 : 0) < (hum ? -.12 : .1), iv = path.vel(b.tc), il = hyp(iv.x, iv.z) || 1; this.go(b.p, b.P.x + iv.x / il * .40, b.P.z + iv.z / il * .40, b.p.spd * 1.12, { face: 'ball', own: 1 }); this.act(b.p, 'recv', { tc: b.tc, p: b.P, style: judge ? 'leave' : dive ? 'dive' : (spd < 9.5 && path.at(b.tc - .22).y > 1.7 ? 'over' : 'plat'), from });
    if (b.p.act.style === 'over') { const t2 = path.tDown(b.p.reach - .21), P2 = path.at(t2); if (t2 > this.t + .25 && hyp(P2.x - b.p.x, P2.z - b.p.z) < b.p.spd * Math.max(0, t2 - this.t - .28) * .82 + .30) { b.tc = t2; b.P = path.at(t2); b.p.act.tc = t2; b.p.act.p = b.P; this.go(b.p, b.P.x + iv.x / il * .16, b.P.z + iv.z / il * .16, b.p.spd, { own: 1, face: 'ball' }); } else b.p.act.style = 'plat'; }
    if (info.sq === b.p && !touched && b.p.act.style === 'plat') { b.p.act.brace = 1; b.p.act.how = 'pass'; } this.manner(b, was, spd); if (b.p.act.brace) b.p.act.how = 'pass'; if (b.sw) { b.p.act.how = 'slide'; b.p.act.swift = 1; } if (b.p.act.style === 'dive') this.lunge(b, path); else if (b.p.act.style === 'plat' || b.p.act.style === 'over') { const p = b.p, left = b.tc - .05 - this.t, d = hyp(p.goal.x - p.x, p.goal.z - p.z); if (left > .1 && d / left > p.spd * .62) p.goal.arr = b.tc - .05; } // no slowing down on the way to a ball that is only just in reach
    if (hum) {
      const D = this.dig; if (this.beat && (this.beat.kind === 'block' || this.beat.kind === 'gamble') && !this.beat.done) this.beat = null;
      // Wait for the block to resolve. The first estimate is at platform
      // height, before a slide can change both the contact time and place.
      if (provisional) return;
      D.liveAttack = !info.serve && !out;
      // Read late lateral movement from the actual float path. Lock
      // the interval once, shared by ring, input, and grading. No
      // invisible misses, and no narrowing on a save or a leave.
      const drift=info.serve && info.style==='float' && path.wob && !touched &&
        !out && !dive && !b.sw && !this.opt.drill && this.opt.level!=='easy'
        ? clamp(Math.abs(path.at(b.tc).x-path.at(b.tc-.18).x-path.v0.x*.18)/.27,0,1) : 0;
      const flutter=drift ? (this.opt.level==='hard'?.18:.12)+drift*.22 : 0;
      if (!D.liveAttack && b.m + b.dive < -1.0) this.beat = null;
      else this.setBeat('recv', b.p, b.tc - .012, 1, (g, k) => { D.grade = g; b.p.act.style = b.p.act.style === 'leave' ? 'plat' : b.p.act.style; if (b.sw && k === 'hit' && g !== 'b') { D.sw = true; { const l = this.bond.libero || 0; this.heat = l >= 3 ? .75 : l >= 2 ? .5 : .25; } this.emit('swallow', { p: b.p, P: b.P }); } }, { miss: () => {}, out: judge, hard: spd > 13, tight: info.sq === b.p && !touched ? 1.9 :
        b.sw ? 1 : 1 + flutter + .18 * clamp((spd - 13) / 13, 0, 1) + (dive ? .12 : 0) + (D.special ? .12 : 0), flutter, col: b.sw ? 'y' : b.p.act.style === 'dive' ? 'b' : 'r', ...(b.sw ? { both: 1 } : {}) });
      this.at(b.tc, () => this.humanDig(D, judge), 'ball');
    } else if (!provisional) { if (judge) this.at(tl, () => this.floor(path, from), 'ball'); else this.at(b.tc, () => this.aiDig(this.dig), 'ball'); }
  }

  // With all four characters lit the libero reaches what nobody can reach. Offered only when it is needed: the ball is too far for everybody, or it is their finisher.
  swallow(path, b, info) {
    if (b && b.m + b.dive > .1 && !info.special) return null; const p = this.court(this.human).find(q => ART[q.key] === 'swallow'); if (!p || p.air || p.down > this.t + .1) return null; const tc = Math.min(path.tDown(.45), path.tDown(BALL_R) - .02); if (!isFinite(tc) || tc - this.t < .16) return null; const P = path.at(tc), dist = hyp(P.x - p.x, P.z - p.z); if (dist > 5.4 || Math.abs(P.x) > 7 || Math.abs(P.z) > 12.5) return null; return { p, m: -.6, dive: 1.4, tc, P, dist, run: 0, sw: 1 };
  }
  // which of her ways to play this ball she uses; looks only, the outcome is decided elsewhere
  manner(b, was, spd) {
    const p = b.p, A = p.act, P = A.p; if (was && was.how && was.style === A.style) { A.how = was.how; A.sd = was.sd; } else {
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = P.x - p.x, dz = P.z - p.z, lat = dx * c - dz * s, fwd = dx * s + dz * c, r = this.fun.next(); A.sd = lat < 0 ? -1 : 1;
      if (A.style === 'dive') A.how = this.isHuman(p.team) && b.m < -.55 && r < .8 ? 'slide' : p.role === 'L' ? (r < .34 ? 'roll' : r < .68 ? 'slide' : 'dive') : r < .24 ? 'roll' : r < .52 ? 'slide' : 'dive'; else if (A.style === 'plat') A.how = Math.abs(lat) > .55 && Math.abs(lat) > Math.abs(fwd) * .8 ? 'lunge' : fwd > .75 && r < .8 ? 'stepin' : 'pass'; else if (A.style === 'over') A.how = r < .55 ? 'over2' : 'set'; else A.how = '';
    }
    if (A.how === 'lunge') { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), k = .50 * A.sd; p.goal.x -= c * k; p.goal.z += s * k; } // she stops short of the line and reaches out to the side
  }
  // a dive is met low, arms stretched, body arriving behind the ball; as a last chance the back of the hand lies flat on the floor and the ball bounces off it
  lunge(b, path) { const flat = b.p.act.how === 'slide' && this.isHuman(b.p.team), t0 = path.tDown(.165), t2 = flat && t0 - b.tc < .20 ? t0 : path.tDown(.40); if (t2 > this.t + .12 && t2 - b.tc < .20 && t2 > b.tc) { b.tc = t2; b.P = path.at(t2); b.p.act.tc = t2; b.p.act.p = b.P; } const p = b.p; let dx = b.P.x - p.x, dz = b.P.z - p.z; const l = hyp(dx, dz) || 1, rc = b.p.act.how === 'roll' ? .66 : b.p.act.how === 'slide' ? .80 : .92, k = Math.max(0, l - rc) / l, iv = path.vel(b.tc), il = hyp(iv.x, iv.z); let tx = p.x + dx * k, tz = p.z + dz * k; if (il > 2) { const vx = iv.x / il, vz = iv.z / il, c = (dx * vx + dz * vz) / l, w = dx * vz - dz * vx; if (c > .60) { const sg = w < 0 ? -1 : 1, C = .57, S = .82 * sg; tx = b.P.x - (vx * C + vz * S) * rc; tz = b.P.z - (vz * C - vx * S) * rc; } } /* whoever runs after the ball would lie right under it: she comes in from the side */ this.go(p, tx, tz, p.spd * 1.15, { face: 'ball', own: 1 }); p.act.gx = p.goal.x; p.act.gz = p.goal.z; }
  stickHelp(b, P) { // pushing the stick toward the ball stretches the reach, pushing away costs it
    const m = hyp(this.stick.x, this.stick.y); if (m < .3) return 0; const dx = P.x - b.p.x, dz = P.z - b.p.z, l = hyp(dx, dz) || 1, dot = (this.stick.x * dx + -this.stick.y * dz) / (m * l); return dot > .35 ? .95 * dot : dot < -.4 ? -.5 : 0;
  }
  humanDig(D, leave) {
    const { b, path, from, spd } = D, g = D.grade, tier = D.special ? 3 : D.tier; if (leave && !g) return this.at(D.tl, () => this.floor(path, from), 'ball'); if (D.sw) return this.finishDig(D, true, 1, false); if (!g) { D.idle = true; return this.finishDig(D, false, 0, b.m + b.dive < 0); } // nobody told her to play it
    // A valid timing grade is final. Speed, positioning, the defender's
    // skill and bracing only affect the next pass, never a second roll.
    if (g === 'b') return this.finishDig(D, false, 0, b.m + b.dive < 0);
    this.rng.next(); // keep subsequent seeded plays aligned with older replays
    const perfect = g === 'p', L = LEVELS[this.opt.level];
    const hard = (clamp((spd - 13) / 13, 0, 1.1) + tier * .10) * L.bite;
    const help = this.stickHelp(b, b.P);
    const far = clamp((-b.m - help * .9) / 1.2, 0, 1.4) * L.far;
    let q = perfect ? 1 - hard * .10 : g === 'g' ? .84 - hard * .18 : .62 - hard * .16;
    if (D.info.sq === b.p && !D.touched) q = perfect ? .76 : g === 'g' ? .50 : .34;
    if (!perfect) q += (b.p.d.rec - .6) * .14 - far * .32;
    q += .12 * (D.brace || 0);
    if (b.m < 0) q = Math.min(q, (perfect ? .86 : .62) + .10 * help);
    this.finishDig(D, true, clamp(q, perfect ? .72 : .32, 1), false);
  }
  // is this one going down? The camera has to know before the ball does
  fate() { const D = this.dig, i = this.attackInfo; if (!D || !i || i.serve || !this.isHuman(i.p.team) || D.def === i.p.team || D.out || this.hands(D.def)) return ''; return !D.b || i.luck >= this.odds(D) ? 'kill' : 'dug'; }
  odds(D) {
    const { b, spd } = D, ai = this.teams[D.def].ai, serve = D.info.serve, hard = clamp((spd - 12) / 14, 0, 1.15), tier = D.special ? 3.2 : D.tier, reach = b.m + b.dive, sk = serve ? ai.rec : ai.dig;
    let ok = reach < 0 ? 0 : clamp(sk + .47 + Math.min(b.m, .8) * .26 - hard * .50 - (D.special ? .86 - ai.smart * .16 : tier * .10) + (b.p.d.rec - .6) * .22 - (D.path.wob || 0) * .3, .02, .985); if (D.touched && !D.special || spd < 9) ok = reach < 0 ? 0 : clamp(ok + .3, 0, .97); if (D.info.kind === 'tip' && !D.touched) ok -= (D.info.wall === 'closed' ? { p: .22, g: .14, o: .03 }[D.info.hg] || 0 : .02) * (1 - .72 * (D.info.wary || 0)); if (!D.touched && !serve && D.info.kind !== 'tip') ok -= (D.info.zero ? .10 : D.info.mix ? .46 : D.info.wall === 'one' ? .13 : D.info.wall === 'seam' ? .05 : 0) * (D.info.read ? .3 : 1); if (D.info.read && !D.touched) ok += .04; return ok; // braced for a cannonball, nobody is on her toes for a feather
  }
  aiDig(D) {
    const { b, spd } = D, ai = this.teams[D.def].ai, serve = D.info.serve, hard = clamp((spd - 12) / 14, 0, 1.15), tier = D.special ? 3.2 : D.tier, reach = b.m + b.dive, sk = serve ? ai.rec : ai.dig, ok = this.odds(D);
    const q = clamp(sk * .75 + .28 + Math.min(b.m, .7) * .2 - hard * .34 - tier * .06 + this.rng.gauss() * .13, .12, 1); this.finishDig(D, !D.touched && D.info.luck !== undefined ? D.info.luck < ok : this.rng.chance(ok), q, reach < 0);
  }

  finishDig(D, ok, q, unreach) {
    const { b, def, path, info } = D, p = b.p, pos = path.at(this.t); if (ok && !this.isHuman(def) && hyp(pos.x - p.x, pos.z - p.z) > 1.65) { ok = false; unreach = true; } /* nobody plays a ball she is nowhere near */ this.brain[1 - def].sawTouch(p, ok ? q : 0, p.act.style === 'dive', pos.x, pos.z); if (info.serve) this.brain[1 - def].sawServe(info.style, ok ? q : 0); this.fall(p); this.dig = null; this.beat = this.beat && this.beat.kind === 'recv' ? null : this.beat;
    if (!ok) {
      if (D.idle) { p.act.none = this.t; this.emit('miss', { p, far: unreach, idle: true }); return this.loosen(D.from); }
      if (unreach || this.rng.chance(.3) && this.clearOf(p, path)) { this.emit('miss', { p, far: unreach }); this.at(D.tl, () => this.floor(path, D.from), 'ball'); return; }
      const v = path.vel(this.t); let a = this.rng.range(-1, 1), qk = null; const hers = !D.touched && info.sq === p, mk = k => new Path(this.t, { ...pos }, { x: v.x * .3 + a * (7 + k), y: this.rng.range(2.5, 6) + (hers ? 3.5 : 0) + k * .5, z: v.z * (hers ? .45 : .35) + this.rng.gauss() * 2 }, -G);
      for (let k = 0; k < 9; k++) { qk = mk(k); if (this.clearOf(p, qk)) break; a = Math.sign(a || 1) * (k & 1 ? -1 : 1) * this.rng.range(.45, 1); } this.setPath(qk); /* it glances off her arms and past her or over her, never through her */ qk.T = qk.tDown(BALL_R) - this.t; this.lastTouch = p; this.ball.spin = { x: a * 20, y: 9, z: -a * 14 };
      if (D.spd > 14 && p.act.style === 'plat' && (D.info.sq && !D.touched || this.fun.chance(.4 + D.tier * .25))) this.floored(p, D.info.sq ? 2.6 : 1.5); this.emit('shank', { p, pos, speed: D.spd, brace: D.brace || 0, serve: info.serve, tier: D.tier }); this.at(qk.tDown(BALL_R), () => this.floor(qk, D.from), 'ball'); return;
    }
    if (p.role === 'L' && p.act.style === 'plat' && D.spd > 17 && D.grade !== 'p' && this.fun.chance(.5)) this.floored(p); this.lastTouch = p; this.touches = 1; this.cross++; this.stats.digs[def]++; this.stats.longest = Math.max(this.stats.longest, this.cross); this.chain = { r: D.grade === 'p' ? 1 : 0, s: 0, j: 0 }; if (this.isHuman(def)) this.soul = [D.grade === 'p' ? 2 : D.grade === 'g' ? 1 : 0, 0, 0]; this.passQ = q; if (this.isHuman(def) && p.act.style === 'dive') this.feed(.06);
    this.emit('recv', { p, pos, q, brace: D.brace || 0, grade: D.grade || 'a', speed: D.spd, serve: info.serve, style: p.act.style, sw: !!D.sw, special: D.special, human: this.isHuman(def), dive: p.act.style === "dive" }); this.ball.tier = 0;
    const stands = p.act.style === 'plat'; this.planSet(def, p, pos, q); if (stands) this.shove(p, D);
  }

  planCover(path, team, blockTeam) { // our own spike came straight back: a team-mate may still scoop it up
    { const o = this.lastDig; if (o && o.team === blockTeam && o.act.k === 'recv' && !o.air && this.t < (o.act.tc ?? 0)) { this.act(o, 'ready'); this.go(o, o.x, o.z, 2, { face: 'ball' }); } this.dig = null; if (this.beat && this.beat.kind === 'recv') this.beat = null; } // whoever was about to dig it can stand up again
    this.attackInfo = { ...this.attackInfo, serve: false, tier: 0, special: false, kind: 'stuff' }; const spd = hyp(path.v0.x, path.v0.y, path.v0.z), tl = path.tDown(BALL_R), b = this.bestDigger(path, team, spd, { skip: this.attackInfo.p, touched: true });
    if (!b || b.m + b.dive < -.2 || tl - this.t < .16) { this.at(tl, () => this.floor(path, blockTeam), 'ball'); return; }
    const D = this.dig = { path, from: blockTeam, def: team, spd, b, out: false, tl, touched: true, info: this.attackInfo, tier: 0 }; this.act(b.p, 'recv', { tc: b.tc, p: b.P, style: 'dive' }); this.manner(b, null, spd); this.lunge(b, path);
    if (this.isHuman(team)) {
      this.setBeat('recv', b.p, b.tc - .012, .4, g => { D.grade = g; },
        { hard: true, cover: true, col: 'b', tight: 1.25 });
      this.at(b.tc, () => {
        const g = D.grade;
        if (!g) D.idle = true;
        const saved = !!g && g !== 'b';
        const q = (g === 'p' ? .70 : g === 'g' ? .50 : .36) + .08 * this.stickHelp(b, b.P);
        this.finishDig(D, saved, saved ? q : 0, !saved && b.m + b.dive <= 0);
      }, 'ball');
    }
    else this.at(b.tc, () => this.finishDig(D, b.m + b.dive > 0 && this.rng.chance(this.teams[team].ai.dig * .42 + this.teams[team].ai.smart * .12), .42, b.m + b.dive <= 0), 'ball');
  }

  // --- pass is up: setter runs under it, every hitter starts an approach ---
  planSet(i, passer, pos, q) {
    const f = this.func(i), tm = this.teams[i], s = tm.s, hum = this.isHuman(i), err = (1 - q); let S = f.S, emergency = false;
    let tx = 1.0 + this.rng.gauss() * err * 1.5, td = .85 + Math.abs(this.rng.gauss()) * err * 2.6 + (q < .5 ? .7 : 0); tx = clamp(tx, -4.4, 4.9); td = clamp(td, .55, 7.5);
    if (q < .2 && this.rng.chance(.45)) return this.overpass(i, pos, passer);
    if (passer === S) { emergency = true; S = f.OPP.on !== false && f.OPP !== passer ? f.OPP : f.BL; if (f.RF === f.S || f.OPP.isFront) S = f.OPP; }
    const jumpset = q > .66 && !emergency, r_ = this.fun.next(), at_ = this.W(i, tx, td), soon = hyp(S.x - at_.x, S.z - at_.z) / (S.spd * .92) < .95;
    const how = emergency ? (r_ < .72 ? 'bump' : 'set') : q < .42 ? (r_ < .45 ? 'bump' : 'set') : jumpset ? (r_ < .58 && soon ? 'setj' : r_ > .90 && q > .85 ? 'one' : 'set') : 'set'; // looks and height of the set
    const hs = how === 'bump' ? S.d.h * .60 : how === 'setlow' ? S.d.h * .74 : S.reach + (how === 'setj' ? .05 : how === 'one' ? -.02 : jumpset ? -.10 : -.18), apex = Math.max(pos.y + 1.25, lerp(4.5, 3.35, q)), up = Math.sqrt(2 * (apex - pos.y) / G), dn = Math.sqrt(2 * Math.max(.05, apex - hs) / G); let T = up + dn;
    let tgt = { ...this.W(i, tx, td), y: hs }; const busy = o => o.down > this.t ? o.down - this.t + .08 : o.air ? Math.max(0, o.air.t0 + 2 * o.air.v / G - this.t) + .16 : 0, run = w => hyp(S.x - w.x, S.z - w.z) / (S.spd * .92) + (how === 'setj' ? .30 : .12) + busy(S), need = run(tgt); // she has to be there before the ball; for a jump she stops a little earlier
    if (need > T) { const alt = this.court(i).filter(p => p !== passer && !p.air).map(p => ({ p, n: hyp(p.x - tgt.x, p.z - tgt.z) / (p.spd * .92) + .15 + busy(p) })).sort((a, b) => a.n - b.n)[0]; if (alt && alt.n < need) { S = alt.p; emergency = true; } if (alt && Math.min(alt.n, need) > T + .25) {
        if (!hum) return this.lost(i, pos, tgt, T);
        // Keep a difficult save playable: bring the second touch closer to
        // the covering teammate rather than sending a winning dig out.
        const f = clamp((T - busy(S) - .30) * S.spd * .92 / Math.max(.01, hyp(tgt.x - S.x, tgt.z - S.z)), 0, 1);
        tgt.x = lerp(S.x, tgt.x, f); tgt.z = lerp(S.z, tgt.z, f);
        tx = tgt.x * s; td = tgt.z * s;
        T = Math.max(T, run(tgt));
      } else T = Math.max(T, Math.min(alt ? alt.n : 9, need));
    }
    let path = Path.to(this.t, pos, tgt, T, -G); if (passer) { const all = q_ => { let m = this.room(passer, q_); for (const o of this.court(i)) if (o !== passer && Math.abs(o.x - pos.x) < 1.6 && Math.abs(o.z - pos.z) < 1.6) m = Math.min(m, this.room(o, q_)); return m; }; let r = all(path); if (r <= 0) { const x0 = tx, T0 = T, sg = S.lx() < tx ? -1 : 1; for (const dx of [.4, -.4, .8, -.8, 1.2, -1.2, 1.7, -1.7]) { const x = clamp(x0 + dx * sg, -4.4, 4.9), w = { ...this.W(i, x, td), y: hs }, T_ = Math.max(T0, run(w)), q_ = Path.to(this.t, pos, w, T_, -G), n = all(q_); if (n > r && T_ < T0 + .35) { r = n; path = q_; tx = x; tgt = w; T = T_; } if (r > 0) break; } } } // past her own head, not through it
    this.setPath(path); this.ball.spin = { x: s * 5, y: 2, z: 0 }; const ts = this.t + T; this.state = 'pass';
    this.setPlan = { i, S, ts, tgt, tx, td, q, emergency, f, jumpset, choice: null, passer }; const pl = this.setPlan;
    if (how === 'bump') { const l = hyp(path.v0.x, path.v0.z), k = l > .8 ? .38 / l : 0; this.go(S, tgt.x + path.v0.x * k + (k ? 0 : s * .19), tgt.z + path.v0.z * k + s * .07, S.spd, { face: 'left' }); } else this.go(S, tgt.x + s * .19, tgt.z + s * .07, S.spd, { face: 'left' }); // from below she stands behind the ball, from above under it
    this.act(S, 'set', { tc: ts, p: tgt, jump: jumpset, how }); if (jumpset) this.at(ts - (how === 'setj' ? .20 : .03), () => { S.air = { t0: this.t, v: 2.1 }; S.vx *= .2; S.vz *= .2; }, 'setjump');
    this.planApproach(pl); this.readyBlock(1 - i, pl);
    if (hum) pl.suggested = this.readSet(pl);
    for (const p of this.court(i)) if (p !== S && !Object.values(pl.opt).some(o => o.p === p)) { this.goL(p, p.lx() * .7, clamp(p.dd(), 3.5, 6), p.spd * .7, { face: 'ball' }); if (p.act.k !== 'recv' || p !== passer) this.act(p, 'ready'); }
    if (hum) { const dump = this.beatDump(pl); this.setBeat('set', S, ts - .012, T, (g, b) => this.choose(g, b), { miss: () => { pl.none = true; }, opts: pl.opt, dump, alt: dump && this.ready() && ART[S.key] === 'trick', col: dump && !this.ready() && this.rng.chance(.20) ? 'b' : 'r', free: true }); }
    else this.at(Math.max(this.t + .01, ts - .24), () => { pl.choice = this.aiChoose(pl); pl.g = this.rng.chance(tm.ai.smart) ? 'p' : 'g'; }, 'choose');
    this.at(ts, () => this.doSet(pl), 'ball');
  }

  lost(i, pos, tgt, T) { const q = Path.to(this.t, pos, tgt, T, -G); this.setPath(q); this.emit('shank', { p: this.lastTouch, pos, speed: 8, lost: true }); this.at(q.tDown(BALL_R), () => this.floor(q, 1 - i), 'ball'); }
  overpass(i, pos, passer) { // passed straight over: a free ball for them
    const s = i ? -1 : 1, w = { x: this.rng.range(-2.5, 2.5), y: BALL_R, z: -s * this.rng.range(2.5, 6) }, q = this.clearNet(pos, w, 1.35, -G, .5); this.setPath(q); this.attackInfo = { p: passer, kind: 'over', spd: 6, tier: 0, serve: false, opt: 'O', t: this.t }; this.emit('overpass', { p: passer, pos }); this.touches = 0; this.readyDefense(1 - i, null); this.planDefense(q, i, 6);
  }

  // Choose the step, set and take-off together, while the pass is
  // still in the air. The diagonal approach must remain reachable even
  // when the hitter has only just finished the first touch.
  runLane(pl, k, p, x, z, T, dur) {
    if (this.drill || this.opt.drill) return;
    const {i, tx, td, q, ts, emergency, combo} = pl;
    const mid = k === 'Q', pipe = k === 'P', wide = k === 'L' ? -1 : 1;
    const back = pipe || (k === 'R' && !p.isFront);
    const delay = Math.max(0, p.down - this.t, p.air ? p.air.t0 + 2 * p.air.v / G + .05 - this.t : 0);
    const left = ts + T - this.t - Math.sqrt(2 * p.jumpH / G) * .93 - delay;
    const rush = p === pl.passer || emergency || left < dur + .18;
    const start = p.lx(), depth = p.dd(), side = p.d.lefty ? .22 : -.22;
    // Deeper on a broken play. Keep the same quick-set side as the
    // setter and leave the back row's take-off behind the three-metre line.
    const loose = clamp((td - .85) * .14 + (.87 - q) * .38, 0, .39);
    const space = mid ? [.56,.68,.77] : back ? [2.12,2.36,2.62] : [.61,.78,1.02];
    const cut = (combo === 'in' && k === 'L') || (combo === 'back' && k === 'R');
    const spread = mid ? [-.62, -.21, .18, .55] : pipe ? [-1.14,-.34,.47,1.25] :
      cut ? [-.48, -.09, .36, .72] : [-1.14, -.66, -.16, .29];
    const blockers = this.court(1 - i).filter(a => a.front && a.dd() < 3.4);
    const prev = p.lastRun;
    let best, max = -Infinity;
    for (let j = 0; j < spread.length; j++) {
      const shift = spread[j] + this.routes.range(-.105,.105);
      const lane = mid ? clamp(x + shift, -2.55, 2.27) :
        pipe ? clamp(x + shift + .26 * (tx - 1), -2.02, 1.34) :
        wide * clamp(wide * x + shift, cut ? 1.81 : back ? 1.96 : 2.5, 4.08);
      if (mid && (lane - tx) * Math.sign(x - tx) < .98) continue;
      const d = space[(this.routes.next() * 3) | 0] + loose * (mid ? .35 : 1) + this.routes.range(-.04,.04);
      if (hyp(lane - tx, d - td) < .89) continue;
      let occupied = false;
      for (const a of Object.values(pl.opt)) {
        if (a.ok && hyp(lane - a.pc.x * p.s, d - a.pc.z * p.s) < 1.10) occupied = true;
      }
      if (occupied) continue;
      const cost = hyp(lane + side - start, d + (back ? 1.08 : .55) - depth);
      if (cost > (left - .12) * 7) continue;
      let room = 1.9;
      for (const a of blockers) room = Math.min(room, Math.abs(lane - a.x * p.s));
      const recent = prev && prev.k === k ? clamp(1 - hyp(lane - prev.x, d - prev.z) / (mid ? .56 : .79), 0, 1) : 0;
      const inSystem = !rush && q > .68;
      const score = this.routes.next() + .29 * room - recent * 1.85 - cost * (rush ? .45 : .09)
        - Math.abs(lane - tx) * (emergency ? .15 : .025) + (inSystem ? .11 * (p.d.pow - p.d.spd) * j : 0);
      if (score > max) {
        max = score;
        best = { k, x: lane, z: d, angle: lane - x, rush, back };
      }
    }
    return best;
  }

  // The four attack options from this pass. Every hitter runs; only one gets the ball.
  planApproach(pl) {
    const { i, f, ts, q, tx, emergency } = pl, tm = this.teams[i], tp = tm.ai.tempo * (this.isHuman(i) ? 1 : 1), s = tm.s; pl.opt = {};
    const add = (k, p, lx, d, T, ok, sx, sd, dur) => {
      if (!p || p === pl.S || (p === pl.passer && k === 'Q' && q < .8)) return;
      const lane = ok && this.runLane(pl, k, p, lx, d, T, dur);
      if (lane) {
        lx = lane.x;
        d = lane.z;
        sx += lane.angle * (lane.rush ? .92 : .32);
        if (lane.rush) sd = Math.max(d + 1.65, sd - .84);
      }
      const how = k === 'Q' && !slow && this.fun.chance(p.key === 'quick' || p.key === 'b_spark' ? .55 : .35) ? 'slide' : k === 'R' && p.isFront && this.fun.chance(.22) ? 'slide' : ''; if (how) { sx = lx - (k === 'R' ? 2.3 : 1.9); sd = 2.5; } const v = Math.sqrt(2 * G * p.jumpH), y = p.reach + p.jumpH * .965 - .05, w = this.W(i, lx, d), rise = v / G * .93, back = k === 'P' || (k === 'R' && !p.isFront);
      if (p.down > ts + T - rise - dur + .15) ok = false; const to = this.W(i, lx + (p.d.lefty ? .22 : -.22), d + (back ? 1.08 : .55)), far = hyp(p.x - to.x, p.z - to.z) / 7 + .16 + (p.down > this.t ? p.down - this.t : p.air ? Math.max(0, p.air.t0 + 2 * p.air.v / G - this.t) + .05 : 0); if (this.t + far > ts + T - rise + .04) ok = false; /* she cannot be there in time */ const o = { k, p, lane, pc: { ...w, y }, T, ok, v, far, th: ts + T, tj: ts + T - rise, back, to, st: this.W(i, sx, sd), dur }; pl.opt[k] = o;
      this.go(p, o.st.x, o.st.z, p.spd * .95, { face: 'ball' }); o.how = how; o.fl = this.fun.next(); this.act(p, 'hit', { tj: o.tj, tc: o.th, p: o.pc, opt: k, lane, decoy: true, start: o.tj - dur, how, fl: o.fl }); this.at(Math.max(this.t + .01, o.tj - dur, p.down > this.t ? p.down : 0), () => { if (p.act.k === 'hit' && !p.air) { this.go(p, o.to.x, o.to.z, 7.2, { arr: o.tj }); p.act.run = true; } }, 'appr');
    };
    const slow = emergency || q < .42, mid = !slow && q < .68, T = (a, b, c) => (slow ? c : mid ? b : a) * tp + (a > .5 && this.isHuman(i) ? { easy: .20, normal: .15, hard: .02 }[this.opt.level] ?? .15 : 0);
    const swift = !slow && !mid, run = pl.combo = this.isHuman(i) ? '' : this.brain[i].combo(q); if (run === 'in' && f.LF && f.LF !== pl.passer) add('L', f.LF, clamp(clamp(tx - 2.0, -2.5, 1.2) - 1.4, -3.3, -1.95), .72, T(.62, .8, 1.2), true, -4.4, 4.3, .78); else add('L', f.LF, -3.7, .68, T(.76, .96, 1.26), true, -4.7, 4.1, .80);
    let qx_ = swift ? clamp(tx - 2.0, -2.5, 1.2) : clamp(tx - 1.0, -1.9, 1.7); if (Math.abs(qx_ - tx) < 1.0) qx_ = tx + (tx < -.9 ? 1.0 : -1.0); const qs_ = qx_ > tx ? 1 : 0; /* an arm's length from the setter, whichever side, and coming from that side */ add('Q', f.MF, qx_, .62, T(.30, .42, .8), !slow, qs_ ? Math.min(3.4, tx + (swift ? 2.6 : 1.7)) : swift ? clamp(tx - 3.0, -3.6, .4) : clamp(tx - 1.7, -2.6, 1.0), swift ? 4.0 : 3.3, swift ? .62 : .66); // with a good pass the middle comes from far away, at full speed
    if (f.RF !== f.S || emergency) { if (run === 'back' && f.RF !== pl.passer) add('R', f.RF, clamp(tx + 1.5, 2.1, 3.3), .70, T(.46, .6, 1.2), true, 4.3, 3.7, .70); else add('R', f.RF, 3.7, .68, T(.70, .90, 1.2), true, 4.15, 4.1, .80); } else add('R', f.OPP, 3.15, 2.05, T(.84, 1.0, 1.3), true, 3.5, 6.6, .82);
    add('P', f.BM, -.5, 2.05, T(.72, .90, 1.2), !slow, -.7, 6.9, .84);
    if (!Object.values(pl.opt).some(o => o.ok)) { const o = pl.opt.L || pl.opt.R || Object.values(pl.opt)[0]; if (o) { o.ok = true; o.T = Math.max(o.T, o.p.down - ts + o.dur + .4, this.t + o.far - ts + o.v / G * .93); o.th = ts + o.T; o.tj = o.th - o.v / G * .93; } }
    const q_ = pl.opt.Q; if (q_ && q_.ok) this.at(Math.max(this.t + .3, q_.tj), () => { const p = q_.p; if (p.air || p.down > this.t || this.setPlan !== pl || hyp(p.x - q_.to.x, p.z - q_.to.z) > .9) return; p.air = { t0: this.t, v: q_.v }; const l = Math.max(.2, q_.th - this.t); p.vx = clamp((q_.pc.x - s * (p.d.lefty ? -.22 : .22) - p.x) / l, -2.2, 2.2); p.vz = clamp((q_.pc.z + s * .28 - p.z) / l, -2.2, 2.2); p.act.jumped = true; p.act.tj = this.t; this.emit('fake', { p }); }, 'fake');
  }

  // Decide once, before the flags appear. Read the exposed front row
  // and runners, never a future block roll, result or button. Choosing a
  // player or moving the stick still has the last word.
  readSet(pl) {
    if (this.drill || this.opt.drill) return 'Q';
    const tm = this.teams[pl.i], front = this.court(1 - pl.i).filter(p => p.front);
    const poor = pl.emergency || pl.q < .55, recent = tm.lastSets || [];
    let best = -Infinity, pick = 'Q';
    for (const [k, o] of Object.entries(pl.opt)) {
      if (!o.ok) continue;
      const middle = k === 'Q', pipe = k === 'P';
      const room = front.map(p => hyp(p.x - o.pc.x, Math.max(0, p.dd() - .6) * .64))
        .sort((a, b) => a - b);
      const gap = Math.min(1.8, room[0] || 0) + .45 * Math.min(2, Math.max(0, (room[1] || 0) - 3 * o.T));
      const spare = o.tj - this.t - o.far;
      const balance = clamp(spare * .73, 0, .65) - (o.p === pl.passer ? .57 : 0);
      const reset = poor ? (pipe || middle ? -.84 : .44) :
        middle ? .49 + .26 * pl.q : pipe ? .17 : 0;
      const form = .64 * o.p.d.pow + .28 * o.p.d.jump;
      const repeats = (recent[0] === k ? .87 : 0) + (recent[1] === k ? .28 : 0);
      const score = gap * .49 + balance + reset + form - repeats + this.routes.range(-.35,.35);
      if (score > best) { best = score; pick = k; }
    }
    return pick;
  }

  // The flag and the setter use one direction. A small hysteresis
  // keeps a thumb near a diagonal from flicking between two hitters.
  setDirection(pl=this.setPlan) {
    if (!pl) return '';
    const {x,y}=this.stick, m=hyp(x,y), prev=pl.steering;
    if(m<=(prev ? .26 : .35))return pl.steering='';
    const horizontal=x<0?'L':'R', vertical=y<0?'P':'Q';
    if((prev===horizontal || prev===vertical) && Math.abs(Math.abs(x)-Math.abs(y))<.15*m)return prev;
    return pl.steering=Math.abs(x)>Math.abs(y) ? horizontal : vertical;
  }
  setRoute(pl, requested) {
    if (!requested) requested = pl.suggested || 'Q';
    if(requested==='D' || pl.opt[requested]?.ok)return requested;
    return ['L','R','Q','P'].find(k=>pl.opt[k]?.ok) || Object.keys(pl.opt)[0] || 'L';
  }
  choose(g, b) { // the player's set: direction picks the hitter, timing hides the intention
    const pl = this.setPlan; if (!pl || pl.choice) return;
    let k = pl.pre || null;
    const way = this.setDirection(pl);
    pl.mix = false; if (b === 'tip') { const q = k || way; if (q && this.canMix(pl, q)) { k = q; pl.mix = true; } else { k = this.beatDump(pl) ? 'D' : null; if (k && this.ready() && ART[pl.S.key] === 'trick') pl.gold = true; } } if (!k) k = way || (g === 'a' && this.opt.drill ? 'L' : pl.suggested || 'Q');
    const selected=this.setRoute(pl,k);
    if(selected!==k && (way || pl.pre))this.emit('noopt',{k});
    k=selected;
    pl.choice = k; pl.g = g; pl.early = pl.ts - this.t; if (g === 'p') this.chain.s = 1; this.soul[1] = g === 'p' ? 2 : g === 'g' ? 1 : 0; this.soul[2] = 0; this.emit('choice', { k, grade: g });
  }
  pick(k, sub = 0) { // tapping a hitter's marker: same as direction + button
    if (!this.beat || this.beat.kind !== 'set' || !this.setPlan) return; this.setPlan.pre = k === 'D' ? null : k; this.press(k === 'D' ? 'tip' : 'hit', sub);
  }
  // a play for two: the middle jumps for show and somebody she knows well comes from where nobody looks
  canMix(pl, k) { const o = pl.opt[k]; return !!(o && o.ok && !pl.emergency && pl.q > .5 && (this.bond[o.p.key] || 0) >= 2 && (k === 'Q' || pl.opt.Q?.ok)); }
  beatDump(pl) { return pl.f.S === pl.S && pl.S.isFront && pl.q > .5; }
  aiChoose(pl) { return this.brain[pl.i].setTo(pl); }

  // --- set contact ---
  doSet(pl) {
    const i = pl.i, tm = this.teams[i], S = pl.S, s = tm.s, pos = this.ball.path.at(this.t), hum = this.isHuman(i); if (!pl.choice) { if (hum && pl.none) return this.fumble(pl); if (hum) this.choose('a', 'hit'); else pl.choice = this.aiChoose(pl); }
    this.beat = this.beat?.kind === 'set' ? null : this.beat; this.touches = 2; this.lastTouch = S; this.state = 'set'; const k = pl.choice;
    if (k === 'D') { const h = { p: S, opt: 'D', tip: true, hg: pl.g === 'a' ? 'o' : pl.g || 'g', jg: 'g', pc: pos, swung: true, aim: { ...this.stick } }; if (!hum) { h.target = this.brain[i].aim(pos, { short: 1, spd: 7 }); if (S.d.star && pl.q > .7 && this.rng.chance(.4)) { h.aiSpecial = true; h.hg = 'p'; this.emit('charge', { p: S }); } } else if (pl.gold) { h.gold = true; h.hg = pl.g === 'a' || pl.g === 'b' ? 'o' : pl.g; } S.act.dump = true; this.releaseHitters(pl, null); this.emit('set', { p: S, k, pos, grade: pl.g }); return this.contact(h); }
    const o = pl.opt[k], zero = k === 'Q' && !!o.p.air && pl.q > .60 && !pl.emergency && (hum ? pl.g === 'p' || pl.g === 'g' : pl.g === 'p' && this.rng.chance(tm.ai.zero || 0)), er = hum ? { p: 0, g: .06, o: .22, b: .3, a: .16 }[pl.g] : .08; let T = o.T; if (hum && pl.g === 'p' && k !== 'Q') T *= .94; if (hum && (pl.g === 'o' || pl.g === 'b')) T *= 1.08; o.zero = zero; if (zero) T = pl.g === 'p' ? .215 : .235; // she is in the air before the ball has left the setter's hands
    const lv = hum ? this.bond[o.p.key] || 0 : 0; if (lv > 0) { T *= .965; } if (pl.mix) this.mixPlay(pl, o, k); if (pl.mix && !zero) T = o.T; const gold = hum && this.ready() && ART[o.p.key] === 'high' && !o.p.air; if (gold) { o.v = Math.sqrt(2 * G * (o.p.jumpH + .30)); o.pc = { ...o.pc, y: o.pc.y + .29 }; } const pc = { x: o.pc.x + this.rng.gauss() * er * (lv > 0 ? .6 : 1), y: o.pc.y, z: o.pc.z + s * Math.abs(this.rng.gauss()) * er }; o.pc = pc; o.th = this.t + T; o.tj = Math.max(this.t + (k === 'Q' ? -.06 : .02), o.th - o.v / G * .93); const path = Path.to(this.t, pos, pc, T, -G); this.setPath(path); this.ball.spin = { x: 0, y: 0, z: (pc.x > pos.x ? -1 : 1) * 3 };
    this.act(S, 'set', { tc: this.t, p: pos, jump: pl.jumpset, how: S.act.how, dir: (pc.x - pos.x) * s < 0 ? 'front' : 'back', after: true }); this.emit('set', { p: S, k, pos, grade: pl.g, to: o.p, T, human: hum, zero, mix: pl.mix ? pl.opt.Q?.p || o.p : null }); this.releaseHitters(pl, o);
    if (hum) tm.lastSets = [k, tm.lastSets?.[0]];
    // Remember the runner who actually received the set, never a decoy.
    if (o.lane) {
      o.lane = { ...o.lane, x: pc.x * s, z: pc.z * s, angle: o.lane.angle + pc.x * s - o.lane.x };
      o.p.lastRun = o.lane;
    }
    // releaseHitters also cancels a high set’s pending approach. Start the
    // chosen runner with her arrival goal, even if the cue had not fired.
    // Keep her original priority when two runners meet before take-off.
    const lateRun=!o.p.air && !o.p.act.run;
    const h = this.hit = { p: o.p, tj: o.tj, th: o.th, v: o.v, pc, opt: k, jumped: false, zero, mix: !!pl.mix }; this.act(o.p, 'hit', { tj: o.tj, tc: o.th, p: pc, opt: k, lane: o.lane, run: lateRun || !!o.p.act.run, lateRun, start: Math.min(this.t, o.tj - o.dur), how: o.how, fl: o.fl }); this.cancel('jump');
    if (o.p.air) { h.jumped = true; h.jg = 'g'; if (hum) this.soul[2] = this.soul[1]; if (hum && pl.g === 'p') { this.chain.j = 1; h.jg = 'p'; } o.p.act.jumped = true; o.p.act.tj = o.p.air.t0; const left = o.th - this.t; o.p.vx = clamp((pc.x - s * (o.p.d.lefty ? -.22 : .22) - o.p.x) / left, -3, 3); o.p.vz = clamp((pc.z + s * .28 - o.p.z) / left, -3, 3); h.tc = o.th; if (!hum) this.aiSwing(h, o.th); }
    else { const tr = Math.max(this.t + .01, o.tj - o.dur * .8); this.go(o.p, o.to.x + (pc.x - o.pc.x), o.to.z, 7.4, { arr: o.tj }); if (hum && o.tj - this.t > .26) this.setBeat('jump', o.p, o.tj - .012, 1, g => this.jumpNow(g), { miss: () => this.idle() }); else if (hum) this.at(o.tj, () => this.jumpNow(pl.g === 'p' ? 'p' : pl.g === 'b' || pl.g === 'a' ? 'o' : 'g'), 'jump'); /* a quick ball: she is off the floor by herself, only the hit is asked for */ else this.at(o.tj, () => this.jumpNow(this.rng.chance(.35 + tm.ai.smart * .4) ? 'p' : 'g'), 'jump'); }
    this.planBlock(1 - i, pl, o); if (!hum) { this.hint = null; if (T > .5) this.at(this.t + .24, () => { if (this.hit === h && !h.target) this.aiPickCourse(h, true); }, 'hit'); } if (hum) this.wallAhead(h); if (hum && h.jumped) { o.p.act.swing = o.th - .08; this.setBeat('hit', o.p, o.th - .012, .3, (gr, b) => this.swing(gr, b), { miss: () => this.idle(), aim: true, zero, ...this.ringOf(h, o.th) }); } // the setter finds her hand even if the second tap comes late
    for (const p of this.court(i)) if (p !== S && p !== o.p && !p.air && p.act.k !== 'hit') this.goL(p, lerp(p.lx(), pc.x * s, .35), clamp(p.dd(), 3, 6.5), p.spd * .7, { face: 'ball' });
  }

  // the hitter changes her line in full run: round behind the setter, or into the middle behind the one who jumps for nothing
  mixPlay(pl, o, k) {
    const s = this.teams[pl.i].s, tx = pl.tx, hard = this.opt.level === 'hard' ? -.05 : 0, qx = clamp(tx - 2.0, -2.5, 1.2), [lx, d, T] = k === 'L' ? [clamp(qx - 1.4, -3.3, -1.95), .72, .86] : k === 'R' ? (o.back ? [clamp(tx + .9, .9, 2.4), 2.0, .88] : [clamp(tx + 1.5, 2.1, 3.3), .70, .80]) : k === 'P' ? [clamp(qx + 1.3, -.4, 1.4), 2.0, .80] : [clamp(tx - 3.1, -3.4, -.6), .62, .40], w = this.W(pl.i, lx, d), t = this.W(pl.i, lx + (o.p.d.lefty ? .22 : -.22), d + (o.back ? 1.08 : .55)); o.pc = { ...w, y: o.pc.y }; o.to = t; o.T = T + hard;
  }

  releaseHitters(pl, keep) { // decoys: the middle jumps for real, the wings pull up and cover
    this.cancel('appr'); for (const k in pl.opt) { const o = pl.opt[k], p = o.p; if (o === keep || p.air) continue; if (k === 'Q') continue; const w = keep ? keep.pc : { x: 0, z: 0 }; this.at(this.t + .18, () => { if (p.air || p === this.hit?.p) return; this.act(p, 'ready', { cover: true }); this.go(p, lerp(p.x, w.x, .4), p.s * clamp(p.dd(), 2.6, 5), p.spd * .7, { face: 'ball' }); }, 'cov'); }
  }

  // --- blocking ---
  // before the set: the front row waits at the net. Rivals who think they know who is coming lean that way; ours lean with the stick. A setter with open eyes sees either.
  // Base positions in each team's own coordinates. Iron trusts the block
  // and protects the deep deflections. Bolt releases the wings early to
  // chase short balls. Crown shades toward its read before the set.
  backRow(i, guess) {
    const {id,s}=this.teams[i];
    const [width,wing,deep]={
      gale:[2.9,5.9,7.5], iron:[3.22,6.46,7.88],
      bolt:[2.54,5.18,7.08], crown:[2.82,5.87,7.42],
      tide:[3.09,6.76,8.06], beat:[2.67,5.33,7.81],
      pine:[3.36,6.14,7.31], flare:[2.78,5.62,7.22],
    }[id];
    const lean=id==='crown' && guess ? clamp(guess.x*s*.2,-.58,.58) : 0;
    return [['BL',-width+lean,wing],['BM',lean,deep],['BR',width+lean,wing]];
  }
  readyBlock(def, pl) {
    const f = this.func(def), hum = this.isHuman(def), s = this.teams[def].s, G = this.guess = hum ? null : this.brain[def].guess(pl); let X = [-2.5, 0, 2.5]; if (G) { const g = G.x * s; X = G.k === 'Q' ? [-2.1, clamp(g, -1.6, 1.6), 2.1] : G.k === 'P' ? [-1.5, clamp(g, -.6, .6), 1.5] : g < 0 ? [-2.9, -1.35, 1.7] : [-1.7, 1.35, 2.9]; this.emit('guess', { k: G.k, p: pl.opt[G.k].p, sure: G.sure, who: f.MF }); }
    this.lean = hum ? [] : null; [f.LF, f.MF, f.RF].forEach((p, j) => { if (!p || p.air) return; this.goL(p, X[j], .62, p.spd * .8, { face: 'net' }); this.act(p, 'blkReady'); if (hum) this.lean.push([p, X[j] * s]); }); for (const [k, x, d] of this.backRow(def,G)) { const p = f[k]; if (!p || p.air) continue; this.goL(p, x, d, p.spd * .8, { face: 'ball' }); this.act(p, 'ready'); }
  }

  planBlock(def, pl, o) {
    const f = this.func(def), tm = this.teams[def], hum = this.isHuman(def), s = tm.s, ax = o.pc.x * s, k = o.k, ai = tm.ai, B = this.brain[def], gs = hum ? null : this.guess, right = !!gs && gs.k === k, wrong = !!gs && !right; this.lean = null; if (OPT.includes(k)) B.sawSet(k, pl.q, this.cross);
    const disg = pl.g === 'p' ? 1 : 0, tell = !hum && this.isHuman(pl.i) && pl.early > .42; let rd = (hum ? .17 : ai.read) + disg * .13 - (tell ? .22 : 0) + (right ? -.16 : wrong ? .07 : 0); if (hum) { const g = this.stick.x; if (Math.abs(g) > .4 && Math.sign(g) === Math.sign(o.pc.x) && Math.abs(o.pc.x) > 1.5) { rd -= .2; this.emit('read', { ok: true }); } else if (Math.abs(g) > .4 && Math.abs(o.pc.x) > 1.5) rd += .16; } rd = clamp(rd + this.rng.gauss() * .025, .0, .6);
    const mixed = !hum && pl.mix ? this.rng.next() : -1, lv = { easy: .75, normal: 1, hard: 1.12 }[this.opt.level] || 1, gq = pl.g === 'p' ? 0 : pl.g === 'g' ? 1 : 2, fooled = mixed >= 0 || wrong && gs.k === 'Q', pc_ = fooled ? 0 : clamp((ai.wall ?? .2) * lv * [.60, 1.05, 1.7][gq] + (right ? .34 : wrong ? -.22 : 0), .03, .88), r_ = hum ? 0 : this.rng.next(), wall = hum ? '' : mixed >= 0 ? (mixed < .55 - ai.smart * .25 ? 'late' : mixed < .92 - ai.smart * .1 ? 'one' : 'seam') : k === 'Q' && right ? (r_ < .30 + .5 * ai.adapt ? 'seam' : 'one') : o.zero ? 'late' : k === 'Q' || fooled ? 'one' : r_ < pc_ ? 'closed' : r_ < pc_ + [.32, .28, .18][gq] ? 'seam' : 'one';
    const wing = Math.abs(ax) > 1.7, near = ax > 0 ? f.RF : f.LF, farP = ax > 0 ? f.LF : f.RF, sg = ax > 0 ? 1 : -1, high = o.T > 1.2, L = [];
    const cover = !hum && !pl.mix && B.tipCover(k, o.p.key);
    const seam = .56, inside = p => p && !p.air && !(p.down > this.t + .35); if (!hum && k !== 'Q') { // where the hands will be: shoulder to shoulder, or with a hole in the middle
        const st = wall === 'closed' ? seam : 1.24, d0 = wing ? sg : ax >= 0 ? -1 : 1, a = wing ? near : f.MF, b = wing ? f.MF : ax >= 0 ? f.RF : f.LF; if (inside(a)) L.push([a, ax - (wing ? sg * .02 : 0), 0, 1]); if (wall !== 'one' && inside(b)) L.push([b, ax - d0 * (wing ? st + .02 : -st), 0, 1]); if (!cover && wall === 'closed' && wing && o.T > 1.0 && inside(farP)) L.push([farP, ax - sg * (.02 + seam * 2), .04, 1]); }
    else if (wing) { if (inside(near)) L.push([near, ax - sg * .02, 0]); if (inside(f.MF)) L.push([f.MF, ax - sg * (.02 + seam), rd]); if (high && inside(farP)) L.push([farP, ax - sg * (.02 + seam * 2), rd + .1]); } else { const two = !hum && right && k === 'Q'; if (inside(f.MF)) L.push([f.MF, ax + (two && wall === 'seam' ? ax >= 0 ? -.12 : .12 : 0), k === 'Q' ? rd * .6 : rd, two ? 1 : 0]); const h2 = ax >= 0 ? f.RF : f.LF; if (two && wall === 'seam' && inside(h2)) L.push([h2, ax + (ax >= 0 ? 1 : -1) * 1.02, 0, 1]); if (k !== 'Q' && inside(h2)) L.push([h2, ax + (ax >= 0 ? 1 : -1) * seam, rd + .05]); }
    const bitten = !hum && k !== 'Q' && wall === 'one' && wing && pl.opt.Q && pl.q > .62 && (fooled || !right && this.rng.chance(.42 + disg * .3 - ai.smart * .3)); if (bitten && inside(f.MF)) { const j = L.findIndex(e => e[0] === f.MF); if (j >= 0) L.splice(j, 1); if (!hum) { this.at(this.t + .02, () => { if (!f.MF.air) { this.act(f.MF, 'blk', { x: f.MF.x, bit: true, tj: this.t + .20 }); this.go(f.MF, f.MF.x, f.MF.s * .42, 5.4, { face: 'net' }); this.at(this.t + .20, () => { if (!f.MF.air && f.MF.act.bit) this.leap(f.MF, 'o'); }, 'bite'); } }, 'bite'); this.emit('bite', { p: f.MF }); } }
    this.blk = { list: [], o, def, wall }; const th = o.th; if (!hum) { const n = L.filter(e => e[3]).length; if (wall !== 'late' && n < 2) this.blk.wall = 'one'; if (this.blk.wall === 'seam') this.blk.gap = this.W(def, (L[0][1] + L[1][1]) / 2, .36).x; }
    for (const [p, lx, d, firm] of L) { const X = this.W(def, lx, .36).x; this.act(p, 'blk', { x: X, tgt: X, wait: true }); this.blk.list.push(p); this.at(this.t + d, () => { if (!p.air && p.act.k === 'blk') { p.act.wait = false; if (firm) this.go(p, X, s * .36, 7, { face: 'net', arr: th - Math.sqrt(2 * p.blkH / G) * .80 - .03 }); else this.go(p, X + (hum ? this.stick.x * .3 : 0), s * .36, Math.min(5.6, p.spd * (hum ? .84 : .80 * ai.move)), { face: 'net' }); } }, 'blk'); }
    if (hum) { const lead = p => Math.sqrt(2 * p.blkH / G) * .82, main = this.blk.list[0], tip = k !== 'D' && !o.zero && this.rng.chance(ai.tip2 ?? this.brain[pl.i].feint(k)); if (this.hit) this.hit.plan = tip; if (main) for (const p of this.blk.list) if (Math.abs((p.act.x ?? p.x) - o.pc.x) < 1.75) { p.act.tj = th - lead(main) + .02; p.act.soft = 1; } if (main && th - lead(main) + .02 - this.t < .30) { if (!tip && this.rng.chance(.55)) this.at(th - lead(main) + .05, () => { if (!main.air && main.act.k === 'blk' && Math.abs(main.x - o.pc.x) < 1.2) { main.act.x = main.x; this.leap(main, 'o'); } }, 'blk'); } /* too quick for anybody to be told: she goes up on instinct or stays */ else if (main) { // whoever is asked to go up goes up, on time or not; and who is not told to stay down when it is a feint falls for it
        const up = g => { const L_ = this.blk.list.filter(p => !p.air).sort((a, b) => Math.abs(a.x - o.pc.x) - Math.abs(b.x - o.pc.x)), U = L_.filter((p, i) => !i || Math.abs(p.x - o.pc.x) < 1.75); for (const p of U) { p.act.x = p.x; const d = o.pc.x - p.x; this.leap(p, g); if (Math.abs(d) > .55) p.vx = clamp(d / .34, -3.4, 3.4); } if (U.length) this.sync(th, 2); return U; };
        this.setBeat('block', main, th - lead(main) + .02, .8, (g, b) => { this.brain[pl.i].sawBlock(tip, b === 'tip'); if (b === 'tip') this.sitBack(g, tip, o); else { const B = this.blk.big = this.beatBig(o, g); const U=up(B ? 'p' : g); if (B) { if (!B.air) { B.act.x = B.x; this.leap(B, 'p'); this.sync(th, 2); } if (!U.includes(B)) U.push(B); } this.sealLane(U, o, B); } }, { miss: () => { this.brain[pl.i].sawBlock(tip, true); }, col: tip ? 'b' : 'r' }); const big = this.ready() && this.blk.list.find(p => ART[p.key] === 'high' && Math.abs((p.act.tgt ?? p.x) - o.pc.x) < 1.6); if (big) { this.beat.col = 'y'; this.beat.both = 1; this.beat.big = big; } const bt = this.beat, L_ = LEVELS[this.opt.level], ai_ = this.teams[pl.i].ai; if (!big && L_.trick && bt.ideal - this.t > .5 && this.rng.chance(L_.trick * ai_.smart * (tip ? 1.4 : .6))) { bt.sw = { t: lerp(this.t, bt.ideal, L_.late), col: bt.col, p: o.p }; bt.col = tip ? 'r' : 'b'; } } }
    else { const commit = k === 'Q' && (right || !wrong && this.rng.chance(clamp(.18 + ai.smart * .15 - disg * .15, .03, .5))); for (const p of this.blk.list) { const e = this.rng.gauss() * ai.blkTime, base = th - Math.sqrt(2 * p.blkH / G) * .80, tj = k === 'Q' && !commit ? this.t + rd + .06 : base + e; if (Math.abs((p.act.x ?? p.x) - o.pc.x) < 1.7) p.act.tj = Math.max(this.t + .02, tj); this.at(Math.max(this.t + .02, tj), () => { if (!p.air && p.act.k === 'blk' && Math.abs(p.x - o.pc.x) < 1.7) { p.act.x = p.x; this.leap(p, Math.abs(e) < .03 ? 'p' : 'g'); } }, 'blk'); } }
    // back court reads the attack
    const brace = !hum && this.blk.wall === 'closed' ? 1.7 : 0, D_ = wing ? [[farP, -sg * 2.7, 2.9 + brace], [ax > 0 ? f.BR : f.BL, sg * 3.5, 6.1], [f.BM, sg * .7, 7.9], [ax > 0 ? f.BL : f.BR, -sg * 3.1, 5.9]] : [[k === 'Q' ? f.LF : ax >= 0 ? f.LF : f.RF, (k === 'Q' ? -1 : ax >= 0 ? -1 : 1) * 2.7, 2.7], [f.BL, -3.1, 5.6], [f.BR, 3.1, 5.6], [f.BM, 0, 7.7]], D = hum ? D_ : B.shift(D_, k, o.p.key);
    // Keep the short cover separate from the three deep defenders.
    if (!hum) for (const lane of D.slice(1)) {
      if (tm.id==='iron') lane[2]=Math.min(8.25,lane[2]+.44);
      if (tm.id==='bolt') {
        lane[2]-=lane[0]===f.BM?.24:.63;
        lane[1]*=.90;
      }
      if (tm.id==='crown' && right) lane[1]=clamp(lane[1]+sg*.26,-3.75,3.75);
      if (tm.id==='tide') lane[2]=Math.min(8.32,lane[2]+(lane[0]===f.BL?.64:.39));
      if (tm.id==='beat' && lane[0]!==f.BM) lane[2]=Math.max(3.6,lane[2]-.56);
      if (tm.id==='pine' && lane[0]!==f.BM) lane[1]=clamp(lane[1]*1.09,-3.76,3.76);
      if (tm.id==='flare') lane[1]=clamp(lane[1]*.91+sg*.17,-3.5,3.5);
    }
    if (cover) {
      // Release one defender into the pocket. The ground she leaves
      // remains playable. No extra reach or change to the touch odds.
      let nearest, best = Infinity;
      for (const lane of D) {
        const p = lane[0];
        if (!inside(p) || this.blk.list.includes(p) || p.act.k === 'recv') continue;
        const travel = hyp(p.lx() - cover.x, p.dd() - cover.z);
        const cost = travel / p.spd + (p === f.BM ? .35 : p.isFront ? 0 : .10);
        if (cost < best) { best = cost; nearest = lane; }
      }
      if (nearest) {
        const step = .6 + .35 * B.adapt;
        nearest[1] = lerp(nearest[1], cover.x, step);
        nearest[2] = lerp(nearest[2], cover.z, step);
      }
    }
    for (const [p, x, d] of D) if (p && !p.air && !this.blk.list.includes(p)) { this.at(this.t + .08 + rd * .4, () => { if (p.act.k !== 'recv') { this.goL(p, x, d, p.spd * .9, { face: 'ball' }); this.act(p, 'ready', { low: 1 }); } }, 'blk'); }
  }
  // Commit the take-off velocity once, along the tape. No teleport,
  // change of lane in mid-air or adjustment when a ball is scored.
  sealLane(players,o,star) {
    const T=clamp(o.th-this.t+.045,.25,.44);
    const sorted=players.slice().sort((p,q)=>p.x-q.x);
    const plan=sorted.map(p=>{
      const speed=p===star ? 4.65 : 3.4;
      const want=p===star ? clamp(o.pc.x,p.x-speed*T,p.x+speed*T) : p.x+T*p.vx;
      return {p,x:want,lo:p.x-speed*T,hi:p.x+speed*T};
    });
    // Shoulders first. Never send two jumping players through one
    // another towards the centre of the ball, even on a quick set.
    for(let pass=0;pass<plan.length;pass++) {
      for(let i=1;i<plan.length;i++) {
        const l=plan[i-1],r=plan[i];
        const close=.565-(r.x-l.x);
        if(close<=0)continue;
        const shift=clamp(close*(l.p===star?.32:r.p===star?.68:.50),
          Math.max(0,close-(r.hi-r.x)),l.x-l.lo);
        l.x=clamp(l.x-shift,l.lo,l.hi);
        r.x=clamp(r.x+close-shift,r.lo,r.hi);
      }
    }
    for(const {p,x,lo,hi} of plan)p.vx=(clamp(x,lo,hi)-p.x)/T;
  }
  beatBig(o, g) { const B = this.ready() && g !== 'b' && this.blk.list.find(p => ART[p.key] === 'high' && Math.abs(p.x - o.pc.x) < 2.4); if (!B) return null; this.heat = 0; this.emit('giant', { p: B, x: o.pc.x }); return B; }
  sitBack(g, right, o) { // the front row stays on the floor and creeps under the tip
    this.sat = right && g !== 'b'; const h = this.hit, L = this.blk.list.filter(p => !p.air), w = right && h ? h.soft || this.openSpot(1 - this.human, true) : null, q = w && (L.includes(this.blk.list[0]) ? this.blk.list[0] : L[0]); this.emit('sit', { right, grade: g, who: L, p: q || L[0] }); for (const p of L) { this.act(p, 'ready', { low: 1, dash: p === q }); if (p === q) this.go(p, w.x + (p.x - w.x) * .10, w.z + .30 * p.s, 8.2, { face: 'ball' }); else this.goL(p, p.lx() * .85, right ? 1.7 : 1.2, p.spd, { face: 'ball' }); } if (h) this.sync(h.tc || h.th, 2); }
  leap(p, g) { const F = { p: 1, g: .93, o: .8, b: .66, a: .74 }[g]; p.act.g = g; p.act.tj = this.t; p.air = { t0: this.t, v: Math.sqrt(2 * G * p.blkH * F) }; p.act.lean = this.isHuman(p.team) ? this.stick.x * .16 : 0; p.vx = clamp(p.vx, -.9, .9); p.vz = -p.s*clamp((p.dd()-.36)/.36,0,1.35); this.emit('leap', { p, grade: g }); }

  readyDefense(i, _) { const f = this.func(i); for (const [k, x, d] of [['LF', -2.6, 1.6], ['MF', 0, 1.3], ['RF', 2.6, 1.6], ...this.backRow(i)]) { const p = f[k]; if (!p || p.air || p.act.k === 'recv') continue; this.goL(p, x, d, p.spd * .8, { face: 'ball' }); this.act(p, 'ready'); } }

  // --- the ball is down ---
  floor(path, from) { // `from`: the team that sent the ball
    const L = path.at(this.t), side = L.z > 0 ? 0 : 1, inn = Math.abs(L.x) <= HALF_W + BALL_R && Math.abs(L.z) <= HALF_L + BALL_R, last = this.lastTouch.team; let win, why; const info = this.attackInfo || {};
    if (inn) { win = 1 - side; why = side === last && this.touches === 0 && info.kind !== 'stuff' ? 'net' : 'in'; } else { win = 1 - last; why = 'out'; }
    if (info.kind === 'stuff' && inn && win !== info.p.team) why = 'stuff'; else if (info.serve && win === info.p.team) why = this.cross === 0 && this.lastTouch === info.p ? 'ace' : 'ace'; else if (inn && win === this.attackInfo?.p.team) why = 'kill'; else if (!inn && win === info.p?.team) why = info.serve ? 'ace' : this.offBlock ? 'tool' : 'kill';
    const v = path.vel(this.t), sp = hyp(v.x, v.y, v.z); this.emit('floor', { pos: { ...L }, speed: sp, inn, tier: this.ball.tier, win, why }); const b = this.ball; b.path = null; b.free = true; Object.assign(b, { x: L.x, y: BALL_R, z: L.z, vx: v.x * .72, vy: -v.y * .66, vz: v.z * .72 }); this.point(win, why, info);
  }

  point(win, why, info) {
    this.loose = null; for (const k of ['ball', 'jump', 'hit', 'choose', 'appr', 'fake', 'setjump']) this.cancel(k); this.beat = null; this.hit = null; this.dig = null; this.setPlan = null; this.tsWant = 1; this.skip = false;
    this.lastWin = win; this.score[win]++; this.streak[win]++; this.streak[1 - win] = 0; this.stats.rallies.push(this.cross); const by = (why === 'kill' || why === 'ace' || why === 'tool') ? info.p : why === 'stuff' ? this.lastBlocker() : null; if (why === 'kill' || why === 'tool') this.stats.kills[win]++; if (why === 'ace') this.stats.aces[win]++; if (!by) this.stats.errors[1 - win]++; else by.kills = (by.kills || 0) + 1;
    const a = this.score[0], b = this.score[1], T = this.opt.target; this.over = (Math.max(a, b) >= T && Math.abs(a - b) >= 2) || Math.max(a, b) >= this.opt.cap; this.state = 'point'; this.stT = this.t; this.stR = this.rt;
    if (info?.p && win === this.human && win === info.p.team && (this.bond[info.p.key] || 0) >= 3 && !info.special) this.feed(.12); if (info?.p && OPT.includes(info.opt)) this.brain[info.p.team].result(info.opt, win === info.p.team);
    const hero = by && by.team === win ? by : this.teams[win].rot[0], sd = win ? -1 : 1, hx = clamp(hero.x, -3.0, 3.0), hz = sd * clamp(Math.abs(hero.z), 2.2, 6.2); this.heroAt = { x: hx, z: hz }; // the team closes in behind and beside the scorer, so everybody's face is toward the camera
    const mates = this.players.filter(p => p.on && p.team === win && p !== hero).map(p => ({ p, a: Math.atan2(p.x - hx, (p.z - hz) * sd) })).sort((a, b) => a.a - b.a), spots = [-2.62, -1.98, 3.14, 1.98, 2.62, 0].slice(0, mates.length).sort((a, b) => a - b); const spot = new Map(mates.map((q, i) => { const a = spots[i]; q.p.sa = a; return [q.p, { x: hx, z: hz }]; })); this.spot = spot; this.widen(0);
    const L_ = this.ball, sorry = this.players.filter(p => p.on && p.team !== win).sort((a, b) => hyp(a.x - L_.x, a.z - L_.z) - hyp(b.x - L_.x, b.z - L_.z))[0], jump = this.over || info?.special || this.cross >= 7; // the one who was closest takes it hardest; big points make everybody jump together
    for (const p of this.players) if (p.on) { const j = p.team === win; this.at(this.t + (p === by ? .12 : this.rng.range(.18, .45)), () => { const v = this.rng.next(); this.act(p, j ? 'joy' : 'sad', { v: j && jump && p !== by ? .15 : v, star: p === by, why, err: p === sorry }); if (j) { const q = spot.get(p); if (q) this.go(p, q.x, q.z, p.spd * .80, { face: 'mate', mate: hero }); else this.go(p, hx, hz, 3.0, { face: 'cam' }); } else this.go(p, p.x, p.z, 1, {}); }, 'react'); }
    { const pal = this.players.filter(p => p.on && p.team !== win && p !== sorry).sort((a, b) => hyp(a.x - sorry.x, a.z - sorry.z) - hyp(b.x - sorry.x, b.z - sorry.z))[0]; if (pal) this.at(this.t + 2.0, () => { if (this.state !== 'point' || pal.air || sorry.air || hyp(pal.x - sorry.x, pal.z - sorry.z) > 5) return; const d = Math.atan2(pal.x - sorry.x, pal.z - sorry.z), k = .66; this.act(pal, 'comfort', { q: sorry }); this.go(pal, sorry.x + Math.sin(d) * k, sorry.z + Math.cos(d) * k, 2.6, { face: d + Math.PI }); }, 'react'); }
    // slapping hands: the scorer with a team-mate, and two others with each other
    const flank = mates.map(q => q.p).sort((a, b) => Math.abs(Math.abs(a.sa) - 1.98) - Math.abs(Math.abs(b.sa) - 1.98)), near = flank.slice(0, 2), rear = flank.slice(2).filter(p => Math.abs(p.sa) > 2.3); this.pairs = near.length > 1 && !this.over ? [[hero, near[this.fun.next() < .5 ? 0 : 1]], rear.length > 1 ? [rear[0], rear[1]] : null] : null; for (const p of this.players) p.err_ = p === sorry;
    this.emit('point', { win, why, by, rally: this.cross, score: [...this.score], over: this.over, special: info?.special && win === info.p?.team, info });
    if (!this.over && win !== this.serving) { this.pendingRot = win; }
  }
  // how far they keep from the scorer: at arm's length, or well behind her when she needs room to run
  widen(far) { const h = this.heroAt, sd = h.z < 0 ? -1 : 1; for (const [p, q] of this.spot || []) { const b = p.sa || .001, a = far ? Math.sign(b) * Math.max(2.45, Math.abs(b)) : b, r = far ? 2.5 : Math.abs(a) < 2.1 ? 1.5 : 1.72; q.x = h.x + Math.sin(a) * r; q.z = sd * Math.max(.95, Math.abs(h.z) + Math.cos(a) * r); } }
  slap(dt, d2) { const P = this.pairs; if (!P) return; this.five(P[0][0], P[0][1], dt); if (d2 !== undefined && P[1]) this.five(P[1][0], P[1][1], Math.max(.05, dt + d2)); }
  five(a, b, dt) {
    this.at(this.t + dt, () => { if (a.act.k !== 'joy' || b.act.k !== 'joy' || a.air || b.air) return; const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, d = Math.atan2(b.x - a.x, b.z - a.z), at = this.t + .66, P = { x: mx, y: (a.d.h + b.d.h) * .5 * 1.13, z: mz }, k = .44; if (hyp(a.x - b.x, a.z - b.z) > 2.4) return;
      this.go(a, mx - Math.sin(d) * k, mz - Math.cos(d) * k, 3, { face: d }); this.go(b, mx + Math.sin(d) * k, mz + Math.cos(d) * k, 3, { face: d + Math.PI }); this.act(a, 'five', { at, p: P, q: b }); this.act(b, 'five', { at, p: P, q: a }); this.at(at, () => this.emit('five', { p: a, q: b, pos: P }), 'react'); this.at(at + 1.0, () => { for (const p of [a, b]) if (p.act.k === 'five') { this.act(p, 'joy', { v: this.fun.next(), star: false }); p.goal.face = 'cam'; } }, 'react'); }, 'react');
  }
  lastBlocker() { return this.wallP || this.lastTouch; }

  nextRally() {
    this.rally++; this.hasty = this.skip; if (this.pendingRot !== undefined) { const i = this.pendingRot; this.serving = i; for (const p of this.teams[i].rot) p.slot = p.slot === 1 ? 6 : p.slot - 1; this.pendingRot = undefined; this.emit('rotate', { team: i }); }
    if (this.wantT !== undefined) return this.timeout(this.wantT); if (this.human !== null) { const h = this.human, r = 1 - h, n = this.streak[h]; if (this.tmo[r] > 0 && n >= 4 && n % 4 === 0) return this.timeout(r); } // four in a row: their coach has seen enough
    this.goOn();
  }
  goOn() {
    for (const p of this.players) { p.tight = 0; p.snug = false; } this.placeForServe(false); this.emit('newRally', { serving: this.serving, server: this.server, point: this.matchPoint() }); if (this.human !== null) { const c = this.brain[1 - this.human].talk(); if (c) { const T = this.teams[1 - this.human]; this.emit('call', { ...c, p: T.all.find(p => p.on && p.key === T.cap) || T.all.find(p => p.on && p.d.star) || T.rot[0] }); } }
  }
  // ---- time-outs and changes: only while the ball is dead ----
  get dead() { return !this.over && (this.state === 'point' && this.rt - this.stR > .6 || this.state === 'preServe' || this.state === 'serveWait'); }
  askTimeout(i) { if (!this.dead || !(this.tmo[i] > 0) || this.wantT !== undefined) return false; if (this.state === 'point') { this.wantT = i; this.skip = true; } else this.timeout(i); return true; }
  timeout(i) { // both teams go to their coach: he stands with his back to the court, they stand round him; whoever is there first goes to the back
    this.tmo[i]--; this.wantT = undefined; this.sched = []; this.srvStyle = null; this.beat = null; this.hint = null; this.skip = false; this.state = 'timeout'; this.stT = this.t; this.stR = this.rt; this.tsWant = 1; this.lastWin = undefined; const b = this.ball; b.held = b.path = null; b.free = false; b.tier = 0; b.x = 5.75; b.y = BALL_R; b.z = 1.3; b.vx = b.vy = b.vz = 0; b.spin = { x: 0, y: 0, z: 0 };
    for (const tm of this.teams) { const C = tm.coachAt = { x: -6.12, z: tm.s * 5.9 }, R = 1.46, n = tm.all.length, free = tm.all.map((_, k) => k), L = tm.all.map(p => ({ p, l: hyp(p.x - C.x, p.z - C.z) })).sort((a, b) => a.l - b.l);
      for (const { p, l } of L) { const sd = Math.sign(p.z - C.z), cost = k => Math.abs(k - (n - 1) / 2) + (Math.sign(k - (n - 1) / 2) === -sd ? 1.6 : 0), k = free.reduce((a, b) => cost(b) < cost(a) ? b : a); free.splice(free.indexOf(k), 1); const a = (k - (n - 1) / 2) * .51, x = C.x - Math.cos(a) * R, z = C.z + Math.sin(a) * R; p.on = true; p.air = null; p.y = 0; p.down = -9; p.skip = p.slump = false; p.tight = .6; p.arc = k; this.act(p, 'talk'); this.go(p, x, z, clamp(l / 1.75, 3.0, 6.0), { face: Math.atan2(C.x - x, C.z - z) }); } }
    this.round = this.teams.map(q => q.coachAt); this.emit('timeout', { team: i });
  }
  resume() { if (this.state !== 'timeout') return; this.goOn(); this.at(this.t + 3.2, () => { this.round = null; }); }
  // one comes off, another takes her place in the rotation; whoever has been on before comes back as she was
  change(i, out, key) { const tm = this.teams[i], n = tm.rot.indexOf(out); if (n < 0) return null; const off = tm.off = tm.off || new Map(), p = off.get(key) || new Player(key, i, out.role, i ? 0 : this.opt.form?.[key]); off.delete(key); off.set(out.key, out); p.role = out.role; p.slot = out.slot; p.on = true; tm.rot[n] = p; tm.all = [...tm.rot, tm.lib]; this.players = this.teams.flatMap(t => t.all); if (this.server === out) this.server = p; return p; }
  matchPoint() { const T = this.opt.target, f = i => this.score[i] >= T - 1 && this.score[i] > this.score[1 - i]; return f(0) ? 0 : f(1) ? 1 : -1; }

  // --- clock ---
  film(v, sec) { this.fv = v; this.fl = sec; } // the director may slow a moment nobody has to steer
  // Read the arc at court speed. Ease into the touch, then release at the actual speed of the shot.
  // The curve is fixed in advance, so the ring on screen can close at an even speed however time bends.
  ramp(L, lo, hi = 1) { const u = clamp((L - .08) / .36, 0, 1); return lo + (hi - lo) * u * u * (3 - 2 * u); }
  lowest(bt) { return this.opt.level === 'hard' ? Math.min(.95, this.slowest(bt) * (1 + Math.min(.30, this.cross * .04))) : this.slowest(bt); } // on the hardest level everything comes faster the longer the rally lasts
  slowest(bt) { // how slow it gets at the touch itself
    const h = this.hit, D = this.dig; if (bt.kind === 'hit') { if (h?.opt === 'SV') return h.float ? .95 : h.jg === 'p' ? .46 : .56; if (bt.zero) return .52; return this.ready() ? .30 : h?.jg === 'p' ? .38 : h?.jg === 'g' ? .46 : .54; }
    if (bt.kind === 'recv') return bt.cover ? .42 : D?.special ? .32 : bt.col === 'b' ? .40 : D && D.spd > 13 ? D.info.serve ? .66 : .44 : .80; if (bt.kind === 'set') return .72; if (bt.kind === 'jump') return h?.opt === 'SV' ? .85 : .76; return .74; }
  high(bt) { return bt.kind === 'hit' && !bt.zero && bt.col === 'y' ? .46 : HIGH[bt.kind]; } // for the big one time crawls all the way
  natural(bt) { const L = bt.ideal - this.t, lo = this.lowest(bt), hi = this.high(bt), n = 16, d = L / n; if (L <= 0) return 0; let s = 0; for (let i = 0; i < n; i++) s += d / this.ramp((i + .5) * d, lo, hi); return s; }
  // Give both sides time to build the attack. Keep the serve and the
  // released ball on their original clock, including a fast line shot.
  flightLimit(bt) {
    if (bt.kind === 'set') return PASS_RATE;
    if (bt.kind === 'jump' || bt.kind === 'block' || bt.kind === 'hit') {
      if (this.hit?.opt === 'SV' || this.state === 'toss') return 1;
      return APPROACH_RATE;
    }
    return 1;
  }
  // Choose the musical beat up front so the input ring and actual touch share a deadline.
  due(bt) {
    if (bt.T1 !== undefined) return bt.T1;
    // A hard spike past the block is a new read. Give it the same
    // reaction window as an isolated receive, even right after 'block'.
    const defend = bt.kind === 'recv' && bt.hard && this.dig?.liveAttack;
    const lv = this.opt.level, hard = lv === 'hard', B = BEAT, st = hard ? B / 2 : B, S = this.natural(bt) + Math.max(0, this.freeze), run = this.lastT1 !== undefined && this.rt - this.lastT1 < 1.4, min = run && !defend ? (hard ? .34 : .42) : hard ? .46 : lv === 'easy' ? .70 : .60, gold = bt.kind === 'hit' && bt.col === 'y' && !bt.zero;
    const ph = this.grid?.() ?? (this.lastT1 !== undefined && this.rt - this.lastT1 < 3 ? B - (this.rt - this.lastT1) % B : 0); let D; if (bt.zero && run) { D = this.lastT1 + B - this.rt; if (D < .20) D += B; } else { const want = gold ? 4 * B - (run ? this.rt - this.lastT1 : 0) : Math.max(min, S * (hard ? .92 : lv === 'easy' ? 1.12 : 1.04)); D = ph + Math.round((want - ph) / st) * st; while (D < min) D += st; }
    // Schedule the ring before it appears. Include the time lost while
    // easing out of the previous touch, so a pass never has to rush to
    // meet the beat. The area under the missing speed is a triangle.
    const cap = this.flightLimit(bt);
    const lost = Math.max(0, cap - this.ts) ** 2 / (2 * RECOVER);
    // Allow 70 ms for a frame boundary and the tail of the recovery.
    const flight = Math.max(bt.zero ? .34 : 0, (bt.ideal - this.t + lost) / cap) + Math.max(0, this.freeze) + .07;
    while (D < flight) D += st;
    this.lastT1 = bt.T1 = this.rt + D; return bt.T1;
  }
  // Keep the unprompted contact above the net on the beat without rushing the approach.
  sync(ideal, n) { const B = BEAT, base = this.lastT1 !== undefined && this.rt - this.lastT1 < 1 ? this.lastT1 : this.rt; let T1 = base + n * B; while (T1 - this.rt < Math.max(.28, (ideal - this.t) / APPROACH_RATE + Math.max(0, this.freeze))) T1 += B; this.sy = { ideal, T1 }; this.lastT1 = T1; }
  realLeft(bt = this.beat) { return bt ? this.due(bt) - this.rt : 9; }
  scaleWanted() {
    if (this.fl > 0 && this.state !== 'point') return this.fv; if (this.state === 'point') return this.tsWant; if (this.human === null) return 1;
    const bt = this.beat; if (bt && !bt.done) return clamp(this.ramp(bt.ideal - this.t, this.lowest(bt), this.high(bt)) * clamp(this.natural(bt) / Math.max(.025, this.realLeft(bt)), .3, 2.4), .12, this.flightLimit(bt));
    { const y = this.sy; if (y) { const L = y.ideal - this.t, left = y.T1 - this.rt; if (L <= .002 || left < -.5) this.sy = null; else return clamp(L / Math.max(.03, left) * 1.08, .09, APPROACH_RATE); } }
    if (this.dig && this.isHuman(this.dig.def)) return .8;
    if (this.state === 'pass') return PASS_RATE;
    if (this.state === 'set' && this.hit && !this.hit.swung) return this.hit.opt === 'Q' ? .53 : .78;
    return 1;
  }

  update(realDt) { // called once per frame with real seconds
    this.rt += realDt; if (this.fl > 0) this.fl -= realDt; if (this.freeze > 0) { this.freeze -= realDt; return; }
    { const bt = this.beat; if (bt && !bt.done) { if (this.rt > this.due(bt) + this.win.late * (bt.hold ?? 1)) { bt.done = true; this.beat = null; if (!bt.quiet) this.emit('late', { beat: bt.kind, who: bt.who, out: bt.out, cover: bt.cover }); bt.miss && bt.miss(); } else if (this.t >= bt.ideal - 1e-4) return; } } // ball and hand are together: the world holds its breath until the button comes, for a blink at most
    const want = Math.min(1, this.scaleWanted());
    // Ease out of the swing even at low refresh rates. Limit changes
    // per second so a tap cannot jump straight from slow motion to play.
    const ease = 1 - Math.exp(-realDt * (this.beat ? 28 : want < this.ts ? 16 : 12));
    this.ts += clamp((want - this.ts) * ease, -4 * realDt, RECOVER * realDt);
    let dt = realDt * this.ts;
    while (dt > 1e-6) { let h = Math.min(dt, 1 / 120); const b = this.beat; if (b && !b.done && this.t + h > b.ideal) { h = b.ideal - this.t; if (h > 1e-6) this.step(h); if (this.beat === b) break; dt -= Math.max(h, 1e-5); continue; } this.step(h); dt -= h; if (this.freeze > 0) break; }
  }


  step(dt) {
    this.poseTime=this.t;
    this.t += dt; const t = this.t;
    for (let guard = 0; guard < 40; guard++) { let k = -1, tm = t; for (let n = 0; n < this.sched.length; n++) if (this.sched[n].t <= tm) { tm = this.sched[n].t; k = n; } if (k < 0) break; const e = this.sched.splice(k, 1)[0], keep = this.t; this.t = Math.max(e.t, t - dt); e.fn(); this.t = keep; }
    this.poseTime=undefined;
    const hh = this.hit; if (hh && hh.jumped && !hh.swung && this.isHuman(hh.p.team) && hh.opt !== 'SV' && hyp(this.stick.x, this.stick.y) > .3) hh.p.act.dirYaw = this.aimYaw(hh.p, this.aimTarget(hh.p.team, hh, this.stick), hh.pc);
    if (this.lean && this.state === 'pass') for (const [p, x] of this.lean) if (p.act.k === 'blkReady' && !p.air) p.goal.x = x + clamp(this.stick.x, -1, 1) * .95;
    this.moveBall(dt); for (const p of this.players) this.movePlayer(p, dt); this.separate(dt);
    if (this.state === 'preServe' && ((t - this.stT > .9 && this.readyToServe()) || t - this.stT > 4)) { this.state = 'serveWait'; this.stT = t; this.emit('serveReady', { p: this.server }); if (!this.isHuman(this.serving)) { const wait = this.human === null ? this.rng.range(.5, 1.0) : this.hasty ? this.rng.range(.9, 1.3) : this.rng.range(1.9, 2.4), st = this.brain[this.serving].serveStyle(this.server); this.srvStyle = this.human === null ? null : st; this.at(t + wait, () => { this.srvStyle = null; this.toss(st); }, 'srv'); } }
    if (this.state === 'point' && !this.over && !this.hold) { const el = this.rt - this.stR; if (el > (this.pauseLen || 2.6) || (this.skip && el > .7) || this.fast) this.nextRally(); }
  }

  moveBall(dt) {
    const b = this.ball; if (b.held) { const p = b.held; b.x = p.x - p.s * .16; b.y = 1.12; b.z = p.z - p.s * .30; b.vx = b.vy = b.vz = 0; b.spin.x = b.spin.y = b.spin.z = 0; return; }
    if (b.path) { b.path.at(this.t, b); const v = b.path.vel(this.t); b.vx = v.x; b.vy = v.y; b.vz = v.z; if (this.t < b.path.t0) { b.path.at(b.path.t0, b); } return; }
    if (!b.free) return; const pz = b.z; b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.y < BALL_R) { b.y = BALL_R; if (this.loose) { const P = { x: b.x, y: BALL_R, z: b.z }, v = { x: b.vx, y: b.vy, z: b.vz }, from = this.loose.from; this.loose = null; return this.floor({ at: () => P, vel: () => v }, from); } if (b.vy < -.5) { if (b.vy < -1.6) this.emit('bounce', { pos: { x: b.x, y: b.y, z: b.z }, speed: -b.vy }); b.vy *= -.70; b.vx *= .86; b.vz *= .86; } else { b.vy = 0; const k = Math.exp(-dt * .55); b.vx *= k; b.vz *= k; } b.spin.x = -b.vz * -9; b.spin.z = -b.vx * 9; }
    if (this.bodies) for (const p of this.players) { if (Math.abs(p.x - b.x) > 1.4 || Math.abs(p.z - b.z) > 1.4) continue; const W = this.bodies(p); if (W) for (const [i, j, r, up] of SOLID) { // it rolls against somebody, or drops on her
      const A = W[i], C = W[j], ex = C.x - A.x, ey = C.y - A.y, ez = C.z - A.z, u = clamp(((b.x - A.x) * ex + (b.y - A.y - up) * ey + (b.z - A.z) * ez) / (ex * ex + ey * ey + ez * ez + 1e-9), 0, 1); let nx = b.x - A.x - ex * u, ny = b.y - A.y - up - ey * u, nz = b.z - A.z - ez * u; const d = hyp(nx, ny, nz), R = r + BALL_R; if (d >= R) continue; if (d < 1e-3) { nx = 0; ny = 1; nz = 0; } else { nx /= d; ny /= d; nz /= d; }
      const g = Math.min(R - d, 4.5 * dt + .01); b.x += nx * g; b.y = Math.max(BALL_R, b.y + ny * g); b.z += nz * g; const vn = b.vx * nx + b.vy * ny + b.vz * nz; if (vn < 0) { const e = this.loose ? 1.16 : 1.35; b.vx -= e * vn * nx; b.vy -= e * vn * ny; b.vz -= e * vn * nz; if (this.loose && p.on) this.lastTouch = p; } } }
    if (pz * b.z < 0 && b.y < NET + BALL_R && b.y > NET - 1.05 && Math.abs(b.x) < 4.9) { b.z = Math.sign(pz) * .12; b.vz *= -.18; b.vx *= .5; } const mx = 9.6, mz = 15.2; if (Math.abs(b.x) > mx) { b.x = Math.sign(b.x) * mx; b.vx *= -.45; } if (Math.abs(b.z) > mz) { b.z = Math.sign(b.z) * mz; b.vz *= -.45; }
  }

  // a dive ends on the floor: she slides, pushes herself up and only then has a next job
  fall(p) { const A = p.act; if (A.k !== 'recv' || A.style !== 'dive' || A.slid) return; A.slid = true; const l = hyp(p.vx, p.vz) || 1, v = Math.min(3.1, l); p.vx *= v / l; p.vz *= v / l; p.down = this.t + (A.how === 'roll' ? .95 : A.how === 'slide' ? .72 : 1.0); p.fell = A; }
  // knocked off her feet by a ball that was too heavy
  // A heavy ball moves whoever takes it standing: she digs her shoes in and slides, the later she was the further
  shove(p, D) {
    if (p.air || p.down > this.t || !D.path) return; const v = D.path.vel(this.t), l = hyp(v.x, v.z) || 1, g = { p: .62, g: .85, o: 1.15, b: 1.25 }[D.grade] ?? .85, w = clamp((D.spd - 15) / 14, 0, 1.15) * (D.info.serve ? .45 : 1) + (D.info.sq && !D.touched ? .30 : 0), d = Math.min(1.25, w * g * .95); if (d < .10) return;
    const T = lerp(.28, .52, clamp(d / 1.1, 0, 1)), k = 3.2 / T; p.vx = v.x / l * d * k; p.vz = v.z / l * d * k; p.shv = { t0: this.t, t1: this.t + T, T, k, d, x: v.x / l, z: v.z / l }; this.emit('shove', { p, d, T, sq: !!(D.info.sq && !D.touched), speed: D.spd });
  }
  // does a ball that comes off her arms get away without going through her body?
  // How much room is left between them, in metres; below zero it goes through her. bodies: where her head, chest and hips really are in the picture (set by the game; without it she is a post)
  room(p, q) {
    const W = this.bodies?.(p), o = this.rm_ = this.rm_ || {}; let m = 9; for (let u = .015; u < .44; u += .02) { q.at(this.t + u, o); if (o.y < 0) break; const vx = p.vx * u * .5, vz = p.vz * u * .5; if (W) { for (const [b, y, r] of BODY) { const w = W[b], dx = w.x + vx - o.x, dy = w.y + y - o.y, dz = w.z + vz - o.z; m = Math.min(m, Math.sqrt(dx * dx + dy * dy + dz * dz) - r - BALL_R); } } else if (o.y < 1.78 - u * 1.2) m = Math.min(m, hyp(o.x - p.x - vx, o.z - p.z - vz) - .34); }
    return m;
  }
  clearOf(p, q) { return this.room(p, q) > 0; }
  floored(p, v0 = 1.5) { const A = p.act; if (A.k !== 'recv' || p.air || p.down > this.t) return; A.how = 'sit'; A.style = 'sit'; A.t1 = this.t; A.slid = true; p.fell = A; p.down = this.t + 1.55; const v = this.ball.path ? this.ball.path.vel(this.t) : { x: 0, z: 0 }, l = hyp(v.x, v.z) || 1; p.vx = v.x / l * v0; p.vz = v.z / l * v0; }

  movePlayer(p, dt) {
    const g = p.goal;
    if (p.air) { const u = this.t - p.air.t0; p.y = Math.max(0, p.air.v * u - .5 * G * u * u); p.x += p.vx * dt; p.z += p.vz * dt; const lim = .22; if (p.z * p.s < lim) { p.z = p.s * lim; p.vz = 0; } if (u > .1 && p.y <= 0) { const own = p.act.t0 <= p.air.t0 + .02; /* or has she been given her next job while still in the air? */ p.air = null; p.y = 0; p.landT = this.t; p.landV = .5; if (p.blown && this.t - p.blown < 1.2) { p.blown = 0; const A = p.act = { k: 'recv', t0: this.t, how: 'sit', style: 'sit', t1: this.t, tc: this.t, slid: true, from: 1 - p.team }; p.fell = A; p.down = this.t + 1.55; p.vz = p.s * 1.5; return; } p.vx *= .35; p.vz *= .35; if ((p.act.k === 'hit' || p.act.k === 'blk' || p.act.k === 'serve') && (own || p.act.jumped)) { const was = p.act.k; this.at(this.t + .16, () => { if (p.air || (p.act.k !== was)) return; this.act(p, 'ready'); if (this.state !== 'point') this.recover(p, was); }, 'land'); } this.emit('land', { p }); } }
    else {
      const A = p.act; if (A.k === 'recv' && A.style === 'dive') { if (this.t > A.tc && !A.slid) this.fall(p); else if (this.t > A.tc - (A.swift ? .30 : this.isHuman(p.team) ? .36 : .30) && this.t <= A.tc && A.gx !== undefined) { const left = Math.max(.02, A.tc - this.t), l = hyp(A.gx - p.x, A.gz - p.z), v = Math.min(A.swift ? 24 : this.isHuman(p.team) ? 15.5 : 11, l / left), k = 1 - Math.exp(-dt * 26); if (l > .02) { p.vx += ((A.gx - p.x) / l * v - p.vx) * k; p.vz += ((A.gz - p.z) / l * v - p.vz) * k; } p.x += p.vx * dt; p.z += p.vz * dt; if (p.z * p.s < .3) p.z = p.s * .3; this.turn(p, dt); return; } }
      if (this.t < p.down) { const k = Math.exp(-dt * (p.fell?.how === 'roll' ? (p.down - this.t > .28 ? 1.5 : 7) : p.fell?.how === 'slide' ? 3.4 : 5.5)); p.vx *= k; p.vz *= k; p.x += p.vx * dt; p.z += p.vz * dt; if (p.z * p.s < .3) p.z = p.s * .3; return; }
      if (p.shv && this.t < p.shv.t1) { const k = Math.exp(-dt * p.shv.k); p.vx *= k; p.vz *= k; p.bvx = p.bvz = 0; p.x += p.vx * dt; p.z += p.vz * dt; return; } // sliding back with her weight against it
      let dx = g.x - p.x, dz = g.z - p.z; if (this.round) { // round the coach, not through him
        const O = this.round[p.team], l2 = dx * dx + dz * dz || 1, u = ((O.x - p.x) * dx + (O.z - p.z) * dz) / l2; if (u > 0 && u < 1) { const cx = p.x + dx * u - O.x, cz = p.z + dz * u - O.z, e = hyp(cx, cz); if (e < .85) { const nx = e > .03 ? cx / e : -dz / Math.sqrt(l2), nz = e > .03 ? cz / e : dx / Math.sqrt(l2); dx = O.x + nx * 1.02 - p.x; dz = O.z + nz * 1.02 - p.z; } } }
      const d = hyp(dx, dz); let sp = g.spd; if (g.arr) { const left = g.arr - this.t; sp = left > .03 ? clamp(d / left * (left > .35 ? 1.0 : 1.02), 0, 8.2) : Math.min(8, d * 12); } else sp = Math.min(sp, Math.sqrt(2 * 13 * d) * .72, d * 14); if (this.t - p.landT < .22) sp *= .15;
      p.bvx = d > .002 ? dx / d * sp : 0; p.bvz = d > .002 ? dz / d * sp : 0; const calm = this.state === 'point' || this.state === 'preServe' || this.state === 'serveWait' || this.state === 'timeout', wx = p.bvx + (p.fx || 0), wz = p.bvz + (p.fz || 0), ax = wx - p.vx, az = wz - p.vz, al = hyp(ax, az), mx = (g.arr ? 34 : calm ? 11 : 19) * dt; if (al > mx) { p.vx += ax / al * mx; p.vz += az / al * mx; } else { p.vx = wx; p.vz = wz; } p.x += p.vx * dt; p.z += p.vz * dt; const lim = .3; if (p.on && p.z * p.s < lim) p.z = p.s * lim;
    }
    this.turn(p, dt);
  }
  turn(p, dt) { // facing: yaw 0 looks along +z
    const g = p.goal;
    const b = this.ball; let yaw, f = g.face; const net = p.s > 0 ? Math.PI : 0, k = p.act.k;
    // A lunge reads this heading to place the next defensive contact.
    // The animator supplies the visible turn for a late approach.
    const running = p.act.run && !p.act.lateRun;
    if (k === 'joy' || k === 'sad' || k === 'talk') { yaw = typeof f === 'number' ? k === 'talk' && hyp(g.x - p.x, g.z - p.z) > .5 && hyp(p.vx, p.vz) > .6 ? Math.atan2(p.vx, p.vz) : f : f === 'dir' ? hyp(p.vx, p.vz) > .7 ? Math.atan2(p.vx, p.vz) : p.team ? Math.PI : 0 : f === 'mate' && g.mate ? this.mixA(Math.atan2(g.mate.x - p.x, g.mate.z - p.z), p.team ? Math.PI : 0, .30) : f === 'cam' ? (p.team ? Math.PI : 0) : p.yaw; } else if (typeof f === 'number') yaw = f; else if (k === 'set' && p.act.how !== 'bump') yaw = Math.atan2(-p.s * 1, -p.s * .35); else if (k === 'hit' || k === 'serve') { yaw = net; if (running && !p.air && hyp(p.vx, p.vz) > 1.2) { const dir = Math.atan2(p.vx, p.vz); yaw = this.mixA(net, dir, .7); } else if (!running && k === 'hit' && !p.act.jumped) yaw = this.mixA(net, Math.atan2(b.x - p.x, b.z - p.z), .5); } else if (k === 'blk' || k === 'blkReady' || this.backToServer(p)) yaw = net; else yaw = Math.atan2(b.x - p.x, b.z - p.z);
    if (k === 'serveIdle') { const far = hyp(g.x - p.x, g.z - p.z); yaw = far > .7 && hyp(p.vx, p.vz) > .6 ? Math.atan2(p.vx, p.vz) : net; } if (!p.on) yaw = Math.PI / 2; let da = (yaw - p.yaw) % 6.283185; if (da > Math.PI) da -= 6.283185; if (da < -Math.PI) da += 6.283185; p.yaw += da * (1 - Math.exp(-dt * (p.air ? 7 : k === 'serveIdle' ? 7.5 : 11)));
  }
  // while one of us serves, everybody else looks at the net: nobody turns round to the ball behind her
  backToServer(p) { if (p.team !== this.serving || p === this.server) return false; const S = this.state; if (S === 'preServe' || S === 'serveWait' || S === 'toss') return true; return this.cross === 0 && this.lastTouch === this.server && this.ball.z * p.s > p.z * p.s - .6; }
  mixA(a, b, t) { let d = (b - a) % 6.283185; if (d > Math.PI) d -= 6.283185; if (d < -Math.PI) d += 6.283185; return a + d * t; }
  recover(p, was) { const f = this.func(p.team), base = { LF: [-2.7, 1.8], MF: [0, 1.6], RF: [2.7, 1.8], BL: [-2.9, 6], BM: [0, 7.4], BR: [2.9, 6] }; for (const k in base) if (f[k] === p) return this.goL(p, base[k][0], base[k][1], p.spd * .8, { face: 'ball' }); }
  // Nobody walks through anybody. People near each other give way, whoever is busy with the ball less than whoever is free, and two who meet head-on pass each other.
  separate(dt) {
    const L = this.players, t = this.t, dead = this.state === 'point' || this.state === 'preServe' || this.state === 'serveWait' || this.state === 'timeout', soft = Math.min(1, dt * 9), hard = Math.min(1, dt * 24);
    const free = p => { const A = p.act, k = A.k; return k === 'recv' || k === 'set' ? (A.tc !== undefined && t > A.tc + .12 ? .7 : k === 'set' ? .02 : .14) : k === 'hit' ? (p.air ? .14 : A.run && !A.lateRun ? (A.tj === undefined || A.tj - t > .22 ? .6 : .14) : .6) : k === 'blk' || k === 'blkReady' ? .35 : k === 'serveIdle' || k === 'serve' ? .5 : k === 'joy' && A.star ? .07 : 1; }; // the one everybody looks at stays where she is
    // team-mates in a scene stand close, but only where they are meant to stand: whoever is still on her way keeps clear of the others
    const way = p => p.snug ? 0 : hyp(p.goal.x - p.x, p.goal.z - p.z), close = (p, q) => { if (!p.tight || !q.tight) return 0; const n = Math.min(p.tight, q.tight); return Math.max(n, Math.min(.82, .34 + .80 * Math.max(way(p), way(q)))); };
    for (const p of L) p.ax = p.az = 0; const go = (p, b, v) => p.air || p.down > t || p[b] === undefined ? p[v] : p[b]; // where she means to go, without the swerve itself: else two people answer each other's answer for ever
    const sets = o => o.act.k === 'set' && o.act.tc !== undefined && t < o.act.tc + .30 || o.down > t && !dead; // everybody leaves room for the one who sets, and nobody runs over somebody on the floor
    for (let a = 0; a < L.length; a++) { const p = L[a]; for (let c = a + 1; c < L.length; c++) {
      const q = L[c]; if (q.team !== p.team || !p.on && !q.on) continue; const seen = !dead && p.act.k !== 'five' && q.act.k !== 'five', dx = q.x - p.x + (seen ? (q.ox || 0) - (p.ox || 0) : 0), dz = q.z - p.z + (seen ? (q.oz || 0) - (p.oz || 0) : 0); /* where their bodies are in the picture: in a long step that can be half a metre from the spot she stands on */ if (Math.abs(dx) > 2.6 || Math.abs(dz) > 2.6) continue; const both = p.air && q.air, d = Math.max(1e-3, hyp(dx, dz)), nx = dx / d, nz = dz / d; let u = free(p), v = free(q); if (!both) { if (p.air) u = 0; if (q.air) v = 0; }
      // whoever has nothing to do does not want to stand where the setter is working: her place moves a step to the side
      if (!dead) for (const [o, w, e] of [[p, q, 1], [q, p, -1]]) if (o.act.k === 'set' && sets(o) && w.act.k === 'ready' && hyp(w.goal.x - o.x, w.goal.z - o.z) < 1.0) { w.goal.x = o.x + nx * e * 1.05; w.goal.z = o.z + nz * e * 1.05; if (w.goal.z * w.s < .5) w.goal.z = .5 * w.s; }
      // on a course that ends too close: both bend their way a little, well before they meet
      const rx = go(q, 'bvx', 'vx') - go(p, 'bvx', 'vx'), rz = go(q, 'bvz', 'vz') - go(p, 'bvz', 'vz'), vv = rx * rx + rz * rz; if (vv > .25 && !both) { const tc = -(dx * rx + dz * rz) / vv; if (tc > 0 && tc < 1.1) { let mx = dx + rx * tc, mz = dz + rz * tc; const md = hyp(mx, mz), near = close(p, q) || (dead ? 1.06 : p.down > t || q.down > t ? 1.15 : sets(p) || sets(q) ? 1.18 : .76); if (md < near) { if (md > .10) { mx /= md; mz /= md; } else { mx = nz; mz = -nx; } const f = (near - md) * 4.2 * (1 - tc * .55); p.ax -= mx * f * u; p.az -= mz * f * u; q.ax += mx * f * v; q.az += mz * f * v; } } }
      const want = p.act.k === 'five' && q.act.k === 'five' ? .7 : close(p, q) || (both ? .53 : dead ? 1.0 : p.down > t || q.down > t ? 1.0 : sets(p) || sets(q) ? 1.0 : .66); if (d >= want) continue; const w = u + v || 1, k = (want - d) * soft * .5, hz = dead ? Math.min(want, .62) : p.down > t || q.down > t ? .80 : sets(p) || sets(q) ? .82 : .55, h = d < hz ? (hz - d) * hard : 0, mp = Math.max(k * u, h * u / w), mq = Math.max(k * v, h * v / w); p.x -= nx * mp; p.z -= nz * mp; q.x += nx * mq; q.z += nz * mq;
    } }
    if (this.round) for (const p of L) { const O = this.round[p.team], x = p.x - O.x, z = p.z - O.z, d = hyp(x, z) || .01; if (d < .74) { const k = (.74 - d) * Math.min(1, dt * 16) / d; p.x += x * k; p.z += z * k; } }
    { const k = 1 - Math.exp(-dt * 14); for (const p of L) { p.fx = (p.fx || 0) + (p.ax - (p.fx || 0)) * k; p.fz = (p.fz || 0) + (p.az - (p.fz || 0)) * k; } }
  }
}
