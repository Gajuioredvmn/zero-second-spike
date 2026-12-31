// Small, interruptible preparations, timed from the walk and the stop.
// Each free-hand cue comes from the player's own off-ball habits (own.js).
// The number of bounces on the way out is an upper bound: leave room to
// catch the ball before turning. Never delay a playable toss.
import { BALL_R, kin } from './config.js';
import { WAITING } from './own.js';

const routine=(walk,carry,beats,cue,settle,face,line)=>({walk,carry,beats,cue,settle,face,line});
export const SERVE_ROUTINES={
  // 颶風
  ace:      routine(2,'hip',  [.63,.61],    'knuckle','brace','bold',  1),
  setter:   routine(0,'high', [],           'plan','count','think',   -1),
  quick:    routine(2,'lead', [.56,.58],    'stretchfingers','spring','smile',1),
  lefty:    routine(1,'lead', [.74,.67],    'stretchfingers','trace','cool',-1),
  elegant:  routine(0,'high', [.78],        'tuck','breathe','warm',  -1),
  tower:    routine(0,'hip',  [.81],        'knuckle','scan','calm',   1),
  libero:   routine(1,'hip',  [],           'hello','spring','grin',  -1),
  xia:      routine(0,'lead', [.68,.72,.66],'stretchfingers','sight','focus',1),
  han:      routine(0,'hip',  [],           'reachup','brace','glare',-1),
  tang:     routine(1,'lead', [.61],        'snaps','feint','smirk',  1),
  // 鐵壁
  i_goggle: routine(0,'high', [],           'think','scan','think',  -1),
  i_cannon: routine(2,'hip',  [.68,.61,.58],'knuckle','spring','burn',-1),
  i_wall:   routine(0,'hip',  [.77,.77],    'dust','scan','bold',      1),
  i_violet: routine(0,'high', [.74],        'stretchfingers','breathe','easy',1),
  i_wave:   routine(1,'lead', [.67,.64],    'hello','trace','open',   -1),
  i_giant:  routine(0,'high', [],           'reachup','sight','calm',  1),
  i_libero: routine(1,'hip',  [.64],        'peace','brace','shy',    -1),
  // 閃電
  b_shadow: routine(0,'hip',  [],           'drum','feint','cool',     1),
  b_wave:   routine(0,'high', [.78,.72],    'hum','breathe','smile',  -1),
  b_spark:  routine(2,'lead', [.57,.57,.60],'snaps','count','cocky',   1),
  b_violet: routine(1,'hip',  [.73],        'drum','sight','smug',    -1),
  b_cannon: routine(1,'high', [.61,.71],    'okay','spring','grin',    1),
  b_wall:   routine(0,'lead', [.65,.67],    'reachup','scan','bold',  -1),
  b_libero: routine(2,'hip',  [],           'hello','count','shy',     1),
  // 王座
  c_shadow: routine(0,'high', [.72],        'snaps','feint','focus',  -1),
  c_queen:  routine(0,'lead', [.82],        'fringe','sight','proud',  1),
  c_giant:  routine(0,'high', [],           'hum','breathe','easy',    1),
  c_goggle: routine(1,'high', [.74,.62],    'plan','trace','think',   -1),
  c_violet: routine(2,'lead', [.66,.59],    'dust','brace','grit',     1),
  c_spark:  routine(1,'hip',  [.63],        'okay','feint','smirk',   -1),
  c_libero: routine(0,'lead', [],           'plan','scan','focus',     1),
  t_chart:  routine(0,'lead',[],'plan','scan','think',-1),
  t_wake:   routine(2,'lead',[.66,.61],'knuckle','brace','bold',1),
  t_reef:   routine(0,'high',[.81],'think','scan','calm',1),
  t_sail:   routine(1,'hip',[.72,.63],'stretchfingers','trace','cool',-1),
  t_rill:   routine(0,'lead',[],'tuck','breathe','easy',1),
  t_bank:   routine(1,'lead',[.56,.57,.59],'snaps','spring','grin',1),
  t_pearl:  routine(1,'hip',[.64],'hello','feint','open',-1),
  r_tempo:  routine(0,'hip',[.69,.58],'drum','count','think',1),
  r_brass:  routine(2,'hip',[.66,.58],'dust','brace','grit',-1),
  r_sync:   routine(1,'lead',[.58,.55],'snaps','spring','smirk',1),
  r_echo:   routine(0,'high',[],'hum','breathe','warm',-1),
  r_swing:  routine(1,'hip',[.62,.74],'okay','feint','smile',-1),
  r_bass:   routine(0,'lead',[.78],'reachup','scan','calm',1),
  r_click:  routine(2,'hip',[.61,.60],'stretchfingers','count','bold',1),
  p_stem:   routine(0,'high',[],'plan','scan','think',-1),
  p_ridge:  routine(2,'lead',[.68,.63],'knuckle','spring','burn',1),
  p_ash:    routine(0,'high',[.84],'tuck','breathe','easy',1),
  p_peak:   routine(2,'hip',[.69,.60,.57],'dust','sight','bold',-1),
  p_leaf:   routine(1,'lead',[.69],'hello','trace','warm',1),
  p_grove:  routine(1,'high',[.72,.69],'reachup','brace','focus',1),
  p_moss:   routine(0,'hip',[.76],'think','scan','focus',-1),
  f_lens:   routine(0,'high',[.71],'think','sight','think',1),
  f_dawn:   routine(1,'lead',[.73,.66],'stretchfingers','sight','focus',1),
  f_arc:    routine(0,'hip',[.58,.59,.60],'snaps','count','grin',-1),
  f_glint:  routine(2,'high',[.76,.67],'knuckle','brace','cool',1),
  f_prism:  routine(0,'lead',[],'fringe','trace','easy',-1),
  f_halo:   routine(1,'high',[.79],'hum','breathe','calm',-1),
  f_lux:    routine(2,'lead',[.60,.56],'hello','spring','open',1),
};

const smooth=(a,b,x)=>{
  const u=Math.min(1,Math.max(0,(x-a)/(b-a)));
  return u*u*(3-2*u);
};
const pulse=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
// Preferred way of resetting under pressure / celebrating, and how readily
// she does it. A quiet player can keep her usual carry even at match point.
// 1 = slap with one hand, 2 = gather in both hands, 0 = usual walk.
const preference = {
  ace:[2,1,1], setter:[0,0,3], quick:[1,1,1], lefty:[1,0,2],
  elegant:[0,1,3], tower:[2,0,3], libero:[1,1,2], xia:[1,0,2],
  han:[2,1,2], tang:[1,2,2],
  i_goggle:[0,0,3], i_cannon:[2,2,1], i_wall:[2,0,2], i_violet:[0,1,3],
  i_wave:[1,2,1], i_giant:[2,0,3], i_libero:[1,0,3],
  b_shadow:[1,0,3], b_wave:[0,1,2], b_spark:[1,1,1], b_violet:[1,0,2],
  b_cannon:[2,1,1], b_wall:[2,1,2], b_libero:[1,1,2],
  c_shadow:[1,0,3], c_queen:[2,1,2], c_giant:[0,2,3], c_goggle:[1,0,3],
  c_violet:[2,1,1], c_spark:[1,2,2], c_libero:[0,1,3],
  t_chart:  [0,0,3],
  t_wake:   [2,1,1],
  t_reef:   [2,0,3],
  t_sail:   [1,0,1],
  t_rill:   [0,1,3],
  t_bank:   [1,1,2],
  t_pearl:  [1,2,1],
  r_tempo:  [1,0,3],
  r_brass:  [2,2,1],
  r_sync:   [1,1,2],
  r_echo:   [0,1,3],
  r_swing:  [1,2,2],
  r_bass:   [2,0,2],
  r_click:  [1,1,1],
  p_stem:   [0,0,3],
  p_ridge:  [2,1,1],
  p_ash:    [0,2,3],
  p_peak:   [2,2,1],
  p_leaf:   [0,1,2],
  p_grove:  [2,0,2],
  p_moss:   [1,0,3],
  f_lens:   [1,0,3],
  f_dawn:   [1,1,2],
  f_arc:    [0,1,1],
  f_glint:  [2,0,1],
  f_prism:  [0,1,3],
  f_halo:   [0,2,3],
  f_lux:    [1,2,1],
};
// A low toss belongs to the walk, the seam check to the baseline.
// These are habits, not a second lottery at each frame of the clip.
const carryToss={setter:.20,elegant:.25,quick:.30,tang:.31,i_wave:.28,i_violet:.22,
  b_wave:.23,b_spark:.32,b_shadow:.20,c_spark:.30,c_shadow:.22,c_giant:.24,
  t_chart:.22, t_rill:.26, t_bank:.31, t_pearl:.28, r_sync:.24, r_echo:.20, r_swing:.29, p_ash:.23, p_leaf:.24, f_arc:.28, f_prism:.26, f_lux:.30};
// This is a particular grip, never an automatic flourish for captains or
// the starting setter. Every other server goes into her own first cue.
const spinTime={lefty:.85, i_cannon:.74, c_queen:.74, f_dawn:.85};
const highRebound=new Set(['ace','han','i_cannon','i_wave','b_cannon','c_queen','c_spark','t_wake','r_brass','p_ridge','p_peak','f_glint']);
const memory=new WeakMap();
export function rememberPoint(m,e) {
  const prev=memory.get(m);
  // A side-out already zeroed the opponent's streak in the simulation.
  const broken=prev && prev.win!==e.win ? prev.run : 0;
  e.brokenRun=broken;
  memory.set(m,{win:e.win, run:m.streak[e.win], broken,
    hero:e.by, long:e.rally>=6, last:prev?.last ?? new Map()});
}

export function beginService(m) {
  m.serviceBeat=null;
  const p=m.server, prev=memory.get(m);
  if(!p || !prev || m.state!=='preServe' || m.ball.held!==p || m.hasty || m.fast ||
      m.opt.drill || m.lastWin!==p.team || !preference[p.key]) return;
  const [reset,celebrate,threshold]=preference[p.key], r=SERVE_ROUTINES[p.key];
  const behind=m.score[1-p.team]-m.score[p.team];
  const stress=Math.max(behind,prev.broken-1,m.matchPoint()===1-p.team?3:0);
  const joy=Math.max(prev.run-1,prev.hero===p ? 1+Number(prev.long) : 0,prev.long ? 1 : 0);
  const tense=stress>0 && !(prev.run>=2 && behind<3);
  const hands=tense ? reset : celebrate;
  const since=m.rally-(prev.last.get(p)??-Infinity);
  if(!hands || (tense ? stress : joy)<threshold || since<2) return;
  const dx=p.goal.x-p.x, dz=p.goal.z-p.z;
  const distance=Math.hypot(dx,dz), yaw=Math.atan2(dx,dz);
  const two=hands===2, tempo=r.beats[0] || .72;
  const period=(two ? .67 : .60)+(tempo-.64)*.48;
  const beats=tense ? [period+.068,period] : [period,period-.041];
  // Let the last hard bounce carry above eye level. Use gravity after
  // the floor contact, with a separate interval to catch it on the way down.
  const high=two && highRebound.has(p.key) && (tense ? stress>=3 : joy>=2);
  const apex=p.d.h+(tense ? .39 : .31);
  const rise=Math.sqrt(2*(apex-BALL_R)/9.81);
  const drop=Math.sqrt(2*(apex-1.405*p.d.h/1.78)/9.81);
  // Leave a step for the turn before loading the first stroke.
  const wind=tense ? .36 : .28, floor=wind+.28+beats[0]+beats[1]*DOWN;
  const end=floor+(high ? rise+drop : beats[1]*(1-DOWN));
  const total=end+(high ? .63 : tense ? .47 : .40);
  // Reserve room to catch in stride and turn at the line. If she is
  // already there she keeps her normal waiting routine.
  const pace=Math.min(tense ? 1.63 : 1.77,(distance-1.08)/total);
  if(pace<1.15)return;
  // Find a teammate in view, without looking back over a shoulder.
  let mate, bestView=-.12;
  if(!tense)for(const q of m.players)if(q!==p && q.on && q.team===p.team){
    const x=q.x-p.x, z=q.z-p.z;
    const view=(x*Math.sin(yaw)+z*Math.cos(yaw))/Math.max(.05,Math.hypot(x,z));
    if(view>bestView){bestView=view;mate=q;}
  }
  prev.last.set(p,m.rally);
  m.serviceBeat={p,two,tense,yaw,wind,beats,end,mate,high,apex,rise,floor,age:0,total,pace};
}

// The optional walk remains skippable dead time. Use the same court
// movement and separation as Match.step, without advancing the whistle,
// scheduled events, AI or playable clock. No speed survives a skip.
export function servicePause(m,dt) {
  const b=m.serviceBeat;
  if(!b)return false;
  if(m.state!=='preServe' || m.server!==b.p || m.ball.held!==b.p || b.skip ||
      m.fast || m.hasty || (b.age+=dt)>=b.total){
    m.serviceBeat=null;
    return false;
  }
  const goal=b.p.goal, speed=goal.spd;
  goal.spd=b.pace;
  for(let left=dt;left>1e-6;){
    const h=Math.min(left,1/120);
    for(const p of m.players)m.movePlayer(p,h);
    m.separate(h);
    left-=h;
  }
  m.moveBall(dt);
  goal.spd=speed;
  return true;
}

function resetStroke(S,b,r,step) {
  const t=b.age, w=pulse(t,0,.32,b.end+.04,b.total);
  S.carry=1;
  S.tw=0;
  if(!S.loco)S.yaw=b.yaw;
  S.look=.48+.32*smooth(b.end-.13,b.total,t);
  dribble(S,t-b.wind,b.beats,2,step,true);
  const rebound=t-b.floor, caught=t-b.end;
  if(b.high && rebound>0){
    // Hands wait below the ball. Follow with the eyes before bringing
    // the forearms up. A soft dip absorbs the weight on the catch.
    const up=smooth(.045,b.rise+.13,rebound), take=smooth(-.30,-.018,caught);
    const down=1-take;
    const half=Math.max(.023,Math.min(.042,step*.5));
    const u=rebound-half*(1-smooth(half,.135,rebound));
    S.dribW=1-smooth(.23,.56,caught);
    S.drib=rebound<half ? .5 : .51+.49*smooth(0,b.end-b.floor,rebound);
    S.floorLoad=1-.16*smooth(.006,half,rebound);
    S.stroke={push:.75*(1-smooth(0,.25,rebound)),hand:.34*(1-up)+.19*up*down,
      lift:take-.9*pulse(caught,0,.11,.15,.29),fall:0};
    if(caught<0)S.stroke.air=Math.max(BALL_R,b.apex-4.905*(u-b.rise)**2);
    S.press=pulse(caught,-.003,.018,.049,.12)*.77;
    S.trackUp=pulse(rebound,.07,b.rise-.06,b.rise+.07,b.end-b.floor);
    S.look=.84;
  }
  const second=t>=b.wind+.28+b.beats[0];
  const drive=b.tense ? (second ? 1 : .82) : (second ? .84 : .92);
  S.power=drive;
  S.double=b.two;
  const stroke=S.stroke;
  const down=(stroke?.push||0)*drive, up=(stroke?.lift||0)*w;
  // Power comes from the shoulder and wrist. Let the walking clip
  // own both legs throughout the drive, rebound and catch.
  S.pitch+=w*(b.tense?4:1)+down*(b.two?14:11)-up*4;
  if(S.trackUp) S.pitch-=10*S.trackUp;
  S.cp={nod:(b.tense?10:4)*w+down*5-6*smooth(b.end-.12,b.total,t)-16*(S.trackUp||0),
    roll:b.two ? 0 : r.line*(6*down-3*up),
    tw:(b.two?3:11)*r.line*(up-down),shift:r.line*(b.two ? .012 : .034)*down};
  S.reaction=b.tense ? (down>.4?'grit':'focus') : (down>.55?'bold':r.face);
  S.prep.mate=b.mate;
  S.prep.glance=smooth(b.end+.05,b.end+.35,t);
}

// Gather, brush up one side, let the panels coast against the other
// palm, then brake between both hands. The angle is cumulative. A
// returning wrist never unwinds the ball.
function rollBall(S,t,duration,sd,opening,key){
  // The first server is already at the line with the ball gathered.
  // Make a shorter spin at full speed so the grip precedes the whistle.
  const peak=3.2*2*Math.PI/(.84*duration);
  if(opening)duration=.56;
  const u=(t-(opening ? .22 : .39))/duration;
  const w=opening ? 1-smooth(1.22,1.60,t) : pulse(t,.015,.32,1.53,1.91);
  if(!w)return;
  const lift=smooth(-.04,.21,u), back=smooth(.43,.97,u);
  const open=pulse(u,.14,.31,.77,1);
  // Integral of a trapezoidal speed profile, continuous at release and
  // at the catch. The hands stay at playing speed while the ball
  // runs at 4–5 turns per second between the release and brake.
  const x=Math.min(1,Math.max(0,u)), up=.16, brake=.84;
  const travel=x<up ? x*x/(2*up) : x<brake ? x-up*.5 :
    brake-(1-x)*(1-x)/(2*(1-brake));
  const load=pulse(u,-.30,-.025,.014,.26);
  const speed=peak*Math.min(x/up,1,(1-x)/(1-brake));
  S.turnBall={hand:sd,grip:w,angle:sd*peak*duration*travel,speed,phase:x,duration,
    lift:lift-back,load,release:open,cradle:pulse(u,-.25,.21,.68,1),
    check:pulse(u,.92,1.04,1.08,1.24)};
  S.dribW=w;
  S.double=true;
  S.pitch+=3*w;
  S.look=.72;
  const follow=lift-back;
  S.cp={nod:12*pulse(t,.05,.33,1.07,1.55),tw:sd*(4*load-5*follow),roll:-sd*2*follow};
  S.reaction='focus';
  // Ma's underhand brush stays at the sternum. Other servers change the
  // grip itself, not the player's facing or the timing of the service.
  if(key==='i_cannon')return;
  const ball=S.turnBall;
  const raise=pulse(u,-.35,.16,.83,1.52), pose=pulse(u,-.34,-.02,1.02,1.44);
  const across=smooth(.01,.32,u)*2-1-smooth(.55,.91,u);
  const sense=pulse(u,-.32,-.02,.89,1.18);
  // Angles are relative to the server, also on the opposite baseline.
  // exchange > 0 brings the driving palm up and in, support down and out.
  // stack > 0 places the driving hand on top, with the other underneath.
  S.reaction=SERVE_ROUTINES[key].face;
  S.cp.tw=0;
  S.cp.roll=0;
  switch(key){
    case 'f_dawn': // Inspect the seam close to the face before floating it.
      ball.height=1.235+.152*raise;
      ball.reach=.378-.011*raise;
      ball.exchange=across*pose;
      ball.tilt=.99;
      ball.watch=.84+.158*sense;
      S.cp.nod=4*pose-3*raise;
      break;
    case 'lefty': // Left over right. Pull across the top and catch low.
      ball.height=1.24-.066*pose+.036*follow;
      ball.reach=.389;
      ball.stack=pose;
      ball.slide=across*pose;
      ball.skew=-sd*.55;
      ball.tilt=.26;
      S.cp.roll=sd*3*pose;
      break;
    case 'c_queen': // Lift out in front and present the ball at full reach.
      ball.height=1.21+.165*raise;
      ball.reach=.347+.082*raise;
      ball.tilt=.22;
      S.pitch-=4*pose;
      S.cp.nod=-4*raise;
      break;
  }
}

function walkToss(S,t,height,room){
  const flight=Math.sqrt(8*height/9.81), T=flight+.165;
  const n=Math.floor((room-.16)/T);
  if(n<1 || t<0 || t>=n*T+.21)return;
  const u=t>=n*T ? 0 : t%T, w=pulse(t,0,.14,n*T,n*T+.21);
  const v=Math.min(1,Math.max(0,(u-.115)/flight));
  const arc=height*4*v*(1-v);
  // Lift at release, give at the catch. Only the ball continues up.
  S.lob={air:arc,hand:pulse(u,.006,.115,.125,.33)-.51*pulse(u,T-.095,T-.03,T-.018,T)};
  S.press=.41*w*pulse(u,T-.05,T-.026,T-.018,T);
  S.dribW=w;
  S.look=.44+.36*w;
  S.cp={nod:w*(7-8*arc/height),roll:2*w};
}
const walking=[.64,.61];
const DOWN=.365;
function dribble(S,t,beats,n,dt,hard=false) {
  if(n===0 || t<0) return;
  const turn=smooth(0,.28,t);
  t-=.28;
  for(let i=0;i<n;i++) {
    const d=beats[i];
    if(t<d) {
      S.dribW=turn;
      // Resolve a short compression interval at the bottom of the
      // parabola, borrowing time from both sides of the same bounce.
      const down=d*(hard?DOWN:.5), delta=t-down, half=Math.max(.023,Math.min(.042,dt*.5));
      const blend=smooth(half,.146,Math.abs(delta));
      const time=Math.max(0,Math.abs(delta)-half*(1-blend)-1e-9);
      S.drib=Math.max(0,.5+.5*Math.sign(delta)*time/(delta<0?down:d-down));
      S.floorLoad=1-.16*smooth(.006,half,Math.abs(delta));
      // Start with a loaded wrist. Follow the ball through the first
      // part of its descent, then lift the palm before the rebound.
      const q=2*Math.min(S.drib,1-S.drib);
      const fall=hard ? q*(delta<0 ? .79+.21*q : .11+.89*q) : q*(.20+.80*q);
      // Follow the shell through compression. A hard drive moves a
      // quarter of the way to the floor before the fingertips release.
      // On a quiet bounce release earlier. Beyond arm's reach the hand
      // would otherwise chase an imaginary sphere towards the floor,
      // then snap sideways as the nearest finger changes.
      const follow=Math.max(0,fall-(hard?.265:.102));
      const span=hard?.105:.099;
      const hand=fall-follow+span*(1-Math.exp(-follow/span));
      const drive=hard ? pulse(t,-.028,.099,down,down+.23) : pulse(t,-.05,.15,.21,d-.055);
      const load=pulse(t,-.25,-.055,.015,.17)+smooth(d-.16,d,t);
      S.stroke={fall,hand,push:drive,lift:load,hit:t>=0 && delta<0};
      S.press=Math.max(pulse(t,-.048,.006,.046,.089),.63*smooth(d-.056,d,t));
      return;
    }
    t-=d;
  }
  if(t<.31){
    S.dribW=1-smooth(.02,.31,t);
    S.drib=1;
    S.stroke={fall:0,hand:0,push:0,lift:1-smooth(0,.16,t)};
    S.press=.68*(1-smooth(.018,.090,t));
  }
}

// One-handed versions of her usual gesture. Keep her tossing hand free
// for the ball. Tempo and gaze follow the action instead of a fixed loop.
function habit(S,name,t,sd) {
  const q=WAITING[name].k[name==='fringe'?2:0][2].a;
  const w=pulse(t,0,.41,.75,1.21);
  if(!w) return;
  const h=S.prep.cue={q,w,x:0,y:0,z:0};
  const e=smooth(.37,.81,t);
  const flick=Math.sin(16*(t-.34));
  switch(name) {
    case 'knuckle': h.y=.056*(1-e); h.x=.054*e; break;
    case 'plan': h.x=.19*(e-.37); h.y=.029*flick; break;
    case 'hello': h.x=.065*flick; h.y=-.117; break;
    case 'okay': h.y=-.11+.042*flick; break;
    case 'tuck': h.x=.03; h.z=.061-.132*e; h.y=.041*e; break;
    case 'fringe': h.x=.130*e; h.y=.018+.039*Math.sin(e*Math.PI); break;
    case 'reachup': h.x=.06*e; h.y=-.19+.077*e; break;
    case 'snaps': h.x=.034*flick; h.y=.037*flick; break;
    case 'drum': h.y=-.18+.038*flick; h.z=.094; break;
    case 'stretchfingers': h.x=.075; h.z=.087*e; break;
    case 'dust': h.x=.184*e; h.y=-.054-.083*e; break;
    case 'hum': h.x=.047*flick; break;
    case 'peace': h.y=.19; break;
  }
  if(name==='stretchfingers' || name==='drum' || name==='plan')
    S.rest={side:sd,kind:'fingers',u:t/1.21,amp:w};
}

export function prepareServe(anim,S,dt) {
  const p=anim.p, r=SERVE_ROUTINES[p.key] || SERVE_ROUTINES.setter;
  const sd=anim.left?1:-1, now=anim.t;
  const dist=p.goal?Math.hypot(p.goal.x-p.x,p.goal.z-p.z):0;
  S.hold=1;
  const prep=S.prep={lift:0,reach:0,wide:0,line:0};
  // Retain the starting action across the preServe / serveWait boundary.
  if(anim.preparing?.action!==p.act) anim.preparing={action:p.act};
  const a=anim.preparing, m=anim.m;
  // Decide once on the way out. Let the lens approach the hands
  // before the flick, including the opening serve.
  a.spin??=m && !m.fast && !m.hasty && !m.opt?.drill &&
    (p.act.opening || m.rally>0 && ((m.rally+p.d.no)%3!==0))
    ? spinTime[p.key] || 0 : 0;
  S.spinPlan=a.spin;
  // A paused frame must keep the exact same contact and indentation.
  if(dt>0) a.dt=dt;
  const step=a.dt || 0;
  const stop=anim.m?.serviceBeat;
  if(stop?.p===p) {
    a.reset=true;
    resetStroke(S,stop,r,step);
    return;
  }
  if(S.loco || dist>1) {
    S.carry=1;
    S.look=.3;
    const pace=Math.max(.5,p.goal?.spd || 3.9);
    if(a.start==null) {
      a.start=now;
      const room=(dist-1.45)/pace;
      // Avoid throwing across the turn or repeating a reset on the walk.
      if(!a.reset && carryToss[p.key] && room>.9 && !anim.m?.hasty &&
          (!r.walk || (anim.m?.rally+r.line+4)%3!==0 && anim.m?.rally>0)){
        a.toss=carryToss[p.key]; a.room=room;
      }
      a.n=a.reset || a.toss ? 0:room>1.63?r.walk:room>1.01?Math.min(1,r.walk):0;
    }
    const t=now-a.start;
    if(a.toss)walkToss(S,t-.08,a.toss,a.room);
    else dribble(S,t-.08,walking,a.n,step);
    if(S.stroke){
      S.pitch+=10*S.stroke.push;
      S.drop+=.034*S.stroke.push;
      S.power=.61;
    }
    const move=1-(S.dribW||0);
    prep.lift=(r.carry==='high' ? .64 : r.carry==='lead' ? .31 : .06)*move;
    prep.reach=(r.carry==='high' ? .045 : r.carry==='lead' ? .125 : 0)*move;
    prep.wide=(r.carry==='lead' ? .035 : 0)*move;
    a.stop=null;
    return;
  }
  a.stop??=now;
  // A longer wait leaves room for a breath. Alternate a shortened reset
  // with the original routine; do not repeat the greeting on a timer.
  const elapsed=now-a.stop, period=5.18+r.beats.length*.22;
  const cycle=Math.floor(elapsed/period);
  const t=elapsed-cycle*period;
  const short=cycle%2;
  // A server can start a toss at any time, including mid-turn. Keep the
  // normal routine on the next wait instead of spinning on an endless loop.
  if(a.spin && !cycle && !m.fast && !m.hasty){
    rollBall(S,t,a.spin,sd,p.act.opening,p.key);
    if(S.turnBall || t<2.2)return;
  }else{
    const n=short?Math.min(1,r.beats.length):r.beats.length;
    // Compose the whole run of bounces once. Following the ball's
    // instantaneous height would make the camera nod on every stroke.
    if(n){
      let end=.18+.28;
      for(let i=0;i<n;i++)end+=r.beats[i];
      S.bouncePlan=1-smooth(end-.08,end+.36,t);
    }
    dribble(S,t-.18,r.beats,n,step);
  }
  const turn=S.dribW||0;
  if(S.stroke){
    S.pitch+=9*S.stroke.push;
    // At the line the shoulder drives the bounce. Save the deep
    // transfer of body weight for the approach and takeoff.
    S.drop+=.002*S.stroke.push;
  }
  const cp=S.cp={};
  const beat=pulse(t,.09,.54,.90,1.54), late=pulse(t,.52,1.04,1.46,2.11);
  const breathe=pulse(t,2.32,3.01,3.40,4.42);
  // The weight shift continues over the boundary between routines.
  const wave=Math.sin(elapsed*2.9);
  const line=r.line*(1-short*2);
  S.look=.86;
  if(!cycle) habit(S,r.cue,t-.055,sd);
  if(beat>.4 && !short) S.reaction=r.face;
  cp.shift=.021*line*(late-breathe);
  cp.roll=1.9*line*(beat-.64*late);
  cp.nod=3*late-3*breathe;
  cp.pitch=4*turn;
  prep.line=.7*line*(late-.55*breathe);
  prep.lift=(.12+.43*breathe)*(1-turn);
  prep.reach=.029*late;
  S.drop+=.001*turn+.0008*late;
  switch(r.settle) {
    case 'brace':
      cp.tw=sd*12*(beat-.45*late); cp.pitch+=6*beat;
      S.drop+=.002*beat; prep.wide=.031*beat;
      break;
    case 'count':
      cp.nod+=4.6*beat*Math.sin(15*t);
      prep.line+=line*1.75*beat; prep.reach+=.056*beat;
      break;
    case 'spring':
      S.drop+=.003*(pulse(t,.06,.26,.30,.49)+.7*pulse(t,.44,.65,.69,.90));
      cp.tilt=-sd*6*late; cp.shift-=sd*.037*beat;
      break;
    case 'trace':
      prep.line=line*2.7*(beat-.61*late);
      cp.tw=9*line*(beat-late); prep.wide=.032*late;
      break;
    case 'breathe':
      cp.pitch-=6*beat; cp.tilt=sd*6*(beat-.61*late);
      prep.lift+=.69*beat*(1-turn); cp.lift=.052*beat;
      break;
    case 'scan':
      prep.line=line*3*(beat-1.25*late);
      cp.shift+=line*.03*(beat-late); cp.tw=line*6*(beat-late);
      break;
    case 'sight':
      prep.reach+=.073*beat; cp.nod-=6*late;
      prep.lift+=.63*late*(1-turn); cp.pitch-=5*late;
      break;
    case 'feint':
      prep.line=line*3.6*(beat-late);
      cp.tw=-line*7*late; cp.tilt=sd*7*beat; cp.nod+=4*late;
      break;
  }
  cp.roll+=1.3*wave;
  cp.shift+=.012*wave;
}
kin(SERVE_ROUTINES, preference, carryToss);
