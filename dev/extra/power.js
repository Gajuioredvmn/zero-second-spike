// HOLD=1 node dev/play.mjs dev/extra/power.js 390 844
// Match solver, score text, ball, particles and real court. Keep one lens
// on the first landing and sample every shot the same time afterwards.
await p.evaluate(async()=>{
  dev.squad.check();await dev.startMatch('iron',{quick:1,seed:312});
  const {Match,Path}=await import('./js/sim.js');
  const {BALL_R,G}=await import('./js/config.js');
  const {g,THREE:T,renderer:R}=dev;
  const cam=new T.PerspectiveCamera(46,R.domElement.clientWidth/R.domElement.clientHeight,.035,110);
  const {fx}=g;
  const cap=document.getElementById('cap');
  document.getElementById('stage').append(cap);
  const style=document.createElement('style');
  style.textContent='#stage>:not(#gl):not(#cap){visibility:hidden!important}#cap.in *{animation:none!important}';document.head.append(style);
  window.land=(value,tip=false)=>{
    const m=new Match({away:'iron',human:0,seed:312,surface:'hall'});
    const p=m.teams[0].rot[1],origin={x:1.3,y:3.10,z:.74};p.d={...p.d,pow:value/100};
    m.setPath(new Path(0,origin,{x:0,y:0,z:0},0));
    m.act(p,'hit');m.ev=[];
    m.contact({p,hg:'p',jg:'p',target:{x:-.8,z:-6.3},opt:'L',pc:origin,tip});
    const path=m.ball.path;m.t=path.tDown(BALL_R);
    m.floor(path,0);
    const e=m.ev.find(e=>e.type==='floor'),pt=m.ev.find(e=>e.type==='point');
    const q=e.pos,r=e.rebound,dt=.042;
    g.on(e);g.pointCaption(pt);
    const b={...m.ball,x:q.x+dt*r.vx,y:BALL_R+dt*r.vy-.5*G*dt*dt,z:q.z+dt*r.vz,vy:r.vy-G*dt};
    cam.position.set(q.x+2.68,1.24,q.z+.48);cam.lookAt(q.x,.41,q.z-.37);cam.updateMatrixWorld();
    fx.update(dt,dt,cam,b);g.ballV.update(b,dt,2.45);
    R.render(g.scene,cam);
    const rates=Array.from(cap.querySelectorAll('.shotSpeed b'),el=>Number(el.innerText));
    if(rates[0]!==Math.round(pt.info.spd*3.6)||rates[1]!==Math.round(r.speed*3.6))throw Error('speed mismatch '+rates);
    if(cap.querySelector('p').scrollWidth>cap.offsetWidth+1)throw Error('text overflow');
    const ring=fx.rings.find(o=>o.m.visible&&o.flatten<1&&o.l>0);
    if(!ring)throw Error('floor feedback missing');
    const size=ring.m.scale.x;
    fx.update(.63,.63,cam,b);
    return {rates,size,height:r.height};
  };
});
const list=[];
for(const [rating,tip] of [[55,false],[95,false],[95,true]]){
 const result=await p.evaluate(([rating,tip])=>land(rating,tip),[rating,tip]);
 list.push(result);console.log(rating,tip,result);
 await shot('land-'+(tip?'tip':rating),94);
}
if(list[1].size<=list[0].size||list[1].rates[1]<=list[2].rates[1])throw Error('no impact change');
