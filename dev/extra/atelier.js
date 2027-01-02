// TOUCH=1 SHOTS=1 node dev/play.mjs dev/extra/atelier.js 390 844
const get=s=>p.locator('#make '+s).first();
const click=async s=>{const l=p.locator(s).first();if(process.env.TOUCH==='1')await l.tap();else await l.click();};
const check=(q,m)=>{if(!q)throw Error(m);};
const read=key=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const key='zerospike.creator.draft.v1';
const draft=()=>read(key);
const draw=async name=>{
  if(!process.env.SHOTS)return;
  await p.waitForTimeout(220);
  await p.evaluate(()=>{dev.world.cut=true;dev.world.frame(.02);});
  await p.waitForTimeout(360);await shot((process.env.NAME||'at-')+name,92);
};
const set=async(k,n)=>get('[data-knob='+k+']').evaluate((e,n)=>{
  e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));
},n);
const load=async text=>{
  await click('.acBook');await get('.acSeed').fill(text);await click('.acHot');
};
const begin=async()=>{
  await p.waitForFunction(()=>dev.world?.hero&&document.querySelector('.hmG'));await click('.hmG');await get('.acBook').waitFor();
};
await p.addInitScript(()=>window.__hold=true);
await begin();
const before=await draft();
for(const [width,height] of [[320,568],[360,720],[414,896],[960,500]]){
  await p.setViewportSize({width,height});
  await p.waitForFunction(()=>{const r=document.querySelector('#stage').getBoundingClientRect();return Math.abs(r.height-innerHeight)<1;});
  const layout=await p.evaluate(()=>{
    const q=s=>document.querySelector(s),r=q('#stage').getBoundingClientRect();
    const visible=['.acBook','.acAngles','.mkFine','.acTabs','.mkS','.mkE']
      .every(s=>{const e=q(s),b=e.getBoundingClientRect();return b.left>=r.left-.5&&b.right<r.right+.5&&b.bottom<=r.bottom+.5&&b.height>4;});
    return [r.width<r.height && visible,q('.mkB').scrollWidth<=q('.mkB').clientWidth+1];
  });
  check(layout.every(Boolean),'stage clipped '+width+' '+layout);
}
await p.setViewportSize({width:390,height:844});
await click('#make .mkS button:nth-child(3)');
await set('projection',74);await set('rebound',63);
await draw('body');
const tuning=await draft();
check(tuning.sculpt.projection===74&&tuning.sculpt.rebound===63,'body adjustments');
await click('#make .mkS button:nth-child(1)');
await load('305');const base=await draft();
check(base.sculpt.projection===74&&base.sculpt.rebound===63,'face seed changed body');
check(base.name===before.name&&base.h===before.h&&base.parts.eyes,'seed');
await draw('seed');
await click('.acTabs [data-part=eyes]');await click('.acShow');
check(await p.locator('.acGrid .partIcon').count()===59 && await p.locator('.acGrid .fc').count()===0,'incomplete gallery');
await draw('gallery');
await click('.acGrid [data-source="7"]');
await set('mix',63);await set('tilt',-45);await set('eyeH',22);
const edit=await draft();
check(edit.parts.eyes[0]===7&&edit.parts.eyes[1]===63&&edit.sculpt.tilt===-45,'mix');
await click('.acPin');await click('.mkD');
check((await draft()).sculpt.tilt===-45&&(await draft()).face===edit.face,'lock');
await click('.acHistory button:first-child');check(JSON.stringify(await draft())===JSON.stringify(edit),'undo');
await click('.acHistory button:last-child');await click('.acHistory button:first-child');
await click('.acAngles button:nth-child(3)');await draw('eyes');
await click('.acBook');const code=await get('.acCode').inputValue();
await get('.acSeed').fill(code.slice(0,-2));await click('.acHot');
check(await get('.acMessage').textContent(),'bad code accepted');
await click('.acLine .acAlt');await get('.acSlot img').waitFor();await draw('book');
await click('.acSheetTop .acTool');await click('.mkD');await load(code);
check(JSON.stringify((await draft()).parts)===JSON.stringify(edit.parts),'code');
await p.reload();await p.waitForFunction(()=>window.dev);await begin();
const saved=await draft();
check(saved.sculpt.rebound===63&&saved.sculpt.projection===74&&saved.name===edit.name&&saved.sculpt.tilt===-45&&saved.parts.eyes[1]===63,'lost draft');
console.log('creator',saved.name,code,'draft/locks/history/gallery OK');
await p.evaluate(async()=>{
  const me=JSON.parse(localStorage.getItem('zerospike.creator.draft.v1'));
  me.team='bolt';me.spot='M';me.sculpt.size=19;me.sculpt.tension=-36;
  const save=dev.save_.d;save.me=me;dev.signOn(me);
  save.saga={ch:2,st:1,met:1,op:1,tip:1};
  await dev.openTown();dev.world.cut=true;
});
const openEdit=async()=>{
  await click('#tProfile');
  const a=p.locator('#pro .cpSchedule').filter({hasText:'球員造型'});await a.click();await get('.acBook').waitFor();
};
await openEdit();
const player=()=>p.evaluate(()=>JSON.parse(JSON.stringify(dev.save_.d.me)));
const first=await player();const old=await p.evaluate(()=>JSON.stringify(dev.tale.S.pro));
await load('2218');await click('#make .mkS button:nth-child(3)');
check(await get('[aria-label="身高"]').count()===0,'signed player changed height');
await set('rebound',-48);await click('.mkE .alt');await p.waitForFunction(()=>dev.world?.mode==='career');
check(JSON.stringify(first)===JSON.stringify(await player()),'cancel changed appearance');
await click('#pro .cpBack');await openEdit();
await click('.acBook');await click('.acSlot');await click('.acTabs [data-part=mouth]');await set('lipZ',78);
await click('.mkS button:nth-child(2)');await click('.acShow');await click('.acGrid [data-source="52"]');
await click('#make .mkS button:nth-child(3)');await set('projection',39);await set('rebound',91);
await click('.mkE .go:not(.alt)');await p.waitForFunction(()=>dev.world?.mode==='career');
const last=await player();
check(last.sculpt.rebound===91&&last.sculpt.projection===39&&last.h===first.h&&last.build===first.build&&last.sculpt.lipZ===78&&last.sculpt.tension===-36&&last.sculpt.size===19&&last.style===52&&last.team==='bolt'&&last.spot==='M'&&last.name===first.name,'makeover persisted partial or wrong');
check(old===await p.evaluate(()=>JSON.stringify(dev.tale.S.pro)),'career data changed');
check((await read('zerospike')).me.style===last.style,'storage');
await draw('signed');await click('#pro .cpBack');
await p.reload();await p.waitForFunction(()=>window.dev?.world?.hero);
check(JSON.stringify(last)===JSON.stringify(await player()),'signed reload');
console.log('atelier: appearance, cancel & save, team, attributes and campaign intact');
