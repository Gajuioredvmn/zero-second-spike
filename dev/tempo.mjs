// node dev/tempo.mjs [--sample]   --sample runs nine longer matches at 60 Hz.
import assert from 'node:assert/strict';
import { BEAT, Match } from '../js/sim.js';

const sample = process.argv.includes('--sample');
const stops = { recv: .1, set: .1, serve: .08, attack: .1, block: .09, jump: .05 };
const rates = [], passes = [], setInputs = [], toSet = [], toReceive = [];
const touches = new Set();
let maxLag = 0;
function play(i, hz, music) {
  const dt = 1 / hz;
  const m = new Match({
    seed: 304 + i, away: ['iron', 'bolt', 'crown'][i % 3], human: 0, cal: .04,
    level: 'normal', target: sample ? 6 : 2, cap: sample ? 17 : 4,
  });
  m.tmo = [0, 0];
  if (music) m.grid = () => (BEAT * 1.5 - m.rt % BEAT + .007 * i) % BEAT;
  let prev, when;
  for (let frame = 0; frame < hz * 240 && !m.over; frame++) {
    if (m.state === 'serveWait' && !m.serving) m.press('hit');
    if (m.state === 'point' && m.rt - m.stR > .94) m.press('hit');
    if (m.beat && m.realLeft() <= 0) {
      touches.add(m.beat.kind);
      maxLag = Math.max(maxLag, Math.abs(m.beat.ideal - m.t));
      m.press(m.colour(m.beat) === 'b' ? 'tip' : 'hit');
    }
    const { t, rt, beat, state, freeze } = m;
    m.update(dt);
    assert.ok(Math.abs(m.rt - rt - dt) < 1e-9);
    if (freeze <= 0 && !['point', 'preServe', 'serveWait', 'intro', 'timeout'].includes(state)) {
      const rate = (m.t - t) / dt;
      rates.push(rate);
      if (!beat && state === 'pass') passes.push(rate);
      if (beat?.kind === 'set') setInputs.push(rate);
    }
    for (const e of m.ev.splice(0)) {
      const k = e.type;
      if (k === 'late') assert.fail('On-time input expired at ' + m.rt);
      // Represent presentation pauses without the renderer or audio context.
      if (music && stops[k]) m.freeze = stops[k] * (e.p?.team === 1 ? .54 : 1);
      if (!['serve', 'attack', 'recv', 'set', 'point', 'block', 'toss'].includes(k)) continue;
      if (prev === 'recv' && k === 'set') toSet.push(m.rt - when);
      if (prev === 'attack' && k === 'recv') toReceive.push(m.rt - when);
      prev = k;
      when = m.rt;
    }
  }
  assert.ok(m.over, 'Match stalled');
}

if (sample) {
  for (let i = 0; i < 9; i++) play(i, 60, true);
} else {
  play(0, 30, true);
  play(1, 60, false);
  play(2, 120, true);
}
const q = (a, p = .5) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) * p)];
console.log({
  frames: rates.length, peak: q(rates, 1), over120pct: rates.filter(v => v > 1.2).length / rates.length,
  medianFreePassRate: q(passes), p95SetInputRate: q(setInputs, .95),
  medianReceiveToSetSec: q(toSet), medianAttackToReceiveSec: q(toReceive), maxLag,
});
assert.deepEqual(touches, new Set(['jump', 'hit', 'set', 'recv', 'block']));
assert.ok(maxLag < 1 / 120, 'The ring closed before the ball reached the hand');
assert.ok(q(rates, 1) <= 1.050001, 'A flight was fast-forwarded');
assert.ok(q(passes) >= .9 && q(passes) <= 1, 'Unprompted passes need a readable arc');
assert.ok(q(toSet) > 1.25 && q(toSet) < 1.9);
assert.ok(q(toReceive) < q(toSet), 'The spike lost its speed advantage');
