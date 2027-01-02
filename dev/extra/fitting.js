// HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/fitting.js
const errors=[],draftKey='zerospike.creator.draft.v1';
p.on('pageerror',e=>errors.push(e.message));
const check=(v,msg)=>{if(!v)throw Error(msg);};
const tap=async s=>p.locator(s).first().tap();
const tab=t=>tap('#make .mkS [data-tab='+t+']');
const draft=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),draftKey);
const setup=()=>p.waitForFunction(()=>window.dev?.world?.hero&&document.querySelector('.hmG'));
const title=()=>p.waitForFunction(()=>!document.querySelector('#title').classList.contains('hide'));
const scene=async(name,t=0)=>{
  await p.evaluate(async t=>{
    const w=dev.world;
    const a=w.fittingAction;
    if(a)await a.owner.ready;
    if(a?.page==='motion'&&a.mode!=='idle2')for(let i=0;i<Math.ceil(t*60);i++)a.step(1/60,w.hero,w.m);
    w.cut=true;w.frame(1/60);
  },t);
  const visible=await p.evaluate(()=>[...dev.world.an.values()].filter(a=>a.c.group.visible).length);
  check(visible===1,name+' visible '+visible);
  if(process.env.SHOTS){await p.waitForTimeout(290);await shot(name,95);}
};
const confirm=()=>tap('.mkE .go:not(.alt)');
const pick=k=>tap('.fitList [data-pick='+k+']');
const panels=async(type,signed=false)=>{
  await tab(type);
  check(await p.locator('.fitChoose').count()===(type==='voice'?77:59),'missing catalogue');
  check(await p.locator('#make .mkS button').count()===(signed?5:7),'tabs');
  for(const [width,height]of [[320,568],[390,844],[430,932],[390,844]]){
    await p.setViewportSize({width,height});
    await p.waitForFunction(()=>Math.abs(document.querySelector('#stage').getBoundingClientRect().height-innerHeight)<1);
    const ok=await p.evaluate(()=>{
      const b=document.querySelector('#make .mkB');
      const tabs=Array.from(document.querySelectorAll('#make .mkS button'));
      return b.scrollWidth<=b.clientWidth+1 && tabs.every(t=>t.scrollWidth<=t.clientWidth+1)&&
        document.querySelector('#make .mkE').getBoundingClientRect().bottom<=innerHeight+1;
    });
    check(ok,'overflow '+width+' '+type);
  }
};
await p.addInitScript(()=>window.__hold=true);
await setup();await tap('#bStudio');await scene('self');
check(!await draft(),'saved before accepting');
check(!await p.locator('#make .st-roster,#make [data-player]').count(),'roster in creator');
await panels('motion');await scene('celebrate',.82);
await tap('.fitMoves [data-move=sad]');await pick('elegant');await scene('mistake',.77);
const clip=()=>p.evaluate(()=>{const w=dev.world,a=w.fittingAction;return [a.motion,a.voice,a.mode,a.elapsed,w.hero.p.act.k,!!w.hero.a.card?.J?.mistake];});
const loss=await clip();
check(loss[0]==='elegant'&&loss[4]==='sad'&&loss[5]&&loss[3]>.75,'loss '+loss);
await tap('.fitPlay');await scene('pause',.4);check(loss[3]===(await clip())[3],'pause');
await tap('.fitMoves [data-move=hop]');await scene('jump',.90);
await tap('.fitMoves [data-move=spike]');await scene('spike',.79);
await panels('voice');await scene('voices');
await p.locator('.fitSelect').selectOption('fierce');
const row=p.locator('.fitOpt').filter({has:p.locator('[data-pick=i_cannon]')});
await row.locator('.fitAudition').tap();
await p.waitForFunction(()=>dev.world.fittingAction.snd.calls.last?.name?.includes('i_cannon'));
check((await clip())[1]!=='i_cannon','preview selected the voice');
await pick('i_cannon');
check((await clip())[0]==='elegant','voice altered motion');
await scene('audition');
check(await p.evaluate(async()=>{
  const { SIGNATURE }=await import('./js/film.js');
  const d=dev.world.hero.p.d;
  return d.voice==='i_cannon'&&d.motion==='elegant'&&SIGNATURE.me===SIGNATURE.elegant;
}),'recording changed playable animation');
await tap('.fitPlay');await tab('motion');
check(await p.evaluate(()=>!dev.world.fittingAction.snd.calls.preview),'audition survived tab');
await confirm();await title();
const saved=await draft();
check(saved.motion==='elegant'&&saved.voice==='i_cannon','choice not saved');
check(await p.evaluate(()=>!dev.save_.d.me),'draft signed a career');
await tap('#bStudio');await tab('voice');await tap('.fitAuto');
await tap('.mkE .alt');await title();
check(JSON.stringify(saved)===JSON.stringify(await draft()),'cancel changed draft');
await p.reload();await setup();
await tap('.hmG');await p.locator('#make .mkS').waitFor();
await tab('motion');
check((await clip()).slice(0,2).join('/')==='elegant/i_cannon','reload');
await tap('.mkE .alt');await title();
console.log('unsigned OK');
await p.evaluate(k=>{
  const me=JSON.parse(localStorage.getItem(k));
  me.team='bolt';me.spot='M';me.h=183;me.no=14;
  const d=dev.save_.d;d.me=me;d.saga={ch:2,st:1,met:1,op:1,tip:1};
  localStorage.setItem('zerospike',JSON.stringify(d));
},draftKey);
await p.reload();await setup();
const stats=()=>p.evaluate(async()=>{
  const {PLAYERS}=await import('./js/config.js');
  const {motion,voice,...rest}=PLAYERS.me;
  return [motion,voice,JSON.stringify(rest),JSON.stringify(dev.save_.d.saga)];
});
const original=await stats();
await tap('#bStudio');await panels('motion',true);await pick('quick');
await scene('signed',.65);await tab('voice');await pick('ace');await confirm();await title();
const actual=await stats();
check(actual[0]==='quick'&&actual[1]==='ace'&&actual[2]===original[2]&&actual[3]===original[3],'signed player changed '+actual.slice(0,2));
check(await p.evaluate(()=>!dev.world.fittingAction&&dev.world.view==='title'),'preview leaked');
await p.reload();await setup();
check(JSON.stringify(await stats())===JSON.stringify(actual),'signed reload');
check(await p.evaluate(async()=>{
  const { SIGNATURE }=await import('./js/film.js');
  return SIGNATURE.me===SIGNATURE.quick&&dev.world.hero.p.d.voice==='ace';
}),'motion after reload');
check(!errors.length,errors.join('; '));
console.log('77 voices, 59 movement styles, 1 model, mute on switch, independent choices, draft, cancel, signed save and reload OK');
