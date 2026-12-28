// How strong and how clever are the rivals? A made-up player with a human's timing plays whole matches.
// node dev/ai.mjs games away level sigma(ms) style   style: mixed | L | Q | R | P | smart   env: V=1 details, REC=.. SIM=path
const { Match } = await import(process.env.SIM || '../js/sim.js');
const C_ = await import(process.env.SIM ? process.env.SIM.replace('sim.js', 'config.js') : '../js/config.js');
const WR = +(process.env.WRONG ?? .06);
const [N = 30, away = 'iron', level = 'normal', sg = 60, style = 'mixed'] = process.argv.slice(2), S = +sg / 1000; let sd = +(process.env.SEED || 99);
if (process.env.LV) Object.assign(C_.LEVELS[level], JSON.parse(process.env.LV)); if (process.env.AI) Object.assign(C_.TEAMS[away].ai, JSON.parse(process.env.AI));
const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }, gs = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2832 * rnd()), hyp = Math.hypot;
const A = {}, add = (k, r) => { (A[k] = A[k] || { n: 0 }).n++; A[k][r] = (A[k][r] || 0) + 1; }; let wins = 0, pts = [0, 0], rally = 0, rl = 0, T = 0, serv = [[0, 0], [0, 0]], calls = {}, long = 0;
for (let g = 0; g < +N; g++) {
  const m = new Match({ human: 0, away, level, seed: 900 + g * 7 + (+process.env.G0 || 0), target: 11 }); m.pauseLen = .05; let last = null, when = 0, but = 'hit', cur = null, guard = 0, G = null, lastSet = null, sx = 0, sy = 0, defend = null, sw = false;
  while (!m.over && guard++ < 400000) {
    // The browser's huddle normally resumes play after an AI timeout.
    if (m.state === 'timeout') {
      m.brain[1].focus = 4;
      m.resume();
    }
    if (m.state === 'serveWait' && m.serving === 0) { m.stick.x = rnd() * 1.6 - .8; m.stick.y = rnd() * .8; m.press(rnd() < .7 ? 'hit' : 'tip'); }
    const b = m.beat; if (b && b !== last) {
      last = b; const c = b.col || 'r'; when = b.ideal + gs() * S; but = (c === 'b') !== (rnd() < WR) ? 'tip' : 'hit'; sw = b.sw && rnd() > .35 + Math.min(.55, Math.max(0, (b.ideal - b.sw.t) - .15) * 1.6); sx = sy = 0; // whoever knows the game presses the right colour
      if (b.kind === 'set') { const D = { L: [-1, 0], R: [1, 0], Q: [0, 0], P: [0, -1] }; let k = style; if (style === 'mixed') k = 'LQRP'[Math.floor(rnd() * 4)]; if (style === 'smart') { const o = m.setPlan.opt, W = {}; for (const q in o) if (o[q].ok) { const near = m.court(1).filter(p => p.act.k === 'blkReady').map(p => Math.abs(p.x - o[q].pc.x)).sort((a, b) => a - b); W[q] = .15 + Math.max(0, (near[0] ?? 2)) * .5 + Math.max(0, (near[1] ?? 3) - 1) * .5 + o[q].p.d.pow * .4 + rnd() * .8; if (q === lastSet) W[q] -= .4; } k = Object.keys(W).reduce((a, b) => W[b] > W[a] ? b : a); } [sx, sy] = D[k]; }
      else if (b.kind === 'hit' && style === 'smart' && m.hit) { let bs = -1e9; for (const x of [-1, -.6, 0, .6, 1]) for (const y of [-1, -.3, .4, .9]) { if (hyp(x, y) < .3) continue; const w = m.aimTarget(0, { ...m.hit, tip: but === 'tip' }, { x, y }); let d = 9; for (const p of m.court(1)) if (p.act.k !== 'blk') d = Math.min(d, hyp(p.x - w.x, p.z - w.z)); const v = Math.min(d, 3.2) - m.blockedAt(1, m.hit, w) * 2.2 + rnd() * .8; if (v > bs) { bs = v; sx = x; sy = y; } } }
      else if (b.kind === 'recv' && style === 'smart' && b.who.act.p) { const P = b.who.act.p, dx = P.x - b.who.x, dz = P.z - b.who.z, l = hyp(dx, dz); if (l > .5) { sx = dx / l; sy = -dz / l; } }
      else if (b.kind === 'hit' && rnd() < .5) { sx = rnd() * 2 - 1; sy = rnd() * 1.6 - .8; }
    }
    if (style === 'smart' && !b && m.state === 'pass' && m.setPlan?.i === 1) sx = m.setPlan.ts - m.t < .22 ? (rnd() < .5 ? sx || (rnd() < .5 ? 1 : -1) : sx) : 0; m.stick.x = sx; m.stick.y = sy;
    if (b && !b.done && b.sw && m.t >= b.sw.t && !sw) { but = b.sw.col === 'b' ? 'tip' : 'hit'; sw = true; } if (b && !b.done && -m.realLeft(b) >= when - b.ideal) m.press(but);
    m.update(1 / 60);
    for (const e of m.ev) {
      if (e.type === 'guess') G = e; if (e.type === 'call') calls[e.k] = (calls[e.k] || 0) + 1;
      if (e.type === 'set' && e.p.team === 0) { lastSet = e.k; cur = { us: 1, set: e.k, guess: !G ? 'none' : G.k === e.k ? 'right' : 'wrong' }; G = null; }
      if (e.type === 'attack') { const us = e.p.team === 0, nb = m.blk ? m.blk.list.filter(p => Math.abs(p.x - e.pos.x) < .8).length : 0; cur = { us, set: e.opt, guess: us ? cur?.guess : '', k: (us ? 'we ' : 'they ') + (e.tip ? 'tip' : e.special ? 'SOUL' : e.zero ? 'zero' : 'hit') + (us ? (e.wall ? ' ' + e.wall : '') : ''), D: m.dig }; }
      if (e.type === 'serve') { cur = { us: e.p.team === 0, k: (e.p.team ? 'they' : 'we') + ' serve' }; }
      if (e.type === 'judge' && e.beat === 'recv') defend = e.grade; if (e.type === 'judge' && e.beat === 'block' && cur) cur.blk = e.grade;
      if (e.type === 'block' && cur && !cur.done) { add((cur.us ? 'their' : 'our') + ' block', e.result); if (!cur.us) add('our block ' + (cur.blk || '-'), e.result); }
      const fin = r => { if (!cur || !cur.k || cur.done) return; cur.done = 1; add(cur.k, r); if (cur.us && cur.set && cur.guess) { add('we set ' + cur.set, r); add('guess ' + cur.guess, r); } if (!cur.us) { const d = m.lastTouch?.act; add('they via ' + cur.set, r); } };
      if (e.type === 'recv') { if (cur && !cur.us && !cur.done && cur.k !== 'they serve') add('dig ' + (e.dive ? 'dive ' : 'stand ') + (defend || '-'), 'ok'); fin('dug'); defend = null; }
      if ((e.type === 'miss' || e.type === 'shank') && cur && !cur.us && !cur.done && e.p.team === 0 && cur.k !== 'they serve') add('dig ' + (e.p.act.style === 'dive' ? 'dive ' : 'stand ') + (defend || '-'), e.type === 'miss' ? (e.far ? 'far' : 'miss') : 'shank');
      if (e.type === 'point') { fin((e.win === 0) === !!cur?.us ? 'won' : 'lost:' + e.why); rally += e.rally; rl++; long += e.rally >= 5; defend = null; }
    } m.ev.length = 0;
  }
  if (!m.over) throw Error('Unfinished match at seed ' + m.opt.seed + ' in ' + m.state);
  wins += m.score[0] > m.score[1]; pts[0] += m.score[0]; pts[1] += m.score[1]; T += m.rt;
}
console.log(`${away} ${level} σ${sg} ${style}: wins ${wins}/${N} (${(wins / N * 100).toFixed(0)}%)  points ${pts.join(':')} (${(pts[0] / (pts[0] + pts[1]) * 100).toFixed(0)}%)  rally ${(rally / rl).toFixed(2)}  ≥5: ${(long / rl * 100).toFixed(0)}%  min/match ${(T / N / 60).toFixed(1)}  calls ${JSON.stringify(calls)}`);
if (process.env.V) for (const k of Object.keys(A).sort()) { const a = A[k]; console.log('  ' + k.padEnd(20), String(a.n).padStart(5), Object.entries(a).filter(([q]) => q !== 'n').sort((x, y) => y[1] - x[1]).map(([q, v]) => `${q} ${(v / a.n * 100).toFixed(0)}%`).join('  ')); }
