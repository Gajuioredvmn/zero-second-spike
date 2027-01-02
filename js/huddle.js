import {coachOrder} from './series.js';
// A break in the match. Everybody gathers round the coach, he says what he has seen, the bench can come in, and before they go back the six of them put their hands together.
import * as THREE from './vendor/three.module.min.js';
import { Board } from './squad.js';
import { PLAYERS, OPTION_NAME } from './config.js';
import { SCENES } from './team.js';
import { sign } from './signs.js';

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, D2R = Math.PI / 180;
// how somebody listens who has just run her heart out: own hand, other hand, body, face (the notation is in signs.js)
const EAR = [
  '0 hip hip n4 @focus | 2.2 hip hip n10 @bold | 2.7 hip hip n2 | 4.6 hip hip t5 @think', '0 knee knee h24 p12 n-16 @pant | 2.6 knee knee h22 p10 n-14 @focus | 4.8 hip hip h0 p0 n4 @bold',
  '0 crA crB n4 @focus | 2.4 crA crB n12 @think | 3.0 crA crB n3 @focus', '0 back back n3 t-4 @calm | 2.8 back back n10 @bold | 3.4 back back n2 @focus', '0 fo.a.flat hip n8 @phew | .5 fo.a.flat hip +shake.035x1.2 | 1.8 hip hip n4 @focus | 4.2 hip hip n10 @bold',
  '0 cn.a.fist hip n6 @think | 3.0 cn.a.fist hip n10 @focus | 5.0 hip hip n3 @bold', '0 hh.c.flat hip n-3 @pant | .3 hh.c.flat hip +push.016x.8 | 2.8 hh.c.fist hip n4 @focus', '0 nape hip n6 t6 @huff | 2.2 nape hip n3 t3 @focus | 4.4 hip hip t0 @bold',
].map(q => sign(q + ' =9'));
const YES = ['0 yes hip p6 n8 @bold | .5 yes hip p2 n2 @burn', '0 bf.c.fist hip n12 @burn | .4 bf.c.fist hip n2 @bold', '0 hip hip n16 @bold | .35 hip hip n2 | .7 hip hip n12 | 1.0 hip hip n2 @grin', '0 yes yes p8 n6 @grit | .5 yes yes p2 n0 @burn'].map(q => sign(q + ' =3'));
// what he says: [recorded line, words]
const SAY = { calm: [1, '深呼吸，一球一球打！'], quick: [2, '她們看穿快攻了，打兩邊！'], wall: [3, '攔網的手再早一點！'], good: [4, '很好，就這樣打下去！'], swap: [5, '換人！'], left: [6, '她們在等左邊，托給右邊！'], right: [7, '她們在等右邊，托給左邊！'], back: [8, '後排被看穿了，拉到網前打！'], tip: [9, '吊球吊太多了，用力打！'] };

export class Huddle {
  constructor(g, io) { this.g = g; this.io = io; this.on = false; this.w = []; this.made = {}; }
  after(s, f) { this.w.push({ t: s, f }); }
  el(t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  get us() { return this.g.m.teams[0]; }
  // the most useful thing he can say right now
  advice() {
    const m = this.g.m, B = m.brain[1], P = B.expect(1, 0), k = ['L', 'Q', 'R', 'P'].reduce((a, b) => P[b] > P[a] ? b : a), d = m.score[0] - m.score[1], S = B.spots.slice(-6); if (!this.ours) return SAY.good;
    if (S.length >= 4 && S.filter(q => q.tip).length / S.length > .55) return SAY.tip; if (B.n >= 4 && P[k] > .40) return SAY[{ Q: 'quick', L: 'left', R: 'right', P: 'back' }[k]]; if (m.stats.kills[1] >= 4 && m.stats.blocks[0] < 1) return SAY.wall; const F = m.opt.form || {}; if (m.subs > 0 && this.us.rot.some(p => F[p.key] < 0) && d < 0) return SAY.swap; return d >= 2 ? SAY.good : SAY.calm;
  }
  start(e) {
    const { g, io } = this, m = g.m, { $, snd } = io; this.on = true; this.t = 0; this.ours = e.team === 0; this.step = 'in'; this.w = []; this.first = this.us.rot.map(p => p.key); snd.more(); snd.whistle(); io.show('huddle'); $('huddle').className = 'scr'; const x = g.staff.of('coach', 0)[0]; this.coach = x;
    // Keep the possible substitutes loaded together until we leave the match.
    snd.calls.cast([...m.players, ...io.squad.off(this.first).map(key => ({ key }))]);
    const B = m.brain[1], was = B.expect(1, 0), seen = B.n >= 4, adv = this.advice(); if (this.ours) B.forget(.5); else { B.focus = 4; } const now = B.expect(1, 0);
    // his first words, then the ones that matter
    const coachAt = Math.max(.35, snd.pa('to_' + (this.ours ? 'gale' : g.away), .18) + .15);
    if (this.ours) this.after(coachAt, () => this.speak(0, 'time_coach_0')); else this.after(coachAt, () => { const L = snd.word('time_coachb_0', .62); const y = g.staff.of('coach', 1)[0]; if (L && y) y.mi.talk(L); }); this.after(Math.max(this.ours ? 2.9 : 2.2, coachAt + (this.ours ? 1.20 : .9)), () => { if (this.step === 'in') this.step = 'talk'; this.speak(adv[1], 'time_coach_' + adv[0]); this.after(Math.max(1.9, (snd.wordT || 0) + .08), () => this.yes()); });
    for (const p of m.players) { p.err_ = false; this.deal(p, .2 + Math.random() * .5); }
    this.after(7.3, () => {
      if(this.step==='talk'){
        const bench=this.us.all.filter(p=>!p.on);
        if(bench.length)snd.speak('rest',bench[Math.floor(Math.random()*bench.length)],{v:.78});
      }
    });
    // ---- the page ----
    $('hHead').textContent = this.ours ? '暫停' : '對手喊暫停'; $('hSay').classList.add('hide'); const E = $('hEye'); E.replaceChildren(); E.classList.toggle('none', !seen); const t = this.el('b', '', seen ? '對手在等' : '對手還沒看出你愛托給誰'); E.append(t); if (seen) { const most = ['L', 'Q', 'R', 'P'].reduce((a, b) => was[b] > was[a] ? b : a), bars = []; for (const k of ['L', 'Q', 'R', 'P']) { const s = this.el('span', k === most ? 'most' : '', OPTION_NAME[k]), i = this.el('i'), u = this.el('u'); u.style.width = Math.round(was[k] * 100) + '%'; i.append(u); s.append(i); E.append(s); bars.push([u, k]); } if (this.ours) this.after(3.4, () => { for (const [u, k] of bars) u.style.width = Math.round(now[k] * 100) + '%'; t.textContent = '忘掉一半'; }); }
    const bd = this.board = new Board({ six: this.first, slots: this.us.rot.map(p => p.slot), off: io.squad.off(this.first), form: m.opt.form, sta: k => (this.us.all.find(p => p.key === k) || this.us.off?.get(k))?.sta ?? m.opt.sta?.[k] ?? 1, left: m.subs, free: false, at: io.at, tick: () => snd.tap(), snd: () => snd.card(.8), pick: k => this.info(k), undo: (a, b) => this.first.some((k, i) => k === a && bd.six[i] === b || k === b && bd.six[i] === a), swap: (out, inn) => { bd.left = m.subs - this.diff().length; this.ready(inn); snd.speak('ok', { key: inn, team: 0 }, { must: 1 }); } }); $('hBoard').replaceChildren(bd.el); this.info(null);
    if(g.callDue&&coachOrder(g.o)&&!this.first.includes('me')){
      const preferred=coachOrder(g.o).standin;
      const out=bd.may(preferred,'me')&&this.first.includes(preferred)?preferred:this.first.find(k=>bd.may(k,'me'));
      if(out){
        bd.trade(out,'me');
        g.called=true;g.callDue=false;
        $('hHead').textContent='教練換人　'+PLAYERS.me.name+'上場';
      }
    }
    g.dir.hold = 0; g.dir.queue = []; g.dir.shot('free', { force: true, fn: (P, L, d, t) => this.view(P, L, d, t) }); $('hGo').onclick = () => { snd.start(); snd.go(); this.leave(); };
  }
  diff() { return this.board.six.map((k, i) => [this.first[i], k]).filter(([a, b]) => a !== b); }
  info(k) { const e = this.io.$('hInfo'), n = this.board.left; e.replaceChildren(); if (!k) { if (n > 0) e.append(this.el('b', '', `還能換 ${n} 人`), this.el('br'), '點場邊的人，再點要換下來的人'); else e.append('這場不能再換人了'); return; } const p = PLAYERS[k], s = this.el('em', '', p.sp); e.append(this.el('b', '', p.name), p.pos, this.el('br')); if (p.good) e.append(p.good); else e.append(s); }
  // her figure in the jersey is made while the coach is still talking
  ready(k) { return this.made[k] = this.made[k] || this.io.figure(k, 'gale').then(c => { c.group.visible = false; return c; }); }
  speak(words, line) { const { snd } = this.io; const L = snd.word(line, .95); if (L && this.coach) this.coach.mi.talk(L); }
  deal(p, delay = 0, L = EAR) { const an = this.g.an.get(p); if (!an) return; let i = (Math.random() * L.length) | 0; if (L === EAR) { const side = this.g.m.players.filter(q => q.team === p.team && q !== p && Math.abs(q.arc - p.arc) === 1).map(q => this.g.an.get(q)?.ear_); for (let n = 0; n < 8 && (i === an.ear_ || side.includes(i) || !i && side.some(j => j > 3)); n++) i = (i + 1) % L.length; an.ear_ = i; } /* no two with their elbows out next to each other */ const x = this.g.staff.of('coach', p.team)[0]; an.card = { nm: 'ear' + i + Math.random(), J: L[i], t0: this.g.m.t + delay, T: 99, at: x ? x.c : null }; an.earT = this.g.m.t + delay + 5 + Math.random() * 4; }
  yes() { if (this.step !== 'talk') return; const { snd } = this.io; for (const p of this.us.all) this.deal(p, Math.random() * .22, YES); snd.speak('ok', this.us.rot[1 + (Math.random() * 5 | 0)], { must: 1, at: .1, any: 1 }); this.g.m.at(this.g.m.t + 1.9, () => { if (this.step === 'talk') for (const p of this.us.all) this.deal(p, Math.random() * .5); }, 'ear'); }
  // one slow, unbroken move: with them to the bench, round behind their backs, then along their faces as he sees them
  view(P, L, d, t) {
    const C = this.us.coachAt, tall = d.cam.aspect < 1 ? 1 : 0, A = { x: C.x - .75, z: C.z }, T = this.t; d.wy = tall ? .44 : .02; d.wx = tall ? 0 : -.40; if (T < 2.5) { P.set(lerp(-1.3, -2.0, T / 2.5), 2.0 + tall * .5, A.z + 2.9 - T * .35); L.set(A.x + .2, 1.15, A.z); d.wf = 42; d.k = 2.3; return; }
    const u = (T - 2.5) % 21, face = u > 7.5; if (!face) { const a = lerp(.50, -.42, ss(0, 7.5, u)), R = 4.3 + tall * .9; P.set(A.x + Math.cos(a) * R, 1.95 + tall * .12, A.z + Math.sin(a) * R); L.set(A.x - .1, 1.16, A.z); d.wf = 40; d.k = 1.7; } else { const v = ss(7.5, 20.5, u), a = lerp(-1.06, 1.06, v), R = 1.42; P.set(C.x + .62, 1.62, C.z - Math.sin(a) * .45); L.set(C.x - Math.cos(a) * R, 1.52, C.z + Math.sin(a) * R); d.wf = tall ? 30 : 34; d.k = 1.9; d.wy = tall ? .40 : .02; }
  }
  tick(dt) {
    if (!this.on) return; this.t += dt; for (let i = this.w.length - 1; i >= 0; i--) if ((this.w[i].t -= dt) <= 0) this.w.splice(i, 1)[0].f(); const g = this.g, m = g.m; if (this.step === 'in' || this.step === 'talk') for (const p of m.players) { const an = g.an.get(p); if (an?.earT && m.t > an.earT) this.deal(p); }
  }
  tap() { if (this.step === 'swap' || this.step === 'ring') { this.w = []; this.skip = true; this.done(); } }
  async leave() {
    if (this.step !== 'in' && this.step !== 'talk') return; const { g, io } = this, m = g.m, D = this.diff(); this.step = D.length ? 'swap' : 'ring'; io.$('huddle').className = 'scr go_'; this.w = []; m.cancel('ear'); if (!D.length) return this.ours ? this.ring() : this.done();
    const F = await Promise.all(D.map(([, k]) => this.ready(k))); if (g.gone) return; this.out = []; D.forEach(([a, b], i) => { const out = this.us.rot.find(p => p.key === a), p = m.change(0, out, b), z = 7.1 - i * 1.7, x = -4.75; g.join(p, F[i]); delete this.made[b]; m.subs--; m.players.push(out); g.staff.hide(b, true); this.out.push([out, p]); p.x = x - 1.10; p.z = z - .1; p.y = p.vx = p.vz = 0; p.yaw = Math.PI / 2; p.air = null; p.down = -9; p.tight = out.tight = .6; for (const q of [out, p]) { m.act(q, 'joy', { v: .5, star: false }); g.an.get(q).card = null; } m.go(p, x - .30, z, 2.2, { face: Math.PI / 2 }); out.x = x + 1.10; out.z = z + .1; out.vx = out.vz = 0; out.yaw = -Math.PI / 2; m.go(out, x + .30, z, 2.2, { face: -Math.PI / 2 }); g.an.get(out).placeFeet(); g.an.get(p).placeFeet(); for (const c of [g.ch.get(out), g.ch.get(p)]) for (const h of c.chains) h.init = false; m.five(out, p, .12); }); this.after(1.0, () => g.shoot('swap', `${this.out[0][1].d.name}上場`));
    for (const p of m.players) if (p.team === 0 && !this.out.some(q => q.includes(p))) { p.tight = .6; } const [o, p] = this.out[0], N = io.$('hSwap'); N.replaceChildren(...this.out.map(([a, b]) => { const e = this.el('p'); e.append(this.el('i', '', a.d.no), a.d.name, this.el('em'), this.el('i', 'in', b.d.no), this.el('b', '', b.d.name)); return e; })); g.dir.cutNow = g.dir.fade = true; g.dir.shot('free', { force: true, fn: (P, L, d, t) => { const tall = d.cam.aspect < 1, a = lerp(.26, -.10, ss(0, 2.6, t)), R = tall ? 3.7 : 3.1, x = -4.75, z = 7.1; P.set(x + Math.sin(a) * R, 1.42 + t * .03, z + Math.cos(a) * R); d.fit = tall ? 3.05 - t * .10 : 1.75; L.set(x, tall ? 1.38 : 1.52, z); d.k = 2.6; d.wr = -.03; } }, true); io.snd.whistle(); io.snd.pa('sub', .1); /* the one who comes off goes to the bench, everybody else makes room for the pile of hands */ this.after(1.95, () => { for (const [q] of this.out || []) { m.cancel('react'); g.an.get(q).card = null; m.act(q, 'talk'); q.tight = 0; m.go(q, -7.9, 6.6 + this.out.findIndex(w => w[0] === q) * .8, 2.6, { face: Math.PI / 2 }); this.deal(q, 1.2, YES); } }); io.snd.speak('sub', p, { must: 1, at: .95 }); this.after(2.7, () => this.ours ? this.ring() : this.done());
  }
  // hands on one pile, and a shout that the whole hall can hear
  ring() {
    this.step = 'ring'; this.t2 = this.t; const { g, io } = this, m = g.m, six = m.court(0), C = { x: -4.35, z: 5.9 }, Z = SCENES.stackLow, W = Z.pos.map(q => ({ x: C.x + q[0] * 1.09, z: C.z + q[1] * 1.09 })), L = []; io.$('huddle').className = 'scr go_ ring_'; // two streams round the coach, three on each side of him: whoever is nearest to the court goes to the far side of the ring
    const by = six.slice().sort((a, b) => b.z - a.z), far = (a, b) => b.x - a.x; [by.slice(0, 3), by.slice(3)].forEach((H, k) => { const S = W.map((w, i) => i).filter(i => (W[i].z > C.z) === !k).sort((a, b) => W[b].x - W[a].x); H.sort(far).forEach((p, i) => { L[S[i]] = p; }); });
    const at = 1.40, ch = L.map(q => g.ch.get(q)), id = L.map((_, i) => i), X = { L, c: ch, C: new THREE.Vector3(C.x, 0, C.z), m: 1, sg: 1, s: ch.reduce((a, q) => a + q.scale, 0) / 6, at: Z.pos, slot: id, who: id, ord: id, n0: 0 }; L.forEach((q, i) => { const d = Math.hypot(q.x - W[i].x, q.z - W[i].z); q.tight = Z.tight; m.act(q, 'joy', { v: .5, star: false }); m.go(q, W[i].x, W[i].z, Math.min(6.4, Math.max(2.4, d / at * 1.3)), { face: Math.atan2(C.x - W[i].x, C.z - W[i].z) }); const J = Z.J(i, X); g.an.get(q).card = { nm: 'pile' + i, J: { ...J, T: Z.T }, t0: m.t + at, T: Z.T + 2, at: null, x: X }; });
    for (const q of this.us.all) if (!six.includes(q)) { m.act(q, 'talk'); m.go(q, -7.2, 5.2, 2.4, { face: Math.PI / 2 }); this.deal(q, .3, YES); } this.after(at + .04, () => { io.snd.whoosh(.42); g.dir.shot('grp', { p: L[0], c: X.C, K: Z.K, T: Z.T, m: 1, face: 0, keep: 1, force: true }); }); this.after(at + .60, () => { io.snd.boom(.25); }); this.after(at + 1.16, () => { io.snd.boom(.5); g.fx.shake = Math.max(g.fx.shake, .4); L.forEach((q, i) => io.snd.speak('ok', q, { must: 1, at: i * .03, v: .75 })); io.snd.roar(.8, { v: .7, at: .25 }); }); this.after(at + .80, () => g.shoot('hands', '大家的手疊在一起')); this.after(at + 2.5, () => this.done());
  }
  // back to work
  done() {
    if (!this.on) return; const { g, io } = this, m = g.m; if (this.step === 'swap') { for (const [out, p] of this.out || []) { for (const q of [out, p]) m.cancel('react'); } } this.on = false; for (const [out, p] of this.out || []) { m.players = m.players.filter(q => q !== out); const c = g.ch.get(out); g.ch.delete(out); g.an.delete(out); g.all_ = null; if (c) { g.scene.remove(c.group); c.free(); } g.staff.seat(p.key, out.key); p.tight = 0; } this.out = null; for (const a of g.an.values()) { a.card = null; a.earT = 0; } if (this.ours) m.feed(.25); g.dir.hold = 0; io.show(''); m.resume(); if (this.skip) { this.skip = false; m.skip = false; }
  }
}
