// The browser explicitly passes {seed: undefined} on a regular start.
import assert from 'node:assert/strict';
import { Match } from '../js/sim.js';

const random = Math.random;
try {
  const sequence = [.17, .71, .15, .54, 0];
  let calls = 0;
  Math.random = () => sequence[calls++];
  const games = [new Match(), new Match({seed: undefined}), new Match({seed: undefined}),
    new Match({seed: null}), new Match({seed: undefined})];
  for (const field of ['rng', 'fun', 'routes']) {
    assert.equal(new Set(games.map(m => m[field].s)).size, games.length);
  }
  assert.equal(new Set(games.map(m => m.opt.seed)).size, games.length);
  for (const m of games) {
    assert.ok(Number.isInteger(m.opt.seed) && m.opt.seed > 0);
    const again = new Match({seed: m.opt.seed});
    assert.equal(m.serving, again.serving);
    assert.equal(m.rng.next(), again.rng.next());
    assert.equal(m.fun.next(), again.fun.next());
    assert.equal(m.routes.next(), again.routes.next());
  }
  assert.equal(new Match({seed: 0}).opt.seed, 0);
  assert.equal(calls, games.length);
} finally {
  Math.random = random;
}
console.log('Ordinary matches get fresh seeds. An explicit seed reproduces all three streams.');
