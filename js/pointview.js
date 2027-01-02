// Post-match ball review. All positions come from PointBook. No live
// cameras, simulated player input or changes to the result screen.
import {zone,grid,locate} from './pointbook.js';
import {NET,HALF_L,HALF_W,ATTACK_LINE,BALL_R} from './config.js';
import {kmh} from './ricochet.js';
function el(tag,cls,...children){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  node.append(...children);return node;
}
const div=(cls,...content)=>el('div',cls,...content);
const btn=(cls,label,fn)=>{
  const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;
};
const aria=(node,value)=>node.setAttribute('aria-label',value);
const sides=['我方','對方'];
const score=r=>(r.set?'第 '+r.set+' 局　':'')+r.score.join(' – ');
const sideOf=r=>r.win===0?'我方得分':'對方得分';
const spot=(z)=>z?sides[z.side]+' '+z.id+' 區':'界外';
const last=a=>a[a.length-1];
const timeText=t=>t.toFixed(2)+' 秒';
const pc=v=>100*v+'%';
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));

export function reviewButton(host,book,tap){
  if(!book?.points.length)return;
  const b=btn('pvOpen','逐球回看',()=>{
    tap();openReview(host,book.points,tap);
  });
  b.append(el('span','','六區落點　›'));
  host.insertBefore(b,host.querySelector('.row:last-child'));
}

function openReview(host,list,tap){
  const dialog=el('dialog','pvDialog');
  aria(dialog,'本場逐球回看');
  const exit=btn('pvClose','返回',()=>{tap();dialog.close();});
  const head=div('pvHead',exit,el('h2','','逐球回看'),el('span','','全場 '+list.length+' 球'));
  const prev=btn('pvPrev','‹',()=>go(-1)),next=btn('pvNext','›',()=>go(1));
  aria(prev,'上一球');aria(next,'下一球');
  const pick=el('select','pvChoose');
  aria(pick,'選擇回合');
  const bar=div('pvBar',prev,pick,next);
  const name=el('b','pvWho'),point=el('span','pvPoint');
  const status=div('pvStatus',point,name);
  const court=div('pvCourt');
  const board=div('pvBoard');
  const timer=el('output','pvTime'),scrub=el('input','pvRange');
  scrub.type='range';scrub.min=0;scrub.step=1;aria(scrub,'回合進度，單位為毫秒');
  const play=btn('pvPlay','慢放',toggle),whole=btn('pvFull','整球',()=>{tap();stop();seek(r.start);start();});
  const ground=btn('pvLand','觸地',()=>{tap();stop();seek(r.floor.t);});
  aria(play,'慢放最後一拍');aria(whole,'從本球開頭播放');
  const controls=div('pvControl',play,whole,scrub,ground,timer);
  const numbers=div('pvNumbers');
  const total=grid(list),out=list.filter(q=>!q.floor.inn);
  const all=btn('pvAll','全部',()=>filter(null)),outs=btn('pvOut','界外 '+out.length,()=>filter('out'));
  outs.disabled=!out.length;
  const field=div('pvField');
  const tally=el('b','pvTally');
  const note=el('p','pvNote','點有數字的區域，挑出落在那裡的球。每區只算第一次落地。');
  const readout=div('pvReadout',el('h3','','六區落點'),tally,note,div('pvFilter',all,outs));
  const lower=div('pvLower',field,readout);
  const tiles=[];
  // From our own baseline. Their right is on the left of this diagram.
  for(const [side,order] of [[1,[1,6,5,2,3,4]],[0,[4,3,2,5,6,1]]]){
    for(const id of order){
      const count=total[side][id],z={side,id};
      const tile=btn('pvTile','',()=>filter(z));
      tile.dataset.zone=side+'-'+id;
      tile.disabled=!count;
      const weight=count/Math.max(1,...total[side]);
      tile.style.setProperty('--hot',String(weight));tile.classList.toggle('dark',side===0&&weight>.52);
      aria(tile,spot(z)+'，'+count+' 球');
      tile.append(el('small','',id+'區'),el('b','',count?String(count):'·'));
      field.append(tile);tiles.push({tile,z});
    }
  }
  const dot=el('i','pvMark');
  field.append(el('strong','pvFar','對方'),el('strong','pvNear','我方'),dot);
  board.append(court,controls);
  dialog.append(head,div('pvScroll',bar,status,board,numbers,lower));
  let subset=list,r=last(list),clock=0,raf=0,then=0,paint=null;
  const same=(a,b)=>a&&b&&a.side===b.side&&a.id===b.id;
  function filter(z,first=false){
    if(!first)tap();
    subset=!z?list:z==='out'?out:list.filter(q=>same(zone(q.floor),z));
    if(!subset.length)return;
    for(const q of tiles)q.tile.setAttribute('aria-pressed',same(z,q.z)?'true':'false');
    all.setAttribute('aria-pressed',z?'false':'true');
    outs.setAttribute('aria-pressed',z==='out'?'true':'false');
    tally.textContent=(z?(z==='out'?'界外':spot(z)):'全部')+'　'+subset.length+' 球';
    pick.replaceChildren(...subset.map(q=>{
      const option=el('option','','第 '+q.n+' 球　'+score(q)+'　'+q.label);
      option.value=q.n;return option;
    }));
    select(subset.includes(r)?r:last(subset));
  }
  function go(d){tap();select(subset[subset.indexOf(r)+d]);}
  pick.onchange=()=>{tap();select(subset.find(q=>q.n===Number(pick.value)));};
  function select(q){
    if(!q)return;
    stop();r=q;
    const z=zone(r.floor);
    prev.disabled=r===subset[0];next.disabled=r===last(subset);pick.value=String(r.n);
    point.textContent=sideOf(r)+' · '+spot(z);point.dataset.ours=r.win===0?'1':'0';
    const sequence=r.shot?[r.shot,...r.after]:r.after;
    name.replaceChildren();
    if(sequence.length)sequence.forEach((t,i)=>{
      if(i)name.append(' → ');
      name.append(el('span','pvActor',(t.name?t.name+' ':'')+t.kind));
    });
    else name.textContent='未擊中球';
    const speed=(label,v)=>div('pvMetric',el('small','',label),
      el('b','',Number.isFinite(v)?String(kmh(v)):'—'),el('span','','km/h'));
    numbers.replaceChildren(speed((r.shot?.kind||'擊球')+'初速',r.shot?.speed),
      speed('觸地前',r.floor.speed),speed('反彈初速',r.floor.bounce));
    dot.hidden=!z;
    if(z){
      dot.style.left=pc(clamp(.5+.5*r.floor.x/HALF_W,.02,.98));
      dot.style.top=pc(clamp(.5+.5*r.floor.z/HALF_L,.02,.98));
    }
    const mid=r.floor.t;
    scrub.max=Math.ceil(1000*(r.end-r.start));
    paint=fieldView(court,r);
    seek(mid);
  }
  function seek(t){
    clock=clamp(t,r.start,r.end);
    const delta=clock-r.start;
    scrub.value=Math.round(delta*1000);
    timer.value=timeText(delta);
    scrub.setAttribute('aria-valuetext',timer.value);
    paint(clock);
  }
  function tick(now){
    if(!dialog.open||!dialog.isConnected)return stop();
    const rate=clock<(r.shot?.t??r.floor.t)-.12 ? .95 : .28;
    if(!document.hidden)seek(clock+Math.min(80,now-then)*.001*rate);
    then=now;
    if(clock>=r.end-1e-6)return stop();
    raf=requestAnimationFrame(tick);
  }
  function start(){
    play.textContent='暫停';aria(play,'暫停回看');
    then=performance.now();raf=requestAnimationFrame(tick);
  }
  function stop(){
    if(raf)cancelAnimationFrame(raf);raf=0;
    play.textContent='慢放';aria(play,'慢放最後一拍');
  }
  function toggle(){
    tap();
    if(raf)return stop();
    if(clock>=r.end-1e-6||Math.abs(clock-r.floor.t)<1e-6)
      seek((r.shot?.t??Math.max(r.start,r.floor.t-1))-.14);
    start();
  }
  scrub.oninput=()=>{stop();seek(r.start+Number(scrub.value)/1000);};
  dialog.onclose=()=>{stop();dialog.remove();};
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.onkeyup=e=>e.stopPropagation();
  host.append(dialog);filter(null,true);dialog.showModal();
}

// Fixed net and floor scale for an entire point, including saves outside
// the court. The ball is enlarged, as in 同球比較. Never draw a path line.
function fieldView(view,r){
  const ball=el('i','pvBall'),shade=el('i','pvShadow'),pulse=el('i','pvPulse');
  const net=el('i','pvNet'),floor=el('i','pvGround');
  const caption=el('span','pvState'),phase=el('b','pvPhase');
  let extent=HALF_L+1,ceiling=4.7;
  for(const q of r.track){extent=Math.max(extent,Math.abs(q.z)+.85);ceiling=Math.max(ceiling,q.y+.6);}
  const x=z=>pc(.5-z/(2*extent));
  const h=y=>pc(.14+.68*y/ceiling);
  floor.style.left=x(HALF_L);floor.style.right=x(HALF_L);
  net.style.height=pc(.68*NET/ceiling);
  pulse.style.left=x(r.floor.z);
  const marks=[ATTACK_LINE,-ATTACK_LINE].map(p=>{
    const q=el('i','pvLine');q.style.left=x(p);return q;
  });
  view.replaceChildren(floor,net,...marks,shade,pulse,ball,
    div('pvLive',caption,phase),el('small','pvA','我方'),el('small','pvB','對方'));
  let lastText='';
  return t=>{
    const q=locate(r,t),elapsed=t-r.floor.t;
    ball.style.left=shade.style.left=x(q.z);
    ball.style.bottom=h(Math.max(0,q.y-BALL_R));
    shade.style.opacity=String(Math.max(.2,1-q.y/6));
    const a=clamp(elapsed/.18,0,1);
    pulse.style.opacity=elapsed<0?'0':String(1-.92*a);
    pulse.style.width=(10+40*a)+'px';
    ball.style.setProperty('--turn',(t-r.start)*640+'deg');
    const k=clamp(1-Math.abs(elapsed)/.038,0,1)*clamp((r.floor.speed||0)/23,.18,1);
    ball.style.setProperty('--press',k);
    let active=null;
    for(const touch of r.touches){if(touch.t>t+1e-6)break;active=touch;}
    const text=active?(active.name+' '+active.kind).trim():'拋球';
    if(text!==lastText)caption.textContent=lastText=text;
    phase.textContent=elapsed<-.002?'飛行':elapsed<.006?'首次觸地':'反彈';
  };
}
