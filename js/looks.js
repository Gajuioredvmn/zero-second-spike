// What everybody looks like: hair, eyes, skin, features, clothes. Drawing happens in figure.js.
import * as THREE from './vendor/three.module.min.js';
import { TEAMS, PLAYERS, byTeam } from './config.js';
import {savedEdit,sculpt} from './sculpt.js';

// hair: [base, tips, light, hair tie / ribbon / glasses, a dyed strand]  root: where along a lock the tip colour takes over  eye: [dark, middle, glow]
// The outline, eyelid and brow are designed together. Widths and iris
// are percentages, tilt in 1/100 radian, the sculpt offsets in mm.
// eyeH is the final vertical change, independent of the horizontal one.
// Lower lid depth, upper arch, brow peak and mouth slant are independent.
function face([lid,arc,peak,crook],w,jaw,chin,cheek, eye,eyeH,tilt,gap,eyeY,iris, brow,arch,tail,stroke, nose,mw,my,lip, dotX=0,dotY=0,freckles=0) {
  return {
    lid:lid*.00092,arc:arc*.00081,peak:peak*.045,crook:crook*.00074,
    w:w/100,jaw:jaw/100,chin:chin/1000,cheek:cheek/1000,
    eye:eye/100,eyeH:(eyeH-eye)/100,tilt:tilt/100,gap:gap/1000,eyeY:eyeY/1000,iris:iris/100,
    brow:brow/1000,arch:arch/1000,tail:tail/1000,stroke:stroke/100,
    nose:nose/1000,mw:mw/100,my:my/1000,lip:lip/1000,
    mark:[dotX/1000,1.575+dotY/1000,Math.sign(Math.abs(dotX)),freckles]
  };
}

export const LOOKS = {
  ace: { style: 'ace', skin: '#fbdcc8', hair: ['#38241f', '#5c392e', '#b98f78', '#e2352c'], root: [0.25, 1], eye: ['#3a2116', '#9a5a2c', '#ffca78'], shape: face([1,0,2,-1], 2,3,3,1, 14,0,10,-1,0,101, 0,2,2,16, 2,10,0,-1), line: .03, chestDepth: 0.036, build: .35, sleeve: [-1, .372, .545] },
  setter: { style: 'setter', skin: '#fde3d3', hair: ['#222738', '#313d5a', '#8ea0c8', '#e9c25a', '#4a6fa8'], root: [0.25, 1], eye: ['#142450', '#3d6fc8', '#9fe0ff'], shape: face([-3,1,-1,0], 2,7,-3,3, 6,24,-2,0,-1,109, 2,-1,-1,4, -1,-7,1,0), chestDepth: 0.013, build: -.1 },
  quick: { style: 'quick', skin: '#fbd9c0', hair: ['#85563a', '#b9855c', '#f0cfa8', '#ffc400'], root: [0.25, 1], eye: ['#5a2a10', '#d08a28', '#ffe48f'], shape: face([-1,-1,-2,1], 4,6,-5,4, 13,26,1,1,-2,111, 0,1,0,10, 0,5,0,2), chestDepth: 0.009, build: -.25 },
  lefty: { style: 'lefty', skin: '#fce0d0', hair: ['#86786b', '#b7a797', '#efe3d2', '#5a4a8c'], root: [0.25, 1], eye: ['#2f3420', '#7b8a4c', '#dbe8a0'], shape: face([2,-2,1,-2], -3,-4,5,-1, 15,-7,-2,2,1,98, 1,2,-2,2, 3,3,1,1,-60,-21), browc: '#8f7a62', chestDepth: 0.022, build: 0, sleeve: [1, .372, .545] },
  elegant: { style: 'elegant', skin: '#fde4d8', hair: ['#1a191f', '#2b2b38', '#8c8ca6', '#3fa2ff'], root: [0.25, 1], eye: ['#241a30', '#6a4a72', '#d3a8d8'], shape: face([3,-2,3,0], -4,-4,6,0, 11,-8,8,0,0,103, 3,3,0,0, 3,-10,1,0), lash: '#1c1420', line: .05, lashw: .08, chestDepth: 0.030, build: -.15 },
  tower: { style: 'tower', skin: '#fbe2d4', hair: ['#868c98', '#b8bec8', '#f6f8fc', '#ffffff'], root: [0.25, 1], eye: ['#26303e', '#6a7f9c', '#c9dcf2'], shape: face([1,3,-2,-1], -2,4,5,-2, 3,11,-5,-2,3,103, 0,-2,-3,12, 1,-6,-1,-1), browc: '#7c8698', chestDepth: 0.019, build: .75 },
  libero: { style: 'libero', skin: '#fcdac6', hair: ['#472226', '#73403c', '#d6a094', '#fbfaf6'], root: [0.25, 1], eye: ['#4a1512', '#b4452f', '#ffb48a'], shape: face([-3,-2,-1,2], 6,5,-6,5, 6,32,-4,0,-1,114, 1,4,1,7, -2,1,1,2), chestDepth: 0.006, build: -.35 },
  i_goggle: { style: 'goggle', skin: '#fce0cf', hair: ['#2c2320', '#483931', '#a58c7a', '#24262e'], root: [0.25, 1], eye: ['#12343a', '#2f8a90', '#a3ecdf'], shape: face([-2,2,-2,0], 3,-1,-2,2, 4,18,-5,1,-1,107, 1,-2,-1,6, 0,-9,1,0), chestDepth: 0.011, build: -.1 },
  i_cannon: { style: 'cannon', skin: '#d9a07a', hair: ['#1c191b', '#2d282b', '#8a8085', '#ffc21a'], root: [0.25, 1], eye: ['#3a1d08', '#a8661c', '#ffd070'], shape: face([0,-2,3,3], 5,9,2,0, 16,4,11,0,0,99, 0,3,4,17, 2,16,-1,2), line: .05, chestDepth: 0.049, build: .7, sleeve: [2, .400, .545] },
  i_wall: { style: 'wall', skin: '#ecc09c', hair: ['#1a181c', '#2d2b32', '#8f8c9c', '#ffc21a', '#a87a34'], root: [0.25, 1], eye: ['#2a1c10', '#8a6434', '#f2cc88'], shape: face([2,-3,-2,-1], -1,3,4,-2, 6,-6,13,-3,1,97, -2,-1,4,12, 3,3,0,0), line: .05, chestDepth: 0.033, build: 1 },
  i_violet: { style: 'halfup', skin: '#fbddca', hair: ['#463529', '#6f5748', '#c9ab94', '#ffc21a'], root: [0.25, 1], eye: ['#2c1c10', '#7a5a30', '#e6c98a'], shape: face([-2,3,2,-1], -1,5,1,2, 10,12,-9,3,0,109, 2,3,-4,2, 0,-3,-2,1,57,-25), chestDepth: 0.024, build: .2 },
  i_wave: { style: 'wave', skin: '#fbdcc4', hair: ['#785a3e', '#ad8d6b', '#efdabb', '#24262c'], root: [0.25, 1], eye: ['#4a2c0c', '#b98330', '#ffe39c'], shape: face([1,2,-1,0], 1,1,2,1, 16,4,-7,2,0,108, 3,4,-2,0, 1,-9,1,2), chestDepth: 0.018, build: .1 },
  i_giant: { style: 'giant', skin: '#dda57c', hair: ['#1b2623', '#30463f', '#90b2a5', '#ffc21a'], root: [0.25, 1], eye: ['#102c2a', '#2f7f74', '#a6f0d2'], shape: face([3,-2,-3,-1], 4,10,6,-1, 5,-9,3,-1,2,102, 0,-2,0,14, 3,2,-2,-1), chestDepth: 0.019, build: .9 },
  i_libero: { style: 'shortpony', skin: '#f9d6bc', hair: ['#28282e', '#454550', '#a6a6b6', '#ffc21a'], root: [0.25, 1], eye: ['#1c2430', '#4a6280', '#b8d6ee'], shape: face([1,-2,3,-2], 2,1,-4,3, 6,20,8,-2,-2,103, -1,1,3,15, -1,9,1,1), chestDepth: 0.008, build: -.3 },
  b_shadow: { style: 'shadow', skin: '#fdeae2', hair: ['#171b27', '#2b354b', '#8a9cc6', '#d9ff3a'], root: [0.25, 1], eye: ['#1c3a58', '#6fb0e0', '#e0f6ff'], shape: face([2,1,-3,0], -2,-5,4,-1, 13,-11,4,1,2,101, 1,-2,-1,3, 3,-7,2,-1), chestDepth: 0.010, build: -.1 },
  b_wave: { style: 'longwave', skin: '#fce1d0', hair: ['#66433a', '#986c5e', '#e4bfae', '#d9ff3a'], root: [0.25, 1], eye: ['#17392a', '#3f9068', '#b6f0c4'], shape: face([3,3,2,-2], 0,1,3,2, 15,1,-9,0,1,105, 3,2,-3,4, 1,0,0,2), lashw: .06, chestDepth: 0.021, build: 0 },
  b_spark: { style: 'spark', skin: '#f3c8a2', hair: ['#54442f', '#dcc592', '#fff3d2', '#d9ff3a'], root: [0.08, 0.62], eye: ['#2a4408', '#8fc41c', '#ecff9a'], shape: face([-1,0,-1,3], -1,-3,0,-1, 9,10,15,-2,0,97, 2,3,5,14, 1,19,0,2,0,0,1), browc: '#8a6a22', line: .05, chestDepth: 0.014, build: .1 },
  b_violet: { style: 'violet', skin: '#fbe6e0', hair: ['#383046', '#5a4e72', '#bbacda', '#d9ff3a'], root: [0.25, 1], eye: ['#2a1450', '#7d4bd8', '#e3b8ff'], shape: face([3,-2,1,-1], -4,-2,7,-2, 14,-9,11,1,2,101, 0,2,2,1, 3,-3,-1,0), line: .05, lashw: .06, chestDepth: 0.028, build: .05 },
  b_cannon: { style: 'twin', skin: '#fbd8c4', hair: ['#67434d', '#9e6e7a', '#eac3cd', '#d9ff3a'], root: [0.25, 1], eye: ['#4a1428', '#b03a62', '#ffa8c0'], shape: face([-3,0,3,0], 5,-1,-1,2, 17,18,9,-2,-1,111, 0,-1,-2,9, -1,-6,-1,1), chestDepth: 0.038, build: .25 },
  b_wall: { style: 'crop', skin: '#f2caa6', hair: ['#1d222e', '#343d50', '#91a0bd', '#d9ff3a', '#3a7f8d'], root: [0.25, 1], eye: ['#182238', '#3c62b0', '#a8d0ff'], shape: face([0,-3,-2,2], 3,9,3,0, 16,9,9,-2,-2,97, 1,-2,2,14, 1,10,-2,-1), chestDepth: 0.043, build: .8 },
  b_libero: { style: 'odango', skin: '#fcdfc8', hair: ['#584231', '#84664d', '#dcbd9e', '#6a35e8'], root: [0.25, 1], eye: ['#3c2008', '#94601c', '#ffd98a'], shape: face([-1,2,-1,-1], 1,0,-6,4, 5,30,-4,3,1,113, 3,4,-4,5, -2,-7,-1,2), chestDepth: 0.005, build: -.4 },
  c_shadow: { style: 'inkbob', skin: '#fae8e4', hair: ['#19171f', '#2d2939', '#908aac', '#ffd36b', '#66578a'], root: [0.25, 1], eye: ['#2a2e3a', '#79839a', '#dfe6f4'], shape: face([1,-3,-1,0], -3,-1,6,-1, 5,-6,4,-1,0,98, -1,-2,1,5, 2,-9,0,0), line: .03, chestDepth: 0.014, build: -.1 },
  c_queen: { style: 'queen', skin: '#fde2d6', hair: ['#3a161e', '#6f2c38', '#d6929a', '#ffcf5a'], root: [0.25, 1], eye: ['#5a2c06', '#d8952a', '#fff0a4'], shape: face([2,2,3,3], -1,-2,6,-2, 17,1,14,-2,1,101, 2,4,4,10, 2,7,-1,1,33,-62), lash: '#26060e', line: .07, lashw: .10, chestDepth: 0.047, build: .45 },
  c_giant: { style: 'cloud', skin: '#fdeae0', hair: ['#949fae', '#cfd7e1', '#ffffff', '#ffd36b'], root: [0.25, 1], eye: ['#1c4450', '#58a8b8', '#d0f6fa'], shape: face([3,2,-3,-2], 4,3,0,4, 13,-7,-8,3,1,106, 0,3,-4,1, 0,-4,-1,0), browc: '#7f9dae', chestDepth: 0.035, build: .85 },
  c_goggle: { style: 'neat', skin: '#fbdfce', hair: ['#16201e', '#2c3d39', '#8caaa1', '#e8c060'], root: [0.25, 1], eye: ['#1c2a1c', '#5c7a4c', '#cfe6a8'], shape: face([-1,0,1,0], -2,1,5,0, 9,1,5,0,0,100, 2,1,0,8, 3,3,2,1), chestDepth: 0.017, build: .15 },
  c_violet: { style: 'samurai', skin: '#f6d2ba', hair: ['#21191f', '#43323c', '#a8909e', '#ffd36b'], root: [0.25, 1], eye: ['#4a0c14', '#b8283a', '#ff9c94'], shape: face([3,-1,-2,0], 2,3,2,-2, 7,-4,12,0,1,99, 1,-1,3,14, 2,0,0,-1), line: .05, chestDepth: 0.027, build: .35, sleeve: [2, .400, .545] },
  c_spark: { style: 'slick', skin: '#f4cfae', hair: ['#595045', '#897e6e', '#dcd1bd', '#ffd36b'], root: [0.25, 1], eye: ['#2a2420', '#766454', '#e2cdb4'], shape: face([-1,-2,-2,3], -2,4,2,0, 10,12,7,1,0,105, -1,1,2,16, 1,11,1,1), browc: '#6b6052', chestDepth: 0.040, build: .5 },
  c_libero: { style: 'tuck', skin: '#fce0d2', hair: ['#432e38', '#6e4d5a', '#cfa8b8', '#ffd36b'], root: [0.25, 1], eye: ['#3a1230', '#9c3a80', '#ffb0e4'], shape: face([-3,0,3,-2], 1,-4,-4,4, 13,25,-4,2,-2,108, 2,-1,-3,4, -1,-2,1,2), chestDepth: 0.009, build: -.35 },
  xia: { style: 'halfbun', skin: '#fbdac4', hair: ['#5a3c2e', '#8a6248', '#d8b491', '#58c4ea'], root: [0.25, 1], eye: ['#0f3a46', '#2f97ac', '#b0f2f6'], shape: face([-3,2,2,1], 1,-2,-2,2, 17,18,-6,2,2,106, 2,3,0,6, -1,8,0,1), chestDepth: 0.027, build: -.05 },
  han: { style: 'braidtail', skin: '#edc3a0', hair: ['#141b1a', '#25322f', '#84a096', '#ffffff'], root: [0.25, 1], eye: ['#12261c', '#3f8560', '#b8eecb'], shape: face([3,0,2,0], 0,9,4,-1, 6,-7,12,-1,2,98, -1,2,3,14, 3,11,1,-1), line: .05, chestDepth: 0.040, build: .8, sleeve: [2, .400, .545] },
  tang: { style: 'sidetail', skin: '#fde0d3', hair: ['#643834', '#9a5e54', '#e4b4a4', '#ff5f7e'], root: [0.25, 1], eye: ['#48182e', '#b84c78', '#ffbcd2'], shape: face([-1,2,-3,-2], 1,-4,-3,3, 8,24,10,-1,-1,109, 0,4,2,3, 0,-2,1,2), chestDepth: 0.022, build: -.2 },
  t_chart: { style: 't_chart', skin: '#fae1ce', hair: ['#242538', '#464a63', '#a0b0d1', '#77eed2'], root: [.25, 1], eye: ['#143036', '#287e80', '#9ce9dc'], shape: face([0,2,-2,-1], -1,-2,1,2, 15,2,-8,2,-1,110, 2,-2,-3,3, 1,-6,2,1,-54,-26), line: .012, chestDepth: .015, build: -.04 },
  t_wake: { style: 't_wake', skin: '#edba94', hair: ['#412728', '#81493b', '#d89772', '#f1cd60'], root: [.25, 1], eye: ['#462017', '#b0591a', '#ffd97e'], shape: face([2,-3,3,3], 4,6,5,0, 13,-8,13,-3,2,98, 0,3,5,16, 3,17,-1,1), line: .004, chestDepth: .033, build: .53, sleeve: [1, .392, .545] },
  t_reef: { style: 't_reef', skin: '#f9d9c6', hair: ['#313634', '#656152', '#a9ae93', '#c9f5db'], root: [.25, 1], eye: ['#2b351e', '#708047', '#d4eb84'], shape: face([-1,2,-3,1], 4,8,4,3, -1,6,-5,0,-1,103, 4,2,-2,4, 1,-1,-2,-1), line: .028, chestDepth: .022, build: .57, sleeve: [-1, .392, .545] },
  t_sail: { style: 't_sail', skin: '#f9d1b7', hair: ['#75412c', '#a26542', '#f3b87e', '#2e3c5a'], root: [.25, 1], eye: ['#271d47', '#715794', '#f3c5ff'], shape: face([-1,2,-1,2], -4,-5,5,-1, 14,5,11,1,1,107, 2,4,1,7, 3,-9,0,0), line: .02, chestDepth: .027, build: .23 },
  t_rill: { style: 't_rill', skin: '#fbe0d2', hair: ['#372331', '#684158', '#c69395', '#fde8ec'], root: [.25, 1], eye: ['#4a1427', '#aa394b', '#ffada5'], shape: face([-3,3,1,1], 3,3,-3,4, 12,24,-10,2,1,111, 1,3,-4,2, -1,-8,1,2), line: .02, chestDepth: .02, build: -.06, sleeve: [2, .392, .545] },
  t_bank: { style: 't_bank', skin: '#e7b491', hair: ['#242123', '#403439', '#b59f92', '#4addcb'], root: [.25, 1], eye: ['#321e18', '#865033', '#f1b578'], shape: face([1,0,3,-3], -2,8,1,1, 3,18,9,-2,-1,96, -1,0,3,17, 2,14,-1,1,0,0,1), line: .012, chestDepth: .015, build: .05 },
  t_pearl: { style: 't_pearl', skin: '#fadbc0', hair: ['#805c42', '#b89065', '#f6dbb2', '#14295c'], root: [.25, 1], eye: ['#123229', '#397c54', '#9afaac'], shape: face([-2,2,-3,-1], 5,-3,-3,2, 16,22,6,-1,-2,108, 1,3,-2,7, 0,-7,1,-1), line: .004, chestDepth: .009, build: -.33, sleeve: [2, .392, .545] },
  r_tempo: { style: 'r_tempo', skin: '#fce0cc', hair: ['#322331', '#613845', '#c58781', '#ffc475'], root: [.25, 1], eye: ['#381635', '#8d4181', '#e2a5d0'], shape: face([3,1,-3,-3], -2,-2,1,-2, 17,-9,12,-2,1,100, -2,4,3,8, 1,5,1,2,57,-26), line: .02, chestDepth: .017, build: -.06, sleeve: [1, .392, .545] },
  r_brass: { style: 'r_brass', skin: '#d39773', hair: ['#1b1920', '#403339', '#a1868f', '#f1795b'], root: [.25, 1], eye: ['#462017', '#b0591a', '#ffd97e'], shape: face([1,2,1,3], 4,10,4,-1, 6,-2,6,-2,2,95, 1,2,2,18, 3,18,-2,1), line: .012, chestDepth: .035, build: .6, sleeve: [2, .392, .545] },
  r_sync: { style: 'r_sync', skin: '#fae1d0', hair: ['#7b4645', '#b66a62', '#f6b69e', '#301e33'], root: [.25, 1], eye: ['#502710', '#cf8230', '#ffe8a4'], shape: face([-3,-1,-1,-1], 2,6,-4,4, 7,28,9,0,-2,106, 2,3,3,10, -2,5,-1,2), line: .02, chestDepth: .013, build: -.2 },
  r_echo: { style: 'r_echo', skin: '#f4c8a5', hair: ['#453027', '#78543e', '#d1a679', '#ffd592'], root: [.25, 1], eye: ['#143036', '#287e80', '#9ce9dc'], shape: face([-2,2,-2,0], -3,-2,5,2, 3,9,-10,3,2,108, 3,-1,-4,4, 2,-7,1,-1), line: .028, chestDepth: .029, build: .26, sleeve: [-1, .392, .545] },
  r_swing: { style: 'r_swing', skin: '#fbd3be', hair: ['#3b2120', '#7e3324', '#ef9471', '#ffefcb'], root: [.25, 1], eye: ['#441d12', '#9e4027', '#f6a36b'], shape: face([-3,-1,2,3], 2,-4,-2,2, 17,13,-6,2,0,112, 0,4,1,1, 0,17,0,2), line: .012, chestDepth: .018, build: -.09 },
  r_bass: { style: 'r_bass', skin: '#e6b896', hair: ['#493d41', '#7d6966', '#c9ad96', '#ef9564'], root: [.25, 1], eye: ['#263445', '#567086', '#b2ddef'], shape: face([3,-3,-2,-2], -1,4,7,-2, 12,-16,6,0,2,97, -1,-2,1,14, 3,-1,-2,-1), line: .012, chestDepth: .029, build: .71, sleeve: [1, .392, .545] },
  r_click: { style: 'r_click', skin: '#fbd7be', hair: ['#252234', '#443345', '#947997', '#fc6230'], root: [.25, 1], eye: ['#4a1427', '#aa394b', '#ffada5'], shape: face([1,-1,3,2], 3,-1,-3,3, 12,23,14,-2,-1,102, 0,1,4,13, 0,9,2,1), line: .028, chestDepth: .008, build: -.31 },
  p_stem: { style: 'p_stem', skin: '#f5d3bf', hair: ['#1d2530', '#2f3d48', '#919eac', '#f4d077'], root: [.25, 1], eye: ['#2b351e', '#708047', '#d4eb84'], shape: face([3,-2,-2,-1], -3,4,6,-2, 3,-6,2,1,1,101, -1,2,2,11, 3,1,-2,0), line: .012, chestDepth: .025, build: .12 },
  p_ridge: { style: 'p_ridge', skin: '#e7ac83', hair: ['#5f3722', '#a36236', '#e4b67a', '#204633'], root: [.25, 1], eye: ['#0d2a25', '#327563', '#91d9be'], shape: face([0,1,3,-3], 5,7,-2,2, 13,10,7,-1,-2,103, 1,3,3,14, 1,17,0,2,0,0,1), line: .02, chestDepth: .039, build: .61, sleeve: [1, .392, .545] },
  p_ash: { style: 'p_ash', skin: '#fde0ca', hair: ['#86765b', '#bba17d', '#fae6bf', '#ce9e49'], root: [.25, 1], eye: ['#321e18', '#865033', '#f1b578'], shape: face([2,2,2,0], -4,-2,6,1, 12,-4,-12,2,3,109, 2,4,-4,0, 2,-9,0,-1), line: .004, chestDepth: .021, build: .76 },
  p_peak: { style: 'p_peak', skin: '#e6b28d', hair: ['#2a201d', '#54372d', '#b88564', '#fef1cb'], root: [.25, 1], eye: ['#332112', '#b07b22', '#ffd25b'], shape: face([3,1,-1,2], 2,7,5,-2, 6,-10,13,-2,2,96, -2,-1,4,19, 3,9,-2,-1), line: .012, chestDepth: .037, build: .79, sleeve: [-1, .392, .545] },
  p_leaf: { style: 'p_leaf', skin: '#f8cfb2', hair: ['#292b2b', '#4e5343', '#9d9d84', '#98cea5'], root: [.25, 1], eye: ['#123229', '#397c54', '#9afaac'], shape: face([-2,-1,1,-1], 4,6,-4,4, 8,26,-7,1,-2,112, 2,2,-3,9, -1,2,0,1), line: .02, chestDepth: .024, build: .13, sleeve: [2, .392, .545] },
  p_grove: { style: 'p_grove', skin: '#edbe95', hair: ['#49302a', '#7d4f36', '#c69866', '#f2c652'], root: [.25, 1], eye: ['#351916', '#703b23', '#d69a69'], shape: face([-2,-1,3,3], -1,0,2,-2, 16,7,5,3,0,96, 1,-3,0,14, 2,15,1,1), line: .004, chestDepth: .028, build: .45 },
  p_moss: { style: 'p_moss', skin: '#fadcce', hair: ['#473239', '#734e53', '#cd9b82', '#e2cd6d'], root: [.25, 1], eye: ['#502710', '#cf8230', '#ffe8a4'], shape: face([-3,-2,-2,1], 3,3,0,3, 6,11,-7,-2,-1,104, 1,2,-3,7, 0,-8,0,0,0,0,1), line: .012, chestDepth: .012, build: -.13, sleeve: [1, .392, .545] },
  f_lens: { style: 'f_lens', skin: '#f9dbcb', hair: ['#313144', '#4c5473', '#9da8cf', '#e193d4'], root: [.25, 1], eye: ['#142849', '#476fb7', '#b8e8ff'], shape: face([-1,-1,-2,-1], 3,-3,1,0, 5,21,4,0,-1,105, 3,2,1,7, 1,-6,0,0), line: .02, chestDepth: .019, build: -.07 },
  f_dawn: { style: 'f_dawn', skin: '#f5c8ac', hair: ['#592935', '#a14c5d', '#e9958f', '#fff0b5'], root: [.25, 1], eye: ['#461c26', '#88374b', '#f69596'], shape: face([0,-3,2,2], -3,4,3,1, 15,-4,11,-1,-1,99, -1,1,3,15, 2,9,0,1,-34,-66), line: .012, chestDepth: .03, build: .33, sleeve: [-1, .392, .545] },
  f_arc: { style: 'f_arc', skin: '#fbe1ce', hair: ['#927261', '#c99776', '#f8d9bd', '#1446af'], root: [.25, 1], eye: ['#143036', '#287e80', '#9ce9dc'], shape: face([-2,-1,1,3], 6,7,-1,1, 15,15,-5,2,-1,108, 1,3,-2,9, -1,17,1,2), line: .02, chestDepth: .014, build: .16 },
  f_glint: { style: 'f_glint', skin: '#e8b894', hair: ['#161720', '#282742', '#8784ad', '#94d6fb'], root: [.25, 1], eye: ['#2c2645', '#7866a9', '#c8c6ff'], shape: face([1,1,3,-3], -4,-2,6,-1, 8,-3,13,-1,2,98, 0,4,2,11, 3,3,-1,-1), line: .004, chestDepth: .034, build: .59, sleeve: [2, .392, .545] },
  f_prism: { style: 'f_prism', skin: '#fbdac1', hair: ['#242431', '#454361', '#918b9d', '#e89abd'], root: [.25, 1], eye: ['#263445', '#567086', '#b2ddef'], shape: face([-1,-3,-1,1], 1,3,-3,3, 15,11,-9,2,-1,112, 2,2,-3,0, -1,-11,1,1), line: .028, chestDepth: .026, build: .13, sleeve: [1, .392, .545] },
  f_halo: { style: 'f_halo', skin: '#f3d1b8', hair: ['#55474e', '#856f77', '#dbb1bb', '#b9dbfa'], root: [.25, 1], eye: ['#2b351e', '#708047', '#d4eb84'], shape: face([3,1,-3,-2], 1,5,5,0, 14,-12,-5,2,2,101, 1,-1,0,3, 2,-4,0,1), line: .012, chestDepth: .023, build: .62 },
  f_lux: { style: 'f_lux', skin: '#fbd7bf', hair: ['#6d4033', '#93503d', '#ecaa83', '#3a70f9'], root: [.25, 1], eye: ['#332112', '#b07b22', '#ffd25b'], shape: face([-3,3,2,1], -1,-3,-4,2, 6,25,10,-2,-2,101, 2,1,4,11, 0,7,1,2,0,0,1), line: .004, chestDepth: .009, build: -.34, sleeve: [2, .392, .545] },
  ref: { style:'ref', skin:'#f5caae', hair:['#202237','#393d59','#909ccb','#343556'], root:[.19,.88],
    eye:['#29192a','#845038','#ffc574'], shape:{ eye:-.20,eyeH:-.182,tilt:.062,jaw:.16,w:.007,chin:.010,nose:.003,mw:.135,ear:.085 },
    brow:.26, line:.036, lashA:.21, build:.85, iris:.934 },
};
export const KITS = byTeam({
  gale: { pat: 0, k: ['#fbfaf6', '#ff3b1f', '#1d2c63', '#1d2c63', '#22336f', '#ff3b1f', '#2a2a32', '#ff3b1f'], s: ['#ffffff', '#ff3b1f', '#f4f4f4'], lib: { k: ['#ff4527', '#ffffff', '#1d2c63', '#1d2c63', '#22336f', '#ffffff', '#2a2a32', '#ffffff'] } },
  iron: { pat: 1, k: ['#3a3d47', '#ffc21a', '#191a1f', '#0e0f12', '#1f2026', '#ffc21a', '#141519', '#ffd457'], s: ['#25272e', '#ffc21a', '#ffc21a'], lib: { k: ['#ffc21a', '#3a3d47', '#191a1f', '#0e0f12', '#1f2026', '#ffc21a', '#141519', '#ffffff'] } },
  bolt: { pat: 2, k: ['#6d3bea', '#d9ff3a', '#2e1570', '#1b0e44', '#2e1570', '#d9ff3a', '#1d1236', '#ffffff'], s: ['#ffffff', '#6d3bea', '#d9ff3a'], lib: { k: ['#d9ff3a', '#6d3bea', '#2e1570', '#1b0e44', '#2e1570', '#d9ff3a', '#1d1236', '#6d3bea'] } },
  crown: { pat: 3, k: ['#ad1731', '#ffd36b', '#5a0b1b', '#2b0610', '#33070f', '#ffd36b', '#1f0b10', '#ffe09a'], s: ['#33070f', '#ffd36b', '#f7efe0'], lib: { k: ['#f7efe0', '#ad1731', '#c99a3a', '#2b0610', '#33070f', '#ffd36b', '#1f0b10', '#ad1731'] } },
  tide: { pat: .1, k: ['#087881', '#8dffce', '#083b4b', '#062d3a', '#103951', '#52dfba', '#142938', '#e6fff9'], s: ['#f6fffb', '#217687', '#8affce'], lib: { k: ['#9bffdb', '#087c81', '#0b3a4b', '#062d3a', '#103951', '#147984', '#142938', '#f5fffa'] } },
  beat: { pat: .2, k: ['#ee5428', '#fff0be', '#682934', '#3b152b', '#53243b', '#fba359', '#3b1c33', '#fff6db'], s: ['#fff0be', '#f44222', '#341828'], lib: { k: ['#fff0be', '#e8471b', '#6b1731', '#3b152b', '#53243b', '#f24d29', '#3b1c33', '#f4461e'] } },
  pine: { pat: .3, k: ['#215133', '#f4d07c', '#0d3032', '#081d21', '#143733', '#f3c24e', '#102e28', '#ffe4a1'], s: ['#163f37', '#f4d07c', '#f7f3e6'], lib: { k: ['#f4d07c', '#236142', '#0c2e30', '#092326', '#143733', '#256643', '#102e28', '#fff9dd'] } },
  flare: { pat: .4, k: ['#2045b8', '#f9a2df', '#181d58', '#0c133d', '#192456', '#9cd8ff', '#171b3b', '#f3f8ff'], s: ['#edf7ff', '#3350ea', '#f599d6'], lib: { k: ['#f8a6db', '#244bc2', '#301c58', '#0c133d', '#192456', '#5780ff', '#171b3b', '#ffffff'] } },
});
// numbers and names, printed on the shirt: red channel = figure, green = its outline
const prints = {}; export function print(no, team, name) {
  const id = [no, team, name].join('|'); if (prints[id]) return prints[id]; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d', { willReadFrequently: false }); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
  const put = (t, x, y, px, f, sq = 1, o = .090) => { g.save(); g.translate(x, y); g.scale(sq, 1); g.font = `${px}px ${f === 'VB' ? 'Vb' : 'Vn'}, "Vb", "Noto Sans TC", sans-serif`; g.strokeStyle = '#0f0'; g.lineWidth = px * o; g.strokeText(t, 0, 0); g.fillStyle = '#f00'; g.fillText(t, 0, 0); g.restore(); };
  if (team) put([...team].join('\u2009'), 256, 136, 82, 'VB', 1, .05); put(String(no), 256, 446, 276, 'VN'); if (name) put([...name].join('\u2009'), 768, 122, 80, 'VB', 1, .05); put(String(no), 768, 486, 340, 'VN');
  const t = new THREE.CanvasTexture(c); t.format = THREE.RGFormat; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return prints[id] = t;
}
export function dropPrints(team) { const n = TEAMS[team].short; for (const k in prints) if (k.split('|')[1] === n) { prints[k].dispose(); delete prints[k]; } }
// White officials' polo. Keep it distinct from both teams and the press.
const STAFF = { ref: { k: ['#fffdfa', '#18c6cb', '#202e5d', '#182143', '#243056', '#2f4670', '#20232b', '#20232b'], s: ['#ffffff', '#22305c', '#f0f0f0'], pat: 5.25, illustrated:true } };
export function kitOf(team, d, lib) { if (STAFF[team]) return STAFF[team]; const K = KITS[team]; return { k: lib && K.lib ? K.lib.k : K.k, s: K.s, pat: K.pat, print: print(d.no, TEAMS[team].short, d.name) }; }
// Street players use the same court mesh. Keep their fitting in the
// wardrobe, independent of streetfolk's registration order and stats.
const streetFit = {
  s_mei:.027, s_chun:.034, s_yue:.021, s_ayu:.031, s_mai:.015, s_hua:.024,
  s_feng:.013, s_lan:.022, s_qing:.017, s_ru:.019, s_ke:.032, s_dan:.026,
  s_shan:.028, s_die:.016, s_wen:.037, s_hai:.025, s_sha:.023, s_bo:.030
};
// Art-directed cuts for the original player rigs. Keep a stable choice
// across transfers and shared hairstyle models. The custom player and
// background cast use their own templates. A saved selection wins.
const disc=1, cone=2, drop=3, spindle=4, round=5;
const stockCuts=Object.freeze({
  // Gale starters and bench
  setter:cone, ace:drop, quick:disc, lefty:spindle, elegant:drop,
  tower:disc, libero:round, xia:round, han:round, tang:cone,
  i_goggle:cone, i_cannon:drop, i_wall:round, i_violet:spindle,
  i_wave:round, i_giant:disc, i_libero:disc,
  b_shadow:disc, b_wave:spindle, b_spark:cone, b_violet:round,
  b_cannon:drop, b_wall:round, b_libero:cone,
  c_shadow:spindle, c_queen:drop, c_giant:round, c_goggle:cone,
  c_violet:round, c_spark:drop, c_libero:disc,
  t_chart:cone, t_wake:drop, t_reef:disc, t_sail:round,
  t_rill:spindle, t_bank:disc, t_pearl:round,
  r_tempo:spindle, r_brass:round, r_sync:cone, r_echo:drop,
  r_swing:round, r_bass:spindle, r_click:disc,
  p_stem:spindle, p_ridge:drop, p_ash:disc, p_peak:round,
  p_leaf:cone, p_grove:spindle, p_moss:round,
  f_lens:spindle, f_dawn:drop, f_arc:cone, f_glint:round,
  f_prism:round, f_halo:spindle, f_lux:disc,
  // Local trios each have three distinct silhouettes.
  s_mei:round, s_yue:disc, s_chun:drop,
  s_mai:cone, s_ayu:round, s_hua:spindle,
  s_lan:round, s_feng:disc, s_qing:cone,
  s_ru:cone, s_dan:spindle, s_ke:drop,
  s_die:disc, s_shan:round, s_wen:drop,
  s_sha:spindle, s_hai:disc, s_bo:round
});
export function defaultContour(key){
  return Object.hasOwn(stockCuts,key)?stockCuts[key]:0;
}
export function lookOf(key,edit) {
  const l=LOOKS[key], q=l.shape||{}, player=!!PLAYERS[key];
  const shape=player ? q : {...q,eye:(q.eye||0)*.6+.09,eyeH:(q.eyeH||0)*.9+.03};
  const base={...l,chestDepth:l.chestDepth ?? streetFit[key],iris:player?q.iris:(l.iris||1)*1.025,shape,
    browW:player?q.stroke:(l.brow||0),lineW:(l.line||0)-(player ? .022 : 0),
    lashW:(l.lashw||0)-(player ? .032 : 0)};
  if(player && defaultContour(key))base.contour=defaultContour(key);
  // A new campaign has its own player. Never inherit the previous
  // career's facial edits from a global "me" entry.
  return player?sculpt(base,edit??(key==='me'?l.sculpt:savedEdit(key))):base;
}
export const styleOf = key => LOOKS[key].style; export const isLibero = (team, key) => TEAMS[team].libero === key;
export { PLAYERS };
