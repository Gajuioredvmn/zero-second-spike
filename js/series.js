// Match boundaries. A series is one match, with a separate Match simulation
// for each set. Only the closing set can settle a contract or chapter.
export const formats={1:'單局快賽',3:'三局兩勝',5:'五局三勝'};
export const formatOf=n=>n===5||n===3?n:1;
export const nextFormat=n=>n===5?1:n===3?5:3;
export const describe=n=>n===1?'單局 11 分，冠軍戰 15 分':'每局 25 分，決勝局 15 分，領先兩分勝';
export const threshold=best=>(best+1)/2;
export const deciding=s=>s.sets.length===s.best-1;
export const atEnd=s=>s.tally.some(n=>n===threshold(s.best));
export const matchBall=(s,i)=>!s||s.tally[i]===threshold(s.best)-1;
export const sides=(s,score)=>s.sets.length%2 ^ +(deciding(s)&&Math.max(...score)>=8);
export const setLabel=s=>'第 '+(s.sets.length+1)+' 局　'+s.tally.join(' – ');
export const resultLine=s=>s.sets.map(p=>p.join('–')).join('　');
const nums=['rng','fun','scrambles','routes'];
const pick=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]));
const clone=o=>JSON.parse(JSON.stringify(o));
const rotate=tm=>(7-tm.rot[0].slot)%6;
const rngSeed=()=>Math.floor(Math.random()*0x100000000)>>>0||1;
const grade=['xp','nice','blockPoints','called','road'];
const strings=['stats','streak','soul','heat','tmo','subs','rally','lastWin'];
const recall=['all','n','quiet','when','after','reads','touch','who','srv','won','lost','said','focus','fell','met'];
export const coachOrder=o=>o.fixture||o.route||o.qualifier;
const scope=(o,away)=>o.fixture?'season':o.defend?'belt':o.route?'route':o.saga?'story':'free-'+away;
export function seriesID(data,away,o){
  const slot=scope(o,away);
  const token=o.fixture?.token||o.route?.token||(o.saga?data.saga?.ch:0);
  return {slot,id:[data.me?.team||'gale',slot,away,token,o.season||0].join('/')};
}
export function resumeOf(data,away,o){
  const {slot,id}=seriesID(data,away,o),s=data.contests?.[slot];
  return s?.id===id&&!atEnd(s)&&s.best>1?s:null;
}
export function openSeries(data,away,o,squad){
  if(o.demo||o.street||o.drill||o.league&&!o.saga)return;
  const prior=resumeOf(data,away,o);
  if(prior)return prior;
  const best=formatOf(o.best??data.best);
  if(best===1)return;
  const seed=o.seed??rngSeed();
  return {...seriesID(data,away,o),best,seed,sets:[],tally:[0,0],level:o.level||data.lv||'normal',
    first:(seed>>>9)&1,toss:(seed>>>19)&1,six:[...(coachOrder(o)?.six||squad.six)],
    turn:squad.turn,sta:{...o.sta},know:o.know,starter:coachOrder(o)?.starter,standin:coachOrder(o)?.standin};
}
export function setOptions(s){
  if(!s)return {};
  const n=s.sets.length;
  return {target:deciding(s)?15:25,cap:Infinity,level:s.level||'normal',
    seed:(s.seed+Math.imul(0x9e3779b9,n))>>>0||1,
    ...(s.six?{six:s.six,turn:s.turn}:{}),sta:s.sta,know:s.know};
}
export function startSet(m,s){
  if(!s)return;
  const q=s.live;
  if(q){
    Object.assign(m,clone(q.match));
    m.score=[...q.score];
    if(q.brain)q.brain.forEach((b,i)=>Object.assign(m.brain[i],clone(b)));
    m.teams[1].rot.forEach((p,i)=>p.slot=(i+6-q.foeTurn)%6+1);
    m.serving=q.serving;
  }else{
    m.serving=deciding(s)?s.toss:s.first^(s.sets.length%2);
    if(s.stats)m.stats=clone(s.stats);
  }
  for(const tm of m.teams)for(const p of tm.all){
    p.kills=s.kills?.[p.key]||0;
    if(s.sta?.[p.key]!=null){
      p.sta=s.sta[p.key];p.tq=Math.round(p.sta*10);m.able(p);
    }
  }
  m.placeForServe(true);
  if(q)nums.forEach((id,i)=>m[id].s=q.rng[i]);
}
const round=n=>Math.round(n*1000)/1000;
// Saving one hundred full-rate rallies on every whistle would cause a
// frame hitch on mobile. Store touch points, extrema and evenly spaced
// samples; retain the uncompressed path while a match is still open.
function pack(r){
  const track=[],stride=Math.max(1,Math.ceil(r.track.length/22));
  for(let i=0;i<r.track.length;i++){
    const {t,x,y,z}=r.track[i];
    if(i%stride&&i!==r.track.length-1&&t!==r.end&&!r.touches.some(q=>q.t===t)&&
       !(y>r.track[i-1].y&&y>=r.track[i+1].y))continue;
    track.push([round(t-r.start),round(x),round(y),round(z)]);
  }
  const ix=r.touches.indexOf(r.shot);
  return {...pick(r,['score','win','n','label','floor','set','start','end']),
    track,ix,hits:r.touches.map(q=>[round(q.t-r.start),q.name,q.team,q.kind,q.type,round(q.speed)||0])};
}
function unpack({hits,track,ix,...r}){
  const touches=hits.map(([t,name,team,kind,type,speed])=>({t:r.start+t,name,team,kind,type,speed:speed||undefined}));
  return {...r,touches,shot:touches[ix]||null,after:touches.slice(ix+1),
    track:track.map(([t,x,y,z])=>({t:r.start+t,x,y,z}))};
}
export function restoreGame(g){
  const s=g.series;
  if(!s)return;
  startSet(g.m,s);
  const order=coachOrder(g.o);
  if(order)Object.assign(order,{starter:s.starter??s.six.includes('me'),standin:s.standin||order.standin});
  if(s.grades){
    const {road,...old}=clone(s.grades);
    Object.assign(g,old);
    if(road&&g.road&&!road.done){
      // A season match can straddle two story chapters. Bank the played
      // time with the finished match without reattaching an expired goal.
      if(road.ch===g.road.ch)g.road=road;
      else Object.assign(g.road,pick(road,['points','press','live','time']));
    }else if(g.road)g.road.press=g.m.stats.livePress||0;
    g.promise=s.promise&&clone(s.promise);
  }
  if(g.leagueBook&&s.box)g.leagueBook.stat=clone(s.box);
  if(g.logbook&&s.book){
    const {links,...rest}=clone(s.book);
    Object.assign(g.logbook,rest,{links:new Map(links)});
  }
  if(g.pointbook)g.pointbook.points=s.frames||s.replays?.map(unpack)||[];
}
export function recordPoint(g){
  const s=g.series,r=g.pointbook?.tail;
  if(!s||!r||r.set)return;
  r.set=s.sets.length+1;
  r.n+=s.sets.reduce((n,[a,b])=>n+a+b,0);
  (s.replays??=[]).push(pack(r));
}
function common(g,s){
  const m=g.m;
  s.grades=clone(pick(g,grade));
  s.promise=g.promise?clone(g.promise):null;
  if(g.logbook)s.book=clone({...pick(g.logbook,['peak','stats','played','together']),links:Array.from(g.logbook.links)});
  if(g.leagueBook)s.box=clone(g.leagueBook.stat);
  const all=m.teams.flatMap(t=>[...t.all,...(t.off?.values()||[])]);
  for(const p of all){
    s.sta[p.key]=p.sta;
    (s.kills??={})[p.key]=p.kills||0;
  }
  s.six=m.teams[0].rot.map(p=>p.key);
  s.turn=rotate(m.teams[0]);
  s.know=m.brain[1].share();
}
// Called after a point (including pending side-out) or from a dead ball.
// No in-flight decisions or player references are persisted.
export function checkpoint(g,data,won){
  const s=g.series,m=g.m;
  if(!s||g.ended||m.over||g.demo)return;
  common(g,s);
  const serving=won??m.pendingRot??m.serving;
  const sideOut=serving!==m.serving;
  if(sideOut&&!serving)s.turn=(s.turn+1)%6;
  const match=clone(pick(m,strings));
  if(m.state==='point')match.rally++;
  if(g.callDue)match.tmo[0]=Math.min(2,match.tmo[0]);
  s.live={match,score:[...m.score],serving,foeTurn:(rotate(m.teams[1])+(sideOut&&serving?1:0))%6,
    brain:m.brain.map(b=>clone(pick(b,recall))),rng:nums.map(id=>m[id].s)};
  (data.contests??={})[s.slot]=s;
}
export function finishSet(g,data){
  const s=g.series,m=g.m;
  if(!s)return true;
  common(g,s);
  delete s.live;
  const w=+(m.score[1]>m.score[0]);
  s.tally[w]++;s.sets.push([...m.score]);
  if(atEnd(s)){
    if(data.contests?.[s.slot]?.id===s.id)delete data.contests[s.slot];
    m.score=[...s.tally];
    return true;
  }
  s.stats=clone(m.stats);
  for(const k in s.sta)s.sta[k]=Math.min(1,s.sta[k]+.22);
  Object.defineProperty(s,'frames',{value:g.pointbook?.points.slice(),configurable:true});
  (data.contests??={})[s.slot]=s;
  return false;
}
