import { launch } from './pw.mjs'; const [url,out,w=1500,h=760]=process.argv.slice(2);
const b=await launch(); const p=await b.newPage({viewport:{width:+w,height:+h}}); p.on('console',m=>console.log('>',m.text())); p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(url); await p.waitForFunction('window.done',null,{timeout:60000}); console.log(JSON.stringify(await p.evaluate('window.info||null'))); await p.screenshot({path:out}); await b.close();
