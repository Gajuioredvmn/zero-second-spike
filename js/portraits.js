import { kin } from './config.js';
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
    'hip ck.u.pinky', 'hip bf.u.pinky', 'hip fh.u.pinky', 'hip bf.T.open'],
  t_chart:  [-9,.42,'calm smile warm think',
    'bf.u.one hang','fl.D.flat:45 hip','fh.T.open hang','bf.u.ok hang'],
  t_wake:   [15,.34,'proud bold open warm',
    'hi.u.fist fl.f.fist:40','bf.i.fist hang','fh.u.thumb fl.D.soft:35','bf.T.open hip'],
  t_reef:   [-11,.45,'easy warm smile proud',
    'bf.i.soft bf.i.soft','hi.T.flat hi.T.flat','bf.i.flat bf.i.flat','fl.D.cup:44 fl.D.cup:44'],
  t_sail:   [18,.39,'smirk calm cool smile',
    'fh.t.one hang','hi.w.open hang','bf.i.fist hip','fl.D.soft:38 hip'],
  t_rill:   [-14,.47,'warm easy relief smile',
    'fl.D.open:48 bf.i.soft','bf.T.open fl.D.soft:40','bf.u.thumb hang','dn.Y.soft dn.Y.soft'],
  t_bank:   [12,.29,'grin bold open proud',
    'hi.u.fist hi.T.open','bf.T.five bf.T.five','fh.i.fist fh.i.fist','bf.u.thumb bf.u.thumb'],
  t_pearl:  [-6,.36,'smile warm shy open',
    'bf.u.pinch hang','fh.u.ok hang','hi.w.open hip','fl.D.cup:42 hang'],
  r_tempo:  [16,.37,'smirk focus grin proud',
    'bf.i.one fl.D.flat:46','fr.d.flat bf.i.one','bf.i.fist bf.u.thumb','fl.f.fist:46 hip'],
  r_brass:  [-17,.32,'bold proud roar grin',
    'up.u.fist bf.i.fist','fh.T.open hip','hi.u.thumb hang','bf.i.fist fl.f.fist:42'],
  r_sync:   [9,.27,'open grin warm bold',
    'fl.f.fist:46 hi.T.open','hi.u.fist fl.D.soft:38','bf.u.two hang','fl.D.flat:34 bf.T.open'],
  r_echo:   [-13,.48,'shy easy smile warm',
    'hip bf.i.soft','fl.D.cup:40 fh.T.soft','hi.T.soft fl.D.soft:40','hip bf.u.thumb'],
  r_swing:  [14,.35,'grin open smirk smile',
    'hi.T.open fl.D.open:45','fl.D.open:45 hi.T.open','bf.u.ok bf.T.open','bf.u.thumb hip'],
  r_bass:   [-8,.50,'calm easy proud cool',
    'hip fl.f.fist:38','fl.d.flat:40 fl.d.flat:40','bf.i.fist hang','dn.n.soft hip'],
  r_click:  [-12,.26,'open smirk grin bold',
    'bf.u.thumb bf.i.fist','fh.T.open bf.T.open','fl.f.fist:42 hi.u.fist','bf.i.fist hang'],
  p_stem:   [11,.47,'think calm easy warm',
    'fl.d.flat:31 bf.u.one','bf.u.one hip','bf.T.open hang','fl.D.soft:38 fl.D.soft:38'],
  p_ridge:  [-17,.36,'proud roar warm bold',
    'hi.u.fist bf.i.fist','up.T.open hip','bf.u.thumb hang','bf.i.fist bf.i.fist'],
  p_ash:    [-10,.49,'easy shy warm smile',
    'bf.T.soft fl.D.soft:45','hi.t.soft hi.t.soft','bf.u.ok fl.D.soft:40','fl.D.soft:40 hang'],
  p_peak:   [16,.41,'cool grit proud bold',
    'bf.i.fist fl.D.soft:45','hi.i.fist hang','fh.u.thumb hang','fl.f.fist:45 hip'],
  p_leaf:   [-7,.46,'warm smile easy relief',
    'fl.D.cup:41 fl.D.cup:41','bf.T.open bf.i.soft','hi.T.soft hip','bf.u.ok hang'],
  p_grove:  [12,.40,'proud calm bold easy',
    'bf.T.flat fl.d.flat:43','hi.T.five hi.T.five','bf.i.fist fl.f.fist:44','bf.u.thumb hip'],
  p_moss:   [-16,.44,'warm calm smile easy',
    'fl.D.flat:44 fl.D.flat:44','bf.i.soft hang','bf.T.open hip','fl.d.flat:40 hang'],
  f_lens:   [8,.45,'focus smile think warm',
    'bf.u.ok fl.f.fist:39','fh.T.open hip','bf.i.one hang','fl.D.soft:45 hip'],
  f_dawn:   [-13,.33,'bold smirk proud grin',
    'bf.i.one hip','fh.u.one hang','hi.u.fist hip','bf.T.open hang'],
  f_arc:    [15,.28,'grin warm open smirk',
    'bf.u.two hi.T.open','hi.T.five bf.u.two','fl.f.fist:44 fl.f.fist:44','bf.T.open hang'],
  f_glint:  [-15,.39,'cool bold smirk proud',
    'hi.u.thumb fl.D.soft:39','up.u.fist hip','bf.u.thumb fl.f.fist:38','hip hang'],
  f_prism:  [13,.38,'warm smirk grin smile',
    'fh.T.soft fl.D.cup:43','fl.D.cup:44 fh.T.soft','bf.u.pinch hip','hi.T.open hang'],
  f_halo:   [-8,.51,'calm smile easy warm',
    'fl.D.cup:49 bf.i.one','hi.u.one hip','bf.T.soft bf.T.soft','hip fl.D.soft:41'],
  f_lux:    [17,.26,'open grin bold smile',
    'bf.u.ok hi.T.five','hi.T.five bf.u.ok','bf.u.thumb fl.f.fist:40','fl.f.fist:40 bf.T.open'],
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
kin(cast);
