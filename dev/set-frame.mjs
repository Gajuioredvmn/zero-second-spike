// A player can keep a thumb over a name while the pass and camera move.
// Check both sides of the setter and the corners of the HUD.
import assert from 'node:assert/strict';
import {setFrame} from '../js/lens.js';

const screens=[[320,568],[360,800],[375,667],[390,844],[412,915],[414,896],
  [600,800],[768,1024],[568,320],[640,360],[844,390],[915,412],[1280,720],
  [900,620],[414,414],[512,512],[550,420],[564,424],[713,541],[700,540]];
let samples=0;
for (const [w,h] of screens) {
  const r=Math.min(w,h)*.088;
  const half=w<390 || w<560&&h<545 ? 49 : 61.5;
  const {flags}=setFrame(w,h,.5,.5,-1,r);
  const gaps=Object.entries(flags);
  for(const [k,[a,b]] of gaps) {
    assert(a>=half && a<=w-half && b>=24 && b<=h-24,[w,h,k,'clipped']);
    for(const [j,[c,d]] of gaps)if(j!==k)assert(Math.abs(a-c)>=half*2||Math.abs(b-d)>=48,[w,h,k,j]);
  }
  for(const side of [-1,1])for(let i=14;i<=86;i+=4)for(let j=18;j<=86;j+=4) {
    const z=setFrame(w,h,i/100,j/100,side,r);
    const {cx,cy}=z, x=z.sx*w, y=(1-z.sy)*h;
    assert.deepEqual(z.flags,flags);
    assert(cx>=20 && cy>=20 && cx<=w-20 && cy<=h-20,[w,h,cx,cy]);
    assert(Math.hypot(cx-x,cy-y)>=r+19,[w,h,'ring label',x,y,cx,cy]);
    for(const [k,[a,b]] of gaps) {
      const gap=(x,y)=>Math.hypot(Math.max(0,Math.abs(a-x)-half),Math.max(0,Math.abs(b-y)-24));
      assert(gap(cx,cy)>=20,[w,h,k,'cue',cx,cy]);
      assert(gap(x,y)>=r,[w,h,k,'ring',x,y]);
    }
    samples++;
  }
}
console.log('Stable, separate set flags, timing ring and label',screens.length,'layouts',samples,'projections');
