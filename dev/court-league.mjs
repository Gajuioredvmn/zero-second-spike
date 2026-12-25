// Start the dev server, then node dev/court-league.mjs iron:904 bolt:4 crown:3 iron:304
// FILM=/tmp/league saves the game canvas at contacts and between rallies.
import { launch } from './pw.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const b = await launch();
try {
  const page = await b.newPage(process.env.PHONE ?
    { viewport:{ width:412, height:824 }, deviceScaleFactor:1, isMobile:true, hasTouch:true } :
    { viewport:{ width:880, height:550 }, deviceScaleFactor:.8 });
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.__hold=1;});
  await page.route('**/snd/**',r=>r.fulfill({status:404,body:''}));
  await page.goto(process.env.COURT_URL || 'http://localhost:8123/game/index.html?dev=1');
  await page.waitForFunction(()=>window.dev,null,{timeout:180000});
  const args = process.argv.slice(2);
  for (const arg of args.length ? args : ['iron:904']) {
    const [away,num] = arg.split(':');
    const dir = process.env.FILM && process.env.FILM+'/'+away+'-'+num;
    if (dir) fs.mkdirSync(dir,{recursive:true});
    await page.evaluate(async({away,seed,film})=>{
      let rand=seed;
      Math.random=()=>((rand=Math.imul(1664525,rand)+1013904223>>>0)/4294967296);
      dev.save.d.tut=new Proxy({},{get:()=>1});
      Object.assign(dev.save.d,{six:['setter','ace','quick','lefty','elegant','tower'],turn:1,cal:.04,form:{}});
      const R=dev.renderer;
      window.nativeDraw ||= R.render.bind(R);
      let capture=false, tick=0, end=0;
      R.render=(...args)=>{if (capture && film) nativeDraw(...args);};
      await dev.startMatch(away,{quick:1,seed,target:3,level:'normal'});
      const g=dev.g, m=g.m, on=g.on.bind(g), events=[], seen=new Set();
      let inserts=0;
      g.on=e=>{
        const live=g.smash.on;
        if(['attack','set','recv','block','point'].includes(e.type)) {
          events.push([tick,e.type,e.p?.key,e.style,m.score.slice()]);
          capture=true;
        }
        on(e);
        if(!live && g.smash.on){
          const panel=g.fx.panels[0];
          if(e.type!=='attack'||e.p!==g.smash.p||!panel?.camFn.paint||panel.cover)
            throw Error('Expected a framed insert on a confirmed attack');
          inserts++;
        }
      };
      window.runRally=()=>{
        const frames=[];
        for(let j=0;j<30;j++){
          const beat=m.beat;
          if(m.state==='serveWait'&&!m.serving || m.state==='point'&&!m.skip&&m.rt-m.stR>1 ||
             beat&&!beat.done&&m.t>=beat.ideal-.002){
            const code=beat?.kind==='recv'&&beat.who?.key==='quick'&&m.colour(beat)==='b'?'KeyK':'Space';
            for(const type of ['keydown','keyup']) window.dispatchEvent(new KeyboardEvent(type,{code}));
          }
          capture=false;
          for(const [p,c] of g.ch){
            if(!p.on || !c.tug || c.tug.length()<.80 || seen.has(m.score.join('-'))) continue;
            seen.add(m.score.join('-'));
            events.push([tick,Math.abs(c.tug.x)>.8?'collar':'shorts',p.key,m.state,m.score.slice()]);
            capture=true;
          }
          dev.step(.05);
          if (g.smash.on && (!m.freeze || g.smash.mode!=='hold'))
            throw Error('Impact insert during live play');
          if (g.smash.on && g.ring.visible) throw Error('Timing ring over the insert');
          if (g.smash.on && g.smash.t<.15) capture=true;
          if(capture && film) frames.push([tick,R.domElement.toDataURL('image/jpeg',.96)]);
          tick++;
          if(m.over&&++end>20) break;
        }
        return {frames,tick,inserts,score:m.score,press:m.stats.press,done:end>20,events:events.splice(0)};
      };
    },{away,seed:+num,film:!!dir});
    let done=false;
    for(let i=0;i<120;i++){
      const {frames,...report}=await page.evaluate(()=>runRally());
      for(const [tick,img] of frames) fs.writeFileSync(dir+'/'+tick+'.jpg',Buffer.from(img.split(',')[1],'base64'));
      if(report.done || report.events.length) console.log(arg,JSON.stringify(report));
      if(report.done && report.press>0){done=true;break;}
    }
    assert(done,arg);
    assert.deepEqual(errors,[]);
  }
} finally { await b.close(); }
