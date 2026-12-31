import { kin } from './config.js';
// A live action has two independent phrases, a pickup and a release.
// They end on either side of the existing plant, toss and impact drawings.
// Joint offsets only. The simulator, reach targets and finger rigs are read-only.
import { FORM } from './ink7.js';
import { strikeStyle } from './strikeStyle.js';
import { digStyle } from './digStyle.js';
import { netStyle } from './netStyle.js';

// Player's preferred approach, receive, set and block. Other choices come
// from the play itself. Even two players using the same technique keep
// their individual lead time, arm width and finish from ink7.
const habits = {
  ace:      ['drive','sit','open','load'],
  setter:   ['turn','square','early','hands'],
  quick:    ['spring','reach','quick','hands'],
  lefty:    ['turn','lean','open','close'],
  elegant:  ['sweep','lean','lift','hands'],
  tower:    ['spring','square','early','load'],
  libero:   ['spring','reach','quick','close'],
  xia:      ['sweep','square','lift','hands'],
  han:      ['drive','sit','early','close'],
  tang:     ['turn','reach','quick','load'],
  i_goggle: ['turn','sit','lift','hands'],
  i_cannon: ['sweep','sit','open','load'],
  i_wall:   ['drive','lean','open','load'],
  i_violet: ['sweep','square','early','close'],
  i_wave:   ['drive','reach','lift','close'],
  i_giant:  ['spring','sit','early','hands'],
  i_libero: ['turn','lean','quick','hands'],
  b_shadow: ['spring','square','quick','load'],
  b_wave:   ['sweep','lean','open','close'],
  b_spark:  ['spring','reach','lift','close'],
  b_violet: ['turn','square','early','hands'],
  b_cannon: ['drive','sit','quick','hands'],
  b_wall:   ['turn','sit','quick','close'],
  b_libero: ['drive','reach','open','load'],
  c_shadow: ['turn','square','open','load'],
  c_queen:  ['drive','lean','lift','hands'],
  c_giant:  ['sweep','square','lift','load'],
  c_goggle: ['spring','lean','early','hands'],
  c_violet: ['turn','reach','lift','close'],
  c_spark:  ['spring','sit','quick','load'],
  c_libero: ['sweep','lean','early','close'],
  t_chart:  ['turn','square','early','close'],
  t_wake:   ['drive','reach','lift','hands'],
  t_reef:   ['sweep','sit','early','hands'],
  t_sail:   ['turn','lean','lift','load'],
  t_rill:   ['sweep','reach','quick','close'],
  t_bank:   ['spring','lean','open','load'],
  t_pearl:  ['turn','reach','lift','hands'],
  r_tempo:  ['turn','lean','early','hands'],
  r_brass:  ['drive','square','lift','load'],
  r_sync:   ['spring','reach','open','close'],
  r_echo:   ['sweep','lean','quick','hands'],
  r_swing:  ['turn','lean','open','hands'],
  r_bass:   ['drive','sit','open','close'],
  r_click:  ['spring','sit','lift','hands'],
  p_stem:   ['sweep','square','early','hands'],
  p_ridge:  ['drive','lean','lift','close'],
  p_ash:    ['sweep','square','open','hands'],
  p_peak:   ['drive','sit','lift','load'],
  p_leaf:   ['turn','reach','early','close'],
  p_grove:  ['spring','square','lift','close'],
  p_moss:   ['drive','reach','quick','close'],
  f_lens:   ['turn','square','lift','hands'],
  f_dawn:   ['sweep','lean','early','load'],
  f_arc:    ['spring','reach','early','close'],
  f_glint:  ['drive','square','open','load'],
  f_prism:  ['sweep','lean','lift','load'],
  f_halo:   ['drive','sit','early','hands'],
  f_lux:    ['turn','reach','quick','load'],
};

// Spine pitch, bank away from the lead arm, axial turn, lead and
// opposite clavicle elevation, lead and opposite upper-arm opening,
// lead shoulder protraction. First key catches the step, second key
// lets the shoulders follow the weight transfer. Units are degrees.
const tracks = {
  'serve:stride':['拋後送肩跨步',  [-5, 2, 9, 6, 1, 2, 8,-3], [ 7,-2,-5,-3,-5, 9, 4, 5]],
  'serve:arch':  ['拉肘挺身追球',  [ 5,-3, 4, 1,-4, 5, 8, 3], [-6, 3,10, 8, 2,10, 2,-7]],
  'serve:float': ['平肩高肘瞄球',  [-4, 2, 3, 8, 3, 6, 4,-6], [-2, 0, 7,10,-4, 3, 0,-3]],
  'serve:line':  ['挺肩順勢送出',  [-3, 4,-5, 7, 0, 4, 7, 5], [ 6,-1,-9, 2,-2, 2,11, 9]],
  'serve:step':  ['收肩回到場內',  [ 7,-5,-8,-3, 4, 5,11, 7], [ 4, 3, 5, 2, 2,11, 3,-1]],
  'serve:brake': ['飄球出手制動',  [ 1, 2,-7, 4, 0, 0, 4, 3], [ 5, 0, 4,-5, 4, 9, 1,-4]],

  'hit:drive':   ['沉肩壓最後兩步',[ 3, 3, 5, 0, 4, 5, 4,-3], [ 9,-4,10,-6,-4, 8, 9,-8]],
  'hit:sweep':   ['展臂後擺',      [ 1,-4,-7, 3, 4,13, 7, 5], [ 5, 3, 8,-5,-1, 9,14,-6]],
  'hit:turn':    ['轉肩切進助跑',  [ 6,-5,-9, 4,-2, 6, 8, 6], [ 2, 5,13, 1, 6, 6, 0,-8]],
  'hit:spring':  ['短擺提肩起跳',  [ 8,-1, 4,-6,-3, 0, 7, 4], [-4, 3, 8, 3, 8, 5, 2,-4]],
  'hit:slide':   ['背飛側身引臂',  [ 1, 7, 9, 5,-2, 7, 4,-5], [-3,-3, 4,-4, 5, 2,11, 2]],
  'hit:fold':    ['轉腰收臂落地',  [ 7,-4,-9,-4, 5, 0, 9, 7], [ 5, 3,-3,-2, 0, 6,12, 3]],
  'hit:balance': ['左右展臂穩身',  [ 3, 5,-3, 2,-3, 4,12, 3], [ 6, 0, 4,-3,-3,13,10,-4]],
  'hit:check':   ['輕吊後收肩',    [-3, 2,-3, 5, 4, 0, 6, 1], [ 4,-2, 6,-5, 1, 7, 0,-3]],

  'recv:sit':    ['沉身收肩迎球',  [ 4, 2, 5,-3, 2, 6, 6, 3], [ 9, 0, 0,-5,-5, 0, 0, 8]],
  'recv:lean':   ['側移低肩接球',  [ 3, 2,-6, 5, 0, 5, 4,-2], [ 5,-8, 6,-5, 5, 6, 0, 7]],
  'recv:reach':  ['前探跨步接球',  [-2, 3,-4, 3, 2, 7,10,-1], [ 8,-5,-8, 2,-4, 2, 8, 9]],
  'recv:square': ['展臂轉正迎球',  [ 5,-4, 9,-3, 6,10, 6, 1], [ 3, 1,-2, 4, 4, 2, 2, 5]],
  'recv:dive':   ['撲前斜肩探身',  [ 3, 2, 5,-3, 3, 9, 4,-3], [10,-7,-8, 4,-4, 1,10, 9]],
  'recv:high':   ['起身抬肘接高球',[ 5, 3, 6, 2,-3, 4, 3,-4], [-6,-2, 1, 7, 7, 5, 5, 3]],
  'recv:give':   ['卸力後分臂',    [ 6,-2,-3,-4,-4, 4, 3, 3], [ 1, 3, 6, 2, 3, 8,11,-3]],
  'recv:follow': ['隨球送肩',      [-4, 4,-7, 6, 3, 1, 1, 7], [ 2,-3,-2,-4, 1, 6, 9, 1]],

  'set:early':   ['肩先抬再引肘',  [ 2,-3, 3, 8, 4, 5, 1,-3], [-4, 2,-3, 6, 8, 6, 6, 2]],
  'set:lift':    ['沉肩向上展開',  [ 6, 2,-4,-4,-3, 9, 6, 4], [-5, 0, 2, 6, 6, 2, 2,-4]],
  'set:quick':   ['併步短引',      [ 5,-3, 5, 2,-3, 2, 6,-2], [-2, 2,-6, 4, 5, 0, 0, 4]],
  'set:open':    ['轉肩到球下',    [ 3, 4,10,-3, 4, 8, 4,-6], [-3,-3,-4, 7, 2, 3, 6, 5]],
  'set:bump':    ['低手托前迎球',  [ 8,-4, 7,-3, 0, 7, 6, 4], [ 1, 0,-2, 3, 3, 0, 0, 5]],
  'set:back':    ['背舉仰身回轉',  [-6, 3,-6, 6, 4, 2, 3,-5], [ 2,-3,-9,-2, 3, 7, 5, 2]],
  'set:guide':   ['送腕後隨球轉肩',[-3,-2, 6, 6, 4, 1, 2, 5], [ 3, 2,10,-3, 1, 6, 8, 2]],
  'set:drop':    ['快傳放肩回位',  [ 3, 3,-4,-4, 2, 7, 3, 2], [ 6,-3, 4, 1,-3, 4,10,-1]],

  'blk:close':   ['併步帶肩封網',  [ 3,-6, 6, 3,-4, 2, 6, 2], [ 5,-1, 0, 5, 4, 1, 2, 4]],
  'blk:hands':   ['提肘直上',      [ 3, 3, 3, 4, 1, 5, 4,-1], [-3, 0, 0, 8, 8, 0, 0, 4]],
  'blk:load':    ['沉肩蹬伸',      [ 8, 1,-4,-5,-5, 4, 3, 2], [-4, 0, 1, 5, 5, 1, 1,-3]],
  'blk:absorb':  ['封球後收肘緩衝',[ 5, 0, 0,-4,-4, 0, 0, 4], [ 7, 2,-4,-7,-5, 4, 4, 1]],
  'blk:turn':    ['回肩準備補位',  [ 3, 2, 5,-3,-2, 1, 1, 0], [ 5,-4,10, 2,-6, 4, 2,-4]]
};
export const onBallNames=Object.fromEntries(Object.entries(tracks).map(([id,[name]])=>[id,name]));
function ease(x) {
  x=Math.min(1,Math.max(0,x));
  return x*x*(3-2*x);
}
function pickup(p,a,pref) {
  const [attack,pass,toss,wall]=pref;
  switch(a.k) {
    case 'serve': return a.style!=='jump' ? 'float' :
      Math.abs(p.x)>3 ? 'stride' :
      attack==='drive' || attack==='sweep' ? 'stride' : 'arch';
    // No peek at a hidden feint, intended line, set choice or block.
    case 'hit': return a.how==='slide' ? 'slide' :
      a.opt==='Q' ? 'spring' : a.opt==='P' ? 'drive' :
      Math.abs(p.vx)>3.3 ? 'turn' : attack;
    case 'recv': return a.style==='over' ? 'high' : a.style==='dive' ? 'dive' :
      a.how==='lunge' ? 'lean' : a.how==='stepin' ? 'reach' : a.brace ? 'sit' : pass;
    case 'set': return a.how==='bump' ? 'bump' : a.how==='setlow' ? 'lift' :
      Math.abs(p.vx)>3.7 ? 'open' : a.jump && toss!=='early' ? 'quick' : toss;
    case 'blk': return Math.abs(p.vx)>2.0 ? 'close' : wall;
  }
}
function release(a,pref,deflected) {
  const [attack,pass,toss]=pref;
  switch(a.k) {
    case 'serve': return a.style!=='jump' ? 'brake' : Math.abs(a.dirYaw)>.15 ? 'step' :
      attack==='spring'||attack==='turn' ? 'step' : 'line';
    case 'hit': return a.tip ? 'check' : Math.abs(a.dirYaw)>.31 ? 'fold' :
      a.decoy || a.how==='slide' || attack==='spring' || attack==='sweep' ? 'balance' : 'fold';
    case 'recv': return a.brace || pass==='sit' || a.how==='lunge' ? 'give' : 'follow';
    case 'set': return a.dir==='back' ? 'back' :
      toss==='quick' || a.jump || a.dump ? 'drop' : 'guide';
    case 'blk': return deflected ? 'absorb' : 'turn';
  }
}

// These intervals exclude the locked part of every touch. A dive returns
// the pose to the slide solver before the palm starts to travel to the floor.
// On blocks, use launch/landing rather than the future ball-crossing time.
function interval(rig,a,after) {
  if(a.k==='blk') {
    const jump=rig.p.air||rig.air0;
    if(after) {
      const land=jump.t0+(rig.airL??2*jump.v/9.8);
      return [land-.107,land+.145];
    }
    return [Math.max(a.t0,a.tj-.39),a.tj+.07];
  }
  const tc=a.tc;
  if(after) {
    if(a.k==='set') return [tc+(a.how==='bump'?.224:.107),tc+.437];
    if(a.k==='recv') return [tc+(a.style==='over'?.118:.223),tc+.438];
    return [tc+.119,tc+.439];
  }
  if(a.k==='serve') return [a.rel+.055,tc-.165];
  if(a.k==='hit') return [Math.max(a.start,a.tj-.61),Math.min(a.tj+.11,tc-.16)];
  if(a.k==='recv' && a.style==='dive')return [Math.max(a.t0,tc-.77),tc-.292];
  return [Math.max(a.t0,tc-.73),tc-.183];
}

export function onBall(rig,S,t) {
  strikeStyle(rig,S,t);
  digStyle(rig,S,t);
  netStyle(rig,S,t);
  const {p,m}=rig, pref=habits[p.key];
  if(!pref || !p.on || !m || m.hold || m.over || (m.state!=='pass' && m.state!=='set' && m.state!=='toss') ||
     S.kick || S.hold || S.exchange || S.cp || S.solo || S.nofoot ||
     S.ik?.w>0 || p.down>t || rig.wince) return;
  const a=p.act, k=a.k;
  if(k!=='serve' && k!=='hit' && k!=='blk' && k!=='recv' && k!=='set')return;
  if(S.missedDig || a.none || a.whiff || a.wait || a.style==='leave' || a.style==='sit' ||
    k==='hit' && !a.run && !p.air || k==='blk' && a.tj==null ||
    rig.airA && rig.airA!==a && rig.airA.k!==k) return;
  const after=k==='blk' ? t>a.tj+.07 : t>a.tc;
  if(after && (k==='recv' && (a.style==='dive' || m.lastTouch!==p) ||
    k==='blk' && !(p.air || rig.airA===a && rig.air0) ||
    (k==='hit' || k==='serve') && !(a.done || a.decoy))) return;
  if(k==='blk' && a.bt!=null && Math.abs(t-a.bt)<.16)return;
  const [start,end]=interval(rig,a,after);
  if(!(t>start && t<end && end-start>.10))return;
  // A blocker can run into a closing partner halfway through the step.
  // Keep the same lead shoulder throughout the action, including slow-mo.
  let choice=rig.touchPhrase;
  if(choice?.act!==a || choice.after!==after) {
    const id=k+':'+(after ? release(a,pref,rig.blockTouch?.act===a || m.lastTouch===p)
      : pickup(p,a,pref));
    const lead=p.d.lefty ? 1 : -1;
    const side=k==='recv' ? a.sd || lead :
      k==='blk' && Math.abs(p.vx)>.8 ? Math.sign(-p.s*p.vx) : lead;
    choice=rig.touchPhrase={act:a,after,id,side,entered:t};
  }
  const {id,side}=choice, [,first,last]=tracks[id];
  const [prep,,width,,load,finish]=FORM[p.key];
  const u=(t-start)/(end-start);
  // The weight moves first. Arms follow the shoulder turn a little later.
  const phase=(after ? finish : prep)-1;
  const turn=ease((u-.22+.36*phase)/.5);
  const trail=ease((u-.30+.32*phase)/.52);
  const w=ease(u/.32)*ease((1-u)/.33)*ease((t-choice.entered+.008)/.106)*
    ease((end-start-.10)/.14);
  if(w<.001)return;
  // Keep hands and forearms under the original grip solver when linked.
  const open=(1-Math.max(S.ik?.j||0,S.ik?.f||0,rig.c?.joined||0))*
    (1+width)*(S.guard || k==='blk' ? .42 : 1);
  const mix=1-.47*Math.max(S.strikeStyleWeight||0,S.digStyleWeight||0,S.netStyleWeight||0);
  const offset=(i,f=turn)=>w*mix*(first[i]+f*(last[i]-first[i]));
  const pitch=offset(0)*load, bank=offset(1)*side, twist=offset(2)*side;
  const l=side===1 ? 6 : 13, r=19-l;
  (S.add??=[]).push(
    [1,.28*pitch,.25*bank,.18*twist], [2,.39*pitch,.38*bank,.37*twist],
    [3,.33*pitch,.37*bank,.45*twist], [4,-.44*pitch,-.52*bank,-.44*twist],
    [l,0,side*offset(3,trail),-side*offset(7,trail)],
    [r,0,-side*offset(4,trail),side*offset(7,trail)*.32],
    [l+1,0,side*offset(5,trail)*open], [r+1,0,-side*offset(6,trail)*open]);
  S.onBall=id;
  S.onBallWeight=w;
}
kin(habits);
