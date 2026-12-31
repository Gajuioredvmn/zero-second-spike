import { kin } from './config.js';
// A scorer catches a team-mate's eye, acknowledges her and lets the arm
// fall. The pickup and smile belong to her. Keep the first four saved IDs.
import { sign } from './signs.js';

// pickup time, favoured gesture, smile
const cast = {
  ace:[.29,2,'bold'], setter:[.43,0,'warm'], quick:[.25,1,'grin'],
  lefty:[.37,3,'cool'], elegant:[.48,0,'smile'], tower:[.44,2,'proud'],
  libero:[.27,1,'open'], xia:[.35,3,'smile'], han:[.42,0,'easy'], tang:[.30,1,'warm'],
  i_goggle:[.41,0,'smile'], i_cannon:[.33,2,'grin'], i_wall:[.46,2,'proud'],
  i_violet:[.36,3,'easy'], i_wave:[.38,1,'warm'], i_giant:[.47,0,'warm'], i_libero:[.28,3,'grin'],
  b_shadow:[.39,0,'easy'], b_wave:[.45,1,'smile'], b_spark:[.23,2,'grin'],
  b_violet:[.32,3,'bold'], b_cannon:[.31,1,'open'], b_wall:[.40,2,'bold'], b_libero:[.26,1,'grin'],
  c_shadow:[.49,0,'calm'], c_queen:[.34,2,'proud'], c_giant:[.50,1,'warm'],
  c_goggle:[.45,3,'smile'], c_violet:[.44,0,'cool'], c_spark:[.28,2,'bold'], c_libero:[.36,1,'smile'],
  t_chart:  [.42,1,'think'],
  t_wake:   [.34,2,'warm'],
  t_reef:   [.45,0,'proud'],
  t_sail:   [.39,3,'smile'],
  t_rill:   [.47,0,'smile'],
  t_bank:   [.29,2,'proud'],
  t_pearl:  [.36,1,'open'],
  r_tempo:  [.37,3,'proud'],
  r_brass:  [.32,2,'grin'],
  r_sync:   [.27,2,'bold'],
  r_echo:   [.48,0,'warm'],
  r_swing:  [.35,1,'smile'],
  r_bass:   [.50,0,'cool'],
  r_click:  [.26,3,'bold'],
  p_stem:   [.47,0,'warm'],
  p_ridge:  [.36,2,'bold'],
  p_ash:    [.49,1,'smile'],
  p_peak:   [.41,2,'bold'],
  p_leaf:   [.46,1,'relief'],
  p_grove:  [.40,3,'easy'],
  p_moss:   [.44,0,'easy'],
  f_lens:   [.45,3,'warm'],
  f_dawn:   [.33,2,'grin'],
  f_arc:    [.28,1,'smirk'],
  f_glint:  [.39,3,'proud'],
  f_prism:  [.38,1,'smile'],
  f_halo:   [.51,0,'warm'],
  f_lux:    [.26,3,'smile'],
};

// Nod, brief open palm, low fist pump, thumb to the passer.
const moves = [
  ['hang.soft p6 n10', 'hang.soft p1 n-2', 'warm'],
  ['fc.T.read:72,40,-72 w8 n-2', 'fc.T.soft:86,4,-81 w5 n3', 'smile'],
  ['fc.i.fist:65,-18,-60 w-5 n1', 'fl.f.fist:35,-8,-70 w2 n6', 'proud'],
  ['fc.u.thumb:68,-12,-40 w7 n2', 'fc.u.thumb:54,-45,-48 w4 n5', 'easy']
];
// Short exchanges at arm's length. Use the same hand vocabulary
// as the full sequences, with room for a partner instead of a crowd.
const replies = [
  // Recover from the landing, then raise both fists.
  ['fl.f.fist:38,0,0 fl.f.fist:38,0,0 p9 d.060 n7','bf.i.fist:18,0,38 bf.i.fist:18,0,38 n-2 p1 d0','grin'],
  // Open the shoulders, offer the point to the passer.
  ['dn.Y.soft dn.Y.soft p-4 n-8 w-8','fl.D.cup:35,0,0 hang.soft w12 p6 n5','warm'],
  ['hang.soft bf.i.fist:8,0,36 w11 n6 t-5','fc.u.thumb:60,0,0 dn.n.soft w-6 t4 n-4','proud'],
  // Catch breath, hands on hips, then nod.
  ['hip hip n-5 p-3 w6','hip hip n8 p7 w-4','relief'],
  ['bf.T.five:16,0,40 hang.soft t9 u-8','fc.u.ok:76,0,0 hang.soft t-4 u4 n3','smile'],
  ['ch.i.soft hang.soft n5 w5','fc.T.read:70,12,-60 hang.soft n-4 w-9','easy'],
  ['fl.D.soft:32,0,0 fl.D.soft:32,0,0 p7 n8','fc.T.soft:86,4,-81 fc.T.soft:86,4,-81 n0 p1','open'],
  ['rb.c.fist hip w-5 p7 n7','bf.i.fist:18,0,38 hip w9 n-3 p0','bold'],
  // Side out. Settle the shoulders or let the bench know the line is clear.
  ['hang.soft fl.d.soft:40,0,-80 p10 n7','dn.n.soft hang.soft p2 n0 t5','easy'],
  ['hip:32,0,19 hang.soft u14 w8','hip:32,0,19 fl.D.read:35,0,-45 p6 w-6 n8','warm'],
  // Saved rally. A low hand to the cover player, checking on the passer,
  // or a short bow with one hand over the heart.
  ['dn.n.soft dn.n.soft p13 d.042 n4','fl.D.cup:44,0,-55 fl.D.cup:44,0,-55 p5 n-4 d0','relief'],
  ['ch.i.soft:28,0,65 dn.Y.soft t5 n4','ch.i.soft:28,0,65 fl.D.soft:30,0,-44 p9 n8','warm'],
  ['fl.f.fist:34,0,-55 hang.soft p6 w11','fc.u.thumb:85,4,-45 fc.T.soft:85,4,-72 p1 t-6 w0','smile'],
  // Roof. Show the two hands that stopped the ball and drop them
  // together, or check the outside hand then squeeze one fist.
  ['bf.u.read:34,6,83 bf.u.read:34,6,83 n-7 p-3','fl.d.soft:40,0,-72 fl.d.soft:40,0,-72 p6 n6','proud'],
  ['fc.T.read:74,27,-63 fl.d.soft:45,0,-71 w-13 n5','fc.i.fist:64,-8,-73 hang.soft w7 p2 n-2','bold'],
  // Serve, touch off the block, fast combination.
  ['bf.i.fist:31,0,52 dn.n.soft n-6 w12','fl.f.fist:40,0,-57 dn.n.soft n8 w-6 p9','grin'],
  ['dn.Y.soft hip:33,0,22 t-5 p6','fc.T.read:75,8,-50 hip:33,0,22 w-12 p1 t0','open'],
  ['fc.u.one:63,3,-51 hang.soft w11 n-4','fl.D.cup:48,0,-57 dn.n.soft p8 w-3 n5','proud'],
  // Find the setter with an open hand or acknowledge both wings.
  ['fl.D.soft:27,0,-60 ch.i.soft:29,0,70 p6 n6','fc.u.thumb:80,-22,-40 hang.soft w-8 t3','smile'],
  ['fl.d.soft:43,0,-75 hang.soft w-9 u-12','hang.soft fl.D.read:33,0,-50 w9 u12 n6','easy']
];
export const responseCount=moves.length+replies.length;

export function acknowledgements(key) {
  const [t,first,smile]=cast[key];
  return Array.from({length:responseCount},(_,i)=>{
    const short=i<moves.length;
    // Preserve the meaning of all previously collected cards.
    const which=short ? (i+first)%moves.length : i<12 ?
      moves.length+(i-moves.length+first*2)%8 : 12+(i-12+3*first)%12;
    const [raise,lower,settle]=short ? moves[which] : replies[which-moves.length];
    const other=short ? ' hang.soft' : '';
    const pickup=which===2 || which===17 || which===19 ? 'focus' :
      which===18 || which===20 ? 'oh' : which===14 || which===15 ? 'phew' : 'relief';
    const look=which===12 || which===13 || which===23 ? 'easy' :
      which===14 || which===15 ? 'relief' : smile;
    const J=sign(`0 hang.soft hang.soft p4 n4 @${pickup}
      | ${t} ${raise}${other} /.31 @${look}
      | ${t+.46} ${lower}${other} /.24 @${settle}
      | ${t+.82} hang.soft hang.soft /.43 n0 w0 p0 t0 d0 u0 @easy =2.35`);
    J.ack=which;
    return J;
  });
}

// The four other players are close together. Keep their arms low and
// inside their own lane, leaving the high gestures to the two leads.
// These are accents over the normal face rig, not extra album entries.
const quiet=[
  'hang.soft hang.soft n8 p6',             // nod
  'rb.c.fist hang.soft w8 n-3',           // quiet fist at the ribs
  'hip hang.soft w-7 t-4 n2',             // settle onto one hip
  'fl.D.soft:32,0,-80 hang.soft p6 n4',   // offer a low palm
  'ch.i.soft hang.soft n6 p4',            // catch a breath
  'fl.f.fist:38,0,-70 fl.f.fist:38,0,-70 n-3 p-3',
  'dn.n.soft hang.soft u13 t4 p6',
  'fl.d.soft:58,0,-90 rb.c.fist n3 w-7',
  'fl.d.read:48,0,-84 hang.soft w11 u-7',
  'hip:36,0,25 hip:36,0,25 p10 n-4',
  'fl.D.cup:36,0,-80 fl.D.cup:36,0,-80 p9 n5',
  'hang.soft fl.D.soft:38,0,-74 w-6 u11 n-2'
];
export const listenerCount=quiet.length;
const listening={};
export function listen(key,beat=0) {
  const [t,first]=cast[key], i=beat%quiet.length, id=key+':'+i;
  if (listening[id]) return listening[id];
  const cue=.28+t+.13*(i%4);
  const {k}=sign(`0 hang.soft hang.soft p${2+first} n0 w${first*3-5}
    | ${cue} ${quiet[i]} /.34
    | ${cue+.56} hang.soft hang.soft n-1 p0 w0 t0 /.37`);
  return listening[id]={k,T:3.5,listen:i};
}

// Rank the complete gestures by the play that actually earned the point.
// These are gesture IDs, independent of the per-player collection order.
const choices={
  reset:[12,0,13,7,23,9], save:[15,14,16,9,5,22,3],
  roof:[17,18,4,11,2,6], ace:[19,2,4,11,8,1],
  touch:[20,1,8,6,18], feint:[21,8,0,3,6],
  run:[4,11,2,19,6,17], side:[14,9,7,15,0,13],
  rally:[22,5,3,23,6,16,10], answer:[0,3,13,1,6,9,5,8]
};
export function pointKind(m,e,link) {
  if(e.by?.team!==e.win)return 'reset';
  if(e.why==='stuff')return 'roof';
  if(e.why==='ace')return 'ace';
  if(link?.rally===m.rally && link?.save && link.to===e.by && link.passer?.team===e.win)return 'save';
  if(e.why==='tool')return 'touch';
  if(e.info?.kind==='tip' || e.info?.kind==='dump')return 'feint';
  if(e.brokenRun>=2 || e.rally>=5)return 'side';
  if(m.streak?.[e.win]>=3)return 'run';
  return 'rally';
}

// An assistant remembers a different sequence from her own points. On
// unforced errors only use a short regroup. It spends no scoring cards.
export function answer(key,book,kind,avoid,cards) {
  const quiet=kind==='reset';
  const order=choices[kind];
  const before=book[key], used=Array.isArray(before)?before:[];
  const allowed=cards.filter(c=>!quiet || order.includes(c.ack));
  let pool=allowed.filter(c=>!used.includes(c.ack));
  if(!pool.length) {
    const last=used.at(-1);
    pool=allowed.filter(c=>c.ack!==last);
    used.length=0;
  }
  // Rotate the preferred options, then use the player's own order for
  // the rest. A partner never answers with the same gesture.
  const [t,first]=cast[key];
  const offset=(first+Math.round(100*t)+used.length)%3;
  const rank=c=>{
    const i=order.indexOf(c.ack);
    return i<0?order.length+c.slot : i>=3?i:(i+3-offset)%3;
  };
  const best=pool.filter(c=>c.ack!==avoid).sort((a,b)=>rank(a)-rank(b))[0];
  if(!best) {
    // The only unused reply is the one the scorer just made. Save it
    // for later and acknowledge her with a different, low-key motion.
    return allowed.find(c=>c.ack!==avoid && c.ack!==used.at(-1)).id;
  }
  used.push(best.ack);
  book[key]=used;
  return best.id;
}
kin(cast);
