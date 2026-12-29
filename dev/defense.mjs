// node dev/defense.mjs — a missed block must hand control to the floor defense.
import assert from 'node:assert/strict';
import { Charge } from '../js/charge.js';
import { Match } from '../js/sim.js';

// In this opening rally against Crown, #18 finds the gap in the block.
// The first estimate puts #7 a metre outside her dive range, but she slides in time.
function rally(fps, input, seed = 55) {
  const m = new Match({ away: 'crown', seed, level: 'normal' });
  const c = new Charge((button, sub, power) => m.press(button, sub, power), () => {});
  let recv;
  for (let frame = 0; frame < fps * 11 && m.state !== 'point' && !m.stats.digs[0]; frame++) {
    c.tick(m, 1 / fps);
    m.update(1 / fps);
    if (m.state === 'serveWait') m.press('hit');
    const bt = m.beat;
    if (!bt) continue;
    if (bt.kind !== 'recv') {
      if (m.realLeft() <= 0) m.press('hit');
      continue;
    }
    if (!recv) {
      const { b, spd, info } = m.dig;
      assert.ok(m.ev.some(e => e.type === 'judge' && e.beat === 'block'));
      assert.ok(!info.serve && spd > 25);
      if (seed === 55) {
        assert.equal(info.p.key, 'c_queen');
        assert.equal(b.p.key, 'quick');
        assert.ok(b.m + b.dive < -1);
      }
      assert.equal(bt.col, seed === 24 ? 'r' : 'b');
      assert.ok(m.realLeft() >= .60 - 1e-6);
      recv = bt;
      if (input === 'hold') c.down(m, 1, 'tip', 0, m.stick);
    }
    assert.equal(bt, recv);
    if (input !== 'skip' && input !== 'hold' && m.realLeft() <= 0) {
      c.down(m, 1, input, 0, m.stick);
      c.up(m, 1, 0);
    }
  }
  assert.ok(recv, 'missing 接/撲 after missed block');
  assert.equal(m.ev.filter(e => e.type === 'judge' && e.beat === 'recv').length, input === 'skip' ? 0 : 1);
  return m;
}

for (const fps of [20, 30, 60, 120]) {
  for (const input of ['tip', 'hold']) {
    const m = rally(fps, input);
    const touch = m.ev.find(e => e.type === 'recv' && e.human);
    assert.ok(touch?.dive);
    assert.equal(touch.grade, input === 'tip' ? 'p' : 'g');
    assert.equal(touch.brace, input === 'hold' ? 1 : 0);
    assert.equal(m.touches, 1);
    assert.equal(m.beat.kind, 'set');
  }
  for (const input of ['skip', 'hit']) {
    const m = rally(fps, input);
    assert.equal(m.stats.digs[0], 0);
    assert.deepEqual(m.score, [0, 1]);
  }
}
assert.equal(rally(60, 'hit', 24).stats.digs[0], 1); // ordinary red receive
for(const seed of [384,79]){
  const m=rally(60,'tip',seed);
  assert.equal(m.stats.digs[0],1);
  if(seed===384)assert(m.ev.some(e=>e.type==='recv' && e.human && e.p.key==='ace' && e.dive));
  assert.equal(m.beat.kind,'set');
  assert(!m.ev.some(e=>e.type==='shank'));
}
for(const level of ['easy','normal','hard']){
  const m=new Match({seed:1,level});
  for(const tight of [1,1.25,1.9]){
    const bt={kind:'recv',tight};
    const limit=m.windowFor(bt);
    assert.equal(m.judge(limit,bt),'o');
    assert.equal(m.judge(-limit,bt),'o');
    assert.equal(m.judge(-limit-.0001,bt),'b');
    assert.equal(m.judge(limit+.0001,bt),'b');
  }
}

// A bad phase relative to the last block used to allow just .47s on normal.
for (const [level, minimum] of [['easy', .70], ['normal', .60], ['hard', .46]]) {
  const m = new Match({ seed: 1, level });
  m.lastT1 = m.rt;
  m.grid = () => .12;
  m.dig = { liveAttack: true };
  m.setBeat('recv', m.server, .14, .4, () => {}, { hard: true, col: 'b' });
  assert.ok(m.realLeft() >= minimum);
}
console.log('Defense OK: block → dive/tap/hold, skip, wrong button, red receive, miss, rhythm');
