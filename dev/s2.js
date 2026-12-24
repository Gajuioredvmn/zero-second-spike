// a bot plays one rally with near-perfect timing; pictures at the big moments
await p.evaluate(()=>{window.__hold=true; for(const k of ['serve','recv','dig','set','jump','hit','block','gamble']) dev.save.d.tut[k]=1;});
await shot('g_title'); const opt=process.env.OPT||'L', seed=+(process.env.SEED||5), away=process.env.AWAY||'iron';
await p.evaluate(([s,a])=>dev.startMatch(a,{quick:1,seed:s}),[seed,away]);
await p.evaluate((o)=>{ const g=dev.g,m=g.m; m.serving=1; m.placeForServe(true); g.dir.cutNow=true; window.bot={o,log:[],err:.0};
 const R=dev.renderer, rr=R.render.bind(R); window.draw=true; R.render=(a,b)=>{ if(window.draw) rr(a,b); };
 window.tick=()=>{ const b=m.beat; const I=dev.input; if(b&&!b.done){ if(b.kind==='set'){ I.x={L:-1,R:1}[bot.o]||0; I.y={P:-1}[bot.o]||0;} else if(b.kind==='hit'||b.kind==='jump'){ I.x=bot.ax??.5; I.y=bot.ay??.7;} else if(b.kind==='recv'){ const q=b.who.act.p, l=Math.hypot(q.x-b.who.x,q.z-b.who.z)||1; I.x=(q.x-b.who.x)/l; I.y=-(q.z-b.who.z)/l;} else {I.x=I.y=0;} if(m.t>=b.ideal-.004+bot.err*m.ts){ m.stick.x=I.x;m.stick.y=I.y; dev.press('hit'); } } else if(m.state==='serveWait'&&m.serving===0&&m.t-m.stT>.4){ dev.press('hit'); } };
 const on=g.on.bind(g); g.on=e=>{ bot.log.push([+m.t.toFixed(2),e.type,e.grade||e.k||e.result||e.why||'',e.p?e.p.key:'']); bot.last=e.type; bot.lastE=e; on(e); }; },opt);
const run=async(cond,max=900)=>p.evaluate(([c,mx])=>{ const f=new Function('g','m','bot','return '+c); window.draw=false; for(let i=0;i<mx;i++){ dev.step(1/60); tick(); if(f(dev.g,dev.g.m,bot)){ window.draw=true; dev.g.draw(0,0); const gl=dev.renderer.getContext(); gl.finish(); return i; } } window.draw=true; dev.g.draw(0,0); return -1; },[cond,max]);
const steps=(process.env.STEPS||'').split(';').filter(Boolean); let n=0;
const plan=steps.length?steps:["m.state==='toss'&&m.t>m.hit.th-.25","m.dig&&m.beat&&m.beat.kind==='recv'&&m.beat.ideal-m.t<.25","bot.last==='recv'","m.beat&&m.beat.kind==='set'&&m.beat.ideal-m.t<.18","m.beat&&m.beat.kind==='jump'&&m.beat.ideal-m.t<.12","m.beat&&m.beat.kind==='hit'&&m.beat.ideal-m.t<.14","bot.last==='attack'","m.t>m.attackInfo.t+.09","bot.last==='point'||bot.last==='floor'||bot.last==='block'","m.state==='point'&&m.rt-m.stR>.5","m.state==='point'&&m.rt-m.stR>1.6"];
for(const c of plan){ const r=await run(c); await shot('m_'+String(n++).padStart(2,'0')); if(r<0) console.log('not reached:',c); }
console.log((await p.evaluate(()=>bot.log.map(x=>x.join(' ')).join(' / '))).slice(0,1500));
