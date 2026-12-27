// A scorer catches a team-mate's eye, acknowledges her and lets the arm
// fall. The other hand stays at rest. Beat lengths follow the individual.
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
  c_goggle:[.45,3,'smile'], c_violet:[.44,0,'cool'], c_spark:[.28,2,'bold'], c_libero:[.36,1,'smile']
};

// Nod, brief open palm, low fist pump, thumb to the passer.
const moves = [
  ['hang.soft p6 n10', 'hang.soft p1 n-2', 'warm'],
  ['fc.T.read:72,40,-72 w8 n-2', 'fc.T.soft:86,4,-81 w5 n3', 'smile'],
  ['fc.i.fist:65,-18,-60 w-5 n1', 'fl.f.fist:35,-8,-70 w2 n6', 'proud'],
  ['fc.u.thumb:68,-12,-40 w7 n2', 'fc.u.thumb:54,-45,-48 w4 n5', 'easy']
];
export function acknowledgements(key) {
  const [t,first,smile]=cast[key];
  return moves.map((_,i)=>{
    const which=(i+first)%moves.length;
    const [raise,lower,settle]=moves[which];
    const J=sign(`0 hang.soft hang.soft p4 n4 @${which===2?'focus':'relief'}
      | ${t} ${raise} hang.soft /.31 @${smile}
      | ${t+.46} ${lower} hang.soft /.24 @${settle}
      | ${t+.82} hang.soft hang.soft /.43 n0 w0 p0 @easy =2.35`);
    J.ack=which;
    return J;
  });
}

// The other four players arrive separately. Keep the shoulders loose and
// listen to the scorer. A small nod is enough, without another hand signal.
const listening={};
export function listen(key) {
  const [t,first]=cast[key];
  if (listening[key]) return listening[key];
  const {k}=sign(`0 hang.soft hang.soft p${2+first} n0 w${first*3-5}
    | ${t*2.8} hang.soft hang.soft n${4+first} p2 /.28
    | ${t*2.8+.32} hang.soft hang.soft n-1 p0 w0 /.32`);
  return listening[key]={k,T:3.5};
}
