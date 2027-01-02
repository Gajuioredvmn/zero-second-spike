await p.setViewportSize({width:412,height:915}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.evaluate(async()=>{
  const {fresh}=await import('/game/js/career.js');
  const me={...fresh(),name:'測試',no:10,team:'gale'};
  dev.save.d.me=me;
  dev.signOn(me);
  dev.save.d.tut=new Proxy({},{get:()=>1,set:()=>true}); });
for(let r=0;r<3;r++){ await p.evaluate(a=>dev.startMatch(a,{quick:1,seed:5}),['iron','bolt','crown'][r]); await p.waitForTimeout(2500); await p.click('#menuB'); await p.waitForTimeout(200); await p.click('#uEnd'); await p.waitForTimeout(2500); }
const t=await p.evaluate(()=>[document.getElementById('title').classList.contains('hide'),dev.renderer.info.memory.textures,dev.renderer.info.memory.geometries]); console.log('LEAVE ok; title hidden?',t[0],'textures',t[1],'geometries',t[2],'errors',errs.length,errs.slice(0,3)); await p.screenshot({path:'/tmp/leave.jpg',type:'jpeg',quality:80});
// A game left before the first draw must not retire a still-linking program.
const glError=await p.evaluate(()=>dev.renderer.getContext().getError());
if(glError) throw Error('WebGL after leaving matches: '+glError);
