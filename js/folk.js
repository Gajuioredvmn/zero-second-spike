// People who are just out in the street: on their way to work, home from the shops, out for a walk. Nobody plays against them; they are what makes a town a town.
import { PLAYERS, takesAfter } from './config.js';
import { LOOKS, lookOf, print } from './looks.js';
import { Character, loadModel } from './figure.js';
import { MINE, PAIRS, SIGN, HABIT } from './own.js';
import { NATURE } from './anim.js';
import { WAY, RHYTHM } from './ways.js';

const shape = o => ({ lid: 0, arc: 0, peak: 0, crook: 0, w: 0, jaw: 0, chin: 0, cheek: 0, eye: .05, eyeH: .02, tilt: 0, gap: 0, eyeY: 0, iris: 1.02, brow: .001, arch: .001, tail: 0, stroke: .08, nose: 0, mw: 0, my: 0, lip: 0, mark: [0, 1.575, 0, 0], ...o });
// key, hair style, skin, hair, eyes, build, height, clothes: [cloth, trim, trousers]
const P = [
  ['w_a', 'neat', '#f6d6bd', ['#3a2c28', '#5f4a42', '#b09788', '#4a6fc0'], ['#2a1c10', '#7a5a34', '#e6c48a'], .1, 1.66, 'body_polo', ['#f7f4ea', '#4a6fc0', '#33415f']],
  ['w_b', 'wave', '#fbe0cc', ['#7a5a40', '#a98462', '#e8caa0', '#ff8a5c'], ['#4a2c0c', '#a06a2c', '#f4d08c'], 0, 1.62, 'body_track', ['#e98a6a', '#fff3e0', '#6a4a42']],
  ['w_c', 'crop', '#e9bd96', ['#23262e', '#3f4654', '#9aa4b4', '#62c06a'], ['#1c2430', '#4a6280', '#b8d6ee'], .5, 1.76, 'body_polo', ['#5fa87a', '#f4f0dc', '#3a3f48']],
  ['w_d', 'longwave', '#fde4d8', ['#4a2f36', '#7a5058', '#cfa0a4', '#f48aa8'], ['#3a1a2a', '#8a4a62', '#ecb0c4'], -.1, 1.64, 'body_track', ['#8fb6d8', '#ffffff', '#3f5a86']],
  ['w_e', 'shortpony', '#f3cba8', ['#2f2a26', '#55493f', '#a8978a', '#ffd84a'], ['#33221a', '#8a5f3c', '#edc48c'], .2, 1.69, 'body_polo', ['#f2c14e', '#ffffff', '#4a5a52']],
  ['w_f', 'inkbob', '#fae6dc', ['#22222c', '#3a3a4a', '#9696ae', '#ffffff', '#5b86c4'], ['#2a2e3a', '#6f7a94', '#d6def0'], 0, 1.60, 'body_track', ['#c9b6dc', '#fff8f0', '#5a4a6e']],
  ['w_g','shortpony','#f4c4a4',['#2f2534','#543345','#9b735f','#f77045'],['#643214','#b4753f','#f5cf87'],.05,1.71,'body_track',['#31779b','#ecf8eb','#233d65']],
  ['w_h','crop','#dd9f76',['#1a2233','#363e5f','#64698a','#62b6a5'],['#322735','#88534b','#ebcc80'],.17,1.75,'body_polo',['#ec6d4d','#fffae2','#5f4552']],
];
const LIKE = { w_g:'ace',w_h:'setter',w_a: 'c_goggle', w_b: 't_rill', w_c: 'p_grove', w_d: 'f_prism', w_e: 'i_wave', w_f: 'r_echo' }, WEAR = {};
for (const [k, style, skin, hair, eye, build, h, wear, c] of P) {
  PLAYERS[k] = { m: k, name: '路人', no: '', age: 30, h, pos: '後排', pow: .4, jump: .4, spd: .5, rec: .5, blk: .3, srv: .4 }; LOOKS[k] = { style, skin, hair, root: [.25, 1], eye, shape: shape({}), build, line: .02 }; const [a, b, t] = c; WEAR[k] = [wear, { k: [a, b, t, t, t, b, t, b], s: ['#ffffff', t, '#ffffff'], pat: 5.25, illustrated: true }];
  const d = LIKE[k]; takesAfter(k, d); MINE[k] = MINE[d].slice(); PAIRS[k] = PAIRS[d]; SIGN[k] = SIGN[d]; for (const T of [HABIT, NATURE, WAY, RHYTHM]) if (T[d] !== undefined && T[k] === undefined) T[k] = T[d];
}
export const FOLK = P.map(q => q[0]);
export async function folk(k,label=print('','','')) {
  const [wear, kit]=WEAR[k];
  return new Character(await loadModel(LOOKS[k].style,wear),lookOf(k),{...kit,print:label},{height:PLAYERS[k].h});
}
// where they walk: corners of a way, there and back again
export const WAYS = [
  { k: 'w_a', p: [[-34,3.56],[-27.45,3.53],[-26.3,2.94],[-17.6,2.96],[-16,3.49],[4.2,3.47],[5.5,2.93],[14.5,2.93],[16.8,3.51],[22.65,3.58]] }, { k: 'w_b', p: [[-23.6, 9], [-23.4, 28], [-20.6, 46]] }, { k: 'w_c', p: [[29.71,7],[29.467,19.7],[29.62,36],[29.74,44]] }, { k: 'w_d', p: [[-19.6, 45], [-20.4, 26], [-19.4, 9]] },
  { k: 'w_e', p: [[24,-4],[15.6,-4],[14.8,-3.03],[5.3,-3.03],[3.6,-4],[-16.4,-4],[-17.5,-4.56],[-27.5,-4.56],[-44,-4]] }, { k: 'w_f', p: [[-3,14],[-6,18.5],[-6,24],[-4,27],[-3.5,43.5],[3,45]] }, { k: 'w_c', p: [[-51, 9], [-52.6, 24], [-50.6, 44]] }, { k: 'w_d', p: [[-78, 53.4], [-30, 53.2], [16, 53.6]] },
  { k: 'w_b', p: [[50, 53], [20, 53.6], [-14, 52.6]] }, { k: 'w_a', p: [[54, 46], [54.4, 20], [54, 2]] }, { k: 'w_f', p: [[59, 80], [61, 50], [60, 20]] },
];
