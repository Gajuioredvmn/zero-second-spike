await p.waitForTimeout(1500); await p.evaluate(()=>{ window.__hold=true; for(let i=0;i<20;i++) dev.title.frame(1/60); }); await shot('ui_title'); 
for (const k of [1,2,3]) { await p.evaluate(()=>{ dev.title.next(); for(let i=0;i<34;i++) dev.title.frame(1/60); }); await shot('ui_title'+k); }
console.log(await p.evaluate(()=>JSON.stringify(dev.title.list)));
