// Run with a server at the game root. Exercise MP3 seeking and an actual
// user gesture on a phone-sized viewer, including rapid card changes.
import assert from 'node:assert/strict';
import {launch} from './pw.mjs';
const [base='http://localhost:8284/game/',dir]=process.argv.slice(2);
const browser=await launch();
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errors=[];
 p.setDefaultTimeout(100000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.addInitScript(()=>{
   const real=AudioBufferSourceNode.prototype.start;
   window.takes=[];
   AudioBufferSourceNode.prototype.start=function(at,offset,len){
     const r=this.buffer.sampleRate, x=this.buffer.getChannelData(0).subarray(Math.round(offset*r),Math.round((offset+len)*r));
     let energy=0;for(const v of x)energy+=v*v;
     takes.push({len,rms:Math.sqrt(energy/x.length)});
     return real.apply(this,arguments);
   };
 });
 const ready=()=>p.waitForSelector('#stage[aria-busy="false"] #hear:visible');
 await p.goto(new URL('dev/react.html?shot=loss&player=s_dan&play=0',base).href);
 await ready();
 assert.equal(await p.evaluate(()=>takes.length),0);
 await p.tap('#hear');
 await p.waitForFunction(()=>takes.length===1);
 if(dir)await p.screenshot({path:dir+'-voice.jpg'});
 await p.waitForFunction(()=>!document.querySelector('#hear').hasAttribute('data-active'));
 const totals=await p.evaluate(async()=>{
   const {CourtVoice}=await import('./js/court-voice.js');
   const ctx=new AudioContext(), v=new CourtVoice({ok:()=>true,ctx,vox:ctx.createGain()});
   const cast=await v.catalog();
   let max=0,min=1,n=0;
   for(const [key,part] of cast){
     await v.load(key);
     for(const [g,list] of Object.entries(part)){
       for(const _ of list){
         if(!v.audition(key,g))throw Error('missing '+key+' '+g);
         const {rms}=takes.at(-1);
         if(!(rms>.011 && rms<.36))throw Error('level '+key+' '+g+' '+rms);
         min=Math.min(min,rms);max=Math.max(max,rms);n++;
         v.stopPreview();
       }
     }
   }
   await ctx.close();
   return [cast.size,n,v.banks.size,min,max];
 });
 console.log('Sources, clips, banks, RMS min/max',totals);
 assert.deepEqual(totals.slice(0,3),[77,751,15]);
 await p.setViewportSize({width:320,height:640});
 await p.selectOption('#squad','gale');await ready();
 await p.tap('#hear');
 await p.waitForFunction(()=>takes.length===753);
 await p.tap('#hear');
 await p.waitForFunction(()=>takes.length===754);
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth && document.body.scrollHeight<=innerHeight));
 await p.selectOption('#squad','me');await ready();
 await p.tap('#hear');await p.waitForFunction(()=>takes.length===755);
 await p.locator('[data-mode="rush"]').tap();
 await p.waitForSelector('#stage[aria-busy="false"]');
 assert.equal(await p.isVisible('#hear'),false);
 assert.deepEqual(errors,[]);
 console.log('Mobile audition, loading, switching, guest voice, reset OK');
}finally{await browser.close()}
