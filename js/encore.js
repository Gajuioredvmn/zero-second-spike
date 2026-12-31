// Four beats of a scorer's reaction. Each line gives both hand targets and
// the body mechanics. Keep the hands in separate lanes as they change shape.
import { PLAYERS, kin } from './config.js';
import { sign } from './signs.js';

// Gather, look to the bench, recover balance or catch breath.
const take = [
  'fl.f.fist:38,0,0 fl.f.fist:38,0,0 p9 d.060 n7 w0',
  'bf.u.five:0,0,42 hang u18 r-6 t5 w12',
  'dn.Y.soft dn.Y.soft p-4 n-8 l.018 w-8',
  'fl.D.cup:35,0,0 hang w-18 d.04 p6 n5',
  'hang bf.i.fist:8,0,36 w11 s.05 n6 t-5',
  'fc.u.one:62,0,0 fl.f.fist:32,0,0 n3 w-14 p4',
  'bf.i.fist:8,0,44 bf.i.fist:8,0,44 d.074 n10 p10',
  'dn.n.soft hang p12 d.048 u-13 w-9',
  'fl.D.soft:32,0,0 fl.D.soft:32,0,0 p7 n8 l.018',
  'hang fc.u.thumb:68,0,0 w14 r4 n-5'
];
// Open the body on the second beat. The two rows marked with a hop
// start from bent knees and settle before the next gesture.
const burst = [
  'up.u.fist fl.f.fist:45,0,0 ^.115 p-8 w17 r-6',
  'fh.T.five dn.Y.five w-15 p6 r6',
  'wd.T.five wd.T.five ^.075 p-7 r3',
  'sd.Y.soft bf.u.fist:16,0,42 w14 t7',
  'fh.u.thumb:55,0,0 fh.u.thumb:55,0,0 p10 w-4',
  'dn.f.fist hi.u.fist w-17 r8 p-3',
  'wd.u.rock sd.x.five p-4 w-10 r-7',
  'fr.f.fist:46,0,0 bf.i.fist:10,0,48 w-18 p8'
];
// Face the stands. 'a' is the dominant arm, so swap the digits on a lefty.
// A double-digit number reads left to right. For 16–18, where the units
// would need both hands, keep the athlete's own motif instead of a false count.
const digits = ['ok','one','two','three','four','five'];
function jerseyReply(key) {
  const {no, lefty} = PLAYERS[key];
  if (key === 'c_shadow' && no === 16) return 'tp.a.flat hang n5 t-7 w-10'; // 沈墨 tips her hat
  if (key === 'i_wave' && no === 17) return 'bf.u.fheart:16,0,35 bf.u.fheart:16,0,35 t8 p4 w6'; // 鄭穗
  if (key === 'c_queen' && no === 18) return 'wd.x.five wd.x.five n-6 p-5 w-9'; // 趙凰 spreads her wings
  if (no <= 6) {
    const count='bf.u.'+(no===6?'shaka':digits[no])+':16,0,35';
    return (lefty?'hang '+count:count+' hang')+' t9 p-4 w-12';
  }
  const [tens, units] = no < 10 ? [5, no-5] : [Math.floor(no/10), no%10];
  // Turning the palm inwards makes the thumb-index loop of zero visible.
  if (!digits[tens] || !digits[units]) return 'bf.i.fist hang n-4 t5 w-10';
  const hands = [tens, units].map(n=>(n ? 'bf.u.' : 'bf.i.')+digits[n]+':18,0,30');
  return (lefty ? hands.reverse() : hands).join(' ')+' t5 p3 w0';
}

// Acknowledge the setter, bench or spectators.
const reply = [
  'fc.u.thumb:60,0,0 dn.n.soft w10 t6 n-4',
  'bf.u.fheart:0,0,45 fl.D.cup:38,0,0 t-9 r-5 p6',
  'hi.T.five hang w-9 t6 u11',
  'bf.i.fist:18,0,38 bf.i.fist:18,0,38 n7 p7 d.046',
  'sd.x.one fc.u.thumb:56,0,0 u14 w16 n-3',
  'fh.T.love dn.Y.five r6 t-8 w-10',
  jerseyReply,
  'fl.D.five:20,0,0 fh.u.five w12 r-6 n6'
];
// End on a stable silhouette. No looping wrist noise during the hold.
const end = [
  'hi.u.fist dn.f.fist r-5 w11 p-6 n-4',
  'dn.n.soft dn.n.soft p17 n8 d.025',
  'fc.u.ok:76,0,0 hang r6 t-6 w-13',
  'bf.T.five:16,0,40 hang t9 u-8 w13',
  'hang up.u.one r7 n-9 p-4',
  'bf.u.love:18,0,42 bf.u.love:18,0,42 p7 t8',
  'sd.Y.five sd.Y.five p-7 n-7 w15',
  'fr.u.thumb:50,0,0 fl.f.fist:40,0,0 w-15 p8',
  'dn.Y.soft bf.u.fheart:15,0,49 r-5 t-7 p6',
  'hi.T.five hi.T.five n-3 r-7 w9'
];

// Each athlete owns a distinct pair of favoured accents, a tempo, and
// an eye-line. The timing is in seconds, independent of match time.
const cast = {
  ace:[0,0,.52, 8], setter:[4,4,.65,12], quick:[2,6,.45,-9],
  lefty:[5,7,.58,-12], elegant:[3,1,.69,8], tower:[7,0,.64,-5],
  libero:[1,2,.48,16], xia:[2,3,.51,10], han:[0,4,.62,-7], tang:[5,1,.54,14],
  i_goggle:[4,0,.63,-6], i_cannon:[7,3,.56,11], i_wall:[0,3,.68,-11],
  i_violet:[3,4,.57,-8], i_wave:[1,7,.60,12], i_giant:[5,0,.70,-5], i_libero:[4,2,.46,15],
  b_shadow:[3,6,.49,-9], b_wave:[1,5,.53,11], b_spark:[6,6,.44,16],
  b_violet:[7,4,.49,-12], b_cannon:[0,1,.52,6], b_wall:[2,0,.56,-10], b_libero:[6,2,.45,13],
  c_shadow:[3,2,.65,-7], c_queen:[7,1,.67,11], c_giant:[2,7,.69,-8],
  c_goggle:[4,3,.62,10], c_violet:[5,5,.61,-10], c_spark:[6,4,.53,12], c_libero:[1,6,.55,-14],
  t_chart:  [1,4,.60,11],
  t_wake:   [7,2,.51,-14],
  t_reef:   [5,6,.67,9],
  t_sail:   [5,2,.55,13],
  t_rill:   [3,5,.64,-6],
  t_bank:   [6,7,.48,-15],
  t_pearl:  [0,5,.53,-8],
  r_tempo:  [3,3,.57,-16],
  r_brass:  [7,5,.50,18],
  r_sync:   [2,4,.46,12],
  r_echo:   [4,1,.66,7],
  r_swing:  [2,5,.54,10],
  r_bass:   [0,7,.71,-9],
  r_click:  [6,3,.45,-16],
  p_stem:   [5,4,.69,9],
  p_ridge:  [7,6,.59,14],
  p_ash:    [4,7,.70,-10],
  p_peak:   [0,2,.62,13],
  p_leaf:   [3,7,.68,8],
  p_grove:  [0,6,.64,-11],
  p_moss:   [5,3,.65,11],
  f_lens:   [4,6,.66,-8],
  f_dawn:   [7,7,.53,-16],
  f_arc:    [2,1,.47,15],
  f_glint:  [1,3,.58,14],
  f_prism:  [3,0,.55,9],
  f_halo:   [1,0,.73,-7],
  f_lux:    [6,5,.44,17],
};
const eyes = [
  'focus open phew think easy bold grit relief warm calm',
  'roar open cheer warm grin yah smile proud',
  'smile shy warm proud bold open grin easy',
  'proud relief smile warm bold grin open easy shy cheer'
].map(row=>row.split(' '));
const reset='p0 n0 r0 w0 t0 u0 d0 s0 l0';

export const ENCORE = Object.fromEntries(Object.keys(cast).map(key=>[
  key, Array.from({length:100},(_,i)=>key+':encore'+i)
]));

// The opening and finish identify the path. For that path the two
// middle indices are a permutation of the cast, for both face and body.
// Decode on demand so a phone never needs to build 5900 clips at boot.
export function photoBeat(id) {
  const n=Number(id.split(':encore')[1]);
  return [1,4].includes(Math.floor(n/10)) && [2,3,8].includes(n%10);
}
// Credit the chain that earned the point. A long defence opens on a
// breath, a block on two raised palms, a service winner on a fist.
// Score entire existing clips, keeping the timed fingers and face together.
export function celebrationFit(id,kind) {
  if(!kind)return 1;
  const [key,num]=id.split(':encore');
  const [a,b]=cast[key], i=Math.floor(num/10), j=num%10;
  const burst=(a+3*i+j)%8, reply=(b+5*j+i)%8;
  switch(kind){
    case 'side': case 'save':
      return ([2,7,9].includes(i)?8:.6)*([0,1,3,4].includes(reply)?3:.55);
    case 'roof':return [2,4].includes(burst)?11:.5;
    case 'ace':return [0,5,7].includes(burst)?6:.4;
    case 'run':return [0,5,9].includes(j)?7:.6;
    case 'feint':case 'touch':return [1,3,5].includes(reply)?8:.6;
    case 'rally':return [1,3,7].includes(reply)?3:1;
  }
  return 1;
}
export function encore(id) {
  const [key,part]=id.split(':');
  const [a,b,tempo,turn]=cast[key], number=Number(part.slice(6));
  const i=Math.floor(number/10), j=number%10;
  const x=(a+3*i+j)%8, y=(b+5*j+i)%8;
  // The face belongs to the actual beat. A thumbs-up gets a smile,
  // a finger heart a shy look, a fist pump a proud one.
  const face=[i,x,y,j];
  const response=reply[y]===jerseyReply ? jerseyReply(key) : reply[y];
  const beats=[take[i],burst[x],response,end[j]];
  const times=[0,tempo,tempo+1.01,tempo+1.95];
  const duration=[.25,.32,.39,.42];
  const text=beats.map((beat,k)=>{
    const intro=k===1?'u'+turn:k===2?'u'+(-turn*.45):'';
    return times[k]+' '+reset+' '+intro+' '+beat+' /'+duration[k]+' @'+eyes[k][face[k]];
  }).join('|');
  const J=sign(text+' =3.65');
  if(photoBeat(id)) {
    J.portrait=key+'-start-'+i+'-'+x;
    J.finish=key+'-finish-'+y+'-'+j;
  }
  return J;
}
kin(cast, ENCORE);
