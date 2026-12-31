// The caller looks over first, her partner replies, and both return to play.
// All clocks and selections belong to the animation layer, never to Match.
import { ENCORE, encore } from './encore.js';

// Career and street players inherit a non-enumerable repertoire. Resolve
// the current repertoire, not the index of an alias in Object.keys().
const roster=new Map(Object.values(ENCORE).map((cards,i)=>[cards,i]));
const castIndex=key=>roster.get(ENCORE[key])??0;
const conversations=new WeakMap();
const ease=(a,b,x)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};

// Keep the eyes open to follow a teammate. The first five mouth shapes
// voice the call, the rest close the lips or soften into agreement.
const attentive=[
  {BRW_Up:[.52,.08],EYE_Surprised:.26},
  {BRW_InUp:.47,EYE_Sorrow:.11},
  {BRW_Angry:[.52,.21],EYE_Angry:.14},
  {BRW_Fun:.43,EYE_Joy:.21},
  {BRW_Up:[.07,.64],EYE_Joy:[.15,0]},
  {BRW_Close:.35,BRW_InUp:.28,EYE_Close:.12},
  {BRW_Surprised:.55,EYE_Surprised:.34},
  {BRW_Joy:.54,BRW_Up:.29,EYE_Joy:.32},
  {BRW_Angry:.41,BRW_Up:[0,.39],EYE_Surprised:.18},
  {BRW_Up:.34,BRW_Fun:.46,EYE_Close:[.02,.19]},
  {BRW_InUp:.31,BRW_Down:[.28,0],EYE_Joy:.1},
  {BRW_Close:.25,BRW_Fun:[.22,.65],EYE_Joy:[.22,.08]}
];
const words=[
  {MTH_A:.57,JAW:.52,MTH_Fun:.28},
  {MTH_E:.66,MTH_Wide:.24,MTH_Fun:.36},
  {MTH_O:.59,JAW:.22},
  {MTH_I:.56,MTH_Side:.18},
  {MTH_U:.52,MTH_A:.28,JAW:.23},
  {MTH_Fun:[.61,.23],MTH_Side:-.18},
  {MTH_Joy:.42,JAW:.16},
  {MTH_Fun:.56,MTH_Wide:.27},
  {MTH_Fun:[.18,.58],MTH_Side:.22},
  {MTH_Fun:.18,MTH_Small:.32}
];

const listening=[
  {MTH_Fun:.15}, {MTH_Fun:[.16,.30]}, {MTH_Small:.25},
  {MTH_Fun:[.25,.14]}, {MTH_Small:.16,MTH_Fun:.22}
];
export function exchangeFace(key,n,answer=false,listen=false) {
  const id=castIndex(key), i=(n*7+id)%12;
  const j=(n+Math.floor(n/12)*4+id*3)%5;
  return {...attentive[i],...(listen?listening[j]:words[j+(answer?5:0)]),CHEEK:.16+.3*id/roster.size};
}

// A coverage check uses the near hand only. Each player has ten
// possible starts and ten releases, timed to her existing rhythm. Keep
// the unused arm low and the fingers curved while listening.
const low=['chest',.238,-.260,.184,.02,-.61,.80,-.90,.13,.13,.7,-.6,-.2,'soft'];
function signal(x,y,z,out,lift,turn,shape='soft'){
  return {a:['chest',x,y,z,out,lift,.86,-.80,turn,.12,.7,-.6,-.2,shape],b:low};
}
const show=[
  signal(.304,-.094,.29,.45,.30,-.16,'read'),  // indicate a seam
  signal(.268,-.034,.25,.35,.75,-.03,'open'),
  signal(.353,-.178,.26,.54,-.19,-.54,'read'), // keep it low
  signal(.267,-.115,.29,.33,.21,-.66,'read'),
  signal(.222,-.147,.31,.15,-.12,.44),
  signal(.327,-.073,.29,.44,.06,.10,'read'),
  signal(.249,-.063,.27,.13,.53,.23),
  signal(.237,-.138,.32,.16,.25,.38,'read'),
  signal(.292,-.164,.27,.31,-.16,-.24),
  signal(.280,-.087,.26,.21,.68,.05,'open')
];
const settle=[
  signal(.235,-.24,.23,.10,-.60,.14),
  signal(.272,-.20,.26,.28,-.44,-.18),
  signal(.253,-.17,.27,.10,-.27,.10,'read'),
  signal(.222,-.22,.24,.03,-.46,.22),
  signal(.276,-.18,.23,.27,-.31,.25),
  signal(.239,-.25,.20,.04,-.69,.10),
  signal(.254,-.22,.25,.16,-.30,-.28,'read'),
  signal(.237,-.19,.26,.08,-.28,.27),
  signal(.268,-.25,.23,.20,-.48,-.11),
  signal(.230,-.20,.28,.05,-.34,.08)
];

// A reply is a nod with a small lift of the wrist. Keep the mouth
// closed while she listens, then soften it as she acknowledges the call.
const acknowledge=show.map(({a})=>{
  const hand=a.slice();
  hand[1]=.5*(hand[1]+low[1]);
  hand[2]=.42*hand[2]-.090;
  hand[4]*=.65;
  hand[5]*=.72;
  hand[13]=hand[13]==='open'?'read':'soft';
  return {a:hand,b:low};
});
function soften(face,gain) {
  for(const [key,v] of Object.entries(face)){
    const g=key==='CHEEK'?.44:gain;
    face[key]=Array.isArray(v)?v.map(x=>x*g):v*g;
  }
}

function part(p,mate,reply,kind,plan) {
  const key=p.key, id=castIndex(key);
  // A point reaction retains its existing paired hand card. Give those
  // glances their own counter so they never skip the next coverage sign.
  const series=kind==='ready'?plan.signs:plan.reactions;
  const n=series.get(key)??plan.startingBeat;
  series.set(key,(n+1)%300);
  // j visits all ten endings before repeating. Every ten turns the
  // starting position shifts by one, giving each player all 100 paths.
  const i=(id%5+7*n+Math.floor(n/10))%10, j=(id%5+3*n)%10;
  const card=ENCORE[key][i*10+j], src=encore(card);
  const pace=.86+.24*src.k[1][0];
  // x is outward in the arm rig, so mirroring does not reverse a palm.
  const side=(mate.x-p.x)*Math.cos(p.yaw)-(mate.z-p.z)*Math.sin(p.yaw)>0 ? 1 : -1;
  const first=reply?settle[j]:show[i], last=reply?acknowledge[i]:settle[j];
  const opening=exchangeFace(key,n,false,kind==='ready' && reply), finish=exchangeFace(key,n,true);
  if(kind==='ready') {
    soften(opening,reply?.65:.88);
    soften(finish,.84);
  }
  if(kind==='sad') {
    opening.BRW_InUp=.62;
    opening.EYE_Sorrow=.18;
    finish.MTH_Fun=.16;
    finish.BRW_InUp=.34;
  }
  return {mate,reply,kind,card,pace,side,first,last,opening,finish,delay:reply ? .26+.026*(id%5) : 0};
}

function free(m,p,kind) {
  if(!p.on || !ENCORE[p.key] || p.air || p.y>.012 || Math.hypot(p.vx,p.vz)>.5 ||
      (p.fell && m.t<p.down+.9)) return false;
  if(kind==='ready') return p!==m.server && ['ready','idle','blkReady'].includes(p.act.k);
  return p.act.k===kind && !p.act.star && !p.act.err && !p.err_ &&
    !m.pairs?.some(pair=>pair?.includes(p));
}

// One lateral pair per side. Prefer neighbours and give somebody else
// the next turn, even if the server simply holds the ball for a long time.
function select(m,team,kind,plan,turn,busy) {
  const list=m.players.filter(p=>p!==busy && p.team===team && free(m,p,kind));
  const pairs=[];
  for(const [i,p] of list.entries()) for(const q of list.slice(i+1)) {
    const dx=q.x-p.x,dz=q.z-p.z,dist=Math.hypot(dx,dz);
    if(dist<1.25 || dist>5.3 || Math.abs(dz)>Math.abs(dx)*.58) continue;
    const cost=dist+.77*Math.abs(dz)+(plan.last.has(p)?6:0)+(plan.last.has(q)?6:0);
    pairs.push({p,q,cost});
  }
  pairs.sort((a,b)=>a.cost-b.cost);
  if(!pairs.length) return;
  let {p,q}=pairs[turn%Math.min(pairs.filter(a=>a.cost<pairs[0].cost+1.55).length,3)];
  if((turn+team)%2) [p,q]=[q,p];
  plan.last=new Set([p,q]);
  const a=part(p,q,false,kind,plan), b=part(q,p,true,kind,plan);
  return new Map([[p,a],[q,b]]);
}

export function exchangeAt(m,p,t,busy=null) {
  if(!m?.players || !p.on || m.hold || m.over) return;
  const point=m.state==='point';
  if(!point && m.state!=='preServe' && m.state!=='serveWait') return;
  const kind=point ? (p.team===m.lastWin?'joy':'sad') : 'ready';
  if(point && (m.skip || t-m.stT<1.36 || t-m.stT>3.32)) return;
  let teams=conversations.get(m);
  if(!teams) conversations.set(m,teams=[]);
  // New matches open on a different conversation. Replays reproduce it
  // without consuming a single random value from the simulation.
  const plan=teams[p.team]??={
    signs:new Map(),reactions:new Map(),last:new Set(),
    startingBeat:(((m.opt?.seed??1)-1)>>>0)%300
  };
  const total=m.score[0]+m.score[1];
  if(plan.total!==total || plan.kind!==kind || plan.server!==m.server || t<plan.start) {
    Object.assign(plan,{total,kind,server:m.server,start:t,cycle:-1});
  }
  const pause=5.25+.14*p.team;
  const cycle=Math.floor((t-plan.start)/pause);
  const turn=total+cycle+(point?1:0)+plan.startingBeat;
  const age=t-plan.start-cycle*pause-(p.team===m.serving ? .16 : .02);
  if(plan.cycle!==cycle) {
    plan.cycle=cycle;
    plan.pair=null;
    plan.retry=0;
  }
  if(!plan.pair && age>=plan.retry && age<1.9) {
    plan.pair=select(m,p.team,kind,plan,turn,busy);
    plan.retry=age+.09;
    plan.at=age;
  }
  const e=plan.pair?.get(p);
  if(!e || busy===p || busy===e.mate || !free(m,p,kind) || !free(m,e.mate,kind)) return;
  const u=(age-plan.at-e.delay)/e.pace;
  if(u<0 || u>1.24) return;
  const glance=ease(0,.28,u)*(1-ease(.80,1.23,u));
  const answer=kind==='ready' && e.reply;
  const nod=answer?ease(.39,.58,u)*(1-ease(.60,.86,u)):ease(.23,.40,u)*(1-ease(.45,.67,u));
  const face=u<(answer?.44:e.reply?.16:.54)?e.opening:e.finish;
  return {...e,u,glance,nod,face};
}
