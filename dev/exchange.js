// Three possessions from one ordinary match. A frame number is just a
// bookmark in the input stream, never a scripted outcome or player pose.
import { Match } from '../js/sim.js';
import { Bot } from './bot/bot.mjs';
import { Tape, animator, play } from './kit-motion.js';
export const exchanges={
  rush: {name:'過網搶攻',pass:3127,end:3174,keys:['b_spark','setter'],away:'bolt'},
  clash:{name:'網上爭球',pass:1955,end:2000,keys:['quick','b_spark','b_cannon'],away:'bolt'},
  help: {name:'撲救後補位',pass:346,end:450,keys:['ace','setter','libero','elegant'],away:'bolt'}
};
const contacts=new Set(['attack','recv','set','joust','netPush','serve','block']);
export async function exchange(mode,key,make,tick=()=>{}) {
  const {pass,end,keys,away}=exchanges[mode];
  const m=new Match({human:0,away,level:'normal',seed:2,target:11});
  m.pauseLen=.1;
  const bot=new Bot(m,{sig:.041,eye:.90,blk:.66,seed:2});
  const players=keys.map(k=>m.players.find(p=>p.key===k)), start=pass-23;
  for(let n=0;n<start;n++) {
    play(m,bot);m.ev.length=0;
    if(!(n%220))await tick(.29*n/start);
  }
  const rigs=players.map((p,i)=>animator(make(p),p,i));
  const tape=new Tape(rigs,mode,m,6);
  tape.receivers=new Set([mode==='help'?0:players.length-1]);
  const dt=1/30, times={}, marks=[];
  try {
    for(let n=start;n<=end+18;n++) {
      const before=m.t;
      play(m,bot);
      const tm=m.t-before, t=(n-pass)*dt;
      const touch=m.ev.find(e=>contacts.has(e.type)&&players.includes(e.p));
      const hit=mode==='clash'?'joust':'attack';
      if(n===pass && (touch?.type!=='recv'||!tape.receivers.has(players.indexOf(touch.p))))
        throw Error('這一球的一傳已改變');
      if(n===end && (touch?.type!==hit || (mode==='rush'&&!touch.overpass) ||
        (mode==='clash'&&!players.includes(touch.other))))
        throw Error('找不到這次網前觸球');
      if(touch?.type==='recv') rigs[players.indexOf(touch.p)].absorb(touch,m.t);
      for(const a of rigs)a.update(m.t,tm,dt,m,m.ball);
      if(n>=pass-6) {
        if(touch)marks.push({t,k:touch.type,i:players.indexOf(touch.p)});
        for(const e of m.ev)if(e.type==='netRelease'||players.includes(e.p))times[e.type]=t;
        tape.note(t,touch,dt,tm,n===end);
      }
      m.ev.length=0;
      if(!(n%4))await tick(.30+.69*(n-start)/(end+19-start));
    }
    if(!tape.meet || mode==='help' && times.rescueSet==null)throw Error('缺少動作紀錄');
    tape.marks=marks;
    tape.phases={pass:0,set:times.set,takeoff:times.leap??times.jump,contact:tape.tc,
      release:times.netRelease??tape.tc+dt,ready:tape.f.at(-1).t};
    return tape;
  } catch(e){tape.dispose();throw e;}
}
