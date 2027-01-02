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
    const when=frame<0?'前':'後';
    assert.equal(await p.textContent('#origin'),frame?'擊球'+when+' '+Math.abs(frame)+' 幀':'觸球幀');
    assert.equal(await seek(),frame?when+Math.round(Math.abs(frame)*1000/60)+' 毫秒':'標記幀');
    assert.equal(param('after'),String(frame));
    assert.equal(param('side'),'-90');
  }
  await p.goto(new URL('dev/kit.html?shot=spike&player=i_cannon&after=20&side=-90&v='+Date.now(),base).href,{waitUntil:'domcontentloaded'});
  await ready();
  await check(20);
  if(process.argv[3])await p.screenshot({path:process.argv[3]});
  const mark=async k=>{
    const button=p.locator('[data-at="'+k+'"]');
    await button.tap();
    assert.equal(await button.getAttribute('aria-pressed'),'true');
    assert.equal(await p.getAttribute('#go','aria-label'),'播放');
    assert.equal(Number(await button.getAttribute('data-frame')),Number(param('after')));
    return Number(param('after'));
  };
  assert((await mark('takeoff'))<0);
  await check(-23);
  await mark('land');await check(41);
  assert.equal(await mark('cushion'),50);
  assert.equal(await mark('dip'),52);
  assert.equal(await mark('rebound'),68);
  await mark('ready');await check(104);
  await p.tap('#next');await check(104);
  await p.tap('#back');await check(103);
  await p.tap('#wide');
  assert.equal(param('wide'),'1');
  await p.setViewportSize({width:320,height:568});
  await mark('land');await check(41);
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth && document.body.scrollHeight<=innerHeight));
  await p.reload({waitUntil:'domcontentloaded'});await ready();await check(41);
  assert.equal(await p.getAttribute('#wide','aria-pressed'),'true');
  await p.setViewportSize({width:390,height:844});
  await p.selectOption('#action','tip');await ready();
  assert.equal(await seek(),'標記幀');
  assert.equal(param('side'),null);
  assert.equal(await mark('land'),33);
  assert.equal(await mark('dip'),46);
  assert.equal(await mark('rebound'),61);
  assert.equal(await mark('ready'),96);
  await p.selectOption('#action','spike');await ready();
  await p.tap('#wide');
  assert.equal(param('wide'),null);
  await p.goto(new URL('dev/kit.html?shot=spike&player=i_cannon&after=20&side=-90&play=1&v='+Date.now(),base).href,{waitUntil:'domcontentloaded'});
  await ready();
  assert.equal(await p.getAttribute('#go','aria-label'),'暫停');
  await mark('land');await check(41);
  assert.equal(param('play'),null);
  await p.goto(new URL('dev/kit.html?shot=spike&player=i_cannon&after=20&side=-90',base).href,{waitUntil:'domcontentloaded'});
  await ready();
  await p.tap('#next');await check(21);
  await p.selectOption('#name','i_violet');await ready();await check(21);
  assert.equal(param('player'),'i_violet');
  assert.equal(await mark('dip'),51);
  await mark('land');
  await p.tap('#back');await check(40);
  await p.selectOption('#club','gale');await ready();await check(40);
  await p.selectOption('#name','lefty');await ready();await check(40);
  assert.equal(await mark('dip'),54);
  assert.equal(param('player'),'lefty');
  await p.tap('#meet');await check(0);
  await p.selectOption('#action','set');await ready();
  assert.equal(await p.isVisible('#marks'),false);
  assert.equal(await seek(),'標記幀');
  assert.equal(param('after'),null);
  assert.equal(param('side'),null);
  await p.tap('#wide');await p.tap('#reset');
  await p.tap('#shell');await p.tap('#next');await p.tap('#meet');
  assert.equal(await seek(),'標記幀');
  assert.deepEqual(errors,[]);
  console.log('Mobile pose link, frame stepping, player and team changes, drill reset and overlays OK');
} finally {await browser.close();}
