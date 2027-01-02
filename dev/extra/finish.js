// HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/finish.js
// Seed 38 is a left-handed diagonal kill. The second seed ends in front
// of the receiver. The compositor is checked separately in finish-plan.
const err=[];
p.on('pageerror',e=>err.push(e.message));
const check=(b,s)=>{if(!b)throw Error(s);};
for(const test of ['play','skip','reduce','chase']){
  await p.emulateMedia({reducedMotion:test==='reduce'?'reduce':'no-preference'});
  const data=await p.evaluate(async test=>{
    const {Bot}=await import('./dev/bot/bot.mjs');
    const {Replay}=await import('./js/replay.js');
    const seed=test==='play'?29:38;
    dev.squad.check();
    dev.save.d.tut=new Proxy({},{get:()=>1,set:()=>true});
    dev.save.d.lv='normal';
    Replay.choice=test==='chase'||test==='reduce';
    await dev.startMatch('bolt',{quick:1,seed});
    const g=dev.g,m=g.m,bot=new Bot(m,{seed,sig:.041,eye:.90,blk:.66});
    g.draw=g.hud=()=>{};
    m.tmo=[0,0];
    const go=()=>dev.step(1/30);
    for(let i=0;i<910&&m.state!=='point';i++){bot.frame(1/30);go();}
    if(m.state!=='point'||m.score.join()!=='1,0')throw Error('missing rally');
    for(let n=0;n<52&&!g.repB&&m.state==='point';n++)go();
    const type=g.repB?g.rep.kind:'none';
    if(test==='skip')while(g.repB&&m.rt-m.stR<1.03)go();
    return {type,action:getComputedStyle(document.querySelector('#btns')).visibility,
      rep:!document.querySelector('#rep').classList.contains('hide')};
  },test);
  console.log(test,JSON.stringify(data));
  check(data.type===(test==='reduce'?'none':test==='chase'?'chase':'finish'),test+' replay type');
  if(test!=='reduce')check(data.rep&&data.action==='hidden',test+' controls');
  if(test==='skip')await p.touchscreen.tap(175,336);
  const state=await p.evaluate(()=>{
    const g=dev.g,m=g.m;
    let n=0,seq=[],snap=false,land=false;
    const skip=m.skip;
    while(n<310&&m.state==='point'){
      const r=g.rep;
      if(g.repB&&r.finish){
        const q=r.finish;
        if(seq.at(-1)!==q.segment)seq.push(q.segment);
        if(r.justHit)snap=true;
        if(q.bounced)land=true;
      }
      dev.step(1/30);n++;
    }
    return {n,seq,snap,land,skip,state:m.state,score:m.score.join(),shown:!!g.repB,
      clean:!g.rep.tracking&&!g.repDone&&document.querySelector('#rep').classList.contains('hide')
        &&!document.querySelector('#hud').classList.contains('ballCam')};
  });
  console.log(test,JSON.stringify(state));
  if(test==='skip')check(state.skip&&state.n<6,'skip');
  if(test==='play')check(state.seq.join()==='0,1,2'&&state.land&&state.snap,'missing beat');
  check(state.clean&&!state.shown&&state.state==='preServe'&&state.score==='1,0','restore');
}
check(err.length===0,err.join(','));
