// A made-up player who presses with a human's timing error, to see how fair the match is. node dev/bal.mjs [games] [away] [level] [sigma ms] [mode: right|red|blue]
import { Match } from '/home/claude/volley/game/js/sim.js';
const [N = 30, away = 'iron', level = 'normal', sg = 60, mode = 'right', bias = 0] = process.argv.slice(2); const S = +sg / 1000; let sd = 99; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }, gs = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2832 * rnd());
const A = {}, add = (k, r) => { (A[k] = A[k] || { n: 0 }).n++; A[k][r] = (A[k][r] || 0) + 1; }; const TO = [0, 0]; let wins = 0, pts = [0, 0], T = 0, rally = 0, rl = 0, sp = 0, att = 0, beats = 0, live = 0; const col = {};
for (let g = 0; g < +N; g++) {
  const m = new Match({ human: 0, away, level, seed: 500 + g, target: 11 }); m.pauseLen = .05; let last = null, when = 0, but = 'hit', cur = null, guard = 0;
  while (!m.over && guard++ < 400000) {
    const dt = 1 / 60; if (m.state === 'timeout') { TO[+(m.toBy===1)]++; m.resume(); } if (m.state === 'serveWait' && m.serving === 0) m.press(mode === 'red' ? 'hit' : rnd() < .7 ? 'hit' : 'tip');
    const b = m.beat; if (b && b !== last) { last = b; beats++; const c = b.col || 'r'; col[b.kind + c] = (col[b.kind + c] || 0) + 1; when = b.ideal + (gs() * S + +bias) * 1; but = mode === 'red' ? 'hit' : mode === 'blue' ? 'tip' : (c === 'b') !== (rnd() < +(process.env.WRONG || 0)) ? 'tip' : 'hit'; m.stick.x = b.kind === 'set' ? [0, 0, -1, 1, 0][Math.floor(rnd() * 5)] : 0; m.stick.y = 0; if (b.kind === 'set' && m.stick.x === 0 && rnd() < .3) m.stick.y = -1; }
    if (b && !b.done && -m.realLeft(b) >= when - b.ideal) { if (b.kind === 'gamble') b.done = true; else m.press(but); }
    m.update(dt); if (m.state !== 'point' && m.state !== 'preServe' && m.state !== 'serveWait') live += dt;
    for (const e of m.ev) {
      if (e.type === 'timeout') m.toBy = e.team; if (e.type === 'attack' && e.p.team === 0) { const nb = m.blk ? m.blk.list.filter(p => Math.abs(p.x - e.pos.x) < .75).length : 0; cur = { k: (e.tip ? 'tip' : e.special ? 'SOUL' : e.zero ? 'zero' : 'hit') + nb, us: 1, g: e.grade }; att++; if (e.special) sp++; }
      if (e.type === 'attack' && e.p.team === 1) cur = { k: 'them ' + (e.tip ? 'tip' : 'hit'), us: 0 };
      if (e.type === 'serve') cur = { k: e.p.team ? 'them serve' : 'serve ' + e.kind + (e.grade || ''), us: !e.p.team };
      if (e.type === 'recv' && cur) { add(cur.k, 'dug'); cur = null; }
      if (e.type === 'block' && cur && e.result !== 'stuff') cur.k += '';
      if (e.type === 'point') { if (cur) { add(cur.k, (e.win === 0) === !!cur.us ? 'won' : 'lost:' + e.why); cur = null; } rally += e.rally; rl++; }
    } m.ev.length = 0;
  } wins += m.score[0] > m.score[1]; pts[0] += m.score[0]; pts[1] += m.score[1]; T += m.rt;
}
console.log({ away, level, sigma: sg, mode, wins: `${wins}/${N}`, points: pts.join(':'), rally: (rally / rl).toFixed(2), specialsPerMatch: (sp / N).toFixed(1), attacks: att, beatsPerLiveSecond: (beats / live).toFixed(2), liveSecPerRally: (live / rl).toFixed(1) }); console.log('colours', JSON.stringify(col));
for (const k of Object.keys(A).sort()) { const a = A[k]; console.log(k.padEnd(12), String(a.n).padStart(5), Object.entries(a).filter(([q]) => q !== 'n').map(([q, v]) => `${q} ${(v / a.n * 100).toFixed(0)}%`).join('  ')); }
