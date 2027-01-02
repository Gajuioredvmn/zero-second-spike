// Street courts are also places in the walking map. Keep fittings outside
// the run-out and draw them with the town's existing geometry and sign atlas.
import * as T from './vendor/three.module.min.js';
import { buoy } from './waterfront.js';
import { ring } from './ground.js';
import { emblem } from './courtpaint.js';
import { STOPS } from './pro.js';

const white='#fffaf0', navy='#203552', steel='#56778d', silver='#c2d7e2', gold='#ffca4c';
const coral='#f35e3d', aqua='#14b8ad', timber='#99523b', oak='#d4935d';
const PI=Math.PI, both=[-1,1], axis=new T.Euler(PI/2,0,0);
function label(g,s,x,y,h,w,c=white,lean=false){
  g.font=`${lean?'italic ':''}900 ${h}px Vb,"Noto Sans TC",sans-serif`;
  g.fillStyle=c;g.textBaseline='middle';g.textAlign='center';g.fillText(s,x,y,w);
}
function dot(g,x,y,r,c){
  g.beginPath();g.arc(x,y,r,0,2*PI);g.fillStyle=c;g.fill();
}
function paint(g,c,d){
  g.fillStyle=c;g.fill(new Path2D(d));
}
function sky(g,w,h,a,b){
  const gr=g.createLinearGradient(0,0,0,h);
  gr.addColorStop(0,a);gr.addColorStop(1,b);g.fillStyle=gr;g.fillRect(0,0,w,h);
}
function rail(b,x,y,z,w,h,d,c){
  b.as('metal').box(x,y,z,w,h,d,c);
  b.box(x,y+h*.37,z+d*.5,w,.014,.015,silver);
}
function string(b,a,d,y,z,drop,n,colors){
  const pos=u=>[a+(d-a)*u,y-4*u*(1-u)*drop,z];
  for(let i=0;i<n;i++){
    const p=pos(i/n),q=pos((i+1)/n);
    b.rod(p,q,.013,navy,4);
    const [x,h]=pos((i+.5)/n),A=pos((i+.11)/n),B=pos((i+.89)/n);
    const D=[x+.053,h-.36,z+.063*Math.cos(i*1.7)];
    const pts=[A,D,D,B];
    b.quad(pts,colors[i%colors.length],[0,0,1]);
    b.quad(pts.slice().reverse(),colors[i%colors.length],[0,0,-1]);
  }
}
function banner(t,b,k,x,z,ry,h=3.85,side=1){
  const theme=STOPS[k];
  b.at(x,z,ry).as('metal');
  b.cyl(0,h*.5,0,.028,h,steel,.025,6);
  b.cyl(0,.08,0,.21,.16,navy,.127,8);
  b.cyl(0,h,0,.045,.069,theme.warm,.046,8);
  b.box(side*.366,h-.084,0,.77,.026,.037,steel);
  for(const s of both)t.S.put(b.M,side*.372,h-1.17,.012*s,.673,2.15,(g,w,l)=>{
    g.scale(w/64,l/205);sky(g,64,205,theme.c,theme.ink);
    paint(g,theme.warm,'M0 182L64 154V161L0 189ZM0 196L64 168V205H0Z');
    emblem(g,k,32,37,27);
    [...theme.tag].forEach((n,i)=>label(g,n,32,85+i*40,33,50));
  },{ry:s<0?PI:0,px:108,key:'club-'+k});
  b.end();
}
function ridgeArt(g,w,h){
  g.scale(w/1100,h/246);
  sky(g,1100,246,'#ee5d40','#ffc975');
  dot(g,757,110,94,'#ffdd78');
  for(const [x,y,s] of [[36,49,1.1],[227,80,.8],[566,55,.95],[853,40,1.1],[943,92,.93]]){
    g.save();g.translate(x,y);g.scale(s,s);
    paint(g,'#fff0bb','M-30 3L26 -3Q40 -19 66 -11Q93 -49 121 -12Q137 -16 151 -5L211 2Z');
    g.fillStyle='#ffd27a';g.fillRect(85,8,72,3);g.restore();
  }
  paint(g,'#e47a47','M0 108L86 71L203 138L284 94L417 172L508 114L536 127L607 76L681 120L764 88L837 135L953 62L1100 146V246H0Z');
  paint(g,'#b34543','M0 64L122 149L286 110L360 177L633 91L762 190L903 114L981 155L1100 62V246H0Z');
  paint(g,'#853850','M0 98L130 176L313 146L462 196L579 159L644 196L842 76L983 178L1100 103V246H0Z');
  paint(g,'#ffbb68','M739 138L842 76L906 122L852 102L842 117L836 97L818 111L816 104Z');
  paint(g,'#432f4b','M0 156Q91 218 235 187T449 186L648 171Q776 247 906 152Q1043 107 1100 116V246H0Z');
  for(let i=0;i<69;i++){
    const x=i*16,y=181+20*Math.sin(i*.41)-Math.max(0,i-53)*2.63;
    g.save();g.translate(x,y);g.scale(.65,.72+.38*Math.sin(i*5.5));
    paint(g,'#432f4b','M0 -41L-12 -12H-7L-18 6H-12L-21 35H21L13 6H18L7 -12H12Z');g.restore();
  }
  g.strokeStyle='#402f45';g.lineWidth=3;g.beginPath();g.moveTo(605,-23);g.lineTo(1100,99);g.stroke();
  for(const x of [717,939]){
    g.save();g.translate(x,(x-605)*.246-22);
    g.fillStyle=navy;g.fillRect(-4,-4,8,26);g.fillRect(-21,16,42,6);
    paint(g,white,'M-22 22H22L28 47L22 65H-22L-28 47Z');
    paint(g,'#da3a2d','M-26 47H26L20 63H-20Z');
    for(const s of both){g.fillStyle=navy;g.fillRect(s*10-8,26,16,18);}
    g.restore();
  }
  g.save();g.translate(337,117);g.transform(1,-.07,-.19,1,0,0);
  label(g,'越 過 山 嶺',3,6,80,445,'#762f40');label(g,'越 過 山 嶺',0,0,80,445);
  label(g,'S U M M I T     /     V O L L E Y B A L L',9,65,15,356,'#ffe092');g.restore();
  emblem(g,'hill',67,84,45,white,'#ffe68d');
}
function hill(t,b,l){
  b.at(-2,-18.86);
  b.as('stone').box(0,1.94,0,15.21,3.55,.104,'#faf1d2');
  t.S.put(b.M,0,1.94,.061,15.06,3.38,ridgeArt,{px:89});
  for(let i=0;i<8;i++){
    const x=-7.02+2*i;
    b.box(x,3.86,.043,.56,.14,.27,'#4e5052');
    b.as('lamp').box(x,3.78,.104,.46,.042,.11,'#fff1bd');
  }
  b.end();
  // Greenery over the retaining wall, never painted into the lettering.
  for(const x of [-9.4,-8.3,-7.7,-1.7,3.93,5.18]){
    for(let i=0;i<8;i++){
      const a=x+i*.105-.36,h=3.91-(.17+.37*(.5+.5*Math.sin(i*2.7+x)));
      for(const s of [0,1])l.quad([[a,h+.26*s,-18.66],[a+.127,h+.25+s*.34,-18.65],[a+.15,4.09,-18.69],[a-.042,4.14,-18.69]],
        ['#39704d','#479459','#96c94a','#8cc54c'],[0,.42,.9]);
    }
  }
  for(const s of both){
    const x=s*6.41;
    banner(t,b,'hill',x,13.56,PI,3.52,s);
    rail(b,x-s*1.95,1.71,13.28,3.24,.06,.075,navy);
    for(const u of [-1.55,0,1.55])b.box(x-s*1.95+u,.854,13.28,.053,1.69,.053,steel);
    t.S.put(b.M,x-s*1.95,1.13,13.20,3.2,1.08,(g,w,h)=>{
      g.scale(w/320,h/108);sky(g,320,108,'#ad3334','#712a45');
      paint(g,'#db5b3c','M55 108L121 30L186 108ZM134 108L230 8L320 108Z');
      label(g,'向上，再一分！',160,56,40,282);
    },{ry:PI,key:'ridge-stand'});
    b.as('flat').box(x-s*1.95,1.13,13.26,3.2,1.08,.022,'#a43c34');
  }
}

function skyline(g,w,h){
  g.scale(w/850,h/209);sky(g,850,209,'#282f68','#8376bf');
  dot(g,593,111,84,'#fb9c77');dot(g,593,111,72,'#ffcd89');
  for(let j=0;j<3;j++)for(let i=0;i<42;i++){
    const x=21*i+j*8,y=92+j*39+Math.cos(i*34+j*1.12)*25-Math.sin(i*1.28)*12;
    g.fillStyle=['#a979a0','#515591','#263967'][j];
    g.fillRect(x,y,19+i%6,200);
    if(i%4===0)g.fillRect(x+11,y-22,2,24);
    g.fillStyle=['#ffe09a','#e0b9c7','#47dfed'][j];
    for(let a=0;a<4;a++)if((i+a)%3)g.fillRect(x+5,y+5+a*7,10,2);
  }
  paint(g,'#3d4786','M0 0H521L354 209H0Z');
  paint(g,'#5653aa','M0 0H502L310 185L0 179Z');
  paint(g,'#43dddf','M0 183H270L350 102L278 195H0Z');
  label(g,'雲 端 球 會',195,79,61,330);
  label(g,'S K Y L I N E   /   V O L L E Y',187,136,18,320,'#86f6eb');
  g.lineWidth=3;g.strokeStyle=white;g.setLineDash([9,7]);g.beginPath();
  g.moveTo(220,223);g.bezierCurveTo(605,186,392,13,407,115);
  g.bezierCurveTo(427,230,546,96,656,80);g.stroke();
  emblem(g,'roof',699,72,85,white,'#6ff5ee');
}
function roof(t,b,l,c){
  // Slatted screen on the court side of the HVAC equipment. Maintenance
  // passage stays open behind it and the skyline remains visible above.
  b.at(-1.74,-15.14);
  for(const s of both){
    const x=5.65*s;
    for(const a of [-1.02,0,1.02])rail(b,x+a,1.3,0,.074,2.6,.102,navy);
    for(let j=0;j<12;j++)rail(b,x,.18+j*.209,.063,2.04,.118,.064,'#647499');
    b.as('flat').box(x,2.64,0,2.09,.091,.136,'#3dd4df');
  }
  b.as('metal').block(0,.086,0,9.21,2.51,.169,'#202a4d');
  t.S.put(b.M,0,1.355,.097,8.96,2.202,skyline,{px:103});
  for(const y of [.15,2.53,2.68])rail(b,0,y,0,9.44,.068,.268,silver);
  for(let i=-4;i<=4;i++){
    const x=i*1.135;
    b.box(x,1.367,-.125,.083,2.69,.11,steel);
    b.rod([x,2.67,0],[x,2.76,.435],.029,steel,6);
    b.box(x,2.73,.42,.55,.10,.19,navy);
    b.as('lamp').box(x,2.678,.42,.483,.025,.165,white);
  }
  b.end();
  t.wall(c.x-8.49,c.z-15.49,c.x+5.01,c.z-14.7,1);
  for(const s of both){
    const x=s>0?10.06:-5.68;
    banner(t,b,'roof',x,17.9,PI,4.72,s);
    t.post(c.x+x,c.z+17.9,.205);
    // Open slatted booths for watching after work.
    b.at(x,16.22,PI);
    for(const a of both){
      for(const d of both)b.as('metal').box(a*2.02,1.442,d*1.08,.105,2.882,.105,steel);
      rail(b,0,2.81,a*1.08,4.39,.145,.132,navy);
      for(let i=0;i<9;i++)b.box(a*2.02,1.27,-1.01+i*.151,.085,2.41,.056,oak);
      b.box(a*1.84,.29,0,.66,.58,2.06,'#576484');
    }
    for(let i=0;i<=19;i++)b.as('wood').box(-2.14+i*.225,2.95,0,.151,.116,2.61,i%2?'#bf8a5a':'#d99861');
    for(let i=0;i<7;i++)b.box(0,.46+i*.117,-.938,3.32,.083,.084,oak);
    b.as('flat').box(0,.42,-.65,3.02,.15,.62,'#56499a');
    b.box(0,.226,-.65,3.03,.379,.52,navy);
    b.box(0,.856,-.836,2.98,.572,.106,'#5ed5d5');
    b.shade(0,0,4.378,2.68,2.95);b.end();
    t.wall(c.x+x-2.13,c.z+16.49,c.x+x+2.13,c.z+17.4);
    for(const a of both){
      const u=c.x+x+a*1.901;
      t.wall(u-.307,c.z+15.12,u+.307,c.z+16.52);
      l.at(x+a*1.84,16.22);
      for(let i=-3;i<=3;i++){
        const g=new T.IcosahedronGeometry(.27+.056*Math.sin(i*5.04),0);
        l.add(g,new T.Matrix4().setPosition(.04*Math.cos(i),.72,.247*i),i%2?'#78c04f':'#39936b');g.dispose();
      }
      l.end();
    }
  }
}
// The fronds have a rising spine, separated leaflet tips and a low second
// crown. The regular leaf shader supplies the same wind as the rest of town.
export function coastalPalm(t,b,l,x,z,s,d){
  const trunk=i=>[x+d*i*i*.013*s,.49*i*s,z+Math.sin(i*.29)*.13*s];
  for(let i=0;i<10;i++){
    const r=(.176-i*.008)*s;
    b.rod(trunk(i),trunk(i+1),r,i%2?'#ae6f47':'#c07d4a',8,r-.021*s);
  }
  const [u,h,v]=trunk(10);
  for(let i=0;i<12;i++){
    const a=i*2.39996+x,dx=Math.cos(a),dz=Math.sin(a);
    const rad=(i<6?2.81:i<10?2.22:1.47)*s;
    const droop=i<6?2.79:i<10?1.83:.95;
    const p=(q,m=0,r=0)=>[u+q*rad*dx-m*dz,h+(q*(1.96-q*droop)+r)*s,v+q*rad*dz+m*dx];
    const col=i<6?'#24735d':'#419859',tip=i<6?'#60af4c':'#93ca55';
    for(let j=0;j<9;j++){
      const q=j/9,a=p(q),w=(.074+.245*Math.sin((q+.058)*PI))*s;
      for(const side of both){
        const k=p(q+.167,w*side,-.226),m=p(q+.254,w*side*.86,-.212);
        l.quad([a,k,m,p(q+.126)],[col,tip,'#58ad61',col],[-dz*side*.37,.9,dx*side*.37]);
        if(j%3===0)l.quad([a,p(q+.046,w*side*.52,-.164),p(q+.345,w*side*.4,-.169),p(q+.343)],
          '#34805d',[0,1,0]);
      }
    }
  }
  for(let i=0;i<4;i++)b.ball(u+Math.cos(i*1.57)*.19,h-.14,v+Math.sin(i*1.57)*.19,.153*s,
    i%2?'#8d562f':'#b9762e',1,1.3,1,null,6);
  t.post(x,z,.215);t.sh.push([ring(u-.96,v-1.09,1.92*s,1,16),0,1]);
}
function longboards(b,n=3){
  for(const s of both)b.as('wood').box(s*.96,.699,0,.085,1.4,.12,timber);
  for(const y of [.28,1.08])b.box(0,y,0,2.24,.084,.095,oak);
  for(let i=0;i<n;i++){
    const x=.607*(i-(n-1)/2),c=[gold,'#e65540',aqua][i%3];
    b.at(x,.081+.07*i);
    const pt=q=>[.286*Math.cos(q),1.29+1.263*Math.sin(q)];
    const P=Array.from({length:24},(_,a)=>pt(2*PI*a/24));
    b.as('flat').prism(P,0,.084,c,c);
    b.box(0,1.29,.089,.04,2.493,.014,white);
    b.box(.063,1.29,.09,.016,2.421,.012,navy);
    for(let j=0;j<3;j++)b.box(0,.736+j*.092,.102,.504+.015*j,.059,.019,j===1?navy:white);
    b.cyl(0,1.995,.094,.118,.018,white,.118,12,axis);
    b.cyl(0,1.995,.11,.09,.023,navy,.09,12,axis);
    b.end();
  }
}
function tideSign(g,w,h){
  g.scale(w/480,h/96);sky(g,480,96,'#0f5268','#073951');
  for(const s of both){
    g.save();g.translate(240+s*181,50);dot(g,0,0,34,'#ff9b3c');emblem(g,'beach',0,0,31,white,'#ffef83');g.restore();
  }
  label(g,'南 灣 浪 板 社',240,37,42,266);
  label(g,'S U N S E T    •    S U R F    C L U B',240,74,14,258,'#83faf2',true);
}
function beach(t,b,l,c){
  const x=-1.14,z=-26.27;
  b.at(x,z).as('wood');
  b.block(0,0,0,6.49,2.68,2.85,'#269d99');
  for(let j=0;j<37;j++)b.box(-3.78+j*.21,.04,.453,.201,.08,4.51,j%3===1?'#e5a864':'#f1bf7a');
  for(let i=0;i<14;i++)b.box(0,.14+i*.19,1.44,6.41,.168,.035,i%2?'#3ab7ad':'#2aafa9');
  for(const s of both){
    b.box(3.21*s,1.48,1.453,.136,2.88,.143,white);
    b.box(3.08*s,1.2,2.43,.087,2.34,.087,white);
    b.box(3.08*s,.448,2.43,.166,.83,.166,navy);
    b.box(3.08*s,.87,2.43,.175,.064,.175,coral);
    b.box(3.24*s,1.51,0,.036,1.49,1.82,'#2c5969');
    for(let j=0;j<8;j++)b.box(3.285*s,.973+j*.16,0,.104,.079,1.94,white);
  }
  b.as('roof').block(0,2.79,0,7.12,.239,3.39,'#096279');
  for(let i=0;i<22;i++)b.box(-3.418+i*.326,3.038,0,.045,.055,3.31,'#2fb6b4');
  b.as('wood').box(0,1.482,1.488,4.15,1.306,.117,navy);
  for(let j=0;j<3;j++)b.box(0,1.067+.446*j,1.57,4.169,.05,.208,oak);
  for(const s of both)b.box(2.06*s,1.55,1.604,.098,1.312,.187,white);
  b.box(0,.974,1.784,4.47,.124,.615,'#f7bc70');
  for(let j=0;j<11;j++){
    const u=-1.838+(j%6)*.516,h=1.103+Math.floor(j/6)*.451,cc=[gold,aqua,coral,white][j%4];
    b.cyl(u,h+.106,1.623,.071,.21,cc,.073,7);
    b.cyl(u,h+.26,1.623,.035,.104,white,.037,6);
  }
  for(const s of both)for(let i=0;i<3;i++){
    b.box(s*1.52,1.067+i*.091,1.899,.616,.086,.261,[white,coral,'#59d1cc'][i]);
  }
  buoy(b,-2.623,1.517,1.607,1.062);
  t.S.put(b.M,2.62,1.476,1.518,.833,1.197,(g,w,h)=>{
    g.scale(w/80,h/118);g.fillStyle='#fff4ce';g.fillRect(0,0,80,118);
    label(g,'今日浪況',40,17,15,69,navy);
    dot(g,52,46,17,gold);paint(g,'#27b9ba','M0 71Q10 42 71 41Q40 63 80 73V83H0Z');
    label(g,'0.8 m',40,101,17,59,'#067c89');
  },{px:147});
  for(let i=0;i<17;i++){
    const u=-3.24+i*.405,cc=i%2?white:'#fa683d';
    b.quad([[u-.204,2.316,2.596],[u+.204,2.316,2.596],[u+.204,2.79,1.36],[u-.204,2.79,1.36]],cc,[0,.936,.352]);
    b.box(u,2.248,2.596,.408,.149,.036,cc);
    b.cyl(u,2.174,2.596,.201,.048,cc,.201,12,axis);
  }
  b.box(0,3.41,1.315,4.963,1.064,.18,white);
  t.S.put(b.M,0,3.41,1.419,4.842,.968,tideSign);
  b.shade(0,2.03,6.77,1.3,2.711);b.end();
  t.wall(c.x+x-3.3,c.z+z-1.445,c.x+x+3.3,c.z+z+1.482,1);
  t.wall(c.x+x-2.285,c.z+z+1.451,c.x+x+2.285,c.z+z+2.115);
  for(const s of both)t.post(c.x+x+s*3.08,c.z+z+2.43,.102);
  b.at(3.86,z+1.593,-.23);longboards(b);b.end();t.wall(c.x+2.72,c.z+z+1.308,c.x+4.973,c.z+z+2.135);
  for(const s of both){
    const p=x+s*7;
    banner(t,b,'beach',p,z+1.57,0,4.045,s);
    t.post(c.x+p,c.z+z+1.57,.208);
    string(b,p,x+3.338*s,3.526,z+1.56,.71,8,[coral,white,aqua,gold]);
  }
  // A rigging area on the seaward end. Leave the centre open for the
  // approach from the coast road, the passing train and the water.
  for(const s of both){
    const u=s>0?5.23:-1.96;
    b.at(u,16.862,PI);
    for(const a of both){
      b.as('wood').cyl(1.644*a,1.638,0,.067,3.274,timber,.069,8);
      b.cyl(1.644*a,3.247,0,.081,.106,coral,.081,8);
      t.post(c.x+u+1.644*a,c.z+16.862,.173);
    }
    string(b,-1.642,1.642,3.131,0,.33,8,[aqua,gold,white,coral]);
    if(s<0){
      longboards(b);
      t.wall(c.x+u-1.122,c.z+16.441,c.x+u+1.122,c.z+17);
    }else{
      b.box(0,1.335,0,3.291,.097,.096,timber);
      for(const a of [-1,0,1])buoy(b,a,1.196,.154);
    }
    b.end();
  }
}

function park(t,b,l,c){
  // A wisteria pergola frames an existing bench and stays on the grass
  // beside the main path. Leave the through passage open between uprights.
  for(const x of [-8.57,-3.45,.73]){
    for(const z of [-17.39,-15.56]){
      b.as('stone').box(x,.231,z,.34,.462,.34,'#c4b49a');
      b.as('wood').box(x,1.776,z,.14,2.792,.14,timber);
      b.box(x,2.782,z,.248,.154,.213,oak);
      for(const a of both)b.rod([x,2.36,z],[x+.565*a,2.94,z],.056,timber,5);
      t.post(c.x+x,c.z+z,.198);
    }
  }
  for(const z of [-17.39,-15.56])b.as('wood').box(-3.94,2.948,z,10.24,.21,.152,timber);
  for(let j=0;j<27;j++)b.box(-9.016+j*.397,3.117,-16.47,.13,.187,2.86,j%2?oak:'#b17845');
  b.shade(-3.96,-16.47,10.02,2.25,3.12);
  const leaf=new T.IcosahedronGeometry(1,0);
  for(let j=0;j<58;j++){
    const x=-9.14+(j%29)*.373,z=(j>=29?-15.5:-17.42)+Math.sin(j*3.41)*.13;
    l.add(leaf,new T.Matrix4().makeScale(.55,.33+.095*Math.sin(j),.81).setPosition(x,3.29,z),
      ['#92ba48','#519046','#66a640','#6eb859'][j%4]);
    for(let r=0;r<4;r++){
      const a=x+r*.107-.21,m=z+Math.cos(37*j+r)*.401;
      const low=2.637+.245*Math.cos(j*2.354+.947*r),w=.079+.031*Math.sin(j*1.153);
      const A=[a-w,3.27,m],B=[a+w,3.27,m],p=[a+.051,low,m+.054];
      const colour=(r+j)%3?'#a184df':'#dcc4fb';
      l.quad([A,[a-w,low+.28,m+.028],p,B],[colour,'#a18bdc','#ffe2fa',colour],[0,.28,.96]);
      l.quad([A,p,[a+w,low+.226,m+.074],B],['#8450cd','#e6c2fc',colour,'#8f68d1'],[.52,.19,.835]);
    }
  }
  leaf.dispose();
  // The park's tactics board faces away from play. Put a different
  // poster on its blank reverse face.
  t.S.put(b.M,2.65,1.33,-16.278,1.718,1.047,(g,w,h)=>{
    g.scale(w/172,h/105);
    sky(g,172,105,'#164642','#35845b');
    dot(g,39,37,29,'#ffe8cc');emblem(g,'park',39,37,25,'#f89daa');
    label(g,'晨光',115,31,27,76);label(g,'公園球會',114,58,16,88,'#fcde9d');
    paint(g,'#e8bd92','M0 102L19 81L47 99L108 77L147 91L172 71V105H0Z');
  },{px:170});
  // Blossom garden, seen from the reverse end.
  for(const x of [-4.65,4.18]){
    b.as('wood').block(x,0,16.39,2.409,.39,.736,'#a66349');
    for(const y of [.094,.253,.404])b.box(x,y,16.016,2.49,.067,.044,oak);
    for(let j=0;j<9;j++){
      const a=x-1.055+j*.263,z=16.38+.122*Math.sin(11*j);
      l.ball(a,.48,z,.251,'#69a748',1,.92,.937,null,5);
      l.ball(a,.709+.069*Math.sin(8*j),z-.054,.139,j%2?'#fb8ba8':'#fff4e8',1,.89,1,null,5);
    }
    t.wall(c.x+x-1.25,c.z+16,c.x+x+1.25,c.z+16.808);
  }
}
function bikeStop(g,w,h){
  g.scale(w/448,h/139);sky(g,448,139,'#004d67','#228b9e');
  paint(g,'#66e2d0','M0 111Q70 74 174 109T450 82V139H0Z');
  paint(g,white,'M0 124Q84 82 184 118T450 92Q296 152 191 127T0 124Z');
  dot(g,58,53,37,gold);emblem(g,'river',61,57,36,navy,'#327293');
  label(g,'河 堤 補 給 站',261,49,41,281);
  label(g,'R I V E R S I D E     /     0 3',244,87,17,247,'#a3f6dd');
}
function river(t,b,l,c){
  const x=-.63,z=-14.69;
  // Cycle racks on the grass, away from the paved promenade.
  b.at(x,z).as('metal');
  for(const a of both){
    rail(b,a*2.791,1.513,0,.109,3.027,.112,navy);
    b.cyl(a*2.791,.163,0,.122,.328,steel,.114,8);
    b.rod([a*2.791,1.94,0],[a*2.186,2.774,0],.04,steel,5);
    t.post(c.x+x+a*2.791,c.z+z,.145);
  }
  b.block(0,1.786,0,5.326,1.278,.119,navy);
  for(const d of both){
    t.S.put(b.M,0,2.423,d*.07,5.285,1.231,bikeStop,{ry:d===1?0:PI,key:'river-stop'});
    rail(b,0,2.428+d*.64,0,5.74,.07,.198,'#c7e2e0');
  }
  rail(b,0,3.147,0,6.189,.116,1.492,'#247386');
  for(let j=0;j<6;j++){
    const a=-2.428+.967*j;
    b.box(a,3.216,.002,.942,.026,1.388,'#354d72');
    for(let d=-1;d<2;d++)b.box(a,3.233,.342*d,.942,.011,.017,'#9eadc2');
  }
  b.as('metal').box(0,.081,.23,4.96,.15,.36,silver);
  for(let j=0;j<7;j++){
    const a=-2.24+.747*j;
    for(const u of both)b.cyl(a+u*.152,.409,.281,.022,.707,steel,.022,6);
    b.box(a,.738,.281,.319,.046,.049,aqua);
  }
  b.shade(0,0,6.11,1.5,3.087);b.end();
  t.wall(c.x+x-2.522,c.z+z-.012,c.x+x+2.52,c.z+z+.512);
  // The town's bicycle builder also registers world-space hitboxes.
  b.end();
  for(const [a,col] of [[-1.61,coral],[.704,'#00aba6'],[2.153,gold]])
    t.bike(b,c.x+x+a,c.z+z+.004,PI*.08,col);
  b.at(c.x,c.z);
  for(const s of both){
    banner(t,b,'river',5.91*s,16.34,PI,3.734,-s);
    for(let j=0;j<12;j++){
      const a=j*.395+.74;
      b.as('metal').box(a*s,.487,16.392,.024,.771,.024,silver);
    }
    for(const y of [.18,1.02])rail(b,s*3.25,y,16.365,6.49,.068,.061,steel);
    buoy(b,3.21*s,.865,16.157,1.26);
    b.box(1.374*s,.671,16.245,1.576,.569,.08,'#179c9d');
    t.S.board(b.M,1.374*s,.676,16.192,1.536,.53,'河岸步道',{bg:'#16637a',c:white,k:.51,ry:PI,key:'river-way'});
  }
}

function kit(g,w,h,n,c){
  g.scale(w/112,h/128);
  paint(g,white,'M37 8L20 14L32 54L22 120Q55 125 90 120L80 54L92 14L75 8Q56 34 37 8Z');
  paint(g,c,'M36 11L23 16L35 55L25 117H87L77 55L89 16L76 11Q56 38 36 11Z');
  paint(g,'#ffc44e','M36 55L54 111L27 100ZM76 55L58 111L85 100Z');
  label(g,'HARBOR',56,45,11,50);label(g,n,56,73,34,43);
}
function plaza(t,b,l,c){
  // Pop-ups sit either side of the route to the hall. Keep both groups of
  // visiting players clear of the canopy legs and the ticket queue.
  for(const a of both){
    const x=a<0?-10.27:8.03,z=-16.885,cc=a<0?'#e45c3e':'#027e92';
    b.at(x,z).as('metal');
    for(const s of both){
      for(const d of both){
        b.box(s*1.99,1.225,d*1.199,.062,2.45,.062,silver);
        b.cyl(s*1.99,.167,d*1.199,.107,.334,navy,.107,8);
      }
      const pts=[[-2.26,2.516,1.452],[2.26,2.516,1.452],[1.06,3.435,0],[-1.06,3.435,0]];
      const side=[[2.26,2.516,1.452],[2.26,2.516,-1.452],[1.06,3.435,0],[1.06,3.435,0]];
      b.at(0,0,s<0?PI:0);
      b.quad(pts,[cc,cc,white,white],[0,.844,.536]);
      b.quad(side,cc,[.612,.791,0]);
      b.box(2.197,2.34,0,.045,.37,2.849,cc);
      b.end();
    }
    b.as('flat').block(0,.12,-1.18,4.025,2.207,.091,cc);
    b.box(0,2.357,0,4.492,.363,2.88,cc);
    b.box(0,2.154,0,4.498,.054,2.885,white);
    t.S.put(b.M,0,2.353,1.454,4.436,.348,(g,w,h)=>{
      g.scale(w/447,h/35);g.fillStyle=cc;g.fillRect(0,0,447,35);
      label(g,a<0?'港 灣 應 援 商 店':'球 衣 工 作 室',220,18,24,263);
      for(const s of both)emblem(g,'plaza',220+171*s,18,16,white,gold);
    },{px:146});
    b.as('wood').box(0,.86,.833,3.848,.095,.751,'#e8b985');
    b.as('flat').box(0,.406,.809,3.693,.812,.629,navy);
    b.box(0,.658,1.131,3.688,.05,.025,cc);
    t.S.put(b.M,0,.398,1.152,2.47,.367,(g,w,h)=>{
      g.scale(w/239,h/36);label(g,'H A R B O R   /   V B',121,18,20,215,white,true);
    },{key:'plaza-store'});
    for(const s of both){
      b.box(s*1.632,.497,-.335,.576,.989,1.646,cc);
      rail(b,s*1.625,1.035,-.342,.653,.044,1.655,silver);
    }
    rail(b,0,2.01,-.86,3.841,.034,.044,silver);
    for(let j=0;j<5;j++){
      const x=j*.691-1.381,col=[coral,navy,aqua,'#284799','#a93143'][j];
      b.rod([x,2.023,-.838],[x,1.864,-.837],.012,white,4);
      for(const s of both)b.rod([x,1.884,-.837],[x+s*.215,1.808,-.837],.015,white,4);
      if(a>0)t.S.put(b.M,x,1.516,-.811,.719,.817,(g,w,h)=>kit(g,w,h,[1,3,11,8,9][j],col),{px:148});
      else{
        b.box(x,1.506,-.829,.506,.791,.037,col);
        t.S.put(b.M,x,1.516,-.801,.486,.761,(g,w,h)=>{
          g.scale(w/48,h/76);emblem(g,'plaza',24,26,23,white,gold);
          label(g,'港灣',24,57,16,43,white,true);
        },{px:138,key:'plaza-towel'});
      }
      if(a>0||j<2){
        for(let i=0;i<3+(j%2);i++)b.box(x,.946+.062*i,.818,.489,.059,.372,[col,white,navy,cc][i]);
      }else{
        b.cyl(x,1.044,.843,.119,.293,'#f8cb7e',.147,10);
        for(let i=0;i<5;i++){
          const u=(i-2)*.065;
          b.rod([x+u*.38,1.12,.843],[x+u*1.31,1.482+.041*Math.sin(i),.823+u],.025,i%2?gold:aqua,6);
        }
      }
    }
    b.shade(0,0,4.45,2.803,2.97);b.end();
    t.wall(c.x+x-2.051,c.z+z-1.287,c.x+x+2.051,c.z+z+1.213,1);
    // Wide team scarves on the back wall of each bed, well below the
    // view of the harbour wheel.
    const u=a*7;
    b.at(u,17.69,PI);
    for(const s of both)b.as('metal').cyl(s*2.23,.962,0,.046,1.924,navy,.046,6);
    b.as('flat').box(0,1.125,0,4.44,1.127,.062,cc);
    t.S.put(b.M,0,1.125,.039,4.425,1.108,(g,w,h)=>{
      g.scale(w/440,h/110);g.fillStyle=cc;g.fillRect(0,0,440,110);
      for(let i=0;i<3;i++)paint(g,'#ffffff39',`M${405-31*i} 0h15l-69 110h-15Z`);
      emblem(g,'plaza',64,55,50,white,gold);
      label(g,a<0?'全力以赴':'飛到最後',223,58,57,235,white,true);
    });b.end();
    for(const s of both)t.post(c.x+u+s*2.23,c.z+17.69,.059);
  }
}

export function courtDistricts(t,courts){
  for(const [key,make] of Object.entries({hill,roof,beach,park,river,plaza})){
    const c=courts[key];
    t.part((b,l)=>{
      b.at(c.x,c.z);l.at(c.x,c.z);
      make(t,b,l,c);
      l.end();b.end();
    });
  }
}
