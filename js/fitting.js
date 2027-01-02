// Preview on the actual career rig. No second renderer or match state.
import { voices, motions, voiceKey, motionKey, naturalKey } from './career.js';
import { styleFor, dance } from './mistakes.js';
import { StudioPose, MOVES } from './studio-view.js';
import { cardOf } from './own.js';
import { SIGNATURE } from './film.js';
import { VIS, MOUTH } from './mimic.js';

const moods={
  hot:'熱血',clever:'機靈',sunny:'開朗',cool:'冷靜',gentle:'溫柔',stoic:'沉穩',
  shy:'靦腆',prank:'俏皮',fierce:'好勝',dreamy:'悠閒',queen:'自信'
};
const groups={bitter:'失誤',good:'得分',ready:'準備',mine:'接球',hit:'進攻',ok:'鼓勵',ask:'要球',
  block:'攔網',saved:'救起',reach:'救球',set:'舉球',win:'獲勝',more:'再來',tip:'提醒',
  lose:'落敗',bo:'默契',co:'配合',hold:'提醒',sub:'換人',serve:'發球',tactics:'戰術'};
const moves=[['joy','得分'],['sad','失誤'],...MOVES.filter(([id])=>!['turn','bend'].includes(id))];
const el=(tag,cls,text)=>{
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(text!=null)e.textContent=text;
  return e;
};
const btn=(cls,title,click,pressed)=>{
  const b=el('button',cls,title);
  b.type='button';b.onclick=click;
  if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));
  return b;
};
const number=(list,k)=>String(list.indexOf(k)+1).padStart(2,'0');
const label=(list,k)=>moods[styleFor(k).mood]+' '+number(list,k);

export class Fitting {
  constructor(owner){
    this.owner=owner;
    this.snd=owner.io.snd;
    this.world=owner.io.world();
    this.mode='joy';
    this.filters={motion:'',voice:''};
    this.token=0;
    this.heard=new Map();
    this.sync(owner.me);
  }
  sync(m){
    const k=motionKey(m), v=voiceKey(m);
    if(this.voice!==v)this.silence();
    if(this.motion!==k)this.reset();
    this.motion=k;this.voice=v;
  }
  silence(){
    this.token++;
    this.snd.calls?.stopPreview();
    this.lip=null;
    if(this.status)this.status.textContent='試聽';
    this.status=null;
  }
  get reach(){
    if(this.mode==='hop')return .73;
    if(this.mode==='spike'||this.mode==='block')return 1.30;
    return this.mode==='joy'?.30:0;
  }
  reset(){
    this.actor=null;
    this.card=null;
    this.paused=false;
    if(this.pauseButton)this.pauseButton.textContent='暫停';
  }
  tab(id){
    if(id===this.page)return;
    this.silence();this.reset();
    const W=this.world,w=W.hero;
    if(W.fittingAction===this){
      W.fittingAction=null;
      this.release(w);
    }
    this.page=id;
    if(id==='motion'||id==='voice'){
      W.fittingAction=this;
      this.attach(w);
    }
  }
  release(w){
    if(this.c===w.c&&this.idle){
      w.p.act=this.idle;
      w.a.card=null;
      w.c.fitY=null;
      this.world.rest(w,w.p.yaw);
    }
    this.c=this.idle=null;
  }
  attach(w){
    if(this.world.fittingAction!==this||!w||w.c===this.c)return;
    this.reset();
    this.c=w.c;
    this.idle=w.p.act;
  }
  step(dt,w,m){
    this.attach(w);
    const {a,c,p}=w;
    if(this.page==='voice'){
      a.update(m.t,dt,dt,m,m.ball);
      this.speak(c);
      return;
    }
    if(this.paused)return;
    const id=this.mode;
    if(id==='joy'||id==='sad'){
      if(!this.card||this.elapsed>=this.card.T){
        const k=this.motion, v=styleFor(k);
        const J=id==='joy'?cardOf(k+':'+SIGNATURE[k]):dance('me',10*v.a+v.b,'slip');
        const t0=m.t;
        this.elapsed=0;
        this.act={k:id,t0,err:id==='sad'};
        this.card={nm:id+':'+k,J,t0,T:J.T,at:null};
        a.placeFeet();
      }
      const t0=m.t-this.elapsed;
      this.card.t0=this.act.t0=t0;
      p.act=this.act;a.card=this.card;
      a.update(m.t,dt,dt,m,m.ball);
      this.elapsed+=dt;
    }else{
      if(!this.actor){
        p.act=this.idle;a.card=null;
        this.actor=new StudioPose(c,'me',true);
        this.actor.step(1/60,p);this.actor.play(id);
      }
      this.actor.step(dt,p);
    }
  }
  speak(c){
    const s=this.snd,lip=this.lip;
    if(!lip)return;
    if(!s.calls.preview){this.silence();return;}
    const frame=lip.frames[Math.floor((s.ctx.currentTime-lip.start)/.06)];
    if(!frame||!c.face)return;
    const f=c.face,active={...f.active};
    for(const name in active)if(MOUTH(name))delete active[name];
    const shapes=VIS[frame[0]]||VIS._,gain=.45+.75*frame[1];
    for(const [key,value]of Object.entries(shapes))active[key]=value*gain;
    c.fu.uMO.value=Math.min(1,Object.keys(shapes).length?gain:0);
    f.apply(active,f.gx,f.gy);
  }
  async listen(k,b){
    if(this.status===b&&this.snd.calls.preview){this.silence();return;}
    this.silence();
    const s=this.snd,id=this.token;
    this.status=b;
    if(!s.on){b.textContent='聲音已關';return;}
    b.textContent='載入中';
    try{
      s.start();
      await Promise.all([s.ctx.resume(),s.calls.load(k)]);
      if(id!==this.token||!b.isConnected)return;
      const rows=s.calls.castList?.get(k);
      const options=Object.keys(groups).filter(g=>rows?.[g]?.length);
      const n=this.heard.get(k)||0,group=options[n%options.length];
      const frames=group&&s.calls.audition(k,group);
      if(!frames)throw Error('missing voice');
      this.heard.set(k,n+1);
      this.lip={frames,start:s.ctx.currentTime};
      b.textContent='■ '+groups[group];
    }catch{
      if(id===this.token)b.textContent='重試';
    }
  }
  draw(B){
    const c=this.owner,mode=c.tab,voice=mode==='voice';
    const list=voice?voices:motions,selected=voice?this.voice:this.motion;
    const auto=naturalKey(c.me);
    const follow=!list.includes(c.me[mode]);
    this.silence();
    const bar=el('div','fitBar'), sub=el('div','fitHeading');
    const tip=el('small','',voice?'先試聽，再選用':'慶祝與失誤風格');
    sub.append(tip,el('strong','',label(list,selected)));
    const right=btn('fitAuto','隨個性',()=>{
      if(follow)return;
      const next={...c.me};delete next[mode];
      c.update(next);
    },follow);
    right.title='跟隨打法頁的個性 · '+label(list,auto);
    bar.append(sub,right);
    if(voice){
      const play=btn('fitPlay','試聽',()=>this.listen(selected,play));
      bar.append(play);
    }else{
      this.pauseButton=btn('fitPlay',this.paused?'繼續':'暫停',()=>{
        this.paused=!this.paused;this.pauseButton.textContent=this.paused?'繼續':'暫停';
      });
      bar.append(this.pauseButton);
    }
    B.append(bar);
    if(!voice){
      const rack=el('div','fitMoves');
      for(const [id,text]of moves){
        const b=btn('',text,()=>{
          this.mode=id;this.reset();this.snd.tap();this.world.cut=true;
          for(const q of rack.children)q.setAttribute('aria-pressed',String(q===b));
        },this.mode===id);
        b.dataset.move=id;rack.append(b);
      }
      B.append(rack);
    }
    const filter=el('select','fitSelect');
    filter.setAttribute('aria-label',voice?'聲線風格':'動作風格');
    filter.add(new Option('全部 '+list.length+' 種',''));
    for(const [id,name]of Object.entries(moods)){
      const n=list.filter(k=>styleFor(k).mood===id).length;
      if(n)filter.add(new Option(name+' · '+n,id));
    }
    filter.value=this.filters[mode];
    const guide=el('div','fitGuide');
    guide.append(el('b','',voice?'聲線與喜好':'個人習慣'),filter);
    const body=el('div','fitList');
    const render=()=>{
      this.filters[mode]=filter.value;
      body.replaceChildren();
      for(const k of list){
        const info=styleFor(k);
        if(filter.value&&info.mood!==filter.value)continue;
        const row=el('div','fitOpt');
        const choose=btn('fitChoose',null,()=>{
          if(!follow&&k===selected){if(!voice)this.reset();return;}
          c.set(mode,k);
        },!follow&&k===selected);
        choose.dataset.pick=k;
        const text=el('span');
        text.append(el('strong','',voice?info.temper:info.habit),el('small','',voice?info.hobby:info.temper));
        choose.append(el('b','',label(list,k)),text);
        row.append(choose);
        if(voice){
          const b=btn('fitAudition','試聽',()=>this.listen(k,b));
          b.setAttribute('aria-label','試聽 '+label(list,k));
          row.append(b);
        }
        body.append(row);
      }
    };
    filter.onchange=()=>{this.silence();render();};
    render();B.append(guide,body);
  }
}
