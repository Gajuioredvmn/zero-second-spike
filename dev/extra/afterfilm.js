// HOLD=1 node dev/play.mjs dev/extra/afterfilm.js 390 844
const errors=[];p.on('pageerror',e=>errors.push(String(e)));
p.on('console',msg=>{if(/失敗|ERROR:/.test(msg.text()))errors.push(msg.text());});
const tag=process.env.REEL||'F';
const speed=+process.env.SPEED||0;
const movies=JSON.parse(process.env.SCENES||'[{"kind":"win","ch":6},{"kind":"foe","ch":5,"won":true},{"kind":"start","ch":1}]');
await p.evaluate(async()=>{
  const me={name:'林海音',no:6,h:176,skin:1,hair:2,eye:2,style:2,face:2,band:1,spot:'W',team:'iron',build:1,nature:2};
  dev.save_.d.me=me;dev.signOn(me);await dev.mugOf();
  dev.save_.d.saga={ch:2,st:1,met:1,op:1,tip:1};
  dev.squad.check();
  await (await import('./js/motion.js')).loadMotion();
  window.checkReel=async(o)=>{
    const a=dev.encore;
    window.done=a.play(o);
    if(a.active)a.active.held=true;
    await Promise.race([done,new Promise(r=>{const wait=()=>a.active?.ready?r():setTimeout(wait,40);wait();})]);
    if(!a.active?.ready)throw Error('play aborted');
    return a.active.film.shots;
  };
});
let num=0;
for(const [j,o] of movies.entries()){
  const shots=await p.evaluate(o=>checkReel(o),o);
  for(const [i,s] of shots.entries()){
    const samples=speed?Array.from({length:Math.round(s.dur*speed)},(_,i)=>(i+.5)/Math.round(s.dur*speed)):[.61];
    for(const u of samples){
      await p.evaluate(t=>{dev.encore.seek(t);},s.start+s.dur*u);
      await shot(tag+(speed?String(num++).padStart(4,'0'):j+'-'+i+'-'+s.shot),93);
    }
    console.log(j,i,s.shot,'ok',num);
  }
  await p.evaluate(async()=>{document.querySelector('.acSkip').click();await done;});
  if(await p.locator('.afterFilm,#stage.rolling').count())throw Error('not restored');
}
if(errors.length)throw Error(errors.join());
console.log('render OK');
