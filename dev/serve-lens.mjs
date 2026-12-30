// node dev/serve-lens.mjs — one continuous press through the live serve and release.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from '../js/vendor/three.module.min.js';
import { BALL_R, NET } from '../js/config.js';
import { Match } from '../js/sim.js';
import { Smash } from '../js/smash.js';
import { Charge } from '../js/charge.js';
import { Director } from '../js/camera.js';
import { projectLens } from '../js/lens.js';

function run(turn, fps, aspect, mode){
  globalThis.matchMedia=()=>({matches:mode==='reduced'});
  const m=new Match({seed:7,away:'iron',turn,level:'normal',human:0,target:3});
  const p=m.server, dt=1/fps;
  const label=[p.key,mode,fps,aspect.toFixed(2)].join(' ');
  assert.equal(!!p.d.lefty,turn===3,label);
  const cam=new PerspectiveCamera(50,aspect,.01,120);
  const dir=new Director(cam,m,{shake:0},new Map());
  dir.shot('serveUs',{p},true);
  dir.cutNow=true;
  const input=new Charge((b,sub,power,aim,assisted)=>{
    if(aim) Object.assign(m.stick,aim);
    m.press(b,sub,power,assisted);
  },()=>{});
  const project=v=>projectLens(v.project(cam),cam);
  // Compare the same torso span, so takeoff height cannot fake a zoom.
  const torso=()=>project(new Vector3(p.x,p.y+1.65,p.z)).y-
    project(new Vector3(p.x,p.y+.95,p.z)).y;
  const old=cam.position.clone(), oldQ=cam.quaternion.clone();
  let toss, hit, start, tracked=false, jumps=0, frames=0;
  let maxSpeed=0, maxTurn=0, edge=0, travel=0, passed=false;
  let first=0, closing=0, apron=false, lowEye=10, ankle=-1;
  let moving=0, hold=0, contact;
  const followTime=.60;
  for(let i=0;i<fps*6;i++){
    const t=m.t;
    if(!toss && m.state==='serveWait' && t-m.stT>1.03){
      start=torso();
      input.down(m,1,mode==='float' ? 'tip':'hit',0,m.stick);
    }
    input.tick(m,dt);
    m.update(dt);
    for(const e of m.ev.splice(0)){
      if(e.type==='toss'){dir.o.go=1;toss=e;}
      if(e.type==='jump' && e.p===p) jumps++;
      if(e.type==='serve'){
        hit=e; contact=m.t;
        // Same shot and impact hold as Game.strike().
        dir.shot('rally',{p});
        const power=Math.min(1.15,Math.max(.15,(e.speed-10)/16));
        const shot=new Smash({m,onCourt:true});
        m.freeze=shot.strikeHold(e,.045+power*.03+e.tier*.018);
      }
    }
    old.copy(cam.position);
    oldQ.copy(cam.quaternion);
    const b=m.ball, center=new Vector3(b.x,b.y,b.z);
    dir.update(dt,m.t-t,b);
    dir.keep();
    assert(center.equals(b),label+' camera moved the ball');
    tracked ||= !!dir.service;
    if(cam.userData.approach){
      const u=cam.userData.approach.z;
      assert(mode==='jump' && u>.35 && u<1 && !p.air,label+' ghost ground effects');
      apron=true;
      const speed=old.distanceTo(cam.position)*fps;
      if(u<.54) first=Math.max(first,speed);
      if(u>.7 && u<.93) {
        closing=Math.max(closing,speed);
        lowEye=Math.min(lowEye,cam.position.y);
        const y=project(new Vector3(p.x,p.y+.09,p.z)).y;
        ankle=Math.max(ankle,Math.abs(y));
      }
    }
    if(mode!=='jump') assert.equal(cam.userData.bend,0,label);
    if(!toss) continue;
    const move=cam.position.clone().sub(old);
    if (hit && dir.sight && dir.flight?.info && move.z<0) {
      // Only the forward track after release can run at ball speed.
      // Keep the old ceiling on cross-court motion and on every other shot.
      assert(mode!=='reduced' && m.t>m.attackInfo.t && !m.hit);
      assert(move.length()*fps<24.01 && Math.hypot(move.x,move.y)*fps<12);
      travel-=move.z;
      if (Math.abs(cam.position.z)<.75) {
        passed=true;
        assert(cam.position.y>NET+.50,label+' through the tape');
      }
    } else maxSpeed=Math.max(maxSpeed,move.length()*fps);
    maxTurn=Math.max(maxTurn,oldQ.angleTo(cam.quaternion)*fps);
    if(hit && !frames){
      assert.equal(hit.charge,1,label);
      if(mode==='jump'){
        assert(cam.userData.bend>.30,label+' weak lens at contact');
        assert(torso()>start*1.4,label+' no push-in on server');
      }
    }
    // Test all four edges after the radial lens, until normal play resumes.
    if(!b.held){
      const r=BALL_R*Math.min(1.45,Math.max(1,cam.position.distanceTo(center)/13));
      for(const offset of [new Vector3(r,0,0),new Vector3(-r,0,0),new Vector3(0,r,0),new Vector3(0,-r,0)]){
        const point=project(offset.applyQuaternion(cam.quaternion).add(center));
        assert(Math.abs(point.z)<1,label+' behind camera');
        edge=Math.max(edge,Math.abs(point.x),Math.abs(point.y));
      }
    }
    if(hit){
      // Measure the follow in flight time. No camera should cross
      // the net faster to catch up after a longer palm contact.
      frames++;
      if(m.t>contact)moving++;
      else hold++;
      if(moving>fps*followTime)break;
    }
  }
  assert.equal(toss?.style,mode==='float' ? 'float':'jump',label);
  assert.equal(jumps,mode==='float'?0:1,label);
  assert(moving>fps*followTime,label+' incomplete serve');
  const stop=mode==='float'?.142:.196;
  assert(hold/fps>=stop && hold/fps<=stop+2/fps,label+' unexpected contact time '+hold/fps);
  assert.equal(tracked,mode==='jump',label);
  assert.equal(apron,mode==='jump',label);
  assert.equal(cam.userData.approach,null,label+' release still paints the approach');
  if(apron){
    console.log(label,first.toFixed(2),closing.toFixed(2),lowEye.toFixed(2),ankle.toFixed(2));
    assert(closing>1.35*first && closing>5,label+' no surge on the long stride');
    assert(lowEye<1.1 && ankle<.87,label+' footwork lost on the plant');
  }
  assert(!dir.service && cam.userData.bend<.05,label+' stale lens in rally');
  if(mode==='jump') assert(passed && travel>9,label+' stayed on the baseline');
  if(mode==='float') assert(travel>6,label+' missed float serve');
  if(mode==='reduced') assert.equal(travel,0);
  assert(edge<.99,label+' cropped ball '+edge);
  assert(maxSpeed<12.1 && maxTurn<3.2,label+' sudden camera transition');
  return edge;
}

const media=globalThis.matchMedia;
try {
  for(const mode of ['jump','reduced','float']){
    let edge=0;
    for(const aspect of [.375,.45,.53,1/.53])
      for(const turn of [1,3])
        for(const fps of [20,24,30,60,90,120]) edge=Math.max(edge,run(turn,fps,aspect,mode));
    console.log(mode,'48 live serves, maximum ball extent',edge.toFixed(3));
  }
} finally {
  if(media) globalThis.matchMedia=media;
  else delete globalThis.matchMedia;
}
