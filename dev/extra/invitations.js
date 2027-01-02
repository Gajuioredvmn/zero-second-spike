// HOLD=1 TOUCH=1 SHOTS=1 node dev/play.mjs dev/extra/invitations.js
const err=[],snap=name=>process.env.SHOTS?shot('meet-'+name,92):undefined;
p.on('pageerror',e=>err.push(e.message));
const tap=async s=>p.locator(s).first().click();
const verify=(a,m)=>{if(!a)throw Error(m);};
await p.evaluate(async()=>{
  const me={name:'周其安',no:10,h:178,skin:2,hair:3,eye:2,style:2,face:1,band:1,
    spot:'M',team:'tide',build:1,nature:2,voice:'han',sculpt:{}};
  dev.save_.d.me=me;dev.signOn(me);await dev.mugOf();
  dev.save_.d.saga={ch:0,st:1,met:1,op:1,tip:1};
  await dev.openTown();
  const t=dev.tale,W=dev.world;
  t.refresh();W.cut=true;W.frame(.025);
});
await tap('#tProfile');
await snap('player');
await tap('.cpPeople');
await snap('roster');
await tap('[data-cast=setter]');
const ready=n=>p.waitForFunction(n=>dev.encore.active?.ready&&dev.encore.active.film.source.step===n,n);
await ready(0);
const keys=await p.evaluate(()=>{
  const c=dev.encore,a=c.active;
  c.toggle();
  c.seek(a.film.shots[1].start+.79);
  return [a.film.shots.map(x=>[x.shot,x.take?.length]),a.film.keys];
});
console.log(JSON.stringify(keys));verify(keys[0][2][1]>1,'no speech');
await snap('camera');
await p.evaluate(()=>{const c=dev.encore;c.seek(c.active.film.shots[2].start+1.65);});
await snap('face');
await tap('.acSkip');
await snap('choices');
await tap('.acPick');
await ready(1);
await tap('.acSkip');
await p.waitForSelector('.cpPeople.active');
verify(await p.evaluate(()=>dev.save_.d.saga.invite==='setter'),'decision');
await p.evaluate(async()=>{
  const {startPromise,seePromise,completePromise}=await import('./js/people.js');
  const S=dev.save_.d.saga,q=startPromise(S),g={promise:q,logbook:{played:true},o:{}};
  for(let n=0;n<3;n++)seePromise(q,{type:'point',score:[1+n,0],win:0,why:'kill'}, {serving:0,opt:{target:11}});
  const reward=completePromise(S,g,true);
  if(!reward.ready)throw Error('not marked');
  document.querySelector('.peopleSelect').dispatchEvent(new Event('change'));
});
await snap('ready');
await tap('.cpPeople.active');
await ready(2);
await tap('.acSkip');
await p.waitForFunction(()=>dev.save_.d.saga.people.setter.done===1);
const grade=await p.evaluate(()=>dev.save_.d.saga.people.setter);
verify(grade.reward===0,'reward');
console.log('decision, goal, reward, story voice and UI OK',err);
verify(!err.length,'page error');
