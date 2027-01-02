// Fresh creator -> real animated prologue, OP, dialogue, selection menu.
// Also recreate final-whistle reload and ensure the film queue empties once.
const err=[],snap=async s=>process.env.SHOTS&&shot('road-'+s,94);
p.setDefaultTimeout(150000);
p.on('pageerror',e=>err.push(e.stack));
const check=(b,m)=>{if(!b)throw Error(m);};
await p.evaluate(async()=>{
  const me={name:'顧子晴',no:11,h:180,skin:2,hair:3,eye:2,style:3,face:2,band:2,
    spot:'S',team:'crown',build:1,nature:3,voice:'setter',sculpt:{}};
  dev.save_.d.me=me;dev.signOn(me);await dev.mugOf();delete dev.save_.d.saga;await dev.openTown();
});
const play=async(part,index,name)=>{
  await p.waitForFunction(part=>dev.encore.active?.ready&&dev.encore.active.film.source.part===part,part);
  console.log('playing',part,await p.evaluate(i=>{
    const e=dev.encore,a=e.active;
    if(!a.held)e.toggle();
    const s=a.film.shots[i];e.seek(s.start+.54*s.dur);
    return [a.film.title,a.film.keys,s.shot];
  },index));
  if(name)await snap(name);
  await p.evaluate(()=>dev.encore.active.skip.click());
};
await play('recap',2,'cold-open');await play('op',4,'op');await play('cold',1,'cold');
const init=await p.evaluate(async()=>{
  const w=dev.world,start=performance.now(),d=[];
  const draw=dev.renderer.render;
  dev.renderer.render=()=>{};
  try{
    for(let i=0;i<250;i++){
      const line=document.getElementById('tBox').innerText;
      if(!d.includes(line))d.push(line);
      if(document.querySelector('.rdHead'))break;
      await new Promise(r=>setTimeout(r,80));
      w.frame(.035);w.next?.();if(performance.now()-start>20000)break;
    }
  }finally{dev.renderer.render=draw;}
  const S=dev.tale.S;
  return {ch:S.ch,st:S.st,road:!!S.road,saw:d.length,mode:w.mode};
});
console.log(init);await p.waitForSelector('.rdHead',{timeout:15000});await snap('newcareer');
check(init.road&&init.st===1,'not enrolled');
await p.evaluate(()=>{
  const t=dev.tale,W=dev.world,S=t.S;
  document.querySelector('[data-road=back]').click();
  S.ch=6;S.st=3;const r=S.road;
  r.seat={won:1,club:'crown',ch:6,first:0,senior:r.senior};
  r.years[6]={...r.years[0],sec:72000,episodes:Array.from({length:20},()=>({met:true,won:true}))};
  t.refresh();W.frame(.03);
  const g={o:{saga:1},away:t.C.rival,m:{score:[3,1],over:true},breath:()=>({})};
  t.settleOfficial(g,true);t.settleOfficial(g,true);
  window.returned=dev.openTown();
});
await play('cliff',1,'cliff');await play('ending',4,'ending');
await play('ed',2,'ed');await play('next',3,'next');
const end=await p.evaluate(async()=>{
  await window.returned;
  const S=dev.tale.S;return [S.ch,S.st,S.road.queue.length,S.road.years[6].final.score,dev.world.mode];
});
console.log(end);check(end[0]===7&&end[1]===9&&end[2]===0,'did not settle once');
check(err.length===0,err[0]);
