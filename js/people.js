// Personal invitations. The player selects one active promise at a time.
// Progress is measured on court and is committed with the final whistle.
import {TEAMS,PLAYERS} from './config.js';
import {STORIES_BY_PLAYER,REPLIES} from './sidelines.js';
export const people=Object.keys(STORIES_BY_PLAYER);
export const tasks={
  assist:['助攻隊友一次',1,'set'],dig:['接起對手的進攻兩次',2,'save'],
  kill:['進攻拿下兩分',2,'hit'],sync:['連續兩人觸球六次',6,'set'],
  block:['攔網碰球兩次',2,'wall'],line:['打出直線進攻兩次',2,'hit'],
  perfect:['三次完美觸球',3,'receive'],clean:['三次到位一傳',3,'receive'],
  serve:['我方發球局得分兩次',2,'hit'],recover:['失分後拿回兩分',2,'dash'],
  read:['守住兩條不同路線的進攻',2,'receive'],win:['拿下一場勝利',1,'win'],
  rotate:['六人賽輪轉三次',3,'dash'],deuce:['打到局末平手，或連贏兩場',1,'between'],
  feint:['打出兩次吊球或二次攻擊',2,'set'],quick:['快攻兩次',2,'hit'],
  tool:['打手出界得分一次',1,'wall'],long:['一個回合往返過網四次',4,'save'],
  variety:['用三種路線進攻',3,'hit']
};
export const sideData=(S,key)=>S.people?.[key]||{done:0};
export function activeSide(S){
  const k=S.invite,p=sideData(S,k);
  if(!STORIES_BY_PLAYER[k]||![0,1].includes(p.chosen)||p.done&(1<<p.chosen))return null;
  const task=STORIES_BY_PLAYER[k][p.chosen?9:6];
  return {k,task,p,rule:tasks[task]};
}
export function teamFor(k){
  for(const [id,t] of Object.entries(TEAMS)){
    if(t.six?.includes(k)||t.libero===k||t.bench?.includes(k))return id;
  }
  return 'gale';
}
export const routeCount=S=>people.reduce((sum,k)=>sum+(sideData(S,k).done===3?2:sideData(S,k).done?1:0),0);
export function invite(S,k,i){
  if(!people.includes(k)||![0,1].includes(i))return false;
  const a=S.people??={},p=a[k]??={done:0};
  if(p.done&(1<<i))return false;
  if(i!==p.chosen){delete p.ready;p.tally=0;p.last=0;p.streak=0;p.paths=[];}
  p.chosen=i;S.invite=k;
  return true;
}
export function suspend(S){
  delete S.invite;
}
// Team actions, so any position can finish any story. A play from a
// previous match cannot complete a newly accepted invitation mid-series.
export const tracker=(k,path)=>({k,path,t:{},lanes:[],read:[],last:-1});
export function startPromise(S){
  const v=activeSide(S);
  if(!v||v.p.ready)return;
  return tracker(v.k,v.p.chosen);
}
export function seePromise(q,e,m){
  if(!q)return;
  const t=q.t,p=e.p,us=p?.team===0;
  const inc=k=>t[k]=(t[k]||0)+1;
  const route=x=>{if(!q.lanes.includes(x))q.lanes.push(x);t.variety=q.lanes.length;};
  if(e.type==='newRally'){
    q.prev=null;q.set=null;q.incoming=null;q.server=e.serving;return;
  }
  if(['serve','attack','block','set','recv'].includes(e.type)){
    if(us&&q.prev&&p.key!==q.prev)inc('sync');
    q.prev=us?p.key:null;

  }
  switch(e.type){
    case 'judge':if(e.grade==='p')inc('perfect');break;
    case 'serve':q.server=p.team;q.set=null;q.incoming=null;break;
    case 'attack':{
      const gap=Math.abs((e.pos?.x||0)-(e.target?.x||0));
      const line=Math.abs(e.pos?.x||0)>1.35&&gap<1.8;
      const lane=e.tip||e.opt==='D'?'feint':e.opt==='Q'?'quick':line?'line':'cross';
      if(us){
        if(line)inc('line');
        if(lane==='feint'||lane==='quick')inc(lane);
        route(lane);
      }else q.incoming=lane;
      break;
    }
    case 'recv':
      if(us){
        if(!e.serve)inc('dig');
        if(e.q>=.70)inc('clean');
        if(q.incoming&&!q.read.includes(q.incoming))q.read.push(q.incoming);
        t.read=q.read.length;
      }
      q.incoming=null;q.set=null;
      break;
    case 'set':q.set=us&&p!==e.to?e.to?.key:null;break;
    case 'block':if(us)inc('block');break;
    case 'rotate':if(e.team===0)inc('rotate');break;
    case 'point':{
      if(e.score?.[0]===e.score?.[1]&&e.score[0]>=m.opt.target-1)t.deuce=1;
      t.long=Math.max(t.long||0,e.rally||0);
      if(e.win===0){
        if(q.last===1)inc('recover');
        if((q.server??m.serving)===0)inc('serve');
        if(e.why==='tool'){inc('tool');route('tool');}
        if(e.why==='kill'||e.why==='tool'){inc('kill');if(q.set&&e.by?.key===q.set)inc('assist');}
      }
      q.last=e.win;
      q.set=null;q.prev=null;q.incoming=null;
      break;
    }
  }
}
export function completePromise(S,g,won){
  const a=activeSide(S),q=g.promise;
  if(!a||!q||!g.logbook?.played||a.p.ready||a.k!==q.k||a.p.chosen!==q.path)return;
  const {p,rule,k,task}=a;
  p.streak=won?(p.streak||0)+1:0;
  const n=task==='win'?+won:task==='deuce'?+(!!q.t.deuce||p.streak>=2):q.t[task]||0;
  if(task==='variety'||task==='read'){
    const lanes=task==='read'?q.read:q.lanes;
    p.paths=Array.from(new Set([...(p.paths||[]),...lanes]));
    p.tally=p.paths.length;
  }else p.tally=task==='long'?Math.max(p.tally||0,n):(p.tally||0)+n;
  p.tally=Math.min(rule[1],p.tally);
  p.ready=p.tally>=rule[1];
  p.where=g.o.street?.court||'hall';
  return {k,task,tally:p.tally,needed:rule[1],ready:p.ready};
}
export function claim(t,k){
  const a=activeSide(t.S);
  if(a?.k!==k||!a.p.ready)return false;
  const {p}=a;
  p.done|=1<<p.chosen;
  p.reward=p.chosen;delete p.chosen;delete p.ready;delete p.paths;delete p.tally;
  suspend(t.S);
  // No second payout when a viewer replays the outcome, including after a reload.
  const d=t.pro.d;
  d.trust=Math.min(999,d.trust+1);d.fans+=p.done===3?75:45;
  t.io.growth.d.money+=12;
  t.io.growth.give({me:70});
  t.io.bond.add(k,15);
  t.io.save.put();
  return true;
}

const history=['quiet','breath','think','look','turn','hurt'];
const talk=(who,shot,line,more={})=>({who,shot,line,...more});
export function personalScene(o){
  const k=o.mate,i=o.option;
  if(!people.includes(k))return;
  const line=STORIES_BY_PLAYER[k],n=people.indexOf(k),court=line[1];
  const ask=[0,1].map(index=>({label:line[index?8:5],hint:tasks[line[index?9:6]][0],value:index}));
  const first=o.done||0;
  if(![0,1,2].includes(o.step)||o.step&&![0,1].includes(i))return;
  const act=line[2],challenge=tasks[line[i?9:6]||line[6]][2],item=n;
  const by=(shot,text,more)=>talk(1,shot,text,more);
  const hero=(shot,text)=>talk(0,shot,text);
  let shots;
  if(o.step===0){
    shots=[by(act,'',{item,establish:true}),by('object','',{item}),by(n%2?'reverse':'look',line[3],{item}),
      hero('listen',''),by(history[n%6],line[4]),by('face','',{options:ask.filter(a=>!(first&(1<<a.value)))})];
  }else if(o.step===1){
    shots=[hero('turn',ask[i].label),by(i?'reverse':'face',line[i?10:7],{item}),
      hero('promise',REPLIES[12]),hero(challenge==='win'?'dash':challenge,'')];
  }else{
    shots=[hero(challenge,''),by('listen',''),by(n%3===0?'laugh':n%3===1?'reverse':'look',line[i?12:11],{item}),
      by('object','',{item,end:true}),by('pair','',{item,end:true})];
  }
  return {title:line[0],crest:PLAYERS[k].name+'　'+['相遇','約定','回音'][o.step],
    keys:['me',k],teams:['gale',teamFor(k)],court,shots,
    source:{...o},code:['people',k,o.step,i??'',first].join('/')};
}
