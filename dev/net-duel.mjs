// node dev/net-duel.mjs — projection and continuity across a live jump,
// loaded palm contact, free flight and a rejection back to the hitter.
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from '../js/vendor/three.module.min.js';
import {Director} from '../js/camera.js';
import {projectLens} from '../js/lens.js';
import {Match,Path} from '../js/sim.js';
import {Smash} from '../js/smash.js';
import {BALL_R} from '../js/config.js';
const v=(...args)=>new Vector3(...args);
let frames=0,edge=0,peak=0,duels=0;
function shot(fps,aspect,wing,mode){
  const away=+(mode==='roof'||mode==='counter'), s=away?-1:1;
  const dt=1/fps, tall=aspect<1?1:0, charged=mode==='power';
  const m=new Match({seed:89,human:0,away:'iron'});
  const cam=new PerspectiveCamera(tall?62:42,aspect,.04,100);
  const p=m.court(away)[1], wall=m.court(1-away).slice(0,2);
  const contact=v(wing*2.85,3.02,s*.84);
  const rigs=new Map();
  const label=[mode,wing,aspect,fps].join(' ');
  const fx={onCourt:true,panels:[],shake:0};
  const d=new Director(cam,m,fx,rigs);
  const smash=new Smash({m,fx,onCourt:true});
  m.state='set';m.rally=1;m.serving=away;
  m.beat=m.attackInfo=m.dig=m.setPlan=m.offBlock=null;
  m.blk={list:wall};
  m.ball.held=null;
  p.x=contact.x-.22;p.z=contact.z+.19*s;p.act={k:'hit'};
  for(const [i,q] of wall.entries()){
    q.x=contact.x+wing*(i?.38:-.44);q.z=-.36*s;
    q.vx=0;q.act={k:'blk'};
  }
  for(const q of [p,...wall]){
    rigs.set(q,{wp:Array.from({length:28},(_,i)=>v(q.x,i===5?2.39:1.79,q.z)),
      group:{visible:true},scale:1,fade(a){this.alpha=a;}});
  }
  const h=m.hit={p,pc:contact,th:2,tj:1.6,opt:wing>0?'R':'L'};
  d.shot(away?'theirs':'hitter',{p});
  cam.position.set(0,3.5,away?6.4:10.2);
  cam.lookAt(contact);
  d.track={eye:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov,motion:v()};
  const b=m.ball, rng=[m.rng.s,m.fun.s,m.routes.s];
  const sample=point=>{
    b.x=point.x;b.y=point.y;b.z=point.z;
    const q=cam.quaternion.clone(), eye=cam.position.clone();
    d.rallyFrame(dt,tall,b,true);
    if(!d.broadcast(dt,tall,b))return;
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const w=q.angleTo(cam.quaternion)*fps;
    peak=Math.max(peak,w);
    assert(w<2.365 && eye.distanceTo(cam.position)*fps<17.5,label+' snap');
    assert(Math.abs(cam.matrixWorld.elements[1])<1e-6,label+' roll');
    const f=projectLens(point.clone().project(cam),cam);
    const r=BALL_R/cam.position.distanceTo(point)/Math.tan(cam.fov*Math.PI/360);
    const rim=Math.max(Math.abs(f.x)+r/aspect,Math.abs(f.y)+r);
    assert(rim<1 && Math.abs(f.z)<1,label+' crop at '+m.rt+' '+rim);
    edge=Math.max(edge,rim);
    d.unblock(dt,cam,p,null,false);
    for(const q of rigs.values())assert.equal(q.alpha,1,label+' invisible player');
    frames++;
  };
  for(let i=0;i<=Math.round(1.4*fps);i++){
    m.t=m.rt=.6+i*dt;
    if(m.t>=1.61)for(const q of wall)q.air={};
    if(charged)m.beat={kind:'hit',who:p,load:Math.max(0,Math.min(1,(m.t-1.37)*2.3))};
    sample(contact);
  }
  if(away){
    assert(d.coverage.contest?.weight>.77,label+' lost net');
    duels++;
  }
  h.charge=+charged;
  const hit={p,type:'attack',charge:h.charge,kind:'spike'};
  m.hit=m.beat=null;
  m.attackInfo={p,t:2,kind:'spike'};
  m.lastTouch=p;
  const stop=smash.strikeHold(hit,.073);
  const path=b.path=Path.to(2,contact,v(-wing*1.68,BALL_R,-s*6.45),.61);
  b.vx=path.v0.x;b.vz=path.v0.z;
  const start=cam.position.clone();
  let first;
  for(let i=0;i*dt<stop;i++){
    m.freeze=stop-i*dt;m.rt+=dt;
    sample(contact);
    if(charged){
      if(i*dt<.045)assert(cam.position.distanceTo(start)<.13,label+' sliding at contact');
      const frame=projectLens(contact.clone().project(cam),cam);
      first??=frame;
      assert.equal(d.coverage.bow.lead,0,label+' early chase');
      assert(Math.abs(frame.y-first.y)<.05,label+' vertical drift');
    }
  }
  m.freeze=0;
  if(charged){
    // Match.update crosses zero one tick before it advances m.t.
    // The last frozen picture is still a contact, even at 20 Hz.
    m.rt+=dt;
    const last=cam.quaternion.clone();
    sample(contact);
    assert.equal(d.coverage.bow.lead,0,label+' false launch at zero');
    assert(last.angleTo(cam.quaternion)<.005,label+' last frozen frame snap');
  }
  const size=1/(cam.position.distanceTo(contact)*Math.tan(cam.fov*Math.PI/360));
  if(charged){
    // Even when the result is already a roof, the same-tick display
    // ball is still in the hitter's palm until the transfer begins.
    m.offBlock=p;
    m.attackInfo.kind='stuff';
    Object.assign(b,{contact:true,impact:'attack',charge:1});
    const last=cam.quaternion.clone();
    sample(contact);
    assert(d.coverage.bow.brake>.95,label+' skipped palm before block');
    assert.equal(d.coverage.bow.lead,0,label+' chased the block early');
    assert(last.angleTo(cam.quaternion)<.005,label+' moved to the wall early');
    m.offBlock=null;
    m.attackInfo.kind='spike';
    b.contact=false;
    b.impact=null;
    b.charge=0;
  }
  if(mode==='roof'){
    const touch=v(contact.x-.35*wing,2.84,-.105);
    m.t=2.06;m.attackInfo.kind='stuff';m.lastTouch=wall[0];m.offBlock=p;
    b.path=Path.to(m.t,touch,v(wing*1.49,BALL_R,-2.55),.4);
    b.vx=b.path.v0.x;b.vz=b.path.v0.z;
    for(let i=0;i*dt<.21;i++){
      m.freeze=.21-i*dt;m.rt+=dt;
      sample(touch);
    }
    m.freeze=0;
  }
  for(let i=1;i*dt<=(mode==='roof'?.4:.61);i++){
    m.rt+=dt;m.t=b.path.t0+i*dt;
    sample(b.path.at(m.t,v()));
    if(charged && i===1)assert(d.coverage.bow.lead>.9,label+' late departure');
  }
  if(mode==='roof')assert(cam.position.z<7,label+' fled the net');
  assert.deepEqual([m.rng.s,m.fun.s,m.routes.s],rng);
  return size;
}
for(const fps of [20,30,60,120])for(const aspect of [.45,9/16,1.78])for(const wing of [-1,1]){
  const tap=shot(fps,aspect,wing,'tap'), power=shot(fps,aspect,wing,'power');
  assert(power>tap*1.42,'no charged push '+[fps,aspect,wing,power/tap]);
  shot(fps,aspect,wing,'roof');
  shot(fps,aspect,wing,'counter');
}
console.log(frames,'frames',duels,'net contests, peak rad/s',peak.toFixed(3),'rim',edge.toFixed(3));
