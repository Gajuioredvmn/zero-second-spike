// Daylight practice gym. The same court, camera, net and simulation serve
// all exercises. Only the hall and the equipment outside play change.
import * as T from './vendor/three.module.min.js';
import { Builder,canvas,groundShade,propMat,spareBalls } from './props.js';
import { BALL_R } from './config.js';
import { DRILLS } from './drill.js';

const room={x:12.74,z:19.45}, both=[-1,1], PI=Math.PI;
const milk='#fff5dc',white='#f5fcff',silver='#bdccce',steel='#475e73',ink='#183451',oak='#d69a5f',wood='#995335';
const palettes={
  serve:{court:'#4db4ae',attack:'#359a99',trim:'#204664',paint:'#fc7641',line:'瞄準落點',id:'01'},
  dig:  {court:'#65b8ce',attack:'#4c9fbc',trim:'#24466c',paint:'#18c9bd',line:'穩住重心',id:'02'},
  set:  {court:'#5590bc',attack:'#4c7caa',trim:'#354472',paint:'#ffb837',line:'看清節奏',id:'03'}
};
export function trainingPaint(kind){
  return {...palettes[kind],wood:'#efc491'};
}
function sign(g,s,x,y,size,w,color=white,slant=false){
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;
  g.font=`${slant?'italic ':''}900 ${size}px Vb,"Noto Sans TC",sans-serif`;
  g.fillText(s,x,y,w);
}
function fill(g,c,x,y,w,h){
  g.fillStyle=c;g.fillRect(x,y,w,h);
}
function round(g,x,y,r,c){
  g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill();
}
function path(g,c,d){
  g.fillStyle=c;g.fill(new Path2D(d));
}
function line(g,c,d,w=2){
  g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(d));
}
function gradient(g,h,a,b){
  const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,a);q.addColorStop(1,b);return q;
}
function panel(group,map,x,y,z,w,h,ry=0,rx=0,transparent=false){
  const mat=propMat({map,flat:true,daylight:true,emit:.35,transparent,depthWrite:!transparent});
  const card=new T.Mesh(new T.PlaneGeometry(w,h),mat);
  card.rotation.set(rx,ry,0,'YXZ');card.position.set(x,y,z);group.add(card);
  return card;
}
// A painted coastal panorama behind the framed upper lights. Randomness
// is local so the drill's ball placement never depends on the scenery.
function panorama(){
  return canvas(2048,384,(g,w,h)=>{
    let n=75;
    const rnd=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
    fill(g,gradient(g,h,'#69c1ed','#fffbe5'),0,0,w,h);
    for(let i=0;i<10;i++){
      const x=215*i-40+30*rnd(), y=30+115*rnd();
      g.save();g.translate(x,y);g.scale(.65+rnd(),.63+rnd());
      path(g,'#ffffffce','M-80 8Q-37 3 -11 -7Q0 -21 23 -20Q26 -50 61 -40Q102 -72 128 -14Q154 -27 183 -7L238 -3Z');
      path(g,'#e2f6ff','M-41 15L81 7Q97 -8 126 4L190 6Z');g.restore();
    }
    path(g,'#8bbfce','M0 271L143 179L215 192L324 120L459 197L576 150L614 169L719 125L847 214L900 189L975 207L1109 162L1291 234L1482 93L1557 135L1671 89L1881 177L1949 148L2048 192V384H0Z');
    for(let j=0;j<2;j++)for(let i=0;i<35;i++){
      const x=i*63-30+rnd()*39,y=95+rnd()*154+75*j,w=44+rnd()*56;
      if(i%8<2)continue;
      fill(g,'#78a0c0',x+w*.12,y+5,w,384-y);
      fill(g,i%4?'#f0efdf':'#c1dde8',x,y,w*.82,384-y);
      fill(g,'#799ab2',x,y-4,w*.84,6);
      fill(g,'#dcecf1',x+4,y-17,w*.46,13);
      for(let a=0;y+16+a*19<384;a++)for(let b=0;b<3;b++)
        fill(g,rnd()<.7?'#87b5d1':'#f8fffe',x+6+b*w*.215,y+12+a*19,w*.156,10);
    }
    for(let i=0;i<230;i++){
      const x=rnd()*w,y=309+28*Math.cos(x*.023)+rnd()*50,r=19+rnd()*27;
      round(g,x,y,r,'#5da487');round(g,x-3,y-9,r*.89,i%2?'#a1d685':'#81c481');
      round(g,x+3,y-21,r*.53,'#c6e098');
    }
    fill(g,'#fffce92e',0,0,w,h);
    for(let i=0;i<8;i++){
      g.save();g.translate(i*300,0);g.transform(1,0,-.63,1,0,0);
      fill(g,'#ffffff2e',0,0,39,h);fill(g,'#ffffff3d',48,0,7,h);g.restore();
    }
  });
}
function diagram(kind,P){
  return canvas(768,420,(g,w,h)=>{
    fill(g,'#193952',0,0,w,h);
    fill(g,P.paint,0,0,12,h);
    sign(g,P.id,90,53,54,112,P.paint,true);
    sign(g,P.line,324,53,50,318);
    sign(g,'VOLLEYBALL',619,52,25,236,'#adc6cc',true);
    fill(g,'#366367',56,101,650,285);
    g.lineJoin='round';g.lineCap='round';
    line(g,'#d2eeea','M56 101H706V386H56ZM275 101V386M488 101V386',4);
    line(g,milk,'M381 88V396',9);
    const player=(x,y,c)=>{round(g,x,y,17,ink);round(g,x,y,14,c);};
    if(kind==='serve'){
      for(const [x,y] of [[635,158],[556,246],[635,334]]){
        round(g,x,y,42,P.paint);round(g,x,y,28,white);round(g,x,y,14,'#ee5335');
      }
      player(30,258,milk);
      g.setLineDash([16,10]);
      line(g,'#ffd998','M55 251Q342 68 595 151M55 252Q329 190 508 239M55 262Q324 350 590 331',6);
    }else{
      const set=kind==='set';
      for(const u of [0,1,2]){
        player(153,150+u*92,set&&u===1?P.paint:milk);
        player(316,150+u*92,set?P.paint:milk);
        player(443,150+u*92,set?white:P.paint);
      }
      line(g,'#ffca59',set?'M153 219Q152 117 263 195L244 193M263 195L256 174M264 227Q238 307 311 315L299 300M311 315L294 324':'M438 171Q342 210 185 328L193 308M185 328L208 327M177 336Q295 326 307 270L295 281M307 270L318 288',8);
    }
  });
}
function highBanner(P){
  return canvas(320,896,(g,w,h)=>{
    fill(g,gradient(g,h,'#215372',P.trim),0,0,w,h);
    fill(g,P.paint,0,0,16,h);fill(g,P.paint,w-16,0,16,h);
    path(g,P.paint,'M0 842L320 656V721L0 895ZM0 909L320 755V896H0Z');
    round(g,160,134,101,white);round(g,160,134,88,P.paint);
    path(g,ink,'M79 112Q131 39 208 78Q148 92 106 187ZM123 205Q129 161 158 145L229 173Q195 223 123 205ZM167 133Q190 98 224 95L239 145Z');
    [...P.line].forEach((v,i)=>sign(g,v,160,311+i*117,93,196,milk));
  });
}
function scoreboard(group,D){
  const kind=D.kind,P=palettes[kind],C=DRILLS[kind];
  const map=canvas(1024,288,()=>{}),ctx=map.image.getContext('2d');
  for(const s of both)panel(group,map,0,3.414,s*(room.z-.48),7.942,2.235,s===1?PI:0);
  const n=kind==='dig'?3:D.max;
  let previous=-1,score=-1;
  map.name='practice-score';
  return ()=>{
    const pos=kind==='dig'?n-D.lost:D.n;
    if(pos===previous && D.score===score)return;
    previous=pos;score=D.score;
    const g=ctx;
    fill(g,'#162e47',0,0,1024,288);
    for(let y=9;y<288;y+=7)fill(g,'#1a3651',0,y,1024,1);
    path(g,P.trim,'M0 0H467L358 288H0Z');
    path(g,P.paint,'M0 0H170L112 288H0Z');
    sign(g,P.id,73,116,101,110,ink,true);
    sign(g,'TRAINING',261,61,27,215,'#b9dde1',true);
    sign(g,C.n,285,145,67,255);
    sign(g,kind==='dig'?'剩餘機會':kind==='set'?'托球次數':'發球次數',531,62,34,206,'#a1c3dc');
    sign(g,kind==='dig'?pos:pos+' / '+n,531,151,82,198,white);
    fill(g,'#55708d',651,41,4,141);
    sign(g,kind==='dig'?'接起':'得分',799,57,33,184,'#cce1e4');
    sign(g,String(D.score).padStart(2,'0'),820,151,119,254,'#ffce52');
    for(let i=0;i<n;i++){
      const w=891/n;fill(g,i<pos?P.paint:'#496079',102+i*w,239,w-8,18);
    }
    map.needsUpdate=true;
  };
}

function building(group,b,P,kind){
  const view=panorama(),banner=highBanner(P),play=diagram(kind,P);
  const W=room.x,Z=room.z;
  for(const s of both){
    const back=Z*s,side=W*s,face=s>0?PI:0;
    // Rounded pads, individual timber boards and a light rail.
    b.box(0,2.589,back,2*W,5.178,.168,'#deb17c');
    b.box(side,2.589,0,.168,5.178,Z*2,'#ebc392');
    for(let i=-35;i<=35;i++){
      const x=i*.354;
      b.box(x,3.07,back-s*.107,.033,4.171,.054,i%2?oak:'#ce8955');
      if(i%3===0)b.box(x,.74,back-s*.201,1.055,1.48,.196,i%6?P.trim:'#285f75');
    }
    for(let i=-18;i<=18;i++){
      b.box(side-s*.204,.74,i*1.044,.196,1.48,1.037,i%2?P.trim:'#285f75');
      for(let u=0;u<4;u++)b.box(side-.098*s,3.12,i*1.044+u*.261,.046,3.546,.034,'#ca965e');
    }
    for(const [y,h,c] of [[.117,.194,ink],[1.484,.094,oak],[1.595,.096,wood],[4.938,.265,P.trim],[5.12,.095,white],[9.81,.17,steel],[10.2,.62,'#e5f0ee'],[10.88,.81,'#80a5af']]){
      b.box(0,y,s*(Z-.13),W*2,h,.337,c);b.box(s*(W-.13),y,0,.337,h,Z*2,c);
    }
    panel(group,view,0,7.46,back,2*W,4.68,face);
    panel(group,view,side,7.46,0,2*Z,4.68,-s*PI/2);
    for(const y of [5.25,6.318,8.447,9.73]){
      b.box(0,y,back-s*.144,W*2,.089,.155,white);
      b.box(side-s*.144,y,0,.155,.089,Z*2,white);
    }
    for(let i=-9;i<=9;i++){
      b.box(i*W/9,7.453,back-s*.115,.091,4.46,.147,white);
      if(i%3===0)b.box(i*W/9,7.48,back-s*.274,.242,4.618,.172,steel);
    }
    for(let i=-14;i<=14;i++){
      b.box(side-.134*s,7.51,i*Z/14,.119,4.528,.112,white);
      if(i%4===0)b.box(side-.253*s,5.249,i*Z/14,.31,10.498,.313,'#90a9b0');
    }
    // An instrument panel on both end walls, flanked by banners, doors,
    // a glazed transom and exit signs.
    b.box(0,3.407,back-s*.278,8.16,2.437,.318,ink);
    for(const a of both){
      b.box(0,3.407+a*1.221,back-s*.366,8.22,.062,.215,silver);
      const x=a*5.487,dz=back-.445*s;
      b.rod([x-1.04,6.713,dz],[x+1.04,6.713,dz],.043,steel,7);
      b.box(x,4.359,dz,1.688,4.623,.065,P.trim);
      panel(group,banner,x,4.359,dz-.053*s,1.649,4.573,face);
      const d=a*9.54;
      b.box(d,1.745,back-.372*s,3.321,3.49,.218,steel);
      for(const p of both){
        b.box(d+p*.777,1.435,back-.504*s,1.513,2.758,.072,'#447480');
        b.box(d+p*.771,1.84,back-.549*s,.996,.98,.084,silver);
        b.box(d+p*.771,1.838,back-.608*s,.884,.886,.01,'#93c4ce');
        b.box(d+p*.217,.986,back-.616*s,.078,.517,.133,white);
      }
      b.box(d,3.117,back-.5*s,3.089,.394,.12,'#c4e7e3');
      b.box(d,3.78,back-.298*s,.846,.322,.169,'#239857');
      b.box(d,3.78,back-.391*s,.596,.125,.019,white);
      b.box(x,1.648,back-.334*s,1.66,.056,.189,milk);
    }
    for(const j of [-1,1]){
      panel(group,play,side-.43*s,3.378,j*8.237,3.963,2.148,-s*PI/2);
      b.box(side-.299*s,3.381,j*8.237,.212,2.302,4.179,milk);
      const x=side-.437*s;
      for(let n=0;n<10;n++)b.rod([x,.198+n*.296,j*14-1.98],[x,.198+n*.296,j*14+1.98],.048,oak,6);
      for(const a of [-1,0,1])b.box(x,1.62,j*14+a*1.999,.191,3.281,.14,wood);
    }
    const clock=canvas(256,256,(g,w,h)=>{
      round(g,128,128,127,ink);round(g,128,128,115,milk);g.save();g.translate(128,128);
      for(let j=0;j<60;j++){
        fill(g,ink,-(j%5?1:3),-105,j%5?2:6,j%5?5:14);g.rotate(PI/30);
      }
      g.restore();g.lineCap='round';line(g,ink,'M76 91L128 128L195 77',10);round(g,128,128,9,'#f2542c');
    });
    panel(group,clock,side-s*.42,3.52,0,1.433,1.433,-s*PI/2,0,true);
  }
  b.box(0,11.389,0,2*W,.26,2*Z,'#e4eceb');
  for(let j=-3;j<=3;j++){
    const z=j*5.557;
    for(const h of [10.21,11.136])b.box(0,h,z,2*W,.172,.209,steel);
    for(let i=-9;i<9;i++)b.rod([i*W/9,10.64+(i%2?-.4:.4),z],[(i+1)*W/9,10.64+(i%2?.4:-.4),z],.067,'#86a6b3',6);
    for(const a of [-9,-3,3,9]){
      if(j===0)b.box(a,10.493,0,.087,.141,2*Z,steel);
      b.box(a,9.939,z,2.816,.205,.537,silver);
      b.box(a,9.833,z,2.66,.065,.469,white);
    }
  }
}
function equipment(group,P,kind){
  const b=new Builder(),balls=[],shadows=[];
  const cone=(x,z,size,c)=>{
    b.box(x,.025,z,.35*size,.05,.35*size,ink);
    b.cyl(x,.245*size,z,.141*size,.405*size,c,.036*size,10);
    b.cyl(x,.246*size,z,.103*size,.083*size,milk,.082*size,10);
    shadows.push([x,z,.229*size,.213*size,.079,.46]);
  };
  const wheel=new T.Euler(PI/2,0,0);
  for(const s of both){
    const z=14.417*s;
    for(const a of both){
      // Wheeled ball cage with a shallow staggered top tray.
      const x=a*5.316;
      for(const q of [0,1,2,3])cone(x+a*(q*.74+1.212),z-s*.514,.933-.08*(q%2),q%2?P.paint:'#ff603d');
      for(const h of [.292,1.261])b.box(x,h,z,1.531,.061,.823,steel);
      b.rbox(x,.79,z,1.44,.994,.729,.069,P.trim);
      b.box(x,.725,z,1.46,.079,.759,P.paint);
      for(let i=0;i<3;i++)b.box(x+.099*(i-1),.874,z,.045,.165,.743,white);
      for(const u of both){
        b.box(x+.713*u,.731,z,.066,1.158,.854,silver);
        for(const d of both){
          const k=x+.671*u,l=z+.322*d;
          b.cyl(k,.184,l,.034,.247,silver,.034,7);
          b.cyl(k,.103,l,.085,.077,ink,.085,10,wheel);
          b.cyl(k,.103,l,.043,.09,silver,.043,10,wheel);
        }
      }
      for(let row=0;row<3;row++)for(let i=0;i<6;i++){
        balls.push([x+(i-2.5)*.219,1.343+.023*Math.sin(i+row),z+(row-1)*.236]);
        if(row===1&&i>0&&i<5)balls.push([x+(i-2.12)*.223,1.528,z-.092]);
      }
      shadows.push([x,z,.958,.548,.19,.43]);
      // Benches, kit bags, rolled mats and personal drink bottles.
      const X=9.637*a,Z=5.954*s;
      for(let j=-2;j<=2;j++)b.box(X+.119*j,.465,Z,.112,.057,4.731,oak);
      for(const i of [-1,0,1]){
        for(const r of both)b.box(X+r*.251,.214,Z+i*2.128,.063,.444,.085,steel);
        b.box(X,.403,Z+i*2.128,.62,.076,.095,steel);
        const z=Z+i*1.417;
        b.rbox(X,.659,z,.514,.349,.746,.112,i?ink:P.paint);
        for(const d of both)b.box(X,.675,z+.216*d,.519,.329,.029,i?P.paint:white);
        b.cyl(X,.653,z+.53,.071,.331,i?P.paint:ink,.073,9);
        b.cyl(X,.848,z+.53,.069,.082,white,.049,8);
      }
      shadows.push([X,Z,.467,2.498,.123,.38]);
      for(let i=0;i<3;i++){
        const z=(10.149+i*.436)*s;
        b.cyl(a*11.627,1.064,z,.202,2.125,i%2?P.trim:P.paint,.202,12);
        b.cyl(a*11.627,2.132,z,.13,.032,ink,.13,12);
        b.cyl(a*11.627,1.551,z,.208,.071,white,.208,12);
      }
      // Foam mats in the warmup area.
      for(let j=0;j<5;j++)b.rbox(a*4.38,.114+j*.184,s*17.92,3.736,.182,1.141,.04,
        j%2?'#338496':'#28677c');
      shadows.push([a*4.38,s*17.92,2.075,.728,.153,.39]);
    }
    // Markers stay clear of player run-off and service paths.
    const n=kind==='set'?3:kind==='dig'?5:4;
    for(let i=0;i<n;i++)cone(s*7.252,((i+.5)/n-.5)*15,.67,i%2?P.paint:'#fb6243');
    for(const a of both){
      const X=a*7.872;
      for(let i=0;i<=10;i++)b.box(X,.011,s*(3.15+i*.54),.612,.016,.048,'#ffdb65');
      for(const d of both)b.box(X+.298*d,.011,s*5.85,.034,.013,5.45,ink);
    }
  }
  group.add(b.scenery(),groundShade(shadows),spareBalls(balls,BALL_R));
}
export function trainingHall(group,D){
  const P=trainingPaint(D.kind),b=new Builder();
  building(group,b,P,D.kind);
  group.add(b.scenery({structure:true,daylight:true}));
  equipment(group,P,D.kind);
  const update=scoreboard(group,D);update();
  return update;
}
