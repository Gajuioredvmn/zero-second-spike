// Portrait tools shared by first sign-up and the career dressing room.
import { HAIRS, SKINS, EYES, BANDS } from './career.js';
import { partIcon } from './feature-icons.js';
import { designs, selected, chinTips, faceCount, numberCode } from './designs.js';
import { PALETTE } from './sculpt.js';
import { PARTS, LABEL, lookCode, readLook, editGroup, applyLook, labelOf, rollLook, faceNumber, pickNose } from './appearance.js';

const icons={
  undo:'M9 4 3 10l6 6 M4 10h9c6 0 8 4 8 10',
  redo:'m15 4 6 6-6 6 M20 10h-9c-6 0-8 4-8 10',
  out:'M4 10a6.6 6.6 0 1 0 13.2 0A6.6 6.6 0 1 0 4 10m12 5 5 6M8 10h5',
  in:'M4 10a6.6 6.6 0 1 0 13.2 0A6.6 6.6 0 1 0 4 10m12 5 5 6M8 10h5m-2.5-2.5v5',
  save:'M6 3h12v18l-6-4-6 4z',
  open:'M5 11h14v10H5z M9 11V8a5 5 0 0 1 10 0 M12 15v2',
  lock:'M5 11h14v10H5z M7 11V8a5 5 0 0 1 10 0v3 M12 15v2',
  dice:'M8 2 22 8l-6 14L2 16z M9 7h.2m2.7 5h.2m2.7 5h.2m1.5-7.4h.2m-9.4 4.6h.2',
  copy:'M8 8h12v13H8z M4 16V3h11', close:'M5 5l14 14M5 19 19 5',
  tiles:'M3 3h7v7H3zM3 14h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7z',
  spin:'M16 4l4 4-4 4m4-4H9a6 6 0 1 0 0 12h6',
  tune:'M3 7h8m5 0h5M3 17h4m5 0h9M11 4h5v6h-5zM7 14h5v6H7z',
  eye:'M2 12Q12-2 22 12 12 26 2 12M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  del:'M3 6h18M9 3h6M6 6l1 15h10l1-15M10 10v7m4-7v7'
};
const icon=id=>{
  const u='http://www.w3.org/2000/svg',svg=document.createElementNS(u,'svg'),p=document.createElementNS(u,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  p.setAttribute('d',icons[id]);svg.append(p);return svg;
};
const el=(tag,cls,...kids)=>{const e=document.createElement(tag); if(cls)e.className=cls; e.append(...kids);return e;};
const row=(cls,...a)=>el('div',cls,...a);
const btn=(cls,name,click,id,text=true)=>{
  const e=el('button',cls);e.type='button';e.setAttribute('aria-label',name);
  if(id)e.append(icon(id));if(text)e.append(name);e.onclick=click;return e;
};
const tool=(id,name,fn)=>btn('acTool',name,fn,id,false);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const storage='zerospike.portraits.v1';
const poses=[['正面',0],['斜側',.68],['側面',1.57],['背面',Math.PI]];
const slotList=()=>{
  try{
    const list=JSON.parse(localStorage.getItem(storage));
    if(Array.isArray(list))return list.filter(a=>readLook(a?.code)).slice(0,8);
  }catch{}
  return [];
};

export function note(c,text) {
  const root=c.io.$('make');root.querySelector('.acNote')?.remove();
  const e=el('output','acNote',text);e.role='status';root.append(e);
  setTimeout(()=>e.remove(),2200);
}
function sheet(c,title){
  const root=c.io.$('make'),mask=row('acVeil'),pane=row('acSheet'),body=row('acScroll');
  const back=()=>{mask.remove();c.io.snd.tap();};
  mask.onpointerdown=e=>{if(e.target===mask)back();};
  mask.onkeydown=e=>{if(e.key==='Escape')back();e.stopPropagation();};
  pane.setAttribute('role','dialog');pane.setAttribute('aria-label',title);
  pane.append(row('acSheetTop',el('h3','',title),tool('close','關閉',back)),body);
  mask.append(pane);root.append(mask);
  return {body,back};
}

function choices(c,id,all=false){
  const g=row('mkF'+(all?' acGrid':'')),sel=selected(c.me,id);
  designs[id].forEach(({title,i},order)=>{
    const b=btn(sel===i?'on':'',title,()=>{
      if(id==='hair')c.set('style',i);
      else if(id==='nose')c.update(pickNose(c.me,i));
      else c.update(editGroup(c.me,id,i,c.me.parts?.[id]?.[1]||100));
      if(all&&b.isConnected)c.draw(true);
    },null,false);
    b.dataset.source=i;b.setAttribute('aria-pressed',i===sel);
    b.append(partIcon(id,i),el('small','',title));
    if(all)b.append(el('span','acNo',String(order+1).padStart(2,'0')));
    g.append(b);
  });
  return g;
}
function catalog(c,id,title){
  const {body}=sheet(c,title+'選單');
  const grid=choices(c,id,true),search=el('input','acSearch'),no=el('p','acEmpty','沒有相符的款式');
  Object.assign(search,{type:'search',placeholder:'找名稱或款式編號',autocomplete:'off',enterKeyHint:'search'});
  search.setAttribute('aria-label','找造型');
  no.hidden=true;
  const tags=row('acFilters');
  const groups=id==='hair'?['短髮','丸子','馬尾','長髮','辮','髮帶','夾','束']:id==='nose'?['自然','秀窄','柔圓','直樑']:[...new Set(designs[id].map(q=>q.title.split(' ')[0]))];
  for(const text of ['全部',...groups])tags.append(btn('',text,()=>{
    search.value=text==='全部'?'':text;search.oninput();
  }));
  search.oninput=()=>{
    const term=search.value.trim();
    let n=0;
    [...grid.children].forEach((b,j)=>{
      b.hidden=!!term&&!(+term===j+1||designs[id][j].title.includes(term));
      if(!b.hidden)n++;
    });
    for(const b of tags.children)b.setAttribute('aria-pressed',b.textContent===(term||'全部'));
    no.hidden=n>0;body.scrollTop=0;
  };
  body.append(search,tags,grid,no);search.oninput();
}
function roll(c){
  const seed=numberCode(1+Math.floor(Math.random()*faceCount));
  if(PARTS.every(([id])=>c.locked[id]))return note(c,'全部已鎖定，請先開啟一個部位');
  c.io.snd.card(.6);c.update(rollLook(c.me,seed,c.locked));
  const locks=Object.values(c.locked).filter(Boolean).length;
  note(c,locks?'保留 '+locks+' 個部位':'五官編號 '+seed);
}
function library(c){
  const {body}=sheet(c,'造型庫');
  const code=lookCode(c.me),text=el('textarea','acCode'),seed=el('input','acSeed'),message=el('p','acMessage');
  Object.assign(text,{readOnly:true,rows:code.length>52?4:code.length>28?3:2,value:code,spellcheck:false});text.setAttribute('aria-label','目前造型碼');
  text.onfocus=text.onclick=()=>text.select();
  const copy=btn('acAlt','複製',async()=>{
    try{await navigator.clipboard.writeText(code);message.textContent='已複製造型碼';}
    catch{text.focus();text.select();message.textContent=document.execCommand('copy')?'已複製造型碼':'請長按已選取的文字複製';}
  },'copy');
  Object.assign(seed,{type:'text',maxLength:240,autocapitalize:'off',autocomplete:'off',spellcheck:false,placeholder:'輸入 F 編號、舊種子或貼上造型碼',enterKeyHint:'done'});
  seed.setAttribute('aria-label','種子或造型碼');
  const apply=()=>{
    const a=readLook(seed.value,c.me);
    if(!a){message.textContent='請確認數字長度或造型碼是否完整';seed.setAttribute('aria-invalid','true');return;}
    c.update(applyLook(c.me,a));note(c,'已套用造型，可按復原');
  };
  seed.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)apply();};
  seed.oninput=()=>{message.textContent='';seed.removeAttribute('aria-invalid');};
  const slots=row('acSlots'),save=btn('acAlt','收藏這款',async()=>{
    if(slotList().some(s=>s.code===code))return note(c,'這款已收藏');
    if(slotList().length>=8)return note(c,'已收藏 8 款，請先移除一款');
    save.disabled=true;
    try{
      const image=await c.thumbnail();
      if(!body.isConnected||lookCode(c.me)!==code)return;
      const a=slotList();
      a.unshift({code,image});seed.removeAttribute('aria-invalid');message.textContent='';write(a);
    }catch{note(c,'造型還在載入，請稍候');}
    finally{save.disabled=false;}
  },'save');
  const count=el('b','');
  function write(items){
    try{localStorage.setItem(storage,JSON.stringify(items));draw();}
    catch{note(c,'儲存空間不足，請複製造型碼');}
  }
  function draw(){
    slots.replaceChildren();
    const list=slotList();count.textContent='我的收藏　'+list.length+' / 8';
    for(const item of list){
      const a=readLook(item.code),name=labelOf(a);
      const tile=btn('acSlot'+(code===item.code?' same':''),name,()=>{c.update(applyLook(c.me,a));note(c,'已套用收藏');},null,false);
      if(typeof item.image==='string'&&/^data:image\/jpeg;base64,/.test(item.image)){
        const thumb=el('img');thumb.src=item.image;thumb.alt='';tile.append(thumb);
      }else tile.append(partIcon('face',a.face));
      tile.append(el('small','',name));
      const del=tool('del','移除收藏',()=>{
        if(del.dataset.armed==='1'){write(slotList().filter(a=>a.code!==item.code));return;}
        del.dataset.armed='1';del.textContent='確定';
        setTimeout(()=>{del.dataset.armed='';del.replaceChildren(icon('del'));},3300);
      });
      slots.append(row('acTile',tile,del));
    }
    if(!list.length)slots.append(el('p','acEmpty','收藏後，可以隨時換回喜歡的臉和髮型。'));
  }
  message.setAttribute('role','status');
  const serial=faceNumber(c.me);
  body.append(el('h4','','目前造型碼'),row('acPair',text,copy),el('h4','',serial?'五官編號　'+serial:'試用其他造型'),row('acPair',seed,btn('acHot','套用',apply)),message,
    el('p','acInfo','F0000000001 至 F1143550272 只換輪廓和五官。造型碼和舊版 1–9 位數種子包含髮型、配色和細節。'),
    row('acLine',count,save),slots);
  draw();
}

function zoom(c,delta){
  const w=c.io.world();
  w.fitZoom=clamp((w.fitZoom||1)+delta,.82,1.54);
}
export function tools(c,top,root){
  const W=c.io.world(),tab=c.tab,show=['face','hair','body','motion','voice'].includes(tab);
  const right=row('acControls',btn('acBook','造型庫',()=>library(c),'save'),btn('mkD','隨機',()=>roll(c),'dice'));
  if(tab!=='motion'&&tab!=='voice')top.append(right);
  const orbit=row('acOrbit');
  const prev=c.prevBtn=tool('undo','復原',()=>c.travel(-1)),next=c.nextBtn=tool('redo','重做',()=>c.travel(1));
  orbit.append(row('acHistory',prev,next));c.historyState();
  if(show){
    const buttons=row('acAngles');
    const light=()=>{
      const a=Math.abs(Math.atan2(Math.sin(W.fitYaw||0),Math.cos(W.fitYaw||0)));
      [...buttons.children].slice(1).forEach((b,i)=>b.classList.toggle('on',Math.abs(a-poses[i][1])<.19));
    };
    buttons.append(tool('spin','轉到另一側',()=>{W.fitYaw=W.fitYaw?-W.fitYaw:-.68;light();}));
    for(const [n,yaw] of poses)buttons.append(btn('',n,()=>{W.fitYaw=yaw;light();}));
    light();
    const plus=tool('in','放大',()=>zoom(c,.18)),minus=tool('out','縮小',()=>zoom(c,-.18));
    const check=tool('eye','按住比較原本造型',()=>{});
    check.onpointerdown=e=>{check.setPointerCapture(e.pointerId);c.compare(true);};
    check.onlostpointercapture=check.onpointerup=check.onpointercancel=()=>c.compare(false);
    orbit.append(row('acZoom',plus,minus,check),buttons);
    const touches=new Map();let drag,initial;
    const gap=()=>{const [a,b]=touches.values();return Math.hypot(a[0]-b[0],a[1]-b[1]);};
    orbit.onpointerdown=e=>{
      if(e.target.closest('button')||touches.size>=2)return;
      orbit.setPointerCapture(e.pointerId);
      const xy=W.io.at(e);touches.set(e.pointerId,xy);
      drag=[xy[0],W.fitYaw];if(touches.size===2)initial=[gap(),W.fitZoom];
    };
    orbit.onpointermove=e=>{
      if(!touches.has(e.pointerId))return;
      const xy=W.io.at(e);touches.set(e.pointerId,xy);
      if(touches.size===2)W.fitZoom=clamp(initial[1]+(gap()-initial[0])*.004,.82,1.54);
      else{W.fitYaw=drag[1]-(xy[0]-drag[0])*.013;light();}
    };
    orbit.onpointercancel=orbit.onpointerup=e=>{
      if(touches.delete(e.pointerId)&&touches.size===1)drag=[touches.values().next().value[0],W.fitYaw];
    };
  }
  root.append(orbit);
}


export function slider(c,parent,k,title,value,change,min=-100,max=100,suffix=''){
  const s=el('input'),v=el('output'),reset=btn('acZero','還原'+title,()=>{
    s.value=k==='mix'?100:0;s.oninput();s.onchange();
  });
  Object.assign(s,{type:'range',value,min,max,step:1});s.value=value;
  s.dataset.knob=k;
  s.setAttribute('aria-label',title);
  const update=()=>{v.textContent=(+s.value>0&&min<0?'+':'')+s.value+suffix;s.style.setProperty('--pct',(s.value-min)/(max-min)*100+'%');};
  s.oninput=()=>{change(+s.value);update();};
  s.onchange=()=>c.finish();
  reset.replaceChildren(v);update();
  parent.append(row('acKnob',el('span','',title),s,reset));
}
function swatches(c,B,key,n,src){
  const to=key+'Tone',other=PALETTE[to]||[],index=c.me.sculpt?.[to]||0;
  const box=row('mkC'),chip=(label,ramp,on,fn)=>{
    const b=btn(on?'on':'',label,fn,null,false);
    b.setAttribute('aria-pressed',on);
    b.style.background=Array.isArray(ramp)?(key==='eye'?`radial-gradient(circle at 50% 62%,${ramp[2]} 0 18%,${ramp[1]} 19% 52%,${ramp[0]} 53%)`:`linear-gradient(140deg,${ramp[2]} 0 16%,${ramp[1]} 17% 56%,${ramp[0]} 57%)`):ramp;
    box.append(b);
  };
  src.forEach((r,i)=>chip(n+(i+1),r,!index&&c.me[key]===i,()=>c.set(key,i)));
  other.forEach(([label,...r],i)=>chip(label,r.length===1?r[0]:r,index===i+1,()=>{c.dial(to,i+1);c.finish();c.draw(true);}));
  B.append(el('h4','',n),box);
}
export function personalize(c,P,B){
  const hair=c.tab==='hair',id=hair?'hair':c.part,[,name,keys]=PARTS.find(x=>x[0]===id);
  if(!hair){
    const nav=row('acTabs');
    for(const [k,n] of PARTS.slice(0,-1)){
      const b=btn(k===id?'on':'',n,()=>{c.part=k;c.draw();});
      b.dataset.part=k;b.setAttribute('aria-pressed',k===id);nav.append(b);
    }
    P.insertBefore(nav,B);
  }
  const m=c.me,tools=row('acLine'),lock=btn('acPin',c.locked[id]?'已鎖定':'鎖定',()=>{
    c.locked[id]=!c.locked[id];c.draw(true);
    note(c,c.locked[id]?'隨機時保留'+name:'解除鎖定');
  },c.locked[id]?'lock':'open');
  lock.setAttribute('aria-pressed',!!c.locked[id]);
  const clear=btn('acClear','重設',()=>{
    const e={...m.sculpt},p={...m.parts};
    for(const k of keys) delete e[k];
    delete p[id];
    const a=id==='face'?editGroup({...m,sculpt:e,parts:p},'face',c.original.face):{...m,sculpt:e,parts:p};
    if(!c.original.parts?.[id]&&['mouth','eyes','nose','brows'].includes(id)&&c.original.face!==m.face)p[id]=[c.original.face,100];
    const fields=hair?['style','band','hair']:id==='colour'?['skin','eye']:id==='face'?['face']:[];
    for(const k of fields)a[k]=c.original[k];if(c.original.parts?.[id])a.parts[id]=c.original.parts[id];
    for(const k of keys) if(c.original.sculpt?.[k])a.sculpt[k]=c.original.sculpt[k];
    c.update(a);
  });
  const hasGrid=!['detail','colour'].includes(id);
  if(hasGrid)tools.append(btn('acShow','全部 '+designs[id].length,()=>catalog(c,id,name),'tiles'));
  else tools.append(el('b','',name));
  tools.append(lock,clear,btn('mkFine','精修',()=>{c.io.snd.tap();c.io.studio(hair?'colour':id==='nose'?'mouth':id);},'tune'));
  B.append(tools);
  if(hasGrid){
    const g=choices(c,id);B.append(g);
    requestAnimationFrame(()=>{const on=g.querySelector('.on');if(on&&g.isConnected)g.scrollLeft=on.offsetLeft-g.offsetLeft-(g.clientWidth-on.clientWidth)*.5;});
    if(id==='face'){
      const bar=row('acFilters acChins');
      for(const [title,w] of chinTips){
        const b=btn('',title,()=>{c.dial('tipW',w);c.finish();c.draw(true);});
        b.setAttribute('aria-label','下巴'+title);b.setAttribute('aria-pressed',m.sculpt?.tipW===w);
        bar.append(b);
      }
      B.append(bar);
    }else if(!hair&&id!=='nose'){
      const i=selected(m,id);
      if(m.parts?.[id]&&i!==(m.parts[id][2]??m.face)){
        slider(c,B,'mix',name+'混合',m.parts[id][1],v=>{c.me=editGroup(m,id,i,v);c.fit(true);},0,100,'%');
      }else B.append(el('p','acHelp','選擇其他款式，可微調'+name+'。'));
    }
  }
  if(hair)swatches(c,B,'hair','髮色',HAIRS);
  if(id==='colour')swatches(c,B,'skin','膚色',SKINS);
  for(const k of keys){
    if(k==='eyeTone')swatches(c,B,'eye','瞳色',EYES);
    if(!PALETTE[k])slider(c,B,k,LABEL.get(k),m.sculpt?.[k]||0,v=>c.dial(k,v),k==='freckles'?0:-100);
  }
  if(hair)swatches(c,B,'band','髮圈和配件',BANDS);
}
