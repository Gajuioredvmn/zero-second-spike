// The finishing moves as they are seen on the court. Each has a colour, a shape in the air and a way of arriving that belongs to one player alone.
import * as THREE from './vendor/three.module.min.js';
import { BALL_R } from './config.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// n: what is written, c: her colour, c2: its light side, ink: the page of the big hit (ground, two tones, light, dark), page: what is drawn on it (see smash.js)
export const LOOK = {
  ace: { n: '破牆重砲', c: '#ff3018', c2: '#ffb21f', ink: ['#5a120a', '#d8301a', '#ff9a2a', '#fff1dc', '#220604'], page: 5 }, quick: { n: '零秒快攻', c: '#ffc400', c2: '#fff27a', ink: ['#141414', '#4a4a4a', '#ffd91a', '#ffffff', '#000000'], page: 4 },
  lefty: { n: '左手魔彈', c: '#9a3dff', c2: '#e3b8ff', ink: ['#280c50', '#6a2ad6', '#c98bff', '#f7eeff', '#120326'], page: 1 }, elegant: { n: '月弧斜殺', c: '#2f8dff', c2: '#cfe9ff', ink: ['#0a1740', '#2450a8', '#9fd0ff', '#f4fbff', '#040a22'], page: 2 },
  tower: { n: '銀色高牆', c: '#8ea6c8', c2: '#f2f7ff', ink: ['#223047', '#64799b', '#cfdcee', '#ffffff', '#0e1626'], page: 3 }, setter: { n: '二次強襲', c: '#10b8a8', c2: '#bff7ee', ink: ['#06413d', '#12a294', '#7ee8d8', '#f1fffc', '#02201e'], page: 6 }, libero: { n: '貼地飛燕', c: '#22b4ff', c2: '#d6f5ff', ink: ['#083a5c', '#1c8fd0', '#8adcff', '#f2fcff', '#041c30'], page: 7 },
  xia: { n: '海風飄球', c: '#1fb4e6', c2: '#d5f7ff', ink: ['#063a56', '#1686b8', '#86dcf6', '#f1fcff', '#021c2c'], page: 7 }, han: { n: '斷崖', c: '#2f9476', c2: '#d8fbec', ink: ['#0e2f28', '#2f7c66', '#9adcc4', '#f3fffa', '#061612'], page: 3 }, tang: { n: '甜蜜騙局', c: '#ff4f86', c2: '#ffd9e6', ink: ['#5a0f30', '#d83a72', '#ff9ec0', '#fff3f7', '#260412'], page: 6 },
  i_cannon: { n: '怒濤重擊', c: '#ff8a00', c2: '#ffe08a', page: 5 }, i_wall: { n: '鋼鐵天幕', c: '#ffc21a', c2: '#fff2b8', page: 3 }, b_wave: { n: '隨風斜擊', c: '#2fbf87', c2: '#c9ffe6', page: 1 }, b_spark: { n: '落雷快攻', c: '#c2f000', c2: '#f7ffb0', page: 4 }, b_violet: { n: '紫電一閃', c: '#a24bff', c2: '#ecd4ff', page: 4 },
  c_queen: { n: '女王的裁決', c: '#ff1744', c2: '#ffd36b', page: 6 }, c_giant: { n: '雲端高牆', c: '#19b5a5', c2: '#d8fff8', page: 3 }, c_shadow: { n: '無影托球', c: '#5a8dff', c2: '#dbe8ff', page: 6 },
};
// Signature shots differ by height, lateral angle and tracking speed.
export class Arts {
  constructor(g) { this.g=g; }
  view(e) {
    const P0 = this.g.m.ball.path, tl = P0.tDown(BALL_R), B = P0.at(tl), A = { ...e.pos }, d = V(B.x - A.x, 0, B.z - A.z).normalize(), sd = A.x > 0 ? -1 : 1, W = { break: [3.6, 1.95, .55, .50, 50, .30], flash: [3.9, 2.35, .70, .55, 48, .26], curve: [4.2, 4.60, .20, .62, 50, .16], drift: [4.0, 3.10, .45, .58, 50, .22], moon: [3.7, 2.15, .75, .42, 52, .30], high: [3.7, 1.15, .75, .40, 54, .34], trick: [3.8, 2.75, .85, .55, 50, .24] }[e.art] || [3.8, 2.4, .6, .5, 50, .26];
    return (P, L, D, t) => { const tall = D.portrait() ? 1 : 0, back = W[0] + tall * .5 - Math.min(t, 1) * .35; P.set(clamp(A.x - d.x * back + sd * W[2], -7.4, 7.4), W[1] + tall * .35, A.z - d.z * back); L.set(A.x + (B.x - A.x) * W[3], A.y + (.2 - A.y) * W[3] * .9, A.z + (B.z - A.z) * W[3]); D.wy = W[5] * (tall ? 1 : .6); D.wf = W[4]; D.k = 5; D.wr = sd * .05; };
  }
}
