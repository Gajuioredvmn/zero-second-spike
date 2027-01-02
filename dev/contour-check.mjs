// Run against a fresh profile. The game and fitting room share a draft.
import assert from 'node:assert/strict';
import {launch} from './pw.mjs';
const b=await launch();
const base=process.argv[2]||'http://localhost:'+(process.env.PORT||8123)+'/game/';
try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
  p.setDefaultTimeout(90000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const tap=async s=>{
    await p.tap(s);
  };
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('zerospike.creator.draft.v1'))?.sculpt||{});
  const snap=async id=>{
    const contour=await p.evaluate(id=>{
      if(id==='draft'){
        dev.world.cut=true;
        dev.world.frame(.02);
        return dev.world.hero.c.look.contour;
      }
      dev.studio.frame(.02,innerWidth,innerHeight);
      return dev.studio.view.c.look.contour;
    },id);
    assert.equal(contour,id==='draft'?3:5);
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+id+'.jpg',quality:90});
  };
  const body='#make [data-tab=body]';
  await p.addInitScript(()=>window.__hold=true);
  const open=async()=>{
    await p.waitForFunction(()=>window.dev?.world?.hero&&document.querySelector('#title .hmG'));
    await tap('#title .hmG');await tap(body);
  };
  await p.goto(new URL('?dev',base).href);
  await open();
  const pick=(parent,n)=>tap(parent+' [data-contour="'+n+'"]');
  const selected=(parent,n)=>p.waitForSelector(parent+' [data-contour="'+n+'"][aria-pressed=true]');
  await selected('#make',0);await pick('#make',3);await selected('#make',3);
  assert.equal((await saved()).contour,3);
  await tap('#make .acAngles button:has-text("側面")');
  await snap('draft');
  await tap('#make .acHistory button:first-child');await selected('#make',0);
  await tap('#make .acHistory button:last-child');await selected('#make',3);
  await p.reload();await open();await selected('#make',3);
  await tap('#make .mkFine');await p.waitForSelector('#studio .st-loader.hide',{state:'attached'});
  await selected('#studio',3);await pick('#studio',5);
  await tap('.st-angles button:has-text("側面")');
  await selected('#studio',5);await snap('fit');
  await tap('#studio .st-before');await selected('#studio',3);
  await tap('#studio .st-after');await selected('#studio',5);
  await p.setViewportSize({width:320,height:640});
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  await snap('narrow');
  assert(await p.locator('#studio .contours').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  assert.deepEqual(errors,[]);
  console.log('Creator and studio, custom drafts, side view and undo/redo OK');
}finally{await b.close()}
