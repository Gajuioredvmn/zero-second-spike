// The rally examples use normal Match inputs and the very same net
// test as the game. Only the command stream is scripted. Never force a
// scorer, a hand, a new score or a ball position for an unsuccessful block.
import * as THREE from '../js/vendor/three.module.min.js';
import { BALL_R, G, TEAMS, RIVALS, PLAYERS } from '../js/config.js';
import { Animator } from '../js/anim.js';
import { Exertion } from '../js/exertion.js';
import { observe } from '../js/rally-response.js';
import { Match, Path } from '../js/sim.js';
import { Bot } from './bot/bot.mjs';
import { Replay, sampleRig } from '../js/replay.js';
import { Smash } from '../js/smash.js';
import { BallView } from '../js/arena.js';
import { wallPose } from './kit-camera.js';
import { panelProbe } from './landing-sample.js';

const V=(...args)=>new THREE.Vector3(...args);
export const clubs=['gale',...RIVALS];
export const members=id=>[...TEAMS[id].six,TEAMS[id].libero,...(TEAMS[id].bench||[])];
export const clubOf=k=>clubs.find(id=>members(id).includes(k));
export const rounds={
  // Blockers, hitter, then a covering defender if she plays this ball on screen.
  stuff:{seed:1,frame:2315,keys:['elegant','tower','i_violet','i_goggle'],caption:'攔下'},
  touch:{seed:1,frame:386,keys:['quick','ace','i_cannon'],caption:'擦手'},
  side:{seed:5,frame:1243,away:'pine',target:4,keys:['elegant','quick','p_peak','lefty'],caption:'打手'},
  low:{seed:7,frame:1615,away:'crown',target:4,result:'stuff',keys:['quick','lefty','c_violet','c_shadow'],caption:'低球'},
  miss:{seed:1,frame:620,keys:['lefty','quick','i_cannon','ace'],caption:'漏過'}
};
export const drills={receive:'接重扣',dive:'雙臂撲救',set:'舉球',spike:'扣球',tip:'輕吊',block:'雙手攔網',serve:'發球準備',stand:'站定持球'};

// Centre a close inspection on the recorded upper spine. Live world
// positions refer to the end of the drill and can't be used on rewind.
export function ribView(c,aim,dir,angle){
  const b=c.B, joint=c.bind[3],y=joint.y+.042,z=joint.z+.018;
  const s=Math.sin(angle),f=Math.cos(angle);
  for(let i=0;i<3;i++){
    const k=36+i*4;
    aim.setComponent(i,b[k]*joint.x+b[k+1]*y+b[k+2]*z+b[k+3]);
    dir.setComponent(i,b[k]*s+b[k+2]*f);
  }
  return dir.normalize();
}
const vector=V(),start=V(),ray=V();
function nearest(c,b,pass){
  let gap=Infinity,piece,hand;const spot=V();
  function measure(k,i,a,z,r){
    ray.subVectors(z,a);
    const u=THREE.MathUtils.clamp(vector.subVectors(b,a).dot(ray)/(ray.lengthSq()||1),0,1);
    start.copy(a).addScaledVector(ray,u);
    vector.subVectors(b,start);
    const d=vector.length()-r-BALL_R;
    if(d>=gap)return;
    gap=d;hand=k;piece=i;
    spot.copy(start).addScaledVector(vector.normalize(),r);
  }
  for(let k=0;k<2;k++){
    const h=c.handPieces(k);
    for(let j=0;j<h.a.length;j++)measure(k,j,h.a[j],h.b[j],h.r[j]);
    if(pass){
      const j=k?15:8;
      measure(k,20,c.wp[j],c.wp[j+1],.034*c.scale);
    }
  }
  return {gap,spot,hand,piece};
}

// Use the engine's replay pose data. Record the panel orientation and the
// squeeze as well, so scrubbing a spin or a compressed ball is reversible.
export class Tape extends Replay {
  orbitView(){}
  constructor(rigs,mode,m,duration){
    const ch=new Map(rigs.map(a=>[a.p,a.c]));
    // Hold the entire approach while the player absorbs the landing.
    super(ch,duration || (mode==='stand'?4.5:(rounds[mode]||mode==='spike'||mode==='tip'||mode==='block')?3:undefined));
    this.mode=mode;
    this.film=Object.assign(Object.create(Smash.prototype),{g:{ch,m}});
    this.scene=new THREE.Group();
    this.ball=new BallView(this.scene);
    this.ball.stamp.visible=false;
    this.output={};
    this.startTime=0;this.cut=false;this.end=Infinity;this.rt=0;
    this.keys.forEach(p=>this.scene.add(ch.get(p).group));
  }
  note(t,e,dt,poseDt=dt,marker=!!e){
    const {m}=this.film.g;
    const active=e&&e.type!=='miss'&&e.type!=='turn';
    const input=m.ball;
    let ball=input;
    if(input.held){
      const a=this.server;
      ball={...input,...a.serveBall,serveContact:a.serveContact};
    }
    ball=this.film.present(ball,active?e:null,dt);
    this.ball.update(ball,poseDt,3,dt);
    this.record(t,ball,input);
    const f=this.f.at(-1);
    if(f.t!==t)throw new Error('未能記錄此幀');
    const b=this.ball;
    f.panels=b.q.clone();
    f.sq=b.u.uSq.value.clone();
    f.dn=b.u.uDn.value.clone();
    f.whirl=b.u.uWhirl.value.clone();
    f.brush=b.u.uBrush.value;
    f.free=b.u.uFree.value;
    f.sole=b.u.uGround.value;
    f.time=m.t;
    if(e?.type==='block')f.eventPos=V().copy(e.pos);
    f.touch=this.ch.map((c,i)=>nearest(c,ball,this.pass(i)));
    f.pelvis=this.ch.map(c=>c.wp[0].clone());
    f.head=this.ch.map(c=>c.wp[5].clone());
    if(rounds[this.mode])f.limbs=this.ch.map(wallPose);
    if(marker&&!this.meet){
      this.meet=f;
      this.tc=t;
      this.centre=V(ball.x,ball.y,ball.z);
      this.owner=this.keys.indexOf(e.p);
      this.score=[...m.score];
      this.kind=e.type==='block'?e.result:e.type;
    }
  }
  show(t,cam){
    this.t=THREE.MathUtils.clamp(t,this.f[0].t,this.f.at(-1).t);
    this.update(0,cam,this.output);
    const [a,z,u]=this.sample(this.t);
    const view=this.ball, U=view.u;
    // Live replay interpolates the recorded ball, then runs separation.
    // Keep the exact saved position at sample boundaries and for carries.
    if(!u||u===1||this.mode==='serve'||this.mode==='stand'){
      const p=this.output;
      p.x=THREE.MathUtils.lerp(a.x,z.x,u);
      p.y=THREE.MathUtils.lerp(a.y,z.y,u);
      p.z=THREE.MathUtils.lerp(a.z,z.z,u);
    }
    for(const mesh of [view.m,view.l])mesh.position.copy(this.output);
    view.stamp.visible=false;
    view.sh.visible=false;
    view.q.slerpQuaternions(a.panels,z.panels,u);
    view.m3.makeRotationFromQuaternion(view.q);
    U.uRot.value.setFromMatrix4(view.m3);
    U.uWhirl.value.lerpVectors(a.whirl,z.whirl,u);
    U.uBrush.value=THREE.MathUtils.lerp(a.brush,z.brush,u);
    U.uSq.value.lerpVectors(a.sq,z.sq,u);
    U.uDn.value.lerpVectors(a.dn,z.dn,u);
    U.uFree.value=u<.5?a.free:z.free;
    U.uGround.value=THREE.MathUtils.lerp(a.sole,z.sole,u);
    return [a,z,u];
  }
  pass(i){
    return this.receivers?.has(i) || i===3 || this.mode==='receive' || this.mode==='dive';
  }
  inspect(){
    // Read the player in the camera, even when a spike goes untouched
    // past both front-row players and a different player saves it.
    if(rounds[this.mode]){
      if(this.t<(this.tc+this.phases.strike)/2)return [2];
      if(this.mode==='miss' && this.t>(this.tc+this.cover.t)/2)return [3];
      return [0,1];
    }
    return [0];
  }
  distances(indices=this.ch.length>1?[0,1]:[0]){
    // Read the joints drawn by the shader, including subframes. The
    // live Character.wp is already at the end of this exercise.
    return indices.map(i=>{
      const rig=this.rigs[i]=sampleRig(this.ch[i],this.rigs[i]);
      return {...nearest(rig,this.output,this.pass(i)),index:i};
    });
  }
  dispose(){
    for(const c of this.ch){this.scene.remove(c.group);c.free();}
    this.scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    this.clear();
  }
}
export function animator(c,p,index=0) {
  const a=new Animator(c,p);
  a.seed=.3;a.ph=0;a.placeFeet();
  // Repeat the same breath on rewind, with separate phases for teammates.
  if(a.effort)a.effort=new Exertion(a.seed+index*.27);
  return a;
}
export function play(m,controller){
  if(m.state==='timeout')m.resume();
  controller.frame(1/30);
  m.update(1/30);
  for(const e of m.ev)observe(e,m);
}
async function duel(mode,make,tick){
  const {seed,frame,keys,away='iron',target=11,result=mode}=rounds[mode];
  // Keep archived wall takes reproducible across rule changes.
  const m=new Match({human:0,away,level:'normal',seed,target,tightNet:false});
  m.pauseLen=.1;
  const controller=new Bot(m,{sig:.041,eye:.90,blk:.66,seed});
  const players=keys.map(k=>m.players.find(p=>p.key===k));
  // Pre-roll before the earliest approach. Keep the 30 Hz command
  // stream unchanged and wait for the last landing, not a fixed cut.
  const dt=1/30, start=frame-47, last=frame+46;
  for(let n=0;n<start;n++){
    play(m,controller);m.ev.length=0;
    if(n%160===0)await tick(n/frame*.36);
  }
  const rigs=players.map((p,i)=>animator(make(p),p,i)), tape=new Tape(rigs,mode,m);
  const miss=mode==='miss', focus=miss?2:0;
  const landing=[],takeoff=[];
  let clock=0,struck,settle;
  try {
    for(let n=start;n<=last;n++){
      const before=m.t;
      play(m,controller);
      const e=m.ev.find(e=>e.type==='block');
      const strike=m.ev.find(e=>e.type==='attack'&&e.p===players[2]);
      const cover=players[3] && n>frame && m.ev.find(e=>e.p===players[3] && (e.type==='recv'||e.type==='shank'));
      if(e){
        if(e.p!==players[0] || e.hitter!==players[2] || e.result!==result)
          throw new Error('這一場的攔網已經改變');
      }
      if(n===frame&&miss){
        if(!m.dig||m.dig.def!==0||m.dig.b.p!==players[3]||m.lastTouch!==players[2]||m.beat?.kind!=='recv')
          throw new Error('這一球沒有交給後排');
        tape.defense=m.dig.b.p.key;
        tape.score=[...m.score];
      }
      const tm=m.t-before;
      if(cover)rigs[3].absorb(cover,m.t);
      for(const a of rigs)a.update(m.t,tm,dt,m,m.ball);
      if(n>=frame-37){
        // Keep the attack visible without substituting a ball in Match.
        if(strike)struck=clock;
        for(const event of m.ev){
          const i=players.indexOf(event.p);
          if(i!==-1){
            if(event.type==='leap'||event.type==='jump')takeoff[i]=clock;
            if(event.type==='land' && n>frame)landing[i]=clock;
          }
        }
        // A deep spike that missed the wall can be saved by the back row.
        if(cover)tape.cover={t:clock,style:cover.style||cover.p.act.style,type:cover.type};
        tape.note(clock,e||strike||(cover?.type==='recv'?cover:null),dt,tm,!!e);
        if(landing[focus]!=null && !players.slice(0,3).some(p=>p.air))settle??=m.t;
        if(settle!=null && m.t-settle>=.40)break;
        clock+=dt;
        if(e){
          const holds=Math.round(tape.film.blockHold(e)/dt);
          for(let j=1;j<=holds;j++){
            m.rt+=dt;
            for(const a of rigs)a.update(m.t,0,dt,m,m.ball);
            tape.note(clock,e,dt,0);clock+=dt;
          }
        }
      }
      m.ev.length=0;
      if(n%3===0)await tick(.4+.59*(n-start)/(last-start));
    }
    if(miss){
      // A fast spike can travel two diameters between adjacent frames.
      // Find z=0 on Replay’s actual interpolated trajectory. Do not
      // move the centre or insert an artificial contact into the rally.
      const i=tape.f.findIndex((f,i)=>i&&f.t>struck&&f.z>=0&&tape.f[i-1].z<0);
      if(i<1)throw new Error('未找到過網的軌跡');
      const a=tape.f[i-1],b=tape.f[i],u=-a.z/(b.z-a.z);
      tape.meet=u<.5?a:b;tape.kind='miss';tape.owner=-1;
      tape.tc=THREE.MathUtils.lerp(a.t,b.t,u);
      tape.centre=V().lerpVectors(a,b,u);
    }
    if(!tape.meet)throw new Error('找不到網前事件');
    const release=miss?tape.cover?.t:tape.f.find(f=>f.t>tape.tc&&!f.eventPos)?.t;
    // Once the view follows the dive, mark that defender's bracing
    // hand and lowest hip. The hitter's landing happens off camera.
    const support=miss && tape.f.find(f=>f.t>release && Math.max(f.limbs[3][1].y,f.limbs[3][3].y)<.105);
    const land=miss?support?.t:landing[focus],body=miss?3:focus;
    const recovery=tape.f.filter(f=>f.t>=land && f.t<land+.30);
    if(!recovery.length || takeoff[focus]==null || struck==null || release==null)
      throw new Error('網前回合缺少動作標記');
    const low=recovery.reduce((a,b)=>a.pelvis[body].y<=b.pelvis[body].y?a:b);
    tape.phases={takeoff:takeoff[focus],strike:struck,release,land,cushion:low.t,ready:tape.f.at(-1).t};
    tape.landings=landing;
    return tape;
  } catch(e){tape.dispose();throw e;}
}

function drillGame(key) {
  const club=clubOf(key), alt=TEAMS.gale.bench.includes(key);
  const m=new Match({human:0,seed:1,level:'normal',away:club==='gale'?'iron':club,
    six:alt?['setter','xia','han','tang','ace','tower']:undefined,target:3});
  const p=m.players.find(p=>p.key===key);
  Object.assign(m,{ev:[],sched:[],beat:null,hold:false,server:null,lastTouch:null,hit:null});
  Object.assign(p,{on:true,x:0,y:0,z:4*p.s,yaw:p.s===1?Math.PI:0,
    vx:0,vz:0,air:null,down:-8,ox:0,oz:0,fell:null});
  p.goal={x:0,z:p.z,t:0,spd:0};
  m.ball.held=null;
  return {m,p};
}
function drill(mode,p,m){
  const s=p.s, hand=p.d.lefty?1:-1;
  const a={k:'recv',t0:.25,tc:1,style:'plat',how:'pass',sd:-s,gx:0,gz:p.z};
  let pos=V(-.16*s,.82,3.40*s),inc=V(-6*s,-9,16*s),out=V(2*s,8,-4*s);
  let e={p,type:'recv',grade:'g',style:'plat',pos,speed:25,q:.7,brace:1};
  let hold=.222;
  m.state='set';
  if(mode==='dive'){
    // Same low, forward chase as the bilateral coverage in dive-platform.
    pos=V(.72*.92*s,.40,(4-.694*.92)*s);
    inc=V(6*s,-9,16*s);out=V(-2*s,8,-4*s);
    Object.assign(a,{t0:.6,style:'dive',how:'dive',sd:s});
    Object.assign(e,{style:'dive',pos,speed:20,brace:0});
    hold=.10;
  }else if(mode==='set'){
    p.z=1.02*s;p.yaw=-s*Math.PI*.5;
    pos=V(-.19*s,p.reach-.18,p.z-.07*s);
    inc=V(.4*s,-5,-3*s);out=V(-4.2*s,7,.6*s);
    e={p,type:'set',grade:'g',pos};
    m.state='pass';hold=.12;
    Object.assign(a,{k:'set',how:'set',style:null,jump:false,dir:'front'});
  }else if(mode==='block'){
    // A non-scoring technique drill. Each player gets the same centred
    // feed relative to her own reach, including libero practice.
    p.z=.36*s;
    const peak=Math.sqrt(2*p.blkH/G);
    pos=V(.035*s,p.reach+p.blkH-.044,-.10*s);
    inc=V(-1.4*s,-3,17*s);out=V(1.7*s,-4.9,-4.5*s);
    Object.assign(a,{k:'blk',style:null,how:'',tj:1-peak,x:p.x,tgt:p.x});
    e={p,type:'block',result:'stuff',pos};
    m.state='cross';
    hold=.09;
  }else if(mode==='spike'||mode==='tip'){
    const span=.74, tip=mode==='tip',charge=tip?0:1;
    p.z=3.83*s;
    pos=V(.18*s*hand,p.d.h+1.07,1.03*s);
    inc=V(4*s,-4.5,.22*s);out=tip?V(s,1.4,-6*s):V(4*s,-9,-22*s);
    e={p,type:'attack',kind:mode,tip,grade:'p',pos,charge,speed:tip?out.length():25};
    Object.assign(a,{k:'hit',style:null,how:'',t0:1-.39-span-.26,tj:.61,start:.61-span,
      opt:'L',swing:.92,fl:.43,run:true,charge,decoy:false});
    m.touches=2;
    m.hit={p,tj:a.tj,th:1,pc:pos,opt:a.opt,charge};
    p.goal={x:0,z:1.33*s,arr:a.tj};
    hold=tip?.08:.22;
  }else if(mode==='serve'){
    a.k='serveIdle';a.t0=0;a.opening=true;
    p.z=12.3*s;
    m.state='preServe';m.server=p;m.serving=p.team;
    m.ball.held=p;hold=0;
    e={p,type:'turn'};
    p.goal={x:0,z:p.z,spd:0,t:0};
  }
  p.act=a;
  if(mode!=='serve')a.p=pos;
  const from=new Path(1,pos,inc,-G);
  if(mode==='receive'||mode==='dive')m.dig={b:{p,tc:1,P:pos},path:from,def:p.team,spd:e.speed,info:{}};
  return {from,to:new Path(1,pos,out,-G),e,hold};
}
// Choose actual frames in replay time (including the contact hold).
// The lowest pelvis and the first crest of the knit are separate events.
// Measure the latter before skinning so straightening the spine cannot
// masquerade as a rebound.
function jumpMarks(tape){
  // Ease the full-body framing over a short, symmetric time window.
  // Precompute it so stepping backwards and switching players are stable.
  const s=tape.ch[0].scale;
  for(const [i,f] of tape.f.entries()){
    let y=0;
    for(let j=-6;j<=6;j++){
      const k=THREE.MathUtils.clamp(i+j,0,tape.f.length-1);
      y+=tape.f[k].pelvis[0].y*(7-Math.abs(j));
    }
    f.trackY=Math.max(1.10*s,1.12*s+.78*(y/49-.90*s));
  }
  const recovery=tape.f.filter(f=>f.t>=tape.landing);
  const low=recovery.filter(f=>f.t<tape.landing+.30)
    .reduce((a,b)=>a.pelvis[0].y<=b.pelvis[0].y?a:b);
  const dip=recovery.filter(f=>f.t<tape.landing+.32)
    .reduce((a,b)=>a.panel<=b.panel?a:b);
  const high=recovery.filter(f=>f.t>dip.t && f.t<dip.t+.36)
    .reduce((a,b)=>a.panel>=b.panel?a:b);
  return {takeoff:tape.takeoff,land:tape.landing,cushion:low.t,dip:dip.t,rebound:high.t,ready:recovery.at(-1).t};
}

async function demo(mode,key,make,tick){
  const {m,p}=drillGame(key);
  const {from,to,e,hold}=drill(mode,p,m);
  const a=animator(make(p),p);
  const tape=new Tape([a],mode,m);
  tape.server=a;
  const dt=1/60, serve=mode==='serve',block=mode==='block',attack=mode==='spike'||mode==='tip';
  const frames=Math.round(hold/dt), mark=serve?29:60;
  const jump=attack||block?{t0:p.act.tj,v:block?Math.sqrt(2*G*p.blkH):4.2}:null;
  const floor=to.tDown(BALL_R);
  const panel=jump?panelProbe(a.c):null;
  const end=serve?131:frames+(jump?Math.ceil((jump.t0+2*jump.v/G+1.05)/dt):mode==='dive'?115:90);
  let t0=0;
  try{
    for(let n=0;n<=end;n++){
      const t=serve?n*dt:Math.min(n,60)*dt+Math.max(0,n-60-frames)*dt;
      m.t=t;m.rt=n*dt;
      if(serve)Object.assign(m.ball,{x:0,y:1,z:p.z-.42*p.s});
      else {
        // The drill has no scoring or defenders. Keep the actual floor
        // contact on a recorded frame and use normal loose-ball dynamics.
        if(m.ball.free)m.moveBall(t-t0);
        else if(t>=floor){
          const v=to.vel(floor);
          Object.assign(m.ball,to.at(floor),{y:BALL_R,vx:v.x*.72,vy:-v.y*.66,vz:v.z*.72,path:null,free:true});
        }else{
          const path=t<1?from:to,v=path.vel(t);
          Object.assign(m.ball,path.at(t),{vx:v.x,vy:v.y,vz:v.z,path});
        }
        if(jump){
          // The jump is already in progress when the player chooses a dink.
          if(e.tip&&t>=p.act.swing)p.act.tip=m.hit.tip=true;
          if(!tape.landing){
            if(attack){
              const u=Math.min(1,(t-p.act.start)/.74);
              p.z=(3.83-2.5*u)*p.s;p.vz=u<1?-p.s*2.5/.74:0;
            }
            if(t>=jump.t0){
              if(!p.air){
                tape.takeoff=m.rt;
                if(block){
                  m.leap(p,'p');
                  m.wallTarget({p,side:e.pos.x-p.x},e.pos,1);
                }else{
                  p.air=jump;
                  p.act.jumped=true;
                }
              }
              // Match.movePlayer detects the first grounded frame. It
              // also records landT for the animator's recovery gesture.
              m.movePlayer(p,t-t0);
              if(!p.air){
                tape.landing=m.rt;
                // This player has no second ball or partner to cover.
                // Skip off-ball calls once the solo landing starts.
                m.opt.drill=mode;
              }
            }
          }else{
            // Run the same landing event as a match, without moving to
            // a new position or starting a second rally.
            const k=m.sched.findIndex(e=>e.tag==='land' && e.t<=t);
            if(k>=0){
              m.sched.splice(k,1)[0].fn();
              // One feed only. No second attack to dig after a stuff.
              if(block)m.act(p,'idle');
            }
          }
        }
        if(n===mark){
          m.lastTouch=p;
          m.state=mode==='receive'||mode==='dive'?'pass':'set';m.ev.push(e);
          if(mode==='receive')a.absorb(e,t,{type:'attack',kind:'spike',charge:1,p:{team:1-p.team}},m);
        }
      }
      a.update(t,n?t-t0:dt,dt,m,m.ball);
      t0=t;
      m.ev.length=0;
      if(n>=(jump||serve?0:24))tape.note(m.rt,n>=mark&&n<=mark+frames?e:null,dt,n>=mark&&n<mark+frames?0:dt);
      if(tape.landing)tape.f.at(-1).panel=panel.point().y;
      if(n%6===0)await tick(n/end);
    }
    if(jump)tape.phases=jumpMarks(tape);
    return tape;
  }catch(e){tape.dispose();throw e;}
}
// Walk from the court so both feet see the real last step and turn. An
// isolated serve-idle clip would miss the retained pelvis correction.
async function walkUp(key,make,tick){
  const m=new Match({human:0,seed:79,level:'normal',away:'bolt',turn:1,target:11});
  const p=m.server;
  m.score=[2,2];
  Object.assign(p,{key,d:PLAYERS[key],z:2.4,yaw:0});
  p.goal.spd=3.9;
  const a=new Animator(make(p),p);
  a.ph=.32;a.seed=.31;a.placeFeet();
  const tape=new Tape([a],'stand',m);
  tape.server=a;
  const dt=1/30, start=73, end=197;
  try{
    for(let n=0;n<=end;n++){
      const prev=m.t;
      m.update(dt);
      a.update(m.t,m.t-prev,dt,m,m.ball);
      if(n>=start){
        const settled=n>=160 && !a.S.dribW && !a.feet.some(f=>f.step);
        const mark=settled&&!tape.meet?{type:'turn',p}:null;
        tape.note((n-start)*dt,mark,dt);
      }
      m.ev.length=0;
      if(n%6===0)await tick(n/end);
    }
    if(!tape.meet)throw new Error('找不到持球站定的時刻');
    return tape;
  }catch(e){tape.dispose();throw e;}
}
export async function capture(mode,key,make,tick=()=>{}){
  if(mode==='stand')return walkUp(key,make,tick);
  return rounds[mode]?duel(mode,make,tick):demo(mode,key,make,tick);
}
