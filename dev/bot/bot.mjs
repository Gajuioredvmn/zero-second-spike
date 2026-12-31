import { RNG } from '../../js/sim.js';
// A player made of numbers: sig = timing error (s), bias = how late she usually is, eye = how often she reads block/shoulders right, dir: uses the words at all, blk: how often she sends the block up,
// none = chance not to tap, soon = chance to tap the moment something is asked for and never again, mash: taps all the time
const KEY = { '-1,0': 'l', '1,0': 'r', '0,1': 'u', '0,-1': 'd' };
export class Bot {
  constructor(m, o = {}) { this.m = m; this.o = { sig: .06, bias: 0, eye: .8, dir: 1, blk: .3, none: 0, soon: 0, mash: 0, seed: 1, ...o }; this.R = new RNG(this.o.seed * 7919 + 13); }
  r() { return this.R.next(); }
  g() { return Math.sqrt(-2 * Math.log(1 - this.r())) * Math.cos(6.283 * this.r()); }
  tap(way) { this.m.down(0, way || null); this.m.up(); }
  best(h) { // which lane is open
    if (this.o.same) return h.pc.x < 0 ? [1, 0] : [-1, 0];
    const m = this.m, D = m.court(1).filter(p => p.act.k !== 'blk' && !p.air), c = [[1, 0], [-1, 0]].map(q => { const w = m.shotAt(h, { x: q[0], y: 0 }), b = m.blockedAt(1, h, w); return [b, q]; }).sort((a, b) => a[0] - b[0]);
    if (c[0][0] < .3) return c[0][1]; const near = D.filter(p => Math.abs(p.z) < 3.4 && Math.abs(p.x - h.pc.x) < 2.6).length; return near ? [0, 1] : this.r() < .5 ? [0, -1] : [0, 1];
  }
  frame(dt) {
    const m = this.m, o = this.o; if (m.over) return; const bt = m.beat && !m.beat.done ? m.beat : null;
    if (m.state === 'point') { if (m.rt - m.stR > .95 && !m.skip) this.tap(); this.bt = null; return; }
    if (o.mash) { if ((this.mt = (this.mt || 0) + dt) > o.mash) { this.mt = 0; this.tap(); } return; }
    if (m.state === 'serveWait' && m.serving === 0) { if (m.t - m.stT > .4 && this.r() < .1) this.tap(o.cmd && m.command(m.server, 'serve') && this.r() < o.cmd ? 'x' : this.r() < (o.float ?? .2) ? 'd' : null); return; }
    if (m.cv && m.hit && m.hit.p.team === 1) { // they attack
      if (this.cv !== m.cv) { this.cv = m.cv; this.goB = this.r() < o.blk; this.errB = this.g() * o.sig + o.bias; this.read = null; this.skip = this.r() < o.none; this.up = 0; }
      if (this.skip) return; const h = m.hit;
      if (o.dir && h.p.air && this.read === null && m.t - h.p.air.t0 > .12) { const y = h.p.act.dirYaw || 0; this.read = this.r() < o.eye ? (Math.abs(y) < .07 ? 0 : Math.sign(y)) : this.r() < .3 ? 0 : this.r() < .5 ? 1 : -1; if (this.read) this.tap(this.read < 0 ? 'l' : 'r'); }
      if (this.goB && !this.up && bt?.kind === 'block' && m.t - bt.aim >= this.errB * .55) { this.up = 1; this.tap(o.cmd && m.lidBy() && this.r() < o.cmd ? 'x' : null); } return;
    }
    if (!bt) return;
    if (bt !== this.bt) { this.bt = bt; this.err = this.g() * o.sig + o.bias; this.t0 = m.rt + .25 + this.r() * .2; this.skipB = this.r() < o.none; this.lane = null; this.did = 0; this.soonB = this.r() < o.soon; }
    if (this.skipB || this.did || bt.kind === 'jump') return;
    if (bt.kind === 'hit' && o.dir && this.lane === null && m.hit?.opt !== 'SV' && m.hit?.p.air && m.t - m.hit.p.air.t0 > .10) this.lane = this.r() < o.eye ? this.best(m.hit) : [[1, 0], [-1, 0], [0, 1], [0, -1]][this.r() * 4 | 0];
    if (o.hit && bt.kind === 'hit' && this.lane && m.hit?.opt !== 'SV' && !this.fix) { this.fix = 1; if (this.r() < .9) this.lane = o.hit; }
    if (bt.kind !== 'hit') this.fix = 0;
    if (bt.kind === 'set' && o.dir && this.lane === null) { const O = Object.entries(m.setPlan.opt).filter(e => e[1].ok).map(e => e[0]), k = this.o.only && O.includes(this.o.only) ? this.o.only : this.o.same ? O[0] : O[this.r() * O.length | 0]; this.lane = { L: [-1, 0], R: [1, 0], Q: [0, 1], P: [0, -1] }[k] || [0, 0]; }
    if (m.lesson?.first && bt.ideal - m.t < .19 ? (this.w8 = (this.w8 || 0) + dt) > .7 : this.soonB ? m.rt > this.t0 : -m.realLeft(bt) >= this.err - dt / 2) { this.did = 1; this.w8 = 0; if (!(bt.out && this.r() < .8)) { let w = this.lane && KEY[this.lane.join()]; if (o.cmd && this.r() < o.cmd) { if (bt.kind === 'set') { const O = Object.keys(m.offers()); if (O.length) w = O[this.r() * O.length | 0]; } else if (bt.kind === 'hit' && m.hit && m.command(m.hit.p, 'hit')) w = 'x'; else if (bt.kind === 'recv' && m.dig && m.command(m.dig.b?.p, 'recv') && m.dig.b.m + m.dig.b.dive < .3) w = 'x'; } this.tap(w); } }
  }
}
