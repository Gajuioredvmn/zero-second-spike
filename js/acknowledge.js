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
  ['rb.c.fist hip w-5 p7 n7','bf.i.fist:18,0,38 hip w9 n-3 p0','bold']
];
export const responseCount=moves.length+replies.length;

export function acknowledgements(key) {
  const [t,first,smile]=cast[key];
  return Array.from({length:responseCount},(_,i)=>{
    const short=i<moves.length;
    const which=short ? (i+first)%moves.length :
      moves.length+(i-moves.length+first*2)%replies.length;
    const [raise,lower,settle]=short ? moves[which] : replies[which-moves.length];
    const other=short ? ' hang.soft' : '';
    const J=sign(`0 hang.soft hang.soft p4 n4 @${which===2?'focus':'relief'}
      | ${t} ${raise}${other} /.31 @${smile}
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
  'fl.f.fist:38,0,-70 fl.f.fist:38,0,-70 n-3 p-3'
];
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
