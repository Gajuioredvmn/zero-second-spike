// node dev/defense.mjs — a missed block must hand control to floor defence.
// Use today's single-finger input, exactly as in dev/charge.mjs. Blue/red
// now select the dive/standing pose automatically, not a second button.
import assert from 'node:assert/strict';
import {Match} from '../js/sim.js';
import {Bot} from './bot/bot.mjs';

function rally(seed,fps,input){
  const m=new Match({away:'crown',seed,level:'normal',target:4});
  const bot=new Bot(m,{seed,sig:.001,blk:1,eye:.99});
  let block;
  for(let i=0;i<fps*40&&!m.over;i++){
    const b=m.beat;
    if(b?.kind==='recv'&&block&&m.dig?.liveAttack&&m.dig.spd>20){
      const slide=b.col==='b',lead=m.realLeft(b),speed=m.dig.spd;
      assert(lead>m.ringLead(b),'no time to respond');
      if(input==='brace'||input==='hold'||input==='early')m.down();
      if(input==='early')m.up();
      for(let j=0;j<fps*4;j++){
        if(m.beat===b&&!b.rel&&m.realLeft(b)<=1/fps){
          const sub=m.realLeft(b);
          if(input==='tap')m.down(sub);
          if(input==='tap'||input==='brace')m.up(sub);
        }
        m.update(1/fps);
        if(m.ev.some(e=>e.type==='recv'&&e.human)||m.state==='point')break;
      }
      const q=m.ev.find(e=>e.type==='recv'&&e.human);
      const failed=input==='skip'||input==='early';
      assert.equal(!!q,!failed,[seed,fps,input,lead,speed]);
      assert.equal(m.ev.filter(e=>e.type==='judge'&&e.beat==='recv').length,failed?0:1);
      if(failed){
        assert.equal(m.lastWin,1);
        assert(m.ev.some(e=>e.type===(input==='skip'?'late':'early')));
      }else{
        assert.equal(q.dive,slide);
        assert.equal(q.grade,input==='hold'?'g':'p');
        assert.equal(q.brace,input==='tap'?0:input==='hold'?.82:1);
        assert.equal(m.touches,1);assert.equal(m.beat?.kind,'set');
        assert(!m.ev.some(e=>e.type==='shank'));
      }
      return slide;
    }
    bot.frame(1/fps);m.update(1/fps);
    for(const e of m.ev){
      if(e.type==='judge'&&e.beat==='block')block=e;
      if(e.type==='point')block=null;
    }
    m.ev.length=0;
  }
  throw Error('no live attack after block '+[seed,fps]);
}

for(const fps of [20,30,60,120]){
  for(const input of ['tap','brace','hold','early','skip']){
    // Discrete bot timings give a different opening exchange at 30 Hz.
    assert(rally(fps===30?23:10,fps,input));
    assert(!rally(fps===30?6:3,fps,input));
  }
}
console.log('Defense OK: 40 block → platform or dive, tap, brace, hold, early, late');
