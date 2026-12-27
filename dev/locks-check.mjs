// node dev/locks-check.mjs — check both game meshes straight from the guide files.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { grow, GROUPS } from '../js/locks.js';
import { PLAYERS, styleOf } from '../js/looks.js';

const players = Object.keys(PLAYERS);
const head = 5;
let near = 0, far = 0;
for (const key of players) {
  const style = styleOf(key);
  const file = JSON.parse(await readFile(new URL('../assets/hair_' + style + '.json', import.meta.url)));
  const { h, p, n, t, uv, j, w, x, fringe, flight, sway, ix, lo } = grow(file, style);
  const joints = new Set([head, ...file.h.ch.flatMap(c => c.b)]);
  assert(h.nv > file.h.nv && h.nt >= h.nl && h.nl > file.h.nt, key);
  for (const [buffer, size] of [[p,3], [n,4], [t,4], [uv,2], [j,4], [w,4], [x,4], [fringe,1], [flight,1]]) {
    assert.equal(buffer.length, h.nv * size, key);
  }
  assert(p.every(Number.isFinite), key);
  assert.equal(sway.length, GROUPS, key);
  for (const group of sway) {
    if (group) assert(group.L > 0 && [group.L, ...group.r, ...group.t].every(Number.isFinite), key);
  }
  for (let i = 0; i < h.nv; ++i) {
    const a = 4*i, bend = n[a+3];
    assert(n[a] || n[a+1] || n[a+2], key);
    assert(bend >= 0 && bend <= 127 && Math.abs(fringe[i]) <= 127 && flight[i] >= 0 && flight[i] <= 127, key);
    assert(!fringe[i] || !flight[i], key+' fringe also driven by nape lift');
    let sum = 0;
    for (let k = a; k < a+4; ++k) {
      if (w[k]) assert(joints.has(j[k]), key);
      sum += w[k];
    }
    assert.equal(sum, 255, key);
    // A guide's lift is constant along it. UV.y fades the effect to zero
    // at its root, where there should be no residual spring motion either.
    const root = uv[2*i+1] === 0;
    const fixedToHead = j[a] === head && w[a] === 255;
    if (root) assert(fixedToHead && bend === 0, key);
    // The source mesh includes the cap, ties and glasses. The chain rig
    // already animates braids and ponytails, so don't bend them twice.
    if (i < file.h.nv || x[a] !== 7 || !fixedToHead) {
      assert(flight[i] === 0 && fringe[i] === 0 && bend === 0, key);
    }
  }

  function checkLOD(indices, count) {
    assert.equal(indices.length, count*3, key);
    const roots = new Set();
    for (let k = 0; k < indices.length; k += 3) {
      const a = indices[k], b = indices[k+1], c = indices[k+2];
      assert(a < h.nv && b < h.nv && c < h.nv && a !== b && b !== c && c !== a, key);
      // The group id and the signed fringe/lift fields are per lock.
      // Bone weights and spring amplitude may vary along a triangle.
      assert(t[a*4+3] === t[b*4+3] && t[a*4+3] === t[c*4+3], key);
      assert(fringe[a] === fringe[b] && fringe[a] === fringe[c], key);
      assert(flight[a] === flight[b] && flight[a] === flight[c], key);
      if (a >= file.h.nv && (uv[2*a+1] === 0 || uv[2*b+1] === 0 || uv[2*c+1] === 0)) {
        roots.add([t[a*4+3], fringe[a], flight[a]].join('/'));
      }
    }
    assert(roots.size, key);
    return roots;
  }
  assert.deepEqual(checkLOD(ix, h.nt), checkLOD(lo, h.nl), key);
  // One authored curl above the short bob, with no wind-driven
  // layer or second crown crossing it in either detail level.
  if (style==='quick') {
    for (const indices of [ix,lo]) {
      const top = new Set();
      for (const i of indices) {
        if (t[4*i+3]<0 || p[3*i+1]<1.780) continue;
        assert.equal(flight[i],0,key+' loose hair above the crown');
        top.add(t[4*i+3]);
      }
      assert.equal(top.size,1,key+' cowlick');
    }
  }
  // From the side these straight tails used to end in a single
  // spike. Check the main locks at the last joint in both meshes.
  if (['elegant','shadow','violet'].includes(style)) {
    const last=file.h.ch[0].b.at(-1);
    for (const indices of [ix,lo]) {
      let min=Infinity, max=-Infinity;
      for (const i of indices) {
        if (i<file.h.nv || j[4*i]!==last || uv[2*i+1]!==65535 || x[4*i+3]!==255) continue;
        min=Math.min(min,p[i*3+2]);
        max=Math.max(max,p[i*3+2]);
      }
      assert(max-min>.045 && max-min<.15,key+' ponytail tip spread');
    }
  }
  near += h.nt;
  far += h.nl;
}
console.log(players.length, 'players, hair roots, skinning and motion groups OK,', near, 'near and', far, 'far triangles');
