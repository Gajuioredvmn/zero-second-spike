// HOLD=1 TOUCH=1 SHOTS=1 node dev/play.mjs dev/extra/tryout.js 390 844
const check=(v,label)=>{if(!v)throw Error(label);};
const tap=s=>p.locator(s).first()[process.env.TOUCH==='1'?'tap':'click']({timeout:45000});
const width=p.viewportSize().width;
await p.evaluate(async h=>{
  const me={name:'林海音',no:6,h,skin:1,hair:2,eye:2,style:2,face:2,band:1,spot:'W',team:'iron',build:1,nature:2};
  dev.save_.d.me=me;dev.signOn(me);await dev.mugOf();
  dev.save_.d.saga={ch:1,st:1,met:1,op:1,tip:1};await dev.openTown();
  const t=dev.tale,W=dev.world;
  t.refresh();W.cut=true;W.frame(.025);t.menu('ability');W.cut=true;W.frame(.025);
},Number(process.env.HEIGHT||176));
const snapshot=()=>p.evaluate(()=>JSON.stringify(dev.save_.d));
const before=await snapshot();
await tap('.cpCompare');
await tap('.trSteps button:last-of-type');
if(process.env.DEEP)await tap('.trAim button:last-of-type');
const names=['pow','jump','rec','spd','blk','srv','sta'];
const seek=ms=>p.locator('.toRange').evaluate((el,ms)=>{el.value=ms;el.dispatchEvent(new Event('input'));},ms);
const photo=async n=>{if(process.env.SHOTS)await shot('paired-'+width+'-'+n,95);};
for(const [i,key] of names.entries()){
  if(process.env.ONLY&&!process.env.ONLY.split(',').includes(key))continue;
  if(i)await tap('.trStats button:nth-child('+(i+1)+')');
  if(key==='srv')await tap('.trGround button:last-of-type');
  const button=await p.locator('.trDemo').boundingBox();
  const dock=await p.locator('.cpDock').boundingBox();
  if(width===320&&key==='pow')check(button.y+button.height<=dock.y+1,'demo behind dock');
  if(key==='pow'&&process.env.CANCEL){
    await tap('.trDemo');await p.keyboard.press('Escape');
    await p.waitForSelector('.toCompare',{state:'detached'});
    check(before===await snapshot(),'cancelled comparison changed save');
  }
  await tap('.trDemo');
  await p.waitForSelector('.toCompare:not(.toLoad), .toLoading:has-text("未能")',{timeout:90000});
  check(await p.locator('.toLoad').count()===0,'loading '+key);
  const result=await p.locator('.toResult').allTextContents();
  const metrics=()=>p.locator('.toValue').allTextContents();
  const start=await metrics();
  check(result[0]!==result[1]&&!result.some(r=>/undefined|NaN/.test(r)),'result '+key+' '+result);
  await photo(key);
  const layout=()=>p.locator('.toCompare').evaluate(a=>Array.from(a.querySelectorAll('button, .toTag, .toValue, .toResult, .toHead, .toTime')).filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.textContent));
  const flow=await layout();check(!flow.length,'overflow '+flow.join('|'));
  if(key==='pow'||key==='srv'){
    await tap('.toFloor');
    await photo('land-'+key);
    const rebound=await p.locator('.toResult').allTextContents();
    const cm=await metrics();
    console.log('rebound',rebound,cm);
    check(rebound.every(x=>x.includes('反彈')),'rebound speed');
    check(parseFloat(rebound[0].split(' ')[1])<parseFloat(rebound[1].split(' ')[1]),'faster after upgrade');
    const moved=cm.map(v=>Number(v.split('前進 ')[1].split(' ')[0]));
    check(moved[0]<moved[1],'range at +42ms '+cm);
    check((await layout()).length===0,'floor layout');
    await seek(0);await photo('early-'+key);
    await seek(340);await photo('late-'+key);
    await tap('.toCue');await photo('contact-'+key);
    check((await metrics()).every(s=>s.includes('0.0 cm')),'contact');
    await seek(132);
    check((await metrics()).join()===cm.join(),'scrub');
    await tap('.toFloor');
    check((await metrics()).join()===start.join(),'restore');
  }
  if(!i){
    if(process.env.TURN){
      const v=p.viewportSize();
      await p.setViewportSize({width:v.height,height:v.width});
      await p.waitForFunction(()=>document.querySelector('.toCompare').clientHeight<650);
      await photo('landscape');
      await p.setViewportSize(v);
      await p.waitForFunction(()=>document.querySelector('.toCompare').clientHeight>650);
    }
    await tap('.toAngle');await seek(854);await photo('side');
    await tap('.toPlay');await p.waitForFunction(()=>Number(document.querySelector('.toRange').value)>854);
    await tap('.toPlay');await tap('.toCue');check((await metrics()).join()===start.join(),'reset');
  }
  if(key==='rec'||key==='sta'){
    await seek(key==='sta'?6170:990);await photo(key+'-after');
  }
  console.log(key,result.join(' → '),start.join(' → '),' / ',(await metrics()).join(' → '));
  if(key==='sta')await p.keyboard.press('Escape');
  else await tap('.toClose');
  check(await snapshot()===before,'save changed '+key);
  check(await p.evaluate(()=>!dev.world.tryout&&!document.querySelector('.toCompare')),'cleanup');
}
console.log('Paired OK '+width);
