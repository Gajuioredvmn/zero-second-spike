// Exercise the selection match in the resident town, not a mock champion.
const err=[],snap=async name=>{if(process.env.SHOTS)await shot('road-'+name,94);};
p.on('pageerror',e=>err.push(e.message));
p.on('console',e=>{if(e.type()==='warning'&&e.text().includes('失敗'))console.log(e.text());});
const click=async sel=>p.locator(sel).first().click({timeout:28000});
const tap=k=>click('[data-road="'+k+'"]');
const verify=(a,m)=>{if(!a)throw Error(m);};
const film=async part=>{
  await p.waitForFunction(k=>dev.encore.active?.ready&&dev.encore.active.film.source.part===k,part,{timeout:38000});
  console.log(part,await p.evaluate(()=>{if(!dev.encore.active.held)dev.encore.toggle();return dev.encore.active.film.title;}));};
const skip=async part=>{await film(part);await click('.acSkip');};
const act=()=>tap('action');
await p.evaluate(async()=>{
  const me={name:'周其安',no:10,h:178,skin:2,hair:3,eye:2,style:2,face:1,band:1,
    spot:'M',team:'tide',build:1,nature:2,voice:'han',sculpt:{}};
  dev.save_.d.me=me;dev.signOn(me);await dev.mugOf();
  dev.save_.d.saga={ch:0,st:1,met:1,op:1,tip:1};
  await dev.openTown();
  const t=dev.tale,W=dev.world;
  t.refresh();W.cut=true;W.frame(.025);
});
await click('#tProfile');await click('.cpRoad');await click('#tCard .big');
await snap('trial');await act();await skip('trial');
await p.waitForFunction(()=>dev.g?.o.street?.goal==='trial');
const selection=await p.evaluate(()=>{
  const {g}=dev,{m}=g;
  dev.step(.03);
  return [g.st.real.map(v=>v.map(k=>k.key)),g.road?.ch,!!dev.tale.S.road];
});
console.log('Trial',selection);verify(selection[1]===0,'week');
await snap('practice');
const res=await p.evaluate(()=>{
  const {renderer:R,g}=dev,{m}=g,render=R.render;
  R.render=()=>{};
  try{
    m.score[1]=6;m.score[0]=4;g.st.got=4;
    m.stats.livePress=2;g.road.live=3.24;
    m.wallP=m.teams[1].rot[1];
    m.point(1,'stuff',{p:m.teams[0].rot[1],kind:'spike',spd:17,opt:'L'});
    for(let j=0;j<900&&!g.ended;j++)dev.step(1/30);
    return [dev.tale.S.road.seat,dev.tale.S.road.years[0].sec,g.ended,m.score,dev.tale.S.road.queue];
  }finally{R.render=render;}
});
console.log('Result',JSON.stringify(res));verify(res[0]?.won===0&&res[1]>0,'trial');
await snap('result');await click('#res button.go');await skip('seat');await snap('route');
await tap('back');
await p.evaluate(()=>{
  dev.tale.S.st=3;dev.tale.refresh();dev.world.frame(.025);dev.tale.routeHub();
});
await snap('first');await act();
await film('pick');await p.evaluate(()=>{dev.encore.seek(1.03);});
await snap('board');await click('.acSkip');await snap('choice');await click('.acPick[data-value="0"]');
await skip('answer');await snap('duel');
await act();await skip('spot');
await p.waitForFunction(()=>dev.g?.o.route&&dev.g?.series);
console.log('match',await p.evaluate(()=>{
  const {g}=dev;
  return [g.o.route,g.m.opt.target,g.m.opt.plan,g.m.teams[0].rot.map(p=>p.key),g.road];
}));
verify(!await p.evaluate(()=>dev.g.m.teams[0].rot.some(q=>q.key==='me')),'reserve');
await snap('firstset');console.log(err);verify(!err.length,'runtime errors');
