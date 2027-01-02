// Personal record for a signed player. No clock, dice, or simulated games:
// one ledger observes the same contacts as the camera, then settles once.
import { PLAYERS, TEAMS, RIVALS } from './config.js';
import {completePromise} from './people.js';
import { kmh } from './ricochet.js';
import { loadGear,addGear } from './equipment.js';
import { PARTNER } from './growth.js';

export const STOPS = {
  plaza: { team:'st_shop', n:'球館廣場', tag:'港灣', c:'#008795', ink:'#15436d', warm:'#ff7851', at:[4.1,17.35], games:['first','kill','block'], foe:0 },
  park:  { team:'st_park', n:'公園草地', tag:'晨光', c:'#338257', ink:'#174d4a', warm:'#f6c858', at:[-54.25,20.6], games:['first','dig','tip'], foe:1 },
  river: { team:'st_run', n:'河堤球場', tag:'越堤', c:'#ca6237', ink:'#1c4973', warm:'#39d3d1', at:[-15.96,62.4], games:['kill','dig','first'], foe:2 },
  roof:  { team:'st_work', n:'公司天台', tag:'雲端', c:'#5651ab', ink:'#282f63', warm:'#5de0ee', at:[232.1,11.8], games:['first','tip','kill'], foe:3 },
  hill:  { team:'st_slope', n:'坡道球場', tag:'山城', c:'#b94d3a', ink:'#573248', warm:'#fac645', at:[-55.6,-11.04], games:['first','tool','block'], foe:4 },
  beach: { team:'st_sand', n:'沙灘球場', tag:'潮汐', c:'#0974ae', ink:'#144470', warm:'#ff933e', at:[59.15,20.6], games:['first','tip','one'], foe:5 }
};
export const CIRCUIT=Object.keys(STOPS);
export const LAPS=['街坊邀請','地主挑戰','職隊踢館','球場衛冕'];
export const TASKS={
  attack:{n:'邊線突破',label:'扣球得分',goal:1,attr:'pow',tip:'扣球時往空檔打，打手出界也算。'},
  pass:{n:'撐起後排',label:'成功接球',goal:2,attr:'rec',tip:'接發球或救起扣球，讓球繼續打。'},
  assist:{n:'串聯全隊',label:'助攻',goal:1,attr:'spd',tip:'托給隊友，由她在這次進攻得分。'},
  block:{n:'守住網前',label:'攔網觸球',goal:1,attr:'blk',tip:'跟上攻手起跳，雙手碰到來球就算。'},
  serve:{n:'保住發球權',label:'發球局得分',goal:1,attr:'srv',tip:'自己發球的那一回合，全隊拿分就算。'}
};
export const JOB={W:'attack',O:'attack',M:'block',S:'assist'};
export const LEVELS=[
  [0,'新人','到街上打第一場球'],[12,'可靠隊友','同場搭檔多得 1 點默契'],
  [34,'戰術主力','個人專長多 1 級上限'],[68,'球隊核心','完成分工多得 10 經驗'],
  [112,'場上領袖','同場搭檔共多得 3 點默契']
];
export const DEALS={
  local:{n:'街口咖啡',need:0,t:'在兩座不同球場贏球',target:2,reward:45,bonus:24},
  club:{n:'港灣運動社',need:80,t:'三場比賽達成個人分工',target:3,reward:75,bonus:40},
  air:{n:'海岸電台',need:200,t:'打贏兩場六人賽',target:2,reward:110,bonus:64}
};
export const ATTRS={pow:'力量',jump:'彈跳',rec:'接球',spd:'速度',blk:'攔網',srv:'發球'};
export const SCOREKEYS={points:'得分',assist:'助攻',pass:'接球',block:'攔網',aces:'發球得分',sets:'托球'};
export const GARDEN = {rest:[-46.65,24.85],practice:[-58.35,13.9]};
const blank=()=>({points:0,attack:0,assist:0,pass:0,block:0,serve:0,aces:0,stuff:0,sets:0,play:0,clean:0,errors:0,links:0});
const nat=x=>Number.isSafeInteger(x)&&x>=0?x:0;
const table=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const has=(o,key)=>typeof key==='string'&&Object.hasOwn(o,key);
const rank=trust=>LEVELS.reduce((n,[v],i)=>v<=trust?i:n,0);

import {tally,goalResult} from './road.js';
export class Scorebook {
  constructor() {
    this.peak={attack:0,serve:0,rebound:0};
    this.stats=blank();this.links=new Map();this.played=false;this.together=false;
    this.fresh();
  }
  fresh() {
    this.prev=null;this.lastKind=null;this.server=null;this.setTo=null;this.lastAttack=null;this.dug=false;this.errors=0;
  }
  see(e,m) {
    if(m&&(e.type==='serve'||e.type==='point')){
      const court=m.street?.real?.[0]||m.teams[0].all;
      if(court.some(p=>p.key==='me'&&p.on)){
        this.played=true;
        if(court.some(p=>p.key===PARTNER.me&&p.on))this.together=true;
      }
    }
    const a=this.stats, p=e.p, mine=p?.team===0 && p.key==='me';
    if(mine&&(e.type==='serve'||e.type==='attack')&&Number.isFinite(e.speed)){
      this.peak[e.type]=Math.max(this.peak[e.type],kmh(e.speed));
    }
    // Count the outgoing speed of a direct floor impact only. A block,
    // deflection or shanked pass belongs to the last player who touched it.
    if(e.type==='floor'&&e.direct!==false&&e.rebound&&e.fromPlayer?.key==='me'&&e.fromPlayer.team===0&&
      (e.direct===true||this.prev===e.fromPlayer)&&
      (this.lastKind==='attack'||this.lastKind==='serve')){
      this.peak.rebound=Math.max(this.peak.rebound,kmh(e.rebound.speed));
    }
    // Only consecutive live contacts by different teammates on our side.
    if(['recv','set','attack','block','serve'].includes(e.type)) {
      if(this.prev&&p?.team===0&&p!==this.prev&&(mine||this.prev.key==='me')){
        const mate=mine?this.prev.key:p.key;
        this.links.set(mate,(this.links.get(mate)||0)+1);
      }
      this.prev=p?.team===0?p:null;this.lastKind=e.type;
    }else if(e.type==='miss'||e.type==='shank')this.prev=null;
    switch(e.type) {
      case 'newRally': this.fresh();this.server=e.server;break;
      case 'serve':
        this.server=p; this.lastAttack=null;this.setTo=null;
        if(mine)a.play++;
        break;
      case 'recv':
        this.lastAttack=this.setTo=null;this.dug=mine;
        if(mine){a.pass++;a.play++;if(e.q>=.70)a.clean++;}
        break;
      case 'set':
        this.lastAttack=null;
        this.setTo=mine && e.to && e.to!==p ? e.to : null;
        if(mine && e.to) {a.sets++;a.play++;}
        if(p?.team===0 && this.dug && !mine && e.to)a.links++;
        this.dug=false;
        break;
      case 'attack':
        this.lastAttack=p;this.dug=false;
        if(this.setTo!==p)this.setTo=null;
        if(mine)a.play++;
        break;
      case 'block':
        if(mine){a.play++;a.block++;}
        if(e.result==='stuff')this.setTo=null;
        break;
      case 'shank': case 'miss': this.dug=false;if(mine&&!e.far)this.errors=1;break;
      case 'point': {
        const who=e.by, us=e.win===0;
        if(us && this.server?.team===0 && this.server.key==='me') a.serve++;
        if(us && who?.team===0){
          if(who.key==='me'){
            a.points++;
            if(e.why==='ace')a.aces++;
            else if(e.why==='stuff')a.stuff++;
            else if((e.why==='kill'||e.why==='tool')&&e.info?.kind!=='tip')a.attack++;
          } else if(who===this.setTo && who===this.lastAttack && (e.why==='kill'||e.why==='tool')) a.assist++;
        }
        if(!us && (this.errors || (e.why==='net'||e.why==='out')&&e.info?.p?.key==='me'))a.errors++;
        this.fresh(); break;
      }
    }
  }
}

// Older saves don't have an individual box score. Keep that history
// empty, and credit only the team milestones that the save proves.
export class Pro {
  constructor(save) {
    this.save=save;
    const S=save.d.saga, old=table(S.pro), spot=save.d.me?.spot;
    const d=this.d=S.pro={
      gear:loadGear(old.gear),
      sunrise:Math.min(nat(old.sunrise),nat(old.games)), games:nat(old.games), wins:nat(old.wins), fans:nat(old.fans??(S.ch*22)),
      trust:nat(old.trust??(S.ch*4)), totals:table(old.totals),
      job:has(TASKS,old.job)?old.job:JOB[spot]||'attack',
      mastery:table(old.mastery), visits:table(old.visits), deals:table(old.deals),
      active:has(DEALS,old.active)?old.active:null, drills:table(old.drills),
      diary:Array.isArray(old.diary)?old.diary.filter(q=>q&&has(TEAMS,q.team)&&q.stats).slice(0,10):[],
      partnered:table(old.partnered), streak:nat(old.streak), best:nat(old.best),
      defenses:nat(old.defenses), run:nat(old.run), benchDay:nat(old.benchDay), pairs:table(old.pairs)
    };
    if(!d.active&&!old.deals)d.active='local';
    for(const k of CIRCUIT) {
      const v=table(d.visits[k]);
      d.visits[k]={step:Math.min(3,nat(v.step)),w:nat(v.w),l:nat(v.l),def:nat(v.def)};
    }
    for(const k in DEALS) {
      const a=table(d.deals[k]);
      d.deals[k]={n:Math.min(nat(a.n),DEALS[k].target),courts:[...new Set((Array.isArray(a.courts)?a.courts:[]).filter(c=>has(STOPS,c)))],paid:!!a.paid};
      if(d.active===k&&a.paid)d.active=null;
    }
  }
  morning(){this.d.sunrise=this.d.games;}
  get hour(){return Math.min(3,this.d.games-this.d.sunrise);}
  get daypart(){return ['早晨','中午','午後','黃昏'][this.hour];}
  get role(){return rank(this.d.trust);}
  get stars(){return CIRCUIT.reduce((n,k)=>n+this.d.visits[k].step,0);}
  get challenger(){return RIVALS[this.d.defenses%RIVALS.length];}
  get task(){return TASKS[this.d.job];}
  get grade(){return this.d.diary[0]?.grade||'—';}
  pick(k){
    if(!has(TASKS,k))return false;
    this.d.job=k;this.save.put();return true;
  }
  choose(k){
    if(!has(DEALS,k)||this.d.fans<DEALS[k].need||this.d.deals[k].paid)return false;
    this.d.active=k;this.save.put();return true;
  }
  skill(k=this.d.job){
    return Math.min(this.role>=2?3:2,Math.floor(nat(this.d.mastery[k])/2));
  }
  // Only one specialisation at once. Add to a fresh Growth.up() sheet;
  // buying a route or swapping the focus never mutates a roster.
  up(growth,worn=this.d.gear.worn) {
    const u=growth.up(), a=this.task.attr;
    if(u.me){
      u.me[a]=(u.me[a]||0)+.025*this.skill();
      addGear(u.me,worn);
    }
    return u;
  }
  ratings(growth,worn) {
    const u=this.up(growth,worn).me||{}, me=PLAYERS.me;
    const stats=Object.fromEntries(Object.keys(ATTRS).map(k=>[k,Math.min(120,Math.round(100*(me[k]+(u[k]||0))))]));
    const avg=Object.values(stats).reduce((a,b)=>a+b,0)/6;
    const weights={S:['spd','rec'],W:['pow','jump'],M:['blk','jump'],O:['pow','srv']}[this.save.d.me?.spot]||['pow','jump'];
    return {stats,overall:Math.round(avg*.56+(stats[weights[0]]+stats[weights[1]])*.22)};
  }
  fixture(k) {
    const v=this.d.visits[k],t=STOPS[k],step=v.step;
    const team=step<2?t.team:step===2?RIVALS[t.foe]:RIVALS[(t.foe+v.def+1)%RIVALS.length];
    return {team,goal:t.games[(step+v.def)%3],stage:LAPS[step],step};
  }
  sign(won,met,court){
    const d=this.d,k=d.active;
    if(!k)return null;
    const a=d.deals[k],o=DEALS[k];
    if(a.paid||d.fans<o.need)return null;
    if(k==='local'&&won&&court&&!a.courts.includes(court)){
      a.courts.push(court);a.n=a.courts.length;
    }
    if(k==='club'&&met || k==='air'&&won&&!court)a.n++;
    if(a.n<o.target)return null;
    a.n=o.target;a.paid=true;d.active=null;
    return {id:k,...o};
  }
  // Match completion only. Exiting, replays, practice and a second call
  // from the results view cannot duplicate rewards.
  finish(g,won) {
    if(g.personal)return g.personal;
    if(!g.logbook || !g.m.over)return null;
    const d=this.d, stats={...g.logbook.stats}, opt=g.o.street, k=opt?.role==='trial'?null:opt?.court, v=d.visits[k];
    const played=stats.play>0||g.logbook.played;
    const job=d.job, task=TASKS[job], met=played && stats[job]>=task.goal;
    const pp=stats.points*2+stats.assist*2+stats.pass+stats.block+stats.clean*.5+stats.links*.5;
    const merit=Math.max(-2,(won?1:0)+(met?1:0)+pp*(v?1:.48)-stats.errors);
    const grade=!played?'候補':merit>=8?'S':merit>=5?'A':merit>=2?'B':merit>=0?'C':'D';
    const before=this.role, skill=this.skill(), oldFans=d.fans;
    const partner=PARTNER.me, together=g.logbook.together;
    const first=!!(won&&v&&!v.w), tier=!!(won&&v&&opt.tour&&v.step<3);
    if(v){
      v[won?'w':'l']++;
      if(won&&opt.tour){if(v.step<3)v.step++;else v.def++;}
    }
    const buddy=k==='park'&&opt.buddy&&opt.buddy!=='me'&&has(PLAYERS,opt.buddy)?opt.buddy:null;
    const link=buddy?g.logbook.links.get(buddy)||0:0;
    const practice=!!(buddy&&link>0);
    if(practice)d.pairs[buddy]=nat(d.pairs[buddy])+1;
    const tt=played?Math.min(11,(v?1:2)+(won?1:0)+(met?3:0)+(grade==='S'?2:grade==='A'?1:0)):0;
    d.trust+=tt;
    if(met)d.mastery[job]=nat(d.mastery[job])+1;
    const deal=played?this.sign(won,met,k):null;
    const defense=!!(g.o.defend&&g.away===this.challenger&&this.save.d.saga.ch>=7);
    if(defense){if(won)d.defenses++;d.run=won?d.run+1:0;}
    const trophy=defense&&won&&d.defenses%RIVALS.length===0;
    const fans=played?Math.max(1,Math.round((v?3:10)+(won?5:0)+Math.min(10,pp)+(first?9:0)+(tier?6:0)+(met?4:0))):0;
    d.fans+=fans+(deal?.bonus||0)+(trophy?75:0);
    const xp=(met?14+(before>=3?10:0):0)+(tier?20:0)+(defense&&won?25:0)+(practice?12:0),cash=(deal?.reward||0)+(tier?15:0)+(trophy?170:0);
    const bond=together?(before>=4?3:before>=1?1:0):0;
    if(together)d.partnered[partner]=nat(d.partnered[partner])+1;
    d.games++;if(won)d.wins++;
    d.streak=won?d.streak+1:0;d.best=Math.max(d.best,d.streak);
    for(const a in stats)d.totals[a]=nat(d.totals[a])+stats[a];
    const rec={peak:{...g.logbook.peak},defense,trophy,buddy,link,team:g.away,court:k||'',tour:!!opt?.tour,stage:opt?.stage||'',score:[...g.m.score],won,stats,job,met,grade,
      trust:tt,fans:d.fans-oldFans,xp,cash,deal:deal?.id||null,skill:this.skill()>skill,role:this.role>before?this.role:0,partner:bond?partner:null,bond};
    d.diary.unshift(rec);if(d.diary.length>10)d.diary.pop();
    const invitation=completePromise(this.save.d.saga,g,won);
    if(invitation)rec.invitation=invitation;
    const week=tally(this.save.d.saga,g);
    if(week)rec.week=week;
    if(g.road?.selected)rec.challenge={task:g.road.selected.task,...goalResult(g,won)};
    g.personal=rec;
    return rec;
  }
  drill(k,score,medal) {
    const d=this.d, high=nat(d.drills[k]);
    const diff=Math.max(0,medal-high);
    d.drills[k]=Math.max(high,medal);
    if(score>0&&diff){d.trust+=diff*2;this.save.put();}
    return diff*2;
  }
}
