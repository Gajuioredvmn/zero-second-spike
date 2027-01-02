// Opponent, seed, timing noise & input preferences fixed across rows.
import assert from 'node:assert/strict';
import {Match} from '../js/sim.js';
import {difficulty,levelLabel} from '../js/match-level.js';
import {Bot} from './bot/bot.mjs';
import {RIVALS} from '../js/config.js';
const count=+(process.env.N||14),dt=1/45;
for(const sigma of (process.env.SIG||'.099,.041,.13').split(',').map(Number)){
 const rows=[];
 for(const gap of (process.env.GAPS||'-8,0,8').split(',').map(Number)){
  const adv=difficulty(24+gap,24);
  let tot=0,wins=0,forUs=0,perfect=0,judged=0,time=0;
  for(let i=0;i<count;i++){
   const seed=7511+37*i;
   const m=new Match({away:RIVALS[i%7],human:0,level:process.env.LV||'normal',seed,target:9,cap:15,cal:.02,duelLevel:adv});
   const bot=new Bot(m,{sig:sigma,eye:.76,dir:.83,blk:.46,seed:i+73});
   let frames=0;
   while(!m.over&&frames++<50000){
    bot.frame(dt);m.update(dt);if(m.state==='timeout')m.resume();
    for(const e of m.ev)if(e.type==='judge'){judged++;if(e.grade==='p')perfect++;}
    m.ev.length=0;
   }
   assert(m.over,'stuck '+m.state);
   wins+=m.score[0]>m.score[1]?1:0;
   time+=frames*dt;forUs+=m.score[0];tot+=m.score[0]+m.score[1];
  }
  const row={sigma,vs:levelLabel(adv),wins,count,share:+(forUs/tot).toFixed(3),perfect:+(perfect/judged).toFixed(3),seconds:+(time/tot).toFixed(2)};
  rows.push(row);console.log(JSON.stringify(row));
 }
 if(count>=14&&rows.length===3&&sigma===.099&&!process.env.LV&&!process.env.GAPS){
  assert(rows[0].wins<.35*count&&rows[2].wins>.75*count);
  assert(rows[0].share<rows[1].share&&rows[1].share<rows[2].share);
 }
}
