// Pictures of the players for everything that is not the match itself: portraits, comic panels, photographs. A figure is put into a pose, the lens looks once, and what comes back is a canvas with a clear ground.
import * as THREE from './vendor/three.module.min.js';
import { shared } from './figure.js';
import { Animator } from './anim.js';
import { PLAYERS } from './config.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function snap(R, scene, cam, w, h, o = {}) {
  w = Math.round(w); h = Math.round(h); const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), was = [shared.uRes.value.clone(), shared.uDpr.value, shared.uInk.value, shared.uDim.value]; shared.uRes.value.set(w, h); shared.uDpr.value = o.dpr || 1.3; shared.uInk.value = 0; shared.uDim.value = 0; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(scene, cam); R.setClearColor(0, 1); const px = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, px); R.setRenderTarget(null); shared.uRes.value.copy(was[0]); shared.uDpr.value = was[1]; shared.uInk.value = was[2]; shared.uDim.value = was[3]; rt.dispose();
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); { const d = im.data; for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a && a < 255) { const k = 255 / a; d[i] = Math.min(255, d[i] * k); d[i + 1] = Math.min(255, d[i + 1] * k); d[i + 2] = Math.min(255, d[i + 2] * k); } } } g.putImageData(im, 0, 0); return cv;
}
// a player who stands somewhere and does something. o: x, z, yaw (degrees from the lens), J (a gesture card), t (seconds into it), face, at ('cam', or a point she looks at), cam (where the lens is)
const point = v => ({ wp: [, , , , , v] });
export function strike(c, key, o = {}) {
  const d = PLAYERS[key], p = { key, d, x: o.x || 0, z: o.z || 0, y: 0, vx: 0, vz: 0, yaw: (o.yaw || 0) * Math.PI / 180, s: 1, team: 0, on: true, air: null, down: -9, landT: -9, goal: { x: o.x || 0, z: o.z || 0, spd: 3 }, act: { k: 'joy', t0: 0, star: false, v: .5 }, lx: () => 0 }; p.goal.face = p.yaw;
  // For a prematch portrait sample the same preparation as the VS panel.
  if (o.entry) p.act = { k:'pose', t0:.3, still:true, on:true };
  const a = new Animator(c, p); a.seed = o.seed ?? .3; a.camP = o.cam || { x: 0, y: 1.45, z: 4 }; a.near = 1; a.placeFeet(); if (o.J) a.card = { nm: 'snap', J: o.J, t0: .3, T: 99, at: o.at === 'cam' || !o.at ? 'cam' : point(o.at) };
  const m = { state: o.entry ? 'preServe' : 'point', lastWin: 0, stats: { rallies: [1] }, over: false, serving: 0, hit: null }, b = { x: 0, y: 1.5, z: 5 }, T = (o.t ?? 1) + .3, dt = 1 / 60; c.view(1600, true); for (let t = 0; t < T; t += dt) { a.update(t, dt, dt, m, b); if (o.face) { a.mi.set?.(o.face, 9, 99); a.mi.bl = -1; a.mi.next = 9; } }
  c.shadow.visible = false; c.group.visible = true; return a;
}
export const lens = (x, y, z, lx, ly, lz, fov) => { const c = new THREE.PerspectiveCamera(fov, 1, .1, 40); c.position.set(x, y, z); c.lookAt(lx, ly, lz); return c; };
export { V as vec };
