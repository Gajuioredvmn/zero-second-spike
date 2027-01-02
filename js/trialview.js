// A repeatable split-screen. The two balls share a clock, net and scale.
import {trial,units,tests} from './trial.js';
import {NET,BALL_R} from './config.js';
import {ATTRS} from './pro.js';

function node(type,c,...children){
  const e=document.createElement(type);e.className=c;e.append(...children);return e;
}
function toggle(title,active,click){
  const btn=node('button','',title);btn.type='button';
  btn.setAttribute('aria-pressed',active?'true':'false');btn.onclick=click;return btn;
}
function court(a,b,stat){
  const hit=a.land,limit=Math.min(a.until,b.until,hit+.28);
  const x0=a.at(0).z,x1=Math.min(a.at(limit).z,b.at(limit).z);
  const x=z=>6+88*(x0-z)/(x0-x1);
  const level=y=>13+18*y;
  function track(q,name){
    const ball=node('i','trBall'),tag=node('span','trTag',name);
    const net=node('i','trNet'),mark=node('i','trFloor');
    net.style.left=x(0)+'%';net.style.height=level(NET)-13+'%';
    mark.style.left=x(q.at(q.land).z)+'%';
    const el=node('div','trLane',net,mark,tag,ball);
    el.setAttribute('aria-hidden','true');
    function draw(t){
      const pt=q.at(t);
      ball.style.left=x(pt.z)+'%';ball.style.bottom=level(pt.y-BALL_R)+'%';
      mark.classList.toggle('landed',t>=q.land);
      tag.textContent=name+' · '+(t>=q.land?'反彈':'飛行');
    }
    return {el,draw};
  }
  const first=track(a,'目前'),second=track(b,'模擬');
  const range=node('input','trScrub');range.type='range';range.min=0;range.max=Math.ceil(limit*1000);
  range.setAttribute('aria-label','擊球後經過的毫秒數');
  const time=node('output',''),play=node('button','','慢放'),reset=node('button','','觸地');
  const panel=node('div','trBoard',first.el,second.el,node('div','trActions',play,range,reset,time));
  panel.addEventListener('pause',()=>stop());
  let raf=0,last=0,clock=0;
  function seek(t){
    clock=Math.min(limit,t);range.value=Math.round(clock*1000);
    first.draw(clock);second.draw(clock);time.value=range.value+' ms';
  }
  function stop(){
    if(raf)cancelAnimationFrame(raf);raf=0;play.textContent='慢放';
  }
  const step=now=>{
    if(!panel.isConnected)return;
    if(!document.hidden)seek(clock+Math.min(80,now-last)*.00018);
    last=now;
    if(clock>=limit)stop();else raf=requestAnimationFrame(step);
  };
  play.onclick=()=>{
    if(raf)return stop();
    if(clock>=limit-1e-5||Math.abs(clock-hit)<1e-6)seek(0);
    last=performance.now();play.textContent='暫停';raf=requestAnimationFrame(step);
  };
  reset.onclick=()=>{stop();seek(hit);};
  range.oninput=()=>{stop();seek(Number(range.value)/1000);};
  seek(hit);
  panel.setAttribute('aria-label',(stat==='srv'?'跳發':'扣球')+'同步側視，球體放大示意');
  return panel;
}

export function compare(up,tap,perform){
  const root=node('section','cpTrial'),stats=node('div','trStats'),body=node('div','trBody');
  root.append(stats,body);
  const names={...ATTRS,sta:'耐力'};
  let stat='pow',inc=5,surface='hall',depth=6.3;
  const change=(f,focus)=>()=>{tap();f();draw();root.querySelector(focus+' [aria-pressed=true]')?.focus({preventScroll:true});};
  function draw(){
    const ball=['pow','srv'].includes(stat);
    const a=trial(up,stat,0,surface,depth),b=trial(up,stat,inc,surface,depth);
    const diff=b.rating-a.rating;
    const option=(group,text,active,f)=>toggle(text,active,change(f,'.'+group));
    stats.replaceChildren(...Object.entries(names).map(([k,n])=>option('trStats',n,k===stat,()=>{stat=k;})));
    const controls=node('div','trTools',node('b','',(stat==='sta'?'耐力加成':names[stat])+'　'+Number(a.rating.toFixed(1))+' → '+Number(b.rating.toFixed(1))),
      node('div','trSteps',...[1,5,10].map(n=>option('trSteps','+'+n,n===inc,()=>{inc=n;}))));
    const report=node('div','trReport');
    report.setAttribute('aria-live','polite');
    for(const n of ['測項','目前','模擬'])report.append(node('strong','',n));
    for(const [k,label,unit,digit,scale=1] of units[stat]){
      const fmt=v=>(v[k]*scale).toFixed(digit);
      report.append(node('span','',label,node('small','',unit)),node('b','',fmt(a)),node('b','',fmt(b)));
    }
    const widgets=[controls];
    if(ball)widgets.push(node('div','trSettings',
      node('div','trGround',...['hall','beach'].map((k,i)=>option('trGround',i?'沙地':'硬地',k===surface,()=>{surface=k;}))),
      node('div','trAim',...[4.2,6.3,8.2].map((n,i)=>option('trAim',['短','中','深'][i],n===depth,()=>{depth=n;})))),
      court(a,b,stat));
    widgets.push(report);
    if(perform){
      const demo=node('button','trDemo','兩組動作同步慢放',node('span','','看動作　›'));
      demo.type='button';demo.onclick=()=>{tap();root.querySelector('.trBoard')?.dispatchEvent(new Event('pause'));perform({key:stat,inc,surface,depth,up,title:names[stat]});};
      widgets.push(demo);
    }
    if(diff<inc-.0001)widgets.push(node('small','trCap','常態上限 120，本次只增加 '+Number(diff.toFixed(1))+' 點。'));
    widgets.push(node('small','',tests[stat]),node('small','',
      (ball?'雙球同步，側視圖放大球體。完美出手，無蓄力、攔網或風向變化。':'')+'以滿體力試算，不含默契加成，不扣成長點數。'));
    body.replaceChildren(...widgets);
  }
  draw();return root;
}
