await p.waitForTimeout(600); await shot('g_title');
await p.evaluate(()=>{window.__hold=true; for(const k of ['serve','recv','dig','set','jump','hit','block']) dev.save.d.tut[k]=1;});
const t0=Date.now(); await p.evaluate(()=>dev.startMatch('iron',{quick:1,seed:5})); console.log('load ms',Date.now()-t0);
await p.evaluate(()=>{ dev.g.m.serving=1; dev.g.m.placeForServe(true); dev.g.dir.cutNow=true; for(let i=0;i<30;i++) dev.step(1/60); }); await shot('g_a');
console.log(await p.evaluate(()=>JSON.stringify({st:dev.g.m.state,tris:dev.renderer.info.render.triangles,calls:dev.renderer.info.render.calls,n:dev.g.arena.crowdN})));
