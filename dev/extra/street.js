// HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/street.js 390 844
// Real world, live rig and HUD. Skip rasterization between inspected poses.
const prefix=process.env.NAME||'stroll';
await p.evaluate(async()=>{
  window.__hold=true;
  const me={name:'林海音',no:19,skin:1,hair:2,eye:2,style:2,face:2,band:1,h:176,build:1,spot:'W',nature:2,team:'gale'};
  dev.save_.d.me=me;dev.signOn(me);await dev.mugOf();
  dev.save_.d.saga={ch:0,st:1,met:1,op:1,tip:1};
  await dev.openTown();
  const w=dev.world;
  if(w.us.length!==3||w.present.length!==1||w.present[0]!==w.hero)throw Error('Wrong lineup on entry');
  if(!document.querySelector('#tSta b')?.textContent.includes('%')||document.querySelector('#tSta .fc'))throw Error('Wrong stamina row');
  const [lead]=w.us;
  const x=-22.5,z=12.9;
  w.stopGuide();
  Object.assign(lead.p,{x,z});w.rest(lead,0);
  w.cut=true;w.calm=30;w.frame(1/60);
  window.probe=(n,strength,turn)=>{
    const dt=1/60,r=dev.renderer,render=r.render;
    if(turn!=null){w.turn=turn;w.free=30;}
    w.stick.y=-strength;
    const prev=w.present.map(a=>[a.p.x,a.p.z]);
    let drift=0;
    for(let i=0;i<n;i++){
      const last=i===n-1;
      r.render=last?render:function(a,b){if(a!==w.scene)return render.call(r,a,b);};
      try{w.frame(dt);}finally{r.render=render;}
      for(const a of w.us.slice(1)){
        if(w.m.players.includes(a.p)||w.an.has(a.p)||a.c.group.parent||a.c.group.visible||
          a.p.vx||a.p.vz||w.walkers.includes(a))throw Error('Unscheduled companion '+a.k);
      }
      for(const [j,a] of w.present.entries()){
        const {x,z}=a.p,[X,Z]=prev[j],dist=Math.hypot(x-X,z-Z);
        prev[j]=[x,z];
        if(!(dist<dt*10))throw Error('jump '+[a.k,dist]);
        if(i>n*.8)drift=Math.max(drift,dist);
      }
    }
    const knee=(v,i)=>Math.acos(Math.max(-1,Math.min(1,v[i+2].clone().sub(v[i+1]).normalize()
      .dot(v[i+1].clone().sub(v[i]).normalize()))))*180/Math.PI;
    return {
      drift:+drift.toFixed(4),steps:w.present.map(({c,a,p})=>{
        if(!a.S.pavement)throw Error('unanimated walker');
        return [Math.round(knee(c.wp,20)),Math.round(knee(c.wp,24)),Math.round(Math.hypot(p.vx,p.vz)*100)/100];
      }),
      people:w.folks.filter(o=>o.w?.c.group.visible).length,
      signs:w.town.S.y+w.town.S.h,calls:r.info.render.calls
    };
  };
});
for(const [key,N,strength,yaw] of [
  ['stand',10,0],['step',51,.403],['cross',13,.403],['stride',16,.403],
  ['run',73,.85],['walk',146,.45],['turn',66,.38,1.38],['stop',125,0]
]){
  const r=await p.evaluate(q=>probe(...q),[N,strength,yaw]);
  if((key==='stop'||key==='stand')&&(r.drift>.004||r.steps.some(a=>Math.max(a[0],a[1])>24)))throw Error('unsettled '+JSON.stringify(r));
  console.log(key,JSON.stringify(r));
  await shot(prefix+key,93);
}
