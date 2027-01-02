// TOUCH=1 node dev/play.mjs dev/extra/studio.js 412 915
// Work through the same controls as a new player. Reload after signing
// for a different club so that a hard-coded team/slot cannot pass.
p.setDefaultTimeout(120000);
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
const get=selector=>p.locator(selector).first();
const press=selector=>process.env.TOUCH==='1'?get(selector).tap():get(selector).click();
const wait=fn=>p.waitForFunction(fn,null,{timeout:120000});
const check=(cond,msg)=>{if(!cond)throw Error(msg);};
const tab=id=>press('#studio [data-tab="'+id+'"]');
const whenReady=()=>wait(()=>dev.studio?.view.c && document.querySelector('.st-loader.hide') && !document.querySelector('#studio').inert);
const step=async(id,n)=>get('#ed-'+id).evaluate((el,n)=>{
  el.value=n;
  for(const name of ['input','change'])el.dispatchEvent(new Event(name,{bubbles:true}));
},n);
const draw=async n=>{
  await p.evaluate(n=>{
    if(n==='home'||n==='made'||n==='town'||n==='kit-entry'||n==='home2')dev.world.frame(.033);
    else if(n==='game')dev.g.frame(.033);
    else if(!document.querySelector('#studio.hide')){
      const d=dev.studio;
      d.view.spin=d.view.yaw;
      d.view.distance=0;
      d.frame(1/60,innerWidth,innerHeight);
    }
  },n);
  if(process.env.SHOTS)await shot('st-'+n,90);
};
const saveNow=async()=>{
  await press('.st-save');
  await wait(()=>!document.querySelector('#studio').inert && document.querySelector('.st-save').disabled);
};
await p.addInitScript(()=>window.__hold=true);
await p.evaluate(()=>window.__hold=true);
await draw('home');
await press('#bRosterEdit');await whenReady();
await press('.st-who');
const all=await p.evaluate(()=>{
  const keys=[],teams=[];
  for(const t of [...document.querySelectorAll('.st-team')]){
    t.click();
    teams.push(t.dataset.team);
    for(const a of document.querySelectorAll('.st-person'))keys.push(a.dataset.key);
  }
  return [teams,keys];
});
check(new Set(all[1]).size===78,'Missing players '+all[1]);
await press('.st-team[data-team=gale]');
check(await get('.st-person[data-key=me] i').evaluate(el=>el.style.backgroundImage.includes('data:image')),'Missing custom portrait');
await draw('roster');
await press('.st-team[data-team=iron]');
await press('.st-person[data-key=i_goggle]');
await wait(()=>dev.studio.view.key==='i_goggle');await whenReady();
await tab('eyes');await step('iris',51);await tab('kit');await step('size',-17);
await saveNow();
check(await p.evaluate(()=>JSON.parse(localStorage.getItem('zerospike.appearance.v1.i_goggle')).edit.iris===51),'Opponent save');
await press('.st-back');await press('.hmG');await get('#make .mkFine').waitFor();
await draw('made');
await press('.mkFine');await whenReady();
check(await get('.st-who').isDisabled(),'Player changed within creator');
await step('w',53);await press('.st-before');
check(await get('#ed-w').inputValue()==='0','Undo');
await press('.st-after');await tab('colour');await press('[data-colour=hairTone][data-n="4"]');
await draw('colour');await saveNow();await press('.st-back');
await press('.mkS button:nth-child(3)');await draw('kit-entry');
await press('.mkFine');await whenReady();await step('size',82);await step('level',-22);
await step('space',16);await step('tension',65);await step('softness',58);await draw('kit');
await press('.st-mode');await press('[data-action=hop]');
const moving=await p.evaluate(()=>{
  const v=dev.studio.view,a=v.actor,c=v.c;
  if(a.move!=='hop')return false;
  let min=0,max=0;
  for(let i=0;i<103;i++){
    a.step(1/60);
    min=Math.min(min,c.support.x);max=Math.max(max,c.support.x);
  }
  return max-min>.015&&c.look.softness===.58;
});
check(moving,'Jump preview');
await press('.st-freeze');await draw('landed');
check(await p.evaluate(()=>dev.studio.view.paused),'Freeze preview');
await press('.st-mode');await press('[data-action=shift]');
check(await p.evaluate(()=>!dev.studio.view.paused&&dev.studio.view.actor.move==='shift'),'Weight transfer preview');
await press('.st-mode');await press('[data-action=bend]');
check(await p.evaluate(()=>!dev.studio.view.paused&&dev.studio.view.actor.move==='bend'),'Preview change');
await saveNow();await press('.st-back');
await press('.mkE .go:not(.alt)');await press('.tmH button:last-child');
await press('.mkE .go:not(.alt)');
await wait(()=>dev.world?.on && !dev.world.view && dev.tale && !document.querySelector('#town.hide'));
await draw('town');
const record=await p.evaluate(()=>JSON.parse(localStorage.getItem('zerospike')));
console.log('signed', record.me.team,record.me.sculpt);
check(record.me.team!=='gale' && record.me.sculpt.w===53 && record.me.sculpt.size===82 && record.me.sculpt.hairTone===4,'Draft failed');
await p.reload({timeout:120000});await wait(()=>window.dev && !document.querySelector('#title.hide'));
await draw('home2');
const rig=await p.evaluate(()=>[dev.world.hero.c.look.size,dev.world.hero.c.look.tension,dev.world.hero.c.look.hair[1],localStorage.getItem('zerospike.creator.draft.v1')]);
check(rig[0]===.82&&rig[1]===.65&&rig[2]==='#e1a964'&&!rig[3],'Restored town rig '+rig);
await press('#bRosterEdit');await whenReady();await tab('kit');await step('tension',-68);await saveNow();
await press('.st-back');
check(await p.evaluate(()=>dev.world.hero.c.look.tension===-.68),'Stale rig');
await p.evaluate(()=>dev.startMatch('bolt',{quick:true,seed:38}).then(()=>true));
const match=await p.evaluate(()=>{
  const bodies=[...dev.g.ch].map(([p,c])=>[p.key,c.look.size,c.look.tension,!!c.volume,c.look.softness]);
  return {bodies,squad:dev.save.d.me};
});
console.log('match',match.bodies);
check(match.bodies.every(b=>b[3])&&match.bodies.some(b=>b[0]==='me'&&b[1]===.82&&b[2]===-.68),'Wrong match body');
check(match.bodies.some(b=>b[0]==='me'&&b[4]===.58),'Lost softness');
check(match.bodies.some(b=>b[0]==='i_goggle' && b[1]===-.17),'Wrong teammate body');
await draw('game');
check(!errors.length,errors.join(' / '));
console.log('Editor, 78 players, portraits, creation, team change, reload, town and match OK.');
