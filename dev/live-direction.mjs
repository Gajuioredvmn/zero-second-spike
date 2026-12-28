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
