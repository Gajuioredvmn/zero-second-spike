// HOLD=1 TOUCH=1 SHOTS=1 node dev/play.mjs dev/extra/review.js 390 844
p.setDefaultTimeout(90000);
const fail=[],check=(ok,msg)=>{if(!ok)throw Error(msg);};
p.on('pageerror',e=>fail.push(e.message));
const click=s=>p.locator(s).first()[process.env.TOUCH==='1'?'tap':'click']();
const pic=async id=>{if(process.env.SHOTS)await shot('pview-'+p.viewportSize().width+'-'+id,94);};
const play=async()=>p.evaluate(async()=>{
  const {fresh}=await import('/game/js/career.js');
  const {uiBot}=await import('/game/dev/bot/uibot.mjs');
  const me={...fresh(),name:'林海音',no:10,team:'gale'};
  dev.save.d.me=me;dev.signOn(me);
  dev.save.d.tut=new Proxy({},{get:(_,k)=>k==='toJSON'?undefined:1,set:()=>true});
  dev.save.d.lv='normal';
  const seed=5;
  await dev.startMatch('iron',{quick:1,seed,target:4});
  const g=dev.g,m=g.m,bot=uiBot({seed,sig:.041,eye:.9,blk:.66});
  const draw=dev.renderer.render;dev.renderer.render=()=>{};
  for(let i=0;i<36000;i++){
    bot.frame(1/60);dev.step(1/60);
    if(g.ended){
      dev.renderer.render=draw;dev.step(.01);
      return [m.score,g.pointbook.points.map(q=>[q.n,q.label,q.touches.length,q.end-q.floor.t])];
    }
  }
  throw Error('match stalled');
});
const [score,info]=await play();
console.log('match',score,info);
const count=score[0]+score[1];
check(count===info.length,'missing point');
const state=()=>p.evaluate(()=>JSON.stringify([dev.save.d,dev.g.m.score,dev.g.ended]));
const saved=await state();
await pic('result');await click('.pvOpen');
const checkLayout=async()=>{
 const r=await p.evaluate(()=>{
   const d=document.querySelector('.pvDialog'),s=document.querySelector('.pvScroll');
   const m=document.querySelector('.pvChoose');
   return [d.open,d.scrollWidth-d.clientWidth,s.scrollWidth-s.clientWidth,
      s.scrollHeight-s.clientHeight,m.options.length,document.querySelector('.pvNext').disabled];
 });
 console.log('layout',p.viewportSize().width,r);
 check(r[0]&&r[1]<=1&&r[2]<=1,'overflow '+r);
};
await checkLayout();await pic('last');
check(await p.locator('.pvChoose option').count()===count,'missing option');
await click('.pvPrev');await click('.pvFull');
await p.waitForFunction(()=>+document.querySelector('.pvRange').value>30);
await click('.pvPlay');
await click('.pvLand');
check(await p.locator('.pvPhase').innerText()==='首次觸地','floor');
await click('.pvPlay');
await p.waitForFunction(()=>document.querySelector('.pvPhase').textContent==='反彈');
await click('.pvLand');await pic('prev');
const tile=p.locator('.pvTile:not([disabled])').first();
const filt=+await tile.locator('b').innerText();
await click('.pvTile:not([disabled])');
check(await p.locator('.pvChoose option').count()===filt,'wrong count');
await pic('filter');
await click('.pvAll');
for(const [width,height] of [[320,568],[844,390],[420,892]]){
  await p.setViewportSize({width,height});
  await checkLayout();await pic('size');
}
await click('.pvClose');
await p.waitForSelector('.pvDialog',{state:'detached'});
check(saved===await state(),'changed player data');
check(!fail.length,fail.join(' • '));
console.log('OK, return and save intact');
