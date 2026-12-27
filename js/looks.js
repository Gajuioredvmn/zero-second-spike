// What everybody looks like: hair, eyes, skin, features, clothes. Drawing happens in figure.js.
import * as THREE from './vendor/three.module.min.js';
import { TEAMS, PLAYERS } from './config.js';

// hair: [base, tips, light, hair tie / ribbon / glasses, a dyed strand]  root: where along a lock the tip colour takes over  eye: [dark, middle, glow]
// shape: small changes of the shared head  brow/line/lash: thicker (+) or thinner (-) strokes
export const LOOKS = {
  ace: { style: 'ace', skin: '#fbdcc8', hair: ['#38241f', '#5c392e', '#b98f78', '#e2352c'], root: [0.25, 1], eye: ['#3a2116', '#9a5a2c', '#ffca78'], shape: { tilt: .075, eyeH: -.03, jaw: .01 }, brow: .13, line: .03, chestDepth: 0.036, build: .35, sleeve: [-1, .372, .545] },
  setter: { style: 'setter', skin: '#fde3d3', hair: ['#222738', '#313d5a', '#8ea0c8', '#e9c25a', '#4a6fa8'], root: [0.25, 1], eye: ['#142450', '#3d6fc8', '#9fe0ff'], shape: { eye: .045, gap: .0008, chin: -.002 }, chestDepth: 0.013, build: -.1 },
  quick: { style: 'quick', skin: '#fbd9c0', hair: ['#85563a', '#b9855c', '#f0cfa8', '#ffc400'], root: [0.25, 1], eye: ['#5a2a10', '#d08a28', '#ffe48f'], shape: { eye: .075, eyeH: .02, jaw: -.03, chin: -.004, w: .01 }, brow: .05, chestDepth: 0.009, build: -.25 },
  lefty: { style: 'lefty', skin: '#fce0d0', hair: ['#86786b', '#b7a797', '#efe3d2', '#5a4a8c'], root: [0.25, 1], eye: ['#2f3420', '#7b8a4c', '#dbe8a0'], shape: { eyeH: -.10, tilt: .02, chin: .003 }, brow: -.02, browc: '#8f7a62', chestDepth: 0.022, build: 0, sleeve: [1, .372, .545] },
  elegant: { style: 'elegant', skin: '#fde4d8', hair: ['#1a191f', '#2b2b38', '#8c8ca6', '#3fa2ff'], root: [0.25, 1], eye: ['#241a30', '#6a4a72', '#d3a8d8'], shape: { tilt: .055, eyeH: -.045, jaw: -.035, chin: .004, my: .001 }, lash: '#1c1420', line: .05, lashw: .08, chestDepth: 0.030, build: -.15 },
  tower: { style: 'tower', skin: '#fbe2d4', hair: ['#868c98', '#b8bec8', '#f6f8fc', '#ffffff'], root: [0.25, 1], eye: ['#26303e', '#6a7f9c', '#c9dcf2'], shape: { eye: .01, eyeH: -.075, chin: .003, jaw: .002 }, brow: .07, browc: '#7c8698', chestDepth: 0.019, build: .75 },
  libero: { style: 'libero', skin: '#fcdac6', hair: ['#472226', '#73403c', '#d6a094', '#fbfaf6'], root: [0.25, 1], eye: ['#4a1512', '#b4452f', '#ffb48a'], shape: { eye: .080, eyeH: .02, w: .015, jaw: -.025, chin: -.005 }, brow: .04, chestDepth: 0.006, build: -.35 },
  i_goggle: { style: 'goggle', skin: '#fce0cf', hair: ['#2c2320', '#483931', '#a58c7a', '#24262e'], root: [0.25, 1], eye: ['#12343a', '#2f8a90', '#a3ecdf'], shape: { eye: .02, tilt: .02 }, chestDepth: 0.011, build: -.1 },
  i_cannon: { style: 'cannon', skin: '#d9a07a', hair: ['#1c191b', '#2d282b', '#8a8085', '#ffc21a'], root: [0.25, 1], eye: ['#3a1d08', '#a8661c', '#ffd070'], shape: { eye: .035, eyeH: -.02, jaw: .010, w: .01, tilt: .06, chin: -.001 }, brow: .13, line: .05, chestDepth: 0.049, build: .7, sleeve: [2, .400, .545] },
  i_wall: { style: 'wall', skin: '#ecc09c', hair: ['#1a181c', '#2d2b32', '#8f8c9c', '#ffc21a', '#a87a34'], root: [0.25, 1], eye: ['#2a1c10', '#8a6434', '#f2cc88'], shape: { eye: .03, eyeH: -.05, tilt: .075, jaw: .005, chin: .001 }, brow: .11, line: .05, chestDepth: 0.033, build: 1 },
  i_violet: { style: 'halfup', skin: '#fbddca', hair: ['#463529', '#6f5748', '#c9ab94', '#ffc21a'], root: [0.25, 1], eye: ['#2c1c10', '#7a5a30', '#e6c98a'], shape: { eyeH: -.02, gap: .0010, tilt: -.03 }, brow: .03, chestDepth: 0.024, build: .2 },
  i_wave: { style: 'wave', skin: '#fbdcc4', hair: ['#785a3e', '#ad8d6b', '#efdabb', '#24262c'], root: [0.25, 1], eye: ['#4a2c0c', '#b98330', '#ffe39c'], shape: { eye: .03, tilt: -.02, my: .001 }, chestDepth: 0.018, build: .1 },
  i_giant: { style: 'giant', skin: '#dda57c', hair: ['#1b2623', '#30463f', '#90b2a5', '#ffc21a'], root: [0.25, 1], eye: ['#102c2a', '#2f7f74', '#a6f0d2'], shape: { eye: .02, jaw: .005, chin: .001, eyeH: -.045 }, brow: .09, chestDepth: 0.019, build: .9 },
  i_libero: { style: 'shortpony', skin: '#f9d6bc', hair: ['#28282e', '#454550', '#a6a6b6', '#ffc21a'], root: [0.25, 1], eye: ['#1c2430', '#4a6280', '#b8d6ee'], shape: { eye: .06, chin: -.004, jaw: -.01 }, brow: .10, chestDepth: 0.008, build: -.3 },
  b_shadow: { style: 'shadow', skin: '#fdeae2', hair: ['#171b27', '#2b354b', '#8a9cc6', '#d9ff3a'], root: [0.25, 1], eye: ['#1c3a58', '#6fb0e0', '#e0f6ff'], shape: { eyeH: -.05, tilt: .05, jaw: -.02 }, chestDepth: 0.010, build: -.1 },
  b_wave: { style: 'longwave', skin: '#fce1d0', hair: ['#66433a', '#986c5e', '#e4bfae', '#d9ff3a'], root: [0.25, 1], eye: ['#17392a', '#3f9068', '#b6f0c4'], shape: { eyeH: -.07, tilt: -.035, chin: .002 }, lashw: .06, chestDepth: 0.021, build: 0 },
  b_spark: { style: 'spark', skin: '#f3c8a2', hair: ['#54442f', '#dcc592', '#fff3d2', '#d9ff3a'], root: [0.08, 0.62], eye: ['#2a4408', '#8fc41c', '#ecff9a'], shape: { tilt: .085, eye: .045, mw: .08, jaw: -.005 }, brow: .10, browc: '#8a6a22', line: .05, chestDepth: 0.014, build: .1 },
  b_violet: { style: 'violet', skin: '#fbe6e0', hair: ['#383046', '#5a4e72', '#bbacda', '#d9ff3a'], root: [0.25, 1], eye: ['#2a1450', '#7d4bd8', '#e3b8ff'], shape: { tilt: .095, eyeH: -.075, chin: .004, jaw: -.02 }, line: .05, lashw: .06, chestDepth: 0.028, build: .05 },
  b_cannon: { style: 'twin', skin: '#fbd8c4', hair: ['#67434d', '#9e6e7a', '#eac3cd', '#d9ff3a'], root: [0.25, 1], eye: ['#4a1428', '#b03a62', '#ffa8c0'], shape: { eye: .055, w: .015, chin: -.003 }, brow: .06, chestDepth: 0.038, build: .25 },
  b_wall: { style: 'crop', skin: '#f2caa6', hair: ['#1d222e', '#343d50', '#91a0bd', '#d9ff3a', '#3a7f8d'], root: [0.25, 1], eye: ['#182238', '#3c62b0', '#a8d0ff'], shape: { eye: .04, jaw: .002, eyeH: -.03, tilt: .05, chin: 0 }, brow: .09, chestDepth: 0.043, build: .8 },
  b_libero: { style: 'odango', skin: '#fcdfc8', hair: ['#584231', '#84664d', '#dcbd9e', '#6a35e8'], root: [0.25, 1], eye: ['#3c2008', '#94601c', '#ffd98a'], shape: { eye: .090, eyeH: .02, chin: -.006, w: .02, jaw: -.02 }, brow: .02, chestDepth: 0.005, build: -.4 },
  c_shadow: { style: 'inkbob', skin: '#fae8e4', hair: ['#19171f', '#2d2939', '#908aac', '#ffd36b', '#66578a'], root: [0.25, 1], eye: ['#2a2e3a', '#79839a', '#dfe6f4'], shape: { eyeH: -.10, jaw: -.03, tilt: .02 }, line: .03, chestDepth: 0.014, build: -.1 },
  c_queen: { style: 'queen', skin: '#fde2d6', hair: ['#3a161e', '#6f2c38', '#d6929a', '#ffcf5a'], root: [0.25, 1], eye: ['#5a2c06', '#d8952a', '#fff0a4'], shape: { tilt: .105, eyeH: -.045, chin: .006, jaw: -.015, my: .001 }, lash: '#26060e', line: .07, lashw: .10, brow: .08, chestDepth: 0.047, build: .45 },
  c_giant: { style: 'cloud', skin: '#fdeae0', hair: ['#949fae', '#cfd7e1', '#ffffff', '#ffd36b'], root: [0.25, 1], eye: ['#1c4450', '#58a8b8', '#d0f6fa'], shape: { eye: .03, eyeH: -.09, tilt: -.05, w: .015, chin: -.002 }, brow: -.02, browc: '#7f9dae', chestDepth: 0.035, build: .85 },
  c_goggle: { style: 'neat', skin: '#fbdfce', hair: ['#16201e', '#2c3d39', '#8caaa1', '#e8c060'], root: [0.25, 1], eye: ['#1c2a1c', '#5c7a4c', '#cfe6a8'], shape: { eyeH: -.06, tilt: .04, chin: .004, jaw: -.01 }, chestDepth: 0.017, build: .15 },
  c_violet: { style: 'samurai', skin: '#f6d2ba', hair: ['#21191f', '#43323c', '#a8909e', '#ffd36b'], root: [0.25, 1], eye: ['#4a0c14', '#b8283a', '#ff9c94'], shape: { eye: .02, tilt: .09, eyeH: -.055, chin: .003, jaw: -.005 }, brow: .11, line: .05, chestDepth: 0.027, build: .35, sleeve: [2, .400, .545] },
  c_spark: { style: 'slick', skin: '#f4cfae', hair: ['#595045', '#897e6e', '#dcd1bd', '#ffd36b'], root: [0.25, 1], eye: ['#2a2420', '#766454', '#e2cdb4'], shape: { eye: .025, jaw: .002, eyeH: -.05, tilt: .06, chin: .002 }, brow: .09, browc: '#6b6052', chestDepth: 0.040, build: .5 },
  c_libero: { style: 'tuck', skin: '#fce0d2', hair: ['#432e38', '#6e4d5a', '#cfa8b8', '#ffd36b'], root: [0.25, 1], eye: ['#3a1230', '#9c3a80', '#ffb0e4'], shape: { eye: .065, chin: -.004, jaw: -.02 }, brow: .04, chestDepth: 0.009, build: -.35 },
  xia: { style: 'halfbun', skin: '#fbdac4', hair: ['#5a3c2e', '#8a6248', '#d8b491', '#58c4ea'], root: [0.25, 1], eye: ['#0f3a46', '#2f97ac', '#b0f2f6'], shape: { eye: .060, eyeH: .005, w: .010, jaw: -.018, chin: -.002, my: .001 }, brow: .03, chestDepth: 0.027, build: -.05 },
  han: { style: 'braidtail', skin: '#edc3a0', hair: ['#141b1a', '#25322f', '#84a096', '#ffffff'], root: [0.25, 1], eye: ['#12261c', '#3f8560', '#b8eecb'], shape: { eye: .015, eyeH: -.055, tilt: .070, chin: .003, jaw: .004 }, brow: .11, line: .05, chestDepth: 0.040, build: .8, sleeve: [2, .400, .545] },
  tang: { style: 'sidetail', skin: '#fde0d3', hair: ['#643834', '#9a5e54', '#e4b4a4', '#ff5f7e'], root: [0.25, 1], eye: ['#48182e', '#b84c78', '#ffbcd2'], shape: { eye: .078, eyeH: .012, tilt: .040, w: .014, jaw: -.024, chin: -.005 }, brow: .05, chestDepth: 0.022, build: -.2 },
  ref: { style:'ref', skin:'#f5caae', hair:['#202237','#393d59','#909ccb','#343556'], root:[.19,.88],
    eye:['#29192a','#845038','#ffc574'], shape:{ eye:-.20,eyeH:-.182,tilt:.062,jaw:.16,w:.007,chin:.010,nose:.003,mw:.135,ear:.085 },
    brow:.26, line:.036, lashA:.21, build:.85, iris:.934 },
};
export const KITS = {
  gale: { pat: 0, k: ['#fbfaf6', '#ff3b1f', '#1d2c63', '#1d2c63', '#22336f', '#ff3b1f', '#2a2a32', '#ff3b1f'], s: ['#ffffff', '#ff3b1f', '#f4f4f4'], lib: { k: ['#ff4527', '#ffffff', '#1d2c63', '#1d2c63', '#22336f', '#ffffff', '#2a2a32', '#ffffff'] } },
  iron: { pat: 1, k: ['#3a3d47', '#ffc21a', '#191a1f', '#0e0f12', '#1f2026', '#ffc21a', '#141519', '#ffd457'], s: ['#25272e', '#ffc21a', '#ffc21a'], lib: { k: ['#ffc21a', '#3a3d47', '#191a1f', '#0e0f12', '#1f2026', '#ffc21a', '#141519', '#ffffff'] } },
  bolt: { pat: 2, k: ['#6d3bea', '#d9ff3a', '#2e1570', '#1b0e44', '#2e1570', '#d9ff3a', '#1d1236', '#ffffff'], s: ['#ffffff', '#6d3bea', '#d9ff3a'], lib: { k: ['#d9ff3a', '#6d3bea', '#2e1570', '#1b0e44', '#2e1570', '#d9ff3a', '#1d1236', '#6d3bea'] } },
  crown: { pat: 3, k: ['#ad1731', '#ffd36b', '#5a0b1b', '#2b0610', '#33070f', '#ffd36b', '#1f0b10', '#ffe09a'], s: ['#33070f', '#ffd36b', '#f7efe0'], lib: { k: ['#f7efe0', '#ad1731', '#c99a3a', '#2b0610', '#33070f', '#ffd36b', '#1f0b10', '#ad1731'] } },
};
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
export function lookOf(key) {
  const l=LOOKS[key], q=l.shape||{}, player=!!PLAYERS[key];
  // Open the upper eyelid and soften the outer corner. Keep all changes
  // in bind space so that the lid, lash and iris track the same gaze.
  const shape={...q,eye:(q.eye||0)*.6+.09,eyeH:(q.eyeH||0)*.9+.03};
  if(player){
    shape.eyeH+=.087;
    shape.tilt=(q.tilt||0)*.80-.018;
    shape.jaw=(q.jaw||0)+.024;
    shape.chin=(q.chin||0)-.0016;
  }
  return {...l,iris:(l.iris||1)*(player ? 1.075 : 1.025),shape,
    browW:(l.brow||0),lineW:(l.line||0)-(player ? .022 : 0),
    lashW:(l.lashw||0)-(player ? .032 : 0)};
}
export const styleOf = key => LOOKS[key].style; export const isLibero = (team, key) => TEAMS[team].libero === key;
export { PLAYERS };
