import { kin } from './config.js';
// Nobody stands like anybody else. For every player: how she waits for a serve, how she stands while her own side serves, how she holds her hands at the
// net, how she walks back, how she hangs in the air on a block. Poses are given as places on her own body, so they fit every build and keep touching.
// A pose: per arm [part, x, y, z,  fingers x y z,  palm x y z,  elbow x y z,  curl]; x is outward, y up, z forward, in metres on a body of 1.76 m.
const KN = 'knee', HP = 'hips', CH = 'chest', HD = 'head';
// Shoulder-relative wrist (out, height, forward), finger pitch, palm turn.
// Attack preparation and contact have their own clips and hand targets.
export const READY = {
  middle: {hand:[ .025,-.235,.262, .17,.19],drop:.071,pitch: 9,lift:.103,sign:'read'},
  short:  {hand:[ .086,-.297,.277,-.58,.46],drop:-.043,pitch: 6,lift:.046,sign:'soft'},
  seam:   {hand:[ .078,-.287,.269,-.48,.35],drop:-.021,pitch: 7,lift:.032,sign:'read',signal:.50},
  wing:   {hand:[ .047,-.348,.163,-.67,.05],drop:.011,pitch: 2,lift:.124,sign:'soft',signal:.81},
  line:   {hand:[ .016,-.307,.213,-.18,.12],drop:.031,pitch: 5,lift:.106,sign:'soft',signal:.49},
  block:  {hand:[ .013,-.093,.265,1.47,-.18],drop:.035,pitch: 3,lift:.052,sign:'read'},
  set:    {hand:[-.037,-.194,.262, .63,.32],drop:-.033,pitch: 3,lift:.050,sign:'cradle'},
  cover:  {hand:[ .032,-.338,.213,-.42,.15],drop:.038,pitch: 7,lift:.040,sign:'soft'},
  pass:   {hand:[ .034,-.274,.284,-.39,.73],drop:.012,pitch: 8,lift:.020,sign:'read'},
  dig:    {hand:[ .063,-.238,.339,-.24,.92],drop:.038,pitch:10,lift:.013,sign:'read'},
};
// A resting line of action before the server releases the ball. Relative
// to each shoulder: outside, height, reach, fingertip pitch, palm angle.
// The second wrist leads on the player's preferred side.
export const WAIT = {
  hip:   [[.068,-.432,.046,-1.50,.04],[.010,-.322,.064,-.96,-.14]],
  reset: [[.085,-.364,.127,-.98,.08],[-.049,-.229,.224,.12,.31]],
  open:  [[.114,-.354,.169,-.87,.20],[.076,-.270,.297,-.29,.54]],
  knees: [[.025,-.429,.108,-1.6,.05],[-.008,-.394,.225,-1.2,.24]],
  low:   [[.119,-.328,.256,-.61,.49],[.028,-.287,.328,-.28,.68]],
  clasp: [[-.075,-.315,.218,-.45,.21],[-.062,-.291,.244,-.38,.26]],
  one:   [[.044,-.408,.088,-1.4,.08],[.067,-.142,.254,.28,.12]],
  chest: [[-.010,-.247,.232,-.19,.18],[.040,-.121,.240,.58,.12]],
  loose: [[.060,-.435,.074,-1.42,.06],[.084,-.378,.120,-1.04,.11]],
  high:  [[.028,-.184,.256,.41,.14],[.061,-.052,.252,1.12,-.12]],
  up:    [[.068,-.319,.192,-.54,.21],[.076,-.082,.272,.81,.07]],
  wide:  [[.151,-.240,.204,.17,.18],[.136,-.144,.249,.54,.13]],
};
export const POSE = {
  hips:   { a: [HP, .176, .105, -.012, -.30, -.38, .87, -.88, -.10, -.34, 1, -.05, -.62, .34] },
  hips1:  { a: [HP, .176, .105, -.012, -.30, -.38, .87, -.88, -.10, -.34, 1, -.05, -.62, .34], b: [HP, .235, -.055, .030, .05, -1, .10, -1, 0, .1, .5, .2, -1, .45], roll: 3.5 },
  cross:  { a: [CH, -.070, -.150, .172, -.96, .20, -.10, .05, .12, -1, .75, -.95, .05, .28], b: [CH, -.060, -.186, .142, -.96, .28, .02, .05, .1, -1, .75, -.95, .05, .28] },
  head:   { a: [HD, .088, .060, -.170, -.86, .42, .05, -.05, .1, 1, 1, .20, .10, .30] },
  back:   { a: [HP, .060, .075, -.172, -.95, -.28, -.05, 0, .1, -1, .9, .1, -.75, .5] },
  sign:   { a: [HP, .035, .060, -.176, -.35, -.93, -.05, 0, .05, -1, .9, .1, -.75, .10], b: [KN, .012, .105, .072, -.20, -.80, .55, 0, -.55, -.83, .9, .15, -.30, .32], pitch: 15, drop: .035 },
  up:     { a: [CH, .195, .095, .235, .05, .99, .10, -.05, -.08, 1, .85, -.62, -.05, .16] },
  chest:  { a: [CH, .135, -.045, .255, -.10, .93, .35, -.62, .05, .78, .75, -.80, -.05, .22] },
  wide:   { a: [CH, .345, .020, .170, .25, .95, .15, -.15, -.05, .98, .7, -.75, -.3, .14] },
  high:   { a: [CH, .160, .235, .205, .05, .99, .15, -.05, -.12, .99, .9, -.35, .15, .12] },
  open:   { a: [HP, .285, .070, .300, .05, -.12, .98, -.42, .88, .10, .8, -.25, -.65, .22] },
  low:    { a: [HP, .165, .005, .345, -.15, -.42, .90, -.35, .86, .30, .75, -.2, -.7, .20] },
  knees:  { a: [KN, .010, .110, .074, -.22, -.80, .55, 0, -.55, -.83, .9, .15, -.30, .34], pitch: 25, drop: .055 },
  one:    { a: [KN, .010, .110, .074, -.22, -.80, .55, 0, -.55, -.83, .9, .15, -.30, .34], b: [HP, .240, -.045, .110, 0, -.93, .35, -1, 0, .15, .5, .2, -1, .5], pitch: 19, drop: .045, roll: -4 },
  clasp:  { a: [HP, .062, .010, .225, -.62, -.62, .48, -.75, .15, -.60, .85, -.05, -.60, .62] },
  loose:  { a: [HP, .245, -.060, .055, .05, -.98, .18, -1, 0, .15, .5, .2, -1, .42] },
  fist:   { a: [CH, .150, -.120, .235, -.25, .93, .22, -.85, -.05, -.45, .8, -.75, -.2, 1.35], b: [CH, .150, -.170, .215, -.25, .93, .22, -.85, -.05, -.45, .8, -.75, -.2, 1.35] },
  tie:    { a: [HD, .052, .085, -.195, -.42, .88, -.15, -.80, -.1, .55, 1, .35, .05, .55] },
  rub:    { a: [CH, .045, -.140, .235, -.35, .55, .75, -.95, -.1, .1, .8, -.7, -.1, .3], rub: 1 },
};
// f: feet while she just stands: together, 1 planted wide, 2 one foot forward; r: waiting for the ball (arms, crouch m, lean deg, turn deg, bounce m, per second, side to side deg, per second); w: while we serve; n: at the net; k: walking; j: legs in the air on a block
export const WAY = {
  ace:      { f: 1, r: ['open', .050, 9, -12, .016, 2.5, 0, 0], w: ['hips', 'fist', 'cross'], n: 'high', k: 'fist', j: { tuck: 22 } },
  setter:   { r: ['chest', -.055, -3, 15, .004, 1.1, 1.6, .55], w: ['sign', 'back', 'tie'], n: 'chest', k: 'back', j: { lift: 16 } },
  quick:    { f: 1, r: ['open', .042, 5, 6, .006, 1.1, 0, 0], w: ['open', 'up', 'fist'], n: 'up', k: 'open', j: { split: 16 } },
  lefty:    { f: 2, r: ['one', .010, 3, -20, 0, 0, 2.2, .35], w: ['hips1', 'head', 'cross'], n: 'chest', k: 'loose', j: { tuck: 8, split: 9 } },
  elegant:  { f: 2, r: ['clasp', -.030, 4, 10, .003, .9, 1.8, .45], w: ['clasp', 'back', 'tie'], n: 'wide', k: 'clasp', j: { lift: 24 } },
  tower:    { f: 1, r: ['knees', .015, 5, 0, .002, .5, 1.0, .3], w: ['up', 'hips', 'back'], n: 'high', k: 'loose', j: {} },
  libero:   { r: ['low', .125, 9, 0, .012, 3.4, 2.4, 1.3], w: ['knees', 'open', 'up'], n: 'up', k: 'open', j: {} },
  xia:      { f: 2, r: ['open', .035, 7, 14, .022, 1.9, 1.4, .95], w: ['hips1', 'head', 'open'], n: 'wide', k: 'head', j: { lift: 20 } },
  han:      { f: 1, r: ['loose', .005, 2, -8, 0, 0, .8, .22], w: ['cross', 'back', 'hips'], n: 'high', k: 'back', j: { tuck: 5 } },
  tang:     { f: 1, r: ['open', .030, 8, 16, .026, 3.1, 2.0, 1.55], w: ['back', 'head', 'fist'], n: 'up', k: 'hips1', j: { split: 14, tuck: 10 } },
  i_goggle: { r: ['chest', -.050, 0, -14, .003, .9, 1.4, .5], w: ['sign', 'rub', 'back'], n: 'chest', k: 'rub', j: { lift: 12 } },
  i_cannon: { f: 1, r: ['knees', .050, 7, 8, .008, 1.8, 0, 0], w: ['fist', 'cross', 'hips'], n: 'wide', k: 'fist', j: { tuck: 30 } },
  i_wall:   { f: 1, r: ['open', .010, 5, 0, .004, .7, 1.2, .3], w: ['up', 'cross', 'hips'], n: 'high', k: 'loose', j: {} },
  i_violet: { f: 2, r: ['one', .020, 2, 18, .002, .6, 1.6, .4], w: ['hips1', 'clasp', 'tie'], n: 'chest', k: 'hips1', j: { split: 18 } },
  i_wave:   { r: ['open', -.010, 6, -8, .030, 2.5, 0, 0], w: ['open', 'tie', 'head'], n: 'up', k: 'head', j: { lift: 26 } },
  i_giant:  { f: 1, r: ['clasp', -.075, 5, 0, .002, .4, 1.4, .25], w: ['back', 'head', 'hips'], n: 'wide', k: 'back', j: { tuck: 8 } },
  i_libero: { r: ['low', .100, 11, -10, .010, 2.2, 1.6, .9], w: ['clasp', 'knees', 'rub'], n: 'chest', k: 'clasp', j: {} },
  b_shadow: { r: ['loose', -.045, 3, 20, 0, 0, 1.2, .35], w: ['cross', 'sign', 'hips1'], n: 'chest', k: 'loose', j: { lift: 14 } },
  b_wave:   { f: 2, r: ['one', -.015, 0, -16, 0, 0, 3.6, .32], w: ['head', 'back', 'tie'], n: 'wide', k: 'head', j: { lift: 30 } },
  b_spark:  { f: 1, r: ['open', .070, 12, 10, .034, 3.3, 0, 0], w: ['open', 'fist', 'head'], n: 'up', k: 'open', j: { split: 28 } },
  b_violet: { f: 2, r: ['chest', -.035, 1, -18, .003, .8, 1.2, .4], w: ['cross', 'hips', 'hips1'], n: 'high', k: 'hips', j: { split: 14 } },
  b_cannon: { f: 1, r: ['knees', .030, 3, -6, .014, 2.1, 0, 0], w: ['fist', 'up', 'hips'], n: 'up', k: 'fist', j: { tuck: 24 } },
  b_wall:   { f: 1, r: ['open', .030, 8, 8, .010, 1.5, 0, 0], w: ['up', 'fist', 'cross'], n: 'high', k: 'loose', j: { split: 8 } },
  b_libero: { r: ['low', .110, 7, 12, .014, 2.8, 2.0, 1.1], w: ['clasp', 'knees', 'open'], n: 'chest', k: 'clasp', j: {} },
  c_shadow: { r: ['one', -.030, 4, 14, 0, 0, 1.0, .25], w: ['back', 'sign', 'cross'], n: 'chest', k: 'back', j: { lift: 18 } },
  c_queen:  { f: 1, r: ['loose', -.060, 0, -18, 0, 0, 1.6, .3], w: ['hips', 'cross', 'hips1'], n: 'high', k: 'hips', j: { tuck: 20 } },
  c_giant:  { f: 1, r: ['knees', .020, 7, 0, .002, .4, 1.5, .25], w: ['head', 'back', 'up'], n: 'wide', k: 'head', j: {} },
  c_goggle: { f: 2, r: ['chest', -.020, 6, 12, .004, 1.0, .9, .4], w: ['sign', 'clasp', 'hips1'], n: 'up', k: 'clasp', j: { tuck: 16 } },
  c_violet: { f: 1, r: ['open', .085, 13, -10, .012, 2.3, 0, 0], w: ['fist', 'hips', 'cross'], n: 'high', k: 'fist', j: { split: 22 } },
  c_spark:  { f: 2, r: ['clasp', -.015, 7, -14, .020, 2.0, 0, 0], w: ['cross', 'head', 'open'], n: 'wide', k: 'loose', j: { split: 12 } },
  c_libero: { r: ['low', .115, 10, 6, .008, 2.5, 2.2, 1.0], w: ['knees', 'tie', 'up'], n: 'up', k: 'rub', j: {} },
  t_chart:  { r: ['chest',-0.028,-4,12,0.004,1.3,1.6,0.33], w: ['sign','back','clasp'], n: 'chest', k: 'back', j: { lift: 16 } },
  t_wake:   { f: 1, r: ['open',0.063,9,-13,0.009,2.0,1,0.33], w: ['open','fist','up'], n: 'high', k: 'fist', j: { tuck: 18 } },
  t_reef:   { f: 1, r: ['knees',0.01,2,5,0.001,0.9,1.6,0.33], w: ['up','back','clasp'], n: 'wide', k: 'loose', j: { split: 9 } },
  t_sail:   { f: 1, r: ['one',0.024,6,-18,0.003,1.2,1,0.33], w: ['hips1','tie','sign'], n: 'chest', k: 'loose', j: { split: 19 } },
  t_rill:   { f: 1, r: ['clasp',-0.015,4,8,0.002,1.0,1.6,0.33], w: ['clasp','open','back'], n: 'up', k: 'clasp', j: { lift: 22 } },
  t_bank:   { f: 1, r: ['open',0.036,8,6,0.005,1.4,1.6,0.33], w: ['up','open','hips'], n: 'up', k: 'loose', j: { split: 24 } },
  t_pearl:  { r: ['low',0.122,12,-8,0.017,3.2,1,0.8], w: ['knees','open','up'], n: 'up', k: 'open', j: { split: 9 } },
  r_tempo:  { r: ['one',-0.045,-4,-9,0.006,1.6,1,0.33], w: ['sign','chest','back'], n: 'chest', k: 'back', j: { lift: 17 } },
  r_brass:  { f: 1, r: ['open',0.049,13,-12,0.007,1.7,1,0.33], w: ['hips','cross','fist'], n: 'high', k: 'fist', j: { tuck: 23 } },
  r_sync:   { f: 2, r: ['loose',0.005,4,18,0.001,0.8,1.6,0.33], w: ['open','up','hips1'], n: 'up', k: 'open', j: { split: 27 } },
  r_echo:   { f: 1, r: ['clasp',-0.023,5,-16,0.003,1.2,1,0.33], w: ['back','tie','open'], n: 'chest', k: 'clasp', j: { tuck: 17 } },
  r_swing:  { f: 2, r: ['one',0.016,8,18,0.002,1.0,1.6,0.33], w: ['hips1','open','up'], n: 'wide', k: 'loose', j: { lift: 28 } },
  r_bass:   { f: 1, r: ['knees',0.03,7,-4,0.004,1.3,1,0.33], w: ['back','sign','up'], n: 'high', k: 'back', j: { split: 7 } },
  r_click:  { r: ['low',0.103,8,7,0.014,2.8,1.6,0.8], w: ['knees','open','hips1'], n: 'up', k: 'loose', j: { split: 12 } },
  p_stem:   { r: ['chest',-0.026,-2,13,0.004,1.2,1.6,0.33], w: ['back','cross','sign'], n: 'chest', k: 'back', j: { lift: 15 } },
  p_ridge:  { f: 1, r: ['open',0.052,10,-8,0.007,1.8,1,0.33], w: ['fist','hips','up'], n: 'wide', k: 'fist', j: { tuck: 26 } },
  p_ash:    { f: 1, r: ['one',-0.021,3,8,0.003,1.1,1.6,0.33], w: ['back','head','up'], n: 'high', k: 'loose', j: { lift: 8 } },
  p_peak:   { f: 2, r: ['open',0.038,12,16,0.005,1.5,1.6,0.33], w: ['hips','fist','cross'], n: 'high', k: 'fist', j: { split: 19 } },
  p_leaf:   { f: 1, r: ['knees',0.01,5,8,0.001,0.9,1.6,0.33], w: ['open','clasp','back'], n: 'chest', k: 'clasp', j: { tuck: 18 } },
  p_grove:  { f: 1, r: ['clasp',0.015,3,-12,0.002,1.0,1,0.33], w: ['cross','hips','up'], n: 'wide', k: 'loose', j: { split: 15 } },
  p_moss:   { r: ['low',0.112,9,15,0.016,3.0,1.6,0.8], w: ['open','knees','clasp'], n: 'up', k: 'rub', j: { split: 8 } },
  f_lens:   { r: ['one',-0.027,-1,-6,0.004,1.3,1,0.33], w: ['sign','hips1','back'], n: 'chest', k: 'back', j: { lift: 17 } },
  f_dawn:   { f: 1, r: ['open',0.041,7,-15,0.006,1.6,1,0.33], w: ['hips1','up','tie'], n: 'high', k: 'loose', j: { tuck: 26 } },
  f_arc:    { f: 1, r: ['knees',0.024,8,6,0.003,1.2,1.6,0.33], w: ['open','fist','up'], n: 'wide', k: 'open', j: { split: 25 } },
  f_glint:  { f: 1, r: ['open',0.057,12,-12,0.008,1.9,1,0.33], w: ['cross','hips','fist'], n: 'high', k: 'fist', j: { tuck: 25 } },
  f_prism:  { f: 2, r: ['clasp',-0.011,6,10,0.002,0.9,1.6,0.33], w: ['tie','open','hips1'], n: 'chest', k: 'clasp', j: { lift: 23 } },
  f_halo:   { f: 1, r: ['one',-0.014,4,7,0.002,1.0,1.6,0.33], w: ['up','sign','head'], n: 'high', k: 'loose', j: { split: 10 } },
  f_lux:    { r: ['low',0.101,12,-12,0.014,2.8,1,0.8], w: ['open','up','knees'], n: 'up', k: 'rub', j: { lift: 14 } },
};

// Between plays: preferred impulse, two alternatives and seconds between
// starts. The player keeps her own clock across changes of ball ownership.
// These modulate the existing stance, not the match or the animation queue.
export const RHYTHM = {
  ace:      ['roll',    'dip',     'loose',   3.34],
  setter:   ['look',    'fingers', 'rock',    3.67],
  quick:    ['dip',     'loose',   'look',    2.87],
  lefty:    ['loose',   'neck',    'roll',    4.12],
  elegant:  ['exhale',  'fingers', 'neck',    4.51],
  tower:    ['neck',    'rock',    'exhale',  4.64],
  libero:   ['rock',    'dip',     'look',    2.79],
  xia:      ['loose',   'dip',     'exhale',  3.15],
  han:      ['roll',    'exhale',  'neck',    4.33],
  tang:     ['dip',     'look',    'fingers', 2.68],
  i_goggle: ['fingers', 'look',    'neck',    3.71],
  i_cannon: ['roll',    'rock',    'dip',     3.58],
  i_wall:   ['rock',    'roll',    'fingers', 3.97],
  i_violet: ['neck',    'loose',   'look',    4.22],
  i_wave:   ['dip',     'roll',    'rock',    3.05],
  i_giant:  ['exhale',  'neck',    'roll',    4.76],
  i_libero: ['fingers', 'rock',    'exhale',  3.28],
  b_shadow: ['look',    'roll',    'exhale',  3.84],
  b_wave:   ['neck',    'exhale',  'loose',   4.47],
  b_spark:  ['dip',     'fingers', 'roll',    2.59],
  b_violet: ['loose',   'look',    'neck',    3.99],
  b_cannon: ['rock',    'loose',   'dip',     2.99],
  b_wall:   ['roll',    'fingers', 'look',    3.19],
  b_libero: ['rock',    'exhale',  'fingers', 3.07],
  c_shadow: ['look',    'neck',    'fingers', 4.17],
  c_queen:  ['exhale',  'roll',    'look',    4.56],
  c_giant:  ['rock',    'neck',    'loose',   4.38],
  c_goggle: ['fingers', 'exhale',  'look',    3.63],
  c_violet: ['roll',    'loose',   'rock',    3.41],
  c_spark:  ['loose',   'rock',    'fingers', 3.52],
  c_libero: ['look',    'dip',     'rock',    2.94],
  t_chart:  ['look','fingers','exhale',4.12],
  t_wake:   ['roll','dip','rock',3.04],
  t_reef:   ['neck','look','exhale',4.4],
  t_sail:   ['fingers','roll','look',3.61],
  t_rill:   ['exhale','loose','dip',3.98],
  t_bank:   ['rock','roll','fingers',2.82],
  t_pearl:  ['dip','look','loose',2.66],
  r_tempo:  ['fingers','look','rock',3.63],
  r_brass:  ['roll','neck','exhale',3.21],
  r_sync:   ['rock','dip','fingers',2.63],
  r_echo:   ['exhale','look','neck',4.22],
  r_swing:  ['loose','rock','dip',2.94],
  r_bass:   ['neck','roll','look',4.31],
  r_click:  ['dip','fingers','roll',2.51],
  p_stem:   ['look','exhale','neck',4.61],
  p_ridge:  ['roll','rock','dip',3.26],
  p_ash:    ['exhale','neck','fingers',4.65],
  p_peak:   ['dip','roll','neck',3.53],
  p_leaf:   ['loose','exhale','look',3.74],
  p_grove:  ['roll','fingers','loose',3.9],
  p_moss:   ['look','dip','exhale',3.46],
  f_lens:   ['look','fingers','neck',4.1],
  f_dawn:   ['fingers','exhale','roll',3.58],
  f_arc:    ['rock','fingers','loose',2.75],
  f_glint:  ['neck','dip','roll',3.96],
  f_prism:  ['exhale','fingers','loose',4.05],
  f_halo:   ['loose','look','neck',4.49],
  f_lux:    ['dip','rock','look',2.76],
};
const LENGTH = {roll:1.65, dip:1.35, look:1.42, loose:1.56, fingers:1.62, neck:2.04, exhale:2.25, rock:2.14};
export function restBeat(key, t, seed) {
  const choices=RHYTHM[key];
  if (!choices) return;
  const period=choices[3], phase=t/period + (period*17.41+seed*.63)%1;
  const n=Math.floor(phase);
  // No frame counters or draws from the gameplay/expressions random stream.
  const bits=Math.imul(n+Math.round(period*100),0x9e3779b1)>>>0;
  const kind=choices[n%2 ? 1+((bits>>>29)&1) : 0];
  const len=Math.min(period*.80,LENGTH[kind]*(.76+.06*period+((bits>>>8)&15)*.011));
  const u=((phase-n)*period-(period-len)*(.08+.80*(bits&255)/255))/len;
  if (u<=0 || u>=1) return;
  return {kind,u,side:(bits&0x10000)?1:-1,amount:.8+((bits>>>20)&15)*.02};
}
kin(READY, WAIT, POSE, WAY, RHYTHM);
