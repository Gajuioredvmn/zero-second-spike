// Both the automatic ending and an early skip must reach the result page.
await p.evaluate(async()=>{
  const {fresh}=await import('/game/js/career.js');
  const me={...fresh(),name:'測試',no:10,team:'gale',sculpt:{size:100,level:100,tension:-100,softness:100}};
  dev.save.d.me=me;
  dev.signOn(me);
  dev.save.d.tut=new Proxy({},{get:()=>1,set:()=>true});
  dev.save.d.lv='normal';
  window.__hold=true;
});
const run=async(skip,seed)=>p.evaluate(async([skip,seed])=>{
  const {uiBot}=await import('/game/dev/bot/uibot.mjs');
  await dev.startMatch('iron',{quick:1,seed,target:3});
  const g=dev.g,m=g.m,bot=uiBot({seed,sig:.041,eye:.9,blk:.66});
  dev.renderer.render=()=>{};
  let over=-1;
  for(let frame=0;frame<60*600;frame++){
    bot.frame(1/60);
    if(m.over&&over<0)over=frame;
    if(skip&&over>=0&&frame===over+40)bot.tap();
    dev.step(1/60);
    if(!document.getElementById('res').classList.contains('hide')){
      if(!m.over||over<0)throw Error('Premature result '+seed);
      return {score:m.score,after:((frame-over)/60).toFixed(1),rep:g.rep.on};
    }
  }
  throw Error('Stuck '+seed+' '+m.state+' '+m.over);
},[skip,seed]);
for(const s of [1,2,3,4,5,6]) console.log('seed',s,'skip',s%2, JSON.stringify(await run(s%2===1,s)));
