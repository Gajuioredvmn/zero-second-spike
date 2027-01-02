// What a face does. An expression is a set of facial shapes (a pair means [her right, her left]); every shape moves on its own small spring,
// lids blink, eyes dart and follow things, the mouth speaks along with the voice.
import { PT } from './face.js';
import { PLAYERS } from './config.js';

// fx: blush, gloom, tears, sweat   ep: size of the iris, pupil, glints, sparkle   gz: where the eyes go by themselves [x, y] in -1..1
export const MOODS = {
  calm: { MTH_Fun: .16 },
  easy: { MTH_Fun: .45, BRW_Fun: .3, EYE_Joy: .06 },
  smile: { MTH_Fun: .89, EYE_Joy: .09, BRW_Joy: .38, BRW_Up: .14, CHEEK: .66, ep: [1,1.065,1.07,0], fx: [.09] },
  warm: { MTH_Fun: [.72,.83], EYE_Joy: .16, BRW_Fun: .39, BRW_InUp: .12, CHEEK: .72, ep: [1,1.08,1.09,0], fx: [.16] },
  grin: { MTH_E: .95, MTH_Fun: .55, MTH_Wide: .45, EYE_Joy: .22, BRW_Joy: .5, CHEEK: .9, ep: [1, 1, 1, .2] },
  open: { MTH_Joy: .72, JAW: .35, EYE_Joy: .14, BRW_Joy: .7, CHEEK: .8, ep: [1.03, 1, 1.05, .5] },
  laugh: { MTH_Joy: 1.05, JAW: .75, EYE_Joy: 1, BRW_Joy: .9, BRW_Up: .4, CHEEK: 1, fx: [.45] },
  haha: { MTH_Joy: 1, MTH_Wide: .4, JAW: .75, EYE_Joy: [.68,.81], BRW_Joy: .65, BRW_Up: .35, CHEEK: 1, fx: [.55] },
  cheer: { MTH_A: .55, MTH_Joy: .75, JAW: 1.15, EYE_Joy: .06, EYE_Surprised: .25, BRW_Surprised: .7, BRW_Up: .4, CHEEK: .6, ep: [1.05, 1, 1.1, .8], fx: [.25] },
  star: { MTH_Joy: .85, JAW: .6, EYE_Surprised: .45, BRW_Up: .8, BRW_Joy: .5, CHEEK: .6, ep: [1.12, 1.1, 1.2, 1.15], fx: [.35] },
  wink: { EYE_Joy: [0, 1.05], MTH_E: .5, MTH_Fun: [.6, 1.1], BRW_Up: [.7, 0], BRW_Down: [0, .3], CHEEK: [.4, 1.1], ep: [1, 1, 1.05, .4], fx: [.2] },
  tongue: { EYE_Joy: [1, .05], MTH_Fun: .7, MTH_O: .35, BRW_Up: [0, .6], CHEEK: .8, fx: [.35] },
  smirk: { MTH_Fun: [.05, 1.25], MTH_Side: .55, EYE_Angry: .35, EYE_Joy: .14, BRW_Angry: [.45, 0], BRW_Up: [0, .75], CHEEK: [0, .8] },
  cocky: { MTH_E: [.1, .95], MTH_Fun: [.1, .9], MTH_Side: .4, EYE_Angry: .5, BRW_Angry: [.8, .1], BRW_Up: [0, .8], CHEEK: [0, .9], ep: [.97, 1, 1, .15] },
  smug: { MTH_Fun: .95, EYE_Close: .34, EYE_Joy: .16, BRW_Up: .7, CHEEK: .4 },
  cool: { EYE_Close: .20, EYE_Angry: .30, MTH_Fun: [.1, .55], BRW_Down: .1 },
  bold: { BRW_Angry: .62, BRW_Close: .2, EYE_Angry: .28, MTH_Fun: .62, CHEEK: .3, ep: [1, 1, 1.05, .25] },
  focus: { BRW_Angry: .46, BRW_Close: .35, EYE_Angry: .30, MTH_Down: .15, MTH_Small: .1, ep: [.97, .95, 1, 0] },
  glare: { BRW_Angry: .95, BRW_Close: .75, BRW_Down: .25, EYE_Angry: .85, MTH_Angry: .55, ep: [.90, .85, .9, 0] },
  burn: { BRW_Angry: 1, BRW_Close: .5, EYE_Angry: .35, MTH_E: .75, MTH_Wide: .35, CHEEK: .3, ep: [.98, .9, 1.1, .55] },
  grit: { BRW_Angry: 1, BRW_Close: .85, BRW_Down: .2, EYE_Angry: .55, EYE_Joy: .18, MTH_I: 1, MTH_E: .45, MTH_Wide: .55, JAW: .12, CHEEK: .5, ep: [.93, .9, 1, 0], fx: [.2, 0, 0, .7] },
  strain: { BRW_Angry: .8, BRW_Close: 1, EYE_Close: [.85, .30], EYE_Joy: [0, .3], MTH_I: .9, MTH_Wide: [.7, .2], MTH_Side: -.4, CHEEK: [1, .5], fx: [.35, 0, 0, .9] },
  roar: { BRW_Angry: 1.05, BRW_Close: .6, EYE_Angry: .30, MTH_A: 1.05, MTH_Joy: .35, MTH_Wide: .55, JAW: 1.35, CHEEK: .5, ep: [.88, .85, 1.1, .2], fx: [.25] },
  kiai: { BRW_Angry: 1, BRW_Close: .8, EYE_Close: 1, MTH_A: .8, MTH_Joy: .5, MTH_Wide: .5, JAW: 1.25, CHEEK: .8, fx: [.35] },
  yah: { BRW_Angry: .85, BRW_Close: .3, EYE_Angry: .16, EYE_Surprised: .12, MTH_A: .75, MTH_Joy: .60, MTH_Wide: .25, JAW: 1.15, CHEEK: .55, ep: [1, .95, 1.1, .6], fx: [.28] },
  ow: { EYE_Close: [.90,.57], EYE_Sorrow: .44, BRW_Close: .66, BRW_InUp: .8, MTH_I: .8, MTH_Wide: .5, JAW: .2, fx: [.4, 0, .2, .6] },
  oh: { BRW_Surprised: 1, BRW_Up: .5, EYE_Surprised: .75, MTH_O: .75, JAW: .25, ep: [.92, .95, 1, 0] },
  shock: { BRW_Up: 1.25, BRW_InUp: .4, EYE_Surprised: 1.2, MTH_Surprised: 1, JAW: 1.1, ep: [.62, .8, .8, 0], fx: [0, .42, 0, 1] },
  blank: { BRW_Up: .9, EYE_Surprised: 1.1, MTH_O: .3, MTH_Small: .5, ep: [.28, 1, 0, 0], fx: [0, .75, 0, 1] },
  hurry: { BRW_Surprised: .4, BRW_Angry: .35, EYE_Surprised: .55, MTH_A: .6, JAW: .5, ep: [.88, .9, 1, 0], fx: [0, 0, 0, .8] },
  worry: { BRW_InUp: 1.05, BRW_Close: .3, EYE_Sorrow: .30, MTH_Angry: .45, MTH_Small: .2, fx: [0, 0, .1, .9], gz: [0, .2] },
  sorry: { BRW_InUp: 1.1, EYE_Close: .3, EYE_Joy: .25, MTH_E: .5, MTH_Angry: .35, CHEEK: .4, fx: [.4, 0, 0, .8] },
  sad: { BRW_InUp: 1, BRW_Sorrow: .5, EYE_Sorrow: .85, MTH_Angry: .8, MTH_Small: .15, ep: [1, 1, .75, 0], fx: [.1, .28, .5], gz: [0, -.7] },
  teary: { BRW_InUp: 1.2, EYE_Sorrow: .35, MTH_Angry: 1, MTH_I: .35, ep: [1.06, 1.05, 1.1, 0], fx: [.55, .15, 1.1] },
  bitter: { BRW_Angry: .75, BRW_InUp: .35, BRW_Close: .8, EYE_Close: 1, MTH_I: .95, MTH_Angry: .55, CHEEK: .3, fx: [.1, .34, .3] },
  tch: { BRW_Angry: .7, BRW_Close: .5, EYE_Angry: .55, MTH_I: [.95, .1], MTH_Side: -.6, MTH_Angry: .3, gz: [.8, -.2] },
  pout: { PUFF: 1.1, MTH_U: .45, MTH_Small: .6, MTH_Angry: .5, BRW_Angry: .5, BRW_InUp: .2, EYE_Angry: .35, fx: [.75], gz: [.7, 0] },
  huff: { PUFF: .5, MTH_U: 1, MTH_Small: .3, EYE_Close: .35, BRW_Fun: .4 },
  phew: { MTH_O: .5, EYE_Joy: 1, BRW_InUp: .7, fx: [.2, 0, 0, .8] },
  relief: { MTH_Joy: .30, MTH_Fun: .4, EYE_Joy: .75, BRW_InUp: .6, CHEEK: .5, fx: [.25, 0, .15] },
  shy: { EYE_Close: .22, MTH_Fun: .35, MTH_Small: .4, BRW_InUp: .8, fx: [1.05], gz: [-.9, -.35] },
  proud: { EYE_Close: 1, MTH_Fun: 1.05, BRW_Up: .8, BRW_Fun: .4, CHEEK: .7, fx: [.2] },
  think: { BRW_Up: [0, .8], BRW_Angry: [.5, 0], EYE_Close: .1, MTH_Side: -.7, MTH_Small: .45, gz: [.8, .6] },
  bored: { EYE_Close: .42, BRW_Up: .2, MTH_Neutral: .8, MTH_Side: .3, gz: [-.7, 0] },
  pant: { MTH_A: .42, JAW: .35, BRW_InUp: .4, EYE_Sorrow: .2, fx: [.45, 0, 0, .9] },
};
// mouth shapes while talking
export const VIS = { a: { MTH_A: .95, JAW: .7 }, i: { MTH_I: .9, MTH_Wide: .15 }, u: { MTH_U: 1 }, e: { MTH_E: .7, JAW: .25 }, o: { MTH_O: .9, JAW: .35 }, n: { MTH_I: .25 }, _: {} };
export const MOUTH = k => k[0] === 'M' || k === 'JAW' || k === 'PUFF', SPEED = k => k.startsWith('EYE') || k[0] === 'X' ? [34, .95] : k.startsWith('BRW') ? [21, .62] : [25, .66];

// Independently articulated eyes and smiles. Ten eye shapes and ten
// mouth shapes make one cycle. Only build the current expression.
const eyes=[
  {EYE_Surprised:.40,BRW_Up:.68,ep:[1.09,1.04,1.17,.95]},
  {EYE_Joy:.39,BRW_Fun:.66,BRW_Up:[.32,0]},
  {EYE_Joy:[.10,1],BRW_Up:[.68,0],BRW_Down:[0,.26]},
  {EYE_Angry:.26,BRW_Angry:[.58,.12],BRW_Up:[0,.48]},
  {EYE_Joy:.91,BRW_Joy:.75,BRW_Up:.46},
  {EYE_Close:.18,BRW_InUp:.73,EYE_Sorrow:.12,ep:[1.07,1.03,1.13,.26]},
  {BRW_Surprised:.44,BRW_Up:[.05,.66],EYE_Joy:[.23,.04]},
  {EYE_Joy:[1,.05],BRW_Down:[.45,0],BRW_Up:[0,.64]},
  {EYE_Joy:.13,BRW_Joy:.34,ep:[1.06,1,1.15,.58]},
  {EYE_Surprised:.21,BRW_Fun:.4,BRW_InUp:.22,BRW_Up:.22}
];
const smiles=[
  {MTH_Fun:1.1},
  {MTH_E:.89,MTH_Fun:.64,MTH_Wide:.52},
  {MTH_Joy:.82,JAW:.40},
  {MTH_Fun:[.38,1.14],MTH_Side:.45},
  {MTH_A:.46,MTH_Joy:.84,JAW:.96},
  {MTH_Fun:.84,MTH_O:.33,JAW:.12},
  {MTH_E:[.76,.13],MTH_Fun:[1,.48],MTH_Side:-.26},
  {MTH_Joy:.57,MTH_Fun:.44,MTH_Wide:.30,JAW:.18},
  {MTH_Fun:.68, MTH_I:.39,MTH_Wide:.22},
  {MTH_Joy:1,MTH_Wide:.46,JAW:.72}
];
const roster=Object.keys(PLAYERS);
export function pointSmile(key,n) {
  const id=roster.indexOf(key)+1, start=(id*37)%100;
  const i=n%10, j=Math.floor(n/10)%10;
  const brow=(start%10+3*i+j)%10, lip=(Math.floor(start/10)+7*i+2*j)%10;
  // det = -1, so both components can change on consecutive points
  // without duplicating a pairing before the hundredth celebration.
  const blush=.08+.28*((id*13)%31)/30;
  return {...eyes[brow],...smiles[lip],CHEEK:.45+blush,fx:[blush]};
}

export class Mimic {
  constructor(c, d = {}) {
    this.c = c; this.F = c.face; this.S = {}; this.name = 'calm'; this.goal = MOODS.calm; this.base = d.base || 'calm'; this.until = 0; this.prio = 0; this.t = Math.random() * 9; this.next = .6 + Math.random() * 3; this.bl = -1; this.dbl = false; this.gx = this.gy = 0; this.jx = this.jy = this.jt = 0; this.look = null; this.fx = [0, 0, 0, 0]; this.ep = [1, 1, 1, 0]; this.talkQ = null; this.k = d.k || 1; this.rate = 1; this.acc = 0; this.str = 1; this.sleepy = d.lid || 0;
  }
  // show an expression for `sec`; a weaker reason never interrupts a stronger one
  set(name, sec = 1.2, prio = 1, str = 1) { const m = MOODS[name]; if (!m) return; if (prio < this.prio && this.until > 0) return; if (this.name !== name && Math.random() < .45 && this.bl < 0 && !m.EYE_Close) this.bl = 0; this.name = name; this.goal = m; this.until = sec; this.prio = prio; this.str = str; }
  // v: text of vowels, one letter per 60 ms, with loudness digits: [['a',.8],…]
  talk(v, dt = .06) { this.talkQ = { v, dt, t: 0 }; }
  hush() { this.talkQ = null; }
  // eyes: point in the world, or null for straight ahead
  update(dt, near = 1, expression, effort, wince = 0, outBreath = 0, live) {
    this.t += dt; this.until -= dt; if (this.until <= 0 && this.name !== this.base) { this.prio = 0; this.name = this.base; this.goal = MOODS[this.base] || MOODS.calm; this.str = 1; }
    this.acc += dt; if (near < 1 && this.acc < (near < .4 ? .10 : .05)) return; dt = Math.min(this.acc, .1); this.acc = 0; // far away faces need not move sixty times a second
    const G = (typeof expression==='object' && expression) || MOODS[expression] || this.goal, S = this.S, k = this.str * this.k, w = {}; let talk = null; if (this.talkQ) { const q = this.talkQ, i = Math.floor(q.t / q.dt); q.t += dt * (this.rt || 1); if (i >= q.v.length) this.talkQ = null; else talk = q.v[i]; }
    // blinking
    if (this.bl >= 0) { this.bl += dt; if (this.bl > .19) { this.bl = -1; if (this.dbl) { this.dbl = false; this.next = .05; } } } else if ((this.next -= dt) < 0) { this.bl = 0; this.dbl = Math.random() < .16; this.next = 1.3 + Math.random() * 3.6; } const b = this.bl < 0 ? 0 : this.bl < .055 ? this.bl / .055 : this.bl < .095 ? 1 : Math.max(0, 1 - (this.bl - .095) / .095);
    for (const n in G) if (n !== 'fx' && n !== 'ep' && n !== 'gz') { let v = G[n]; if (talk && MOUTH(n)) v = Array.isArray(v) ? [v[0] * .35, v[1] * .35] : v * .35; w[n] = v; }
    if (talk) { const o = VIS[talk[0]] || VIS._, a = talk[1]; for (const n in o) { const v = o[n] * (.45 + a * .75), q = w[n]; w[n] = q === undefined ? v : Array.isArray(q) ? [q[0] + v, q[1] + v] : q + v; } }
    // the eyes: a goal in the world, small darting jumps, and lids that go along
    if ((this.jt -= dt) < 0) { const f = this.name === 'focus' || this.name === 'glare' ? .4 : 1; this.jx = (Math.random() - .5) * .30 * f; this.jy = (Math.random() - .5) * .18 * f; this.jt = .35 + Math.random() * 1.3; } let ex = this.jx + (G.gz ? G.gz[0] * this.str : 0), ey = this.jy + (G.gz ? G.gz[1] * this.str : 0); if (this.look) { ex = ex * .35 + this.look[0]; ey = ey * .35 + this.look[1]; } ex = Math.max(-1, Math.min(1, ex)); ey = Math.max(-1, Math.min(1, ey)); const s = 1 - Math.exp(-dt * 24); this.gx += (ex - this.gx) * s; this.gy += (ey - this.gy) * s;
    const breath = Math.sin(this.t * 1.7) * .035; let sum = 0; const add = (n, v) => { const q = w[n]; w[n] = q === undefined ? v : Array.isArray(q) ? [q[0] + v, q[1] + v] : q + v; }; add('BRW_Up', breath + Math.max(0, this.gy) * .25); if (this.gy < 0) add('EYE_Close', -this.gy * .20); if (this.sleepy) add('EYE_Close', this.sleepy);
    if (outBreath>0 && !talk && !effort && !wince) {
      add('MTH_U',.34*outBreath);
      add('MTH_A',.14*outBreath);
      add('JAW',.42*outBreath);
      add('BRW_InUp',.16*outBreath);
      add('EYE_Close',.105*outBreath);
    }
    if (effort) {
      const {load,strike,release,weight,side,voice}=effort;
      const loud=['yah','roar','kiai','cheer'].includes(voice);
      const press=weight*(.23*load+.12*strike);
      add('BRW_Close',press);
      add('BRW_Down',.13*load);
      add('CHEEK',.19*strike*weight);
      const squint=.17*strike*weight;
      const lids=w.EYE_Close ?? 0;
      // Even a shout with closed eyes needs a clear view of the ball.
      w.EYE_Close=[-1,1].map((sign,i)=>Math.min(.30,
        (Array.isArray(lids)?lids[i]:lids)+squint*(1+sign*.36*side)));
      if (!talk) {
        const exhale=release*weight;
        add('MTH_Small',load*.24);
        add(loud?'MTH_A':'MTH_U',exhale*(loud?.18:.28));
        add('JAW',exhale*.18);
        add('MTH_Side',.13*side*strike);
      }
    }
    // Blend into the existing facial springs. Preserve visemes during
    // speech and let the impact solver own the actual recoil of a hard dig.
    if(live) {
      const alpha=live.mix*.90;
      const pair=(x,i)=>Array.isArray(x)?x[i]:x||0;
      for(const n of new Set([...Object.keys(w),...Object.keys(live)])){
        if(n==='phase'||n==='ep'||n==='mix'||talk&&MOUTH(n))continue;
        w[n]=[0,1].map(i=>pair(w[n],i)*(1-alpha)+pair(live[n],i)*alpha);
      }
    }
    if (wince>0) {
      const k=wince;
      add('BRW_InUp',.94*k);
      add('BRW_Close',.70*k);
      add('EYE_Sorrow',.58*k);
      add('EYE_Close',1.06*k);
      add('CHEEK',.27*k);
      if (!talk) {
        if (w.MTH_A) w.MTH_A=Array.isArray(w.MTH_A) ? w.MTH_A.map(x=>x*(1-k)) : w.MTH_A*(1-k);
        add('MTH_I',.78*k);
        add('MTH_Angry',.43*k);
        add('JAW',.16*k);
      }
    }
    const out = {}; for (const n in w) if (!S[n]) S[n] = [0, 0, 0, 0]; for (const n in S) { const q = S[n], g = w[n], a = g === undefined ? 0 : (Array.isArray(g) ? g[0] : g) * k, c = g === undefined ? 0 : (Array.isArray(g) ? g[1] : g) * k; let [om, ze] = SPEED(n); if (talk && MOUTH(n)) om = 40; const ns = Math.ceil(dt / .0085), h = dt / ns; for (let i = 0; i < ns; i++) { q[2] += ((a - q[0]) * om * om - 2 * ze * om * q[2]) * h; q[0] += q[2] * h; q[3] += ((c - q[1]) * om * om - 2 * ze * om * q[3]) * h; q[1] += q[3] * h; } if (g === undefined && Math.abs(q[0]) + Math.abs(q[1]) + (Math.abs(q[2]) + Math.abs(q[3])) * .02 < .004) { delete S[n]; continue; } if (!(Math.abs(q[0]) + Math.abs(q[1]) < 6)) q.fill(0); out[n] = [q[0], q[1]]; }
    if (out.X_EyeExtra_On || out.EYE_Extra) { const x = i => (out.EYE_Extra?.[i] || 0) > .70 ? 1 : 0; out.X_EyeExtra_On = [x(0), x(1)]; } // the drawn > < is there or it is not, never half
    // lids that are already shut do not shut twice
    const shut = i => Math.min(1, Math.max(0, (out.EYE_Joy?.[i] || 0) + (out.EYE_Extra?.[i] || 0))), ec = out.EYE_Close || [0, 0]; out.EYE_Close = [0, 1].map(i => Math.max(0, Math.min(1 - shut(i), Math.max(ec[i], b * (1 - shut(i)))))); if (b > 0) for (const n of ['EYE_Surprised', 'EYE_Angry', 'EYE_Sorrow']) if (out[n]) out[n] = [out[n][0] * (1 - b), out[n][1] * (1 - b)];
    const FX = G.fx || [], EP = live?.ep || G.ep || [1, 1, 1, 0], f1 = 1 - Math.exp(-dt * 9), f2 = 1 - Math.exp(-dt * 16); for (let i = 0; i < 4; i++) { this.fx[i] += ((FX[i] || 0) * this.str - this.fx[i]) * f1; this.ep[i] += ((EP[i] ?? 1) - this.ep[i]) * f2; }
    const L = this.c.look?.iris || 1, u = this.c.fu; u.uFx.value.set(...this.fx); u.uEP.value.set(L * this.ep[0], this.ep[1], this.ep[2], this.ep[3]); u.uLook.value.set(this.gx * .33, this.gy * .33); const mo = ['MTH_A', 'MTH_I', 'MTH_U', 'MTH_E', 'MTH_O', 'MTH_Joy', 'MTH_Surprised', 'MTH_Sorrow']; for (const n of mo) if (out[n]) sum += Math.max(0, out[n][0], out[n][1]); u.uMO.value = Math.min(1, sum);
    u.uSh.value.set(Math.min(1, shut(0) + out.EYE_Close[0]), Math.min(1, shut(1) + out.EYE_Close[1]));
    u.uXe.value = Math.min(1, Math.max(0, out.X_EyeExtra_On ? Math.max(...out.X_EyeExtra_On) : 0)); const wide = Math.max(0, ...['MTH_A', 'MTH_Joy', 'MTH_Surprised'].map(n => out[n] ? Math.max(...out[n]) : 0)); if (wide > .2) out.TEETH = [Math.min(1, wide), Math.min(1, wide)];
    // Immutable per sample. Replay retains the small weight map, not
    // a copy of the deformed vertex buffer.
    this.F.live=out;
    this.F.apply(out, this.gx * .0062, this.gy * .0042);
  }
}
