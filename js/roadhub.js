// The training calendar and the broadcasts share one episode index.
// Score, time, substitutions and the last scene settle at different times.
import * as R from './road.js';
import {PLAYERS,TEAMS,was} from './config.js';
import {HOME} from './growth.js';
import {CHAPTERS} from './saga.js';
import {tasks} from './people.js';
import {face} from './faces.js';
import {issue,broadcast,finishFilm} from './teleplay.js';
import {formats,resumeOf,setLabel} from './series.js';
import {encounter,levelLabel} from './match-level.js';
import {DRILLS} from './drill.js';
const el=(tag,c,...a)=>{
  const n=document.createElement(tag);n.className=c;n.append(...a.filter(x=>x!=null));return n;
};
const box=(c,...v)=>el('div',c,...v),b=s=>el('b','',s),tiny=s=>el('small','',s);
function button(id,fn,...items){
  const n=el('button','rdButton',...items);
  n.onclick=fn;n.type='button';n.dataset.road=id;return n;
}
const pad=n=>String(n).padStart(2,'0');
const chapter=S=>'第 '+(S.ch+1)+' 章';
const due=S=>Math.max(0,(R.current(S).episodes.length+1)*R.WEEK-R.current(S).sec);
function counter(t){
  const {S}=t,w=R.current(S);
  const i=w.episodes.length;
  const bar=box('rdWeeks');
  for(let n=0;n<20;n++){
    const a=el('span',n<i?'rdDone':n===i?'rdNow':'',el('i',''));
    a.firstChild.style.transform='scaleX('+Math.min(1,Math.max(0,w.sec/3600-n))+')';
    a.title='第 '+(n+1)+' 話';bar.append(a);
  }
  return box('rdLog',box('rdLine',b('訓練時數'),tiny(R.chapterTime(S))),bar,
    box('rdLine',tiny('完成 '+i+' / 20 話'),tiny('實戰 '+w.rallies+' 回合')));
}
export const trialDue=S=>!!R.current(S)&&!R.hasSeat(S);
export const banner=S=>trialDue(S)?'球館集合　・　隊內選拔':
  '球館　第 '+(R.current(S).episodes.length+1)+' 話　'+(issue(S.ch,R.current(S).episodes.length)?.title||'');
export async function enterRoad(t){
  const {S}=t;
  if(!S.road){
    const u=await t.sheet('展開長篇生涯',[
      ['從目前章節展開','保留等級、裝備、街球與球季。往後每章 20 話，累計 20 小時實戰後挑戰名次賽。','yes','big'],
      ['維持現有賽程','之後仍能加入長篇生涯。','no']
    ]);
    if(u!=='yes')return;
    R.enroll(S);t.io.world.autoplay=true;t.refresh();t.keep();
  }
  roadHub(t);
}
export async function playQueue(t){
  const {S,io}=t,queue=S.road?.queue;
  if(!queue?.length||!io.encore)return;
  const W=io.world,mode=W.mode;
  W.mode='note';W.ui();
  try{
    while(queue.length){
      await io.encore.play(queue[0]);
      queue.shift();io.save.put();
    }
  }finally{
    W.mode=mode;W.cut=true;W.calm=1.2;W.ui();
  }
}
export function queueOpening(t){
  const S=t.S;if(!R.current(S)||S.road.start===S.ch)return;
  const r=S.road,guest=R.partner(S);
  r.senior??=R.challenger();
  r.start=S.ch;
  r.queue.push(broadcast(S,'recap',{guest:S.ch?guest:r.senior}),broadcast(S,'op',{guest}),
    broadcast(S,'cold',{guest}));
  t.io.save.put();
}
export function queueFinal(t,g,won){
  const S=t.S,p=R.current(S);if(!p||!won)return;
  const {mate,partner}=R.rootCast(S),next=CHAPTERS[S.ch+1]?.rival;
  const guest=next?TEAMS[next].cap:mate;
  p.final={score:g.m.score.slice(),attempts:S.lost+1,opponent:was(g.away)};
  const push=(part,guest)=>S.road.queue.push(broadcast(S,part,{guest,won:true}));
  push('cliff',partner);
  if(S.ch===6)S.road.queue.push(finishFilm(S));
  push('ed',mate);
  push('next',guest);
}
export function recordDay(t,g,won){
  const d=R.settleDay(t.S,g,won);
  if(!d)return;
  if(g.o.route.main){
    const film=broadcast(t.S,'result');
    t.S.road.queue.push(film);
    t.io.encore?.remember?.(film,false);
  }
  t.io.save.put();
}
async function trial(t){
  const {S,io}=t,W=io.world;
  if(!trialDue(S))return;
  if(!S.road.intro){
    S.road.queue.push(broadcast(S,'trial'));S.road.intro=1;
    t.keep();
  }
  await playQueue(t);
  const [a,b]=R.trialTeams(S);
  const L=t.away();let result;
  try{
    result=await io.street('gale',{town:W.town,court:'plaza',goal:'trial',role:'trial',stage:'隊內選拔',
      us:t.line(a,'gale'),them:t.line(b,'gale'),levelGoal:1+14*S.ch,body:new Map(),
      sta:Object.fromEntries(a.map(k=>[k,t.sta(k)])),level:io.save.d.lv,seed:1729+149*S.ch+S.fights},
    (won,g)=>{
      if(g.payout)return g.payout;
      const report=t.pro.finish(g,won),score=g.m.score.slice(),cash=20+(report?.cash||0);
      R.settleTrial(S,won,score);
      S.fights++;t.spend(g.breath());
      S.road.queue.push(broadcast(S,'seat',{won,score}));
      if(report?.partner)io.bond.add(report.partner,report.bond);
      io.growth.d.money+=cash;
      const got=Object.fromEntries(a.map(k=>[k,70]));
      const L=io.growth.give(R.earn(g,got));io.save.put();
      return g.payout={L,report,cash,plus:[],adv:false};
    });
  }finally{
    W.back(L);t.resume();t.keep();
  }
  if(result?.quit)return;
  await playQueue(t);
  roadHub(t);
}
async function decision(t){
  const S=t.S,p=R.current(S),n=p.episodes.length,w=issue(S.ch,n);
  const W=t.io.world;
  W.mode='note';W.ui();
  try{
    const i=await t.io.encore.play(broadcast(S,'pick')),o=w.options[i];
    if(o&&R.choice(S,i,o.task,o.role)){
      S.road.queue.push(broadcast(S,'answer'));t.keep();
      await playQueue(t);
    }
  }finally{W.mode='walk';W.ui();W.cut=true;}
  roadHub(t);
}
async function collect(t){
  const {S,io}=t,f=broadcast(S,'payoff');
  const prize=R.payoff(S);
  if(!prize)return;
  S.road.queue.push(f);io.growth.d.money+=prize.cash;
  io.growth.give({me:prize.xp});io.bond.add(f.guest,prize.bond);
  t.keep();await playQueue(t);
  t.refresh();
  roadHub(t,'完成這一話　經費 +'+prize.cash+' 萬　默契 +'+prize.bond);
}
async function match(t,day,best){
  const {S,io}=t,W=io.world,r=S.road;
  if(!day)return;
  const o=R.forGame(io.save.d,day,best);
  if(!o.route.starter&&day.main&&r.reserve!==day.token){
    r.reserve=day.token;r.queue.push(broadcast(S,'spot',{guest:R.challenger()}));t.keep();
    await playQueue(t);
  }
  t.keep();const L=t.away();let result;
  try{
    o.sta=Object.fromEntries(HOME.map(k=>[k,t.sta(k)]));
    result=await io.league(day.away,o);
    if(result?.quit&&result.sta)t.spend(result.sta);
  }finally{W.back(L);t.resume();t.keep();}
  await playQueue(t);
  roadHub(t,result?.failed?'比賽未載入，已保留進度。':null);
}
async function drill(t){
  const k=await t.sheet('練習菜單',Object.keys(DRILLS).map(k=>[DRILLS[k].n,DRILLS[k].how.split('\n')[0],k]),{x:'返回賽程'});
  if(k){
    t.keep();const L=t.away();
    try{await t.io.drill(k);}
    finally{t.io.world.back(L);t.resume();t.keep();}
  }
  return roadHub(t);
}
async function rank(t){
  const {S,io}=t,r=S.road,W=io.world;
  if(S.ch===6&&r.finalChoice==null){
    W.mode='note';W.ui();
    const i=await io.encore.play(broadcast(S,'decision',{guest:r.senior}));
    W.mode='walk';W.ui();
    if(![0,1,2].includes(i))return;
    r.finalChoice=i;t.keep();
  }
  if(!S.lost&&!R.current(S).metRival){
    R.current(S).metRival=true;
    S.road.queue.push(broadcast(S,'curtain'));t.keep();await playQueue(t);
  }
  return t.official(true);
}
export function roadHub(t,notice){
  const {io,S}=t,{$,save,snd,world:W}=io,root=$('pro');
  if(!R.current(S)||W.view||W.mode!=='walk')return;
  W.stopGuide();W.mode='note';W.mapOpen=true;W.stick.id=W.look.id=null;
  W.stick.x=W.stick.y=0;W.knob();W.keys={};W.ui();
  let closed=false,tab=0,swap=0,best=save.d.roadBest===5?5:3;
  const p=R.current(S),n=p.episodes.length,w=issue(S.ch,n),stage=R.agenda(S);
  if(stage==='practice'&&save.d.contests?.route){
    for(const k of [0,1,2]){
      const d=R.matchDay(S,false,k);
      if(resumeOf(save.d,d.away,R.forGame(save.d,d,best)))swap=k;
    }
  }
  const trialNow=stage==='trial',gateNow=!trialNow&&S.st<3,rankNow=stage==='rank'&&!gateNow;
  const exit=()=>{
    if(closed)return;
    closed=true;root.className='hide';root.replaceChildren();
    W.mapOpen=false;W.mode='walk';W.calm=1.8;W.cut=true;W.ui();t.banner();t.keep();
  };
  const act=fn=>()=>{if(!closed){snd.go();exit();return fn?.();}};
  const nav=(id,fn,...label)=>button(id,act(fn),...label);
  const title=trialNow?'球袋放哪邊？':rankNow?'名次賽':gateNow?S.st===1?'街頭試煉':'場外對決':w?.title;
  const data=save.d,away=CHAPTERS[S.ch].rival;
  const card=(k,label,under)=>box('rdPlayer',face(k),b(PLAYERS[k]?.name),tiny(under||label));
  const label=(text,info)=>box('rdGroup',b(text),tiny(info));
  const draw=()=>{
    const body=box('rdBody'),head=box('rdHead',nav('back',null,'‹　返回'),b('我的賽程'),tiny(chapter(S)));
    root.className='rd';
    const more=box('rdMore'),footer=box('rdBottom');
    root.replaceChildren(head,body,footer);
    const add=(...x)=>body.append(...x);
    const main=(title,note,go)=>{
      footer.append(nav('action',go,label(title,note),b('›')));
    };
    const path=R.routes[R.lead(S)];
    const cover=box('rdCover',tiny(R.chapterNames[S.ch]+'　／　'+(trialNow?'選拔日':rankNow?'最終戰':gateNow?'外傳':'第 '+pad(n+1)+' 話')),el('h2','',title));
    const week=counter(t);
    const day=['match','practice'].includes(stage)&&!gateNow?R.matchDay(S,stage==='match',swap):null;
    const pending=data.contests?.route;
    let paused;
    if(day)paused=resumeOf(data,day.away,R.forGame(data,day,best));
    const waiting=stage==='practice'?Math.ceil(due(S)/60)+' 分鐘':'';
    const guest=trialNow?R.challenger():rankNow?TEAMS[away].cap:gateNow?
      (S.st===1?TEAMS[t.C.gate.team].six[1]:TEAMS[away].cap):
      ['match','practice'].includes(stage)?TEAMS[day.away].cap:broadcast(S,'pick').guest;
    cover.append(box('rdCast',card('me','Lv. '+io.growth.at('me').lv),box('rdVs',b(trialNow||rankNow||gateNow||day?'VS':'×'),
      tiny(trialNow?'搶先發':gateNow?'街球':rankNow?'升名次':day?'Lv. '+day.target:path)),
      card(guest,trialNow?'同位置前輩':rankNow||gateNow||day?TEAMS[day?.away||(!rankNow&&S.st===1?t.C.gate.team:away)].short:'本話主角')));
    add(cover,week);
    if(notice)add(box('rdNotice',notice));
    const navs=box('rdTabs');
    for(const [i,name] of ['今天','戰績','路線'].entries()){
      const q=button('tab'+i,()=>{snd.tap();tab=i;draw();},name);
      q.classList.toggle('on',tab===i);navs.append(q);
    }
    add(navs);
    const list=box('rdList');add(list);
    const line=(title,note)=>list.append(label(title,note));
    const play=(title,note,go)=>main(title,note,go);
    if(trialNow){
      line('三對三　先拿七分','藍隊獲勝就能先發。落敗先從板凳出發，第三球後有替補機會。');
      const [a,b]=R.trialTeams(S);
      for(const [side,v] of [['藍隊',a],['紅隊',b]])line(side,v.map(k=>PLAYERS[k].name).join('　'));
      play(S.road.intro?'再約一場':'集合選拔',levelLabel(encounter(io.growth,'gale',{street:{levelGoal:1+14*S.ch}},S.ch)),()=>trial(t));
    }else if(gateNow){
      line('選拔結果　'+(S.road.seat.won?'取得先發':'替補待命'),t.quest[1]);
      play('帶我去現場',S.st===1?'找街頭隊伍練球':'見見下一支對手',()=>t.navigate());
    }else if(rankNow){
      line('第 '+(t.rank-1)+' 名爭奪戰',TEAMS[away].name+'　'+levelLabel(encounter(io.growth,away,{saga:1},S.ch)));
      play('前往市民球館','查看賽制和先發安排',()=>t.on_hall());
    }else if(stage==='scene'){
      line('開場前','看完這一場戲，選擇妳要怎麼打。比賽勝負和任務成敗會分開記錄。');
      play('播放第 '+(n+1)+' 話','選擇本週任務',()=>decision(t));
    }else if(stage==='payoff'){
      const d=p.days[n];
      line((d.won?'勝　':'負　')+d.score.join(' – ')+'　'+d.grade+' 級',d.met?'任務完成':'這一場沒能完成約定，下次再挑戰。');
      play('看本話結尾','領取經驗和默契',()=>collect(t));
    }else if(day){
      const next=stage==='match',pick=p.choices[n],start=R.lineUp(S,data.six||TEAMS.gale.six).starter;
      if(next)line('本週任務　'+tasks[pick.task][0],(start?'先發':'替補')+'　獲勝、完成任務或個人評價 A 以上，下週就能先發。');
      else line('本週還需實戰 '+waiting,'打交流賽、球季、街球或練習都會累積。比賽結算後入帳，提早練完的時間可以留給下週。');
      if(!next){
        const sel=box('rdSwap');
        for(const [k,v] of ['標準','暖身','越級'].entries()){
          const q=button('swap'+k,()=>{snd.tap();swap=k;draw();},v);
          q.classList.toggle('on',swap===k);sel.append(q);
        }
        list.append(sel);
      }
      line(TEAMS[day.away].name+'　／　'+day.tag,levelLabel(encounter(io.growth,day.away,{duel:day},S.ch)));
      if(!paused)list.append(button('best',()=>{snd.tap();data.roadBest=best=best===3?5:3;io.save.put();draw();},'賽制　'+formats[best]+'　↻'));
      const desc=paused?setLabel(paused)+'　'+(paused.live?.score.join(' – ')||'局間'):formats[best]+'　'+day.tag;
      const launch=()=>match(t,day,best);
      play(paused?'接續比賽':next?'挑戰本週對手':'開始交流賽',desc,async()=>{
        if(pending&&!paused&&pending.id?.startsWith((data.me?.team||'gale')+'/route/')){
          const confirm=await t.sheet('已有一場未完賽',[['保留原賽事','換回上次的訓練強度即可續打。','keep'],['另開這一場','覆蓋上一場交流賽的局間紀錄。','new']]);
          if(confirm!=='new')return roadHub(t);
        }
        return launch();
      });
    }
    if(tab===1){
      list.replaceChildren();line('本章　'+p.won+' 勝　'+(p.days.length-p.won)+' 敗','達標 '+p.met+' 次　交流賽 '+p.challenges.length+' 場');
      for(const [i,d] of Array.from(p.days.entries()).reverse()){
        const club=TEAMS[was(d.opponent)];
        line('第 '+(i+1)+' 話　'+issue(S.ch,i).title,(d.won?'勝　':'負　')+d.score.join(' – ')+'　'+club.short+'　'+(d.start?'先發':'替補')+'　'+d.grade+' 級');
      }
    }else if(tab===2){
      list.replaceChildren();
      for(const [i,v] of ['挑戰王牌，靠自己得分','在挫敗後找回節奏','把隊友帶進比賽'].entries())
        line(R.routes[i]+'　'+S.road.identity[i],v);
      line('生涯結局','勝場、戰術任務與球友支線，會和妳最後的選擇一起決定去向。');
    }
    more.append(nav('drill',()=>drill(t),'單項訓練'),nav('season',()=>t.seasonHub(),'球季'),nav('friends',()=>t.menu('people'),'球友約定'),
      nav('city',()=>t.map(),'街球地圖'));
    add(more,tiny('只計入親自操作的回合。暫停、重播、選單及等候發球不累積時數。'));
  };
  draw();
}
export const startRank=rank;
