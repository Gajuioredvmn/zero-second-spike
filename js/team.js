// The whole team after a point: two dozen ways to celebrate together. Like the solo cards these are dealt once per match. A scene says where everybody stands around the scorer,
// what each of them does (hands that meet really meet: their places are taken from the bodies as they are at that moment), and from where the camera looks at it.
// Places: [x to the right of the picture, z toward the lens, facing in degrees from the lens | 'in' toward the middle | 'go' where she runs]; the first place belongs to the scorer.
import * as THREE from './vendor/three.module.min.js';
import { ARM as A } from './joy.js';
import { segseg } from './figure.js';
import { SIGN } from './own.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, D2R = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, S1 = (t, f, o = 0) => Math.sin((t * f + o) * TAU), bump = (x, a, b) => ss(a, a + .12, x) * (1 - ss(b - .16, b, x));
const spot = (at, F, N, E, cu = .1) => ({ at, F: F.normalize(), N: N.normalize(), E: E.normalize(), cu });
const flat = (a, b) => V(b.x - a.x, 0, b.z - a.z).normalize();
// which of my arms is nearer to her: +1 left, -1 right
const near = (an, c) => { const w = an.c.wp[0], y = an.yaw; return (c.wp[0].x - w.x) * Math.cos(y) - (c.wp[0].z - w.z) * Math.sin(y) >= 0 ? 1 : -1; };
const put = (P, sd, from, to, e) => { P[sd > 0 ? 'armL' : 'armR'] = [from, to, clamp(e, 0, 1)]; };
const mine = (an, sd) => an.c.wp[sd > 0 ? 7 : 14], out = (an, sd, y = -.6, z = -.2) => V(Math.cos(an.yaw) * sd * .8 + Math.sin(an.yaw) * z, y, -Math.sin(an.yaw) * sd * .8 + Math.cos(an.yaw) * z);
// a hand that lies on her shoulder; sh: which one of hers
const onShoulder = (an, sd, c, sh, lift = 0) => { const s = c.scale, a = c.wp[sh > 0 ? 7 : 14], at = V().copy(a).lerp(c.wp[4], .26), F = flat(mine(an, sd), at); at.y += .092 * s + lift; at.addScaledVector(F, -.085 * s); F.y = -.22; return spot(at, F, V(0, -1, 0).addScaledVector(flat(mine(an, sd), a), .25), out(an, sd, .20, -.7), .32); };
// a hand on her back, low enough to pass under the arm of the next one
const onBack = (an, sd, c) => { const s = c.scale, q = c.wq[2], at = V(0, .02, -.155).applyQuaternion(q).multiplyScalar(s).add(c.wp[2]), F = flat(mine(an, sd), at); at.addScaledVector(F, -.06 * s); return spot(at, F, V(0, 0, 1).applyQuaternion(q), out(an, sd, -1.1, -.35), .16); };
// Contact is measured in the recipient's head space. Let the elbow keep the
// bend of the incoming pose, then resolve the wrist once both heads are current.
// Pairs of strokes: a firm push, a shorter return, then one last rake.
// Sample at the same absolute times for the wrist, the roots and the tips.
const passes = [[.57,.85],[.76,-1],[.91,.71],[1.04,-.78],[1.20,1],
  [1.40,-.95],[1.54,.62],[1.67,-.74],[1.81,.83],[1.98,-.90],[2.16,.96]];
function rub(u) {
  for (let i=1; i<passes.length; ++i) {
    const [end,b]=passes[i];
    if (u<=end) {
      const [start,a]=passes[i-1];
      return a+(b-a)*ss(start,end,u);
    }
  }
  return passes[passes.length-1][1];
}
function stroke(an, { c, side, u, sd }) {
  const press = ss(.48,.61,u)*(1-ss(2.16,2.35,u));
  const sweep = rub(u);
  const edge = 1-ss(.34,.56,u)+ss(2.20,2.54,u);
  const q = c.wq[5], x = .020+.049*sweep+.026*edge;
  // Roll around the crown. The fingertips comb a slightly different
  // track on the return, with the thumb on the other side of the part.
  const roll=.166+.295*sweep+.13*edge;
  const rake=.24+.095*S1(u,1.25)+.058*rub(u-.071);
  const F=V(-side,roll,rake).normalize().applyQuaternion(q);
  const z=.007+.011*S1(u,1.25,-.24)+.009*rub(u-.084);
  const y=c.crown-c.bind[5].y+.016-(.008+1.84*x*x)*press;
  const at=V(side*x,y,z).multiplyScalar(c.scale*c.headFit).applyQuaternion(q).add(c.wp[5])
    .addScaledVector(F,-.065*an.c.scale);
  at.y+=.054*edge;
  return spot(at,F,V(0,-1,-.065).applyQuaternion(q),out(an,sd,-.55),'rake');
}

// Each scorer answers the same teammate differently. Use the same arm
// on the court and in a mirrored celebration.
const answers={
  brush:['quick','elegant','i_violet','i_libero','b_wave','b_libero','c_giant','t_reef','t_rill','r_echo','p_ash','p_leaf','f_prism'],
  push:['ace','i_cannon','i_wall','b_wall','c_violet','t_wake','r_brass','r_bass','p_ridge','p_peak','p_grove','f_dawn'],
  tease:['libero','xia','tang','i_wave','b_spark','b_cannon','t_bank','r_tempo','r_sync','r_swing','r_click','f_arc','f_lux'],
  salute:['setter','i_goggle','c_goggle','c_libero','t_chart','t_pearl','p_stem','p_moss','f_lens','f_halo'],
  pose:['lefty','han','b_shadow','b_violet','c_queen','c_spark','t_sail','f_glint']
};
const reply=Object.fromEntries(Object.entries(answers).flatMap(([style,keys])=>keys.map(k=>[k,style])));
function brush(x,u) {
  const c=x.c[0], sd=-x.m, q=c.wq[5];
  const sweep=ss(2.66,3.06,u), lift=ss(3.05,3.29,u);
  const tip=V(sd*(.018+.083*sweep+.035*lift),1.636+.021*Math.sin(Math.PI*sweep)-.029*sweep,
    .149-.045*sweep*sweep+.024*lift).sub(c.bind[5]).multiplyScalar(c.scale*c.headFit).applyQuaternion(q).add(c.wp[5]);
  const F=V(-sd*(.55-.40*sweep),1,-.15).normalize().applyQuaternion(q);
  return spot(tip.addScaledVector(F,-.143*c.scale),F,V(-sd*.34,0,-1).applyQuaternion(q),V(sd,-1,0),'flat');
}
// Meet palm to palm beside the temple and move together before parting.
// Height comes from both players, so a short teammate need not overreach.
function parry(x,u,giver) {
  const [a,b]=x.c, dir=x.m*(x.sg||1), sign=giver?-1:1, c=giver?b:a;
  const shove=ss(2.57,2.88,u), apart=ss(2.88,3.15,u);
  const at=a.wp[5].clone().lerp(b.wp[5],.39+.21*shove);
  at.z+=(x.sg||1)*(.13+.052*shove);
  at.y=Math.min(a.wp[5].y,b.wp[5].y)+.107-.105*shove-.048*apart;
  at.x-=sign*dir*(.013+.034*apart);
  const F=V(-sign*dir*(.046+.19*apart),1,.05*(x.sg||1)).normalize();
  return spot(at.addScaledVector(F,-.065*c.scale),F,V(sign*dir,0,0),V(-sign*dir,-1,0),'flat');
}
function solve(an,sd,H,w) {
  if(w<=0) return;
  const j=sd>0?7:14;
  an.bend(j,j+1,j+2,H.at,null,w);
  an.setHand(sd,H.F,H.N,w,H.cu);
  an.c.upload();
}
function reaction(x) {
  const key=x.L?.[0].key, style=reply[key]||'shrug';
  // Pan toward the teammate as the palms meet. Account for the
  // opposite end of the court as well as the mirrored lineup.
  if (style==='push') {
    const sign=x.sg || 1;
    x.camera={...SCENES.pat.K, sx:[0,0,.202*sign,.202*sign], f:[1.28,1.04,1.12,1.09], t:[0,.57,.84,1]};
  }
  const [arm,face,end]={
    brush:[A.ear,'shy','warm'], push:[A.pump,'haha','grin'],
    tease:[A.cheek,'tongue','wink'], salute:[A.salute,'wink','cheer'],
    pose:[A.hip,'smirk','proud'], shrug:[A.nape,'oh','smile']
  }[style];
  return {
    k:[[0,.32,{a:A.hang,b:A.hang,nod:8,drop:.085+clamp((x.c[0].scale-x.c[1].scale)*1.6,0,.20)}],
      [2.34,.40,{nod:-3,drop:.03,a:arm}]],
    e:[[0,'oh'],[.48,'shy'],[1.13,'laugh'],[2.34,face],[3.12,end]],
    f:(u,P,an)=>{
      const w=ss(.41,.64,u)*(1-ss(2.17,2.49,u)), side=x.m;
      P.tilt=(P.tilt||0)+side*w*(2.5-3.7*rub(u-.067));
      P.turn=(P.turn||0)+side*w*(3.2*rub(u-.086)-4);
      P.nod+=w*(6+2.8*S1(u,1.25,-.18));
      P.drop+=w*(.019+.005*S1(u,1.9));
      const react=ss(2.15,2.54,u), look=react*(1-ss(3.02,3.55,u));
      if(style==='brush') {
        const reach=ss(2.30,2.68,u)*(1-ss(3.13,3.56,u));
        put(P,-side,u<2.68?A.hang:A.ear,brush(x,u),reach);
        put(P,side,A.hang,A.hip,.64*react);
        P.tilt+=side*10*look;
        P.nod+=12*look;
        P.turn+=side*9*ss(3.06,3.42,u);
      } else if(style==='push') {
        const reach=ss(2.15,2.54,u)*(1-ss(2.99,3.38,u));
        put(P,side,u<2.54?A.hang:A.pump,parry(x,u,false),reach);
        put(P,-side,A.hang,A.hip,react);
        P.turn+=side*23*look;
        P.tilt+=side*11*look;
        P.pitch=-6*look;
      } else if(style==='tease') {
        put(P,side,A.hang,A.cheek,react);
        put(P,-side,A.hang,A.cheek,react);
        P.tilt+=side*react*(10+5*S1(u,1.6));
        P.drop+=.038*look;
      } else if(style==='salute') {
        P.turn+=side*16*look;
        P.nod+=8*bump(u,2.69,3.05);
        P.wave=[9*S1(u,2.5)*look,0];
      } else if(style==='pose') {
        P.tw=-side*14*react;
        P.turn+=side*24*look;
        P.nod-=8*react;
      } else {
        P.tilt+=side*8*react;
        P.turn+=side*14*look;
      }
      x.receiver=an;
    }
  };
}

export function finishPat(an, pat) {
  const { c, side, u, sd } = pat, weight = ss(.13, .40, u) * (1 - ss(2.32, 2.64, u));
  const j = sd > 0 ? 7 : 14;
  if (weight > 0) {
    const H = stroke(an, pat);
    an.bend(j, j+1, j+2, H.at, null, weight);
    an.setHand(sd, H.F, H.N, weight, H.cu);
    an.c.upload();
    pat.touch = 1 - ss(.005, .025, H.at.distanceTo(an.c.wp[j+2]));
  }
  const x=pat.x;
  if (x?.receiver && u>2.14) {
    if (x.answer==='push') {
      solve(an,sd,parry(x,u,true),ss(2.25,2.54,u)*(1-ss(2.99,3.38,u)));
      solve(x.receiver,side,parry(x,u,false),ss(2.15,2.54,u)*(1-ss(2.99,3.38,u)));
    } else if (x.answer==='brush') {
      solve(x.receiver,-side,brush(x,u),ss(2.30,2.68,u)*(1-ss(3.13,3.56,u)));
    }
  }
  if (u<=2.16) an.lastPatTouch=pat.touch || 0;
  if (u>4.38 || !an.lastPatTouch) return;
  const t=Math.max(0,u-2.16);
  const release=ss(2.16,2.35,u);
  const drag=ss(.49,.64,u)*an.lastPatTouch;
  const pressure=(pat.touch || 0)*ss(.47,.59,u)*(1-release);
  // Measure contact after IK, in the same space as the hair guides.
  const palm=V(sd*.065*an.c.scale,0,0).applyQuaternion(an.c.wq[j+2]).add(an.c.wp[j+2])
    .sub(c.wp[5]).applyQuaternion(c.wq[5].clone().invert())
    .divideScalar(c.scale*c.headFit).add(c.bind[5]);
  c.u.uPalm.value.set(palm.x,palm.y,palm.z,.166+.295*rub(u));
  const comb=side*rub(u-.013)*Math.exp(-9*t);
  const ends=side*rub(u-.084)*Math.exp(-7*t);
  const loose=(.46*ss(.54,.88,u)+.31*ss(.95,1.44,u)+.23*ss(1.48,2.13,u))
    * (1-ss(3.55,4.38,u))*an.lastPatTouch;
  const spring=release*Math.cos(16*(t-.16))*Math.exp(-5*Math.max(0,t-.16));
  // Short and long bangs settle at different times, independently of
  // the tousled crown. A small overshoot disappears before the cut.
  const settle = v => (1-ss(.07,.47,v))-.09*(ss(.07,.47,v)-ss(.47,.78,v));
  const tidy=x?.answer==="brush" ? .19*ss(2.57,2.72,u)*(1-ss(2.72,3.05,u)) : 0;
  c.u.uFringe.value.set(settle(t),settle(t-.19)+tidy);
  c.u.uTousle.value.set(loose,side,ends,spring);
  c.u.uRuffle.value.set(.026*comb*drag,.43*palm.z*drag*(1-release),pressure,c.crown);
}
// a palm against another palm at a place in the air; dir: from me to her
const palm = (at, dir, an, sd) => spot(V().copy(at).addScaledVector(dir, -.040).add(V(0, -.095, 0)), V(0, 1, 0).addScaledVector(dir, .10), V().copy(dir), out(an, sd, -.7), .06);
const fist = (at, dir, an, sd) => spot(V().copy(at).addScaledVector(dir, -.118), V().copy(dir), V(0, -1, 0), out(an, sd, -.8), 1.42);
// The hands are one gesture. All six reach with the arm on the same
// side of the circle so neighbours' elbows occupy different lanes.
function stackCard(i,x,low) {
  const sd=-x.m, layer=(6-i+x.n0)%6;
  const start=low?.42:.50, end=low?1.32:1.57;
  const land=start+.054*layer, lift=end+.026*(5-layer);
  const stack={i,sd,layer,land,lift,low};
  return {
    stack,
    // In the overhead celebration the jump waits for the bottom hand.
    h:low?undefined:[[end+.45,.16]],
    e:faces(i,[0,'burn','bold','grin'],[.86,'grit','kiai'],[end,'roar','yah','cheer'],[end+.85,'laugh','haha','star']),
    f(u,P){
      // Keep looking into the circle through the shout in the ground shot.
      // The timeout cut is scheduled in wall time. Its pose clock can
      // run at 1.12x, so wait until (1.40+2.50)*1.12-1.40 has elapsed.
      const rise=low?3:end+.23;
      const reach=ss(0,.32,u)*(1-ss(rise,rise+.42,u));
      const down=bump(u,start+.29,start+.57)+.65*bump(u,end-.26,end+.06);
      P.hinge=reach*26;
      P.ahead=reach*.066;
      P.pitch=reach*10;
      P.tw=-sd*reach*13;
      P.drop+=reach*(.024+.022*down);
      P.nod+=reach*(10+down*4)-(low?4:30)*ss(end,end+.48,u);
      P.turn=ss(end+.25,end+.76,u)*(i%2?-8:8)*S1(u,.44,i*.17);
      const cheer=ss(lift+.20,lift+.52,u);
      put(P,sd,A.pump,low?A.yes:A.up,cheer);
      put(P,-sd,A.hang,A.knee,reach*.40);
    }
  };
}

function moveRig(c,dx,dz) {
  for(let j=0;j<40;j++){c.wp[j].x+=dx;c.wp[j].z+=dz;}
}

// After all six poses have been evaluated. The palm pads and the backs
// of the metacarpals have different profiles (see hand.js). Integrate the
// heights from the bottom, so a shorter setter still touches a taller hand.
function finishStack(g,x,group) {
  const C=x.C;
  let height,prev;
  for(const a of group) {
    const {i,sd,land,lift,layer,low}=a.card.J.stack;
    const u=g.m.t-a.card.t0, c=a.c, s=c.scale, j=sd>0?7:14;
    const press=low ? bump(u,.73,1.02)+.75*bump(u,1.02,1.34) :
      bump(u,.8,1.13)+.75*bump(u,1.17,1.54);
    if(!prev) height=1.087*x.s-.033*press;
    else height+=.01423*prev+.01096*s;
    prev=s;
    const reach=ss(-.28,.21,u)*(1-ss(lift+.14,lift+.57,u));
    if(!reach) continue;
    const radial=V(x.at[i][0]*x.sg,0,x.at[i][1]*x.sg).normalize();
    const root=c.wp[0], W=c.wp[j];
    const r=.625*s;
    const shift=radial.clone().multiplyScalar(r).add(C).sub(root).setY(0).multiplyScalar(reach);
    moveRig(c,shift.x,shift.z);
    const take=ss(.015,.305,u)*(1-ss(lift+.13,lift+.37,u));
    if(!take) { c.upload(); continue; }
    const enter=ss(land-.32,land-.04,u), leave=ss(lift+.04,lift+.28,u);
    const air=1-ss(land-.165,land,u)+ss(lift,lift+.18,u);
    const F=radial.negate().applyAxisAngle(V(0,1,0),-sd*.315);
    const target=C.clone().addScaledVector(F,-.069*s-.166*(1-enter)-.21*leave);
    target.y=height+(.069+.011*layer)*air;
    const len=(W.distanceTo(c.wp[j+1])+c.wp[j+1].distanceTo(c.wp[j+2]))*.982;
    const extra=Math.hypot(W.x-target.x,W.z-target.z)-Math.sqrt(Math.max(.01,len*len-(W.y-target.y)**2));
    if(extra>0) { const aim=flat(W,target); moveRig(c,aim.x*extra*take,aim.z*extra*take); }
    const pole=V(sd*F.z*.26,-1,-sd*F.x*.26);
    a.bend(j,j+1,j+2,target,null,take,{dir:pole});
    a.setHand(sd,F,V(0,-1,0),take,'stack');
    const k=sd>0?0:5;
    for(let b=0;b<4;b++){
      const v=c.fg[k+b];
      v.x+=(-.046-v.x)*take;
      v.y+=(.070-v.y)*take;
      v.z+=((b-1.5)*.018-v.z)*take; v.w*=1-take;
    }
    c.fg[k+4].multiplyScalar(1-take);
    c.upload();
  }
}

// Walking in from the bench can take two players across the same spot.
// Keep corrections on the rendered skeleton, never on the match positions.
// Each capsule runs from a joint to the following joint, except the trunk.
const torso=[[0,2,.124],[2,4,.132],[5,5,.115]];
const arms=[[7,8,.047],[8,9,.036],[9,10,.031],[14,15,.047],[15,16,.036],[16,17,.031]];
const legs=[[20,21,.074],[21,22,.055],[24,25,.074],[25,26,.055]];
const limbs=[...torso,...arms,...legs];
const channels=[[torso,limbs],[arms,torso],[arms,arms],[legs,torso],[legs,legs]];
const ca=V(), cb=V(), sep=V();
function separate(a,b) {
  const A=a.c.wp, B=b.c.wp;
  const dx=A[0].x-B[0].x, dz=A[0].z-B[0].z, r=Math.hypot(dx,dz);
  if(r>1.5 || !r)return 0;
  let d=.435-r;
  sep.set(dx/r,0,dz/r);
  for(const [L,R] of channels)for(const [i,j,s] of L)for(const [k,l,t] of R){
    const u=i===5?a.head:A[i], v=k===5?b.head:B[k];
    const gap=segseg(u,i===5?u:A[j],v,k===5?v:B[l],ca,cb);
    if(s+t-gap<=Math.max(d,0)) continue;
    d=s+t-gap;
    // A crossed wrist should not pull two bodies closer together.
    ca.sub(cb).setY(0).normalize();
    sep.set(dx/r,0,dz/r);
    if(ca.dot(sep)>.12) sep.lerp(ca,.76).normalize();
  }
  return Math.max(d,0);
}
function makeRoom(g,side,dt) {
  const crowd=[], decay=Math.exp(-dt*12);
  for(const a of g.an.values()){
    if(!a.p.on || a.p.team!==side)continue;
    const q=a.card, pile=q?.J?.stack, u=pile?g.m.t-q.t0:0;
    // A planted reach has priority over a passing body. Once the palms
    // land the formation is rigid until the last hand is clear.
    const free=pile?1-ss(.01,.28,u)*(1-ss(pile.lift+.23,pile.lift+.50,u)):1;
    const offset=a.roomOffset??=V();
    offset.multiplyScalar(decay*free);
    const c=a.c;
    moveRig(c,offset.x,offset.z);
    crowd.push({c,free,offset,head:c.wp[5].clone()});
  }
  const n=crowd.length;
  for(const e of g.staff.L)if(e.side===side && !e.away && /^(coach|sub|aide)$/.test(e.role))
    crowd.push({c:e.c,free:0,head:e.c.wp[5].clone()});
  for(const a of crowd)a.head.y+=.10;
  function push(a,d){
    if(!a.free)return;
    const x=sep.x*d,z=sep.z*d;
    moveRig(a.c,x,z);
    a.offset.x+=x; a.offset.z+=z;
    a.head.x+=x; a.head.z+=z;
  }
  for(let pass=0;pass<5;pass++){
    let moved=false;
    for(let i=0;i<n;i++)for(let j=i+1;j<crowd.length;j++){
      const a=crowd[i],b=crowd[j],sum=a.free+b.free;
      if(!sum)continue;
      const d=separate(a,b);
      if(d<.001)continue;
      const step=Math.min(.08,d)/Math.max(1,sum);
      push(a,step*a.free);
      push(b,-step*b.free);
      moved=true;
    }
    if(!moved)break;
  }
  for(let i=0;i<n;i++){
    const a=crowd[i];
    if(a.offset.lengthSq()>1e-9)a.c.upload();
    else a.offset.set(0,0,0);
  }
}

// The approach follows a curve between plants. The match has already
// routed the players around one another, but interpolating the footwork
// can put an attacker back on a straight line through her teammate.
// Keep the same side of the crossing until their paths separate.
const links=[...limbs,[22,23,.048],[26,27,.048]];
function laneWeight(a,m) {
  const p=a.p, k=p.act.k;
  if(p.air || p.down>m.t || k==='set' || k==='blk' || k==='serve')return 0;
  if(k==='recv')return m.state==='set' || m.t-p.act.tc>.42 ? .42 : 0;
  if(a.attackRun || k==='hit'){
    if(m.hit?.p===p)return .81*ss(.032,.39,p.act.tj-m.t);
    return 1;
  }
  return k==='ready' ? .48 : 0;
}

// A stable lateral step, with the fast player yielding most of the
// space. Resolve the side early enough to take a step, not a last-frame
// shove. For a crowded pipe use the runner's approach to break a tie.
function crossing(A,B,sides,time) {
  if(A.p.team!==B.p.team || !A.moving&&!B.moving || !A.free&&!B.free)return;
  const u=A.c.wp[0], v=B.c.wp[0], x=u.x-v.x, z=u.z-v.z;
  const d=Math.hypot(x,z);
  if(d>2.15)return;
  const dx=A.p.x-B.p.x, dz=A.p.z-B.p.z, raw=Math.hypot(dx,dz)||1;
  const vx=A.p.vx-B.p.vx, vz=A.p.vz-B.p.vz;
  const runner=A.moving===B.moving ? null : A.moving ? A : B;
  const run=runner?.a.attackRun;
  const alongX=Math.abs(run ? run.dir.x : vx)>Math.abs(run ? run.dir.z : vz);
  const lateral=alongX ? dz : dx;
  const visible=alongX ? z : x;
  const setter=A.p.act.k==='set' || B.p.act.k==='set';
  const lean=run ? (runner===A?1:-1)*run.dir.x : 0;
  let aim=run && !alongX && Math.abs(lateral)<.23 && Math.abs(lean)>.05 ? lean : .62*lateral+.38*visible;
  if(!run && runner && setter && (!alongX || Math.abs(vz)>1.4)){
    const axis=alongX?'z':'x';
    const gap=A.p.goal[axis]-B.p.goal[axis];
    if(Math.abs(gap)>=.45)aim=gap;
  }
  let tx=alongX ? 0 : aim<0 ? -1 : 1;
  let tz=alongX ? aim<0 ? -1 : 1 : 0;
  if(!sides.has(A.a))sides.set(A.a,new Map());
  const mates=sides.get(A.a), prev=mates.get(B.a);
  const hold=prev?.live && time>=prev.time && time-prev.time<=.12 && d<1.70 && (!run || prev.run);
  if(hold && !(setter && dx*prev.x+dz*prev.z<-.34)){ tx=prev.x; tz=prev.z; }
  const forward=x*tx+z*tz;
  const speed2=vx*vx+vz*vz;
  const closing=-(x*vx+z*vz)>.012*(speed2+.001);
  const live=hold || (run || speed2>1.96 && closing) && d<1.52 && forward>=-.46 && Math.abs(lateral)<1.04;
  mates.set(B.a,{time,x:tx,z:tz,live:!!live,run:!!run});
  const follow=live && !(setter && !run && Math.abs(Math.abs(dx)-raw)<.15) ?
    ss(1.77,.42,Math.abs(x*tz-z*tx))*ss(1.78,.80,d) : 0;
  const step=follow*clamp((runner?.p.act.opt==='P' ? 1 : .88)-forward,0,1);
  const gap=Math.max(0,(setter && !run ? 1.04 : .84)-(x*dx+z*dz)/raw);
  const fx=step*tx+(1-follow)*gap*dx/raw, fz=step*tz+(1-follow)*gap*dz/raw;
  const r=A.free/(A.free+B.free);
  A.target.x+=r*fx; A.target.z+=r*fz;
  B.target.x-=(1-r)*fx; B.target.z-=(1-r)*fz;
  return {A,B,r,tx,tz};
}

// Save the original skeleton for ball contacts and inverse kinematics.
// Each character is uploaded only once after all the pairs are solved.
function shiftLane(o,x,z) {
  if(!x&&!z)return;
  if(!o.saved){o.a.saveReach();o.saved=true;}
  moveRig(o.c,x,z);
  o.head.x+=x; o.head.z+=z;
  o.offset.x+=x; o.offset.z+=z;
}

function clearLane({A,B,r,tx,tz}) {
  const a=A.c.wp,b=B.c.wp;
  const x=a[0].x-b[0].x, z=a[0].z-b[0].z, h=Math.hypot(x,z);
  if(h>1.5)return false;
  let d=.56-h;
  for(const [i,j,s] of links)for(const [k,l,t] of links){
    const u=i===5?A.head:a[i], v=k===5?B.head:b[k];
    const gap=segseg(u,i===5?u:a[j],v,k===5?v:b[l],ca,cb);
    d=Math.max(d,s*A.c.scale+t*B.c.scale+.028-gap);
  }
  if(d<.001)return false;
  const step=Math.min(.13,d);
  const dx=step*(h ? x/h : tx), dz=step*(h ? z/h : tz);
  shiftLane(A,r*dx,r*dz);
  shiftLane(B,-(1-r)*dx,-(1-r)*dz);
  return true;
}

// When a runner changes lane, her planted shoe stays on the same mark
// until her heel lifts. Re-bend the knee instead of moving the entire
// foot sideways with her hips. Work only on the drawing layer.
function supportFoot(o) {
  const {a,p,c,offset}=o, run=a.attackRun;
  if(!run || p.air || !a.bend || !run.steps)return;
  for(const step of run.steps){
    const {f,goal,pole}=step, leg=run.legs[f.i];
    const sole=c.wp[f.ft];
    const lift=(sole.y-a.ank)/c.scale;
    if(lift>.082 || run.weight<.56 || run.out!=null && !run.cover){
      leg.support=null;
      continue;
    }
    if(run.cover && !leg.support)continue;
    const old=leg.support??=offset.clone();
    const stop=run.cover ? 1-ss(.056,.37,run.release) : 1;
    const w=ss(.082,.012,lift)*ss(.57,.94,run.weight)*stop;
    const delta=old.clone().sub(offset).clampLength(0,.237*c.scale).multiplyScalar(w);
    if(delta.lengthSq()<1e-8)continue;
    if(!o.saved){ a.saveReach(); o.saved=true; }
    const target=sole.clone().add(delta);
    const hip=c.wp[f.th], gap=target.distanceTo(hip);
    // A planted leg can lower the heel only as far as its reach allows.
    // Preserve the height of the sole if another step is necessary.
    const limit=a.leg*.998;
    if(gap>limit){
      const height=hip.y-target.y;
      const reach=Math.sqrt(Math.max(0,limit*limit-height*height));
      delta.subVectors(target,hip).setY(0).clampLength(0,reach);
      target.x=hip.x+delta.x; target.z=hip.z+delta.z;
    }
    a.bend(f.th,f.sh,f.ft,target,null,1,{dir:pole});
    a.one(f.toe);
  }
}

function approachRoom(g,dt) {
  const m=g.m;
  const court=m.state==='pass'||m.state==='set';
  if(!court && !g.crossSides)return;
  const sides=g.crossSides??=new Map();
  const group=[],pairs=[];
  let busy=false;
  const reset=dt>.23 || m.state==='point' || m.state==='idle';
  for(const a of g.an.values()){
    const {p,c}=a, k=p.act.k;
    const free=laneWeight(a,m);
    // Never slide the serving, passing or setting hands off the ball.
    if(!p.on || reset || k==='set' || k==='blk' || k==='serve' ||
       k==='recv' && !free)a.stepRoom=null;
    if(!p.on || !court && !a.stepRoom)continue;
    const moving=court && (!!a.attackRun || k==='hit');
    busy||=moving || !!a.stepRoom;
    const o=a.approachLane??={a,offset:V(),target:V(),head:V()};
    o.p=p; o.c=c;
    o.moving=moving;
    o.free=free;
    o.saved=false;
    o.head.copy(c.wp[5]); o.head.y+=.105*c.scale;
    o.target.set(0,0,0);
    o.offset.set(0,0,0);
    group.push(o);
  }
  if(!busy){g.crossSides=null;return;}
  if(court && dt>0 && !reset)for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
    const pair=crossing(group[i],group[j],sides,m.t);
    if(pair)pairs.push(pair);
  }
  for(const o of group){
    if(!o.free&&!o.a.stepRoom)continue;
    const v=o.target, old=o.a.stepRoom||o.offset;
    const k=1-Math.exp(-dt*(v.lengthSq()>.01?18:11));
    v.sub(old).multiplyScalar(k).clampLength(0,dt*4.05).add(old).clampLength(0,.94);
    if(m.hit?.p===o.p && o.p.air && o.p.act.tc!=null)
      v.clampLength(0,.94*ss(.12,.30,o.p.act.tc-m.t));
    if(v.lengthSq()>.000001)shiftLane(o,v.x,v.z);
  }
  for(let pass=0;pass<6;pass++){
    let changed=false;
    for(const pair of pairs)if(clearLane(pair))changed=true;
    if(!changed)break;
  }
  for(const o of group){
    supportFoot(o);
    const a=o.a;
    if(o.offset.lengthSq()>1e-8)(a.stepRoom??=V()).copy(o.offset);
    else a.stepRoom=null;
    if(o.saved)o.c.upload();
  }
}


export function finishTeams(g,dt) {
  approachRoom(g,dt);
  let groups;
  for(const a of g.an.values()){
    const q=a.card;
    if(!q?.J?.stack || !q.x || !a.p.on || a.p.act.k!=="joy" || g.m.t>q.t0+q.J.T)continue;
    groups??=new Map();
    if(!groups.has(q.x)) groups.set(q.x,[]);
    groups.get(q.x).push(a);
  }
  if(g.hd?.on)g.roomUntil=g.m.t+.50;
  const bench=g.hd?.on || g.m.t<g.roomUntil;
  if(groups) for(const [x,group] of groups) {
    if(group.length===6)finishStack(g,x,group.sort((a,b)=>a.card.J.stack.layer-b.card.J.stack.layer));
    const side=group[0].p.team;
    if(!bench || side)makeRoom(g,side,dt);
  }
  if(bench)makeRoom(g,0,dt);
}

const ring = (R, a0 = 180, n = 6) => Array.from({ length: n }, (_, i) => { const a = (a0 + i * 360 / n) * D2R; return [Math.sin(a) * R, Math.cos(a) * R, 'in']; });
const glad = (i, L = ['cheer', 'laugh', 'haha', 'open', 'star', 'grin']) => L[i % L.length], faces = (i, ...t) => t.map(([u, ...m]) => [u, m[i % m.length]]);
const flip = L => L.map(([x, z, f]) => [-x, z, typeof f === 'number' ? -f : f]);

// the way of the one who runs from her team-mates: a snake over the court, measured in metres, so that those behind her never run into each other in the bends
const CHASE = [[0, 0, 'go'], [-.55, -.90, 'go'], [.55, -.95, 'go'], [-.42, -1.80, 'go'], [.48, -1.90, 'go'], [0, -2.70, 'go']];
const snake = (() => { const S = [0], X = w => .95 * Math.sin(w * 2.0); for (let i = 1; i <= 200; i++) S.push(S[i - 1] + Math.hypot(X(i * .02) - X(i * .02 - .02), .02)); return { s: w => { const q = clamp(w, 0, 3.99) / .02, i = Math.floor(q); return S[i] + (S[i + 1] - S[i]) * (q - i); }, at: s => { if (s <= 0) return [0, s]; let i = 1; while (i < 200 && S[i] < s) i++; const w = (i - 1 + (s - S[i - 1]) / Math.max(1e-6, S[i] - S[i - 1])) * .02; return [X(w), w]; } }; })();
// when she passes the hand of number i (1..5), and on which side of her it is
const LANE = [0, .62, .98, 1.34, 1.70, 2.06];
export const SCENES = {
  // hands left, hands right: she runs down the lane and claps every one of them
  five: { T: 3.8, lead: 1.1, far: 3.4, tight: .46, pos: [[0, 0, 0], [-.70, .70, 62], [.70, 1.32, -62], [-.70, 1.94, 62], [.70, 2.56, -62], [-.70, 3.18, 62]], K: { follow: 1, a: [9, -6], r: [3.5, 2.9], y: [1.52, 1.44], l: [1.22, 1.28], f: [2.5, 2.05], near: 1.05, k: 4.2, turn: 2.6 }, go: (u, i) => i ? null : u < .22 ? null : [0, u > 2.15 ? 3.55 : clamp((u - .22) * 1.72 + .42, 0, 3.9), 3.2], hit: LANE.slice(1),
    J: (i, x) => { const place = (n, a) => { const w = x.c[n].wp[0], c0 = x.c[0].wp[0]; return V(w.x + (x.C.x - w.x) * .50, a, w.z); }, hy = 1.52 * x.s; if (!i) return { k: [[0, .2, { a: A.yes, b: A.yes, pitch: 8 }], [.3, .2, { a: A.pump, b: A.pump, pitch: 4 }], [2.35, .16, { a: A.vee, b: A.vee, pitch: -7, nod: -8 }]], h: [[2.45, .26]], e: [[0, 'open'], [.5, 'haha'], [1.4, 'laugh'], [2.3, 'cheer'], [3.0, 'star']], f: (u, P, an) => { for (const n of [1, 2, 3, 4, 5]) { const w = ss(LANE[n] - .24, LANE[n] - .04, u) * (1 - ss(LANE[n] + .01, LANE[n] + .13, u)); if (w <= 0) continue; const sd = near(an, x.c[n]), at = place(n, hy), d = flat(an.c.wp[0], x.c[n].wp[0]).multiplyScalar(.75).add(V(0, 0, .65 * x.sg)).normalize(); put(P, sd, A.pump, spot(V().copy(at).addScaledVector(d, -.045).add(V(0, -.10, 0)), V(0, 1, 0).addScaledVector(d, .22), V().copy(d), out(an, sd, -.7), .06), w); } } };
      return { e: faces(i, [0, 'smile', 'open'], [LANE[i] - .1, 'yah', 'haha', 'cheer'], [2.4, 'cheer', 'laugh', 'star']), h: [[2.5 + i * .04, .14]], f: (u, P, an) => { const sd = near(an, { wp: [x.C] }), at = place(i, hy), d = flat(an.c.wp[0], x.C).multiplyScalar(.75).add(V(0, 0, -.65 * x.sg)).normalize(), S = spot(V().copy(at).addScaledVector(d, -.045).add(V(0, -.10, 0)), V(0, 1, 0).addScaledVector(d, .22), V().copy(d), out(an, sd, -.7), .06); P[sd > 0 ? 'armL' : 'armR'] = u < 2.3 ? [A.pump, S, ss(.0, .3, u)] : [S, A.up, ss(2.3, 2.5, u)]; put(P, -sd, A.hip, A.pump, ss(2.2, 2.4, u)); P.pitch = 5 * (1 - ss(2.2, 2.4, u)); } }; } },
  // everybody's hand on one pile, seen from right above; on three they all look up
  stackTop: { T: 3.7, lead: 1.4, tight: .5, pos: ring(.662), K: { cut: 1, a: [-14, 16], r: [1.0, 1.5], y: [4.7, 3.7], l: [1.05, 1.30], f: [3.0, 3.0], k: 4 },
    J: (i,x) => stackCard(i,x,false) },
  // the same pile, but the lens lies in the middle of the ring and looks up at six faces
  stackLow: { T: 3.6, lead: 1.25, tight: .5, keep: 1, pos: ring(.611), K: { cut: 1, up: 1, a: [-2, 3], r: [.06, .06], y: [.23, .30], l: [1.34, 1.34], k: 5 },
    J: (i,x) => stackCard(i,x,true) },
  // side by side, and the camera walks along the faces; each of them has her own answer when it is her turn
  row: { T: 4.4, lead: 1.1, tight: .6, pos: [[-1.70, 0, 4], [-1.02, 0, 4], [-.34, 0, 4], [.34, 0, 4], [1.02, 0, 4], [1.70, 0, 4]], K: { cut: 1, a: [26, 12], r: [1.75, 1.75], y: [1.48, 1.48], l: [1.50, 1.51], f: [1.10, 1.02], sx: [1.70, -1.70], t: [.04, .72], e: 'lin', k: 8 },
    J: (i, x) => { const n = Math.round((1.70 - x.at[i][0] * x.m) / .68), t = .06 + n * .60, Q = SIGN[x.L[i].key]; return { k: [[0, .2, { a: A.hang, b: A.hang }], [t, .20, { tilt: i % 2 ? 5 : -5, ...Q.o, w: 0, turn: 0 }], [t + .9, .3, { pitch: 0 }]], h: i ? [] : [[t + .05, .14]], e: [[0, 'smile'], [t, Q.e], [t + 1.1, glad(i)]] }; } }, // her sign, and nobody else's
  // the wave: one after the other, from the front to the back and home again
  wavechain: { T: 3.7, lead: 1.15, tight: .6, pos: [[.50, .95, -10], [.18, .28, -10], [-.14, -.39, -10], [-.46, -1.06, -10], [-.78, -1.73, -10], [-1.10, -2.40, -10]], K: { a: [17, 12], r: [4.1, 3.7], y: [1.80, 1.62], l: [1.26, 1.24], f: [2.95, 2.75], k: 3 },
    J: (i, x) => { const n = x.ord[i]; return { e: faces(i, [0, 'smile', 'open', 'grin'], [.5 + n * .12, 'cheer', 'haha', 'yah'], [2.4, 'laugh', 'star', 'wink']), f: (u, P) => { const w = Math.max(Math.pow(Math.max(0, Math.sin(clamp((u - .25 - n * .15) / .85, 0, 1) * Math.PI)), .8), Math.pow(Math.max(0, Math.sin(clamp((u - 1.75 - (5 - n) * .15) / .85, 0, 1) * Math.PI)), .8)); P.mixa = P.mixb = [A.low, A.open, w]; P.drop = .13 * (1 - w); P.pitch = 13 * (1 - w) - 7 * w; P.nod = -12 * w; } }; } },
  // an arrow with the scorer at its tip: fist, fist, and all of them point at you
  vee: { T: 3.5, tight: .7, pos: [[0, .35, 0], [-.52, -.50, 4], [.52, -.50, -4], [-.92, -1.40, 6], [.92, -1.40, -6], [.10, -1.55, 0]], K: { a: [-16, 6], r: [4.0, 3.6], y: [1.25, 1.55], l: [1.30, 1.24], f: [2.9, 2.6], o: [.05, 0], k: 3 },
    J: i => ({ k: [[0, .2, { a: A.yes, b: A.hip, drop: .08, pitch: 8 }], [.45, .12, { a: A.up, drop: 0, pitch: -5, nod: -8 }], [.95, .13, { a: A.yes, drop: .08, pitch: 8, nod: 0 }], [1.25, .12, { a: A.up, drop: 0, pitch: -5, nod: -8 }], [1.9, .15, { a: A.you, pitch: 5, nod: 0, fore: i ? 0 : .12 }]], h: i ? [] : [[1.27, .12]], e: faces(i, [0, 'burn', 'bold', 'grit'], [.42, 'roar', 'yah', 'kiai'], [1.9, 'bold', 'wink', 'grin'], [2.7, 'grin', 'laugh', 'smirk']) }) },
  // the picture for the poster: everybody finds her own pose and holds it
  squad: { T: 3.8, lead: 1.0, tight: .62, pos: [[.10, 0, 0], [-.62, -.36, 14], [.76, -.46, -14], [-.26, -1.14, 4], [.48, -1.24, -4], [-.31, .62, 10]], K: { a: [16, -8], r: [4.0, 3.6], y: [1.05, 1.30], l: [1.16, 1.14], f: [2.85, 2.6], o: [-.05, .02], k: 2.8 },
    J: (i, x) => { const j = x.slot[i], Q = { ...SIGN[x.L[i].key].o, drop: 0, ...[{ nod: -4 }, { roll: 5 }, { roll: -5 }, {}, { pitch: 5 }, { kneel: 1, nod: -8 }][j] }, t = .10 + [5, 3, 4, 1, 2, 0][j] * .14; return { k: [[t, .16, Q]], e: faces(i, [0, 'grit', 'focus'], [t, 'bold', 'cocky', 'proud'], [2.2, 'smirk', 'burn', 'grin']), f: (u, P) => { P.drop = (P.drop || 0) + .02 * bump(u, t + .1, t + .5); } }; } },
  // round and round the scorer
  carousel: { T: 3.8, tight: .7, pos: [[0, 0, 0], ...ring(1.15, 36, 5).map(q => [q[0], q[1], 'go'])], K: { a: [-26, 30], r: [3.0, 2.8], y: [3.0, 2.3], l: [1.02, 1.12], f: [3.3, 2.9], k: 3.2, turn: 2.2 }, go: (u, i, x) => { if (!i || u > 3.0) return i ? null : undefined; const a = (36 + (i - 1) * 72) * D2R + 2.2 * u + .62; return [Math.sin(a) * 1.22, Math.cos(a) * 1.22, 3.4]; },
    J: i => i ? ({ e: faces(i, [0, 'haha', 'laugh', 'open'], [1.6, 'cheer', 'haha', 'star']), f: (u, P) => { P.mixa = [A.pump, A.up, .5 + .5 * S1(u, 1.5, i * .2)]; P.mixb = [A.pump, A.up, .5 - .5 * S1(u, 1.5, i * .2)]; } }) : ({ k: [[0, .3, { a: A.vee, b: A.vee, pitch: -8, nod: -14 }], [2.5, .2, { a: A.wide, b: A.wide, nod: -4 }]], e: [[0, 'oh'], [.6, 'haha'], [2.0, 'laugh']], f: (u, P) => { P.tw = 26 * Math.sin(u * 2.4); P.turn = 22 * Math.sin(u * 2.4); } }) },
  // well done: a hand in her hair, and she does not know where to look
  pat: { T: 3.7, lead: 1.0, tight: .46, pos: [[0, 0, 0], [.475, -.03, -52], [-.62, -.16, 40], [-.78, -.98, 14], [.80, -.95, -14], [.06, -1.05, 0]], K: { a: [-15, -22, -28], r: [2.5, 2.0], y: [1.57, 2.27, 1.92], l: [1.50, 1.55], f: [1.28, .86], k: 2.8 },
    J: (i, x) => x.slot[i] === 0 ? reaction(x) : x.slot[i] === 1 ? ({
      e: [[0,'haha'], [1.4,'grin'], [2.4,reply[x.L?.[0].key]==='push'?'oh':'wink'],[3.05,'laugh']],
      f: (u,P,an) => {
        const sd = -x.m;
        x.answer=reply[x.L?.[0].key];
        P.pat = { c: x.c[0], side: x.m, sd, u, x };
        put(P,sd,A.lifth,stroke(an,P.pat),ss(.02,.4,u)*(1-ss(2.35,2.78,u)));
        if (x.answer==='push' && u>2.25) {
          const reach=ss(2.25,2.54,u)*(1-ss(2.99,3.38,u));
          put(P,sd,u<2.54?stroke(an,P.pat):A.lifth,parry(x,u,true),reach);
          P.tilt=x.m*9*bump(u,2.67,3.4);
        }
        put(P,-sd,A.hip,A.hip,1);
        P.pitch = 7;
        const lean = ss(0,.33,u) * (1-ss(2.40,2.86,u));
        P.ahead = .092 * lean;
        P.shift = sd * .063 * lean;
      }
    })
      : x.slot[i] === 2 ? ({ e: [[0, 'laugh'], [1.7, 'haha']], f: (u, P, an) => { const c = x.c[0], sd = near(an, c); put(P, sd, A.pump, onShoulder(an, sd, c, -x.m, .03 * Math.abs(S1(u, 1.7))), ss(.05, .4, u)); put(P, -sd, A.hang, A.pump, ss(.3, .6, u)); } }) : ({ e: faces(i, [0, 'haha', 'laugh', 'star'], [1.8, 'laugh', 'warm', 'grin']), f: (u, P) => { P.mixa = P.mixb = [A.clapo, A.clapf, Math.pow(Math.abs(Math.cos(u * Math.PI * 2.2 + i)), 6)]; } }) },
  // up they go, shoulder against shoulder
  bump: { T: 3.5, tight: .46, pos: [[-.50, .10, 26], [.50, .10, -26], [-.80, -.98, 12], [.80, -.98, -12], [-.04, -1.20, 0], [.30, -2.0, 0]], K: { a: [10, -6], r: [3.6, 3.2], y: [1.15, 1.40], l: [1.32, 1.24], f: [2.75, 2.5], k: 3 }, beat: [.78],
    J: (i, x) => x.slot[i] < 2 ? (() => { const sg = x.slot[i] ? -1 : 1; return { k: [[0, .3, { a: A.pump, b: A.pump, drop: .16, pitch: 10 }], [.50, .12, { drop: 0, pitch: -3 }], [1.05, .2, { drop: .04 }], [1.05, .2, { drop: .04 }]], h: [[.52, .36]], e: faces(i, [0, 'grit', 'bold'], [.55, 'kiai', 'yah'], [1.1, 'haha', 'laugh'], [2.4, 'roar', 'cheer']), f: (u, P) => { P.shift = sg * x.m * (.270 * ss(.50, .78, u) - .180 * ss(.78, 1.25, u)); P.roll = -sg * x.m * 9 * bump(u, .60, .98); const in_ = sg * x.m; put(P, in_, A.tuck, u > 2.3 ? A.yes : A.tuck, ss(2.3, 2.5, u)); if (u < 1.45) put(P, -in_, A.pump, A.up, ss(.5, .62, u) * (1 - ss(1.0, 1.2, u))); else put(P, -in_, A.pump, A.up, ss(1.45, 1.62, u)); } }; })() : ({ e: faces(i, [0, 'oh', 'open'], [.8, 'yah', 'cheer', 'haha'], [2, 'laugh', 'star']), h: [[.85 + i * .05, .14], [1.5 + i * .05, .10]], f: (u, P) => { P.mixa = P.mixb = [A.pump, A.up, ss(.7, .9, u) * (.6 + .4 * S1(u, 1.6, i * .2))]; } }) },
  // back to back, arms folded: nothing gets past these two
  backs: { T: 3.7, tight: .46, pos: [[-.27, .10, -52], [.27, .02, 52], [-.98, -.92, 16], [.98, -.92, -16], [-.34, -1.30, 4], [.42, -1.42, -4]], K: { a: [30, -22], r: [2.9, 2.5], y: [1.12, 1.36], l: [1.21, 1.20], f: [2.6, 2.35], o: [.04, 0], k: 2.8 },
    J: (i, x) => { const j = x.slot[i]; if (j < 2) { const sg = (j ? -1 : 1) * x.m; return { k: [[0, .3, { a: A.crossA, b: A.crossB, pitch: -3 }], [.55, .3, { turn: 34 * sg, nod: -3 }], [2.3, .2, { tilt: 7 * sg }]], e: faces(i, [0, 'cool', 'glare'], [.8, 'cocky', 'smirk'], [2.3, 'wink', 'grin']) }; } return { k: [[0, .3, { a: [A.hip, A.crossA, A.hip, A.crossA][j - 2], b: [A.hip, A.crossB, A.hip, A.crossB][j - 2], nod: -5, tilt: j % 2 ? 6 : -6 }]], e: faces(i, [0, 'bold', 'proud'], [1.6, 'smug', 'cocky', 'grin']) }; } },
  // the winner by knockout: a team-mate holds up her arm
  winner: { T: 3.6, tight: .5, pos: [[-.12, .10, 0], [.44, .02, -14], [-.74, -.62, 20], [.98, -.80, -18], [-.30, -1.15, 6], [.42, -1.25, -4]], K: { a: [-18, 4], r: [3.0, 2.3], y: [1.00, 1.30], l: [1.30, 1.26], f: [2.8, 2.5], sx: [.10, .17], k: 2.7 },
    J: (i, x) => x.slot[i] === 0 ? ({ e: [[0, 'oh'], [.7, 'laugh'], [1.7, 'roar'], [2.6, 'star']], f: (u, P, an) => { const sd = near(an, x.c[x.who[1]]); put(P, sd, A.hang, A.up, ss(.25, .55, u)); if (sd > 0) P.armL[1] = A.up; const k = .025 * S1(u, 2.1) * (u > .8 ? 1 : 0); P[(an.left ? 1 : -1) === sd ? 'lifta' : 'liftb'] = k; put(P, -sd, A.hang, u > 1.6 ? A.yes : A.hip, ss(.2, .5, u)); P.nod = -5; } })
      : x.slot[i] === 1 ? ({ e: [[0, 'yah'], [1.2, 'haha'], [2.4, 'proud']], f: (u, P, an) => { const c = x.c[0], sd = near(an, c), h = sd > 0 ? 15 : 8, wr = V().copy(c.wp[h]).lerp(c.wp[h + 1], .70), d = flat(mine(an, sd), wr), at = V().copy(wr).addScaledVector(d, -.062).add(V(0, -.055, 0)); put(P, sd, A.pump, spot(at, V(0, .86, 0).addScaledVector(d, .30), V().copy(d), out(an, sd, -.7), .85), ss(.02, .3, u)); put(P, -sd, A.hang, A.you, ss(.7, .95, u)); P.tilt = 4; } })
      : ({ e: faces(i, [0, 'cheer', 'laugh'], [1.6, 'haha', 'star', 'yah']), h: i % 2 ? [[.9, .10], [1.6, .10]] : [], f: (u, P) => { P.mixa = P.mixb = i % 2 ? [A.pump, A.up, .5 + .5 * S1(u, 1.3)] : [A.clapo, A.clapf, Math.pow(Math.abs(Math.cos(u * Math.PI * 2.3)), 6)]; } }) },
  // like actors after the last act: down together, and up with a big wave
  bowall: { T: 3.7, lead: 1.0, tight: .7, pos: [[0, .10, 0], [-.80, .02, 5], [.80, .02, -5], [-.42, -.95, 3], [.42, -.95, -3], [-1.20, -.98, 8]], K: { a: [8, -8], r: [4.2, 3.6], y: [2.05, 1.50], l: [1.05, 1.18], f: [2.9, 2.5], k: 3 },
    J: i => ({ k: [[0, .2, { a: A.hang, b: A.hang, pitch: -3 }], [.35 + (i % 3) * .02, .40, { pitch: 28, hinge: 40, nod: 6 }], [1.55, .42, { pitch: -4, hinge: 0, nod: -6 }], [1.85, .2, { a: A.open, b: i % 2 ? A.open : A.hip }]], e: faces(i, [0, 'calm', 'proud'], [1.5, 'star', 'laugh', 'open'], [2.4, 'haha', 'wink', 'warm']), f: (u, P) => { if (u > 2.0) { P.wag = 22 * S1(u, 1.7, i * .1); P.roll = 3 * S1(u, .85, i * .1); } } }) },
  // she stands in the middle and lets it rain
  applause: { T: 3.7, tight: .7, pos: [[0, .15, 0], [-.88, -.02, 'in'], [.88, -.02, 'in'], [-.62, -.86, 'in'], [.62, -.86, 'in'], [0, -1.25, 'in']], K: { a: [-40, 18], r: [3.5, 3.1], y: [1.66, 1.46], l: [1.20, 1.20], f: [2.7, 2.35], k: 2.8 },
    J: i => i ? ({ e: faces(i, [0, 'laugh', 'haha', 'star'], [1.8, 'cheer', 'warm', 'grin']), f: (u, P) => { const r = 1.9 + i * .13; P.mixa = P.mixb = i % 2 ? [A.clapo, A.clapf, Math.pow(Math.abs(Math.cos(u * Math.PI * r)), 6)] : [A.clapw, A.clap, Math.pow(Math.abs(Math.cos(u * Math.PI * r * .8)), 6)]; P.drop = .025 * Math.abs(S1(u, r / 2)); } }) : ({ k: [[0, .4, { a: A.royal, b: A.hip, nod: -5 }], [1.6, .35, { a: A.give, b: A.hip, pitch: 14, nod: 6 }], [2.5, .3, { a: A.vee, b: A.vee, pitch: -7, nod: -8 }]], e: [[0, 'shy'], [.8, 'smug'], [1.6, 'proud'], [2.5, 'star']], f: (u, P) => { if (u < 1.6) P.wag = 13 * S1(u, .9); } }) },
  // one, two, everybody off the floor
  jumpall: { T: 3.7, tight: .72, slow: [.74, .30, .55], pos: [[0, .25, 0], [-.82, -.30, 8], [.82, -.30, -8], [-.48, -1.15, 4], [.48, -1.15, -4], [0, -2.0, 0]], K: { a: [-10, 6], r: [3.6, 3.4], y: [1.00, 1.15], l: [1.42, 1.26], f: [3.05, 2.65], o: [.04, 0], k: 3.4 },
    J: i => ({ k: [[0, .25, { a: A.yes, b: A.yes, drop: .24, pitch: 18 }], [.50, .12, { a: i % 3 === 1 ? A.vee : i % 3 === 2 ? A.veef : A.up, b: i % 3 === 1 ? A.vee : i % 3 === 2 ? A.veef : A.open, drop: 0, pitch: -7, nod: -10 }], [1.55, .2, { a: A.pump, b: A.pump, drop: .10, pitch: 6, nod: 0 }], [1.95, .12, { a: A.up, b: A.up, drop: 0, pitch: -5, nod: -8 }]], h: [[.52, i ? .40 : .48], [1.97 + i * .03, .20]], ...(i % 3 === 0 ? { star: [.56, .50] } : {}), e: faces(i, [0, 'grit', 'bold'], [.5, 'yah', 'roar', 'cheer'], [1.4, 'laugh', 'haha', 'star']) }) },
  // a fist to the left, a fist to the right
  knuckles: { T: 3.6, tight: .54, pos: [[0, .05, 0], [-.66, .12, 46], [.66, .12, -46], [-.36, -.98, 6], [.36, -.98, -6], [0, -1.66, 0]], K: { a: [-8, 5], r: [3.8, 3.4], y: [1.32, 1.44], l: [1.20, 1.22], f: [2.95, 2.55], k: 3 }, beat: [.58, 1.02],
    J: (i, x) => { const j = x.slot[i], hit = u => Math.max(bump(u, .34, .72), bump(u, .80, 1.24)); if (j > 2) return { e: faces(i, [0, 'smile', 'open'], [.6, 'cheer', 'haha', 'laugh'], [2, 'star', 'laugh']), h: [[1.4 + i * .06, .12], [2.1 + i * .06, .12]], f: (u, P) => { P.mixa = P.mixb = [A.pump, A.up, ss(1.2, 1.4, u) * (.5 + .5 * S1(u, 1.4, i * .2))]; } }; const meet = c => { const a = x.c[0].wp[3], b = c.wp[3]; return V((a.x + b.x) / 2, (a.y + b.y) / 2 + .03, (a.z + b.z) / 2 + .25 * x.sg); };
      const arm = (P, an, sd, other, u) => { const at = meet(j ? an.c : other), dir = flat(mine(an, sd), at), H = fist(at, dir, an, sd); P[sd > 0 ? 'armL' : 'armR'] = u < 1.30 ? [A.pump, H, hit(u)] : [A.pump, A.open, ss(1.30, 1.50, u) * (1 - ss(2.2, 2.45, u))]; }; return { k: [[2.2, .2, { pitch: 4 }]], e: faces(i, [0, 'bold', 'grin'], [.5, 'yah', 'roar'], [1.3, 'haha', 'laugh'], [2.4, 'wink', 'star']), f: (u, P, an) => { if (!j) { arm(P, an, 1, x.c[x.who[x.m > 0 ? 2 : 1]], u); arm(P, an, -1, x.c[x.who[x.m > 0 ? 1 : 2]], u); } else { const sd = near(an, x.c[0]); arm(P, an, sd, null, u); put(P, -sd, A.hip, A.hip, 1); P.turn = 0; } P.drop = .05 * hit(u); } }; } },
  // one behind the other, and the whole line circles like a wheel
  train: { T: 4.0, lead: 1.15, tight: .5, pos: [[0, 1.25, 0], [0, .67, 0], [0, .09, 0], [0, -.49, 0], [0, -1.07, 0], [0, -1.65, 0]], K: { a: [7, -5], r: [3.6, 3.1], y: [1.58, 1.50], l: [1.24, 1.26], f: [2.45, 2.2], sz: [1.0, 1.0], k: 3 },
    J: (i, x) => { const n = x.ord[i]; return { e: faces(i, [0, 'bold', 'grin', 'open'], [1.5, 'haha', 'laugh', 'wink'], [2.8, 'star', 'yah', 'cheer']), f: (u, P) => { const w = ss(.1, .5, u) * (1 - ss(3.0, 3.3, u)), a = (u * .82 - n * .115) * TAU, k = u > 3.05 ? ss(3.05, 3.25, u) : 0; P.shift = w * .27 * Math.sin(a) + k * (n % 2 ? 1 : -1) * .10 * n; P.drop = w * .11 * (1 + Math.cos(a)); P.roll = -w * 9 * Math.sin(a); P.tilt = w * 6 * Math.sin(a); P.mixa = [A.roll, n % 2 ? A.up : A.hip, k]; P.mixb = [A.roll, n % 2 ? A.hip : A.up, k]; P.rolla = [Math.sin(a * 2) * .06, Math.cos(a * 2) * .06]; P.rollb = [-Math.sin(a * 2) * .06, -Math.cos(a * 2) * .06]; if (k > 0) for (const q of [P.rolla, P.rollb]) { q[0] *= 1 - k; q[1] *= 1 - k; } } }; } },
  // through the gate of hands
  arch: { T: 3.9, lead: 1.25, tight: .40, pos: [[0, -2.35, 0], [-.56, -.02, 90], [.56, -.02, -90], [-.56, -1.02, 90], [.56, -1.02, -90], [-1.02, 1.0, 30]], K: { a: [12, 3], r: [4.0, 3.0], y: [1.28, 1.30], l: [1.20, 1.24], f: [2.7, 2.1], sz: [0, .75], t: [.1, .75], k: 3 }, go: (u, i) => i ? null : u < .30 ? null : [0, 1.05, 3.3],
    J: (i, x) => { const j = x.slot[i]; if (!j) return { k: [[0, .2, { a: A.yes, b: A.yes, pitch: 10 }], [.30, .25, { drop: .27, pitch: 26, nod: -20 }], [1.55, .16, { a: A.vee, b: A.vee, drop: 0, pitch: -6, nod: -8 }]], h: [[1.72, .26]], e: [[0, 'open'], [.4, 'haha'], [1.6, 'cheer'], [2.7, 'laugh']] }; if (j === 5) return { e: [[0, 'laugh'], [1.6, 'yah']], f: (u, P) => { P.mixa = P.mixb = [A.clapo, A.clapf, Math.pow(Math.abs(Math.cos(u * Math.PI * 2.2)), 6)]; } };
      const mate = [0, 2, 1, 4, 3][j]; return { e: faces(i, [0, 'smile', 'open'], [.7, 'laugh', 'haha', 'star'], [2, 'cheer', 'yah']), f: (u, P, an) => { const q = x.c[x.who[mate]], me = an.c, d = flat(me.wp[0], q.wp[0]), mid = V().copy(me.wp[3]).add(q.wp[3]).multiplyScalar(.5), r = V(-d.z, 0, d.x), k = u < 2.0 ? ss(0, .3, u) : 1 - ss(2.0, 2.25, u); for (const sd of [1, -1]) { const s0 = mine(an, sd), side = Math.sign((s0.x - me.wp[3].x) * r.x + (s0.z - me.wp[3].z) * r.z) || 1, at = V(mid.x, mid.y + .52 * x.s, mid.z).addScaledVector(r, side * .13).addScaledVector(d, -.03).add(V(0, -.10, 0)); put(P, sd, A.pump, spot(at, V(0, .85, 0).addScaledVector(d, .55), V().copy(d), out(an, sd, -.4), .06), k); if (u > 2.0) P[sd > 0 ? 'armL' : 'armR'][0] = sd > 0 ? A.up : A.pump; } } }; } },
  // ladies and gentlemen: her!
  present: { T: 3.7, lead: 1.0, tight: .7, pos: [[0, -.15, 0], [-.68, .42, 34], [.68, .42, -34], [-.80, -.62, 30], [.80, -.62, -30], [0, -1.30, 0]], K: { cut: 1, a: [-10, 5], r: [1.9, 4.3], y: [1.50, 1.45], l: [1.42, 1.08], f: [1.05, 3.05], t: [.10, .50], k: 5 },
    J: (i, x) => { const j = x.slot[i]; if (!j) return { k: [[0, .25, { a: A.crossA, b: A.crossB, nod: 8 }], [.80, .16, { a: A.vee, b: A.vee, nod: -9, pitch: -7 }], [2.2, .22, { nod: -3, pitch: -3, ...SIGN[x.L[0].key].o }]], h: [[.82, .20]], e: [[0, 'smug'], [.8, 'yah'], [1.6, 'star'], [2.2, SIGN[x.L[0].key].e]] }; if (j === 5) return { k: [[0, .2, { a: A.pump, b: A.pump }], [.85, .15, { a: A.open, b: A.open, nod: -8 }]], h: [[.95, .16], [1.6, .12]], e: [[0, 'smile'], [.8, 'cheer']] };
      const right = x.at[i][0] > 0; return { k: [[0, .3, { drop: j < 3 ? .30 : .10, pitch: 6 }], [j < 3 ? .0 : .1, .3, j < 3 ? { kneel: .92, drop: 0 } : {}]], e: faces(i, [0, 'smile', 'open'], [.8, 'star', 'haha', 'laugh'], [2.2, 'warm', 'grin', 'cheer']), f: (u, P, an) => { const own = an.left, up = ss(.55 + j * .05, .80 + j * .05, u), w = .02 * S1(u, 1.5, j * .2); P.mixa = [A.low, A.both, up]; P.mixb = [A.low, A.both, up]; P.lifta = P.liftb = up * (.10 + w); P.turn = (right ? 1 : -1) * 0; P.nod = -10 * up; } }; } },
  // they have practised this one
  dance: { T: 4.0, tight: .72, pos: [[0, .45, 0], [-.70, -.35, 0], [.70, -.35, 0], [-.50, -1.30, 0], [.50, -1.30, 0], [0, -2.10, 0]], K: { a: [-18, 14], r: [4.1, 3.6], y: [1.30, 1.36], l: [1.16, 1.18], f: [2.75, 2.45], k: 2.8 },
    J: i => ({ e: faces(i, [0, 'open', 'cool', 'grin'], [1.3, 'haha', 'wink', 'laugh'], [2.7, 'star', 'cheer', 'yah']), h: [[3.02, .18]], f: (u, P) => { const b = u * 2.1, k = Math.floor(b), q = ss(0, .42, b - k), D = [[A.up, A.hip, 9, .02], [A.hip, A.up, -9, .02], [A.clapf, A.clapf, 0, .10], [A.wing, A.wing, 0, .02], [A.pump, A.up, -7, .05], [A.up, A.pump, 7, .05], [A.vee, A.vee, 0, 0], [A.vee, A.vee, 0, 0]], a = D[Math.min(7, k)], z = D[Math.max(0, Math.min(7, k - 1))]; P.mixa = [z[0], a[0], k ? q : 1]; P.mixb = [z[1], a[1], k ? q : 1]; P.roll = z[2] + (a[2] - z[2]) * q; P.shift = .006 * P.roll; P.drop = a[3] + .05 * Math.sin(Math.PI * q); P.tilt = -.6 * P.roll; } }) },
  // both hands, high up, in the air
  highten: { T: 3.5, lead: 1.0, tight: .5, pos: [[-.47, .10, 78], [.47, .10, -78], [-.84, -.92, 14], [.84, -.92, -14], [-.10, -1.22, 0], [.24, -2.0, 0]], K: { a: [-9, 7], r: [3.7, 3.2], y: [1.38, 1.52], l: [1.44, 1.34], f: [2.8, 2.35], k: 3 }, beat: [.76],
    J: (i, x) => { const j = x.slot[i]; if (j > 1) return { e: faces(i, [0, 'open', 'smile'], [.8, 'cheer', 'yah', 'haha'], [2.1, 'laugh', 'star']), h: [[1.0 + i * .05, .14], [1.7 + i * .05, .10]], f: (u, P) => { P.mixa = P.mixb = [A.pump, A.up, ss(.7, .9, u) * (.6 + .4 * S1(u, 1.5, i * .2))]; } }; const q = () => x.c[x.who[1 - j]], sg = (j ? -1 : 1) * x.m;
      return { k: [[0, .3, { drop: .18, pitch: 12, a: A.yes, b: A.yes }], [.46, .12, { drop: 0, pitch: -3 }], [1.35, .2, { drop: .02 }], [1.6, .16, { a: A.yes, b: A.yes, pitch: 9, drop: .08 }], [2.3, .2, { a: A.up, b: A.hip, pitch: -4, drop: 0, turn: -46 * sg }]], h: [[.48, .34]], e: faces(i, [0, 'grit', 'bold'], [.5, 'yah', 'cheer'], [1.2, 'haha', 'laugh'], [2.3, 'star', 'wink']), f: (u, P, an) => { P.ahead = .205 * ss(.46, .74, u) * (1 - ss(.95, 1.35, u)); const c = q(), me = an.c, d = flat(me.wp[0], c.wp[0]), r = V(-d.z, 0, d.x), w = ss(.40, .74, u) * (1 - ss(1.02, 1.3, u)); if (w > 0) { const m = V().copy(me.wp[3]).add(c.wp[3]).multiplyScalar(.5); for (const sd of [1, -1]) { const s0 = mine(an, sd), side = Math.sign((s0.x - me.wp[3].x) * r.x + (s0.z - me.wp[3].z) * r.z) || 1, at = V(m.x, m.y + .50 * x.s, m.z).addScaledVector(r, side * .15); put(P, sd, u < .9 ? A.pump : A.yes, palm(at, d, an, sd), w); } } } }; } },
  // attention: all hands to the forehead, and somebody cannot keep a straight face
  saluteall: { T: 3.5, lead: 1.15, tight: .62, pos: [[-.34, .80, 6], [-.15, .15, 6], [.06, -.50, 6], [.29, -1.15, 6], [.54, -1.80, 6], [.82, -2.45, 6]], K: { a: [5, -9], r: [4.0, 3.6], y: [1.10, 1.52], l: [1.22, 1.22], f: [2.9, 2.6], o: [-.05, 0], k: 3 },
    J: (i, x) => { const n = x.ord[i], t = .25 + n * .07; return { k: [[0, .2, { a: A.hang, b: A.hang, pitch: -3, nod: -3 }], [t, .13, { a: A.salute }], [1.75, .14, { a: n ? A.hang : A.you, tilt: n ? 0 : -8 }], [2.2, .2, { a: A.up, b: n % 2 ? A.up : A.hip, pitch: -5, nod: -8 }]], h: [[2.22 + n * .04, .16]], e: [[0, 'calm'], [t, n === 2 ? 'grit' : 'bold'], [1.3, n === 2 ? 'tongue' : n ? 'glare' : 'bold'], [1.75, n ? 'grin' : 'wink'], [2.2, glad(i)]] }; } },
  // arms around each other, and the ring goes round
  mosh: { T: 3.8, lead: 1.55, tight: .60, pos: ring(.72), K: { cut: 1, a: [-24, 26], r: [2.9, 2.7], y: [3.35, 2.95], l: [1.10, 1.14], f: [3.1, 2.8], k: 3 }, go: (u, i, x) => { const a = (180 + x.slot[i] * 60) * D2R + .75 * ss(.4, 3.2, u) * 2.2; return [Math.sin(a) * .72, Math.cos(a) * .72, 2.2, 'in']; },
    J: (i, x) => ({ h: [.55, .98, 1.41, 1.84, 2.27, 2.70].map(t => [t, .13]), e: faces(i, [0, 'haha', 'laugh', 'open'], [1.3, 'cheer', 'yah', 'laugh'], [2.6, 'star', 'haha']), k: [[0, .3, { pitch: 10, nod: 6 }], [2.9, .2, { pitch: 2, nod: -12 }]], f: (u, P, an) => { const n = x.slot[i], l = x.c[x.who[(n + 5) % 6]], r = x.c[x.who[(n + 1) % 6]], a = x.m > 0 ? l : r, b = a === l ? r : l, k = ss(.20, .60, u) * (1 - ss(2.95, 3.2, u)); if (!a || !b) return; put(P, 1, u > 2.9 ? A.up : A.wing, onShoulder(an, 1, a, near({ c: a, yaw: Math.atan2(x.C.x - a.wp[0].x, x.C.z - a.wp[0].z) }, an.c)), k); put(P, -1, u > 2.9 ? A.pump : A.wing, onBack(an, -1, b), k); } }) },
  // catch her!
  chase: { T: 4.0, lead: .8, far: 2.9, tight: .92, pos: CHASE, K: { follow: 1, a: [-12, 12], r: [3.9, 3.4], y: [1.55, 1.42], l: [1.10, 1.16], f: [2.95, 2.55], k: 4, turn: 2.6 }, go: (u, i) => { if (u > 3.0) return null; const s = snake.s(u) - i * .92, [x, z] = CHASE[i]; return i && s < z + .25 ? [x, z, 3.4] : [...snake.at(s), 3.6]; },
    J: i => i ? ({ e: faces(i, [0, 'yah', 'haha', 'laugh'], [1.8, 'laugh', 'cheer', 'haha'], [3, 'laugh', 'huff', 'star']), f: (u, P) => { const w = u < 3 ? 1 : 0; P.mixa = [A.pump, A.both, w * (.5 + .5 * S1(u, 1.7, i * .27))]; P.mixb = [A.pump, A.both, w * (.5 - .5 * S1(u, 1.7, i * .27))]; if (w) P.lifta = P.liftb = .10; } }) : ({ k: [[0, .2, { a: A.pump, b: A.pump, pitch: 6 }], [.9, .25, { a: A.vee, b: A.vee, pitch: 2, nod: -8 }], [2.0, .25, { a: A.pump, b: A.open }], [3.0, .2, { a: A.vee, b: A.vee, pitch: -7, nod: -6 }]], e: [[0, 'hurry'], [.8, 'haha'], [2, 'laugh'], [3, 'star']], f: (u, P) => { if (u < 3) P.turn = 26 * S1(u, .45); } }) },
};
export const mirror = L => flip(L);
