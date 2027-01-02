import { kin } from './config.js';
// League motion, based on No. 7. Joint directions transcribed from the side drawings, with depth
// for the shoulder turn and elbow separation. Time is seconds from touch.
// Each row gives pitch, twist, bank (degrees), then upper arm and forearm
// elevation from forward. Local +Z faces the play, +X is her left.
import { Quaternion, Vector3, Euler } from './vendor/three.module.min.js';
import { SIGNATURE } from './arts.js';
import { displayBall } from './contact.js';
const poses = {
  hit: [
    [-0.49, 6, 0, 0, -73, -56, -88, -84],
    [-0.34, 12, -6, 0, -29, -18, -52, -46],
    [-0.24, -8, -17, -4, 44, 56, -6, 36],
    [-0.165, -25, -30, -7, 57, 69, 8, 66],
    [-0.098, -30, -33, -9, 65, 76, 14, 72],
    [-0.069, -29, -31, -9, 62, 70, 21, 78],
    [-0.048, -21, -22, -7, 45, 36, 42, 85],
    [-0.021, -5, -2, 0, -23, -46, 74, 87],
    [0, 6, 4, 4, -69, -108, 76, 81],
    [0.045, 23, 20, 9, -105, -119, 45, 12],
    [0.125, 34, 26, 10, -118, -94, 3, -39],
    [0.205, 9, 12, 4, -70, -60, -34, -61],
    [0.36, 0, 0, 0, -75, -60, -70, -65],
  ],
  plat: [
    [-0.49, 0, 0, 0, -68, -25],
    [-0.29, 6, 0, 0, -53, -31],
    [-0.16, 12, 0, 0, -34, -28],
    [-0.063, 13, 0, 0, -17, -14],
    [0, 8, 0, 0, -8, -8],
    [0.084, 2, 0, 0, 5, 5],
    [0.16, -1, 0, 0, 10, 9],
    [0.33, 0, 0, 0, -40, -25],
  ],
  set: [
    [-0.41, 0, 0, 0, -58, 16],
    [-0.26, 5, 0, 0, -33, 53],
    [-0.145, 1, 0, 0, 4, 77],
    [-0.046, -3, 0, 0, 16, 81],
    [0, -5, 0, 0, 32, 82],
    [0.076, -4, 0, 0, 68, 77],
    [0.15, -2, 0, 0, 66, 72],
    [0.31, 0, 0, 0, 18, 34],
  ],
  dive: [
    [-0.4, 0, 0, 0, -70, -14],
    [-0.27, 11, 0, 0, -38, -27],
    [-0.14, 8, 0, 0, -19, -13],
    [-0.064, 3, 0, 0, -9, -7],
    [0, 0, 0, 0, -7, -6],
    [0.12, 0, 0, 0, -7, -8],
    [0.33, 0, 0, 0, -47, -55],
  ],
};
const rad = Math.PI / 180;
const smooth = (u) => {
  u = Math.max(0, Math.min(1, u));
  return u * u * (3 - 2 * u);
};
const rotation = new Quaternion(),
  axis = new Vector3(),
  goal = new Vector3(),
  angles = new Euler();
function steer(c, j, tilt, lateral, forward, w) {
  if (w <= 0) return;
  const src = axis.subVectors(c.wp[j + 1], c.wp[j]).normalize();
  const dst = goal
    .set(lateral, Math.sin(tilt * rad), forward * Math.cos(tilt * rad))
    .normalize()
    .applyQuaternion(c.rootQ);
  const turn = rotation.setFromUnitVectors(src, dst);
  const q = c.wq[j].clone().premultiply(turn).premultiply(c.wq[c.par[j]].clone().invert());
  c.q[j].slerp(q, w);
  c.fk();
}
// Relative to the timing drawings above. Lead-in, backswing (degrees),
// line of the elbow, trailing heel, leg load, follow-through duration.
// Timings vary either side of contact, never at the expense of the catch.
export const FORM = {
  ace:      [1.10, 7, .10,  9, 1.18, 1.18],
  setter:   [1.13,-5,-.09, -6,  .83,  .92],
  quick:    [1,    0,   0,  0,    1,    1],
  lefty:    [1.08, 4, .13, -4,  .94, 1.13],
  elegant:  [1.17, 3, .16,  8,  .88, 1.21],
  tower:    [ .97,-4,-.06,-11,  .96, 1.04],
  libero:   [1.19,-6,-.10, 11, 1.32,  .83],
  xia:      [1.09, 1, .08, -2, 1.09, 1.12],
  han:      [1.04,-1,-.04, -8, 1.16,  .98],
  tang:     [ .91, 2, .09,  6,  .92,  .84],
  // Iron: a wide base and a pronounced stop under the set.
  i_goggle: [1.16,-4, .04, -6, 1.15, 1.12],
  i_cannon: [1.21, 8, .18, 12, 1.29, 1.24],
  i_wall:   [1.05, 0, .12,-13, 1.16, 1.08],
  i_violet: [1.09, 2,-.04, -6, 1.10, 1.14],
  i_wave:   [1.14, 1, .11,  4, 1.13, 1.16],
  i_giant:  [1.01,-5, .06,-10, 1.21,  .97],
  i_libero: [1.21,-7, .09,  4, 1.36, 1.03],
  // Bolt: compact drawing arm, early recovery into the next step.
  b_shadow: [ .94,-4,-.12, -7,  .86,  .78],
  b_wave:   [1.06, 3, .10,  3,  .91,  .97],
  b_spark:  [ .82, 4,-.14, 12, 1.12,  .77],
  b_violet: [ .89, 5,-.07,  1,  .94,  .86],
  b_cannon: [ .98, 3, .06,  7, 1.08,  .96],
  b_wall:   [ .95,-2,-.03, -5, 1.05,  .88],
  b_libero: [1.15,-6,-.12, 14, 1.26,  .76],
  // Crown: show a common preparation, then disguise the release.
  c_shadow: [1.15,-3,-.13, -4,  .78,  .79],
  c_queen:  [1.22, 9, .14,  7, 1.23, 1.19],
  c_giant:  [1.12,-2,-.08,-12,  .86, 1.14],
  c_goggle: [1.03, 3,-.05,  2,  .97,  .92],
  c_violet: [1.11, 5, .09,  5, 1.06, 1.04],
  c_spark:  [ .94, 2,-.11, -1, 1.03,  .89],
  c_libero: [1.24,-4,-.05,  8, 1.24,  .92],
  t_chart:  [1.06,-4,-.08,-5,.94,.98],
  t_wake:   [1.15,6,.13,9,1.23,1.13],
  t_reef:   [1.01,-1,.06,-10,1.16,.94],
  t_sail:   [1.14,4,.15,-7,.91,1.21],
  t_rill:   [1.17,-3,-.04,-5,1.15,.87],
  t_bank:   [.93,4,.08,5,.94,.96],
  t_pearl:  [1.28,-5,-.09,9,1.19,.84],
  r_tempo:  [1.12,-6,-.07,-10,.86,.89],
  r_brass:  [1.12,7,.14,6,1.17,1.19],
  r_sync:   [.92,2,.06,-2,.85,.88],
  r_echo:   [1.08,-4,-.05,7,1.07,1.09],
  r_swing:  [1.16,6,.18,10,.91,1.12],
  r_bass:   [1.03,0,.05,-12,1.05,.94],
  r_click:  [1.26,-4,-.07,10,1.26,.83],
  p_stem:   [1.09,-4,-.06,3,.88,.94],
  p_ridge:  [1.18,8,.14,9,1.19,1.17],
  p_ash:    [1.05,1,.03,-11,1.08,.95],
  p_peak:   [1.2,7,.17,-9,1.24,1.23],
  p_leaf:   [1.1,1,.07,2,1.12,1.05],
  p_grove:  [1.05,-2,.1,-13,1.13,1.01],
  p_moss:   [1.19,-6,-.08,6,1.31,.88],
  f_lens:   [1.11,-3,-.06,-5,.92,.91],
  f_dawn:   [1.13,6,.12,9,1.21,1.18],
  f_arc:    [.98,3,.04,-3,.92,.94],
  f_glint:  [1.18,7,.14,7,1.14,1.2],
  f_prism:  [1.14,-3,.15,-5,.97,1.13],
  f_halo:   [1.01,0,.06,-12,.99,1.02],
  f_lux:    [1.27,-6,-.07,10,1.23,.87],
};

// Silhouettes at maximum extension. Guide angle, draw elbow, lead and
// trailing thighs and the two knee bends. The contact hand comes back
// under match IK before the strike. No change to the actual flight time.
const WINDUP = {
  quick:   [ 11,  6,   6, -4, -9,  4], // high guide hand, heels tucked behind
  ace:     [ 12,-16, -11, -5, 12, -9], // long two-arm reach, shoulder whip
  lefty:   [  7, 12,   5, -6,-13,  4],
  elegant: [-11, 15,  12, -3, -9, 11],
  tower:   [ 15,  4,  14,  7,-21,-12],
  han:     [ 10, -6,  10, -2,-13, -7],
  tang:    [ -8, 14,   3, -9, -5,  6],
  xia:     [ -4,  9,  10, -4,-11,  3],
  i_violet:[ 16, 16,   2,  7, -8,-11],
  i_giant: [ 19, 11,  13,  9,-18,-21],
  b_cannon:[  4, -7,  -6,  3,  5,-10],
  b_wall:  [  7, 19,  -4, -7, -5,  3],
  c_goggle:[ 14, 21,  10,  1,-12, -3],
  c_violet:[-13,-18,  -9,  3,  8, -9],
  i_cannon:[-17,-26,  13,-11,-28,-11], // wide archer, feet together
  i_wall:  [  9,-12,  15,  5,-12, -4],
  i_wave:  [ 12,  9,   7, -6,-14,  3],
  b_spark: [ 17, 23, -10, 10, -8,-27], // short draw, scissor kick
  b_violet:[ -9, 14,  -3,  4,  9, -9],
  b_wave:  [ -8, 18,  11, -6, -9,  7],
  c_queen: [ 18, -8,  14, 12, -8,-26], // tall held reach, delayed snap
  c_giant: [ 15,  7,  18,  8,-11,-19],
  c_spark: [  9, 14,  -4,  8,  9,-15],
  t_chart:  [6,8,-6,5,-12,8],
  t_wake:   [-12,7,13,-8,7,14],
  t_reef:   [17,-7,10,9,-12,-18],
  t_sail:   [-7,18,16,-9,4,17],
  t_rill:   [7,5,-4,4,9,11],
  t_bank:   [11,-14,-10,7,11,-7],
  t_pearl:  [16,-3,12,11,-6,-13],
  r_tempo:  [4,13,6,5,-17,7],
  r_brass:  [-8,-16,4,-3,13,15],
  r_sync:   [12,2,-7,-5,18,9],
  r_echo:   [7,5,15,-8,8,-10],
  r_swing:  [-10,13,20,-5,-9,14],
  r_bass:   [16,9,14,13,-15,-18],
  r_click:  [5,11,7,3,-9,13],
  p_stem:   [16,9,-4,7,10,-17],
  p_ridge:  [14,-8,-10,-4,9,-9],
  p_ash:    [14,7,13,9,-10,-17],
  p_peak:   [4,12,8,-7,15,12],
  p_leaf:   [6,16,13,-5,5,-6],
  p_grove:  [17,1,12,8,-16,-23],
  p_moss:   [16,-7,-5,7,-8,9],
  f_lens:   [14,10,-7,5,6,11],
  f_dawn:   [-13,7,18,5,12,-7],
  f_arc:    [8,9,-11,9,13,16],
  f_glint:  [10,-14,-10,6,14,16],
  f_prism:  [-9,17,16,-3,-10,13],
  f_halo:   [16,8,9,12,-17,-15],
  f_lux:    [12,9,4,-2,6,15],
};
// The free arm traces its own arc before it folds to the ribs. Values
// at the break of the bow: start (s), upper/forearm elevation (degrees),
// lateral and forward reach. Local coordinates mirror with the hitter.
const GUIDE = {
  ace:      [-.196,  8, 16, 1.18, .75], // open chest, guide out wide
  i_cannon: [-.224,-14, -3, 1.45, .41], // long archer, above the tape
  elegant:  [-.172, 16, 36,  .70,1.18], // trace the angle of the cut
  lefty:    [-.210, 34, 48,  .53,1.30],
  tang:     [-.235, 24, 75,  .41, .96], // briefly show a two-hand touch
  i_violet: [-.174, 49, 70,  .52, .93],
  i_wave:   [-.200, 33, 62,  .96, .88],
  b_wave:   [-.220,  9, 27, 1.19, .55],
  b_spark:  [-.171, 26, 80,  .37,1.07], // shorter lever, quick pull-down
  b_cannon: [-.184,  7, 55,  .86,1.02],
  b_violet: [-.160, 53, 64,  .19,1.13],
  c_queen:  [-.246, 78, 83,  .35, .88], // hold the high point
  c_violet: [-.193,-10, 19,  .94, .71],
  c_goggle: [-.162, 25, 67,  .66,1.12],
  t_chart:  [-.16,28,55,.63,1.21],
  t_wake:   [-.204,2,16,1.12,.86],
  t_reef:   [-.202,54,70,.48,.85],
  t_sail:   [-.238,-9,20,1.33,.57],
  t_rill:   [-.188,19,35,.75,1.06],
  t_bank:   [-.154,47,64,.27,1.22],
  t_pearl:  [-.215,5,16,.84,1.02],
  r_tempo:  [-.174,44,73,.29,.87],
  r_brass:  [-.205,1,21,1.23,.55],
  r_sync:   [-.132,50,74,.48,.92],
  r_echo:   [-.217,28,54,.52,1.11],
  r_swing:  [-.167,-14,24,1.31,.67],
  r_bass:   [-.23,64,75,.41,.88],
  r_click:  [-.17,17,48,.65,1.08],
  p_stem:   [-.2,27,58,.45,1.05],
  p_ridge:  [-.211,8,33,1.17,.75],
  p_ash:    [-.24,57,69,.41,1.08],
  p_peak:   [-.241,-11,5,1.43,.49],
  p_leaf:   [-.191,29,45,.69,1.01],
  p_grove:  [-.216,65,71,.49,.89],
  p_moss:   [-.19,13,39,.87,.99],
  f_lens:   [-.176,31,59,.53,1.07],
  f_dawn:   [-.212,16,38,.94,.69],
  f_arc:    [-.143,55,68,.25,1.23],
  f_glint:  [-.207,2,24,1.21,.67],
  f_prism:  [-.197,26,48,.81,1.14],
  f_halo:   [-.215,66,80,.32,.81],
  f_lux:    [-.165,17,32,.81,1.03],
};
// A short set needs a compact elbow. A wide pin keeps the lead arm
// open and a crossing approach scissors in flight. These are corrections
// to the player's swing, not a new wrist target. X is local to the team.
//                      coil   bank  guide  reach  elbow  stride  heel
const RUN = {
  check:             [-6,    3,   16,  -.12,   14,     -8,   -7],
  pin:               [ 6,   -5,  -18,   .48,   -9,      8,   10],
  cut:               [ 9,    5,    8,  -.06,    9,     19,   -5],
  high:              [ 1,   -3,   23,  -.14,    4,      2,   17],
  quick:             [-5,   -4,   13,  -.11,   12,      3,  -11],
  slide:             [ 5,    6,  -14,   .34,   -4,     21,   -6],
  pipe:              [ 7,   -2,   -9,   .17,   -7,     14,    9],
  none:              [ 0,    0,    0,    0,    0,      0,    0]
};
export function swingLine(a) {
  const lane=a?.lane;
  if (a?.k!=='hit' || !lane || a.none || a.whiff || a.tip || a.decoy) return 'none';
  if (a.how==='slide') return 'slide';
  if (lane.rush) return 'check';
  if (lane.back) return lane.z>2.52 ? 'high' : 'pipe';
  if (a.opt==='Q') return Math.abs(lane.angle)>.4 ? 'cut' : 'quick';
  if (Math.abs(lane.x)<3.19) return 'cut';
  if (lane.z>.9) return 'high';
  return Math.abs(lane.x)>3.55 ? 'pin' : 'check';
}
export function drawPose(anim, t, S) {
  const { p, c } = anim;
  if (!anim.court || S.kick || S.missedDig) return;
  const mirror=anim.left?-1:1;
  const [lead,arch,elbow,heel,loadFactor,finish]=FORM[p.key] || FORM.quick;
  const a = anim.airA?.k === 'hit' && p.air ? anim.airA : p.act;
  const k = a.k === 'recv' ? a.style : a.k;
  // The floor work is timed to the plant, independently of the length of
  // the set. A slide takes off from one foot and keeps its own approach.
  const plant=k==='hit' && a.run && !a.tip && !a.decoy && a.how!=='slide' &&
    Number.isFinite(a.tj) && !a.none ? t-a.tj : null;
  // The setter may choose a runner only one or two frames before
  // lift-off. Keep her existing arm arc while the live set takes over.
  const commit = k==='hit' && Number.isFinite(a.t0) ? smooth((t-a.t0)/.105) : 1;
  if (plant!=null && plant>-.31 && plant<.1) {
    // The pelvis reverses before the chest. Extend hard in the last
    // tenth of a second without moving the simulation take-off.
    const load=commit*smooth((plant+.31)/.186)*smooth(-plant/.103);
    const fold=commit*smooth((plant+.295)/.20)*smooth(-plant/.085);
    if (!p.air) {
      c.hip.y-=.074*load*loadFactor;
      c.hip.z-=.048*load;
      // Penultimate step reaches ahead, the opposite foot closes and
      // brakes. The ankle solver still owns sole height and foot locks.
      const close=smooth((plant+.19)/.12);
      S.plant=[-mirror,.028*load,.096*load*(1-close)];
      for (const j of [1,2,3])
        c.q[j].premultiply(rotation.setFromEuler(angles.set(.073*fold,0,0)));
      c.fk();
    }
  }
  const seq = poses[k],
    atBall = (k === 'hit' && p.air && anim.sw ? anim.sw.d : t - a.tc) - (S.gather || 0);
  const d=atBall/(1+((atBall<0?lead:finish)-1)*smooth((Math.abs(atBall)-.025)/.105));
  const cue=SIGNATURE[p.key], motion=cue?.motion;
  if (!Number.isFinite(d) || a.none || a.decoy || a.how==='bump') return;
  const gather=smooth((d+.36)/.18)*smooth((-.042-d)/.103);
  const exit=smooth((d-.042)/.098)*smooth((.30-d)/.14);
  // Secondary motion lives either side of the catch. Don't steer the
  // striking hand, toss or planted wrist during the contact interval.
  if (cue?.play==='serve' && k==='serve' || k==='hit' && a.tip && (p.key==='tang' || p.key==='c_goggle')) {
    const [open,guide,check,turn]=k==='serve' ? motion :
      p.key==='tang' ? [19,23,18,-5] : [8,10,7,13];
    const weight=gather+exit;
    if (weight>0) {
      c.q[2].premultiply(rotation.setFromEuler(angles.set(-.08*gather,rad*(turn*exit-open*gather),.055*gather,'YXZ')));
      c.fk();
      steer(c,7,33+guide,.54,1,.58*gather);
      steer(c,14,check*2,-.31,1,.66*exit);
    }
    return;
  }
  if (
    !seq ||
    d <= seq[0][0] ||
    d >= seq.at(-1)[0] ||
    a.tip
  )
    return;
  const i = seq.findIndex((r) => r[0] >= d),
    u = seq[i - 1],
    v = seq[i];
  // Nonuniform Hermite tangents carry velocity through the passing
  // drawings, stopping only at a real reversal (wind-up / release).
  const h = v[0] - u[0],
    f = (d - u[0]) / h;
  function slope(n, j) {
    if (n <= 0 || n >= seq.length - 1) return 0;
    const [a, b, c] = [seq[n - 1], seq[n], seq[n + 1]];
    const l = (b[j] - a[j]) / (b[0] - a[0]),
      r = (c[j] - b[j]) / (c[0] - b[0]);
    return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
  }
  const at = (j) =>
    u[j] +
    (v[j] - u[j]) * f * f * (3 - 2 * f) +
    h * f * (1 - f) * ((1 - f) * slope(i - 1, j) - f * slope(i, j));
  const w = commit * smooth((d - seq[0][0]) / 0.135) * smooth((seq.at(-1)[0] - d) / 0.15);
  const hit = k === 'hit',
    dive = k === 'dive',
    set = k === 'set';
  const toss=set && cue?.play==='set' ? motion : null;
  const save=(dive || k==='plat') && cue?.play==='recv' ? motion : null;
  const [load,tilt,guideLift,spreadArm,elbowLift,splitLeg,fold]=RUN[hit ? swingLine(a) : 'none'];
  // The torso and hitting arm have unwound when IK takes the contact.
  // The off arm and legs continue the same drawing across the hit stop.
  const gatherArm=hit && p.air ? smooth((d+.32)/.15)*smooth((-.016-d)/.064) : 0;
  const trail=hit && p.air ? smooth((d+.33)/.19)*smooth((.238-d)/.19) : 0;
  const whip=hit && cue?.play==='hit' ? motion : null;
  // Take up the ball with the legs. At release the setter extends
  // knee, hip and finally elbow. Stay off the planted dive arm.
  if (!p.air && (set || k === 'plat' || hit)) {
    const down = set ? 0.089 : k === 'plat' ? 0.116 : p.key==='quick' ? .087 : .064;
    const load = hit ? (plant==null ? smooth((-0.19 - d) / 0.14) : smooth(-plant/.11)) : smooth((d + 0.415) / 0.23) * smooth((0.12 - d) / 0.17);
    const sit = w * load * Math.min(down * loadFactor, Math.max(0, c.wp[0].y - 0.47 * c.scale));
    c.hip.y -= sit;
    c.hip.z -= sit * (set ? 0.44 : 0.65);
  }
  const pitch=at(1)*(hit ? 1+arch/(d<0?26:42) : 1+(loadFactor-1)*.65);
  const turnOut=toss ? toss[0]*gather+toss[3]*exit*(a.dir==='back'?-1:1) : 0;
  const bankIn=save ? save[0]*(gather-.55*exit) : 0;
  const tipIn=save ? save[1]*gather-save[4]*exit*(dive?.28:1) : 0;
  for (const j of [1, 2, 3]) {
    const r = rad * w * (j === 1 ? 0.26 : 0.37);
    c.q[j].premultiply(rotation.setFromEuler(angles.set((pitch+tipIn)*r, (at(2)*(1+elbow)+turnOut)*r*mirror, (at(3)+bankIn)*r*mirror, 'YXZ')));
  }
  c.fk();
  if (hit && p.air) {
    // These angles describe the finished pose, not an offset on top of
    // a second swing. The hips lead the turn and the ribs carry the bow.
    const mix = w * smooth((d + .335) / .14);
    // A fast middle closes the hips first. Keep the reaching shoulder
    // back for one more drawing, then uncoil into the solved contact.
    const wind=smooth((d+.27)/.105)*smooth((-d-.012)/.066);
    const coil=((whip?.[0] || 0)+load)*wind;
    // Lead with the hips, then drive the elbow while the forearm
    // still trails. Hand the last 30 ms back to the contact solver.
    const drive=smooth((d+.196)/.11)*smooth((-.030-d)/.050);
    const turn=(at(2)*(1.16+elbow)-coil+((whip?.[3] || 0)+4)*exit)*mirror;
    const bank=(at(3)+((whip?.[2] || 0)+tilt)*(wind-.8*exit))*mirror;
    const hipLead=8*drive*mirror+(10+(whip?.[4] || 0)*wind)*mirror*smooth((d+.15)/.10)*smooth((.125-d)/.11);
    const prev = new Quaternion(), next = new Quaternion();
    for (let j=0; j<=3; j++) {
      const u=j/3;
      next.setFromEuler(angles.set((pitch*(.38+.68*u)-(coil+3.5*drive)*u)*rad,
        (turn*(.25+.75*u)+hipLead*(1-u))*rad, bank*rad*(.42+.58*u), 'ZXY'));
      rotation.copy(prev).invert().multiply(next);
      c.q[j].slerp(rotation,mix);
      prev.copy(next);
    }
    c.fk();
  }
  const line=hit && (WINDUP[p.key] || [elbow*72,arch*2,-heel*.45,heel*.48,0,0]);
  const extension=hit ? smooth((d+.31)/.145)*smooth((-.002-d)/.075) : 0;
  // Fade the authored reach into the existing live hand constraints.
  const lock = Math.max(S.ik?.w || 0, S.ik?.j || 0, smooth((d + 0.13) / 0.11) * smooth((0.16 - d) / 0.12));
  for (const side of [1, -1]) {
    const j = side === 1 ? 7 : 14,
      draw = hit && side === -mirror,
      off = draw ? 6 : 4;
    const pull = draw ? smooth((d + 0.35) / 0.14) * smooth((-0.043 - d) / 0.06) : 0;
    const sweep = draw ? smooth((-0.012 - d) / 0.065) : 0;
    const weight = w * (hit && !draw ? 0.87 : Math.max(sweep * 0.96, (1 - lock) * 0.87));
    const spread = draw ? 0.18 + (0.42+elbow) * pull : set ? 0.46+elbow : hit ? 0.23+elbow*.75 : 0.1+elbow*.45;
    const lift=hit ? line[draw?1:0]*extension : toss ? side*toss[1]*gather+toss[2]*exit :
      save && !dive ? save[4]*exit : 0;
    const guide=whip && !draw ? whip[1]*extension : 0;
    const path=hit && !draw && p.air && GUIDE[p.key];
    const arc=path ? smooth((d-path[0])/.095)*smooth((-.018-d)/.066) : 0;
    const along=(value,index)=>arc ? value+(path[index]-value)*arc : value;
    // The drawing elbow travels behind the ribs. Let the guide reach
    // past the forehead before the individual cut / cross-body motion.
    const guideReach=hit && !draw ? extension*(1-arc) : 0;
    const leadElbow=draw && p.air ? smooth((d+.15)/.069)*smooth((-.03-d)/.05) : 0;
    const liftLine=draw ? elbowLift*gatherArm : guideLift*trail;
    const open=draw ? -spreadArm*.19*gatherArm : spreadArm*trail;
    steer(c,j,along(at(off)+lift,1)+7*guideReach-16*pull+10*leadElbow+liftLine,side*(along(spread+guide,3)+open),
      along(1-2.65*pull+.39*leadElbow,4)+.28*guideReach,weight);
    const lateral=set ? -.29 : draw ? -.16 : -.12+guide*.75;
    steer(c,j+1,along(at(off+1)+lift*(draw?.35:.86),2)+liftLine*(draw?.28:.82),
      side*(lateral*(1-arc)+(arc ? (path[3]-.25)*arc : 0)+.68*open),along(1-1.5*pull-.32*leadElbow,4),weight);
  }
  if (plant!=null && plant>-.29 && plant<.115 && d<-.12) {
    const wind=commit*smooth((plant+.29)/.135)*smooth((.115-plant)/.105)*smooth((-.12-d)/.10);
    const rise=smooth((plant+.134)/.194);
    const trail=smooth((plant+.112)/.194);
    for (const sd of [-1,1]) {
      const j=sd===1 ? 7 : 14;
      steer(c,j,-140+169*rise,sd*.23,1,.88*wind);
      steer(c,j+1,-124+183*trail,sd*.08,1,.86*wind);
    }
  }
  if (hit && p.air) {
    const bow = smooth((d + .32) / .16) * smooth((.024 - d) / .114);
    const kick = smooth((d + .015) / .145);
    for (const j of [20, 24]) {
      const left = (j === 20)!==anim.left;
      const stride=splitLeg*trail*(left ? -.76 : 1);
      const thigh = stride + line[left?2:3]*bow + (left ? -110 : -103) - (left ? 14 : 1)*bow + (left ? 24 : 38)*kick;
      const shin = thigh - line[left?4:5]*bow - (left ? 16 : 12) - (left ? 41 : 56)*bow - heel*bow - 13*kick - fold*trail;
      steer(c, j, thigh, (j===20 ? 1 : -1)*(.048+Math.abs(stride)*.006), 1, w);
      steer(c, j+1, shin, j===20 ? .025 : -.025, 1, w);
    }
  }
  if (dive) {
    // The far heel clears first. Let the legs settle in sequence as
    // the chest slides on, preserving the contact arm and wrist.
    const glide = smooth((d + 0.26) / 0.18) * smooth((0.21 - d) / 0.17);
    const snap = smooth((d + .11) / .13) * smooth((.18-d)/.12);
    for (const j of [20, 24]) {
      steer(c, j, -177, j === 20 ? 0.09 : -0.09, 1, glide * 0.74);
      const lag=save ? save[3]*(j===20?1:-1) : 0;
      const flick=save ? save[2]*smooth((d+.19-lag)/.15)*smooth((.23-d+lag)/.17) : 0;
      steer(c, j + 1, j === 20 ? 155-heel-12*snap-flick : 171+heel*.4+4*snap-flick*.65, j === 20 ? 0.12 : -0.12, 1, glide * 0.82);
    }
  }
}

// Resolve power AFTER the player's base swing. The airborne animation
// writes absolute joint directions, including both elbows and the hips.
// Adding an offset to the input clip alone gets erased at the apex.
export function driveSwing(anim) {
  const {sw,c,p}=anim;
  followThrough(anim);
  if (!sw?.charge || sw.tip) return;
  const act=anim.airA && p.air ? anim.airA : p.act;
  if (act.decoy || act.none || act.whiff || (act.k!=='hit' && act.k!=='serve')) return;
  const d=sw.d, side=sw.sd, serve=act.k==='serve';
  const standing=serve && act.style!=='jump';
  const [lead,arch,elbow,heel,,finish]=FORM[p.key] || FORM.quick;
  const scale=standing ? .57 : serve ? .94 : 1;
  // At normal time scale full power arrives about 70 ms before contact.
  // Keep the chest open until then. Unwind pelvis, ribs, elbow and wrist
  // in that order. The last centimetres and the contact pose belong to IK.
  // Bring the pose forward in the charge, reserving the last third
  // for a long elbow draw. Release the arm after the hips have turned.
  const amount=scale*(.76*smooth(sw.charge*1.84)+.24*smooth(sw.charge));
  const load=amount*smooth((d+(standing ? .64 : .43))/(standing ? .27 : .16));
  const bow=load*smooth((-d-.009)/.057);
  const pull=load*smooth((-d-.012)/.053);
  const guide=load*smooth((-d-.035)/.091);
  const drive=load*smooth((d+.117)/.068)*smooth((-d-.010)/.045);
  const snap=scale*sw.charge*smooth((d-.014)/.074)*smooth((.329*finish-d)/.169);
  if (bow+pull+snap<.001) return;
  const [loadTurn,leanSide,guideLift,spreadArm,elbowLift,splitLeg,fold]=RUN[swingLine(act)];
  const coil=(serve?31:25+loadTurn*.61)*bow;
  const open=31*drive+(serve?24:29)*snap;
  const lean=(serve?36:27)*bow-(serve?30:26)*snap;
  const add=(j,x,y,z)=>c.q[j].premultiply(rotation.setFromEuler(
    angles.set(x*rad,y*rad*side,z*rad*side,'YXZ')));
  add(0,5*drive-4*bow,-open*.72,-6*drive+3*bow);
  add(1,-lean*.36,coil*.33-open*.22,1.6*bow);
  add(2,-lean*.4,coil*.42+open*.13,(2.3+leanSide*.55)*bow-3*snap);
  add(3,-lean*.24,coil*.25+open*.18,1.8*bow-3*snap);
  add(4,lean*.64,-coil*.51,-3*bow);
  add(5,lean*(serve ? .35 : .16),-coil*.14,0);
  c.fk();
  const j=side===1?7:14, free=21-j;
  // Upper arm opens away from the ear, wrist lags behind a rising
  // elbow. Move toward distinct targets without erasing each signature.
  steer(c,free,69+arch*.36+guideLift*.78,-side*(.33+spreadArm),1,.98*guide);
  steer(c,free+1,74,-side*.06,1,.97*guide);
  steer(c,j,-3+elbow*54+drive*51+elbowLift,side*.86,-1.36+drive*1.16,.99*pull);
  steer(c,j+1,74+arch*.52-drive*28,side*.12,-1.05,.98*pull);
  if (p.air && !standing) {
    const leg=side===1?20:24;
    steer(c,leg,-132-heel*.36-splitLeg*.68,side*.22,1,.83*bow);
    steer(c,leg+1,-218-heel*.38-splitLeg*.47-fold*.7,side*.15,1,.87*bow);
    steer(c,44-leg,-47+splitLeg*.76,-side*.20,1,.83*bow);
    steer(c,45-leg,-121+splitLeg*.56-fold*.64,-side*.16,1,.74*bow);
  }
  if (snap>0) {
    // Across the front of the body, then down and out of the way.
    const fall=smooth((d-.021)/(.132*lead));
    steer(c,j,-16-64*fall,-side*.79,1,.89*snap);
    steer(c,j+1,-43-27*fall,-side*1.12,1,.86*snap);
    steer(c,free,-113,-side*.48,1,.63*snap);
    steer(c,free+1,-53,-side*.27,1,.60*snap);
  }
}

// The source clip still reaches forward on touchdown. Carry the hand
// down from the cross-body finish as the player opens for balance.
function followThrough(anim) {
  const {c,airA,air0,airL,land,sw,p}=anim;
  const swing=sw && airA?.k==='hit' ? sw : p.act.k==='ready' && land?.swing;
  if(!swing || swing.skipInk)return;
  const after=anim.m.t-air0.t0-airL;
  const d=sw ? swing.d : swing.d+after;
  const side=swing.sd,j=side>0 ? 7 : 14;
  const blend=smooth((d-.158)/(swing.tip ? .34 : .195))*smooth((.395-after)/.199);
  if(!blend)return;
  const coast=smooth((d-.18)/.304);
  const drop=smooth((after+.076)/.224);
  const cross=swing.tip ? 0 : 1-coast;
  steer(c,j,-49-29*coast-13*drop,side*(.42-.55*cross),1,.98*blend);
  steer(c,j+1,-46-7*coast+25*drop,-side*(.18+.31*cross),1,.96*blend);
  steer(c,21-j,-106+20*drop,-side*.46,1,.96*blend);
  steer(c,22-j,-58+42*drop,-side*.17,1,.96*blend);
}

// Final airborne silhouette. Work on world rotations, after foot planting
// and tracking, without re-evaluating the locked hands or pelvis.
export function finishFlight(anim) {
  const {c, p, sw, airA} = anim;
  if (!p.air || !sw || airA?.k !== 'hit' || airA.decoy || airA.none || airA.whiff || sw.tip) return;
  const d = sw.d, w = smooth((d+.30)/.14) * smooth((.255-d)/.12);
  if (!w) return;
  for (const j of [22,26]) {
    const from = axis.subVectors(c.wp[j+1],c.wp[j]).normalize();
    const to = goal.subVectors(c.wp[j],c.wp[j-1]).normalize();
    to.z += .22 * Math.cos(anim.yaw);
    to.x += .22 * Math.sin(anim.yaw);
    to.y -= .19;
    const turn = rotation.setFromUnitVectors(from, to.normalize());
    c.wq[j].slerp(c.wq[j].clone().premultiply(turn),w);
    anim.one(j+1);
  }
  // Follow the rising ball with the chin, then let the head trail
  // the turn of the shoulder. The head stays clear of the striking arm.
  const release = smooth((d+.01)/.13);
  const target = rotation.setFromEuler(angles.set(-.65+.93*release,anim.left?.09:-.09,anim.left?.04:-.04,'YXZ')).premultiply(c.rootQ);
  const chest=c.wq[3], head=c.wq[5].clone().slerp(target,w);
  const angle=chest.angleTo(head);
  if (angle>1.02) head.slerp(chest,1-1.02/angle);
  // Move the base of the skull with the new neck direction. Merely
  // rotating the face leaves the chin buried behind the clavicle.
  c.wq[4].slerp(rotation.copy(chest).slerp(head,.62),w);
  anim.one(5);
  c.wq[5].copy(head);
  c.fkFrom(28);
}

// Rescue a ball dropping at the shoe. The other foot remains planted by
// the regular foot solver. Aim the instep, then let hip and knee recover.
export function instep(anim, S) {
  const {c}=anim, kick=S.kick;
  // Commit the striking surface along with the pose. A closer wrist
  // must still repel the ball, but cannot replace a closed fist.
  c.saveHand=S.ik?.fist ? (S.ik.h==='L'?0:1) : null;
  c.kick=null;
  if (!kick) return;
  const {j,d,point}=kick;
  const w=smooth((d+.215)/.19)*smooth((.34-d)/.255);
  const side=j===22?1:-1;
  const q=rotation.setFromEuler(angles.set(-.71,side*.16,0,'YXZ')).premultiply(c.rootQ);
  const toe=c.off[j+1].clone().applyQuaternion(q).multiplyScalar(c.scale);
  // Lead with the front of the shoe and keep the shin behind the ball.
  const normal=toe.clone().setY(0).normalize().multiplyScalar(.56).setY(.83).normalize();
  const target=new Vector3().copy(point).sub(toe).addScaledVector(normal,-.105-.045*c.scale-.0005);
  target.y+=.065*smooth((d-.01)/.10);
  target.y=Math.max(.105*c.scale,target.y);
  const pole=new Vector3(.29*side,.1,1).applyQuaternion(c.rootQ);
  anim.bend(j-2,j-1,j,target,null,w,{dir:pole});
  c.wq[j].slerp(q,w);
  anim.one(j+1);
  if (w>.85) { c.kick=j; c.shoeNormal=normal; }
}

// At low frame rates the simulator can advance past the impact before the
// pose is sampled. Reconcile the one visible ball with the solved contact
// surface on that frame and hit stop, without changing the match path.
export function touchBall(ball, c, e, radius) {
  if (!e || !c || ball.held) return ball;
  if (e.type==='recv' && c.kick) {
    const contact=c.wp[c.kick+1].clone().addScaledVector(c.shoeNormal,radius+.045*c.scale+.0005);
    return {...ball,...contact,contact:true};
  }
  const center = new Vector3().copy(e.pos),
    n = new Vector3(),
    axis = new Vector3(),
    best = new Vector3();
  const fist = e.type==='recv' && e.style==='dive' ? c.saveHand : null;
  const contactHand = e.type==='attack' || e.type==='serve' ? Number(!e.p.d.lefty) : fist;
  const platform = e.style === 'plat' || e.style === 'sit' && c.joined > .95 || e.p.act.how === 'bump';
  const both = platform || (e.type === 'set' && !e.p.act.dump) || e.style === 'over';
  const distances = [0, 0],
    normals = [new Vector3(), new Vector3()];
  function sample(k) {
    let gap = Infinity;
    function test(x, y, r) {
      axis.subVectors(y, x);
      n.subVectors(center, x);
      n.addScaledVector(axis, -Math.max(0, Math.min(1, n.dot(axis) / (axis.lengthSq() || 1))));
      const d = n.length() - r - radius;
      if (d < gap) {
        gap = d;
        normals[k].copy(n).normalize();
      }
    }
    if (platform) {
      const j = k ? 15 : 8;
      test(c.wp[j], c.wp[j + 1], 0.034 * c.scale);
    } else {
      const h = c.handPieces(k);
      if (e.style === "dive" && fist == null) {
        const j = k ? 15 : 8;
        test(c.wp[j], c.wp[j + 1], .034 * c.scale);
      }
      for (let i = 0; i < h.a.length; i++) test(h.a[i], h.b[i], h.r[i]);
    }
    distances[k] = gap - 0.0005;
  }
  if (platform && !(c.passCentre && center.distanceToSquared(c.passCentre)<.0001)) {
    // An incoming pass meets both distal forearms, above the clasp.
    center.lerpVectors(c.wp[8], c.wp[9], 0.68);
    center.add(best.lerpVectors(c.wp[15], c.wp[16], 0.68)).multiplyScalar(0.5);
    center.y += radius + 0.034 * c.scale;
  }
  for (let i = 0; i < (both ? 7 : 1); i++) {
    sample(0);
    sample(1);
    const [a, b] = normals,
      [l, r] = distances;
    const f = a.dot(b),
      det = 1 - f * f;
    if (both && det > 0.001 && Math.max(l, r) < 0.14) {
      best
        .copy(a)
        .multiplyScalar((f * r - l) / det)
        .addScaledVector(b, (f * l - r) / det);
      center.add(best.clampLength(0, 0.05));
      if (Math.max(Math.abs(l), Math.abs(r)) < 0.00001) break;
    } else {
      const k = contactHand ?? Number(l > r);
      if (distances[k] > 0 && distances[k] < 0.24) center.addScaledVector(normals[k], -distances[k]);
      break;
    }
  }
  // The visible point can slide off the chosen surface as the forearm or
  // head pushes a ball out. Walk toward the distal end, projecting back
  // onto the hand each time. Keep the closest free tangent.
  function visible() {
    center.y=Math.max(radius,center.y);
    center.copy(displayBall(center,[c]));
    sample(0); sample(1);
  }
  visible();
  const k=contactHand ?? Number(distances[0]>distances[1]);
  if (distances[k]>.0015 && distances[k]<.14) {
    const j=k?16:9, distal=new Vector3().subVectors(c.wp[j],c.wp[j-1]).normalize();
    const origin=center.clone(), chosen=center.clone();
    let gap=distances[k];
    // On a low roll the shoulder can be directly over the elbow.
    // The upper-arm capsule is wider than the forearm. Step past this
    // shared joint toward the wrist before accepting an elbow-only exit.
    const probes = e.style==='dive' && c.joined>.5
      ? [0,.012,.025,.042,.068,-.024,.082,.098,.116,.138]
      : [0,.012,.025,.042,.068,-.024];
    for(const offset of probes){
      center.copy(origin).addScaledVector(distal,offset);
      sample(k);
      center.addScaledVector(normals[k],-distances[k]);
      visible();
      if(distances[k]<gap){ gap=distances[k]; chosen.copy(center); }
      if(gap<.0005) break;
    }
    center.copy(chosen);
  }
  sample(k);
  return { ...ball, ...center, contact: true, normal: normals[k], impact:e.tip ? 'tip' : e.type, charge:e.charge || 0 };
}
kin(poses, FORM, WINDUP, GUIDE);
