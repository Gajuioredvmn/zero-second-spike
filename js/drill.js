// The practice court: the same match engine, but only one thing at a time. Ten serves at a target, one spike after the other to dig until three are lost, twenty sets to the hitter who calls.
import { ground } from './ricochet.js';
import { Path } from './sim.js';
import { G, BALL_R, HALF_W, HALF_L } from './config.js';

const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const DRILLS = {
  serve: { n: '發球命中', c: '#ff8a6b', how: '點「發」把球拋起來，\n到最高點時，\n直接點紅心。一共十球。', unit: '分', medal: [16, 28, 40], say: 5 },
  dig: { n: '連續接球', c: '#5fccd6', how: '對手一直扣過來，\n圈圈滿了就點「接」。\n掉三顆球就結束。', unit: '球', medal: [8, 16, 28], say: 6 },
  set: { n: '托球節奏', c: '#ffcf4a', how: '誰的名字在跳，\n球到手的那一刻\n就點她。一共二十球。', unit: '分', medal: [26, 40, 52], say: 7 },
};
export const medalOf = (k, s) => { const M = DRILLS[k].medal; return s >= M[2] ? 3 : s >= M[1] ? 2 : s >= M[0] ? 1 : 0; };
// where the target lies: [to the right, from the net, radius, how far it wanders]
const SPOTS = [[0, 6.2, 1.45, 0], [-2.3, 6.8, 1.35, 0], [2.4, 7.0, 1.30, 0], [-3.0, 5.2, 1.20, 0], [3.1, 7.7, 1.15, 0], [0, 7.0, 1.20, 2.4], [-3.3, 7.8, 1.05, 0], [0, 5.6, 1.15, 2.8], [3.4, 4.8, 1.0, 0], [0, 7.4, .95, 2.6]];

export class Drill {
  constructor(m, kind) {
    this.m = m; this.kind = kind; this.n = 0; this.score = 0; this.combo = 0; this.top = 0; this.lost = 0; this.over = false; m.drill = this; m.tmo = [0, 0]; m.feed = () => {}; m.point = () => {}; m.nextRally = () => {}; const court = m.court.bind(m); this.court = court;
    this.PS = m.planSet.bind(m); this.PD = m.planDefense.bind(m); m.floor = (path, from) => this.floor(path, from); this[kind + '_'](); this.next();
  }
  say(k, o = {}) { this.m.emit('drill', { k, n: this.n, score: this.score, combo: this.combo, lost: this.lost, ...o }); }
  // the rivals have the day off: they wait far outside the hall
  away() { for (const p of this.m.teams[1].all) { p.on = false; p.x = p.goal.x = 60; p.z = p.goal.z = -60; p.vx = p.vz = 0; p.air = null; } }
  // the ball meets the floor: the same noise and dust as in a match, but nobody wins a point
  floor(path, from) {
    const m = this.m, L = path.at(m.t), side = L.z > 0 ? 0 : 1, inn = Math.abs(L.x) <= HALF_W + BALL_R && Math.abs(L.z) <= HALF_L + BALL_R, v = path.vel(m.t), b = m.ball; m.emit('floor', { pos: { ...L }, rebound:ground(m,v), speed: hyp(v.x, v.y, v.z), inn, tier: b.tier, win: side ? 0 : 1, why: inn ? 'kill' : 'out' }); b.path = null; b.free = true; Object.assign(b, { x: L.x, y: BALL_R, z: L.z }); this[this.kind + 'Down'](L, side, inn, from);
  }
  next(wait = 0) { const go = () => { if (!this.over) this[this.kind + 'Next'](); }; if (wait > 0) this.m.at(this.m.t + wait, go, 'drill'); else go(); }
  end() { if (this.over) return; this.over = true; const m = this.m; m.beat = null; m.hit = null; m.at(m.t + .9, () => { m.state = 'done'; this.say('end'); }, 'drill'); }

  // ---------------- ten serves at a target ----------------
  serve_() { const m = this.m; m.serving = 0; this.max = 10; m.planDefense = (path, from, spd, soon) => { if (!soon) m.at(path.tDown(BALL_R), () => m.floor(path, 0), 'ball'); }; m.readyDefense = () => {}; }
  serveNext() {
    const m = this.m; if (this.n >= this.max) return this.end(); this.n++; if (this.n > 1) for (const p of m.teams[0].rot) p.slot = p.slot === 1 ? 6 : p.slot - 1; m.serving = 0; m.placeForServe(this.n === 1); this.away(); const s = m.server; if (this.n > 1 && hyp(s.x - s.goal.x, s.z - s.goal.z) > 2.6) { s.x = s.goal.x + 1.7; s.z = s.goal.z + 1.4; s.vx = s.vz = 0; }
    const [x, d, r, w] = SPOTS[(this.n - 1) % SPOTS.length]; this.at = { x, z: -d, r, w, x0: x, t0: m.t }; m.emit('newRally', { serving: 0, server: s, point: -1 }); this.say('ball', { at: this.at });
  }
  tick() { const A = this.at; if (A && A.w && !A.hit) A.x = A.x0 + Math.sin((this.m.t - A.t0) * 1.15) * A.w; }
  serveDown(L, side, inn) {
    const A = this.at, m = this.m, d = hyp(L.x - A.x, L.z - A.z) / A.r, jump = m.attackInfo?.style === 'jump', hit = side === 1 && inn && d <= 1; A.hit = 1; let s = hit ? d <= .34 ? 5 : d <= .68 ? 3 : 1 : 0; if (s && jump) s++; this.combo = hit ? this.combo + 1 : 0; if (this.combo >= 3 && s) s++; this.top = Math.max(this.top, this.combo); this.score += s; this.say('land', { s, d, pos: L, inn: inn && side === 1, bull: d <= .34 && hit, net: side === 0 }); this.next(s >= 5 ? 1.7 : 1.25);
  }

  // ---------------- one spike after another ----------------
  dig_() {
    const m = this.m; this.max = 0; m.serving = 1; m.planSet = (i, passer, pos, q) => i ? this.PS(i, passer, pos, q) : this.up(passer, pos, q); m.readyBlock = () => {}; m.blk = null; // nobody goes to the net: six people, six pairs of arms
    m.planBlock = () => { m.blk = null; m.readyDefense(0, null); for (const [k, x, d] of [['LF', -3.2, 3.6], ['MF', 0, 4.2], ['RF', 3.2, 3.6], ['BL', -3.1, 6.6], ['BM', 0, 7.7], ['BR', 3.1, 6.6]]) { const p = m.func(0)[k]; if (p && p.act.k !== 'recv' && !p.air) { m.goL(p, x, d, p.spd * .85, { face: 'ball' }); m.act(p, 'ready'); } } };
    m.placeForServe(true); m.ball.held = null; m.state = 'pass'; m.emit('newRally', { serving: 1, server: m.teams[1].rot[0], point: -1 }); this.ai0 = { ...m.teams[1].ai };
  }
  // their coach throws the next one to the setter
  digNext() {
    const m = this.m, u = clamp(this.score / 26, 0, 1.2), A = m.teams[1].ai, Z = this.ai0; this.n++; A.pow = (Z.pow || 1) * (.74 + .40 * u); A.tempo = Z.tempo * (1.14 - .26 * u); A.tip = Z.tip * (.3 + u); A.combo = (Z.combo || 0) * u; A.zero = (Z.zero || 0) * u; A.time = .03; m.hit = null; m.beat = null; m.dig = null; m.touches = 0; m.cross = 0; m.offBlock = null; m.ball.tier = 0; for (const p of m.teams[1].all) if (p.down <= m.t && !p.air) m.act(p, 'ready'); m.lastTouch = m.teams[1].lib;
    this.PS(1, null, { x: m.rng.range(-3, 3), y: 1.9, z: -7.4 }, 1); m.planBlock(); this.say('ball');
  }
  up(p, pos, q) { const m = this.m; this.score++; this.combo++; this.top = Math.max(this.top, this.combo); const P = Path.to(m.t, pos, { x: 1.3, y: 2.4, z: 1.0 }, 1.05 + (1 - q) * .3, -G); m.setPath(P); m.state = 'pass'; m.at(m.t + .9, () => { if (m.ball.path === P) { m.ball.path = null; m.ball.free = false; m.ball.x = 60; m.ball.y = 1; m.ball.z = 60; } }, 'drill'); m.planBlock(); this.say('dug', { p, q }); this.next(.62); }
  digDown(L, side, inn, from) { if (side === 0 && inn || from === 0 || this.m.lastTouch?.team === 0) { this.lost++; this.combo = 0; this.say('drop'); if (this.lost >= 3) return this.end(); this.next(1.0); } else { this.say('free'); this.next(.7); } }

  // ---------------- twenty sets, each to the one who calls ----------------
  set_() {
    const m = this.m, SB = m.setBeat.bind(m), CH = m.choose.bind(m); this.max = 20; m.serving = 0; m.setBeat = (k, who, ideal, lead, fn, o) => { if (k === 'set') return SB(k, who, ideal, lead, fn, { ...o, alt: false, dump: false, col: 'r' }); m.at(ideal, () => fn('p', 'hit'), k === 'jump' ? 'jump' : 'hit'); return null; }; // the hitters look after themselves
    m.beatDump = () => false; m.canMix = () => false; m.planBlock = () => { m.blk = null; }; m.readyBlock = () => {}; m.wallAhead = () => {}; m.readyDefense = () => {}; m.planDefense = (path, from, spd, soon) => { if (!soon) m.at(path.tDown(BALL_R), () => m.floor(path, 0), 'ball'); };
    m.choose = (g, b) => { if (!m.setPlan || m.setPlan.choice) return; CH(g, 'hit'); const k = m.setPlan.choice, ok = k === this.want && g !== 'a', s = ok ? { p: 3, g: 2, o: 1, b: 0 }[g] ?? 0 : 0; this.combo = s >= 2 ? this.combo + 1 : 0; this.top = Math.max(this.top, this.combo); this.score += s; this.say('set', { s, g, ok, want: this.want, got: k, p: m.setPlan.S }); };
    { const F = m.fumble.bind(m); m.fumble = pl => { this.combo = 0; this.say('set', { s: 0, g: 'a', ok: false, want: this.want, got: '', p: pl.S }); F(pl); }; }
    m.placeForServe(true); m.ball.held = null; m.state = 'pass'; this.away(); m.emit('newRally', { serving: 0, server: m.server, point: -1 });
  }
  setNext() {
    const m = this.m; if (this.n >= this.max) return this.end(); this.n++; m.hit = null; m.beat = null; m.touches = 1; m.cross = 0; m.ball.tier = 0; m.heat = 0; for (const p of m.teams[0].all) if (p.on && !p.air && p.down <= m.t) m.act(p, 'ready'); this.away(); this.PS(0, null, { x: m.rng.range(-3.2, 3.2), y: 1.6, z: 7.2 }, 1); const O = Object.keys(m.setPlan?.opt || {}).filter(k => m.setPlan.opt[k].ok), L = O.filter(k => k !== this.want || m.rng.chance(.3)); this.want = m.rng.pick(L.length ? L : O); if (m.setPlan) m.setPlan.want = this.want; this.say('ball', { want: this.want });
  }
  setDown() { this.next(this.n >= this.max ? .5 : .10); }
}
