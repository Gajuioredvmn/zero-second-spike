// node dev/charge.mjs — drive the same Match methods and clocks as the
// single-finger pad. Every trial starts before play and uses a real rally.
import assert from 'node:assert/strict';
import {Match} from '../js/sim.js';
import {Bot} from './bot/bot.mjs';
function game(seed=23,level='normal',fps=60) {
 const m=new Match({away:'iron',human:0,level,seed,target:4});m.tmo=[0,0];
 const bot=new Bot(m,{seed,dir:1,eye:1,sig:.01,blk:0}),ev=[],dt=1/fps;
 const step=()=>{m.update(dt);ev.push(...m.ev.splice(0));};
 const until=(f,play=false,seconds=42)=>{for(let n=0;n<seconds*fps&&!m.over;n++){if(f())return;if(play)bot.frame(dt);step();}throw Error('timeout '+seed+' '+m.state+' '+m.beat?.kind)};
 return {m,bot,ev,dt,step,until};
}

function prepare(kind, fps=60, level='normal',seed=kind==='recv'?3:1) {
  const trial=game(seed,level,fps),{m,ev,until}=trial;
  const serve=kind==='serve'||kind==='float';
  until(()=>serve ? m.state==='serveWait' && m.serving===0 && m.t-m.stT>.41 :
    m.beat?.kind===kind && (kind!=='hit'||m.hit.opt!=='SV'),true);
  ev.length=0;
  const tap=way=>{m.down(0,way);m.up()};
  const near=()=>until(()=>m.beat && m.beat.kind!=='jump' && -m.inputError(m.beat)<=Math.max(.012,1.08/fps));
  const launch=()=>m.down(0,kind==='float'?'d':null);
  const action=serve?'serve':kind==='jump'||kind==='hit'?'attack':kind;
  const result=()=>ev.find(e=>action==='block'?e.type==='judge'&&e.beat==='block':e.type===action);
  const finish=()=>{until(()=>result(),false,5);return result()};
  return {...trial,serve,tap,near,launch,finish,result};
}
function trial(kind,mode,fps=60,way=null){
  const {m,ev,serve,tap,near,launch,finish}=prepare(kind,fps);
  if(serve){
    launch();
    if(mode==='tap'||mode==='linked'){
      m.up();assert(!m.holding);
      assert(!m.beat.whiff,'toss consumes hit');
      if(mode==='linked')m.down(0,way);
    }
  } else if(mode!=='tap')m.down(0,way);
  if(mode!=='auto'){
    near();
    assert(m.inRing(m.beat));
    if(mode==='tap')tap(way);
    else m.up(Math.min(.034,Math.max(0,-m.inputError(m.beat))));
  }
  const e=finish();
  assert.equal(ev.filter(e=>e.type==='judge' && e.beat!=='jump').length,1);
  assert.equal(e.grade,mode==='auto'?'g':'p',kind+' '+mode+' at '+fps);
  if(kind==='recv'||kind==='block'||kind==='set')assert(!m.holding);
  return e;
}
// Real serve, jump → spike and the direct hit cue on a short set.
// Auto-contact stays useful, but timing the release earns the last 18%.
for(const kind of ['serve','float','jump','hit']){
  const quick=trial(kind,'tap'),full=trial(kind,'full'),auto=trial(kind,'auto');
  assert.equal(quick.charge,0);
  assert.equal(full.charge,1);
  assert.equal(auto.charge,.82);
  assert(full.speed>quick.speed,kind+' missing speed gain');
  if(kind==='serve'||kind==='float')assert.equal(trial(kind,'linked').charge,1);
}
for(const fps of [20,30,60,120]){
  const s=trial('serve','full',fps);
  assert.equal(s.charge,1);
  const quick=trial('recv','tap',fps),full=trial('recv','full',fps),held=trial('recv','auto',fps);
  assert.equal(quick.brace,0);assert.equal(full.brace,1);assert.equal(held.brace,.82);
  assert(full.q>=quick.q && quick.q>0,'bracing must preserve successful taps');
}
for(const kind of ['set','block']) for(const mode of ['tap','full','auto']) trial(kind,mode);
for(const way of ['d','u']){
  const soft=trial('jump','full',60,way);
  assert.equal(soft.charge,0,'tip/tool cannot also be a power hit');
}
// Try to mash through a miss before the circle, including the approach,
// and the very next beat. The server's first toss alone is exempt.
for(const kind of ['serve','float','jump','hit','recv','set','block']){
  const {m,ev,tap,launch,serve,until,result}=prepare(kind);
  if(serve){launch();m.up();}
  const bt=m.beat;
  assert(!m.inRing(bt));tap();assert(bt.whiff);tap('r');
  assert(!m.holding && !bt.rel);
  until(()=>m.beat!==bt);
  if(bt.kind==='jump'){
    assert(m.beat.whiff && !m.inRing(m.beat));
    tap();until(()=>!m.beat||m.beat.kind!=='hit');
  }
  assert(!result());assert.equal(ev.filter(e=>e.type==='early').length,1);
  assert(!ev.some(e=>e.type==='judge'&&e.beat!=='jump'));
}
// A 50 ms tap beginning just outside the circle remains early, even if
// lift-off occurs inside it. A genuine hold ending there is valid.
for(const kind of ['recv','set','hit','block']){
  const {m,step,until}=prepare(kind);
  const bt=m.beat;
  until(()=>m.inputError(bt)>=-m.ringLead(bt)-.032);
  assert(!m.inRing(bt));
  m.down();step();step();step();assert(m.inRing(bt));
  m.up();assert(bt.whiff,'buffered early '+kind);
}
for(const kind of ['jump','serve']) for(const way of ['l',null]){
  const {m,ev,launch,until,near,finish}=prepare(kind);
  launch();const h=m.hit, p=m.press;
  m.down(0,'r');assert.equal(m.press,p,'stolen input');
  if(way)m.slide(way);
  until(()=>h.aimLocked);const pt={...h.target};
  m.slide('r');assert.equal(m.press.way,way);
  assert.deepEqual(h.target,pt);
  near();assert.deepEqual(h.target,pt);
  m.up();assert.equal(finish().charge,1);
  assert.equal(ev.filter(e=>e.type==='lockAim').length,1);
}
{
  const {m,near,finish}=prepare('hit');
  near();m.down(0,'l');m.slide('r');assert.equal(m.beat.rel.x,1);
  m.up();assert.equal(finish().charge,0);
}
for(const kind of ['hit','recv','jump','set']){
  const {m,step,near,tap,finish}=prepare(kind);
  m.down();for(let i=0;i<10;i++)step();
  m.cancelPress();m.up();
  assert(!m.holding && !m.beat.whiff && !m.beat.load && !m.beat.bracing);
  near();tap();assert.equal(finish().grade,'p');
}
{
  const {m,near,until,finish}=prepare('serve');
  m.down(0);m.slide('l');until(()=>m.hit.aimLocked);
  const t={...m.hit.target};
  m.cancelPress();m.down(0,'r');
  assert.equal(m.press.way,'l');near();assert.deepEqual(m.hit.target,t);
  m.up();finish();
}
console.log('Single-finger timing, misses, jump continuity, aim, release, brace and cancellation passed.');
