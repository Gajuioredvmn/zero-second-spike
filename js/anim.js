import {segseg} from './figure.js';
import {landingTilt} from './garment.js';
import {actionArc,braceWrist,carryPalm,fitAnkle,fitShoulder,fitWrist,minReach} from './joint-limits.js';
import {approachPose,attackSteps} from './approach.js';
import {drawPose,driveSwing,finishFlight,instep,touchBall} from './ink7.js'
// Player animation. The movement itself is real human motion (see motion.js); this file decides which clip plays when,
// lines its key moments (plant, take-off, contact, landing) up with the match clock, keeps the feet nailed to the
// floor while they carry weight, and makes the hands actually meet the ball.
import { rallyForm } from './rallyForm.js';
import { onBall } from './onball.js';
import { offBall } from './offball.js';
import { Exertion, readDig, driveLoad, courtExpression } from './exertion.js';
import { prepareServe } from './serve-routines.js';
import { SIGNATURE } from './arts.js';
import { Mimic, pointSmile } from './mimic.js';
import { responseOf } from './rally-response.js';
import { exchangeAt } from './exchange.js';
import { HANDS, CLASP, rollFist } from './signs.js';
import { TH, feel } from './hand.js';
import { WAITING, HABIT } from './own.js';
import { warmUp,breakCues,gesture,faceOff } from './rest-cues.js';
import { ARM } from './joy.js';
import * as THREE from './vendor/three.module.min.js';
import { displayBall } from './contact.js';
import { BALL_R, G, NET, CHEER, FLAIR, kin } from './config.js';
import { CLIP, newPose, copyPose, sample, mix, Inertia } from './motion.js';
import { POSE, READY, WAIT, WAY, restBeat } from './ways.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const activeReach = ik => ik && (ik.k!=='blk' || ik.w>0);
const TAU = Math.PI * 2, D2R = Math.PI / 180, wrap = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), ONE = Q();
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), v6 = V(), v7 = V(), v8 = V(), v9 = V(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), e1 = new THREE.Euler();
// limb bones whose resting direction differs a little from model to model
const LIMB = [[7, 8, 1, 0], [8, 9, 1, 0], [14, 15, -1, 0], [15, 16, -1, 0], [20, 21, 0, -1], [21, 22, 0, -1], [24, 25, 0, -1], [25, 26, 0, -1]], PAR = { 7: 6, 8: 7, 9: 8, 14: 13, 15: 14, 16: 15, 20: 0, 21: 20, 22: 21, 24: 0, 25: 24, 26: 25 };

// How different people wear their feelings
const TEMPER = {
  hot: { idle: ['bold', 'easy', 'focus', 'grin'], ready: ['bold', 'focus', 'burn'], hit: ['roar', 'roar', 'yah'], joy: ['cheer', 'burn', 'laugh', 'cocky', 'grin'], star: ['roar', 'cheer', 'burn', 'laugh'], sad: ['grit', 'bitter', 'tch', 'burn'], err: ['shock', 'bitter', 'grit'], run: 'burn', blk: 'roar' },
  sunny: { idle: ['smile', 'open', 'easy', 'grin'], ready: ['smile', 'focus', 'bold'], hit: ['yah', 'yah', 'kiai', 'roar'], joy: ['haha', 'star', 'laugh', 'open', 'wink', 'cheer'], star: ['star', 'haha', 'laugh', 'wink'], sad: ['teary', 'pout', 'worry', 'phew'], err: ['blank', 'teary', 'sorry'], gave: 'open', sat: 'haha' },
  clever: { idle: ['smile', 'think', 'easy'], ready: ['smile', 'focus', 'think'], hit: ['yah', 'burn', 'yah'], joy: ['wink', 'laugh', 'grin', 'warm', 'open'], star: ['wink', 'smug', 'laugh', 'grin'], sad: ['worry', 'pout', 'huff', 'think'], err: ['oh', 'sorry', 'shy'], gave: 'easy', sat: 'shy' },
  cool: { idle: ['cool', 'bored', 'calm'], ready: ['cool', 'focus'], hit: ['burn', 'yah', 'grit'], joy: ['smirk', 'smug', 'cool', 'grin'], star: ['smirk', 'cocky', 'smug', 'grin'], sad: ['tch', 'cool', 'bitter'], err: ['oh', 'tch', 'huff'], run: 'cool', blk: 'burn', warm: ['cool', 'easy', 'smile'] },
  gentle: { idle: ['easy', 'calm', 'warm'], ready: ['calm', 'focus', 'easy'], hit: ['yah', 'burn', 'kiai'], joy: ['warm', 'laugh', 'proud', 'smile', 'wink'], star: ['open', 'proud', 'warm', 'wink'], sad: ['sad', 'worry', 'relief'], err: ['oh', 'sad', 'sorry'], run: 'focus', sat: 'shy' },
  stoic: { idle: ['calm', 'focus', 'bored'], ready: ['focus', 'glare'], hit: ['roar', 'burn', 'grit'], joy: ['proud', 'bold', 'smile', 'burn'], star: ['burn', 'proud', 'bold', 'smile'], sad: ['sad', 'glare', 'huff'], err: ['oh', 'sad', 'bitter'], run: 'focus', blk: 'roar', warm: ['easy', 'smile'] },
  fierce: { idle: ['glare', 'bold', 'cocky'], ready: ['glare', 'burn', 'focus'], hit: ['roar', 'burn', 'roar'], joy: ['cocky', 'burn', 'laugh', 'roar'], star: ['roar', 'cocky', 'burn', 'laugh'], sad: ['tch', 'glare', 'grit'], err: ['shock', 'grit', 'tch'], run: 'burn', blk: 'roar' },
  queen: { idle: ['smug', 'cool', 'calm'], ready: ['cool', 'smug', 'glare'], hit: ['burn', 'roar'], joy: ['smirk', 'proud', 'smug', 'cocky'], star: ['cocky', 'proud', 'smirk', 'smug'], sad: ['glare', 'tch', 'cool'], err: ['oh', 'glare', 'tch'], run: 'glare', blk: 'burn', warm: ['smug', 'easy'] },
  dreamy: { idle: ['bored', 'easy', 'calm'], ready: ['calm', 'think', 'focus'], hit: ['yah', 'burn', 'huff'], joy: ['relief', 'smile', 'proud', 'open'], star: ['open', 'relief', 'proud'], sad: ['sad', 'pout', 'bored'], err: ['oh', 'blank', 'sad'], run: 'focus' },
  shy: { idle: ['calm', 'shy', 'easy'], ready: ['focus', 'worry', 'bold'], hit: ['kiai', 'yah', 'yah'], joy: ['shy', 'warm', 'laugh', 'star'], star: ['star', 'shy', 'laugh'], sad: ['teary', 'sad', 'sorry'], err: ['shock', 'teary', 'sorry'], run: 'hurry', sat: 'teary' },
  prank: { idle: ['cocky', 'grin', 'tongue'], ready: ['cocky', 'smirk', 'burn'], hit: ['roar', 'yah', 'haha'], joy: ['haha', 'cocky', 'wink', 'tongue', 'grin'], star: ['haha', 'cocky', 'tongue', 'wink'], sad: ['pout', 'tch', 'blank'], err: ['blank', 'haha', 'sorry'], run: 'cocky', gave: 'tongue', sat: 'haha' },
};
export const NATURE = { ace: 'hot', setter: 'clever', quick: 'sunny', lefty: 'cool', elegant: 'gentle', tower: 'stoic', libero: 'sunny', xia: 'sunny', han: 'cool', tang: 'prank', i_goggle: 'clever', i_cannon: 'fierce', i_wall: 'fierce', i_violet: 'gentle', i_wave: 'sunny', i_giant: 'stoic', i_libero: 'shy', b_shadow: 'cool', b_wave: 'dreamy', b_spark: 'prank', b_violet: 'queen', b_cannon: 'sunny', b_wall: 'hot', b_libero: 'shy', c_shadow: 'stoic', c_queen: 'queen', c_giant: 'dreamy', c_goggle: 'clever', c_violet: 'fierce', c_spark: 'cool', c_libero: 'clever', referee: 'stoic',
  t_chart: 'clever', t_wake: 'hot', t_reef: 'gentle', t_sail: 'cool', t_rill: 'gentle', t_bank: 'sunny', t_pearl: 'sunny',
  r_tempo: 'clever', r_brass: 'fierce', r_sync: 'prank', r_echo: 'shy', r_swing: 'sunny', r_bass: 'stoic', r_click: 'hot',
  p_stem: 'stoic', p_ridge: 'hot', p_ash: 'dreamy', p_peak: 'fierce', p_leaf: 'gentle', p_grove: 'cool', p_moss: 'clever',
  f_lens: 'clever', f_dawn: 'queen', f_arc: 'sunny', f_glint: 'stoic', f_prism: 'gentle', f_halo: 'dreamy', f_lux: 'prank',
};

// Favourite gestures while listening, tempo, knee bend, supporting
// hand at the waist, and how she answers a call.
const LISTEN = {
  hot:   [['roll','wipe','explain','rest'],.95, .87,1,   'fist'],
  clever:[['explain','neck','fingers','loose'],1.04,.55,.87,'double'],
  sunny: [['rest','fingers','roll','wipe'],.88,1,.28,'double'],
  cool:  [['neck','loose','wipe','roll'],1.11,.53,.96,'nod'],
  gentle:[['fingers','rest','neck','explain'],1.07,.72,.17,'nod'],
  stoic: [['rest','roll','loose','neck'],1.17,.8,.77,'nod'],
  fierce:[['wipe','roll','explain','fingers'],.91,.92,.84,'fist'],
  queen: [['explain','wipe','neck','roll'],1.13,.55,1,'nod'],
  dreamy:[['loose','neck','rest','fingers'],1.18,.62,.27,'nod'],
  shy:   [['fingers','loose','neck','rest'],1.02,.78,.15,'double'],
  prank: [['loose','explain','wipe','rest'],.86,.88,.74,'double']
};
const LISTEN_ARM={
  wipe:['head',.115,.107,.178,-.89,.38,-.05,-.06,-.24,-.97,.9,-.48,.12,'soft'],
  explain:['chest',.19,-.14,.29,-.33,.26,.90,.08,.96,-.26,.47,-.78,-.42,'read'],
  fingers:['chest',.175,-.19,.234,-.43,-.18,.89,-.72,.57,-.21,.48,-.8,-.52,'soft'],
  neck:ARM.hip
};

// the outer arm on its way over the inner one
const CROSSF = ARM.crossA.map((v, i) => i === 1 ? v + .12 : i === 2 ? v + .05 : i === 3 ? v + .15 : v);
// roughly how far it is from one place to another
const AT = { chest: 1.33, head: 1.506, hips: .98 }, reach_ = (a, b) => Array.isArray(a) && Array.isArray(b) && AT[a[0]] && AT[b[0]] ? Math.hypot(a[1] - b[1], AT[a[0]] + a[2] - AT[b[0]] - b[2], a[3] - b[3]) * 1.2 : 0;
// A numeric curl on a legacy rest key used to be applied to the bones
// on top of the previous sign's finger angles for a few frames. Give
// both kinds of key the same coordinates while playing a solo card.
const signFor = x => typeof x === 'string' ? HANDS[x]
  : x >= 1.3 ? HANDS.fist : x >= .8 ? HANDS.grip
  : x >= .22 ? HANDS.soft : HANDS.open;

function drawSign(from, to, u, fingers, offset, thumb, fist) {
  const closing=to===HANDS.fist;
  if (closing || from===HANDS.fist) {
    // The thumb goes around the index. Keep the replay's clearance
    // curve, but sample it on the same clock as the arm and wrist.
    fist.from=closing ? (from===to ? HANDS.soft : from) : to;
    const t=closing ? u : 1-u;
    // Give the middle of the roll more exposure without changing
    // either cue. Most of the visible bend is at 25–60% of the roll.
    fist.phase=from===to ? 1 : t+.36*t*(1-t)*(1-2*t);
    rollFist(fist.from,fist.phase,fingers,offset,thumb);
    return;
  }
  fist.phase=0;
  for(let i=0;i<4;i++){
    const a=from.g[i], b=to.g[i], curl=b[1]>a[1];
    // Ring and little fingers scoop in first. Index leads the release.
    // Unfold before splaying, particularly into a V.
    const delay=.047*(curl ? 3-i : i);
    const k=ss(.07+delay,.88+delay*.7,u);
    const mid=ss(delay,.82+delay,u);
    const fan=curl ? ss(0,.66,u) : ss(.27,1,u);
    fingers[offset+i].set(lerp(a[0],b[0],k),lerp(a[1],b[1],mid),lerp(a[2],b[2],fan),0);
  }
  // Uncover folded fingers before extending them; cover them last on
  // the way in. The outside arc keeps the thumb clear of the knuckles.
  const lift=ss(0,.34,u), lay=ss(.64,1,u);
  const a=from.g[4], b=to.g[4];
  const open=from.e[1]>.30 || to.e[1]>.30;
  const arc=(x,y,via)=>open && from!==to ? lerp(lerp(x,via,lift),y,lay) : lerp(x,y,ss(.1,.88,u));
  thumb[0]=arc(from.e[1],to.e[1],-.18);
  thumb[1]=arc(-from.e[2],-to.e[2],.52);
  fingers[offset+4].set(arc(a[0],b[0],.28),arc(a[1],b[1],.19),0,0);
}

const NO_ = { x: 0, z: 0 }, TRUNK_ = [[5, .10, .115], [3, .06, .115], [2, .05, .125], [1, .02, .125], [0, -.02, .125]], BY_ = [...TRUNK_, [7, 0, .06], [8, .04, .05], [14, 0, .06], [15, .04, .05]]; // head, upper chest, chest, belly, hips: bone, metres above it, radius; for whoever only stands nearby the shoulders and elbows as well
// One player takes a short breather between points. The arms are targeted
// in local torso space so rotations and the dominant side mirror together.
const breaks = new WeakMap();
const pinchCollar = ['chest',.091,.076,.199,-.74,.47,-.48,-.12,-.6,-.78,.94,-.8,.12,'pinch'];
const pinchSeam = ['hips',.194,-.154,.049,-.19,-.99,-.14,-1,.25,-.32,.8,.03,-.72,'pinch'];
const breather = (grab, pull, ease, nod, tilt) => ({ k:[
  [0,.14,{a:ARM.hang,b:ARM.hang,nod:3}],
  [.06,.27,{a:grab,nod,tilt,pitch:5}],
  [.39,.19,{a:pull,nod:nod*.5,pitch:2}],
  [.62,.21,{a:ease,nod:0,tilt:0,pitch:0}],
  [.83,.23,{a:ARM.hang}],
], e:[[0,'easy'],[.35,'phew'],[.8,'focus']] });
const airNeck = breather(pinchCollar, ['chest',.096,.087,.246,...pinchCollar.slice(4)],
  ['chest',.22,-.152,.25,-.49,-.25,-.33,-.66,-.32,-.74,.94,-.76,.12,'soft'],8,-5);
const smoothHem = breather(pinchSeam, ['hips',.23,-.212,.048,...pinchSeam.slice(4)],
  ['hips',.28,-.085,.07,-.14,-.98,.1,-1,.2,0,.7,.1,-.65,'soft'],14,4);

// Normalized distance and speed at the load, push, crossover and close.
// Smooth Hermite segments share the same velocity at both ends.
const RUN_STEPS=[[0,0,0],[.225,.106,.70],[.511,.353,1.07],[.78,.747,1.63],[.91,.936,1.09],[1,1,.43]];
function driveDistance(u){
  let i=1;
  while(i<RUN_STEPS.length-1 && u>RUN_STEPS[i][0])i++;
  const [t,x,v]=RUN_STEPS[i-1], [end,y,w]=RUN_STEPS[i];
  const h=end-t,q=clamp((u-t)/h,0,1);
  return x+(y-x)*q*q*(3-2*q)+h*q*(1-q)*((1-q)*v-q*w);
}
export class Animator {
  constructor(ch, pl) {
    this.readAbility(pl.d);
    this.c = ch; this.p = pl; this.court = ch.court; this.left = !!pl.d.lefty; this.t = 0; this.seed = Math.random(); this.effort = this.court ? new Exertion(this.seed) : null; this.exM = this.exE = 0; this.T_ = { ...TEMPER[NATURE[pl.key] || 'stoic'] }; this.mi = new Mimic(ch, { lid: ch.look?.lid });
    const b = ch.bind, s = ch.scale; this.s = s; this.C = {}; for (const [a, n, x, y] of LIMB) this.C[a] = Q().setFromUnitVectors(b[n].clone().sub(b[a]).normalize(), V(x, y, 0)); this.Ci = {}; for (const k in PAR) { const c = this.C[PAR[k]]; if (c) this.Ci[k] = c.clone().invert(); }
    this.leg = (b[20].distanceTo(b[21]) + b[21].distanceTo(b[22])) * s; this.ank = b[22].y * s; this.toeH = b[23].y * s; this.mid = b[20].clone().add(b[24]).multiplyScalar(.5).sub(b[0]).multiplyScalar(s); this.palm = b[10].distanceTo(b[9]) * s * .95; this.Lua = ch.off[8].length() * s; this.Lfa = ch.off[9].length() * s;
    this.T = newPose(); this.U = newPose(); this.N = newPose(); this.NV = newPose(); this.In = new Inertia(); this.kU = this.kL = ''; this.tU = this.tL = 0;
    this.dg = { x: 0, z: 0, vx: 0, vz: 0, s: 0, g: 0 }; this.yaw = pl.yaw; this.tw = 0; this.ph = Math.random(); this.mov = false; this.back = false; this.lean = V(); this.pv = V(); this.warp = V(); this.drop = 0; this.hx = this.hy = 0; this.airA = null; this.air0 = null; this.snap = true; this.E = {}; this.pdy = 0; this.crouch = 0; this.land = null; this.hd = { 1: V(), [-1]: V() }; this.fid = null; this.fidT = .4 + Math.random() * 2;
    this.feet = [0, 1].map(i => ({ i, side: i ? -1 : 1, th: i ? 24 : 20, sh: i ? 25 : 21, ft: i ? 26 : 22, toe: i ? 27 : 23, lock: false, lx: 0, lz: 0, ly: 0, ox: 0, oz: 0, dy: 0, cw: 0, step: null, up: 0, pos: V() }));
  }
  // Form, substitutions and fatigue can change the live rating sheet
  // while this animator remains attached. Preserve each signature, but
  // let her current technique change the preparation and the recovery.
  readAbility(d){
    this.abilities=d;
    const {pow=.6,jump=.6,spd=.6,rec=.6,blk=.6,srv=.6}=d;
    const technique=v=>.65*ss(.42,1.05,v)+.35*clamp((v-.05)/1.15,0,1);
    this.power=technique(.76*pow+.24*jump);
    this.quickness=technique(spd);
    this.defence=technique(.83*rec+.17*spd);
    // Keep the calibrated bend margin at contact so the platform can
    // still rotate back toward the net during a chase.
    this.chaseReach=ss(.45,.98,.75*rec+.25*spd);
    this.service=technique(srv);
    this.seal=technique(blk);
  }
  placeFeet() { this.cityGait?.reset(); this.attackRun=null; this.c.runwayZ=0; this.setRead=null; this.takeoff=null; this.pursuit=null; this.runup = null; this.coverBeat = null; this.kitJump = null; this.stride = this.guardPose = this.impact = null; this.c.gripGap = 0; this.wristHistory = this.playArms = this.settled = null; this.returnArm = this.wasResting = false; this.snap = this.fresh = true; for (const f of this.feet) f.kd = null; this.sv = this.sx = undefined; this.yaw = this.p.yaw; this.mov = false; this.airA = null; this.air0 = null; this.aloft = this.attackPeak = 0; this.land = null; this.warp.set(0, 0, 0); this.drop = this.pdy = 0; this.pv.set(this.p.vx, 0, this.p.vz); this.hd[1].set(0, 0, 0); this.hd[-1].set(0, 0, 0); for (const f of this.feet) { f.lock = false; f.ox = f.oz = f.dy = f.up = 0; f.step = null; f.cw = 0; } for (const h of this.c.chains) h.init = false; for (const h of this.c.hem) h.init = false; }

  // The flight of the ball is known, so she can feel it coming: where it would pass through her head, chest or hips she sways out of its way, across the line it flies along.
  // Only the picture moves; where she stands for the rules of the match does not change. The arms still find the ball (see the reaching further down).
  dodge(t, dt, m) {
    const D = this.dg = this.dg || { x: 0, z: 0, vx: 0, vz: 0, s: 0, g: 0 }, p = this.p, P = m && m.ball && !m.ball.held && m.state !== 'point' && m.state !== 'preServe' && m.state !== 'serveWait' && m.state !== 'toss' ? m.ball.path : null; let gx = 0, gz = 0, near = 9;
    if (P && dt > 0) {
      const a = p.act, w = this.c.wp, q = this.dq = this.dq || {}, v = this.dv = this.dv || {}, s = this.s, own_ = a.tc !== undefined && (a.k === 'recv' || a.k === 'set' || a.k === 'hit'), hers = own_ && t < a.tc + .4 || a.k === 'blk' || a.k === 'hit' || !!p.air, tc = own_ && a.tc > t ? a.tc - t : 9, H = Math.min(.30, tc); P.at(t, q); if (Math.abs(q.x - p.x) < 9 && Math.abs(q.z - p.z) < 9) {
        let most = 0; for (let u = 0; u <= H + 1e-6; u += .025) { P.at(t + u, q); if (q.y < -.1 || Math.abs(q.x - p.x - p.vx * u) > 1.3 || Math.abs(q.z - p.z - p.vz * u) > 1.3) continue; P.vel(t + u, v); const l = Math.hypot(v.x, v.z), up = p.air ? p.air.v * u - 4.905 * ((t + u - p.air.t0) ** 2 - (t - p.air.t0) ** 2) : 0, mx = p.vx * u - D.x, mz = p.vz * u - D.z;
          for (const [b, y, r] of hers ? TRUNK_ : BY_) { const B = w[b], R = r * s + .105 + .015, dy = B.y + y * s + up - q.y; if (Math.abs(dy) >= R) continue; const rh = Math.sqrt(R * R - dy * dy), dx = B.x + mx - q.x, dz = B.z + mz - q.z; if (dx * dx + dz * dz > (rh + .16) * (rh + .16)) continue; let nx, nz, e; if (l > 1.2) { nx = -v.z / l; nz = v.x / l; e = dx * nx + dz * nz; if (Math.abs(dx * nz - dz * nx) > rh) continue; } else { const d = Math.hypot(dx, dz) || 1e-3; nx = dx / d; nz = dz / d; e = d; } const sd = D.s || (e < 0 ? -1 : 1), need = rh - e * sd; if (need > most) { most = need; near = u; D.n = sd; gx = nx * sd * need; gz = nz * sd * need; } } }
        if (most > 0 && !D.s) D.s = D.n; { const g = Math.hypot(gx, gz); if (g > .36) { gx *= .36 / g; gz *= .36 / g; } }
        // but never into the one who stands beside her
        if (gx || gz) for (const o of m.players || []) { if (o === p || o.on === false) continue; const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d > 1.3 || d < .01) continue; const nx = dx / d, nz = dz / d, over = gx * nx + gz * nz - Math.max(0, d - .74); if (over > 0) { gx -= nx * over; gz -= nz * over; } }
      }
    }
    if (dt > 0) { const on = gx || gz; if (on) D.g = .10; else if ((D.g -= dt) > 0) { gx = D.lx || 0; gz = D.lz || 0; } else D.s = 0; if (on) { D.lx = gx; D.lz = gz; } const W = on ? near < .06 ? 34 : 17 : 7, e = Math.exp(-W * dt); for (const [k, g] of [['x', gx], ['z', gz]]) { const d = D[k] - g, c = D['v' + k] + W * d; D[k] = g + (d + c * dt) * e; D['v' + k] = (D['v' + k] - W * c * dt) * e; } }
  }

  // Use the remaining flight for preparation. The clip and the authored
  // shoulder accents share a clock. Ball physics, plant and contact do not.
  gather(a,t) {
    const left=a.tc-t, b=this.m?.ball, end=a.p;
    if(!this.court || !b || !end || !(left>.035 && left<.54) || a.none || a.decoy ||
       a.k!=='recv' && a.k!=='set' && a.k!=='hit')return 0;
    const dive=a.style==='dive', spike=a.k==='hit';
    if(a.style==='sit' || a.style==='leave' || spike && (!this.p.air || a.tip))return 0;
    const range=Math.hypot(b.x-end.x,b.z-end.z,b.y-end.y);
    const gap=ss(.16,spike?.94:1.58,range);
    // Ease in from the run, unfold as the ball comes within reach.
    // No offset at either boundary, including the contact freeze.
    const lead=dive?.30:spike?.32:.54;
    const prep=ss(dive || spike ? .035 : .102,dive?.155:spike?.143:.263,left)*(1-ss(lead*.51,lead,left));
    return prep*(dive?.053:spike?.034:.078)*(.60+.40*gap);
  }

  // Keep some of the distance already covered for the braking step. Work
  // from actual travel, never the hidden aim. A stationary player doesn't
  // drift backwards. Release before take-off, or before the contact solve.
  lastStep(S,t) {
    const p=this.p, a=p.act, hit=a.k==='hit', block=a.k==='blk';
    const until=(hit || block ? a.tj : a.tc)-t;
    const recv=a.k==='recv' && a.style!=='leave' && a.style!=='sit';
    const active=!p.air && !a.none && !a.decoy && (recv || hit && a.run || block || a.k==='set');
    if(!active || !(until>.045) || p.fell && t<p.down+.12){
      this.stride=null;
      return;
    }
    if(this.stride?.act!==a)this.stride={act:a,x:p.x,z:p.z,dx:0,dz:0};
    const s=this.stride, dive=a.style==='dive';
    const dx=p.x-s.x, dz=p.z-s.z;
    s.x=p.x; s.z=p.z;
    const reserve=dive?.165:hit || block?.124:.24;
    const span=dive?.164:hit || block?.205:.285;
    // Accumulate on the run. Do not wind up on a short standing pass.
    const div=Math.max(1,Math.hypot(s.dx,s.dz)/reserve);
    const gain=(dive?.21:.27)*(1-ss(span,.76,until));
    s.dx=s.dx/div+dx*gain;
    s.dz=s.dz/div+dz*gain;
    const f=ss(dive || hit || block ? .045 : .105,span,until)/Math.max(1,Math.hypot(s.dx,s.dz)/reserve);
    this.c.root.x-=s.dx*f;
    this.c.root.z-=s.dz*f;
    if(!recv || !a.p || dive || S.loco || S.nofoot || S.legs || until>.55)return;
    // Shift across the planted feet on an easy pass; the forearms close
    // only on the rebound out of this dip.
    const w=ss(.113,.26,until)*(1-ss(.26,.55,until))*ss(0,.16,t-a.t0);
    if(w>0){
      // Stay on that foot even if the ball crosses the centreline.
      const side=s.side??=Math.sign((a.p.x-p.x)*Math.cos(this.yaw)-(a.p.z-p.z)*Math.sin(this.yaw)) || 1;
      this.c.hip.y-=.045*w;
      this.c.hip.x+=side*.056*w;
      if(!S.plant)S.plant=[side,.064*w,.060*w];
    }
  }

  // ---------- which clip, at which moment ----------
  choose(t, dt) {
    const p = this.p, a = p.fell && t < p.down + .12 && !p.air ? p.fell : p.act, S = this.S = { u: null, l: null, half: .085, yaw: null, tw: 1, look: .8, lowUp: 0, drop: 0, stand: false, nofoot: false, loco: false, warp: null, full: true, pitch: 0, arms: 0, yr: 13 }, v = Math.hypot(p.vx, p.vz), m = this.left; this.exM = 0; this.exE = 0;
    if(a.k==='recv') {
      if(this.m?.ev?.some(e=>e.type==='miss' && e.p===p))this.missedDig=a;
      S.missedDig=!!(a.whiff || a.none!=null || this.missedDig===a);
    }
    S.gather=this.gather(a,t);
    const act = (clip, time, o) => { S.u = S.l = { c: CLIP[clip], t: time, m }; Object.assign(S, o); }; if (this.fid && a.k !== this.fid.k) this.fid = null; this.sw = null;
    if (p.air && this.air0 !== p.air) {
      this.air0 = p.air; this.airA = a; this.ctS = null;
      this.ctT = t - (this.tG ?? -9) < .06 ? this.ctG : null;
      this.airL = 2 * p.air.v / G;
    } else if (p.air && this.airA && a !== this.airA && a.k === 'hit' && this.airA.k !== 'blk') {
      // A set can arrive after lift-off. Adopt it only if it belongs to
      // this flight. An approach queued for the next ball cannot rewind
      // a strike already on its way down.
      if(!this.airA.done && a.tc<=this.air0.t0+this.airL) this.airA=a;
    }
    // Only the named player is presenting. The other eleven can finish
    // their own preparations as the arrival camera comes down the aisle.
    if (this.court && this.m?.state==='intro' && p.on && (!a.on || a.still) &&
        ['pose','idle','ready','blkReady','bench'].includes(a.k)) {
      this.arrive(act,S);
      return;
    }
    // in the air, and the first steps of the landing
    if (this.airA) {
      const A=this.airA, t0=this.air0.t0, u=t-t0, L=this.airL, after=u-L, k=A.k;
      // Blend from the compressed landing into the low ready stance
      // before the source clip stands up for its own exit.
      const recovering=this.court && k==='hit' && !A.decoy && !A.whiff && !A.none && a.k==='ready';
      if ((k==='hit' || k==='serve') && after < (recovering ? .18 : .34) && (after<.1 || v<1.9)) {
        this.flight(act,t,A,t0,L);
        return;
      }
      if (k === 'blk' && after < .30 && (after < .08 || v < 1.6)) { const C = CLIP.block, M = C.m, up = L * .5; const ct = u < up ? lerp(M.tk, M.top, 1 - Math.pow(1 - u / up, this.court ? 1.31 : 2.1)) : after < 0 ? lerp(M.top, M.ld, (u - up) / (L - up)) : M.ld + after; act('block', ct, { half: .05, yaw: p.yaw, tw: 0, look: .55 }); S.arms = ss(0, this.court ? Math.min(.19,up*.68) : .10, u) * ss(L + .02, L - .14, u); S.lean = (A.lean || 0); { const j = WAY[p.key]?.j || {}, ar = ss(.02, .16, u) * ss(L + .01, L - .12, u), l = m ? 24 : 20, r = m ? 20 : 24, G_ = S.legp = [], g = (b, th, sh, w) => { w = Math.min(.9, w * ar); if (w > .01) G_.push([b, th, w], [b + 1, sh, w]); }; if (j.tuck) { g(l, 14, 82, j.tuck / 42); g(r, 8, 68, j.tuck / 42); } if (j.split) { g(r, -26, 48, j.split / 32); g(l, 18, 44, j.split / 32); } if (j.lift) { g(r, -38, 78, j.lift / 38); } } this.exM = after > -.1 ? 1 : 3; if (A.bt !== undefined) { const d = t - A.bt, q = this.side(A.bp); S.ik = { h: A.wallHand || (q > .26 ? 'L' : q < -.26 ? 'R' : 'LR'), w: ss(-.115, -.014, d) * (1 - ss(.029, .148, d)), k: 'blk', p: A.joust?this.joustTarget(A,d):A.bp }; } return; } if (after > .02 || k === 'set' || k === 'recv') { if (k !== 'set' && k !== 'recv') this.airA = null; else if (after > .02) this.airA = null; } }
    const base = this.base(a, t); let up = null; const K = p.shv && t < p.shv.t1 + .10 && !p.air && p.down <= t ? p.shv : null, held = d => K && d > .05 ? .05 + Math.min(d - .05, K.T - .05) * .20 + Math.max(0, d - K.T) : d; // a heavy ball is driving her back: she stays down in it until her shoes grip again
    switch (a.k) {
      case 'hit': if (!a.run && !p.air && a.fl > .30 && v < 2.4 && t < a.start && t - a.t0 > .32) { up = { c: CLIP.excited, t: 3.74 + .16 * Math.sin(t * 8 + this.seed * 6), m }; S.half = .15; this.calls = true; S.look = .85; } else this.calls = false; /* calls for the ball */ if (a.run && t >= a.start - .02) { const nm = this.hitClip(a), C = CLIP[nm], left = a.tj - t; let ct = C.m.tk - left; if (left < .05) ct = C.m.tk - .05 + (.05 - left) * .10; this.ctG = clamp(ct, 0, C.m.tk - .03); this.tG = t; act(nm, this.ctG, { half: .075, yaw: this.runYaw(a, 1, v), tw: 0, look: .7, yr: 16 }); this.exM = left < .3 ? 3 : 0; return; } break;
      case 'serve': { const jump = a.style === 'jump', C = CLIP[jump ? 'jserve' : 'sserve'], M = C.m, r = a.rel ?? a.t0 + .2; let ct; if (t < r) ct = M.rel - (r - t) * (jump ? 1.6 : 1); else if (jump) { ct = M.rel + (t - r) / Math.max(.2, a.tj - r) * (M.tk - M.rel); if (ct > M.tk - .04) ct = M.tk - .04 + (t - a.tj) * .1; } else ct = this.swingTime(t, a, r, M, a.tc + .5); this.ctG = Math.max(0, ct); this.tG = t; act(jump ? 'jserve' : 'sserve', this.ctG, { half: .10, yaw: p.yaw, tw: 0, look: jump ? .8 : .7 }); if (!jump && a.tc !== undefined) this.sw = { d: t - Math.max(a.tc, (a.swing ?? -9) + .05), sd: this.left ? 1 : -1, skipInk:!!a.whiff }; if (!jump && !a.whiff) S.warp = this.hitWarp('sserve', t, a); this.exM = 3; return; }
      case 'recv': { const d = t - a.tc - S.gather; if (a.none && a.style !== 'dive' && t - a.none > .07) { this.exM = 3; break; } /* she was not told to play it: the arms come apart, the ball is gone */ if (a.style === 'leave') { if (d > -.45) up = { c: CLIP.blkready, t: this.t, m }; break; }
        if (a.style === 'sit') {
          // A hard dig changes state on contact. Keep the forearm platform
          // through impact before releasing the hands for the fall.
          const impact = t - a.t1;
          if (a.p && impact < .14) {
            const w = 1 - ss(.03, .14, impact);
            S.ik = { h:'LR', w, j:w, k:'plat', p:a.p, sink:.022 };
            S.warp = this.warpTo('pass', CLIP.pass.m.hit, this.seed > .5, a, impact, .45, 'pass');
            if (S.warp) S.warp.w *= w;
          }
          const u = t - a.t1, sm = CLIP.sit.m; a.syaw = a.syaw ?? this.yaw; const o = { half: .07, yaw: a.syaw, tw: 0, look: .45, nofoot: u > .22 && u < 1.05, yr: 20 }; if (u < .62) act('sit', sm.hit + u * 1.12, o); else act('getup', .10 + (u - .62) * 1.38, o); S.u.m = S.l.m = this.seed > .5; this.exM = u < .45 ? 5 : u < 1.1 ? 3 : 0; this.exE = u < .9 ? 3 : 0; return; } // knocked over by the ball
        if (a.style === 'dive') {
          // A pancake needs a trailing lower body. The kneeling slide clip
          // plants the reaching-side shoe exactly where the palm must land.
          if (d<=-.30) break;
          // Choose one side from the last step in the receiver's frame.
          // The ball can cross the midline while she is sliding. Switching
          // a mirrored clip there swaps both knees and the reaching hand.
          if (this.rescue?.a!==a) this.rescue=this.planSave(a,d);
          const plan=this.rescue;
          const {j,fist,md,sl,roll}=plan;
          if(j){
            if(d>=.45) break;
            act('pass', CLIP.pass.m.hit+clamp(d,-.26,.38),{half:.08,look:.95,yaw:p.yaw});
            S.kick={j,d,point:a.p};
            return;
          }
          const nm = roll ? 'roll' : 'dive', M = CLIP[nm].m;
          // A low pancake may use the one-handed dive even on a longer
          // fall. Spend the extra time pushing up, never snap to standing.
          const end = a.how==='roll' ? 1.07 : a.how==='slide' ? .84 : 1.12;
          if (d <= -.30 || d >= end) break;
          const u = !roll && d>.10 ? .10+(d-.10)*1.02/(end-.10) : d;
          // Do not cram the split and first planted knee into four
          // frames after a pancake. Borrow time from the floor glide
          // and the final rise. The contact and return cues stay put.
          const ct = u < 0 ? M.hit + u : roll ? M.hit + u * 1.30 :
            u < .10 ? M.hit + u * 1.2 :
            u < .35 ? lerp(M.hit + .12, 1.411, (u - .10) / .25) :
            u < .74 ? lerp(1.411, M.push, (u - .35) / .39) :
            lerp(M.push,CLIP.dive.dur-.014,(u-.74)/.38);
          if (d<-.05 && a.p) {
            const dx=a.p.x-p.x,dz=a.p.z-p.z;
            if(dx*dx+dz*dz>.09) {
              const wanted=Math.atan2(dx,dz)-plan.bias;
              const turn=wrap(wanted+this.aside(a,wanted)-plan.yaw);
              const amount=Math.max(0,t-plan.time)*5.2;
              plan.yaw+=clamp(turn,-amount,amount);
            }
            plan.time=t;
          }
          act(nm, ct, { half: d < -.1 ? .05 : .075, yaw: plan.yaw, tw: 0, look: d < .25 ? .7 : roll && d < .75 ? 0 : .35, nofoot: u < (roll ? .86 : .92), yr: 22 });
          S.u.m = S.l.m = md;
          S.warp = this.warpTo(nm, M.hit, md, a, d, .85, 'dive');
          S.ik = { fist, h: sl ? (md ? 'R' : 'L') : 'LR', w: ss(-.13, -.02, d) * (1 - ss(.03, .16, d)), j: ss(-.30, -.12, d) * (1 - ss(.06, .20, d)), k: sl ? 'slide' : 'dive', p: a.p };
          if(sl && this.court && a.p) {
            // Let the reaching arm start with the dive rather than
            // snapping from below the shoulder when the ball is close.
            // A missed dig keeps its body roll, never its ball target.
            const phase=t-a.tc;
            // Start reaching before the shoulder drops. On a late turn the
            // chest is still crossing the path of the leading hand.
            S.ik.prepare=ss(-.252,-.053,phase)*(1-ss(.02,.165,phase));
            S.slideRoll={side:md?-1:1,phase};
          }
          this.exM = d < .2 ? 1 : 3;
          this.exE = d > .1 && d < .5 ? 3 : 0;
          return;
        }
        if (a.style === 'over') { const nm = a.how === 'over2' ? 'over2' : 'set', M = CLIP[nm].m; if (d > -.44 && d < .42) { up = { c: CLIP[nm], t: M.hit + d, m: false }; S.ik = { h: 'LR', w: ss(-.15, -.02, d) * (1 - ss(.02, .10, d)), f: ss(-.42, -.20, d) * (1 - ss(0, .08, d)), k: 'set', p: a.p }; S.warp = this.warpTo(nm, M.hit, false, a, d, .4, 'set'); S.look = .5; } break; }
        if (d > -.52 && held(d) < (a.how === 'lunge' ? .62 : .50)) { const nm = a.how === 'stepin' ? 'stepin' : 'pass', M = CLIP[nm].m, mm = nm === 'pass' && this.seed > .5; up = { c: CLIP[nm], t: M.hit + held(d), m: mm }; S.half = d < -.25 ? .075 : .05; S.ik = { h: 'LR', w: ss(-.19, -.03, d) * (1 - ss(.04, .20, d)), j: ss(-.38, -.18, d) * (1 - ss(.06, .22, d)), k: 'plat', p: a.p }; S.warp = this.warpTo(nm, M.hit, mm, a, d, a.how === 'lunge' ? .75 : .45, 'pass'); if (a.how === 'lunge' && S.warp) { S.warp.e = this.meetOn('pass', M.hit, mm, 'lunge', .62, a.sd < 0, 'pass'); S.warp.up = .24; } S.look = .45; this.exM = d > -.25 && d < .2 ? 3 : 0; if (a.brace && d < .05) { const w = ss(-.45, -.12, d); S.drop += .06 * w; S.spread = [.065 * w, .08 * w]; S.spq = 12; } /* she sees it coming and plants herself */
          if (a.how === 'lunge' && d > -.36) { const lt = d < -.04 ? lerp(.12, .62, (d + .36) / .32) : d < .22 ? .62 + (d + .04) * .35 : 2.30 + (d - .22) * 1.7; S.legs = { c: CLIP.lunge, t: lt, m: a.sd < 0 }; } } else S.lowUp = 1; break; }
      case 'set': { const d = t - a.tc - S.gather; if (a.how === 'bump' && !a.dump) { if (d > -.50 && d < .48) { const M = CLIP.pass.m; up = { c: CLIP.pass, t: M.hit + d, m: this.seed > .5 }; S.half = .07; S.ik = { h: 'LR', w: ss(-.19, -.03, d) * (1 - ss(.04, .20, d)), j: ss(-.38, -.18, d) * (1 - ss(.06, .22, d)), k: 'plat', p: a.p }; S.warp = this.warpTo('pass', M.hit, this.seed > .5, a, d, .5); S.look = .5; S.pitch -= 17 * ss(-.24, -.05, d) * (1 - ss(.28, .46, d)); /* it goes straight up again: chest and chin stay out of its way */ this.exM = 3; } break; }
        const nm = a.how === 'setj' || a.how === 'setlow' ? a.how : 'set', M = CLIP[nm].m, pre = nm === 'setj' ? .62 : nm === 'setlow' ? .72 : .46; if (d > -pre && d < (nm === 'set' ? .46 : .56)) { const du = a.dump && d > 0, bk = a.dir === 'back' && d > 0 && nm !== 'setlow'; up = du ? { c: CLIP.spike, t: CLIP.spike.m.hit + d * .15, m } : bk ? { c: CLIP.setb, t: CLIP.setb.m.hit + d * .8, m: false } : { c: CLIP[nm], t: M.hit + d, m: false }; S.half = du ? .05 : bk ? .07 : .08; S.ik = { h: a.dump || a.how === 'one' && !this.court ? (this.left ? 'L' : 'R') : 'LR', w: ss(-.15, -.02, d) * (1 - ss(.012, .07, d)), f: a.dump || a.how === 'one' && !this.court ? 0 : ss(-.44, -.20, d) * (1 - ss(0, .08, d)), k: 'set', p: a.p }; S.warp = this.warpTo(nm, M.hit, false, a, d, .5, 'set'); if (a.dir === 'back' && nm === 'setlow') S.pitch = -16 * ss(0, .1, d) * (1 - ss(.3, .46, d)); S.look = d < .05 ? .6 : .7; this.exM = d > 0 && d < .4 ? 1 : 0; } break; }
      case 'blk': if (a.tj !== undefined && !p.air) { const left = a.tj - t, M = CLIP.block.m; if (left < .34 && left > -.40 && v < 2.4) { act('block', clamp(M.tk - left, .02, a.soft ? .47 : M.tk - .004), { half: .09, yaw: p.yaw, tw: 0, look: .6 }); S.re = true; this.exM = 3; return; } } break;
      case 'five': this.five(act, t, a); return;
      case 'joy': { const q = this.card; if (q && t >= q.t0 && t < q.t0 + q.T) { const J = q.J, u = t - q.t0; this.play(S, q, J, u); if (v < 1.1 || S.hy > .01) { if (J.clip) act(J.clip, Math.min(J.c0 + u * J.cr, J.c1 - .01), { half: .13, look: this.camP ? .5 : 0 }); else act('idle2', this.t * .9 + this.seed * 9, { half: .15, look: q.look ?? .55, stand: true }); S.u.m = S.l.m = J.clip ? this.seed > .5 : false; S.re = true; return; } this.exM = 2; break; } if (q && t < q.t0) { S.pose = null; this.cardE = null; if (v < 1.1) { act('bounce', this.t * 1.1 + this.seed * 5, { half: .16, look: .4, stand: true }); S.re = true; return; } this.exM = 2; break; } if (v < 1.1) { this.cheer(act, t, a); return; } this.exM = 2; this.exE = a.v > .4 ? 2 : 0; break; }
      case 'comfort': if (v < .8) { this.comfort(act, t, a); return; } this.exM = 5; break;
      case 'talk': { const q = this.card;
        if (this.m?.state==='timeout' && q?.nm?.startsWith('ear') && v<1.1 && Number.isInteger(p.arc) &&
            Math.hypot(p.goal.x-p.x,p.goal.z-p.z)<.38) {
          this.listen(S,q,t);
          act('idle2',this.t*(.77+.23*this.seed)+this.seed*9,{half:.24,look:.85,stand:true});
          S.re=true; return;
        }
        if(this.cityGait && q && t>=q.t0 && t<q.t0+q.T && v<.4) {
          this.play(S,q,q.J,t-q.t0);
          this.cityGait.cycle(S,this.base(a,t),v,dt);
          S.half=.18;S.look=.75;S.re=true;
          return;
        }
        if (q && !this.cityGait && v < 1.1 && t >= q.t0 && t < q.t0 + q.T) { this.play(S, q, q.J, t - q.t0); act('idle2', this.t * .9 + this.seed * 9, { half: .30, look: .75, stand: true }); S.re = true; return; } break; } // round the coach
      case 'sad': { const q = this.card; if (q && v < 1.1 && t >= q.t0 && t < q.t0 + q.T) {
        // A diver must finish getting up before the first reaction beat.
        if(q.armed){q.t0=t;q.armed=false;}
        this.play(S, q, q.J, t - q.t0); act('idle2', this.t * .9 + this.seed * 9, { half: .22, look: 0, stand: true }); S.re = true; return;
      }
      // Waiting teammates do not start a second unrelated clip in
      // the few tenths of a second before they react to the whistle.
      if(q?.armed && q.J?.mistake && v<1.1){
        act('idle2',this.t*.9+this.seed*9,{half:.24,look:.26,stand:true});
        S.re=true; return;
      } } if (v < 1.1) { this.mope(act, t, a); return; } this.exM = 4; break;
      case 'pose': this.posing(act, t, a); return;
      case 'serveIdle': {
        this.feetUnder(S,base,v,dt,null);
        if(!S.loco) act('sserve',.10+.08*Math.sin(this.t*1.7),{half:.14,stand:true});
        prepareServe(this,S,dt);
        return;
      }
    }
    // Save the incoming pass before the simulation assigns her next job.
    // A 50 ms frame can jump right over the old 30 ms capture window.
    // Only play the follow-through once the original contact is due.
    if (a.k === 'recv' && (a.style === 'plat' || a.style === 'over') && t >= a.tc - .08) this.tail = a; else if (!up && this.tail && a.k !== 'recv' && !p.air) { const d = held(t - this.tail.tc); if (d >= 0 && d < .36 && !(a.k === 'set' && a.tc - t < .5)) { const T = this.tail, over = T.style === 'over', C = CLIP[over ? (T.how === 'over2' ? 'over2' : 'set') : T.how === 'stepin' ? 'stepin' : 'pass']; up = { c: C, t: C.m.hit + d, m: C === CLIP.pass && this.seed > .5 }; S.look = .6;
      if (over) {
        // Keep the finger cradle while the simulation assigns the next attack.
        S.ik = { h: 'LR', w: 1 - ss(.02, .10, d), f: 1 - ss(0, .08, d), k: 'set', p: T.p };
        S.warp = this.warpTo(T.how === 'over2' ? 'over2' : 'set', C.m.hit, false, T, d, .4, 'set');
      } else { S.ik = { h: 'LR', w: 1 - ss(.04, .20, d), j: 1 - ss(.06, .22, d), k: 'plat', p: T.p }; S.warp = this.warpTo(T.how === 'stepin' ? 'stepin' : 'pass', C.m.hit, up.m, T, d, T.how === 'lunge' ? .62 : .45, 'pass'); } if (T.how === 'lunge') S.legs = { c: CLIP.lunge, t: d < .22 ? .62 + (d + .04) * .35 : 2.30 + (d - .22) * 1.7, m: T.sd < 0 }; } else this.tail = null; }
    // standing, side-stepping or running underneath
    if (!up && !p.air && (a.k === 'idle' || a.k === 'ready' || a.k === 'blkReady') && this.fidget(act, S, t, dt, v)) return;
    this.feetUnder(S, base, v, dt, up); if (!up && !p.air) this.ways(S, a, v); if (up) { S.u = up; if (S.legs && v < 3.0) { S.l = S.legs; S.stand = S.loco = false; S.re = true; S.half = .07; } else if (S.l === base || S.stand) { S.l = up; S.stand = false; S.re = true; } else S.tw = 1; }
    if(this.pursuit && S.loco && !up && !S.nofoot && !this.back &&
       a.k==='ready' && S.u===S.l && this.m && !this.m.hold && ['toss','pass','set'].includes(this.m.state)){
      const move=this.pursuit;
      if(move.pace>.36)move.chasing=true;
      if(move.chasing && v<3.85){
        const w=1-ss(.68,3.85,v);
        S.brace={w,pose:base};
        S.drop+=.043*w;
        S.pitch+=12*w;
      }
    }
    if (K && up) { const u = (t - K.t0) / K.T, w = Math.min(1, .45 + K.d), k = w * (1 - ss(.80, 1.15, u)); S.l = S.legs || up; S.loco = S.stand = false; S.re = true; S.nofoot = u < 1; S.half = .05; S.drop += .13 * k * ss(0, .22, u); S.pitch += k * (15 * ss(.12, .55, u) - 13 * ss(0, .06, u) * (1 - ss(.08, .30, u))); S.spread = [.085 * k, .10 * k]; S.spq = 22; S.yaw = p.yaw; this.exM = 3; this.exE = u < .5 ? 3 : 0; }
  }

  arrive(act,S) {
    const p=this.p, i=(!p.act.still ? p.act.v : null) ?? p.slotNow ?? p.d.no;
    const side=(i+(p.team||0))%2?1:-1;
    const phase=this.t*(.86+.03*(p.d.no%7))+(i*1.71+(p.team||0)*.43)%3.72 + (WAY[p.key]?.r[4] ?? 0)*12;
    act(i%3===0?'idle1':'idle2',phase,{half:.22,look:0,stand:true,yaw:p.yaw});
    const face=warmUp(p,phase,side,this.left,this.seed,S);
    this.cardE=[face,face];
    S.spread=[.018+.027*(i%3),side*(.044+.035*(i%4))];
  }

  // how she stands, waits and walks: her own way, see ways.js
  ways(S, a, v) {
    const W = WAY[this.p.key], m = this.m, k = a.k, p = this.p, st = m && m.state, calm = st === 'preServe' || st === 'serveWait', T = this.t + this.seed * 9; if (!W || !p.on || k !== 'idle' && k !== 'ready' && k !== 'blkReady' && !(this.court && k==='recv' && a.tc-m.t>.52)) return; const loco = S.loco && v > .5, P = this.pz_ ? POSE[this.pz_] : null, w = this.pw_ || 0;
    if (P) { S.wpi = (P.pitch || 0) * w; S.drop += (P.drop || 0) * w; S.wro = (P.roll || 0) * w * (this.pm_ ? 1 : -1); } else S.wpi = S.wro = 0;
    if (loco) { if (calm && v < 3.4 && !p.skip && !p.slump) { S.pose = W.k === 'loose' ? null : W.k; S.wpi += W.r[2] * .25; } return; }
    const osc = (h, f, o = 0) => f ? h * Math.sin((T * f + o) * TAU) : 0;
    if (this.court && (calm || st==='toss' || st==='pass' || st==='set' || m.dig || k==='blkReady' || k==='ready')) {
      this.courtRead(S,W,calm,k==='blkReady');
      return;
    }
    if (k === 'blkReady') { S.pose = W.n; S.drop += .02 + W.r[1] * .35 + Math.abs(osc(W.r[4] * .7, W.r[5] * .5)); S.wpi += W.r[2] * .4; return; }
    if (k === 'idle' || p.team === m.serving && calm) { // our own serve: everybody passes the time differently, and changes her mind now and then
      if ((this.wT = (this.wT ?? this.seed * 3) - (this.dt_ || 0)) <= 0) { this.wT = 3.2 + this.seed * 2.6 + Math.random() * 2.5; this.wI = ((this.wI ?? Math.floor(this.seed * 7)) + 1) % W.w.length; } S.pose = st === 'toss' || !calm ? p.z * p.s < 3 ? W.n : W.r[0] : W.w[(this.wI ?? Math.floor(this.seed * 7)) % W.w.length]; S.wro += osc(W.r[6] || .9, W.r[7] || .4); S.yaw = (S.yaw ?? p.yaw) + W.r[3] * .8 * D2R; S.spread = W.f === 1 ? [.085, 0] : W.f === 2 ? [.035, .11] : [.01 + .03 * this.seed, .03 * this.seed]; return; }
    const [arms, dr, pi, yw, bo, hz, sw, sh] = W.r, live = !calm && st !== 'toss'; S.pose = live && (arms === 'knees' || arms === 'clasp' || arms === 'one' || arms === 'loose') ? (dr > .02 ? 'open' : 'low') : arms; S.drop += dr + Math.abs(osc(bo, hz * .5)); S.wpi += pi; S.wro += osc(sw, sh); S.yaw = (S.yaw ?? p.yaw) + yw * D2R;
  }
  // Keep reading the court while waiting. Blend in shoulder space so a
  // toss, a new setter or a change of lane never goes through a rest T-pose.
  courtRead(S, W, calm, blocking) {
    const m=this.m, p=this.p, b=m.ball, own=p.team===m.serving;
    // A front-row outside hitter can be pulled deep into serve receive.
    // Read her actual lane there. Keep the row stable while teams rotate.
    const lane=(calm ? p.goal?.z ?? p.z : p.z)*p.s;
    const front=lane<2.85, toss=m.state==='toss' && !m.dig;
    const wait=calm || toss;
    const net=front && own && (wait || (m.dig?.def!==p.team && p.act.k==='idle'));
    const libero=p.role==='L', setter=p.role==='S';
    const style=W.r, turn=(m.score?.[0]||0)+(m.score?.[1]||0);
    const phase=this.t*(.94+.065*(p.d.no%5))+this.seed*TAU;
    const settle=Math.sin(phase), lean=Math.sin(phase*.69+.51);
    const side=(this.left?-1:1)*((turn+p.d.no)%2 ? 1 : -1);
    // Split-step off the actual toss. Read the ball laterally after it
    // crosses the net without following the tiny jitter of the spin.
    const load=calm?0:toss?ss(.03,.52,m.t-(m.server?.act?.t0??m.t)):1;
    const read=clamp(((b?.x??p.x)-p.x)*Math.cos(p.yaw)*.22,-1,1)*load;
    let mode='pass';
    if(blocking) mode='block';
    else if(net) mode=p.role==='MB' ? 'middle' : p.role==='OPP' ? 'line' : 'wing';
    else if(setter) mode='set';
    else if(libero) mode='dig';
    else if(own && wait) mode='cover';
    else if(front) mode=p.role==='MB'?'short':'seam';
    else if((p.d.no+turn)%3===0) mode='seam';
    const form=READY[mode], bias=style[3]/20;
    // Net players rise onto the balls of their feet and track with a
    // leading hand. Passers shift lower, hands forward, before the toss.
    const row=blocking || setter ? 0 : front ? 1 : -1;
    const shift=lean*(1-.66*load);
    S.drop+=row<0 ? .028+.012*shift : -.010*row;
    S.wpi+=row<0 ? 4+1.6*shift : -2*row;
    S.wro+=side*shift*(front ? 1.1 : 2.2);
    const push=side*(.55+.33*lean);
    S.guard={mode,form,row,shift,read,push,load,bias,settle,wide:style[0]==='open'||W.f===1};
    S.drop+=form.drop+clamp(style[1]*.35,-.01,.036)+.005*settle+.023*load;
    S.wpi+=form.pitch+.40*style[2]+1.02*settle+3*load;
    S.wro+=1.5*lean+1.3*bias+read*3;
    S.yaw=(S.yaw??p.yaw)+(style[3]*.44+push*2)*D2R;
    // Start with each player's own waiting pose, then converge on the
    // passing lane on the toss. The libero settles earlier than the setter.
    const rest=blocking || !wait ? 0 : 1-ss(.04+.23*this.seed,.84+.13*this.seed,load);
    if (rest>0) {
      const name=net && p.role==='MB' ? 'high' :
        net && p.role==='OPP' ? 'one' : net && W.n==='wide' ? 'wide' : style[0];
      const bounce=style[4]*Math.sin(TAU*this.t*style[5]+phase);
      const high=name==='high' || name==='one' || name==='chest' || name==='clasp' || name==='loose';
      const shiftY=own ? (high?-.032:.021) : libero ? .006 : high ? -.137 : -.072;
      S.drop+=rest*(shiftY+style[1]*.48+bounce-.026*lean);
      S.wpi+=rest*((high?-11:name==='knees'?5:-3)+style[2]*.43+3*lean);
      S.wro+=rest*(side*3.8+style[6]*settle);
      S.yaw+=rest*(style[3]*.58+side*3)*D2R;
      Object.assign(S.guard,{rest,hands:WAIT[name],leadSide:side});
    }
    // Before the toss the blockers have no one to block. Let them show
    // a coverage signal one at a time. One passer stays low as an anchor.
    if (rest>0 && S.stand && !blocking) {
      const slot=(p.slotNow??p.d.no)+turn;
      const deep=!own && (libero || (!front && Math.abs(p.goal?.x ?? p.x)<.65));
      const phase=this.t*(.89+.045*(p.d.no%5))+slot*1.97+this.seed;
      const check=ss(-.68,.88,Math.sin(phase)), sway=Math.sin(phase*.73);
      const pair=deep?['knees','low']:setter?['clasp','one']:
        [['loose','one'],['clasp','loose'],['hip','chest'],['one','low'],
         ['reset','loose'],['loose','open']][slot%6];
      const a=WAIT[pair[0]], b=WAIT[pair[1]];
      S.guard.deep=deep;
      S.guard.hands=a.map((hand,j)=>hand.map((v,k)=>lerp(v,b[j][k],check)));
      S.guard.leadSide=side;
      if(!deep && calm) {
        const clip=slot%4===0?'idle1':'idle2';
        S.l=S.u={c:CLIP[clip],t:phase*.73,m:side<0};
        S.half=.18;
      }
      const sink=deep ? .035+.034*check : .006+.032*check+.013*(slot%3);
      S.drop=lerp(S.drop,sink,rest);
      S.wpi=lerp(S.wpi,deep?11+4*check:(own?-1:3)+4*check,rest);
      S.wro+=side*rest*3.4*sway;
      S.yaw+=rest*(side*7+8*sway)*D2R;
      S.guard.feet=[deep?.032:.012+.025*(slot%4),side*(.034+.036*(slot%4))];
    }
    // One call for coverage per preparation, on the inside hand. The
    // partner settles first, then the caller drops into her split step.
    // preServe and serveWait both reset stT. Don't repeat the signal.
    if (!calm) this.prepareAt = null;
    const elapsed=calm ? m.t-(this.prepareAt ??= m.t) : 0;
    const arm=front ? (p.x*p.s>0 ? 1 : -1) : side;
    const start=.12+this.seed*.55+(p.d.no%3)*.14;
    // One caller per side. Do not conduct an eleven-player wave.
    const caller=own ? 2+turn%3 : [6,5,1][turn%3];
    const cue=calm && p.slotNow===caller ? ss(start,start+.32,elapsed)*(1-ss(start+.55,start+.97,elapsed)) : 0;
    const call=cue*(front||setter||libero ? 1 : .48);
    const split=toss ? ss(.12,.52,load)*(1-ss(.54,1,load)) : 0;
    const follow=ss(.06,.6,Math.abs(read))*(front ? .5 : 1);
    S.guard.call=call;
    S.guard.arm=arm;
    S.guard.split=split;
    S.guard.follow=follow;
    S.wpi+=3.8*split+1.7*follow-3*call;
    S.drop+=.028*split+.012*follow-.016*call;
    S.wro+=arm*2.4*call+1.6*read;
    S.yaw+=(arm*6*call+3*read)*D2R;
    if(S.stand) {
      // The captured receive already has the feet apart. Offset one foot
      // for a short pass or a setter's release instead of widening it again.
      const stagger=front || setter || W.f===2;
      S.spread=p.act.k==='idle' ? [W.f===1 ? .092 : .060, stagger ? .093 : .038] :
        [libero ? .032 : 0, stagger ? .113 : .042];
      S.spread[0]+=rest*(W.f===1 ? .047 : W.f===2 ? -.067 : -.038);
      S.spread[1]+=rest*(W.f===2 ? .090 : .036);
      if(S.guard.feet) S.spread=S.spread.map((v,i)=>lerp(v,S.guard.feet[i],rest));
    }
  }

  // React through the supporting leg, shoulders and eyes. Never borrow
  // a contact arm, a partner's hand or a landing for a reaction.
  supportReaction(S) {
    const p=this.p,m=this.m,state=responseOf(m),beat=state?.beat;
    if(!beat || !p.on || p.air || p.fell && m.t<p.down+.9 || S.ik || S.hold ||
       S.exchange || this.card?.J?.paired || this.wince || this.land) return;
    const {kind,player,team,weight,at}=beat;
    const own=p.team===team, hero=player===p;
    const nature=NATURE[p.key];
    const lively=nature==='hot' || nature==='sunny' || nature==='prank';
    const choice=(p.d.no+state.turn+Math.floor(5*this.seed))%3;
    const side=p.x>0?-1:1;
    const elapsed=m.t-at;
    const breakRun=kind==='point' && beat.brokenRun>=2;
    const streak=kind==='point' && m.streak?.[team]>=3;
    if(kind==='reversal' || breakRun || streak){
      if(m.state!=='point' || (p.act.k!=='joy' && p.act.k!=='sad'))return;
      const t=elapsed-(hero?.1:.14+.18*this.seed);
      if((streak || breakRun) && !hero && choice===1){
        const glance=ss(.02,.19,t)*(1-ss(.35,.68,t));
        const turn=player ? clamp((player.x-p.x)*8,-24,24) : side*13;
        (S.add??=[]).push([4,(breakRun && own ? -9 : 7)*glance,turn*glance]);
        if(glance>.4)S.reaction=own ? (lively?'open':'warm') : 'focus';
        return;
      }
      const first=ss(.015,.22,t)*(1-ss(.24,.54,t));
      const reply=ss(.26,.43,t)*(1-ss(.46,.75,t));
      if(!first && !reply)return;
      const response=own ? (lively?-7:-4)*first+5*reply : (choice===1?-4:5)*first+4*reply;
      // Celebration cards already place both hands relative to the
      // chest. Keep their arm and torso targets, add only a head beat.
      if(!S.solo)(S.add??=[]).push([2,response,side*(choice-1)*first*3]);
      (S.add??=[]).push([4,.64*response,0,side*reply*5]);
      if(first>.3)S.reaction=own?(hero?'grin':lively?'open':'oh'):['shock','bitter','worry'][choice];
      return;
    }
    if(kind==='point' || hero || S.solo || !S.guard || S.rest || m.state==='point' ||
       m.beat?.who===p || m.dig?.b?.p===p || m.hit?.p===p ||
       (p.act.k!=='idle' && p.act.k!=='ready'))return;
    const range=Math.hypot(p.x-player.x,p.z-player.z);
    const t=elapsed-.025-.12*this.seed-.013*Math.min(9,range);
    const free=(1-ss(.18,1.2,Math.hypot(p.vx,p.vz)))*weight;
    const hold=kind==='hold';
    const w=free*ss(0,hold?.26:.17,t)*(1-ss(hold?.51:.21,hold?.89:.57,t));
    if(w<=0)return;
    const intensity=w*(lively?1:.75);
    const dip=hold ? (own?.53:1) : !own?.58:choice===1?.2:-.67;
    S.drop+=.039*intensity*dip;
    S.wpi+=6.8*intensity*dip;
    S.wro+=side*(choice+1)*1.15*intensity;
    S.guard.brace=intensity;
    S.guard.raise=hold?.035:own && lively?.103:.052;
    S.guard.side=side;
    if(w>.34)S.reaction=hold?(own?'focus':'think'):own?(lively?'open':'bold'):choice===2?'oh':'hurry';
  }

  // A little slack in the stance between touches. Shoulders, wrist and
  // fingertips settle at different times; weight goes through the foot locks.
  offBall(S,dt) {
    const p=this.p, m=this.m, cue=S.guard;
    if (!cue || !m || m.over || !p.on || p.air || S.ik || S.cp || S.solo ||
        p.act.k==='blkReady' || p.act.k==='recv' || m.beat?.who===p) {
      this.restWeight=0;
      return;
    }
    const calm=m.state==='preServe' || m.state==='serveWait';
    const b=m.ball;
    const space=calm ? 1 : b ? ss(2.15,4.9,Math.hypot(b.x-p.x,b.z-p.z)) : 0;
    const available=space*(1-ss(.08,.52,Math.hypot(p.vx,p.vz)));
    const limit=calm ? 1 : .31;
    const prior=this.restWeight||0;
    const w=this.restWeight=prior+clamp(limit-prior,-dt*6,dt*3.8);
    if (!available || !w) return;
    const beat=restBeat(p.key,this.t,this.seed);
    if (!beat) return;
    const {kind,u}=beat;
    const side=kind==='roll' ? (this.left?1:-1) : beat.side;
    const amp=beat.amount*w*available*(calm ? 1-.94*cue.call : 1-cue.split);
    if (amp<=0) return;
    const pulse=(a,b,c,d)=>amp*ss(a,b,u)*(1-ss(c,d,u));
    const lead=pulse(0,.30,.39,.84), trail=pulse(.12,.46,.60,1);
    const settle=pulse(.41,.61,.66,.98);
    const pose=S.cp={};
    const move=S.rest={kind,side,u,amp,raise:0,out:0,reach:0,palm:0,wrist:0};
    switch(kind) {
      case 'rock': // settle over one knee, let the far arm counterbalance
        pose.shift=side*.048*trail;
        pose.roll=side*(3.2*trail-1.4*lead);
        pose.tw=side*4*lead;
        S.drop+=.038*lead-.012*settle;
        move.side=-side;
        move.out=.078*trail;
        move.raise=.046*lead;
        move.palm=.34*trail;
        break;
      case 'dip': { // two unequal flexions, no foot slide or jump
        const spring=pulse(0,.17,.21,.45)+.56*pulse(.44,.59,.62,.95);
        S.drop+=.061*spring;
        pose.pitch=5*spring;
        pose.shift=side*.021*(lead-settle);
        move.raise=.066*spring;
        move.reach=.046*lead;
        move.wrist=-.44*trail;
        break;
      }
      case 'roll': {
        const lift=pulse(0,.27,.32,.72);
        const back=trail-.55*lead;
        pose.tw=side*7*back;
        pose.tilt=-side*4*lead;
        (S.add??=[]).push([side>0?6:13,0,side*10*lift,side*6*back]);
        move.raise=.068*lead-.032*settle;
        move.out=.073*trail;
        move.reach=-.047*back;
        move.palm=-.47*trail;
        break;
      }
      case 'loose': { // shake out a wrist, with a much smaller return
        const flick=pulse(.13,.27,.31,.49)-.72*pulse(.43,.55,.58,.72)+.32*settle;
        move.raise=.113*lead-.029*settle;
        move.out=.066*trail;
        move.palm=.83*flick;
        move.wrist=-1.12*flick;
        pose.roll=-side*2*lead;
        break;
      }
      case 'fingers':
        move.reach=.050*lead;
        move.out=.041*trail;
        move.raise=.104*lead;
        move.palm=.74*trail;
        move.wrist=.65*lead-.36*settle;
        break;
      case 'neck':
        pose.tilt=side*10*lead;
        pose.nod=6*trail-3*lead;
        pose.roll=side*2.7*trail;
        pose.lift=.055*settle;
        move.raise=-.054*trail;
        break;
      case 'exhale':
        pose.lift=.083*lead;
        pose.pitch=-5*lead+4*settle;
        pose.nod=-4*lead+5*settle;
        S.drop+=.036*settle;
        move.out=.042*lead;
        move.raise=-.065*settle;
        break;
      case 'look': {
        // Only look away from a stationary ball. Pick someone in view,
        // not a world-space left/right offset or a player behind her.
        if (!calm) break;
        let best=Infinity;
        for (const mate of m.players||[]) {
          if (!mate.on || mate===p || mate.team!==p.team) continue;
          const dx=mate.x-p.x, dz=mate.z-p.z;
          const angle=wrap(Math.atan2(dx,dz)-p.yaw);
          if (Math.abs(angle)>1.86 || Math.abs(angle)<.22) continue;
          const cost=dx*dx+dz*dz+(side*angle<0?6:0);
          if (cost<best) { best=cost; move.mate=mate; pose.tw=Math.sign(angle)*8*trail; }
        }
        move.glance=pulse(0,.22,.48,.85);
        pose.nod=4*settle;
        break;
      }
    }
  }

  readyArms(S,dt) {
    const cue=S.guard, c=this.c;
    if (!cue || S.ik || S.solo || S.hold || this.p.air) { this.guardPose=null; return; }
    const p=this.p, {form,row,shift,read,push,load,bias,settle,wide}=cue;
    // On returning from a walk, let the guard blend in with the last step.
    const state=this.guardPose??={weight:cue.rest===1 && !this.returnArm ? 1 : 0, arms:[]};
    state.weight=Math.min(1,state.weight+dt*4.6);
    // A running player keeps pumping her arms. Only the leading hand
    // breaks the stride to signal. The free arm follows during braking.
    const play=S.offBall;
    const blend=cue.moving ? play.w*play.balance : 1;
    const trail=cue.moving && !play.close ? play.balance : 1;
    const ease=1-Math.exp(-dt*16);
    state.blend=((state.blend??blend)*(1-ease)+blend*ease);
    state.trail=((state.trail??trail)*(1-ease)+trail*ease);
    const hold=ss(0,1,state.weight)*state.blend;
    const side=V(Math.cos(this.yaw),0,-Math.sin(this.yaw));
    const forward=V(-side.z,0,side.x);
    const reach=(this.Lua+this.Lfa)/.49;
    for(const sd of [1,-1]){
      const j=sd>0?7:14, h=j+2;
      const weight=hold*(play?.side===sd ? 1 : state.trail);
      const lead=sd*push;
      const [out,y,z,up,open]=form.hand;
      // Wings hold the inside arm where the middle can see it.
      const cueHand=sd*p.x*p.s>0 && form.signal ? form.signal*(1-load) : 0;
      const high=row>0 ? .056+.026*lead+.012*shift : 0;
      const low=row<0 ? .034+.012*shift : 0;
      const target=V(out+cueHand*.18+.026*wide+.012*bias+.022*lead+sd*.040*read-.018*load,
        y+high-low+cueHand*.14+.034*lead+.008*settle+form.lift*load,
        z+.016*lead+.018*load+low*.74+high*.22);
      let wrist=up+.16*lead+load*.12+high*3.8, palm=open+.12*lead;
      if(cue.brace) {
        const weight=cue.brace*(cue.side===sd?1:.28);
        target.y+=cue.raise*weight;
        target.z+=.034*weight;
        wrist+=.17*weight;
      }
      if(cue.hands) {
        const active=sd===cue.leadSide;
        const [x,y,z,angle,turn]=cue.hands[active?1:0];
        const breathe=active?shift:-settle;
        const w=.94*cue.rest;
        target.lerp(V(x+.023*breathe,y+.037*breathe,z+.026*settle),w);
        wrist=lerp(wrist,angle+.15*breathe,w);
        palm=lerp(palm,turn,w);
        // A high guard is a preparation, not something to hold for the
        // entire wait. Let one elbow drop, then rejoin the toss together.
        const release=ss(-.24,-.08,y)*w;
        if (release) {
          const loose=ss(-.88,.72,active ? shift : -settle);
          const ease=release*(active ? .18+.65*loose : .48+.47*loose);
          target.lerp(V(.078,-.314,.238),ease);
          wrist=lerp(wrist,-.69,ease);
          palm=lerp(palm,.36,ease);
        }
      }
      // Lead with an open palm, relax the other hand and let the elbow
      // trail the change of weight. Never steer a hand during contact IK.
      const signal=sd===cue.arm ? cue.call : 0;
      const present=cue.mode==='set' || cue.mode==='middle' || cue.mode==='line';
      const lift=cue.split*(sd===cue.arm ? .048 : .022);
      target.y+=lift+.028*cue.follow;
      target.z+=.038*cue.split+.018*cue.follow;
      if (signal) {
        target.lerp(V(present ? .115 : .188,present ? .004 : -.156,present ? .29 : .275),signal);
        wrist=lerp(wrist,present?1.05:-.22,signal);
        palm=lerp(palm,present?-.08:.45,signal);
      }
      let activeHand;
      if (play) {
        const hand=sd===play.side ? play.draw.near : play.draw.far;
        const w=cue.moving ? 1 : play.w;
        const x=hand[0]*play.span;
        // Keep the near hand clear of team-mates during crossovers.
        const reachX=sd*Math.cos(this.yaw)*x, reachZ=-sd*Math.sin(this.yaw)*x;
        let room=1;
        for(const q of this.m.players){
          if(q===p || !q.on || q.team!==p.team)continue;
          const dx=q.x-p.x,dz=q.z-p.z;
          if(dx*reachX+dz*reachZ>0)room=Math.min(room,ss(.49,1.04,Math.hypot(dx,dz)));
        }
        target.x=lerp(target.x,Math.min(x,.052+.33*room),w);
        target.y=lerp(target.y,hand[1],w);
        target.z=lerp(target.z,hand[2],w);
        wrist=lerp(wrist,hand[3],w);
        palm=lerp(palm,hand[4],w);
        if (play.w>.40)activeHand=hand[5];
      }
      const move=S.rest;
      if (move) {
        const gain=sd===move.side ? 1 : move.kind==='exhale' ? .86 : move.kind==='dip' ? .58 : 0;
        target.x+=move.out*gain;
        target.y+=move.raise*gain;
        target.z+=move.reach*gain;
        wrist+=move.wrist*gain;
        palm+=move.palm*gain;
      }
      // Fit the card's hands to the current guard, retaining the same
      // footwork and wrist springs through a sudden early toss.
      const e=S.exchange;
      let sign;
      if(e && e.glance>0) {
        const active=sd===e.side, lane=active?'a':'b';
        const a=this.armSpot(e.first[lane],sd), b=this.armSpot(e.last[lane],sd);
        const blend=ss(.48,.87,e.u);
        const d=a.tg.lerp(b.tg,blend).sub(c.wp[j]).divideScalar(reach);
        const gesture=V(clamp(sd*d.dot(side),.02,.28),clamp(d.y,-.36,S.guard.deep?-.105:.016),clamp(d.dot(forward),.17,.38));
        target.lerp(gesture,e.glance*(active?1:.58));
        if(active) sign={F:a.F.lerp(b.F,blend),N:a.N.lerp(b.N,blend),cu:blend<.48?a.cu:b.cu};
      }
      // As a hand falls beside a bent knee, let the elbow open before
      // the fingertips get trapped between the thigh and the jersey.
      const lowHand=ss(-.22,-.38,target.y)*(1-ss(.255,.345,target.z));
      target.x+=lowHand*Math.max(0,.132-target.x);
      target.z+=lowHand*Math.max(0,.135-target.z);
      const r=state.arms[j]??={pos:target.clone(),up:wrist,open:palm};
      const k=1-Math.exp(-dt*(play ? (sd===play.side ? 22 : 18) : sd===cue.arm ? 14 : 10));
      r.pos.lerp(target,k);
      r.up=lerp(r.up,wrist,k);
      r.open=lerp(r.open,palm,k);
      const hand=c.wp[j].clone().addScaledVector(side,sd*reach*r.pos.x)
        .addScaledVector(forward,r.pos.z*reach).addScaledVector(Y,r.pos.y*reach);
      const pole=side.clone().multiplyScalar(.83*sd).addScaledVector(forward,-.77).setY(-1);
      const local=Q().copy(c.wq[j+1]).invert().multiply(c.wq[h]);
      this.bend(j,j+1,h,hand,pole,weight,{dir:pole});
      this.hinge(sd,weight);
      c.wq[h].copy(c.wq[j+1]).multiply(local);
      // Follow the forearm with gently flexed, staggered fingers. Keep
      // palms turned in until a real pass or block asks them to lock.
      const axis=V().subVectors(c.wp[h],c.wp[j+1]).normalize();
      const F=forward.clone().addScaledVector(side,-.24*sd).setY(r.up).normalize().lerp(axis,.68).normalize();
      const P=side.clone().multiplyScalar(-sd).setY(r.open).addScaledVector(forward,.40);
      const relax=cue.rest>.4 && sd!==cue.arm || cue.mode==='cover' && !signal;
      let shape=activeHand ?? (relax ? 'soft' : signal>.42 ? 'read' : form.sign);
      if(sign) {
        F.lerp(sign.F,e.glance*.82).normalize();
        P.lerp(sign.N,e.glance*.86).normalize();
        if(e.glance>.45) shape=sign.cu;
      }
      this.setHand(sd,F,P,weight,shape);
    }
  }

  // arms go where the pose says: places on her own hips, knees, chest or head
  pose2(S, dt) {
    const want = S.pose && !S.ik && !S.hold ? S.pose : null; if (want !== this.pz_) { this.pw_ = (this.pw_ || 0) - dt * (want ? 7 : 13); if (this.pw_ <= 0) { this.pw_ = 0; this.pz_ = want; this.pm_ = this.seed > .5; } } else if (want) this.pw_ = Math.min(1, (this.pw_ || 0) + dt * 5.5); const w0 = this.pw_ || 0; if (!this.pz_ || w0 < .01) return;
    const c = this.c, s = this.s, P = POSE[this.pz_], w = w0 * w0 * (3 - 2 * w0), wide = (c.wide || 0) + .000, t = this.t;
    for (const sd of [1, -1]) {
      const q = P.b && (sd > 0) === this.pm_ ? P.b : P.a, [part, x, y, z, fx, fy, fz, px, py, pz, ex, ey, ez, cu] = q, u = sd > 0 ? 7 : 14, f = u + 1, h = u + 2, B = part === 'hips' ? 0 : part === 'chest' ? 3 : part === 'head' ? 5 : sd > 0 ? 21 : 25, R = part === 'knee' ? c.wq[sd > 0 ? 20 : 24] : c.wq[B], D = part === 'knee' ? c.wq[0] : R, tg = V(x * sd, y, z), F = V(fx * sd, fy, fz), N = V(px * sd, py, pz), E = V(ex * sd, ey, ez);
      if (part === 'head') tg.z -= Math.max(0, c.hairZ - .137); if (part !== 'knee' && part !== 'head') { tg.x += sd * wide; tg.z += Math.sign(z) * wide; } if (P.rub) { tg.y += Math.sin(t * 9 + sd * 1.57) * .022; }
      if (part === 'knee') { tg.set(0, 0, 0).addScaledVector(X, x * sd).addScaledVector(Y, y).addScaledVector(Z, z); } tg.multiplyScalar(s).applyQuaternion(R).add(c.wp[B]); F.applyQuaternion(part === 'knee' ? R : D).normalize(); N.applyQuaternion(part === 'knee' ? R : D).normalize(); E.applyQuaternion(c.wq[2]).normalize();
      const rel = Q().copy(c.wq[f]).invert().multiply(c.wq[h]), ax = V().copy(c.wp[h]).lerp(tg, w).sub(c.wp[u]).normalize(), e0 = V().copy(c.wp[f]).sub(c.wp[u]); e0.addScaledVector(ax, -e0.dot(ax)).normalize(); E.addScaledVector(ax, -E.dot(ax)).normalize(); e0.lerp(E, w); this.bend(u, f, h, tg, null, w, { dir: e0 }); this.hinge(sd, w); c.wq[h].copy(c.wq[f]).multiply(rel); this.setHand(sd, F, N, w, cu);
    }
  }
  hinge(sd, w) { // an elbow is a hinge: upper arm and forearm lie the way round that lets it bend
    const c = this.c, u = sd > 0 ? 7 : 14, U = V().copy(c.wp[u + 1]).sub(c.wp[u]).normalize(), W = V().copy(c.wp[u + 2]).sub(c.wp[u + 1]).normalize(), Y_ = V().crossVectors(U, W), l = Y_.length(); if (l < .12) return; Y_.multiplyScalar(-sd / l); const k = w * ss(.12, .30, l), m = this.m6 = this.m6 || new THREE.Matrix4();
    for (const [b, d] of [[u, U], [u + 1, W]]) { d.multiplyScalar(sd); m.makeBasis(d, Y_, V().crossVectors(d, Y_)); c.wq[b].slerp(Q().setFromRotationMatrix(m), k); }
  }
  setHand(sd, F, P, w, cu) {
    const c = this.c, h = sd > 0 ? 9 : 16;
    // Legacy pump / yes poses use a numeric curl instead of a hand sign.
    const H = typeof cu === 'string' ? HANDS[cu] : cu >= 1.3 ? HANDS.fist : null;
    if (H) { this.fgt = this.fgt || {}; this.fgt[sd] = [H, w]; cu = 0; } P = V().copy(P).addScaledVector(F, -P.dot(F)).normalize(); const N = V().crossVectors(F, P), m = this.m5 = this.m5 || new THREE.Matrix4(); m.makeBasis(V().copy(F).multiplyScalar(sd), V().copy(P).multiplyScalar(-1), N.multiplyScalar(-sd)); c.wq[h].slerp(Q().setFromRotationMatrix(m), w); for (const [b, a] of [[h + 1, cu], [h + 2, cu * 1.1]]) c.q[b].slerp(q1.setFromAxisAngle(Z, -sd * a), w); { const g = clamp(cu, 0, 1.35); c.q[h + 3].slerp(H ? q1.setFromEuler(e1.set(H.e[0], sd * H.e[1], sd * H.e[2])) : q1.setFromEuler(e1.set(0, sd * g * .16, -sd * g * .40)), w); } for (const b of [h + 1, h + 2, h + 3]) this.one(b); }

  // Follow the cheek through nods and turns, with a small upstroke along the jaw.
  cheekContact(S, t) {
    if (!S.solo || S.ik || S.hold) return;
    const c = this.c, waiting = this.fid?.J && this.fidL === 'cheeks';
    const u = waiting ? this.fid.u : t - (this.card?.t0 ?? 0);
    for (const sd of [1,-1]) {
      const a = S.solo[sd];
      if (!a) continue;
      const mix = (a.q0 === ARM.cheek ? 1-a.e : 0) + (a.q1 === ARM.cheek ? a.e : 0);
      const w = ss(.06,.33,u) * (waiting ? 1-ss(1.1,1.35,u) : mix);
      if (!(w > 0)) continue;
      const j = sd > 0 ? 7 : 14, q = c.wq[5], dy = .005*Math.sin(u*8.5 + sd*.3);
      // Turn the wrist out so the fingers reach the cheek while the
      // base of the thumb stays in front of the collar. Approach from
      // the outside when raising the other hand from the hip.
      const F = V(sd*.86,.92,-.27).normalize().applyQuaternion(q);
      const N = V(-sd*.91,.16,-.36).normalize().applyQuaternion(q);
      const at = V(sd*.079,.020+dy,.086).multiplyScalar(c.scale*c.headFit)
        .applyQuaternion(q).add(c.wp[5]).addScaledVector(N,-.011*c.scale).addScaledVector(F,-.076*c.scale);
      if (w < 1) at.addScaledVector(V(sd*.095,.025,.215).applyQuaternion(c.wq[3]),c.scale*(1-w));
      this.bend(j,j+1,j+2,at,null,w);
      this.setHand(sd,F,N,w,.14);
    }
  }
  // The hands are in the player's local left/right lanes. Use the hand
  // nearest the partner. After a point keep the existing card's gestures
  // and only turn, nod and respond with the eyes and mouth.
  exchange(S,e) {
    S.exchange=e;
    const P=S.cp??={}, side=e.side, w=e.glance;
    S.look=lerp(S.look,.84,w);
    // A low passer keeps the same bent legs. Lift her chest out of the
    // deep receiving lean before turning so the neck doesn't roll over.
    if(S.guard?.deep) S.wpi-=38*w;
    P.tw=lerp(P.tw||0,side*(e.reply?22:27),w);
    P.roll=lerp(P.roll||0,-side*(e.reply?2:5),w);
    P.turn=lerp(P.turn||0,side*7,w);
    P.tilt=lerp(P.tilt||0,-side*(e.reply?3:6),w);
    P.nod=lerp(P.nod||0,(e.reply?11:-4)*e.nod,w);
    P.shift=lerp(P.shift||0,side*.036,w);
    S.drop+=(e.reply?.024:.012)*e.nod;
  }

  // ---------- between rallies nobody just stands there ----------
  fidget(act, S, t, dt, v) {
    const m = this.m, p = this.p, st = m && m.state, F = this.fid; if (!m || !p.on || m.over || (st !== 'preServe' && st !== 'serveWait') || p === m.server || v > .5) { this.fid = null; return false; }
    // Someone still holding a seam cannot answer a hand signal.
    const pause=breaks.get(m);
    // Album figures can idle between cards without a match or a score.
    const busy=pause && m.score && pause.point===m.score[0]+m.score[1] && t-pause.t<1.09 ? pause.player : null;
    const e=this.court && exchangeAt(m,p,t,busy);
    if(e) {
      this.fid=null;
      this.fidT=1.2;
      S.exchange=e;
      return false;
    }
    if (m.score?.every(n => n === 0) || (this.court && p.team!==m.serving)) { this.fid = null; return false; }
    const total = m.score?.[0] + m.score?.[1];
    if (this.court && p.team === m.serving && total > 0 && total % 3 !== 0) {
      let moment = breaks.get(m);
      if (moment?.point !== total && st === 'preServe') {
        // Prefer a different team-mate after the next rally. Never wait
        // for the gesture to finish before letting the server toss.
        if (moment?.player !== p && Math.hypot(p.x-p.goal.x,p.z-p.goal.z) < .16) {
          const long = m.stats?.rallies?.at(-1) >= 6;
          const neck = long ? !moment?.neck : total % 3 === 1;
          moment = { point:total, player:p, t, neck };
          breaks.set(m,moment);
        }
      }
      if (moment?.point === total && moment.player === p && t-moment.t < 1.09) {
        this.fid = null;
        this.fidT = 1.1;
        const u = (t-moment.t) * (1.02 + (p.d.no%4)*.03);
        act('idle2',this.t+this.seed*9,{half:.19,look:.12,stand:true});
        S.re = true;
        this.play(S,null,moment.neck ? airNeck : smoothHem,u);
        const reach = ss(.05,.34,u)*(1-ss(.66,.92,u));
        S.cp.roll = (this.left?-1:1) * reach * (moment.neck ? 2 : 15);
        S.cp.tw = (this.left?1:-1) * reach * (moment.neck ? 6 : 3);
        const stretch = ss(.397,.535,u)*(1-ss(.616,.74,u));
        this.seam = moment.neck ? 0 : ss(.12,.31,u)*(1-ss(.73,.96,u));
        this.pull = (this.left?1:-1)*stretch;
        this.atNeck = moment.neck;
        return true;
      }
    }
    // Coverage calls, gaze and small adjustments already fill the wait.
    // Reserve gallery gestures and cheering clips for outside live play.
    if (this.court) { this.fid = null; return false; }
    if (F && F.J) { F.u += dt; if (F.u >= F.J.T) { this.fid = null; this.fidT = .7 + Math.random() * 2.2; return false; } act('idle2', this.t + this.seed * 9, { half: .16, look: .55, stand: true }); S.re = true; this.play(S, null, F.J, F.u); return true; }
    if (F) { F.u += dt * F.r; if (F.u >= F.b) { this.fid = null; this.fidT = .5 + Math.random() * 2.4; return false; } act(F.c, F.u, { half: .13, look: F.look ?? .55 }); S.u.m = S.l.m = F.m; S.re = true; this.exM = F.x || 0; this.exE = F.y || 0; return true; }
    if ((this.fidT -= dt) > 0) return false; const H_ = HABIT[p.key]; if (H_ && Math.random() < .72) { let k = H_[Math.random() * H_.length | 0]; if (k === this.fidL) k = H_[(H_.indexOf(k) + 1) % H_.length]; this.fidL = k; this.fid = { J: WAITING[k], u: 0, k: p.act.k }; return this.fidget(act, S, t, 0, v); } const mine = m.lastWin === p.team, tired = (m.stats.rallies[m.stats.rallies.length - 1] || 0) >= 6, L = [['bounce', 0, 2.95, 1.05, 3], ['bounce', 0, 1.6, 1.1, 3], ['cheer2', .05, 1.25, 1, 2, 2], ['rally', 3.0, 5.6, 1.1, 2, 1], ['hop', .12, 1.85, 1.1, 2, 2], ['excited', 3.35, 4.7, 1, 1.6, 1], ['breath', 0, 2.4, 1, tired ? 7 : .8, 0], ['thumb', .15, 2.9, 1.1, mine ? 2 : .7, 2]]; let sum = 0; for (const q of L) sum += q[4]; let r = Math.random() * sum, q = L[0]; for (const e of L) if ((r -= e[4]) <= 0) { q = e; break; } this.fid = { c: q[0], u: q[1], b: q[2], r: q[3], x: q[5] || 0, y: q[5] === 2 && Math.random() < .5 ? 2 : 0, m: Math.random() < .5, k: p.act.k, look: q[0] === 'breath' ? .2 : .55 }; return this.fidget(act, S, t, 0, v);
  }
  // two team-mates jump and slap hands
  five(act, t, a) {
    const d = t - a.at, S = this.S, m = this.left; if (d < .36) { act('hop', clamp(.92 + d, .02, 1.28), { half: .10, look: .9, yaw: this.p.yaw, tw: 0 }); S.l.m = S.u.m = m; if (d > -.40) { S.u = { c: CLIP.excited, t: 3.74 + clamp(d, -.3, .2) * .25, m }; S.half = .11; } S.ik = { h: m ? 'L' : 'R', w: ss(-.20, -.02, d) * (1 - ss(.05, .20, d)), k: 'five', p: a.p }; }
    else act('cheer2', .05 + (d - .36) * 1.05, { half: .16, look: .8, yaw: this.p.yaw, tw: 0 }); S.re = true; this.exM = d > -.05 ? 8 : 2; this.exE = d > .02 ? 2 : 0;
  }
  mope(act, t, a) { // the side that lost the point: disbelief, hands on knees, then somebody claps the team awake again
    const u = t - a.t0, S = this.S, v = a.v; this.exM = v < .3 ? 6 : 4; if (a.err && u > 5.2) { act('idle2', this.t + this.seed * 9, { half: .2, look: .3 }); this.exM = 3; S.stand = true; S.re = true; return; } if (!a.err && u > 3.1 && (v < .48 || v >= .66)) { act(v < .48 ? 'breath' : 'cheer2', v < .48 ? u - 3.1 : u - 3.05, { half: .2, look: .35 }); this.exM = v < .48 ? 6 : 1; this.exE = v < .48 && u < 4.2 ? 1 : 0; S.stand = true; S.re = true; return; }
    if (a.err && u > 1.55) { act('breath', u - 1.5, { half: .22, look: .1 }); this.exE = 4; this.exM = 6; } else if (a.err || v < .30) { act('ouch', a.err ? .05 + Math.min(u, 1.5) * .9 : 1.9 + Math.min(u, 1.2), { half: .13, look: .15 }); this.exE = a.err && u < 1.4 ? 3 : 1; } else if (v < .48) act('sad', Math.min(u, 2.9), { half: .13, look: .1 }); else if (v < .66) { act('breath', this.t + this.seed, { half: .15, look: .15 }); this.exE = u > .6 && u < 1.5 ? 1 : 0; } else if (v < .84) { act('idle2', this.t + this.seed * 9, { half: .13, look: 0 }); S.nod = v < .75 ? 26 : -20; } else { act(u < .8 ? 'idle2' : 'cheer2', u < .8 ? this.t : u, { half: .13, look: .4 }); this.exM = u < .8 ? 4 : 1; } S.stand = v >= .30 && v < .84 && !a.err; S.re = true;
  }

  base(a, t) {
    const S = this.S, T_ = this.t + this.seed * 8, k = a.k; if (k === 'bench' && this.m && this.m.state === 'point' && this.m.lastWin === this.p.team) { this.exM = 2; const h = this.seed > .5; return { c: CLIP[h ? 'cheer4' : 'hop'], t: h ? T_ * 1.1 : .12 + T_ % 1.7, m: this.seed > .7 }; } const c = k === 'blk' || k === 'blkReady' ? 'blkready' : k === 'ready' || k === 'recv' || k === 'set' || k === 'hit' ? 'ready' : k === 'bench' && this.seed > .5 ? 'idle1' : 'idle2'; if (k === 'ready' && a.low || S.lowUp) S.drop = .075; if (k === 'blk') { this.crouch += ((a.wait === false ? .10 : .03) - this.crouch) * .12; S.drop = this.crouch; } else this.crouch = 0; if (c === 'idle2' || c === 'idle1') S.look = k === 'bench' ? .5 : .55; if (k === 'hit') S.drop = -.05; return { c: CLIP[c], t: T_ * (.84 + this.seed * .34), m: this.seed > .5 };
  }

  // legs follow the ground speed: small corrections are single steps, faster movement uses the shuffle, walk or run cycle
  feetUnder(S, base, v, dt, up) {
    const p = this.p, k = p.act.k;
    if(this.cityGait && k==='talk' && !up && !p.air) {
      this.cityGait.cycle(S,base,v,dt);
      return;
    }
    const walkingServe=this.m?.serviceBeat?.p===p;
    if (this.mov ? v < .7 : v > (walkingServe ? .72 : 1.25)) this.mov = !this.mov; if (!this.mov || !p.on && v < .5) { S.u = S.l = base; S.stand = true; S.yaw = p.yaw; return; }
    const mv = Math.atan2(p.vx, p.vz), rel = wrap(mv - p.yaw), ar = Math.abs(rel), game = k === 'ready' || k === 'blk' || k === 'blkReady' || k === 'recv' || k === 'set', side = game && v < (k === 'blk' || k === 'blkReady' ? 3.9 : 3.3) && ar > 50 * D2R && ar < 130 * D2R; this.back = !walkingServe && !side && ar > (this.back ? 100 : 118) * D2R && v < (this.back ? 4.9 : 3.7); S.loco = true; S.dx = p.vx / v; S.dz = p.vz / v; let c, r;
    if (side) { c = CLIP.shuffle; r = clamp(Math.pow(v / c.v, .75), .75, 1.55); S.l = { c, t: 0, m: rel < 0 }; S.yaw = p.yaw + clamp(wrap(rel - Math.sign(rel) * Math.PI / 2), -.7, .7); }
    else { const walk = walkingServe || v < (this.wk ? 2.3 : 1.9); this.wk = walk; const st = this.m && this.m.state === 'preServe' && !this.back && p.on && v > 1.1 && v < 3.3, joy = st && !walkingServe && p.skip; c = joy ? CLIP.skip : walk ? CLIP.walk : CLIP.run; if (st && p.slump) { S.nod = 20; S.pitch = 9; } r = joy ? clamp(v / 1.95, .85, 1.35) : walk ? clamp(Math.pow(v / c.v, .7), .75, 1.6) : clamp(lerp(.80, 1.08, (v - 2) / 3.4), .78, 1.2); S.l = { c, t: 0, m: false }; S.yaw = this.back ? mv + Math.PI : p.yaw + clamp(rel, -1.75, 1.75); }
    // Open the shoulders to the net during the last steps back into
    // formation. Waiting until the walk clip stops can rotate the target
    // of both arms by a quarter turn in one frame.
    if(k==='idle' && this.m?.state==='preServe' && p.on && this.m.server!==p && v<2.8)
      S.yaw=p.yaw+wrap(S.yaw-p.yaw)*ss(.7,2.8,v);
    S.ss = clamp(v / (c.v * r), .25, 1.5); this.ph += dt * r / c.dur * (this.back ? -1 : 1); this.ph -= Math.floor(this.ph); S.l.t = (this.ph + (c === CLIP.walk ? .15 : c === CLIP.skip ? .25 : 0)) * c.dur; S.u = S.l; if (k === 'blk' || k === 'blkReady') { S.u = { c: CLIP.blkready, t: base.t, m: base.m }; } S.pr = r / c.dur; S.half = .10; S.yr = 11;
  }

  // As the last stride shortens, start taking weight on the lower
  // leg while the arms come around to receive. The stance motion is
  // already partly present when the normal walk-to-ready blend begins.
  cushionStep(S,T) {
    const hold=T.con, brace=S.brace;
    const next=sample(brace.pose.c,brace.pose.t,this.U,brace.pose.m);
    mix(T,T,next,brace.w,1);
    mix(T,T,next,.78*brace.w,2);
    T.con=hold;
  }

  // Read a chase from the actual change in pace. The first push leans
  // further than a cruising stride. Sink through the last plant instead
  // of tipping backwards at the instant the game asks the runner to stop.
  chaseStep(S,t,dt) {
    const p=this.p, a=p.act, m=this.m;
    const run=S.loco && S.l.c===CLIP.run && !this.back && !S.hold;
    const attack=a.k==='hit' && a.run && !a.done && t>=a.start;
    const live=m && (m.state==='pass' || m.state==='set' || m.state==='toss');
    if(!live || !p.on || p.air || a.k==='serve' || S.solo || m.hold ||
       dt>.10 || (!this.pursuit && !run && !attack)){
      this.pursuit=null;
      return;
    }
    const v=Math.hypot(p.vx,p.vz), ramp=ss(2.15,5.35,v);
    const move=this.pursuit??={pace:0,brake:0,surge:0,forward:0,stop:0};
    const lead=(a.k==='blk' || attack ? a.tj : a.tc)-t;
    const until=Number.isFinite(lead) ? ss(.12,.32,lead) : 1;
    const free=until*(1-Math.max(S.ik?.w||0,S.ik?.j||0,S.ik?.f||0));
    const forward=(Math.sin(this.yaw)*p.vx+Math.cos(this.yaw)*p.vz)/(v||1);
    const power=(attack || run) ? ramp*ss(.28,.88,forward) : 0;
    // A runner starts taking weight on the last two steps, even when
    // simulation velocity drops below the walk threshold before contact.
    const stop=ss(1.4,3.7,v)*(1-ss(3.7,5.3,v))*ss(.32,.9,move.pace);
    move.stop+=(stop-move.stop)*(1-Math.exp(-(stop>move.stop ? 28:6)*dt));
    const impulse=power-move.pace;
    move.pace+=impulse*(1-Math.exp(-13*dt));
    move.surge+=(Math.max(0,impulse)-move.surge)*(1-Math.exp(-22*dt));
    move.brake+=(Math.max(0,-impulse)-move.brake)*(1-Math.exp(-17*dt));
    const drive=(.84*move.pace+.92*move.surge)*free;
    const load=(move.brake+.75*move.stop)*free;
    const plant=Math.sin((this.ph-.09)*TAU)**2;
    // The takeoff clip already has a lean. Unwind just the extra
    // running tilt over the step leading into it, including decoys.
    const approach=a.k==='hit' && Number.isFinite(a.start) ? ss(a.start-.16,a.start,t) : 0;
    const pitch=(lerp(26,10,approach)*drive+lerp(15,5,approach)*load)*(1-(S.brace?.w||0));
    // Open the platform or raise the hands during the last arm swing.
    // Ease off before the clip change; reacting to the first IK frame
    // alone drops the full arm drive in a single frame at high speed.
    let room=1-approach;
    if(a.k==='recv' || a.k==='set')room=Number.isFinite(lead) ? ss(.34,a.k==='recv'?.53:.57,lead) : 0;
    if(S.ik && S.ik.k!=='plat' && S.ik.k!=='set')room=0;
    if(run && room && !attack && !S.nofoot) S.recover=move.pace*free*room;
    if(!run && !attack && !S.brace && move.pace+load<.003){
      this.pursuit=null;
      return;
    }
    S.pitch+=pitch;
    this.c.hip.y-=this.s*(.061*load+.016*drive*plant);
    // Stay sighted down the court while the ribs load up.
    const add=S.add??=[];
    add.push([4,-.29*pitch],[5,-.30*pitch]);
    // Let a setter turn her hands towards the ball and leave the last
    // stride of an attack to the captured backswing.
    const pump=run && (S.u.c===CLIP.run || S.ik && room>0) && !attack && a.k!=='blkReady';
    const space=1-(S.offBall?.w||0)*(S.offBall?.balance||0)*.58;
    move.forward+=((pump?power*space:0)-move.forward)*(1-Math.exp(-17*dt));
    if(move.forward<.004 || attack || !room || S.nofoot || !S.loco)return;
    S.pump=move.forward*free*room*(1-(S.brace?.w||0));
  }

  // Drive the arm opposite the leading leg. Follow the projected ankle
  // separation rather than speeding up the whole clip. The wrist lags
  // the elbow, with relaxed fingers and a narrower path near the face.
  pumpArms(S,dt) {
    const c=this.c;
    const delta=v1.subVectors(c.wp[26],c.wp[22]);
    const across=(delta.z*Math.cos(this.yaw)+delta.x*Math.sin(this.yaw))/this.s;
    // The feet dwell on the floor, but the shoulders keep moving.
    const stride=.48*clamp(across/.88,-1,1)+.52*Math.sin(TAU*(this.ph-.457));
    const move=this.pursuit;
    move.fore??=stride;
    move.fore+=(stride-move.fore)*(1-Math.exp(-22*dt));
    const w=.91*S.pump;
    for(const sd of [1,-1]){
      const arm=sd>0?7:14, h=arm+2;
      const drive=sd*stride, rise=ss(-.9,.93,sd*move.fore);
      const out=V(.18*sd,-.94+.39*Math.abs(drive),-.29+1.04*drive).normalize().applyQuaternion(c.rootQ);
      const fore=V(-sd*(.07+.21*rise),-.53+1.53*rise,.27+.55*rise).normalize().applyQuaternion(c.rootQ);
      const from=V().subVectors(c.wp[arm+1],c.wp[arm]), to=V().subVectors(c.wp[h],c.wp[arm+1]);
      const l1=from.length(), l2=to.length();
      from.normalize();to.normalize();
      out.lerpVectors(from,out,w).normalize();
      fore.lerpVectors(to,fore,w).normalize();
      c.wq[arm].premultiply(q1.setFromUnitVectors(from,out));
      c.wq[arm+1].premultiply(q1.setFromUnitVectors(to,fore));
      c.wp[arm+1].copy(c.wp[arm]).addScaledVector(out,l1);
      c.wp[h].copy(c.wp[arm+1]).addScaledVector(fore,l2);
      this.hinge(sd,w);
      this.setHand(sd,fore,V(-sd,-.25,.06).applyQuaternion(c.rootQ),w,'soft');
    }
  }

  // the arm waits cocked until the button is pressed, then whips through the ball
  swingTime(t, A, t0, M, tL) {
    const tc = A.tc ?? tL - .1; let sw = A.swing; if (sw === undefined && t > tc + .03 && !A.none) sw = tc + .03; const t1 = this.ctT !== null && M.tk ? clamp(this.ctT, M.tk - .16, M.tk) : M.tk ?? M.rel; if (sw === undefined || t < sw) { const e = Math.max(t0 + .08, (sw ?? tc - .09)), u = Math.max(0,t - t0 - this.S.gather) / (e - t0); return this.ctS = u < 1 ? lerp(t1, M.arm, u) : M.arm + .035 * (1 - Math.exp(-(t - e) * 5)); }
    const s0 = this.ctS ?? M.arm, te = Math.max(tc, sw + .05); if (t < te) { const u = (t - sw) / (te - sw); const snap = A.k === 'hit' && !A.tip && !A.decoy;
      return lerp(s0, M.hit, snap ? u * lerp(.42 - .24 * this.power - .08 * this.quickness, 1, u) : A.k==='serve' ? u*lerp(.78-.52*this.service,1,u) : u * (.55 + .45 * u)); } return M.hit + (t - te);
  }
  flight(act, t, A, t0, L) {
    const name = this.hitClip(A), M = CLIP[name].m, tL = t0 + L, tc_ = A.tc ?? tL, tc = Math.max(tc_, (A.swing ?? (A.none ? tL : t > tc_ + .03 ? tc_ + .03 : -9)) + .05); let ct; /* A.none: nobody told her to hit, her arm stays where it is */ if (t >= tL) ct = M.ld + (t - tL); else { ct = this.swingTime(t, A, t0, M, tL); if (ct > M.hit) { let u = clamp((t - tc) / Math.max(.08, tL - tc), 0, 1); if (A.tip) u = u * u; ct = lerp(M.hit, M.ld, u); } }
    act(name, ct, { half: .045, yaw: this.runYaw(A, 1 - ss(M.tk - .1, M.arm + .05, ct), Math.hypot(this.p.vx, this.p.vz)), tw: 0, look: t > tc ? .25 : .7, yr: 15 }); const S = this.S;
    // A match update can straddle impact. Play the apex for that update,
    // including hit-stop, and return the fractional time over the downswing.
    let elapsed = t - tc;
    if (this.court && A.k==='hit' && !A.tip && !A.none && !A.decoy) {
      if (this.contactAction!==A) { this.contactAction=A; this.crossing=null; }
      if (A.done && elapsed>=0 && elapsed<.078 && this.crossing==null) this.crossing=elapsed;
      if (this.crossing!=null) elapsed-=this.crossing*(1-ss(this.crossing,.18,elapsed));
    }
    // While the player still has the choice to swing, the beat moves
    // A.swing ahead of "now". Let the elbow lead towards the set instead
    // of asking a cocked arm to cover its full arc in the release frame.
    // Keep the final palm strike, effects and follow-through for a hit.
    const lead=this.court && A.k==='hit' && A.p && !A.decoy && !A.none &&
      !A.whiff && !A.done && A.swing>t ? ss(-.119,-.008,t-tc_) : 0;
    // A late release rewrites swing time by up to 60 ms. Uncoil the
    // trunk toward the set while we wait, reserving the contact for input.
    const d = this.hitD = lead ? Math.max(elapsed,Math.min(-.011,t-tc_)) : elapsed;
    this.sw = { d, sd: this.left ? 1 : -1, tip: !!A.tip, skipInk: !!(A.decoy || A.none || A.whiff) };
    if (!A.whiff && (A.swing !== undefined || d > 0)) S.ik = { h: this.left ? 'L' : 'R', w: ss(-.05, -.008, d) * (1 - ss(.017, .075, d)), k: 'hit', p: A.p, tip: A.tip };
    if(lead && S.ik)S.ik.w=.79*lead;
    if (A.p && !A.decoy && !A.whiff) {
      // Take-off may change when a drifting set becomes reachable.
      // Follow the incoming trajectory from lift-off, and retain that
      // point even when an immediate block replaces the ball path.
      const read = this.court && A.k === 'hit' && !A.none && this.readSet(A);
      S.warp = this.hitWarp(name, t, A, read?.carry);
      if (read?.carry && S.warp) {
        const W = S.warp;
        W.carry = read.carry;
        W.p = read.point;
        if (S.ik) S.ik.p = read.point;
        const arc = d < 0 ? ss(Math.min(-.10,t0-tc),-.02,d) : 1 - ss(.025,Math.max(.19,tL-tc),d);
        W.w = lerp(W.w, arc, read.carry);
      }
      // A last-instant change to a dink advances tc. The player can
      // change the angle of her hand without teleporting her hips to
      // the newly sampled point on the set.
      if(this.court && A.k==='hit' && S.warp && !A.decoy && !A.none){
        const W=S.warp;
        let q=this.takeoff;
        if(q?.act!==A)q=this.takeoff={act:A,pos:V().copy(W.p),at:t};
        if(t<q.at || t-q.at>.125)q.pos.copy(W.p);
        else q.pos.lerp(W.p,1-Math.exp(-18*(t-q.at)));
        q.at=t;
        W.p=q.pos;
      }
    }
    this.exM = d > -.09 ? 1 : 3; if (t > tL) S.look = .7; if (t < tL + .1) this.flair(S, A, M, ct, t);
  }
  // Time the plant and weight transfer off the clip markers. The existing foot
  // solver lifts and replants the moving foot, keeping the support foot locked.
  contactPose(S, U, L) {
    const c = U.c, d = U.t - (c.m?.hit ?? 0);
    if (!S.ik && !S.solo?.[1] && !S.solo?.[-1] && !S.hold) {
      if (c === CLIP.breath || (c === CLIP.sad && U.t > .35 && U.t < 2.8)) S.pose = 'knees';
      if (c === CLIP.cheer2 || (c === CLIP.rally && U.t < 3.12)) {
        const beat = U.t * TAU * (c === CLIP.cheer2 ? 2 / c.dur : 2);
        const clap = { q0: ARM.clapf, q1: ARM.clapo, e: .5 + .5 * Math.cos(beat) };
        S.solo = { 1: clap, [-1]: clap };
      }
      if (c === CLIP.joy && U.t > 2.4) {
        const rest = { q0: ARM.wide, q1: ARM.hang, e: ss(2.55, 3.05, U.t) };
        S.solo = { 1: rest, [-1]: rest };
      }
      if (c === CLIP.ouch) S.pitch += 15 * (.5 - .5 * Math.cos(TAU * U.t / c.dur));
      if (c === CLIP.bounce) S.pitch += 3 * Math.sin(TAU * 6 * U.t / c.dur);
    }
    if (c === CLIP.over2) {
      S.pitch += 7 * ss(-.42, -.17, d) * (1 - ss(-.12, .10, d));
      S.drop += .065 * ss(-.42, -.19, d) * (1 - ss(-.10, .11, d));
    }
    if (S.ik && c === CLIP.dive) {
      // The trailing leg stays long until the slide begins.
      const reach = ss(-.22, -.04, d) * (1 - ss(.025, .24, d));
      S.legp = [[U.m ? 21 : 25, 14 - 10 * this.defence, (.57 + .38 * this.defence) * reach]];
    }
    if (S.ik && !this.p.air) {
      const t = this.m.t - this.p.act.tc - S.gather;
      if (Number.isFinite(t) && S.ik.k === 'plat') {
        S.drop += (.023 + .024 * this.defence) * ss(-.19, .018, t) * (1 - ss(.03, .21, t));
        S.drr = 24;
      } else if (Number.isFinite(t) && S.ik.k === 'set') {
        S.drop += .046 * ss(-.26, -.12, t) * (1 - ss(-.10, .018, t));
        S.pitch -= 4 * ss(-.09, 0, t) * (1 - ss(.02, .18, t));
        S.drr = 27;
      }
    }
    if (S.loco) return;
    if (L.c === CLIP.lunge) {
      const w = ss(.12, .57, L.t) * (1 - ss(2.3, 2.96, L.t));
      S.plant = [L.m ? -1 : 1, .235 * w, .055 * w];
    } else if (c === CLIP.stepin || (c === CLIP.sserve && this.p.act.k === 'serve')) {
      const serve = c === CLIP.sserve, w = ss(serve ? -.69 : -.51, -.22, d) * (1 - ss(.15, .50, d));
      S.plant = [U.m ? -1 : 1, .025 * w, (serve ? .20 : .17) * w];
      S.re = true;
    } else if (c === CLIP.slide || c === CLIP.dive) {
      const slide = c === CLIP.slide;
      S.kneel = slide ? ss(-.27, .07, d) * (1 - ss(.42, 1.10, d))
        : .6 * ss(.60, 1.13, d) * (1 - ss(1.24, 1.66, d));
      S.kside = U.m ? -1 : 1;
    }
  }
  // everybody hangs in the air in her own way: how far she bends back, what her legs do, how hard she folds through the ball
  flair(S, A, M, ct, t) {
    const f = FLAIR[this.p.key] || { bow: 6 }, r = .75 + (A.fl ?? .5) * .6, ck = ss(M.tk + .02, M.arm, ct) * (1 - ss(M.hit - .08, M.hit + .05, ct)), ar = ss(M.tk, M.tk + .13, ct) * (1 - ss(M.hit + .03, M.ld - .02, ct)), cr = ss(M.hit - .06, M.hit + .08, ct) * (1 - ss(M.hit + .12, M.ld + .04, ct)), L = this.left ? 24 : 20, R = this.left ? 20 : 24, a = S.add = [];
    // Don't give away a feint on approach. It only becomes a soft hand
    // when the hitter commits. Ease out the coil instead of dropping it
    // in one frame. At contact it has exactly the old tip pose.
    const release = A.tip && this.court && A.k==='hit' && Number.isFinite(A.tc);
    const soften = release ? ss(-.12,-.055,t-A.tc) : A.tip ? 1 : 0;
    const drive = A.decoy ? 0 : (A.k === 'serve' ? .60+.37*this.service : .53 + .47 * this.power) * (1-soften);
    const bend = (-((f.bow || 0) + 14 * drive) * ck + ((f.fold || 0) + 11 * drive) * cr) * r / 3;
    // Wind the hitting shoulder back, then transfer rotation to the front.
    const turn = (this.left ? 1 : -1) * drive * (21 * ck - 17 * cr);
    const extend = ss(M.arm, M.hit, ct) * (1 - ss(M.hit, M.hit + .16, ct)) * drive;
    const side = this.left ? 1 : -1;
    for (const b of [1, 2, 3]) a.push([b, bend, side * (2 + this.power * 2) * extend, turn * (b === 1 ? .2 : .4)]);
    // Elevate the hitting clavicle. The opposite elbow draws down to the ribs.
    a.push([this.left ? 6 : 13, 0, side * 14 * extend]);
    a.push([this.left ? 14 : 7, 0, side * 12 * extend]);
    // Clock the legs off flight, independent of how long the player holds
    // the striking arm. Keep one trailing foot on a one-foot slide takeoff.
    const legs = S.legp = [];
    if (A.k === 'hit') {
      const u = clamp((t - this.air0.t0) / this.airL, 0, 1);
      const weight = ss(.02, .28, u) * (1 - ss(.60, .97, u));
      const load = 1 - ss(.42, .83, u);
      const slide = A.how === 'slide';
      const lead = slide ? 14 : (f.split || 0) * .28;
      const bend = (f.tuck || 0) * .32 + (f.lift || 0) * .18;
      const fold = 43 + 24 * drive + bend;
      legs.push([L, 13 * load, weight], [L+1, fold * load + 9, weight],
        [R, (6 - lead) * load, weight], [R+1, (fold - 14 - lead) * load + 7, weight]);
      return;
    }
    const g = (b, th, sh, w) => { w = Math.min(.92, w * ar * r); legs.push([b, th, w], [b + 1, sh, w]); };
    if (f.tuck) { g(L, 24, 98, f.tuck / 40); g(R, 16, 86, f.tuck / 40); } if (f.split) { g(R, -34, 66, f.split / 32); g(L, 26, 64, f.split / 32); } if (f.lift) { g(R, -50, 92, f.lift / 38); g(L, 5, 20, f.lift / 38); }
  }
  hitClip(a) { return a.k === 'serve' ? (a.style === 'jump' ? 'jserve' : 'spike') : a.how === 'slide' ? 'slidehit' : 'spike'; }
  // run along the approach line, then open up to the net in the air
  runYaw(a, w, v) { const p = this.p, net = p.s > 0 ? Math.PI : 0; if (v > 1.2 && !p.air) { const cd = (a.k === 'serve' ? 0 : a.how === 'slide' ? -55 * D2R : -21 * D2R) * (this.left ? -1 : 1); this.rd = clamp(wrap(Math.atan2(p.vx, p.vz) - cd - net), -.95, .95); } return net + (this.rd || 0) * w + (a.dirYaw || 0) * (1 - w); }

  // The break is one continuous performance. EAR cards get re-dealt (and
  // sometimes postdated) by the tactics screen. Keep the feet and both
  // wrists in the same performance through those edits and the team reply.
  listen(S, q, t) {
    const p=this.p, m=this.m, team=m.teams[p.team].all;
    const style=LISTEN[NATURE[p.key]] || LISTEN.stoic;
    const [habits,pace,weight,base,agree]=style;
    if (!this.listening || this.listening.start!==m.stT) {
      this.listening={start:m.stT,stop:t,reply:-99,side:this.seed>.5?1:-1,moves:breakCues(p.key,habits)};
    }
    const state=this.listening, age=t-state.stop, clock=t-state.start;
    // A brief affirmative card comes with the coach's call. Only the
    // emphatic players lift a fist; others look up, breathe in or nod.
    if (q.J.T===3 && q!==state.last) state.reply=q.t0+.38*this.seed;
    state.last=q;
    const h=state.side, rate=pace*(.93+.14*this.seed), elapsed=age/rate;
    const pulse=(x,a,b,c,d)=>ss(a,b,x)*(1-ss(c,d,x));
    const enter=ss(0,.51,age), respond=t-state.reply;
    const yes=pulse(respond,0,.22,.32,.72);
    const nod=pulse(respond,.06,.27,.31,.56)+.58*pulse(respond,.51,.72,.76,1.02);
    // Effort decays as she gets her breath back. The shoulders release
    // after the ribs and the free hand follows a little later.
    const tired=Math.exp(-age/5.4), phase=TAU*(elapsed*.39+.36*(1-tired)+this.seed);
    const inhale=Math.sin(phase), exhale=Math.sin(phase-.62), depth=.54+.62*tired;
    const cycle=3.68+this.seed*.65;
    const n=Math.floor(elapsed/cycle), u=elapsed-n*cycle;
    // Even with the same temperament, the libero and middle catch
    // their breath differently. Rotate the sequence on the next break.
    const shift=(p.role==='L'?2:p.role==='S'?1:0)+Math.floor(m.stT/30);
    const move=state.moves[(n+shift)%state.moves.length], side=(this.left?1:-1)*(n%2?-1:1);
    const settle=ss(.08,1.28,u), bias=h*(n%2?-1:1)*(2*settle-1);
    const ease=pulse(u,.16,.91,2.08,3.36), follow=pulse(u,.40,1.22,2.29,3.58);
    const lean=move==='rest'?ease:0, shrug=move==='roll'?ease:0;
    const focus=pulse(u,1.03,1.59,2.08,2.80);
    // One neighbouring pair at a time. Eyes go first; the other player
    // answers a beat later and both return to the same coach.
    const turn=(clock-3.25)/2.26, pair=Math.floor(turn), first=(pair*5+2+p.team)%(team.length-1);
    const other=p.arc===first?first+1:p.arc===first+1?first:-1;
    const mate=other>=0 && pair>=0 ? team.find(a=>a.arc===other && a.act.k==='talk') : null;
    const glance=mate ? .80*pulse((turn-pair)*2.26-(p.arc===first?0:.28),0,.54,1.02,1.76) : 0;
    const face=glance*Math.sign(p.arc-other);
    const answer=mate && p.arc===first+1 ? pulse((turn-pair)*2.26,.83,1.05,1.12,1.40) : 0;
    const dip=pulse(u,1.32,1.58,1.64,1.98);
    const drop=weight*(.014+.022*ease+.05*lean)+.008*(1-exhale)*depth;
    S.drop=drop*enter; S.drr=12;
    S.spread=[.045+weight*.029,.032+.07*this.seed];
    S.cp={
      shift:enter*(.044*bias*(1-.54*lean)+.008*h*inhale),
      ahead:enter*.021*(follow-lean), hinge:enter*(17*lean+3*ease),
      pitch:enter*(2+6*tired+9*lean+4*follow-2.9*depth*inhale-5*yes),
      roll:enter*(3.1*bias+side*(shrug*4.1-follow*1.8)),
      tw:enter*(5*bias+side*(4*ease-6*follow)+11*face),
      lift:enter*(.024*depth*exhale+.045*shrug+.025*yes),
      nod:enter*(1.6*exhale-8*lean+4.5*dip+6*answer+(agree==='double'?12*nod:10*yes)-3*focus),
      tilt:enter*(2.4*bias+side*(move==='neck'?11:3)*focus-4*face),
      turn:enter*(side*4*(ease-follow)+4*face)
    };
    const kind=move==='measure'?'fingers':move==='shake'?'loose':move;
    S.rest={mate,glance,side,kind,u:u/3.4,amp:enter};
    const arm=(from,to,e,delay=0)=>({q0:from,q1:to,e,
      y:.012*depth*Math.sin(phase-delay)*enter, x:0,z:0,wp:0,wag:0});
    const lift=pulse(u,.25,1.13,1.84,2.84);
    const active=arm(ARM.hang,LISTEN_ARM[move]||ARM.hang,lift);
    const otherArm=arm(ARM.hang,ARM.hip,base*follow,.6*ease);
    if (move==='rest') {
      active.q1=otherArm.q1=POSE.knees.a;
      active.e=pulse(u,.45,1,1.98,2.87);
      otherArm.e=pulse(u,.58,1.21,2.04,3.04);
    } else if (move==='roll' || move==='loose') {
      active.x=.046*ease; active.z=.072*(ease-follow);
      active.y+=.068*ease-.037*follow;
      active.wp=lift*15*Math.sin(u*8);
    } else if (move==='wipe') {
      active.x=lift*(.047-.102*focus); active.y+=.02*focus;
    } else if (move==='fingers' || move==='explain') {
      active.y+=.045*dip; active.wp=lift*(16*dip-8);
      active.z=.036*focus;
    } else if(move!=='neck') gesture(move,u,side,active,otherArm,S);
    if (agree==='fist' && move!=='wipe' && !lean) {
      // Answer from the current pose without re-starting either arm.
      const lift=pulse(respond,0,.38,.54,1.08);
      active.y+=.10*lift; active.z+=.104*lift; active.wp-=22*lift;
      S.fistReply=lift*(1-active.e);
    }
    S.solo={[side]:active,[-side]:otherArm};
    S.listen={move,side,coach:q.at};
    const faceName=yes>.18 ? (agree==='fist'?'bold':'focus') :
      glance>.36 ? (NATURE[p.key]==='sunny'?'smile':'easy') :
      tired>.61 && exhale<0 ? 'pant' : focus>.58 ? 'think' : base>.65?'focus':'calm';
    this.cardE=[faceName,faceName];
  }
  // One celebration card, see joy.js: at every moment the sum of all changes so far. Arms are places on her body, the rest are angles and heights.
  play(S, q, J, u) {
    if (!J.tr) { J.tr = {}; for (const [t, d, o] of J.k || []) for (const k in o) { const L = J.tr[k] = J.tr[k] || []; if (k === 'a' && o.a === ARM.crossA && o.b === ARM.crossB) L.push([t + .02, .18, CROSSF], [t + .20, d, o.a]); else L.push([t, d, o[k]]); } } /* folding arms: the inner one first */ const P = this.P_ = {}, own = this.left ? 1 : -1;
    const back = x => { x = clamp(x, 0, 1) - 1; return 1 + 1.9 * x * x * x + .9 * x * x; }, cub = x => { x = 1 - (1 - clamp(x, 0, 1)) ** 1.75; return x * x * (3 - 2 * x); }; // an arm starts from rest and lands softly
    // Keep a missed ball heavy and grounded. No celebration overshoot
    // in the spine or quick hand snaps between the two resting poses.
    const ease=J.mistake ? x=>ss(0,1,x) : back;
    for (const k in J.tr) if (k !== 'a' && k !== 'b') { let v = 0; for (const [t, d, w] of J.tr[k]) if (u > t) v = lerp(v, w, ease((u - t) / d)); P[k] = v; }
    for (const k of ['a','b']) {
      const L=J.tr[k];
      if (!L) continue;
      let i=-1;
      while (i+1<L.length && u>=L[i+1][0]) i++;
      if (i<0) continue;
      const [t,d,to]=L[i], from=i ? L[i-1][2] : to;
      let duration=Math.max(.17,d,reach_(from,to)/4.2);
      if (L[i+1]) duration=Math.min(duration,Math.max(.10,L[i+1][0]-t));
      // Share the timing, not the arm's fast ease-out. The fingers
      // finish unfolding as the hand arrives at its destination.
      const phase=i ? clamp((u-t)/duration,0,1) : 1;
      P['mix'+k]=[from,to,J.mistake?ease(phase):cub(phase),phase];
    }
    if(!J.mistake) { const w = .6 + this.seed * .5, o = this.seed * 7; P.nod = (P.nod || 0) + 2.2 * Math.sin(u * w * TAU + o); P.roll = (P.roll || 0) + 1.3 * Math.sin(u * w * .5 * TAU + o); P.drop = (P.drop || 0) + .008 * (1 + Math.sin(u * w * TAU + o + 1)); } else {
      const still=ss(J.T-.4,J.T+.5,u);
      P.lift-=.007*Math.sin(2.8*u+this.seed*3);
      P.nod+=1.3*still*Math.sin(2*u+this.seed*4);
      // Eyes take the next line of sight just before the head turns.
      const i=J.mistake, gaze=J.k[i.focus][2], start=J.k[0][2], end=J.k.at(-1)[2];
      const a=ss(i.at-.12,i.at+.18,u), b=ss(i.back-.22,i.back+.04,u);
      const lead=k=>lerp(lerp(start[k],gaze[k],a),end[k],b);
      S.lossEye=[clamp((lead('turn')-P.turn*.57)*.022,-.65,.65),clamp(-(lead('nod')-P.nod*.37+P.hinge*.15)*.039,-.74,.53)];
    }
    if (J.f) J.f(u, P, this, q); if (P.armL) P[own > 0 ? 'mixa' : 'mixb'] = P.armL; if (P.armR) P[own > 0 ? 'mixb' : 'mixa'] = P.armR;
    const arm = (m, sd, up, x, y, z, w, pt) => m && m[0] ? { q0: m[0], q1: m[1], e: m[2], phase:m[3], y: (up || 0) + (y || 0), x: x || 0, z: z || 0, wag: w || 0, wp: pt || 0 } : null; S.solo = { [own]: arm(P.mixa, own, P.lifta, (P.sway || 0) + (P.circa ? P.circa[0] : 0), P.rolla ? P.rolla[0] : 0, (P.rolla ? P.rolla[1] : 0) + (P.circa ? P.circa[1] : 0), P.wag, P.wave ? P.wave[0] : P.wagp), [-own]: arm(P.mixb, -own, P.liftb, 0, P.rollb ? P.rollb[0] : 0, P.rollb ? P.rollb[1] : 0, 0, P.wave ? P.wave[1] : -(P.wagp || 0)) }; if (P.oa) for (const [q, o, w, p] of [[S.solo[own], P.oa, P.wa, P.pa], [S.solo[-own], P.ob, P.wb, P.pb]]) if (q) { q.x += o[0]; q.y += o[1]; q.z += o[2]; q.wag += (w || 0) * (q === S.solo[own] ? 1 : 1); q.wp += p || 0; }
    S.cp = P; S.drop += (P.drop || 0) + (P.kneel || 0) * .565; S.drr = 17; if (P.kneel > .01) { S.kneel = clamp(P.kneel, 0, 1); S.kside = -own; } S.spread = [P.side || 0, P.fore || 0]; S.spq = 15; S.hy = 0; const G_ = [];
    for (const [t, H] of J.h || []) { const D = 2 * Math.sqrt(2 * H / G); if (u >= t && u < t + D) { const x = (u - t) / D; S.hy = 4 * H * x * (1 - x); const w = ss(0, .22, x) * (1 - ss(.72, .98, x)); G_.push([20, 12, w * .5], [24, 6, w * .5], [21, 42, w * .6], [25, 58, w * .6]); } }
    if (J.star) for (let i = 0; i < J.star.length; i += 2) { const x = (u - J.star[i]) / J.star[i + 1]; if (x > 0 && x < 1) { const w = ss(0, .25, x) * (1 - ss(.70, 1, x)); G_.length = 0; G_.push([20, 27, w, 1], [24, -27, w, 1], [21, 5, w], [25, 5, w]); } } if (J.click) for (const [t, d, sd] of J.click) { const x = (u - t) / d; if (x > 0 && x < 1) { const w = ss(0, .22, x) * (1 - ss(.70, 1, x)); G_.length = 0; G_.push([20, sd > 0 ? 34 : -9, w, 1], [24, sd > 0 ? 9 : -34, w, 1], [21, 26, w], [25, 26, w]); } } if (G_.length) S.legp = G_;
    if (J.twirl) { const [t, d, n] = J.twirl, x = clamp((u - t) / d, 0, 1); if (x > 0 && x < 1) S.spin = TAU * n * (x * x * (3 - 2 * x)); } if (J.e) { let i = 0; while (i + 1 < J.e.length && u >= J.e[i + 1][0]) i++; this.cardE = [i, J.e[i][1]]; } else this.cardE = null;
  }
  // Each finger by itself. A new shape of the hand runs through the fingers one after the other, every finger is a little spring of its own, and a hand that has nothing to do is never quite still.
  // Track the takeoff action: the simulation can reassign a blocker to
  // cover while she is still airborne. A jump serve, set or decoy stays tucked.
  setHem(t,S) {
    if (!this.court) return;
    const p=this.p, h=this.c.hemFit, a=this.airA || p.act;
    h.set(0,0,0,0);
    this.hemReach=0;
    if(p.air) {
      const block=a.k==='blk';
      if(!block && (a.k!=='hit' || a.decoy || a.tip || a.none!=null || a.opt==='D')) {
        this.kitJump=null;
        return;
      }
      if(this.kitJump?.flight!==p.air) {
        const side=block ? (this.seed<.5 ? -1 : 1) : (this.left ? 1 : -1);
        this.kitJump={flight:p.air,side,delay:.04+.075*this.seed};
      }
      const u=clamp((t-p.air.t0)*G/(2*p.air.v),0,1);
      const rise=ss(.03,.43,u);
      h.x=rise*(1-.51*ss(.62,1,u));
      h.w=rise*(1-ss(.69,.986,u));
      return;
    }
    const jump=this.kitJump;
    if(!jump) return;
    const u=t-p.landT-jump.delay;
    // A new approach can start before the next hand target is live.
    // Also discard a stale reach if the rig skipped the landing.
    const next=(p.act.k==='hit' || p.act.k==='blk') && p.act.tc>t;
    const landed=jump.flight.t0+2*jump.flight.v/G;
    if(next || p.landT<jump.flight.t0 || p.landT>landed+.12 || u>=.66 || p.down>t || S.hold ||
       S.ik?.w>.05 || S.cp?.paired || this.card?.J?.paired ||
       /^(recv|set|serve|five|talk)$/.test(p.act.k)) {
      this.kitJump=null;
      return;
    }
    const draw=ss(.26,.49,u), grip=ss(.18,.26,u)*(1-ss(.49,.585,u));
    h.set(.49*(1-draw),jump.side*grip,draw*ss(.62,.51,u),0);
    // Once the pinching fingers open, releaseHem owns the return arc.
    // Blending a near-zero pinch into a running elbow flipped the pole
    // and then restarted the wrist filter every frame.
    this.hemReach=u<.585 ? ss(0,.23,u)*(1-ss(.51,.66,u)) : 0;
    jump.close=ss(.10,.22,u)*(1-ss(.50,.59,u));
  }
  hemGrip(){
    if(this.hemReach) {
      const jump=this.kitJump, close=jump.close;
      (this.fgt??={})[jump.side]=[HANDS.pinch,close];
    }
  }

  // Bringing the ribs back over the waistband before reaching down
  // prevents a run in the opposite direction from twisting the hand
  // across the shirt. The planted feet, hips and head tracking stay live.
  gatherRibs(S){
    const c=this.c, spin=S.turnBall?S.dribW:0;
    const draw=this.hemReach || (this.hemHand && !activeReach(S.ik) && !S.solo && !S.hold && !this.p.air ?
      this.hemHand.weight*(1-ss(0,.16,this.hemHand.time+this.dt_)) : 0);
    if(!draw && !spin)return;
    const w=Math.max(draw,spin);
    for(const j of [1,2,3]){
      e1.setFromQuaternion(c.q[j],'YXZ');
      const pitch=clamp(e1.x,.047,.096);
      e1.y*=1-.86*w;
      e1.z*=1-.86*w;
      if(draw)e1.x=lerp(e1.x,pitch,.76*draw);
      c.q[j].setFromEuler(e1);
    }
    c.fk();
  }

  // Solve after the normal court wrist filter. Match the centre of the
  // index/thumb grip to the moving binding in the player's own hip frame.
  pullHem() {
    const c=this.c, sd=this.kitJump.side, w=this.hemReach, k=sd>0?0:1, h=k?16:9;
    // The first recovery sample can still be the last braking frame
    // of the swing. Let that hand settle before reaching for the hem.
    if(w<.22 && !this.kitJump.pulling && this.finalArms?.[k].velocity.lengthSq()<1e-8)return;
    this.kitJump.pulling=true;
    const q=c.wq[0], forward=V(0,0,1).applyQuaternion(q);
    // Drop the raised blocking shoulder into the reach. Keep the
    // clavicle and both arm segments at their original lengths.
    const clav=h-3, joint=c.wp[clav];
    const shoulder=V().subVectors(c.wp[h-2],joint).normalize();
    // A planted player can still be looking back over her shoulder
    // after the landing. The clavicle follows the ribs, not the belt.
    const down=V(sd*.98,-.45,.25).normalize().applyQuaternion(c.wq[3]);
    const turn=Q().setFromUnitVectors(shoulder,down);
    turn.slerp(ONE,1-w);
    c.wq[clav].premultiply(turn);
    for(let i=h-2;i<=h;i++) {
      c.wp[i].sub(joint).applyQuaternion(turn).add(joint);
      c.wq[i].premultiply(turn);
    }
    const F=V(-sd*.34,-.9,.39).normalize().applyQuaternion(q);
    this.setHand(sd,F,forward.clone().negate(),w,'pinch');
    this.fgt=null;
    c.curl();
    feel(c.u.uFg.value,5*k,c.bind[9],c.pts[k]);
    const tips=c.handPieces(k).b;
    const grip=V().lerpVectors(tips[8],tips[14],.5);
    const target=c.hemPoint(sd,V()).addScaledVector(forward,c.scale*(.001+.072*(1-w)));
    target.sub(grip).add(c.wp[h]);
    const elbow=V(sd*1.13,-.14,-.38).applyQuaternion(c.wq[3]);
    // The elbow plane has to arrive with the hand. Applying the full
    // outward pole at the first hint of a reach flips a bent elbow in
    // place, even when the wrist has barely left the follow-through.
    if(w<1){
      const axis=V().lerpVectors(c.wp[h],target,w).sub(c.wp[h-2]).normalize();
      const pole=V().subVectors(c.wp[h-1],c.wp[h-2]);
      pole.addScaledVector(axis,-pole.dot(axis));
      elbow.addScaledVector(axis,-elbow.dot(axis)).normalize();
      const ease=ss(.012,.09,pole.length()/c.scale)*(1-w);
      elbow.lerp(pole.normalize(),ease);
    }
    this.bend(h-2,h-1,h,target,elbow,w,{dir:elbow});
    if(w<=.93)braceWrist(c,h-2,33,19);
    else for(let i=0;i<8;i++){
      if(!braceWrist(c,h-2,33,19) && !fitWrist(c,h-2))break;
      c.handPieces(k);
      const at=grip.lerpVectors(tips[8],tips[14],.5);
      const offset=c.hemPoint(sd,V()).addScaledVector(forward,c.scale*.001).sub(at);
      if(offset.lengthSq()<1e-8)break;
      this.bend(h-2,h-1,h,offset.add(c.wp[h]),elbow,w,{dir:elbow});
    }
    this.hinge(sd,w);
    for(let i=1;i<=3;i++) this.one(h+i);
  }
  // Re-fitting the palm to a prop or the hem can swing an elbow back
  // through the jersey. Swivel around the fixed shoulder-to-wrist axis.
  clearGripElbow(j,outward,step=.032){
    if(this.armsClear(j))return true;
    const w=this.c.wp, pole=V().subVectors(w[j+1],w[j]);
    for(let n=0;n<10;n++){
      pole.addScaledVector(outward,step);
      this.bend(j,j+1,j+2,w[j+2],null,1,{dir:pole});
      if(this.armsClear(j))return true;
    }
    return false;
  }
  rememberHem(){
    const c=this.c,sd=this.kitJump.side,j=sd>0?7:14;
    if(!this.clearGripElbow(j,v9.set(sd,0,0).applyQuaternion(c.wq[3])))c.clearChest();
    if(this.hemReach<.1){this.hemHand=null;return}
    const h=this.hemHand??={at:V(),elbow:V(),hand:Q(),j};
    h.j=j;
    h.at.subVectors(c.wp[j+2],c.wp[j]);
    h.elbow.subVectors(c.wp[j+1],c.wp[j]);
    h.hand.copy(c.wq[j+2]);
    h.weight=this.hemReach;
    h.time=0;
    const path=this.finalArms?.[sd>0?0:1];
    if(path) {
      path.position.copy(h.at);
      path.velocity.set(0,0,0);
      path.pole.copy(h.elbow);
    }
    const prev=this.wristHistory?.[j];
    if(prev) { prev.p.copy(h.at);prev.d.set(0,0,0); }
  }
  releaseHem(dt,S){
    // The next approach can interrupt a pull at full extension. Release
    // the cloth immediately, but arc back into the run with the same arm.
    const h=this.hemHand,c=this.c,j=h.j;
    h.time+=dt;
    // The last block target survives with zero weight while the feet
    // settle. Only an active target needs this hand back immediately.
    if(h.time>=.15 || activeReach(S.ik) || S.hold || this.grip || this.p.air || c.joined>.05 || S.solo){
      this.hemHand=null;
      return;
    }
    // Ease away from the hem before accelerating into the next approach.
    // The thumb was on the fabric on the last frame, even if the new
    // action is already a hit. Let the elbow lead the first two frames.
    const w=1-ss(.028,.15,h.time);
    const to=h.at.clone().add(c.wp[j]),pole=V().subVectors(c.wp[j+1],c.wp[j]).lerp(h.elbow,w);
    pole.addScaledVector(v9.set(j===7?1:-1,0,0).applyQuaternion(c.wq[3]),.28*w*(1-w));
    this.bend(j,j+1,j+2,to,null,w,{dir:pole});
    c.wq[j+2].slerp(h.hand,w);
    for(let i=j+3;i<=j+5;i++)this.one(i);
    c.offBody(j===7?0:1);
    c.clearChest();
  }

  fingers(dt, t) {
    if (this.S.fistReply>.28) (this.fgt??={})[this.S.listen.side]=[HANDS.fist,1];
    const c = this.c, U = c.fg, G_ = this.fgt, fx = this.S.cp?.fx, fl = this.S.cp?.fl, busy = /^(recv|set|hit|blk|serve|five)$/.test(this.p.act.k) || this.p.act.k === 'pose' && !G_ ? 0 : 1; this.fgl = (this.fgl ?? busy) + (busy - (this.fgl ?? busy)) * (1 - Math.exp(-dt * 7)); const V_ = this.fv = this.fv || new Float32Array(36), life = this.fgl * (this.near === undefined ? 1 : 1); if (!(dt > 0)) dt = 0;
    for (const [sd, o] of [[1, 0], [-1, 5]]) {
      const q = G_ && G_[sd], w = q ? q[1] : 0, H = q && q[0], own = (this.left ? 1 : -1) === sd, h = sd > 0 ? 9 : 16, M = (this.fsh = this.fsh || {})[sd] = (this.fsh || {})[sd] || { now: null, was: null, t: -9 }; if (H !== M.now) { M.was = M.now; M.now = H; M.t = t; M.up = !!H && (!M.was || H.g[3][1] < M.was.g[3][1]); }
      // Keep both wrists independent. Do not add clip curls, idle noise,
      // or five differently delayed springs to a closed hand.
      const closing = H === HANDS.fist, kHand = sd > 0 ? 0 : 1;
      const fist = (c.fists ??= [null, null])[kHand] ??= { phase: 0, from: HANDS.soft };
      let add = null; if (H && fx) for (const [fn, a, x, both, mir, u, f] of fx) if (own || both) { add = add || (this.fad = this.fad || [0, 0, 0, 0, 0].map(() => [0, 0, 0])); if (add !== this.fon) { for (const r of add) r[0] = r[1] = r[2] = 0; this.fon = add; } fn(add, x + (mir && !own ? Math.PI : 0), a, mir && !own ? Math.max(0, u - .12) : u, f); } this.fon = null;
      // Only authored solo keys use the continuous path. Partner and
      // ball contacts still use their fitted targets below.
      if (q?.[2] && !this.S.ik && !this.S.hold && !this.hemReach) {
        const thumb=(this.fth??={})[sd]??=[0,0];
        const [to,,from,u]=q;
        drawSign(from,to,u,U,o,thumb,fist);
        // Keep authored finger waves, curls and snaps on top of the
        // moving base. They must not loosen a closed fist.
        if (add && !fist.phase) {
          for(let i=0;i<4;i++){
            const g=U[o+i], [a,b,z]=add[i];
            g.x=clamp(g.x+D2R*a,-.26,1.62);
            g.y=clamp(g.y+D2R*b,-.05,2);
            g.z+=D2R*z;
          }
          const g=U[o+4], [r,d,z]=add[4];
          g.x=clamp(g.x+D2R*z*1.1,-.26,TH.mcpMax);
          g.y=clamp(g.y+D2R*z*.9,TH.ipMin,1.42);
          thumb[0]+=r*.45*D2R;
          thumb[1]+=d*.70*D2R;
        }
        if (w<1) {
          fist.phase=0;
          for(let i=0;i<5;i++) U[o+i].multiplyScalar(w);
        }
        V_.fill(0,o*3,o*3+15);
        c.q[h+3].slerp(q1.setFromEuler(e1.set(0,sd*thumb[0],-sd*thumb[1])),w);
        this.one(h+3);
        continue;
      }
      if (H === HANDS.pwrap || H === HANDS.pfist) fist.phase = 0;
      if (closing || fist.phase > 0) {
        if (closing && !fist.phase) fist.from = M.was || HANDS.soft;
        if (!closing) fist.from = H || HANDS.soft;
        // Give an expressive open hand time to curl. Keep fast saves on their contact timing.
        const greeting = fist.from === HANDS.open && this.p.act.k === 'joy';
        const step = dt / (greeting && !this.S.ik?.fist ? .30 : .16);
        fist.phase += clamp((closing ? clamp(w, 0, 1) : 0) - fist.phase, -step, step);
        if (fist.phase > 0) {
          const thumb = (this.fth ??= {})[sd] ??= [0, 0];
          rollFist(fist.from, fist.phase, U, o, thumb);
          V_.fill(0, o*3, o*3+15);
          c.q[h+1].identity();
          c.q[h+2].identity();
          c.q[h+3].setFromEuler(e1.set(0, sd * thumb[0], -sd * thumb[1]));
          this.one(h+1); this.one(h+2); this.one(h+3);
          continue;
        }
        M.was = null;
      }
      for (let i = 0; i < 5; i++) {
        const g = U[o + i], late = (M.up ? i : 4 - i) * .020, S_ = t - M.t < late && M.was ? M.was : H, T = S_ ? S_.g[i] : null, A = add && T ? add[i] : null, f = fl && T && i < 4 ? (own ? fl[0] : fl[1]) * D2R * Math.sin(t * fl[2] * TAU - i * 1.15) : 0, ls = T ? 0 : life, n1 = this.seed * 40 + o * 3 + i * 2.1;
        let x = (T ? T[0] * w : 0) + f, y = (T ? T[1] * w : 0) + f * .6, z = T ? (T[2] || 0) * w : 0; if (A && i < 4) { x += A[0] * D2R * w; y += A[1] * D2R * w; z += A[2] * D2R * w; } else if (A) { x += A[2] * 1.1 * D2R * w; y += A[2] * .9 * D2R * w; }
        if (ls > .01 && i < 4) { x += D2R * ls * ([-7, -1, 4, 8][i] + 4.5 * Math.sin(t * (.9 + i * .17) + n1)); y += D2R * ls * ([-9, 0, 5, 8][i] + 6 * Math.sin(t * (.7 + i * .21) + n1 * 1.7)); z += D2R * ls * 2.2 * Math.sin(t * .6 + n1); } else if (ls > .01) y += D2R * ls * 5 * Math.sin(t * .8 + n1);
        // Let the driving fingers fan off the surface on the flick,
        // then round back around the ball before it stops.
        const turn=this.S.turnBall;
        if(turn?.hand===sd && i<4){
          const open=turn.release;
          x-=open*.085;
          y-=open*.10;
          z+=open*(1.5-i)*.023;
        }
        const move=this.S.rest;
        if (move && move.side===sd && i<4 && T && !c.joined &&
            (move.kind==='fingers' || move.kind==='loose')) {
          const u=move.u-.033*(3-i);
          const flex=ss(.04,.21,u)*(1-ss(.24,.43,u));
          const release=ss(.34,.51,u)*(1-ss(.61,.88,u));
          const amount=move.amp*w*(move.kind==='loose'?.53:1);
          x+=amount*(.36*flex-.15*release);
          y+=amount*(.49*flex-.18*release);
          z+=amount*(1.5-i)*.048*release;
        }
        // A relaxed hand should keep its full silhouette. Do not stack
        // idle curling on the motion clip or alter a deliberate fist/grip.
        if (!T && ls > .01 && !c.joined && i<4) { x *= .40; y *= .32; z *= .72; }
        if (T || A) { x = clamp(x, -.26, i < 4 ? 1.62 : TH.mcpMax); y = clamp(y, i < 4 ? -.05 : TH.ipMin, i < 4 ? 2.0 : 1.42); }
        const W = c.joined > .02 ? 64 : 38 - i * 2.2, Z_ = .74, k = (o + i) * 3; let d = dt; while (d > 1e-5) { const e = Math.min(d, 1 / 90); d -= e; for (const [ax, tg, m] of [['x', x, 0], ['y', y, 1], ['z', z, 2]]) { V_[k + m] += (W * W * (tg - g[ax]) - 2 * Z_ * W * V_[k + m]) * e; g[ax] += V_[k + m] * e; } } if (Math.abs(g.x) + Math.abs(g.y) + Math.abs(g.z) < .0015 && !T && ls < .01) g.set(0, 0, 0, 0);
      }
      // the thumb turns at its root. It lays itself over the fingers when they are down, and lifts before they open
      { const A = add && H ? add[4] : null, X = v1.set(1, 0, 0).applyQuaternion(c.q[h + 3]), K_ = this.fth = this.fth || {}, was = H && M.was && !M.up && t - M.t < .075 && t >= M.t ? M.was : null; let r = Math.atan2(-sd * X.z, X.x), d = -sd * Math.asin(clamp(X.y, -1, 1)); if (was) { r += (was.e[1] - r) * w; d += (-was.e[2] - d) * w; } if (A) { r += A[0] * .45 * D2R * w; d += A[1] * .70 * D2R * w; } const s = K_[sd] = K_[sd] || [r, d], e = 1 - Math.exp(-dt * 21); s[0] += (r - s[0]) * e; s[1] += (d - s[1]) * e; c.q[h + 3].setFromEuler(e1.set(0, sd * s[0], -sd * s[1])); this.one(h + 3); }
    }
    this.fgt = null;
  }
  // where one arm has to go: its place, the way the fingers and the palm look, and the way the elbow points
  armSpot(q, sd) {
    const c = this.c, s = this.s; if (!Array.isArray(q)) return { tg: q.at.clone(), F: q.F.clone(), N: q.N.clone(), E: q.E.clone(), cu: q.cu ?? .1 }; const [part, x, y, z, fx, fy, fz, px, py, pz, ex, ey, ez, cu] = q, wide = c.wide || 0, B = part === 'hips' ? 0 : part === 'chest' ? 3 : part === 'head' ? 5 : sd > 0 ? 21 : 25, R = part === 'knee' ? c.wq[sd > 0 ? 20 : 24] : part === 'floor' ? q2.setFromAxisAngle(Y, this.yaw).clone() : c.wq[B], D = part === 'knee' ? c.wq[0] : R, tg = V(x * sd, y, z), F = V(fx * sd, fy, fz), N = V(px * sd, py, pz), E = V(ex * sd, ey, ez);
    if (part === 'head') { const g = Math.max(0, c.hairX - .125); if (Math.abs(x) > .10) tg.x += sd * g; if (z < 0) tg.z -= Math.max(0, c.hairZ - .137); } else if (part === 'chest' || part === 'hips') { tg.x += sd * wide; tg.z += Math.sign(z) * wide; } if (part === 'floor') tg.multiplyScalar(s).applyQuaternion(R).add(v1.set(c.wp[0].x, 0, c.wp[0].z)); else tg.multiplyScalar(s).applyQuaternion(R).add(c.wp[B]);
    F.applyQuaternion(D).normalize(); N.applyQuaternion(D).normalize(); E.applyQuaternion(c.wq[2]).normalize(); return { tg, F, N, E, cu };
  }
  // Shoulders go up with the hands: nobody lifts an arm over her head out of a shoulder that stays down.
  shrug(sd, M, w) {
    const c = this.c, s = this.s, u = sd > 0 ? 7 : 14, k = u - 1, S = v1.copy(M).sub(c.wp[u]), h = S.y / (this.Lua + this.Lfa || .42 * s), a = .46 * ss(.25, 1.05, h) * w; if (a < .01) return; q1.setFromAxisAngle(v2.set(0, 0, 1).applyQuaternion(c.wq[3]), sd * a); c.wq[k].premultiply(q1); for (let b = u; b <= u + 5; b++) { const q = c.wq[b]; q.premultiply(q1); c.wp[b].sub(c.wp[k]).applyQuaternion(q1).add(c.wp[k]); }
  }
  // Where the elbow goes. The hand has its place and its direction; every way the arm could get there is tried, and the one that hurts least is taken: a wrist hardly bends
  // sideways, an elbow under a raised hand stays outside the shoulder and in front of the ear, and nothing goes through the head. What is left over the hand has to give.
  wrist(sd, o) {
    const c = this.c, s = this.s, u = sd > 0 ? 7 : 14, A = c.wp[u], l1 = c.wp[u + 1].distanceTo(A), l2 = c.wp[u + 2].distanceTo(c.wp[u + 1]), R = c.wq[3], g = .080 * s, M = V().copy(o.tg).addScaledVector(o.F, g), out = V(sd, 0, 0).applyQuaternion(R), up = V(0, 1, 0).applyQuaternion(R), fr = V(0, 0, 1).applyQuaternion(R), n = v1, E = V(), Fa = V(), best = V(), H = v8.copy(c.wp[5]).addScaledVector(V(0, 1, 0).applyQuaternion(c.wq[5]), .10 * s), rH = (.118 + Math.max(0, (c.hairX || .125) - .125)) * s, hand = o.sign > 1, SM = hand ? 14 : 24, FM = hand ? 48 : 58, L3 = V().crossVectors(o.F, o.N), O = sd > 0 ? null : [7, 8, 9].map(b => c.wp[b]), cross = O && Math.min(O[1].distanceTo(o.tg), O[2].distanceTo(o.tg), O[2].distanceTo(A)) < .34 * s ? [[O[0], O[1]], [O[1], O[2]]] : null; // the second arm goes round the first
    for (let pass = 0; pass < 3; pass++) {
      n.copy(o.tg).sub(A); const L = clamp(n.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .9985), ca = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), sa = Math.sqrt(1 - ca * ca); n.normalize(); const e0 = v2.copy(o.E).addScaledVector(n, -o.E.dot(n)); if (e0.lengthSq() < 1e-6) e0.copy(out).addScaledVector(n, -out.dot(n)); e0.normalize(); const e1_ = v3.crossVectors(n, e0), hi = ss(.02, .22, n.dot(up) * L / s); let bc = 1e9; const lb = pass ? null : (this.lbow = this.lbow || {})[sd], lv_ = lb && this.t - lb.t < .1 ? V().copy(lb.v).applyQuaternion(R) : null;
      let ba = 0; for (let q = 0; q < 37; q++) { const a = q < 29 ? (q < 1 ? 0 : (q & 1 ? 1 : -1) * Math.ceil(q / 2) * .209) : ba + (q & 1 ? 1 : -1) * (q < 31 ? .105 : q < 33 ? .052 : q < 35 ? .026 : .013), ex = E.copy(e0).multiplyScalar(Math.cos(a)).addScaledVector(e1_, Math.sin(a)), P = v4.copy(n).multiplyScalar(ca * l1).addScaledVector(ex, sa * l1), f = Fa.copy(n).multiplyScalar(L - ca * l1).addScaledVector(ex, -sa * l1).normalize(); let k = Math.abs(a) * .22 + Math.pow(Math.max(0, Math.abs(a) - .85), 2) * .9;
        const sb = Math.abs(Math.asin(clamp(f.dot(L3), -1, 1))) / D2R, along = f.dot(o.F), fb = Math.abs(Math.atan2(f.dot(o.N), along)) / D2R; { const w_ = Math.pow(Math.max(0, sb - SM) / 22, 2) * 1.6 + Math.pow(Math.max(0, fb - FM) / 26, 2) * 1.3; k += 1.3 * (1 - Math.exp(-w_ / 1.3)); } // a hand can always give way, a rib cannot
        for (const t of [.6, 1, 1.35, 1.7]) { const w = v5.copy(A); if (t <= 1) w.addScaledVector(P, t); else w.add(P).addScaledVector(f, l2 * (t - 1)); w.sub(c.wp[3]).divideScalar(s); const y_ = w.dot(up); if (y_ < .10 && y_ > -.5) { const x_ = w.dot(out) / .172, z_ = (w.dot(fr) - .01) / .142, q_ = x_ * x_ + z_ * z_; if (q_ < 1) k += (1 - q_) * 9; } } // not through her own body
        const x = P.dot(out) / s, y = P.dot(up) / s, z = P.dot(fr) / s; k += Math.max(0, -.05 - x) * 24; k += hi * (Math.max(0, .035 - x) * 16 + Math.max(0, -.02 - z) * 13) + Math.max(0, -.12 - z) * 4 + Math.max(0, y - .16) * hi * 2.2; // out of the shoulder line, behind the ear, higher than the hand needs
        for (const t of [.45, .75, 1, 1.3, 1.6]) { const w = v5.copy(A); if (t <= 1) w.addScaledVector(P, t); else w.add(P).addScaledVector(f, l2 * (t - 1)); const d = w.distanceTo(H) / rH; if (d < 1.22) k += (1.22 - d) * 7; } if (cross) for (const t of [.25, .5, .75, 1]) { const w = v5.copy(A).add(P).addScaledVector(f, l2 * t); for (const [p, q] of cross) { const pq = v6.subVectors(q, p), x_ = clamp(v7.subVectors(w, p).dot(pq) / pq.lengthSq(), 0, 1), d = w.distanceTo(v7.copy(p).addScaledVector(pq, x_)) / s; if (d < .072) k += (.072 - d) * 34; } } if (lv_) k += (1 - ex.dot(lv_)) * .9; if (k < bc) { bc = k; best.copy(ex); ba = a; } } if (!pass) { const L_ = this.lbow = this.lbow || {}, o_ = L_[sd] = L_[sd] || { v: V(), t: 0 }; o_.v.copy(best).applyQuaternion(q3.copy(R).invert()); o_.t = this.t; }
      const f = Fa.copy(n).multiplyScalar(L - ca * l1).addScaledVector(best, -sa * l1).normalize(); if (!this.yieldTo(f, o, L3, SM + 2, FM + 6)) break; o.tg.copy(M).addScaledVector(o.F, -g);
    }
    n.copy(o.tg).sub(A); { const L = clamp(n.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .9985), ca = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), sa = Math.sqrt(1 - ca * ca); n.normalize(); o.E.copy(best).addScaledVector(n, -best.dot(n)).normalize(); this.elbow(sd, n, o.E); const f = Fa.copy(n).multiplyScalar(L - ca * l1).addScaledVector(o.E, -sa * l1).normalize(); if (this.yieldTo(f, o, L3, SM + 5, FM + 12)) o.tg.copy(M).addScaledVector(o.F, -g); } return o; // while the elbow is still on its way the hand keeps to where the forearm really is
  }
  // the hand gives way to the forearm f: sideways first, then up and down
  yieldTo(f, o, L3, SM, FM) {
    let turned = false; const give = (ax, a) => { q1.setFromAxisAngle(ax, a); const p = v6.copy(o.F).applyQuaternion(q1).dot(f); q2.setFromAxisAngle(ax, -a); if (v6.copy(o.F).applyQuaternion(q2).dot(f) > p) q1.copy(q2); o.F.applyQuaternion(q1); o.N.applyQuaternion(q1); L3.crossVectors(o.F, o.N); turned = true; }; L3.crossVectors(o.F, o.N);
    const fb = Math.atan2(f.dot(o.N), f.dot(o.F)), of = Math.abs(fb) - FM * D2R; if (of > .01) give(L3.clone(), of); const sb = Math.asin(clamp(f.dot(L3), -1, 1)), over = Math.abs(sb) - SM * D2R; if (over > .01) give(o.N.clone(), over); return turned;
  }
  // Where an elbow points when nobody thinks about it: down below an arm held out in front of her, and turned along with the arm wherever that goes. Such a field has to break
  // somewhere; here it breaks only behind the other shoulder, where no hand ever gets.
  easy(sd, ax, out_) { const R = this.c.wq[3], n = v5.copy(ax).applyQuaternion(q3.copy(R).invert()); q2.setFromUnitVectors(v6.set(.6 * sd, 0, .8), n); return out_.set(.442 * sd, -.832, -.331).applyQuaternion(q2).applyQuaternion(R); }
  // An elbow swings from one side to the other round the outside: what is remembered is only how far it is turned away from the easy way.
  elbow(sd, ax, E) {
    const M = this.eb = this.eb || {}, c = this.c, u = sd > 0 ? 7 : 14, ref = this.easy(sd, ax, v7), side = v6.crossVectors(ax, ref), of = v => Math.atan2(v.dot(side), v.dot(ref)); let P = M[sd]; const dt = P ? this.t - P.t : 9; if (!P || dt > .12 || dt < 0) P = M[sd] = { sw: of(v8.copy(c.wp[u + 1]).sub(c.wp[u])), t: this.t };
    const k = clamp(dt, 0, .05), d = of(E) - P.sw; P.sw += clamp(d * (1 - Math.exp(-k * 15)), -k * 11, k * 11); P.t = this.t; return E.copy(ref).multiplyScalar(Math.cos(P.sw)).addScaledVector(side, Math.sin(P.sw));
  }
  putArm(sd, o, w) {
    if (o.sign) { this.shrug(sd, v7.copy(o.tg).addScaledVector(o.F, .08 * this.s).clone(), w); this.wrist(sd, o); } else { const n = v1.copy(o.tg).sub(this.c.wp[sd > 0 ? 7 : 14]).normalize(); this.elbow(sd, n, o.E.addScaledVector(n, -o.E.dot(n)).normalize()); } const c = this.c, u = sd > 0 ? 7 : 14, f = u + 1, h = u + 2, { tg, F, N, E, cu } = o, rel = Q().copy(c.wq[f]).invert().multiply(c.wq[h]), T = w < 1 ? this.bow(c.wp[h], tg, w, sd, V()) : tg, ax = V().copy(T).sub(c.wp[u]).normalize(); E.addScaledVector(ax, -E.dot(ax)).normalize(); const M = this.eb[sd]; if (w < 1) { const e0 = V().copy(c.wp[f]).sub(c.wp[u]); e0.addScaledVector(ax, -e0.dot(ax)).normalize(); let an = Math.atan2(v7.crossVectors(E, e0).dot(ax), clamp(E.dot(e0), -1, 1)); if (M.a !== undefined && Math.abs(an - M.a) > Math.PI) an += an < M.a ? TAU : -TAU; M.a = an; E.applyAxisAngle(ax, an * (1 - w)); } else M.a = undefined; this.bend(u, f, h, T, null, 1, { dir: E }); this.hinge(sd, w); c.wq[h].copy(c.wq[f]).multiply(rel); this.setHand(sd, F, N, w, cu);
  }
  // A hand travels on a bow around the chest, not through it.
  bow(A, B, e, sd, out) {
    const c = this.c, C0 = v1.copy(c.wp[3]).lerp(c.wp[4], .3), a = v3.copy(A).sub(C0), b = v4.copy(B).sub(C0), ra = a.length(), rb = b.length(); a.divideScalar(ra || 1); b.divideScalar(rb || 1); const F = v5.set(0, 0, 1).applyQuaternion(c.wq[3]), zz = -a.dot(F) * b.dot(F), k0 = Math.max(0, .4 - a.dot(b)) * 1.2, k1 = zz > 0 ? Math.sqrt(zz) * 3 : 0, m = v2.set(sd * (k0 * .35 + k1), -k0 * .05, zz > 0 ? 0 : k0).applyQuaternion(c.wq[3]).add(a).add(b).normalize(); /* from the front to the back it goes round the side */ out.copy(a).multiplyScalar((1 - e) * (1 - e)).addScaledVector(m, 2 * e * (1 - e)).addScaledVector(b, e * e).normalize().multiplyScalar(lerp(ra, rb, e)).add(C0); const S0 = c.wp[sd > 0 ? 7 : 14], d = v3.copy(out).sub(S0).length(), k = .20 * this.s - d; { const h = v5.copy(out).sub(c.wp[5]).applyQuaternion(q3.copy(c.wq[5]).invert()).divideScalar(this.s), y = ss(-.16, -.05, h.y) * (1 - ss(.20, .30, h.y)), x = .17 - sd * h.x; if (h.z > 0 && x > 0 && y > 0) out.addScaledVector(v6.set(sd, 0, 0).applyQuaternion(c.wq[5]), x * y * Math.min(1, 5 * e * (1 - e)) * Math.min(1, h.z * 12) * this.s); } /* nor right across her face */ if (k > 0) out.addScaledVector(v2.set(sd * .4, 0, 1).applyQuaternion(c.wq[3]).normalize(), k * 1.6 * Math.min(1, 6 * e * (1 - e))); return out; // and not through her own shoulder
  }
  cardArms(S, dt) {
    const c = this.c, s = this.s, t = this.t, M = this.cm = this.cm || { 1: { q: null, w: 0 }, [-1]: { q: null, w: 0 } }; for (const sd of [1, -1]) {
      const K = M[sd], q = S.solo && !S.ik && !S.hold ? S.solo[sd] : null; if (q) { K.q = q; K.w = Math.min(1, K.w + dt * 4.2); } else K.w = Math.max(0, K.w - dt * 4.5); if (K.w < .01 || !K.q) continue; const g = K.q, o = this.armSpot(g.q0, sd); if (g.q1 !== g.q0 && g.e > .001) { const b = this.armSpot(g.q1, sd), e = clamp(g.e, 0, 1); this.bow(o.tg, b.tg, e, sd, o.tg);
        const fr = (F, N, q) => { const n = v3.copy(N).addScaledVector(F, -N.dot(F)).normalize(); return q.setFromRotationMatrix((this.m6 = this.m6 || new THREE.Matrix4()).makeBasis(v4.crossVectors(n, F), n, F)); };
        // In a solo gesture, lead with the arm, then turn the wrist and
        // finish the sign. The hand catches up just before the hold.
        // Keep paired contacts and all live ball targets on their clocks.
        const solo=this.p.act.k==='joy' && !this.card?.J?.paired && !this.card?.x;
        const turn=solo ? e-.56*e*(1-e) : e;
        fr(o.F, o.N, q1).slerp(fr(b.F, b.N, q2), turn); o.F.set(0, 0, 1).applyQuaternion(q1); o.N.set(0, 1, 0).applyQuaternion(q1); o.E.lerp(b.E, e).normalize(); o.cu = typeof o.cu === 'string' || typeof b.cu === 'string' ? turn < .35 ? o.cu : b.cu : lerp(o.cu, b.cu, e); }
      if (g.x || g.y || g.z) o.tg.add(v1.set(g.x * sd * (g.wag ? 1 : 1), g.y, g.z).multiplyScalar(s).applyQuaternion(c.wq[2])); if (g.wag) { q1.setFromAxisAngle(v1.set(0, 0, 1).applyQuaternion(c.wq[3]), -g.wag * D2R); o.F.applyQuaternion(q1); o.N.applyQuaternion(q1); } if (g.wp) { q1.setFromAxisAngle(v1.set(1, 0, 0).applyQuaternion(c.wq[3]), g.wp * D2R); o.F.applyQuaternion(q1); o.N.applyQuaternion(q1); }
      o.sign = typeof g.q0[13] === 'string' || typeof g.q1?.[13] === 'string' ? 2 : Array.isArray(g.q0) && Array.isArray(g.q1) ? 1 : 0; const w = K.w * K.w * (3 - 2 * K.w);
      // Hold on to this path during the gesture's short fade-out. Let
      // a subsequent ball or partner interaction take over immediately.
      if(q) K.draw=this.card?.J?.sign && g.phase!=null;
      const tween=K.draw && this.p.act.k==='joy' && !this.card?.J?.paired &&
        !this.card?.x && !S.ik && !S.hold && !this.hemReach;
      const from=tween && signFor(g.q0[13]), to=tween && signFor(g.q1[13]);
      if(from && to) o.cu=0;
      this.putArm(sd, o, w);
      if(from && to) (this.fgt??={})[sd]=[to,w,from,g.phase];
    }
  }
  // An arm has weight. Whatever the reckoning decides from one picture to the next, hand and elbow follow it like something that hangs on a muscle: no zigzag on the way, no trembling at the end of it.
  heavy(dt) {
    const c = this.c, p = this.p, m = this.m, calm = (m && m.state === 'point' || p.act.k === 'joy' || p.act.k === 'sad' || p.act.k === 'talk' || p.act.k === 'pose') && p.act.k !== 'five' && !p.air; this.hvw = clamp((this.hvw || 0) + (calm ? dt * 9 : -dt * 5), 0, 1); if (this.hvw < .01) { this.hv = null; return; }
    const M = this.hv = this.hv || {}, O = c.wp[3], R = c.wq[3], qi = Q().copy(R).invert(), t = this.t, k = this.hvw, W = 46, e = Math.exp(-W * dt), go = (x, v, to) => { const d = V().copy(x).sub(to), j = V().copy(v).addScaledVector(d, W); x.copy(to).addScaledVector(d, e).addScaledVector(j, dt * e); v.addScaledVector(j, -W * dt).multiplyScalar(e); };
    for (const sd of [1, -1]) {
      const u = sd > 0 ? 7 : 14, f = u + 1, h = u + 2, H = V().copy(c.wp[h]).sub(O).applyQuaternion(qi), E = V().copy(c.wp[f]).sub(O).applyQuaternion(qi), q = Q().copy(qi).multiply(c.wq[h]), F = M[sd]; if (!F || t - F.t > .12 || t < F.t) { M[sd] = { H, E, q, a: V(), b: V(), t }; continue; } F.t = t; if (dt > 0) { go(F.H, F.a, H); go(F.E, F.b, E); F.q.slerp(q, 1 - Math.exp(-dt * 36)); }
      const T = V().copy(H).lerp(F.H, k).applyQuaternion(R).add(O), P = V().copy(E).lerp(F.E, k).applyQuaternion(R).add(O).sub(c.wp[u]); this.bend(u, f, h, T, null, 1, { dir: P }); c.wq[h].copy(R).multiply(q.slerp(F.q, k)); { const fd = v1.copy(c.wp[h]).sub(c.wp[f]).normalize(), hd = v2.set(sd, 0, 0).applyQuaternion(c.wq[h]), an = Math.acos(clamp(fd.dot(hd), -1, 1)), over = an - 66 * D2R; if (over > 0 && an < 3.1) c.wq[h].premultiply(q1.setFromAxisAngle(v3.crossVectors(hd, fd).normalize(), over)); } /* a wrist is never bent like a hook */ for (const b of [h + 1, h + 2, h + 3]) this.one(b);
    }
  }
  // joy lasts as long as the camera stays: one gesture flows into the next, each from the player's own favourites
  cheer(act, t, a) {
    const v = a.v, S = this.S, W = { joy: [.32, 1.12, 3.1, 1], excited: [.15, 1.12, 8.8, 2], muscle: [.05, 1.0, 1.02, 2], heart: [.15, 1.35, 3.7, 2], wag: [.12, 1.1, 2.5, 2], thumb: [.15, 1.1, 2.0, 2], hop: [.12, 1.15, 1.85, 8, 1.62], rally: [2.9, 1.0, 4.9, 1], cheer1: [.25, 1.1, 6.1, 1], cheer2: [.05, 1.05, 99, 2], cheer3: [1.6, 1.05, 9, 8], cheer4: [.05, 1.1, 99, 2] };
    if (!a.seq) { const own = CHEER[this.p.key] || ['joy', 'cheer1'], all = ['cheer2', 'hop', 'cheer4', 'cheer3', 'excited', 'joy', 'hop', 'rally', 'heart'], first = a.star ? (a.why === 'stuff' && v < .5 ? (v < .25 ? 'wag' : 'muscle') : own[Math.floor(v * own.length) % own.length]) : all[Math.floor(v * 9) % 9]; a.seq = [first, ...(a.star ? [...own, 'joy', 'cheer4'] : [0, 1, 2].map(i => all[(Math.floor(v * 9) + 2 + i * 2) % 9])).filter(g => g !== first)]; a.gi = 0; a.c0 = t; }
    const len = g => g === 'muscle' ? 1.9 : W[g][4] || W[g][2] > 50 ? 2.5 : Math.min(3.1, (W[g][2] - W[g][0]) / W[g][1]); let u = t - a.c0, g = a.seq[a.gi % a.seq.length]; if (u > len(g)) { a.gi++; a.c0 = t; u = 0; g = a.seq[a.gi % a.seq.length]; } const q = W[g];
    let ct = q[0] + u * q[1]; if (q[4]) ct = q[0] + (u * q[1]) % q[4]; ct = Math.min(ct, q[2]); if (g === 'muscle' && u > .9) ct = q[2] + .05 * Math.sin(u * 9); const u0 = t - a.t0;
    act(g, ct, { half: a.gi ? .15 : .11, look: a.star ? (this.camP ? .5 : 0) : .25 }); S.u.m = S.l.m = (this.seed > .5) !== (a.gi % 2 === 1); S.stand = g === 'cheer2' || g === 'cheer4' || g === 'muscle' && u > .9; S.re = true; this.exM = a.star && u0 < .9 ? 1 : a.gi % 2 ? 8 : q[3]; this.exE = !a.star && v > .3 || a.star && u0 % 3.4 > 1.2 && u0 % 3.4 < 2.6 && v > .35 ? 2 : 0;
  }
  // a team-mate comes over and pats the unlucky one on the shoulder
  comfort(act, t, a) {
    const S = this.S, q = a.q, u = t - (a.c0 ??= t), dx = q.x - this.p.x, dz = q.z - this.p.z; act('idle2', this.t + this.seed * 9, { half: .14, look: .7, stand: true }); S.re = true; S.look = .7; const left = a.hd ??= this.side(q) + .12 > 0 ? 'L' : 'R', pat = Math.abs(Math.sin(u * 5.2)) * (u < 2.0 ? 1 : 0); S.ik = { h: left, w: ss(.05, .45, u) * (1 - ss(2.6, 3.1, u)), k: 'pat', p: { x: q.x - dx * .16, y: q.d.h * .835 + .05 * pat, z: q.z - dz * .16 } }; this.exM = u % 2.2 < 1.1 ? 1 : 7; this.exE = u > 1.6 && u < 2.8 ? 2 : 0;
  }
  posing(act,t,a) {
    const p=this.p, S=this.S, u=t-(a.t0??0);
    if(a.still){
      // No portrait or victory gesture is queued in the opening panels.
      act('idle2',this.t+this.seed*9,{half:.16,stand:true,yaw:p.yaw,look:0});
      S.entry=faceOff(p,u,this.left,S);
      return;
    }
    // Keep the player's existing preparation running on the same clock.
    // On hearing her name she looks up, acknowledges it and carries on.
    this.arrive(act,S);
    if(!a.on || u<0 || u>=.87)return;
    const nature=NATURE[p.key], lively=nature==='sunny'||nature==='prank';
    const nod=nature==='shy'||nature==='gentle'?7:lively?5:3;
    const accent=ss(.04,.29,u)*(1-ss(.29,.63,u));
    const glance=ss(0,.19,u)*(1-ss(.47,.87,u));
    S.look=.48*glance;
    S.cp.turn*=1-.88*glance;
    S.cp.nod=S.cp.nod*(1-glance)+nod*accent-1.5*glance;
    S.cp.pitch=1.75*accent;
    S.cp.roll*=1-.47*glance;
    S.entry=glance>.36 ? (lively?'easy':'calm') : this.cardE[1];
  }

  // ---------- where the clip would meet the ball, in the player's own frame ----------
  meet(name, time, mir, kind) {
    const key = name + (mir ? '-' : '+'); if (this.E[key]) return this.E[key]; const c = this.c, P = sample(CLIP[name], time, this.N, mir); this.pose(P, 0, 0, 0, 0, 0); c.fk(); const L = c.wp, k = kind || name; let o;
    if (k === 'hit') { const h = this.left ? 10 : 17, w = this.left ? 9 : 16; o = V().lerpVectors(L[w], L[h], .72); o.z += .085 * this.s; o.y += .03; } else if (k === 'set') { o = V().addVectors(L[10], L[17]).multiplyScalar(.5); o.y += .06; o.z += .01; } else if (k === 'dive') { o = V().addVectors(L[9], L[16]).multiplyScalar(.5); o.y += .12; o.z += .06; } else if (k === 'slide') { o = V().lerpVectors(L[mir ? 16 : 9], L[mir ? 17 : 10], .5); o.y += .11; } else { o = V().add(L[8]).add(L[15]).multiplyScalar(.14).add(v1.copy(L[9]).add(L[16]).multiplyScalar(.36)); o.y += .115; o.z += .03; }
    if (k === 'dive' || k === 'slide') { const far = Math.max(L[5].z + .21 * this.s, L[3].z + .36 * this.s) - o.z; o.far = clamp(far, 0, .30); o.z += o.far; } // she reaches out in front of her: the ball is never under her chin
    return this.E[key] = o;
  }
  meetOn(name, time, mir, legs, lt, lm, kind) {
    const key = name + (mir ? '-' : '+') + legs + (lm ? '-' : '+'); if (this.E[key]) return this.E[key]; const c = this.c, P = sample(CLIP[legs], lt, this.N, lm); sample(CLIP[name], time, this.U, mir); mix(P, P, this.U, 1, 1); this.pose(P, 0, 0, 0, 0, 0); c.fk(); const L = c.wp, o = V().add(L[8]).add(L[15]).multiplyScalar(.14).add(v1.copy(L[9]).add(L[16]).multiplyScalar(.36)); o.y += .115; o.z += .03; return this.E[key] = o;
  }
  // The clip says where the arms should be; what she really does is a little different every time. What is still missing between her arms and the ball she makes up with her whole body.
  close(W, K) {
    const c = this.c, L = c.wp, p = this.p, m = v1, fz = v2.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    // When a set drifts, carry the jump toward the contact point. A sliding
    // save can cover the remaining distance on the floor, without lifting it.
    const spike = K.k === 'hit', slide = K.k === 'slide', dive = K.k === 'dive';
    if (spike) m.copy(W.p);
    else if (K.k === 'plat') m.copy(L[8]).add(L[15]).multiplyScalar(.14).addScaledVector(L[9], .36).addScaledVector(L[16], .36).addScaledVector(fz, .03); else if (K.k === 'set') { if (K.h === 'LR') m.addVectors(L[10], L[17]).multiplyScalar(.5); else m.copy(L[K.h === 'L' ? 10 : 17]); m.addScaledVector(fz, .02); } else if (K.k === 'dive') m.addVectors(L[9], L[16]).multiplyScalar(.5).addScaledVector(fz, .05 + (W.e.far || 0)); else if (K.k === 'slide') m.copy(L[K.h === 'R' ? 17 : 10]).lerp(L[K.h === 'R' ? 14 : 7], .34).addScaledVector(fz, W.e.far || 0); else return null; // the flat hand on the floor needs an arm that is not at its end
    const lead = spike ? 0 : Math.max(0, -W.d), g = K.k === 'plat' ? this.dg : NO_, gk = Math.min(1, .22 / (Math.hypot(g.x, g.z) || 1)); /* where she has swayed out of the way of the ball she stays: from there the arms do the rest, as far as they reach */ let x = W.p.x - (m.x - g.x * gk + p.vx * lead), z = W.p.z - (m.z - g.z * gk + p.vz * lead); const l = Math.hypot(x, z), k = W.w * Math.min(1, .42 / (l || 1)); x *= k; z *= k; // Lower the shoulders on a short pass instead of stretching the wrists through the ball.
    let y = 0;
    if (slide || dive || spike) {
      const shoulder = dive ? v4.addVectors(L[7], L[14]).multiplyScalar(.5) : L[K.h === 'L' ? 7 : 14];
      const reach = v3.subVectors(W.p, shoulder);
      reach.x -= x + p.vx * lead;
      reach.z -= z + p.vz * lead;
      if (spike) reach.addScaledVector(fz,-.113);
      reach.y -= spike ? .112 * this.s : .14;
      const arm = (this.Lua + this.Lfa) * (dive ? .964 + .031 * this.chaseReach : .975 + .021 * this.power);
      const extra = clamp(reach.length() - arm, 0, spike ? .28 : .52);
      reach.setLength(extra * W.w);
      x += reach.x; z += reach.z;
      if (spike) y = reach.y;
      if (this.court && dive) {
        // Keep a two-arm dive behind the ball through the first frame
        // after contact. If the shoulders overrun the wrists, the elbows
        // fold into the shirt and the wrist brakes split the platform.
        // A waist-high deflection belongs on a sloping platform. Lower
        // the centre before reaching, so a tall player never has to
        // fold both wrists under the ball to send it back to the net.
        const load=ss(.25,.38,W.p.y)*ss(-.25,-.06,W.d)*(1-ss(.06,.18,W.d));
        y-=.45*load*clamp(shoulder.y-W.p.y-.10,0,Math.max(0,L[0].y-.153*this.s));
        const height = shoulder.y + y - Math.max(.060, W.p.y - .146);
        const ahead = Math.sqrt(Math.max(0, arm * arm * .87 - height * height)) + .03;
        const blend = ss(-.25, -.055, W.d) * (1 - ss(.04, .19, W.d));
        x += blend * clamp(W.p.x - shoulder.x - p.vx * lead - ahead * fz.x - x, -.28, .28);
        z += blend * clamp(W.p.z - shoulder.z - p.vz * lead - ahead * fz.z - z, -.28, .28);
      }
      if (slide) {
        // Arrive behind the ball with room for the arm to unfold. Keep
        // the hip off the floor and let the other arm brake the slide.
        const sink = Math.max(0, L[0].y - (this.court?.151:.19)*this.s);
        y = -clamp(shoulder.y - W.p.y + .012 * this.s, 0, sink) * W.w;
        const height = shoulder.y + y - Math.max(.045, W.p.y - .117);
        const ahead = Math.sqrt(Math.max(0, arm*arm - height*height)) + .092 * this.s;
        x = (W.p.x - shoulder.x - p.vx * lead - ahead * fz.x) * W.w;
        z = (W.p.z - shoulder.z - p.vz * lead - ahead * fz.z) * W.w;
      }
    } else if (K.k === 'plat') {
      const reach = v3.addVectors(L[7], L[14]).multiplyScalar(-.5).add(W.p).addScaledVector(fz, this.court?.044:-.025);
      reach.x -= x + p.vx * lead;
      reach.z -= z + p.vz * lead;
      reach.y -= .149 + (K.sink || 0);
      const extra = clamp(reach.length() - .93 * (this.Lua + this.Lfa), 0, .25);
      reach.setLength(extra * W.w);
      x += reach.x; y = reach.y; z += reach.z;
    }
    if(this.court && (spike || K.k==='plat'||K.k==='set')){
      // Place the centre of mass behind the contact before planting the
      // feet. A short pass does not require folding the elbows into the ribs.
      const pass=K.k==='plat', set=K.k==='set'
      const alpha=ss(spike?-.14:-.29,-.025,W.d)*(1-ss(.04,spike?.17:.24,W.d))
      const jumpServe=spike && this.airA?.k==='serve' && this.airA.style==='jump';
      if(alpha || W.carry || jumpServe){
        const anchor=spike?L[K.h==='L'?7:14]:v4.addVectors(L[7],L[14]).multiplyScalar(.5)
        const reach=this.Lua+this.Lfa
        if(pass){
          const across=v5.subVectors(L[7],L[14])
          fz.set(-across.z,0,across.x).normalize()
        }
        const ahead=pass?reach*.77:set?.145:.122+reach*.27
        const below=pass?.075:set?.103+reach*.83:.097+reach*.957
        const dx=W.p.x-anchor.x-fz.x*ahead-p.vx*lead
        const dz=W.p.z-anchor.z-fz.z*ahead-p.vz*lead
        const dy=clamp(W.p.y-anchor.y-below-y,Math.max(-.34,.43-L[0].y-y),spike?.25:.09)
        // A server is already airborne when her hitting shoulder
        // swings through. Keep the waist travelling forward instead of
        // dragging it back half a metre with the rotating shoulder.
        if(jumpServe){
          const d=clamp(W.d,-.30,.24);
          const w=ss(-.29,-.068,d)*(1-ss(.052,.235,d));
          const along=W.p.z+p.s*(.346*this.s-1.18*d);
          const side=W.p.x-p.s*(this.left?-1:1)*.118*this.s;
          const height=W.p.y-1.104*this.s;
          return m.set((side-L[0].x)*w,clamp(height-L[0].y,-.16,.18)*w,
            clamp(along-L[0].z,-.42,.42)*w);
        }
        const carry=W.carry || 0;
        if(carry){
          // On a long crossing jump, the shoulder rotates around the
          // trunk. Let the hips follow one arc as the arm winds back.
          const side=(this.left?1:-1)*this.s*.19, until=Math.max(0,-W.d);
          const cx=W.p.x-L[0].x-p.vx*until-fz.x*ahead-fz.z*side;
          const cz=W.p.z-L[0].z-p.vz*until-fz.z*ahead+fz.x*side;
          const mix=.19*alpha;
          x+=carry*W.w*clamp(lerp(cx,dx,mix)-x,-.50,.50);
          z+=carry*W.w*clamp(lerp(cz,dz,mix)-z,-.50,.50);
        }
        x+=(1-carry)*alpha*clamp(dx-x,-.40,.40)
        z+=(1-carry)*alpha*clamp(dz-z,-.40,.40)
        y=(y+alpha*dy)*(1-.45*carry)
      }
    }
    return m.set(x, y, z);
  }
  // Those last centimetres are given back slowly: a heavy ball that knocks her over in the very moment of the touch must not make her jump to somewhere else.
  settle(m, dt) {
    const R = this.rest_ = this.rest_ || { x: 0, y: 0, z: 0, cx: 0, cy: 0, cz: 0, on: false }, e = Math.exp(-7 * dt); R.x *= e; R.y *= e; R.z *= e; if (this.fresh) R.x = R.y = R.z = R.cx = R.cy = R.cz = 0; if (!m) { if (R.on) { R.x += R.cx; R.y += R.cy; R.z += R.cz; R.cx = R.cy = R.cz = 0; } R.on = false; } else { R.cx = m.x; R.cy = m.y; R.cz = m.z; R.on = true; }
    const x = R.cx + R.x, y = R.cy + R.y, z = R.cz + R.z; if (Math.abs(x) + Math.abs(y) + Math.abs(z) < .002) return; for (const q of this.c.wp) { q.x += x; q.y += y; q.z += z; } this.c.hip.x += x; this.c.hip.y += y; this.c.hip.z += z;
  }
  warpTo(name, time, mir, a, d, lim, kind) { if (!a.p || d > .6) return null; const w = d < 0 ? ss(-.34, -.02, d) : 1 - ss(.05, .5, d); if (w <= 0) return null; return { e: this.meet(name, time, mir, kind), p: a.p, w, lim, d, y: name === 'dive' || name === 'roll' || name === 'slide' ? 0 : name === 'pass' || name === 'stepin' ? 1 : name === 'setlow' ? .9 : .6 }; }
  readSet(a) {
    const m = this.m, path = m?.ball?.path;
    let r = this.setRead;
    if (!a.done && m?.state === 'set' && m.hit?.p === this.p && path &&
        (r?.act !== a || r.tc !== a.tc || r.path !== path)) {
      const point = path.at(a.tc);
      const drift = v1.subVectors(point, a.p).length();
      r = this.setRead = { act: a, tc: a.tc, path, point, carry: ss(.10,.42,drift) };
    }
    if (r?.act === a && r.tc === a.tc) return r;
  }
  hitWarp(name, t, a, carry) { const tc = a.tc ?? 1e9, d = t - tc; if ((!carry && d < -.35) || d > .5 || !a.p) return null; const e = this.meet(name, CLIP[name].m.hit, this.left, 'hit'); return { e, p: a.p, w: d < 0 ? ss(-.30, -.01, d) : 1 - ss(.02, .35, d), lim: .32, d, y: 1 }; }
  planSave(a,d) {
    const p=this.p, target=a.p || p;
    const x=target.x-p.x, z=target.z-p.z;
    const dx=target.x-(a.gx??p.x), dz=target.z-(a.gz??p.z);
    const cy=Math.cos(p.yaw), sy=Math.sin(p.yaw);
    const side=dx*cy-dz*sy, forward=dx*sy+dz*cy;
    const near=Math.hypot(dx,dz), reach=Math.hypot(x,z);
    const low=this.court && target.y>=.27 && target.y<.60;
    // A shoe can play a low ball just in front of that hip. Never lift
    // the wrong foot across a planted leg, chase behind or kick on a miss.
    const foot=low && a.how==='roll' && this.missedDig!==a && !a.whiff && a.none==null &&
      near>.21 && near<.71 && forward>.09 && Math.abs(side)<.55 &&
      x*sy+z*cy>0 && reach<.72-d*p.spd*1.30;
    const sl=a.how==='slide' || this.court && target.y<.32;
    const roll=!sl && a.how==='roll';
    const lateral=x*cy-z*sy;
    const md=(Math.abs(lateral)>.075 ? lateral : a.sd ?? side)<0;
    const bias=(roll?.62:sl?.18:0)*(md?-1:1);
    const aim=(reach>.12 ? Math.atan2(x,z) : p.yaw)-bias;
    const yaw=this.yaw+clamp(wrap(aim+this.aside(a,aim)-this.yaw),-1.44,1.44);
    return {a,sl,roll,md,bias,yaw,time:this.m?.t??a.tc+d,
      j:foot ? ((Math.abs(side)>.055?side:lateral)>0?22:26) : 0,
      fist:low && a.how==='slide'};
  }
  // who throws herself after a ball that comes from behind her would have it fly through her back: she lies down across its line instead (radians to turn)
  aside(a,yaw) { const P = this.m?.ball?.path; if (!P || !a.p) return 0; const v = P.vel(a.tc, this.av_ = this.av_ || {}); if (Math.hypot(v.x, v.z) < 4) return 0; const q = wrap(yaw - Math.atan2(v.x, v.z)), need = 1.20 - Math.abs(q); return need > 0 ? (q < 0 ? -1 : 1) * Math.min(need, a.how === 'roll' ? .5 : .75) : 0; }
  side(q) { const p = this.p, c = Math.cos(p.yaw), s = Math.sin(p.yaw); return (q.x - p.x) * c - (q.z - p.z) * s; }

  // ---------- pose -> skeleton ----------
  pose(P, x, y, z, yaw, drop) {
    const c = this.c, q = P.q, s = this.s; for (let b = 0; b < 28; b++) { const o = c.q[b].set(q[b * 4], q[b * 4 + 1], q[b * 4 + 2], q[b * 4 + 3]); const i = this.Ci[b], r = this.C[b]; if (i) o.premultiply(i); if (r) o.multiply(r); }
    for (const [k, f1, f2, th, sd] of [[0, 10, 11, 12, 1], [2, 17, 18, 19, -1]]) { const a = P.c[k], b = P.c[k + 1]; c.q[f1].setFromAxisAngle(Z, -sd * a); c.q[f2].setFromAxisAngle(Z, -sd * Math.min(1.5, b * 1.1 + a * .15)); const g = clamp(a, 0, 1.3); c.q[th].setFromEuler(e1.set(0, sd * g * .14, -sd * g * .36)); }
    c.root.set(x, y, z); c.rootQ.setFromAxisAngle(Y, yaw); c.hip.set(P.p[0] * this.leg, this.ank + (P.p[1] - drop) * this.leg, P.p[2] * this.leg).sub(v1.copy(this.mid).applyQuaternion(c.q[0]));
  }

  absorb(e, t, strike, m) {
    this.impact=null;
    const hard=ss(13,25,e.speed);
    if(!hard) return;
    const miss=e.type==='shank';
    const strength=(.35+.65*hard)*(1-.32*(e.brace||0))*(miss?1:.98-.18*e.q);
    this.impact={t,strength,side:this.side(e.pos),low:(e.style ?? this.p.act.style)!=='plat'};
    const load=strike && driveLoad(e,strike);
    if(!load || !this.court || !m || m.opt?.drill || m.fast || m.hasty ||
       m.beat?.T1!=null || this.rescue?.a===this.p.fell && this.rescue?.j)return;
    Object.assign(this.impact,{load,rt:m.rt,hold:.126+.096*load,brace:e.brace||0,
      pos:e.pos,style:e.style});
  }

  // Read the physical step during preparation. Leave the planted feet,
  // intended target and contact solves alone.
  readPlay(t,S,m) {
    const p=this.p, a=p.act;
    if(!m || m.hold || m.state==='point' || a.none || a.done || S.hold || S.solo || S.ik?.w>0) return;
    const sd=this.left ? 1 : -1, shoulder=this.left ? 6 : 13;
    if(a.k==='serve') {
      // Once the ball leaves the hand the jump server reaches back
      // through the last stride. Float servers keep a high, square elbow.
      const jump=a.style==='jump', d=t-a.rel;
      const load=ss(.035,.27,d)*(1-ss(-.32,-.11,t-(jump?a.tj:a.tc)));
      if(!load || p.air) return;
      if(jump) (S.add??=[]).push([2,6*load,0,sd*9*load],[shoulder,0,-sd*6*load]);
      else (S.add??=[]).push([3,-3*load,0,-sd*3*load],[shoulder,0,sd*9*load]);
    } else if(a.k==='hit' && a.run && !p.air) {
      // Real and decoy approaches show the same penultimate step.
      // Brake across the run before extending through the plant.
      const pace=Math.hypot(p.vx,p.vz);
      const gather=ss(0,.10,t-a.start)*ss(-.42,-.22,t-a.tj)*(1-ss(-.20,-.035,t-a.tj));
      if(!gather) return;
      const across=clamp(-p.s*p.vx/4,-1,1)*gather;
      const load=(.38+.62*ss(.4,4.5,pace))*gather;
      (S.add??=[]).push([2,8*load,-5*across,sd*6*load],[shoulder,0,-sd*6*load]);
    } else if(a.k==='blk') {
      // A chaser leads with one shoulder. When a partner comes alongside,
      // square both shoulders and lift together. Only measure where the
      // other blocker physically is, never her assigned lane or jump time.
      if(this.wallStep?.action!==a) this.wallStep={action:a,t:a.t0,chase:0,lift:0};
      const step=this.wallStep;
      const ease=1-Math.exp(-24*Math.max(0,t-step.t));
      step.t=t;
      const up=p.air ? 1-ss(0,.095,t-p.air.t0) : a.tj<t ? 0 : 1;
      if(!up || a.wait) return;
      const weight=1-ss(.9,1.75,Math.abs(p.z));
      let seal=0;
      for(const b of m.players) {
        if(b===p || b.team!==p.team || !b.on || b.act.k!=='blk' || b.act.wait) continue;
        const gap=Math.hypot(b.x-p.x,b.z-p.z);
        seal=Math.max(seal,(1-ss(.84,1.50,gap))*(1-ss(.12,.38,b.y)));
      }
      step.chase=lerp(step.chase,clamp(-p.s*p.vx/4,-1,1)*(1-seal)*weight,ease);
      step.lift=lerp(step.lift,seal*weight,ease);
      const chase=step.chase*up, lift=step.lift*up;
      if(lift || chase) (S.add??=[]).push([2,3*lift,-6*chase,6*chase],
        [6,0,9*lift+6*Math.max(0,chase)],[13,0,-9*lift+6*Math.min(0,chase)]);
    }
  }

  exertion(t,S,m) {
    readDig(this,t,S,m,SIGNATURE[this.p.key]);
    if(m.beat?.bracing && m.beat.who===this.p && this.p.act.style==='plat') {
      // Gather behind the platform, blend out before forearm contact.
      const set=m.beat.bracing*(1-ss(-.16,-.052,t-this.p.act.tc));
      S.pitch+=6*set;
      S.nod=(S.nod || 0)-4*set;
      (S.add??=[]).push([6,0,5*set],[13,0,-5*set]);
    }
    // A held approach sinks into the last two steps, even when the
    // jumping clip has not begun yet. Return to the take-off height on time.
    const h=m.hit;
    if(h?.p===this.p && h.gather && !this.p.air && !h.tip && !h.jumped){
      const dt=t-(h.tj ?? this.p.act.tj);
      if(Number.isFinite(dt)){
        const load=h.gather*ss(-.43,-.18,dt)*(1-ss(-.138,-.012,dt));
        // The base clip has already consumed S.drop. Move the rig
        // before foot IK, keeping both planted shoes on the floor.
        this.c.hip.y-=.088*load;
        this.c.hip.z-=.034*load;
        S.pitch+=21*load;
        (S.add??=[]).push([4,-8*load],[5,-5*load]);
        (S.add??=[]).push([2,0,0,(this.left?1:-1)*11*load]);
      }
    }
    if(!this.sw || this.sw.tip) return;
    // Read the same gauge during the wind-up and the committed value
    // afterwards. driveSwing applies it once the final pose is known.
    this.sw.charge=m.hit?.p===this.p ? m.beat?.load || m.hit.charge || 0 : this.p.act.charge || 0;
  }

  update(t, dt, rdt, m, ball) {
    if(this.abilities!==this.p.d)this.readAbility(this.p.d);
    // The simulation can re-render a hit-stop with the same timestamp.
    // Hold the fitted contact through repeated renders, including an
    // off-ball hitter still coming down. A new action, state transition,
    // live serve or incoming impact can still replace that drawing.
    if(this.court && !dt && this.poseTime===t && !this.fresh && m && !m.hold &&
       this.poseAct===this.p.act && this.poseState===m.state &&
       (m.state==='set'||m.state==='pass'||m.state==='toss') &&
       !this.S.hold && !this.impact?.load &&
       (this.S.ik || /^(ready|idle|blkReady|hit|recv|blk|set)$/.test(this.p.act.k)))return;
    this.poseTime=t;
    this.poseAct=this.p.act;
    this.poseState=m?.state;
    this.c.cushion=null;
    this.c.passCentre=this.c.slideCentre=null;
    this.restoreReach();
    if(this.fresh || dt>.23) {
      this.readLine=this.platformRead=this.bankHistory=null;
      this.hemHand=null;
      this.releaseBank=false;
      this.floorArms=null;
    }
    this.pull = this.seam = 0;
    const c = this.c, p = this.p, s = this.s; this.t += dt; this.dt_ = dt; this.m = m; this.choose(t, dt); const S = this.S, T = this.T, U = S.u, L = S.l, same = U === L || (U.c === L.c && U.m === L.m && Math.abs(U.t - L.t) < 1e-4);
    // target pose, and restart the blending spring when a different movement begins
    sample(L.c, L.t, T, L.m); if (!same) { sample(U.c, U.t, this.U, U.m); mix(T, T, this.U, 1, 1); } S.con = T.con;
    if(S.pavement)this.cityGait.sampleUpper(T);
    if(S.brace)this.cushionStep(S,T);
    // A miss may still play out the fall. It must never acquire a
    // contact target, including a stale p.fell after the next assignment.
    if(S.missedDig)S.ik=S.warp=S.kick=null;
    if(this.court) {
      const action=this.airA && p.air ? this.airA : p.act;
      const load=m?.hit?.p===p ? Math.max(m.hit.gather||0,m.beat?.load||0,m.hit.charge||0)
        : m?.server===p ? m.beat?.load||0 : 0;
      if(this.fresh || dt>.23){
        c.twl=c.twistHistory=c.endPose=null;
        c.arcWeight=undefined;
      }
      const impact=this.impact;
      const brace=impact?.load && t>=impact.t ? impact.load*(1-ss(.09,.34,t-impact.t)) : 0;
      actionArc(c,t,action,this.sw,S.ik,p.air,load,brace,dt);
    }
    this.contactPose(S, U, L);
    const card=this.card;
    if(this.court && m?.state==='point' && S.cp && !S.ik && !S.hold &&
       !card?.J?.paired && (card?.nm?.includes('~') || card?.nm?.startsWith('sad'))) {
      const e=exchangeAt(m,p,t);
      if(e) this.exchange(S,e);
    }
    if (this.court && m && !m.hold) {
      offBall(this,S,dt);
      if (S.offBall && !S.guard) {
        // Keep the shuffle cadence. Link the arms to the same transfer
        // used for the planted foot and running stride in legs().
        const mode=S.offBall.close?'block':'pass';
        S.guard={mode,form:READY[mode],row:0,shift:0,read:0,push:0,load:1,
          bias:0,settle:0,wide:false,call:0,split:0,follow:0,arm:S.offBall.side,moving:true};
      }
      if (!S.offBall) this.offBall(S,dt);
      this.supportReaction(S);
    }
    if(S.exchange?.kind==='ready' && S.guard) this.exchange(S,S.exchange);
    const kL = L.c.name + (L.m ? '-' : ''), kU = U.c.name + (U.m ? '-' : ''), jump = (cur, last, cl) => { if (cl.loop) return false; const d = cur - last; return d < -.05 || d > dt * 3 + .09; }, nL = kL !== this.kL || jump(L.t, this.tL, L.c), nU = kU !== this.kU || jump(U.t, this.tU, U.c);
    if (this.snap) { this.In.start(T, T, .1, 0, true); this.snap = false; } else if ((nL || nU) && dt > 0) { const e = Math.min(dt, .02), N = this.NV; sample(L.c, L.t - e, N, L.m); if (!same) { sample(U.c, U.t - e, this.U, U.m); mix(N, N, this.U, 1, 1); } if(S.pavement)this.cityGait.sampleUpper(N,e); if(S.brace)this.cushionStep(S,N); const h = this.In; if (nL && nU) h.start(T, N, S.half); else h.start(T, N, S.half, nU ? 1 : 2); }
    this.kL = kL; this.kU = kU; this.tL = L.t; this.tU = U.t; this.In.apply(T, dt); this.In.shown(T, dt);
    // which way the body points; hips may run one way while the chest keeps watching the ball
    const yw = S.yaw ?? p.yaw, hy = S.hy || 0; if (S.spin !== undefined) this.yaw = wrap((this.yaw0 ??= this.yaw) + S.spin); else { this.yaw0 = undefined; this.yaw += clamp(wrap(yw - this.yaw) * (1 - Math.exp(-S.yr * dt)), -10 * dt, 10 * dt); this.yaw = wrap(this.yaw); } const tw = S.spin !== undefined ? 0 : clamp(wrap(p.yaw - this.yaw), -1.25, 1.25) * S.tw; this.tw += (tw - this.tw) * (1 - Math.exp(-14 * dt));
    // The captured receiving stance is already low. Personal timing,
    // split steps and tracking still change the line of action, but
    // share the remaining compression instead of stacking three squats.
    const reading=this.court && !S.ik && !S.warp && !S.nofoot &&
      p.act.k==='ready' && (L.c===CLIP.ready || U.c===CLIP.ready);
    if(reading && S.drop>0) {
      const room=clamp(T.p[1]-(p.role==='L'?.585:.62),.036,.142);
      S.drop=room*Math.tanh(S.drop/room);
    }
    const up_ = p.y > .012 || !!p.air || hy > .012; this.drop += ((up_ ? 0 : S.drop) - this.drop) * (1 - Math.exp(-(up_ ? 16 : S.drr || 9) * dt)); // a crouch opens up through the take-off
    // knees and back take up the landing: deeper after a big jump
    let sink = 0;
    if (up_) {
      this.land = null;
      const attack = this.airA?.k === 'hit' ? this.airA : p.act;
      if (this.court && p.air && attack.k === 'hit' && !attack.decoy && !attack.whiff && !attack.none)
        this.attackPeak = Math.max(this.attackPeak || 0, p.y);
      this.aloft = p.act.k === 'hit' ? .20 + (p.act.fl || 0) * .12 :
        p.act.k === 'serve' ? .20 : p.act.k === 'blk' ? .13 : hy > 0 ? .11 : .05;
    } else if (this.aloft) {
      const swing=this.airA?.k==='hit' && !this.sw?.skipInk ? this.sw : null;
      this.land = { u: 0, a: this.aloft, peak: this.attackPeak, swing };
      this.aloft = this.attackPeak = 0;
    }
    if (this.land) {
      const G = this.land, u = G.u += dt;
      const room = Math.max(0, T.p[1] - this.drop - .44);
      if (G.peak > .12) {
        // The knees accept the impact first. The ribs finish folding a
        // beat later, then straighten as the player steps back into play.
        const depth = Math.min(room, .118 + .104 * Math.min(1, G.peak));
        sink = depth * ss(0, .123, u) * (1 - ss(.158, .418, u));
        S.pitch += depth * 94 * ss(.026, .163, u) * (1 - ss(.18, .56, u));
      } else {
        sink = Math.min(room, G.a * ss(0, .09, u) * (1 - ss(.15, .56, u)));
        S.pitch += sink * 85;
      }
      if (u > .58 || p.down > t) this.land = null;
    }
    this.dodge(t, dt, m); // nobody lets the ball fly through her
    // The pose is still gathering; predict travel over the true time
    // remaining. The visual delay must never count as extra approach speed.
    if (S.missedDig || p.act.whiff) S.warp = S.ik = S.kick = null;
    if(S.gather && S.warp && S.ik?.k!=='hit')S.warp.d+=S.gather;
    // slide the body so the clip's meeting point lands on the real ball
    const W = S.warp; if (W) { const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), e = W.e; const lead = Math.max(0, -W.d), px = p.x + p.vx * lead, pz = p.z + p.vz * lead; let wx = W.p.x - (px + e.x * cy + e.z * sy), wz = W.p.z - (pz - e.x * sy + e.z * cy); const l = Math.hypot(wx, wz); if (W.d <= 0 || !this.wl) { if (l > W.lim) { wx *= W.lim / l; wz *= W.lim / l; } this.wl = { x: wx, z: wz, y: clamp((W.p.y - (p.y + (this.airA ? p.heightAt?.(t + lead) - p.y || 0 : 0) + e.y)) * W.y, -.24, W.up || .10) }; } this.warp.set(this.wl.x * W.w, this.wl.y * W.w, this.wl.z * W.w); } else { this.wl = null; this.warp.multiplyScalar(Math.exp(-10 * dt)); }
    const air = p.y > .012 || !!p.air || hy > .012; const F_ = this.cf = this.cf || { pitch: 0, roll: 0, tw: 0, nod: 0, turn: 0, tilt: 0, lift: 0, shift: 0, bank: 0, hinge: 0, ahead: 0 }, P_ = S.cp, kF = 1 - Math.exp(-24 * dt); let on_ = false; for (const k in F_) { F_[k] += (((P_ && P_[k]) || 0) - F_[k]) * kF; if (Math.abs(F_[k]) > .002) on_ = true; } if (S.legp) for (const [b, d, w, z_] of S.legp) { const o = b * 4; q1.set(T.q[o], T.q[o + 1], T.q[o + 2], T.q[o + 3]).slerp(q2.setFromAxisAngle(z_ ? Z : X, d * D2R), w); T.q[o] = q1.x; T.q[o + 1] = q1.y; T.q[o + 2] = q1.z; T.q[o + 3] = q1.w; } this.pose(T, p.x + this.dg.x + this.warp.x + Math.cos(this.yaw) * F_.shift + Math.sin(this.yaw) * F_.ahead, p.y + hy + this.warp.y * (air && !W ? .35 : 1) - this.pdy, p.z + this.dg.z + this.warp.z - Math.sin(this.yaw) * F_.shift + Math.cos(this.yaw) * F_.ahead, this.yaw, this.drop + sink); if (on_) { if (Math.abs(F_.hinge) > .05) { const m0 = v1.copy(this.mid).applyQuaternion(c.q[0]), qi = q2.copy(c.q[0]).invert().multiply(q3.setFromAxisAngle(X, -F_.hinge * D2R)).multiply(c.q[0]); c.q[20].premultiply(qi); c.q[24].premultiply(qi); c.q[0].premultiply(q1.setFromAxisAngle(X, F_.hinge * D2R)); c.hip.add(m0).sub(v2.copy(this.mid).applyQuaternion(c.q[0])); c.hip.z -= Math.sin(F_.hinge * D2R) * .16 * this.s; } /* the seat goes back, the legs stay */ S.pitch += F_.pitch; (S.add = S.add || []).push([1, 0, F_.roll * .35, F_.tw * .28], [2, 0, F_.roll * .35, F_.tw * .36], [3, 0, F_.roll * .30, F_.tw * .36]); if (F_.lift) { c.q[6].premultiply(q1.setFromAxisAngle(Z, F_.lift * 1.6)); c.q[13].premultiply(q1.setFromAxisAngle(Z, -F_.lift * 1.6)); } }
    if (Math.abs(F_.bank) > .01) {
      // Turn around the midpoint of the hip sockets and undo that
      // rotation at the spine and thighs. The stance solver can now
      // bend the free knee without sweeping either foot sideways.
      const center=v1.copy(this.mid).applyQuaternion(c.q[0]);
      c.q[0].multiply(q1.setFromAxisAngle(Z,F_.bank*D2R));
      c.hip.add(center).sub(v2.copy(this.mid).applyQuaternion(c.q[0]));
      q1.invert();
      for(const b of [1,20,24]) c.q[b].premultiply(q1);
    }
    if(this.court)this.lastStep(S,t);
    const windReset=this.fresh, approach=this.serviceSteps(t,air);
    // An early jump can interrupt the backswing. Finish it during
    // takeoff, using the same blend as the last foot plant in legs().
    const stride=this.runup;
    // Carry the contact rig, feet and held ball together. The offset
    // belongs only to this server, never to the match or aiming inputs.
    c.runwayZ=0;
    if(this.court && m?.server===p && p.act.k==='serveIdle' && m.ball?.held===p) {
      c.runwayZ=this.apron(p.z);
      c.root.z+=c.runwayZ;
    }
    const runPhase=approach?.u ?? (stride ? lerp(stride.u,1,ss(0,.155,t-p.air.t0)) : 1);
    if(approach?.float)this.floatStep(approach);
    else if(runPhase<1)this.loadServe(S,stride,runPhase,air);
    else if(this.court)this.chaseStep(S,t,dt);
    // her own bearing comes and goes softly
    { const e = 1 - Math.exp(-8 * dt); this.wpi = (this.wpi || 0) + ((S.wpi || 0) - (this.wpi || 0)) * e; this.wro = (this.wro || 0) + ((S.wro || 0) - (this.wro || 0)) * e; S.pitch += this.wpi; if (Math.abs(this.wro) > .02) (S.add = S.add || []).push([0, 0, this.wro]); }
    const airFlow=this.effort?.step(p,m,dt,c.u.uSweat.value);
    if (this.court) {
      this.exertion(t,S,m);
      // Breathe through the ribs, shoulder girdle and collar. Leave the
      // reaching chain to the contact solver and paired animations.
      const lungs=this.effort, busy=S.exchange || S.cp?.pat || p.act.k==='joy' || m.state==='point';
      c.u.uBreath.value=busy ? 0 : lungs.lift;
      this.outBreath=busy ? 0 : lungs.exhale;
      if (!busy && !S.ik && !S.solo && !p.air && !this.sw && p.act.k!=='blk') {
        const k=lungs.lift*(m.state==='timeout' ? .36 : 1);
        (S.add??=[]).push([2,-1.65*k],[3,-1.15*k],[4,1.6*k],[5,.76*k],
          [6,0,3.55*k],[13,0,-3.55*k],[7,0,-2.3*k],[14,0,2.3*k]);
      }
      if(p.act.k==='hit' || p.act.k==='serve' || p.act.k==='blk') this.readPlay(t,S,m);
      onBall(this,S,t,dt);
    }
    // chest twist, lean into acceleration, small bends on top of the clip
    const ax = (p.vx - this.pv.x) / .09, az = (p.vz - this.pv.z) / .09; if (dt > 0) { const k = 1 - Math.exp(-dt / .09); this.pv.x += (p.vx - this.pv.x) * k; this.pv.z += (p.vz - this.pv.z) * k; } const lk = 1 - Math.exp(-7 * dt), full = !S.loco && !S.stand; this.lean.x += (clamp(ax * .011, -.17, .17) * (air || full ? 0 : 1) - this.lean.x) * lk; this.lean.z += (clamp(az * .011, -.17, .17) * (air || full ? 0 : 1) - this.lean.z) * lk;
    if(reading && S.pitch>0){
      // Measure the lean that the source pose and its current blend
      // have already used. Leave rotation and side-to-side reads free.
      const up=v2.copy(Y).applyQuaternion(c.q[3]).applyQuaternion(c.q[2])
        .applyQuaternion(c.q[1]).applyQuaternion(c.q[0]);
      const lean=Math.atan2(up.z,Math.max(.001,up.y))/D2R;
      const extra=clamp((p.role==='L'?66:63)-lean,4,27);
      S.pitch=extra*Math.tanh(S.pitch/extra);
    }
    if(S.pavement)c.hip.x+=this.cityGait.lean*s;
    if (Math.abs(this.tw) > .004 || S.pitch) for (const [b, w] of [[1, .30], [2, .35], [3, .35]]) { q1.setFromEuler(e1.set(S.pitch * D2R * w, this.tw * w, 0, 'YXZ')); c.q[b].premultiply(q1); }
    if (S.add) for (const [b, x, z, y] of S.add) { q1.setFromEuler(e1.set(x * D2R, (y || 0) * D2R, (z || 0) * D2R)); c.q[b].premultiply(q1); }
    if (this.court && S.arms) this.pressBlock(S,t);
    if (S.arms) { const k = S.arms; c.q[6].premultiply(q1.setFromAxisAngle(Z, .30 * k)); c.q[13].premultiply(q1.setFromAxisAngle(Z, -.30 * k)); q1.setFromAxisAngle(X, 8 * D2R * k); q2.copy(q1); c.q[7].premultiply(q1); c.q[14].premultiply(q2); q1.setFromAxisAngle(X, 2.5 * D2R * k); c.q[0].premultiply(q1); if (S.lean) { q1.setFromAxisAngle(Z, -S.lean * 1.6 * k * (p.s > 0 ? -1 : 1)); c.q[0].premultiply(q1); } }
    if (Math.abs(this.lean.x) + Math.abs(this.lean.z) > .004) { const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), f = this.lean.x * sy + this.lean.z * cy, sd = this.lean.x * cy - this.lean.z * sy; q1.setFromEuler(e1.set(f, 0, -sd)); c.q[0].premultiply(q1); c.hip.applyQuaternion(q2.setFromEuler(e1.set(f * .35, 0, -sd * .35))); }
    // Once the ball leaves, its live position can be a whole forearm away
    // within one frame. Keep the hand on the contact point during release.
    if (S.ik?.k === 'hit' && ball?.path && this.airA) {
      const path = ball.path, tc = this.airA.tc;
      // A fast block can start a second path on the same 30 Hz frame.
      // Do not chase that rebound with the hitting wrist.
      if (this.airA.done && Math.abs(tc - path.t0) < .06) {
        const point = S.ik.p;
        if (!point || v1.subVectors(point, path.p0).lengthSq() < .01) S.ik.p = path.p0;
      }
      else if (tc >= t && tc - t < .1) S.ik.p = path.at(tc);
    }
    c.fk();
    if (this.court && W && S.ik?.k==='hit' && this.sw) W.d=this.sw.d;
    drawPose(this,t,S);
    if (this.court) {
      driveSwing(this);
      this.setHem(t,S);
      this.gatherRibs(S);
    }
    const fall=S.slideRoll, phase=fall?.phase;
    const glide = fall ? ss(-.22,-.03,phase)*(1-ss(.04,.25,phase)) : 0;
    if (glide) {
      // Rotate the pelvis into the dive. Distribute the small remaining
      // flexion along the spine rather than folding at the waist.
      const side=fall.side;
      const hips = c.wq[0].clone();
      c.q[0].slerp(q1.setFromEuler(e1.set(91*D2R, 0, -side*.05, 'YXZ')), glide);
      for (const b of [1,2,3]) c.q[b].slerp(q1.setFromEuler(e1.set(-.026, -side*.085, 0)), glide);
      c.fk();
      const counter = q1.copy(c.wq[0]).invert().multiply(hips);
      for (const b of [20,24]) c.q[b].premultiply(counter);
      c.fk();
    }
    this.settle(W && S.ik ? this.close(W, S.ik) : null, dt);
    this.look(dt, ball, S, t);
    if (glide) {
      // Keep the face looking down the reach, clear of the lead shoulder.
      for (const b of [4,5]) {
        c.q[b].slerp(q1.setFromEuler(e1.set(-.56, fall.side*.08, 0)), glide);
        this.one(b);
      }
      c.fkFrom(28);
    }
    if (Math.abs(F_.nod) + Math.abs(F_.turn) + Math.abs(F_.tilt) > .05) { for (const [b, w] of [[4, .4], [5, .6]]) { q1.setFromEuler(e1.set(F_.nod * w * D2R, F_.turn * w * D2R, F_.tilt * w * D2R, 'YXZ')); c.q[b].multiply(q1); this.one(b); } c.fkFrom(28); } this.legs(t, dt, S, air, approach); instep(this,S); if(this.court) finishFlight(this); this.pose2(S, dt); this.cardArms(S, dt); if (S.arms > .01) this.tower(S.arms,t); this.reach(S, ball, t, air, dt); this.swingHand(); if(runPhase<1 && !stride.float)this.serveDrive(runPhase); this.clipHands(U); this.heavy(dt); this.readyArms(S,dt); if(S.pump)this.pumpArms(S,dt);
    if(S.pavement)this.cityGait.pump(S);
    this.wristCap(); this.serveGrip(S, ball, t, dt); this.hemGrip(); this.fingers(dt, t);
    // Read the posed feet so the hair catches each change of support, even
    // on a jump serve where the approach is animated inside the player's rig.
    const drive=this.court && m && approachPose(this,t,dt);
    const pace=up_ ? 0 : approach ? ss(.05,.73,approach.u) : ss(.85,4.7,Math.hypot(p.vx||0,p.vz||0));
    const support=clamp((c.wp[22].y-c.wp[26].y)/(.115*c.scale),-1,1);
    const hairSwing=this.sw;
    let whip=0;
    if(hairSwing && (!hairSwing.skipInk || p.act.k==='serve')) {
      const d=hairSwing.d;
      const load=ss(-.29,-.14,d)*(1-ss(-.13,-.045,d));
      const release=ss(-.107,.012,d)*(1-ss(.033,.19,d));
      whip=hairSwing.sd*(release-.46*load)*(hairSwing.tip?.24:.83+.17*(hairSwing.charge||0));
    }
    // Wind is measured in the moving athlete's frame. A cross-court
    // chase pulls to the outside; a jump-serve has its own planted feet.
    const live=m && (m.state==='toss' || m.state==='pass' || m.state==='set');
    const dash=S.pavement || live && !m.hold && p.on && !up_ && !S.nofoot;
    let vx=dash?p.vx:0, vz=dash?p.vz:0;
    if(approach && !approach.float){
      const span=Math.max(.25,approach.act.tj-approach.act.t0);
      const velocity=(.48+1.42*ss(.19,.76,approach.u))*(1-ss(.81,1,approach.u))/span;
      vx=approach.dx*velocity;
      vz=approach.dz*velocity;
    }
    if(drive && dash && drive.run.out==null) {
      const {dir,d,dt:span,u,travel}=drive.run;
      const speed=d*(travel(u+.005)-travel(u-.005))/(.01*span);
      vx=lerp(vx,dir.x*speed,drive.w);
      vz=lerp(vz,dir.z*speed,drive.w);
    }
    c.runWind(dt,vx,vz,support,windReset);
    c.liftHair(dt,p.y||0,p.air ? p.air.v-G*(t-p.air.t0) : 0,pace,support,whip);
    // Only a free stride. A paired pose, gesture or held ball keeps
    // the full contact solver. On a stride the fitted arms and hands
    // can be checked once, after both wrist filters have settled.
    const strideOnly=S.pavement&&!S.solo&&!S.ik&&!S.hold&&!S.re&&!c.near?.length&&
      !this.grip&&!c.joined&&c.wp[9].distanceToSquared(c.wp[16])>.14*.14*c.scale*c.scale;
    c.sway(dt,airFlow,strideOnly);
    this.settleArms(S,dt);this.extendReach(S.ik);this.palmContact(S.ik);
    if(!strideOnly)c.clearChest();
    if (S.ik?.k === 'slide') {
      // The floor may lift the planted hand. Track the resolved position,
      // so its release does not bounce back to the pre-floor sample.
      if (this.court) { this.pancake(); this.guardWrist(dt); this.pancake(); }
      else { this.guardWrist(dt); this.pancake(); }
    }
    if (this.court && glide) {
      // Keep chin up through a pancake, eyes forward along the floor.
      const gaze=q1.setFromEuler(e1.set(.20,-.11,.01,'YXZ')).premultiply(c.rootQ);
      c.wq[5].slerp(gaze,glide*.94);
      c.fkFrom(28);
    }
    if (this.court && this.sw && this.airA?.k==='hit' && !this.sw.tip && !this.airA.decoy) {
      const draw=ss(-.30,-.17,this.sw.d)*(1-ss(-.045,.014,this.sw.d));
      if(draw>0){
        // The guiding hand extends through the wrist. Keep the palm
        // open to the toss and the thumb separated from the fingers.
        const guide=this.left?16:9, side=this.left?-1:1;
        const fore=V().subVectors(c.wp[guide],c.wp[guide-1]).normalize();
        this.setHand(side,fore,V(-.78*side,.24,.43).applyQuaternion(c.rootQ),draw,'soft');
      }
    }
    // Refit the grip after elbow extension. Otherwise the two wrists
    // can diverge during the last step and the reversal damper carries
    // the separation into the exact frame of a two-arm save.
    if (this.court && S.ik?.k==='dive' && c.joined>.3) {
      this.clasp(ss(.3,.95,c.joined),'dive');
    }
    if(this.hemHand && !this.hemReach)this.releaseHem(dt,S);
    this.floorContact(S.ik); if (S.ik?.k !== 'slide') this.guardWrist(dt);
    const claspedDive = this.court && S.ik?.k==='dive' && c.joined>.75 &&
      c.wp[9].distanceTo(c.wp[16])<.064*c.scale;
    if (claspedDive) {
      fitWrist(c,7);
      fitWrist(c,14);
      c.clearPlatform();
    }
    else if(!strideOnly)c.clearChest();
    if (this.court && S.ik?.k==='plat' && S.ik.w>.05){
      const W=c.wp, across=V().subVectors(W[7],W[14]).setY(0).normalize()
      const line=V(-across.z,-.15,across.x).normalize()
      const w=ss(.05,.9,S.ik.w)
      const mid=V().addVectors(W[7],W[14]).multiplyScalar(.5)
        .addScaledVector(line,(this.Lua+this.Lfa)*.948)
      for(const j of [7,14]){
        const side=j===7?1:-1
        this.bend(j,j+1,j+2,mid.clone().addScaledVector(across,.026*side),
          across.clone().multiplyScalar(.5*side).setY(-1),w)
      }
      // Do not partially reopen an already wrapped hand when a new
      // receive starts with the elbows still moving towards the ball.
      this.clasp(Math.max(w,ss(.86,1,c.joined)*ss(.29,.55,S.ik.w)),'plat')
      c.joined=Math.max(c.joined,w)
    }
    const receiving = this.court || p.act.k === 'recv' || p.act.k === 'set';
    c.clearGrip(dt, receiving);
    // Once fitted, clearPlatform moves the two arms off the jersey
    // together. An independent elbow correction can undo the clasp.
    const locked = claspedDive || this.court && S.ik?.k === 'plat' && c.joined > .98 &&
      c.wp[9].distanceTo(c.wp[16]) < .058 * c.scale;
    if (!strideOnly && !locked && c.clearChest()) c.clearGrip(dt, receiving, true);
    if (this.court && S.ik?.k==='set' && S.ik.p && W) this.setWindow(S.ik,W);
    if(this.court && air && S.ik?.k==='hit' && S.ik.tip && this.sw && !this.sw.skipInk)
      this.softTouch(S.ik,this.sw);
    if(this.court && air && S.ik?.k==='blk' && S.ik.w>.1 && this.airA?.wallHand)
      this.sealBlock(S.ik,t);
    else if(this.court && air && this.airA?.k==='blk' && this.airA.lane)
      this.holdLane(this.airA.lane,t);
    if (this.court) {
      this.finishWrists(dt, receiving, locked);
      if(locked){
        if(S.ik.k==='plat')this.alignPass(1);
        else this.settleGrip();
      }
      this.playingHands(t,air);
    }
    // Keep the last fraction of a long reach on the ball after wrist
    // damping. Carry the airborne rig, never scale the striking arm.
    const strike=S.ik;
    if(this.court && air && strike?.k==='blk' && strike.p && this.airA?.wallHand)
      this.meetBlock(strike,t);
    if (this.court && strike?.p && W && strike.w>.25) {
      const range=Math.hypot(strike.p.x-p.x,strike.p.z-p.z);
      if (strike.k==='hit' && air && range>.59)
        this.palmContact(strike,ss(.59,.74,range));
      else if ((strike.k==='dive'||strike.k==='slide') && range>1.15)
        this.floorContact(strike,false,ss(1.15,1.41,range));
    }
    // A released fold relaxes quickly, including when the rally starts early.
    if (this.seam) {
      // The side panel moves out as the shorts are straightened. Locate
      // the outer edge from this player's own pattern, in the hip frame.
      if (!this.seamWidth) {
        const {aX,position} = c.uniform.geometry.attributes;
        let width=0;
        for (let i=0;i<aX.count;i++) if(aX.getX(i)===21 && position.getY(i)>.71 && position.getY(i)<.82)
          width=Math.max(width,Math.abs(position.getX(i)));
        this.seamWidth=width;
      }
      const side=V(this.left?1:-1,0,0).applyQuaternion(c.wq[0]);
      const h=c.handPieces(this.left?0:1), offset=side.dot(c.wp[0]);
      let inner=Infinity;
      for(let i=0;i<15;i++) inner=Math.min(inner,side.dot(h.b[i])-offset-h.r[i]);
      const space = (this.seamWidth+.023*Math.abs(this.pull))*s-inner;
      if(space>0){
        const j=this.left?7:14;
        c.shift(j,side.clone().multiplyScalar(this.seam*Math.min(.055,space)));
        if(!this.clearGripElbow(j,side))c.clearChest();
      }
    }
    const fabric = c.tug, relax = dt > .16 ? 0 : Math.exp(-dt*26);
    fabric.x = this.pull && this.atNeck ? this.pull : fabric.x*relax;
    fabric.y = this.pull && !this.atNeck ? this.pull : fabric.y*relax;
    c.u.uRuffle.value.set(0,0,0,0);
    c.u.uTousle.value.set(0,0,0,0);
    this.cheekContact(this.S, t);
    if(this.hemReach) {
      this.pullHem();
      this.rememberHem();
    }
    this.streak(dt, t); { const L = c.wp, k = 1 - Math.exp(-20 * dt), X = clamp((L[0].x + L[2].x) / 2 - p.x, -.55, .55), Z_ = clamp((L[0].z + L[2].z) / 2 - p.z - c.runwayZ, -.55, .55); p.ox = (p.ox || 0) + (X - (p.ox || 0)) * k; p.oz = (p.oz || 0) + (Z_ - (p.oz || 0)) * k; }
    this.finishReach(strike,W,t,dt,air);
    // The collision pose keeps its own motion history. Apply the same
    // wrist continuity constraints to the visible bank and its release.
    if(c.passCentre || c.slideCentre || this.releaseBank){
      this.saveReach();
      const previous=this.finalArms, gripGap=c.gripGap;
      this.finalArms=this.bankHistory;
      this.finishWrists(dt,receiving,locked);
      c.gripGap=gripGap;
      // Only hand off after both wrist tracks agree on position and
      // velocity, including on a slow-motion exit from a lateral pass.
      this.releaseBank=!!(c.passCentre || c.slideCentre) || this.finalArms.some((h,i)=>
        h.position.distanceToSquared(previous[i].position)>1e-12 ||
        h.velocity.distanceToSquared(previous[i].velocity)>1e-12);
      this.bankHistory=this.finalArms;
      this.finalArms=previous;
      if(c.slideCentre){
        if(strike?.k==='slide')this.slidePalm(strike,t-p.act.tc);
        const at=c.slideCentre;
        const edge=touchBall(at,c,{type:'recv',style:'dive',pos:at,p},BALL_R);
        const pivot=V().subVectors(at,edge).clampLength(0,.085);
        // Let the dive travel under the ball as the wrist brakes.
        // A knuckle save has room to roll the shoulder up or down.
        // Keep the planted palm of a floor pancake exactly on its plane.
        if(strike?.fist && strike.w>.8){
          const start=c.saveHand?14:7;
          const lift=clamp(pivot.y,Math.max(-.028,.067*s-c.wp[start+2].y),.028);
          for(let i=start;i<=start+5;i++)c.wp[i].y+=lift;
        }else if(strike?.k==='slide' && strike.w>.8 && pivot.y<0){
          // A damped open hand can have a few millimetres of air below
          // it. Use that room before the ball rebounds. Carry the elbow
          // with the palm so the wrist never has to kink to fill the gap.
          const k=strike.h==='R'?1:0, j=k?14:7;
          const mesh=c.handPieces(k);
          let low=Math.min(c.wp[j+1].y-.037*s,c.wp[j+2].y-.024*s);
          for(let i=0;i<mesh.a.length;i++)
            low=Math.min(low,Math.min(mesh.a[i].y,mesh.b[i].y)-mesh.r[i]);
          const drop=Math.min(-pivot.y,.012,low-.002);
          if(drop>0)for(let i=j;i<=j+5;i++)c.wp[i].y-=drop;
        }
        pivot.y=0;
        for(const v of c.wp)v.add(pivot);
      }else if(c.passCentre){
        // Banking the forearms can undo the wrist correction for a frame.
        // Refit the closed grip before anchoring both arms to the ball.
        if(c.joined>.70 && this.settleGrip(32))c.clearPlatform();
        const shift=touchBall(c.passCentre,c,{type:'recv',style:'plat',pos:c.passCentre,p},BALL_R);
        const pivot=V().subVectors(c.passCentre,shift).clampLength(0,.14);
        for(let i=0;i<40;i++)c.wp[i].add(pivot);
        for(const f of this.feet){
          this.bend(f.th,f.sh,f.ft,this.beforeReach.p[f.ft],null,1,f);
          this.one(f.toe);
        }
      }
    }else if(this.court && (strike?.k==='plat' || strike?.k==='slide') && this.finalArms){
      const history=this.bankHistory??=this.finalArms.map(()=>({position:V(),velocity:V(),delta:V(),pole:V()}));
      for(let k=0;k<2;k++){
        const src=this.finalArms[k],dst=history[k];
        dst.position.copy(src.position);
        dst.velocity.copy(src.velocity);
        dst.pole.copy(src.pole);
      }
    }else this.bankHistory=null;
    if(this.court && m && !m.hold) {
      const form=rallyForm(this,S);
      if(form)this.drawForm(form);
    }
    if(this.grip?.turn && !this.grip.action)this.fitDribble();
    if(this.court && p.on && m && !m.hold){
      if(S.ik?.k==='slide')this.slidePalm(S.ik,t-p.act.tc);
      if(S.ik?.k==='dive' && c.joined>.28 && S.ik.w<.965 &&
          Math.min(c.wp[9].y,c.wp[16].y)>.10*c.scale && S.ik.h==='LR') {
        this.saveReach();
        this.alignPass(ss(.28,.84,c.joined)*(1-ss(.875,.965,S.ik.w)));
      }
      if(!S.kick && !S.hold && !this.grip && !S.pavement && !p.air)
        this.supportJersey(Math.max(S.ik?.w||0,c.joined||0,glide));
      this.braceLanding();
      const support=p.act.k==='recv' && !S.ik && Math.min(c.wp[9].y,c.wp[16].y)<.27*c.scale;
      if(S.ik?.k==='dive' || S.ik?.k==='slide' || support || this.floorArms)this.landArms(dt,S.ik,support);
    }
    if(drive)attackSteps(this,drive);
    if(c.matchPose && S.ik?.k==='plat' && c.joined>.80)this.plantPass();
    if(this.load)this.cushionPass(t);
    // A low forearm save can close the thigh against the shirt just
    // as tightly as the push back up after a dive. Keep the planted
    // foot and the receiving platform in place while the knee opens.
    c.recoverLeg=!S.kick && (S.ik?.k==='plat' ? 'platform' :
      U.c===CLIP.dive && U.t>CLIP.dive.m.hit+.28 ? 'dive' : null);
    c.plant=p.air ? 0 : (this.feet[0].lock?1:0)|(this.feet[1].lock?2:0);
    const faceDt=this.load && this.impact.t===t ? rdt : dt;
    // The ball can be long gone by the time the last few per cent of a
    // passing clip release. The same applies to the free hand after a hit.
    const out=!!(S.ik?.k==='plat' && t>p.act.tc+.032 && c.wp[9].distanceToSquared(c.wp[16])>.012);
    // After the receiver leans into a lateral pass the wrist damper
    // can put the inner elbow on the wrong side of a still-closed grip.
    if(this.court && S.ik?.k==='plat' && c.joined>.60 && S.ik.w<.93 &&
        c.wp[9].distanceTo(c.wp[16])<.098*c.scale &&
        Math.min(c.wp[9].y,c.wp[16].y)>.19*c.scale){
      this.saveReach();
      this.alignPass(ss(.60,.87,c.joined)*(1-ss(.68,.93,S.ik.w)));
    }
    if(this.court && S.ik?.h==='LR' && (S.ik.k==='plat'||S.ik.k==='dive') &&
        c.joined>.70 && Math.min(c.wp[9].y,c.wp[16].y)>.094*c.scale &&
        c.wp[9].distanceTo(c.wp[16])<.094*c.scale)this.supportGrip();
    const committed=S.ik && S.ik.w>.12 && !out || c.cushion || S.kick || S.hold || this.grip;
    c.freeHand=!!(p.on && m && !m.hold && m.state!=='point' && !committed &&
      (!p.air || this.sw?.d>.15) && (c.joined<.08 || out));
    if(this.court && this.sw && this.sw.d>-.48 && this.sw.d<.415){
      c.freeHand=false;
      this.playingHands(t,air);
    }
    // A change of assignment leaves a free palm following the old
    // action in world space. Track its forearm until the next contact.
    c.resting=!!(this.court && p.on && m && !m.hold && m.state!=='point' &&
      !this.hemReach && !S.hold && !this.grip && !S.cp?.pat &&
      !(this.sw && this.sw.d>-.48 && this.sw.d<.415) &&
      !(air && this.airA?.k==='blk') && (c.freeHand || (!S.ik && !c.joined && !c.cushion)));
    c.gather=!!(this.court && !m?.hold && p.on && S.ik?.k==='set' && !this.grip);
    c.handsOnBall=this.grip ? (this.grip.twoHanded && this.grip.turn>.3 && !this.grip.action ? 3 :
      this.grip.hand===9?1:2) : 0;
    c.ballTurn=!!S.turnBall;
    if(this.inTown)this.wristCap(16,16);
    if(S.pavement)this.cityGait.spaceArms(strideOnly);
    c.upload(); this.finishServe(ball,t); this.mi.rt = faceDt > 1e-4 ? Math.min(8, rdt / faceDt) : 1; this.face(t, faceDt);
  }

  // Bend at the hips with the whole solved platform. Rotating the palms
  // separately would pry the grip apart and send the ball off one wrist.
  // The projection and the player's actual simulation path never move.
  cushionPass(t) {
    const {c,s,load,impact}=this, {bend,arms,drive,tuck,lead}=load;
    const w=c.wp,q=c.wq,hip=w[0],holding=t===impact.t;
    if(c.kick || !holding && !drive)return;
    const scale=ss(.165,.59,hip.y/s), floor=impact.low || hip.y<.43*s;
    const point=V().copy(impact.pos);
    const forward=point.clone().sub(hip).setY(0);
    if(forward.lengthSq()<.05)forward.set(Math.sin(this.yaw),0,Math.cos(this.yaw));
    forward.normalize();
    const axis=V(forward.z,0,-forward.x);
    const angle=arms*(floor ? .122 : .10)-drive*(floor ? .041 : .073);
    const sink=Math.min(.107*s*scale*bend,Math.max(0,hip.y-.25*s));
    const shift=forward.clone().multiplyScalar(-s*(.026*arms+.017*bend)*(.43+.57*scale));
    shift.y=-sink;
    const turn=Q().setFromAxisAngle(axis,angle);
    // Respect the real clearance of both wrists, head, elbows and ball.
    // A pancake at shoe height only has a few millimetres of give.
    let room=1;
    const limit=(v,h)=>{
      const y=v.clone().sub(hip).applyQuaternion(turn).y+hip.y+shift.y;
      if(y<v.y)room=Math.min(room,clamp((v.y-h)/(v.y-y),0,1));
    };
    if(holding)limit(point,BALL_R+.005);
    limit(w[5],.155*s);
    for(const j of [8,9,10,11,12,15,16,17,18,19])limit(w[j],(j===8||j===15 ? .05 : .034)*s);
    for(const k of [0,1])if(w[k?16:9].y<.34*s){
      const hand=c.handPieces(k);
      for(let i=0;i<hand.a.length;i++){
        limit(hand.a[i],hand.r[i]+.0007);
        limit(hand.b[i],hand.r[i]+.0007);
      }
    }
    if(floor)for(const f of this.feet){
      for(const [j,min] of [[f.sh,.078],[f.ft,.063],[f.toe,.028]]){
        if(sink>0)room=Math.min(room,clamp((w[j].y-min*s)/sink,0,1));
      }
    }
    const gain=room*.965;
    shift.y*=gain;
    turn.setFromAxisAngle(axis,angle*gain);
    const follow=v=>v.sub(hip).applyQuaternion(turn).add(hip).add(shift);
    this.saveReach();
    for(let j=1;j<20;j++){
      follow(w[j]);
      q[j].premultiply(turn);
    }
    if(holding) {
      c.cushion={pos:follow(point),press:load.press,k:impact.load};
      if(c.passCentre)c.passCentre=follow(c.passCentre.clone());
      if(c.slideCentre)c.slideCentre=follow(c.slideCentre.clone());
    }
    // Shoulders fold, chin checks the blow, then her eyes lead the lift.
    const pitch=(.235*tuck-.13*drive)*ss(.21,.46,w[5].y/s);
    const nod=Q().setFromAxisAngle(axis,pitch).multiply(Q().setFromAxisAngle(forward,-.061*tuck*lead));
    w[5].sub(w[4]).applyQuaternion(nod).add(w[4]);
    q[4].premultiply(nod);
    q[5].premultiply(nod);
    hip.add(shift);
    c.fkFrom(28);
    // Follow a falling player in the air. On planted legs hold the
    // ankle targets and let the extra hip travel fold the knees.
    for(const f of this.feet){
      const target=w[f.ft].clone();
      for(const j of [f.th,f.sh,f.ft,f.toe])w[j].add(shift);
      if(target.y<.19*s && !floor){
        this.bend(f.th,f.sh,f.ft,target,null,1,f);
        this.one(f.toe);
      }
    }
  }

  // Keep the unadjusted pose for collision queries and the next animation
  // step. A late reach only changes the drawing, including during hit stop.
  restoreReach() {
    const c=this.c;
    if (!c.matchPose) return;
    if(c.matchPose!==this.beforeReach?.p){ c.matchPose=null; return; }
    for(let i=0;i<40;i++) {
      c.wp[i].copy(c.matchPose[i]);
      c.wq[i].copy(this.beforeReach.q[i]);
    }
    const before=this.beforeReach;
    if(before.grip){
      c.joined=before.joined;
      c.fg.forEach((v,i)=>v.copy(before.fg[i]));
      before.grip=false;
    }
    c.matchPose=null;
  }
  armsClear(only,offset) {
    const c=this.c, probe=V(), push=V();
    for(const arm of only ? [only] : [7,14])for(let i=3;i<=10;i++){
      const j=i<=5?arm:arm+1, f=i<=5?i/5:(i-5)/5;
      probe.lerpVectors(c.wp[j],c.wp[j+1],f);
      if(offset)probe.add(offset);
      if(c.outOf(probe,c.armRadius(j,f),push,true))return false;
    }
    return true;
  }
  resetUpperBody() {
    const c=this.c,before=this.beforeReach;
    for(let i=1;i<40;i++){
      if(i>=20 && i<28)continue;
      c.wp[i].copy(before.p[i]);
      c.wq[i].copy(before.q[i]);
    }
  }
  // Counterbalance the head and let the elbows open around the line
  // from shoulder to wrist. Neither hand loses its original orientation.
  drawForm(form) {
    // On a short pass the new assignment replaces the original follow-through
    // after .36 s. Fade before handoff, preserving the solved direction
    // of each forearm relative to its shoulder throughout recovery.
    const act=this.S.digStyle && this.digPhrase?.act;
    if(act && this.m.t>act.tc){
      const floor=act.style==='sit' || act.style==='dive';
      const short=act.style==='plat' && act===this.tail && !this.p.shv;
      if(floor || short){
        const fade=short ? 1-ss(.325,.371,this.m.t-act.tc) : 1;
        form.weight=Math.min(short?.60:.72,1-(1-form.weight)**3.4)*fade;
      }
    }
    // Fit within the available room beside the ribs.
    for(let amount=1;amount>.1;amount*=.5){
      this.applyForm(form,amount);
      if(this.armsClear()){form.weight*=amount;return}
      this.resetUpperBody();
    }
    this.S.technique=null;
  }
  applyForm({pose,side,weight},amount) {
    const c=this.c,w=c.wp, q=c.wq, [bend,bank,yaw,lead,other,gaze]=pose;
    const before=this.saveReach().p, gain=D2R*weight*amount;
    const base=Q().setFromAxisAngle(Y,this.yaw);
    const turn=Q().setFromEuler(e1.set(bend*gain,yaw*side*gain,bank*side*gain,'YXZ'));
    turn.premultiply(base).multiply(base.invert());
    for(const j of [1,2,3,4,5,6,13]){
      w[j].sub(w[0]).applyQuaternion(turn).add(w[0]);
      q[j].premultiply(turn);
    }
    q[4].premultiply(Q().slerp(turn.clone().invert(),.65))
      .premultiply(Q().setFromAxisAngle(Y,gaze*side*gain));
    this.one(5);
    c.fkFrom(28);
    for(const j of [7,14]){
      const sd=j===7?1:-1;
      const shift=w[j].clone().sub(w[0]).applyQuaternion(turn).add(w[0]).sub(before[j]);
      for(let k=j;k<=j+5;k++)w[k].add(shift);
      const axis=V().subVectors(w[j+2],w[j]).normalize();
      const roll=Q().setFromAxisAngle(axis,sd*(sd===side?lead:other)*gain);
      w[j+1].sub(w[j]).applyQuaternion(roll).add(w[j]);
      q[j].premultiply(roll);
      q[j+1].premultiply(roll);
    }
  }
  saveReach() {
    const c=this.c;
    if(c.matchPose)return this.beforeReach;
    const before=this.beforeReach??={p:c.wp.slice(0,40).map(()=>V()),q:c.wq.slice(0,40).map(()=>Q())};
    c.matchPose=before.p;
    for(let i=0;i<40;i++) {
      before.p[i].copy(c.wp[i]);
      before.q[i].copy(c.wq[i]);
    }
    return before;
  }
  plantPass(){
    const c=this.c, w=c.wp, shift=V(), leg=V();
    for(const f of this.feet){
      const foot=c.matchPose[f.ft];
      if(w[f.ft].distanceToSquared(foot)<1e-10)continue;
      leg.subVectors(w[f.th],foot).add(shift);
      const min=minReach(f.th,f.l1,f.l2);
      const short=min-leg.length();
      if(short>0)shift.add(leg.setLength(short+.00005));
    }
    if(shift.lengthSq()<=1e-10)return;
    // When bracing very low, keep both soles fixed. Let the belt take
    // up the small remaining difference instead of pushing the feet down.
    shift.clampLength(0,.012);
    w[0].add(shift);
    w[1].addScaledVector(shift,.51);
    for(const f of this.feet){
      for(const j of [f.th,f.sh,f.ft,f.toe])w[j].add(shift);
      this.bend(f.th,f.sh,f.ft,c.matchPose[f.ft],null,1,f);
      this.one(f.toe);
    }
  }
  // Place a locked passing platform under the original ball. Pivot both
  // shoulders together from the hips, leaving the elbows, grip and fingers
  // in their solved frame. Keep the old ankles as the ends of the leg IK.
  meetPass(point,d) {
    const c=this.c, p=this.p, w=c.wp;
    const amount=ss(-.125,-.01,d)*(1-ss(.040,.15,d))*ss(.64,.98,c.joined);
    if(!amount)return;
    const before=this.saveReach().p;
    const event={type:'recv',style:'plat',pos:point,p};
    const contact=touchBall(point,c,event,BALL_R);
    const axis=V().subVectors(w[7],w[14]).setY(0).normalize();
    const trunk=V().addVectors(w[6],w[13]).multiplyScalar(.5).sub(w[0]);
    const forward=axis.x*trunk.z-axis.z*trunk.x;
    // Solve the drop along the arc of the collarbones. Share the
    // movement with the knees without pushing tall players into a squat
    // so low that their hands pass between their knees.
    const height=contact.y-point.y;
    const drop=height-clamp(height*.35,-.055,Math.max(0,w[0].y-.35*this.s));
    const radius=Math.hypot(forward,trunk.y);
    const angle=Math.acos(clamp((trunk.y-drop)/(radius||1),-1,1));
    const pitch=amount*clamp(angle-Math.atan2(forward,trunk.y),-.13,.68);
    // A high pass can tuck the inner elbow into the side of the
    // uniform. Reduce the hinge before moving the hip instead.
    const offset=V();
    for(let k=1;k>.1;k*=.5) {
      const turn=Q().setFromAxisAngle(axis,pitch*k);
      for(const j of [1,2,3,4,5,6,13]) {
        w[j].sub(w[0]).applyQuaternion(turn).add(w[0]);
        c.wq[j].premultiply(turn);
      }
      // Advance both shoulders equally to preserve the solved grip.
      offset.addVectors(w[6],w[13]).sub(before[6]).sub(before[13]).multiplyScalar(.5);
      for(const j of [7,14])for(let i=j;i<=j+5;i++)w[i].add(offset);
      c.wq[4].premultiply(turn.invert());
      this.one(5);
      c.fkFrom(28);
      if(this.armsClear())break;
      this.resetUpperBody();
      offset.set(0,0,0);
    }
    const delta=V().subVectors(point,contact).sub(offset);
    const lead=Math.max(0,-d);
    delta.x-=p.vx*lead;
    delta.z-=p.vz*lead;
    delta.y=clamp(delta.y,.30*this.s-w[0].y,.11);
    delta.clampLength(0,.34).multiplyScalar(amount);
    for(let i=0;i<40;i++)w[i].add(delta);
    for(const f of this.feet) {
      this.bend(f.th,f.sh,f.ft,before[f.ft],null,1,f);
      // In a long lateral step, rotate the knee around the fixed
      // hip-to-ankle line until the pad rests above the floor.
      const pad=.076*this.s;
      if(w[f.sh].y<pad) {
        const leg=V().subVectors(w[f.ft],w[f.th]).normalize();
        const pole=V().subVectors(w[f.sh],w[f.th]);
        const centre=w[f.th].y+leg.y*pole.dot(leg);
        pole.addScaledVector(leg,-pole.dot(leg));
        const tangent=V().crossVectors(leg,pole);
        const peak=Math.atan2(tangent.y,pole.y);
        const limit=Math.acos(clamp((pad-centre)/(Math.hypot(pole.y,tangent.y)||1),-1,1));
        const q=Q().setFromAxisAngle(leg,peak-Math.sign(peak)*limit);
        w[f.sh].sub(w[f.th]).applyQuaternion(q).add(w[f.th]);
        c.wq[f.th].premultiply(q);
        c.wq[f.sh].premultiply(q);
      }
      this.one(f.toe);
    }
    this.bankPass(point,d,V().copy(contact).add(offset).add(delta));
  }
  // The receiving surface tilts into the impulse from the incoming
  // flight to the pass. Read the approaching ball until actual contact.
  bankPass(point,d,b) {
    const c=this.c, p=this.p;
    if(!c.matchPose || c.joined<.52 || p.act.how==='bump')return;
    const aim=this.passImpulse(point,d);
    if(!aim)return;
    const amount=ss(-.161,-.047,d)*(1-ss(.019,.120,d))*ss(.52,.97,c.joined);
    if(!amount)return;
    const w=c.wp, q=c.wq;
    // Locate the two contact normals on the sleeves. Keep the arms
    // rigid through the turn so the clasp cannot be pried apart.
    const current=V();
    for(const i of [8,15]){
      const tangent=V().subVectors(w[i+1],w[i]).normalize();
      const n=V().subVectors(b,w[i]);
      current.add(n.addScaledVector(tangent,-n.dot(tangent)).normalize());
    }
    current.normalize();
    const line=V().subVectors(w[7],w[14]).normalize();
    // A frontal reception needs bent knees and a higher platform.
    // A sideways chase also needs a bank into the court.
    const roll=ss(.32,.85,Math.abs(line.dot(aim)));
    const limit=.74+.37*roll;
    const arc=Math.acos(clamp(current.dot(aim),-1,1));
    const Q1=Q().setFromUnitVectors(current,aim);
    const turn=Q().slerp(Q1,amount*Math.min(.94,limit/(arc||1)));
    const centre=V().lerpVectors(w[7],w[14],.5);
    const shoulder=centre.clone().sub(b).applyQuaternion(turn).add(b);
    const offset=shoulder.clone().sub(centre);
    const bank=Q().setFromUnitVectors(line,line.clone().applyQuaternion(turn));
    const torso=centre.clone().sub(w[0]);
    const upright=Q().setFromUnitVectors(torso.clone().normalize(),
      torso.clone().addScaledVector(Y,Math.max(0,offset.y)*2).normalize());
    const rotate=bank.clone().multiply(upright);
    const full=Q().slerp(rotate,.70);
    const delta=shoulder.clone().sub(torso.clone().applyQuaternion(full)).sub(w[0]);
    for(const i of [7,14])for(let j=i;j<=i+5;j++){
      w[j].sub(b).applyQuaternion(turn).add(b);
      q[j].premultiply(turn);
    }
    for(const i of [1,2,3,4,5,6,13]){
      w[i].sub(centre).applyQuaternion(full).add(shoulder);
      if(i!==5)q[i].premultiply(full);
    }
    w[0].add(delta);
    // Clear the jersey away from the braced forearms, keeping the
    // contact point fixed. Do not displace the ball or the feet.
    const wrist=w[9].clone();
    c.clearPlatform();
    const away=wrist.sub(w[9]);
    for(let j=0;j<20;j++)w[j].add(away);
    delta.add(away);
    // A banking shoulder moves the chin away from the old sight line.
    // Lead the pass with the eyes, tuck the chin toward the contact,
    // then let the normal ball tracking take over on the way up.
    const sight=V(0,0,1).applyQuaternion(q[5]);
    const target=b.clone().sub(w[5]).normalize();
    const turnHead=Q().setFromUnitVectors(sight,target);
    const gain=amount*Math.min(.76,.90/(turnHead.angleTo(Q())||1));
    const nod=Q().slerp(turnHead,.38*gain);
    w[5].sub(w[4]).applyQuaternion(nod).add(w[4]);
    q[4].premultiply(nod);
    q[5].premultiply(Q().slerp(turnHead,gain));
    c.fkFrom(28);
    for(const f of this.feet){
      for(const i of [f.th,f.sh,f.ft,f.toe])w[i].add(delta);
      this.bend(f.th,f.sh,f.ft,this.beforeReach.p[f.ft],null,1,f);
      this.one(f.toe);
    }
    c.passCentre=b;
  }
  passImpulse(point,d) {
    const m=this.m,p=this.p,path=m?.ball?.path;
    if(!path?.vel)return;
    const tc=m.t-d;
    let read=this.platformRead;
    if(d<0 && m.dig?.b?.p===p) {
      if(!read || Math.abs(read.tc-tc)>.05) {
        const incoming=V().copy(path.vel(tc));
        // Expect the setter near the middle of the front row.
        const send=V(p.s-point.x,0,p.s-point.z).multiplyScalar(.77).setY(7.5);
        read=this.platformRead={tc,incoming,send};
      }
    }
    if(!read || Math.abs(read.tc-tc)>.05)return;
    if(d>=0 && m.lastTouch===p && m.state==='pass' && path.v0)
      read.send.copy(path.v0);
    const aim=V().subVectors(read.send,read.incoming).normalize();
    if(aim.y>.05)return aim;
  }
  finishReach(K,W,t,dt,air) {
    if (!this.court) return;
    const c=this.c, p=this.p, a=p.act;
    const waiting=!this.S.missedDig && a.k==='recv' && a.style==='leave' && a.p && !a.none &&
      this.m?.beat?.who===p && t<a.tc && t>a.tc-.29;
    const pass=K?.k==='plat', dive=K?.k==='slide'||K?.k==='dive';
    const hit=K?.k==='hit' && air && this.sw && !this.sw.skipInk;
    const active=K?.p && W && (pass||dive||hit) && K.w>.25 && !c.kick;
    const previous=this.readLine;
    // Ease back from a ball deliberately left out, too. Never invent a
    // reception, move the ball or attach a hand to a missed input.
    const yielding=previous && !active && !waiting && t<previous.tc+.18 && t>=previous.start &&
      (a.style==='leave' || (t>=previous.tc && !p.air && !K));
    const point=waiting?a.p:active?K.p:yielding?previous.pos:null;
    if (previous && (!point || previous.pos!==point || t-previous.tc>.24 || dt>.1))
      this.readLine=null;
    const foot=this.S.kick;
    if(foot && c.kick && !this.S.missedDig && !a.whiff && a.none==null){
      const aim=this.passImpulse(foot.point,foot.d);
      if(aim)this.fitInstep(foot,aim);
      return;
    }
    if (!point) return;
    const range=Math.hypot(point.x-p.x,point.z-p.z);
    // Even a short line ball may be played on the last input frame. The
    // game can already have assigned the receiver her next attacking run
    // by the time we draw it. Prepare low, out of the ball's path.
    if (waiting && this.readLine?.pos!==point) {
      const dir=V(point.x-p.x,0,point.z-p.z);
      if(range<.16) dir.set(Math.sin(this.yaw),0,Math.cos(this.yaw));
      dir.normalize();
      const flight=this.m.ball?.path?.vel?.(t);
      if (flight) {
        // A chased pass crosses the receiver's body. Open the platform
        // into the court instead of turning her back on the incoming ball.
        const path=V(flight.x,0,flight.z).normalize(), into=dir.dot(path);
        if(into>.30) {
          const lateral=V(path.z,0,-path.x);
          if(lateral.dot(dir)<0) lateral.negate();
          dir.addScaledVector(path,-into).addScaledVector(lateral,.28).normalize();
        }
      }
      this.readLine={pos:point,tc:a.tc,start:t,dir,near:range<=.78};
    }
    const judge=(waiting||yielding||pass) && this.readLine;
    if(pass && !judge && active && !this.S.missedDig && !a.whiff && !a.none) {
      this.meetPass(point,W.d);
      return;
    }
    if(active && !judge && K.k==='slide' && !this.S.missedDig && !a.whiff && a.none==null) {
      const aim=this.passImpulse(point,W.d);
      if(aim){this.fitSlide(K,point,W.d,aim);return;}
    }
    // Even a short two-arm dive can meet a deflection at waist height.
    // The horizontal slide alone cannot put the platform under that ball.
    if(active && !judge && K?.k==='dive' && K.h==='LR' && c.joined>.75 && point.y>=.32 &&
        !this.S.missedDig && !a.whiff && a.none==null) {
      this.divePlatform(point, W.d, K.w);
      return;
    }
    // An open lane can be beside the shoulder as well as far away.
    // Lock a real airborne swing to its palm tangent at full contact,
    // easing in and out between samples. Leave missed swings and
    // decoys alone. The serve keeps its separate approach correction.
    const strike=hit && this.airA?.k==='hit';
    const reach=hit?(strike ? 1 : ss(.58,.75,range)):dive?ss(.98,1.34,range):0;
    const weight=reach*ss(.58,1,K?.w||0)*ss(-.071,-.012,W?.d||0)*(1-ss(.018,.079,W?.d||0));
    if(!judge && !weight)return;
    const before=this.saveReach();
    if (judge) {
      // Only close the last gap on a confirmed reception. Reading a
      // ball out or swinging early must leave it clear of the arms.
      const received=yielding && this.m.lastTouch===p && this.m.touches===1 &&
        t>=judge.tc && !this.S.missedDig && a.style!=='leave';
      this.linePass(judge,point,t,pass || received,before.p);
      return;
    }
    // Reuse the display contact normal, including the curled fingers.
    // Transfer that small residual to the airborne or sliding body, so
    // the visible ball can remain at the original point on its path.
    const e={p,type:hit?'attack':'recv',pos:point,style:hit?null:'dive'};
    const surface=touchBall(point,c,e,BALL_R);
    const correction=V().subVectors(point,surface).clampLength(0,strike?.078:.045).multiplyScalar(weight);
    if (dive && correction.y<-.003 && point.y<.25) {
      // Leave the supporting hand against the floor. The playing arm
      // can still follow the last few millimetres downward.
      for(const side of K.h) c.shift(side==='L'?7:14,V(0,correction.y,0));
      correction.y=0;
    }
    for(const q of c.wp) q.add(correction);
  }
  // Single-arm saves use a much smaller contact patch than a joined
  // platform. Find a tangent on the actual knuckles / edge of the hand,
  // then keep it fixed as the reaching arm banks about its shoulder.
  fitSlide(K,point,d,aim) {
    const blend=ss(-.115,-.012,d)*(1-ss(.035,.13,d))*ss(.25,.99,K.w);
    if(!blend)return;
    const c=this.c, w=c.wp, k=K.h==='L'?0:1, j=k?14:7;
    const target=V().copy(point);
    if(d<0)target.addScaledVector(V(this.p.vx,0,this.p.vz),d);
    const e={p:this.p,type:'recv',pos:target,style:'dive'};
    this.saveReach();
    // Tilt the leading edge into the ball. Opposite the reach direction,
    // a flat hand would just redirect the ball vertically.
    const qh=Q().setFromUnitVectors(Y,aim);
    const roll=Q().slerp(qh,blend*Math.min(.64,.50/(qh.angleTo(ONE)||1)));
    for(let i=j+2;i<=j+5;i++){
      if(i>j+2)w[i].sub(w[j+2]).applyQuaternion(roll).add(w[j+2]);
      c.wq[i].premultiply(roll);
    }
    // Work with the wrist we can draw. Banking the fist first and
    // then clamping it would shift the pads on a high lateral reach.
    if(K.fist)fitWrist(c,j);
    this.slidePalm(K,d);
    const hand=c.handPieces(k);
    let surface, best=-Infinity;
    const axis=V(), separation=V();
    const low=Math.min(...hand.a.map((a,i)=>Math.min(a.y,hand.b[i].y)-hand.r[i]));
    function probe(at){
      if(at.distanceToSquared(target)>.052)return;
      e.pos=at;
      const b=touchBall(at,c,e,BALL_R), n=b.normal;
      if(!n || n.y<.12)return;
      const dy=target.y-b.y, dist=target.distanceTo(b);
      if(dist>.22 || dy<Math.max(.004-low,-.048) || dy>.109)return;
      // Avoid having the sleeve push an apparently closed fist away.
      const a=w[j+1];
      axis.subVectors(w[j+2],a);
      separation.subVectors(b,a);
      separation.addScaledVector(axis,-clamp(separation.dot(axis)/axis.lengthSq(),0,1));
      const margin=separation.length()-BALL_R-.034*c.scale;
      const score=n.dot(aim)-.37*dist-.65*Math.abs(dy)-(K.fist ? 20*Math.max(0,.01-margin) : 0);
      if(score>best){surface=b;best=score;}
    }
    probe(target);
    function exposed(n){
      let best=-Infinity, at, radius;
      for(let i=0;i<hand.a.length;i++)for(const v of [hand.a[i],hand.b[i]]){
        const a=v.dot(n)+hand.r[i];
        if(a>best){best=a;at=v;radius=hand.r[i];}
      }
      probe(at.clone().addScaledVector(n,radius+BALL_R+.0005));
    }
    for(const lift of [aim.y,.96,1.38,2.1]){
      const n=aim.clone().setY(lift).normalize();
      exposed(n);
      for(const i of [0,3,11,14,15,18]){
        probe(hand.b[i].clone().addScaledVector(n,BALL_R+hand.r[i]+.0005));
      }
      if(!K.fist)probe(w[j+2].clone().addScaledVector(n,BALL_R+.034*c.scale+.0005));
      if(best>.948)break;
    }
    if(K.fist && best<.95){
      const fore=w[j+2].clone().sub(w[j+1]).normalize();
      const across=aim.clone().addScaledVector(fore,-aim.dot(fore)).normalize();
      for(const n of [across,across.clone().lerp(aim,.33).normalize()]){
        exposed(n);
        for(const i of [0,1,2,3,11,14,15,16,17,18]){
          probe(hand.b[i].clone().addScaledVector(n,BALL_R+hand.r[i]+.0005));
        }
      }
    }
    if(!surface){
      const undo=roll.invert();
      for(let i=j+2;i<=j+5;i++){
        if(i>j+2)w[i].sub(w[j+2]).applyQuaternion(undo).add(w[j+2]);
        c.wq[i].premultiply(undo);
      }
      return;
    }
    c.slideCentre=V().copy(surface).lerp(target,blend);
    const delta=V().subVectors(target,surface).multiplyScalar(blend);
    const from=V().subVectors(w[j+2],w[j]);
    const y=clamp(from.y+delta.y,-from.length(),from.length());
    const to=from.clone().setY(0).setLength(Math.sqrt(Math.max(0,from.lengthSq()-y*y))).setY(y);
    const q=Q().setFromUnitVectors(from.clone().normalize(),to.clone().normalize());
    // Keep the fingers flat. Only the upper arm and forearm rotate.
    // Carry the horizontal remainder with the slide, never lift the hips.
    const change=to.sub(from);
    for(let i=j;i<j+2;i++){
      w[i+1].sub(w[j]).applyQuaternion(q).add(w[j]);
      c.wq[i].premultiply(q);
    }
    for(let i=j+3;i<=j+5;i++)w[i].add(change);
    delta.sub(change).setY(0);
    for(const v of w)v.add(delta);
    if(blend>.80){
      e.pos=target;
      const face=touchBall(target,c,e,BALL_R);
      delta.subVectors(target,face).clampLength(0,.10).multiplyScalar(ss(.8,1,blend));
      if(!K.fist){
        // Re-evaluate the curled fingertips after banking the wrist.
        c.curl();
        feel(c.u.uFg.value,k*5,c.bind[9],c.pts[k]);
        const h=c.handPieces(k);
        const bottom=Math.min(...h.a.map((v,i)=>Math.min(v.y,h.b[i].y)-h.r[i]));
        delta.y=Math.max(delta.y,.0006-bottom);
      }
      if(delta.lengthSq()>1e-8){
        // Keep the elbow below the shoulder as the knuckles lift.
        for(let i=j;i<=j+5;i++)w[i].y+=delta.y;
        delta.y=0;
        for(const v of w)v.add(delta);
      }
    }
  }
  fitInstep({j,d,point},aim){
    const blend=ss(-.105,-.012,d)*(1-ss(.03,.105,d));
    if(!blend)return;
    const c=this.c, w=c.wp, other=j===22?26:22;
    this.saveReach();
    const n=c.shoeNormal.lerp(aim,blend).normalize();
    const toe=V().subVectors(w[j+1],w[j]);
    if(toe.dot(n)<0){
      const across=toe.clone().addScaledVector(n,-toe.dot(n)).normalize();
      c.wq[j].premultiply(Q().setFromUnitVectors(toe.clone().normalize(),across));
      toe.copy(across).multiplyScalar(w[j+1].distanceTo(w[j]));
    }
    const ankle=V().copy(point).addScaledVector(n,-BALL_R-.045*c.scale-.0005).sub(toe);
    ankle.y=Math.max(ankle.y,.105*c.scale);
    ankle.lerp(w[j],1-blend);
    const pole=V().subVectors(w[j-1],w[j-2]);
    this.bend(j-2,j-1,j,ankle,pole);
    this.one(j+1);
    const offset=ankle.sub(w[j]).clampLength(0,.12);
    if(offset.lengthSq()>1e-9){
      const support=w[other].clone(), knee=V().subVectors(w[other-1],w[other-2]);
      for(const v of w)v.add(offset);
      this.bend(other-2,other-1,other,support,knee);
      this.one(other+1);
    }
    // A toe at the right height can still require impossible ankle
    // flexion. Keep the contact fixed as the lifted foot points down.
    const contact=w[j+1].clone(), tangent=V();
    for(let i=0;i<8;i++){
      fitAnkle(c,j-2);
      tangent.subVectors(w[j+1],w[j]).normalize();
      // A pitched boot can touch first at the instep. Move the point of
      // support around the toe cap instead of letting it cut into the ball.
      const dot=tangent.dot(n);
      if(dot<0){
        n.addScaledVector(tangent,-dot).normalize();
        contact.copy(point).addScaledVector(n,-BALL_R-.045*c.scale-.0005);
      }
      const gap=V().subVectors(contact,w[j+1]);
      if(gap.lengthSq()<1e-10)break;
      this.bend(j-2,j-1,j,gap.add(w[j]),pole);
      this.one(j+1);
    }
    // With a steep knee angle the shin can still be in the return path.
    // Open that knee about the hip-to-ankle axis without moving the toe.
    const line=V().subVectors(w[j],w[j-2]).normalize();
    const shin=V().subVectors(w[j-1],w[j]), ball=V().subVectors(point,w[j]);
    const test=V();
    const space=angle=>{
      test.copy(shin).applyAxisAngle(line,angle);
      const u=clamp(test.dot(ball)/test.lengthSq(),0,1);
      return test.multiplyScalar(u).distanceTo(ball);
    };
    const limit=BALL_R+.05*c.scale+.001;
    // Find the smallest turn that keeps the shin out of the return,
    // even on a low cross-body save. Keep the shoe and the hip fixed.
    let best=space(0), angle=0;
    for(let i=1;i<=16 && best<limit;i++)for(const sign of [-1,1]){
      const a=i*.06*sign, distance=space(a);
      if(distance>best){best=distance;angle=a;}
    }
    if(angle && best>=limit){
      let lo=0,hi=angle;
      for(let i=0;i<7;i++){
        const mid=(lo+hi)*.5;
        if(space(mid)<limit)lo=mid;else hi=mid;
      }
      angle=hi;
    }
    if(angle){
      const q=Q().setFromAxisAngle(line,angle*blend);
      w[j-1].sub(w[j]).applyQuaternion(q).add(w[j]);
      c.wq[j-2].premultiply(q);
      c.wq[j-1].premultiply(q);
    }
  }
  // The wrap and fist must move as a unit. Clamp the two forearms
  // against one shared orientation, never force a thumb through its
  // opposite palm. Translate the whole arm by the small pivot offset.
  turnGrip(rot,mid){
    const c=this.c,w=c.wp;
    for(const j of [7,14]){
      const offset=w[j+2].clone().sub(mid).applyQuaternion(rot).add(mid).sub(w[j+2]);
      w[j].add(offset);
      w[j+1].add(offset);
      for(let i=j+2;i<=j+5;i++) {
        w[i].sub(mid).applyQuaternion(rot).add(mid);
        c.wq[i].premultiply(rot);
      }
    }
  }
  // A two-arm dig comes together with the elbows below the plane
  // through both shoulders and the grip. Roll each elbow around the
  // shoulder-to-wrist line, keeping both bone lengths and the wrapped
  // fingers. Leave the ball contact pose to the surface solver.
  alignPass(u){
    const c=this.c,w=c.wp;
    const forward=V().addVectors(w[9],w[16]).sub(w[7]).sub(w[14]).normalize();
    const across=V().subVectors(w[7],w[14]);
    across.addScaledVector(forward,-across.dot(forward)).normalize();
    if(across.lengthSq()<.5)return;
    const down=V().crossVectors(across,forward).normalize();
    const mid=V().lerpVectors(w[7],w[14],.5);
    const dir=V(),goal=V(),axis=V(),q=Q(),test=V();
    for(const j of [7,14]){
      const h=j+2,sd=j===7?1:-1;
      axis.subVectors(w[h],w[j]).normalize();
      dir.subVectors(w[j+1],w[j]);
      dir.addScaledVector(axis,-dir.dot(axis));
      goal.copy(down).addScaledVector(across,-sd*.095);
      goal.addScaledVector(axis,-goal.dot(axis));
      const a=Math.atan2(test.crossVectors(dir,goal).dot(axis),dir.dot(goal));
      const elbow=w[j+1].clone();
      for(let arc=u*a;Math.abs(arc)>.005;arc*=.65){
        q.setFromAxisAngle(axis,arc);
        w[j+1].subVectors(elbow,w[j]).applyQuaternion(q).add(w[j]);
        // On the way up from a dive both elbows can swivel into the
        // jersey from opposite sides. Back off each arc independently
        // while the two wrists keep their grip and contact position.
        if(w[j+1].y>.045*c.scale && test.subVectors(w[j+1],mid).dot(across)*sd>.041*c.scale &&
            this.armsClear(j)){
          c.wq[j].premultiply(q);
          c.wq[j+1].premultiply(q);
          break;
        }
        w[j+1].copy(elbow);
      }
    }
    this.settleGrip(35);
    c.clearPlatform();
  }
  // A pass can enter the bank from an asymmetric running pose. The
  // last arm to arrive must not take all of the angle at its wrist.
  // Keep the fingers rigidly joined. Share the correction between a
  // roll of the grip and an elbow swivel about each shoulder-wrist axis.
  supportGrip(){
    const c=this.c,w=c.wp,q=c.wq;
    const local=V(),inv=Q(),angle=43*D2R,co=Math.cos(angle);
    const side=Math.sin(29*D2R),inside=-Math.sin(18*D2R);
    const measure=(h,turn)=>{
      inv.copy(q[h]);
      if(turn)inv.premultiply(turn);
      local.subVectors(w[h],w[h-1]).normalize().applyQuaternion(inv.normalize().invert());
      return local.x*(h===9?1:-1)<co || local.z>side || local.z<inside;
    };
    const safe=h=>{
      measure(h);
      return local.x*(h===9?1:-1)>Math.cos(47.25*D2R) &&
        local.z<Math.sin(31*D2R) && local.z>-Math.sin(19.95*D2R);
    };
    if(safe(9)&&safe(16))return;
    this.saveReach();
    const mid=V().lerpVectors(w[9],w[16],.5);
    const rot=Q(),swing=Q(),target=V(),axis=V(),arm=V(),pole=V(),test=V(),world=Q();
    const desired=h=>{
      const z=clamp(local.z,inside,side);
      const yMax=Math.sqrt(1-co*co-z*z),y=clamp(local.y,-yMax,yMax);
      return target.set((h===9?1:-1)*Math.sqrt(1-y*y-z*z),y,z);
    };
    // Alternating projections solve the pair together. If the two
    // cones are disjoint, bring each elbow closer to its own plane.
    for(let pass=0;pass<6;pass++){
      let clear=true;
      for(const h of pass%2 ? [16,9] : [9,16]){
        if(!measure(h,rot))continue;
        clear=false;
        swing.setFromUnitVectors(desired(h),local).premultiply(world.copy(inv).invert()).multiply(inv);
        rot.premultiply(swing);
      }
      if(clear)break;
      for(const j of [7,14]){
        const h=j+2;
        measure(h,rot);
        if(local.x*(h===9?1:-1)>Math.cos(37*D2R) && local.z<.42 && local.z>-.27)continue;
        axis.subVectors(w[h],w[j]).normalize();
        arm.subVectors(w[h],w[j+1]).normalize();
        pole.set(h===9?1:-1,0,0).applyQuaternion(inv.invert());
        arm.addScaledVector(axis,-arm.dot(axis));
        pole.addScaledVector(axis,-pole.dot(axis));
        const a=Math.atan2(test.crossVectors(arm,pole).dot(axis),arm.dot(pole));
        const elbow=w[j+1].clone();
        for(let r=clamp(a,-.28,.28);Math.abs(r)>.004;r*=.5){
          swing.setFromAxisAngle(axis,r);
          w[j+1].subVectors(elbow,w[j]).applyQuaternion(swing).add(w[j]);
          if(w[j+1].y>.046*c.scale && this.armsClear(j)){
            q[j].premultiply(swing);
            q[j+1].premultiply(swing);
            break;
          }
          w[j+1].copy(elbow);
        }
      }
    }
    this.turnGrip(rot.normalize(),mid);
    // During the last step towards the ball the wrists can meet before
    // both elbows have cleared the hips. Yield a few degrees of the
    // wrap at the wrist instead of levering the shoulder out of place.
    let adjust=false;
    for(const j of [7,14])if(!safe(j+2) && braceWrist(c,j,43,30))adjust=true;
    if(adjust){
      fitWrist(c,7);
      fitWrist(c,14);
      c.clearGrip(0,true,true);
    }
    if(!this.armsClear()){
      // At an armhole the nearest normal may switch from a fold to the
      // strap. Search for the smallest common clearance instead of
      // pushing one shoulder back and forth across that seam.
      let found=false;
      const shift=delta=>{
        for(const j of [7,14])for(let i=j;i<=j+5;i++)w[i].add(delta);
      };
      for(const d of [.003,.006,.012,.019,.029,.041]){
        for(const [x,y,z] of [[0,0,1],[1,0,0],[-1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[1,0,1],[-1,0,1]]){
          test.set(x,y,z).setLength(d*c.scale).applyQuaternion(q[3]);
          // The cloth also tracks both shoulder roots. Probe the
          // actual pose, including the moved seams.
          shift(test);
          if(this.armsClear()){found=true;break;}
          shift(test.negate());
        }
        if(found)break;
      }
      if(!found)c.clearPlatform();
    }
  }
  settleGrip(deg=37){
    const c=this.c, w=c.wp;
    const limit=deg*D2R, threshold=Math.cos(limit);
    const rot=Q(), axis=V(), palm=V(), turn=Q();
    for(let pass=0;pass<4;pass++){
      let ok=true;
      for(const h of [9,16]){
        axis.subVectors(w[h],w[h-1]).normalize();
        palm.set(h===9?1:-1,0,0).applyQuaternion(c.wq[h]).applyQuaternion(rot);
        if(axis.dot(palm)>=threshold)continue;
        const angle=axis.angleTo(palm);
        turn.setFromUnitVectors(palm,axis).slerp(ONE,limit/angle);
        rot.premultiply(turn);
        ok=false;
      }
      if(ok)break;
    }
    if(rot.w>.99999999)return;
    if(fitWrist(c,7,rot)||fitWrist(c,14,rot)){
      // Use the largest shared correction the more constrained wrist
      // allows. Never rotate one hand away from the other.
      let lo=0,hi=1;
      for(let i=0;i<7;i++){
        const f=.5*(lo+hi);
        turn.copy(ONE).slerp(rot,f);
        if(fitWrist(c,7,turn)||fitWrist(c,14,turn))hi=f;else lo=f;
      }
      if(!lo)return false;
      rot.slerp(ONE,1-lo);
    }
    const mid=V().lerpVectors(w[9],w[16],.5);
    // Turning the joined hands translates the two arms in opposite
    // directions. A shared push cannot fix a pinch on both sides.
    // Limit the turn before moving either arm, keeping the grip closed.
    const offset=V();
    const clear=q=>{
      for(const j of [7,14]){
        offset.subVectors(w[j+2],mid).applyQuaternion(q).add(mid).sub(w[j+2]);
        if(!this.armsClear(j,offset))return false;
      }
      return true;
    };
    if(!clear(rot) && this.armsClear()){
      let lo=0,hi=1;
      for(let i=0;i<7;i++){
        const f=(lo+hi)*.5;
        if(clear(turn.copy(ONE).slerp(rot,f)))lo=f;else hi=f;
      }
      if(!lo)return false;
      rot.slerp(ONE,1-lo);
    }
    this.turnGrip(rot,mid);
    return true;
  }
  divePlatform(point, d, strength) {
    const c=this.c, w=c.wp, p=this.p;
    const aim=this.passImpulse(point,d);
    const blend=ss(-.122,-.012,d)*(1-ss(.034,.125,d))*ss(.34,.99,strength)*ss(.75,.98,c.joined);
    if(!blend)return;
    // Account for the remaining slide without dragging a wrist ahead of
    // its shoulder. Keep the grip, the length of both arms and the legs.
    const target=V().copy(point);
    if(d<0)target.addScaledVector(V(p.vx,0,p.vz),d);
    if(aim) {
      // Tip the joined hands back towards the source of the incoming
      // ball. On a retreat the arm can be nearly vertical, with the
      // usable face on the side of the clasp rather than the sleeve.
      this.saveReach();
      const along=V().addVectors(w[9],w[16]).sub(w[8]).sub(w[15]).normalize();
      const flat=along.clone().addScaledVector(aim,-along.dot(aim));
      const mid=V().lerpVectors(w[9],w[16],.5);
      const roll=Q().setFromUnitVectors(along,flat.normalize());
      const rot=Q().slerp(roll,Math.min(.92,.54/(roll.angleTo(ONE)||1))*blend);
      const palm=V(),fore=V(), cos=Math.cos(47*D2R);
      const safe=()=>{
        for(const h of [9,16]){
          fore.subVectors(w[h],w[h-1]).normalize();
          palm.set(h===9?1:-1,0,0).applyQuaternion(c.wq[h]).applyQuaternion(rot);
          if(fore.dot(palm)<cos || fitWrist(c,h-2,rot))return false;
          palm.set(0,0,1).applyQuaternion(c.wq[h]).applyQuaternion(rot);
          if(Math.abs(fore.dot(palm))>Math.sin(30*D2R))return false;
        }
        return true;
      };
      if(!safe()){
        const full=rot.clone();
        let lo=0,hi=1;
        for(let i=0;i<9;i++){
          const t=(lo+hi)*.5;
          rot.identity().slerp(full,t);
          if(safe())lo=t;else hi=t;
        }
        rot.identity().slerp(full,lo);
      }
      this.turnGrip(rot,mid);
    }
    const reach=aim ? .29 : .19;
    const delta=this.diveOffset(target,aim,reach).multiplyScalar(blend);
    // The best contact facet can move from one sleeve to a thumb and
    // back on successive frames of the chase. Aim for the shared wrist
    // centre first. Resolve the exact skin normal at the actual touch.
    if(aim && d<-.004){
      const fore=V().lerpVectors(w[9],w[16],.5);
      const track=target.clone().sub(fore).addScaledVector(aim,-(BALL_R+.034*c.scale));
      track.clampLength(0,reach).multiplyScalar(blend);
      delta.lerp(track,ss(.004,.023,-d));
    }
    if(!aim && delta.lengthSq()<1e-10)return;
    this.saveReach();
    const from=V().subVectors(w[3],w[0]);
    const dest=from.clone().add(delta);
    const turn=Q().setFromUnitVectors(from.clone().normalize(),dest.clone().normalize());
    const slide=dest.sub(from.applyQuaternion(turn));
    // Hinge below the collar. The shoulders, elbows and wrists must
    // travel together or the fitted grip reverses on the next frame.
    for(let i=1;i<3;i++) {
      w[i].sub(w[0]).applyQuaternion(turn).add(w[0]).add(slide);
      c.wq[i].premultiply(turn);
    }
    for(let i=3;i<20;i++)w[i].add(delta);
    w[0].add(slide);
    const wrist=w[9].clone();
    c.clearPlatform();
    const away=wrist.sub(w[9]);
    for(let i=0;i<20;i++)w[i].add(away);
    slide.add(away);
    if(aim){
      // Keep the eyes on the contact as the shoulders bank into the pass.
      const sight=Z.clone().applyQuaternion(c.wq[5]);
      const gaze=Q().setFromUnitVectors(sight,target.clone().sub(w[5]).normalize());
      c.wq[5].premultiply(Q().slerp(gaze,blend*Math.min(.68,.48/(gaze.angleTo(ONE)||1))));
    }
    c.fkFrom(28);
    for(let i=20;i<28;i++)w[i].add(slide);
    for(const f of this.feet) {
      const end=w[f.ft].clone();
      end.y-=slide.y;
      this.bend(f.th,f.sh,f.ft,end,null,1,f);
      this.one(f.toe);
    }
  }
  // Compare the actual exposed contact surfaces, including the other
  // arm and the folded fingers. A ball touching the outside of an elbow
  // can have zero gap and still be facing the baseline.
  diveOffset(target,aim,reach) {
    const c=this.c,w=c.wp,e={p:this.p,type:'recv',pos:target,style:'dive'};
    let surface=touchBall(target,c,e,BALL_R);
    if(aim) {
      const score=b=>b.normal ? b.normal.dot(aim)-1.1*target.distanceToSquared(b)-.10*target.distanceTo(b)
        -1.5*Math.max(0,.34-b.normal.y)-1.1*Math.max(0,.32+b.normal.z*this.p.s) : -2;
      let best=score(surface);
      const probe=pos=>{
        if(pos.distanceToSquared(target)>(reach+.045)**2)return;
        e.pos=pos;
        const b=touchBall(pos,c,e,BALL_R);
        if(!b.normal || target.distanceToSquared(b)>reach*reach || b.normal.y<.12)return;
        if(score(b)<=best)return;
        // Rolling from a sleeve onto the thumb can change the closest
        // capsule. Score the normal where the ball actually settles.
        e.pos=b;
        const settled=touchBall(b,c,e,BALL_R);
        if(!settled.normal||target.distanceToSquared(settled)>reach*reach)return;
        const merit=score(settled);
        if(merit>best){surface=settled;best=merit;}
      };
      const radius=BALL_R+.034*c.scale+.0005;
      const side=aim.clone().setY(.21).normalize();
      const high=aim.clone().setY(.98).normalize();
      for(const j of [8,15]){
        const wrist=w[j+1],tangent=V().subVectors(wrist,w[j]).normalize();
        const across=aim.clone().addScaledVector(tangent,-aim.dot(tangent)).normalize();
        for(const n of [across,aim]){
          if(n.y<.05)continue;
          for(const u of [-.12,-.075,-.045,0,.05]){
            probe(wrist.clone().addScaledVector(tangent,u*c.scale).addScaledVector(n,radius));
          }
        }
        // On a very low scoop the ball can graze the thumb side of
        // the fist. Check both edges of the palm as well as the knuckles.
        const hand=c.handPieces(j===8?0:1);
        for(const n of [aim,high,side])for(const i of [0,1,2,3,4,7,12,13,15,18]){
          probe(hand.b[i].clone().addScaledVector(n,BALL_R+hand.r[i]+.0005));
        }
      }
    }
    return V().subVectors(target,surface).clampLength(0,reach);
  }
  linePass(judge,point,t,pass,original) {
    const c=this.c,p=this.p;
    // A line call can change on the last beat. Sink into a split step,
    // turn towards the projected landing and keep the platform short
    // until the player actually commits to the pass.
    const left=judge.tc-t;
    const prep=ss(0,Math.max(.04,judge.tc-judge.start-.02),t-judge.start);
    const w=prep*(1-ss(.036,.17,-left));
    const dir=judge.dir;
    const side=V(dir.z,0,-dir.x);
    const across=V().subVectors(c.wp[7],c.wp[14]).setY(0).normalize();
    const turn=Q().setFromAxisAngle(Y,w*Math.atan2(across.z*side.x-across.x*side.z,across.dot(side)));
    const back=pass?0:.064+.18*ss(-.034,.06,-left);
    if (!w) return;
    const hip=V().copy(point).addScaledVector(dir,-.69-back).setY(.46*c.scale);
    const old=c.wp[0].clone();
    hip.lerp(old,1-w);
    for(let j=0;j<40;j++){
      c.wp[j].sub(old).applyQuaternion(turn).add(hip);
      c.wq[j].premultiply(turn);
    }
    const arms=this.Lua+this.Lfa;
    const mid=V().addVectors(c.wp[7],c.wp[14]).multiplyScalar(.5);
    // Fold at the hips. The leading knee stays flexed, head up.
    const current=mid.clone().sub(hip).normalize();
    const lean=dir.clone().multiplyScalar(.76).setY(.65).normalize();
    const pitch=Q().slerp(Q().setFromUnitVectors(current,lean),w);
    const neck=Q().slerp(pitch.clone().invert(),.75);
    for(let j=1;j<40;j++) {
      if(j>=20 && j<28)continue;
      c.wp[j].sub(hip).applyQuaternion(pitch).add(hip);
      c.wq[j].premultiply(pitch);
    }
    c.wq[4].premultiply(neck);
    this.one(5);
    c.fkFrom(28);
    mid.addVectors(c.wp[7],c.wp[14]).multiplyScalar(.5);
    const wrist=mid.clone().addScaledVector(dir,.931*arms);
    wrist.y-=.139;
    for(const j of [7,14]){
      const pole=side.clone().multiplyScalar(j===7?.3:-.3).setY(-1);
      this.bend(j,j+1,j+2,wrist.clone().addScaledVector(side,j===7?.026:-.026),null,w,{dir:pole});
    }
    // This late draw pass happens after fingers(). Fit the receiving
    // grip now, so the old open fingers cannot push the wrists apart.
    const before=this.beforeReach, target=this.fgt;
    before.grip=true;
    before.joined=c.joined;
    before.fg??=c.fg.map(v=>v.clone());
    this.fgt=null;
    this.clasp(w,'plat');
    this.fgt=target;
    c.joined=Math.max(c.joined||0,w);
    c.fg.forEach((v,i)=>{
      before.fg[i].copy(v);
      const [x,y,z]=(i<5?HANDS.pwrap:HANDS.pfist).g[i%5];
      v.set(lerp(v.x,x,w),lerp(v.y,y,w),lerp(v.z,z||0,w),v.w*(1-w));
    });
    const grip=c.gripGap;
    c.clearGrip(0,true,true);
    c.gripGap=grip;
    const surface=touchBall(point,c,{p,type:'recv',pos:point,style:'plat'},BALL_R);
    const delta=V().subVectors(point,surface).addScaledVector(dir,-back).clampLength(0,.35).multiplyScalar(w);
    // Lower the platform under an unplayed line ball so even the
    // fingertips clear the descending ball as it goes past.
    if(judge.near && !pass) delta.y-=.06*w;
    for(const q of c.wp)q.add(delta);
    hip.add(delta);
    for(const f of this.feet) {
      const ankle=hip.clone().addScaledVector(side,.30*f.side).addScaledVector(dir,.10*f.side);
      ankle.y=this.ank;
      this.bend(f.th,f.sh,f.ft,ankle.lerp(original[f.ft],1-w),null,1,{dir:dir.clone().addScaledVector(side,.36*f.side)});
      c.wq[f.ft].slerp(Q().setFromAxisAngle(Y,Math.atan2(dir.x,dir.z)+f.side*.20),w);
      this.one(f.toe);
    }
  }

  // an arm that comes through faster than the eye can follow is drawn as strokes along its way (how long they are follows from how fast it really is)
  // Brake before reversing a gesture. Keep the solved hand orientation and
  // Straighten the elbow through the final reach, with the wrist on the
  // same line and the measured upper arm and forearm lengths unchanged.
  extendReach(K) {
    if (!K?.p || K.tip || K.w < .25 || !['dive', 'slide', 'hit'].includes(K.k)) return;
    const c = this.c, weight = ss(.25, 1, K.w);
    for (const hand of K.h) {
      const a = hand === 'L' ? 7 : 14;
      const shoulder = c.wp[a], elbow = c.wp[a+1], wrist = c.wp[a+2];
      const length = shoulder.distanceTo(elbow) + elbow.distanceTo(wrist);
      const dir = V().subVectors(wrist, shoulder);
      const extra = Math.min(K.k === 'hit' ? .065 : .08, .994 * length - dir.length());
      if (extra < .001) continue;
      const target = dir.setLength(extra * weight).add(wrist);
      if (K.k !== 'hit') target.y = Math.max(.055, target.y);
      this.bend(a, a+1, a+2, target, null, 1, {dir: V().subVectors(elbow, shoulder)});
      for (let j = a+3; j <= a+5; j++) this.one(j);
    }
  }
  // restore segment lengths, even when the collision solver has moved the wrist.
  // Use the curled fingers, not a sphere around the wrist. A soft touch
  // compresses the ball a few millimetres. Keep the elbow on its current side.
  palmContact(K, carry = 0) {
    if (!K?.p || K.w < .45 || (K.k !== 'hit' && K.k !== 'slide')) return;
    const c = this.c, k = K.h === 'L' ? 0 : 1, h = k ? 16 : 9;
    const pieces = c.handPieces(k), axis = V(), delta = V(), normal = V();
    let gap = Infinity;
    for (let i = 0; i < pieces.a.length; i++) {
      axis.subVectors(pieces.b[i], pieces.a[i]);
      delta.subVectors(pieces.a[i], K.p);
      delta.addScaledVector(axis, clamp(-delta.dot(axis) / (axis.lengthSq() || 1), 0, 1));
      const d = delta.length() - pieces.r[i] - .105;
      if (d < gap) { gap = d; normal.copy(delta); }
    }
    if (carry) {
      if (gap>.0005) {
        normal.setLength(-Math.min(gap-.0005,.060)*carry*ss(.50,1,K.w));
        for (const point of c.wp) point.add(normal);
      }
      return;
    }
    if (gap >= -.008 && gap <= .006) return;
    const offset = clamp((gap > 0 ? .006 : -.008) - gap, -.26, .055) * ss(.45, 1, K.w);
    const target = normal.setLength(offset).add(c.wp[h]);
    const pole = this.hd[k ? -1 : 1].pole || V().subVectors(c.wp[h - 1], c.wp[h - 2]);
    this.bend(h - 2, h - 1, h, target, pole);
    for (let j = 1; j <= 3; j++) this.one(h + j);
  }
  pancake() {
    const c = this.c, s = this.s, forward = V(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    // Keep the thigh length fixed and swing the trailing knee above the floor.
    for (const hip of [20, 24]) {
      const origin = c.wp[hip], knee = c.wp[hip+1], dy = .063*s - origin.y;
      if (knee.y >= .063*s) continue;
      const old = knee.clone().sub(origin), leg = old.length();
      const next = old.clone().setY(0).setLength(Math.sqrt(Math.max(0, leg*leg - dy*dy))).setY(dy);
      const turn = Q().setFromUnitVectors(old.normalize(), next.normalize());
      c.wq[hip].premultiply(turn);
      for (let j=hip+1; j<=hip+3; j++) c.wp[j].sub(origin).applyQuaternion(turn).add(origin);
      c.wq[hip+1].premultiply(turn);
    }
    // The back of the flat hand receives the ball. Keep the other palm
    // out to the side to absorb the landing, including after the ball leaves.
    for (const sd of [1,-1]) {
      const h = sd > 0 ? 9 : 16, hand = c.wp[h];
      const low = 1 - ss(.10, .23, hand.y/s);
      if (!low) continue;
      if (!this.S.ik?.fist || !this.S.ik.h.includes(sd>0?'L':'R')) this.setHand(sd, forward, V(0,-1,0), low, 0);
      const pieces = c.handPieces(sd > 0 ? 0 : 1);
      let min = hand.y - .024*s;
      for (let i=0; i<pieces.a.length; i++) min = Math.min(min, Math.min(pieces.a[i].y,pieces.b[i].y) - pieces.r[i]);
      if (min < .004) c.shift(h-2, V(0,.004-min,0));
    }
  }
  // A save travels on the knuckles or on the back of an open hand.
  // The wrist extends only as the heel of the hand takes body weight.
  slidePalm(K,d){
    const c=this.c,j=K.h==='R'?14:7;
    if(!Number.isFinite(d))return;
    // An arriving flat hand is already aimed at the ball. Once the
    // impact is over, roll off the fingertips and transfer to the heel.
    if(d<=.016)return;
    const u=ss(.020,.185,d);
    const down=1-ss(.060,.17,c.wp[j+2].y/c.scale);
    carryPalm(c,j,14);
    braceWrist(c,j,23+11*down+u*(7+9*down),12+4*u);
  }
  // At the end of a dive, split the platform into two supports.
  // A sliding hand is also the landing support. The floor can move it
  // after contact IK ran. Use the last visible wrist relative to its own
  // shoulder, including the frame when the hand releases the platform.
  landArms(dt,K,support) {
    const c=this.c, w=c.wp;
    const landing=support||K?.k==='slide'||K?.k==='dive';
    const history=this.floorArms??=[7,14].map(j=>({
      pos:V().subVectors(w[j+2],w[j]),vel:V(),delta:V()
    }));
    const linked=K?.k==='dive' && K.h==='LR' && c.joined>.38;
    const span=linked ? V().subVectors(w[9],w[16]) : null;
    let moved=false;
    for(const k of [0,1]){
      const j=k?14:7,h=history[k],delta=h.delta.subVectors(w[j+2],w[j]).sub(h.pos);
      if(dt<=0 || dt>.1 || delta.lengthSq()<1e-10)continue;
      const reverse=h.vel.lengthSq()>=6.4e-9 && delta.dot(h.vel)<-.54*delta.length()*h.vel.length();
      if(reverse){
        // If the shoulder is falling past a planted hand, roll
        // forward on that palm rather than pushing it into the floor.
        const floor=Math.max(0,Math.min(w[j+2].y,.055*c.scale)-w[j].y-h.pos.y);
        const palm=Math.max(0,Math.min(w[j+2].y,.135*c.scale)-w[j].y-h.pos.y);
        delta.negate();
        if(palm>0){
          delta.y+=floor;
          const across=V().copy(h.vel).setY(0);
          if(across.lengthSq()>1e-6)delta.addScaledVector(across.normalize(),Math.min(.10,palm*1.4));
        }
      }else if(K?.k==='slide' && K.w<.25 && this.p.act.tc>this.m.t && delta.y < -7.5*dt){
        // Ease the downward reach with the shoulders before contact.
        delta.multiplyScalar(7.5*dt/-delta.y-1);
      }else if(!K && !support && this.p.act.k==='ready' && delta.length()>5*dt){
        // A covering player may abort a slide as a teammate takes it.
        // Come back from the last visible wrist, not the unused floor pose.
        delta.multiplyScalar(5*dt/delta.length()-1);
      }else continue;
      this.saveReach();
      c.shift(j,delta);
      moved=true;
    }
    // Recheck support after the elbow turns. Only separate fingers
    // once the joined forearms are actually opening into two palms.
    const release=c.joined>.02 && c.joined<=.38;
    const blocked=!this.armsClear();
    if(moved || release || blocked){
      this.saveReach();
      // The forearms share one platform. Once the fingers close,
      // move the pair clear of the kit together. Independently
      // turning an elbow here can pry open the opposite thumb.
      if(blocked && !moved && !linked)c.clearChest();
      if(moved || blocked)this.braceLanding();
      if(linked && moved){
        span.sub(w[9]).add(w[16]).multiplyScalar(.5);
        for(const j of [7,14]){
          for(let b=j;b<=j+5;b++)w[b].add(span);
          span.negate();
        }
      }
      if(release){
        const grip=c.gripGap;
        c.clearGrip(dt,true,true);
        c.gripGap=grip;
      }
      if(!this.armsClear()){
        c.clearPlatform();
        // The forearms can be on opposite sides of the shirt in
        // a one-handed slide. Let the free elbow swivel separately
        // if pushing both arms together could not clear the fabric.
        if(c.joined<.02 && !this.armsClear()){
          c.clearChest();
          this.braceLanding();
          if(!this.armsClear())c.clearPlatform();
        }
      }
    }
    for(const k of [0,1]){
      const j=k?14:7,h=history[k];
      h.delta.subVectors(w[j+2],w[j]);
      h.vel.subVectors(h.delta,h.pos);
      h.pos.copy(h.delta);
    }
    // When a teammate gets the ball, the covering player can abort a
    // slide. Both wrist solvers must inherit the visible return stroke
    // while the floor correction is still braking it.
    const returning=!K && !support && this.p.act.k==='ready';
    const reaching=K?.k==='slide' && K.w<.25 && this.p.act.tc>this.m.t;
    if(this.S.missedDig || moved && (reaching || returning)) {
      for(const k of [0,1]){
        const track=this.wristHistory?.[k?14:7];
        if(!track)continue;
        track.p.copy(history[k].pos);
        track.d.copy(history[k].vel);
        if(this.finalArms && !this.S.missedDig){
          const h=this.finalArms[k],j=k?14:7;
          h.position.copy(track.p);h.velocity.copy(track.d);
          h.pole.subVectors(w[j+1],w[j]);
        }
      }
    }
    if(!landing&&!moved)this.floorArms=null;
  }
  braceLanding() {
    const c=this.c, w=c.wp, q=c.wq, s=c.scale;
    // Keep the spine, shoulders and head above the contact plane
    // during the inverted part of a roll. The airborne feet can follow.
    if(w[5].y<.29*s || w[3].y<.12*s){
      const head=V(0,.122*c.headFit,-.002).applyQuaternion(q[5]);
      const lift=Math.max(.101*s-w[3].y,.065*s-Math.min(w[7].y,w[14].y),
        (.116-head.y)*s-w[5].y);
      if(lift>0){
        this.saveReach();
        for(let j=0;j<40;j++)w[j].y+=lift;
      }
    }
    if(Math.min(w[9].y,w[16].y)>.21*s && Math.min(w[8].y,w[15].y,w[21].y,w[25].y)>.07*s)return;
    const K=this.S.ik, joined=c.joined>.38;
    // When a knee or elbow folds below its support plane, keep both
    // bone lengths. First swivel about the line between the two ends.
    const rest=(a,pad)=>{
      const start=w[a], joint=w[a+1], end=w[a+2];
      if(joint.y>=pad)return;
      this.saveReach();
      const axis=V().subVectors(end,start).normalize();
      const pole=V().subVectors(joint,start), along=pole.dot(axis);
      const centre=start.y+axis.y*along;
      pole.addScaledVector(axis,-along);
      const tangent=V().crossVectors(axis,pole);
      const peak=Math.atan2(tangent.y,pole.y);
      const limit=Math.acos(clamp((pad-centre)/(Math.hypot(pole.y,tangent.y)||1),-1,1));
      const turn=Q().setFromAxisAngle(axis,peak-Math.sign(peak)*limit);
      joint.sub(start).applyQuaternion(turn).add(start);
      q[a].premultiply(turn);
      q[a+1].premultiply(turn);
      // A straight limb has no room to swivel. Let the free end rise.
      if(joint.y<pad-.0001){
        const v=V().subVectors(joint,start), dy=pad-start.y;
        const next=v.clone().setY(0).setLength(Math.sqrt(Math.max(0,v.lengthSq()-dy*dy))).setY(dy);
        turn.setFromUnitVectors(v.normalize(),next.normalize());
        q[a].premultiply(turn);
        const delta=v.subVectors(joint,start).applyQuaternion(turn).add(start).sub(joint);
        for(let i=a+1;i<=a+(a<20?5:3);i++)w[i].add(delta);
      }
    };
    const clearance=k=>{
      c.curl();
      feel(c.u.uFg.value,k*5,c.bind[9],c.pts[k]);
      const pieces=c.handPieces(k);
      let min=w[k?16:9].y-.024*s;
      for(let i=0;i<pieces.a.length;i++)min=Math.min(min,Math.min(pieces.a[i].y,pieces.b[i].y)-pieces.r[i]);
      return Math.max(0,.002-min);
    };
    const low=k=>{
      const h=k?16:9, hand=w[h];
      if(hand.y>.21*s)return 0;
      const sd=k?-1:1;
      const ground=1-ss(.048,.188,hand.y/s);
      const playing=K?.k==='slide' && K.w>.04 && K.h?.includes(k?'R':'L');
      if(ground>0 && !joined && !playing){
        const before=this.saveReach();
        if(!before.grip){
          before.grip=true;
          before.joined=c.joined;
          before.fg??=c.fg.map(v=>v.clone());
          c.fg.forEach((v,i)=>before.fg[i].copy(v));
        }
        const along=V(Math.sin(this.yaw),0,Math.cos(this.yaw));
        const lead=V().subVectors(hand,w[h-1]).setY(0);
        const spread=V(along.z,0,-along.x).multiplyScalar(sd);
        const seated=(this.p.fell?.style || this.p.act.style)==='sit';
        const forward=seated?spread:along.clone().addScaledVector(spread,.32);
        lead.addScaledVector(forward,seated?.031:.072);
        if(lead.lengthSq()<1e-6)lead.copy(forward);
        lead.normalize();
        const mat=(this.m5??=new THREE.Matrix4()).makeBasis(lead.clone().multiplyScalar(sd),Y,
          V().crossVectors(lead,Y).multiplyScalar(sd));
        const hold=q[h].clone().invert(), base=Q().setFromRotationMatrix(mat);
        q[h].slerp(base,ground);
        // Support rolls onto the heel of the hand. Avoid jumping from
        // the clip's inward-facing palm straight to a planted palm.
        // The fingertip clearance below uses this intermediate turn.
        const previous=c.endPose?.[h];
        if(previous && c.dtc>=0 && c.dtc<.1){
          const angle=previous.angleTo(q[h]), budget=c.dtc*21;
          if(angle>budget)q[h].slerp(previous,1-budget/angle);
        }
        const shape=HANDS.flat;
        for(let b=h+1;b<=h+3;b++){
          const local=Q().multiplyQuaternions(hold,q[b]);
          const ft=shape.e;
          const target=b===h+3?Q().setFromEuler(e1.set(ft[0],sd*ft[1],sd*ft[2])):Q();
          q[b].copy(q[h]).multiply(local.slerp(target,ground));
          w[b].copy(c.off[b]).multiplyScalar(s).applyQuaternion(q[c.par[b]]).add(w[c.par[b]]);
        }
        for(let i=0;i<5;i++){
          const v=c.fg[k*5+i],[x,y,z]=shape.g[i];
          v.set(lerp(v.x,x,ground),lerp(v.y,y,ground),lerp(v.z,z||0,ground),v.w*(1-ground));
        }
      }
      if(K?.k==='slide' && K.h===(k?'R':'L'))this.slidePalm(K,this.m.t-this.p.act.tc);
      // After a pancake the *other* palm lands as the chest comes
      // forward. Let that free shoulder take the last centimetres of
      // weight without shifting the saving wrist or bending the elbow.
      if(!joined && K?.k==='slide' && !K.fist && !K.h.includes(k?'R':'L')){
        const age=this.m.t-this.p.act.tc;
        const load=ss(.030,.094,age)*(1-ss(.140,.216,age));
        if(load>0 && hand.y<.11*s){
          c.curl();
          feel(c.u.uFg.value,k*5,c.bind[9],c.pts[k]);
          const mesh=c.handPieces(k);
          let low=hand.y-.024*s;
          for(let i=0;i<mesh.a.length;i++)
            low=Math.min(low,Math.min(mesh.a[i].y,mesh.b[i].y)-mesh.r[i]);
          const d=load*clamp(low-.003,0,Math.min(.029*s,w[h-1].y-.038*s));
          if(d>0)for(let i=h-2;i<=h+3;i++)w[i].y-=d;
        }
      }
      return clearance(k);
    };
    const left=low(0), right=low(1);
    for(const j of [7,14]){
      const rise=joined?Math.max(left,right):j===7?left:right;
      const h=j+2, sd=j===7?1:-1;
      const playing=K?.k==='slide' && K.w>.80 && K.h?.includes(j===7?'L':'R');
      if(rise>0){
        this.saveReach();
        // A supporting hand can be the first part to leave the floor
        // on a transition from a dig to an approach. Share a small lift
        // with the shoulder instead of reversing the wrist for one tick.
        const {act,air}=this.p;
        const rising=act.k==='hit' && !air && this.m.t<act.tc && rise<.021*s;
        const seated=act.style==='sit' && rise<.013 &&
          this.finalArms?.[j===7?0:1].velocity.lengthSq()<1e-8;
        // At the bottom of a slide let the shoulder absorb the last
        // centimetre. A separate lift at the wrist reverses the reaching
        // hand exactly as the ball hits it (also during hit-stop).
        const brace=!joined && (playing && this.m.t>this.p.act.tc+.016 && rise<.029*s || !K && (rising || seated));
        if(brace){
          for(let i=j;i<=j+5;i++)w[i].y+=rise;
        }else c.shift(j,V(0,rise,0));
      }
      rest(j,.037*s);
      if(joined || playing || w[h].y>.21*s)continue;
      // Rolling onto a palm changes its low point. Correct the wrist
      // angle and fingertip height together, without stretching the arm.
      for(let pass=0;pass<4;pass++){
        const dir=V(sd,0,0).applyQuaternion(q[h]);
        const fore=V().subVectors(w[h],w[h-1]).normalize();
        const angle=dir.angleTo(fore),limit=(K?.k==='slide'?48:64)*D2R;
        if(angle<limit+.0001)break;
        this.saveReach();
        const rot=Q().slerp(Q().setFromUnitVectors(dir,fore),1-limit/angle);
        for(let b=h;b<=h+3;b++){
          q[b].premultiply(rot);
          if(b>h)w[b].sub(w[h]).applyQuaternion(rot).add(w[h]);
        }
        const lift=clearance(j===7?0:1);
        if(!lift)break;
        c.shift(j,V(0,lift,0));
        rest(j,.037*s);
      }
    }
    for(const j of [20,24])rest(j,.070*s);
  }
  // React to the loaded surface, not an animation name or a cup size.
  // Resolve the last part of the slide after the ball leaves the hands.
  // The elastic solver has already seen the full impact, so this support
  // moves actual joints without feeding a second impulse back into it.
  supportJersey(busy=0,studio=false){
    const c=this.c, w=c.wp, q=c.wq, s=c.scale;
    if(!c.garment || w[2].y>.56*s || busy>=.5)return;
    const load=(1-ss(.04,.50,busy))*ss(.42,.83,-v1.copy(Z).applyQuaternion(q[2]).y);
    if(!load)return;
    const b=this.landing??={axis:V(),forward:V(),tilt:Q(),pin:[V(),V()],fingers:V()};
    const {forward,axis,tilt,pin,fingers}=b;
    forward.subVectors(w[3],w[0]);forward.y=0;
    if(forward.lengthSq()<.012*s*s)return;
    forward.normalize();
    axis.crossVectors(forward,Y);
    pin[0].copy(w[9]);pin[1].copy(w[16]);
    const angle=w[2].y<.38*s ? load*landingTilt(c,forward) : 0;
    // Match play has its own palm, ball and knee constraints. Preserve
    // the existing target and solve the two arms from the raised trunk.
    if(!studio){
      if(angle<=0)return;
      this.saveReach();
    }
    if(angle>0){
      tilt.setFromAxisAngle(axis,angle);
      for(let i=1;i<40;i++){
        if(i>=20 && i<28)continue;
        w[i].sub(w[0]).applyQuaternion(tilt).add(w[0]);
        q[i].premultiply(tilt);
      }
      for(let i=0;i<40;i++)w[i].y+=angle*.082*s;
    }
    const brace=load*(1-ss(.305,.54,w[2].y/s));
    for(let k=0;k<2;k++){
      const j=k?14:7, sd=k?-1:1,h=j+2,p=pin[k];
      const palm=studio?brace*(1-ss(.117,.204,p.y/s)):0;
      if(!palm&&!angle)continue;
      if(!studio){
        this.bend(j,j+1,h,p,null);
        const turn=q1.copy(tilt).invert();
        for(let r=h;r<=h+3;r++){
          // bend has already placed the wrist. Move the fingertips with
          // any residual reach error while keeping the hand orientation.
          if(r!==h){
            w[r].sub(w[0]).applyQuaternion(turn).add(w[0]);
            w[r].y-=angle*.082*s;
            w[r].add(w[h]).sub(p);
          }
          q[r].premultiply(turn);
        }
        continue;
      }
      p.addScaledVector(forward,.125*s*palm);
      p.y=lerp(p.y,.050*s,palm);
      this.bend(j,j+1,h,p,null);
      if(palm>0){
        fingers.copy(forward).addScaledVector(axis,sd*.18);
        fingers.y=-.18;
        this.setHand(sd,fingers.normalize(),v8.set(0,-1,0),palm,.008);
        for(let f=5*k;f<5*k+5;f++)c.fg[f].multiplyScalar(1-palm);
        fitWrist(c,j);
      }
      for(let r=h+1;r<=h+3;r++)this.one(r);
      c.curl();
      feel(c.u.uFg.value,5*k,c.bind[9],c.pts[k]);
      const pieces=c.handPieces(k);
      let gap=1;
      for(let i=0;i<pieces.a.length;i++)
        gap=Math.min(gap,Math.min(pieces.a[i].y,pieces.b[i].y)-pieces.r[i]);
      const lift=(.003*s-gap)*(gap<0?load:palm);
      if(Math.abs(lift)<.0001)continue;
      p.copy(w[h]);p.y+=lift;
      this.bend(j,j+1,h,p,null);
      for(let r=h+1;r<=h+3;r++)this.one(r);
    }
  }
  // A pancake save finishes on the floor. Slide the prone body the last
  // few centimetres with the reaching hand instead of stretching its bones.
  floorContact(K, refine = true, precision = 0) {
    if (!K?.p || K.w < .25 || (K.k !== 'slide' && K.k !== 'dive')) return;
    const c = this.c, d = V(), axis = V(), closest = V();
    let gap = Infinity, radius = 0;
    const probe = (a, b, r) => {
      axis.subVectors(b, a);
      d.subVectors(a, K.p);
      d.addScaledVector(axis, clamp(-d.dot(axis) / (axis.lengthSq() || 1), 0, 1));
      const g = d.length() - .105 - r;
      if (g < gap) { closest.copy(d); radius = .105 + r; gap = g; }
    };
    for (const side of K.h) {
      const k = side === 'L' ? 0 : 1, h = k ? 16 : 9;
      const pieces = c.handPieces(k);
      for (let i = 0; i < pieces.a.length; i++) probe(pieces.a[i], pieces.b[i], pieces.r[i]);
      probe(c.wp[h - 1], c.wp[h], .034 * c.scale);
    }
    const tolerance = lerp(.012,.0005,precision);
    if (Math.abs(gap)<tolerance) return;
    const r = radius + (gap > 0 ? tolerance : -tolerance);
    const distance = Math.sqrt(Math.max(0, r * r - closest.y * closest.y));
    closest.y = 0;
    const l = closest.length();
    if (l < .01) return;
    const amount = clamp(distance - l, -.24, .07) * ss(refine ? .25 : .8, 1, K.w) * ss(.01, .05, l);
    closest.multiplyScalar(amount / l);
    for (const point of c.wp) point.add(closest);
    // The closest point may have moved from a fingertip to the forearm.
    if (refine && gap < -.018 && K.w > .8) this.floorContact(K, false);
  }
  // Smooth bone directions in the torso frame. Translation of the player
  // does not count as wrist motion. Reduce damping when tracking the ball.
  settleArms(S, dt) {
    const c = this.c, k = this.p.act.k;
    const play = k === 'recv' || k === 'set' || k === 'hit' || (k==='ready' && this.land?.swing);
    if (!play || dt > .1 || S.hold) {
      this.playArms = null;
      this.settlePose(S, dt);
      return;
    }
    this.settled = null;
    const state = this.playArms ??= [];
    const chest = c.wq[3], inv = q4.copy(chest).invert();
    const keep = Math.exp(-dt * (32 + 86 * ss(.3, .98, S.ik?.w || 0)));
    for (const a of [7, 14]) {
      for (let j = a; j <= a + 2; j++) {
        const local = q1.copy(inv).multiply(c.wq[j]);
        if (state[j]) {
          const hand = j === a + 2;
          local.slerp(state[j], hand ? Math.max(keep, Math.exp(-dt * 46)) : keep);
        }
        else state[j] = Q();
        state[j].copy(local);
        c.wq[j].copy(chest).multiply(local);
        if (j < a + 2) c.wp[j + 1].copy(c.off[j + 1]).multiplyScalar(this.s).applyQuaternion(c.wq[j]).add(c.wp[j]);
      }
      for (let j = a + 3; j <= a + 5; j++) this.one(j);
    }
    // Preserve the fitted grip while both wrists are still locked. When
    // the arms straighten, independent elbow limits can pull the wrists
    // together for a single frame just before the player opens her hands.
    if (c.joined > .75) {
      const gap = v1.subVectors(c.wp[9], c.wp[16]);
      const width = gap.length(), fitted = Math.hypot(...CLASP.d) * this.s;
      if (width > 1e-5 && width < fitted) {
        gap.setLength((fitted - width) * .5 * ss(.75, 1, c.joined));
        c.shift(7, gap);
        c.shift(14, gap.negate());
      }
    }
    if (keep > .001 && c.joined < .3 && !(S.ik?.w > .8)) {
      c.offBody(0);
      c.offBody(1);
    }
  }
  // Catch a one-frame reversal even when the controller changes from
  // approach to contact. Work relative to each shoulder so jumps and
  // landing motion pass through untouched. Keep the joined grip intact.
  guardWrist(dt) {
    const c = this.c;
    this.returnArm=false;
    if (dt > .1 || this.S.hold) { this.wristHistory = null; return; }
    const history = this.wristHistory ??= [];
    // The first steps back to receive can precede the new ready cue.
    // Keep easing out of the dive as the ribs turn, even in that gap.
    const returning=this.m?.state==='preServe' && !this.S.solo && this.p.on &&
      this.p!==this.m.server && ['ready','idle','blkReady'].includes(this.p.act.k);
    const waiting=(this.S.guard?.rest===1 || returning) && !this.S.ik;
    this.returnArm=waiting;
    const restFrame=this.restFrame??=Q();
    const free=waiting || this.m?.state==='preServe' && !this.S.ik && !this.S.solo;
    const moveWithShoulders=free && this.wasResting && c.joined<=.3 && restFrame.angleTo(c.wq[3])>.08;
    const rotation=moveWithShoulders ? q4.copy(restFrame).invert().premultiply(c.wq[3]) : null;
    restFrame.copy(c.wq[3]);
    this.wasResting=free;
    // Joined hands share one correction so a reversal cannot pry the grip apart.
    const pair = c.joined > .3 ? (this.gripCorrection ??= V()).set(0,0,0) : null;
    for (const a of [7, 14]) {
      const wrist = c.wp[a + 2], shoulder = c.wp[a], prev = history[a];
      const relative = v1.subVectors(wrist, shoulder);
      if (!prev) { history[a] = { p: relative.clone(), d: V() }; continue; }
      // Transport the wrist and its velocity with the ribs. Only damp
      // the hand's own motion, so it doesn't trail through a turning body.
      if (rotation) {
        prev.p.applyQuaternion(rotation);
        prev.d.applyQuaternion(rotation);
      }
      const delta = v2.subVectors(relative, prev.p);
      const last=returning && waiting && !pair && this.finalArms?.[a===7?0:1];
      if(last){
        // Let the hand arc around the hip on its way from backswing to
        // guard. The forward target may already be clear while the hand
        // is still by the shorts, so measure both ends of the step.
        const side=v3.set(a===7?1:-1,0,0).applyQuaternion(c.wq[3]);
        const front=v4.set(0,0,1).applyQuaternion(c.wq[3]);
        const depth=Math.min(Math.abs(relative.dot(front)),Math.abs(prev.p.dot(front)))/c.scale;
        const room=c.scale*(.16*ss(-.125,-.29,relative.y/c.scale)-.31*ss(.1,.30,depth));
        delta.addScaledVector(side,Math.max(0,room-relative.dot(side)));
      }
      const dot = delta.dot(prev.d);
      // The procedural arm swing already eases through both extrema.
      // The contact reversal guard otherwise holds a wrist for a frame
      // and then kicks the elbow out as the hand passes the waistband.
      const swing=this.S.pavement && this.cityGait?.armRun>.5 && !this.S.solo && !this.S.ik && !this.S.re;
      const turn = !swing && dot < 0 && dot * dot > .36 * delta.lengthSq() * prev.d.lengthSq()
          && prev.d.lengthSq() > .000001;
      // On release the contact target can disappear in one simulation
      // step. Limit the follow-through in metres per second of game time.
      const hit = this.airA?.k === 'hit' && this.p.air;
      // Restart a backswing from the wrist that was actually drawn.
      // The final pass can hold it for a reversal after guardWrist ran.
      const approach=this.court && !pair && !this.S.ik?.w && !this.hemReach &&
        (!this.p.air && this.p.act.k==='blk' || this.p.act.k==='hit' &&
          (!this.p.air || hit && !this.airA.done && this.p.air.t0+.13>this.m?.t));
      if(approach && this.finalArms)delta.subVectors(relative,this.finalArms[a===7?0:1].position);
      const limit = waiting ? 1.32*dt : this.S.listen ? 1.85*dt :
        approach ? (this.p.act.k==='blk'?4.8:7.1)*dt*c.scale :
        hit ? (this.airA.done ? 12 : 16)*dt : Infinity;
      const distance = delta.length();
      if ((turn && distance < .30) || distance > limit || last) {
        const fraction = Math.min(turn && !approach ? (pair ? -.22 * ss(.45, .95, c.joined) : .01) : 1, distance ? limit / distance : 1);
        if (last) delta.multiplyScalar(fraction).add(prev.p).sub(relative);
        else delta.multiplyScalar(fraction - 1);
        if (pair) {
          delta.clampLength(0, .065);
          if (delta.lengthSq() > pair.lengthSq()) pair.copy(delta);
          continue;
        }
        if(waiting){
          // Preserve the target, but guide an almost straight elbow
          // out of the shirt before the collision pass can throw it out.
          const hand=this.waitTarget??=V(), dir=this.waitDir??=V();
          hand.copy(wrist).add(delta);
          if(last){
            // Carry the old bend plane around with the shoulders instead
            // of snapping to the incoming clip's elbow on the first step.
            const plane=this.waitPlane??={dir:V()};
            plane.dir.copy(last.pole);
            if(rotation)plane.dir.applyQuaternion(rotation);
            plane.dir.lerp(dir.subVectors(c.wp[a+1],shoulder),1-Math.exp(-dt*10));
            this.bend(a,a+1,a+2,hand,null,1,plane);
          }else{
            dir.set(a===7?.91:-.91,-1,-.62).applyQuaternion(c.wq[3]);
            this.bend(a,a+1,a+2,hand,dir);
          }
          for(let n=a+3;n<=a+5;n++)this.one(n);
        }else c.shift(a, delta);
        c.offBody(a === 7 ? 0 : 1);
        relative.subVectors(wrist, shoulder);
      }
      if (dt > 0) prev.d.subVectors(relative, prev.p);
      if (!pair) prev.p.copy(relative);
    }
    // At full reach the nearer elbow can still open while the far
    // arm is already straight. Limit the shared correction to the
    // intersection of both reach spheres before solving either arm.
    if (pair && pair.lengthSq()>1e-12 && c.joined>.75 && this.S.ik?.k==='dive') {
      for (const a of [7,14]) {
        const [S,E,H]=[c.wp[a],c.wp[a+1],c.wp[a+2]];
        const r=(S.distanceTo(E)+E.distanceTo(H))*.9985;
        const rel=v1.subVectors(H,S), d=rel.dot(pair), l2=pair.lengthSq();
        const room=Math.max(0,r*r-rel.lengthSq());
        if (l2+2*d>room && l2>1e-12) pair.multiplyScalar((Math.sqrt(d*d+room*l2)-d)/l2);
      }
    }
    if (pair) for (const a of [7,14]) {
      if (pair.lengthSq()) c.shift(a, pair);
      const prev = history[a], relative = v1.subVectors(c.wp[a+2],c.wp[a]);
      if (dt > 0) prev.d.subVectors(relative,prev.p);
      prev.p.copy(relative);
    }
  }
  // Track the actual rendered wrist after all the IK, shirt and finger
  // constraints. A contact pause must not advance the velocity history.
  finishWrists(dt, receiving, locked) {
    const c=this.c;
    if(dt>.23) this.finalArms=null;
    const history=this.finalArms??=[7,14].map(j=>({
      position:c.wp[j+2].clone().sub(c.wp[j]), velocity:V(), delta:V(), pole:c.wp[j+1].clone().sub(c.wp[j])
    }));
    // Capture the fitted grip before braking individual wrists. Their
    // relative pose must survive the follow-through and hit-stop.
    const span = locked ? (this.platformSpan ??= V()).subVectors(c.wp[9], c.wp[16]) : null;
    // On a forearm pass both wrists make one platform. If one forearm
    // would brake hard while its partner travels on, arrest the pair
    // in the same step. Reuniting independently braked hands by moving
    // their shoulder roots can add a hand's width to the collar span.
    let brakePair=false;
    if(locked){
      for(let k=0;k<2;k++){
        const j=k?14:7,h=history[k];
        const d=h.delta.subVectors(c.wp[j+2],c.wp[j]).sub(h.position);
        const speed=h.velocity.length();
        if(d.lengthSq()>(.032*c.scale)**2 &&
           (dt<=0 || speed>=.00008 && d.dot(h.velocity)<=-.46*d.length()*speed)){
          brakePair=true;
          break;
        }
      }
    }
    for(let pass=0;pass<8;pass++){
      let moved=false;
      for(const k of [0,1]){
        const j=k?14:7,h=history[k];
        const d=h.delta.subVectors(c.wp[j+2],c.wp[j]).sub(h.position);
        const speed=h.velocity.length();
        // A resting wrist already eases towards its target in readyArms
        // and is speed-limited in guardWrist. Pinning it a second time
        // on reversals stores up a jump when the elbow clears the shirt.
        if(dt>0 && this.returnArm && !this.S.ik && !locked){
          // A running turn plus the release of the last arm signal can
          // reverse in the same picture. Round only the returning stroke,
          // retaining its sideways arc and the outward elbow plane.
          if(pass || speed<.015 || d.dot(h.velocity)>-.54*d.length()*speed)continue;
          const depth=-d.dot(h.velocity)/speed;
          if(depth>dt*.46){
            const lift=Math.min(.08, depth-dt*.46);
            d.copy(h.velocity).multiplyScalar(lift/speed);
            c.shift(j,d);
            c.offBody(k);
            moved=true;
          }
          continue;
        }
        if(!(brakePair && pass===0) && dt>0 && (speed<.00008 || d.dot(h.velocity)>-.46*d.length()*speed)) continue;
        if(d.lengthSq()<1e-10) continue;
        // Reversing a fully extended arm also changes the IK pole.
        // Follow the previous elbow plane instead of flipping across it.
        const target=d.copy(h.position).add(c.wp[j]);
        if(pass===0 || pass===7){
          c.shift(j,target.sub(c.wp[j+2]));
          // At full extension an IK clamp can leave a small backwards
          // step. Take that last millimetre in the shoulder girdle.
          if (pass>0) {
            const step=h.position.clone().sub(c.wp[j+2]).add(c.wp[j]).clampLength(0,.004);
            for(let n=j+2;n<=j+5;n++) c.wp[n].add(step);
            c.wp[j+1].addScaledVector(step,.5);
          }
        }else{
          // Keep the elbow clear while the wrist rounds the previous
          // tangent. Let the pole roll outward instead of changing sides.
          const outward=V().subVectors(c.wp[j],c.wp[3]).setY(0).normalize();
          const tangent=outward.clone().addScaledVector(h.velocity,-outward.dot(h.velocity)/(speed*speed||1));
          target.addScaledVector(tangent.normalize(),Math.min(.016*pass,dt*2));
          const pole=h.pole.clone().addScaledVector(outward,.057*pass);
          const orientation=c.wq[j+2].clone()
          this.bend(j,j+1,j+2,target,null,1,{dir:pole})
          c.wq[j+2].copy(orientation)
          for(let n=j+3;n<=j+5;n++)this.one(n)
        }
        moved=true;
      }
      if(!moved)break;
      if (!locked) {
        if(pass<7)c.clearChest();
        c.clearGrip(dt,receiving,true);
      }
    }
    if (locked) {
      // Let the shoulders share this last correction. Moving the entire
      // arm keeps both limb lengths and the recorded wrist velocity.
      span.sub(c.wp[9]).add(c.wp[16]).multiplyScalar(.5);
      if (span.lengthSq() > 1e-12) {
        for (const a of [7,14]) {
          for (let j=a; j<=a+5; j++) c.wp[j].add(span);
          span.negate();
        }
      }
    }
    // A final grip separation can put the inside elbow back against
    // the shirt. Translate the pair together, preserving both the grip
    // and the shoulder-relative wrist path.
    if(!this.S.pavement)c.clearPlatform();
    for(const k of [0,1]){
      const j=k?14:7,h=history[k],relative=h.delta.subVectors(c.wp[j+2],c.wp[j]);
      h.velocity.subVectors(relative,h.position);
      h.position.copy(relative);h.pole.subVectors(c.wp[j+1],c.wp[j]);
      const prev=this.wristHistory?.[j];
      if(prev && (this.returnArm || this.S.missedDig) && !this.S.ik){
        prev.p.copy(relative);
        prev.d.copy(h.velocity);
      }
    }
  }
  settlePose(S, dt) {
    const c = this.c, k = this.p.act.k;
    if ((!S.solo && k !== 'joy' && k !== 'sad' && k !== 'pose') || S.ik || S.hold || k === 'five' || this.p.air || dt > .1) {
      this.settled = null;
      return;
    }
    if (dt <= 0) return;
    const state = this.settled || (this.settled = []);
    // Team contacts and interleaved hands need their authored timing.
    const solo = S.listen || k === 'joy' && !this.card?.x && !this.card?.J?.paired;
    const drag = solo ? Math.exp(-dt * (S.listen ? 23 : 70)) : 0;
    for (const a of [7, 14]) {
      const old = v4.copy(c.wp[a]);
      for (let j = a + 1; j <= a + 2; j++) {
        const point = c.wp[j], prev = state[j];
        const segment = v1.copy(point).sub(old), length = segment.length();
        old.copy(point);
        if (!prev) { state[j] = { p: point.clone(), d: V() }; continue; }
        const step = v2.copy(point).sub(prev.p);
        const turn = step.dot(prev.d);
        if (turn < 0 && prev.d.lengthSq() > 1e-7 && step.lengthSq() < .0064) {
          if (solo) {
            // Brake along the previous direction and keep the tangent
            // so the forearm rounds the turn in a continuous arc.
            step.addScaledVector(prev.d, -turn / prev.d.lengthSq());
            point.copy(prev.p).addScaledVector(step, .48);
          } else point.addScaledVector(step, -.92);
        } else if (solo) point.lerp(prev.p, drag);
        const axis = v3.copy(point).sub(c.wp[j - 1]).normalize();
        point.copy(c.wp[j - 1]).addScaledVector(axis, length);
        c.wq[j - 1].premultiply(q1.setFromUnitVectors(segment.normalize(), axis));
        prev.d.subVectors(point, prev.p);
        prev.p.copy(point);
      }
      old.sub(c.wp[a + 2]);
      for (let j = a + 3; j <= a + 5; j++) c.wp[j].sub(old);
      // The anti-jitter correction must also clear the moving cloth.
      if (old.lengthSq() > 1e-10) c.offBody(a === 7 ? 0 : 1);
    }
  }
  streak(dt, t) {
    const sw=this.sw;
    this.c.u.uBrace.value=sw && !sw.tip ? sw.sd*ss(-.19,-.048,sw.d)*(1-ss(.014,.126,sw.d)) : 0;
    if(sw && Math.abs(sw.d)<.018) this.c.u.uSmP.value.w=0;
    if(sw?.charge) { this.c.u.uSmP.value.w=0; return; }
    const c = this.c, a = this.p.act, U = c.u.uSmP.value, j = this.left ? 7 : 14, S = c.wp[j], d = v1.copy(c.wp[j + 2]).sub(S).normalize(), tc = a.tc ?? 1e9, on = (a.k === 'hit' || a.k === 'serve' && a.style === 'jump') && !a.tip && a.swing !== undefined && t > a.swing - .04 && t < tc + .17; if (dt < 1e-5) return; // while the world stands still the strokes stay
    const o = this.d0_ || (this.d0_ = V().copy(d)), n = v2.copy(o).cross(d), l = n.length(), w = Math.asin(Math.min(1, l)) / dt; o.copy(d); const k = on && (!sw || Math.abs(sw.d)>.018) ? clamp((w - 8) / 11, 0, 1) : 0, e = 1 - Math.exp(-dt * (k > U.w ? 90 : 34)); U.set(S.x, S.y, S.z, U.w + (k - U.w) * e); if (U.w < .01) U.w = 0; if (k > .02 && l > 1e-5) { n.multiplyScalar(Math.min(.19, w * .009) / l); c.u.uSmA.value.set(n.x, n.y, n.z, this.left ? 1 : -1); }
  }

  // ---------- eyes on the ball ----------
  look(dt, ball, S, t) {
    // The server is behind her own team. Watch the opposite lane between
    // glances instead of craning backwards towards a ball by someone's hip.
    if(this.m?.serviceBeat?.p===this.p && S.prep){
      const eye=this.laneEye??=V(), p=this.p;
      eye.set(p.x+Math.sin(S.yaw),1.52,p.z+Math.cos(S.yaw));
      if(this.serveBall)eye.lerp(this.serveBall,(.84+.16*(S.trackUp||0))*(1-S.prep.glance));
      ball=eye;
    }else if(S.lob && this.serveBall) {
      ball=this.serveBall;
    }else if(S.prep && !S.carry) {
      const p=this.p, eye=this.laneEye??=V();
      eye.set(p.x*.48+S.prep.line*p.s,1.50,-p.s*4);
      if(this.serveBall) eye.lerp(this.serveBall,(S.turnBall?.watch??.84)*(S.dribW||0));
      ball=eye;
    }
    if (S.guard && this.p.team===this.m.serving &&
        (this.m.state==='preServe' || this.m.state==='serveWait')) {
      ball=(this.laneEye??=V()).set(this.p.x*.64,1.52,-this.p.s*3.5);
    }
    const follow=this.cityGait && this.townListen;
    const partner=follow && t>=follow.start && t<follow.end && !this.cityGait.moving ? follow.at : undefined;
    const c = this.c, p = this.p, k = p.act.k, cd = S.listen?.coach ?? partner ?? ((k === 'joy' || k === 'talk') && this.card && t >= this.card.t0 && t < this.card.t0 + this.card.T ? this.card.at : undefined), tg = this.eyeT = cd !== undefined ? (cd && cd !== 'cam' ? v8.copy(cd.wp[5]) : cd ? this.camP : null) : k === 'joy' || k === 'sad' || k === 'talk' ? (p.act.star ? this.camP : null) : k === 'pose' ? this.camP : (k === 'five' || k === 'comfort') && p.act.q ? v8.set(p.act.q.x, p.act.q.y + p.act.q.d.h * .90, p.act.q.z) : ball; let hx = 0, hy = 0, w = tg ? S.look : 0; if (tg && w > 0) { v1.set(tg.x, tg.y, tg.z).sub(c.wp[5]).applyQuaternion(q1.copy(c.wq[3]).invert()); hy = clamp(Math.atan2(v1.x, Math.max(.12, v1.z)), -1.05, 1.05); hx = clamp(-Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -.85, .60); } if (S.nod) { hx = S.nod * D2R; w = .8; }
    const glance=S.exchange||S.rest||S.prep;
    if (glance?.mate && glance.glance>0 && (tg || S.exchange || S.prep)) {
      const q=glance.mate, amount=glance.glance;
      // Blend directions, so distance to the server cannot drown out a glance.
      const gaze=this.eyeT=this.mateEye??=V();
      if(tg) gaze.copy(tg).sub(c.wp[5]).normalize();
      else gaze.set(0,0,1).applyQuaternion(c.wq[3]);
      gaze.lerp(v1.set(q.x,q.y+q.d.h*.91,q.z).sub(c.wp[5]).normalize(),amount);
      v1.copy(gaze).applyQuaternion(q1.copy(c.wq[3]).invert());
      gaze.add(c.wp[5]);
      hy=clamp(Math.atan2(v1.x,Math.max(.12,v1.z)),-1.05,1.05);
      hx=clamp(-Math.atan2(v1.y,Math.hypot(v1.x,v1.z)),-.85,.60);
      w=lerp(w,.78,amount);
    }
    // A ball tucked at the hip is not a gaze target. Look down the
    // running lane, then release the gaze as she stops at the baseline.
    if (this.m?.state === 'preServe' && this.m.ball?.held === p && !S.lob && !this.m.serviceBeat) {
      const run = ss(.65, 2.8, Math.hypot(p.vx, p.vz));
      const up = v1.copy(Y).applyQuaternion(q1.copy(c.wq[3]).invert());
      const level = clamp(Math.atan2(up.z, up.y) + .04, -.41, .16);
      hx += (level - hx) * run;
      hy *= 1 - run;
      w += (.93 - w) * run;
    }
    const r = 1 - Math.exp(-13 * dt); this.hx += (hx - this.hx) * r; this.hy += (hy - this.hy) * r; this.hw = (this.hw ?? w) + (w - (this.hw ?? w)) * (1 - Math.exp(-9 * dt)); const W = this.hw; if (W < .01) return;
    q1.setFromEuler(e1.set(this.hx * .42, this.hy * .42, 0, 'YXZ')); c.q[4].slerp(q1, W); q1.setFromEuler(e1.set(this.hx * .58, this.hy * .58, 0, 'YXZ')); c.q[5].slerp(q1, W); for (const b of [4, 5]) this.one(b); c.fkFrom(28);
  }
  one(i) { const c = this.c, a = c.par[i]; c.wq[i].copy(c.wq[a]).multiply(c.q[i]); c.wp[i].copy(c.off[i]).multiplyScalar(this.s).applyQuaternion(c.wq[a]).add(c.wp[a]); }

  // bend a two-bone limb so its end reaches `tg`, keeping the way the clip bends it
  bend(a, b, e, tg, hint, w = 1, leg = null) {
    const c = this.c, A = c.wp[a], B = c.wp[b], E = c.wp[e], T = v1.copy(tg); if (w < 1) T.lerpVectors(E, tg, w); const l1 = B.distanceTo(A), l2 = E.distanceTo(B), n = v2.copy(T).sub(A); let L = n.length(); const mx = (l1 + l2) * .9985, mn = minReach(a,l1,l2); if (L > mx) L = mx; if (L < mn) L = mn; n.normalize(); const pl = v3.copy(B).sub(A); if (leg) pl.copy(leg.dir); pl.addScaledVector(n, -pl.dot(n)); const pn = pl.length(); if (hint && !leg) { v4.copy(hint).addScaledVector(n, -hint.dot(n)).normalize(); const k = clamp(1 - pn / (l1 * .16), 0, 1); pl.multiplyScalar(1 / (pn || 1)).multiplyScalar(1 - k).addScaledVector(v4, k); const back = pl.dot(v4); if (back < .25) pl.addScaledVector(v4, ss(.25, -.6, back) * 1.7); } if (pl.lengthSq() < 1e-8) return; pl.normalize();
    const ca = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), sa = Math.sqrt(1 - ca * ca), nb = v5.copy(A).addScaledVector(n, ca * l1).addScaledVector(pl, sa * l1), ne = v6.copy(A).addScaledVector(n, L); q1.setFromUnitVectors(v7.copy(B).sub(A).normalize(), v8.copy(nb).sub(A).normalize()); c.wq[a].premultiply(q1); c.wq[b].premultiply(q1); v7.copy(E).sub(B).applyQuaternion(q1).normalize(); q2.setFromUnitVectors(v7, v8.copy(ne).sub(nb).normalize()); c.wq[b].premultiply(q2); B.copy(nb); E.copy(ne); return true;
  }

  // a knee bends the way the clip bends it, always toward the front of its own thigh, and never flips from one frame to the next
  kneeDir(dt) {
    const c = this.c; for (const f of this.feet) { const A = c.wp[f.th], B = c.wp[f.sh], E = c.wp[f.ft], l1 = B.distanceTo(A), hint = v9.set(0, 0, 1).applyQuaternion(c.wq[f.th]), pl = v3.copy(B).sub(A), ax = v4.copy(E).sub(A).normalize(); f.l1 = l1; f.l2 = E.distanceTo(B); pl.addScaledVector(ax, -pl.dot(ax)); let k = ss(l1 * .05, l1 * .18, pl.length()); if (pl.lengthSq() > 1e-9) pl.normalize(); k *= ss(.1, .6, pl.dot(hint)); pl.multiplyScalar(k).addScaledVector(hint, 1 - k).normalize();
      const kd = v5.copy(pl).applyQuaternion(q2.copy(c.wq[0]).invert()); if (!f.kd) f.kd = kd.clone(); else { f.kd.lerp(kd, 1 - Math.exp(-34 * dt)); if (f.kd.lengthSq() < .04) f.kd.copy(kd); f.kd.normalize(); } f.dir = (f.dir || V()).copy(f.kd).applyQuaternion(c.wq[0]); }
  }
  // where the knee and the ankle will end up for the present target
  legAt(f) {
    const A = this.c.wp[f.th], n = v2.copy(f.g).sub(A), L = clamp(n.length(), minReach(f.th,f.l1,f.l2), (f.l1 + f.l2) * .9985); n.normalize(); const p = v3.copy(f.dir).addScaledVector(n, -f.dir.dot(n)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize(); const ca = clamp((f.l1 * f.l1 + L * L - f.l2 * f.l2) / (2 * f.l1 * L), -1, 1), sa = Math.sqrt(1 - ca * ca);
    f.K = (f.K || V()).copy(A).addScaledVector(n, ca * f.l1).addScaledVector(p, sa * f.l1); f.G = (f.G || V()).copy(A).addScaledVector(n, L); f.T = (f.T || V()).copy(this.c.off[f.toe]).multiplyScalar(this.s * 1.35).applyQuaternion(f.q).add(f.G);
  }
  // legs are solid: where shins, knees or shoes would pass through each other they are moved apart
  apart(S, dt) {
    const c = this.c, s = this.s, [a, b] = this.feet, lat = v9.set(1, 0, 0).applyQuaternion(c.wq[0]), wa = lerp(1, .15, a.lock ? a.cw : 0), wb = lerp(1, .15, b.lock ? b.cw : 0), sg = a.i ? -1 : 1; for (const f of this.feet) { f.g0 = (f.g0 || V()).copy(f.g); f.d0 = (f.d0 || V()).copy(f.dir); } // lat points to her left
    for (let it = 0; it < 4; it++) {
      this.legAt(a); this.legAt(b); let any = false; const Ha = c.wp[a.th], Hb = c.wp[b.th];
      for (const [p0, p1, q0, q1_, r0, r1, t0, t1, ka, kb] of [[a.K, a.G, b.K, b.G, .066, .046, .066, .046, 0, 0], [Ha, a.K, b.K, b.G, .080, .066, .066, .046, 1, 0], [a.K, a.G, Hb, b.K, .066, .046, .080, .066, 0, 1], [a.G, a.T, b.G, b.T, .046, .044, .046, .044, 2, 2], [a.G, a.T, b.K, b.G, .046, .044, .066, .046, 2, 0], [a.K, a.G, b.G, b.T, .066, .046, .046, .044, 0, 2]]) {
        // closest points of the two limb pieces
        const d1 = v1.copy(p1).sub(p0), d2 = v2.copy(q1_).sub(q0), r = v3.copy(p0).sub(q0), A = d1.dot(d1) + 1e-9, E = d2.dot(d2) + 1e-9, F = d2.dot(r), C = d1.dot(r), B = d1.dot(d2), den = A * E - B * B; let u = den > 1e-9 ? clamp((B * F - C * E) / den, 0, 1) : 0, w = (B * u + F) / E; if (w < 0) { w = 0; u = clamp(-C / A, 0, 1); } else if (w > 1) { w = 1; u = clamp((B - C) / A, 0, 1); }
        if (ka === 1 && kb === 0 && u < .35 || kb === 1 && ka === 0 && w < .35) continue; const need = (lerp(r0, r1, u) + lerp(t0, t1, w)) * s, D = v4.copy(p0).addScaledVector(d1, u).sub(v5.copy(q0).addScaledVector(d2, w)), d = D.length(); if (d >= need) continue; any = true;
        const side = D.dot(lat) * sg; if (d > 1e-5) D.multiplyScalar(1 / d); if (side > -.045 * s) D.addScaledVector(lat, sg * (.6 + 2.2 * (1 - d / need))).normalize(); const push = (need - d) * 1.02 / (wa + wb);
        for (const [f, k, m, dir] of [[a, ka, u, wa], [b, kb, w, -wb]]) { const g = k === 2 ? 1 : k === 1 ? 0 : m, kn = k === 2 ? 0 : k === 1 ? 1 : 1 - m, q = g * g + kn * kn; if (g > .02) f.g.addScaledVector(D, push * dir * g / q); if (kn > .02) { const h = Math.max(.10 * s, v6.copy(f.K).sub(c.wp[f.th]).addScaledVector(v7.copy(f.G).sub(c.wp[f.th]).normalize(), -v6.copy(f.K).sub(c.wp[f.th]).dot(v7)).length()); f.dir.addScaledVector(D, push * dir * kn / q / h).normalize(); } }
      }
      if (!any) break;
    }
    const k = this.fresh ? 1 : 1 - Math.exp(-26 * dt); this.fresh = false; for (const f of this.feet) { const dg = v1.copy(f.g).sub(f.g0), dd = v2.copy(f.dir).sub(f.d0); f.ag = f.ag || V(); f.ad = f.ad || V(); f.ag.lerp(dg, k); f.ad.lerp(dd, k); f.g.copy(f.g0).add(f.ag); f.dir.copy(f.d0).add(f.ad).normalize(); }
  }

  // The end boards are 7 m behind the line. Use the free zone on
  // both halves, leaving space for the walk, the ball and a backswing.
  apron(z) {
    const p=this.p, d=z*p.s;
    const extra=clamp(2.23+(p.d.h-1.78)*2.4,1.94,2.52);
    return p.s*Math.min(extra,Math.max(0,15.14-d))*ss(6.35,12.15,d);
  }
  serviceSteps(t,air){
    const p=this.p,a=p.act,h=this.m?.hit;
    if(this.runup && !this.runup.float && air && p.air && a===this.runup.act && t-p.air.t0<.155)
      return null;
    const floating=a.style==='float';
    if(!this.court || air || a.k!=='serve' || a.jumped || !h || h.p!==p ||
       (!floating && !h.to) || !(a.tj>a.t0) || t>=a.tj) {
      this.runup=null;
      return null;
    }
    if(this.runup?.act!==a){
      // Recover the exact pre-input mark even if the first frame ran
      // several physics ticks. A late frame must not shorten the sprint.
      const b=this.m.ball?.path?.p0;
      if(!b){this.runup=null;return null;}
      const start=b.z+p.s*(floating?.50:.52);
      const x=floating?p.x:b.x, z=start+this.apron(start);
      const dx=floating?0:h.to.x-x, dz=(floating ? start-p.s*.78 : h.to.z)-z;
      if(Math.abs(dz)<1.5){this.runup=null;return null;}
      this.runup={act:a,x,z,dx,dz,start,float:floating,u:0};
      for(const f of this.feet){
        f.homeX=f.lock ? f.lx : x-f.side*p.s*.12*this.s;
        f.homeZ=f.lock ? f.lz : z-p.s*.08*this.s;
      }
    }
    this.runup.u=clamp((t-a.t0)/(a.tj-a.t0),0,1);
    return this.runup;
  }
  // A float server carries the ball up with three measured walking
  // steps. Finish the weight transfer before the standing strike.
  floatStep(path) {
    const {z,dz,u}=path;
    const v=clamp(u/.94,0,1), b=.17;
    const progress=(v<b ? v*v/(2*b) : v>1-b ?
      1-b-(1-v)*(1-v)/(2*b):v-b*.5)/(1-b);
    // Transfer weight onto the toes. Let the rear heel come up
    // without tumbling the whole pose out of its last footprint.
    this.c.hip.y-=.028*this.s*ss(.69,.82,u)*(1-ss(.91,1,u));
    const extra=(z+dz*progress-this.p.z)*(1-ss(.91,1,u));
    this.c.runwayZ=extra;
    this.c.root.z+=extra;
  }
  // Four ground contacts, progressively lengthening into the broad
  // penultimate stride, then closing across the line of travel.
  loadServe(S,path,u,air) {
    const {x,z,dx,dz}=path,c=this.c,p=this.p;
    if(!air){
      const dist=driveDistance(u);
      // Account for the motion clip's own travel at the waist. Without
      // this subtraction the last plant sprints a second time.
      const clip=v2.copy(c.hip).applyQuaternion(c.rootQ).z;
      const extra=z+dz*dist-p.z-clip*ss(.02,.30,u)*(1-ss(.80,1,u));
      c.root.x+=x+dx*dist-p.x;
      c.root.z+=extra;
      c.runwayZ=path.extra=extra;
    }else{
      c.runwayZ=(path.extra||0)*(1-ss(0,.155,this.m.t-p.air.t0));
      c.root.z+=c.runwayZ;
    }
    const drive=ss(.19,.55,u)*(1-ss(.76,.97,u));
    this.c.hip.y-=this.s*(.026*ss(.13,.23,u)*(1-ss(.23,.35,u))
      +.021*ss(.42,.525,u)*(1-ss(.525,.61,u))
      +.044*ss(.62,.79,u)*(1-ss(.84,.975,u)));
    // The eyes keep the toss in view through the forward lean.
    const push=ss(.19,.39,u)*(1-ss(.48,.67,u));
    S.pitch+=20*drive+4*push;
    (S.add??=[]).push([4,-7*drive],[5,-7*drive]);
  }
  // Both arms travel behind the hips during the long step, then swing
  // through in front as the shoes brake. Blend directions, not positions,
  // so the elbows stay outside the ribs and segment lengths stay fixed.
  serveDrive(u) {
    const c=this.c;
    for(const sd of [1,-1]) {
      const arm=sd>0 ? 7 : 14, hit=sd===(this.left?1:-1);
      const w=ss(hit ? .38 : .44,hit ? .636 : .68,u)*(1-ss(hit ? .77 : .73,hit ? .979 : .944,u));
      if(!w)continue;
      const wrist=arm+2, q=q3.copy(c.wq[arm+1]).invert().multiply(c.wq[wrist]);
      const a=c.wp[arm], b=c.wp[arm+1], h=c.wp[wrist];
      const upper=v1.subVectors(b,a), fore=v2.subVectors(h,b);
      const d1=upper.length(), d2=fore.length();
      const out=v3.set(sd*.26,-.24,-.92).normalize().applyQuaternion(c.rootQ);
      const back=v4.set(sd*.19,-.57,-.83).normalize().applyQuaternion(c.rootQ);
      upper.divideScalar(d1); fore.divideScalar(d2);
      out.lerpVectors(upper,out,w).normalize();
      back.lerpVectors(fore,back,w).normalize();
      c.wq[arm].premultiply(q1.setFromUnitVectors(upper,out));
      c.wq[arm+1].premultiply(q1.setFromUnitVectors(fore,back));
      b.copy(a).addScaledVector(out,d1); h.copy(b).addScaledVector(back,d2);
      c.wq[wrist].copy(c.wq[arm+1]).multiply(q);
      this.hinge(sd,w);
      this.setHand(sd,back,v5.set(-sd,0,0).applyQuaternion(c.rootQ),w,'soft');
    }
  }
  walkPlant(f,path) {
    const {x,z,dz,u}=path,s=this.s,sign=this.p.s;
    const lead=f.i===(this.left?1:0);
    const t1=lead ? ss(.01,.24,u):ss(.108,.464,u);
    const t2=lead ? ss(.312,.795,u):ss(.582,.87,u);
    const weight=t2>0?t2:t1;
    const dz1=lead?.299:.594, dz2=lead?1.033:1.007;
    const tx=lerp(f.homeX,x-sign*f.side*s*.112,t1);
    const tz=lerp(f.homeZ,z+dz*lerp(dz1,dz2,t2),t1);
    const yaw=(sign>0?Math.PI:0)+f.side*(.058+.076*t2);
    const pitch=.25*Math.sin(2*Math.PI*weight)+.39*(lead?ss(.24,.334,u):ss(.472,.608,u))*(1-t2)
      +(lead?0:.32*ss(.022,.117,u)*(1-t1))
      +(lead?.51:.62)*ss(.833,1,u);
    return this.setPlant(f,tx,tz,weight,yaw,pitch,.13*Math.sin(Math.PI*weight));
  }
  strideFoot(f, path) {
    const {x,z,dx,dz,u}=path, side=f.side, s=this.s, sign=this.p.s;
    const drive=f.i===(this.left?0:1);
    if(path.float)return this.walkPlant(f,path);
    const first=drive ? .225 : .511, next=drive ? .808 : .915;
    const plant=drive ? .158 : .435, stop=drive ? .922 : 1.035;
    const start=drive ? 0 : .125, push=drive ? .332 : .592;
    const swing1=clamp((u-start)/(first-start),0,1);
    const swing2=clamp((u-push)/(next-push),0,1);
    const lead=ss(0,1,swing1);
    const close=ss(0,1,swing2)*(1-(drive?.615:.17)*(1-swing2));
    const along=lerp(plant,stop,close);
    const tx=lerp(f.homeX,x+along*dx-sign*side*s*(.103+.048*close),lead);
    const tz=lerp(f.homeZ,z+along*dz,lead);
    const swing=(swing2>0?swing2:swing1);
    const arc=Math.sin(Math.PI*swing);
    const spring=drive ? ss(.88,.985,u) : 0;
    const rise=arc*arc*(swing2>0 ? (drive ? .25 : .21) : (drive ? .115 : .179))
      +.125*spring;
    // Roll off the toes, then lower the heel as the sole takes weight.
    const roll=drive ? ss(.25,push,u) : .72*(1-lead)*ss(.045,.15,u)+ss(.55,push,u);
    const pitch=.50*roll*(1-close)+.16*arc*(1-2*swing)+(drive ? .73*ss(.84,.995,u) : .36*ss(.92,1,u));
    const yaw=(sign>0 ? Math.PI:0)+side*(.065+.105*close);
    return this.setPlant(f,tx,tz,swing,yaw,pitch,rise,spring>0);
  }
  setPlant(f,tx,tz,swing,yaw,pitch,rise,away=false) {
    const s=this.s;
    const q=(f.q??=Q()).setFromEuler(e1.set(pitch,yaw,0,'YXZ'));
    const off=v3.copy(this.c.off[f.toe]).multiplyScalar(s).applyQuaternion(q);
    const g=(f.g??=V()).set(tx-off.x,Math.max(this.ank,this.toeH-off.y)+s*rise,tz-off.z);
    const locked=!away && (swing===0 || swing===1);
    if(locked && !f.lock && swing===1) {
      f.pos.set(tx,0,tz);
      this.onStep?.(Math.hypot(this.p.vx,this.p.vz),f.pos);
    }
    f.lock=locked; f.cw=+locked; f.tx=f.lx=tx; f.tz=f.lz=tz; f.ly=yaw;
    f.ox=f.oz=f.dy=f.up=0; f.step=null;
    if(!locked) return 0;
    const h=this.c.wp[f.th], dh=(h.x-g.x)**2+(h.z-g.z)**2;
    return h.y-g.y-Math.sqrt(Math.max(0,(this.leg*.997)**2-dh));
  }
  // ---------- feet: planted means planted ----------
  // A stationary player takes two short steps, transferring weight first.
  // Commit the destination once so that rotating the trunk doesn't drag a
  // planted sole. If play accelerates, normal travel immediately has priority.
  courtFoot(S,f,o,stand,tx,tz,fy) {
    const {draw,u,beat}=S.courtStep, lead=f.side===draw.side;
    const foot=lead ? draw.lead : draw.trail;
    const [out,z,angle,h]=foot, s=this.s, p=this.p;
    const speed=Math.hypot(p.vx,p.vz);
    const cy=Math.cos(this.yaw), sy=Math.sin(this.yaw);
    const dx=s*(cy*f.side*out+sy*z), dz=s*(cy*z-sy*f.side*out);
    if(!stand || speed>.86) {
      // The captured run owns stance and stride length. Steer just the
      // unweighted ankle and let its correction die before the foot lands.
      if(!f.lock && !f.step && S.loco) {
        const w=S.offBall.w*ss(.012,.095,this.c.wp[f.ft].y-this.ank)*.41;
        f.ox+=dx*w*(1-Math.exp(-this.dt_*9));
        f.oz+=dz*w*(1-Math.exp(-this.dt_*9));
      }
      return false;
    }
    if(Math.hypot(f.lx-tx,f.lz-tz)>.265 || Math.abs(wrap(fy-f.ly))>.66) return false;
    const first=(draw.order===1)===lead;
    const start=first?.135:.455;
    if(!f.step && !o.step && u>=start && u<start+.16 && f.planted!==beat){
      f.planted=beat;
      if(h>0) {
        const cap=Math.min(1,.20/(Math.hypot(tx+dx-f.lx,tz+dz-f.lz)||1));
        f.step={t:0,d:clamp(beat.duration*.23,.125,.22),
          x:f.lx,z:f.lz,y:f.ly,h:clamp(h*s,.015,.068),
          plant:{x:f.lx+(tx+dx-f.lx)*cap,z:f.lz+(tz+dz-f.lz)*cap,
            y:fy+f.side*angle*D2R}};
      }
    }
    return true;
  }
  legs(t, dt, S, air, path) {
    if(S.pavement)return this.cityGait.solve(dt,S);
    const serving=!!(S.prep && S.stand && !S.carry && !air && !path);
    const c = this.c, s = this.s, p = this.p, [F0, F1] = this.feet; let need = serving?-.13*s:0; { const sT = S.loco ? S.ss : 1; this.sv = this.sv === undefined ? sT : this.sv + (sT - this.sv) * (1 - Math.exp(-13 * dt)); if (S.loco) { const k = this.sx === undefined ? 1 : 1 - Math.exp(-16 * dt); this.sx = lerp(this.sx || 0, S.dx, k); this.sz = lerp(this.sz || 0, S.dz, k); } else if (this.sx === undefined) this.sx = this.sz = 0; } /* stride length changes smoothly from one gait to the next */ const stand = S.stand && !air; this.fold = (this.fold || 0) + ((S.loco ? 1 : 0) - (this.fold || 0)) * (1 - Math.exp(-(S.loco ? 30 : 7) * dt));
    for (const f of this.feet) {
      if(path) {
        need=Math.max(need,this.strideFoot(f,path));
        // Preserve the planted ankle in pelvis space. Jumping early can
        // interrupt any step, not only the double-foot push.
        (f.lead??=V()).subVectors(f.g,c.wp[0]);
        (f.takeoff??=Q()).copy(f.q);
        continue;
      }
      const q = q3.copy(c.wq[f.ft]), A = c.wp[f.ft], toe = v1.copy(c.off[f.toe]).multiplyScalar(s).applyQuaternion(q).add(A); let tx = toe.x, tz = toe.z, ty = toe.y; if (Math.abs(this.sv - 1) > .004) { const al = (tx - c.wp[0].x) * this.sx + (tz - c.wp[0].z) * this.sz, k = al * (this.sv - 1); tx += this.sx * k; tz += this.sz * k; }
      const fw = v2.set(0, 0, 1).applyQuaternion(q), fu = v5.set(0, 1, 0).applyQuaternion(q), fy = Math.atan2(fw.x * fu.y - fu.x * fw.y, fw.z * fu.y - fu.z * fw.y), /* heading of the foot, also when the toes point straight down */ con = !air && !S.nofoot && (stand || (S.con & (f.i ? 2 : 1)) !== 0), o = f.i ? F0 : F1; { const sp = S.spread, k = 1 - Math.exp(-6 * dt); const k_ = S.spq ? (1 - Math.exp(-S.spq * dt)) * .6 : k * .5; this.spx = (this.spx || 0) + ((sp ? sp[0] : 0) - (this.spx || 0)) * k_; this.spz = (this.spz || 0) + ((sp ? sp[1] : 0) - (this.spz || 0)) * k_; if (Math.abs(this.spx) > .003 || this.spz > .003) { const sd = f.i ? -1 : 1, fd = (f.i === 1) === (this.seed > .5) ? 1 : -.45, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), dx = sd * this.spx * s, dz = fd * this.spz * s; tx += dx * cy + dz * sy; tz += -dx * sy + dz * cy; } } { const F_ = this.cf; if (F_ && (Math.abs(F_.hinge) > .1 || Math.abs(F_.shift) > .002 || Math.abs(F_.ahead) > .002)) { const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), b = Math.sin(F_.hinge * D2R) * .16 * s - F_.ahead; tx += sy * b - cy * F_.shift; tz += cy * b + sy * F_.shift; } }
      if(S.recover && !con){
        // After the toe lets go, fold the heel up first. The thigh
        // overtakes it on the return. Leave the plant and IK untouched.
        const u=(this.ph+(f.i?.05:.55))%1;
        const weight=S.recover*(1-f.cw)*s;
        const fold=ss(.045,.33,u)*(1-ss(.33,.64,u));
        const knee=ss(.24,.485,u)*(1-ss(.485,.646,u));
        const travel=weight*(.053*fold+.086*knee);
        ty+=weight*(.148*fold+.062*knee);
        tx+=S.dx*travel;
        tz+=S.dz*travel;
      }
      if (S.plant && f.side === S.plant[0]) {
        const dx = f.side * S.plant[1] * s, dz = S.plant[2] * s, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
        tx += dx * cy + dz * sy; tz += dz * cy - dx * sy;
      }
      if (S.kneel) { const fr = f.side === S.kside, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), dx = f.side * .115 * s, dz = (fr ? .37 : -.385) * s; tx = lerp(tx, c.wp[0].x + dx * cy + dz * sy, S.kneel); tz = lerp(tz, c.wp[0].z - dx * sy + dz * cy, S.kneel); } f.kn = (f.kn || 0) + ((S.kneel && f.side !== S.kside ? S.kneel : 0) - (f.kn || 0)) * (1 - Math.exp(-13 * dt)); f.tx = tx; f.tz = tz;
      if (con) {
        if (!f.lock) { f.lock = true; f.lx = tx + f.ox; f.lz = tz + f.oz; f.ly = wrap(fy + f.dy); f.step = null; const sp = Math.hypot(p.vx, p.vz); f.pos.set(f.lx, 0, f.lz); if (this.onStep && f.cw < .4 && sp > .8) this.onStep(sp, f.pos); } const er = Math.hypot(f.lx - tx, f.lz - tz), ey = wrap(f.ly - fy);
        const guided=S.courtStep && this.courtFoot(S,f,o,stand,tx,tz,fy);
        if (stand || S.re) { const v = Math.hypot(p.vx, p.vz); if (!guided && !f.step && !o.step && (er > (v > .25 ? .12 : stand ? .075 : .13) || Math.abs(ey) > .42) && er + Math.abs(ey) * .3 >= Math.hypot(o.lx - (o.tx ?? o.lx), o.lz - (o.tz ?? o.lz)) * .8) f.step = { t: 0, d: clamp(.24 - v * .05, .15, .24), x: f.lx, z: f.lz, y: f.ly, h: clamp(.035 + er * .16, .035, .10) }; }
        else if (er > (S.loco ? .42 : .30)) { f.lock = false; }
      } else {
        f.lock=false; f.step=null;
        if(S.courtStep && !air)this.courtFoot(S,f,o,false,tx,tz,fy);
      }
      if (f.step) { const st = f.step; st.t += dt; const u = Math.min(1, st.t / st.d), e = u * u * (3 - 2 * u), ld = (1 - u) * st.d + .05; const site=st.plant;
        f.lx=lerp(st.x, site?.x ?? tx+p.vx*ld, e);
        f.lz=lerp(st.z, site?.z ?? tz+p.vz*ld, e);
        f.ly=wrap(st.y+wrap((site?.y??fy)-st.y)*e); f.up = Math.sin(Math.PI * Math.min(1, u * 1.03)) * st.h; if (u >= 1) { f.step = null; f.up = 0; f.pos.set(f.lx, 0, f.lz); if (this.onStep && !site) this.onStep(1, f.pos); } } else f.up *= Math.exp(-20 * dt);
      if (f.lock) { f.ox = f.lx - tx; f.oz = f.lz - tz; f.dy = wrap(f.ly - fy); } else { const k = Math.exp(-(air ? 9 : 15) * dt); f.ox *= k; f.oz *= k; f.dy *= k; } f.cw = clamp(f.cw + (con && !f.step ? 1 : -1) * dt * 16, 0, 1);
      q.premultiply(q1.setFromAxisAngle(Y, f.dy)); if (f.kn > .01) q.multiply(q1.setFromAxisAngle(X, 66 * D2R * f.kn)); let y = lerp(ty, this.toeH, f.cw) + f.up; const off = v3.copy(c.off[f.toe]).multiplyScalar(s).applyQuaternion(q), ground = p.y < .6 && !S.nofoot || y < this.toeH ? 1 : 0; let ay = y - off.y; if (ground || S.nofoot) { const lift = Math.max(0, this.toeH * .9 - y, this.ank * .92 - ay); ay += lift; }
      const g = v4.set(tx + f.ox - off.x, ay, tz + f.oz - off.z), hip = c.wp[f.th], dx = g.x - hip.x, dz = g.z - hip.z, mx = this.leg * .997, dh = Math.sqrt(dx * dx + dz * dz); { const mn = this.leg * lerp(.30, .46, this.fold) * (S.nofoot ? 0 : ss(.42, .64, (hip.y - p.y) / this.leg)); if (dh < mn) g.y = Math.min(g.y, hip.y - Math.sqrt(mn * mn - dh * dh)); } /* a running leg never folds up completely */ if (f.cw > .3 && dh < mx) need = Math.max(need, hip.y - (g.y + Math.sqrt(mx * mx - dh * dh))); f.g = (f.g || V()).copy(g); f.q = (f.q || Q()).copy(q);
    }
    // A wide last stride can lower the pelvis. As the feet come back
    // under the server, keep the *signed* support height of the longer
    // leg. Never accumulate the old downward correction while waiting.
    if(serving){
      const desired=clamp(this.pdy+need,-.006*s,.050*s);
      const decay=1-Math.exp(-10*dt);
      this.pdy+=clamp((desired-this.pdy)*decay,-.43*s*dt,.37*s*dt);
    }else{
      const desired=air?0:clamp(this.pdy+need,0,(S.loco?.045:.13)*s);
      this.pdy+=(desired-this.pdy)*(1-Math.exp(-(air?16:need>0?30:6)*dt));
      if(need<=0 && Math.abs(this.pdy)<.002)this.pdy=0;
    }
    if (S.prep && stand) {
      // After a half turn, the planted running toes can still point away
      // from the net. Let the ankle pivot before the thighs would cross.
      const side=v7.set(1,0,0).applyQuaternion(c.wq[0]).setY(0).normalize();
      const gap=v8.copy(F0.g).sub(F1.g).dot(side);
      if(gap<.144*s) {
        const push=(.144*s-gap)*.5;
        F0.g.addScaledVector(side,push);
        F1.g.addScaledVector(side,-push);
      }
    }
    if(air && this.runup) {
      const phase=ss(0,.155,t-p.air.t0);
      for(const f of this.feet){
        f.g.lerp(v1.copy(c.wp[0]).add(f.lead),1-phase);
        f.q.slerp(f.takeoff,1-phase);
      }
    }
    this.kneeDir(dt); this.apart(S, dt);
    for (const f of this.feet) { this.bend(f.th, f.sh, f.ft, f.g, null, 1, f); const lt = q4.copy(c.q[f.toe]); if (f.kn > .01) lt.multiply(q1.setFromAxisAngle(X, -54 * D2R * f.kn)); c.wq[f.ft].copy(f.q); c.wq[f.toe].copy(f.q).multiply(lt); c.wp[f.toe].copy(c.off[f.toe]).multiplyScalar(s).applyQuaternion(f.q).add(c.wp[f.ft]); }
  }

  // ---------- hands to the ball ----------
  // Use the non-striking palm from the walk to the release. The centre is
  // resolved again after the wrist/jersey guards, in finishServe().
  serveGrip(S, ball, t, dt) {
    const a=this.p.act, idle=S.hold && a.k==='serveIdle';
    const tossing=a.k==='serve' && a.rel!=null && this.m.state==='toss' && ball?.path && t<a.rel+(a.style==='jump'?.93:.56)
      && (t<a.rel || this.grip?.action===a);
    if (!idle && !tossing) {
      this.grip=this.serveBall=this.preparing=this.serveContact=null;
      return;
    }
    const c=this.c, s=this.s, sd=this.left?-1:1, j=sd>0?7:14;
    const side=V(Math.cos(this.yaw),0,-Math.sin(this.yaw)).multiplyScalar(sd);
    const fore=V(Math.sin(this.yaw),0,Math.cos(this.yaw));
    const g=this.grip??={carry:+!!S.carry, phase:0, lift:0, reach:0, wide:0, start:V(), target:V(), center:V(), offset:V()};
    const release=tossing ? t-a.rel : -1;
    let turn=0, fall=0;
    if (idle) {
      g.carry+=(+!!S.carry-g.carry)*(1-Math.exp(-9*dt));
      const phase=S.drib||0, prep=S.prep;
      // Blend out of the running carry before changing grips at the line.
      const settle=1-Math.exp(-16*dt);
      g.lift+=(prep.lift-g.lift)*settle;
      g.reach+=(prep.reach-g.reach)*settle;
      g.wide+=(prep.wide-g.wide)*settle;
      const lift=g.lift;
      turn=S.dribW||0;
      fall=S.stroke?.fall || 0;
      g.target.copy(c.wp[0]).addScaledVector(side,s*(.342-.046*lift-.016*turn+g.wide))
        .addScaledVector(fore,s*(.252-.091*g.carry+.085*lift+.057*turn+g.reach+.105*turn*g.carry));
      g.target.y+=s*(.166+.29*lift-.018*g.carry);
      if(turn){
        const spin=S.turnBall;
        const top=spin ? (spin.height??(1.235+.034*spin.lift))-.019*spin.check : S.lob ? 1.16+.102*S.lob.hand :
          S.power>.7 ? (S.double?1.37:1.28) : 1.105;
        const axis=S.double ? (spin?.lane||0) : S.lob ? .37 : .335;
        const reach=spin ? (spin.reach??.365) : S.double ? .445 : S.lob ? .26 : .33;
        // A planted dribble stays over the same patch of floor, independent
        // of the pelvis dropping into the stroke. A walking one travels ahead.
        const anchor=V(this.p.x,(top+(S.stroke?.lift||0)*.045)*s,this.p.z+c.runwayZ)
          .addScaledVector(side,axis*s).addScaledVector(fore,reach*s);
        g.target.lerp(anchor,turn);
      }
      if(S.lob && S.lob.air===0 && g.inAir)this.onPush?.(g.target,.17);
      g.inAir=S.lob && S.lob.air>0;
      g.lead=S.double && S.stroke ? .17*s : 0;
      if(phase>=.5 && g.phase<.5){
        this.onBall?.(g.target.clone().addScaledVector(fore,g.lead).setY(BALL_R),S.power||.45);
      }
      if(S.stroke?.hit && !g.pushed){
        g.pushed=true;
        this.onPush?.(g.target,S.power||.45);
      }
      if(!S.stroke?.hit)g.pushed=false;
      g.phase=phase;
      g.turn=turn;
      g.gripAngle=this.gripAngle(S);
      g.twoHanded=S.double;
      g.action=null;
    } else {
      if(g.action!==a){
        g.action=a;
        g.released=false;
        g.lastHold=null;
        g.start.copy(this.serveBall || ball.path.p0);
        g.gather=ss(.015,.21,c.wp[0].y+.133*s-g.start.y);
        g.offset.set(0,0,0);
      }
      const lift=ss(a.t0,a.rel,t);
      // The run-up advances almost half a metre before release. A
      // world-space launch point would put the wrist through the face.
      const launch=V().copy(ball.path.p0);
      // Start near the supporting palm, then throw out in front.
      if(this.runup)launch.z=this.p.z+c.runwayZ-this.p.s*.56;
      const lead=V().subVectors(launch,c.wp[3]).dot(fore);
      launch.addScaledVector(fore,Math.max(0,.402*s-lead));
      // Keep a hand-width of clearance here. After a low bounce,
      // the forearm would otherwise be pushed aside by the shirt.
      if(a.style==='jump')launch.addScaledVector(side,.175*s);
      g.target.copy(g.start).lerp(launch,lift);
      const progress=clamp((t-a.t0)/(a.rel-a.t0),0,1);
      g.target.y=lerp(g.target.y,lerp(g.start.y,launch.y,progress),g.gather);
      // Pressing serve mid-bounce should gather the same ball, not spawn
      // a second one at the top of the toss.
      turn=(g.turn||0)*(1-ss(0,.85,lift));
      if(release<0) S.hold=1;
    }
    // On a low rebound approach from the outside of the rising ball.
    // Twisting from palm down to palm up through its centre would push
    // the ball to the opposite side of the fingers for a single frame.
    const gather=tossing && release<0 ? g.gather : 0;
    const ready=g.readyWrist??s, rise=(g.target.y-ready)/s;
    const scoop=gather*ss(-.40,-.07,rise)*(1-ss(-.055,.22,rise));
    const angle=lerp(lerp(.23,g.gripAngle??.23,turn),1.69,scoop);
    const palm=side.clone().multiplyScalar(-Math.sin(angle)).setY(Math.cos(angle));
    const wrist=g.target.clone().addScaledVector(fore,-.069*s).addScaledVector(palm,-BALL_R-.012*s);
    wrist.y-=(g.target.y-BALL_R)*(S.stroke?.hand||0);
    if(gather){
      // Wait for the rebound at the height of the previous dribble.
      const floor=Math.min(1.075*s,ready)-.013*s;
      wrist.y+=gather*Math.max(0,floor-wrist.y);
      wrist.addScaledVector(side,.028*s*scoop);
    }
    if(g.twoHanded && turn) {
      const other=sd>0?14:7;
      const opposite=palm.clone().reflect(side);
      const at=wrist.clone().addScaledVector(side,-2*wrist.clone().sub(g.target).dot(side));
      // Clear the spinning palm by its release gap as the other hand
      // takes the weight. Mirroring both wrists can pinch the ball.
      if(tossing)at.addScaledVector(side,-.038*s);
      const out=side.clone().multiplyScalar(-.69).addScaledVector(fore,-.68).setY(-.85);
      this.bend(other,other+1,other+2,at,out,turn,{dir:out});
      this.setHand(-sd,fore,opposite,turn,'cradle');
    }
    const pole=side.clone().multiplyScalar(.58).addScaledVector(fore,-.84).setY(-.87);
    // Keep the tossing arm high for the first stride, then flow into
    // the backswing. The ball still leaves on the input clock.
    const weight=1-ss(.004,.25,release);
    g.release=release;
    if(weight===0) return;
    const rel=Q().copy(c.wq[j+1]).invert().multiply(c.wq[j+2]);
    this.bend(j,j+1,j+2,wrist,pole,weight,{dir:pole});
    this.hinge(sd,weight);
    c.wq[j+2].copy(c.wq[j+1]).multiply(rel);
    this.setHand(sd,fore,palm,weight,'cradle');
    if(idle && !S.carry && !S.turnBall) {
      this.fgt[-sd]=[HANDS.soft,.92];
      const h=S.prep.cue;
      if(h) {
        const o=this.armSpot(h.q,-sd);
        o.tg.add(v1.set(-sd*h.x,h.y,h.z).multiplyScalar(s).applyQuaternion(c.wq[3]));
        o.sign=2;
        this.putArm(-sd,o,h.w);
      }
    }
    g.fall=fall;
    g.hand=j+2;
    g.side=sd;
  }

  gripAngle(S) {
    if(S.turnBall)return 1.39;
    if(S.lob)return .11;
    return S.double ? 1.83+.54*(S.stroke?.push||0) : Math.PI-.09;
  }

  // Final wrist correction after the finger and sleeve guards. Solve each
  // palm against the same sphere. Keep both arms at their original lengths.
  fitDribble() {
    const g=this.grip, c=this.c, s=this.s, S=this.S;
    const fore=V(Math.sin(this.yaw),0,Math.cos(this.yaw));
    const center=g.target.clone();
    center.y-=(center.y-BALL_R)*(S.stroke?.hand||0);
    for(const sd of S.double ? [1,-1] : [g.side]){
      const h=sd>0?9:16, side=V(fore.z,0,-fore.x).multiplyScalar(sd);
      const turn=S.turnBall, swipe=turn?.hand===sd;
      // Build the tangent and inward palm in the server's own frame.
      // The support hand stays on the shell even as it trades height and
      // depth with the driving hand. The shoulders keep facing the court.
      const sign=swipe ? 1 : -1;
      let angle=this.gripAngle(S), sweep=0, wrap=.21, yaw=0;
      if(turn?.exchange!=null){
        const d=turn.exchange*sign, high=turn.overhead||0;
        angle+=.60*d-.18*high;
        yaw=sd*d*.51;
        sweep=.30+.47*d+high*.69;
        wrap-=.19*d;
      }else if(turn?.stack!=null){
        angle+=sign*turn.stack*(swipe ? 1.43 : .84);
        sweep=sign*turn.stack*(.81+.49*sign*turn.slide);
        wrap+=sign*.21*turn.slide;
      }else if(turn){
        angle+=swipe ? 1.13*turn.lift-.48*turn.load : -.49*turn.cradle;
        if(swipe){
          sweep=.51*turn.release;
          wrap+=.075*turn.load-.22*turn.release;
        }
      }
      const palm=side.clone().multiplyScalar(-Math.sin(angle)).setY(Math.cos(angle));
      const pole=side.clone().multiplyScalar(turn ? 1.26 : .64).addScaledVector(fore,turn ? -.18 : -.75).setY(turn ? -.72 : -.86);
      const tangent=fore.clone();
      if(turn){
        const arc=side.clone().multiplyScalar(Math.cos(angle)).setY(Math.sin(angle));
        tangent.multiplyScalar(Math.cos(sweep)).addScaledVector(arc,Math.sin(sweep));
        if(yaw){
          tangent.applyAxisAngle(Y,yaw);
          palm.applyAxisAngle(Y,yaw);
        }
        if(turn.stack && swipe)pole.y+=1.1*turn.stack;
        const axis=tangent.clone();
        tangent.multiplyScalar(Math.cos(wrap)).addScaledVector(palm,Math.sin(wrap));
        palm.multiplyScalar(Math.cos(wrap)).addScaledVector(axis,-Math.sin(wrap));
      }
      // Both forearm capsules must clear the held sphere. Otherwise
      // the final contact pass can eject a ball trapped between wrists.
      // With a downward palm, place the heel far enough behind the
      // thumb for the forearm capsule to clear the descending shell.
      const heel=turn ? .087 : S.lob ? .069 : S.double ? .098 : .116;
      const at=center.clone().addScaledVector(tangent,-heel*s).addScaledVector(palm,-BALL_R-.012*s);
      const w=ss(.50,1,g.turn);
      if(!w)continue;
      this.bend(h-2,h-1,h,at,pole,w,{dir:pole});
      this.setHand(sd,tangent,palm,w,'cradle');
      c.curl();
      const k=sd>0?0:1;
      feel(c.u.uFg.value,k*5,c.bind[9],c.pts[k]);
      const axis=V(), diff=V(), normal=V();
      const passes=turn?14:S.press>.55?12:7;
      for(let j=0;j<passes;j++){
        if(turn)braceWrist(c,h-2,37,22);
        else braceWrist(c,h-2,S.stroke?32:40,S.stroke?17:22);
        fitWrist(c,h-2);
        const hand=c.handPieces(k);
        let gap=Infinity;
        for(let i=0;i<hand.a.length;i++){
          axis.subVectors(hand.b[i],hand.a[i]);
          diff.subVectors(hand.a[i],center);
          diff.addScaledVector(axis,clamp(-diff.dot(axis)/(axis.lengthSq()||1),0,1));
          const d=diff.length()-hand.r[i]-BALL_R;
          if(d<gap){gap=d;normal.copy(diff);}
        }
        const pad=.0005+(swipe ? .038*turn.release : 0);
        if(Math.abs(gap-pad)<.0002)break;
        at.copy(c.wp[h]).addScaledVector(normal.normalize(),(pad-gap)*w);
        this.bend(h-2,h-1,h,at,pole,1,{dir:pole});
        for(let k=h+1;k<=h+3;k++)this.one(k);
      }
      if(w>.95)this.clearGripElbow(h-2,side,.026);
    }
    if(g.turn<.99 || !this.armsClear())c.clearChest();
  }

  finishServe(ball,t) {
    const g=this.grip;
    if(!g) return;
    const c=this.c, q=c.wq[g.hand], s=this.s, pos=g.center;
    // Start slightly inside the supporting palm. displayBall resolves the
    // actual curled fingers before the release offset is used for flight.
    // A fixed clearance can leave daylight as the thumb opens on pickup.
    pos.copy(c.wp[g.hand]).add(V(g.side*(.076-.009*(g.turn||0))*s,-BALL_R+(.005*g.carry)*s,0).applyQuaternion(q));
    if (!g.turn && g.release<=0) pos.copy(displayBall(pos,[c]));
    if(g.turn && !g.action){
      pos.lerp(g.target,ss(.18,1,g.turn));
      if(g.fall>0)pos.y=BALL_R+(g.target.y-BALL_R)*(1-g.fall);
      if(this.S.stroke?.air!=null)pos.y=this.S.stroke.air;
      if(this.S.lob)pos.y+=this.S.lob.air*g.turn;
      // Keep the low, free part of a hard bounce ahead of the stride,
      // including the first frame of an above-the-head rebound.
      if(g.lead){
        const extra=ss(.85,.16,pos.y)*g.lead;
        pos.x+=Math.sin(this.yaw)*extra;
        pos.z+=Math.cos(this.yaw)*extra;
      }
    }
    if(!g.action)g.readyWrist=c.wp[g.hand].y;
    // Both the spin grip and the toss can move a wrist after the arm
    // solver. Continue from the visible release, including its last
    // correction in the step already measured for this frame.
    if((g.twoHanded || g.action) && this.finalArms){
      for(let k=0;k<2;k++){
        const j=k?14:7,h=this.finalArms[k];
        const visible=h.delta.subVectors(c.wp[j+2],c.wp[j]);
        if(this.dt_>0)h.velocity.add(visible).sub(h.position);
        h.position.copy(visible);
        h.pole.subVectors(c.wp[j+1],c.wp[j]);
      }
    }
    if(g.action){
      // Reach down until the rebound reaches the cupped palm. Never
      // stretch an arm to retrieve a ball still below knee height.
      if(g.gather && g.release<=0) pos.lerp(g.target,g.gather*ss(0,.09,pos.y-g.target.y));
      if(g.release<=0) {
        g.offset.subVectors(pos,ball.path.p0);
        g.lastHold=g.release;
      }
      else {
        if(!g.released){
          // Interpolate the exact frame where the fingers let go. The
          // first airborne frame must not include another frame of arm travel.
          const fraction=g.lastHold==null?1:-g.lastHold/(g.release-g.lastHold);
          g.offset.lerp(v1.subVectors(pos,ball.path.p0),fraction);
        }
        g.released=true;
        // Project the visible throw along the full approach. Match the
        // original flight before the earliest legal swing, with no jump
        // in position or velocity as the impact solver takes ownership.
        const end=g.action.style==='jump'?.92:.55;
        const u=clamp(g.release/end,0,1);
        pos.copy(ball);
        pos.z+=g.offset.z*(1-u)*(1-u)*(1+.65*u-.82*u*u);
        const fade=1-ss(0,.22,g.release);
        pos.x+=g.offset.x*fade;
        pos.y+=g.offset.y*fade;
      }
    }
    pos.copy(displayBall(pos,[c]));
    this.serveBall=pos;
    if(g.release>=.22){this.serveContact=null;return;}
    const hit=this.serveContact??={};
    // Local -Y points out of the palm. Only a real push compresses the
    // ball; carrying it and turning it over leave the panels round.
    const normal=v1.set(0,-1,0).applyQuaternion(q);
    if(this.S.double)normal.set(0,-1,0);
    hit.nx=normal.x; hit.ny=normal.y; hit.nz=normal.z;
    hit.power=this.S.power||.45;
    hit.dribbling=g.fall>0 || this.S.stroke?.air!=null;
    hit.bouncePlan=this.S.bouncePlan;
    hit.spinPlan=this.S.spinPlan;
    hit.turn=this.S.turnBall;
    hit.seam=hit.turn?.angle;
    if(hit.turn)hit.seamYaw=this.yaw;
    // Start tracking on the pickup, before the first release.
    hit.lob=!!(this.preparing?.toss && this.S.carry);
    hit.floor=pos.y<=BALL_R+.001 ? (this.S.floorLoad || 1) : 0;
    hit.hand=this.S.press||0;
  }

  // Draw the setter's window as a pair. A regulation ball stays the same
  // size for every player, so scale the finger reach, not the ball radius.
  setWindow(K,W) {
    const a=this.p.act, c=this.c, d=W.d;
    if (a.whiff || a.none!=null || this.S.missedDig || d<=-.21 || d>=.18) return;
    const weight=ss(-.21,-.032,d)*(1-ss(.063,.18,d));
    const lift=ss(.014,.114,d), back=a.dir==='back', dump=!!a.dump;
    const front=V(Math.sin(this.yaw),0,Math.cos(this.yaw)), side=V(front.z,0,-front.x);
    const prep=1-ss(-.18,-.010,d), size=c.scale-1;
    const center=V().copy(K.p).lerp(c.wp[5].clone().addScaledVector(front,.16).addScaledVector(Y,.30),prep);
    const before=this.saveReach(), shape=HANDS.cradle;
    before.grip=true;
    before.joined=c.joined;
    before.fg??=c.fg.map(v=>v.clone());
    c.fg.forEach((v,i)=>{
      before.fg[i].copy(v);
      const [x,y,z]=shape.g[i%5];
      v.set(lerp(v.x,x,weight),lerp(v.y,y,weight),lerp(v.z,z||0,weight),v.w*(1-weight));
    });
    for (const sd of [1,-1]) {
      const j=sd>0?7:14, h=j+2, guide=dump && sd!==(this.left?1:-1);
      // Thumbs behind the ball, palms tipped up. Turn out the elbows as
      // the pass arrives, then let the fingers extend along the release.
      const wide=.0853+.028*prep+.030*lift+(guide ? .055+.075*lift : 0);
      const push=dump ? .086 : back ? -.056 : .043;
      const wrist=center.clone().addScaledVector(side,sd*wide)
        .addScaledVector(front,-.033+.047*size+push*lift-(guide ? .036 : 0));
      wrist.y+=-.1195-.092*size+(guide ? -.038-.145*lift : .080*lift);
      const pole=side.clone().multiplyScalar(sd*.68).addScaledVector(front,.57).setY(-.28);
      this.bend(j,j+1,h,wrist,null,weight,{dir:pole});
      const stroke=guide ? -.24 : lift*(dump ? .82 : back ? -.16 : .37);
      const fingers=V(0,.919,0).addScaledVector(side,.013*sd)
        .addScaledVector(front,-.393).normalize().applyAxisAngle(side,stroke);
      const palm=V(0,.295,0).addScaledVector(side,-sd*.68)
        .addScaledVector(front,.671).applyAxisAngle(side,stroke);
      palm.addScaledVector(fingers,-palm.dot(fingers)).normalize();
      const basis=(this.m5??=new THREE.Matrix4()).makeBasis(fingers.clone().multiplyScalar(sd),palm.clone().negate(),
        V().crossVectors(fingers,palm).multiplyScalar(-sd));
      c.wq[h].slerp(Q().setFromRotationMatrix(basis),weight);
      for (let n=h+1;n<=h+3;n++) {
        this.one(n);
        const local=n===h+3 ? Q().setFromEuler(e1.set(0,sd*shape.e[1],sd*shape.e[2])) : Q();
        c.wq[n].slerp(local.premultiply(c.wq[c.par[n]]),weight);
      }
    }
    c.curl();
    for (const k of [0,1]) feel(c.u.uFg.value,k*5,c.bind[9],c.pts[k]);
  }

  reach(S, ball, t, air, dt) {
    const c = this.c, s = this.s, p = this.p, K = S.ik, both = S.hold; if (!ball) return; const fw = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), left = V(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), bp = K && K.p ? V(K.p.x, K.p.y, K.p.z) : V(ball.x, ball.y, ball.z);
    const go = (sd, tg, w, pole) => { const u = sd > 0 ? 7 : 14, f = u + 1, h = u + 2; const rel = q4.copy(c.wq[f]).invert().multiply(c.wq[h]); this.bend(u, f, h, tg, pole, w,K?.k==='blk' && K.w>.65?{dir:pole}:null); c.wq[h].copy(c.wq[f]).multiply(rel); for (const b of [h + 1, h + 2, h + 3]) this.one(b); };
    // each hand is pulled toward its target by an offset that can only change as fast as an arm can move
    for (const sd of [1, -1]) {
      const D = this.hd[sd], h = sd > 0 ? 9 : 16, des = v9.set(0, 0, 0), kw = K ? Math.max(K.w, K.f || 0, K.prepare || 0) : 0; if (K && kw > .01 && K.h.includes(sd > 0 ? 'L' : 'R')) {
        const side = left.clone().multiplyScalar(sd), tg = bp.clone(); let pole;
        if (K.k === 'set') { if (K.f > .001) { const cr = v8.copy(c.wp[5]).addScaledVector(fw, .14 * s); cr.y += .235 * s; tg.copy(cr).lerp(bp, ss(0, 1, K.w)); } /* no ball yet: where it will sit, just above the forehead */ tg.addScaledVector(side, .0823 * s).addScaledVector(fw, -.0632 * s); tg.y -= .1039 * s; pole = side.clone().addScaledVector(fw, .5); pole.y -= .35; } /* where the wrist is when all ten finger pads lie on the ball (dev/hand/cradle.mjs) */ else if (K.k === 'plat') { tg.addScaledVector(side, .021 * s).addScaledVector(fw, this.court?.044:-.025); tg.y -= .149 + (K.sink || 0); pole = V(0, -1, 0).addScaledVector(side, .4); } else if (K.k === 'dive') { tg.addScaledVector(side, .021 * s).addScaledVector(fw, -.03); tg.y = Math.max(.060, tg.y - .146); pole = side.clone(); pole.y += .3; } else if (K.k === 'slide') { tg.addScaledVector(fw, -.092 * s); tg.y = Math.max(.045, tg.y - (K.fist?.143:.117)); pole = side.clone().multiplyScalar(-.3); pole.y += .8; } else if (K.k === 'five') { tg.addScaledVector(fw, -.035); tg.y -= this.palm * .7; pole = side.clone(); pole.y -= .7; } else if (K.k === 'pat') { tg.y -= .01; pole = side.clone(); pole.y -= .9; } else if (K.k === 'blk') {
          // Keep the near-side hand behind the ball on a solo reach.
          // For a low attack fold the elbows out and down, rather than
          // lifting both elbows over wrists that are already on the tape.
          const pair=K.h.length>1;
          const low=ss(.42,.13,bp.y-c.wp[h-2].y);
          tg.addScaledVector(side,pair?.100:0);
          tg.z=p.s*(.045+.112*(S.wall?.give||0)+.068*low);
          tg.y-=.077*s+.044*(S.wall?.snap||0);
          pole=side.clone().multiplyScalar(.66).addScaledVector(fw,-.47).setY(-.58-.43*low);
        } else if (K.k === 'hit') {
          // Meet the back of the ball with the open palm, or the pads for a tip.
          tg.addScaledVector(fw, K.tip ? -.084 : -.113);
          tg.y -= (K.tip ? .188 : .112) * s;
          pole = side.clone().addScaledVector(fw, -.4);
          pole.y -= .2;
        } else { tg.addScaledVector(fw, -.058); tg.y -= this.palm * .62 - .02; pole = side.clone().addScaledVector(fw, -.4); pole.y -= .2; }
        const root=c.wp[sd>0?7:14], arm=this.Lua+this.Lfa;
        let w=kw;
        if(K.prepare) {
          // Blend to an attainable point on the arm's arc so a distant
          // ball cannot multiply the hand speed, then extend for contact.
          tg.sub(root);
          if(!K.fist) {
            const along=tg.dot(fw), across=tg.dot(side);
            const lead=ss(.34,.85,kw);
            tg.addScaledVector(side,Math.max(0,lerp(.126,-.045,lead)-across));
            tg.addScaledVector(fw,Math.max(0,.235-along));
            pole.copy(side).multiplyScalar(.78).y=.46;
          }
          tg.clampLength(0,arm*1.02).add(root);
          D.slide=t;
        }else w*=1-clamp((tg.distanceTo(root)-arm*1.55)/.5,0,1);
        des.copy(tg).sub(c.wp[h]).multiplyScalar(w);
        D.pole=pole;
      }
      const releasing=!K && S.missedDig && t>=D.slide && t-D.slide<.17;
      const lim = (K?.k==='hit' ? 22 : releasing ? 2.16 : 11) * dt, df = des.sub(D), l = df.length(); if (l > lim) df.multiplyScalar(lim / l); D.add(df); if (D.lengthSq() > 9e-6 && D.pole) go(sd, V().copy(c.wp[h]).add(D), 1, D.pole); if (K && K.k === 'set' && kw > .01 && K.h.includes(sd > 0 ? 'L' : 'R')) { const inn = left.clone().multiplyScalar(-sd); this.setHand(sd, V(0, .988, 0).addScaledVector(inn, -.013).addScaledVector(fw, -.153).normalize(), inn.multiplyScalar(.68).addScaledVector(fw, .723).addScaledVector(Y, .12).normalize(), kw * .97, 'cradle'); }
      if (K?.k==='blk' && kw>.01 && K.h.includes(sd>0?'L':'R')) {
        // Solve again after bending the elbows. Otherwise the palm
        // inherits the elbow roll and turns in like an overhead set.
        const cue=SIGNATURE[p.key];
        const press=cue?.play==='blk' ? cue.motion[1] : .17;
        const roll=S.wall ? S.wall.roll : 0;
        const fingers=V(0,1,0).addScaledVector(fw,press+roll).addScaledVector(left,.065*sd).normalize();
        this.setHand(sd,fingers,fw,kw,'five');
      }
      if (K?.k === 'slide' && K.j > .01) {
        const active = K.h === (sd > 0 ? 'L' : 'R');
        if (!active) {
          // Counterbalance behind the body. Only brake after the ball has left.
          const land = ss(.018, .155, t - p.act.tc);
          const brace = c.wp[sd > 0 ? 7 : 14].clone()
            .addScaledVector(left, sd * lerp(.24, .16, land) * s)
            .addScaledVector(fw, lerp(this.court?-.235:-.04, .12, land) * s);
          brace.y = lerp((this.court?.156:.125) * s, .07, land);
          go(sd, brace, K.j, left.clone().multiplyScalar(sd*.3).addScaledVector(fw,-1).addScaledVector(Y,.12));
          const line = c.wp[h].clone().sub(c.wp[h-1]).normalize();
          this.setHand(sd, line, V(0,-1,0), K.j, 'flat');
        } else if (K.fist) {
          const line=c.wp[h].clone().sub(c.wp[h-1]).normalize();
          this.setHand(sd,line,V(0,-1,0),K.j,'fist');
        } else this.setHand(sd, fw, V(0,-1,0), K.j, 'flat');
      }
      if (K && K.k === 'five' && K.w > .01 && K.h.includes(sd > 0 ? 'L' : 'R')) this.setHand(sd, V(0, 1, 0).addScaledVector(fw, .25).normalize(), fw, K.w, 'open');
    }
    // Lead with the free hand, then pull the elbow back as the hitting shoulder comes through.
    if (this.sw && p.act.k === 'hit' && !this.sw.tip && !p.act.decoy) {
      const sd = -this.sw.sd, d = this.sw.d, pull = ss(-.20 + .06 * this.quickness, -.012, d);
      const weight = ss(-.39, -.21, d) * (1 - ss(.065, .26, d)) * (this.court?.24:1);
      if (weight > 0) {
        const anchor = c.wp[sd > 0 ? 7 : 14], out = left.clone().multiplyScalar(sd);
        const wrist = anchor.clone().addScaledVector(fw, s * (.28 - .06 * pull))
          .addScaledVector(out, s * (.05 + .065 * pull)).addScaledVector(Y, s * (.43 - .64 * pull));
        go(sd, wrist, weight, out.addScaledVector(fw, -.85).addScaledVector(Y, -.7));
      }
    }
    // The dive clip spreads the arms while the chest drops. Once the
    // fingers meet, don't reopen the grip just before the contact.
    const keep=K?.k==='dive'?.155*ss(.54,.93,K.j||0):0;
    c.joined=K && (K.k==='plat'||K.k==='dive') && K.h.length>1 ?
      Math.max(K.w,K.j||0)*(1-ss(.42,.70,c.wp[9].distanceTo(c.wp[16])/s-keep)):0;
    if(c.joined>.02)this.clasp(c.joined,K.k);
  }
  // The grip of every forearm pass: one hand is a fist, the other is wrapped round it, the thumbs lie side by side on top and point ahead and down (the wrists are pressed down).
  // Where the two hands sit against each other was worked out on the real fingers (CLASP), so the wrists are brought exactly there first.
  clasp(w, kind) {
    const c = this.c, W = c.wp, s = this.s, G = CLASP, D = V().subVectors(W[9], W[8]).normalize().add(V().subVectors(W[16], W[15]).normalize()).normalize(), sd = V().subVectors(W[9], W[16]); sd.addScaledVector(D, -sd.dot(D)); // The wrist difference becomes unreliable as the palms cross.
    const across = V().subVectors(W[7], W[14]);
    across.addScaledVector(D, -across.dot(D)).normalize();
    if (sd.dot(across) < 0) sd.negate();
    sd.normalize().lerp(across, .75).normalize();
    const U = V().crossVectors(D, sd).normalize();
    const a = (kind === 'dive' ? 12 : this.court?10:28) * D2R, Dp = V().copy(D).multiplyScalar(Math.cos(a)).addScaledVector(U, -Math.sin(a)), Up = V().copy(U).multiplyScalar(Math.cos(a)).addScaledVector(D, Math.sin(a)), ps = (kind === 'dive' ? 20 : 17) * D2R, Sx = V().copy(sd).multiplyScalar(Math.cos(ps)).addScaledVector(Dp, Math.sin(ps)), Dx = V().copy(Dp).multiplyScalar(Math.cos(ps)).addScaledVector(sd, -Math.sin(ps)), tr = v => V().copy(Sx).multiplyScalar(v[0]).addScaledVector(Up, v[1]).addScaledVector(Dx, v[2]); // pressed down, and turned a little toward the fist's side so that neither wrist has to give more than it can
    const mid = V().addVectors(W[9], W[16]).multiplyScalar(.5), off = tr(G.d).multiplyScalar(.5 * s), left = V(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    // The arms of a platform are straight. When one shoulder is farther from the hands than the other, the far one comes forward and the near one goes back (the shoulder blades do that), so that neither elbow has to fold.
    { const dL = V().copy(mid).addScaledVector(off, 1).distanceTo(W[7]), dR = V().copy(mid).addScaledVector(off, -1).distanceTo(W[14]), th = clamp((dL - dR) * .5 / (.105 * s), -.32, .32) * w; if (Math.abs(th) > .01) { const up = V(0, 1, 0).applyQuaternion(c.wq[3]); q1.setFromAxisAngle(up, -th); for (const k of [6, 13]) { c.wq[k].premultiply(q1); for (let b = k + 1; b <= k + 6; b++) { c.wq[b].premultiply(q1); W[b].sub(W[k]).applyQuaternion(q1).add(W[k]); } } } }
    for (let it = 0; it < 3; it++) for (const q of [1, -1]) { const u = q > 0 ? 7 : 14, tg = V().copy(mid).addScaledVector(off, q), r = (W[u + 1].distanceTo(W[u]) + W[u + 2].distanceTo(W[u + 1])) * .994, d = tg.distanceTo(W[u]); if (d > r) mid.addScaledVector(tg.sub(W[u]).normalize(), r - d); } // both wrists must be within reach, or the hands would not sit the way they were fitted: the whole grip gives way toward the shoulders
    for (const q of [1, -1]) { const u = q > 0 ? 7 : 14, f = u + 1, h = u + 2, rel = q4.copy(c.wq[f]).invert().multiply(c.wq[h]), pole = kind === 'dive' ? V().copy(left).multiplyScalar(q).setY(.3) : V(0, -1, 0).addScaledVector(left, q * .4); this.bend(u, f, h, V().copy(mid).addScaledVector(off, q), pole, w); c.wq[h].copy(c.wq[f]).multiply(rel); }
    this.setHand(1, tr(G.L.F), tr(G.L.P), w, 'pwrap'); this.setHand(-1, tr(G.R.F), tr(G.R.P), w, 'pfist');
  }
  // A dink is guided by the finger pads from below and behind the ball.
  // Leave the elbow a little room and reach up before the fingers follow.
  softTouch(K,o) {
    const weight=ss(-.105,-.020,o.d)*(1-ss(.019,.110,o.d));
    if(!weight||!K.p)return;
    const {p,c}=this,k=o.sd<0?1:0,j=k?14:7,sd=(k?1:-1)*p.s;
    const yaw=clamp(Math.atan2(-p.s*Math.sin(this.yaw),-p.s*Math.cos(this.yaw)),-.3,.3);
    const aim=V(-p.s*Math.sin(yaw),.58,-p.s*Math.cos(yaw)).normalize();
    const base=c.wp[j];
    const fingers=V(clamp((K.p.x-base.x)*.85,-.32,.32),1,-.22*p.s).normalize();
    const pole=V(sd*.64,-.32,p.s*.91);
    const goal=V().copy(K.p).addScaledVector(fingers,-.149*c.scale).addScaledVector(aim,-BALL_R-.009*c.scale);
    const reach=base.distanceTo(c.wp[j+1])+c.wp[j+1].distanceTo(c.wp[j+2]);
    this.saveReach();
    const delta=V().subVectors(goal,base);
    const diff=Math.max(0,delta.length()-.985*reach);
    if(diff>0){
      delta.setLength(Math.min(.030,diff)*weight);
      for(const v of c.wp)v.add(delta);
    }
    this.bend(j,j+1,j+2,goal,null,weight,{dir:pole});
    this.setHand(o.sd,fingers,aim,weight,'soft');
    c.curl();
    feel(c.u.uFg.value,k*5,c.bind[9],c.pts[k]);
    // Roll the fingertip pads towards the panel by opening the elbow.
    // Leave only a small residual for the reach of the airborne body.
    const closest=V();
    for(let pass=0;pass<=6;pass++){
      carryPalm(c,j,15);
      braceWrist(c,j,12,8);
      const mesh=c.handPieces(k);
      let max=-Infinity;
      for(let i=0;i<mesh.a.length;i++){
        const pt=mesh.a[i].dot(aim)>mesh.b[i].dot(aim)?mesh.a[i]:mesh.b[i];
        const d=pt.dot(aim)+mesh.r[i];
        if(d>max){max=d;closest.copy(pt).addScaledVector(aim,mesh.r[i]+BALL_R+.0005);}
      }
      delta.subVectors(K.p,closest).multiplyScalar(weight);
      if(pass===6 || delta.lengthSq()<.00000025)break;
      c.shift(j,delta.clampLength(0,.036));
    }
    delta.clampLength(0,.013*weight);
    for(const v of c.wp)v.add(delta);
  }
  // The free blocker keeps her lane. Above the wall, press forward
  // instead of stretching through a lob. At a seam keep some width
  // for the other player's palm. Sweep a capsule along the crossing,
  // so the arm doesn't flinch sideways for one frame at high speed.
  holdLane(lane,t) {
    const d=t-lane.tn, p=this.p, c=this.c;
    const w=ss(-.124,-.023,d)*(1-ss(.052,.161,d));
    if(!w)return;
    const a=V().copy(lane.a), z=V().copy(lane.z);
    const x=V(), y=V(), give=V(), offset=V();
    for(const k of [0,1]){
      const j=k?14:7, h=c.wp[j+2];
      if(h.x<Math.min(a.x,z.x)-.42 || h.x>Math.max(a.x,z.x)+.42 || h.y<Math.min(a.y,z.y)-.36)continue;
      const home=h.clone();
      for(let step=0;step<6;step++) {
        // Evaluate the gap with the same palm that reaches the screen.
        // A wrist angled away from the lane can otherwise straighten
        // back across the path when its last rotation is damped.
        carryPalm(c,j,14);
        braceWrist(c,j,14,9);
        let gap=.007;
        const hand=c.handPieces(k);
        for(let i=0;i<hand.a.length;i++){
          const dist=segseg(hand.a[i],hand.b[i],a,z,x,y)-hand.r[i]-BALL_R-(lane.pass?.038:0);
          if(dist<gap){gap=dist;give.copy(x).sub(y);}
        }
        if(gap>=.007)break;
        const over=ss(-.03,.14,Math.min(a.y,z.y)-p.hand(lane.tn));
        give.x+=lane.side*(lane.pass?.105:.035)*(1-over);
        give.y=Math.min(0,give.y)-over*.095;
        if(give.lengthSq()<.00001)give.set(0,-1,0);
        this.saveReach();
        c.shift(j,give.setLength(Math.min(.088,.008-gap)));
        fitWrist(c,j);
      }
      if(w<1 && h.distanceToSquared(home)>1e-10){
        c.shift(j,offset.subVectors(home,h).multiplyScalar(1-w));
        fitWrist(c,j);
      }
    }
  }
  // Solve the last centimetres after the pose filters and wrist limits.
  // Use the outer capsules of this player's actual bent fingers. Never
  // change the simulation position, arm lengths or ball during contact.
  joustTarget(a,d) {
    // Keep a channel for the ball to enter and leave. The same pair of
    // wrists cannot stay locked on the net while the ball flies past.
    const approach=a.incoming ? 1-ss(-.045,0,d) : 0;
    const open=a.escape>0 ? ss(a.pin-.002,a.pin+.065,d) : 0;
    const lane=approach+open;
    if(!lane)return a.bp;
    return {x:a.bp.x-.18*lane*this.p.s,y:a.bp.y+.07*lane,z:a.bp.z+this.p.s*.116*lane};
  }
  sealBlock(K,t) {
    const c=this.c, p=this.p, a=this.airA, point=K.p;
    const d=t-a.bt, w=ss(-.115,-.023,d)*(1-ss(.041,.127,d));
    if(!w || !point)return;
    this.saveReach();
    const v=V(), axis=V(), delta=V(), normal=V();
    const front=V(0,0,p.s);
    // Even with a two-hand read only the near hand seals the ball.
    // Commit to a side once, so a drift over centre cannot swap arms.
    if(this.wallRead?.a!==a) {
      const right=K.h.length===1 ? K.h==='R' : (point.x-p.x)*p.s>=0;
      this.wallRead={a,k:right?1:0};
    }
    for(const k of [0,1]) {
      const active=k===this.wallRead.k;
      const j=k?14:7, side=(k?1:-1)*p.s;
      const shoulder=c.wp[j], elbow=c.wp[j+1];
      const reach=shoulder.distanceTo(elbow)+elbow.distanceTo(c.wp[j+2]);
      // Reach obliquely across the tape; the elbow trails the wrist.
      // Slide the contact up the fingers according to the actual span,
      // rather than forcing every height to meet one spot on the palm.
      const aim=V().subVectors(point,shoulder);
      // Keep the elbow on its own side when the ball arrives low.
      // A fixed back/down pole becomes parallel to the reach there and
      // can flip the elbow in front of the face in one frame.
      const low=1-ss(.24,.43,aim.y/c.scale);
      const dir=V(side*(.23+.12*low),-.15-.85*low,p.s*(1.05-.52*low));
      const along=V(aim.x*.70,Math.max(.24,aim.y+.043),Math.min(-.13,aim.z*p.s-.05)*p.s).normalize();
      const palm=front.clone().negate().addScaledVector(along,p.s*along.z).normalize();
      const target=V().copy(point).addScaledVector(palm,-BALL_R-.016*c.scale);
      const pad=clamp(target.distanceTo(shoulder)-reach*.971,(.067-.01*low)*c.scale,.146*c.scale);
      target.addScaledVector(along,-pad);
      if(!active){
        target.set(shoulder.x+side*.032+clamp((point.x-p.x)*.39,-.16,.16),
          shoulder.y+reach*.90,p.s*.055);
      }
      this.bend(j,j+1,j+2,target,null,w,{dir});
      const fingers=V().subVectors(c.wp[j+2],elbow).normalize();
      fingers.lerp(active?along:V(side*.060,1,-p.s*.45).normalize(),.52).normalize();
      this.setHand(k?-1:1,fingers,front.clone().negate(),w,'five');
      // Include the blocking pose's finger spread, not the previous
      // frame's curls (e.g. just released a two-hand set).
      c.curl();
      feel(c.u.uFg.value,k*5,c.bind[9],c.pts[k]);
      for(let pass=0;pass<8;pass++){
        carryPalm(c,j,14);
        braceWrist(c,j,14+30*(1-w),9+11*(1-w));
        const hand=c.handPieces(k);
        let gap=9;
        for(let i=0;i<hand.a.length;i++){
          axis.subVectors(hand.b[i],hand.a[i]);
          delta.subVectors(hand.a[i],point);
          delta.addScaledVector(axis,clamp(-delta.dot(axis)/(axis.lengthSq()||1),0,1));
          const g=delta.length()-hand.r[i]-BALL_R;
          if(g<gap){gap=g;normal.copy(delta);}
        }
        // The sleeve is thicker than the palm. A low block can leave
        // it in front of the hand. Move the wrist back along the fingers
        // and close the shoulder-elbow triangle again until there is room
        // to meet the ball on the palm, without bending the wrist.
        if(active && pass<5 && w>.3){
          const h=c.wp[j+2];
          axis.subVectors(h,elbow).normalize();
          delta.subVectors(point,h);
          const along=delta.dot(axis);
          const sleeve=delta.addScaledVector(axis,Math.max(0,-along)).length()-.034*c.scale-BALL_R;
          if(sleeve-gap<.005 && along<.135*c.scale){
            v.set(k?-1:1,0,0).applyQuaternion(c.wq[j+2]);
            c.shift(j,v.multiplyScalar(-w*Math.min(.020,(.005+gap-sleeve)*1.65)));
            continue;
          }
        }
        if(Math.abs(gap-.0005)<.0001 || (!active && gap>=0))break;
        if(active && gap<0 && point.y<c.wp[j].y+.20 && normal.dot(front)<.09)
          normal.addScaledVector(front,.09-normal.dot(front));
        if(gap<0 && normal.dot(front)<.01)normal.addScaledVector(front,.086);
        v.copy(normal).setLength(clamp(.0005-gap,-.11,.11)*w);
        c.shift(j,v);
      }
    }
  }
  // At maximum extension the wrist brake can leave a finger just inside
  // the panel. Let the airborne body finish that last part of its reach
  // as a unit. Preserve the wrist trajectory and do not move the ball.
  meetBlock(K,t) {
    const phase=t-this.airA.bt;
    const w=ss(-.058,-.017,phase)*(1-ss(.036,.086,phase));
    if(!w)return;
    const c=this.c, point=K.p;
    // The brake changes the forearm axis. Check both wrists against the
    // new axes before sampling, exactly as upload() will do for skinning.
    for(const j of [7,14]){
      fitShoulder(c,j);
      fitWrist(c,j);
    }
    const contact=touchBall(point,c,{p:this.p,type:'block',pos:point},BALL_R);
    const surface=displayBall(contact,[c]);
    const offset=V().subVectors(point,surface);
    if(offset.lengthSq()<1e-9)return;
    this.saveReach();
    offset.clampLength(0,.045*c.scale).multiplyScalar(w);
    for(const joint of c.wp)joint.add(offset);
  }
  // Push the shoulders upward first. The chest comes over the tape
  // later, once the arms are high enough to penetrate above the net.
  pressBlock(S,t) {
    const p=this.p, m=this.m, a=this.airA;
    if(!this.air0 || a?.k!=='blk') return;
    const cue=SIGNATURE[p.key];
    const lag=(cue?.play==='blk' ? cue.motion[3]*.34 : 0)+.048*(.55-this.seal);
    const apex=this.air0.t0+this.airL*.5;
    const d=t-apex, lift=S.arms;
    // A tall middle does not need her maximum jump to meet a low,
    // steep ball. Read the set at take-off. Scale the drawn jump from
    // the floor, never the sim, and never snap down on a late touch.
    if(this.jumpRead?.a!==a){
      const hit=m?.hit, pc=m?.blk?.o?.pc, top=p.heightAt(apex);
      let netY=Infinity;
      if(pc && !hit?.tip){
        const depth=Math.abs(pc.z), target=hit?.target;
        // Interpolate height along the line to the intended landing
        // point, plus the downward arc. A short target near the tape
        // asks for a lower wall than a drive to the deep corner.
        const travel=depth+Math.abs(target?.z??6.8), u=depth/travel;
        const span=Math.hypot(travel,(target?.x??0)-pc.x);
        const lift=11.0*u*(1-u)*(span/23)**2;
        netY=Math.max(NET+BALL_R+.05,lerp(pc.y,BALL_R,u)+lift);
      }
      const trim=clamp(p.reach+top-netY-.083,0,.211*this.c.scale);
      this.jumpRead={a,trim:Math.min(.43,trim/Math.max(.01,top))};
    }
    this.c.root.y-=Math.max(0,p.y)*this.jumpRead.trim;
    const clear=ss(NET+.02,NET+.27,(p.reach??p.d.h*1.165)+p.y);
    const over=ss(-.19,.005,d-lag)*(1-ss(.065,.218,d))*lift*clear;
    // A power hit sets the backward velocity before the simulation
    // integrates this frame. At the instant of impact keep the near
    // shoulder at the net. Feed that first step into the recoil once
    // the palm has released, also on a slow-motion contact freeze.
    if(p.blown>=this.air0.t0 && t>=p.blown && t-p.blown<.134){
      if(this.wallKick?.a!==a)this.wallKick={a,dz:p.vz*clamp(this.dt_,0,.059)};
      this.c.root.z-=this.wallKick.dz*(1-ss(.023,.134,t-p.blown));
    }
    // The reach is a prediction. Only the confirmed contact starts
    // the shoulder reaction, even after the next defender is assigned.
    const age=a.contact ? t-a.contact.t : -Infinity;
    if(m && age>=0 && age<.08 && this.blockTouch?.act!==a) {
      this.blockTouch={act:a,power:.35+.65*ss(10,28,m.attackInfo?.spd||0),
        down:a.contact.result==='stuff'};
    }
    let give=0, snap=0;
    if(this.blockTouch?.act===a) {
      const {power,down}=this.blockTouch;
      const kick=ss(.008,.057,age)*(1-ss(.060,.163,age))*power*lift;
      give=kick*(down?.40:1)*(1.22-.44*this.seal);
      if(down) snap=ss(.048,.092,age)*(1-ss(.104,.20,age))*power*lift*(.78+.41*this.seal);
    }
    // Shoulder elevation and protraction use the existing clavicles.
    // Keep the pelvis on the jump arc and the eyes on the hitter.
    const brace=over-.63*give+.4*snap;
    for(const sd of [1,-1]) {
      const q=this.c.q[sd>0 ? 6 : 13];
      q.premultiply(q1.setFromAxisAngle(Z,sd*(.14*over-.14*give)));
      q.premultiply(q1.setFromAxisAngle(Y,-sd*.19*brace));
    }
    this.c.q[2].premultiply(q1.setFromAxisAngle(X,.138*brace));
    this.c.q[4].premultiply(q1.setFromAxisAngle(X,-.093*brace));
    S.wall={over,give,snap,roll:.26*over-.69*give+.37*snap};
  }
  // Reach above the tape with lifted shoulders and open hands.
  tower(k,t) {
    // Open on the way up, close the seam at the apex and withdraw
    // vertically. No sideways drift at the wrist on a held frame.
    const cue=this.court && SIGNATURE[this.p.key];
    const [width,press,close,delay,tilt]=cue?.play==='blk' ? cue.motion : [.06,.17,0,0,0];
    const phase=this.air0 ? t-(this.airA?.bt ?? this.air0.t0+this.airL*.5) : 0;
    const drive=ss(-.145,.010,phase-delay)*(1-ss(.065,.204,phase));
    const wall=this.S.wall;
    const lean=close*drive;
    const extra=wall ? .245*wall.over-.26*wall.give+.08*wall.snap : 0;
    const reach=.13+(press-.13)*drive;
    const half=width+(1-drive)*Math.abs(close)+(wall ? .093*(1-wall.over)+.10*wall.give : 0);
    const c=this.c, fw=V(Math.sin(this.yaw),0,Math.cos(this.yaw)), left=V(Math.cos(this.yaw),0,-Math.sin(this.yaw));
    for(const sd of [1,-1]) {
      const u=sd>0 ? 7 : 14, f=u+1, h=u+2;
      const l1=c.wp[f].distanceTo(c.wp[u]), l2=c.wp[h].distanceTo(c.wp[f]);
      const d=V(0,1,0).addScaledVector(left,sd*half+lean).addScaledVector(fw,reach+extra).normalize();
      const rel=Q().copy(c.wq[f]).invert().multiply(c.wq[h]);
      const pole=left.clone().multiplyScalar(sd).addScaledVector(fw,.35);
      const tg=V().copy(c.wp[u]).addScaledVector(d,(l1+l2)*.995).lerp(c.wp[h],1-k);
      this.bend(u,f,h,tg,pole,1);
      // Extra reach belongs only to a full stretch. Keep normal segment
      // lengths when the ball is low and the elbow needs room to open.
      const pt=this.airA?.bt!=null && this.airA.bp;
      const fit=pt ? ss(.55,.68,c.wp[u].distanceTo(pt)/c.scale) : 1;
      const x=.11*k*(1-(1-fit)*ss(-.130,-.048,phase));
      c.wp[f].addScaledVector(d,l1*x);
      c.wp[h].addScaledVector(d,(l1+l2)*x);
      c.wq[h].copy(c.wq[f]).multiply(rel);
      const fingers=V(0,1,0).addScaledVector(fw,reach-.07+(wall?.roll||0)).addScaledVector(left,sd*.10+lean).normalize();
      const palm=V(0,-reach+.05,0).add(fw).addScaledVector(left,tilt*D2R*(1-drive)).normalize();
      this.setHand(sd,fingers,palm,k,'five');
    }
  }
  // The reach pass may have moved an elbow under an already posed
  // palm. Re-align to the solved forearm, leaving the wrist path alone.
  playingHands(t,air){
    const c=this.c, a=this.airA, o=this.sw;
    if(this.S.ik?.k==='slide')this.slidePalm(this.S.ik,t-this.p.act.tc);
    if(air && a?.k==='blk' && this.air0){
      const d=t-(a.bt??a.lane?.tn??(this.air0.t0+this.airL*.5));
      const w=ss(-.42,-.14,d)*(1-ss(.15,.385,d));
      if(w>0)for(const j of [7,14]){
        carryPalm(c,j,14);
        braceWrist(c,j,14+18*(1-w),9+7*(1-w));
      }
    }else if(o) {
      const d=o.d,w=ss(-.48,-.21,d)*(1-ss(.18,.415,d));
      if(!w)return;
      const j=o.sd>0?7:14;
      const release=ss(.008,.103,d), load=1-ss(-.19,-.033,d);
      carryPalm(c,j,15);
      carryPalm(c,21-j,12);
      braceWrist(c,j,12+12*release+8*load+12*(1-w),8+4*release+7*(1-w));
      braceWrist(c,21-j,20+14*(1-w),11+7*(1-w));
    }
  }
  // Lay the palm back before the hit, straighten and follow over the ball.
  swingHand() {
    const o = this.sw; if (!o) return; const d = o.d, open = ss(-.80, -.50, d) * (1 - ss(.18, .36, d)); if (open < .01) return; const c = this.c, sd = o.sd, f = sd > 0 ? 8 : 15, h = f + 1;
    const a = v1.copy(c.wp[h]).sub(c.wp[f]).normalize(), fz = v2.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), lat = v3.crossVectors(a, fz); const wo = ss(-.24, -.10, d) * (1 - ss(.12, .28, d)) * ss(.25, .5, lat.length()); lat.normalize();
    if (wo > .01) { const an = (o.tip ? lerp(-8, 14, ss(-.03, .10, d)) : lerp(-12, 26, ss(-.015, .11, d))) * D2R, F = V().copy(a).applyAxisAngle(lat, an), P = V().crossVectors(lat, F); this.setHand(sd, F, P, wo, o.tip ? 'soft' : 'smash'); }
    (this.fgt = this.fgt || {})[sd] = [HANDS[o.tip ? 'soft' : 'smash'], open];
  }
  // No wrist bends to a right angle, whatever asked for it: beyond forty degrees it gives less and less, and it stops near sixty.
  wristCap(base = 40, soft = 22) {
    const c = this.c; for (const sd of [1, -1]) { const f = sd > 0 ? 8 : 15, h = f + 1, a = v1.copy(c.wp[h]).sub(c.wp[f]).normalize(), F = v2.set(sd, 0, 0).applyQuaternion(c.wq[h]), an = Math.acos(clamp(a.dot(F), -1, 1)), L0 = base * D2R, L1 = soft * D2R; if (an <= L0) continue;
      const to = L0 + L1 * Math.tanh((an - L0) / L1), ax = v3.crossVectors(F, a); if (ax.lengthSq() < 1e-8) continue; c.wq[h].premultiply(q1.setFromAxisAngle(ax.normalize(), an - to)); for (const b of [h + 1, h + 2, h + 3]) this.one(b); }
  }
  // turn a hand so the fingers point along F and the palm looks along P
  // Swift provides the arm path. Apply the finger pose on the mirrored hand
  // before the wrist limit, leaving contact IK and authored hand cards in charge.
  clipHands({ c, t, m }) {
    const wag = c === CLIP.wag;
    if ((!wag && c !== CLIP.thumb) || this.S.ik) return;
    const sd = m ? 1 : -1;
    if (this.fgt?.[sd]) return;
    const end = wag ? 2 : 2.25, w = ss(.20, .50, t) * (1 - ss(end, end + .35, t));
    if (w <= 0) return;
    const chest = this.c.wq[2];
    const F = wag ? V(sd * .24 * Math.sin((t - .5) * TAU * 2), 1, .16) : V(sd * .08, .03, 1);
    const P = wag ? V(0, 0, 1) : V(-sd, 0, 0);
    this.setHand(sd, F.normalize().applyQuaternion(chest), P.applyQuaternion(chest), w, wag ? 'one' : 'thumb');
  }
  // where a held ball sits between the hands

  // ---------- the face: what she feels right now, in her own way ----------
  mood(name, sec = 1.2, prio = 3, str = 1) { this.mi.set(name, sec, prio, str); this.fT = 0; }
  face(t, dt) {
    const c = this.c, mi = this.mi, S = this.S, tg = this.eyeT; if (tg && S.look > .05) { v1.set(tg.x, tg.y, tg.z).sub(c.wp[5]).applyQuaternion(q1.copy(c.wq[5]).invert()); v1.y -= .07; mi.look = v1.z > -.25 ? [clamp(Math.atan2(v1.x, Math.max(.1, v1.z)) / .62, -1, 1), clamp(Math.atan2(v1.y, Math.hypot(v1.x, v1.z)) / .52, -1, 1)] : null; } else mi.look = null;
    if(S.lossEye&&!S.exchange&&!this.force&&!this.wince) mi.look=S.lossEye;
    this.fT = (this.fT || 0) - dt; const [key, list, hold] = this.feel(t); if (key !== this.fK || this.fT <= 0) { const one = typeof list === 'string' ? list : (() => { let n; for (let i = 0; i < 4; i++) { n = list[Math.floor(Math.random() * list.length)]; if (n !== this.fN) break; } return n; })(); this.fN = one; this.fK = key; this.fT = typeof list === 'string' ? .4 : hold * (.75 + Math.random() * .6); mi.set(one, this.fT + .12, 1); }
    // Delay the automatic blink until the ball has left the fingertips.
    if(this.court && S.ik && (S.ik.w>.05 || S.ik.f>.35 || S.ik.j>.35)){mi.bl=-1;mi.next=Math.max(mi.next,.18)}
    const cue=this.court && !this.force && SIGNATURE[this.p.key];
    let expression, effort;
    if (cue) {
      const a=this.p.air && this.airA || this.p.act;
      const block=a.k==='blk' && this.p.air;
      const d=block ? t-(a.bt ?? this.air0.t0+this.airL*.5) :
        (a.k==='hit' || a.k==='serve') && this.sw ? this.sw.d : t-a.tc;
      if (!a.none && !a.decoy && d>-.4 && d<.26 &&
          (block || ['hit','serve','recv','set'].includes(a.k))) {
        // Read the ball, brace, then let go of the breath. The eyebrow
        // leads the mouth. Follow the same swing clock as the hitting hand.
        const hard=(a.k==='hit' || a.k==='serve') && !a.tip;
        const beat=cue.beat;
        const load=ss(-.36,-.08,d)*(1-ss(-beat,.09,d));
        const strike=ss(-beat-.06,-.01,d)*(1-ss(.02,.16,d));
        const release=ss(-beat,.03,d)*(1-ss(.09,.26,d));
        const weight=hard ? 1 : block || a.style==='dive' ? .8 : a.k==='set' ? .42 : .6;
        effort={load,strike,release,weight,side:cue.rake,voice:cue.release};
        if (cue.play===a.k && d<.175) expression=d < -beat ? cue.ready : cue.release;
        mi.bl=-1; mi.next=Math.max(mi.next,.18);
      }
    }
    // The team reacts after the whistle. Keep the authored first beat,
    // teammate interactions and vocal effort, then give each face a finish.
    const m=this.m,p=this.p;
    if(!this.force && !effort && m?.state==='point' && p.team===m.lastWin &&
        (p.act.k==='joy' || p.act.k==='five')) {
      // The whistle is the one stable origin across a delayed portrait,
      // a high five and the return to the team. Never restart on a new clip.
      const since=t-m.stT, lag=.029*(p.d.no%7)+.11*this.seed;
      // Don't overwrite a timed glance/smile with a random point face.
      const live=this.card && t>=this.card.t0 && t<this.card.t0+this.card.T;
      const scripted=live && p.act.k==='joy' && this.card.J?.e?.length && this.cardE;
      if (scripted) expression=this.cardE[1];
      const paired=live && this.card.J?.paired;
      if(!scripted && since>.63+lag && !paired && !this.wince && !(p.fell && t<p.down+.9)) {
        const beat=since<1.60+lag?0:since<2.83+lag?1:2;
        if(this.smileAt!==m.stT || this.smileBeat!==beat){
          const book=this.smileBook ??= {}, n=book[p.key] ?? 0;
          this.smileAt=m.stT;
          this.smileBeat=beat;
          this.smile=pointSmile(p.key,n);
          book[p.key]=(n+1)%100;
        }
        expression=this.smile;
      }
    }
    // A loose ball is still live. Keep the hands available to cover
    // and just let the eyes track the side of the miss for a moment.
    const slip=p.recovery;
    if(slip && m?.state!=='point' && m?.rally===slip.rally && !S.ik && !S.hold &&
       !this.force && !this.wince && !effort && t>=slip.t && t-slip.t<.42) {
      expression=slip.reason==='slip'?'oh':slip.reason==='timing'?'worry':'hurry';
      if(!mi.look)mi.look=[.34*slip.side,-.18];
    }
    if(!expression && !effort && !this.wince && !this.force) expression=S.exchange?.face || S.reaction;
    const live=cue && courtExpression(this,t,cue);
    if(this.digFace && !this.force) {
      mi.bl=-1; mi.next=Math.max(mi.next,.14);
      mi.update(dt,1,this.digFace,null,0,0,live && {...live,mix:live.mix*(this.load ? .10 : .36)});
      return;
    }
    if (this.force) { mi.set(this.force, .3, 9); } mi.update(dt, effort || this.wince ? 1 : this.near ?? 1, expression, effort, this.wince, this.force ? 0 : this.outBreath,live);
  }
  feel(t) {
    const p = this.p, T = this.T_, a = p.act, A = p.air && this.airA ? this.airA : a, k = A.k, m = this.m, S = this.S;
    if (p.fell && t < p.down + .9 && !p.air && p.fell.style !== 'sit') { const d = t - p.down; return d < .75 ? ['floor', 'ow'] : ['up', T.up || 'grit']; }
    if (k === 'hit' || k === 'serve') {
      if (p.air || k === 'serve') { const d = p.air ? this.hitD ?? -1 : A.tc !== undefined ? t - A.tc : -1; if (d > .42) return ['after', ['hurry', 'bold', 'focus'], .9]; if (d > -.13) return ['swing', k === 'serve' && !p.air ? 'huff' : T.hitN || (T.hitN = T.hit[Math.floor(Math.random() * T.hit.length)])]; T.hitN = null; return d > -.42 && p.air ? ['wind', 'grit'] : ['aim', 'focus']; }
      if (a.run && t >= a.start - .02) return a.tj - t < .30 ? ['jump', 'grit'] : ['run', T.run || 'bold']; if (this.calls) return ['call', 'cheer']; return ['wait', ['focus', 'bold', 'hurry'], 1.1];
    }
    if (k === 'recv') { if (a.style === 'sit') { const u = t - a.t1; return u < .55 ? ['hurt', 'ow'] : u < 1.5 ? ['silly', T.sat || 'sorry'] : ['back', 'grit']; } const d = t - (a.tc ?? t + 9); if (a.style === 'dive') return d < -.06 ? ['reach', 'strain'] : d < .34 ? ['dig', this.seed > .5 ? 'yah' : 'kiai'] : d < .85 ? ['floor', 'ow'] : ['up', 'phew']; if (d > .10) return ['dug', ['easy', 'hurry', 'bold'], .8]; if (d > -.16) return ['take', 'grit']; return ['read', ['focus', 'hurry', 'oh'], .9]; }
    if (k === 'set') { const d = t - (a.tc ?? t + 9); return d > .02 && d < .5 ? ['gave', T.gave || 'huff'] : d > -.2 && d <= .02 ? ['touch', 'oh'] : d >= .5 ? ['see', T.ready, .9] : ['think', ['think', 'focus', 'hurry'], .7]; }
    if (k === 'blk' || k === 'blkReady') { if (p.air) return ['wall', T.blk || 'yah']; if (a.tj !== undefined && a.tj - t < .4) return ['load', 'grit']; return ['guard', ['glare', 'focus', T.ready[0]], 1.4]; }
    if (S.entry) return ['entry:'+S.entry,S.entry];
    if (S.warm && this.cardE) return ['warm'+S.warm+this.cardE[0],this.cardE[1]];
    if (this.S.listen) return ['listen'+this.cardE[0],this.cardE[1]];
    if (this.fid && this.fid.J && this.cardE) return ['wait' + this.fidL + this.cardE[0], this.cardE[1]]; if ((k === 'joy' || k === 'sad' || k === 'talk') && this.card && t >= this.card.t0 && t < this.card.t0 + this.card.T && this.cardE) return ['card' + this.card.nm + this.cardE[0], this.cardE[1]];
    if (k === 'joy') { const u = t - a.t0; if (a.star) return u < .85 ? ['yes', T.star[0]] : ['star', T.star.slice(1).concat(T.joy.slice(0, 2)), 1.25]; return u < .25 ? ['oh', 'oh'] : ['joy', T.joy, 1.15]; }
    if (k === 'five') return ['five', ['grin', 'laugh', 'open'], .8]; if (k === 'comfort') return ['comfort', T.warm || ['warm', 'smile', 'grin'], 1.3];
    if (k === 'sad') { const u = t - a.t0; if (a.err) return u < .55 ? ['no', T.err[0]] : u < 3.4 ? ['err', T.err.slice(1).concat(T.sad[0]), 1.2] : ['shake', ['huff', 'grit', 'focus'], .9]; return u < .45 ? ['ah', this.seed > .5 ? 'oh' : 'shock'] : u < 2.8 ? ['sad', T.sad, 1.25] : ['again', T.ready, 1.2]; }
    if (k === 'serveIdle' && S.reaction) return ['serve:'+S.reaction,S.reaction];
    if (k === 'serveIdle') return ['serve', ['focus', 'huff', T.ready[0], 'focus'], 1.3];
    if (k === 'bench') { if (m && m.state === 'point') return m.lastWin === p.team ? ['bYes', T.joy, 1.1] : ['bNo', T.sad, 1.3]; return ['bench', ['easy', 'hurry', 'focus', 'bold', 'worry'], 1.6]; }
    if (m && m.state === 'rally') { const long = (m.hits || 0) > 9 || this.tired; return long && this.seed < .7 ? ['tired', ['pant', 'grit', 'hurry', 'burn'], 1.] : ['ready', T.ready, 1.5]; }
    return ['idle', T.idle, 2.1];
  }
  hand(right) { return this.c.wp[right ? 17 : 10]; }
}
kin(TEMPER, NATURE);
