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
  const stats={trips:0,segments:0,drift:0,maxSpeed:0,passing:0};
  // A chapter unlock must retire all parts of that gate and its cached
  // shadow, while leaving closed routes in the other districts untouched.
  const all=Object.keys(town.gates);
  for(const id of all){
    town.open(all.filter(k=>k!==id));
    const {m,R}=town.gates[id];
    check(m.visible&&R.length===town.shut.length,'wrong barrier '+id);
    for(const [x,z,u,v] of R)check(!town.free((x+u)*.5,(z+v)*.5,.10),'gate gap '+id);
    town.sun.at=[0,0];
    town.open(all);
    check(!m.visible&&!town.shut.length&&!town.sun.at,'stale gate '+id);
  }
  stats.gates=all.length;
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
  world.us=people;world.hero=people[0];world.present=[world.hero];m.players=[world.hero.p];
  const h=world.hero.p;
  const trial=(path,fps)=>{
    const [[x,z],[xx,zz]]=path,yaw=Math.atan2(xx-x,zz-z);
    world.stopGuide();world.turn=yaw;
    reset(h,x,z,yaw);
    const dt=1/fps;
    const step=()=>{
      const x=h.x,z=h.z;
      world.drive(dt);m.update(dt);m.ev.length=0;
      const stepSize=Math.hypot(h.x-x,h.z-z);
      stats.maxSpeed=Math.max(stats.maxSpeed,stepSize/dt);
      check(stepSize<dt*11,'abrupt movement '+[fps,h.x,h.z]);
      return stepSize;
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
  // A leader can stand in the clear while a team-mate spawns inside
  // a new stall. Check all three marks, including the story trios.
  const [{CHAPTERS,AGAIN,PROWL},{COURTS},{STOPS}]=await Promise.all(['saga','town','pro'].map(load));
  const groups=CHAPTERS.flatMap(c=>[c.gate,c.foe]).filter(Boolean).concat(Object.values(AGAIN),Object.values(PROWL));
  stats.trios=0;
  for(const g of groups)for(let i=0;i<3;i++){
    const [x,z]=world.spot(g,i,...g.at,(g.yaw||0)*Math.PI/180);
    const pt={x,z};town.clear(pt,.31);
    check(Math.hypot(pt.x-x,pt.z-z)<.05,'blocked player '+[...g.at,i,x,z,pt.x,pt.z]);
    stats.trios++;
  }
  for(const [k,c] of Object.entries(COURTS)){
    const [x,z]=STOPS[k].at;
    check(town.free(x,z,.34),'inaccessible local match '+k);
    for(let a=-6;a<=6;a++)for(const side of [-1,1])
      check(passage(town,c.x+a,c.z+9*side,c.x+a,c.z+12.55*side,.30),'blocked baseline '+[k,a,side]);
  }
  // The lens can pass through a parked vehicle. Feet still have to go
  // round it. Cover the real coordinates from the shop and two machines.
  const {streetSight,behindFacade}=await load('districts');
  const wall=[{x:0,z:10,w:2,d:3}],eye={x:0,y:1.84,z:0},far={x:0,z:20};
  check(town.facades.length>=10,'missing shop fronts');
  check(behindFacade(wall,eye,far),'fully occluded walker');
  check(!behindFacade(wall,eye,far,4.1),'low sun shadow');
  check(!behindFacade(wall,eye,{x:3.2,z:20}),'near the corner');
  check(!behindFacade(wall,eye,{x:0,z:5}),'walker in front');
  check(!behindFacade(wall,{...eye,y:4},far),'overhead angle');
  check(!behindFacade(null,eye,far),'no walls in portraits');
  const mask=new Int32Array(4),props=town.sight;
  const bit=i=>!!(mask[i>>>5] & (1<<(i&31)));
  const testView=(eye,x,z,teammate)=>{
    const party=[{p:{x,z}}];if(teammate)party.push({p:teammate});
    streetSight(props,mask,eye,party,true);
  };
  const id=(x,z)=>props.findIndex(o=>o.x===x&&o.z===z);
  const red=id(-46.8,-6.4),blue=id(-45.7,-6.4),van=id(-37,-2.1);
  check(Math.min(red,blue,van)>=0,'missing shop props');
  testView({x:-47.994,y:1.929,z:-6.719},-44.8,-4.18,{x:-43.073,z:-4.11});
  check(bit(red),'red machine across the team on resume');
  testView({x:-45.74,y:1.929,z:-8.78},-45.68,-4.7);
  check(bit(blue),'camera behind the blue machine');
  testView({x:-42.8,y:1.929,z:-.6},-44.8,-4.18);
  check(!bit(red)&&!bit(blue),'machines disappeared behind the player');
  testView({x:-37.9,y:1.929,z:-1.74},-33.8,-1.75);
  check(bit(van)&&town.reach(-33.8,-1.75,-37.9,-1.74,.28)>.96,'van pushed camera into hair');
  check(!passage(town,-33.8,-1.75,-37.9,-1.74),'van lost collision');
  for(let i=0;i<props.length;i++){
    const o=props[i];
    testView({x:o.x-o.s*(o.d+.65),y:1.35,z:o.z-o.c*(o.d+.65)},o.x+o.s*(o.d+.75),o.z+o.c*(o.d+.75));
    check(bit(i),'obscured by prop '+i);
  }
  stats.occluders=props.length;
  for(const S of [town.S,town.extras]){
    check(S.y+S.h<=S.S&&!S.full,'street artwork overflow');
    for(const array of [S.p,S.n,S.u])check(array.every(Number.isFinite),'invalid artwork');
  }
  for(const {mesh} of town.blocks){
    for(const a of Object.values(mesh.geometry.attributes))
      check(a.array.every(Number.isFinite),'invalid scenery');
  }
  // All three vertices must agree or the clipped triangle will streak.
  const tested=new Set(),labels=new Set();
  // Sample a cover, a grate and a kerb on the path using the actual
  // metal and stone vertices. They sit inside the 30 mm ground layer.
  const samples=[[-33,Math.sin(-33)*.53,.36,.36,7],[-36,2.83,.35,.145,7],
                 [-34,-3.24,1.1,.13,8]].map(([x,z,w,d,m])=>({x,z,w,d,m,top:-Infinity}));
  for(const obj of town.g.children){
    const g=obj.geometry,k=g?.attributes.k;
    if(!k||k.itemSize!==4||!g.index||tested.has(g.index))continue;
    tested.add(g.index);
    const ix=g.index.array;
    const pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);
      if(x< -36.4||x> -32.6||Math.abs(z)>3.4)continue;
      for(const s of samples)if(Math.abs(x-s.x)<s.w&&Math.abs(z-s.z)<s.d&&k.getX(i)===s.m)
        s.top=Math.max(s.top,pos.getY(i));
    }
    for(let i=0;i<ix.length;i+=3){
      const a=k.getW(ix[i]),b=k.getW(ix[i+1]),c=k.getW(ix[i+2]);
      if(Math.min(a,b,c)>=0)continue;
      check(a===b && b===c && -a<=props.length,'split object tag');
      if(obj.material.defines?.MAP)labels.add(-a-1);
    }
  }
  for(const {x,z,top} of samples)
    check(top>-.03&&top<=0,'bad pavement depth '+[x,z,top]);
  check(labels.has(red)&&labels.has(blue)&&labels.has(van),'floating decals');
  return stats;
});
console.log('Footways',JSON.stringify(state));
