// node dev/play.mjs dev/extra/drill-sound.js 412 915
// Drill scores share a physical sound with the play that earned them.
// Let the actual input and ball clocks run. Count requests at the boundary
// with WebAudio, before any asynchronous asset loading or device mute.
for(const kind of ['set','serve','dig']) {
  const result=await p.evaluate(async kind=>{
    window.__hold=true;
    dev.save.d.tut=new Proxy({},{get:()=>1,set:()=>true});
    await dev.startDrill(kind);
    const {g,input:I,renderer:R,snd:S}=dev;
    const {dr:D,m}=g;
    const render=R.render,on=g.on;
    const methods=['tick','setT','spike','floor','bump','chain','stamp'];
    const original=Object.fromEntries(methods.map(k=>[k,S[k]]));
    let active=null,points=0,streak=0;
    const counts={},errors=[];
    const count=k=>counts[k]=(counts[k]||0)+1;
    g.on=function(e) {
      active=e;
      const key={recv:'bump',set:'setT',floor:'floor',serve:'spike'}[e.type];
      const check=key && !(e.type==='set' && e.k==='D');
      const n=counts[key]||0;
      try {on.call(this,e);}
      finally {active=null;}
      if(check && n+1!==counts[key])errors.push('missing or repeated '+key);
      if(e.type==='drill' && (e.k==='dug' || e.s>0)) {
        points++;
        streak=Math.max(streak,e.combo||0);
      }
    };
    for(const k of methods)S[k]=function(...args) {
      count(k);
      if(active?.type==='drill' && (active.k==='dug'||active.s>0))
        errors.push(active.k+' score played '+k);
      if(k==='setT' && active?.type==='set' && active.p.team===0 &&
          active.grade!=='a' && args[1]!==active.grade)errors.push('set grade lost');
      return original[k].apply(this,args);
    };
    R.render=()=>{};
    try {
      for(let n=0;n<60*210 && !D.over;n++) {
        I.x=I.y=0;
        if(kind==='serve' && D.at) {
          I.x=Math.max(-1,Math.min(1,D.at.x/4.2/1.12));
          I.y=Math.max(-1,Math.min(1,(-D.at.z-6)/3));
        } else if(kind==='set') {
          I.x=D.want==='L'?-1:D.want==='R'?1:0;
          I.y=D.want==='P'?-1:0;
        }
        if(m.state==='serveWait' && m.t-m.stT>.5)dev.press('hit');
        const b=m.beat;
        if(b && !b.done && m.realLeft(b)<=0 && (kind!=='dig'||D.score<10))
          dev.press(m.colour(b)==='b'?'tip':'hit');
        dev.step(1/60);
        if(n%240===0)await new Promise(r=>setTimeout(r,2));
      }
    } finally {
      R.render=render;
      Object.assign(S,original);
      g.on=on;
    }
    return {kind,score:D.score,finished:D.over,points,streak,counts,errors:errors.slice(0,5)};
  },kind);
  console.log(JSON.stringify(result));
  if(!result.finished || result.points<1 || (kind!=='serve' && result.streak<5) || result.errors.length)
    throw Error('Practice contacts failed for '+kind);
}
