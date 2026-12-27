// Foot landing sites in the player's court plane. Each score specifies
// first support, two sites (out, forward, turnout, lift), counterweight,
// transfer, fore/aft travel, compression and a head check. Distances in cm.
// Negative order sends the far foot first. A zero lift means a pivot on
// the planted shoe. Both soles never leave the floor in a shuffle.
const steps={
  slip:   [-1, -2,-10,-6,3,  9,-12, 8,4,   3,-6,-5, 1, 4],
  anchor: [ 1,  9,  1, 9,3,  5, -5, 4,2,  -4, 3, 0, 4,-3],
  pull:   [ 1, -2,-14,-7,4,  5, -3, 7,2,  -2,-6,-5, 1, 6],
  point:  [ 1,  6, 10, 6,3,  1, -2, 0,0,  -4, 6, 4,-2, 7],
  drop:   [-1,  8,  5, 6,3,  6, -9, 2,3,   4,-3, 0, 5,-2],
  raise:  [-1,  1,  8, 1,2, -1, -5,-3,3,   3, 3, 3,-4, 2],
  rock:   [-1,  6,  3, 4,2,  9, -1, 7,3,   7,-7,-1, 2, 5],
  guide:  [ 1, 10, -2,12,3,  0,  5, 2,2,  -3, 4, 1,-2,-6],
  step:   [ 1,  1, 14, 4,5,  4,  5, 1,3,  -5, 5, 6, 1, 1],
  yield:  [-1, -3, -5,-7,3, 13, -2,11,4,   3,-7,-2,-1, 6],
  brake:  [ 1,  5, 11, 8,3,  6, -7, 4,3,  -2, 4,-4, 5,-4],
  pivot:  [-1,  2,  1, 9,0,  4,-13,14,4,   4, 5,-1, 0, 7],
  pounce: [ 1,  3, 15,-3,4,  1,  9, 2,3,  -3, 4, 7, 4,-3],
  split:  [-1,  9, -3, 5,3,  9,  4, 4,4,   5, 1, 1, 4,-2],
  brace:  [-1,  2,  4, 0,0,  7,-12, 8,3,   4,-2, 2, 5, 0],
  stretch:[ 1, 15,  3,11,4, -3,  1,-2,2,  -4, 8, 2, 2, 5],
  bounce: [ 1,  3, -4,-1,4,  5,  5, 4,4,  -3, 1, 1,-3,-3],
  check:  [-1,  2,  8,10,3,  6, -4, 4,2,   2, 4, 0,-1, 9],
  hop:    [ 1,  6,  3, 5,5,  6, -3, 4,5,  -3, 0, 1, 4, 1],
  press:  [ 1,  8, 11, 3,3,  1,  1,-2,0,  -3, 6, 6, 3,-1],
  creep:  [-1,  0,  9,-3,2,  3, 11, 6,2,   4,-3, 5, 2, 3],
  lunge:  [ 1, 12, 12, 8,4,  0, -2, 3,0,  -5, 8, 5, 5,-3],
  scoop:  [-1,  3,  5,-4,2,  7, 12, 6,3,   4,-5, 5, 6,-4],
  turn:   [ 1,  5,-10,13,4,  0,  7,-5,2,  -3, 4,-2,-1, 8],
  switch: [-1,  2, 10, 5,4,  0, -9, 4,4,   6,-5, 2, 1,-7],
  cross:  [-1, 11,  6,11,4, -4,  9,-7,3,   2, 7, 3, 1, 4],
  retreat:[-1,  5, -6, 6,3,  3,-16, 8,5,   3,-4,-6, 1,-5]
};
// Momentum through the middle drawing. Torso and shoulder-level arcs
// give the balancing arm a curved route, without adding any extra action.
const arcs={
  tucked:[-4, 5,-4, -3, 1,-2, -2, 5, .41],
  pass:  [-3,-4, 5, -4,-3, 5,  4,-3, .58],
  side:  [ 3,-3,-6,  5, 3, 3,  0, 9, .48],
  call:  [ 5, 8, 1,  2,-5,-3, -5, 7, .43],
  spread:[ 6, 2,-3,  7, 1,-1,  1,-4, .56],
  wall:  [ 1, 6, 2, -1, 5, 3, -4, 2, .65],
  check: [-4, 1, 3,  3,-3, 0, -1,-7, .40],
  tall:  [ 1, 5, 3,  2, 4,-2, -5, 0, .53],
  lean:  [ 0,-4, 6,  3, 0,-4,  5, 3, .60],
  dip:   [ 4,-6, 2,  2,-5, 3,  6,-3, .46],
  read:  [-2, 3, 3,  3, 1, 1, -2, 5, .38],
  drive: [ 1,-3,-5,  4,-4,-5,  6,-7, .53],
  low:   [ 3,-5, 3, -1,-6, 4,  4, 3, .58],
  reach: [ 2, 2, 6,  4,-2,-6,  3, 7, .62]
};
import {personalize} from './courtStyle.js';
export const ease=x=>x<=0 ? 0 : x>=1 ? 1 : x*x*(3-2*x);
export function score(first,peak,step,arc,end){
  const pattern=steps[step], bend=arcs[arc];
  if(!pattern||!bend)throw Error('Missing court movement '+step+'/'+arc);
  return {first,peak,pattern,bend,end,step};
}
function sampleLane(a,b,c,lane,t,mid,lag) {
  const phase=t-lag, from=phase<mid?a[lane]:b[lane], to=phase<mid?b[lane]:c[lane];
  const w=phase<mid?ease((phase-.16)/(mid-.16)):ease((phase-mid)/(.86-mid));
  const values=[];
  for(let i=0;i<(lane===2?6:5);i++)values.push(from[i]+(to[i]-from[i])*w);
  if(lane!==2)values.push((w>.52?to:from)[5]);
  return values;
}
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function shoe(p,i){return [p[i]*.01,p[i+1]*.01,p[i+2],p[i+3]*.01]}
export function poseAt(clip,player,key,side,u) {
  const {first,peak,end,pattern:p,bend:v}=clip;
  const mid=v[8], drive=ease((u-.13)/(mid-.13))*(1-ease((u-mid)/(.91-mid)));
  const near=sampleLane(first,peak,end,0,u,mid,0);
  const far=sampleLane(first,peak,end,1,u,mid,.055);
  for(let i=0;i<3;i++){
    near[i]+=v[i]*drive*.01;
    far[i]+=v[3+i]*drive*.01;
  }
  const b=sampleLane(first,peak,end,2,u,mid,-.035);
  const load=ease(u/.17)*(1-ease((u-.17)/.29)), land=ease((u-.16)/.34)*(1-ease((u-.63)/.33));
  const hop=clip.step==='hop'||clip.step==='bounce';
  b[0]+=load*.022+land*p[12]*.01-(hop?.045:0)*Math.sin(Math.PI*ease((u-.09)/.41));
  b[1]+=drive*v[6];
  b[2]-=land*p[10]*.48;
  b[3]+=drive*v[7];
  b[4]=.55*b[4]+.01*(p[9]*load+p[10]*land);
  b[6]=p[11]*land*.01;
  b[7]=p[13]*load-b[3]*.46;
  const s={near,far,body:b,lead:shoe(p,1),trail:shoe(p,5),side,order:p[0]};
  personalize(player,key,u,s);
  for(const h of [near,far]){
    h[0]=clamp(h[0],-.094,.382);
    if(h[0]<0) h[2]=Math.max(h[2],.185-.85*h[0]);
    const r=Math.hypot(h[0],h[1],h[2]);
    if(r>.464)for(let i=0;i<3;i++)h[i]*=.464/r;
  }
  b[0]=clamp(b[0],-.064,.130);
  b[1]=clamp(b[1],-14,19);
  b[2]=clamp(b[2],-13,13);
  b[3]=clamp(b[3],-25,25);
  b[4]=clamp(b[4],-.098,.098);
  b[6]=clamp(b[6],-.072,.072);
  return s;
}
