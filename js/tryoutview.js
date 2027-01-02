// Two takes, same model, lens, clock and framing. Render both clips in
// the existing context with separate viewports. No secondary WebGL canvas.
import * as T from './vendor/three.module.min.js';
import {shared} from './figure.js';
import {makeStage} from './aftercourt.js';
import {BallView} from './arena.js';
import {recordTryout,takes} from './tryout.js';
import {matchGear} from './accessories.js';
import {units} from './trial.js';
import {impactMark,floorPose,floorLens,beforeFloor,clearPressure} from './tryoutfloor.js';

const clamp=T.MathUtils.clamp;
const fmt=n=>Number(n.toFixed(1));
const next=()=>new Promise(f=>requestAnimationFrame(f));
function item(parent,tag,cls,label){
  const a=document.createElement(tag);a.className=cls;
  if(label!=null)a.textContent=label;
  parent.append(a);return a;
}
const div=(p,c,t)=>item(p,'div',c,t);
function button(p,c,t,click){
  const b=item(p,'button',c,t);b.type='button';b.onclick=click;return b;
}
function reading(state,t){
  let i=0;
  while(i<state.length-2&&state[i+1].t<t)i++;
  const a=state[i],b=state[i+1],u=clamp((t-a.t)/(b.t-a.t),0,1);
  const lerp=k=>T.MathUtils.lerp(a[k],b[k],u);
  return {h:lerp('h'),z:lerp('z'),sta:lerp('sta')};
}
function release(q){
  q.c.free();
  q.globe?.traverse(m=>{m.material?.dispose();m.geometry?.dispose();});
}

// Called from an open career book. The book stays in place underneath.
export async function showTryout(world,save,opts){
  if(world.tryout)return;
  const {renderer:R,figure,$,size,snd}=world.io;
  const {key,inc,surface,depth,up,title}=opts,spec=takes[key];
  const run=key==='spd',stamina=key==='sta',canLand=key==='pow'||key==='srv';
  const shot=canLand||key==='jump',ground=canLand?surface:'hall';
  let onFloor=false,actionNote='',stopAt=spec.end,zero=spec.at;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(33,1,.04,74);
  const stage=$('stage'),controller=new AbortController(),{signal}=controller;
  const focus=document.activeElement;
  const dlg=item(stage,'section','toCompare toLoad');
  dlg.setAttribute('role','dialog');dlg.setAttribute('aria-modal','true');
  dlg.setAttribute('aria-label',title+'同步比較');
  const header=div(dlg,'toHead');
  const close=button(header,'toClose','‹ 返回',()=>{snd.tap();stop();});
  const name=item(header,'b','',spec.label+'對照');
  const floor=canLand?button(header,'toFloor','看落地',changeMode):null;
  const angle=button(header,'toAngle','轉視角',()=>{snd.tap();angleIndex=(angleIndex+1)%3;render();});
  const clips=[0,inc].map((by,i)=>{
    const area=div(dlg,'toClip');
    const tag=div(area,'toTag'),value=div(area,'toValue');
    const result=div(area,'toResult');
    return {area,by,tag,value,result,i};
  });
  const controls=div(dlg,'toControls');
  const play=button(controls,'toPlay','慢放',toggle);
  const range=item(controls,'input','toRange');range.type='range';
  range.min=0;range.max=Math.round(spec.end*1000);range.step=1;
  range.setAttribute('aria-label','同步時間軸，單位為毫秒');
  const cue=button(controls,'toCue',spec.cue,()=>{setPaused(true);seek(zero);});
  const text=item(controls,'output','toTime');
  const note=div(dlg,'toNote','');
  const pending=div(dlg,'toLoading','準備動作中…');
  const app=world.tryout={stop};
  let stage3,clock=spec.at,frame=0,last=0,angleIndex=0,ready=false,paused=true,measure='';
  const angles=run?[1.45,2.06,2.81]:[2.05,1.35,2.89];
  if(key==='rec')angles[0]=2.32;
  if(key==='blk')angles[0]=.98;
  if(key==='srv')angles[0]=1.94;
  const current=()=>world.tryout===app;
  function stop(){
    if(!current())return;
    controller.abort();world.tryout=null;cancelAnimationFrame(frame);
    dlg.remove();stage.classList.remove('tryoutOn');
    for(const q of clips)if(q.c)release(q);
    stage3?.dispose();world.cut=true;
    if(focus?.isConnected)focus.focus({preventScroll:true});
  }
  function setPaused(v){
    paused=v;play.textContent=v?'慢放':'暫停';last=performance.now();
  }
  function changeMode(){
    if(!ready)return;
    snd.tap();setPaused(true);onFloor=!onFloor;angleIndex=0;
    zero=onFloor?beforeFloor:spec.at;
    stopAt=onFloor?zero+Math.min(.26,...clips.map(({rec:{metrics:m}})=>m.until-m.land)):spec.end;
    range.max=Math.floor(stopAt*1000+.000001);
    floor.textContent=onFloor?'看出手':'看落地';
    name.textContent=onFloor?'彈勁對照':spec.label+'對照';
    cue.textContent=onFloor?'觸地':spec.cue;
    note.textContent=onFloor?(surface==='beach'?'沙地':'硬地')+'　以各球第一次觸地為 0 秒。彈勁以反彈初速表示。':actionNote;
    for(const q of clips){
      const m=q.rec.metrics;
      q.result.textContent=onFloor?'反彈 '+m.bounce.toFixed(key==='srv'?2:1)+' km/h':q.actionText;
      q.c.group.visible=!onFloor;q.mark(-1);
    }
    seek(onFloor?zero+.042:zero);
  }
  function toggle(){
    if(!ready)return;
    if(paused&&(clock>=stopAt-.002||Math.abs(clock-zero)<.001||onFloor&&Math.abs(clock-zero-.042)<.001))seek(0);
    setPaused(!paused);
  }
  function seek(t){
    if(!ready)return;
    clock=clamp(t,0,stopAt);
    text.value=onFloor?Math.round(1000*(clock-zero))+' ms':clock.toFixed(2)+' 秒';
    range.value=Math.round(clock*1000);range.setAttribute('aria-valuetext',text.value);
    render();
  }
  function loop(now){
    if(!current())return;
    if(!document.querySelector('#pro.trialOpen:not(.hide)')){stop();return;}
    const changed=measure!==size().join()+'/'+R.getPixelRatio();
    if(!paused&&!document.hidden){
      const slow=Math.abs(clock-zero)<.14;
      const dt=Math.max(0,Math.min(now-last,85))/1000;
      seek(clock+dt*(onFloor?.115:stamina?.95:slow?.22:.54));
      if(clock>=stopAt)setPaused(true);
    }else if(changed&&!document.hidden)render();
    last=now;frame=requestAnimationFrame(loop);
  }
  function render(){
    if(!current()||!ready)return;
    const [W,H]=size(),vp=new T.Vector4(),sc=new T.Vector4();
    R.getViewport(vp);R.getScissor(sc);
    const clipping=R.getScissorTest(),auto=R.autoClear,oldRes=shared.uRes.value.clone(),previous={};
    const pixel=R.getPixelRatio(),target=R.getRenderTarget();
    const w=dlg.clientWidth,h=dlg.clientHeight;
    measure=[W,H].join()+'/'+pixel;
    for(const [key,v] of Object.entries({uInHall:0,uDayTint:-1,uInk:0,uDim:0})){
      previous[key]=shared[key].value;shared[key].value=v;
    }
    try{
      R.setRenderTarget(null);R.setScissorTest(true);R.autoClear=true;
      const delta=clock-zero,floorTarget=onFloor?floorLens(clips,delta):null;
      for(const q of clips){
        const top=Math.round(q.area.offsetTop*H/h),bottom=Math.round((q.area.offsetTop+q.area.offsetHeight)*H/h);
        const height=bottom-top,width=Math.round(q.area.offsetWidth*W/w);
        if(!width||!height)continue;
        R.setViewport(0,H-bottom,width,height);R.setScissor(0,H-bottom,width,height);
        shared.uRes.value.set(width*pixel,height*pixel);
        for(const other of clips)other.group.visible=q===other;
        const {track,metrics,state}=q.rec;
        const out={spin:{x:0,y:0,z:0}};
        let clearance=0;
        if(onFloor)clearance=floorPose(q,delta);
        else track.poseAt(clock,out);
        if(!onFloor&&q.ball){
          clearPressure(q.ball);
          const d=clock-spec.at,speed=metrics.launch/3.6||17;
          q.globe.visible=Math.abs(d)<(key==='rec'||key==='blk'?.44:1.3)&&d<(metrics.land||1);
          q.ball.q.setFromAxisAngle(new T.Vector3(1,0,0),d*(d<0?4:-speed*1.25));
          q.ball.update(out,0,3.7);
          if(q.ball.stamp.visible)q.ball.stamp.material.uniforms.age.value=clamp(d/.055,0,1);
        }
        const k=key,yaw=onFloor?[1.76,1.28,2.53][angleIndex]:angles[angleIndex];
        const centerZ=run?4.25:stamina?17-5*Math.min(clock,3):k==='srv'?9.37:k==='rec'?4.73:shot?1.04:.36;
        const centerX=shot?1.27:0,centerY=run?1.02:k==='rec'?1.12:k==='blk'?1.55:1.67;
        const target=floorTarget||new T.Vector3(centerX,centerY,centerZ);
        cam.aspect=width/height;
        const scale=onFloor?Math.max(1.48,1.52/cam.aspect):run?Math.max(3.32,7.3/cam.aspect):
          shot||k==='blk'||stamina?4.02+Math.max(0,((save.d.me?.h||176)-176)*.017):3.07;
        const distance=scale/(2*Math.tan(cam.fov*Math.PI/360));
        cam.position.set(Math.sin(yaw)*distance,onFloor?.61:.35,Math.cos(yaw)*distance).add(target);
        cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld();
        stage3.net.visible=!onFloor&&k==='blk'&&cam.position.z>1;
        stage3.frame(cam,clock,cam.aspect);R.render(scene,cam);
        const sample=reading(state,clock);
        let live='';
        if(onFloor){
          const forward=delta>0?Math.hypot(metrics.rebound.vx,metrics.rebound.vz)*delta:0;
          live='離地 '+clearance.toFixed(1)+' cm'+(delta>=0?'　前進 '+(100*forward).toFixed(1)+' cm':'');
        }
        else if(stamina)live='體力 '+(100*sample.sta).toFixed(1)+'%';
        else if(run)live='跑動 '+(7-sample.z).toFixed(2)+' m';
        else if(k==='rec')live='後退 '+Math.max(0,100*(sample.z-4.55)).toFixed(2)+' cm';
        else live='離地 '+(sample.h*100).toFixed(1)+' cm';
        if(q.value.textContent!==live)q.value.textContent=live;
      }
    }finally{
      for(const k in previous)shared[k].value=previous[k];
      shared.uRes.value.copy(oldRes);R.autoClear=auto;R.setRenderTarget(target);
      R.setViewport(vp);R.setScissor(sc);R.setScissorTest(clipping);
    }
  }
  range.oninput=()=>{setPaused(true);seek(Number(range.value)*.001);};
  window.addEventListener('keydown',e=>{
    if(e.code==='Escape'){e.stopImmediatePropagation();e.preventDefault();stop();}
    else if(e.code==='Space'&&e.target!==range){e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)toggle();}
    else if(e.code==='Tab'){
      const all=[close,floor,angle,play,range,cue].filter(Boolean),i=all.indexOf(document.activeElement);
      e.preventDefault();all[(i+(e.shiftKey?-1:1)+all.length)%all.length].focus();
    }
  },{capture:true,signal});
  document.addEventListener('visibilitychange',()=>{
    if(ready&&!document.hidden)render();
    if(document.hidden)setPaused(true);
  },{signal});
  stage.classList.add('tryoutOn');close.focus({preventScroll:true});
  const deadline=setTimeout(()=>{if(current()&&!ready)stop();},30000);
  try{
    await next();
    if(!current())return;
    stage3=makeStage(scene,ground);
    // Extend the floor beyond the back line for long rebounds. UVs outside
    // the painted area sample the apron, leaving court markings fixed.
    const deck=stage3.deck.geometry,uv=deck.attributes.uv;
    deck.scale(1.65,1.65,1);
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5+1.65*(uv.getX(i)-.5),.5+1.65*(uv.getY(i)-.5));
    if(stamina)stage3.deck.position.z=8;
    for(const q of clips){
      const c=await figure('me','gale');
      if(!current()){c.free();return;}
      q.c=c;q.group=new T.Group();scene.add(q.group);q.group.add(c.group);
      matchGear(c,save.d.saga?.pro?.gear?.worn||{});
      const iter=recordTryout(c,up,key,q.by,surface,depth);
      let until=performance.now()+15,n=0;
      for(;;){
        const value=iter.next();
        if(value.done){q.rec=value.value;break;}
        n++;
        if(performance.now()>until){
          pending.textContent='準備第 '+(q.i+1)+' 組動作　'+Math.min(99,Math.floor(n/(spec.end*48)*100))+'%';
          await next();if(!current())return;
          until=performance.now()+15;
        }
      }
      if(q.rec.at){q.globe=new T.Group();q.group.add(q.globe);q.ball=new BallView(q.globe);}
      const info=q.rec.metrics;
      if(canLand)q.mark=impactMark(q.globe,info);
      q.tag.textContent=(q.i?'模擬':'目前')+'　'+title+' '+(stamina?'+':'')+fmt(info.rating);
      const [field,label,unit,digit,scale=1]=units[key][0];
      q.actionText=q.result.textContent=label+' '+(info[field]*scale).toFixed(digit)+' '+unit;
    }
    actionNote=note.textContent=({sta:'同樣跑三秒、起跳兩次再救球。跑步時鏡頭跟著球員。',rec:'承接同一記重扣，留意擊球後的後退距離。',spd:'兩人以穩定跑速同時出發，對照同一時刻的位置。',
      blk:'同時到達最高點，比較攔網高度和壓手。',jump:'同一刻擊球，觀察起跳時機和打點。'})[key]||'同時出手，慢放比較揮臂、擊球和隨揮。';
    ready=true;seek(clock);dlg.classList.remove('toLoad');pending.remove();frame=requestAnimationFrame(loop);
  }catch(e){
    if(current()){
      console.warn('動作比較載入失敗',e);
      pending.textContent='未能準備動作，請返回重試。';
    }
  }finally{clearTimeout(deadline);}
}
