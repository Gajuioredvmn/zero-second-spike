import { kin } from './config.js';
// Small movements while a teammate has the floor. The first two are
// preparations on entry. The last two are quieter reminders in the arc
// around the coach, interleaved with the player's normal listening habits.
import { POSE, WAY } from './ways.js';
import { WAITING, HABIT } from './own.js';
import { ARM } from './joy.js';

const routines = {
  ace:       ['windup','press',  'route','release'],
  setter:    ['set','count',     'show','route'],
  quick:     ['spring','press',  'mark','shake'],
  lefty:     ['windup','release','mark','route'],
  elegant:   ['reach','windup',  'release','show'],
  tower:     ['press','reach',   'wall','cover'],
  libero:    ['dig','spring',    'cover','route'],
  xia:       ['spring','windup', 'show','shake'],
  han:       ['wall','reach',    'mark','cover'],
  tang:      ['shake','windup',  'route','show'],

  i_goggle:  ['count','set',     'route','measure'],
  i_cannon:  ['windup','spring', 'release','mark'],
  i_wall:    ['press','wall',    'mark','wall'],
  i_violet:  ['release','reach', 'show','measure'],
  i_wave:    ['reach','spring',  'shake','route'],
  i_giant:   ['reach','press',   'wall','release'],
  i_libero:  ['dig','cover',     'measure','cover'],

  b_shadow:  ['set','measure',   'measure','mark'],
  b_wave:    ['reach','release', 'release','cover'],
  b_spark:   ['spring','shake',  'shake','mark'],
  b_violet:  ['mark','windup',   'route','wall'],
  b_cannon:  ['windup','shake',  'shake','show'],
  b_wall:    ['wall','press',    'wall','mark'],
  b_libero:  ['cover','dig',     'cover','shake'],

  c_shadow:  ['measure','set',   'measure','route'],
  c_queen:   ['windup','mark',   'mark','release'],
  c_giant:   ['reach','wall',    'release','wall'],
  c_goggle:  ['count','windup',  'measure','show'],
  c_violet:  ['release','windup','route','mark'],
  c_spark:   ['press','measure', 'wall','measure'],
  c_libero:  ['dig','count',     'route','cover'],
  t_chart:  ['set','route','route','show'],
  t_wake:   ['windup','dig','press','route'],
  t_reef:   ['wall','mark','mark','cover'],
  t_sail:   ['release','spring','cover','measure'],
  t_rill:   ['dig','reach','cover','release'],
  t_bank:   ['spring','reach','mark','route'],
  t_pearl:  ['dig','shake','cover','show'],
  r_tempo:  ['set','shake','count','route'],
  r_brass:  ['windup','wall','mark','release'],
  r_sync:   ['spring','mark','route','cover'],
  r_echo:   ['reach','show','mark','show'],
  r_swing:  ['shake','reach','route','show'],
  r_bass:   ['wall','count','cover','mark'],
  r_click:  ['dig','release','show','cover'],
  p_stem:   ['set','reach','route','measure'],
  p_ridge:  ['press','windup','release','route'],
  p_ash:    ['reach','measure','wall','mark'],
  p_peak:   ['windup','reach','press','mark'],
  p_leaf:   ['shake','press','show','cover'],
  p_grove:  ['wall','spring','press','route'],
  p_moss:   ['cover','count','route','mark'],
  f_lens:   ['count','measure','route','count'],
  f_dawn:   ['measure','windup','mark','release'],
  f_arc:    ['spring','release','show','route'],
  f_glint:  ['press','release','mark','measure'],
  f_prism:  ['release','mark','show','cover'],
  f_halo:   ['wall','measure','mark','cover'],
  f_lux:    ['cover','spring','show','measure'],
};

// Borrow the actual arm and hand shapes. Play these on a longer arc than
// a sign to the crowd. Keep opposing hands apart and inside the lane.
const hand=(pose,shape)=>[...pose.slice(0,13),shape];
const first=name=>WAITING[name].k[0][2].a;
const arms={
  windup:hand(POSE.up.a,'read'), press:hand(POSE.high.a,'open'),
  wall:hand(POSE.chest.a,'read'), set:hand(POSE.high.a,'cradle'),
  reach:first('reachup'), count:hand(first('plan'),'read'), shake:hand(POSE.loose.a,'soft'),
  dig:hand(POSE.low.a,'read'), spring:hand(POSE.open.a,'read'),
  show:hand(first('stretchfingers'),'read'), measure:hand(first('stretchfingers'),'soft'),
  route:hand(first('plan'),'one'), mark:hand(POSE.chest.a,'read'),
  release:hand(POSE.open.a,'soft'), cover:POSE.one.a,
  tuck:first('tuck'), sweat:first('sweat'), hum:hand(first('hum'),'soft'),
  knuckle:first('knuckle'), drum:hand(first('drum'),'soft')
};
const habitCue={
  stretchfingers:'measure',plan:'count',reachup:'reach',fringe:'tuck',
  shy:'show',dust:'shake',neck:'release',think:'count',ponytail:'release'
};
export const preparation={};
export function breakCues(key,moves){
  const [, ,a,b]=routines[key];
  return [a,moves[0],b,...moves.slice(1)];
}
for(const [key,[a,b,c,d]] of Object.entries(routines)){
  const habits=HABIT[key].map(k=>habitCue[k]||k).filter(k=>arms[k]);
  preparation[key]=[...new Set([a,b,...habits,c,d,'shake','release','measure','show','spring'])].slice(0,6);
}

const rise=(a,b,x)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
const beat=(x,a,b,c,d)=>rise(a,b,x)*(1-rise(c,d,x));

// Low rehearsal targets. Keep hands between waist and shoulder and
// fingers relaxed until the real play. The cue names also occur in the
// coach huddle, whose higher tactical signals stay separate.
const readyArm={
  windup: ['hips',.253,.121,.133, .06,-.59,.78, -.95,.24,.25, .65,-.38,-1,'soft'],
  press: ['chest',.206,-.097,.238, .03,.54,.81, -.66,-.51,.55, .70,-.8,-.25,'read'],
  reach: ['hips',.235,.162,.269, .06,-.08,.97, -.84,-.44,.16, .65,-.48,-.88,'soft'],
  set: ['chest',.155,-.098,.259, -.23,.55,.78, -.75,.43,.28, .76,-.71,-.3,'cradle'],
  reset: ['hips',.186,.083,.235, -.32,-.38,.86, -.83,.49,-.21, .69,-.41,-.92,'soft'],
  dig: arms.dig, spring: arms.spring, shake: arms.shake, release: arms.release,
  wall: arms.wall, cover: POSE.one.b
};
const lowTarget=move=>readyArm[move]||readyArm.reset;

// The opening players all warm the hitting arm. Give the
// face-off its own first beat to keep the two panels from mirroring.
const openers={
  ace:      ['windup','press'],   // roll the hitting shoulder
  i_cannon: ['spring','windup'],  // load both legs
  b_wave:   ['reach','release'],  // loosen one forearm
  t_wake:   ['shake','windup'],
  r_tempo:  ['set','press'],
  p_peak:   ['press','reach'],
  f_dawn:   ['release','spring'],
  c_queen:  ['measure','shake']   // drop the shoulders, flex the fingers
};

// The hands follow the shift of support and settle at different times.
export function faceOff(p,u,left,S){
  const [move,next]=openers[p.key]||routines[p.key];
  const side=left?1:-1;
  const phase=.43*p.d.no+9*(p.d.h-1.75);
  const speed=1.01+.10*Math.sin(phase);
  const t=u*speed;
  const read=beat(t,-.24,.29,1.21,1.94);
  const step=beat(t,-.12,.48,.80,1.58);
  const load=beat(t,.12,.66,1.05,1.80);
  const follow=beat(t,.30,.86,1.12,1.89);
  const guard=move==='dig'||move==='cover';
  const blocker=move==='wall'||move==='press';
  const set=move==='set'||move==='count'||move==='measure';
  const power=move==='windup'||move==='release'||move==='reach';
  const both=guard||blocker||move==='set'||move==='spring';
  const turn=WAY[p.key].r[3]*.52+side*(power?8:blocker?4:2);
  const swing=Math.sin(phase+u*2.6);
  const motion=Math.sin(t*5.6);
  S.cp={
    shift:side*(.031*step-.017*follow+.009*swing),
    bank:side*(1.9*step-.93*follow),
    roll:side*(-2.1*step+1.3*follow),
    tw:turn*(.25+.66*step-.38*follow),
    hinge:(guard?13:blocker?5:power?3:7)*load,
    nod:(set?4:2)*step-(guard?8:3)*follow, turn:-turn*(.58*step-.21*follow),
    lift:(set?.020:.012)*step+.004*swing-(set?.011:0)*follow
  };
  S.drop=(guard?.081:move==='spring'?.055:.021)*load;
  S.drr=12; S.re=true; S.look=0;
  const arm=(type,e,trail)=>({
    q0:ARM.hang,q1:lowTarget(type),e,
    x:.012*e*motion, y:.024*e*(trail?-motion:motion),
    z:(power?.058:.018)*e*motion+.011*swing*(trail?-1:1),
    wp:(type==='shake'?12:4)*e*motion,wag:0
  });
  S.solo={
    [side]:arm(move,(move==='shake'?.63:.89)*load,false),
    [-side]:arm(both?move:next,(both?.77:.23)*follow,true)
  };
  S.rest={side,kind:set?'fingers':'loose',amp:.76*load,u:rise(.12,1.72,t)};
  return read>.26 ? (power||guard||blocker||move==='spring'?'focus':'cool') : 'calm';
}

// u is a shared local clock, in seconds. End every beat back at the
// same relaxed wrist targets, even when the next beat swaps sides.
export function gesture(move,u,side,active,other,S){
  const hold=beat(u,.16,1.16,2.04,3.36), follow=beat(u,.36,1.32,2.18,3.54);
  const accent=beat(u,1.09,1.58,1.71,2.24), wave=Math.sin(5*u);
  active.q1=arms[move];active.e=hold;
  const cp=S.cp;
  if(move==='wall' || move==='press' || move==='set' || move==='reach'){
    other.q1=active.q1;other.e=follow;
    const high=move==='press'||move==='reach';
    const push=move==='press'?.13:move==='set'?.089:move==='wall'?.031:0;
    active.y+=push*accent;other.y+=push*accent;
    active.z=other.z=.035*accent;
    if(move==='set')active.x=other.x=-.04*hold;
    cp.lift+=.025*accent;cp.nod-=high?8*hold:3*accent;
    cp.roll+=side*(move==='reach'?6:2)*hold*Math.sin(u*3);
  }else if(move==='dig'||move==='spring'||move==='cover'){
    const deep=move==='dig';
    other.q1=move==='cover'?POSE.one.b:active.q1;
    other.e=follow;
    S.drop+=(deep?.103:move==='spring'?.069:.035)*hold+.024*accent;
    cp.hinge+=(deep?15:move==='cover'?18:7)*follow;
    cp.shift+=side*(deep?.055:.029)*wave*hold;
    cp.turn+=side*9*accent;
    if(deep)active.x=other.x=-.033*hold;
  }else if(move==='windup'||move==='release'){
    active.z+=.059*wave*hold;
    active.y+=.054*hold*Math.cos(5*u);
    active.wp+=13*wave*hold;
    cp.tw+=side*(move==='windup'?15:7)*(hold-1.5*accent);
    cp.lift+=.037*accent;
  }else if(move==='route'||move==='mark'||move==='count'){
    active.x+=.11*accent;active.wag=side*13*accent;
    cp.turn+=side*(move==='count'?4:13)*accent;
    cp.nod+=move==='count'?9*hold:4*accent;
  }else if(move==='shake'||move==='hum'){
    active.x+=.039*hold;active.y+=.024*wave*hold;
    active.wp+=10*beat(u,.49,1.16,1.52,2.47)*Math.sin(10*u);
    cp.roll+=side*2.6*wave*hold;
  }else if(move==='measure'||move==='show'||move==='knuckle'){
    // Look down before the fingers open. The free hand stays low.
    const look=beat(u,.08,.90,1.97,2.84);
    active.wp+=9*wave*hold;active.y+=.024*accent;
    cp.nod+=10*look;cp.turn+=side*8*look;
  }else if(move==='tuck'||move==='sweat'||move==='drum'){
    active.x+=(move==='sweat'?-.043:.041)*accent;
    active.y+=.037*accent;cp.tilt+=side*4*hold;
  }
}

export function warmUp(p,phase,side,left,seed,S){
  const list=preparation[p.key], cycle=Math.floor(phase/3.72), u=phase-cycle*3.72;
  // Keep one of her two position drills first. Deal the other beats
  // from the remaining habits, without drawing again on every frame.
  const first=seed<.5?0:1;
  const index=cycle%list.length;
  const next=(index-1+Math.floor(seed*5))%5;
  const move=list[index===0?first:next>=first?next+1:next], own=left?1:-1;
  const arm=()=>({q0:ARM.hang,q1:ARM.hang,e:0,x:0,y:0,z:0,wp:0,wag:0});
  const active=arm(), other=arm();
  // A hand on the hip suits an occasional pause. Otherwise let the
  // off arm trail a weight shift. Two-handed drills set their own targets.
  if(move==='sweat' || (move==='tuck' && seed>.45)){
    other.q1=ARM.hip;other.e=.92*beat(u,.34,1.2,2.03,3.45);
  }else{
    other.z=.027*beat(u,.44,1.45,1.62,3.32);
  }
  S.cp={shift:side*.037*Math.sin(phase*1.4),roll:side*2.3*Math.sin(phase),
    turn:side*11*Math.sin(phase*.88),tw:side*5*Math.sin(phase),nod:3*Math.sin(phase*1.7),
    hinge:0,lift:0,tilt:0};
  gesture(move,u,own,active,other,S);
  active.q1=lowTarget(move);
  if(other.q1===arms[move])other.q1=active.q1;
  // Continue the motion below the face when the camera passes the row.
  if(move==='set'||move==='press'||move==='reach'){
    active.y*=.30; other.y*=.30; S.cp.nod*=.55;
  }
  S.solo={[own]:active,[-own]:other};
  S.drr=13;S.re=true;S.warm=move;
  S.rest={kind:move==='measure'?'fingers':'loose',side:own,u:u/3.4,amp:move==='measure'||move==='shake'?1:0};
  // Let the eyes lead the preparation. A brief exhale follows
  // exertion as the shoulders drop, then the face settles again.
  if(u<.32 || u>3.08) return 'calm';
  if(move==='count' || move==='measure' || move==='show') return u<2.09?'think':'easy';
  if(move==='tuck' || move==='hum' || move==='drum' || move==='shake') return 'easy';
  if(move==='reach' || move==='release' || move==='sweat') return u>1.65?'easy':'calm';
  return u<2.12?'focus':'calm';
}
kin(routines, preparation);
