// Prepare two controlled performances. Reuse the player, action and replay
// implementations used by matches, never a second formula for an upgrade.
import {Animator} from './anim.js';
import {Replay} from './replay.js';
import {trialPlayer,trial} from './trial.js';
import {Path} from './sim.js';
import {G,BALL_R} from './config.js';
import {contactHeight,toBall} from './reach.js';
import {displayBall} from './contact.js';
import {touchBall} from './ink7.js';
import {observe} from './rally-response.js';

const FPS=48;
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
export const takes={
  pow:{label:'扣球',cue:'擊球',at:.92,end:1.48},
  jump:{label:'起跳扣球',cue:'打點',at:.92,end:1.52},
  srv:{label:'跳發',cue:'發球',at:1.32,end:1.95},
  rec:{label:'接重扣',cue:'接球',at:.50,end:1.26},
  blk:{label:'攔網',cue:'最高點',at:.64,end:1.31},
  spd:{label:'跑動補位',cue:'0.75 秒',at:.75,end:.97},
  sta:{label:'連續跑跳',cue:'第二跳',at:4.82,end:6.52}
};
const makeBall=(q,v)=>({...q,vx:v.x,vy:v.y,vz:v.z});
const zero={x:0,y:0,z:0};
function setup(up,key,by,surface,target){
  const {m,p}=trialPlayer(up,key,by,surface),spec=takes[key];
  const metrics=trial(up,key,by,surface,target);
  const serve=key==='srv',attack=key==='pow'||key==='jump'||serve;
  const run=key==='spd'||key==='sta';
  const tc=spec.at,sign=p.d.lefty?1:-1;
  const x=1.3,z=serve?8.95:.74;
  const at=attack?{x,y:contactHeight(p,serve),z}:key==='blk'?{x:0,y:metrics.block,z:.04}:
    key==='rec'?{x:0,y:.89,z:4.12}:null;
  const peak=key==='blk'?Math.sqrt(2*p.blkH/G):toBall(p.jumpH);
  const tj=tc-peak;
  p.on=true;p.isFront=true;p.yaw=Math.PI;
  p.x=attack?x+.21*sign:0;p.z=attack?z+(serve?2.11:1.47):key==='blk'?.36:key==='rec'?4.55:key==='sta'?17:7;
  p.y=p.vx=p.vz=p.bvx=p.bvz=p.fx=p.fz=0;
  p.sta=1;p.air=null;p.down=-1;p.skip=false;
  m.state=serve?'toss':attack?'set':'rally';
  m.ball.path=null;m.ball.free=false;m.ball.held=null;
  m.t=0;m.ev=[];m.sched=[];m.press=m.hit=m.beat=m.dig=null;
  if(attack){
    const opt=serve?'SV':'L';
    m.hit={p,tj,th:tc,v:Math.sqrt(2*G*p.jumpH),pc:at,opt,jumped:false};
    const release=serve?.20:0;
    const start=serve?{x:p.x,y:1.62,z:p.z-.52}:{x:.08,y:2.04,z:1.04};
    m.setPath(Path.to(release,start,at,tc-release));
    if(serve){m.ball.tossT=release;m.server=p;}
    m.act(p,serve?'serve':'hit',{tj,tc,p:at,opt,rel:release,start:0,
      style:serve?'jump':undefined,run:true,how:'',fl:.2});
    m.go(p,x+.21*sign,z+(serve?.8:.57),p.spd,{arr:tj,face:'net'});
  }else if(key==='blk'){
    m.go(p,0,p.z,0,{face:'net'});m.act(p,'blk',{tj,x:0,tgt:0,wait:false});
  }else if(key==='rec'){
    m.act(p,'recv',{tc,p:at,style:'plat',from:1});m.go(p,0,p.z,0,{face:'net',own:1});
  }else{
    m.act(p,'ready');p.vz=-(key==='sta'?5:p.spd);p.bvz=p.vz;
    m.go(p,0,.4,-p.vz,{face:'net'});
  }
  const D=key==='rec'?{path:new Path(tc,at,{x:0,y:-7,z:24},-G),spd:24,grade:'g',info:{}}:null;
  const pass=key==='rec'?Path.to(tc,at,{x:.75,y:2.35,z:.81},.92):null;
  const jumpEnd=Math.sqrt(2*p.jumpH/G)*2;
  const contact=key==='blk'?'block':key==='rec'?'recv':serve?'serve':'attack';
  function ball(t){
    const d=t-tc;
    if(attack){
      if(d<0){
        const q=m.ball.path,u=Math.max(q.t0,t);
        return makeBall(q.at(u),q.vel(u));
      }
      if(d>=metrics.land)return makeBall(metrics.at(metrics.land),zero);
      return makeBall(metrics.at(d),metrics.velocity(d));
    }
    if(key==='rec'){
      const path=d<0?D.path:pass;return makeBall(path.at(t),path.vel(t));
    }
    if(key==='blk'){
      const v=d<0?{x:0,y:-1,z:15}:{x:0,y:-4,z:-6};
      return makeBall({x:0,y:at.y+d*(v.y-.5*G*d),z:at.z+d*v.z},v);
    }
    return makeBall({x:0,y:1.2,z:-2},zero);
  }
  const timeline=[0,tc,spec.end];
  if(attack||key==='blk')timeline.push(tj);
  if(attack)timeline.push(tc-.115);
  if(key==='sta')timeline.push(3,3.4,3.4+jumpEnd,4.4,4.4+jumpEnd,5.36,5.87);
  for(let k=1;k/FPS<spec.end;k++)timeline.push(k/FPS);
  const steps=Array.from(new Set(timeline)).sort((a,b)=>a-b);
  function advance(t,delta){
    m.t=m.rt=t;
    if(attack&&t===tj){m.jumpNow('p',true);p.act.tc=tc;}
    if(attack&&t===tc-.115)p.act.swing=t;
    if(key==='blk'&&t===tj)m.leap(p,'p');
    if(run){
      if(key==='spd'||t<=3){
        p.z=(key==='sta'?17:7)+t*p.vz;
        if(key==='sta')m.breathe(delta);
      }
      if(key==='sta'&&t>=3){
        if(t<=5.36)p.vz=p.bvz=0;
        if(t===3){m.act(p,'blk',{tj:3.4,x:0,tgt:0});m.go(p,0,p.z,0,{face:'net'});}
        if(t===3.4||t===4.4){
          // An attacking jump costs the same as in the stamina trial.
          const tc=t+toBall(p.jumpH);
          m.act(p,'hit',{tj:t,tc,opt:'L',start:t-.30,p:{x:p.x-.21*sign,y:contactHeight(p),z:p.z-.28},fl:.2,swing:tc-.115});
          p.air={t0:t,v:Math.sqrt(2*G*p.jumpH)};m.breathe(0);
        }
        if(t===5.36){
          m.act(p,'recv',{tc:5.87,p:{x:0,y:.2,z:.54},style:'dive',from:1,gx:0,gz:1.6});
          m.go(p,0,1.6,1.8,{face:'net',own:1});
        }
        if(t>5.36)m.movePlayer(p,delta);
        if(t===5.87){m.fall(p);m.breathe(0);}
        if(p.air){p.y=p.heightAt(t);if(t-p.air.t0>=jumpEnd-1e-6){p.y=0;p.air=null;m.act(p,'ready');m.breathe(0);}}
      }
    }else if(delta>0&&t<tj&&attack){
      m.movePlayer(p,delta);
    }else if(delta>0){
      const air=p.air?Math.max(0,t-p.air.t0):delta;
      if(air>0)m.movePlayer(p,Math.min(delta,air));
    }
    const out=ball(t);
    Object.assign(m.ball,out);
    if(t===tc&&at){
      const speed=key==='rec'?24:key==='blk'?15:metrics.launch/3.6;
      m.emit(contact,{p,pos:at,style:key==='rec'?'plat':null,grade:'p',speed,
        kind:serve?'serve':key==='rec'?'pass':'spike',result:key==='blk'?'stuff':undefined});
      if(key==='rec'){m.shove(p,D);m.go(p,0,4.55+metrics.push/100,0,{face:'net'});}
      if(attack){p.act.done=true;m.hit=null;}
    }
    return out;
  }
  return {m,p,at,advance,steps,metrics,tc};
}

// Yield to the browser while preparing the full mesh so a user can back out.
export function* recordTryout(c,up,key,by,surface,target){
  const sim=setup(up,key,by,surface,target);
  const {m,p,steps,metrics,at,tc}=sim;
  const track=new Replay(new Map([[p,c]]),takes[key].end+1),anim=new Animator(c,p);
  anim.seed=.31;anim.ph=0;anim.mi.t=0;anim.mi.next=1.8;anim.fidT=10;
  if(anim.effort)anim.effort.phase=anim.effort.cycle=anim.seed*6.283;
  anim.placeFeet();c.view(1450,true);c.group.visible=true;
  const state=[];
  let prev=0,offset=null;
  for(const t of steps){
    const dt=t-prev,raw=sim.advance(t,dt);
    let contact=null;
    for(const e of m.ev){
      observe(e,m);anim.effort?.contact(e,anim.left);
      if(e.type==='recv')anim.absorb(e,t);
      if(at&&e.pos&&e.t===tc)contact=e;
    }
    m.ev.length=0;
    anim.update(t,dt,dt,m,m.ball);
    let b=raw;
    if(contact){
      b=touchBall(raw,c,contact,BALL_R);
      offset={x:b.x-raw.x,y:b.y-raw.y,z:b.z-raw.z};
      for(const f of track.f){
        const u=clamp(1-(tc-f.t)/.092,0,1);
        f.x+=offset.x*u*u;f.y+=offset.y*u*u;f.z+=offset.z*u*u;
      }
    }else if(offset){
      const u=clamp(1-(t-tc)/.076,0,1);
      b={...raw,x:raw.x+offset.x*u*u,y:raw.y+offset.y*u*u,z:raw.z+offset.z*u*u};
    }
    if(at&&Math.abs(t-tc)<.2){
      const pos=displayBall(b,[c]);
      b={...b,x:pos.x,y:pos.y,z:pos.z};
    }
    track.record(t,b);
    state.push({t,h:p.y,x:p.x,z:p.z,sta:p.sta});
    prev=t;
    yield;
  }
  return {track,state,metrics,at,tc};
}
