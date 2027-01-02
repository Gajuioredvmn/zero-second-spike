// Long-form career. An episode has a pivotal match and a full training
// week. Any mix of club, practice and street play counts towards the week.
// Only time in a played rally is banked. No real-world clock or idle income.
import {TEAMS,PLAYERS,RIVALS,was} from './config.js';
import {chapters} from './match-level.js';
import {ALL,fits} from './squad.js';
import {need,PARTNER} from './growth.js';
import {CHAPTERS} from './saga.js';
import {tasks,routeCount,tracker,seePromise} from './people.js';

export const EPISODES=20,WEEK=3600,CHAPTER_SECONDS=EPISODES*WEEK;
export const chapterNames=['同一張先發單','快半步的人','背後那雙手','少了一拍','不准說沒關係','把燈留著','最後一球'];
export const routes=['王牌','逆風','搭檔'];
export const training=['開放練習','盯防練習','追分挑戰','交換位置','主客交流','球館夜戰','分區邀請','指定對練','攔防會戰','敗部挑戰'];
const freshWeek=()=>({sec:0,played:0,rallies:0,attempts:0,series:0,drills:0,street:0,wins:0,
  set:0,full:0,won:0,met:0,choices:[],days:[],challenges:[],trials:[],episodes:[],record:[]});
export function enroll(S){
  S.road??={v:1,years:[],identity:[0,0,0],memory:[],queue:[]};
  return S.road;
}
export function current(S){
  if(S?.road?.v!==1||S.ch>=7)return;
  return S.road.years[S.ch]??=freshWeek();
}
export function displayHours(sec){
  const pad=n=>String(Math.floor(n)).padStart(2,'0');
  return pad(sec/3600)+'時 '+pad(sec/60%60)+'分';
}
export function lead(S){
  const q=S.road?.identity||[0,0,0];
  return q.reduce((best,n,i)=>n>q[best]?i:best,0);
}
export const challenger=()=>TEAMS.gale.bench?.[0]||TEAMS.gale.six.find(k=>k!=='me');
export const colleague=S=>S.road?.senior||challenger();
export function partner(S){
  const m=colleague(S),available=k=>k&&k!==m&&k!=='me'&&PLAYERS[k]&&TEAMS.gale.six.includes(k);
  return [S.partner,PARTNER.me,...TEAMS.gale.six].find(available);
}
export function rootCast(S){
  const other=CHAPTERS[Math.min(S.ch,6)].rival;
  return {ch:Math.min(S.ch,6),rival:TEAMS[other].cap,mate:colleague(S),partner:partner(S)};
}
export function hasSeat(S){return !!S?.road?.seat&&S.road.seat.club===was('gale');}
export function ready(S){
  const p=current(S);
  return !p||hasSeat(S)&&p.episodes.length===EPISODES&&p.sec>=CHAPTER_SECONDS;
}
export function agenda(S){
  const p=current(S);
  if(!p)return;
  if(!hasSeat(S))return 'trial';
  const i=p.episodes.length;
  if(i>=EPISODES)return 'rank';
  if(!p.choices[i])return 'scene';
  if(!p.days[i])return 'match';
  return p.sec>=(i+1)*WEEK?'payoff':'practice';
}
export function chapterTime(S){
  const p=current(S);if(!p)return '';
  return displayHours(p.sec)+' / 20時';
}
export function storyLabel(S){
  const p=current(S);
  if(!p)return '';
  const i=p.episodes.length;
  return (i===EPISODES?'名次賽':'第 '+(i+1)+' 話')+'　'+chapterTime(S);
}
export function trialTeams(S){
  const senior=challenger(),home=TEAMS.gale;
  const hero=['me'],veterans=[senior];
  const available=[...home.six,...home.bench,home.libero].filter(k=>!hero.includes(k)&&k!==senior);
  const draw=(side,k)=>{
    const i=available.indexOf(k);if(i!==-1)side.push(...available.splice(i,1));
  };
  draw(hero,partner(S));
  draw(veterans,available.find(k=>PLAYERS[k].pos==='舉球')||available[0]);
  draw(hero,available.find(k=>PLAYERS[k].pos==='快攻')||available.at(-1));
  draw(veterans,available[0]);
  return [hero,veterans];
}
export function settleTrial(S,won,score){
  const p=current(S);
  if(!p||hasSeat(S))return false;
  const v=+!!won;
  S.road.senior??=challenger();
  S.road.seat={club:was('gale'),won:v,senior:challenger(),first:p.days.length,ch:S.ch};
  p.trials.push({score:[...score],...S.road.seat});
  S.road.identity[v?0:1]++;
  return true;
}
export function newClub(S){
  if(!S.road||S.ch>=7)return;
  delete S.road.seat;
  delete S.road.intro;
}
// The trial decides the first start. Thereafter a reserve wins it back
// by completing a tactical assignment, beating the opponent or showing form.
export function lineUp(S,six){
  const p=current(S),size=p?.days.length||0;
  const seat=S.road?.seat;
  const last=p?.days[size-1]??S.road?.years[S.ch-1]?.days.at(-1);
  const starter=seat?.ch===S.ch&&seat.first===size?seat.won:
    last?last.won||last.met||['A','S'].includes(last.grade):seat?.won;
  const lineup=[...six],slot=TEAMS.gale.six.indexOf('me'),v=challenger();
  const n=lineup.indexOf('me'),j=lineup.indexOf(v);
  if(!starter){
    if(n!==-1)lineup[n]=j===-1?v:ALL.find(k=>!lineup.includes(k)&&fits(k,'me'))||lineup[n];
    else if(j===-1)lineup[slot]=v;
  }else if(n===-1)lineup[j<0?slot:j]='me';
  return {six:lineup,starter:lineup.includes('me'),standin:v,early:3};
}
export function choice(S,index,task,role){
  const p=current(S);
  if(!p||agenda(S)!=='scene'||![0,1].includes(index)||!Object.hasOwn(tasks,task)||![0,1,2].includes(role))return false;
  p.choices.push({index,task,role});
  S.road.identity[role]+=2;
  return true;
}
export function clock(){
  return {time:0,live:0,press:0,seen:0,points:0,drill:false,selected:null,last:null};
}
// A frame in a menu, replay, intermission, time-out or static serve wait
// has no value. A brief anticipation before a toss is part of the rally.
export function tick(g,dt){
  const q=g.road,m=g.m;
  if(!q||g.ended||g.stop||g.demo||g.repB||g.lu||m.over||g.dr?.over||m.hold)return;
  if(['point','intro','timeout','done'].includes(m.state))return;
  if((m.state==='preServe'||m.state==='serveWait')&&m.rt-m.stR>2.25)return;
  q.live+=Math.max(0,Math.min(.10,dt));
}
export function onPlay(g,e){
  const q=g.road;if(!q||g.ended)return;
  if(q.selected)seePromise(q.selected,e,g.m);
  // Only Down consumes a real input. Autoplay and a missed cue also emit a judge.
  if(e.type==='drill'&&e.k==='ball'&&q.live>0)confirm(q,g.m);
  if(e.type==='point')confirm(q,g.m);
}
function confirm(q,m){
  const press=m.stats.livePress||0;
  if(press>q.press&&q.live>0){
    q.time+=q.live;
    q.points++;
  }
  q.press=press;q.live=0;
}
export function openTrack(g,S){
  const p=current(S);if(!p)return;
  const q=g.road=clock();
  q.ch=S.ch;q.drill=!!g.o.drill;
  if(g.o.route?.main){
    const task=p.choices[p.episodes.length]?.task;
    if(task)q.selected={task,...tracker('main',0),winBefore:p.days.at(-1)?.won};
  }
}
export function tally(S,g){
  const p=current(S),q=g.road;
  if(!p||!q||q.ch!==S.ch||q.done)return;
  if(q.drill)confirm(q,g.m);
  q.done=true;
  const value=Math.round(q.time*100)/100;
  if(!value)return;
  p.sec=Math.round((p.sec+value)*100)/100;p.rallies+=q.points;
  p.played++;
  if(g.o.street)p.street++;
  else if(g.o.drill)p.drills++;
  else if(g.o.fixture)p.series++;
  else p.full++;
  return q.credit={value,total:p.sec,ch:S.ch};
}
const once=(n,v)=>Math.min(n,Math.max(0,v||0));
export function goalResult(g,won){
  const q=g.road?.selected;if(!q)return {met:false,count:0};
  const task=q.task,rule=tasks[task];
  const count=once(rule[1],task==='win'?+won:task==='deuce'?+(won&&q.winBefore||q.t[task]):q.t[task]);
  return {met:count>=rule[1],count};
}
const order=[1,3,2,0,4,3,2,5,1,4,0,6,5,4,3,2,1,6,0,0];
const focus=['接發壓力','中間突破','拉開兩翼','瞄準底線','快慢交替','短球封鎖','右翼高球','挑戰後排','攔防反擊','重扣追擊'];
export const gamePlan=(id,away)=>{
  const t=TEAMS[away],a={...t.ai},w={...a.w};
  switch(id%10){
    case 0:a.srv=Math.min(.97,(a.srv||.6)+.16);break;
    case 1:w.Q=3;w.L=.37;w.R=.36;break;
    case 2:w.Q=.25;w.L=2;w.R=2;break;
    case 3:a.aim=Math.min(.98,a.aim+.2);a.srv=.93;break;
    case 4:a.tempo=.86;a.combo=.71;a.zero=.54;break;
    case 5:a.tip=.59;a.wall=.48;break;
    case 6:w.R=3;w.P=.45;a.tempo=1.16;break;
    case 7:w.P=3;w.L=.55;w.Q=.34;break;
    case 8:a.blkTime*=.8;a.read*=.88;a.adapt=.7;break;
    case 9:a.tip=.03;a.pow=(a.pow||1)*1.055;w.L=2;break;
  }
  return {w,...Object.fromEntries(['tempo','combo','zero','aim','adapt','tip','wall','srv','pow','blkTime','read'].filter(k=>Number.isFinite(a[k])).map(k=>[k,a[k]]))};
};
export function matchDay(S,main=true,swap=0){
  const p=current(S);if(!p||!hasSeat(S)||ready(S))return;
  const n=p.episodes.length,c=p.choices[n];
  if(!c)return;
  const turn=main?0:p.challenges.length+1;
  const alt=(n+S.ch+turn+swap*3+c.index*2)%10;
  // The ranked club stays in the distance until the street encounter.
  const v=(order[n]+turn+swap+c.index*3+S.ch)%7;
  const rival=RIVALS[v],away=rival===CHAPTERS[S.ch].rival&&S.st<3?RIVALS[(v+1)%7]:rival;
  const data={...lineUp(S,TEAMS.gale.six),main,n,turn,swap,away,ch:S.ch,
    plan:alt,tag:focus[alt],stage:main?'主場考驗':training[alt],task:c.task,role:c.role};
  data.token=[S.ch,n,+main,turn,swap,c.index,was('gale')].join('.');
  data.target=Math.min(97,chapters[S.ch]+Math.floor(n*12/19)+(swap===2?5:swap===1?-2:0));
  data.target=Math.max(1,data.target);
  data.host=(turn+n+swap)%2?away:'gale';
  return data;
}
export function forGame(data,day,best=3){
  const S=data.saga;
  const route={...day,...lineUp(S,data.six||TEAMS.gale.six)};
  return {route,saga:1,best,duel:{target:route.target},
    seed:(43883+S.ch*63647+route.n*273+route.turn*173+route.swap*3+current(S).attempts*5)>>>0,
    target:15,sta:{...S.sta}};
}
export function settleDay(S,g,won){
  const p=current(S),o=g.o.route,d=g.personal;
  if(!p||!o||!d||o.settled||o.token!==matchDay(S,o.main,o.swap)?.token)return;
  o.settled=true;
  const check=goalResult(g,won);
  const x={won:!!won,grade:d.grade,score:[...g.m.score],opponent:was(g.away),start:o.starter,role:o.role,...check};
  if(d.sets)x.sets=d.sets.map(s=>[...s]);
  p.attempts++;
  if(!o.main){p.challenges.push(x);return x;}
  if(p.days[o.n]||agenda(S)!=='match')return;
  p.days.push(x);
  if(x.won)p.won++;
  if(x.met)p.met++;
  if(!won)S.road.identity[1]++;
  if(x.met)S.road.identity[o.role]++;
  return x;
}
export function payoff(S){
  const p=current(S);
  if(!p||agenda(S)!=='payoff')return false;
  const i=p.episodes.length,c=p.choices[i],d=p.days[i];
  p.episodes.push({choice:c.index,seen:!!d.won,role:c.role,met:d.met,club:was('gale')});
  return {xp:45+(d.met?35:0)+(d.won?20:0),cash:12+(d.met?12:0),bond:c.role===2?8:4};
}
export function ending(S){
  const r=S.road,sides=routeCount(S);
  if(!r)return 0;
  const a=r.years.reduce((n,p)=>n+(p?.met||0),0);
  const wins=r.years.reduce((n,p)=>n+(p?.won||0),0);
  const choice=r.finalChoice,identity=lead(S);
  if(choice===2&&sides>=14&&a>=35)return 4;
  if(choice===0&&wins>=90&&identity===0)return 3;
  return choice===2||identity===2&&choice==null?2:choice===1||identity===1&&choice==null?1:0;
}

// Level targets stay put. The length of a played match sets its base
// reward, so quick single-set matches cannot be farmed for 5-set pay.
export function budget(ch){
  const base=chapters[ch];
  return Array.from({length:14},(_,i)=>need(base+i)).reduce((a,b)=>a+b,0);
}
export function earn(g,got){
  const q=g.road;
  if(!q)return got;
  if(!q.credit)return {};
  const d=g.personal,won=!!d?.won;
  const effort=({S:1.18,A:1.09,B:1,C:.92,D:.86})[d?.grade]??(g.dr?1:.9);
  const skill=(effort+(won?.07:0)+(d?.met?.05:0)+(d?.challenge?.met?.08:0));
  const c=q.credit;
  const hourly=(budget(c.ch)-1200)*.875/EPISODES;
  const rate=skill*hourly*c.value/WEEK;
  const best=Math.max(1,...Object.values(got).filter(Number.isFinite));
  return Object.fromEntries(Object.entries(got).map(([k,n])=>[k,k==='me'?rate:
    rate*(.57+.43*Math.max(0,(n||0)/best))]));
}
export const elapsed=sec=>Math.floor(sec/60)+' 分 '+String(Math.floor(sec%60)).padStart(2,'0')+' 秒';
