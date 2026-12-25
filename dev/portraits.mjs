import assert from 'node:assert/strict';
import { PLAYERS } from '../js/looks.js';
import { Film, SIGNATURE } from '../js/film.js';
import { CAM } from '../js/joy.js';
import { cardOf, SIGN } from '../js/own.js';

const pairs = new Set(), poses = new Set();
for (const key in PLAYERS) {
  const film = new Film(), seen = new Set();
  const big = new Film(), special=big.card({key},true);
  assert.equal(special,key+':'+SIGNATURE[key]);
  assert(cardOf(special).T>0 && big.card({key},true)!==special);
  const { a, b } = SIGN[key].o;
  poses.add(JSON.stringify([a, b]));
  for (let point = 0; point < 17; point++) {
    const id = film.card({ key }, false);
    assert(!seen.has(id), id);
    seen.add(id);
    const J = cardOf(id);
    assert(J && J.T > 0);
    if (point < 4) {
      assert(J.portrait && J.finish && J.portrait !== J.finish);
      assert(CAM[film.view(id, false)]);
      pairs.add(J.portrait + '/' + J.finish);
    }
  }
}
assert.equal(poses.size, 31);
assert.equal(pairs.size, 124);
console.log(poses.size, 'introductions,', pairs.size, 'photo sequences, 17 points per player OK');
