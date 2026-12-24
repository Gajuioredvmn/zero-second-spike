import { Match } from '../game/js/sim.js';
const N=+process.argv[2]||40, away=process.argv[3]||'bolt';
const agg={}, why={}, blk={}, opt={}, kill={}; let ral=[], wins=[0,0], dur=0, bad=0, evs={}; const ex=[];
for(let n=0;n<N;n++){
  const m=new Match({human:null,away,seed:1000+n,target:15,cap:25}); m.pauseLen=.05; let guard=0, last=0;
  try{
  while(!m.over&&guard++<400000){ m.update(1/60);
    for(const e of m.ev){ evs[e.type]=(evs[e.type]||0)+1; if(e.type==='point'){why[e.why]=(why[e.why]||0)+1; ral.push(e.rally); last=m.t;} if(e.type==='block')blk[e.result]=(blk[e.result]||0)+1; if(e.type==='set')opt[e.k]=(opt[e.k]||0)+1; if(e.type==='point'&&e.info&&e.info.opt&&(e.why==='kill'||e.why==='tool'))kill[e.info.opt]=(kill[e.info.opt]||0)+1; }
    m.ev.length=0; if(m.t-last>60){bad++; ex.push('stuck '+m.state+' '+m.t.toFixed(1)+' seed '+(1000+n)+' sched '+m.sched.map(s=>s.tag+':'+s.t.toFixed(2)).join(',')); break;}
    for(const p of m.players) if(!isFinite(p.x+p.z+p.y+p.yaw)||Math.abs(p.x)>14||Math.abs(p.z)>17){ex.push('bad pos '+p.key+' '+p.x+' '+p.z);guard=1e9;break;}
    if(!isFinite(m.ball.x+m.ball.y+m.ball.z)){ex.push('ball NaN '+m.state+' seed '+(1000+n)); break;}
  }}catch(e){ex.push(e.stack.split('\n').slice(0,4).join(' | '));}
  wins[m.score[0]>m.score[1]?0:1]++; dur+=m.t;
}
ral.sort((a,b)=>a-b); const q=p=>ral[Math.floor(ral.length*p)];
console.log({away,wins,avgSetMin:(dur/N/60).toFixed(1),points:ral.length,rallyMean:(ral.reduce((a,b)=>a+b,0)/ral.length).toFixed(2),p50:q(.5),p80:q(.8),p95:q(.95),max:ral.at(-1)}); console.log('why',why); console.log('blk',blk,'opt',opt,'kill',kill); console.log('ev',evs); console.log(ex.slice(0,8));
