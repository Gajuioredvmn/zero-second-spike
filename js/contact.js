// Final render-space contact. The simulation's centre can be inside a
// forearm for a whole hit-stop. Use the actual bent fingers and preserve
// the path, velocity, input window and score used by the match.
import { Vector3 } from './vendor/three.module.min.js';
import { feel } from './hand.js';
import { BALL_R } from './config.js';

const centre = new Vector3(), axis = new Vector3(), offset = new Vector3();
const contacts = [], heads = new WeakMap();
const body = [[4, 5, .05], [2, 4, .125], [0, 2, .125], [7, 8, .042], [14, 15, .042],
  [8, 9, .034], [15, 16, .034], [20, 21, .075], [21, 22, .05], [22, 23, .045],
  [24, 25, .075], [25, 26, .05], [26, 27, .045]];
const start = new Vector3(), best = new Vector3();
const directions = [new Vector3(0, 1, 0), new Vector3(1, 0, 0), new Vector3(-1, 0, 0),
  new Vector3(0, 0, 1), new Vector3(0, 0, -1), new Vector3(0, -1, 0)];
export function displayBall(ball, players) {
  if (ball.held) return ball;
  centre.copy(ball);
  contacts.length = 0;
  let platform = false;
  for (const c of players) {
    if (centre.distanceToSquared(c.wp[0]) > 4) continue;
    for (const [a, b, r] of body) contacts.push(c.wp[a], c.wp[b], c.scale * r);
    if (!heads.has(c)) heads.set(c, new Vector3());
    const head = heads.get(c).copy(c.wp[5]);
    head.y += .10 * c.scale;
    contacts.push(head, head, c.scale * .115);
    for (let k = 0; k < 2; k++) {
      const h = k ? 16 : 9;
      if (centre.distanceToSquared(c.wp[h]) > .36) continue;
      if (c.joined > .5) platform = true;
      // A close-up can change the curl after the normal pose pass.
      if (c.u) feel(c.u.uFg.value, k * 5, c.bind[9], c.pts[k]);
      const hand = c.handPieces(k);
      for (let i = 0; i < hand.a.length; i++) contacts.push(hand.a[i], hand.b[i], hand.r[i]);
    }
  }
  if (!contacts.length) return ball;
  let near = false;
  function clear(a, b, radius, dir) {
    axis.subVectors(b, a);
    offset.subVectors(centre, a);
    const t = offset.dot(axis) / (axis.lengthSq() || 1);
    offset.addScaledVector(axis, -Math.max(0, Math.min(1, t)));
    const length = offset.length(), limit = BALL_R + radius + .0005;
    if (length < limit + .065) near = true;
    if (length >= limit - 1e-8) return false;
    if (dir) {
      // Intersect the ray with the sphere at the closest point on this
      // segment. Further passes handle motion along the capsule's axis.
      const dot = dir.dot(offset);
      centre.addScaledVector(dir, Math.sqrt(dot * dot + limit * limit - length * length) - dot);
      return true;
    }
    if (length < .00001) offset.set(0, 1, 0);
    centre.addScaledVector(offset, (limit - length) / (length < .00001 ? 1 : length));
    return true;
  }
  function project(dir) {
    let moved = false;
    for (let j = 0; j < contacts.length; j += 3) {
      if (clear(contacts[j], contacts[j + 1], contacts[j + 2], dir)) moved = true;
    }
    return moved;
  }
  // A joined platform receives from above even if the simulation has
  // already advanced through the wrists. At the net two opposing hands
  // can trap the ball. Find a common exit instead of oscillating.
  start.copy(centre);
  let pass = 0;
  while (pass < 12 && project(platform ? directions[0] : null)) pass++;
  if (pass === 12) {
    let shortest = Infinity;
    for (const dir of directions) {
      centre.copy(start);
      for (let n = 0; n < 32; n++) {
        const d = centre.distanceToSquared(start);
        if (d >= shortest) break;
        if (!project(dir)) {
          best.copy(centre);
          shortest = d;
          break;
        }
      }
    }
    if (shortest < Infinity) centre.copy(best);
  }
  return near ? { ...ball, x: centre.x, y: centre.y, z: centre.z, contact: true } : ball;
}
