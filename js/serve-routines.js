// Small, interruptible preparations, timed from the walk and the stop.
// Each free-hand cue comes from the player's own off-ball habits (own.js).
// The number of bounces on the way out is an upper bound: leave room to
// catch the ball before turning. Never delay the whistle or the toss.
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
      S.floorLoad=1-.5*smooth(.006,half,Math.abs(delta));
      S.press=1-smooth(.018,.090,Math.min(Math.abs(t),d-t));
      return;
    }
    t-=d;
  }
  if(t<.31){
    S.dribW=1-smooth(.02,.31,t);
    S.drib=1;
    S.press=1-smooth(.018,.090,t);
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
  if(S.loco || dist>1) {
    S.carry=1;
    S.look=.3;
    const pace=Math.max(.5,p.goal?.spd || 3.9);
    if(a.start==null) {
      a.start=now;
      const room=(dist-1.45)/pace;
      a.n=room>1.63?r.walk:room>1.01?Math.min(1,r.walk):0;
    }
    const t=now-a.start;
    dribble(S,t-.08,walking,a.n,step);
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
  dribble(S,t-.18,r.beats,short?Math.min(1,r.beats.length):r.beats.length,step);
  const turn=S.dribW||0;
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
