// First contact straying into the tape. A player may contest only a ball in
// the plane of the net. A ball already across belongs to the other team.
import { BALL_R, G, HALF_W, NET } from './config.js';

const bound = (v,a,b) => Math.max(a,Math.min(b,v));
const busy = new Set(['slide','dive','roll','sit','lunge','pancake']);
const cost = (p,x,d) => Math.hypot(p.x-x,p.dd()-d)/p.spd + .11;
function front(m,i,x,T,exclude) {
  return m.court(i).filter(p => p!==exclude && p.on && p.role!=='L' &&
    (p.front || m.street && p.isFront) && !p.air && p.down<=m.t &&
    p.act.k!=='recv' && cost(p,x,.37)<T-.40)
    .sort((a,b)=>cost(a,x,.37)-cost(b,x,.37))[0];
}
function clear(m) {
  m.dig=m.setPlan=m.lean=m.cv=m.blk=m.hit=m.sel=m.beat=m.offBlock=null;
  m.chain={r:0,s:0,j:0}; m.soul=[0,0,0]; m.ball.tier=0;
  m.state='set'; m.touches=0;
  for(const k of ['ball','choose','appr','hit','jump','fake','setjump'])m.cancel(k);
}

// Keep the simulation RNG for serves, routine receives and old replay
// fixtures independent of the draw for an off-balance first touch.
export function tightPass(m,i,passer,pos,q,Path) {
  if (m.opt.tightNet===false || m.lesson || m.drill || m.opt.drill || q>=.61 || pos.z*passer.s<=.25) return false;
  const r=m.scrambles, poor=busy.has(passer.act.how)||passer.down>m.t;
  const chance=q<.40 ? .58 : q<.50 ? (poor?.43:.28) : poor ? .105 : 0;
  if(!chance || !r.chance(chance))return false;
  const T=r.range(1,1.26), th=m.t+T, x=bound(pos.x*.58+r.range(-1.46,1.46),-HALF_W+.74,HALF_W-.74);
  const a=front(m,1-i,x,T), b=a&&r.chance(.50)&&front(m,i,x,T,passer);
  if(!a) {m.overpass(i,pos,passer);return true;}
  const y=b ? Math.min(a.reach+a.blkH*.79,b.reach+b.blkH*.79,NET+r.range(.25,.38)) :
    Math.min(a.reach+a.jumpH*.84,NET+r.range(.40,.58));
  const pc={x,y,z:b?0:a.s*r.range(.36,.55)};
  const path=Path.to(m.t,pos,pc,T);
  const net=path.at(m.t-pos.z/path.v0.z);
  if(m.room(passer,path)<=0 || net.y<NET+BALL_R+.018 || Math.abs(net.x)>HALF_W-BALL_R || y<NET+BALL_R+.07){
    m.overpass(i,pos,passer);return true;
  }
  clear(m);m.setPath(path);
  m.attackInfo={p:passer,kind:'over',spd:6,tier:0,serve:false,opt:'O',t:m.t};
  m.readyDefense(1-i,null);m.readyDefense(i,null);
  m.emit('overpass',{p:passer,pos,tight:true,to:a,contest:b||null,pc,th});
  if(b) contest(m,a,b,pc,th,Path);
  else finish(m,a,pc,th);
  return true;
}

function finish(m,p,pc,th) {
  const v=Math.sqrt(2*G*p.jumpH), tj=th-v/G;
  const h=m.hit={p,tj,th,pc,v,opt:'Q',jumped:false,overpass:true,slid:true,wall:''};
  m.act(p,'hit',{tj,tc:th,p:pc,opt:'Q',run:true,start:m.t,fl:.76,how:'spike',overpass:true});
  m.go(p,pc.x-p.s*(p.d.lefty?-.22:.22),pc.z+p.s*.34,p.spd*1.12,{arr:tj,face:'ball'});
  if(m.isHuman(p.team))m.setBeat('jump',p,tj-.012,1,g=>m.jumpNow(g),{miss:()=>m.idle(),last:th-.20});
  else m.at(tj,()=>{if(m.hit===h)m.jumpNow('g');},'jump');
}

function contest(m,a,b,pc,th,Path) {
  // Two real takeoffs. The human uses the same block timing and swipe
  // as elsewhere. Recheck both reaches at contact, including missed input.
  const pair=[a,b], user=pair.find(p=>m.isHuman(p.team));
  const h=m.hit={p:user===a?b:a,th,pc,opt:'Q',joust:true,slid:true};
  if(user){
    m.cv={list:[],side:0,hit:h};
    m.blk={list:[user],def:user.team,o:{pc,p:h.p},wall:''};
  }
  for(const p of pair){
    const tx=pc.x+p.s*.045, tj=th-Math.sqrt(2*p.blkH*.91/G);
    m.act(p,'blk',{x:tx,tgt:tx,tj,wait:false,joust:true,incoming:p===b});
    m.go(p,tx,p.s*.33,p.spd*1.12,{arr:tj,face:'ball'});
    function up(g){
      if(m.hit!==h || p.air || p.act.k!=='blk')return;
      const dt=Math.max(.1,th-m.t);
      m.leap(p,g);
      const aim=tx+(p===user ? (m.cv?.side||0)*.25 : 0);
      p.vx=bound((aim-p.x)/dt,-2.4,2.4);
      p.vz=p.s*bound((.33-p.dd())/dt,-2.2,1.1);
      m.wallTarget({p,side:pc.x-aim},pc,th);
      p.act.bp.z=0;
    }
    if(p===user)m.setBeat('block',p,th-.02,th-m.t,null,{aim:tj,up,joust:true,
      tip:false,brain:m.brain[1-p.team],miss:()=>{}});
    else m.at(tj,()=>up(m.scrambles.chance(m.teams[p.team].ai.smart*.65)?'p':'g'),'jump');
  }
  m.at(th,()=>{
    if(m.hit!==h)return;
    const hands=pair.map(p=>m.netReach(p.team,pc,th)).filter(read=>read&&pair.includes(read.p));
    for(const p of pair)if(!hands.some(o=>o.p===p)){
      delete p.act.bt;delete p.act.bp;delete p.act.wallHand;
      if(!p.air)m.act(p,'ready');
    }
    clear(m);
    if(!hands.length){
      m.planDefense(m.ball.path,b.team,6);return;
    }
    const both=hands.length===2;
    const strength=({p,low,side})=>p.d.blk*.47+low*1.25-Math.abs(side)*.55+
      ({p:.22,g:.10,o:0,b:-.12}[p.act.g]||0)+m.scrambles.range(-.10,.10);
    if(both && strength(hands[1])>strength(hands[0]))hands.reverse();
    const p=hands[0].p,other=hands[1]?.p||null;
    for(const read of hands){
      m.wallTarget(read,pc,th);
      read.p.act.bp.z=0;
      read.p.act.pin=both?.048:0;
      read.p.act.escape=read.p===p?-1:1;
      read.p.act.contact={t:th,pos:{...pc},result:both?'joust':'push'};
    }
    m.lastTouch=p; m.cross++;
    const end={x:bound(pc.x+m.scrambles.range(-2.1,2.1),-4.1,4.1),y:BALL_R,z:-p.s*m.scrambles.range(1.6,4.7)};
    const time=both?.048:0;
    m.emit(both?'joust':'netPush',{p,other,pos:{...pc},target:end,hold:time});
    const release=()=>{
      const path=Path.to(m.t,m.ball.path.at(m.t),end,m.scrambles.range(.62,.90));
      const speed=Math.hypot(path.v0.x,path.v0.y,path.v0.z);
      m.setPath(path);
      m.attackInfo={p,kind:both?'joust':'push',tier:0,opt:'O',t:m.t,spd:speed,serve:false};
      m.emit('netRelease',{p,other,pos:{...path.p0},speed});
      m.planDefense(path,p.team,speed,false,true);
    };
    if(!both){release();return;}
    // The ball stays in the common plane, then leaves the firmer pair
    // of hands. This is a legal simultaneous contact, not a point.
    m.setPath(Path.to(th,pc,{...pc,y:pc.y+.009},time));
    m.freeze=Math.max(m.freeze||0,.105);
    m.at(th+time,release,'ball');
  },'ball');
}

// The first save takes a player out of the pattern. Reserve the setter
// and every available approach before anyone moves to cover the hole.
export function organizeSave(m,pl) {
  const {passer,S,i,opt,tgt,ts,emergency}=pl;
  if(!passer || m.opt.tightNet===false || m.lesson || m.drill || m.opt.drill ||
    !(emergency || passer.down>m.t || passer.act.style==='dive' || passer.act.style==='sit'))return;
  const lanes=Object.values(opt).filter(o=>o.ok && o.p.on && !o.p.ghost && o.p!==passer);
  if(!lanes.length)return;
  const open=m.court(i).filter(p=>p!==passer && p!==S && p.on && !p.air && p.down<=m.t &&
    !Object.values(opt).some(o=>o.p===p));
  // Shade the gap on the inside of the digger. Keep the path under
  // the pass and the outside hitter's take-off lane clear.
  const x=bound(passer.x*.56+tgt.x*.18,-3.1,3.1);
  const d=bound(passer.dd()*.67+.4,2.8,5.3);
  const spots=[0,1,-1,2,-2].map(offset=>({x:bound(x+offset*.89,-3.5,3.5),d}))
    .filter(pt=>Math.hypot(pt.x-tgt.x,pt.d-Math.abs(tgt.z))>1.16 &&
      Math.hypot(pt.x-passer.x,pt.d-passer.dd())>1.14 &&
      lanes.every(o=>Math.hypot(pt.x-o.st.x,pt.d-Math.abs(o.st.z))>.94));
  const pair=open.flatMap(p=>spots.map(pt=>({p,...pt,
    score:cost(p,pt.x,pt.d)+Math.abs(pt.x-x)*.23}))).sort((a,b)=>a.score-b.score)[0];
  const cover=pair?.p || null;
  if(cover) {
    m.act(cover,'ready',{protect:true});
    m.go(cover,pair.x,pair.d*cover.s,cover.spd,{face:'ball',arr:ts});
  }
  // A high outside ball buys time for a fallen player to get up.
  // Leave the final choice with the setter, including human input.
  const option=lanes.find(o=>o.k===pl.suggested) ||
    lanes.sort((a,b)=>b.T-a.T || a.far-b.far)[0];
  pl.save={cover,show:option.p,spot:pair&&{x:pair.x,z:pair.d*cover.s}};
  m.emit('rescue',{p:S,passer,to:option.p,cover,spot:pl.save.spot,emergency,ts});
}

export function foldCover(m,pl,h) {
  const {cover}=pl.save||{};
  if(!pl.save || !h)return;
  const {p,pc}=h;
  if(cover && cover!==p && cover.on && !cover.air && cover.down<=m.t && cover.act.protect) {
    const x=bound(pc.x*.57,-2.85,2.85);
    const z=cover.s*bound(Math.abs(pc.z)+1.78,2.45,4.35);
    m.go(cover,x,z,cover.spd,{face:'ball',arr:h.th});
    h.cover=cover;
  } else if (m.street && pl.S!==p && pl.S!==pl.passer && pl.S.on) {
    // In triples the three players have all had a job. Let the setter
    // finish the release before folding behind the hitter for a rebound.
    const q=pl.S;
    const when=Math.max(m.t+.155, q.air ? q.air.t0+2*q.air.v/G+.02 : 0);
    if (when<h.th-.10) m.at(when,()=>{
      if(m.hit!==h || q.air || q.down>m.t || q.act.k!=='set')return;
      const x=bound(pc.x*.45-pl.passer.x*.12,-2.5,2.5);
      const z=q.s*bound(Math.abs(pc.z)+1.94,2.75,4.15);
      m.act(q,'ready',{protect:true});
      m.go(q,x,z,q.spd,{face:'ball',arr:h.th});
      h.cover=q;
      m.emit('setterCover',{p:q,passer:pl.passer,to:p,spot:{x,z},th:h.th});
    },'cov');
  }
  m.emit('rescueSet',{p:pl.S,passer:pl.passer,to:p,cover:h.cover||null,th:h.th});
}
