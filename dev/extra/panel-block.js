// node dev/play.mjs dev/extra/panel-block.js 412 915
// A block and an attack in the same simulator tick must not shorten the
// panel. A late callback must not read a ball that landed or changed flight.
await p.evaluate(async()=>{
  window.__hold=true;
  dev.save.d.tut=new Proxy({},{get:()=>1,set:()=>true});
  await dev.startMatch('iron',{quick:1,seed:2602});
  const g=dev.g, m=g.m, a=m.teams[0].rot[1], b=m.teams[1].rot[2];
  let strikes=0;
  g.strike=()=>{strikes++};
  g.smash.canOrbit=()=>true;
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const pos={x:.2,y:3,z:.2};
  const flight=()=>({v0:{x:1,y:-4,z:-13}});
  const block=()=>g.on({type:'block',p:b,hitter:a,result:'side',pos});
  m.state='set';
  m.ball.path=flight();
  m.fate=()=>'kill';
  m.matchPoint=()=>null;
  block();
  check(m.freeze===.035,'ordinary block lost its timing');
  for(const outcome of ['landed','rebound','nextRally','live']){
    m.state='set';
    m.rally++;
    m.ball.path=flight();
    const hit={type:'attack',p:a,special:true,tier:2,grade:'p',pos,speed:20};
    check(g.bigHit(hit),'panel did not open');
    const hold=m.freeze;
    const finish=g.tm.at(-1).fn;
    block();
    check(hold>1 && m.freeze===hold,'same-frame block reset the panel freeze');
    if(outcome==='landed'){m.state='point';m.ball.path=null}
    if(outcome==='rebound')m.ball.path=flight();
    if(outcome==='nextRally')m.rally++;
    finish();
    check(strikes===(outcome==='live'?1:0),'stale strike '+outcome);
    g.smash.end();
  }
});
console.log('Same-frame block and deferred spike OK');
