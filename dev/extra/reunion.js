// HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/reunion.js 390 844
// Real world, live rig and HUD. Skip rasterization between inspected poses.
const prefix=process.env.NAME||'reunit';
await p.evaluate(async()=>{
  window.__hold=true;
  const me={name:'林海音',no:19,skin:1,hair:2,eye:2,style:2,face:2,band:1,h:176,build:1,spot:'W',nature:2,team:'gale'};
  dev.save_.d.me=me;dev.signOn(me);await dev.mugOf();
  dev.save_.d.saga={ch:0,st:1,met:1,op:1,tip:1};
  await dev.openTown();
  const w=dev.world;
  if(w.us.length!==3||w.present.length!==1||w.present[0]!==w.hero)throw Error('Wrong lineup on entry');
  if(!document.querySelector('#tSta b')?.textContent.includes('%')||document.querySelector('#tSta .fc'))throw Error('Wrong stamina row');
  const [lead]=w.us;
  const x=-22.5,z=12.9;
  w.stopGuide();
  Object.assign(lead.p,{x,z});w.rest(lead,0);
  w.cut=true;w.calm=30;
  window.checkGroup=(mode,n)=>{
    const r=dev.renderer,render=r.render;
    try{
      r.render=function(a,b){if(a!==w.scene)return render.call(r,a,b);};
      for(let i=0;i<42;i++)w.frame(1/60);
    }finally{r.render=render;}
    w.frame(1/60);
    if(w.mode!==mode||w.present.length!==n||w.hero!==lead||w.us.length!==3)throw Error('Group mismatch '+w.mode+' '+w.present.length);
    const active=w.us.slice(0,n);
    for(const a of w.us){
      const yes=active.includes(a);
      if(w.m.players.filter(q=>q===a.p).length!==Number(yes)||w.an.has(a.p)!==yes||
         (a.c.group.parent===w.scene)!==yes||w.walkers.includes(a)!==yes||(!yes&&a.c.group.visible))
        throw Error('Wrong presence '+mode+' '+a.k);
      for(const b of active)if(yes&&a!==b&&Math.hypot(a.p.x-b.p.x,a.p.z-b.p.z)<.52)throw Error('Overlapping teammates '+a.k);
    }
    return active.map(a=>a.k);
  };
  checkGroup('walk',1);
  window.story=w.say([[w.us[1].k,'準備好了嗎？','ask','smile']]);
  checkGroup('talk',3);
});
await shot(prefix+'story',93);
await p.waitForTimeout(275);
const event=await p.evaluate(async()=>{
  const w=dev.world;
  w.next();await story;checkGroup('walk',1);
  const g=w.cast.get('gate');
  if(!g)throw Error('Missing first challenge');
  await w.wake(g);
  if(g.L?.length!==3)throw Error('Incomplete opponent team');
  window.duel=dev.tale.fight(g,null,true);
  window.bench=w.us[1];
  return checkGroup('foe',3);
});
await shot(prefix+'challenge',93);
await p.locator('#tCard .kU .kW button').nth(1).click();
await p.locator('#tCard .kP button').first().click();
await p.locator('#tCard .kR .alt').click();
const after=await p.evaluate(async()=>{
  await duel;
  const w=dev.world;
  checkGroup('walk',1);
  if(w.us.some((a,i)=>a.k!==dev.tale.S.trio[i])||w.us.includes(bench)||bench.c.group.parent||w.an.has(bench.p))
    throw Error('Swap left the old teammate on stage');
  window.duel=dev.tale.fight(w.cast.get('gate'),null,true);
  const active=checkGroup('foe',3);
  document.querySelector('#tCard .kR .alt').click();
  await duel;checkGroup('walk',1);
  return active;
});
await shot(prefix+'solo',93);
console.log('Group',event,'=>',after);
