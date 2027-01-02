// Static result host with live point events. No WebGL required for this check.
import {launch} from './pw.mjs';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
const b=await launch();
try {
  const p=await b.newPage({hasTouch:true,viewport:{width:390,height:844}});
  const fail=[];p.on('pageerror',e=>fail.push(e.message));
  await p.route('**/game/index.html',async route=>{
    const response=await route.fetch(),html=await response.text();
    const head=html.split('<body')[0].replace(/<script[\s\S]*?<\/script>/gi,'');
    await route.fulfill({response,body:head+'<body><div id="stage"><section id="res" class="scr"><div class="row"></div></section></div></body></html>'});
  });
  await p.goto('http://127.0.0.1:'+(process.env.PORT||8123)+'/game/index.html');
  await p.evaluate(async()=>{
    const {PointBook}=await import('./js/pointbook.js'),{reviewButton}=await import('./js/pointview.js');
    const {Match}=await import('./js/sim.js'),{Bot}=await import('./dev/bot/bot.mjs');
    const m=new Match({away:'iron',human:0,level:'normal',seed:279,target:11}),book=new PointBook();
    const bot=new Bot(m,{seed:34,sig:.075});
    m.pauseLen=.6;m.tmo=[0,0];
    for(let i=0;i<60000;i++){
      if(m.state==='timeout')m.resume();
      bot.frame(1/60);m.update(1/60);
      for(const e of m.ev)book.see(e);
      m.ev=[];book.capture(m);
      if(m.over&&m.t-m.stT>.65)break;
    }
    if(!m.over||book.points.length!==m.score[0]+m.score[1])throw Error('incomplete game');
    window.points=book.points;
    reviewButton(document.getElementById('res'),book,()=>{});
  });
  const tap=q=>p.locator(q).first().tap({timeout:3500});
  await tap('.pvOpen');
  const readings=await p.evaluate(()=>points.map(r=>[r.n,r.label,r.after.length,r.floor.inn]));
  console.log(readings);
  const pick=p.locator('.pvChoose');
  const sample=readings.find(r=>r[2]&&r[3])||readings[0];
  for(const [width,height] of [[390,844],[320,568],[844,390],[430,844]]){
    await p.setViewportSize({width,height});
    await pick.selectOption(String(sample[0]));
    const [x,y]=await p.locator('.pvScroll').evaluate(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]);
    console.log(width,x,y);assert(x<=1);
    await p.screenshot({path:tmpdir()+'/review-'+width+'.jpg',quality:94});
  }
  await tap('.pvFull');
  await p.waitForFunction(()=>+document.querySelector('.pvRange').value>30);
  await tap('.pvPlay');await tap('.pvLand');
  assert.equal(await p.locator('.pvPhase').innerText(),'首次觸地');
  await tap('.pvPlay');
  await p.waitForFunction(()=>document.querySelector('.pvPhase').textContent==='反彈');
  await tap('.pvLand');
  for(const opt of await p.locator('.pvTile:enabled').all()){
    const count=Number(await opt.locator('b').innerText());
    await opt.tap({timeout:3500});
    assert.equal(await pick.locator('option').count(),count);
  }
  if(await p.locator('.pvOut').isEnabled()){
    await tap('.pvOut');
    assert.equal(await pick.locator('option').count(),readings.filter(q=>!q[3]).length);
  }
  await tap('.pvAll');
  assert.equal(await pick.locator('option').count(),readings.length);
  await tap('.pvClose');
  await p.waitForSelector('.pvDialog',{state:'detached'});
  assert.deepEqual(fail,[]);
  console.log('PASS');
}finally{await b.close();}
