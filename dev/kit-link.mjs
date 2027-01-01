// Serve the game root, then run node dev/kit-link.mjs http://localhost:8281/game/
import {launch} from './pw.mjs';
import assert from 'node:assert/strict';

const base=process.argv[2]||'http://localhost:8281/game/';
const browser=await launch();
try {
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  p.setDefaultTimeout(120000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  async function ready(){
    await p.waitForFunction(()=>document.querySelector('#board')?.getAttribute('aria-busy')==='false'&&document.querySelector('#loading')?.hidden);
    assert.deepEqual(errors,[]);
  }
  const param=k=>new URL(p.url()).searchParams.get(k);
  const seek=()=>p.getAttribute('#seek','aria-valuetext');
  async function check(frame){
    assert.equal(await p.textContent('#origin'),frame?'擊球後 '+frame+' 幀':'觸球幀');
    assert.equal(await seek(),frame?'後'+Math.round(frame*1000/60)+' 毫秒':'標記幀');
    assert.equal(param('after'),String(frame));
    assert.equal(param('side'),'-90');
  }
  await p.goto(new URL('dev/kit.html?shot=spike&player=i_cannon&after=20&side=-90&v='+Date.now(),base).href,{waitUntil:'domcontentloaded'});
  await ready();
  await check(20);
  if(process.argv[3])await p.screenshot({path:process.argv[3]});
  await p.tap('#next');await check(21);
  await p.selectOption('#name','i_violet');await ready();await check(21);
  assert.equal(param('player'),'i_violet');
  await p.tap('#back');await check(20);
  await p.selectOption('#club','gale');await ready();await check(20);
  await p.selectOption('#name','lefty');await ready();await check(20);
  assert.equal(param('player'),'lefty');
  await p.tap('#meet');await check(0);
  await p.selectOption('#action','set');await ready();
  assert.equal(await seek(),'標記幀');
  assert.equal(param('after'),null);
  assert.equal(param('side'),null);
  await p.tap('#wide');await p.tap('#reset');
  await p.tap('#shell');await p.tap('#next');await p.tap('#meet');
  assert.equal(await seek(),'標記幀');
  assert.deepEqual(errors,[]);
  console.log('Mobile pose link, frame stepping, player and team changes, drill reset and overlays OK');
} finally {await browser.close();}
