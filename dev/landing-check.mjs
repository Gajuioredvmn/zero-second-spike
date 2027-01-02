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
  await span(72.5);await at(77);
  assert.equal(await p.locator('#player option').count(),78);
  for(const [tension,mm] of [[-100,130.0],[0,87.7],[100,72.5]]){
    await tap('#tension [data-value="'+tension+'"]');await span(mm);await at(77);
  }
  for(const [size,mm] of [[-100,45.6],[0,52.4],[200,77.6],[100,72.5]]){
    await tap('#size [data-value="'+size+'"]');await span(mm);await at(77);
  }
  const peak=async(frame,mm,label)=>{
    await at(frame);
    assert.equal(await p.textContent('#phase'),label);
    assert(Math.abs(parseFloat(await p.textContent('#offset'))-mm)<.16);
  };
  await peak(77,-46.4,'下沉');
  await tap('#rebound');await peak(96,15.2,'回彈');
  await tap('#tension [data-value="-100"]');await span(130.0);await at(96);
  await tap('#dip');await peak(79,-93.1,'下沉');
  await tap('#tension [data-value="100"]');await span(72.5);await at(79);
  await tap('[data-frame="70"]');await at(70);
  assert.equal(await p.textContent('#phase'),'觸地');
  await tap('#size [data-value="-100"]');await span(45.6);
  await tap('#rebound');await peak(91,4.4,'回彈');
  await tap('#size [data-value="100"]');await span(72.5);
  await tap('#dip');await peak(77,-46.4,'下沉');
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
  await span(70.6);await at(84);
  await p.selectOption('#player','me');await span(72.5);await at(84);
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
  await span(76.1);await at(54);
  assert.equal(await p.inputValue('#player'),'i_cannon');
  assert.equal(await p.textContent('#phase'),'騰空');
  assert.equal(await p.getAttribute('[data-angle="45"]','aria-pressed'),'true');
  await tap('[data-frame="0"]');await peak(0,0,'站姿');
  const other=new URL(url);
  other.search='?move=pass&angle=0&size=200&tension=-100';
  await p.goto(other.href);
  await span(30.0);await peak(48,-23.8,'合臂');
  assert.equal(await p.textContent('#axis'),'前片寬差');
  await tap('[data-frame="62"]');await at(62);
  await p.selectOption('#action','dive');
  await span(61.0);await peak(66,-19.5,'落地');
  assert.equal(await p.textContent('#axis'),'前後位移');
  await tap('[data-frame="115"]');await at(115);
  await p.selectOption('#action','run');
  await span(102.8);await peak(31,-3.1,'擺臂');
  await p.selectOption('#action','hop');
  await span(139.5);await tap('#dip');await peak(80,-95.4,'下沉');
  await tap('#rebound');await peak(100,30.7,'回彈');
  await tap('#pair');await ready();await at(100);
  assert.equal(await p.getAttribute('#pair','aria-pressed'),'true');
  assert.equal(await p.textContent('#offset-high'),'+18.1 mm');
  await tap('#dip');await at(80);
  assert.equal(await p.textContent('#offset'),'-95.4 mm');
  assert.equal(await p.textContent('#offset-high'),'-39.4 mm');
  await tap('#rebound');await at(100);
  await p.selectOption('#player','s_mei');
  await ready();await at(100);
  await tap('#tension [data-value="100"]');await ready();await at(100);
  assert.equal(await p.getAttribute('#pair','aria-pressed'),'false');
  other.search='?move=run&angle=-90&size=200&frame=31&pair=1';
  await p.goto(other.href);await ready();await at(31);
  assert.equal(await p.getAttribute('[data-angle="-90"]','aria-pressed'),'true');
  assert.equal(await p.getAttribute('#pair','aria-pressed'),'true');
  assert.equal(await p.textContent('#offset'),'-3.1 mm');
  await tap('#next');await at(32);
  assert.equal(await p.textContent('#offset'),'+12.3 mm');
  assert.match(await p.getAttribute('#timeline','aria-valuetext'),/低支撐.*高支撐/);
  const type=p.locator('#contour');
  assert.equal(await type.locator('option').count(),6);
  await type.selectOption('3');await ready();await at(32);
  assert.notEqual(await p.textContent('#offset'),'+12.3 mm');
  await type.selectOption('0');await ready();await at(32);
  assert.equal(await p.textContent('#offset'),'+12.3 mm');
  assert.equal(await p.evaluate(()=>new Set(Array.from(document.querySelectorAll('#player option'),e=>e.value)).size),78);
  assert.deepEqual(await p.evaluate(()=>({...localStorage})),{'qa-marker':'do not edit'});
  assert.deepEqual(errors,[]);
  console.log('78 players, 4 actions, 3 levels, synchronized comparison, frame seek, playback, rotation, rapid changes, mobile layouts and storage isolation OK');
}finally{await browser.close()}
