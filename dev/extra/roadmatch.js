// A UI bot plays all rallies. The first interval is closed and reopened.
p.setDefaultTimeout(150000);
const snap=async key=>{if(process.env.SHOTS)await shot('long-'+key,92);};
const ok=(x,msg)=>{if(!x)throw Error(msg);};
const tap=async s=>p.locator(s).first().click();
const action=()=>tap('[data-road=action]');
await p.evaluate(async()=>{
  window.__hold=true;window.__breaks=true;
  const me={name:'王映潔',no:7,h:168,skin:3,hair:2,eye:1,style:2,face:2,band:0,
    spot:'O',team:'iron',build:1,nature:1,voice:'han',sculpt:{}};
  dev.save_.d.me=me;dev.signOn(me);await dev.mugOf();
  dev.save_.d.saga={ch:0,st:3,met:1,op:1,tip:1};
  await dev.openTown();
  const t=dev.tale,{S}=t;
  t.routeHub();document.querySelector('#tCard .big').click();
  await new Promise(r=>setTimeout(r,50));document.querySelector('[data-road=back]').click();
  S.road.seat={won:0,club:'iron',ch:0,first:0};
  S.road.reserve='0.0.1.0.0.0.iron';
  S.road.years[0].choices.push({index:0,task:'kill',role:0});
  t.refresh();dev.world.frame(.03);t.routeHub();
});
await action();
let before=0;
for(let k=0;k<3;k++){
  await p.waitForFunction(k=>dev.g?.o.route&&dev.g?.series?.sets.length===k&&!dev.g.ended,k);
  const q=await p.evaluate(async k=>{
    const {uiBot}=await import('./dev/bot/uibot.mjs');
    const g=dev.g,bot=uiBot({sig:.052,seed:34+k}),m=g.m,r=g.road;
    const me=()=>m.teams[0].rot.some(v=>v.key==='me');
    const wait=()=>new Promise(r=>setTimeout(r,3));
    const draw=dev.renderer.render;
    const start=r.time,rotation=me(),first=m.score.slice();let sub,played;
    try{
      dev.renderer.render=()=>{};
      for(let n=0;n<47000&&!g.ended;n++){
        if(g.lu)g.lu.skip=true;
        if(g.hd?.on){
          if(['in','talk'].includes(g.hd.step))document.getElementById('hGo').click();
          if(g.hd.step==='ring'||g.hd.step==='swap'&&g.hd.out?.length)g.hd.tap();
          if(n%8===0)await wait();
        }
        if(document.querySelector('#tut:not(.hide)')){
          document.getElementById('tut').classList.add('hide');g.stop=false;
        }
        bot.frame(1/30);dev.step(1/30);
        if(me()&&!sub)sub=m.score.slice();
        if(m.state==='point'&&m.rt-m.stR>1.1)m.skip=true;
        if(n%75===0)await wait();
      }
    }finally{dev.renderer.render=draw;}
    if(!g.ended)throw Error('stalled '+[m.state,m.score,g.hd?.step]);
    const w=dev.tale.S.road.years[0];
    return {start,end:g.road.time,sec:w.sec,rotation,sub,first,sets:g.series.sets,days:w.days.length,
      attempts:w.attempts,grade:g.personal?.grade,task:g.personal?.challenge,
      live:m.stats.livePress,points:g.road.points,plays:m.stats.press};
  },k);
  console.log(JSON.stringify(q));ok(q.start===before&&q.end>before,'preserve time');
  if(!k)ok(q.sub&&!q.rotation,'win place from bench');
  await snap('set'+k);
  if(q.days){
    ok(q.days===1&&q.attempts===1&&Math.abs(q.sec-q.end)<.01,'commit one match');
    ok(q.task?.task==='kill','task tracked');break;
  }
  before=q.end;
  if(k)await tap('.interNav button:last-child');
  else{
    await tap('.interNav button:first-child');
    await p.waitForSelector('[data-road=action]');
    await snap('resume');await action();
  }
}
await tap('#res button.go');
await p.waitForFunction(()=>dev.encore.active?.ready);
await p.evaluate(()=>dev.encore.toggle());
await tap('.acSkip');
await p.waitForSelector('[data-road=swap0]');
await snap('train');
await tap('[data-road=back]');
await p.evaluate(()=>{
  const t=dev.tale;t.S.road.years[0].sec=3600;t.routeHub();
});
await action();await p.waitForFunction(()=>dev.encore.active?.ready);
await p.evaluate(()=>dev.encore.toggle());await tap('.acSkip');
await p.waitForSelector('[data-road=action]');await snap('week2');
ok(await p.evaluate(()=>dev.tale.S.road.years[0].episodes.length===1&&dev.world.mode==='note'),'advance');
console.log('First episode complete');
