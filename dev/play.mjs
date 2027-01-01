// usage: node dev/play.mjs <script.js> [w] [h] : opens the game with its loop held, then runs a script that steps time and takes pictures
import {tmpdir} from 'node:os';
import { launch } from './pw.mjs'; import fs from 'fs'; const [scr,w=390,h=844]=process.argv.slice(2);
const b=await launch(); const p=await b.newPage({viewport:{width:+w,height:+h},hasTouch:process.env.TOUCH==='1',deviceScaleFactor:+(process.env.DPR||1)}); p.setDefaultTimeout(120000); let errs=0; p.on('console',m=>{const t=m.text(); if(!/GPU stall|404|GL Driver/.test(t)) console.log('>',t.slice(0,400));}); p.on('pageerror',e=>{errs++; if(errs<6) console.log('ERR',e.stack.split('\n').slice(0,4).join(' | '));});
if(process.env.HOLD==='1')await p.addInitScript(()=>window.__hold=true);
if(process.env.SEEDR!=='0') await p.addInitScript(()=>{ let s=20261223; Math.random=()=>{ s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }); await p.goto('http://localhost:'+(process.env.PORT||8123)+'/game/index.html?dev=1'); await p.waitForFunction('window.dev',null,{timeout:120000});
// a script that does not know about time-outs would wait for ever in one: nobody calls any, unless the script has set window.__breaks
await p.evaluate(()=>{ const s=dev.startMatch; dev.startMatch=async(...a)=>{ const r=await s(...a); if(!window.__breaks&&dev.g) dev.g.m.tmo=[0,0]; return r; }; });
const shot=async(n,q=80)=>p.screenshot({path:`${tmpdir()}/${n}.jpg`,type:'jpeg',quality:q});
const fn=new (Object.getPrototypeOf(async function(){}).constructor)('p','shot','fs',fs.readFileSync(scr,'utf8')); try{await fn(p,shot,fs); if(errs)process.exitCode=1;}finally{await b.close();}
