// node dev/charge.mjs — exercise input ownership, tap timing and real ball paths.
import assert from 'node:assert/strict';
import { Charge } from '../js/charge.js';
import { Match } from '../js/sim.js';

function game() {
  const m=new Match({seed:81});
  const log=[];
  const c=new Charge((...args)=>{log.push(args);m.press(...args);},()=>{});
  return {m,c,log};
}
function setup(kind='hit',left=.5) {
  const g=game(), {m}=g;
  m.state='set';
  m.hit={};
  m.dig={spd:22};
  m.setBeat(kind,m.server,m.t+left,left,()=>{}).T1=left;
  return g;
}
{
  const {m,c,log}=setup('hit',.18), aim={x:.5,y:0};
  c.down(m,1,'hit',.012,aim);
  aim.x=-1;
  m.rt=.06;
  c.up(m,1,.002);
  assert.equal(log.length,1);
  assert.equal(log[0][3].x,.5);
  assert(Math.abs(m.ev.find(e=>e.type==='judge').err+.168)<1e-6);
  assert(!m.hit.charge);
}
for(const kind of ['jump','block','set','hit','recv']){
  const {m,c,log}=setup(kind,.03);
  c.down(m,'Space','hit',0,m.stick);
  assert.equal(log.length,1);
  c.up(m,'Space',.01);
  assert.equal(log.length,1);
  assert.equal(m.stats.perfect,1);
}
for(const mode of ['cancel','pause','match','newBeat','timeout','duplicate']){
  const {m,c,log}=setup();
  assert(c.down(m,10,'hit',0,m.stick));
  assert(!c.down(m,11,'hit',0,m.stick));
  m.rt=.42;
  c.tick(m,1/60);
  assert(m.beat.load>.95);
  if(mode==='cancel') c.up(m,10,0,true);
  if(mode==='pause') c.cancel();
  if(mode==='match') c.tick(game().m,1/60);
  if(mode==='newBeat') m.beat={...m.beat};
  if(mode==='timeout') m.beat=null;
  c.up(m,11,0);
  c.up(m,10,.01);
  c.up(m,10,.01);
  assert.equal(log.length,mode==='duplicate'?1:0);
  assert(!c.hold);
}
for(const fps of [20,30,60,120]){
  const {m,c,log}=setup('recv');
  const cal=m.cal;
  assert(c.down(m,1,'hit',0,m.stick));
  for(let i=0;i<fps;i++){m.rt=i/fps;c.tick(m,1/fps);}
  c.up(m,1,0);
  assert.equal(log.length,1);
  assert.equal(m.dig.brace,1);
  assert.equal(m.stats.perfect,0);
  assert.equal(m.cal,cal);
}
for(const mode of ['tip','wrong','early','weak','cover','out']){
  const {m,c,log}=setup(mode==='tip'||mode==='early'?'hit':'recv');
  if(mode==='weak') m.dig.spd=12;
  if(mode==='cover'||mode==='out') m.beat[mode]=true;
  c.down(m,1,['wrong','tip'].includes(mode)?'tip':'hit',0,m.stick);
  m.rt=mode==='early'?.23:.49;
  c.tick(m,.02);
  c.up(m,1,0);
  assert(!m.dig.brace && !m.hit.charge);
  assert.equal(log.length,1);
}
function receive(reach,brace) {
  const {m}=game(), p=m.players[0];
  let chance,q;
  m.rng.chance=x=>{chance=x;return false;};
  m.finishDig=(d,ok,v)=>{q=v;};
  m.humanDig({grade:'g',b:{p,m:reach,dive:0},spd:23,info:{},tier:1,brace});
  return {chance,q};
}
const plain=receive(.2,0),held=receive(.2,1);
assert(held.chance>plain.chance && held.q>plain.q);
assert.equal(receive(-1,1).chance,0);

// Compare like-for-like contact times with the real toss, jump, set,
// blockers, aim and grading. No position or score overrides.
function trial(kind,hold) {
  const {m,c}=game(), dt=1/60;
  m.serving=kind==='attack'?1:0;
  m.placeForServe(true);
  for(let i=0;i<6000&&!m.over;i++){
    if(m.state==='serveWait'&&!m.serving) m.press(kind==='float'?'tip':'hit');
    const bt=m.beat;
    if(bt&&!bt.done){
      const left=m.realLeft(bt), code=m.colour(bt)==='b'?'tip':'hit';
      if(c.hold && left<=dt) c.up(m,1,0);
      else if(!c.hold && hold && bt.kind==='hit' && (code==='hit'||m.hit.float) && left>.25) c.down(m,1,code,0,m.stick);
      else if(!c.hold && left<=dt) m.press(code);
    }
    c.tick(m,dt);
    m.update(dt);
    for(const e of m.ev.splice(0)) if(e.human && e.type===(kind==='attack'?kind:'serve') && !e.tip)
      return {speed:e.speed,grade:e.grade,power:e.charge,player:e.p.key,t:e.t,
        path:[0,.25,.5,.75,1].map(u=>m.ball.path.at(m.ball.path.t0+m.ball.path.T*u))};
  }
  assert.fail('no '+kind);
}
for(const k of ['serve','float','attack']){
  const a=trial(k,false),b=trial(k,true);
  console.log(k,a.speed,b.speed);
  assert.equal(a.player,b.player);
  assert.equal(a.grade,b.grade);
  assert.equal(a.t,b.t);
  assert.equal(a.power,0);
  assert.equal(b.power,1);
  const ratio={serve:1.085,float:1.045,attack:1.1}[k];
  assert(Math.abs(b.speed/a.speed-ratio)<1e-6);
  a.path.forEach((point,i)=>{
    for (const axis of ['x','y','z']) assert(Math.abs(point[axis]-b.path[i][axis])<1e-6);
  });
}
console.log('Charge, tap, cancellation, defence and contact timing OK');
