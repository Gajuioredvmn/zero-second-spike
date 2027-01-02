// Short renderable endings. Every frame uses the player's actual rig,
// uniform, expression and cloth simulation. Playback owns the same canvas
// as the match, but no match clock, touch input or reward callbacks.
import {prepareLines,speak,vowelAt,hush} from './dialogue.js';
import * as T from './vendor/three.module.min.js';
import {BALL_R,PLAYERS,G} from './config.js';
import {shared} from './figure.js';
import {StudioPose} from './studio-view.js';
import {matchGear} from './accessories.js';
import {BallView} from './arena.js';
import {touchBall} from './ink7.js';
import {displayBall} from './contact.js';
import {CLIP} from './motion.js';
import {closing} from './closings.js';
import {keepsake} from './keepsakes.js';
import {makeStage} from './aftercourt.js';
import {rebound} from './ricochet.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const {clamp,lerp,smoothstep:step}=T.MathUtils;

const action={save:'dive',receive:'pass',set:'set',hit:'spike',wall:'block'};
const lengths={object:1.83,between:2.25,save:1.30,receive:1.25,set:1.15,hit:1.36,wall:1.34,dash:1.60,win:2};
function duration({line,shot,take,time}){
  return time||Math.max(lengths[shot]||({listen:1.29,face:2,pair:2.53}[shot]||1.65),
    line?.length ? .158*line.length+.82 : 0,take?take.length+.50:0);
}
const pad=n=>String(n).padStart(2,'0');
function cleanup(g){
  g.traverse(m=>{m.geometry?.dispose();m.material?.dispose();});
}
function element(type,name,parent){
  const el=document.createElement(type);el.className=name;parent.append(el);return el;
}
function courtBall(v,d,origin,k){
  // Repeated ballistic arcs, with the same surface response as the match.
  const p=origin.clone(),w=v.clone(),hits=[];
  let time=0;
  for(let i=0;i<9;i++){
    const until=(w.y+Math.sqrt(w.y*w.y+2*G*Math.max(0,p.y-BALL_R)))/G;
    const dt=Math.min(until,d);
    p.addScaledVector(w,dt);p.y-=.5*G*dt*dt;
    w.y-=G*dt;
    if(d<until)break;
    p.y=BALL_R;time+=until;d-=until;
    const r=rebound(w,null,k);
    hits.push([time,r.force]);
    w.set(r.vx,r.vy,r.vz);
    if(w.y<.44){p.addScaledVector(w,d);p.y=BALL_R;w.y=0;break;}
  }
  return {p,v:w,hits};
}
function playerTeam(key,team){
  return key==='me'?'gale':team;
}
export class Encore {
  constructor(io){this.io=io;this.active=null;}
  get playing(){return !!this.active;}
  remember(o,commit=true){
    const d=this.io.save.d,film=closing(o);
    if(!d.saga||!film)return film;
    // Store compact decisions, never a second save or a full set of lines.
    const list=Array.isArray(d.saga.reels)?d.saga.reels:[];
    const copy={...film.source};
    const kept=list.filter(e=>e?.code!==film.code);
    kept.unshift({code:film.code,scene:copy});
    // Keep all main story endings even after multiple pro seasons.
    let seasons=0;
    d.saga.reels=kept.filter(e=>e?.scene&&(e.scene.kind!=='season'||++seasons<=28)).slice(0,1650);
    if(commit)this.io.save.put();
    return film;
  }
  entries(){
    const reels=this.io.save.d.saga?.reels;
    if(!Array.isArray(reels))return [];
    return reels.flatMap(e=>{
      try{return e?.scene&&closing(e.scene)||[];}catch{return [];}
    });
  }
  async play(o,replay=false){
    if(this.active)return;
    const film=replay?closing(o):this.remember(o);
    if(!film)return;
    let release;
    const done=new Promise(res=>{release=res;});
    const a=this.active={film,replay,release,clock:0,last:0,frame:-1,scene:new T.Scene(),
      cam:new T.PerspectiveCamera(38,1,.03,64),cast:[],shot:-1,held:false,
      reduced:!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
      focus:document.activeElement,controller:new AbortController()};
    try{
      this.mount(a);
      a.timeout=setTimeout(()=>{if(this.active===a&&!a.ready)this.stop();},17000);
      await Promise.race([Promise.all([this.prepare(a),prepareLines(film,this.io.snd)]),done]);
      if(this.active!==a)return;
      clearTimeout(a.timeout);
      a.ready=true;
      a.duration=0;
      for(const [i,s] of film.shots.entries()){
        s.start=a.duration;s.dur=duration(s);a.duration+=s.dur;
        a.cells[i].parentElement.style.flex=String(s.dur);
      }
      this.seek(0,true);
      a.el.classList.remove('acLoading');
      a.last=performance.now();
      a.raf=requestAnimationFrame(now=>this.loop(a,now));
      return await done;
    }catch(e){
      console.warn('片尾載入失敗',e);if(this.active===a)this.stop();
    }
  }
  mount(a){
    const {film,controller}=a,{snd,$}=this.io;
    const stage=$('stage'),signal=controller.signal;
    a.el=element('section','afterFilm acLoading',stage);stage.classList.add('rolling');
    a.el.setAttribute('role','dialog');a.el.setAttribute('aria-modal','true');
    a.el.setAttribute('aria-label','過場動畫　'+film.title);
    const head=element('div','acHead',a.el);
    element('small','',head).textContent=film.crest;
    element('b','',head).textContent=film.title;
    const tools=element('div','acTools',a.el);
    const button=(cl,txt,call)=>{
      const e=element('button',cl,tools);e.type='button';e.textContent=txt;
      e.onclick=()=>{snd.start?.();call();};return e;
    };
    a.pause=button('acPause','Ⅱ',()=>this.toggle());
    a.pause.setAttribute('aria-label','暫停');
    a.skip=button('acSkip','跳過 ›',()=>this.advance(a));
    a.branch=element('div','acBranch',a.el);
    a.branch.hidden=true;
    a.sub=button('acSub','字',()=>{
      const data=this.io.save.d;data.offScript=!data.offScript;this.io.save.put();
      a.sub.setAttribute('aria-pressed',String(!data.offScript));this.updateSubtitle(a);
    });
    a.sub.setAttribute('aria-pressed',String(!this.io.save.d.offScript));
    a.sub.setAttribute('aria-label','有配音時顯示字幕');
    a.sub.hidden=!film.shots.some(s=>s.line&&s.who>=0);
    a.flash=element('div','acFlash',a.el);
    const caption=element('div','acCaption',a.el);a.caption=caption;
    caption.setAttribute('aria-live','polite');caption.setAttribute('aria-atomic','true');
    a.who=element('b','acName',caption);a.line=element('p','',caption);
    a.count=element('div','acCount',a.el);
    const progress=element('div','acProgress',a.el);
    a.cells=film.shots.map(s=>{
      s.start=a.duration||0;s.dur=duration(s);a.duration=s.start+s.dur;
      const x=element('span','',progress);x.style.flex=String(s.dur);
      return element('i','',x);
    });
    a.el.addEventListener('pointerdown',e=>e.stopPropagation(),{signal});
    window.addEventListener('keydown',e=>{
      if(e.key==='Tab'){
        const buttons=[...a.el.querySelectorAll('button')].filter(b=>b.offsetWidth&&!b.disabled);
        e.preventDefault();buttons[(buttons.indexOf(document.activeElement)+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();
      }
      if(e.key==='Escape'){e.preventDefault();this.advance(a);}
      if(e.key==='Enter'&&a.el.contains(document.activeElement)){
        e.preventDefault();if(!e.repeat)document.activeElement.click();
      }
      if(e.key===' '){e.preventDefault();if(!e.repeat)this.toggle();}
      e.stopImmediatePropagation();
    },{signal,capture:true});
    document.addEventListener('visibilitychange',()=>{
      a.last=performance.now();
      if(document.hidden)hush(a);else this.resumeLine(a);
    },{signal});
    a.skip.focus({preventScroll:true});
  }
  async prepare(a){
    const {film,scene,cast}=a;
    if(film.keys.length!==2)throw Error('兩人鏡頭');
    const cold=film.source.kind==='loss'||film.source.won===false;
    a.stage=makeStage(scene,film.court,cold);
    const detail=film.shots.find(s=>s.shot==='object');
    if(detail)a.keepsake=keepsake(scene,detail.item,detail.end);
    a.ballGroup=new T.Group();scene.add(a.ballGroup);
    a.ball=new BallView(a.ballGroup);
    await Promise.all(film.keys.map(async(k,i)=>{
      const c=await this.io.figure(k,playerTeam(k,film.teams[i]));
      if(this.active!==a){c.free();return;}
      cast[i]={c,key:k};
      if(k==='me')matchGear(c,this.io.save.d.saga?.pro?.gear?.worn||{});
      scene.add(c.group);c.u.uSweat.value.set(.66,.38,.45);
    }));
  }
  resumeLine(a){
    if(!a?.ready||a.shot<0||a.deciding)return;
    const s=a.film.shots[a.shot];
    speak(a,s,a.clock-s.start,this.io.snd);
  }
  updateSubtitle(a){
    const s=a.film.shots[a.shot];
    a.caption.hidden=!s?.line||!!(this.io.save.d.offScript&&s.take&&this.io.snd.on&&this.io.snd.ok?.());
  }
  advance(a){
    if(this.active!==a)return;
    const i=a.replay?-1:a.film.shots.findIndex(s=>s.options?.length);
    if(i<0)return this.stop();
    if(!a.ready||a.deciding)return;
    a.held=false;
    if(a.shot!==i)this.seek(a.film.shots[i].start);
    this.choose(a,a.film.shots[i]);
  }
  choose(a,s){
    if(a.replay||a.deciding||!s.options?.length)return;
    hush(a);
    a.deciding=true;a.pause.hidden=true;a.skip.hidden=true;
    a.branch.hidden=false;a.el.classList.add('acChoosing');
    for(const option of s.options){
      const b=element('button','acPick',a.branch);
      b.type='button';b.dataset.value=String(option.value);
      element('span','',b).textContent=option.label;
      if(option.hint)element('small','',b).textContent=option.hint;
      b.onclick=()=>{
        if(this.active!==a)return;
        this.io.snd.tap?.();this.stop(option.value);
      };
    }
    a.branch.firstChild.focus({preventScroll:true});
  }
  toggle(){
    const a=this.active;if(!a?.ready)return;
    if(a.deciding)return;
    a.held=!a.held;a.last=performance.now();
    if(a.held)hush(a);else this.resumeLine(a);
    a.pause.textContent=a.held?'▶':'Ⅱ';
    a.pause.setAttribute('aria-label',a.held?'繼續播放':'暫停');
  }
  stop(answer){
    const a=this.active;if(!a)return;
    this.active=null;clearTimeout(a.timeout);cancelAnimationFrame(a.raf);
    try{
      hush(a);a.controller.abort();a.el?.remove();this.io.$('stage').classList.remove('rolling');
      for(const pl of a.cast)pl?.c.free();
      a.keepsake?.dispose();a.stage?.dispose();if(a.ballGroup)cleanup(a.ballGroup);
      if(a.focus?.isConnected)a.focus.focus({preventScroll:true});
    }finally{a.release(answer);}
  }
  loop(a,now){
    if(this.active!==a)return;
    const delta=Math.max(0,(now-a.last)/1000);a.last=now;
    if(!a.held&&!document.hidden){
      const before=a.film.shots[a.shot];
      if(!a.replay&&before.options?.length&&a.clock>=before.start+Math.max(.24,before.dur-.25))this.choose(a,before);
      let t=a.clock+Math.min(delta,.23);
      if(a.deciding){
        a.waitTime=(a.waitTime||0)+Math.min(delta,.11);
        if(!a.reduced)this.render(a,before,.75+.14*Math.sin(a.waitTime*.8),1/50,false,false);
        a.raf=requestAnimationFrame(n=>this.loop(a,n));
        return;
      }
      if(t>=a.duration){this.stop();return;}
      try{this.seek(t,true);}catch(e){console.warn('片尾播放失敗',e);this.stop();return;}
    }
    a.raf=requestAnimationFrame(n=>this.loop(a,n));
  }
  seek(t,audible=false){
    const a=this.active;
    if(!a?.ready)return;
    const {film}=a;
    const i=film.shots.findLastIndex(s=>t>=s.start);
    const shot=film.shots[i],elapsed=t-shot.start;
    const u=clamp(elapsed/shot.dur,0,1),prev=a.clock;
    const cut=i!==a.shot;
    a.clock=t;
    if(cut){
      a.shot=i;a.cues=new Set();
      a.who.textContent=shot.who<0?'':PLAYERS[film.keys[shot.who]].name;
      a.line.textContent=shot.line;
      a.caption.classList.toggle('asNote',shot.who<0);
      this.updateSubtitle(a);hush(a);
      if(audible)speak(a,shot,elapsed,this.io.snd);
      a.count.textContent=pad(i+1)+'  /  '+pad(film.shots.length);
      a.el.dataset.shot=shot.shot;
      for(const pl of a.cast){
        pl.pose=new StudioPose(pl.c,pl.key,true);
        pl.pose.a.mi.next=1.36;
      }
      a.strike=null;a.ball.lastStrike=null;a.ball.stamp.visible=false;
      a.stage.net.visible=true;a.stage.net.position.z=-1.78;
      a.ballGroup.visible=false;
    }
    for(let j=0;j<a.cells.length;j++)a.cells[j].style.transform='scaleX('+(j===i?u:j<i?1:0)+')';
    if(a.reduced&&!cut&&a.size===this.io.size().join())return;
    const dt=cut?1/60:clamp(t-prev,.001,1/24);
    a.size=this.io.size().join();
    this.render(a,shot,a.reduced?.55:u,dt,audible&&!a.reduced,cut);
  }
  render(a,s,u,dt,audible,cut){
    const {cam,scene,cast,film,stage}=a,{renderer:R,size,snd}=this.io;
    const [W,H]=size(),ratio=W/H,t=u*s.dur,move=s.shot;
    const anim=action[move],gain=step(u,0,1);
    // Leave the horizon open in a conversation. Net tape crossing an
    // eyeline reads as a cut through the face in the reverse angle.
    stage.net.visible=!!anim;
    const main=s.who<0?0:s.who,side=main?1:-1;
    const actor=cast[main],partner=cast[1-main];
    const cue=(id,time,name,...args)=>{
      if(t<time||a.cues.has(id))return;
      a.cues.add(id);if(audible)snd[name]?.(...args);
    };
    function pose(pl,clip,sec,mood,x=0,z=0,yaw=0,warm=cut){
      const c=pl.c,p=pl.pose;
      c.group.visible=true;p.move=clip;p.expression=mood;
      // Facial beats never trigger a second voice in the live match mix.
      if(pl===actor&&s.who>=0&&s.line&&t>.14&&t<s.dur-.33){
        const vowel='aiueoa_i_ae_u'[Math.floor(t*9)%13];
        p.a.mi.talk([[vowel,vowelAt(s,t)]]);
      }else p.a.mi.hush();
      if(warm){
        for(let j=3;j>0;j--){
          p.phase=p.t=Math.max(0,sec-j/40)-1/40;p.step(1/40,{x,z,yaw});
        }
      }
      p.t=p.phase=sec-dt;p.step(dt,{x,z,yaw});
      return c.wp;
    }
    function lens(target,yaw,pitch,view,roll=0){
      // Use horizontal composition on a narrow phone and cap the field
      // of view for wider stages. Positive pitch looks down on the play.
      const scale=Math.max(1,.49/ratio);
      cam.aspect=ratio;cam.fov=37;
      const d=.5*view*scale/Math.tan(cam.fov*Math.PI/360);
      cam.position.copy(target).addScaledVector(V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)),d);
      cam.up.set(0,1,0);cam.lookAt(target);
      cam.rotateZ(roll);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    }
    function ball(p,v,kind,normal){
      a.ballGroup.visible=true;
      const b={x:p.x,y:p.y,z:p.z,vx:v.x,vy:v.y,vz:v.z,spin:V(4,1,-1),charge:kind==='attack'?1:0,
        contact:!!kind,impact:kind,normal};
      a.ball.update(b,dt,cam.position.distanceTo(p));
    }
    for(const pl of cast)pl.c.group.visible=false;
    let flash=0;
    const prop=a.keepsake;
    if(prop)prop.root.visible=move==='object';
    if(move==='object'&&prop){
      const {center,pitch,view,kind}=prop;
      prop.animate(t);
      if(s.end&&kind==='camera'){
        cue('snap',.56*s.dur,'tap');
        flash=.75*(1-step(Math.abs(u-.56),.005,.10));
      }
      const across=s.end?1-gain:gain;
      lens(center,-.29+.44*across,pitch+.065*across,view*(1.14-.21*across),.035-.056*gain);
    }else if(move==='between'){
      for(let i=0;i<2;i++)pose(cast[i],'idle2',.8+t,'worry',(i?1:-1)*.47,-.05,i?-.36:.36);
      const {p,v,hits}=courtBall(V(.092,-1.05,.60),t,V(-.12,1.06,-.26),film.court);
      hits.forEach(([at,k],i)=>cue('floor'+i,at,'floor',.22+.78*k,.08,.9));
      lens(V(.0,.32+.13*(1-gain),.16),-.24+.32*gain,.10-.028*gain,1.96-.36*gain,-.026);
      ball(p,v);
    }else if(anim){
      const cl=CLIP[anim],hit=cl.m.hit??(cl.m.tk+cl.m.ld)/2;
      const d=u-.61,slow=move==='hit'?.69:move==='save'?.78:.88;
      const sec=clamp(hit+d*(slow+1.19*d*d),0,cl.dur);
      const x=move==='save'?-.10:.025,z=move==='save'?1.4*(sec-hit):0;
      const show=()=>pose(actor,anim,sec,d<-.055?'focus':move==='wall'?'burn':'kiai',x,z,0);
      const contact=(w,sec)=>{
        const saving=move==='save'||move==='receive';
        if(saving){
          // Both wrists converge on the same forearm platform. IK is
          // constrained by the two real arm lengths of this player.
          const low=move==='save',a=actor.pose.a,body=actor.c,side=V(1,0,0);
          const mid=w[7].clone().lerp(w[14],.5);
          mid.add(V(0,low?-.22:-.14,low?.44:.43).multiplyScalar(body.scale));
          for(const j of [7,14])a.bend(j,j+1,j+2,mid.clone().addScaledVector(side,j===7?.048:-.048),null,
            1-step(Math.abs(sec-hit),.055,low?.31:.29));
          a.wristCap(35,17);body.clearGrip(dt,false);body.upload();
          return w[9].clone().lerp(w[16],.5).add(V(0,.135,.025));
        }
        if(move==='set')return w[9].clone().lerp(w[16],.5).add(V(0,.138,.035));
        if(move==='wall')return w[9].clone().lerp(w[16],.5).add(V(0,.005,.119));
        const j=actor.pose.a.left?9:16;
        return w[j].clone().addScaledVector(w[j].clone().sub(w[j-1]).normalize(),.065).add(V(0,.043,.107));
      };
      if(!a.strike){
        // Sample a dedicated contact frame before playing the approach.
        // Store a world-space target independent of frame rate or pauses.
        const raw=contact(pose(actor,anim,hit,'focus',x,0,0,false),hit);
        const type=move==='wall'?'block':move==='set'?'set':move==='hit'?'attack':'recv';
        const e={type,pos:raw,style:type==='recv'?'plat':null,p:{d:PLAYERS[actor.key],act:{}}};
        const landed=touchBall(raw,actor.c,e,BALL_R);
        a.strike=V().copy(displayBall(landed,[actor.c]));
        a.normal=landed.normal;
      }
      const w=show(),touch=contact(w,sec),q=a.strike;
      const strike=move==='hit',setting=move==='set',wall=move==='wall';
      const delta=sec-hit,approach=delta<0;
      const energy=strike?17:wall?11:setting?6:8;
      const velocity=approach?
        strike?V(-.85,-2.6,.34):wall?V(1.4,.26,-14):setting?V(.53,-4.56,-1.23):V(-1.16,-3.6,-6.6):
        strike?V(2.4,-4.8,energy):wall?V(1.9,-6.5,energy):setting?V(1.6,energy,1.23):V(1.3,energy,2.4);
      const p=q.clone().addScaledVector(velocity,delta);
      p.y=Math.max(.11,p.y-.5*G*delta*delta);
      if(Math.abs(delta)<.045)p.copy(displayBall({...p,contact:true},[actor.c]));
      const k=move==='save'?'recv':strike?'attack':setting?'set':wall?'block':'recv';
      if(wall)stage.net.position.z=.53;
      if(strike||wall)cue('jump',.12*s.dur,'jump',0);
      if(move==='save')cue('dive',.21*s.dur,'dive',-.15);
      cue('ball',.61*s.dur,strike?'spike':setting?'setT':'bump',strike?.94:setting?0:.8,strike?1:0);
      const at=w[5].clone().lerp(touch,move==='save'?.41:setting?.29:wall?.32:.18);
      const bank=move==='save'?.088:strike?-.116:.039;
      const left=actor.pose.a.left?1:-1;
      at.y-=move==='save'?-.02:wall?.08:.115;
      const arc=strike?left*(.48-.23*gain):wall?2.4:move==='save'?-1.02+.35*gain:.64-.40*gain;
      if(strike)at.x+=left*.062;
      lens(at,arc,move==='save'?.18:setting?.04:-.28,(wall?3.46:strike?2.93:move==='save'?2.63:2.30)-.54*gain,bank*(1-.78*gain));
      if(Math.abs(delta)<.019||p.distanceTo(cam.position)>.92)
        ball(p,velocity,Math.abs(delta)<.019?k:null,a.normal||V(0,strike?-.28:1,strike?1:.24).normalize());
      flash=(strike?.43:.18)*(1-step(Math.abs(d),.002,.07));
    }else if(move==='dash'){
      const z=3.58*(t-s.dur*.5);
      const w=pose(actor,'run',t+.12,'grit',-.25,z,.035);
      pose(partner,'run',t+.40,'focus',.41,z-.47,-.05);
      for(let i=0;i<6;i++)cue('shoe'+i,.10+.30*i,'squeak',.38,i%2?.3:-.35);
      stage.net.visible=false;
      lens(V(.02,w[5].y-.34,z),-.67+.91*gain,-.11,3.45-.78*gain,.063-.095*gain);
    }else if(['reverse','face','listen','pair'].includes(move)){
      // Stay on one side of the axis. For the reverse, the listener's
      // shoulder softens the edge of frame without crossing the eyeline.
      const close=move!=='pair',listening=move==='listen';
      const x=.385*side;
      const hp=pose(actor,'idle2',.22+t,listening?(gain<.55?'think':'worry'):move==='face'?'focus':gain<.4?'worry':'relief',
        x,0,-side*(1.04+.22*gain));
      const pt=pose(partner,'idle2',.79+t,gain<.6?'think':'warm',-x,.04,side*1.22);
      const at=hp[5].clone().lerp(pt[5],close?.12:.5);at.y-=close?.09:.3;
      lens(at,close?-side*(.69+.22*gain):.36-.68*gain,listening?.084:-.026,
        close?(listening?1.31:1.54)-.23*gain:2.58+.61*gain,.012*side);
    }else if(['still','promise','laugh','win'].includes(move)){
      const cheering=move==='win',smile=move==='laugh'||cheering,idle=move==='still';
      const dist=cheering?.35:idle?.45:.331;
      const faces=cast.map((pl,i)=>{
        const f=pl===actor;
        const clip=cheering?(i?'cheer1':'joy'):smile?(f?'thumb':'idle2'):'idle2';
        const heading=(i?-1:1)*(idle?.37:cheering?.18:1.04+.14*gain);
        const sec=cheering?(i?1.73+2.21*u:.36+2.24*u):smile?(f?.61+t*.66:.38+t):.29+i*.43+t;
        return pose(pl,clip,sec,cheering?'cheer':smile?'laugh':idle?'think':gain<.34?'relief':'warm',
          (i?1:-1)*dist,i?-.067:.06,heading)[5];
      });
      const at=faces[0].clone().lerp(faces[1],.5);at.y-=cheering?.25:idle?.41:.16;
      lens(at,cheering?-.27+.55*gain:.195-.31*gain,cheering?-.14:.035,cheering?3.40-.49*gain:idle?3.59-.39*gain:2.26-.29*gain,cheering?.03:0);
      if(cheering){cue('cheer',.08,'roar',.84);cue('clap',s.dur*.38,'clap',-.11);}
    }else{
      const sad=move==='hurt',tired=move==='breath',quiet=move==='quiet';
      let yaw=-side*(move==='turn'?1.25-.93*gain:.34);
      const mood={hurt:gain<.4?'bitter':'teary',quiet:'worry',breath:'pant',look:gain<.36?'think':'warm',grin:'grin',think:'think',turn:'focus'}[move];
      const clip=sad?'sad':tired?'breath':move==='grin'?'thumb':'idle2';
      const w=pose(actor,clip,sad?.45+1.38*gain:move==='grin'?.42+1.73*u:.8+t,mood,0,0,yaw);
      const at=w[5].clone();at.x-=.041*side;at.y-=.046;
      const back=quiet?1.41:sad?1.34:move==='turn'?1.57:1.48;
      lens(at,side*(.11-.30*gain),sad?.12:quiet?.02:-.04,back-.30*gain);
    }
    if(!a.reduced)a.flash.style.opacity=String(flash);
    stage.frame(cam,t,ratio);
    const prev={},auto=R.autoClear,old=shared.uRes.value.clone(),target=R.getRenderTarget();
    for(const [k,v] of Object.entries({uDayTint:film.court==='hall'?-1:.63,uInk:0,uDim:0,uInHall:0})){
      prev[k]=shared[k].value;shared[k].value=v;
    }
    try{
      R.autoClear=true;R.setRenderTarget(null);R.setViewport(0,0,W,H);
      shared.uRes.value.set(W*R.getPixelRatio(),H*R.getPixelRatio());
      R.render(scene,cam);
    }finally{
      for(const k in prev)shared[k].value=prev[k];
      shared.uRes.value.copy(old);R.autoClear=auto;R.setRenderTarget(target);R.setViewport(0,0,W,H);
    }
  }
}
