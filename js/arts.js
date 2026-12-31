// The finishing moves as they are seen on the court. Each has a colour, a shape in the air and a way of arriving that belongs to one player alone.
import * as THREE from './vendor/three.module.min.js';
import { BALL_R, kin } from './config.js';
// Performance cues, separate from the skill/unlock list. All angles are
// local to the player. The last two cues are signed camera rake and the
// interval from the eye insert to the hand insert in milliseconds.
const take = (play, ready, release, rake, beat, motion) =>
  ({ play, ready, release, rake, beat:beat*.001, motion });
// Hit: rib lag, guide width, bank into the hit, turn through, hip lead.
// Set: shoulder fake, lead elbow, hand height on exit, exit turn.
// Block: reach width, press, closing side, press delay, recovery tilt.
// Dig: bank, shoulder drop, free leg kick, heel stagger, rebound.
// Float serve: opening turn, guide elbow, check swing, recovery.
export const SIGNATURE = {
  ace:      take('hit','glare','roar',   .84, 56, [ 4, .45, -5,  7, 12]), // long bow, drive straight down
  setter:   take('set','think','smirk', -.65, 38, [ 14, 17,  4,-12]), // show the back set
  quick:    take('hit','focus','kiai',   .68, 45, [ 5,   0,  0,  0,  8]),
  lefty:    take('hit','cool','grit',   -.93, 31, [ 3, .34, -8, 10, 11]),
  elegant:  take('hit','warm','focus', -1.00, 51, [ 2, .56, -9, 13,  4]), // cut across the body
  tower:    take('blk','calm','glare',   .05, 55, [ .030,.12,    0, -.045,  0]),
  libero:   take('recv','focus','yah',  -.82, 25, [ -9,  8, 14, .042, 12]), // skim along the floor
  xia:      take('serve','smile','bold', .47, 53, [ 16, 12, 21, -7]),
  han:      take('blk','cool','focus',  -.42, 42, [ .048,.27,-.048,  .010, -6]), // late outside press
  tang:     take('hit','smirk','grin',   .76, 22, [-3,-.13,  5, -9, -4]), // compact, hold the wrist

  i_goggle: take('set','focus','proud',  .31, 51, [ -6,-12, 14,  4]), // plant, then release high
  i_cannon: take('hit','burn','kiai',   -.78, 61, [ 3, .61, -3,  4, 14]),
  i_wall:   take('blk','burn','grit',    .28, 43, [ .115,.25, .015, -.070,  3]),
  i_violet: take('hit','easy','focus',  -.56, 46, [-2, .28,  6, -6,  1]), // float high off the block
  i_wave:   take('hit','smile','yah',    .51, 37, [ 2, .09,  3,  6,  7]),
  i_giant:  take('blk','focus','grit',  -.15, 58, [ .012,.19,-.021, -.022, -2]), // seal the seam
  i_libero: take('recv','worry','grit',  .22, 57, [  4, 11, -8,-.018, -9]), // absorb with a low base

  b_shadow: take('set','cool','bold',   -.79, 18, [ -9,  9,-16,  9]), // low fast exit
  b_wave:   take('hit','calm','easy',   -.88, 36, [ 1, .39, -7, 12,  3]),
  b_spark:  take('hit','cocky','yah',    .99, 17, [ 6,-.12,  4,  5, 14]),
  b_violet: take('hit','proud','glare', -.66, 21, [ 4, .04, -4, -4,  9]),
  b_cannon: take('hit','grin','kiai',    .62, 28, [ 3, .21,  5,  8, 10]),
  b_wall:   take('blk','bold','roar',    .70, 24, [ .065,.23, .062, -.085,  7]),
  b_libero: take('recv','hurry','focus', .91, 21, [ 11,  2, 18,-.066,  7]), // scissor, recover quickly

  c_shadow: take('set','calm','cool',    .19, 62, [  1, -2,  7,-17]), // square until the very last beat
  c_queen:  take('hit','proud','bold',   .12, 69, [ 5, .08, -2,  2,  6]),
  c_giant:  take('blk','easy','focus',  -.37, 66, [ .091,.15, .034,  .021, -4]),
  c_goggle: take('hit','think','cool',  -.50, 54, [-3, .16,  6,-12, -1]),
  c_violet: take('hit','glare','grit',   .83, 39, [ 6, .48, -6, 11, 12]),
  c_spark:  take('blk','cool','glare',  -.59, 27, [ .022,.24,-.061, -.011,  5]),
  c_libero: take('recv','think','focus',-.54, 44, [ -5,  4, -4, .072,  3]),
  t_chart:  take('set','think','focus',-.38,41,[12,-6,11,-9]),
  t_wake:   take('hit','burn','yah',.8,51,[3,.44,-8,12,7]),
  t_reef:   take('blk','focus','proud',.25,56,[.058,.17,.024,-.032,-5]),
  t_sail:   take('hit','cool','grit',-.82,52,[5,.51,9,-8,12]),
  t_rill:   take('recv','worry','focus',-.28,48,[6,10,-5,.054,-3]),
  t_bank:   take('hit','grin','yah',.95,24,[3,-.11,2,7,9]),
  t_pearl:  take('recv','focus','grit',-.77,23,[-11,8,16,.071,11]),
  r_tempo:  take('set','smirk','bold',.61,27,[-14,12,-11,16]),
  r_brass:  take('hit','glare','roar',.71,43,[5,.37,-4,10,13]),
  r_sync:   take('hit','focus','kiai',.52,16,[1,-.14,6,-5,5]),
  r_echo:   take('hit','calm','easy',-.46,50,[-2,.17,-6,6,-1]),
  r_swing:  take('hit','grin','smirk',-.96,33,[6,.36,-9,13,4]),
  r_bass:   take('blk','calm','glare',.16,39,[.035,.21,-.052,-.045,-3]),
  r_click:  take('recv','hurry','focus',.87,19,[12,4,15,-.059,8]),
  p_stem:   take('set','calm','focus',.22,55,[3,13,10,-15]),
  p_ridge:  take('hit','bold','grit',.54,55,[4,.46,6,-6,12]),
  p_ash:    take('blk','easy','focus',-.3,63,[.094,.15,.059,.016,-3]),
  p_peak:   take('hit','cool','roar',-.74,66,[5,.57,5,-8,11]),
  p_leaf:   take('hit','easy','proud',.36,42,[-1,.13,5,7,6]),
  p_grove:  take('blk','focus','grit',.42,44,[.076,.26,-.057,-.065,6]),
  p_moss:   take('recv','calm','focus',-.51,49,[-6,13,-5,.067,8]),
  f_lens:   take('set','think','smile',-.47,46,[10,-15,6,-6]),
  f_dawn:   take('serve','focus','bold',-.63,57,[22,-7,19,5]),
  f_arc:    take('hit','grin','kiai',.64,21,[5,-.08,-4,-7,10]),
  f_glint:  take('serve','cool','grit',.52,42,[-16,13,12,-10]),
  f_prism:  take('hit','smile','glare',-.58,36,[2,.28,8,-13,-1]),
  f_halo:   take('blk','think','proud',-.33,61,[.029,.22,.017,-.028,4]),
  f_lux:    take('recv','focus','yah',.71,22,[9,7,11,-.05,-5]),
};

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// n: what is written, c: her colour, c2: its light side, ink: the page of the big hit (ground, two tones, light, dark), page: what is drawn on it (see smash.js)
export const LOOK = {
  ace: { n: '破牆重砲', c: '#ff3018', c2: '#ffb21f', ink: ['#5a120a', '#d8301a', '#ff9a2a', '#fff1dc', '#220604'], page: 5 }, quick: { n: '零秒快攻', c: '#ffc400', c2: '#fff27a', ink: ['#141414', '#4a4a4a', '#ffd91a', '#ffffff', '#000000'], page: 4 },
  lefty: { n: '左手魔彈', c: '#9a3dff', c2: '#e3b8ff', ink: ['#280c50', '#6a2ad6', '#c98bff', '#f7eeff', '#120326'], page: 1 }, elegant: { n: '月弧斜殺', c: '#2f8dff', c2: '#cfe9ff', ink: ['#0a1740', '#2450a8', '#9fd0ff', '#f4fbff', '#040a22'], page: 2 },
  tower: { n: '銀色高牆', c: '#8ea6c8', c2: '#f2f7ff', ink: ['#223047', '#64799b', '#cfdcee', '#ffffff', '#0e1626'], page: 3 }, setter: { n: '二次強襲', c: '#10b8a8', c2: '#bff7ee', ink: ['#06413d', '#12a294', '#7ee8d8', '#f1fffc', '#02201e'], page: 6 }, libero: { n: '貼地飛燕', c: '#22b4ff', c2: '#d6f5ff', ink: ['#083a5c', '#1c8fd0', '#8adcff', '#f2fcff', '#041c30'], page: 7 },
  xia: { n: '海風飄球', c: '#1fb4e6', c2: '#d5f7ff', ink: ['#063a56', '#1686b8', '#86dcf6', '#f1fcff', '#021c2c'], page: 7 }, han: { n: '斷崖', c: '#2f9476', c2: '#d8fbec', ink: ['#0e2f28', '#2f7c66', '#9adcc4', '#f3fffa', '#061612'], page: 3 }, tang: { n: '甜蜜騙局', c: '#ff4f86', c2: '#ffd9e6', ink: ['#5a0f30', '#d83a72', '#ff9ec0', '#fff3f7', '#260412'], page: 6 },
  i_cannon: { n: '怒濤重擊', c: '#ff8a00', c2: '#ffe08a', page: 5 }, i_wall: { n: '鋼鐵天幕', c: '#ffc21a', c2: '#fff2b8', page: 3 }, b_wave: { n: '隨風斜擊', c: '#2fbf87', c2: '#c9ffe6', page: 1 }, b_spark: { n: '落雷快攻', c: '#c2f000', c2: '#f7ffb0', page: 4 }, b_violet: { n: '紫電一閃', c: '#a24bff', c2: '#ecd4ff', page: 4 },
  c_queen: { n: '女王的裁決', c: '#ff1744', c2: '#ffd36b', page: 6 }, c_giant: { n: '雲端高牆', c: '#19b5a5', c2: '#d8fff8', page: 3 }, c_shadow: { n: '無影托球', c: '#5a8dff', c2: '#dbe8ff', page: 6 },
  t_wake: { n: '後排進攻', c: '#009b95', c2: '#88fff4', page: 2 }, t_pearl: { n: '側撲救球', c: '#24b9b6', c2: '#adf9ff', page: 7 },
  r_tempo: { n: '二次吊球', c: '#f04c2d', c2: '#ffe982', page: 6 }, r_swing: { n: '小斜線', c: '#ff9028', c2: '#fff4a7', page: 1 },
  p_ash: { n: '併攔', c: '#39b467', c2: '#d3ff96', page: 3 }, p_peak: { n: '右翼直線', c: '#287854', c2: '#ffe56c', page: 5 },
  f_dawn: { n: '跳飄發球', c: '#407aff', c2: '#9ae9ff', page: 7 }, f_glint: { n: '大力跳發', c: '#be47de', c2: '#ffc2fc', page: 5 },
};
// Signature shots differ by height, lateral angle and tracking speed.
export class Arts {
  constructor(g) { this.g=g; }
  view(e) {
    const P0 = this.g.m.ball.path, tl = P0.tDown(BALL_R), B = P0.at(tl), A = { ...e.pos }, d = V(B.x - A.x, 0, B.z - A.z).normalize(), sd = A.x > 0 ? -1 : 1, W = { break: [3.6, 1.95, .55, .50, 50, .30], flash: [3.9, 2.35, .70, .55, 48, .26], curve: [4.2, 4.60, .20, .62, 50, .16], drift: [4.0, 3.10, .45, .58, 50, .22], moon: [3.7, 2.15, .75, .42, 52, .30], high: [3.7, 1.15, .75, .40, 54, .34], trick: [3.8, 2.75, .85, .55, 50, .24] }[e.art] || [3.8, 2.4, .6, .5, 50, .26];
    return (P, L, D, t) => { D.o.flight = true; const tall = D.portrait() ? 1 : 0, back = W[0] + tall * .5 - Math.min(t, 1) * .35; P.set(clamp(A.x - d.x * back * .55 + sd * W[2], -7.4, 7.4), W[1] + tall * .35, A.z + Math.max(.8,-d.z) * back); L.set(A.x + (B.x - A.x) * W[3], A.y + (.2 - A.y) * W[3] * .9, A.z + (B.z - A.z) * W[3]); D.wy = W[5] * (tall ? 1 : .6); D.wf = W[4]; D.k = 5; D.wr = sd * .05; };
  }
}
kin(SIGNATURE, LOOK);
