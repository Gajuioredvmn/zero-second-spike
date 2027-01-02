import assert from 'node:assert/strict';
import {launch} from './pw.mjs';
const [url='http://localhost:8281/game/',out='/tmp/loss-card']=process.argv.slice(2);
const browser=await launch();
const err=[];
try{
const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true});
p.on('pageerror',e=>{err.push(e.message);console.log(e.stack?.slice(0,385))});
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});
p.setDefaultTimeout(95000);
await p.addInitScript(()=>{window.__hold=true;});
await p.goto(url+'index.html?dev=1');
await p.waitForFunction(()=>window.dev?.album);
const check=async key=>{
 const a=await p.evaluate(async k=>{
   const a=dev.album;await a.open(k);
   const b=a.booth;
   window.view=(n=1,dt=1/30)=>{
     for(let j=0;j<n;j++)b.frame(dt,innerWidth,innerHeight);
     return b.a.card?.J?.mistake;
   };
   const tag=document.querySelector('.lossPanel');
   tag.scrollIntoView({block:'center'});
   return [b.p.key,tag.disabled,JSON.stringify(dev.save.d.lossMoves)];
 },key);assert.equal(a[0],key);assert(!a[1]);
 const panel=p.locator('.lossPanel');
 const buttons=panel.locator('button');
 await buttons.nth(1).tap();
 const take=await p.evaluate(()=>view(5,.083));
 assert.equal(take.id,0);assert.equal(take.key,key);
 await buttons.nth(0).tap();
 assert.equal(await p.evaluate(()=>view().id),99);
 await panel.locator('select').selectOption('dive');
 assert.equal(await p.evaluate(()=>view().reason),'dive');
 await panel.locator('input').evaluate(e=>{e.value='38';e.dispatchEvent(new Event('change',{bubbles:true}))});
 const moved=await p.evaluate(()=>view(10,.087));
 assert.equal(moved.id,37);
 assert.equal(moved.reason,'dive');
 assert.equal(await p.evaluate(()=>JSON.stringify(dev.save.d.lossMoves)??null),a[2]??null);
 await p.screenshot({path:out+'-'+key+'.jpg',type:'jpeg',quality:90});
 const clips=await p.evaluate(()=>{
   const row=document.querySelector('.lossRow');
   return [row.scrollWidth-row.clientWidth,document.querySelector('#kSheet').scrollWidth-document.querySelector('#kSheet').clientWidth];
 });
 assert(clips.every(x=>x<2),JSON.stringify(clips));
 console.log(key,moved.habit,clips);
};
await check('ace');
await p.setViewportSize({width:350,height:742});
await check('lefty');
await p.locator('#kBack').tap();
assert(!await p.locator('#card').isVisible());
assert.deepEqual(err,[]);
}finally{await browser.close()}
