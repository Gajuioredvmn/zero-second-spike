// HOLD=1 TOUCH=1 END=1 K=serve|dig|set node dev/play.mjs dev/extra/drl.js
const {K='serve',T='1,2.2,3,3.6,4.2,5',OUT='/tmp/dr_',PAGE,END}=process.env;
await p.evaluate(()=>{
  dev.save.d.tut=new Proxy({},{get:()=>1,set:()=>true});
  if(dev.save_.d.me)return;
  const me={name:'林海音',no:19,skin:1,hair:2,eye:2,style:2,face:2,band:1,h:176,build:1,spot:'W',nature:2,team:'gale'};
  dev.save_.d.me=me;dev.signOn(me);
});
if(PAGE){
  await p.evaluate(()=>{dev.save.d.prac={serve:36,dig:9};dev.openPrac();});
  await p.waitForTimeout(3500);await shot('practice');
}
await p.evaluate(async K=>{
  window.__hold=true;await dev.startDrill(K);
  const {m,dr:D,arena:A}=dev.g,R=dev.renderer;
  if(!A.drill||A.drill!==D||A.posts.length!==2||A.stands.ppl.visible)throw Error('Wrong court for '+K);
  const boards=[];
  A.bowl.traverse(o=>{
    const t=o.material?.uniforms?.uMap?.value;
    if(t?.name==='practice-score')boards.push(t);
  });
  if(boards.length!==2||boards[0]!==boards[1])throw Error('Unpaired training boards');
  const v0=boards[0].version;
  A.updateTrainingBoard();
  if(boards[0].version!==v0)throw Error('Redundant score texture upload');
  window.boardChanged=()=>boards[0].version>v0;
  const rr=R.render.bind(R),noop=()=>{};
  R.render=noop;
  let last=null,when=0,s=7;
  const rnd=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
  const tap=way=>{m.down(0,way);m.up(0);};
  window.tick=()=>{
    if(m.state==='serveWait'&&m.t-m.stT>.5)tap(null);
    const b=m.beat;
    if(b&&b!==last){last=b;when=(rnd()-.5)*.077;}
    if(b&&!b.done&&-m.realLeft(b)>=when&&(K!=='dig'||D.score<10)){
      if(K==='serve'&&D.at)tap({pt:{x:D.at.x,z:D.at.z}});
      else if(K==='set')tap(({L:'l',R:'r',P:'d',M:'u'})[D.want]||null);
      else tap(null);
    }
    dev.step(1/60);
  };
  window.drawCourt=()=>{
    R.render=rr;dev.step(1/4000);R.render=noop;
    return [D.n,D.score,D.lost,m.state,R.info.render.calls,Math.round(m.t*100)/100];
  };
},K);
let t=0;
for(const [i,n] of T.split(',').filter(Boolean).map(Number).entries()){
  const here=await p.evaluate(frames=>{
    for(let k=0;k<frames;k++)tick();
    return drawCourt();
  },Math.round((n-t)*60));
  t=n;console.log('tick',K,n,...here);
  await p.screenshot({path:OUT+i+'.jpg',type:'jpeg',quality:93});
}
if(END){
  const r=await p.evaluate(async()=>{
    const {m,dr:D}=dev.g;
    for(let i=0;i<60*300;i++){
      tick();
      if(i%300===0)await new Promise(q=>setTimeout(q,2));
      if(!document.getElementById('dres').classList.contains('hide'))break;
    }
    if(!D.over||document.getElementById('dres').classList.contains('hide')||
      (D.kind==='dig'?D.lost!==3:D.n!==D.max))throw Error('Did not finish '+JSON.stringify(drawCourt()));
    if(!boardChanged())throw Error('No live score update');
    if((dev.save.d.prac[D.kind]||0)<D.score)throw Error('Score was not saved');
    return [D.score,D.lost,m.state,JSON.stringify(dev.save.d.prac)];
  });
  console.log('end',K,...r);
  await p.screenshot({path:OUT+'end.jpg',type:'jpeg',quality:89});
}
