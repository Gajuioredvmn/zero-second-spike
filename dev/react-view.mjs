import assert from 'node:assert/strict';
import {launch} from './pw.mjs';
const [base='http://localhost:8281/game/',dir='/tmp/action']=process.argv.slice(2);
const browser=await launch(),errors=[];
try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true});
 page.setDefaultTimeout(98000);
 page.on('pageerror',e=>{errors.push(e);console.log(String(e.stack).slice(0,390))});
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,150))}});
 await page.goto(base+'dev/react.html?play=0&shot=loss&n=7');
 const step=async(name,save=true)=>{
   await page.waitForFunction(()=>document.querySelector('#stage').getAttribute('aria-busy')==='false');
   assert(!await page.locator('#retry').isVisible(),'load '+name);
   if(await page.locator('#play').getAttribute('aria-label')==='暫停')await page.locator('#play').tap();
   if(save)await page.screenshot({path:dir+'-'+name+'.jpg',type:'jpeg',quality:91});
   const d=await page.evaluate(()=>[document.body.scrollWidth-innerWidth,document.body.scrollHeight-innerHeight,document.querySelector('#stage').clientHeight,document.querySelector('#who').textContent,document.querySelector('#tip').textContent]);
   console.log(name,d);
   assert(d[0]<2&&d[1]<2&&d[2]>220);
 };
 await step('ace');
 const ui=k=>page.locator('#'+k);
 const move=async(id,v)=>ui(id).evaluate((e,v)=>{e.value=v;for(const type of ['input','change'])e.dispatchEvent(new Event(type,{bubbles:true}))},String(v));
 const count=await ui('squad').locator('option').count();
 assert.equal(count,15);
 await move('slot',100);
 await step('last',false);
 await ui('next').tap();await step('next',false);assert.equal(await ui('slot').inputValue(),'1');
 await ui('prev').tap();await step('prev',false);assert.equal(await ui('slot').inputValue(),'100');
 await ui('squad').selectOption('st_sand');await step('beach',false);
 await ui('player').selectOption('s_sha');await step('sha');
 await ui('squad').selectOption('me');await step('mine',false);
 await ui('player').selectOption('7');await step('boss');
 await page.setViewportSize({width:320,height:640});
 await ui('reason').selectOption('stuffed');await step('small');
 await ui('squad').selectOption('bolt');await step('bolt',false);
 await ui('player').selectOption('b_spark');await step('spark');
 await page.setViewportSize({width:390,height:844});
 for(const mode of ['rush','clash','help']){
  await page.locator('[data-mode="'+mode+'"]').tap();await step(mode+'-a');
  await ui('moments').getByText('觸球',{exact:true}).tap();await step(mode+'-b');
  const before=await ui('clock').textContent();
  await ui('back').tap();assert.notEqual(await ui('clock').textContent(),before);
  await ui('forward').tap();assert.equal(await ui('clock').textContent(),before);
  if(mode==='help'){
   await ui('moments').getByText('補位',{exact:true}).tap();await step('help-c');
  }
 }
 await page.locator('[data-mode="loss"]').tap();await step('return',false);
 assert.equal(await ui('reason').inputValue(),'stuffed');
 assert.equal(await ui('slot').inputValue(),'100');
 assert.equal(await page.evaluate(()=>localStorage.getItem('zerospike')),null);
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
