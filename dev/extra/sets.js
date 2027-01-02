// HOLD=1 TOUCH=1 SHOTS=1 node dev/play.mjs dev/extra/sets.js 390 844
const snap=async name=>{if(process.env.SHOTS)await shot('sets-'+name,91);};
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
await p.evaluate(async()=>{
  window.__hold=true;dev.save_.d.tut=new Proxy({},{get:()=>1,set:()=>true});
  dev.squad.check();dev.growth.check();
  dev.save_.d.best=3;
  await dev.startMatch('bolt',{quick:1,seed:12});
  dev.step(.02);
});
await snap('serve');
for(const [i,who] of [0,1,0].entries()){
  const r=await p.evaluate(([who,i])=>{
    const {renderer:R,g}=dev,{m}=g,render=R.render;
    R.render=()=>{};
    try {
      const target=i===2?15:25;
      if(m.opt.target!==target)throw Error('bad target '+m.opt.target);
      m.score[who]=target-1;
      m.score[1-who]=i+12;
      if(i===2)m.score[1-who]=9;
      m.wallP=m.teams[who].rot[1];
      m.point(who,'stuff',{p:m.teams[1-who].rot[1],kind:'spike',spd:17,opt:'L'});
      const res=document.getElementById('res');
      for(let j=0;j<900 && res.classList.contains('hide');j++)dev.step(1/30);
      if(res.classList.contains('hide'))throw Error('missing match result');
      return {score:m.score.join('-'),rotation:g.arena.bowl.rotation.y,
        text:res.innerText.slice(0,160),tally:g.series.tally,blocks:g.blockPoints,
        saved:!!JSON.parse(localStorage.zerospike).contests['free-bolt']};
    }finally {R.render=render;}
  },[who,i]);
  console.log(JSON.stringify(r));
  await snap('after'+i);
  if(i===2){check(r.score==='2-1'&&!r.saved&&r.blocks===2,'incorrect finish');break;}
  check(r.saved&&r.rotation===i*Math.PI,'interval');
  const orig=await p.evaluate(()=>dev.g.series.turn);
  await p.locator('.interNav button').nth(1).click();
  check((orig+1)%6===await p.evaluate(()=>dev.g.series.turn),'rotation');
  if(!i){
    await p.locator('.interNav button').first().click();
    await p.waitForFunction(()=>!dev.g||dev.g.demo);
    await p.evaluate(async()=>{
      const d=dev.save_.d;
      d.contests=JSON.parse(localStorage.zerospike).contests;
      await dev.startMatch('bolt',{quick:1,seed:99});
    });
  }else await p.locator('.interNav button').last().click();
  await p.waitForFunction(n=>dev.g?.series?.sets?.length===n&&!dev.g.ended&&document.getElementById('res').classList.contains('hide'),i+1);
}
