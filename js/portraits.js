// Two beats for a photo. Each player leads with her own pose and has her
// own sequence of follow-ups. Keep the hands clear of the eyes and bangs.
import { sign } from './signs.js';

const poses = {
  ace: 'bf.T.two hip',
  setter: 'bloom.petal.flat bloom.petal.flat',
  quick: 'ck.u.fist ck.u.fist',
  lefty: 'hang hi.u.five',
  elegant: 'arch.curve.cup arch.curve.cup',
  tower: 'bf.u.thumb bf.u.thumb',
  libero: 'bf.T.claw bf.T.claw',
  xia: 'up.u.fist rb.c.fist',
  han: 'bf.u.rock hip',
  tang: 'hi.T.five hi.T.five',
  i_goggle: 'bf.u.ok bf.u.ok',
  i_cannon: 'fh.u.thumb hip',
  i_wall: 'jw.u.fist hip',
  i_violet: 'mini.cross.fheart mini.cross.fheart',
  i_wave: 'bf.T.shaka hip',
  i_giant: 'tp.T.one tp.T.one',
  i_libero: 'ck.u.one ck.u.one',
  b_shadow: 'hip bf.u.rock',
  b_wave: 'bf.u.shaka bf.u.shaka',
  b_spark: 'bf.u.thumb ck.u.fist',
  b_violet: 'hip mini.cross.fheart',
  b_cannon: 'bf.u.fist bf.u.fist',
  b_wall: 'hip bf.u.thumb',
  b_libero: 'ck.u.fist bloom.petal.flat',
  c_shadow: 'tp.a.flat hang',
  c_queen: 'bloom.petal.flat mini.cross.fheart',
  c_giant: 'bf.u.love bf.u.love',
  c_goggle: 'hip bf.u.ok',
  c_violet: 'mini.cross.fheart bloom.petal.flat',
  c_spark: 'wd.T.five wd.T.five',
  c_libero: 'hip ck.u.one',
};
const keys = Object.keys(poses);
const beats = [
  ['rb.c.fist rb.c.fist', 'grin', 'wink', 9, .07],
  ['hip rb.c.fist', 'bold', 'smile', -12, 0],
  ['ch.u.fist ch.u.fist', 'laugh', 'star', 6, .11],
  ['rb.c.fist hip', 'smile', 'grin', -7, 0],
];
export function portraits(key) {
  const i = keys.indexOf(key);
  if (i < 0) throw Error('No portrait for ' + key);
  return beats.map(([start, smile, finish, tilt, hop], j) => {
    const a = key === 'c_queen' && j === 1 ? 'b_spark' : keys[(i + j * 7) % keys.length];
    const b = j === 1 && key === 'tower' ? 'i_cannon' : j === 1 && key === 'i_giant' ? 'tower' : keys[(i + [11, 19, 3, 28][j]) % keys.length];
    const turn = (i % 5 - 2) * 6, bounce = hop ? '^' + hop : '';
    // Clear the waist on the way into and out of the photo.
    if (key === 'han' && j < 2) start = 'ch.u.fist ch.u.fist';
    if (key === 'i_violet' && j === 0) start = 'rb.c.fist:30,0,24 rb.c.fist:30,0,24';
    // Give the lowering hand a path around the front panel. Relax the
    // fingers as the elbow opens, then form the fist at the waist.
    let second=poses[b], reset='';
    if(key==='han' && j===0) second='bf.u.thumb ck.u.fist:0,0,12';
    if(key==='i_cannon') {
      if(j===2) second='bf.T.shaka rb.c.soft:140,20,18 /.32 | 1.94 - hip';
      if(j===1) reset='2.50 - rb.c.soft:110,60,32 /.28 |';
      if(j===3) reset='2.50 rb.c.soft:154,60,44 - /.28 |';
    }
    const J = sign(`0 ${start} d.045 p6 w${turn} @grin |
      .38 ${poses[a]} /.32 d0 p0 t${tilt} n-4 ${bounce} @${smile} |
      1.62 ${second} /.36 w${-turn} t${-tilt} n3 @${finish} |
      ${reset} 2.78 ${start} /.42 t0 w0 p3 n5 @smile =3.45`);
    return Object.assign(J, { portrait: a, finish: b });
  });
}
