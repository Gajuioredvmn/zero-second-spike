import {Board} from './squad.js';
import {TEAMS} from './config.js';
import {formats,formatOf,deciding,nextFormat,sides,setLabel,resultLine} from './series.js';

const el=(tag,c,label)=>{
  const e=document.createElement(tag);e.className=c;
  if(label!=null)e.textContent=label;
  return e;
};
export function pickFormat(b,save,tap){
  const draw=()=>b.textContent=formats[formatOf(save.d.best)]+' ↻';
  b.onclick=()=>{tap();save.d.best=nextFormat(save.d.best);draw();save.put();};
  draw();
}
export function showEnds(g,animate){
  const s=g.series,score=document.getElementById('score');
  if(!s){score.removeAttribute('data-set');return;}
  const side=sides(s,g.m.score);
  score.dataset.set=(side?'Ｂ':'Ａ')+'　'+setLabel(s);
  if(side===g.endSide)return;
  g.endSide=side;
  // Keep touch coordinates facing into the court. Turning the hall around
  // the net shows the windows and spectators at the opposite end.
  g.arena.bowl.rotation.y=side*Math.PI;
  g.arena.series=s;
  g.arena.setScore(g.m.score,g.m.serving);
  if(animate){
    const banner=el('div','endBanner','決勝局　交換場地');
    score.parentElement.append(banner);
    banner.onanimationend=()=>banner.remove();
    g.fx.flash=.45;
  }
}
export function interval(g,{root,squad,save,snd,toStage,next,leave}){
  const s=g.series,final=deciding(s);
  const wrap=el('div','interval'),ctr=el('div','interSheet');
  const title=el('header','interMatch'),points=el('div','interGames',resultLine(s));
  const n=s.sets.length+1;
  title.append(el('b','',TEAMS.gale.short),el('span','',s.tally.join(' – ')),el('b','',TEAMS[g.away].short));
  const serve=(final?s.toss:s.first^(s.sets.length%2))?'對手先發球':'我方先發球';
  const rule=el('div','interRule',(final?'決勝局 15 分　8 分換場':'第 '+n+' 局　25 分')+'　'+serve);
  const note=el('p','interTip','拖曳或點兩人換位，局間調度不扣換人次數');
  const ops=el('div','interNav'),actions=[];
  const action=(t,cb,alt)=>{
    const b=el('button',alt?'secondary':'',t);b.onclick=cb;ops.append(b);actions.push(b);return b;
  };
  const store=()=>{
    s.six=[...board.six];s.turn=(7-board.slots[0])%6;
    const ok=save.put();
    if(!ok)note.textContent='儲存空間不足。請先繼續比賽，暫時無法存檔。';
    return ok;
  };
  const board=new Board({six:s.six,slots:s.six.map((_,i)=>(i+6-s.turn)%6+1),
    off:squad.off(s.six),form:squad.form,sta:k=>s.sta[k]??1,free:true,
    at:toStage,tick:()=>snd.tap(),snd:()=>snd.card(.7),change:store});
  action('存檔離場',()=>{if(store()){snd.tap();wrap.remove();leave();}},true);
  action('輪轉',()=>board.turn(),true);
  action(final?'決勝局':'換場開打',()=>{
    for(const b of actions)b.disabled=true;
    store();snd.go();next();
  });
  ctr.append(title,points,rule,board.el,note,ops);wrap.append(ctr);root.replaceChildren(wrap);
  root.scrollTop=0;store();
}
