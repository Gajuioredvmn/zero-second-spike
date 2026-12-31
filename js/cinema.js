// The scenes between the matches, filmed in the hall like an episode: two people who walk, stop, talk and answer, one play that the talk was about, and what they say afterwards.
// Everything moves with the same bodies as in a match. The lens never stands still and never shows a conversation from the front row of a theatre: it walks ahead of them, looks over a shoulder, lies on the floor.
import * as THREE from './vendor/three.module.min.js';
import { TEAMS, PLAYERS, SP_COL, BALL_R, G } from './config.js';
import { Match } from './sim.js';
import { Animator } from './anim.js';
import { Arena, BallView } from './arena.js';
import { FX } from './fx.js';
import { Director } from './camera.js';
import { displayBall } from './contact.js';
import { clearScene } from './props.js';
import { sign } from './signs.js';
import { ACTIONS, WAITS } from './stories.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, D = Math.PI / 180;
const STEP = 1 / 60, SIX = ['setter', 'ace', 'quick', 'lefty', 'elegant', 'tower'], LEAD = { kill: 1.9, stuff: 1.75, dig: 1.35, serve: 1.9 };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

// where in a played-out rally is the moment the story is about? {seed, t0 (first contact), t1 (the contact), t2 (the ball is down)}
export function seek(A) {
  const L = [A.seed, ...Array.from({ length: 14 }, (_, i) => i + 1)]; for (const seed of L) { const m = new Match({ away: A.away || 'iron', human: null, level: 'normal', target: 99, seed, six: A.six || SIX }); m.pauseLen = 1.2; let g = 0, r = []; while (m.t < 62 && g++ < 4200) { m.update(STEP); for (const e of m.ev.splice(0)) { if (e.type === 'newRally') r = []; r.push({ ...e, t: m.t, key: e.p?.key }); if (e.type !== 'point') continue; const last = f => r.filter(f).pop(), hit = last(x => x.type === 'attack'), F = last(x => x.type === 'floor'), S = last(x => x.type === 'set' && x.p.team === 0); let o = null;
    if (A.w === 'kill' && e.win === 0 && e.why === 'kill' && hit?.key === A.by && !hit.tip && hit.kind !== 'roll' && F && S && (!A.opt || S.k === A.opt)) o = { t0: S.t, t1: hit.t, t2: F.t, x: hit.pos.x };
    if (A.w === 'stuff' && e.win === 0 && e.why === 'stuff') { const B = last(x => x.type === 'block' && x.result === 'stuff'); if (B && B.key === A.by && hit?.p.team === 1 && F && F.t - B.t < .62) o = { t0: hit.t - .62, t1: B.t, t2: F.t, foe: hit.key, x: B.pos.x }; }
    if (A.w === 'dig') { const Q = last(x => x.type === 'recv' && x.key === A.by && x.dive && x.pos.y < .42); if (Q && Q.t > 3) { const a = last(x => x.type === 'attack' && x.t < Q.t); if (a) o = { t0: a.t, t1: Q.t, t2: Q.t + .62, x: Q.pos.x }; } }
    if (A.w === 'serve') { const Q = last(x => x.type === 'serve' && x.key === A.by), T = last(x => x.type === 'toss'); if (Q && T) o = { t0: T.t, t1: Q.t, t2: Q.t + 1.05, x: Q.pos.x }; }
    if (o && o.t0 > 2.2) return { ...o, seed }; } } } return null;
}

export class Cinema {
  constructor(io) { this.io = io; }
  // plays one; answers with the choice that was made (0, 1) or -1
  async play(S, o = {}) {
    const { $, show, snd, figure, preload } = this.io, box = $('cPan'); this.S = S; this.quit = this.chosen = this.said = this.hitDone = false; this.pick = undefined; this.talk = this.m = this.now = this.sp = this.li = null; this.part = -1; this.five = this.lineT = this.lead = 0; this.talkT = ''; box.replaceChildren(); box.className = 'film'; const T = this.title = el('div', 'fT'), faces = S.pair.map(k => PLAYERS[k].name); T.append(el('small', '', faces.join('　')), el('h2', '', S.t)); const cap = this.cap = el('div', 'fC'); cap.append(el('b'), el('p')); const ask = this.ask = el('div', 'fA hide'), dots = this.dots = el('div', 'fD'); box.append(el('i', 'fB t'), el('i', 'fB b'), T, cap, ask, dots); $('cHead').textContent = ''; $('cGo').classList.add('hide'); $('comic').classList.add('film'); box.classList.add('dark'); show('comic');
    const done = new Promise(r => { this.finish = r; }); $('cSkip').onclick = () => { snd.tap(); if (S.ask && !this.chosen && !o.replay) this.toAsk(); else this.end(); }; box.onpointerdown = e => { if (e.target.closest('button')) return; snd.start(); this.tap(); };
    try { await preload(); await this.build(S, figure); if (!this.quit) { this.ready = true; this.go(0); box.classList.remove('dark'); } else this.end(); } catch (e) { console.error(e); this.end(); }
    const r = await done; this.ready = false; box.classList.add('dark'); await new Promise(r => setTimeout(r, 190)); $('cSkip').onclick = box.onpointerdown = null; this.dispose(); $('comic').classList.remove('film'); box.className = ''; box.replaceChildren(); return r;
  }
  end() { this.quit = true; this.finish?.(this.pick ?? -1); }

  async build(S, figure) {
    const { renderer: R, cam } = this.io, act = S.act, A = this.A = act ? seek(act) : null, six = act?.six || (() => { const L = [...SIX]; for (const k of S.pair) if (k !== 'libero' && !L.includes(k)) { let i = 5; while (S.pair.includes(L[i])) i--; L[i] = k; } return L; })(), sc = this.scene = new THREE.Scene(); sc.background = new THREE.Color(S.night ? '#6f7fb8' : '#dff1f8'); this.arena = new Arena(sc, TEAMS.gale, TEAMS[act?.away || 'iron'], S.host || 'gale'); this.ballV = new BallView(sc); this.fx = new FX(sc, R); const [W, H] = this.io.size(); this.fx.resize(W, H); this.fx.onCourt = true; this.body = new Map(); if (!S.crowd) this.arena.stands.ppl.visible = false;
    const need = new Set(S.pair); if (S.all || act) for (const k of [...six, 'libero']) need.add(k); const foes = act?.foe ? TEAMS[act.away || 'iron'].six.slice(0, 6) : []; for (const k of need) this.body.set(k, await figure(k, 'gale')); for (const k of foes) this.body.set(k, await figure(k, act.away || 'iron')); for (const c of this.body.values()) { sc.add(c.group); c.group.visible = false; }
    this.six = six; this.line = S.say; this.cam = cam; cam.clearViewOffset(); this.P = V(); this.L = V(); this.sm = {};
    // the running order: a list of shots
    const Q = this.shots = [], n0 = S.say.findIndex(q => q.act), before = n0 < 0 ? S.say : S.say.slice(0, n0), after = n0 < 0 ? [] : S.say.slice(n0).filter(q => !q.act); this.count = S.say.filter(q => !q.act).length + (S.ask ? 1 : 0);
    let i = 0; for (const q of before) Q.push({ k: 'talk', part: 0, q, i: i++ }); if (A) Q.push({ k: 'act', i: -1 }); for (const q of after) Q.push({ k: 'talk', part: 1, q, i: i++ }); if (S.ask) Q.push({ k: 'ask', part: Q.at(-1)?.part || 0, i: i++ });
    const g0 = this.dots; for (let j = 0; j < this.count; j++) g0.append(el('i'));
    // compile before the curtain goes up
    try { for (const c of this.body.values()) c.group.visible = true; await R.compileAsync(sc, cam); } catch (e) {} for (const c of this.body.values()) c.group.visible = false;
  }
  dispose() { if (!this.scene) return; clearScene(this.scene); this.fx.free(); for (const c of this.body.values()) c.free(); this.scene = this.m = null; }

  // ---------- the running order ----------
  go(n) {
    if (n >= this.shots.length) { this.end(); return; } this.n = n; const s = this.now = this.shots[n]; this.u = 0; this.cut = true; this.lens = ''; this.sm = {}; [...this.dots.children].forEach((e, i) => e.classList.toggle('on', s.i >= 0 && i <= s.i)); this.title.classList.toggle('out', n > 0);
    if (s.k === 'act') { this.playAct(); this.cap.classList.add('hide'); return; }
    if (this.part !== s.part || !this.talk) this.stageTalk(s.part); else if (s.q?.[5] !== 'lead') this.arrive(); this.part = s.part; if (s.k === 'ask') { this.toAsk(); return; }
    this.speak(s.q); this.T = Math.max(2.1, 1.05 + .125 * s.q[1].length) + this.lead;
  }
  tap() { if (!this.ready || this.now?.k === 'ask' && !this.chosen) return; if (this.now.k === 'act') { if (this.m.t > this.A.t2 + .1) this.go(this.n + 1); return; } if (this.u < .25) return; if (this.said) { this.end(); return; } this.go(this.n + 1); }
  speak([k, t, move, face, listen], pair = this.S.pair) {
    const { cap } = this, j = pair.indexOf(k), sp = this.pl[j], li = this.pl[1 - j]; this.sp = sp; this.li = li; cap.classList.remove('hide'); cap.firstChild.textContent = PLAYERS[k].name; cap.firstChild.style.setProperty('--c', SP_COL[k]); const p = cap.lastChild; p.textContent = t; p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); 
    const L = this.lead = this.chosen ? .06 : !this.n ? 1.0 : this.five ? 1.85 : .06, dur = Math.max(2.1, 1.05 + .125 * t.length); cap.classList.toggle('late', L > .1); const gest = (p, seq, d0, f) => { const an = this.an.get(p), [a, b, c] = seq, K = [`0 @${f}`], pose = (time, data, dt) => { const [arm, other, ...body] = data.split(' '), rest = ['n0', 't0', 'w0', 'p1'].filter(v => !body.some(q => q[0] === v[0])); K.push(`${time} - - ${[...rest, ...body].join(' ')} /${dt}`, `${time + .065} ${arm} - /${dt}`, `${time + .14} - ${other} /${dt}`); }; pose(0, a, .34); pose(d0, b, .42); pose(L + dur - .55, c, .5); an.card = { nm: 'film', J: sign(K.join(' | ') + ' =99'), t0: this.m.t, T: 99, at: this.an.get(p === sp ? li : sp).c }; };
    const A = ACTIONS[move] || ACTIONS.ask, w = WAITS; gest(sp, A, L + .22, face); const x = (this.n + j) % 4; gest(li, [w[x], w[(x + 1) % 4] + ' n5 p3', w[(x + 1) % 4] + ' n-1 p1'], L + .8, listen); this.an.get(li).mi.hush(); this.talkAt = L; this.talkT = t;
  }

  // ---------- two people in the hall ----------
  stageTalk(part) {
    const S = this.S, m = this.m = this.mT = new Match({ away: S.act?.away || 'iron', human: null, seed: 7 + part, six: this.six }); m.state = 'point'; m.hold = true; m.stR = 0; m.pauseLen = 1e9; m.sched.length = 0; m.lastWin = 0; this.an = new Map(); this.ch = new Map(); for (const c of this.body.values()) c.group.visible = false; for (const p of m.players) { p.x = 60; p.z = p.s * 9; p.on = false; }
    const place = PLACES[S.place?.[part] || (part ? 'after' : 'walk')], all = m.teams[0].all, P = this.pl = S.pair.map(k => all.find(p => p.key === k)); this.talk = place; const put = (p, q, i) => { p.on = true; [p.x, p.z] = q.from || q.to; p.goal.x = q.to[0]; p.goal.z = q.to[1]; p.goal.spd = q.spd || 1.32; p.goal.arr = 0; p.yaw = q.from ? Math.atan2(q.to[0] - q.from[0], q.to[1] - q.from[1]) : (q.yaw ?? 0) * D; p.goal.face = q.yaw !== undefined ? q.yaw * D : 0; p.act = { k: q.act || 'talk', t0: 0, v: .3 + .4 * i }; p.vx = p.vz = 0; p.tight = .6; p.snug = true; const c = this.body.get(p.key), a = new Animator(c, p); for (const h of c.chains) h.init = false; a.camP = this.cam.position; a.placeFeet(); this.an.set(p, a); this.ch.set(p, c); c.group.visible = true; };
    this.way = V(place.who[0].to[0] - (place.who[0].from || [0, 0])[0], 0, place.who[0].to[1] - (place.who[0].from || [0, 0])[1]).normalize(); place.who.forEach((q, i) => put(P[i], q, i)); if (S.all && place.crowd) all.filter(p => !P.includes(p)).slice(0, 5).forEach((p, i) => { const a = (i - 2) * 38 * D, r = 1.75; put(p, { to: [place.mid[0] + Math.sin(a) * r, place.mid[1] - Math.cos(a) * r * .9], yaw: 0, act: 'joy' }, i * .2); p.goal.face = Math.atan2(-Math.sin(a), Math.cos(a)); p.yaw = p.goal.face; });
    // facing each other once they have stopped
    { const [a, b] = P; this.open = null; if (place.who[0].yaw === undefined) { const y = Math.atan2(b.goal.x - a.goal.x, b.goal.z - a.goal.z); const mx = (a.goal.x + b.goal.x) / 2, mz = (a.goal.z + b.goal.z) / 2, bad = s => { const x = mx - Math.cos(y) * s * 1.6, z = mz + Math.sin(y) * s * 1.6; return (Math.abs(x) > 8 || Math.abs(z) > 12 ? 3 : 0) + (z < .3 ? 2 : 0) - (z - mz) * .1; }, s = bad(1) <= bad(-1) ? 1 : -1; this.open = V(-Math.cos(y) * s, 0, Math.sin(y) * s); /* both turn a little to the side the lens is on */ a.goal.face = y - .38 * s; b.goal.face = y + Math.PI + .38 * s; if (!place.who[0].from) { a.yaw = a.goal.face; b.yaw = b.goal.face; } } }
    const B = m.ball; B.held = null; B.path = null; B.free = true; const q = place.ball || [P[0].goal.x + 1.7, P[0].goal.z - 1.4]; B.x = q[0]; B.z = q[1]; B.y = BALL_R; B.vx = B.vy = B.vz = 0; for (const [, a] of this.an) a.m = m; this.warm(); this.five = part && !S.quiet && !place.crowd ? m.t + .22 : 0;
  }
  // between two lenses nobody sees how the last metres were walked
  arrive() { let far = 0; for (const p of this.pl) { if (Math.hypot(p.x - p.goal.x, p.z - p.goal.z) < .12) continue; far = 1; p.x = p.goal.x; p.z = p.goal.z; p.vx = p.vz = 0; p.yaw = p.goal.face; this.an.get(p).placeFeet(); for (const h of this.ch.get(p).chains) h.init = false; } if (far) this.warm(); }
  // let hair and hands settle before anybody looks
  warm() { for (let i = 0; i < 20; i++) this.sim(STEP, 1); this.m.ev.length = 0; }
  sim(dt, quiet) { const m = this.m; m.update(dt); for (const [p, a] of this.an) if (p.on !== false || !this.talk) a.update(m.t, dt, dt, m, m.ball); }

  // ---------- the play it was all about ----------
  playAct() {
    const S = this.S, A = this.A, m = this.m = new Match({ away: S.act.away || 'iron', human: null, level: 'normal', target: 99, seed: A.seed, six: this.six }); m.pauseLen = 1.2; this.talk = null; this.part = -1; let g = 0; const from = A.t0 - (LEAD[S.act.w] - 1.25 > 0 ? .95 : .7); while (m.t < from && g++ < 4600) { m.update(STEP); m.ev.length = 0; }
    this.an = new Map(); this.ch = new Map(); for (const c of this.body.values()) c.group.visible = false; for (const p of m.players) { const c = this.body.get(p.key); if (!c) continue; this.ch.set(p, c); for (const h of c.chains) h.init = false; const a = new Animator(c, p); a.placeFeet(); this.an.set(p, a); c.group.visible = p.on !== false; } if (S.act.solo) for (const [p, c] of this.ch) if (p.key !== S.act.by) { this.ch.delete(p); this.an.delete(p); c.group.visible = false; } this.star = m.teams[0].all.find(p => p.key === S.act.by); this.setter = m.teams[0].rot[0]; this.foe = m.teams[1].all.find(p => p.key === A.foe); this.stage = ''; this.fx.trail.pts.length = 0; this.dir = new Director(this.cam, m, this.fx, this.ch); this.dir.free = true;
    if (S.crowd) this.io.snd.more(); this.io.snd.whoosh(.8); this.hitDone = false; for (let i = 0; i < 8; i++) this.sim(STEP / 2); this.an.get(this.star).mi.set('grit', 4, 40);
  }
  // how fast time runs, and which lens is on, as the play goes on
  beat() {
    const A = this.A, w = this.S.act.w, t = this.m.t; if (t < A.t1 - (w === 'dig' ? .34 : .30)) return w === 'kill' && t < A.t0 + .16 ? ['give', t > A.t0 - .10 ? .30 : .85] : [w === 'stuff' ? 'rise' : w === 'dig' ? 'foe' : w === 'serve' ? 'toss' : 'run', w === 'kill' ? .92 : .8]; if (t < A.t1 + .05) return ['meet', t < A.t1 - .16 ? .34 : .11]; if (t < A.t2 + .10) return ['ball', w === 'dig' ? .42 : .55]; return ['land', .8];
  }
  on(e) {
    const { snd } = this.io, fx = this.fx, A = this.A; if (this.talk) { if (e.type === 'five') { const q = e.pos; snd.clap(0); fx.ring(q.x, q.y, q.z, .50, .24, '#ffffff', { n: V().copy(this.cam.position).sub(V(q.x, q.y, q.z)) }); fx.bits.sparks(q.x, q.y, q.z, 9, .55, '#ffd23e'); } return; }
    const main = !this.hitDone && Math.abs(this.m.t - A.t1) < .05 && ['attack', 'block', 'recv', 'serve'].includes(e.type) && e.p === this.star; if (e.type === 'jump') snd.jump(0); if (e.type === 'set') { snd.setT(0, 'p'); fx.bits.sparks(e.pos.x, e.pos.y, e.pos.z, 9, .5, '#fffaf0'); } if (e.type === 'recv') snd.bump(.8, 0); if (e.type === 'attack' && !main) snd.spike(.7, 0, 0);
    if (main) { this.hitDone = true; const q = e.pos, v = this.m.ball.path?.v0, n = V(v?.x || 0, v?.y || .1, v?.z || -1); if (e.type === 'recv') { snd.bump(1, 0, 'p'); snd.dive(0); fx.bits.dust(e.p.x, e.p.z, 14, 1.7); } else if (e.type === 'block') { snd.block(1, 0, 0); fx.wallBurst(q, true, 0); } else snd.spike(1, 2, 0); snd.boom(.9); fx.ring(q.x, q.y, q.z, .80, .24, '#ffffff', { n, jag: 1 }); fx.ring(q.x, q.y, q.z, .7, .22, '#ffd23e', { n }); fx.bits.sparks(q.x, q.y, q.z, 9, .45, '#ffd23e'); fx.flash = .55; fx.shake = .7; fx.trail.set(1, 3, .075, .09, SP_COL[this.star.key]); this.ballV.hit(n.x, n.y, n.z, .6); fx.lines.want = .34; this.lineT = .5; navigator.vibrate?.([30, 30, 60]); }
    if (e.type === 'floor') { snd.floor(1, 0); fx.shake = .5; fx.bits.dust(e.pos.x, e.pos.z, 12, 1.5); fx.ring(e.pos.x, .03, e.pos.z, 1.7, .36, '#fffaf0', { jag: 1 }); if (this.S.crowd) snd.roar(1, { v: .9 }); }
  }

  // ---------- lenses ----------
  // smooth: follows a value that jitters with every breath
  ease(k, v, r, dt) { const q = this.sm[k]; if (!q) return this.sm[k] = v.clone(); return q.lerp(v, 1 - Math.exp(-dt * r)); }
  shotTalk(dt) {
    const s = this.now, tall = this.W < this.H, u = this.u, [a, b] = this.pl, A = this.body.get(a.key), B = this.body.get(b.key), sp = this.sp || a, li = this.li || b, Cs = this.body.get(sp.key), Cl = this.body.get(li.key), P = this.P, L = this.L, moving = Math.hypot(a.vx, a.vz) + Math.hypot(b.vx, b.vz) > 1.0; let f = 34, roll = 0;
    const h = this.ease('h', Cs.wp[5].clone().add(V(0, .06, 0)), 7, dt), l = this.ease('l', Cl.wp[5].clone().add(V(0, .06, 0)), 1.6, dt), hips = this.ease('m', A.wp[0].clone().lerp(B.wp[0], .5), 6, dt), k = s.k === 'ask' || this.lead > 1.5 && u < 1.75 ? 'two' : s.q[5] || (moving && s.i === 0 ? 'lead' : ['close', 'over', 'low', 'close'][s.i % 4]), away = V().subVectors(h, l).setY(0).normalize(), side = V(-away.z, 0, away.x), t = Math.min(1, u / 4.2), e = 1 - (1 - t) ** 2; if (this.lens !== k) { if (this.lens && !this.cut) { this.cut = true; this.sm = { h: h, l: l, m: hips }; } this.lens = k; } const sd = this.sideOf(h, l, side); if (k !== 'lead' && k !== 'back') hips.set((a.goal.x + b.goal.x) / 2, 0, (a.goal.z + b.goal.z) / 2);
    if (k === 'lead') { const d = this.ease('d', V(a.vx + b.vx, 0, a.vz + b.vz).setLength(Math.max(.001, Math.hypot(a.vx + b.vx, a.vz + b.vz))), 2.2, dt), q = d.lengthSq() > .1 ? d.clone().normalize() : V(0, 0, 1), y = V(-q.z, 0, q.x), R = tall ? lerp(5.4, 4.3, e) : lerp(4.2, 3.1, e); P.copy(hips).addScaledVector(q, R).addScaledVector(y, lerp(.9, -.25, e)); P.y = lerp(.42, 1.05, e); L.copy(hips).addScaledVector(q, .2); L.y = tall ? 1.02 : 1.08; f = tall ? 47 : 36; roll = lerp(.045, -.01, e); }
    else if (k === 'back') { const q = this.way.clone(), R = lerp(2.2, 4.2, e); P.copy(hips).addScaledVector(q, -R); P.y = lerp(1.3, .75, e); L.copy(hips).addScaledVector(q, 3); L.y = 1.35; f = tall ? 52 : 38; }
    else if (k === 'over') { P.copy(l).addScaledVector(away, -lerp(.98, .86, e)).addScaledVector(side, sd * lerp(.64, .58, e)); P.y = l.y + .05; L.copy(h); L.addScaledVector(side, -sd * (tall ? .035 : .16)); L.y -= tall ? .05 : .03; f = tall ? 35 : 26; roll = sd * .02; }
    else if (k === 'low') { P.copy(h).addScaledVector(away, -lerp(1.02, .90, e)).addScaledVector(side, sd * lerp(.66, .40, e)); P.y = h.y - .34; L.copy(h); L.y += .015; f = tall ? 37 : 29; roll = -sd * .075; }
    else if (k === 'two') { const w = tall ? lerp(1.02, .78, e) : lerp(.10, .52, e), sep = Math.hypot(a.goal.x - b.goal.x, a.goal.z - b.goal.z), R = clamp((sep * .5 * Math.cos(w) + .34) / (Math.tan((tall ? 22 : 16) * D) * this.W / this.H) + sep * .34, 2.3, 4.8) + .25 * (1 - e); P.copy(hips).addScaledVector(side, sd * R * Math.cos(w)).addScaledVector(away, -R * Math.sin(w)); P.y = 1.46; L.copy(hips); L.y = tall ? 1.26 : 1.36; f = tall ? 44 : 32; }
    else if (k === 'ring') { const w = lerp(-1.0, .55, Math.min(1, u / 5.5)), R = tall ? 3.6 : 3.2; P.set(hips.x + Math.sin(w) * R, lerp(.45, 1.7, e), hips.z + Math.cos(w) * R); L.set(hips.x, 1.12, hips.z); f = tall ? 50 : 40; roll = .05 * (1 - e); }
    else { const w = lerp(.62, .40, e) * sd, R = lerp(1.16, .98, e); P.copy(h).addScaledVector(away, -R * Math.cos(w)).addScaledVector(side, R * Math.sin(w)); P.y = h.y - lerp(.05, .0, e); L.copy(h); L.y -= tall ? .035 : .03; L.addScaledVector(side, tall ? 0 : -sd * .09); f = tall ? 32 : 24; roll = sd * .012; }
    this.roll = roll; this.fov = f;
  }
  // the side to which both have opened up
  sideOf(h, l, side) { return this.open && side.dot(this.open) < 0 ? -1 : 1; }
  shotAct(dt) {
    const A = this.A, w = this.S.act.w, [k] = this.beat(), m = this.m, p = this.star, C = this.body.get(p.key), tall = this.W < this.H, P = this.P, L = this.L, b = m.ball, B = V(b.x, b.y, b.z), sx = A.x > 0 ? 1 : -1; if (k !== this.stage) { this.stage = k; this.su = 0; this.cut = true; this.sm = {}; } this.su += dt; const e = 1 - (1 - Math.min(1, this.su / (k === 'meet' ? 1.5 : 1.3))) ** 2, h = this.ease('h', C.wp[3].clone(), 11, dt); let f = 44, roll = 0;
    if (k === 'give') { const S = this.body.get(this.setter.key), q = this.ease('s', S.wp[3].clone(), 9, dt); P.set(q.x + sx * lerp(2.15, 1.60, e), lerp(1.15, 1.45, e), q.z + lerp(1.05, .70, e)); L.set(q.x, q.y + .40, q.z); f = tall ? 50 : 42; roll = sx * .05; }
    else if (k === 'run') { P.set(h.x + sx * lerp(1.55, 1.05, e), lerp(1.95, 1.72, e), h.z + lerp(2.5, 1.9, e)); L.set(h.x - sx * .30, h.y + .46, h.z - 1.5); f = tall ? 56 : 46; roll = -sx * .07; this.fx.lines.want = .16; }
    else if (k === 'toss') { P.set(h.x + lerp(1.9, 1.25, e), lerp(.35, .7, e), h.z - lerp(1.7, 2.1, e)); L.set(h.x, h.y + .45, h.z); f = tall ? 56 : 46; roll = .05; }
    else if (k === 'rise') { P.set(h.x + sx * 1.1, lerp(1.7, 2.0, e), h.z + lerp(2.9, 2.2, e)); L.set(h.x - sx * .1, h.y + .66, h.z - 1.0); f = tall ? 54 : 46; roll = sx * .05; }
    else if (k === 'foe') { P.set(h.x * .75 + sx * .5, 1.75, h.z + 2.6); L.set(lerp(B.x, h.x, .45), lerp(1.9, 1.0, e), lerp(b.z, h.z, .55)); f = tall ? 58 : 48; }
    else if (k === 'meet') {
      if (w === 'dig') { P.set(h.x - sx * lerp(1.5, 1.05, e), lerp(.30, .20, e), h.z - lerp(1.45, 1.15, e)); const q = B.clone().sub(h); q.setLength(Math.min(.42, q.length())); L.copy(h).add(q); L.y = Math.max(.36, L.y - .12); f = tall ? 52 : 40; roll = .09; }
      else if (w === 'stuff') { P.set(h.x - sx * lerp(1.35, .75, e), lerp(2.25, 2.45, e), h.z - lerp(2.3, 1.9, e)); L.set(h.x, h.y + .52, h.z); f = tall ? 50 : 40; roll = -.06; }
      else { const a = lerp(-.55, .30, e) * (p.d.lefty ? -1 : 1), R = lerp(2.55, 1.95, e) * (tall ? 1.05 : 1), s = w === 'serve' ? 1 : 1; P.set(h.x + Math.sin(a) * R * s, h.y + lerp(-.35, .12, e), h.z - Math.cos(a) * R); if (w === 'serve') P.y = Math.max(.5, P.y - .3); L.set(lerp(h.x, B.x, .22), h.y + .30, lerp(h.z, B.z, .22)); f = tall ? 50 : 41; roll = -.05 * (p.d.lefty ? -1 : 1); } }
    else if (k === 'ball') { const v = V(b.vx, b.vy, b.vz), l = v.length() || 1, d = v.multiplyScalar(1 / l), q = this.ease('b', B, 26, dt); if (w === 'dig') { P.set(h.x + sx * 1.5, .5, h.z + 2.1); L.set(q.x, Math.max(.6, q.y * .8), q.z); f = tall ? 58 : 48; } else { P.copy(q).addScaledVector(d, -1.7).add(V(sx * .25, .32, w === 'stuff' ? -.9 : .4)); P.y = Math.max(.35, P.y); L.copy(q).addScaledVector(d, 1.0); f = tall ? 60 : 50; roll = .05; this.fx.lines.want = .24; } }
    else { const c = C.wp[5], q = this.ease('f', c.clone(), 8, dt), R = lerp(1.75, 1.30, e), d = this.ease('d', V(0, 0, 1).applyQuaternion(C.wq[5]).setY(0).normalize(), 2.4, dt), a = Math.atan2(d.x, d.z) + sx * .75; P.set(q.x + Math.sin(a) * R, q.y - .06, Math.max(.42, q.z + Math.cos(a) * R)); L.copy(q); L.y -= .03; f = tall ? 40 : 32; roll = -.03; }
    this.roll = roll; this.fov = f;
  }

  // ---------- once per frame, called by the main loop ----------
  frame(dt, W, H) {
    if (!this.ready || !this.m) return; this.W = W; this.H = H; const { snd, renderer: r } = this.io, s = this.now, m = this.m; this.u += dt; let sdt = dt; if (s.k === 'act') { sdt = dt * this.beat()[1]; if (m.t > this.A.t2 + ({ dig: .10, serve: .22 }[this.S.act.w] ?? 1.15)) { this.go(this.n + 1); if (!this.ready) return; } } else if (s.k === 'talk' && !this.said && this.u > this.T) { this.go(this.n + 1); if (!this.ready) return; }
    const M = this.m; for (let n = Math.max(1, Math.ceil(sdt / .018)), i = 0; i < n; i++) this.sim(sdt / n); if (this.talk) for (const [p, a] of this.an) { a.wristCap?.(12, 12); this.ch.get(p).upload(); } for (const e of M.ev.splice(0)) this.on(e);
    if (this.now.k !== 'act') { if (this.five && M.t > this.five) { this.five = 0; const [a, b] = this.pl; if (Math.hypot(a.x - b.x, a.z - b.z) < 2.2) { const ka = this.an.get(a).card, kb = this.an.get(b).card; for (const p of [a, b]) p.act = { k: 'joy', t0: M.t, v: .3 }; const g0 = [a, b].map(p => ({ ...p.goal })); M.five(a, b, .20); M.at(M.t + 1.42, () => { [a, b].forEach((p, i) => { p.goal.face = g0[i].face; }); for (const [p, k] of [[a, ka], [b, kb]]) { p.act = { k: 'talk', t0: M.t }; this.an.get(p).card = k; } }); } } if (this.talkT && this.u > this.talkAt) { const an = this.an.get(this.sp); an.mi.talk(Array.from(this.talkT, (c, k) => /[，。！？、…「」\s]/.test(c) ? ['_', 0] : ['aienou'[(k * 5 + c.charCodeAt(0)) % 6], .40 + .16 * (k % 3)]), .118); this.talkT = ''; this.cap.classList.remove('late'); } this.shotTalk(dt); } else this.shotAct(dt);
    if (this.lineT > 0 && (this.lineT -= dt) <= 0) this.fx.lines.want = 0; if (this.now.k !== 'act') this.fx.lines.want = 0;
    const cam = this.cam, P = this.P, k = this.cut ? 1 : 1 - Math.exp(-dt * (this.now.k === 'act' ? 16 : 9)); if (this.cut) { cam.position.copy(P); this.l_ = this.L.clone(); this.r_ = this.roll; this.f_ = this.fov; } else { cam.position.lerp(P, k); this.l_.lerp(this.L, k); this.r_ += (this.roll - this.r_) * k; this.f_ += (this.fov - this.f_) * k; } cam.position.y = Math.max(.14, cam.position.y); const hand = this.u * 1.7; cam.position.x += Math.sin(hand) * .006; cam.position.y += Math.sin(hand * 1.31 + 1) * .005; cam.up.set(Math.sin(this.r_), Math.cos(this.r_), 0); cam.fov = this.f_; cam.lookAt(this.l_); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (this.now.k === 'act') this.dir.unblock(dt, cam, this.star, this.arena.posts, this.cut); else { for (const c of this.ch.values()) if (c.group.visible) { const w = c.wp[5]; c.fade?.(cam.position.distanceTo(w) < .26 ? 0 : 1, 9); } for (const q of this.arena.posts || []) if (q.m) q.m.visible = Math.hypot(q.m.position.x - cam.position.x, q.m.position.z - cam.position.z) > 1.7; } if (this.cut) { this.fx.cut = true; this.cut = false; }
    for (const [p, c] of this.ch) if (p.on === false) c.group.visible = false; const b = displayBall(M.ball, this.ch.values()); this.fx.nightWant = this.S.night ? .46 : 0; this.arena.stands.support.frame(sdt, M, null, cam); this.arena.update(sdt); this.ballV.update(b, sdt, cam.position.distanceTo(V(b.x, b.y, b.z))); this.fx.update(dt, sdt, cam, b, M.t); r.info.reset(); r.setRenderTarget(null); for (const c of this.ch.values()) if (c.group.visible) c.view?.(900, true); this.arena.render(r, this.scene, cam); this.fx.drawOverlay();
  }

  // ---------- a question ----------
  toAsk() {
    const { snd } = this.io, S = this.S; if (!this.ready) return this.end(); if (this.now.k !== 'ask') { const n = this.shots.findIndex(q => q.k === 'ask'); if (n < 0) return this.end(); this.n = n; this.now = this.shots[n]; this.u = 0; this.cut = true; this.sm = {}; this.title.classList.add('out'); if (!this.talk) { this.stageTalk(this.now.part); this.part = this.now.part; } } this.cap.classList.add('hide'); this.ask.classList.remove('hide'); this.ask.replaceChildren(el('p', '', S.ask.q), ...S.ask.a.map((q, i) => { const b = el('button', 'fQ'); b.append(el('b', '', q.t), el('small', '', q.w)); b.onclick = () => { if (this.chosen) return; this.chosen = true; this.pick = i; snd.go(); this.ask.classList.add('hide'); this.now = { k: 'talk', part: this.part, i: this.now.i, q: q.say }; this.u = 0; this.cut = true; this.sm = {}; this.speak(q.say); this.said = true; this.T = 99; this.io.gift?.(S, i, this.cap); this.io.$('cGo').classList.remove('hide'); this.io.$('cGo').onclick = () => { snd.go(); this.end(); }; }; return b; })); snd.card(.6);
  }
}

// where they stand: from, to (metres on our half), yaw (degrees) if they do not face each other
export const PLACES = {
  walk:  { who: [{ from: [6.7, 10.6], to: [3.3, 5.3] }, { from: [7.32, 10.2], to: [4.0, 4.85] }] },
  walk2: { who: [{ from: [-6.8, 9.5], to: [-3.4, 5.6] }, { from: [-6.25, 10.0], to: [-2.75, 6.15] }] },
  come:  { who: [{ to: [2.5, 3.4] }, { from: [6.6, 6.2], to: [3.35, 3.9], spd: 2.4 }] },
  net:   { who: [{ to: [-1.1, 1.35] }, { from: [-4.4, 4.2], to: [-1.95, 1.75], spd: 1.5 }] },
  side:  { who: [{ to: [6.2, 4.6] }, { to: [6.75, 5.45] }] },
  mid:   { who: [{ to: [-.45, 5.0] }, { to: [.48, 5.25] }] },
  after: { who: [{ from: [-1.15, 4.0], to: [-.44, 4.3], spd: 1.9 }, { from: [1.1, 4.75], to: [.44, 4.45], spd: 1.9 }] },
  ring:  { mid: [0, 4.4], crowd: 1, who: [{ to: [-.42, 4.5], act: 'joy' }, { to: [.42, 4.5], act: 'joy' }] },
  leave: { who: [{ from: [-4.6, 2.0], to: [.6, 8.0] }, { from: [-4.05, 1.5], to: [1.2, 7.5] }] },
};
