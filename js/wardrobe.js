import { CATEGORIES, CUTS, DYES, PRINTS, SETS, THEMES, closet, fit, part, total } from './fashion.js';
import { changeFit, matchGear } from './accessories.js';
import { hanger } from './hangers.js';
import { PLAYERS } from './config.js';
import { StudioPose } from './studio-view.js';

const node=(tag,cls,...children)=>{
  const e=document.createElement(tag);if(cls)e.className=cls;
  e.append(...children.filter(n=>n!=null));return e;
};
const div=(c,...x)=>node('div',c,...x), b=x=>node('b','',x), sm=x=>node('small','',x);
function button(c,fn,...x){
  const e=node('button',c,...x);e.type='button';e.onclick=fn;return e;
}
const guid=n=>String(n+1).padStart(4,'0');
const paths={
  run:'M13 5a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0-3.8 0M5 12L7 8L13 8L17 13L21 12M13 8L10 14L15 16L13 22M10 14L6 19L2 16',
  play:'M6 4L20 12L6 20Z',
  pause:'M8 5V19M16 5V19',
  plus:'M17 17L22 22M9 11H15M12 8V14M21 11A9 9 0 1 0 3 11A9 9 0 1 0 21 11',
  minus:'M17 17L22 22M9 11H15M21 11A9 9 0 1 0 3 11A9 9 0 1 0 21 11',
  turn:'M4 6V11H9M4 11C5 3 20 1 21 11M20 18V13H15M20 13C19 21 4 23 3 13',
  heart:'M12 21C8 18 2 14 2 8A5 5 0 0 1 12 6A5 5 0 0 1 22 8C22 14 16 18 12 21Z',
  star:'M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z',
  shirt:'M8 3C9 7 15 7 16 3L22 6L20 11L17 10V21H7V10L4 11L2 6Z',
  saved:'M5 3H19V22L12 17L5 22Z',
  back:'M10 5L3 12L10 19M3 12H21',
  undo:'M3 4V10H9M3 10Q7 4 14 6C24 8 22 21 10 20Q6 20 4 17',
  reset:'M4 4H20V20H4ZM7 7H11V11H7ZM13 13H17V17H13Z',
  random:'M2 5H6Q8 5 10 8L15 17Q16 19 21 19M2 19H6Q8 19 10 16L15 7Q16 5 21 5M18 2L21 5L18 8M18 16L21 19L18 22'
};
function icon(k){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',paths[k]);svg.append(p);return svg;
}
export function wardrobe(t,exit){
  const {world:W,save,$,snd}=t.io;
  if(W.mode!=='walk'||!W.hero||W.view)return;
  W.stopGuide();W.keys={};W.stick.id=W.look.id=null;W.stick.x=W.stick.y=0;W.knob();
  W.mode='wardrobe';W.ui();W.rest(W.hero,W.hero.p.yaw);
  W.cut=true;W.dressTurn=.21;W.dressZoom=1;W.dressFocus=null;W.dressOffset=.211;
  const R=$('pro'), c=W.hero.c, box=closet(save), history=[];
  let a={...box.wear}, k='top', mode='cut', set='suggested', topic=-1, drag, enlarged=false;
  let fitting=false,confirm=null;
  const nav=div('wdNav'),bar=div('wdBar'),strip=div('wdStrip'),grid=div('wdGrid'),title=div('wdInfo');
  const orbit=div('wdOrbit'),top=div('wdTop'),toast=div('wdToast'),left=div('wdLeft'),right=div('wdRight');
  const body=div('wdBody',nav,title,bar,strip,grid),hud=div('wdStudio',orbit,top,left,right,toast);
  const hear=()=>snd.tap();
  const leave=apply=>{
    endMotion();
    if(apply){
      box.wear=a;t.S.closet=box;t.keep();
      snd.card(.5);
    }
    changeFit(c,apply?a:box.wear);
    clearTimeout(toast.timer);
    W.mode='walk';W.ui();W.calm=1.3;W.cut=true;
    R.className='hide';R.replaceChildren();W.dressOffset=null;
    if(exit)exit();
    else{t.banner();if(apply)t.toast(['已換上外出服']);}
  };
  function say(s){
    toast.textContent=s;toast.classList.toggle('on',!!s);
    clearTimeout(toast.timer);toast.timer=setTimeout(()=>toast.classList.remove('on'),2400);
  }
  function apply(look,preview=true){
    if(preview)history.push(a);
    if(history.length>60)history.shift();
    a=fit(look);changeFit(c,a,fitting);if(fitting)matchGear(c,t.pro.d.gear.worn);confirm=null;
  }
  function panel(tab){
    mode=tab;topic=-1;confirm=null;render();
  }
  function jump(category){
    k=category;mode=CUTS[k]?'cut':'single';topic=-1;enlarged=false;confirm=null;zoom();render();
    if(['hat','ear','glass'].includes(k)&&fitting)tryCourt(false);
  }
  function zoom(){
    const hh=PLAYERS.me.h;
    W.dressZoom=enlarged?({top:1.85,pants:1.55,band:1.76,shoe:3.45,sock:2.32,hat:2.72,glass:3.07,ear:3.07})[k]:1;
    W.dressFocus=enlarged?hh*({top:.691,pants:.416,band:.584,shoe:.098,sock:.197,hat:.883,glass:.892,ear:.892})[k]:null;
    mag.replaceChildren(icon(enlarged?'minus':'plus'),sm(enlarged?'全身':'放大'));
    mag.setAttribute('aria-label',enlarged?'全身':'放大');
  }
  function tryCourt(on){
    fitting=on;changeFit(c,a,on);if(on)matchGear(c,t.pro.d.gear.worn);court.classList.toggle('on',on);court.textContent=on?'回街上':'試上場';
    say(on?'上場摘帽、耳飾和墨鏡，職業賽換隊服':'城鎮外出造型');
  }
  function addLock(slot){
    box.looks[slot]={...a};confirm=null;render(true);say('已放進搭配 '+(slot+1)+'，按穿上儲存');
  }
  function toggleLike(){
    const list=box.liked[k],j=list.indexOf(a[k]);
    if(j>=0)list.splice(j,1);else list.push(a[k]);
    drawTitle();if(mode==='likes')render(true);
  }
  function choose(n){
    hear();apply({...a,[k]:n});drawTitle();
    for(const e of grid.querySelectorAll('[data-id]')){
      const ch=+e.dataset.id;
      e.classList.toggle('on',ch===n);e.setAttribute('aria-pressed',ch===n);
    }
    if(fitting&&['hat','glass','ear'].includes(k))tryCourt(false);
  }
  function drawTitle(){
    const n=a[k],d=a[k+'Dye'],o=part(k,n);
    const like=button('wdLike',toggleLike,icon('heart'));
    const liked=box.liked[k].includes(n);
    like.classList.toggle('on',liked);like.setAttribute('aria-pressed',liked);
    like.setAttribute('aria-label',liked?'取消收藏':'收藏單品');
    const sw=button('wdSwatch',()=>panel('dye'),div('wdDot'),sm(DYES[d][0]));
    sw.style.setProperty('--dye',DYES[d][1]);sw.setAttribute('aria-label','配色');
    title.replaceChildren(div('wdLabel',sm(CATEGORIES[k]+'　'+(CUTS[k]?'#'+guid(n)+' / '+total(k):(n+1)+' / '+total(k))),b(o.name)),like,sw);
    undo.disabled=history.length===0;
    if(['neat','goggle'].includes(c.look.style)&&k==='glass')title.firstChild.lastChild.textContent='這款髮型自帶眼鏡';
  }
  function textTab(s,on,fn){
    const e=button(on?'on':'',fn,s);e.setAttribute('aria-pressed',on);return e;
  }
  function thumb(id,name,tag){
    const e=button('wdPiece'+(a[k]===id?' on':''),()=>choose(id),hanger(k,id,a[k+'Dye']),b(name),tag?sm(tag):null);
    e.dataset.id=id;e.setAttribute('aria-pressed',id===a[k]);return e;
  }
  function theme(titles){
    const select=i=>{topic=i;render();};
    strip.append(textTab('全部',topic===-1,()=>select(-1)),...titles.map((s,i)=>textTab(s,topic===i,()=>select(i))));
  }
  function lookBtn(look){
    const sample=div('wdPair',hanger('top',look.top,look.topDye),hanger('pants',look.pants,look.pantsDye));
    const wear=button('wdTake',()=>{apply(look);render(true);say('已試穿，按穿上儲存');},sample);
    return wear;
  }
  function drawSets(){
    title.replaceChildren(div('wdLabel',sm('組合搭配'),b(set==='suggested'?'造型提案':'我的搭配　'+box.looks.filter(Boolean).length+' / 12')));
    bar.replaceChildren(...[['suggested','造型提案'],['mine','我的搭配']].map(([key,s])=>textTab(s,set===key,()=>{set=key;render()})));
    undo.disabled=!history.length;
    grid.classList.add('wdLooks');
    if(set==='suggested'){
      for(const [name,look] of SETS){
        const e=lookBtn(look);e.append(b(name));e.setAttribute('aria-label',name);grid.append(e)
      }
      return;
    }
    for(let i=0;i<box.looks.length;i++){
      const look=box.looks[i],slot=div('wdSlot');
      const e=look?lookBtn(look):button('wdBlank',()=>addLock(i),'＋');
      e.append(b((look?'搭配 ':'存入 ')+(i+1)));e.setAttribute('aria-label',(look?'搭配 ':'存入 ')+(i+1));slot.append(e);
      if(look){
        slot.append(button('wdReplace',()=>{
          if(confirm===i)addLock(i);else{confirm=i;render(true);}
        },confirm===i?'確定覆蓋？':'存入目前搭配'));
      }
      grid.append(slot);
    }
  }
  function drawLookup(){
    const inp=node('input','wdNumber');
    inp.type='text';inp.inputMode='numeric';inp.pattern='[0-9]*';inp.maxLength=4;
    inp.placeholder='1 – '+total(k);inp.setAttribute('aria-label',CATEGORIES[k]+'款號');
    const send=button('wdSearch',()=>{
      const n=Number(inp.value)-1;
      if(!Number.isInteger(n)||n<0||n>=total(k)){say('請輸入 1 到 '+total(k)+' 的款號');inp.select();return;}
      apply({...a,[k]:n});panel('print');
    },'試穿');
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();send.click()}};
    grid.append(div('wdLookUp',b('輸入'+CATEGORIES[k]+'款號'),div('',inp,send),sm('款號包含剪裁和圖案，配色可再選。')));
  }
  function render(keep=false){
    const y=keep?grid.scrollTop:0,scroll=nav.scrollLeft,sx=strip.scrollLeft;
    nav.replaceChildren(...Object.entries(CATEGORIES).map(([key,name])=>{
      const e=textTab(name,k===key&&mode!=='sets',()=>jump(key));e.dataset.part=key;return e;
    }));
    nav.scrollLeft=scroll;
    bar.replaceChildren();grid.replaceChildren();strip.replaceChildren();grid.className='wdGrid';
    const {cut,print}=part(k,a[k]);
    drawTitle();
    left.querySelector('.wdPack').classList.toggle('on',mode==='sets');
    const types=CUTS[k]?[['cut','剪裁'],['print','圖案'],['dye','配色'],['likes','收藏'],['number','款號']]:
      [['single','款式'],['dye','配色'],['likes','收藏']];
    for(const [key,name] of types){
      const e=textTab(name,mode===key,()=>panel(key));e.dataset.mode=key;bar.append(e);
    }
    if(mode==='sets')drawSets();
    else if(mode==='cut'){
      const cats=[...new Set(CUTS[k].map(row=>row[1]))];theme(cats);
      CUTS[k].forEach(([title,family],i)=>{
        if(topic===-1||family===cats[topic])grid.append(thumb(i*PRINTS.length+print,title,family));
      });
    }else if(mode==='print'){
      theme(THEMES);
      for(let i=0;i<PRINTS.length;i++)if(topic<0||Math.floor(i/8)===topic)grid.append(thumb(cut*PRINTS.length+i,PRINTS[i]));
    }else if(mode==='number')drawLookup();
    else if(mode==='dye'){
      grid.classList.add('wdDyes');
      DYES.forEach(([name,field,ink,rib],i)=>{
        const sw=button('wdChip'+(i===a[k+'Dye']?' on':''),()=>{apply({...a,[k+'Dye']:i});render(true);},div('wdFabric'),b(name));
        sw.style.setProperty('--dye',field);sw.style.setProperty('--thread',ink);sw.style.setProperty('--trim',rib);grid.append(sw)
      });
    }else if(mode==='likes'){
      const ids=box.liked[k];
      if(!ids.length)grid.append(div('wdEmpty',icon('heart'),sm('點選愛心收藏喜歡的'+CATEGORIES[k])));
      for(const id of ids)grid.append(thumb(id,part(k,id).name,CUTS[k]?'#'+guid(id):''));
    }else{
      for(let id=0;id<total(k);id++)grid.append(thumb(id,part(k,id).name));
    }
    strip.scrollLeft=sx;grid.scrollTop=y;
    if(!keep&&mode!=='sets'){
      const active=grid.querySelector('.on');if(active)grid.scrollTop=active.offsetTop-grid.clientHeight*.24;
    }
  }
  const rButton=(name,label,fn,other='')=>{
    const q=button('wdTool '+other,fn,icon(name),sm(label));q.setAttribute('aria-label',label);return q;
  };
  const undo=rButton('undo','還原',()=>{if(history.length){apply(history.pop(),false);render(true);}});
  const mag=rButton('plus','放大',()=>{enlarged=!enlarged;zoom();});
  const court=button('wdCourt',()=>tryCourt(!fitting),'試上場');
  const rotate=rButton('turn','轉身',()=>{W.dressTurn+=Math.PI*.5;});
  const packs=rButton('shirt','搭配',()=>{if(mode==='sets')jump(k);else{enlarged=false;zoom();panel('sets');}},'wdPack');
  const mix=rButton('random','隨配',()=>{
    // Leave face accessories untouched when only trying a new outfit.
    const rnd=n=>Math.floor(Math.random()*n);
    apply({...a,top:rnd(total('top')),pants:rnd(total('pants')),shoe:rnd(total('shoe')),
      topDye:rnd(DYES.length),pantsDye:rnd(DYES.length),shoeDye:rnd(DYES.length)});
    topic=-1;render();
  });
  const options=[['idle2','站姿'],['shift','換重心'],['run','跑步'],['hop','跳躍落地']];
  const moves=div('wdMoves');
  moves.hidden=true;moves.id='wdMoves';
  const motion=rButton('run','試動作',()=>showMoves(moves.hidden),'wdMotion');
  motion.setAttribute('aria-controls',moves.id);
  motion.setAttribute('aria-expanded','false');
  const pause=rButton('pause','暫停',()=>{
    if(!W.dressAction)return;
    W.dressAction.paused=!W.dressAction.paused;
    refreshPause();
  },'wdPause');
  pause.hidden=true;
  function refreshPause(){
    const hold=W.dressAction?.paused,label=hold?'繼續':'暫停';
    pause.hidden=!W.dressAction;
    pause.classList.toggle('on',!!hold);
    pause.replaceChildren(icon(hold?'play':'pause'),sm(label));
    pause.setAttribute('aria-label',label);
  }
  function endMotion(){
    if(W.dressAction){
      W.dressAction=null;
      W.rest(W.hero,W.hero.p.yaw);
    }
  }
  function setMotion(id,name){
    if(id==='idle2')endMotion();
    else{
      if(!W.dressAction){
        W.dressAction=new StudioPose(c,'me',true);
        W.dressAction.step(1/60,W.hero.p);
      }
      W.dressAction.play(id);
      W.dressAction.paused=false;
    }
    motion.querySelector('small').textContent=id==='idle2'?'試動作':id==='hop'?'落地':name;
    motion.setAttribute('aria-label',id==='idle2'?'試動作':'試動作，'+name);
    motion.classList.toggle('on',!!W.dressAction);
    refreshPause();showMoves(false);
  }
  function showMoves(show){
    moves.hidden=!show;
    motion.setAttribute('aria-expanded',show);
    if(!show)return;
    const current=W.dressAction?.move||'idle2';
    moves.replaceChildren(...options.map(([key,s])=>{
      const e=textTab(s,key===current,()=>setMotion(key,s));
      e.dataset.motion=key;return e;
    }));
  }
  hud.addEventListener('pointerdown',e=>{
    if(!moves.hidden&&!moves.contains(e.target)&&!motion.contains(e.target))showMoves(false);
  });
  body.addEventListener('pointerdown',()=>showMoves(false));
  left.append(packs,mix,undo,motion);right.append(mag,rotate,court,pause);
  hud.append(moves);
  top.append(button('wdExit',()=>leave(false),icon('back'),'返回'),b('外出衣櫥'),button('wdApply',()=>leave(true),'穿上'));
  orbit.onpointerdown=e=>{drag=[e.pointerId,W.io.at(e)[0],W.dressTurn];orbit.setPointerCapture?.(e.pointerId);};
  orbit.onpointermove=e=>{if(drag?.[0]===e.pointerId)W.dressTurn=drag[2]-(W.io.at(e)[0]-drag[1])*.016;};
  orbit.onpointerup=orbit.onpointercancel=()=>{drag=null;};
  R.className='wd';R.replaceChildren(hud,body);zoom();render();
}
