import { Match } from '../js/sim.js';
import { Bot } from './bot/bot.mjs';
import assert from 'node:assert/strict';
const out=[], who={};
for(let g=0;g<25;g++){
 const m=new Match({human:0,away:process.argv[2]||'iron',level:'normal',seed:700+g,target:11});
 const bot=new Bot(m,{seed:700+g,sig:.045,hit:[0,-1]});
 m.pauseLen=.05;m.tmo=[0,0];
 let guard=0,tip=null;
 while(!m.over&&guard++<200000){
  if(m.state==='timeout')m.resume();
  bot.frame(1/60);m.update(1/60);
 for(const e of m.ev){ if(e.type==='attack'&&e.p.team===0&&e.tip&&e.opt!=='D'){ const L=e.target; tip={x:L.x.toFixed(1),z:L.z.toFixed(1),px:e.pos.x.toFixed(1),wall:e.wall,t:m.t}; const d=m.dig; } if(e.type==='recv'&&tip){ out.push(`dug by ${e.p.key} ${e.style} after ${(m.t-tip.t).toFixed(2)}s spot ${tip.x},${tip.z} from ${tip.px} ${tip.wall}`); who[e.p.role]=(who[e.p.role]||0)+1; tip=null; } if(e.type==='point'&&tip){ out.push(`${e.win?'LOST '+e.why:'WON '+e.why} spot ${tip.x},${tip.z} from ${tip.px} ${tip.wall}`); tip=null; } if(e.type==='block'&&tip) out.push('  touched the block '+e.result); } m.ev.length=0;
 }
 assert(m.over);
}
assert(out.length);
console.log(out.slice(0,40).join('\n')); console.log(who);
