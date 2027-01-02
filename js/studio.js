import {TEAMS,PLAYERS} from './config.js';
import {face} from './faces.js';
import {defaultContour} from './looks.js';
import {CONTOURS,GROUPS,PALETTE,contourButtons,dialLimits,SUPPORT_NOTE,cleanEdit,savedEdit,saveEdit} from './sculpt.js';
import {StudioView,EXPRESSIONS,MOVES} from './studio-view.js';

const $=(el,q)=>el.querySelector(q);
const each=(el,q,f)=>el.querySelectorAll(q).forEach(f);
const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
const icons={
  back:'M20 12H4m8-8-8 8 8 8', down:'m5 9 7 7 7-7',
  check:'m4 12 5 5L20 6', close:'m5 5 14 14M5 19 19 5',
  before:'M4 5v7h7M4 12l4-4a7 7 0 1 1 0 10',
  after:'M20 5v7h-7m7 0-4-4a7 7 0 1 0 0 10',
  reset:'M4 4v6h6m-6 0a8.5 8.5 0 1 1 1 8',
  compare:'M12 3v18M8 5H3v14h5M16 5h5v14h-5',
  turn:'M7 8C4 9 2 10 2 12c0 3 5 5 10 5s10-2 10-5c0-2-2-3-5-4m-9 5 4 4-4 4',
  smile:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 5 8 0M8 9v1m8-1v1',
  motion:'M16 4a1.8 1.8 0 1 1 .01 0M5 11l3-4h5l4 5h4m-8-5-3 7 5 2 1 5M3 20l5-1 2-5',
  play:'M6 4v16l13-8z',pause:'M7 5v14m10-14v14',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  zoom:'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0M7 11h8m-4-4v8',
  unzoom:'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0M7 11h8'
};
const svg=id=>icon(icons[id]);
const button=(cls,name,text='')=>'<button class="st-'+cls+'" aria-label="'+name+'">'+svg(cls)+text+'</button>';
const btn=(el,cls,label)=>{
  const b=document.createElement('button');b.className='st-'+cls;b.textContent=label;el.append(b);return b;
};
const players=id=>[...new Set([...(id==='gale'?['me']:[]),...TEAMS[id].six,TEAMS[id].libero,...TEAMS[id].bench||[]])].filter(k=>PLAYERS[k]);
const same=(a,b)=>Object.keys(a).length===Object.keys(b).length && Object.keys(a).every(k=>a[k]===b[k]);
const initial='me';

export function studio(io){
  const {root,renderer,make,at,exit,change}=io;
  const el=id=>$(root,'.st-'+id);
  root.innerHTML='<div class="st-hero" aria-label="拖曳旋轉球員，雙指縮放"></div>'+
    '<header class="st-head">'+button('back','返回主畫面')+
    '<button class="st-who" aria-label="選擇球員" aria-haspopup="dialog"><b></b><span><small></small><strong></strong></span>'+svg('down')+'</button>'+
    '<button class="st-save">'+svg('check')+'儲存</button></header>'+
    '<div class="st-rails"><button class="st-mode"></button><button class="st-freeze"></button>'+
    button('zoom','拉近')+button('unzoom','拉遠')+'</div>'+
    '<div class="st-angles">'+svg('turn')+'<button>正面</button><button>斜側</button><button>側面</button><button>背面</button></div>'+
    '<section class="st-sheet"><nav aria-label="調整部位"></nav>'+
    '<div class="st-rows pg"></div><footer>'+button('before','復原')+button('after','重做')+
    button('reset','還原原始設定','還原')+button('compare','按住看原貌','按住看原貌')+'</footer></section>'+
    '<div class="st-status" role="status"></div><div class="st-loader hide"></div>'+
    '<div class="st-modal hide" role="dialog" aria-modal="true"></div>';
  const header=el('who'),rows=el('rows'),loader=el('loader'),save=el('save'),panel=el('sheet');
  const modal=el('modal'),status=el('status'),hero=el('hero'),compare=el('compare');
  const view=new StudioView(renderer,hero);
  let key=initial,team='gale',group=GROUPS[0],tab=0,original,edit={},past=[],future=[];
  let loading=false,saving=false,comparing=false,changeId=0,pending=false,sliding=false;
  let toast,prior,returnTo,expression=0,action=0,creating=false;
  const dirty=()=>!same(edit,original);
  const busy=()=>loading||saving;
  function tell(msg,ms=2400){
    clearTimeout(toast);
    status.textContent=msg;
    if(ms)toast=setTimeout(()=>status.textContent='',ms);
  }
  function update(){
    clean();
    const has=Object.keys(edit).length>0;
    root.classList.toggle('changed',dirty());
    save.disabled=!dirty()||busy();
    el('before').disabled=!past.length;
    el('after').disabled=!future.length;
    el('reset').disabled=!has;
    compare.disabled=!has;
    const caption=el('mode'),freeze=el('freeze');
    const mode=view.kit?MOVES[action]:EXPRESSIONS[expression];
    caption.innerHTML=svg(view.kit?'motion':'smile')+'<span>'+(view.kit&&!action?'試動作':mode[1])+'</span>';
    caption.setAttribute('aria-label',(view.kit?'試動作，':'試表情，')+mode[1]);
    freeze.innerHTML=svg(view.paused?'play':'pause');
    freeze.setAttribute('aria-label',view.paused?'繼續動作':'暫停動作');
    freeze.classList.toggle('hide',!view.kit);
    each(root,'[data-tab]',(b,i)=>b.setAttribute('aria-pressed',i===tab));
    each(rows,'input',input=>{
      const n=edit[input.name]||0;
      input.value=n;
      input.style.setProperty('--val',100*(n-input.min)/(input.max-input.min)+'%');
      const row=input.parentElement;
      $(row,'output').textContent=n>0?'+'+n:n;
      $(row,'.st-minus').disabled=n===+input.min;
      $(row,'.st-plus').disabled=n===+input.max;
    });
    each(rows,'[data-contour]',b=>b.setAttribute('aria-pressed',(edit.contour||0)===+b.dataset.contour));
    each(rows,'[data-colour]',b=>b.setAttribute('aria-pressed',(edit[b.dataset.colour]||0)===+b.dataset.n));
  }
  function clean(){edit=cleanEdit(edit);}
  const read=k=>k==='me'?cleanEdit(io.self().sculpt):savedEdit(k);
  function stage(next,from=edit){
    next=cleanEdit(next);
    if(!same(next,from)){
      past.push(from);
      if(past.length>80)past.shift();
      future=[];
    }
    edit=next;
    pending=true;update();
  }
  function flush(){
    if(view.c && pending){
      view.edit(comparing?{}:edit,sliding);
      pending=false;
    }
    if(!sliding)view.c?.finishFit();
  }
  function finish(){
    if(!sliding)return;
    sliding=false;
    stage(edit,prior);
  }
  function dial(id,label){
    const row=document.createElement('div');row.className='st-row';
    const rid='ed-'+id;
    row.innerHTML='<label for="'+rid+'">'+label+'</label>'+button('minus','減少'+label)+
      '<input id="'+rid+'" name="'+id+'" type="range" min="-100" max="100" step="1">'+
      button('plus','增加'+label)+'<output for="'+rid+'"></output>';
    rows.append(row);
    if(id==='tension'&&key==='me'){
      const note=document.createElement('p');
      note.className='gearNote';note.textContent=SUPPORT_NOTE;
      rows.append(note);
    }
    const input=$(row,'input');
    [input.min,input.max]=dialLimits(id);
    function focusPart(){
      if(!view.kit)return;
      const full=['waist','hips','projection','thigh','rebound'].includes(id);
      if(full!==view.frameEdit){view.frameEdit=full;view.zoom=1;}
    }
    input.onfocus=focusPart;
    input.oninput=()=>{
      focusPart();
      if(!sliding){prior=edit;sliding=true;}
      edit={...edit,[id]:input.valueAsNumber};
      pending=true; update();
    };
    input.onchange=input.onblur=input.onpointerup=input.onpointercancel=finish;
    for(const dir of [-1,1])$(row,dir<0?'.st-minus':'.st-plus').onclick=()=>{
      focusPart();finish();
      stage({...edit,[id]:(edit[id]||0)+dir});
    };
  }
  function swatches(id,label){
    const set=document.createElement('fieldset');
    set.innerHTML='<legend>'+label+'</legend><div></div>';
    rows.append(set);
    const list=$(set,'div');
    [['原色'],...PALETTE[id]].forEach(([name,base,mid],n)=>{
      const b=btn(list,'swatch',n?'':'原');
      b.setAttribute('aria-label',label+'／'+name);b.title=name;
      b.dataset.colour=id;b.dataset.n=n;
      if(n)b.style.setProperty('--chip',mid||base);
      b.onclick=()=>stage({...edit,[id]:n});
    });
  }
  function select(i){
    finish();
    const was=view.kit;
    group=GROUPS[tab=i];view.kit=group[0]==='kit';
    view.frameEdit=false;
    root.classList.toggle('st-kit',view.kit);
    if(was!==view.kit){
      action=0;
      view.move('idle2');
      if(view.actor)view.actor.expression=view.kit?'calm':EXPRESSIONS[expression][0];
      view.orbit(view.kit?.56:0);
    }
    rows.replaceChildren();
    rows.classList.toggle('st-colour',group[0]==='colour');
    rows.style.setProperty('--count',group[2].length);
    for(const [id,label] of group[2]){
      if(id==='contour'){
        const title=document.createElement('strong');
        title.className='contourTitle';
        const original=defaultContour(key);
        title.textContent=original?'胸型　原始為'+CONTOURS[original][0]+'型':'胸型';
        rows.append(title,contourButtons(edit.contour,n=>{
          finish();stage({...edit,contour:n});
          if(view.frameEdit){view.frameEdit=false;view.zoom=1;}
        }));
      }else (PALETTE[id]?swatches:dial)(id,label);
    }
    rows.scrollTop=0;
    update();
  }
  GROUPS.forEach(([id,label],i)=>{
    const b=btn($(panel,'nav'),'tab',label);
    b.dataset.tab=id;
    b.onclick=()=>select(i);
  });
  el('before').onclick=()=>{
    finish();if(!past.length)return;
    future.push(edit);edit=past.pop();pending=true;update();
  };
  el('after').onclick=()=>{
    finish();if(!future.length)return;
    past.push(edit);edit=future.pop();pending=true;update();
  };
  el('reset').onclick=()=>{finish();stage({});tell('已還原，可復原或儲存');};
  function compareTo(on){
    if(on===comparing || busy() || !view.c)return;
    if(on)finish();
    comparing=on;pending=true;
    compare.classList.toggle('is-down',on);
    root.classList.toggle('st-original',on);
  }
  compare.onpointerdown=e=>{
    compare.setPointerCapture(e.pointerId);compareTo(true);
  };
  compare.onlostpointercapture=compare.onpointerup=compare.onpointercancel=compare.onblur=()=>compareTo(false);
  compare.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();compareTo(true);}};
  compare.onkeyup=()=>compareTo(false);
  const angles=[0,.56,Math.PI/2,Math.PI];
  each(root,'.st-angles button',(b,i)=>b.onclick=()=>view.orbit(angles[i]));
  const zoom=n=>view.zoom=Math.min(1.75,Math.max(.62,n));
  el('zoom').onclick=()=>zoom(view.zoom*1.16);
  el('unzoom').onclick=()=>zoom(view.zoom/1.16);
  el('mode').onclick=()=>{
    if(!view.actor)return;
    if(view.kit){
      const box=openModal('試動作','st-actions');
      const choices=document.createElement('div');
      box.append(choices);
      MOVES.forEach(([id,label],i)=>{
        const option=btn(choices,'action',label);
        option.dataset.action=id;
        option.setAttribute('aria-pressed',action===i);
        option.onclick=()=>{
          action=i;
          view.move(id);
          view.actor.expression=id==='hop'?'smile':id==='idle2'||id==='bend'||id==='turn'?'calm':'focus';
          closeModal();
          update();
        };
      });
      return;
    }else{
      expression=(expression+1)%EXPRESSIONS.length;
      view.actor.expression=EXPRESSIONS[expression][0];
    }
    update();
  };
  el('freeze').onclick=()=>{view.paused=!view.paused;update();};
  const touches=new Map(),distance=()=>{
    const [[a,b],[x,y]]=[...touches.values()];return Math.hypot(a-x,b-y);
  };
  hero.onpointerdown=e=>{
    if(touches.size>=2)return;
    hero.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,at(e));
  };
  hero.onpointermove=e=>{
    if(!touches.has(e.pointerId))return;
    const [x,y]=at(e),[a,b]=touches.get(e.pointerId);
    const before=touches.size===2 && distance();
    touches.set(e.pointerId,[x,y]);
    if(before)zoom(view.zoom*distance()/before);
    else if(touches.size===1)view.turn(x-a,y-b);
  };
  hero.onlostpointercapture=hero.onpointercancel=hero.onpointerup=e=>touches.delete(e.pointerId);
  hero.onwheel=e=>{e.preventDefault();zoom(view.zoom*Math.exp(-.0012*e.deltaY));};
  hero.ondblclick=()=>{view.zoom=1;view.orbit(0);};
  function closeModal(){
    modal.classList.add('hide');modal.replaceChildren();
    each(root,':scope > *',e=>e.inert=false);
    returnTo?.focus({preventScroll:true});
  }
  function openModal(label,cls){
    if(modal.classList.contains('hide'))returnTo=document.activeElement;
    modal.ariaLabel=label;modal.className='st-modal';
    modal.innerHTML='<article class="'+cls+'"><h2>'+label+'</h2>'+button('close','取消')+'</article>';
    each(root,':scope > *',e=>e.inert=e!==modal);
    el('close').onclick=closeModal;el('close').focus();
    return $(modal,'article');
  }
  function choose(){
    if(creating || busy())return;
    let selected=team;
    const box=openModal('選擇球員','st-roster');
    box.insertAdjacentHTML('beforeend','<div class="st-list pg"><div class="st-teams"></div><div class="st-grid"></div></div>');
    function draw(){
      const grid=el('grid');
      grid.replaceChildren();
      each(box,'.st-team',b=>b.setAttribute('aria-pressed',b.dataset.team===selected));
      for(const k of players(selected)){
        const p=PLAYERS[k], b=btn(grid,'person','');
        b.dataset.key=k;b.setAttribute('aria-pressed',k===key);
        const num=document.createElement('b'),label=document.createElement('span');
        num.textContent=p.no;label.textContent=p.name;
        b.append(num,label);
        b.prepend(face(k));
        b.onclick=()=>{closeModal(); if(k!==key)guard(()=>load(k,selected));};
      }
    }
    for(const id in TEAMS){
      const t=TEAMS[id],b=btn(el('teams'),'team',t.short);
      b.title=t.name;b.dataset.team=id;b.style.setProperty('--club',t.col.acc);
      b.onclick=()=>{selected=id;draw();};
    }
    draw();
  }
  header.onclick=choose;
  async function store(){
    if(busy()||!view.c)return false;
    compareTo(false);finish();flush();
    saving=true;save.disabled=true;root.inert=true;
    try{
      let photo;
      if(Object.keys(edit).some(id=>!GROUPS.at(-1)[2].some(([k])=>k===id))){
        try{photo=await view.photo(make);}catch(e){console.warn('球員頭像',e);}
      }
      original=key==='me'?io.saveSelf(edit,photo):saveEdit(key,edit,photo);
      change(key,team);
      tell(PLAYERS[key].name+' ‧ 已儲存在此裝置');
      return true;
    }catch(e){
      console.warn(e);
      tell('無法儲存，請檢查瀏覽器的儲存權限或空間',5000);
      return false;
    }finally{
      root.inert=false;saving=false;update();
    }
  }
  save.onclick=store;
  function guard(fn){
    if(busy())return;
    compareTo(false);finish();
    if(!dirty()){fn();return;}
    const box=openModal('儲存變更？','st-guard');
    const msg=document.createElement('p');
    msg.textContent=PLAYERS[key].name+' 的外觀還沒儲存。';box.append(msg);
    const ignore=btn(box,'ignore','捨棄變更'),commit=btn(box,'commit','儲存');
    ignore.onclick=()=>{closeModal();fn();};
    commit.onclick=async()=>{closeModal();if(await store())fn();};
  }
  async function load(id,club){
    touches.clear();
    const n=++changeId;
    loading=true;comparing=false;pending=sliding=false;
    loader.classList.remove('hide');loader.textContent='球員準備中…';
    header.disabled=save.disabled=true;panel.inert=true;
    el('rails').inert=true;
    tell('');
    try{
      const c=await make(id,club);
      if(n!==changeId){c.free();return;}
      key=id;team=club;
      view.set(c,key,team);
      original=edit=read(key);
      past=[];future=[];action=expression=0;
      const p=PLAYERS[key];
      $(header,'strong').textContent=p.name;
      $(header,'small').textContent=(key==='me'?'我的球員':TEAMS[team].name)+' · '+p.pos;
      $(header,'b').textContent=String(p.no).padStart(2,'0');
      header.style.setProperty('--club',TEAMS[team].col.acc);
      view.orbit(view.kit?.56:0);view.zoom=1;
      loader.classList.add('hide');
      select(tab);
    }catch(e){
      if(n!==changeId)return;
      console.warn(e);
      loader.textContent='球員載入失敗';
      btn(loader,'retry','重試').onclick=()=>load(id,club);
    }finally{
      if(n===changeId){
        loading=false;header.disabled=creating;
        el('rails').inert=panel.inert=!view.c;
        update();
      }
    }
  }
  function leave(){
    if(saving)return;
    changeId++;
    view.free();touches.clear();tell('');
    exit();
  }
  el('back').onclick=()=>{if(loading||!view.c)leave();else guard(leave);};
  root.onkeydown=e=>{
    if(e.key!=='Escape')return;
    if(!modal.classList.contains('hide'))closeModal();
    else el('back').click();
  };
  return {
    get view(){return view;},
    open(fromCreator=false,section='face'){
      creating=fromCreator;
      root.classList.toggle('st-creating',creating);
      el('back').ariaLabel=creating?'返回創造球員':'返回主畫面';
      if(creating || !players(team).includes(key)){key='me';team='gale';}
      tab=GROUPS.findIndex(([id])=>id===section);
      view.kit=section==='kit';
      original=edit=read(key);
      view.area='';
      load(key,team);
      header.focus({preventScroll:true});
    },
    frame(dt,W,H){
      if(!modal.classList.contains('hide'))return;
      flush();
      view.frame(dt,W,H);
      each(root,'.st-angles button',(b,i)=>{
        const pressed=String(Math.cos(view.yaw-angles[i])>.984);
        if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);
      });
    }
  };
}
