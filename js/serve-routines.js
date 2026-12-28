// Small, interruptible preparations, timed from the walk and the stop.
// Each free-hand cue comes from the player's own off-ball habits (own.js).
// The number of bounces on the way out is an upper bound: leave room to
// catch the ball before turning. Never delay a playable toss.
import { BALL_R } from './config.js';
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
  c_libero: routine(0,'lead', [],           'plan','scan','focus',     1)
};

const smooth=(a,b,x)=>{
  const u=Math.min(1,Math.max(0,(x-a)/(b-a)));
  return u*u*(3-2*u);
};
const pulse=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
// Preferred way of resetting under pressure / celebrating, and how readily
// she does it. A quiet player can keep her usual carry even at match point.
// 1 = slap with one hand, 2 = gather in both hands, 0 = no extra stop.
const preference = {
  ace:[2,1,1], setter:[0,0,3], quick:[1,1,1], lefty:[1,0,2],
  elegant:[0,1,3], tower:[2,0,3], libero:[1,1,2], xia:[1,0,2],
  han:[2,1,2], tang:[1,2,2],
  i_goggle:[0,0,3], i_cannon:[2,2,1], i_wall:[2,0,2], i_violet:[0,1,3],
  i_wave:[1,2,1], i_giant:[2,0,3], i_libero:[1,0,3],
  b_shadow:[1,0,3], b_wave:[0,1,2], b_spark:[1,1,1], b_violet:[1,0,2],
  b_cannon:[2,1,1], b_wall:[2,1,2], b_libero:[1,1,2],
  c_shadow:[1,0,3], c_queen:[2,1,2], c_giant:[0,2,3], c_goggle:[1,0,3],
  c_violet:[2,1,1], c_spark:[1,2,2], c_libero:[0,1,3]
};
// A low toss belongs to the walk, the seam check to the baseline.
// These are habits, not a second lottery at each frame of the clip.
const carryToss={setter:.20,elegant:.25,quick:.30,tang:.31,i_wave:.28,i_violet:.22,
  b_wave:.23,b_spark:.32,b_shadow:.20,c_spark:.30,c_shadow:.22,c_giant:.24};
const spinBeats={ace:3,lefty:2,han:3,i_cannon:3,i_goggle:2,i_violet:2,
  b_shadow:2,b_cannon:3,c_queen:3,c_goggle:2,c_violet:3};
const highRebound=new Set(['ace','han','i_cannon','i_wave','b_cannon','c_queen','c_spark']);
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
  if(Math.hypot(dx,dz)<1.5)return;
  // Turn into an open pocket, away from the group that just celebrated.
  const heading=Math.atan2(dx,dz), side=p.d.lefty?-1:1;
  let yaw=heading, best=-Infinity;
  for(const angle of [0,.55,-.55,1,-1,1.52,-1.52]){
    const a=heading+angle, x=Math.sin(a), z=Math.cos(a);
    let clearance=1.2;
    for(const q of m.players)if(q!==p && q.on){
      const u=(q.x-p.x)*x+(q.z-p.z)*z, v=(q.x-p.x)*z-(q.z-p.z)*x;
      clearance=Math.min(clearance,Math.hypot(u-.42,v-(hands===2?0:side*.31)));
    }
    const score=Math.min(.9,clearance)-.11*Math.abs(angle);
    if(score>best){best=score; yaw=a;}
  }
  if(best<.38)return;
  const two=hands===2, tempo=r.beats[0] || .72;
  const period=(two ? .67 : .60)+(tempo-.64)*.48;
  const beats=tense ? [period+.068,period] : [period,period-.041];
  // Let the last hard bounce carry above eye level. Use gravity after
  // the floor contact, with a separate interval to catch it on the way down.
  const high=two && highRebound.has(p.key) && (tense ? stress>=3 : joy>=2);
  const apex=p.d.h+(tense ? .39 : .31);
  const rise=Math.sqrt(2*(apex-BALL_R)/9.81);
  const drop=Math.sqrt(2*(apex-1.405*p.d.h/1.78)/9.81);
  const wind=tense ? .29 : .17, floor=wind+.28+beats[0]+beats[1]/2;
  const end=floor+(high ? rise+drop : beats[1]/2);
  // Find a teammate in view, without looking back over a shoulder.
  let mate, bestView=-.12;
  if(!tense)for(const q of m.players)if(q!==p && q.on && q.team===p.team){
    const x=q.x-p.x, z=q.z-p.z;
    const view=(x*Math.sin(yaw)+z*Math.cos(yaw))/Math.max(.05,Math.hypot(x,z));
    if(view>bestView){bestView=view;mate=q;}
  }
  prev.last.set(p,m.rally);
  m.serviceBeat={p,two,tense,yaw,wind,beats,end,mate,high,apex,rise,floor,age:0,
    total:end+(high ? .63 : tense ? .47 : .40)};
}

// Play only in dead time, before the walk. No command, scheduler, shot
// clock, RNG or rally state advances while the optional close-up is playing.
export function servicePause(m,dt) {
  const b=m.serviceBeat;
  if(!b)return false;
  if(m.state!=='preServe' || m.server!==b.p || m.ball.held!==b.p || b.skip ||
      m.fast || (b.age+=dt)>=b.total){
    m.serviceBeat=null;
    return false;
  }
  return true;
}

function resetStroke(S,b,r,step) {
  const t=b.age, w=pulse(t,0,.32,b.end+.04,b.total);
  S.carry=1;
  S.tw=0;
  S.yaw=b.yaw;
  S.look=.48+.32*smooth(b.end-.13,b.total,t);
  dribble(S,t-b.wind,b.beats,2,step);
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
  S.pitch+=w*(b.tense?7:2)+down*(b.two?23:17)-up*5;
  // The legs initiate a throw. Hold the squat through the bounce,
  // extend on the way up, then soften the knees again on a high catch.
  const first=b.wind+.28, kick=second ? drive : b.tense ? 1 : .84;
  const squat=b.two ? Math.max(
    pulse(t,first-.115,first+.18,first+.31,first+b.beats[0]-.062)*(b.tense?.87:.96),
    pulse(t,first+b.beats[0]-.105,b.floor-.12,b.floor-.012,b.floor+.30)*kick,
    b.high ? .27*pulse(caught,-.04,.1,.15,.34) : 0) : 0;
  S.drr=b.two ? 22 : 13;
  S.drop+=w*(b.tense ? .032 : .015)+(b.two ? .225*squat : .105*down);
  if(S.trackUp) S.pitch-=10*S.trackUp;
  S.cp={nod:(b.tense?10:4)*w+down*5-6*smooth(b.end-.12,b.total,t)-16*(S.trackUp||0),
    roll:b.two ? 0 : r.line*(6*down-3*up),
    tw:(b.two?3:11)*r.line*(up-down),shift:r.line*(b.two ? .012 : .034)*down};
  S.spread=[(b.two?.085:.05)*w,.072*w];
  S.reaction=b.tense ? (down>.4?'grit':'focus') : (down>.55?'bold':r.face);
  S.prep.mate=b.mate;
  S.prep.glance=smooth(b.end+.05,b.end+.35,t);
}

// The seam moves around the vertical axis in short strokes. The hands
// regain their purchase while the panels keep their new orientation.
function rollBall(S,t,count,sd){
  const T=count===3?.39:.50;
  const w=pulse(t,.02,.31,.32+count*T,.61+count*T);
  if(!w)return;
  const cycle=Math.max(0,Math.min(count,(t-.32)/T)), u=cycle%1;
  const drive=smooth(0,.62,u);
  S.turnBall={angle:-sd*1.12*(Math.floor(cycle)+drive),
    rub:sd*w*(-.52+drive-smooth(.65,1,u)),release:pulse(u,.58,.79,.85,1)};
  S.dribW=w;
  S.double=true;
  S.pitch+=4*w;
  S.look=.72;
  S.cp={nod:12*w,tw:5*S.turnBall.rub,roll:1.8*S.turnBall.rub};
  S.reaction='focus';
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
function dribble(S,t,beats,n,dt) {
  if(n===0 || t<0) return;
  const turn=smooth(0,.28,t);
  t-=.28;
  for(let i=0;i<n;i++) {
    const d=beats[i];
    if(t<d) {
      S.dribW=turn;
      // Resolve a short compression interval at the bottom of the
      // parabola, borrowing time from both sides of the same bounce.
      const delta=t-d*.5, half=Math.max(.023,Math.min(.042,dt*.5));
      const blend=smooth(half,.146,Math.abs(delta));
      const time=Math.max(0,Math.abs(delta)-half*(1-blend)-1e-9);
      S.drib=Math.max(0,.5+Math.sign(delta)*time/d);
      S.floorLoad=1-.16*smooth(.006,half,Math.abs(delta));
      // Start with a loaded wrist. Follow the ball through the first
      // part of its descent, then lift the palm before the rebound.
      const q=2*Math.min(S.drib,1-S.drib);
      const fall=q*(.20+.80*q);
      const follow=Math.max(0,fall-.16);
      const hand=fall-follow+.18*(1-Math.exp(-follow/.18));
      const drive=pulse(t,-.05,.15,.21,d-.055);
      const load=pulse(t,-.25,-.055,.015,.17)+smooth(d-.16,d,t);
      S.stroke={fall,hand,push:drive,lift:load,hit:t>=0 && t<d*.5};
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
  const a=anim.preparing;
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
  const turns=spinBeats[p.key];
  if(turns && anim.m && !cycle && !anim.m?.fast && !anim.m?.hasty && !anim.m?.opt?.drill &&
      anim.m.rally>0 &&
      (p.key==='i_goggle' || (anim.m.rally+p.d.no)%3!==0)){
    rollBall(S,t,turns,sd);
    if(S.turnBall || t<2.2)return;
  }else{
    dribble(S,t-.18,r.beats,short?Math.min(1,r.beats.length):r.beats.length,step);
  }
  const turn=S.dribW||0;
  if(S.stroke){
    S.pitch+=9*S.stroke.push;
    S.drop+=.041*S.stroke.push;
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
  S.drop+=.021*turn+.014*late;
  switch(r.settle) {
    case 'brace':
      cp.tw=sd*12*(beat-.45*late); cp.pitch+=6*beat;
      S.drop+=.035*beat; prep.wide=.031*beat;
      break;
    case 'count':
      cp.nod+=4.6*beat*Math.sin(15*t);
      prep.line+=line*1.75*beat; prep.reach+=.056*beat;
      break;
    case 'spring':
      S.drop+=.048*(pulse(t,.06,.26,.30,.49)+.7*pulse(t,.44,.65,.69,.90));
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
