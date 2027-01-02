// TOUCH=1 node dev/play.mjs dev/extra/career-season.js 390 844
// Exercise both a failed load and a full match. Keep the user's original
// timeouts available for the entire game, including the coach substitution.
p.setDefaultTimeout(120000);
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
const click=s=>process.env.TOUCH==='1'?p.locator(s).first().tap():p.locator(s).first().click();
const tab=id=>click('[data-season="'+id+'"]');
const snap=async name=>{if(process.env.SHOTS)await shot('season-'+name,92);};
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
await p.evaluate(async()=>{
  window.__hold=true;window.__breaks=true;
  const me={name:'林海音',no:6,h:176,skin:1,hair:2,eye:2,style:2,face:2,band:1,
    spot:'W',team:'iron',build:1,nature:2,sculpt:{projection:60,rebound:75}};
  dev.save_.d.me=me;dev.signOn(me);await dev.mugOf();
  dev.save_.d.saga={ch:0,st:1,met:1,op:1,tip:1};dev.save_.d.lv='easy';
  await dev.openTown();
  const t=dev.tale,W=dev.world;
  t.refresh();W.cut=true;W.frame(.025);
  const league=t.io.league;
  t.io.league=async()=>{
    t.io.league=league;
    return {quit:true,failed:true};
  };
});
await click('#tProfile');await click('.cpSeason');
for(const id of ['table','league','career','market','home']){
  await tab(id);await snap(id);
}
const before=await p.evaluate(()=>[dev.tale.season.token,dev.save_.d.rpg.money]);
await tab('advance');
await p.waitForSelector('#pro.ss .ssNotice');
check(await p.evaluate(token=>dev.tale.season.token===token&&dev.world.on&&!dev.g,before[0]),'failed load recorded a game');
await tab('advance');
await p.waitForFunction(()=>dev.g&&dev.g.o.fixture,null,{timeout:150000});
const stats=await p.evaluate(async shots=>{
  const {uiBot}=await import('./dev/bot/uibot.mjs');
  const g=dev.g,bot=uiBot({sig:.045,seed:34}),fx=g.o.fixture,m=g.m;
  if(fx.results.length!==3||fx.starter)throw Error('rookie or fixture');
  const me=()=>m.teams[0].rot.some(r=>r.key==='me');
  const wait=()=>new Promise(r=>setTimeout(r,3));
  const draw=dev.renderer.render,events=[],old=g.on.bind(g);
  g.on=e=>{
    if(e.type==='point')events.push([e.score.join('-'),m.tmo[0],me()]);
    old(e);
  };
  let sub=false;
  try{
    dev.renderer.render=()=>{};
    for(let n=0;n<21000&&!g.ended;n++){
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
      if(me())sub=true;
      if(m.state==='point'&&m.rt-m.stR>1.1)m.skip=true;
      if(n%50===0)await wait();
    }
  }finally{dev.renderer.render=draw;}
  if(!g.ended)throw Error('match stalled '+[m.state,m.score,g.hd?.step]);
  if(shots)dev.step(1/30);
  return {events,sub,score:m.score,report:g.personal,stats:dev.tale.season.d.box.me,
    money:dev.save_.d.rpg.money,week:dev.tale.season.day,line:document.querySelector('.cpReport').textContent};
},!!process.env.SHOTS);
const {events,sub,score,report,stats:mine,money,week,line}=stats;
check(sub&&events.every(e=>e[1]===2)&&!events[0][2]&&events.at(-1)[2],'coach took a timeout or failed to sub');
check(week===1&&mine.games===1&&mine.points===report.stats.points,'stat line');
check(report.salary===(report.won?26:16)&&money>=before[1]+report.salary&&line.includes('合約收入'),'pay');
await snap('result');await click('#res .go');
await p.waitForSelector('#pro.ss .ssPress');
await snap('press');await tab('answer0');
await p.waitForSelector('.acSkip');
await p.locator('.acSkip').click();
await p.waitForSelector('.afterFilm',{state:'detached'});
await tab('table');await tab('prev');
await snap('games');await tab('league');await snap('leaders');await tab('exit');
const ok=await p.evaluate(()=>{
  const {world:w,tale:t}=dev;
  const s=JSON.parse(localStorage.zerospike).saga;
  return w.mode==='walk'&&!w.mapOpen&&w.hero.k==='me'&&s.season.days.length===1&&
    s.season.media.length===1&&!s.season.interview&&t.S.ch===0&&t.S.st===1&&
    w.hero.c.look.sculpt.projection===60&&w.hero.c.look.sculpt.rebound===75;
});
check(ok&&!errors.length,'return '+errors.join());
console.log('Season: retry, substitute, score',score,'salary',report.salary,'interview, storage and return OK');
