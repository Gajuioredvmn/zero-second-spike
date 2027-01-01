// Portside sports district. Permanent objects use metres just like the skinned
// players. Low inlays lie on Ground itself and never snag a foot or path.
import {emblem} from './courtpaint.js';
const navy='#213759',slate='#496681', teal='#068995', red='#f15d3f',
  cream='#fff3d5',steel='#a9bac7',amber='#ffbd4d',ivory='#f6f4e8', sides=[-1,1];
const pi=Math.PI;

function paving(g){
  const strip=(c,x,z,X,Z,w)=>{
    const d=Math.hypot(X-x,Z-z),u=(Z-z)*w/(d*2),v=(x-X)*w/(d*2);
    g.poly('plain',c,[[x-u,z-v],[x+u,z+v],[X+u,Z+v],[X-u,Z-v]]);
  };
  // The two coloured lanes bring players from the crosswalk to the first net.
  for(const d of sides){
    const x=10+1.72*d;
    g.rect('tile',d<0?'#6f94a1':'#cc8877',Math.min(x,x+.42*d),4.8,Math.max(x,x+.42*d),14.5);
    for(const j of [-.10,.53]){
      strip('#96826c',x+.03*d+j*d,4.8,x+.03*d+j*d,14.5,.09);
      strip(cream,x+j*d,4.8,x+j*d,14.5,.045);
    }
    for(let i=0;i<6;i++){
      const z=5.05+1.67*i;
      strip(ivory,x+.03*d,z,x+.22*d,z+.17,.06);
      strip(ivory,x+.21*d,z+.17,x+.405*d,z,.06);
    }
    strip('#819db2',5.43,10+d*4,5.43,10+d*4.3,.23);
  }
  for(const [r,c] of [[1.54,'#ccb89d'],[1.49,'#906e59'],[1.45,cream],[1.38,'#65939e'],[1.27,'#e8d5ae'],[1.23,'#f2f0db']]){
    g.disc('tile',c,10,8,r);
  }
  // Vitreous tile volleyball mosaic inset in the pavement.
  const part=(rot,c)=>{
    const p=(x,z)=>[10+x*Math.cos(rot)-z*Math.sin(rot),8+z*Math.cos(rot)+x*Math.sin(rot)];
    g.poly('tile',c,[[.06,.018],[.29,-.14],[.55,-.42],[.73,-.86],[.91,-.68],[1.06,-.42],
      [1.18,.048],[.96,.38],[.6,.57],[.28,.6],[.18,.32]].map(([x,z])=>p(x,z)));
    g.poly('tile',c,[[.60,.62],[.92,.48],[1.11,.27],[1.,.57],[.87,.81],[.48,1.03],[.304,.68]].map(([x,z])=>p(x,z)));
  };
  part(0,'#da775f');part(2*pi/3,'#88b7bc');part(-2*pi/3,'#466d89');
  for(const [a,c] of [[14.57,'#637f8b'],[14.64,'#dbb88c'],[15.04,'#638799']]){
    g.rect(a===14.64?'tile':'plain',c,3.8,a,20.2,a+(a===14.64?.40:.055));
  }
  for(const x of [-50,-22,10])for(const d of sides){
    const z=3.78*d;
    g.rect('tile','#e5ad4e',x-2.45,z-.25,x+2.45,z+.25);
    g.rect('plain','#e2cfab',x-2.5,z-.34,x+2.5,z-.26);
    for(let j=-11;j<=11;j++){
      g.rect('plain','#f5ce73',x+j*.21-.064,z-.174,x+j*.21+.064,z+.19);
    }
  }
  // Mark parking bays on the slower side lanes.
  for(const [x,z] of [[-72,1.95],[-37,-1.95],[-5.5,-1.95],[22.4,1.95],[27.2,1.95]]){
    for(const d of sides){
      strip('#eee8da',x+2.34*d,z-1.04,x+2.34*d,z+1.04,.063);
      strip('#eee8da',x+2.34*d,z-1.04*Math.sign(z),x+1.91*d,z-1.04*Math.sign(z),.067);
    }
  }
}

function tile(g,w,h,d,mode){
  const dark=d<0?'#195576':'#ba4431',c=d<0?teal:red;
  g.fillStyle=dark;g.fillRect(0,0,w,h);
  const poly=(color,...points)=>{
    g.beginPath();g.fillStyle=color;for(const [x,y]of points)g.lineTo(x*w,y*h);g.fill();
  };
  poly(c,[0,0],[1,0],[1,.88],[0,.98]);
  poly('#ffffff1e',[.08,0],[.48,0],[.02,1],[0,1]);
  poly('#00072c14',[1,.01],[1,1],[.54,1]);
  if(mode==='flag'){
    g.fillStyle=cream;g.fillRect(0,h*.024,w,h*.031);
    emblem(g,'plaza',w*.5,h*.40,w*.40,cream,amber);
    g.font='900 '+Math.round(w*.41)+'px sans-serif';g.fillStyle=cream;
    g.textAlign='center';g.textBaseline='middle';g.fillText('01',w*.5,h*.77);
  }else{
    emblem(g,'plaza',h*.52,h*.51,h*.41,cream,amber);
    g.fillStyle=cream;g.font='900 '+Math.round(h*.38)+'px sans-serif';
    g.textAlign='left';g.textBaseline='middle';g.fillText('球館廣場',h*1.08,h*.40,w-h*1.26);
    g.font='900 '+Math.round(h*.17)+'px sans-serif';g.fillText('HARBOR   /   01',h*1.08,h*.75,w-h*1.26);
  }
}

function arcade(t,b,S){
  // Leave the centre open to the ferris wheel. Each half carries a cantilever,
  // pendants, vertical pennants and the two steel cables that take the load.
  for(const d of sides){
    const x=10+3.83*d,z=14.61;
    b.at(x,z);
    const color=d<0?teal:red;
    t.wall(x-.39,z-.42,x+.39,z+.42);
    b.as('stone').block(0,0,0,.74,.21,.81,'#8794a4');
    b.block(0,.21,0,.62,.44,.68,'#cbcdc5');
    b.as('metal').block(0,.65,0,.48,.09,.54,navy);
    for(const a of sides){
      b.box(a*.144,2.85,0,.127,4.36,.42,slate);
      b.box(a*.144,2.68,-.217,.115,3.91,.034,steel);
    }
    b.as('flat').box(0,2.58,0,.23,3.84,.37,navy);
    b.box(0,.88,0,.44,.20,.49,color);
    b.box(0,.998,0,.43,.03,.49,amber);
    b.box(0,4.94,0,.44,.17,.52,cream);
    b.box(0,5.09,0,.31,.15,.34,slate);
    b.as('lamp').ball(0,5.22,0,.14,'#ffcf78',.96,1.26,.96,null,8);
    for(const a of sides){
      b.as('metal').rod([.09*d,4.91,.19*a],[-2.46*d,4.22,.26*a],.026,slate,5);
      b.rod([.07*d,4.91,.18*a],[1.63*d,4.22,.26*a],.024,slate,5);
      b.rod([0,3.12,a*.19],[-1.34*d,4.10,a*.32],.069,navy,5);
      b.box(-.40*d,4.08,.46*a,4.38,.19,.13,navy);
      b.box(-.40*d,4.16,.48*a,4.42,.063,.116,color);
    }
    b.as('wood');
    for(let i=-5;i<9;i++)b.box(-.315*i*d,4.20,0,.191,.115,1.30,i%2?'#cd8954':'#e8b478');
    for(let i=0;i<3;i++){
      const p=-d*(1.05+i*.59),y=3.21+i*.145;
      b.as('metal').rod([p,4.09,0],[p,y+.23,0],.012,navy,5);
      b.cyl(p,y+.15,0,.071,.12,navy,.048,7);
      b.as('lamp').ball(p,y,0,.134,i%2?amber:cream,.89,1.24,.89,null,9);
      b.as('metal').cyl(p,y-.16,0,.072,.03,color,.064,6);
    }
    const tx=-d*1.99;
    b.as('metal').rod([tx,4.06,-.33],[tx,3.87,-.33],.013,navy,5);
    b.rod([tx+.52*d,4.06,-.33],[tx+.52*d,3.87,-.33],.013,navy,5);
    b.box(tx+.26*d,3.87,-.33,.67,.043,.051,cream);
    b.as('flat').box(tx+.26*d,3.17,-.33,.606,1.36,.012,cream);
    for(const a of sides)S.put(b.M,tx+.26*d,3.17,-.33+a*.01,.597,1.35,
      (g,w,h)=>tile(g,w,h,d,'flag'),{px:109,ry:a<0?pi:0});
    b.as('metal').box(.97*d,2.09,0,1.54,.66,.1,navy);
    b.box(1.60*d,1.01,0,.068,2.02,.07,slate);
    t.post(x+1.6*d,z,.09);
    // The board itself is at eye height and cannot be walked through.
    t.wall(Math.min(x,x+d*1.64)-.04,z-.1,Math.max(x,x+d*1.64)+.04,z+.1);
    for(const a of sides)S.put(b.M,.97*d,2.09,a*.054,1.47,.575,
      (g,w,h)=>tile(g,w,h,d,'sign'),{px:109,ry:a<0?pi:0});
    b.end();
    // A dense patch of leaves, not a solid billboard.
    t.tub(b,x+.92*d,z-.51,1.41,.69,['#ff745c','#ffd56a','#fff9db']);
    t.tub(b,x+.92*d,z+.49,1.41,.62,['#f79bb1','#fff6cf']);
  }
}

// Kerb lines, storm drains, cast-iron inspection covers and brass reflectors.
function street(b){
  // Walkable surfaces share the sole plane (0). Keep relief in the available
  // 30 mm above the ground depth mask, including the tops of the studs.
  const iron='#5c6c7f',deep='#364257';
  const plate=(x,z,w,d,top,color,yaw=0)=>b.box(x,top-.004,z,w,.008,d,color,yaw);
  const disc=(x,z,r,top,color,sides=22)=>b.cyl(x,top-.004,z,r,.008,color,r,sides);
  for(const d of sides){
    for(const [a,e] of [[-82,-52.6],[-47.4,-24.6],[-19.4,7.4],[12.6,31.2],[40.8,53.4]]){
      for(let x=a;x<e;x+=2.1){
        const len=Math.min(2.1,e-x);
        if(len<.12)continue;
        b.as('stone');plate(x+len*.5,3.24*d,len-.018,.24,-.001,'#e3decc');
        plate(x+len*.5,3.095*d,len-.018,.065,-.006,'#9da3a6');
      }
    }
    for(let i=-7;i<=4;i++){
      const x=i*10+4,z=d*2.83;
      if(Math.abs(x+22)<5||Math.abs(x-36)<6)continue;
      b.as('metal');plate(x,z,.67,.278,-.014,iron);plate(x,z,.58,.23,-.008,deep);
      for(let k=-4;k<=4;k++)plate(x+.064*k,z,.018,.23,-.001,steel);
    }
  }
  for(const x of [-76,-57,-33,-10,4,18,34,47]){
    const z=Math.sin(x)*.53;
    b.as('metal');disc(x,z,.35,-.02,iron);
    disc(x,z,.29,-.014,deep);
    disc(x,z,.268,-.008,iron);
    for(let i=0;i<8;i++){
      const t=i*.785;
      disc(x+Math.cos(t)*.236,z+Math.sin(t)*.236,.012,-.001,steel,4);
      plate(x+Math.cos(t)*.154,z+Math.sin(t)*.154,.061,.027,-.001,steel,-t);
    }
  }
}
export function promenade(t,S){
  paving(t.gr);
  t.part(b=>{arcade(t,b,S);street(b);});
}
