// node dev/live-direction.mjs — both sides of a live rally, including
// reflected balls, out balls, frozen contacts and the full signature orbit.
import {strict as assert} from 'node:assert';
import {PerspectiveCamera, Vector3, Quaternion, Matrix4} from '../js/vendor/three.module.min.js';
import {Director} from '../js/camera.js';
import {Smash} from '../js/smash.js';
import {Match} from '../js/sim.js';

const v=(...p)=>new Vector3(...p);
const counts=new Map();
let frames=0, crossings=0;
for(const [i,aspect] of [.45,9/16,1.78].entries())for(const fps of [20,30,60]){
  const m=new Match({seed:7+i,level:'normal',target:3,human:0,away:['iron','bolt','crown'][i]});
  m.pauseLen=.1;
  const rigs=new Map();
  const c=new PerspectiveCamera(50,aspect,.03,128);
  const d=new Director(c,m,{onCourt:true,panels:[],bits:{skid(){}},shake:0},rigs);
  const dt=1/fps,initial=()=>d.shot(m.serving?'serveThem':'serveUs',{p:m.server});
  initial();
  let prev=null,previous=null;
  for(let t=0;!m.over && t<400*fps;t++){
    const before=m.t,b=m.beat;
    if(m.state==='serveWait' && !m.serving && m.t-m.stT>.7)m.press('hit');
    else if(b && !b.done && m.realLeft(b)<=0)m.press(m.colour(b)==='b'?'tip':'hit');
    m.update(dt);
    let tagged;
    for(const e of m.ev.splice(0)){
      switch(e.type){
        case 'newRally': initial();prev=previous=null;break;
        case 'toss': d.o.go=1;break;
        case 'serve': case 'attack':
          if(!e.p.team)d.shot(e.type==='serve'?'rally':'fly',{p:e.p});
          else if(m.dig?.b)d.shot('dig',{p:m.dig.b.p});
          if(!m.over)m.freeze=Math.max(m.freeze,.066);
          break;
        case 'recv':
          if(!e.p.team && m.setPlan)d.shot('set',{p:m.setPlan.S});
          else d.shot('rally');
          break;
        case 'set': d.shot(e.p.team?'theirs':'hitter',{p:e.to});break;
        case 'shank': d.shot('pan');break;
        case 'block': d.shot(e.result==='stuff'?'stuff':'rally');break;
        case 'judge':
          if(e.grade==='p' && !e.off && e.who?.team===0){
            d.followPerfect(e.who,e.beat);
            tagged=e;
          }
          break;
      }
    }
    if(m.over || m.state==='point' || m.state==='timeout'){
      prev=previous=null;
      continue;
    }
    // Only the positions used by the lens. Rig-level visibility and
    // platform contact are exercised by receive-lens and contacts.
    for(const p of m.players){
      if(!rigs.has(p))rigs.set(p,{wp:Array.from({length:28},()=>v()),scale:1,group:{visible:true}});
      const rig=rigs.get(p);
      rig.group.visible=p.on;
      for(const [j,q]of rig.wp.entries())q.set(p.x,p.y+(j===5?p.d.h*.92:j===0?.94:1.36),p.z);
    }
    const label=[fps,aspect,m.rally,m.state,d.name,t].join(' ');
    const ball=m.ball;
    d.fx.shake=t%2;d.kick=t%3;
    d.update(dt,m.t-before,ball);
    d.keep();
    const f=d.sideOfPlay;
    assert(f,'lost live direction '+label);
    assert(c.projectionMatrix.elements.every(Number.isFinite),label);
    assert(Math.abs(c.matrixWorld.elements[1])<1e-6,'roll '+label);
    if(Math.abs(ball.z)>.008 && !ball.held){
      assert.equal(f.team,ball.z<0?1:0,label);
      if(previous!=null && f.team!==previous)crossings++;
      previous=f.team;
    }
    if(f.active)assert.equal(f.active.team,f.team,'wrong-side subject '+label);
    if(tagged && tagged.who.on){
      assert.equal(d.accent?.p,tagged.who,'missing '+tagged.beat+' tag '+label);
      counts.set(tagged.beat,(counts.get(tagged.beat)||0)+1);
    }
    if(prev && ['set','toss','pass'].includes(m.state) && !d.serviceShot){
      assert(prev.angleTo(c.quaternion)*fps<2.78,'snap '+label);
    }
    prev=c.quaternion.clone();frames++;
  }
  assert(m.over,'incomplete game');
}
for(const k of ['recv','set','jump','hit','block'])assert(counts.get(k)>0,k);
assert(crossings>30);
console.log(frames,'live frames,',crossings,'half-court transitions. Perfect shots',Object.fromEntries(counts));

// A hard diagonal to the back left was still on the blocker's locked
// view when the return started. The pass must pick up the optical axis
// immediately, without waiting for the next 'set' camera request.
for(const aspect of [.375,.45,9/16])for(const hz of [20,30,60]){
  const c=new PerspectiveCamera(61,aspect,.03,128);
  const passer={team:0}, S={team:0,d:{}};
  const m={human:0,state:'pass',serving:0,t:0,rally:10,
    setPlan:{i:0,ts:1.35,passer,S,tgt:v(.69,2.08,2.07)}};
  const d=new Director(c,m,{},new Map());
  c.position.set(-.85,1.03,8.25);
  c.lookAt(-3.01,.86,6.07);
  d.track={eye:c.position.clone(),q:c.quaternion.clone(),f:c.fov};
  d.name=d.only='square';
  let edge=0;
  for(let i=0;i<=hz*.58;i++){
    m.t=Math.max(0,i/hz-.1);
    const t=m.t, ball=m.ball=v(-3.01+t*2.74,.72+7.85*t-4.905*t*t,6.07-t*2.96);
    const prev=c.quaternion.clone();
    if(t>.27){d.only='';d.name='set';}
    if(d.only)c.position.set(-3.9,1.8,9.5);
    else c.position.set(.9,3.1,6.8);
    c.fov=d.only?73:61;
    c.lookAt(ball);
    d.sight=null;
    d.followPlay(1,ball);
    d.rallyFrame(1/hz,1,ball);
    d.continuity(1/hz,false,ball);
    c.updateProjectionMatrix();c.updateMatrixWorld();
    const p=ball.clone().project(c);
    const radius=.105/(c.position.distanceTo(ball)*Math.tan(c.fov*Math.PI/360));
    edge=Math.max(edge,Math.abs(p.x)+radius/aspect,Math.abs(p.y)+radius);
    assert(prev.angleTo(c.quaternion)*hz<2.44,'return whipped past receiver');
    assert(Math.abs(c.matrixWorld.elements[1])<1e-6,'return camera roll');
  }
  assert(edge<.86,'return cropped on '+aspect+' at '+hz+' Hz, edge '+edge);
}

// The serve marker tracks the athlete on the visible runway.
const p={x:1,z:11},rig={runwayZ:2.34};
const dir=new Director(new PerspectiveCamera(),{hit:{opt:'SV'}},{},new Map([[p,rig]]));
const mark=dir.jumpTarget(p);
assert.equal(mark.z,p.z+rig.runwayZ);
assert(mark.y<1);
rig.runwayZ=0;
assert.equal(dir.jumpTarget(p).z,p.z);
const smash=Object.create(Smash.prototype);
for(const side of [-1,1])for(const aspect of [.45,1.78]){
  const c=new PerspectiveCamera(55,aspect,.03,120);
  Object.assign(smash,{C:v(.35,2.99,.48),T:1.4,lap:{side,centre:v(.04,2.2,.85),
    eye:v(),at:v(),turn:new Quaternion(),look:new Quaternion(),mat:new Matrix4()}});
  for(let n=0;n<=84;n++){
    c.position.set(-1.26,1.04+n*.002,3.35);
    c.lookAt(0,2.64,.46);
    smash.t=smash.T*n/84;
    smash.orbit(c);
    assert(Math.abs(c.matrixWorld.elements[1])<1e-6,'orbit roll');
  }
}
console.log('Service marker and level signature orbit OK');

// A fault can leave a live ball with no receiver. When a server hits
// the tape the lens should still ride with it until the whistle.
for(const side of [true,false]){
  const c=new PerspectiveCamera(50,.45,.03,120);
  const server={team:1,d:{lefty:side,h:1.83},x:1,y:0,z:-9.3};
  const m={state:'toss',human:0,serving:1,server,rally:2,
    attackInfo:{p:server,serve:true},dig:null};
  const d=new Director(c,m,{},new Map());
  c.position.set(.8,2.9,-5.5);
  const ball=v(.8,3,-8.9);
  ball.vz=19;
  d.receiveServe(1,ball);
  assert(d.inbound?.launched);
  const z=c.position.z;
  ball.set(.68,2.24,-.2);
  d.receiveServe(1,ball);
  assert(c.position.z>z && d.sight.distanceTo(ball)<.5,'lost serve into net');
  m.state='point';
  d.receiveServe(1,ball);
  assert.equal(d.inbound,null);
}

// A digLow camera can be held during a dive with no inbound serve.
// Switching to a high setter target during hit stop looks like a jump.
{
  const c=new PerspectiveCamera(55,.45,.03,128);
  const passer={team:0}, S={team:0};
  const m={state:'pass',human:0,t:3,rally:9,setPlan:{i:0,passer,S,ts:4.1}};
  const d=new Director(c,m,{},new Map());
  const eye=v(-2,.98,7.8), b=v(0,.37,5);
  d.track={eye:eye.clone(),f:62};
  for(const view of ['digLow','set']){
    d.shot(view);
    c.position.set(2.3,3,5);
    d.passFrame(1,b);
    assert(c.position.distanceTo(eye)<1e-6 && c.fov===62,'lost low dig');
    assert.equal(d.subject,passer);
  }
  m.t+=.97;
  d.passFrame(1,b.set(.3,2.6,1.7));
  assert.equal(d.subject,S);
  assert(c.position.distanceTo(eye)>1);
}

// A shanked ball can keep travelling away from the camera. Never
// pull backwards towards the normal rally position on that frame.
for(const fps of [20,30,60]){
  const c=new PerspectiveCamera(57,.45,.03,128);
  const m={state:'toss',human:0,t:4,rally:3,serving:0,lastTouch:{team:1},
    attackInfo:{p:{team:0},serve:true},dig:null};
  const d=new Director(c,m,{},new Map());
  const eye=v(-.4,3.4,-1.2), b=v(-.35,.89,-6);
  const dt=1/fps;
  c.position.copy(eye);
  c.lookAt(b);
  d.track={eye:eye.clone(),f:57,q:c.quaternion.clone()};
  for(let i=0;i<fps/2;i++){
    const z=c.position.z;
    c.position.set(0,4,13);
    c.fov=77;
    d.rallyFrame(dt,1,b);
    d.continuity(dt,false,b);
    assert.equal(d.sideOfPlay.team,1);
    assert(c.position.z<=z+1e-5 && Math.abs(c.fov-57)<1e-4,'shank pullback');
    b.z-=5*dt;
    b.x+=4*dt;
    m.t+=dt;
  }
  assert(c.position.z<eye.z-.7,'did not track the loose ball');
}

// On a low-angle phone view even a centre inside the frame can crop
// the ball. Check the full sphere against the left and right planes.
for(const sign of [-1,1]){
  const c=new PerspectiveCamera(44,.45,.03,128);
  const d=new Director(c,{human:0,state:'set'},{},new Map());
  const b=v(sign*.16,0,-.9);
  d.fitRally(b,null,1/30);
  const pos=b.clone().applyQuaternion(c.quaternion.clone().invert());
  const t=Math.tan(c.fov*Math.PI/360)*c.aspect;
  assert((-pos.z*t-Math.abs(pos.x))/Math.hypot(1,t)>.105,'cropped ball');
}
console.log('Net fault, low dig, shank tracking and close-ball framing OK');

// A touch outside the antenna is still live. A ball the player is
// letting go must not turn into a close-up of an imaginary save.
for(const hand of [-1,1])for(const touched of [false,true])for(const leave of [false,true]){
  const c=new PerspectiveCamera(58,412/915,.03,128);
  const b=v(hand*5.26,.46,5.62);
  const player={team:0,x:hand*4.69,z:6.19,act:{k:'recv',tc:4.01,style:leave?'leave':'dive'}};
  const m={human:0,state:'set',rally:2,serving:1,t:4,
    dig:{def:0,out:true,touched,b:{p:player,P:b}},lastTouch:{team:1}};
  const d=new Director(c,m,{},new Map());
  d.name='dig';
  d.rallyFrame(1/60,1,b);
  if(touched && !leave){
    assert.equal(d.subject,player);
    assert(d.sideOfPlay.close && c.fov>=70,'lost save outside the line');
    assert(Math.abs(c.position.x)<Math.abs(b.x) && c.position.z>b.z,'saw the wrong side');
  }else assert(!d.sideOfPlay.close,'tracked a ball left alone');
}
// Watch the receiver make the platform. A jump straight to the
// setter, or a change in the goal after we commit, loses this contact.
for(const sign of [-1,1])for(const near of [false,true]){
  const c=new PerspectiveCamera(66,.45,.03,128);
  const b=v(sign*2.43,.95,5.2);
  const passer={team:0,act:{k:'recv',tc:5,style:'plat'},goal:{x:sign*2.24,z:5.53}};
  const m={human:0,state:'set',rally:3,serving:1,t:4.99,dig:{def:0,b:{p:passer,P:b}}};
  const d=new Director(c,m,{},new Map());
  d.name='dig';
  d.track={eye:v(sign*(near?1.98:.1),1.7,9.31),f:66,q:new Quaternion()};
  d.rallyFrame(1/30,1,b);
  const shoulder=d.sideOfPlay.shoulder;
  assert.equal(shoulder,near ? sign : -sign);
  assert.equal(d.sideOfPlay.narrowPass,!near);
  passer.goal.x=sign*2.76;
  d.rallyFrame(1/30,1,b);
  assert.equal(d.sideOfPlay.shoulder,shoulder);
  d.track.eye.copy(c.position);
  d.track.f=c.fov;
  const from=d.track.eye.clone();
  m.dig=null;
  m.state='pass';
  m.setPlan={i:0,passer,S:{team:0},ts:6.14,tgt:v(.49,1.9,1.66)};
  d.name='set';
  m.t=5;
  for(let i=0;i<3;i++){
    c.position.set(0,6,10);
    c.fov=83;
    d.rallyFrame(1/30,1,b);
    assert(c.position.distanceTo(from)<1e-6 && c.fov===d.track.f,'abandoned the first touch');
    assert.equal(d.subject,passer);
  }
  m.t=5.48;
  c.position.set(0,6,10);
  d.rallyFrame(1/30,1,b);
  assert(c.position.distanceTo(from)>1 && d.subject===m.setPlan.S);
}
// Open onto the served diagonal only after the strike. Direction
// cannot be disclosed until contact, or while the input ring is live.
for(const sign of [-1,1])for(const state of ['prompt','held','launch']){
  const c=new PerspectiveCamera(60,.4,.03,128);
  const p={team:0}, b=v(1,3.2,8.8);
  const m={human:0,state:'toss',ball:{vx:sign*9.71},t:3,
    freeze:state==='held'?.055:.005,attackInfo:{serve:true,t:3,p},dig:{def:1}};
  const d=new Director(c,m,{},new Map());
  d.service={hit:{p}};
  d.name='fly';
  if(state==='prompt')d.mark=b;
  d.followPlay(1,b);
  if(state==='launch')assert(c.fov>62 && sign*(d.sight.x-b.x)>.04);
  else assert(!d.sight && c.fov===60);
}
console.log('Sideline saves, shoulder continuity, pass hand-off and diagonal serves OK');
