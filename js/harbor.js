// Harbour landmarks. One metre per unit, like the courts. All motion follows
// elapsed local time; none of it consumes the match random stream.
import * as THREE from './vendor/three.module.min.js';
import { Solid } from './ground.js';
import { emblem } from './courtpaint.js';

const pi=Math.PI, H=pi/2, both=[-1,1], cream='#fff5d9', white='#f7fbfc',
  frame='#425779', ink='#1a3257',aqua='#3ec5ca',red='#ef603d',amber='#ffc459';
const arm=(b,x,y,z,r,h,c,segments=14)=>b.cyl(x,y,z,r,h,c,r,segments,new THREE.Euler(H,0,0));

function structure(t,b,x,y,z,a=0){
  const o=b.done();o.position.set(x,y,z);o.rotation.y=a;t.g.add(o);return o;
}

// A cast-iron waterfront wheel with suspended cabins. The rim and the hubs
// share a pivot; the cabins translate in the plane but stay upright.
function pier(t){
  const x=-1,z=133,r=21.7,h=26,count=20,rot=-.15;
  t.part(b=>{
    b.at(x,z,rot);
    b.block(0,0,0,42,.68,8.5,frame);
    b.box(0,.94,0,42,.66,8.5,cream);
    for(const s of both){
      for(const k of both){
        b.rod([s*11,1,k*3.2],[s*.45,h,k*2.2],.75,red,7,.40);
        b.rod([s*11.8,1,k*3.2],[s*1,h,k*2.2],.22,cream,6);
      }
      b.box(0,3.5,s*3.2,20,.62,.52,red);
      arm(b,0,h,s*2.84,3.28,.44,red,24);
      arm(b,0,h,s*3.08,2.72,.23,cream,24);
      arm(b,0,h,s*3.2,1.52,.22,aqua,22);
      b.as('wall').block(14*s,0,0,7.6,4.4,5,white);
      b.as('flat').box(14*s,4.48,0,8.1,.34,5.2,aqua);
      for(let i=-2;i<=2;i++)b.box(14*s+i*1.21,2.2,-2.51,1.05,2.87,.09,frame);
    }
    arm(b,0,h,0,1.05,6.3,frame);
    b.end();
  });
  const rim=new Solid(),colors=[red,amber,'#66bf88',aqua,'#4f75bf','#ed89a6'];
  const L=[],origin=new THREE.Group();origin.position.set(x,h,z);origin.rotation.y=rot;t.g.add(origin);t.horizons.push({mesh:origin,deck:false});
  const pos=(a,R,d)=>[Math.cos(a)*R,Math.sin(a)*R,d];
  for(let i=0;i<count;i++){
    const a=i*pi*2/count,u=2*pi/count;
    for(const s of both){
      const d=s*1.68;
      for(const v of [r-2,r-.13]){
        rim.as(v===r-2?'flat':'lamp').rod(pos(a,v,d),pos(a+u,v,d),.21,v===r-2?red:cream,5);
      }
      rim.as('flat').rod(pos(a,r,s*1.68),pos(a+u,r-2,d),.12,red,5);
      rim.rod(pos(a,r-2,d),pos(a+u,r,d),.09,red,5);
      rim.rod(pos(a,1,s*2),pos(a,r,d),.1,i%2?white:amber,4);
    }
    rim.rod(pos(a,r,-1.86),pos(a,r,1.86),.18,frame,5);
    L.push(a);
  }
  const wheel=rim.done();origin.add(wheel);
  // One instance batch for all gondolas, tinted along the circumference.
  const b=new Solid();
  b.rod([0,.21,0],[0,-.51,0],.065,frame,5);
  b.box(0,-1.6,0,2.47,2.13,2.14,'#f2efec');b.as('lamp').box(0,-1.34,0,2.54,1.16,2.21,'#355980');b.as('flat');
  for(const i of both)for(const j of both)b.box(i*1.23,-1.32,j*1.08,.13,1.19,.12,cream);
  b.box(0,-.62,0,2.63,.27,2.29,white);
  b.box(0,-2.54,0,2.32,.62,2,white);
  const base=b.done(),cars=new THREE.InstancedMesh(base.geometry,base.material,count);
  for(const [i] of L.entries())cars.setColorAt(i,new THREE.Color(colors[i%colors.length]).lerp(new THREE.Color(white),.26));
  cars.boundingSphere=new THREE.Sphere(new THREE.Vector3(),r+4);origin.add(cars);
  const mat=new THREE.Matrix4();
  return time=>{
    const a=time*.026;
    wheel.rotation.z=a;
    for(let i=0;i<count;i++)cars.setMatrixAt(i,mat.makeTranslation(...pos(L[i]+a,r,0)));
    cars.instanceMatrix.needsUpdate=true;
  };
}

function elevated(t) {
  // The train crosses the road bridge above its truss, behind the river court.
  const z=113,h=8.9;
  t.part(b=>{
    b.at(-16,z);b.as('stone');
    for(let i=-114;i<139;i+=16){
      if(Math.abs(i-52)<7)continue;
      b.box(i,3.85,0,1.29,8.2,2.15,'#e1e3db');
      b.box(i,7.56,0,1.89,.95,4.18,'#c3ced2');b.box(i,7.02,0,1.46,.58,3.34,'#b9c2ca');
      b.box(i,.37,0,2.41,1.4,3.14,'#84a8bd');
    }
    b.as('metal').box(8,h-.68,0,260,1.27,4.49,'#92a4b5');
    for(const d of both){
      b.box(8,h-.54,2.25*d,260,.63,.08,'#408092');
      b.box(8,h+.08,2.25*d,260,.36,.16,white);
      b.box(8,h,.65*d,260,.13,.1,ink);
      b.box(8,h+1,2.21*d,260,.08,.07,frame);
      for(let i=-120;i<139;i+=4)b.box(i,h+.45,2.21*d,.06,1,.07,frame);
    }
    for(let i=-114;i<139;i+=16){
      b.box(i,h+2.74,1.97,.17,5.5,.14,frame);b.box(i,h+5.43,.72,.18,.19,3.02,frame);
    }
    b.box(8,h+5.1,0,260,.034,.038,frame);b.end();
  });
  const m=new Solid();
  for(let i=-1;i<=1;i++){
    m.at(i*14.9,0);m.box(0,.32,0,14.8,.32,2.24,frame);
    m.box(0,1.89,0,14.51,2.86,2.62,cream);
    m.box(0,3.39,0,14.07,.20,2.4,white);m.box(0,3.61,0,4,.34,1.68,'#b9c9d4');
    for(const d of both){
      m.box(0,1.11,d*1.325,14.43,.43,.07,aqua);
      m.box(0,1.39,d*1.33,14.46,.095,.06,i===0?amber:red);
      for(let j=-5;j<=5;j++){
        const x=j*1.24;
        if(Math.abs(j)===4)m.box(x,1.83,d*1.34,1.20,2.6,.066,red);
        m.as('lamp').box(x,2.29,d*1.37,Math.abs(j)===4?.82:1.075,1.02,.046,'#425c80');m.as('flat');
      }
      m.box(d*7.25,2.24,0,.085,1.23,2.44,ink);m.box(d*7.25,1.37,0,.1,.37,2.66,red);
      m.box(d*5,.19,0,2.7,.45,2.32,ink);
    }
    m.end();
  }
  const train=structure(t,m,-154,h,z);t.horizons.push({mesh:train,deck:false});
  return time=>{train.position.x=174-((time*11.4+98)%351);};
}


// New commercial and residential silhouettes. Glass floors have a light
// concrete edge and 3.25 m spacing. Vary setbacks, roof plants and antennas.
function tower(b,x,z,w,d,n,i,y=0) {
  const h=n*3.25, style=i%4,
    c=['#efdfd1','#e6ebf3','#c6dce4','#efefdc'][style],
    tint=['#708bb3','#557f9f','#4d83a3','#7d95ad'][style],
    trim=['#bf7860','#4a848b','#497395','#dab17f'][style];
  b.at(x,z,0,y);b.as('flat');
  b.box(0,h*.5,0,w,h,d,c);b.box(0,h-.32,0,w+.42,.54,d+.44,trim);
  b.box(-w*.13,h+1.03,0,w*.51,2.14,d*.43,c);
  if(i%3===1){
    b.cyl(0,h+4.5,0,.13,5,'#796f7b',.042,4);
    b.cyl(0,h+6.58,0,.17,1,red,.133,4);
  }
  for(let side=0;side<4;side++) {
    const W=side%2?d:w,D=side%2?w:d;
    b.at(0,0,H*side);
    if(style===2){
      b.pane(0,h*.50,D*.5+.06,W-.6,h-1,false);
      for(let k=-2;k<=2;k++)b.box(k*W*.18,h*.5,D*.5+.09,.17,h,.13,c);
    }
    for(let j=0;j<n;j++){
      const Y=j*3.25+1.89;
      if(style===2){
        b.box(0,Y-1.1,D*.5+.12,W,.16,.23,c);continue;
      }
      const X=style===3&&j%3===0?W*.12:0;
      b.as('apartment').quad([[-W*.34+X,Y-.94,D*.5+.05],[W*.34+X,Y-.94,D*.5+.05],[W*.34+X,Y+.94,D*.5+.05],[-W*.34+X,Y+.94,D*.5+.05]],
        [tint,tint,'#abdcef','#94b8da'],[0,0,1]);b.as('flat');
      if(style===0)b.box(X,Y-.93,D*.5+.1,W*.79,.31,.53,trim);
    }
    if(style!==2)for(const k of [-1,0,1])b.box(k*W*.173,h*.5,D*.5+.06,.23,h,.17,c);
    if(style===1)b.box(W*.402,h*.5,D*.5+.076,W*.11,h,.24,trim);
    b.end();
  }
  b.end();
}

function skyline(t){
  // Group by neighbourhood, never draw an entire invisible skyline.
  const band=(count,f,base=0)=>{
    for(let i=0;i<count;i+=4){
      const b=new Solid();
      for(let j=i;j<Math.min(i+4,count);j++){
        const [x,z,n]=f(j);tower(b,x,z,9+(j*7%4),9+(j*3%5),n+1,j,base);
      }
      t.horizons.push({mesh:structure(t,b,0,0,0),deck:base<0});
    }
  };
  band(12,i=>[-85+15*i,-84-Math.sin(i*1.73)*6,6+Math.floor(6*(1+Math.sin(i*4.14))*.5)]);
  band(7,i=>[-104-i%3*4,-42+i*19,5+i*5%7]);
  band(11,i=>[-86+17*i,151+i%3*5,6+(i*11%7)]);
  band(18,i=>{
    const a=i*pi/9,r=59+(i*3)%4*9;
    return [240+Math.cos(a)*r,Math.sin(a)*r,9+(i*5%8)];
  },-16);
}


function waterfront(t){
  // Navigation light at the end of a breakwater and sloops out in the bay.
  t.part(b=>{
    b.at(106,6);
    b.as('stone').cyl(0,.35,0,5.7,.86,'#8496a7',4.96,16);
    for(let i=0;i<16;i++){
      const a=i*2.4;
      b.ball(Math.cos(a)*5,.48,Math.sin(a)*5,1.3,i%2?'#718797':'#627687',1,.5+.16*Math.sin(i),.78,null,5);
    }
    b.cyl(0,1.09,0,3.91,.83,'#ddd7ce',3.76,16);
    for(let j=0;j<5;j++)b.cyl(0,2.96+j*2.94,0,2.35-.18*j,2.96,j%2?red:cream,2.17-.18*j,18);
    for(let j=0;j<3;j++)b.box(-1.94+.39*j,4.85+j*4.4,-1.07+.2*j,.24,.74,.4,ink,-.46);
    b.cyl(0,16.24,0,2.1,.32,ink,2.2,18);
    b.cyl(0,17.43,0,1.22,2.14,'#ffe47e',1.22,12);
    b.cyl(0,18.92,0,1.63,1.1,red,.22,16);
    for(let i=0;i<12;i++){
      b.at(0,0,i*pi/6);
      b.cyl(1.25,17.43,0,.055,2.15,ink,.055,5);
      b.cyl(2.04,16.92,0,.038,1.12,ink,.038,5);
      b.rod([2.04,17.46,0],[1.77,17.46,1.02],.045,ink,4);
      b.end();
    }
    b.cyl(0,20,0,.057,1.4,frame,.057,6);b.end();
  });
  const sails=[];
  for(const [x,z,c,rot,scale] of [[98,33,red,-1.65,1],[129,64,aqua,-1.18,1.33],[103,81,amber,.9,.72],[120,-24,'#4975b9',1,1.2]]){
    const b=new Solid();
    b.prism([[-3,.78],[3.6,.94],[2.1,-.08],[-2.6,-.07]],-.88,.88,white);
    b.box(0,.38,0,5.34,.16,1.82,c);
    b.cyl(0,4.7,0,.054,8.11,frame,.036,6);
    b.prism([[-.08,8.48],[-3.46,1.42],[-.08,1.12]],-.022,.022,white);
    b.prism([[.14,7.32],[.14,1.42],[3.55,1.71]],-.025,.025,c);
    for(const d of both){
      b.rod([-.13,3.02,d*.035],[-2.62,3.26,d*.035],.16,c,4);
      b.rod([.15,2.56,d*.034],[2.76,2.77,d*.034],.115,cream,4);
    }
    const o=structure(t,b,x,0,z,rot);t.horizons.push({mesh:o,deck:false});o.scale.setScalar(scale);sails.push([o,z,rot]);
  }
  return time=>{
    for(const [o,z,a] of sails){
      o.position.z=z+5*Math.sin(time*.08+z);o.position.y=.08+.11*Math.cos(time*1.62+a);
      o.rotation.z=.041*Math.sin(time*1.7+z);
    }
  };
}

// Bands of glazing under the arch follow the original span. Two deep fins frame
// the public doors so the building is readable from across the playing surface.
function facade(t,b,S) {
  b.at(10,-7.43);
  for(const d of both){
    b.as('flat');
    for(let i=0;i<8;i++){
      const x=3.39+i*1.64,w=1.56,h=4.98*Math.sqrt(1-((x+w*.5)/17.48)**2);
      b.pane(x*d,6.52+h*.46,.038,w,h*.89);
      b.box((x+.78)*d,6.42+h*.5,.081,.116,h,.16,white);
      b.box(x*d,6.43+h*.45,.079,1.61,.084,.135,white);
    }
    for(let i=0;i<15;i++){
      const pt=a=>[d*Math.sin(a)*17.68,6.34+5.42*Math.cos(a),.18];
      b.rod(pt(i*pi/30),pt((i+1)*pi/30),.195,white,7);
    }
    b.box(10.15*d,6.31,0,14.19,.45,.61,frame);
    b.box(10.15*d,6.53,.32,14.16,.09,.04,aqua);
    b.box(17.43*d,3.29,-.38,.55,6.5,1.62,white);
    b.rod([17.37*d,6.32,.12],[14.92*d,.18,.16],.24,white,6);
    for(const x of [5.14,8.42,11.84,15.1]){
      b.box(x*d,3.29,-.15,.24,5.7,.96,white);
      b.box(x*d,3.31,.344,.11,5.54,.036,'#80c3ce');
    }
    b.box(4.31*d,.53,2.43,.59,1.08,.61,ink);
    b.box(4.31*d,3.86,2.43,.58,.53,.57,frame);
    b.rod([4.31*d,3.26,2.43],[3.37*d,4.18,2.43],.064,aqua,5);
    for(let j=0;j<4;j++)b.box(d*(.91+j*.69),4.11,2.54,.42,.067,.21,'#fff4c3');
  }
  for(let i=0;i<3;i++)b.box(0,5.83+i*.105,0,7.08,.051,.91,i===0?red:ink);
  // Faceted ring just outside the ball, set forward of the glass reveal.
  for(let i=0;i<40;i++){
    const p=a=>[Math.cos(a)*3.18,8.62+Math.sin(a)*3.18,.099];
    b.rod(p(i*pi/20),p((i+1)*pi/20),.107,ink,6);
  }
  b.end();
  // Fluted ticket and souvenir windows under an open arcade on either side.
  for(const d of both){
    b.at(10+d*15.99,-7.18);
    b.box(0,1.53,0,1.86,2.89,.36,frame);
    b.box(0,1.57,.21,1.62,1.42,.16,ink);
    b.pane(0,1.62,.304,1.42,1.14,true);
    b.box(0,1.042,.44,1.91,.091,.51,cream);
    b.box(0,2.82,.27,2.19,.17,1.26,red);
    S.board(b.M,0,2.51,.198,1.74,.39,d>0?'紀念品':'售票口',{bg:ink,c:cream,k:.72});
    t.wall(10+d*15.99-.94,-7.43,10+d*15.99+.94,-6.51);
    b.end();
  }
}

function mural(k,i){
  return(g,w,h)=>{
    const park=k==='park',sky=park?'#4e9d98':'#266c8e', sea=park?'#286c6d':'#183c72',rim=park?'#fad699':'#ff8560';
    g.scale(w/400,h/150);
    g.fillStyle=sky;g.fillRect(0,0,400,150);
    g.fillStyle=cream;g.beginPath();g.arc(95,60,43,0,pi*2);g.fill();
    for(let j=0;j<3;j++){
      g.fillStyle=[rim,sky,sea][j];g.beginPath();g.moveTo(0,82+j*24);
      g.bezierCurveTo(140,156-j*55,134,7+j*35,400,56+j*25);g.lineTo(400,150);g.lineTo(0,150);g.fill();
    }
    for(let j=0;j<3;j++)emblem(g,k,56+74*j,94-40*Math.sin(j+i),25-j*5,j?'#fff7db':sea,rim);
    g.fillStyle=cream;g.font='bold 30px sans-serif';g.textAlign='right';
    g.fillText((park?['晨光','深呼吸','並肩','慢慢走','午後']:['向海','起跳','並肩','全力','港灣'])[i],378,86);
    g.fillStyle=rim;g.fillRect(314,94,61,4);
    g.font='bold 13px sans-serif';g.fillStyle=cream;g.fillText(park?'GARDEN WALK':'HARBOR CLUB',377,128);
  };
}
function lanes(t,b,S){
  for(const d of both)for(let i=0;i<5;i++){
    const k=d<0?'park':'plaza',z=11.6+i*8.1,a=d>0?H:-H;
    b.at(d<0?-35.13:-8.87,z,a);
    const trim=(d<0?['#557f76','#d38256','#667a7b','#5c8178','#ce8469']:['#41567a','#629696','#3c6380','#aa6977','#5aa798'])[i];
    b.as('wood');
    for(const s of both){
      b.box(s*3.45,3,0,.17,6.14,.27,trim);
      b.box(s*1.84,4.04,.19,2.27,.105,.53,cream);
      b.box(s*1.84,5.78,.18,2.2,.15,.54,trim);
      b.box(s*1.84,4.21,.35,1.91,.32,.39,trim);
      for(let j=-2;j<=2;j++){
        const x=s*1.84+j*.36;
        b.ball(x,4.45,.38,.18,j%2?'#84b655':'#60985f',1.44,.83,1,null,5);
        b.ball(x+.09,4.59,.44,.07,i%2?'#ff9f9f':'#ffda61',1.1,.72,1,null,5);
      }
    }
    b.as('flat');
    b.box(0,3.45,.07,7.12,.25,.4,trim);
    b.box(0,3.66,.17,7.26,.11,.56,'#ffeecb');
    // Leave the existing ground-floor service door free.
    b.box(0,1.91,.115,3.34,1.51,.19,cream);
    S.put(b.M,0,1.91,.22,3.22,1.39,mural(k,i),{px:56});
    b.box(0,6.42,.03,7.6,.19,.23,trim);
    for(const s of [-1,0,1]){
      b.rod([1.65*s,2.85,.16],[1.65*s,3.24,.61],.034,ink,5);
      b.cyl(1.65*s,3.21,.64,.127,.15,frame,.085,8);
    }
    b.end();
  }
}

export class Harbor {
  constructor(t,S){
    t.part(b=>facade(t,b,S));
    t.part(b=>lanes(t,b,S));
    this.wheel=pier(t);this.rail=elevated(t);this.bay=waterfront(t);
    skyline(t);
  }
  update(time){this.wheel(time);this.rail(time);this.bay(time);}
}

