// plays one match with a perfect bot and photographs chosen moments. env: AWAY SEED LIST="ev:n:dt,ev:n:dt" OUT
const AWAY=process.env.AWAY||'bolt', SEED=+(process.env.SEED||5), LIST=(process.env.LIST||'serveReady:1:.4,recv:1:.05,set:1:.1,jump:1:.25,attack:1:.06').split(',').map(s=>{const [e,n,d,w]=s.split(':');return {e,n:+n,d:+d,w};}), OUT=process.env.OUT||'t1_';
await p.waitForTimeout(400); await p.evaluate(()=>{window.__hold=true; for(const k of ['serve','recv','dig','set','jump','hit','block','gamble']) dev.save.d.tut[k]=1; dev.save.d.lv='normal';});
await p.evaluate(([a,s])=>dev.startMatch(a,{quick:1,seed:s}),[AWAY,SEED]);
await p.evaluate(()=>{ const g=dev.g,m=g.m,I=dev.input,R=dev.renderer; window.rr=R.render.bind(R); let bt=null; const on=g.on.bind(g); window.cnt={}; g.on=(e)=>{ cnt[e.type]=(cnt[e.type]||0)+1; if(e.p) { const k=e.type+(e.p.team?'T':'U'); cnt[k]=(cnt[k]||0)+1; } on(e); };
 window.play1=(draw)=>{ R.render=draw?window.rr:()=>{}; const b=m.beat; if(b&&!b.done){ if(b.kind==='set'){ const K=Object.keys(m.setPlan.opt).filter(k=>m.setPlan.opt[k].ok),k=K[(m.rally+m.cross)%K.length]; I.x={L:-1,R:1}[k]||0; I.y=k==='P'?-1:0; } else if(b.kind==='hit'){ I.x=.5; I.y=.3; } else if(b.kind==='recv'){ const q=b.who.act.p,l=Math.hypot(q.x-b.who.x,q.z-b.who.z)||1; I.x=(q.x-b.who.x)/l; I.y=-(q.z-b.who.z)/l; } else I.x=I.y=0; if(m.t>=b.ideal-.008) dev.press('hit'); } else if(m.state==='serveWait'&&m.serving===0&&m.t-m.stT>.5) dev.press(m.rally%3===1?'tip':'hit'); dev.step(1/60); }; });

// what the player sees, a picture every STEP frames from frame F0
const F0=+(process.env.F0||300),N=+(process.env.N||32),ST=+(process.env.STEP||14); await p.evaluate(n=>{ for(let i=0;i<n;i++) play1(false); },F0);
for(let i=0;i<N;i++){ const s=await p.evaluate(k=>{ for(let i=0;i<k;i++) play1(i===k-1); return dev.g.m.state+' '+dev.g.dir.name; },ST); await shot('fl_'+i,82); }
