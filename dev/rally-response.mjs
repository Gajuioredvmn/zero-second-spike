// node dev/rally-response.mjs — one match clock, independently timed reactions.
import assert from 'node:assert/strict';
import { Animator } from '../js/anim.js';
import { Match } from '../js/sim.js';
import { Staff } from '../js/staff.js';
import { Supporters } from '../js/stands.js';
import { observe, responseOf } from '../js/rally-response.js';

{
  const drill={score:[0,0],t:1.2};
  const state=observe({type:'drill',k:'land',score:6},drill);
  assert.equal(state.turn,0);
  assert.equal(state.beat,null);
}

const sample=(p,m,more={})=>{
  const a={p,m,seed:(p.d.no*.153)%1};
  const S={guard:{},drop:0,wpi:0,wro:0,...more};
  Animator.prototype.supportReaction.call(a,S);
  return S;
};

for(const win of [0,1])for(const fps of [30,60]){
  const m=new Match({away:'iron',seed:8,target:11});
  const fans=new Supporters('iron');
  const order=(a,b)=>win?[b,a]:[a,b];
  const bench=Object.create(Staff.prototype);
  bench.G=[];
  bench.L=Array.from({length:6},(_,i)=>({
    role:'sub',side:i%2,k:i/6,play(plan,delay){this.plan=plan;this.delay=delay;}
  }));
  const send=e=>{
    bench.on(e,m);
    const beat=responseOf(m).beat;
    fans.event(e,m);
    assert.equal(responseOf(m).beat,beat);
    return beat;
  };
  const score=(a,b,kind)=>{
    m.score=order(a,b);
    const beat=send({type:'point',score:m.score,win:a>b?win:1-win,rally:2});
    assert.equal(beat.kind,kind);
    assert.equal(fans.response.flip,kind==='reversal');
  };
  const next=()=>send({type:'newRally',serving:win});
  const different=side=>{
    const row=bench.of('sub',side);
    assert.equal(new Set(row.map(x=>x.delay)).size,3);
    assert.equal(new Set(row.map(x=>JSON.stringify(x.plan[0][0]))).size,3);
    return row;
  };
  next();
  score(0,1,'point');
  next();
  score(1,1,'point');
  next();
  score(1,2,'point');
  m.score=order(8,9);
  next();
  score(9,9,'point');
  next();
  m.state='set';
  const six=m.teams[win].rot, p=six[0];
  six.forEach((q,i)=>Object.assign(q,{x:i-3,z:3,vx:0,vz:0,on:true,act:{k:'ready'}}));
  const jump=send({type:'jump',p,grade:'g'});
  assert(fans.quiet && jump.kind==='hold');
  different(0);
  different(1);
  let frames=new Set();
  for(const q of six.slice(1)){
    for(let f=0;f<fps;f++){
      m.t=jump.at+f/fps;
      if(sample(q,m).reaction){frames.add(f);break;}
    }
  }
  assert(frames.size>=2);
  m.t=jump.at+1;
  send({type:'miss',p});
  assert.equal(fans.response.saveAge,10);
  assert.equal(send({type:'recv',p,speed:9,q:1}),null);
  const save=send({type:'recv',p,speed:24,dive:true,q:.9});
  assert(!fans.quiet && save.kind==='save' && fans.response.saveAge===0);
  const plan=different(win);
  assert(plan.every(x=>!x.plan.some(([k])=>k==='sitUp')));
  m.t=save.at+.32;
  assert(!sample(p,m).reaction);
  for(const q of six.slice(1)){
    assert(sample(q,m).guard.brace>0);
    for(const lock of ['ik','exchange','solo','rest','hold'])assert(!sample(q,m,{[lock]:{}}).guard.brace);
    m.dig={b:{p:q}};
    assert(!sample(q,m).guard.brace);
    m.dig=null;
  }
  m.t=save.at+1;
  assert(!sample(six[2],m).guard.brace);
  assert(send({type:'recv',p,dive:true,q:.1}).weight<.5);
  m.state='point';
  score(10,9,'reversal');
  assert.equal(fans.power,.9);
  assert(different(win).some(x=>Array.isArray(x.plan[0][0]) && x.plan[0][0][0]==='sitA'));
  different(1-win);
  m.t+=.39;
  p.act.k='joy';
  assert(sample(p,m,{solo:{}}).reaction);
  assert(!sample(p,m,{exchange:{}}).reaction);
  assert.equal(next(),null);
  assert(!fans.response.flip);
  score(11,9,'point');
}
console.log('Both sides at 30/60 FPS: distinct starts, guarded contacts, live saves, opening, ties and lead changes OK.');
