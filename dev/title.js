// every moment of the living title screen
await p.waitForTimeout(1200); await p.evaluate(()=>{ window.__hold=true; const R=dev.renderer; window.rr=R.render.bind(R); });
for(let i=0;i<(+(process.env.N||8));i++){ await p.evaluate(k=>{ const R=dev.renderer; R.render=()=>{}; for(let i=0;i<k-1;i++) dev.title.frame(1/60); R.render=window.rr; dev.title.frame(1/60); },+(process.env.K||150)); await shot('ti_'+i,90); }
