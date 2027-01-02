// Personal keepsakes. Small cel-painted 3D still lifes on a sideline bench.
// Geometry and the few moving parts are local to the currently playing scene.
import * as T from './vendor/three.module.min.js';

const ink=0x20213c,cream=0xfff3d4,red=0xeb5143,lemon=0xffcd5b,ocean=0x288999;
const cobalt=0x335489,sky=0x89dfdf,leaf=0x478577,peach=0xff947d,lilac=0xbda6e1;
const wood=0xb3674a,white=0xfffdf1,night=0x323859,shade=0x763f43;
const PI=Math.PI,Q=PI*.5,tau=2*PI;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const kinds=(
  'tea camera feather sketch slippers tree board float recorder cake '+
  'tickets noodles bridge soup rice ball goggles bird pot drum '+
  'tickets album tent post brush ribbons cloud key glove cards '+
  'tickets stamp paddle crab boat book rope glass drum speaker '+
  'slippers recorder slippers clock arcade map timer sketch chalk flower '+
  'soup lamp camera soy lamp lamp glass star marble thread '+
  'frog rice fish bun bloom drink glove post form bird '+
  'recorder parcel helmet ball flag speaker cards'
).split(' ');
export const objectCount=kinds.length;
export function keepsake(scene,n,late=false){
  const kind=typeof n==='string'?n:kinds[n];
  const root=new T.Group();
  scene.add(root);
  const item=new T.Group(),home=new T.Group();
  const ticks=[],materials=new Map();
  root.add(home);root.add(item);
  root.visible=false;
  root.position.set(-.032,.84,.48);
  const accent=[red,ocean,lemon,lilac,cobalt,peach][(Number(n)||0)%6];
  function material(c){
    if(!materials.has(c)){
      materials.set(c,new T.ShaderMaterial({
        uniforms:{dye:{value:new T.Color(c)}},
        vertexShader:`varying vec3 world;
          void main(){
            world=normalize(mat3(modelMatrix)*(normal / vec3(dot(modelMatrix[0].xyz,modelMatrix[0].xyz),
              dot(modelMatrix[1].xyz,modelMatrix[1].xyz),dot(modelMatrix[2].xyz,modelMatrix[2].xyz))));
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`,
        fragmentShader:`varying vec3 world;uniform vec3 dye;
          void main(){
            float k=dot(normalize(world),normalize(vec3(-.45,.91,.18)));
            vec3 col=dye*mix(vec3(.47,.45,.60),vec3(1.07,1.,.91),smoothstep(-.10,-.06,k));
            col=mix(col,vec3(1.,.81,.53),.18*smoothstep(.75,.8,k));
            gl_FragColor=vec4(col,1.);
            #include <colorspace_fragment>
          }`
      }));
    }
    return materials.get(c);
  }
  function mesh(geo,c,x,y,z,p=item){
    const m=new T.Mesh(geo,material(c));m.position.set(x,y,z);p.add(m);return m;
  }
  const box=(x,y,z,w,h,d,c,p)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,p);
  function oval(x,y,z,w,h,d,c,p){
    const m=mesh(new T.SphereGeometry(1,20,14),c,x,y,z,p);m.scale.set(w,h,d);return m;
  }
  const cyl=(x,y,z,r,h,c,r2=r,p)=>mesh(new T.CylinderGeometry(r,r2,h,26),c,x,y,z,p);
  const hoop=(x,y,z,r,w,c,p)=>mesh(new T.TorusGeometry(r,w,7,36),c,x,y,z,p);
  function stem(a,b,r,c,p){
    const u=V(...a),v=V(...b),m=cyl(...u.clone().lerp(v,.5).toArray(),r,u.distanceTo(v),c,r,p);
    m.quaternion.setFromUnitVectors(V(0,1,0),v.sub(u).normalize());return m;
  }
  function curve(points,r,c,p){
    const path=new T.CatmullRomCurve3(points.map(v=>V(...v)));
    return mesh(new T.TubeGeometry(path,Math.max(16,points.length*4),r,7,false),c,0,0,0,p);
  }
  const dial=(x,y,z,r,d,c,p)=>{
    const m=cyl(x,y,z,r,d,c,r,p);m.rotation.x=Q;return m;
  };
  function pos(x,y,z,p=item){
    const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;
  }
  function spin(m,axis,speed=1,r=1){
    const a=m.rotation[axis];ticks.push(t=>{m.rotation[axis]=a+r*Math.sin(t*speed);});
  }
  function sheet(x,z,w,d,c,y=.005,a=-.1){
    const p=pos(x,y,z);p.rotation.y=a;box(0,0,0,w,.004,d,c,p);return p;
  }
  function lens(x,y,z,r){
    dial(x,y,z,r,.044,ink);dial(x,y,z+.023,r*.91,.005,night);
    hoop(x,y,z+.026,r*.77,r*.058,0x7787ac);
    dial(x,y,z+.027,r*.67,.003,ink);
    oval(x-r*.24,y+r*.28,z+.029,r*.23,r*.12,.001,sky).rotation.z=.55;
    oval(x-r*.48,y+r*.05,z+.029,r*.079,r*.079,.001,white);
  }
  function pen(x,z,a,colour){
    const p=pos(x,.018,z);p.rotation.z=-Q;p.rotation.x=a;
    cyl(0,0,0,.005,.136,colour,.005,p);cyl(0,.076,0,.0003,.016,ink,.005,p);
    cyl(0,-.059,0,.0052,.007,lemon,.0052,p);
  }
  function sparkle(x,y,z,r,c,p){
    const g=pos(x,y,z,p);
    for(let i=0;i<4;i++)oval(0,0,0,r,.18*r,.19*r,c,g).rotation.z=Math.PI*i/4;
    return g;
  }
  function petals(x,y,z,r,c,p,angle=0){
    const a=pos(x,y,z,p);a.rotation.x=angle;
    for(let i=0;i<7;i++){
      const b=tau*i/7;
      oval(r*.55*Math.cos(b),r*.55*Math.sin(b),0,.56*r,.36*r,.28*r,c,a).rotation.z=b;
    }
    oval(0,0,.14*r,.43*r,.43*r,.23*r,lemon,a);
    return a;
  }
  function cup(x,z,c,straw=false){
    const p=pos(x,0,z);
    cyl(0,.069,0,.044,.136,c,.033,p);
    cyl(0,.137,0,.047,.009,cream,.047,p);
    cyl(0,.114,0,.0438,.006,white,.0433,p);
    if(straw)stem([0,.139,0],[.008,.21,.005],.005,red,p);
    dial(0,.067,.038,.024,.006,cream,p);dial(0,.067,.042,.018,.002,accent,p);
    sparkle(0,.067,.044,.013,white,p);
    return p;
  }
  function steam(x,y,z){
    for(let i=0;i<3;i++){
      const p=pos(x+.037*(i-1),y,z);
      for(let j=0;j<5;j++)oval(.009*Math.sin(j),j*.009,0,.005,.009,.003,cream,p);
      ticks.push(t=>{
        const u=(t*.69+i/3)%1;
        p.position.y=y+.102*u;p.position.x=x+.033*(i-1)+.009*Math.sin(t*3+i);
        p.scale.setScalar(.81*Math.sin(u*PI)+.035);
      });
    }
  }
  function shoe(x,z,a,c){
    const p=pos(x,.002,z);p.rotation.y=a;
    oval(0,.017,0,.046,.017,.12,ink,p);
    oval(0,.022,0,.045,.023,.117,cream,p);
    oval(0,.036,-.002,.044,.036,.114,c,p);
    oval(0,.048,-.045,.044,.042,.062,c,p);
    oval(0,.075,-.05,.03,.018,.042,shade,p);
    for(let j=0;j<4;j++)box(0,.076-.003*j,.002+.015*j,.054,.005,.006,cream,p).rotation.y=.16;
    return p;
  }
  // Hand-painted bands and shallow dents across the slats. A narrow cast
  // shadow grounds even a thin note or stamp in the shot.
  for(let i=-3;i<=3;i++){
    const z=i*.084;
    box(0,-.014,z,2.35,.028,.082,i%2?0xae6a52:0xc27d58,home);
    box(0,-.001,z+.038,2.35,.0025,.004,0xf7ae7e,home);
    for(let j=0;j<6;j++){
      const x=Math.cos(40*i+j*64.22)*.47;
      oval(x,-.0006,z+.029*Math.sin(j*21+i),.02+.06*(j%2),.001,.001+j*.00016,0x93584d,home);
    }
    for(const x of [-.393,.406])cyl(x,0,z,.005,.001,night,.005,home);
  }
  for(const x of [-.88,.88])box(x,-.44,0,.064,.87,.28,night,home);
  box(0,-.07,0,2.25,.082,.46,shade,home);
  const base=oval(.021,.0005,0,.14,.0016,.087,shade,home);
  let pitch=.30,view=.64,aim=.094;
  const paper=()=>{pitch=.93;view=.73;aim=.013;};
  switch(kind){
    case 'tea':case 'soy':case 'drink':{
      const pair=late||kind!=='drink',x=pair?-.068:0;
      cup(x,.026,kind==='drink'?ocean:kind==='tea'?0xc06f46:cream,late&&kind==='tea');
      if(pair)cup(.073,-.036,kind==='tea'?peach:0xffe0a1,late&&kind==='tea').rotation.y=.21;
      if(kind==='tea'&&!late){
        for(const x of [-.02,.011])stem([-.108,.006,.109+x],[.110,.006,.126+x],.005,x<0?red:cream);
      }
      if(kind==='soy')steam(.068,.144,-.03);
      break;
    }
    case 'camera':{
      box(0,.065,0,.214,.13,.078,night);box(-.085,.065,.028,.046,.126,.049,ink);
      box(0,.115,0,.212,.032,.081,cream);
      box(.022,.133,-.01,.071,.033,.044,ink);box(.022,.143,.013,.046,.012,.005,sky);
      cyl(-.069,.138,0,.015,.01,red);cyl(.08,.14,0,.02,.012,night);
      lens(.018,.069,.056,.063);dial(.083,.114,.043,.007,.005,red);
      curve([[-.098,.104,0],[-.16,.082,.03],[-.17,.012,.1],[-.097,.007,.151],[.013,.007,.115],[.144,.007,.056],[.111,.099,0]],.005,ink);
      break;
    }
    case 'tree':case 'chalk':case 'thread':{
      const pot=kind==='tree';
      const dye=pot?wood:kind==='chalk'?ocean:peach;
      cyl(0,.045,0,.079,.088,dye,.061);
      cyl(0,.091,0,.084,.016,pot?red:cream);
      cyl(0,.099,0,.074,.005,pot?shade:white);
      if(pot){
        curve([[0,.1,0],[.01,.144,0],[-.019,.207,.01],[.01,.26,.02]],.014,0x835046);
        for(let j=0;j<12;j++){
          const x=.084*Math.sin(j*8),z=.057*Math.cos(j*7),y=.23+.075*Math.cos(j*5);
          stem([0,.167,0],[x,y,z],.005,wood);
          const bunch=pos(x,y,z);
          for(let i=-2;i<=2;i++)oval(.024*Math.sin(i*5),.016*Math.cos(4*i),i*.012,.028,.019,.025,[leaf,0x8ac65e,0x2b7775][(i+j+2)%3],bunch);
          spin(bunch,'z',3.7+.21*j,.16);
        }
        aim=.17;view=.85;
      }else if(kind==='chalk'){
        for(let j=1;j<=12;j++)oval(.13*Math.sin(j*10),.004,.13*Math.cos(j*48),.006,.004,.004,cream);
        hoop(.044,.084,.063,.019,.003,lemon);curve([[.034,.08,.066],[.085,.033,.036],[.142,.012,.076]],.003,ink);
      }else{
        for(let j=0;j<7;j++)hoop(0,.014+j*.011,0,.064+.002*j,.005,red).rotation.x=Q;
        stem([0,.1,0],[.068,.22,0],.002,white);hoop(.07,.221,0,.005,.0014,ink);
        curve([[.063,.221,0],[.12,.154,.009],[.096,.009,.068],[.029,.005,.11]],.0017,red);
      }break;
    }
    case 'slippers':case 'parcel':case 'board':{
      if(kind==='parcel'&&!late){
        box(0,.083,0,.305,.163,.262,0xd48a4e);
        box(0,.083,0,.058,.166,.266,lemon);
        box(-.069,.14,.131,.061,.029,.005,cream);
        box(-.069,.14,.135,.041,.005,.003,night);
      }else if(kind==='board'){
        box(0,.046,0,.38,.018,.124,sky);
        for(const x of [-1,1]){
          box(x*.212,.058,0,.057,.018,.124,ocean).rotation.z=x*.41;
          for(const z of [-.048,.048])dial(x*.121,.02,z,.021,.027,lemon);
        }
      }else{
        shoe(-.067,.016,-.21,late?red:peach);
        shoe(.06,-.026,.15,late?red:peach);
      }
      pitch=.49;view=.98;break;
    }
    case 'feather':case 'float':case 'brush':case 'paddle':case 'flag':{
      if(kind==='feather'){
        cyl(0,.011,0,.031,.021,lemon);cyl(0,.028,0,.021,.022,red);
        for(let j=-2;j<=2;j++){
          const p=pos(.003*j,.034,0);p.rotation.z=.33*j;
          stem([0,0,0],[0,.12,-.04],.002,white,p);
          oval(0,.086,-.022,.018,.061,.009,[sky,lilac,peach,lemon,white][j+2],p).rotation.x=-.24;
          spin(p,'x',j*.21+3,.1);
        }
      }else if(kind==='flag'){
        cyl(0,.014,0,.061,.023,night);cyl(0,.151,0,.004,.28,cream);
        const banner=pos(0,.28,0);
        for(let i=0;i<12;i++){
          const bar=box(i*.012,-.045,0,.014,.089,.005,i<6?red:lemon,banner);
          ticks.push(t=>bar.position.z=.002*i*Math.sin(i*.44+t*3.5));
        }
        aim=.162;view=.89;
      }else{
        paper();
        stem([-.123,.011,-.046],[.122,.011,.045],.008,kind==='float'?cobalt:wood);
        if(kind==='paddle'){
          oval(.12,.013,.046,.083,.013,.043,peach).rotation.y=-.3;
          stem([-.139,.011,-.006],[-.108,.011,-.081],.008,shade);
          view=.96;
        }else if(kind==='float'){
          oval(-.003,.028,0,.069,.031,.032,red).rotation.y=-.36;
          curve([[-.12,.009,-.04],[-.14,.004,.008],[-.10,.005,.089],[-.01,.004,.126],[.086,.004,.089]],.0015,cream);
        }else{
          oval(.084,.016,.037,.047,.012,.015,ink).rotation.y=-.38;
          box(0,.005,-.07,.124,.012,.074,night);
        }
      }break;
    }
    case 'recorder':case 'speaker':case 'arcade':{
      const big=kind!=='recorder',x=big?.12:.074,y=big?.084:.053;
      box(0,y,0,2*x,2*y,.067,big?night:ink);
      box(0,y,.035,2*x-.014,2*y-.014,.005,kind==='arcade'?lemon:cobalt);
      if(kind==='speaker'){
        for(const j of [-1,1]){
          dial(j*.054,y,.046,.047,.017,ink);hoop(j*.054,y,.056,.041,.0029,lemon);
          const cone=dial(j*.054,y,.057,.027,.014,night);
          ticks.push(t=>cone.scale.y=1+.68*Math.sin(t*35));
          dial(j*.054,y,.068,.012,.004,ink);
        }
        for(let i=0;i<4;i++)cyl(.025*i-.085,.173,0,.009,.014,i?cream:red);
        if(late&&n===75)pen(.01,.09,.1,peach);
      }else{
        box(0,y*1.19,.04,x*1.71,1.1*y,.009,ink);
        for(let j=-10;j<=10;j++){
          const m=box(j*x*.077,y*1.19,.047,x*.052,.038,.002,j%3?sky:lemon);
          ticks.push(t=>m.scale.y=.16+.81*Math.sin(j*2+t*4)**2);
        }
        for(let i=-2;i<=2;i++)dial(i*.29*x,y*.35,.044,.086*x,.019,[red,cream,cream,cream,peach][i+2]);
        if(kind==='arcade'){
          box(0,.021,.086,.246,.038,.1,cobalt);
          cyl(-.073,.057,.082,.005,.044,ink);oval(-.073,.083,.082,.022,.022,.022,red);
          for(let j=0;j<3;j++)cyl(.037+j*.03,.046,.106,.012,.019,j?lemon:red);
        }
      }
      break;
    }
    case 'lamp':case 'clock':case 'timer':case 'stamp':{
      if(kind==='lamp'){
        cyl(0,.083,0,.05,.134,cream);cyl(0,.160,0,.034,.032,ocean,.069);
        cyl(0,.021,0,.057,.039,night);hoop(0,.173,0,.042,.004,night);
        for(const j of [-1,1])stem([j*.043,.016,.03],[j*.043,.15,.03],.004,night);
        sparkle(0,.09,.053,.027,lemon);break;
      }
      if(kind==='stamp'){
        box(0,.039,0,.101,.08,.088,red);box(0,.014,0,.105,.023,.089,shade);
        oval(0,.095,0,.036,.033,.037,wood);
        const tile=sheet(-.036,.061,.18,.112,cream,.003,.3);
        for(let i=-1;i<=1;i++)hoop(i*.048,.003,.023,.017,.003,red,tile).rotation.x=Q;
        pitch=.68;break;
      }
      const y=.09;
      dial(0,y,0,.09,.054,kind==='timer'?lemon:red);
      dial(0,y,.026,.078,.009,cream);hoop(0,y,.033,.077,.004,ink);
      for(let i=0;i<12;i++)dial(.064*Math.sin(Q*i/3),y+.064*Math.cos(Q*i/3),.032,.003,.005,night);
      const m=pos(0,y,.036);
      stem([0,0,0],[0,.06,0],.0016,red,m);
      ticks.push(t=>m.rotation.z=-.72-t*(kind==='timer'?1.6:.105));
      stem([0,y,.036],[-.034,y-.01,.036],.0033,ink);stem([0,y,.036],[.035,y+.038,.036],.0028,ink);
      if(kind==='clock')for(const j of [-1,1]){
        oval(.059*j,.162,0,.037,.023,.021,red).rotation.z=-.61*j;
        box(j*.05,.013,0,.017,.025,.037,ink);
      }
      break;
    }
    case 'fish':case 'cake':case 'bun':case 'rice':case 'soup':case 'noodles':case 'pot':{
      cyl(0,.011,0,.115,.016,cream,.097);
      if(['cake','rice','bun','fish'].includes(kind)){
        if(kind==='fish'){
          oval(0,.044,0,.092,.038,.036,sky);
          for(const j of [-1,1])oval(-.082,.042+j*.011,0,.036,.016,.012,ocean).rotation.z=j*.52;
          dial(.062,.056,.027,.007,.009,ink);dial(.061,.059,.031,.002,.006,white);
        }else if(kind==='cake'){
          cyl(0,.056,0,.071,.08,0xe7ad64,.049);
          for(let j=0;j<8;j++)oval(.049*Math.cos(tau*j/8),.095,.049*Math.sin(tau*j/8),.026,.024,.028,cream);
          oval(.021,.117,.021,.02,.031,.018,red).rotation.z=.5;
          oval(-.073,.032,.05,.023,.02,.018,red);
        }else if(kind==='bun'){
          oval(0,.069,0,.098,.063,.065,0xf1ad4a);
          for(let i=-1;i<=1;i++)oval(i*.04,.118-.009*Math.abs(i),.007,.013,.014,.041,cream).rotation.x=.17;
        }else{
          for(const i of [-1,1]){
            const p=pos(i*.052,.052,i*.017);
            oval(0,0,0,.048,.048,.037,white,p);box(0,-.011,.005,.037,.06,.064,ink,p);
            oval(0,-.012,.037,.011,.011,.003,red,p);
          }
        }
        pitch=.53;break;
      }
      if(kind==='pot'){
        oval(0,.074,0,.085,.058,.064,0xaa573e);
        curve([[-.057,.102,0],[-.119,.124,0],[-.114,.048,0],[-.069,.047,0]],.009,shade);
        stem([.056,.063,0],[.13,.138,0],.016,wood);cyl(0,.131,0,.044,.012,shade);cyl(0,.146,0,.014,.017,wood);
        steam(.125,.136,0);break;
      }
      cyl(0,.057,0,.095,.089,n===50?ocean:cobalt,.044);
      cyl(0,.099,0,.097,.008,cream);cyl(0,.103,0,.089,.004,wood);
      for(let j=0;j<11;j++)oval(Math.sin(j*3.3)*.072,.104,Math.cos(j*7)*.046,.012,.003,.017,[leaf,peach,cream,lemon][j%4]);
      for(let j=0;j<2;j++)stem([-.123,.109+j*.001,.014*j],[n===50?.064:.132,.110+j*.001,.062+.014*j],.004,n===50?lemon:shade);
      steam(.016,.11,-.02);pitch=.52;break;
    }
    case 'ball':case 'drum':case 'helmet':case 'glove':{
      if(kind==='drum'){
        cyl(0,.074,0,.094,.148,red);
        for(const z of [.017,.141])cyl(0,z,0,.101,.017,ink);
        cyl(0,.151,0,.094,.007,cream);
        for(const i of [-1,1])stem([.056*i,.166,-.091],[-.038*i,.154,.127],.005,wood);
        pitch=.55;break;
      }
      if(kind==='glove'){
        for(const i of [-1,1]){
          const p=pos(.069*i,0,0);
          box(0,.035,0,.107,.069,.113,red,p);box(0,.038,.054,.08,.037,.015,cream,p);
          oval(0,.117,0,.067,.074,.071,red,p);oval(.052*i,.088,.023,.028,.046,.044,shade,p);
        }break;
      }
      const hat=kind==='helmet';
      oval(0,hat?.013:.104,0,.103,hat?.113:.104,.105,hat?lemon:cream);
      if(hat){
        oval(0,.016,.041,.111,.009,.12,0xf29834);dial(0,.073,.087,.02,.005,white);
        sparkle(0,.073,.091,.014,red);
      }else{
        for(let i=0;i<3;i++){
          const p=pos(0,.104,0);p.rotation.z=-i*tau/3+.13;
          for(const j of [1,2]){
            const pts=[];
            for(let q=0;q<=17;q++){
              const t=q/17*1.9-.28;
              const b=.66*q/17+.24*j;
              pts.push([.104*Math.sin(t)*Math.cos(b),.104*Math.cos(t),.104*Math.sin(t)*Math.sin(b)]);
            }
            curve(pts,j===1?.014:.011,j===1?cobalt:lemon,p);
          }
        }
        for(let j=0;j<(late?4:1);j++){
          const y=.078+.018*j;
          curve([[-.03,y,.1],[.003,y+.01,.105],[-.013,y-.01,.105],[.034,y+.012,.1]],.0014,ink);
        }
      }
      break;
    }
    case 'rope':case 'ribbons':case 'goggles':case 'key':case 'glass':case 'marble':{
      paper();
      if(kind==='rope'){
        const points=[];
        for(let t=0;t<=54;t++){
          const s=t/54*7*PI;
          points.push([.108*Math.sin(s)+t*.0007-.023,.01+.0008*t,.078*Math.cos(s)]);
        }
        curve(points,.005,sky);
        stem([0,.009,.076],[.108,.01,.098],.009,ocean);
        stem([.022,.05,-.08],[-.085,.018,-.096],.009,ocean);
      }else if(kind==='ribbons'){
        for(let i=0;i<(late?4:3);i++){
          const x=.104*(i%2)-.052,z=i<2?-.062:.062;
          hoop(x,.011,z,.046,.007,[red,sky,lemon,lilac][i]).rotation.x=Q;
          oval(x+.041,.013,z+.02,.016,.009,.017,cream);
        }
        if(!late)curve([[.007,.005,.088],[.074,.005,.061],[.085,.005,.009],[.113,.005,.08]],.005,lilac);
      }else if(kind==='key'){
        hoop(-.046,.012,0,.036,.008,lemon).rotation.x=Q;
        box(.036,.01,0,.105,.012,.022,lemon);box(.082,.01,.017,.022,.012,.023,lemon);
        box(.052,.01,.013,.013,.012,.024,lemon);
        const tag=sheet(-.055,-.067,.068,.039,red,.023,-.32);
        dial(0,.011,0,.006,.009,cream,tag);
        view=.53;
      }else if(kind==='goggles'){
        for(const i of [-1,1]){
          const p=pos(.059*i,.02,0);p.rotation.z=-i*.22;
          cyl(0,0,0,.045,.016,cobalt,.052,p);cyl(0,.01,0,.042,.02,sky,.04,p);
        }
        box(0,.019,0,.041,.009,.023,cream);
        curve([[-.1,.012,0],[-.127,.007,-.01],[-.048,.005,-.089],[.093,.005,-.112],[.114,.019,-.016]],.008,cobalt);
      }else{
        if(kind==='glass'&&n===37){
          const mark=sheet(0,0,.122,.112,cream);
          for(const i of late?[-1,1]:[-1]){
            hoop(.029*i,.014,-.021,.016,.002,lemon,mark).rotation.x=Q;
            oval(.029*i,.014,.009,.012,.009,.019,i<0?leaf:ocean,mark);
          }
          view=.395;break;
        }
        const count=kind==='glass'?10:late?14:6;
        for(let i=0;i<count;i++){
          const x=.072*i% .243-.094,z=.183*i%.20-.1,c=[ocean,sky,lemon,peach,red,lilac][i%6];
          const a=kind==='glass'?mesh(new T.OctahedronGeometry(.03),c,x,.015,z):oval(x,.018,z,.018,.018,.018,c);
          if(kind==='glass'){a.scale.y=.59;a.rotation.y=i*1.4;}
          oval(x-.006,.032,z+.003,.005,.004,.003,white);
        }
        pitch=.77;
      }break;
    }
    case 'crab':case 'bird':case 'frog':case 'cloud':{
      const bird=kind==='bird',cloud=kind==='cloud',frog=kind==='frog';
      if(cloud||bird){
        const p=pos(-.035,0,0);
        if(cloud){
          for(let i=0;i<7;i++)oval(.075*Math.sin(i*2.58),.031+i*.008,.024*Math.cos(i),.046,.031,.044,white,p);
          oval(.092,.061,0,.026,.067,.015,white,p).rotation.z=-.9;
        }else{
          oval(0,.048,0,.062,.042,.047,night,p);oval(.06,.067,.004,.033,.033,.032,night,p);
          oval(.02,.041,.017,.049,.024,.033,cream,p);oval(.091,.067,0,.021,.007,.009,lemon,p);
          dial(.065,.076,.032,.006,.003,white,p);dial(.068,.076,.035,.003,.003,ink,p);
          for(const j of [-1,1]){
            stem([.024*j,.002,.016],[j*.012,.018,0],.002,lemon,p);
            const wing=pos(0,.061,.039*j,p);
            oval(-.026,0,0,.051,.013,.021,ink,wing);spin(wing,'z',3.4,.31);
            oval(-.073,.054,.021*j,.052,.008,.018,ink,p).rotation.z=-.21;
          }
          ticks.push(t=>{p.position.y=.037*Math.max(0,Math.sin(4*t));p.rotation.y=.22*Math.sin(3*t);});
        }
      }else{
        const p=pos(0,.028,0),c=frog?leaf:red;
        oval(0,.011,0,.067,.039,.048,c,p);
        oval(0,.001,.029,.052,.027,.022,frog?0xd0dc64:peach,p);
        for(const j of [-1,1]){
          const x=j*.036;
          oval(x,.043,.013,.023,.026,.021,c,p);
          dial(x,.044,.033,.013,.007,cream,p);dial(x,.043,.036,.008,.007,ink,p);
          for(let i=1;i<=(frog?1:3);i++)stem([x,.019,.011-i*.016],[.084*j,-.025,-.08+.041*i],.007,c,p);
          if(!frog){
            stem([x,.011,.018],[.095*j,.042,.03],.006,c,p);
            oval(.095*j,.042,.03,.02,.018,.023,c,p);
          }
        }
        ticks.push(t=>p.scale.y=.98+Math.sin(t*4)*.07);
      }
      pitch=.17;view=.53;aim=.063;break;
    }
    case 'bridge':case 'boat':case 'tent':{
      const plane=(a,b,c,color)=>{
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...b],3));
        g.computeVertexNormals();mesh(g,color,0,0,0);
      };
      if(kind==='tent'){
        for(const s of [-1,1]){
          box(.061*s,.084,0,.206,.004,.223,s<0?ocean:cobalt).rotation.z=-.943*s;
          plane([0,.166,.112],[s*.123,0,.112],[s*.054,0,.112],sky);
        }
        plane([0,.166,.109],[.063,.001,.109],[-.064,.001,.109],ink);
        stem([0,.175,.112],[.14,.003,.184],.0018,cream);
        stem([0,.175,.112],[-.14,.003,.184],.0018,cream);
      }else if(kind==='boat'){
        box(0,.022,0,.209,.041,.092,cobalt);box(0,.044,0,.221,.011,.093,cream);
        cyl(0,.157,0,.003,.232,wood);
        const sail=pos(0,0,0);plane([.005,.21,0],[.005,.061,0],[.12,.061,0],white);
        plane([-.003,.264,0],[-.117,.064,0],[-.003,.064,0],peach);
        sail.add(item.children[item.children.length-1]);sail.position.y=0;
        spin(sail,'y',2.4,.21);aim=.14;
      }else{
        for(let i=-6;i<=6;i++){
          const h=.061*(1-i*i/41)+.027;
          if(late||i!==0)box(.021*i,h,0,.02,.012,.123,0xe09355).rotation.z=-i*.132;
          for(const j of [-1,1])box(i*.021,h*.63,.049*j,.006,h*.93,.007,wood);
        }
        for(const j of [-1,1])curve([[-.13,.046,j*.05],[0,.109,j*.05],[.13,.046,j*.05]],.004,red);
        if(!late)box(.021,.005,.086,.02,.012,.122,cream).rotation.y=1;
      }pitch=.35;view=.83;break;
    }
    case 'bloom':case 'flower':{
      const flat=kind==='flower';
      if(flat){sheet(0,0,.164,.24,cream);paper();}
      const count=flat?1:late?3:6;
      for(let j=0;j<count;j++){
        const x=flat?0:.08*Math.cos(2.4*j),z=flat?-.04:.062*Math.sin(2.4*j),y=flat?.013:.23+.05*Math.cos(j*4);
        stem([0,flat?.014:.007,flat?.102:0],[x,y,z],.004,leaf);
        const p=petals(x,y,z,.047,[red,peach,lilac,cream][j%4],item,flat?-Q:-.2);
        if(!flat)spin(p,'z',2.6+j,.11);
        oval(x*.5+.016,flat?.013:y*.58,flat?.014:z*.55,.014,.01,.041,leaf).rotation.y=-.64;
      }
      if(!flat){cyl(0,.09,0,.069,.165,cream,.014);cyl(0,.054,0,.036,.016,red);aim=.155;view=.882;}
      break;
    }
    case 'sketch':case 'album':case 'map':case 'cards':case 'post':case 'book':
    case 'tickets':case 'star':case 'form':default:{
      paper();
      const card=kind==='cards',stars=kind==='star',tickets=kind==='tickets',album=kind==='album';
      const nPage=card?4:tickets?2:1;
      for(let i=0;i<nPage;i++){
        const x=card?(i-1.5)*.042:tickets?(i?-.024:.016):0;
        const z=tickets?.08*i:0,w=card?.091:.225,d=card?.141:tickets?.105:.179;
        const base=sheet(x,z,w,d,stars?night:cream,.007+.005*i,card?(2-i)*-.26:i*.27-.18);
        const bar=(x,z,w,d,c)=>box(x,.003,z,w,.001,d,c,base);
        if(card){
          bar(0,0,w-.01,d-.01,i===3?red:cobalt);bar(0,0,w-.018,d-.018,night).position.y=.004;
          sparkle(0,.006,0,.03,lemon,base).rotation.x=-Q;
        }else if(tickets||kind==='post'){
          bar(-w*.38,0,w*.17,d,red);bar(.014,-d*.24,.109,.014,night);
          for(let j=0;j<4;j++)bar(.014,d*(j*.121-.04),.13,.003,wood);
          for(let j=0;j<21;j++)bar(.083+.0015*j,.005,.001*(1+j%2),.075,ink);
        }else if(kind==='book'||album){
          bar(0,0,w-.01,d-.012,album?ink:ocean);
          for(let j=0;j<(album?2:1);j++){
            const x=album?(j?-.051:.051):0;
            box(x,.006,0,.092,.003,.11,white,base);
            box(x,.008,-.008,.084,.003,.082,sky,base);
            oval(x-.016,.01,.006,.022,.003,.026,night,base);
            oval(x+.016,.01,.011,.017,.003,.018,cobalt,base);
            oval(x+.018,.01,-.027,.008,.003,.008,lemon,base);
          }
        }else if(stars||kind==='map'||kind==='sketch'){
          const path=[];
          for(let j=0;j<8;j++){
            const x=-.094+.026*j,z=.043*Math.cos(j*1.45);
            path.push([x,.006,z]);
            if(stars||kind==='map')oval(x,.007,z,j===7?.009:.005,.003,.005,stars?lemon:red,base);
            if(stars)sparkle(x,.008,z,.011,cream,base).rotation.x=-Q;
            if(kind==='map')bar(x,.045-.013*(j%4),.016,.018,0xa3cbc3);
          }
          if(kind==='sketch'){
            hoop(.017,.006,-.051,.018,.002,ink,base).rotation.x=Q;
            curve([[-.076,.006,-.003],[-.021,.006,-.034],[.018,.006,-.03],[.071,.006,-.074]],.0028,ink,base);
            curve([[.018,.006,-.033],[.012,.006,.015],[-.041,.006,.043],[-.068,.006,.076]],.0025,ink,base);
            curve([[.013,.006,.006],[.053,.006,.028],[.042,.006,.065]],.0023,ink,base);
          }else curve(path,.0016,stars?white:cobalt,base);
        }else{
          for(let j=-3;j<=3;j++)bar(-.025,.017*j,.126,.003,j===-3?ink:night);
          hoop(.064,.005,.026,.019,.003,red,base).rotation.x=Q;
        }
      }
      if(!card)pen(.112,.031,1.29,accent);
    }
  }
  const center=V(root.position.x,root.position.y+aim,root.position.z);
  base.scale.x=Math.min(.172,view*.204);
  return {root,center,pitch,view,kind,
    animate(t){for(const fn of ticks)fn(t);},
    dispose(){
      root.removeFromParent();
      root.traverse(m=>m.geometry?.dispose());
      for(const m of materials.values())m.dispose();
    }
  };
}
