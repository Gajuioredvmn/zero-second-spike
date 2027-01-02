// Check choices before contact, and the input-to-receive path afterwards.
import assert from 'node:assert/strict';
import { Match } from '../js/sim.js';

function awayServe(seed,level='normal',away='iron'){
  const m=new Match({human:0,away,seed,turn:1,target:11,level});
  m.serving=1;
  m.placeForServe(true);
  return m;
}
for(const away of ['iron','bolt','crown']){
  const m=awayServe(2,'normal',away), b=m.brain[1], p=m.court(0)[0];
  assert.equal(b.lane(-2,7),0);
  b.sawTouch(p,0,false,-2,7);
  assert(b.lane(-2,7)>b.lane(-2,3));
  for(let i=0;i<2;i++)b.sawTouch(p,1,false,-2,7);
  assert(b.lane(-2,7)<b.lane(-2,3));
  for(let i=0;i<5;i++)b.sawTouch(p,1,false,3,3);
  assert.equal(b.lane(-2,7),0);
  assert.equal(b.reads.length,5);
  // The probability should move, without forcing a particular serve.
  let probability;
  m.rng.chance=p=>{probability=p;return true};
  const jump=()=>{b.serveStyle(m.server);return probability};
  const base=jump();
  b.sawServe('float',.32);
  assert(jump()<base);
  b.sawServe('float',.95);
  b.sawServe('float',.94);
  assert(jump()>base);
  b.sawServe('jump',.90);
  b.sawServe('jump',.86);
  assert(jump()<base);
  b.forget();
  assert.equal(jump(),base);
  assert.equal(b.reads.length,0);
}
function incoming(seed,style='float',level='normal'){
  const m=awayServe(seed,level);
  m.brain[1].serveStyle=()=>style;
  for(let i=0;i<500;i++){
    m.update(1/60);
    if(m.beat?.kind==='recv')return m;
  }
  throw Error('No receive '+[seed,style,level]);
}
const widths=[];
for(const seed of [1,4,6,8]){
  // Same trajectory, different press. No random second chance on either side.
  for(const choice of ['early','inside','perfect','late']){
    const m=incoming(seed), b=m.beat, D=m.dig;
    const edge=m.ringLead(b);
    assert(b.flutter>0 && edge<m.win.g);
    assert(!m.inRing(b,m.realLeft(b)-edge-.002));
    assert(m.inRing(b,m.realLeft(b)-edge+.002));
    if(choice==='inside')widths.push(edge);
    const when=choice==='early'?edge+.010:choice==='inside'?edge-.010:0;
    while(m.realLeft(b)>when+1/60)m.update(1/60);
    assert.equal(m.beat,b);
    assert.equal(m.ringLead(b),edge);
    if(choice!=='late'){
      const sub=m.realLeft(b)-when;
      m.down(sub);m.up(sub);
      if(choice==='early'){
        assert(b.whiff && b.who.act.whiff && !D.grade);
        assert(m.ev.some(e=>e.type==='early'));
      }else assert.equal(b.rel.g,choice==='inside'?'g':'p');
    }
    for(let i=0;i<100 && m.dig===D && m.state!=='point';i++)m.update(1/60);
    assert(b.done);
    assert.equal(m.ev.some(e=>e.type==='recv'),choice==='inside'||choice==='perfect');
    if(choice==='late')assert(m.ev.some(e=>e.type==='late'));
  }
}
assert(Math.max(...widths)-Math.min(...widths)>.01);
assert.equal(incoming(1,'jump').beat.flutter,0);
assert.equal(incoming(1,'float','easy').beat.flutter,0);
assert(incoming(1,'float','hard').beat.flutter>incoming(1).beat.flutter);
console.log('AI and float timing OK, openings (ms)',widths.map(x=>Math.round(x*1000)));

// Feed the same defence and random stream to the shot selector. Vary
// only the last few contacts and the scoreboard. Test all three depths.
for(const away of ['iron','bolt','crown']){
  for(const kind of ['serve','short','spike']){
    const m=awayServe(22,'normal',away), brain=m.brain[1];
    const pc={x:0,y:2.7,z:kind==='serve'?-11:-1};
    const option=kind==='serve'?{serve:true,spd:14}:
      kind==='short'?{short:true,spd:7}:{h:{p:m.server,pc},spd:21};
    const counts={fresh:0,loose:0,behind:0,covered:0,total:0};
    for(const x of [-3.2,0,3.2])for(const z of (kind==='short'?[2.6]:[3.6,7.2])){
      const loose=[{x,z,quality:.14}];
      const cover=loose.concat([{x,z,quality:1},{x,z,quality:1}]);
      for(let i=0;i<40;i++){
        const seed=m.rng.s;
        function targets(reads,streak=0){
          m.rng.s=seed;
          m.streak[0]=streak;
          brain.reads=reads;
          const w=brain.aim(pc,option);
          return Number(Math.hypot(w.x-x,w.z-z)<1.72);
        }
        counts.fresh+=targets([]);
        counts.loose+=targets(loose);
        counts.behind+=targets(loose,2);
        counts.covered+=targets(cover);
        counts.total++;
      }
    }
    console.log(away,kind,counts);
    assert(counts.covered<counts.fresh && counts.fresh<counts.loose && counts.loose<counts.behind);
  }
}

// A double block needs short cover when the same attacker has twice
// tipped into one pocket. Check actual targets before the next swing.
function defend(away,x,level='normal',mix=false,side=1) {
  const m=awayServe(10,level,away), brain=m.brain[side], f=m.func(side);
  const attacker=m.func(1-side).LF, s=m.teams[side].s;
  const pl={i:1-side,q:.83,g:'g',opt:{},mix};
  const o={k:'L',p:attacker,pc:{x:s*2.85,y:3.04,z:-s*.9},T:1.14,th:m.t+1.14};
  pl.opt.L=o;
  m.rng.next=()=>.01;
  if(side===0)m.human=null;
  for(const [key,u,d] of [['LF',-2.5,.62],['MF',0,.62],['RF',2.5,.62],...m.backRow(side)]){
    const p=f[key]; p.x=u*s; p.z=d*s; p.act.k='ready';
  }
  const tip=()=>brain.sawBall({x:s*x,z:s*2.3},o.k,attacker.key,true);
  tip();
  assert.equal(brain.tipCover('L',attacker.key),undefined);
  tip();
  assert.equal(brain.tipCover('R','other'),undefined);
  if(level!=='easy')assert.equal(brain.tipCover('L',attacker.key).x,x);
  else assert.equal(brain.tipCover('L',attacker.key),undefined);
  m.planBlock(side,pl,o);
  const block=m.blk.list.slice();
  for(const ev of m.sched.filter(e=>e.tag==='blk'&&e.t<m.t+.3))ev.fn();
  if(level!=='easy'&&!mix){
    assert.equal(block.length,2);
    const cover=m.court(side).filter(p=>!block.includes(p)&&Math.hypot(p.goal.x*s-x,p.goal.z*s-2.3)<1.21);
    assert.equal(cover.length,1,away+' '+x);
  }else if(!mix)assert.equal(block.length,3);
  brain.sawBall({x:0,z:7*s},o.k,attacker.key,false);
  assert.equal(brain.tipCover(o.k,attacker.key),undefined);
}
for(const away of ['iron','bolt','crown']){
  for(const x of [-2.5,2.5,0])defend(away,x);
  defend(away,0,'easy');
  defend(away,0,'normal',true);
  defend(away,0,'normal',false,0);
}
console.log('Short cover after repeated tips OK');
