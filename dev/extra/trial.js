// HOLD=1 TOUCH=1 SHOTS=1 node dev/play.mjs dev/extra/trial.js 390 844
const check=(v,label)=>{if(!v)throw Error(label);};
const tap=s=>p.locator(s).first()[process.env.TOUCH==='1'?'tap':'click']({timeout:45000});
const width=p.viewportSize().width;
await p.evaluate(async()=>{
  const me={name:'林海音',no:6,h:176,skin:1,hair:2,eye:2,style:2,face:2,band:1,spot:'W',team:'iron',build:1,nature:2};
  dev.save_.d.me=me;dev.signOn(me);await dev.mugOf();
  dev.save_.d.saga={ch:1,st:1,met:1,op:1,tip:1};await dev.openTown();
  const t=dev.tale,W=dev.world;
  t.refresh();W.cut=true;W.frame(.025);t.menu('ability');W.cut=true;W.frame(.025);
});
const snapshot=()=>p.evaluate(()=>JSON.stringify(dev.save_.d));
const before=await snapshot();
await tap('.cpCompare');
const values=()=>p.locator('.trReport b').allTextContents();
const readout=async()=>{const result=await values();check(result.every(x=>isFinite(Number(x))),result);return result;};
const layout=async()=>{
  const r=await p.evaluate(()=>{
    const f=document.querySelector('#pro .cpPage');
    return [f.scrollWidth-f.clientWidth,Array.from(f.querySelectorAll('button')).filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.textContent)];
  });
  check(r[0]<=1&&!r[1].length,'overflow '+JSON.stringify(r));
};
const home=await readout();
check(+home[0]<+home[1]&&+home[2]<+home[3],home);
await layout();
const picture=async name=>{if(process.env.SHOTS)await shot('trial-'+width+'-'+name,94);};
await picture('pow');
await tap('.trActions button');
await p.waitForFunction(()=>document.querySelector('.trActions button').textContent==='暫停');
await tap('.trActions button');
await tap('.trActions button:last-of-type');
await tap('.trGround button:last-of-type');
const beach=await readout();
check(beach[0]===home[0]&&+beach[2]<+home[2],'sand '+beach);
await tap('.trAim button:first-of-type');await tap('.trSteps button:last-of-type');
await picture('short');
for(let i=2;i<=7;i++){
  await tap('.trStats button:nth-child('+i+')');await layout();
  const v=await readout();
  check(v[0]!==v[1],'no effect '+i+' '+v);
  if(i===7)await picture('sta');
}
await tap('.cpDock .cpPrimary');
check(await p.locator('[data-screen=train]').count(),'back to train');
check(await snapshot()===before,'preview changed save');
await picture('learn');
console.log('OK',width,home,beach);
