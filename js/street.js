// Three against three, out in the open. The rules of the match stay the same; what changes is who is there: one who sets, two who hit, and everybody digs.
// The other four of each team exist only on paper. They stand far away, are never seen and never asked.
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// what has to be done to win. T: the other side has won when it has this many points; n: how often we have to do it; ok: does this point count
export const GOALS = {
  trial: { n: '隊內選拔　先得 7 分', how: '贏的一方取得先發優先權。', short: '得分', T: 7, need: 7, ok: () => true },
  first: { n: '先得 3 分', how: '怎麼得分都可以。', short: '得分', T: 3, need: 3, ok: () => true },
  one:   { n: '一球定勝負', how: '只有一球，誰先掉球誰就輸。', short: '得分', T: 1, need: 1, ok: () => true },
  dig:   { n: '接起 3 顆扣球', how: '她們扣過來的，接起來就算一顆。發球不算。', short: '接起', T: 3, need: 3, dig: 1 },
  tip:   { n: '用輕吊得 1 分', how: '扣球的時候，點下面的「輕吊」。', no: '要用「輕吊」得分才算', way: 'd', short: '輕吊', T: 3, need: 1, ok: (why, I) => I?.kind === 'tip' },
  block: { n: '攔到 2 球', how: '她們扣的時候跳起來，手碰到球就算一球。', short: '攔到', T: 3, need: 2, blk: 1 },
  tool:  { n: '打手出界得 1 分', how: '扣球的時候，點上面的「打手出界」。', no: '要「打手出界」才算', way: 'u', short: '打手', T: 3, need: 1, ok: why => why === 'tool' },
  kill:  { n: '扣球得 2 分', how: '要用扣的，輕吊和發球得分不算。', no: '要用扣球得分才算', short: '扣球', T: 3, need: 2, ok: (why, I) => why === 'kill' && I?.kind !== 'tip' && !I?.serve },
};
const FAR = 70;

export class Street {
  constructor(m, goal = 'first') {
    this.m = m; this.k = goal; this.G = GOALS[goal]; this.got = 0; this.srv = [0, 0]; this.first = true; m.street = this; m.tmo = [0, 0];
    this.real = m.teams.map(t => [t.rot[0], t.rot[1], t.rot[3]]); this.ghost = m.teams.map(t => [t.rot[2], t.rot[4], t.rot[5], t.lib]);
    m.teams.forEach((t, i) => { t.rot.forEach((p, n) => { p.slot = [1, 4, 3, 2, 6, 5][n]; }); for (const p of this.real[i]) { p.isFront = true; p.street = true; p.body(); } for (const p of this.ghost[i]) { p.ghost = true; p.on = false; p.x = p.goal.x = FAR; p.z = p.goal.z = p.s * FAR; } t.all = [...this.real[i]]; }); m.players = m.teams.flatMap(t => t.all);
    const own = k => { const f = m[k].bind(m); return f; }, go = own('go'), PA = own('planApproach'), PB = own('planBlock'), RB = own('readyBlock'), RD = own('readyDefense'), EM = own('emit'), SR = own('setRoute'), PS = own('planSet');
    m.court = i => this.real[i]; m.func = i => { const [S, L, R] = this.real[i], g = this.ghost[i]; return { S, OPP: R, LF: L, RF: R, MF: g[0], BM: g[1], BL: g[2], BR: S }; };
    m.go = (p, ...a) => { if (!p.ghost) go(p, ...a); }; const LP = own('leap'); m.leap = (p, g) => { if (!p.ghost) LP(p, g); }; m.placeForServe = snap => this.place(snap); m.change = () => null; m.askTimeout = () => false;
    // whoever does not set, hits: if the setter had to pass, she takes the free side
    m.planApproach = pl => { const [S] = this.real[pl.i]; if (pl.S !== S) { if (pl.f.RF === pl.S) pl.f.RF = S; else if (pl.f.LF === pl.S) pl.f.LF = S; } PA(pl); };
    m.beatDump = pl => !m.isHuman(pl.i) && pl.q > .62 && m.rng.chance(.35);
    m.readyBlock = (def, pl) => { RB(def, pl); const f = m.func(def), s = m.teams[def].s, wing = m.isHuman(def) ? 0 : (m.guess?.x || 0) * s; if (!f.S.air) { m.goL(f.S, 0, 6.2, f.S.spd * .85, { face: 'ball' }); m.act(f.S, 'ready'); } void wing; };
    m.planBlock = (def, pl, o) => { PB(def, pl, o); this.cover(def, o); };
    m.readyDefense = (i, _) => { RD(i, _); const f = m.func(i); for (const [p, x, d] of [[f.LF, -2.3, 4.6], [f.RF, 2.3, 4.6], [f.S, 0, 6.9]]) if (!p.air && p.act.k !== 'recv') { m.goL(p, x, d, p.spd * .85, { face: 'ball' }); m.act(p, 'ready'); } };
    m.finish = (win, why, I) => this.over(win, why, I); m.emit = (k, o) => { if (o?.p?.ghost) return; if (k === 'block' && this.G.blk && o.p?.team === 0 && !this.done) this.count(); if (k === 'recv' && this.G.dig && o.human && !this.done) { const I = m.dig?.info || m.attackInfo; if (!o.serve && I?.kind !== 'over') this.count(); } EM(k, o); };
    { const OF = own('offers'); m.offers = (pl = m.setPlan) => { const F = OF(pl), O = pl?.opt || {}; if (F.x && O.Q?.p.ghost) F.x = null; if (F.z && (F.z.a.ghost || F.z.b.ghost)) F.z = null; return F; }; } m.matchPoint = () => this.done ? 0 : m.score[1] >= this.G.T - 1 ? 1 : this.G.need - this.got <= 1 && ['first', 'one', 'kill'].includes(this.k) ? 0 : -1;
    m.placeForServe(true);
  }
  get left() { return Math.max(0, this.G.need - this.got); }
  count() { this.got++; if (this.got >= this.G.need) this.done = true; this.m.ev.push({ type: 'goal', t: this.m.t, got: this.got, done: !!this.done }); }
  over(win, why, I) { if (win === 0 && this.G.ok && !this.done) { if (this.G.ok(why, I)) this.count(); else if (this.G.no) this.m.ev.push({ type: 'nogoal', t: this.m.t, say: this.G.no }); } this.won = !!this.done; return this.won || this.m.score[1] >= this.G.T; }
  // one up, two behind her: the far one takes the short balls and the long line across, the setter what goes deep
  cover(def, o) {
    const m = this.m, f = m.func(def), s = m.teams[def].s, ax = o.pc.x * s, sg = ax > 0 ? 1 : -1, near = sg > 0 ? f.RF : f.LF, far = sg > 0 ? f.LF : f.RF, hum = m.isHuman(def), up = o.k !== 'D' && !near.air ? near : null;
    if (m.blk) { const out = m.blk.list.filter(p => p.ghost || p !== up); m.blk.list = m.blk.list.filter(p => p === up); if (up && !m.blk.list.length) { const X = m.W(def, ax - sg * .04, .36).x; m.act(up, 'blk', { x: X, tgt: X, wait: false }); m.blk.list.push(up); m.go(up, X, s * .36, 6.4, { face: 'net' }); } for (const p of out) if (!p.ghost && !p.air) m.act(p, 'ready', { low: 1 }); if (!hum && m.blk.wall !== 'late') m.blk.wall = 'one'; }
    const D = [[far, -sg * 1.9, 4.5], [f.S, sg * .9, 6.7]]; if (hum && m.cv) m.cv.list = []; const send = first => { for (const [p, x, d] of D) { if (p.air || p.act.k === 'recv' || m.hit && m.hit.o_ && m.hit.o_ !== o) continue; const X = x + (hum ? 0 : 0); m.goL(p, X, d, p.spd * .95, { face: 'ball' }); m.act(p, 'ready', { low: 1 }); if (first && hum && m.cv) m.cv.list.push([p, p.goal.x]); } }; send(true); m.at(m.t + .34, () => { if (m.state === 'set' && m.setPlan && m.blk?.o === o) for (const [p, x, d] of D) if (!p.air && p.act.k !== 'recv') { const w = m.W(def, x, d); p.goal.z = w.z; if (!hum) p.goal.x = w.x; } }, 'blk');
  }
  place(snap) {
    const m = this.m; m.hint = null; m.ball.free = false; m.ball.path = null; m.ball.tier = 0; m.touches = 0; m.cross = 0; m.beat = null; m.sy = null; m.sched = []; m.chain = { r: 0, s: 0, j: 0 }; m.tsWant = 1; m.lastTouch = null;
    if (!snap && this.was !== m.serving) this.srv[m.serving]++; this.was = m.serving;
    for (let i = 0; i < 2; i++) { const [S, L, R] = this.real[i], rec = i !== m.serving, set = (p, x, d) => { p.on = true; p.air = null; p.y = 0; p.down = -9; m.goL(p, x, d, m.hasty ? 5.0 : 3.8); m.act(p, rec ? 'ready' : 'idle'); };
      if (rec) { set(L, -2.0, 5.7); set(R, 2.0, 5.7); set(S, 1.2, 2.4); } else { set(L, -2.2, 4.8); set(R, 2.2, 4.8); set(S, 0, 6.6); m.server = this.real[i][this.srv[i] % 3]; m.goL(m.server, 1.0, 12.0, m.hasty ? 5.8 : 4.4); m.act(m.server, 'serveIdle'); }
      if (snap) for (const p of this.real[i]) { p.x = p.goal.x; p.z = p.goal.z; p.vx = p.vz = 0; } }
    m.nearby(m.teams[0]);
    m.ball.held = m.server; m.state = 'preServe'; m.stT = m.t;
  }
}
