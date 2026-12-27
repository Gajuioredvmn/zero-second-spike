// node dev/charge.mjs — exercise input ownership, tap timing and real ball paths.
import assert from 'node:assert/strict';
import { Charge } from '../js/charge.js';
import { Match } from '../js/sim.js';

function game() {
  const m=new Match({seed:81});
  const log=[];
  const cues=[];
  const c=new Charge((...args)=>{
    log.push(args);
    if(args[3]) Object.assign(m.stick,args[3]);
    m.press(args[0],args[1],args[2],args[4]);
  },(...args)=>cues.push(args));
  return {m,c,log,cues};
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
  assert(Math.abs(m.ev.find(e=>e.type==='early').err+.168)<1e-6);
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
// Holding the same finger can bridge jump → hit, but a tap, a
// cancelled pointer or a change to a blue tip never spends the hit.
for (const how of ['tap','cancel','tip','timeout','hold','release']) {
  const {m,c,log,cues}=setup('jump',.03);
  m.beat.fn=()=>{ m.setBeat('hit',m.server,m.t+.65,.65,()=>{}).T1=.65; };
  c.show(m);
  assert.deepEqual(cues.at(-1),['hit','launch',0]);
  assert(c.down(m,1,'hit',0,m.stick));
  assert(c.hold.link);
  assert.deepEqual(cues.at(-1),['hit','power',0,true]);
  const bt=m.beat;
  if(how==='tap') c.up(m,1,.08);
  m.rt=.53;
  c.tick(m,.01);
  if(how==='tip') bt.col='b';
  if(how==='timeout') m.beat=null;
  c.show(m);
  assert.equal(log.length,1);
  if(how==='hold') {
    assert.equal(bt.load,1);
    assert(!bt.done);
    c.cancel();
  }
  m.rt=.65;
  c.up(m,1,0,how==='cancel');
  assert.equal(log.length,how==='release'?2:1);
  assert(!c.hold && !('load' in bt));
  if(how==='release') assert.equal(m.hit.charge,1);
  else assert(!bt.done);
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
// The hint belongs to the live beat and follows late red/blue switches.
for(const [kind,col,button,mode] of [
  ['hit','r','hit','power'],['hit','y','hit','power'],['hit','b',null],
  ['recv','r','hit','brace'],['recv','b','tip','brace'],['set','r',null]
]){
  const {m,c,cues}=setup(kind);
  m.beat.col=col;
  c.show(m);
  assert.deepEqual(cues.at(-1),[button,mode,0]);
  if(kind==='hit' && col==='b'){
    m.hit.float=true;
    c.show(m);
    assert.deepEqual(cues.at(-1),['tip','power',0]);
  }
  m.rt=.36;
  c.show(m);
  assert.equal(cues.at(-1)[0],null);
}
{
  const {m,c,cues}=setup();
  c.down(m,1,'hit',0,m.stick);
  m.beat.sw={col:'b',t:m.t};
  c.show(m);
  assert.equal(cues.at(-1)[0],null);
  c.show(null);
  assert(!c.hold);
  assert(!('load' in m.beat));
}
for(const opt of ['SV','L']){
  const {m,c,cues,log}=setup('hit',.8);
  m.hit={opt,pc:{x:1,z:.6},p:m.players[0]};
  m.stick.x=.4;
  c.down(m,1,'hit',0,m.stick);
  m.rt=.33;
  c.tick(m,.01);
  assert(!c.hold.locked && m.preview().x>0);
  Object.assign(m.stick,{x:-.6,y:.5});
  m.rt=.51;
  c.tick(m,.01);
  m.rt=.52;
  c.show(m);
  assert.deepEqual(cues.at(-1),['hit','power',1,true]);
  const point=m.preview();
  assert(point.x<0);
  Object.assign(m.stick,{x:1,y:-1});
  c.tick(m,.01);
  assert.deepEqual(m.preview(),point);
  m.rt=.8;
  c.up(m,1,0);
  assert.deepEqual(log[0][3],{x:-.6,y:.5});
  assert(!c.hold);
  assert.equal(cues.at(-1)[0],null);

  // Centred sticks only lose automatic placement on a fully loaded hit.
  Object.assign(m.stick,{x:.01,y:.02});
  const {x,z}=m.preview();
  assert.deepEqual(m.aimTarget(0,m.hit,m.stick),{x,z});
  if(opt==='L'){
    for(const art of ['moon','curve','line','trick','verdict','drift','high']){
      const chosen=m.artTarget(art,0,m.hit,{x,z},m.hit.pc);
      assert.equal(Math.sign(chosen.x),Math.sign(x));
    }
  }
  const open={...m.hit,aimLocked:false,charge:.99};
  m.openSpot=()=>({x:2,z:-4});
  assert.notDeepEqual(m.aimTarget(0,open,m.stick),{x,z});
}
for(const [time,sub,full] of [[.50,.01,false],[.51,.02,true]]){
  const {m,c,log}=setup('hit',.64);
  c.down(m,1,'hit',0,m.stick);
  m.rt=time;
  m.stick.x=-1;
  c.up(m,1,sub);
  assert.equal(log[0][2]===1,full);
  assert.equal(log[0][3]?.x,full?-1:undefined);
}
{
  const {m}=setup('hit',.5);
  m.hit={opt:'SV',p:m.players[0]};
  m.rt=.7;
  m.press('hit',0,1);
  assert(!m.hit.charge);
  assert.deepEqual(m.aimTarget(0,m.hit,m.stick),{x:0,z:-6.8});
}
function receive(reach,brace) {
  const {m}=game(), p=m.players[0];
  let saved,q;
  m.rng.chance=()=>assert.fail('a timed dig cannot be rolled again');
  m.finishDig=(d,ok,v)=>{saved=ok;q=v;};
  m.humanDig({grade:'g',b:{p,m:reach,dive:0},spd:23,info:{},tier:1,brace});
  return {saved,q};
}
const plain=receive(.2,0),held=receive(.2,1);
assert(held.saved && plain.saved && held.q>plain.q);
assert(receive(-1,1).saved);

// Compare like-for-like contact times with the real toss, jump, set,
// blockers, aim and grading. No position or score overrides.
function trial(kind,hold,quick=false,fps=60) {
  const {m,c}=game(), dt=1/fps, linked=hold==='linked';
  const continuous=hold==='auto' || hold==='full';
  let started=false;
  m.serving=kind==='attack'?1:0;
  m.placeForServe(true);
  for(let i=0;i<6000&&!m.over;i++){
    if(m.state==='serveWait'&&!m.serving) {
      if(continuous && kind!=='attack') { assert(c.down(m,1,kind==='float'?'tip':'hit',0,m.stick)); started=true; }
      else if(linked && kind==='float') assert(c.down(m,1,'tip',0,m.stick));
      else m.press(kind==='float'?'tip':'hit');
    }
    const bt=m.beat;
    const approach=continuous && m.state==='set' && m.hit?.p.team===0;
    if(approach && !started){
      assert(c.down(m,1,'hit',0,m.stick));
      started=true;
    }
    if(bt&&!bt.done){
      const left=m.realLeft(bt), code=m.colour(bt)==='b'?'tip':'hit';
      if(bt.kind==='set' && !quick) m.stick.x=-.7; // High outside set with a manual takeoff.
      if(bt.kind==='hit'){
        // Try changing course on every frame after the lock.
        m.stick.x=c.hold?.locked ? .55 : -.55;
        m.stick.y=.05;
      }
      if(approach || (continuous && kind!=='attack' && m.state==='toss')) {
        if(hold==='full' && bt.load===1 && !c.hold?.committed) c.up(m,1,0);
      } else if(linked && bt.kind==='jump' && left<=dt) {
        assert(c.down(m,1,code,0,m.stick));
        assert(c.hold.link);
      } else if(c.hold && left<=dt) c.up(m,1,0);
      else if(!c.hold && hold===true && bt.kind==='hit' && (code==='hit'||m.hit.float) && left>.25) c.down(m,1,code,0,m.stick);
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
// Same touch through the entire approach, with or without a jump prompt.
// One press held from the service line, with no second jump or swing tap.
for (const fps of [20,30,60,120]) for(const kind of ['serve','float']) {
  const shot=trial(kind,'auto',false,fps);
  assert.equal(shot.grade,'g');
  assert.equal(shot.power,1);
  const saved=trial(kind,'full',false,fps);
  assert.equal(saved.power,1);
  assert(['g','p'].includes(saved.grade));
}
{
  const {m}=game(), plan={opt:{L:{ok:false},R:{ok:true},Q:{ok:true}}};
  const direction=(x,y)=>{Object.assign(m.stick,{x,y});return m.setDirection(plan);};
  assert.equal(direction(.31,0),'');
  assert.equal(direction(.5,0),'R');
  assert.equal(direction(.3,0),'R');
  assert.equal(direction(.5,.51),'R');
  assert.equal(direction(.4,.68),'Q');
  assert.equal(direction(.5,.46),'Q');
  assert.equal(direction(.2,0),'');
  assert.equal(direction(0,-.6),'P');
  assert.equal(m.setRoute(plan,direction(-1,0)),'R');
  assert.equal(m.setRoute(plan,'D'),'D');
}
for (const fps of [20,30,60,120]) for (const quick of [false,true]) {
  const attempt=trial('attack','auto',quick,fps);
  assert.equal(attempt.power,1);
  assert.equal(attempt.grade,'g');
  const release=trial('attack','full',quick,fps);
  assert.equal(release.player,attempt.player);
  assert.equal(release.power,1);
  assert(['g','p'].includes(release.grade));
}
for (const reason of ['cancel','player','up','pause']) {
  const {m,c,log}=setup('jump',.8);
  m.hit={p:m.players[0],opt:'L'};
  m.beat.who=m.hit.p;
  assert(c.down(m,1,'hit',0,m.stick));
  assert(c.run);
  if(reason==='player') m.hit={p:m.players[1],opt:'L'};
  else if(reason==='pause') c.show(null);
  else c.up(m,1,0,reason==='cancel');
  m.rt=.79;
  c.tick(m,.02);
  assert(!c.hold && !c.run);
  assert.equal(log.length,reason==='up'?1:0);
  if(reason==='up') {
    assert.equal(m.beat,null);
    assert.equal(m.ev.at(-1).type,'early');
  }
}
{
  const {m,c,cues,log}=setup('hit',.7);
  const beat=m.beat;
  m.hit={p:m.players[0],opt:'Q'};
  m.beat=null;
  c.show(m);
  assert.deepEqual(cues.at(-1),['hit','launch',0]);
  assert(c.down(m,1,'hit',0,m.stick));
  m.rt=.14;
  m.beat=beat;
  beat.who=m.hit.p;
  c.tick(m,.01);
  assert(c.hold?.spike);
  // The opponent closes the line. Drop red, show blue and take a tip.
  beat.sw={col:'b',t:m.t};
  c.show(m);
  assert(!c.hold && !c.run);
  assert.deepEqual(cues.at(-1),['tip','tip',0]);
  c.up(m,1,0);
  assert.equal(log.length,0);
  m.rt=.68;
  c.down(m,2,'tip',0,m.stick);
  assert.equal(log.length,1);
  assert.equal(log[0][0],'tip');
}
{
  const {m,c,log}=setup('hit',.9);
  m.hit={opt:'L',p:m.players[0]};
  m.stick.x=-.8;
  assert(c.down(m,1,'hit',0,m.stick));
  m.rt=.54;
  c.tick(m,.01);
  c.up(m,1,0);
  assert(c.hold.committed);
  c.up(m,1,0,true); // lostpointercapture follows pointerup
  m.stick.x=.95;
  m.rt=.89;
  c.tick(m,.02);
  assert.equal(log.length,1);
  assert.equal(log[0][3].x,-.8);
  assert.equal(log[0][4],true);
  assert.equal(m.stats.perfect,0);
}
// Quick sets can skip the jump prompt. Hold the hit directly in that case.
for(const [k,quick] of [['serve'],['float'],['attack'],['attack',true]]){
  const a=trial(k,false,quick),b=trial(k,true,quick);
  if(!quick) assert.deepEqual(trial(k,'linked'),b);
  console.log(quick?'quick':k,a.speed,b.speed);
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
