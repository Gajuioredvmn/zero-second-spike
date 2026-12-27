// Four moments of one celebration per athlete. The first is also used for
// the introduction and the team poster. Arms are dominant then supporting.
// [turn, lift time, expressions in pose order, signature, reply, accent, exit]
import { sign } from './signs.js';

const cast = {
  // 港灣颶風
  ace: [-17,.33,'bold smirk roar proud',
    'bf.T.four hip', 'fh.u.thumb hip', 'hi.u.fist hip', 'bf.i.fist hip'],
  setter: [-8,.45,'smile star warm easy',
    'bloom.petal.flat:32,0,50 bloom.petal.flat:32,0,50', 'hi.T.open hi.T.open', 'fh.t.pinch fl.D.cup', 'bf.u.ok fl.D.cup'],
  quick: [7,.29,'smile open warm grin',
    'ck.u.fist ck.u.fist', 'bf.T.open bf.T.open', 'hi.w.soft hi.w.soft', 'bf.u.pinch bf.u.pinch'],
  // The animator puts the first arm on 葉知夏's left.
  lefty: [16,.42,'cool smirk focus easy',
    'hi.u.open hang', 'fh.p.soft hang', 'bf.U.open hang', 'fh.T.soft hang'],
  elegant: [14,.51,'warm smile calm easy',
    'arch.curve.cup arch.curve.cup', 'hi.t.soft hi.t.soft', 'bf.T.soft dn.Y.soft', 'fh.D.soft fh.t.soft'],
  tower: [-10,.46,'bold proud cool smile',
    'bf.u.thumb bf.u.thumb', 'hi.u.fist hi.u.fist', 'hi.u.open hi.u.open', 'fh.u.fist fh.u.fist'],
  libero: [-7,.31,'open smile grin warm',
    'hi.T.read dn.n.soft', 'bf.i.fist dn.n.soft', 'hi.T.open bf.T.soft', 'fh.T.soft hang'],
  xia: [8,.43,'open laugh smile warm',
    'up.u.fist fl.f.fist', 'hi.T.open dn.Y.soft', 'fh.p.soft dn.Y.soft', 'fl.D.cup fl.D.cup'],
  han: [12,.44,'cool smirk focus proud',
    'bf.u.rock hip', 'bf.i.fist hip', 'fr.d.fist hip', 'fh.u.flat hip'],
  tang: [16,.32,'grin warm open smile',
    'hi.T.open hi.T.open', 'mini.cross.fheart hi.T.open', 'bf.u.pinch ck.u.fist', 'mini.cross.fheart ck.u.fist'],

  // 鐵壁鋼構
  i_goggle: [-12,.45,'smirk smile focus bold',
    'bf.u.ok bf.u.ok', 'fh.u.ok hip', 'tp.i.pinch hip', 'bf.u.snap hip'],
  i_cannon: [-10,.34,'cocky roar grit proud',
    'fh.u.thumb hip', 'fh.f.fist hip', 'bf.i.fist hip', 'hi.u.fist hip'],
  i_wall: [9,.37,'bold proud grin roar',
    'jw.u.fist hip', 'fh.i.fist hip', 'bf.u.fist bf.u.fist', 'hi.u.fist bf.u.fist'],
  i_violet: [8,.49,'smile warm shy easy',
    'mini.cross.fheart mini.cross.fheart', 'bloom.petal.soft:12,0,34 bloom.petal.soft:12,0,34', 'fh.T.soft fh.T.soft', 'fl.D.soft fl.D.soft'],
  i_wave: [15,.39,'open grin star smile',
    'bf.T.open hip', 'hi.T.open hip', 'tp.t.soft hip', 'fh.T.soft hip'],
  i_giant: [-15,.48,'cool proud calm easy',
    'tp.T.pinch tp.T.pinch', 'hi.u.pinch hi.u.pinch', 'fh.D.cup fh.D.cup', 'bf.u.pinch bf.u.pinch'],
  i_libero: [-7,.47,'warm shy smile relief',
    'ck.u.fist bloom.petal.soft:18,0,32', 'bf.u.open:25,0,38 bloom.petal.soft:18,0,32', 'fh.D.soft fh.D.soft', 'dn.Y.soft dn.Y.soft'],

  // 閃電宅配
  b_shadow: [10,.39,'bold cool smirk calm',
    'hip bf.u.rock', 'hip tp.i.pinch', 'hip fh.p.flat', 'hip dn.Y.soft'],
  b_wave: [11,.50,'smile easy warm star',
    'bloom.petal.soft bf.T.soft', 'bf.T.soft hi.T.soft', 'fl.D.cup:62,0,25 bf.u.pinch', 'fl.D.cup:62,0,25 fl.D.soft:52'],
  b_spark: [18,.30,'grin open cocky warm',
    'bf.u.thumb hang', 'hi.T.read hang', 'fh.u.rock hip', 'bf.u.thumb hip'],
  b_violet: [-16,.40,'cool smug bold smirk',
    'bf.T.shaka hip', 'bf.i.fist hip', 'fh.u.snap hip', 'mini.cross.fheart hip'],
  b_cannon: [-9,.33,'grin cheer open star',
    'bf.u.fist bf.u.fist', 'fh.u.fist bf.u.fist', 'bf.u.fist fh.u.fist', 'bf.T.open bf.T.open'],
  b_wall: [-7,.36,'cocky grin bold proud',
    'hip bf.u.thumb', 'hip hi.u.fist', 'hip fh.u.fist', 'hip bf.i.fist'],
  b_libero: [9,.41,'smile shy open warm',
    'fh.T.soft bloom.petal.soft', 'bf.T.soft fl.D.cup', 'hi.T.read fl.D.cup', 'fh.T.soft dn.Y.soft'],

  // 王座電機
  c_shadow: [16,.46,'easy smirk focus calm',
    'tp.a.flat hang', 'fh.p.flat hang', 'bf.u.snap hang', 'bf.T.open hang'],
  c_queen: [-18,.48,'smug proud cool smile',
    'bloom.petal.flat mini.cross.fheart', 'hi.T.soft hi.T.soft', 'bf.T.soft hip', 'fh.D.soft hip'],
  c_giant: [-9,.51,'easy warm smile relief',
    'bf.T.read fl.D.cup', 'hi.T.soft hi.T.soft', 'bf.u.cup bf.u.cup', 'fh.t.soft fh.t.soft'],
  c_goggle: [-6,.43,'smirk grin think smile',
    'hip bf.u.ok', 'hip tp.i.flat', 'fl.D.flat bf.u.pinch', 'fl.D.flat fh.D.soft'],
  c_violet: [13,.34,'grin proud focus bold',
    'mini.cross.fheart bloom.petal.flat', 'bf.u.fist bloom.petal.flat', 'fh.i.flat bloom.petal.flat', 'hi.t.flat bloom.petal.flat'],
  c_spark: [15,.35,'cool cocky smirk bold',
    'hi.T.snap hi.T.snap', 'bf.u.snap bf.u.snap', 'fh.T.snap hang', 'bf.u.ok hang'],
  c_libero: [-14,.40,'smile open smirk warm',
    'hip ck.u.pinky', 'hip bf.u.pinky', 'hip fh.u.pinky', 'hip bf.T.open']
};

// Each shot starts and finishes on different parts of her own phrase.
// Rest positions stay outside the jersey on the way up and back down.
const shots = [
  [0,1,'fl.D.soft:38 fl.D.soft:38',  6],
  [2,0,'dn.n.soft dn.n.soft',      -7],
  [1,3,'fl.D.soft:32 fl.D.soft:32',  9],
  [3,2,'dn.Y.soft dn.Y.soft',      -4]
];

export function portraits(key) {
  if (!cast[key]) throw Error('No portrait for ' + key);
  const [turn, tempo, moods, ...pose] = cast[key], face=moods.split(' ');
  return shots.map(([first,last,rest,tilt]) => {
    const [lead,settle] = face.filter((_,i)=>i!==first && i!==last);
    const J=sign(`0 ${rest} d.035 p5 w${turn} @${lead} |
      ${tempo} ${pose[first]} /${tempo} d0 p0 t${tilt} n-4 @${face[first]} |
      1.62 ${pose[last]} /.39 w${-turn} t${-tilt} n3 @${face[last]} |
      2.78 ${rest} /.42 t0 w0 p3 n5 @${settle} =3.45`);
    return Object.assign(J, {portrait:key+'-pose-'+first,finish:key+'-pose-'+last});
  });
}
