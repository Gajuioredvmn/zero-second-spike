import {atEnd,formatOf,setOptions,startSet} from './series.js';
// A season uses the same point events as a live game, including touches
// after a block. Do not award an assist on a free ball or opponent error.
import { Match } from './sim.js';

export const COLUMNS=['points','stuff','aces','assist','pass','clean','sets','block','play','games'];
const empty=()=>Object.fromEntries(COLUMNS.map(k=>[k,0]));
export class Box {
  constructor(){
    this.stat={};
    this.reset();
  }
  reset(){this.setter=this.to=this.last=null;}
  row(p){
    if(!this.stat[p.key])this.stat[p.key]={...empty(),games:1};
    return this.stat[p.key];
  }
  see(e,m){
    if(e.type==='newRally'){this.reset();return;}
    const p=e.p;
    if(e.type==='serve'){
      this.reset();
      for(const team of m.teams)for(const q of team.all)if(q.on)this.row(q);
    }
    if(e.type==='point'){
      if(e.by&&e.win===e.by.team){
        const a=this.row(e.by);
        a.points++;
        if(e.why==='ace')a.aces++;
        if(e.why==='stuff')a.stuff++;
        if(this.setter&&this.last===this.to&&this.last===e.by&&
           (e.why==='kill'||e.why==='tool'))this.row(this.setter).assist++;
      }
      this.reset();return;
    }
    if(!p||!['serve','recv','attack','block','set'].includes(e.type))return;
    const a=this.row(p);
    switch(e.type){
      case 'serve':a.play++;break;
      case 'recv':
        this.reset();a.play++;a.pass++;if(e.q>=.70)a.clean++;break;
      case 'set':
        this.reset();
        if(e.to&&e.to!==p&&e.to.team===p.team){this.setter=p;this.to=e.to;a.sets++;a.play++;}
        break;
      case 'attack':
        this.last=p;a.play++;
        if(p!==this.to)this.reset();
        break;
      case 'block':a.play++;a.block++;if(e.result==='stuff')this.reset();break;
    }
  }
}
export function addBox(total,box){
  for(const [key,line] of Object.entries(box)){
    const dest=total[key]??=empty();
    for(const id of COLUMNS)dest[id]+=line[id]||0;
  }
}
// The worker uses the unpermuted club IDs. On the main thread the home
// club is aliased to gale. Each job specifies both identities separately.
export function simulate(job){
  const {a,b,home=a,away=b,seed,final=false}=job;
  const best=formatOf(job.best),multi=best>1;
  const s={best,sets:[],tally:[0,0],seed,first:(seed>>>9)&1,toss:(seed>>>19)&1,sta:{}};
  const book=new Box(),dt=1/30;
  do{
    const m=new Match({home,away,human:null,target:final?15:11,cap:final?21:17,seed,
      ...multi?setOptions(s):{}});
    if(multi)startSet(m,s);
    book.reset();
    m.fast=true;m.tmo=[0,0];
    for(let i=0;i<180000&&!m.over;i++){
      m.rt+=dt;m.step(dt);
      for(const e of m.ev)book.see(e,m);
      m.ev.length=0;
    }
    if(!m.over)throw Error('比賽尚未結束');
    if(!multi)return {a,b,score:[...m.score],stat:book.stat};
    s.sets.push([...m.score]);s.tally[+(m.score[1]>m.score[0])]++;
    for(const p of m.players)s.sta[p.key]=Math.min(1,p.sta+.22);
    s.know=m.brain[1].share();
  }while(!atEnd(s));
  return {a,b,score:s.tally,sets:s.sets,stat:book.stat};
}
