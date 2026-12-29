// A player can keep a thumb over a name while the pass and camera move.
// Check both sides of the setter and the corners of the HUD.
import assert from 'node:assert/strict';
import {setFrame,jumpBadge,stripCover} from '../js/lens.js';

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


// The ball approaches the left pin from the right (and vice versa).
// The old fixed +x tag touched the ball on the last stride.
for(const [w,h] of screens)for(const side of [-1,1]){
  for(const scale of [.088,.112])for(let i=14;i<=86;i+=3){
    const sx=i/100, sy=.57, r=Math.min(w,h)*scale;
    const {cx,cy}=jumpBadge(w,h,sx,sy,side,r);
    assert(cx>=26 && cx<=w-26 && cy>=26 && cy<h-26);
    assert((cx-w*sx)*side>0);
    assert(Math.hypot(cx-sx*w,cy-(1-sy)*h)>2.35*r);
  }
}
for(const side of [-1,1]){
  const x=side<0?158:254, ball=side<0?244:168;
  const {cx,cy}=jumpBadge(412,915,x/412,1-394/915,side,.088*412);
  assert(Math.hypot(cx-ball,cy-318)>80);
}

// A high set used to disappear under the momentum strip on landscape.
for(const [w,h] of screens) {
  const cover=(dx,top,prior=0,z=.9)=>stripCover(w,h,[.5+dx/w,1-top/h,z],prior);
  assert.equal(cover(-57,55),w>h ? 2 : 0);
  assert.equal(cover(0,102),w>h ? 1 : 0);
  assert.equal(cover(161,65,1),w>h ? 1 : 0);
  assert.equal(cover(161,65),0);
  assert.equal(cover(0,150,2),0);
  assert.equal(cover(0,45,2,1.02),0);
}
