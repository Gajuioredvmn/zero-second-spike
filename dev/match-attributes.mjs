// Repeat a play with the same contact, aim and RNG. Change one rating only.
import assert from 'node:assert/strict';
import {Match,Path} from '../js/sim.js';
import {NET,BALL_R} from '../js/config.js';
import {rebound,strikeForce,pointSpeeds,kmh} from '../js/ricochet.js';
import {Scorebook} from '../js/pro.js';
import {Animator} from '../js/anim.js';
function contact(value,mode='attack',surface='hall',deflected=false){
  const m=new Match({away:'iron',human:0,seed:312,surface});
  const p=m.teams[0].rot[1],serve=mode!=='attack';
  const origin={x:1.3,y:3.10,z:serve?8.95:.74};
  const target={x:-.8,z:-6.3};
  p.d={...p.d,[serve?'srv':'pow']:value};
  m.ball.path=new Path(m.t,origin,{x:0,y:0,z:0},0);
  m.act(p,serve?'serve':'hit');m.ev=[];
  m.contact({p,hg:'p',jg:'p',target,opt:serve?'SV':'L',float:mode==='float',pc:origin});
  const e=m.ev.find(e=>e.type===(serve?'serve':'attack'));
  const path=m.ball.path;m.t=path.tDown(BALL_R);
  if(deflected)m.lastTouch=m.teams[1].rot[0];
  m.floor(path,0);
  const f=m.ev.find(e=>e.type==='floor');
  const point=m.ev.find(e=>e.type==='point');
  const rates=pointSpeeds(point);
  if(deflected){
    assert.equal(point.rebound,null);
    assert(!rates?.bounce);
    return;
  }
  assert.equal(f.fromPlayer,p);
  assert.deepEqual(rates,{launch:Math.round(e.speed*3.6),bounce:Math.round(f.rebound.speed*3.6)});
  for(const why of ['tool','out','net','stuff'])assert.equal(pointSpeeds({...point,why}),undefined);
  const log=new Scorebook();
  const me={key:'me',team:0};
  log.see({...e,p:me});log.see({...f,fromPlayer:me});
  assert.equal(log.peak.rebound,Math.round(f.rebound.speed*3.6));
  const tape=new Scorebook(),miss=new Scorebook();
  tape.see({...e,p:me});tape.see({type:'net'});tape.see({...f,fromPlayer:me,direct:false});
  assert.equal(tape.peak.rebound,0);
  miss.see({...e,p:me});miss.see({type:'miss',p:{key:'other',team:1}});miss.see({...f,fromPlayer:me});
  assert.equal(miss.peak.rebound,Math.round(f.rebound.speed*3.6));
  const block=new Scorebook();
  block.see({...e,p:me});block.see({type:'block',p:{key:'rival',team:1}});block.see(f);
  assert.equal(block.peak.rebound,0);
  assert(f.rebound.speed<f.speed);assert.equal(f.rebound.vy,m.ball.vy);
  // The contact happened 1 ms before the end of this simulation step.
  const dt=.001,r=f.rebound;
  m.t+=dt;m.moveBall(1/120);
  assert(Math.abs(m.ball.z-f.pos.z-r.vz*dt)<1e-8);
  assert(Math.abs(m.ball.y-BALL_R-r.vy*dt+.5*9.81*dt*dt)<1e-8);
  assert(Math.abs(m.ball.vy-r.vy+9.81*dt)<1e-8);
  return {e,f,spin:path.wob,v:e.speed,ball:m.ball,path};
}
for(const mode of ['attack','serve','float']){
  contact(.75,mode,'hall',true);
  const low=contact(.55,mode),high=contact(.95,mode);
  if(mode==='float')assert(high.spin>low.spin);
  else{
    assert(high.v>low.v);assert(strikeForce(high.e)>strikeForce(low.e));
    assert(high.f.rebound.speed>low.f.rebound.speed);
    console.log(mode,[low,high].map(q=>[q.v*3.6,q.f.rebound.speed*3.6].map(v=>v.toFixed(1))));
  }
}
// Sweep the entire usable rating range through the match solver. Even
// when net clearance limits the shot, adding a point cannot make it slower.
for(const mode of ['serve','attack']){
  let old;
  for(let value=30;value<=120;value++){
    const q=contact(value/100,mode);
    const {path,e,f}=q;
    assert(path.at(path.tNet()).y>=NET+BALL_R+(mode==='serve'?.12:.05)-1e-8);
    assert(Math.hypot(f.pos.x-e.target.x,f.pos.z-e.target.z)<1e-7);
    if(old){
      assert(q.v>old.v,mode+' launch speed at '+value);
      assert(f.rebound.speed>old.f.rebound.speed,mode+' rebound at '+value);
    }
    old=q;
  }
}
assert.equal(kmh(25),90);assert.equal(kmh(NaN),0);
for(const v of [.55,.79,.95,1.2]){
  const hall=contact(v),sand=contact(v,'attack','beach');
  assert.deepEqual(sand.f.pos,hall.f.pos);assert.equal(sand.f.win,hall.f.win);
  assert(hall.f.rebound.speed>sand.f.rebound.speed);
  for(const k of ['hall','beach','park','roof','river','plaza','hill']){
    for(let x=-3;x<4;x++)for(let y=0;y<41;y+=2){
      const b=rebound({x,y:-y,z:5},{x:x*20,z:y*8},k);
      assert(b.speed<Math.hypot(x,y,5));assert(b.vy>=0);assert(b.vz>=0);
    }
  }
}
const steep=rebound({x:4,y:-18,z:0}),flat=rebound({x:18,y:-4,z:0});
assert(steep.height>flat.height&&flat.vx>steep.vx);
const technique=Object.create(Animator.prototype);
for(const [id,field] of Object.entries({pow:'power',jump:'power',rec:'defence',spd:'quickness',blk:'seal',srv:'service'})){
  let last=0;
  for(let value=30;value<=120;value++){
    technique.readAbility({[id]:value/100});assert(technique[field]>last,id+' '+value);
    last=technique[field];
  }
}
function push(rec,hz=60){
  const m=new Match({away:'iron',human:0,seed:312});
  const p=m.teams[0].rot[1];p.d={...p.d,rec};
  m.shove(p,{path:{vel:()=>({x:1,z:-19})},spd:24,grade:'g',info:{}});
  m.go(p,p.x,p.z,0,{face:'net'});
  const {x,z}=p;
  let last=0;
  for(let i=1;i<=Math.ceil(p.shv.T*hz)+2;i++){
    m.t=i/hz;m.movePlayer(p,1/hz);
    const d=Math.hypot(p.x-x,p.z-z);
    assert(d>=last-1e-9&&d<=p.shv.d+1e-9,'skid '+hz);
    last=d;
  }
  assert(Math.abs(last-p.shv.d)<1e-9&&Math.hypot(p.vx,p.vz)<1e-8,'settled '+hz);
  return last;
}
for(const hz of [24,30,48,60,90,120])assert(push(.95,hz)<push(.55,hz));
console.log('All six attributes, hard/soft contacts, reception recoil, surfaces and winner OK');
