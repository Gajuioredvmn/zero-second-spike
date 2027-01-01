import {tmpdir} from 'node:os';
import {launch} from './pw.mjs';
const b=await launch();
try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:1});
  const bad=[];
  p.setDefaultTimeout(150000);
  p.on('pageerror',e=>bad.push('ERR '+e.message));
  p.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon')) bad.push(r.status()+' '+r.url());});
  p.on('requestfailed',r=>bad.push('fail '+r.url()));
  await p.goto(process.argv[2]||`http://localhost:${process.env.PORT||8123}/game/index.html`);
  await p.tap('#title .hmG');
  await p.tap('#make .mkFine');
  await p.waitForSelector('#studio .st-loader.hide',{state:'attached'});
  await p.tap('#studio [data-tab=kit]');
  await p.tap('#studio .st-mode');
  await p.tap('#studio [data-action=shift]');
  await p.waitForFunction(()=>document.querySelector('#studio .st-mode').textContent.includes('換重心'));
  await p.screenshot({path:tmpdir()+'/smoke.jpg',type:'jpeg',quality:85});
  console.log('problems:',bad.length,bad.slice(0,6));
  if(bad.length)process.exitCode=1;
}finally{
  await b.close();
}
