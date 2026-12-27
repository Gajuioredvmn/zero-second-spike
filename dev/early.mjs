// node dev/early.mjs — the first tap spends the current ring, never the next one.
import assert from 'node:assert/strict';
import { Match } from '../js/sim.js';
import { Charge } from '../js/charge.js';

const kinds = ['jump', 'hit', 'recv', 'set', 'block'];
let windows = 0;
for (const level of ['easy','normal','hard']) for (const cal of [-.02,.04,.11]) {
  for (const kind of kinds) for (const tight of kind === 'recv' ? [1,1.25,1.9] : [1]) {
    for (const delta of [.001,0,-.001]) {
      const m = new Match({seed:55,level,cal});
      m.state='set';
      let times=0, missed=0;
      const b = m.setBeat(kind,m.server,.5,.5,()=>times++,{tight,miss:()=>missed++});
      const opening = kind === 'recv' ? m.win.dig/tight : Math.min(m.win.o,m.win.g+cal);
      b.T1 = opening + delta;
      m.press('hit');
      assert.equal(b.done,true);
      assert.equal(m.beat,null);
      assert.equal(times,delta<=0?1:0);
      assert.equal(missed,delta>0?1:0);
      assert.equal(m.ev.at(-1).type,delta>0?'early':'judge');
      if(delta>0){
        assert.equal(m.cal,cal);
        assert.equal(b.grade,undefined);
        assert.equal(m.stats.perfect,0);
      } else assert.notEqual(b.grade,'b');
      ++windows;
    }
  }
}

// A short tap straddling the opening edge must be judged at touch-down,
// even on a chargeable ball. A release may belong to an older prompt.
for (const kind of ['recv','jump','hit']) {
  const m = new Match({seed:55});
  const p=m.players[0];
  m.state='set';
  m.hit=kind==='recv'?null:{p,opt:'L'};
  m.dig={spd:22};
  const b=m.setBeat(kind,p,.6,.6,()=>assert.fail('buffered early tap'));
  b.T1=m.ringStart(b)+.03;
  const c = new Charge((key,sub)=>m.press(key,sub),()=>{});
  assert(c.down(m,1,'hit',0,m.stick));
  m.rt=.07;
  c.up(m,1,0);
  assert.equal(m.ev.at(-1).type,'early');
  assert.equal(m.beat,null);
  assert(!c.waiting(m));
  assert(!c.hold && !c.run);
  c.down(m,2,'hit',0,m.stick);
  assert(!c.run && !c.hold);
}

// A held approach released on the flash takes off. A full gauge
// released before a calibrated ring stays committed until contact.
for (const float of [false,true]) {
  const m = new Match({seed:55, level:float?'hard':'normal', cal:float?-.02:.04});
  const c = new Charge((key,sub,power,aim,auto)=>m.press(key,sub,power,auto),()=>{});
  const dt=1/120;
  while (m.state!=='serveWait' && m.rt<5) m.update(dt);
  m.press(float?'tip':'hit');
  const b=m.beat;
  const advance=left=>{
    while (m.beat===b && m.realLeft()>left) {
      c.tick(m,dt);
      m.update(dt);
    }
  };
  if (!float) advance(.23);
  assert(c.down(m,1,'hit',0,m.stick));
  advance(float?.09:.05);
  c.up(m,1,0);
  if (float) {
    assert(c.hold?.committed);
    advance(-.02);
  }
  assert(b.done && ['p','g'].includes(b.grade));
  assert(!m.ev.some(e=>e.type==='early'||e.type==='late'));
  if (!float) assert.equal(m.beat.kind,'hit');
}

// Use real serves and rallies. Check the ball continues in flight, the
// same opportunity cannot be reclaimed, and floor defence is independent.
function play(kind, fps, serve, seed=55) {
  const m=new Match({away:'crown',seed,level:'normal'});
  let early, follow, time, lastCount;
  const c=new Charge((key,sub,power,aim,auto)=>m.press(key,sub,power,auto),()=>{});
  for(let frame=0; frame<fps*30 && m.state!=='point'; frame++){
    c.tick(m,1/fps);
    m.update(1/fps);
    assert(Number.isFinite(m.ball.x+m.ball.y+m.ball.z));
    if(m.state==='serveWait' && m.serving===0){
      c.down(m,0,serve==='float'?'tip':'hit',0,m.stick);
      c.up(m,0,.04);
      assert(m.beat && !m.beat.done,'the toss is not a jump tap');
    }
    const b=m.beat;
    if(!b)continue;
    const button=m.colour(b)==='b'?'tip':'hit';
    if(!early && b.kind===kind && (serve ? m.state==='toss':m.state!=='toss')){
      assert(m.realLeft()>m.ringStart(b));
      lastCount=m.stats.perfect;
      time=m.t;
      early=b;
      const path=m.ball.path;
      c.down(m,2,button,0,m.stick);
      c.up(m,2,.05);
      assert.equal(m.beat,null);
      assert.equal(b.grade,undefined);
      assert.equal(m.ev.at(-1).type,'early');
      assert.equal(m.stats.perfect,lastCount);
      assert.equal(m.ball.path,path);
      assert.equal(m.ball.free,false);
      for(let n=0;n<5;n++)m.press(button);
      assert.equal(m.ev.at(-1).type,'early');
    } else if(m.realLeft()<=0) {
      if(early) follow??=b.kind;
      m.press(button);
    }
  }
  assert(early,kind+' missing prompt');
  assert.equal(m.ev.filter(e=>e.type==='early').length,1);
  assert(!m.ev.some(e=>e.type==='late'));
  assert.equal(m.state,'point',kind+' stalled');
  if(kind==='block'){
    assert.equal(follow,'recv');
    assert(m.stats.digs[0]>0);
  }else{
    assert.equal(follow,undefined);
    assert.equal(m.stats.perfect,lastCount);
    assert(!m.ev.some(e=>e.t>=time && e.p?.team===0 && ['serve','attack','recv','set'].includes(e.type)));
    assert.deepEqual(m.score,[0,1]);
  }
}

for(const fps of [30,60]) {
  play('hit',fps,'float');
  play('hit',fps,'jump');
  play('jump',fps,'jump');
  for (const kind of ['block','recv','set','hit']) play(kind,fps);
}
console.log(windows+' ring boundaries, crossing taps, serve, block → dive, set, hit and retry checks OK');
