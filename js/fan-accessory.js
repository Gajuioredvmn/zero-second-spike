// In player head bind space. Fit the hair under the sweatband before
// instancing it so turning the head never uncovers a floating brim.
import * as THREE from './vendor/three.module.min.js';

const RX = .141, RZ = .159, CZ = -.012;
const seat = z => 1.612 + .082 * z;
const crown = [[0, 1], [34, .99], [74, .93], [110, .79], [137, .59], [153, .35], [159, .11]];

export function fitHeadwear(x, y, z, cap, band) {
  if (!cap && !band) return [x, y, z];
  const h = (y - seat(z)) * 1000;
  const weight = Math.min(1, (h + 39) / 39, cap ? 1 : (86 - h) / 44);
  if (weight <= 0) return [x, y, z];
  let r = 1;
  if (cap && h > 0) {
    const height = Math.min(154, h);
    let k = 1;
    while (crown[k][0] < height) k++;
    const [a, ra] = crown[k - 1], [b, rb] = crown[k];
    r = ra + (rb - ra) * (height - a) / (b - a);
  }
  const scale = Math.min(1, .954 * r / Math.hypot(x / RX, (z - CZ) / RZ));
  const s = 1 + (scale - 1) * weight * weight * (3 - 2 * weight);
  z = CZ + (z - CZ) * s;
  return [x * s, cap ? Math.min(y, seat(z) + .154) : y, z];
}

// Dimensions below are millimetres. Club colour is resolved per instance.
// Keep contrasting trims on separate strips so no face interpolates between
// a negative colour marker and an ordinary sRGB swatch.
const club = [-1, 1, 1], ivory = [.99, .945, .83], ink = [.12, .105, .17];
const {sin, cos, PI} = Math;
export function accessories(profile, cap, band, glasses, beard) {
  if (!cap && !band && !glasses && !beard) return null;
  const positions = [], colors = [], index = [];
  function point([x, y, z], color) {
    colors.push(...color);
    return positions.push(x / 1000, y / 1000, z / 1000) / 3 - 1;
  }
  function strip(a, b, closed = false) {
    for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      index.push(a[i], a[j], b[i], a[j], b[j], b[i]);
    }
  }
  function patch(a, b, color) {
    strip(a.map(p => point(p, color)), b.map(p => point(p, color)));
  }
  function loop(h, r, color) {
    return Array.from({length: 20}, (_, i) => {
      const t = i * PI / 10, z = CZ + RZ * r * cos(t);
      return point([RX * r * sin(t) * 1000, seat(z) * 1000 + h, z * 1000], color);
    });
  }
  if (cap || band) {
    strip(loop(0, .87, ink), loop(0, 1, ink), true);
    if (cap) {
      let ring;
      for (const [h, r] of crown) {
        const next = loop(h, r, club);
        if (ring) strip(ring, next, true);
        ring = next;
      }
      // Visor seam and six-panel construction continue around the back.
      strip(loop(1,1.005,ink),loop(10,1.006,ink),true);
      strip(loop(10,1.006,ivory),loop(14,1.005,ivory),true);
      for(let k=0;k<6;k++){
        const seam=dt=>crown.slice(0,6).map(([h,r])=>{
          const a=(k+.5)*PI/3+dt/r;
          const x=RX*1.009*r*sin(a),z=CZ+RZ*1.009*r*cos(a);
          return [1000*x,seat(z)*1000+h,1000*z];
        });
        patch(seam(-.012),seam(.012),ink);
      }
      const top = point([0, 1777, -12], club);
      ring.forEach((v, i) => index.push(v, ring[(i + 1) % ring.length], top));

      // Curved bill with a dark underside, sewn contrasting edge and
      // double chevron. The crown overlaps its back edge at the temples.
      const back = [], front = [];
      for (let i = -8; i <= 8; i++) {
        const u = i / 8, d = u * u;
        back.push([117 * u, 1632 - 10 * d, 139 - 71 * d]);
        front.push([119 * u, 1623 - 14 * d, 213 - 54 * d - 75 * d * d]);
      }
      const underside = row => row.map(([x, y, z]) => [x, y - 9, z]);
      patch(front, back, ink);
      patch(underside(back), underside(front), ink);
      patch(underside(front), front, ivory);
      for (const i of [0, 16]) {
        const side = i ? [front[i], back[i]] : [back[i], front[i]];
        patch(underside(side), side, club);
      }
      for (const y of [1660, 1681]) {
        const row = h => [-31, -15, 0, 15, 31].map(x => {
          const u = Math.abs(x) / 31, height = h + u * 15;
          // Follow the two planes of the crown under the embroidery.
          const z = 147 - .244 * (h - 1660) - 9.3 * u - .39 * Math.max(0, height - 1696);
          return [x, height, z];
        });
        patch(row(y), row(y + 12), ivory);
      }
    } else {
      strip(loop(0, 1, club), loop(40, 1, club), true);
      strip(loop(40, 1, ink), loop(40, .88, ink), true);
      for (const y of [5, 30]) strip(loop(y, 1.006, ivory), loop(y + 5, 1.006, ivory), true);
    }
  }
  if (glasses) {
    // A continuous tube follows each lens. Keep the interior open so the
    // eyes and animated lids remain visible without a transparent pass.
    const frame = glasses === 2 ? [.35, .19, .135] : glasses === 3 ? [.44, .095, .15] : ink;
    const exponent = glasses === 1 ? .61 : glasses === 2 ? 1 : .77;
    const round = t => Math.sign(t) * Math.pow(Math.abs(t), exponent);
    const rim = glasses === 2 ? 2.6 : 3.5;
    for (const s of [-1, 1]) {
      let prev, first;
      for (let k = 0; k < 6; k++) {
        const a = k * PI / 3;
        const row = Array.from({length: 24}, (_, i) => {
          const t = i * PI / 12, u = round(cos(t)), v = round(sin(t));
          const x = 49 * s + (40 + rim * cos(a)) * u;
          const y = 1574 + ((glasses === 1 ? 30 : 34) + rim * cos(a)) * v + (glasses === 3 ? 6 * s * u : 0);
          return point([x, y, 119 - .00186 * x * x + rim * sin(a)], frame);
        });
        if (prev) strip(prev, row, true);
        else first = row;
        prev = row;
      }
      strip(prev, first, true);
      // Taper the arms from the rivets back to the top of the ears.
      const hinge = [[87,1582,104],[102,1582,90],[111,1585,42],[111,1589,-10],[108,1577,-26]];
      const rail = (dx, dy) => hinge.map(([x,y,z], i) => point([s*x + dx, y + dy * (i > 1 ? 3 : 4), z], frame));
      const rails = [rail(-3,-1), rail(3,-1), rail(3,1), rail(-3,1)];
      rails.forEach((r, i) => strip(r, rails[(i+1)%4]));
      const stud = 92 * s;
      patch([[stud-3,1580,102+3*s],[stud+3,1580,102-3*s]],
        [[stud-3,1584,102+3*s],[stud+3,1584,102-3*s]], ivory);
    }
    const bridge = [[-10,1578,119],[-5,1582,120],[5,1582,120],[10,1578,119]];
    const rail = (dy, dz) => bridge.map(([x,y,z]) => point([x,y+dy,z+dz], frame));
    const rails = [rail(-3,2), rail(3,2), rail(3,-2), rail(-3,-2)];
    rails.forEach((r, i) => strip(r, rails[(i+1)%4]));
  }
  if (beard) {
    // A small brushed chin tuft and tapered strokes on the jaw, below
    // the moving corners of the mouth. Coordinates follow face.json.
    const color = profile % 2 ? [.25,.17,.16] : [.32,.25,.24];
    patch([[-13,1477,87],[-6,1470,91],[0,1467,92],[6,1470,91],[13,1477,87]],
      [[-18,1486,92],[-8,1490,99],[0,1488,100],[8,1490,99],[18,1486,92]], color);
    for (const s of [-1,1]) {
      for (const [x,y,z] of [[21,1481,84],[28,1485,79],[35,1490,77],[42,1495,73],[49,1500,69]]) {
        const b = point([s*x,y,z],color);
        const l = point([s*x-2,y+7,z+9+2*s],color);
        const r = point([s*x+2,y+6,z+9-2*s],color);
        index.push(b,r,l);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
