// Exercise real street obstacles, movement and automatic directions at
// different input rates. The loop stays held while simulation runs.
const state=await p.evaluate(async()=>{
  const load=n=>import('./js/'+n+'.js');
  const [{Town},{World},{Match,Player},{WAYS},{passage,strollPast},T]=await Promise.all(
    ['town','walk','sim','folk','footway','vendor/three.module.min'].map(load));
  const town=new Town(new T.Scene());town.open(Object.keys(town.gates));
  const m=new Match({away:'iron',human:null,seed:11});
  Object.assign(m,{players:[],state:'point',stR:0,pauseLen:1e9,hold:true,sched:[]});
  Object.assign(m.ball,{held:null,path:null,free:false,x:0,y:-9,z:0});
  const e=document.createElement('div');e.innerHTML='<b></b><small></small>';
  const world=Object.assign(Object.create(World.prototype),{
    town,m,hero:{p:null},us:[],mode:'walk',io:{$:()=>e,size:()=>[390,844]},
    keys:{},stick:{x:0,y:0},turn:0,look:{id:null},free:1
  });
  m.movePlayer=(q,d)=>world.step(q,d);
  const people=['setter','ace','w_b'].map(k=>{
    const p=new Player(k,0,'OH');
    Object.assign(p,{on:true,s:1,y:0,tight:.55,act:{k:'talk',t0:0,v:.3}});
    return {p};
  });
  const L=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const check=(v,s)=>{if(!v)throw Error(s);};
  const reset=(p,x,z,yaw)=>{
    Object.assign(p,{x,z,yaw,stuck:0,dir:null,fx:0,fz:0,vx:0,vz:0});
    Object.assign(p.goal,{x,z,face:yaw,spd:0});
  };
  const stats={trips:0,segments:0,drift:0,farthest:0,passing:0};
  for(const q of WAYS)for(let i=1;i<q.p.length;i++){
    check(passage(town,...q.p[i-1],...q.p[i],.403),'Scenery blocks '+q.k+' at '+q.p[i]);
    stats.segments++;
  }
  // Pass two people coming the opposite way, then return to the path.
  for(const fps of [30,60]){
    const [a,b]=people, actors=[a,b].map((w,i)=>({
      w,p:i?[[-22,23],[-22,13]]:[[-22,13],[-22,23]],i:1,d:1,u:.4
    }));
    m.players=[a.p,b.p];
    for(const o of actors)reset(o.w.p,...o.p[0],o===actors[0]?0:Math.PI);
    for(let i=0;i<fps*7;i++){
      for(const o of actors)strollPast(town,o,[],actors,1/fps);
      m.update(1/fps);m.ev.length=0;
      check(L(a.p,b.p)>.59,'pedestrian collision');
    }
    check(a.p.z>20&&b.p.z<16,'pedestrians blocked each other');
    stats.passing++;
  }
  world.us=people;world.hero=people[0];m.players=people.map(o=>o.p);
  const h=world.hero.p;
  const trial=(path,fps)=>{
    const [[x,z],[xx,zz]]=path,yaw=Math.atan2(xx-x,zz-z);
    world.stopGuide();world.turn=yaw;
    reset(h,x,z,yaw);
    world.trail=Array.from({length:14},(_,i)=>[x-Math.sin(yaw)*i*.25,z-Math.cos(yaw)*i*.25]);
    world.hy=yaw;
    for(const i of [1,2]){
      const w=people[i],q=world.lane(i,yaw);town.clear(q);
      reset(w.p,q.x,q.z,yaw);w.laneState=null;
    }
    const dt=1/fps;
    const step=()=>{
      const prev=people.map(w=>({x:w.p.x,z:w.p.z}));
      world.drive(dt);m.update(dt);m.ev.length=0;
      for(const [i,w] of people.entries()){
        const d=L(h,w.p);
        stats.farthest=Math.max(stats.farthest,d);
        check(d<7&&L(prev[i],w.p)<dt*11,'abrupt movement '+[fps,i,d,h.x,h.z]);
      }
      return Math.max(...prev.map((q,i)=>L(q,people[i].p)));
    };
    for(const at of path.slice(1)){
      check(world.guide({at,kind:'door',name:'test',r:1.165}),'route '+at);
      const max=fps*(Math.hypot(at[0]-h.x,at[1]-h.z)*.54+10);
      for(let i=0;i<max&&world.route;i++)step();
      check(world.arrived,'not arrived '+[fps,...at,h.x,h.z]);
      stats.trips++;
    }
    for(let i=0;i<2.25*fps;i++){
      const d=step();
      if(i>1.86*fps)stats.drift=Math.max(stats.drift,d/dt);
    }
    check(stats.drift<.077,'still moving after stop '+JSON.stringify(stats));
  };
  const paths=[
    [[-22,3],[-22,45],[-22,8],[-19,27.8],[-22,36]],
    [[-68,0],[-32,0],[-3.2,0],[46,0],[-23.8,1.5]],
    [[-69,0],[-43,-4.2],[-18,27.8],[12,28],[42,28],[66,8],[66,25]],
    [[-22,4],[-25.3,12.5],[-23,23.6],[-18.15,27.8],[-25,42],[-19,36],[-25,22]],
    [[-40,35],[-63,28],[-41,27],[-7.2,11],[17,28],[28.7,42],[41.4,42],[72,25]],
    [[42,-2],[44,-4.5],[51.1,-3.75],[43.2,3.9],[29.4,4.3],[25.1,-3.3],[14.5,-3.3],[-31.98,-4.1],[-67,2.4]]
  ];
  for(const rate of [20,30,45,60,90,120])for(const path of paths)trial(path,rate);
  for(const S of [town.S,town.extras]){
    check(S.y+S.h<=S.S&&!S.full,'street artwork overflow');
    for(const array of [S.p,S.n,S.u])check(array.every(Number.isFinite),'invalid artwork');
  }
  for(const {mesh} of town.blocks){
    for(const a of Object.values(mesh.geometry.attributes))
      check(a.array.every(Number.isFinite),'invalid scenery');
  }
  return stats;
});
console.log('Footways',JSON.stringify(state));
