// TOUCH=1 node dev/play.mjs dev/extra/pad-sound.js 412 915
// Press the actual DOM targets, including toss -> jump -> hold. Going
// straight through dev.press would skip both the charge UI and touch picks.
const touch = await p.context().newCDPSession(p);
await p.evaluate(async()=>{
  window.__hold=true;
  const {save,snd:S,renderer:R}=dev;
  save.d.tut=new Proxy({},{get:()=>1,set:()=>true});
  R.render=()=>{};
  S.setMusic(false);
  S.start();
  await dev.startDrill('serve');
  const log=window.padLog={events:[],judged:[],palm:[],shots:[],old:[],air:[],full:0,braced:0};
  // Only count a judge with a beat, not the coach scoring the target.
  // Dribbling en route to serve shares the bump sample at a lower priority.
  for(const k of ['play','tick','windUp']) {
    const fn=S[k];
    S[k]=function(...a) {
      if(k==='tick' && a[1]) log.judged.push(a.slice(0,2));
      if(k==='windUp' && a[0]===1) a[1] ? log.braced++ : log.full++;
      const duration=fn.apply(this,a);
      if(k==='play' && a[0]==='drama' && a[1].startsWith('stamp_'))log.old.push(a[1]);
      if(k==='play' && a[0]==='sfx' && duration>0) {
        if(a[1]==='whoosh_1' && a[3]?.must && a[3]?.rate===1.28)log.air.push(a[1]);
        if(a[3]?.must && /^(spike[0-2]_|bump_|dig_|set_)/.test(a[1]))log.shots.push(a[1]);
        if(a[3]?.take?.buf && a[3].take.buf===S.buf.palm1)log.palm.push(a[1]);
        if(/^(tap|perfect|good|okay|stamp_\d)$/.test(a[1]))log.old.push(a[1]);
      }
      return duration;
    };
  }
  window.followPad=()=>{
    const g=dev.g,on=g.on;
    g.on=function(e) {
      if(['early','judge','serve','set','recv'].includes(e.type))log.events.push(e.type);
      return on.call(this,e);
    };
  };
  followPad();
});
await p.waitForFunction(()=>dev.snd.buf.palm1 && dev.snd.buf.sfx && dev.snd.ctx);
async function advance(goal,count=1) {
  return p.evaluate(async ([goal,count])=>{
    const {g:{m},input:I}=dev;
    for(let i=0;i<900;i++) {
      const b=m.beat;
      if(goal==='earlySet' && b?.kind==='set' && !b.done && m.realLeft(b)>m.ringStart(b)+.085){
        const el=document.querySelector('#opts .opt[data-k="'+dev.g.dr.want+'"]');
        if(el?.getBoundingClientRect().width>1)return;
      }
      if(goal==='wait' && m.state==='serveWait' && m.t-m.stT>.5) return;
      if(['jump','hit','set'].includes(goal) && b?.kind===goal && !b.done && m.realLeft(b)<=.012)return;
      if(goal==='brace' && b?.kind==='recv' && !b.done && m.dig?.spd>=16 && m.realLeft(b)>.2)
        return m.colour(b)==='b'?'tip':'hit';
      if(padLog.events.filter(x=>x===(goal==='setHit'?'set':goal)).length>=count) return;
      I.x=I.y=0;
      dev.step(1/60);
      if(i%120===119)await new Promise(resolve=>setTimeout(resolve,2));
    }
    throw Error(JSON.stringify({goal,count,state:m.state,beat:m.beat?.kind,log:padLog}));
  },[goal,count]);
}
const press=async (key='hit')=>{
  const pt=await p.evaluate(key=>{
    const el=key==='pick'?document.querySelector('#opts .opt[data-k="'+dev.g.dr.want+'"]'):document.getElementById(key);
    if(!el)throw Error('No marker '+dev.g.dr.want+' '+document.getElementById('opts').textContent);
    const r=el.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2};
  },key);
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...pt,id:1}]});
};
const lift=()=>touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
const tap=async k=>{await press(k);await lift();};
await advance('wait');
await press();
await advance('serve');
await lift();
await advance('wait');
await tap();
await advance('jump');
await tap();
await advance('hit');
await tap();
await advance('serve',2);
await advance('wait');
await press('tip');
await advance('serve',3);
await lift();
await p.evaluate(async()=>{await dev.startDrill('set');followPad();});
await advance('set');
await tap('pick');
await advance('setHit');
const log=await p.evaluate(()=>padLog);
console.log(JSON.stringify(log));
if(log.full<1 || log.judged.some(([gr])=>gr==='b') || log.judged.map(a=>a[1]).join()!=='jump,hit,jump,hit,hit,set' ||
   log.old.length || log.events.includes('early') || log.palm.length!==3 ||
   !log.palm.at(-1).startsWith('set_') || log.shots.length!==4 ||
   !log.shots.slice(0,3).every(k=>k.startsWith('spike')) || !log.shots[3].startsWith('set_')) throw Error('touch feedback');

// Bracing through a heavy reception also consumes the hit, even with
// a finger held on the screen past the contact frame.
await p.evaluate(async()=>{
  await dev.startDrill('dig');
  followPad();
  padLog.shots=[];padLog.events=[];padLog.judged=[];padLog.palm=[];
});
await press(await advance('brace'));
await advance('recv');
await lift();
const dig=await p.evaluate(()=>padLog);
console.log(JSON.stringify(dig));
if(!dig.braced || dig.judged.length!==1 || dig.judged[0][0]==='b' || dig.judged[0][1]!=='recv' ||
   dig.events.includes('early') ||
   dig.shots.filter(k=>k.startsWith('dig_')).length!==1 || dig.old.length)
  throw Error('touch reception');

// Before the ring, a setter swings through air. There must be no palm,
// metallic tick or soft successful touch attached to this tap.
await p.evaluate(async()=>{
  await dev.startDrill('set');
  followPad();
  padLog.shots=[];padLog.events=[];padLog.judged=[];padLog.palm=[];padLog.air=[];
});
await advance('earlySet');
await tap('pick');
await advance('early');
const miss=await p.evaluate(()=>padLog);
console.log(JSON.stringify(miss));
if(miss.air.length!==1 || miss.old.length || miss.palm.length || miss.shots.length ||
   miss.judged.length || miss.events.join()!=='early')throw Error('early set feedback');
