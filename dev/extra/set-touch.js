// TOUCH=1 node dev/play.mjs dev/extra/set-touch.js 412 915
// Exercise normal browser touch capture. The game's step, match, event
// handlers and layout all run, even when not drawing the court.
const check = (ok,message) => { if (!ok) throw new Error(message); };
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
const touch=await p.context().newCDPSession(p);
const send=(type,points)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([id,x,y])=>({id,x,y,radiusX:4,radiusY:4,force:.58}))});
const tap=async id=>{
  const {x,y,hit}=await p.evaluate(id=>{
    const el=document.querySelector(id),r=el.getBoundingClientRect();
    const x=r.x+r.width/2,y=r.y+r.height/2;
    return {x,y,hit:document.elementFromPoint(x,y)?.closest('.opt, #pad, #tut')?.id || document.elementFromPoint(x,y)?.closest('.opt')?.dataset.k};
  },id);
  check(hit && (!id.includes('data-k') || id.includes(hit)),id+' touch not reachable '+hit);
  await send('touchStart',[[80,x,y]]);
  await send('touchEnd',[]);
};
await p.evaluate(async()=>{
  window.__hold=1;
  await document.fonts.ready;
  dev.show('how');
});
const how=await p.evaluate(()=>{
  const e=document.getElementById('how');
  return [e.innerText.includes('上快攻')&&e.innerText.includes('放開搖桿')&&!e.innerText.includes('連按兩下'),e.scrollWidth-e.clientWidth];
});
check(how[0]&&how[1]<=1,'old or overflowing how-to '+how);
console.log('how',how);
if(process.env.SNAP)await shot('set-how',93);
await p.evaluate(async()=>{
  window.__hold=1;
  let clock=0;
  performance.now=()=>clock;
  dev.save.d.tut=new Proxy({},{get:(o,k)=>k==='set2'?o[k]:true});
  dev.save.d.lv='normal';
  dev.snd.setMusic(false);
  await dev.startMatch('crown',{quick:1,seed:3916,target:11});
  const {g,renderer:r}=dev, m=g.m;
  const keys=['render','setRenderTarget','clear','clearDepth','copyFramebufferToTexture'],keep=keys.map(k=>r[k]),noop=()=>{};
  const dt=1/30;
  window.one=(draw=false)=>{
    clock+=dt*1000;
    keys.forEach((k,i)=>r[k]=draw?keep[i]:noop);
    dev.step(dt);
  };
  window.nextSet=(first=false)=>{
    const tut=document.getElementById('tut');
    for(let i=0;i<3300 && !m.over;i++){
      if(!tut.classList.contains('hide')){
        clock+=500;
        return {tutorial:tut.innerText,over:tut.scrollWidth-tut.clientWidth};
      }
      const b=m.beat;
      if(g.hd?.on&&g.hd.step==='talk'&&g.hd.t>5.3)document.getElementById('readyTime')?.click();
      if(m.state==='serveWait'&&!m.serving&&m.t-m.stT>.82)dev.press('hit');
      if(b&&!b.done){
        if(b.kind==='set') {
          if(!first && m.realLeft(b)<.97 && document.querySelector('#opts .opt.sel') && parseFloat(document.getElementById('opts').style.opacity)>.70)return window.readFlag();
        }else if(m.realLeft(b)<.03)dev.press(m.colour(b)==='b'?'tip':'hit');
      }
      one();
    }
    return {error:m.state,score:m.score,over:m.over};
  };
  window.readFlag=()=>{
    const opts=Array.from(document.querySelectorAll('#opts .opt')),p=m.setPlan;
    const selected=opts.filter(e=>e.classList.contains('sel'));
    const cue=document.getElementById('cue').getBoundingClientRect();
    const bad=opts.filter(e=>{
      const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      const cover=cue.width && cue.right>r.left && r.right>cue.left && cue.bottom>r.top && r.bottom>cue.top;
      return cover || !e.contains(document.elementFromPoint(x,y)) || r.left<-.5 || r.right>innerWidth+.5 || r.top<0 || r.bottom>innerHeight;
    });
    return {dir:[m.stick.x,m.stick.y],first:p?.suggested,sel:selected.map(e=>e.dataset.k).join(''),bad:bad.map(e=>e.dataset.k),
      ok:opts.filter(e=> !e.classList.contains('no')).map(e=>e.dataset.k),left:m.beat?m.realLeft(m.beat):null};
  };
  window.waitRing=()=>{
    for(let i=0;i<99 && m.beat&&!m.beat.done&&m.realLeft(m.beat)>.042;i++)one();
    return readFlag();
  };
});
const tut=await p.evaluate(()=>nextSet(true));
check(tut.tutorial?.includes('上快攻')&&tut.tutorial.includes('放開搖桿')&&!tut.over,'first set '+JSON.stringify(tut));
console.log('tutorial',tut.tutorial.slice(0,44));
if(process.env.SNAP)await shot('set-tutorial',94);
await tap('#tut');
const move={L:[-48,0],Q:[0,-48],R:[48,0],P:[0,48]};
const checked=new Set(),log=[];
for(const mode of ['centre','choose','stick','early']){
  const first=await p.evaluate(()=>nextSet());
  check(first.first&&first.sel===first.first&&!first.bad.length,'flag '+JSON.stringify(first));
  const x=79,y=await p.evaluate(()=>Math.floor(innerHeight*.62));
  const start=[61,x,y],other=first.ok.find(k=>k!==first.first);
  const drag=async k=>{
    const [dx,dy]=move[k];
    const pos=[61,x+dx,y+dy];
    // CDP may acknowledge touchMove before Chromium dispatches the
    // coalesced pointermove. Advance the game only after it reaches #pad.
    await p.evaluate(([_,x,y])=>{
      window.moved=new Promise((resolve,reject)=>{
        const see=e=>{
          if(Math.abs(e.clientX-x)+Math.abs(e.clientY-y)>2)return;
          clearTimeout(timer);
          document.removeEventListener('pointermove',see);
          resolve();
        };
        const timer=setTimeout(()=>reject(Error('missing pointermove at '+x+' '+y)),10000);
        document.addEventListener('pointermove',see);
      });
    },pos);
    await send('touchMove',[pos]);
    await p.evaluate(()=>moved);
    const state=await p.evaluate(()=>{one();return readFlag()});
    check(state.sel===k&&!state.bad.length,'drag '+k+' '+JSON.stringify(state));
    checked.add(k);
    return pos;
  };
  if(process.env.SNAP)await shot('set-flag-'+mode,94);
  let thumb;
  if(mode==='centre'||mode==='stick'){
    await send('touchStart',[start]);
    for(const pick of first.ok)thumb=await drag(pick);
    if(other)thumb=await drag(other);
    if(mode==='centre'){
      await send('touchEnd',[]);
      const release=await p.evaluate(()=>{one();return readFlag()});
      check(release.sel===first.first,'release '+JSON.stringify(release));
    }
  }
  const target=(mode==='choose'||mode==='stick')&&other||first.first;
  if(mode!=='early'){
    const r=await p.evaluate(()=>waitRing());
    check(!r.bad.length&&r.sel===(mode==='stick'?target:first.first)&&r.left>-.08,'aim before contact '+JSON.stringify(r));
  }
  if(mode==='stick'){
    const xy=await p.evaluate(()=>{const r=document.getElementById('hit').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
    await send('touchStart',[thumb,[70,...xy]]);
    await send('touchEnd',[]);
  }else if(mode==='choose')await tap('#opts [data-k="'+target+'"]');
  else await tap('#hit');
  const result=await p.evaluate(()=>{
    const m=dev.g.m;
    const pl=m.setPlan,choice=pl?.choice,grade=m.beat?.grade,miss=pl?.none;
    const ev=m.ev.map(e=>e.type);
    for(let i=0;i<22&&m.state==='pass';i++)one();
    return {choice,grade,miss,ev,route:m.hit?.opt,actor:m.hit?.p?.key,expect:pl?.opt[choice]?.p?.key};
  });
  console.log(mode,first.first,'=>',target,JSON.stringify(result));
  if(mode==='early')check(!result.choice && result.ev.includes('early')&&!result.ev.includes('judge'),'early hit');
  else check(result.choice===target&&result.actor===result.expect&&result.route===target,'wrong runner '+mode);
  log.push({mode,first,target,result});
}
check(checked.size===4,'routes '+[...checked]);
check(!errors.length,JSON.stringify(errors));
console.log('touch OK', [...checked],log.length);
