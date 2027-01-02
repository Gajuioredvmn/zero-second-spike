// The career ledger is separate from the stand-alone league and the story
// promotion ladder. Persist franchise IDs, not the runtime home-team alias.
import {formatOf} from './series.js';
import {TEAMS,PLAYERS,was} from './config.js';
import {PLAN} from './league.js';
import {CLUBS,SPOTS} from './career.js';
import {PARTNER} from './growth.js';
import {ALL,fits} from './squad.js';
import {addBox,simulate} from './seasonstats.js';

import {newClub} from './road.js';
export const CLUB_IDS=Object.keys(CLUBS);
export const club=id=>TEAMS[was(id)];
export const ROUNDS=PLAN.length;
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n));
const skill=id=>CLUBS[id][2];
const rankScore={S:7,A:5,B:2,C:-2,D:-5,'候補':0};
const win=g=>g.score[0]>g.score[1]?g.a:g.b;
const other=(pair,id)=>pair.find(k=>k!==id);
const schedule=(day,home)=>PLAN[day].find(pair=>pair.includes(home));
const rookie=(team)=>({team,wage:16,bonus:10,fee:0,promise:0,term:'新人約'});
const fresh=(year,contract)=>({
  year,contract,seed:(Math.random()*2147483647|0)||31,
  days:[],box:{},clubs:{},reads:{},appear:0,starts:0,earnings:0,
  cup:null,medals:[],media:[],interview:null,last:null,offers:[]
});

export function standings(d){
  const table=CLUB_IDS.map(id=>({id,w:0,l:0,for:0,against:0,diff:0}));
  const by=Object.fromEntries(table.map(x=>[x.id,x]));
  for(const games of d.days)for(const {a,b,score:[x,y]} of games){
    const h=by[a],v=by[b];h.for+=x;h.against+=y;v.for+=y;v.against+=x;
    h.diff+=x-y;v.diff+=y-x;
    if(x>y){h.w++;v.l++;}else{v.w++;h.l++;}
  }
  return table.sort((a,b)=>b.w-a.w||b.diff-a.diff||b.for-a.for||CLUB_IDS.indexOf(a.id)-CLUB_IDS.indexOf(b.id));
}
const impact=s=>s.points*3+s.assist*2+s.clean*1.5+s.pass*.5+s.block*.5;
export const prizes=[
  ['mvp','最有價值球員'],['points','得分王'],['assist','最佳舉球'],
  ['stuff','最佳攔網'],['aces','發球王'],['clean','最佳接球']
];
export function leaders(d,category){
  const list=[];
  for(const [key,row] of Object.entries(d.box)){
    const value=category==='mvp'?impact(row):row[category];
    if(value>0)list.push({key,value,team:d.clubs[key],row});
  }
  return list.sort((a,b)=>b.value-a.value||impact(b.row)-impact(a.row)||a.key.localeCompare(b.key));
}
function awards(d){
  const medals=[];
  for(const [id] of prizes){
    const top=leaders(d,id);
    for(const r of top){
      if(r.value!==top[0].value)break;
      medals.push({id,key:r.key,value:r.value,team:r.team});
    }
  }
  return medals;
}
function batch(jobs){
  if(!jobs.length)return Promise.resolve([]);
  const local=async()=>{
    const results=[];
    for(const job of jobs){
      await new Promise(resolve=>setTimeout(resolve,0));
      results.push(simulate({...job,home:was(job.a),away:was(job.b)}));
    }
    return results;
  };
  if(typeof Worker==='undefined')return local();
  return new Promise((resolve,reject)=>{
    const w=new Worker(new URL('./fixture-worker.js',import.meta.url),{type:'module'});
    const done=(fn,data)=>{clearTimeout(timer);w.terminate();fn(data);};
    const timer=setTimeout(()=>done(reject,Error('逾時')),45000);
    w.onmessage=e=>e.data.error?done(reject,Error(e.data.error)):done(resolve,e.data.results);
    w.onerror=e=>{e.preventDefault();done(reject,Error(e.message));};
    w.postMessage({games:jobs,gale:club('gale').ai});
  }).catch(local);
}
// Only publish a complete set of results together with the user's match.
function tally(d,games){
  for(const g of games){
    addBox(d.box,g.stat);
    for(const k of Object.keys(g.stat)){
      const a=club(g.a);
      d.clubs[k]=[...a.six,a.libero,...a.bench||[]].includes(k)?g.a:g.b;
    }
  }
  d.days.push(games.map(({a,b,score,sets})=>sets?{a,b,score,sets}:{a,b,score}));
}
function compact(d){
  const record={};
  for(const [id] of prizes)record[id]=leaders(d,id)[0]?.value||0;
  return {year:d.year,team:d.contract.team,contract:{...d.contract},cup:d.cup,
    table:standings(d),medals:d.medals,starts:d.starts,appear:d.appear,
    stats:d.box.me||{},earnings:d.earnings,record,media:d.media};
}
function seedFor(d,h,a){
  return (d.seed+Math.imul(d.days.length+1,104729)+CLUB_IDS.indexOf(h)*67+CLUB_IDS.indexOf(a))>>>0;
}
function chooseOffers(d,pro){
  const team=d.contract.team,ours=standings(d).find(v=>v.id===team);
  const honours=d.medals.filter(a=>a.key==='me').length;
  const rating=Math.round(d.appear*.72+d.starts*.36+(d.box.me?impact(d.box.me)/14:0)
    +honours*3+Math.min(5,pro.trust/20)+Math.min(4,pro.fans/350)+ours.w*.34+(win(d.cup)===team?4:0));
  const list=CLUB_IDS.filter(id=>id!==team).map(id=>{
    const level=skill(id);
    const starter=club(id).six[TEAMS.gale.six.indexOf('me')];
    const front=PLAYERS[starter];
    const need=clamp(Math.round(9-4*(front.rec+front.pow)),0,6);
    const bar=5+level*3-need;
    const wage=14+Math.floor(rating*.65)+level*2+need;
    const promise=rating>=bar+7?5:rating>=bar?1:-3;
    return {team:id,wage,bonus:6+3*level,fee:20+level*8+Math.min(90,rating*2),
      promise,term:promise>=5?'先發競爭約':promise<0?'培育約':'輪替約',bar};
  }).sort((a,b)=>a.bar-b.bar||b.wage-a.wage);
  const interested=list.filter(q=>rating>=q.bar);
  if(!interested.length)interested.push(list[0]);
  const renewal={team,wage:Math.max(18,16+Math.floor(.86*rating)),bonus:13+Math.min(17,ours.w),
    fee:26+Math.min(154,3*rating),term:'續約',promise:d.starts>=8?6:3};
  return [renewal,...interested];
}
const hasKey=(o,key)=>Object.prototype.hasOwnProperty.call(o,key);
function makeQuestion(d,report,foe,final){
  const [us,them]=report.score,player=report.stats,who=club(foe).short;
  const partner=report.buddy||PARTNER.me, mate=PLAYERS[partner]?.name;
  const first=d.appear===1&&report.grade!=='候補';
  const close=Math.abs(us-them)<=2;
  if(!first&&!final&&(!close&&!report.met&&report.grade!=='S'||d.media[0]?.day>=d.days.length-1))return null;
  if(!final&&report.grade==='候補')return null;
  const q={year:d.year,day:d.days.length+(final?1:0),foe,score:[us,them],partner,choices:[]};
  const fans=(text,line)=>q.choices.push({text,line,fans:final?36:20});
  const trust=(text,line)=>q.choices.push({text,line,trust:final?5:3});
  const bond=(text,line)=>{if(partner&&mate&&partner!=='me')q.choices.push({text,line,bond:final?6:4});};
  if(final){
    q.head=report.won?'奪冠後最想把獎盃交給誰？':'離冠軍只差最後一場，明年想改變什麼？';
    fans(report.won?'帶去看台，和一路跟來的球迷合照':'邀球迷來看公開訓練','看台上的應援團約好了下季一起來。');
    trust(report.won?'請教練先舉起來':'想和教練重看最後兩輪的站位','教練把你留下來一起看比賽紀錄。');
    bond(report.won?'和'+mate+'一起舉杯':'和'+mate+'把困難的那輪再練一遍',mate+'已把下次合練排進行事曆。');
  }else if(first){
    q.head='第一場職業球季出賽，最難忘的是哪一刻？';
    fans('第一次聽到看台喊我的名字','球迷開始設計你的應援牌。');
    bond(mate+'回頭跟我說，這球交給你',mate+'在球員通道等你一起走。');
    trust('教練喊我上場的時候','教練肯定你在場邊一直有在讀球。');
  }else if(!report.won){
    q.head=close?'這場打到 '+us+' 比 '+them+'，哪裡還能做得更好？':who+'守住了好幾輪，下一場會怎麼變？';
    trust('我會再看一次對方攔網移動的時機','教練準備了兩段對位畫面。');
    fans('謝謝大家陪我們撐到最後一球','球迷在出口等你擊掌。');
    bond('和'+mate+'練一下被追發時的補位',mate+'跟你約好提早半小時進球館。');
  }else{
    const play=player.stuff?'攔下了 '+player.stuff+' 球':player.assist?'送出 '+player.assist+' 次助攻':
      player.aces?'發球直接拿了 '+player.aces+' 分':player.points?'拿了 '+player.points+' 分':player.pass?'接起了 '+player.pass+' 球':'和隊友一起拿下這一場';
    q.head='今天對上'+who+'，你'+play+'。關鍵在哪？';
    bond(mate+'一直有提醒我看空檔',mate+'和你重溫了那次配合。');
    fans('聽到看台打拍子，全隊都跟上了節奏','應援團把這段節奏編進下一場的加油曲。');
    trust('發球前先和隊友確認站位','教練決定保留下這個輪次的安排。');
  }
  return q;
}


export class Season {
  constructor(save,pro){
    this.save=save;this.pro=pro;
    const s=save.d.saga;
    const current=save.d.me?.team||was('gale');
    if(!s.season?.contract||!Array.isArray(s.season.days))
      s.season=fresh(1,rookie(current));
    if(!Array.isArray(s.archive))s.archive=[];
    this.d=s.season;
    this.archive=s.archive;
  }
  get team(){return this.d.contract.team;}
  get day(){return this.d.days.length;}
  get best(){return formatOf(this.d.best??(this.day?1:this.save.d.best));}
  setBest(best){
    if(this.day||this.save.d.contests?.season?.id.includes('/'+this.token+'/'))return false;
    this.d.best=formatOf(best);this.waiting=null;this.save.put();return true;
  }
  get token(){return [this.d.year,this.day,this.team,this.d.seed,this.best].join('/');}
  get finished(){return !!this.d.cup;}
  get final(){return this.day===ROUNDS;}
  get table(){return standings(this.d);}
  get pair(){
    if(this.finished)return null;
    return this.final?this.table.slice(0,2).map(t=>t.id):schedule(this.day,this.team);
  }
  get involved(){return !!this.pair?.includes(this.team);}
  get rival(){return this.involved?other(this.pair,this.team):null;}
  get awayId(){return was(this.rival);}
  get fixtureName(){
    return this.d.interview?'賽後訪問':this.finished?'休季簽約':this.final?'冠軍賽':'第 '+(this.day+1)+' 輪';
  }
  get subtitle(){
    const pair=this.pair;
    if(this.d.interview)return '回應媒體，看看隊友和球迷的反應';
    if(!pair)return '自由市場有 '+this.d.offers.length+' 份合約';
    return club(pair[0]).short+'　對　'+club(pair[1]).short;
  }
  // Form and workload turn over faster than permanent team trust. The
  // projected spot below is also the lineup passed to the match engine.
  rotation(){
    const s=this.save.d,p=this.pro.d;
    const energy=clamp(s.saga.sta?.me??1,0,1);
    const recent=p.diary.slice(0,3);
    const form=recent.reduce((n,r,i)=>n+(rankScore[r.grade]||0)*(1-i*.25),0);
    const fatigue=Math.round(Math.max(0,.73-energy)*40);
    const seniority=Math.min(22,Math.round(p.trust*.73));
    const practice=Math.min(6,Object.values(p.drills).reduce((n,x)=>n+(+x||0),0));
    const promise=this.d.contract.promise;
    const need=12+skill(this.team)*2;
    const rating=Math.round(seniority+form+practice+promise+6-fatigue);
    const starter=rating>=need&&energy>=.40;
    const index=SPOTS[s.me?.spot]?.i??1;
    const std=TEAMS.gale.six,sub=TEAMS.gale.bench[0];
    const chosen=Array.isArray(s.six)&&s.six.length===6&&new Set(s.six).size===6&&
      s.six.every((k,i)=>ALL.includes(k)&&fits(k,std[i]))?s.six:std;
    const six=[...chosen];
    // Keep the other five manual positions. Swapping two outside hitters
    // must not cause the same starter to appear twice.
    const mine=six.indexOf('me');
    const slot=mine!==-1?mine:six.includes(sub)?six.indexOf(sub):index;
    if(!starter&&mine!==-1){
      const free=[sub,...ALL].find(k=>!six.includes(k)&&fits(k,'me'));
      if(free)six[slot]=free;
    }else if(starter&&mine===-1)six[slot]='me';
    const starts=six.includes('me');
    const early=energy<.40?6:rating<need-9?4:3;
    const advice=energy<.40?'先到宿舍休息，恢復體力再上場。':
      starts?'這場由你先上。把最近練的分工帶到場上。':
      form<0?'最近狀態有起伏。上場後先穩住第一球。':
      practice<3?'球館練球拿獎牌，或在街球完成分工，都能爭取先發。':
      '延續近三場的好表現，讓教練看見你能穩定完成分工。';
    return {six,starter:starts,standin:starts?sub:six[slot],rating,energy,need,
      practice,seniority,form:Math.round(form),promise,fatigue,early,advice};
  }
  prepare(){
    if(this.finished||this.d.interview)return Promise.resolve([]);
    if(this.waiting?.token===this.token)return this.waiting.promise;
    const pairs=this.final?(this.involved?[]:[this.pair]):PLAN[this.day].filter(a=>!a.includes(this.team));
    const jobs=pairs.map(([a,b])=>({a,b,best:this.best,final:this.final,seed:seedFor(this.d,a,b)}));
    const token=this.token;
    const promise=batch(jobs).catch(e=>{if(this.waiting?.token===token)this.waiting=null;throw e;});
    this.waiting={token,promise};return promise;
  }
  async next(){
    const token=this.token;
    if(this.finished||this.d.interview)return null;
    const results=await this.prepare();
    if(this.token!==token||this.finished||this.d.interview)return null;
    if(!this.involved){
      if(this.final&&results.length===1)this.close(results[0]);
      return null;
    }
    const foe=this.rival;
    this.d.best=this.best;
    const fixture={...this.rotation(),token,results,host:was(this.pair[0]),foe};
    return {saga:1,best:this.best,season:this.d.year,round:this.day,final:this.final,target:this.final?15:11,
      know:this.d.reads[foe],fixture};
  }
  // There is one possible record for a (year, day, franchise) tuple.
  // CPU fixtures are staged in memory until the last whistle. Quitting
  // the match never advances either side of the calendar.
  record(g){
    const d=this.d,fx=g.o?.fixture,report=g.personal,m=g.m;
    if(!fx||!m.over||!report||this.finished||this.d.interview||!this.involved||
       fx.token!==this.token||fx.foe!==this.rival||g.away!==was(fx.foe))return false;
    const full=this.final;
    const [a,b]=this.pair;
    const score=a===this.team?[...m.score]:[m.score[1],m.score[0]];
    const played=report.grade!=='候補';
    const payment=(played?d.contract.wage:0)+(report.won?d.contract.bonus:0);
    const stat=g.leagueBook.stat;
    const game={a,b,score,stat};
    if(g.series)game.sets=g.series.sets.map(([x,y])=>a===this.team?[x,y]:[y,x]);
    if(!full){
      if(fx.results.length!==3)return false;
      tally(d,[game,...fx.results]);
      d.reads[fx.foe]=m.brain[1].share();
    }
    if(played)d.appear++;
    if(fx.starter)d.starts++;
    d.earnings+=payment;
    d.last={day:this.day+(full?1:0),foe:fx.foe,score:[...m.score],starter:fx.starter,
      played,payment,grade:report.grade,stats:report.stats,won:report.won};
    report.cash+=payment;
    report.salary=payment;report.year=d.year;report.round=d.last.day;
    report.starter=fx.starter;
    d.interview=makeQuestion(d,report,fx.foe,full);
    this.waiting=null;
    if(full)this.close(game,false);
    return true;
  }
  close(g,commit=true){
    if(!this.final||this.finished)return;
    const d=this.d;
    d.cup={a:g.a,b:g.b,score:[...g.score],winner:win(g)};
    if(g.sets)d.cup.sets=g.sets;
    d.medals=awards(d);
    d.offers=chooseOffers(d,this.pro.d);
    const old=compact(d);
    this.archive.unshift(old);
    this.waiting=null;
    if(commit)this.save.put();
  }
  answer(i,bond){
    const d=this.d,q=d.interview;
    if(!q||!Number.isInteger(i)||i<0||i>=q.choices.length)return null;
    const c=q.choices[i];
    d.interview=null;
    this.pro.d.fans+=c.fans||0;
    this.pro.d.trust+=c.trust||0;
    d.media.unshift({day:q.day,head:q.head,choice:c.text,line:c.line,team:q.foe});
    if(this.finished){
      this.archive[0].media=d.media;
      d.offers=chooseOffers(d,this.pro.d);
    }
    if(c.bond)bond.add(q.partner,c.bond);
    this.save.put();
    return c;
  }
  // Franchises exchange the runtime 'gale' alias only on boot. Commit
  // exactly once, preserving cosmetics, RPG, contacts, and past tables.
  sign(team,storage=globalThis.localStorage){
    const d=this.d,chosen=d.offers.find(q=>q.team===team);
    if(!this.finished||d.interview||!chosen||!CLUB_IDS.includes(team))return false;
    const data=structuredClone(this.save.d),s=data.saga,p=s.pro,old=this.team;
    s.season=fresh(d.year+1,{...chosen});
    if(team!==old){
      // A separate spot for each club's optional legacy league and lineup.
      const lockers=data.clubLockers??={};
      newClub(s);
      const keep=['six','turn','form','lg','won','contests'];
      lockers[old]={};
      for(const key of keep){
        if(hasKey(data,key))lockers[old][key]=data[key];
        delete data[key];
      }
      data.won={};
      if(lockers[team]){Object.assign(data,lockers[team]);delete lockers[team];}
      const mapped=k=>k===team?'gale':k==='gale'?team:k;
      for(const r of p.diary)if(TEAMS[r.team]&&CLUB_IDS.includes(r.team))r.team=mapped(was(r.team));
      data.me.team=team;
      // Personal progress stays with the athlete. A new club starts with
      // a new rotation; the story chapter and unlocked courts remain.
      p.trust=Math.min(20,Math.round(p.trust*.38));p.streak=p.run=0;
      s.trio=[];s.sta={};s.talk={};s.lost=0;s.at=[10,11];
    }else s.sta={};
    data.rpg.money=(data.rpg.money||0)+chosen.fee;
    const json=JSON.stringify(data);
    storage.setItem('zerospike',json);
    if(storage.getItem('zerospike')!==json)throw Error('寫入失敗');
    const prior=this.save.d;
    for(const k of Object.keys(prior))if(!hasKey(data,k))delete prior[k];
    Object.assign(prior,data);this.d=s.season;this.archive=s.archive;
    return true;
  }
}
