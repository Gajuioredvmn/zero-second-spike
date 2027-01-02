// Last unsuccessful play only. A successful touch cancels an earlier
// scare, even when both touches occur in a single rendered frame.
export const faultNames = {
  timing:'起跳太早', swing:'揮空', late:'慢了一步', slip:'接球滑手',
  dive:'撲救落空', set:'舉球脫手', net:'掛網', out:'出界',
  block:'攔網碰出界', stuffed:'扣球被攔回', gap:'防守空檔', support:'隊友失分'
};
function mark(m,p,reason) {
  if(!p || !p.on)return;
  const side=Math.sign((m.ball.x-p.x)*p.s) || (p.d.lefty?-1:1);
  const incident={p,reason,side,t:m.t,rally:m.rally};
  m.incident=incident;
  p.recovery={reason,side,t:m.t,rally:m.rally};
}
export function noteFault(m,type,e) {
  const p=e.p||e.who;
  switch(type){
    case 'serveReady':case 'newRally':
      m.incident=m.loss=null;
      for(const q of m.players){q.recovery=null;q.err_=false;}
      return;
    case 'serve':case 'attack':case 'recv':case 'set':case 'joust':case 'netPush':
      m.incident=null;
      if(p)p.recovery=null;
      return;
    case 'early':
      if(e.whiff)mark(m,p,e.takeoff?'timing':e.beat==='hit'?'swing':e.beat==='set'?'set':'late');
      return;
    case 'late':
      if(!e.out)mark(m,p,e.beat==='hit'?'swing':e.beat==='set'?'set':'late');
      return;
    case 'miss':
      if(!p)return;
      if(p.act.style==='dive'||p.fell && p.down>m.t)mark(m,p,'dive');
      else if(m.incident?.p!==p)mark(m,p,'late');
      return;
    case 'shank':mark(m,p,e.slip?'set':'slip');return;
    case 'block':
      m.incident=null;
      if(e.result==='stuff')mark(m,e.hitter,'stuffed');
      else if(e.result==='side')mark(m,p,'block');
      return;
    case 'drop':
      if(m.incident?.p!==p)mark(m,p,e.timing?'timing':e.swung?'swing':'late');
  }
}
export function lossAt(m,win,why,info) {
  const lost=p=>p?.on && p.team!==win && !p.ghost;
  const take=m.incident;
  let p,reason;
  // A late dive behind the block does not transfer the last touch.
  if(why==='tool' && m.offBlock && lost(m.lastTouch)){p=m.lastTouch;reason='block';}
  else if(take && take.rally===m.rally && lost(take.p))({p,reason}=take);
  else if(why==='tool' && lost(m.lastTouch)){p=m.lastTouch;reason='block';}
  else if(why==='stuff' && lost(info?.p)){p=info.p;reason='stuffed';}
  else if((why==='net'||why==='out') && lost(m.lastTouch)){
    p=m.lastTouch;reason=why;
  }else if(lost(m.dig?.b?.p) && !m.dig.out) {
    p=m.dig.b.p;reason=p.act.style==='dive'?'dive':'late';
  }else{
    // A clean winner into a seam has no guilty hand. The player nearest
    // the landing spot looks back, the rest look to their teammate.
    const d=q=>Math.hypot(q.x-m.ball.x,q.z-m.ball.z);
    p=m.players.filter(lost).sort((a,b)=>d(a)-d(b))[0];
    reason='gap';
  }
  return m.loss={p,reason,rally:m.rally,t:m.t};
}
