// With the game root served at /game/ or /zero-second-spike/.
// node dev/landing-check.mjs http://localhost:8281/game/dev/support.html
import assert from 'node:assert/strict';
import {launch} from './pw.mjs';

const url=process.argv[2]||'http://localhost:8281/game/dev/support.html';
const browser=await launch();
try{
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:780}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.addInitScript(()=>{localStorage.setItem('qa-marker','do not edit')});
  const ready=async()=>{
    await p.waitForFunction(()=>!document.getElementById('controls')?.disabled&&
      document.getElementById('stage')?.getAttribute('aria-busy')==='false',null,{timeout:65000});
    assert.deepEqual(errors,[]);
  };
  const span=async expected=>{
    await ready();
    const mm=parseFloat(await p.textContent('#span'));
    assert(Math.abs(mm-expected)<.16,mm+' mm vs '+expected);
  };
  const tap=selector=>p.tap(selector);
  const at=async index=>assert.equal(await p.inputValue('#timeline'),String(index));
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  await span(75.3);await at(77);
  assert.equal(await p.locator('#player option').count(),60);
  for(const [tension,mm] of [[-100,133.5],[0,91.1],[100,75.3]]){
    await tap('#tension [data-value="'+tension+'"]');await span(mm);await at(77);
  }
  for(const [size,mm] of [[-100,45.6],[0,52.5],[200,82.7],[100,75.3]]){
    await tap('#size [data-value="'+size+'"]');await span(mm);await at(77);
  }
  const peak=async(frame,mm,label)=>{
    await at(frame);
    assert.equal(await p.textContent('#phase'),label);
    assert(Math.abs(parseFloat(await p.textContent('#offset'))-mm)<.16);
  };
  await peak(77,-46.2,'下沉');
  await tap('#rebound');await peak(96,17.0,'回彈');
  await tap('#tension [data-value="-100"]');await span(133.5);await at(96);
  await tap('#dip');await peak(79,-95.9,'下沉');
  await tap('#tension [data-value="100"]');await span(75.3);await at(79);
  await tap('[data-frame="70"]');await at(70);
  assert.equal(await p.textContent('#phase'),'觸地');
  await tap('#size [data-value="-100"]');await span(45.6);
  await tap('#rebound');await peak(91,4.4,'回彈');
  await tap('#size [data-value="100"]');await span(75.3);
  await tap('#dip');await peak(77,-46.2,'下沉');
  await tap('#back');await at(76);await tap('#next');await at(77);
  await tap('#rate');await tap('#rate');
  assert.equal(await p.textContent('#rate'),'0.25×');
  await tap('[data-frame="39"]');await at(39);await tap('#play');
  await p.waitForFunction(()=>Number(document.getElementById('timeline').value)>40);
  await tap('[data-frame="54"]');await at(54);
  assert.equal(await p.textContent('#play'),'播放');
  const slider=await p.locator('#timeline').boundingBox();
  await p.touchscreen.tap(slider.x+slider.width/2,slider.y+slider.height/2);
  await at(84);
  await p.mouse.move(185,180);await p.mouse.down();await p.mouse.move(82,175,{steps:3});await p.mouse.up();
  assert.equal(await p.locator('#angles [aria-pressed="true"]').count(),0);
  await tap('[data-angle="90"]');await at(84);
  await tap('#zoom');
  assert.equal(await p.textContent('#zoom'),'看上身');
  // Rapidly choose two uncached hair meshes before returning to an already
  // loaded player. No delayed request may replace the last selection.
  await p.evaluate(()=>{
    const select=document.getElementById('player');
    for(const k of ['lefty','b_libero','me','i_cannon']){
      select.value=k;select.dispatchEvent(new Event('change'));
    }
  });
  await span(75.5);await at(84);
  await p.selectOption('#player','me');await span(75.3);await at(84);
  for(const [width,height] of [[320,640],[360,780],[390,844],[430,932]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const layout=await p.evaluate(()=>[document.body.scrollWidth,document.querySelector('.transport').getBoundingClientRect().bottom]);
    assert(layout[0]===width&&layout[1]<=height,'Controls outside '+[width,height]+' '+layout);
  }
  const still=new URL(url);
  still.searchParams.set('frame','54');
  still.searchParams.set('player','i_cannon');
  still.searchParams.set('angle','45');
  still.searchParams.set('size','200');
  still.searchParams.set('tension','100');
  await p.goto(still.href,{waitUntil:'domcontentloaded'});
  await span(82.6);await at(54);
  assert.equal(await p.inputValue('#player'),'i_cannon');
  assert.equal(await p.textContent('#phase'),'騰空');
  assert.equal(await p.getAttribute('[data-angle="45"]','aria-pressed'),'true');
  await tap('[data-frame="0"]');await peak(0,0,'站姿');
  assert.deepEqual(await p.evaluate(()=>({...localStorage})),{'qa-marker':'do not edit'});
  assert.deepEqual(errors,[]);
  console.log('60 players, 3 levels, frame seek, playback, rotation, rapid changes, mobile layouts and storage isolation OK');
}finally{await browser.close()}
