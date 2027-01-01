// HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/onehand.js 360 780
// Drive the actual pad with a single touch identifier. Step the match clock
// explicitly so software WebGL compilation cannot change the input timing.
const assert=(ok,why)=>{if(!ok)throw Error(why)};
await p.evaluate(async()=>{
  window.__hold=true;
  dev.squad.check();dev.growth.check();dev.save.d.lv='normal';
  dev.save.d.taps={};
  await dev.startMatch('iron',{quick:true,seed:3,target:4});
  const g=dev.g,m=g.m;
  m.tmo=[0,0];
  const events=[];
  const step=()=>{m.update(1/60);events.push(...m.ev.splice(0))};
  const wait=f=>{
    for(let i=0;i<2000;i++){if(f())return;step()}
    throw Error('Missing cue '+m.state+' '+m.beat?.kind);
  };
  const draw=()=>{g.tF=0;dev.touch.tick(m,false)};
  window.padTest={g,m,wait,step,draw,events};
  wait(()=>m.beat?.kind==='recv');
  g.lastT=m.t;
  g.frame(1/600);draw();
});
const session=await p.context().newCDPSession(p);
const at=await p.locator('#act').boundingBox();
const touch=(type,dx=0)=>session.send('Input.dispatchTouchEvent',{
  type:'touch'+type,
  touchPoints:['End','Cancel'].includes(type)?[]:[{x:at.x+at.width/2+dx,y:at.y+at.height/2,id:1}]
});
const tick=async (to=0)=>p.evaluate(to=>{
  const {wait,m,step,draw}=padTest;
  if(to==='ring')wait(()=>m.inRing(m.beat));
  else if(typeof to==='string')wait(()=>m.beat?.kind===to);
  else for(let i=0;i<to;i++)step();
  draw();
},to);
const read=async (label)=>{
  const r=await p.evaluate(()=>{
    const {m}=padTest,root=document.querySelector('#act'),bar=document.querySelector('#btns .load');
    const rect=bar.getBoundingClientRect();
    if(rect.width){
      if(rect.left<0||rect.right>innerWidth||rect.bottom>innerHeight)throw Error('Clipped meter');
      for(const t of document.querySelectorAll('#btns .tg:not([hidden])')){
        const b=t.getBoundingClientRect();
        if(b.left<rect.right && b.right>rect.left && b.top<rect.bottom && b.bottom>rect.top)
          throw Error(t.className+' covers the meter');
      }
    }
    return {held:m.holding,way:m.press?.way,locked:m.hit?.aimLocked,
      now:root.classList.contains('now'),whiff:m.beat?.whiff,first:m.lesson?.first,
      label:bar.hidden?'':bar.textContent.trim(),charge:bar.style.getPropertyValue('--amount')};
  });
  if(label!==undefined)assert(r.label===label,JSON.stringify({label,r}));
  return r;
};
assert((await read('按住接')).first,'Teaching cue missing');
await touch('Start');await tick(7);await touch('Cancel');await tick();
const cancelled=await read('按住接');
assert(!cancelled.held && !cancelled.whiff,'Cancelled finger became a tap');
await touch('Start');await tick(18);await read('穩住');
await p.keyboard.press('p');await touch('End');
assert(!(await read('')).held,'Pause kept the charge');
await p.keyboard.press('p');await tick();
await touch('Start');await tick('ring');
assert((await read('穩住')).now,'Visible timing disagrees with receiver');
await touch('End');await tick('set');await read('');
assert(await p.evaluate(()=>padTest.events.some(e=>e.type==='recv'&&e.brace>0)),'Missing save');
await tick('ring');await touch('Start');await touch('Move',-46);await touch('End');
await tick('jump');await read('按住蓄力');
await touch('Start');await tick(7);await touch('Move',-52);await tick(11);
const partial=await read('蓄力');
assert(partial.way==='l'&&partial.held && parseInt(partial.charge)>0 && parseInt(partial.charge)<100,'Swipe not charged');
await tick(14);
assert((await read('鎖定')).locked,'No lock at full');
await touch('Move',52);await tick('hit');await tick('ring');
assert((await read('放開')).way==='l','Late swipe moved a locked shot');
await touch('End');
const result=await p.evaluate(()=>{
  const {m,wait,events}=padTest;
  wait(()=>events.some(e=>['attack','point','late','early'].includes(e.type)));
  const e=events.find(e=>e.type==='attack');
  return [m.state,e?.grade,e?.charge,events.filter(e=>e.type==='judge'||e.type==='letgo').map(e=>[e.beat,e.grade,e.charge])];
});
assert(result[2]===1,'No charged hit '+JSON.stringify(result));
console.log('Phone pad, tutorial, cancel, pause, save, set, held swipe and full-power spike OK');
