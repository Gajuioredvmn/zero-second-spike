// The little hand-painted things that make the main road feel lived in.
// All printed surfaces are stamped into one shared atlas at town creation.
import {streetObject} from './districts.js';
import * as T from './vendor/three.module.min.js';
const H=Math.PI/2, ink='#222e48', cream='#fff8e5', front=new T.Euler(H,0,0);
export function stamp(t,b,k,x,y,z,w,h,draw,px=188,ry=0,rx=0,rz=0){
  t.labels.put(b.M,x,y,z,w,h,draw,{px,ry,rx,rz,key:k});
}
export function art(g,W,H,w=400,h=200){
  g.scale(W/w,H/h);
  g.lineJoin=g.lineCap='round';
  const rect=(c,x=0,y=0,l=w,d=h,r=0)=>{
    g.fillStyle=c;
    if(!r)return g.fillRect(x,y,l,d);
    g.beginPath();g.roundRect(x,y,l,d,r);g.fill();
  };
  const circle=(c,x,y,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const type=(s,c,x,y,d,max,weight=850)=>{
    g.fillStyle=c;g.font=weight+' '+d+'px Vb,"Noto Sans TC",sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,max);
  };
  const line=(c,size,...p)=>{
    g.strokeStyle=c;g.beginPath();g.lineWidth=size;
    for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke();
  };
  const grad=(cols,hor=false)=>{
    const q=g.createLinearGradient(0,0,hor?w:0,hor?0:h);
    cols.forEach((c,i)=>q.addColorStop(i/(cols.length-1),c));return q;
  };
  return {rect,circle,type,line,grad};
}
const brands=[
  ['港灣汽水','BAY SODA','#bc243a','#fb4938','#ffd24d','沁涼氣泡'],
  ['海風補給','SEABREEZE','#1262ae','#178fda','#94ffe4','運動補給'],
  ['山嵐冷泡','MIST TEA','#18685c','#209871','#e5fa87','茶葉原萃'],
  ['朝日日和','GOOD DAY','#bf512b','#f5842b','#fff799','果汁工房'],
];
const cans=[
  ['橘','#ff7515','#e84220','#ffe561'],['茶','#6da52b','#178264','#eaff9f'],
  ['水','#a2e6f6','#027bcf','#f8ffff'],['C','#fcdb45','#e55239','#fff6ba'],
  ['咖','#493034','#382331','#f6bc7a'],['鹽','#347ee9','#1546ac','#c6f6ff'],
  ['桃','#fd8b87','#dc3255','#ffddca'],['蘇','#ff473d','#bb2339','#fff4dc'],
  ['青','#aadc4a','#288e47','#f8ffb4'],['牛','#fff3d9','#7063b9','#ffffff'],
  ['檸','#cdf45e','#ff8b00','#fffbd2'],['烏','#975033','#60312a','#f7cf91']
];
const plan=[
  [7,0,3,10,6,2, 5,2,1,8,9,6, 11,1,4,9,5,7],
  [2,5,2,9,8,5, 3,1,0,2,6,10, 4,9,1,5,2,11],
  [1,11,8,1,10,2, 6,0,5,2,8,11, 4,9,7,1,11,2],
  [0,10,6,3,9,8, 5,2,1,8,7,0, 11,9,4,10,2,6],
];
function drinkAd(i,tall=false){
  const [brand,en,deep,c,accent,slogan]=brands[i];
  return (g,W,D)=>{
    if(!tall){
      const {rect,circle,line,type,grad}=art(g,W,D,650,90);
      rect(grad([deep,c,deep],true));
      for(let j=-10;j<9;j++)line('#fff1',13,j*70,92,j*70+110,-4);
      circle(cream,56,44,36);circle(c,56,44,28);circle(accent,51,39,19);
      line(cream,7,23,60,40,48,65,46,92,26);
      type(brand,'#59162e',251,51,68,290);type(brand,cream,249,46,68,290);
      type(en,accent,509,46,42,175);
      line(cream,7,609,34,622,48,635,34);
      return;
    }
    const {rect,circle,type,line,grad}=art(g,W,D,300,840);
    rect(grad([deep,c,c,deep]));
    for(let j=0;j<12;j++)line('#fff2',11,j*43,0,0,j*66);
    type(en,cream,150,62,44,254);
    for(const [j,ch] of [...brand].entries()){
      const x=144+22*Math.sin(j*1.1),y=175+122*j;
      type(ch,'#26273855',x+4,y+9,117,145);
      type(ch,cream,x,y,117,145);
    }
    for(let j=0;j<18;j++)circle('#ffffff88',22+(j*91)%256,85+(j*j*57)%600,3+j%7);
    circle(accent,150,661,94);
    for(let j=-1;j<=1;j++){
      g.beginPath();g.moveTo(0,679+36*j);g.bezierCurveTo(110,609+36*j,135,763+36*j,310,627+36*j);
      g.strokeStyle=[cream,deep,c][1+j];g.lineWidth=27;g.stroke();
    }
    type(slogan,cream,150,785,44,240);
  };
}
function label(id){
  return(g,W,H)=>{
    const [name,,shade,hi]=cans[id],{rect,circle,type,line,grad}=art(g,W,H,72,86);
    rect(grad([shade,hi,shade],true));
    rect(shade,0,6,72,74);
    line(hi,10,-2,52,79,22);
    circle(hi,36,42,26);
    type(name,shade,35,43,48,42);
    line('#ffffff88',5,9,4,9,79);
    rect('#151c3a44',61,0,11,86);
  };
}
function rackStrip(i,r){
  return (g,W,H)=>{
    const {rect,circle,type,line,grad}=art(g,W,H,720,62);
    rect(grad(['#607088','#f1f6ec','#b7cbd9','#8895ac']));
    for(let j=0;j<6;j++){
      const id=plan[i][r*6+j],x=j*120;
      const hot=(id===4||id===11)&&r===2;
      rect(hot?'#bb4537':'#167ec9',x+6,5,106,49,6);
      type(hot?'熱':'冰',cream,x+25,30,35,34);
      rect('#fff6d7',x+45,5,67,49,4);
      type('$'+(20+(id%4)*5),ink,x+77,31,34,56);
      if(id===9){circle('#e84029',x+101,13,12);line('#fff',6,x+94,13,x+108,13);}
    }
  };
}
function bezel(g,W,H){
  const {rect,line,circle,type,grad}=art(g,W,H,430,185);
  rect(grad(['#ffffff','#b9d2de','#899fb7']));
  rect('#404c63',5,6,420,173,13);rect('#29344b',10,12,410,157,13);
  rect('#0b1c2b',22,22,203,62,8);
  type('00.00','#70ffb7',120,57,57,160);
  rect('#9aafbc',21,103,193,37,6);rect('#171d2b',30,111,174,17,4);
  type('紙鈔',cream,120,155,17,90);
  for(let j=0;j<3;j++){
    g.strokeStyle='#c3f4fe';g.lineWidth=5;g.beginPath();
    g.arc(281,63,13+j*13,-.91,1.1);g.stroke();
  }
  circle('#8efba6',276,66,7);
  type('感應',cream,282,128,28,82);
  rect('#9dadc6',347,18,56,115,26);rect('#101527',368,35,13,82,8);
  line('#ffe263',8,358,147,383,147);
}
function displayGlass(g,W,H){
  const {rect,line,grad}=art(g,W,H,360,350);
  // Only the white pen streaks and the lettering are opaque. No alpha
  // queue over the stock or z-sorting issues on portrait phones.
  line('#fbffff',3,6,101,55,7);line('#d9f7ff',6,8,66,37,7);
  line('#e0ffff',2,290,341,350,231);
  rect(grad(['#fafaff','#b2e4ff']),2,0,356,6,2);
}
function intake(g,W,H){
  const {rect,line}=art(g,W,H,385,48);
  rect('#39465a');
  for(let i=0;i<36;i++)line(i%2?'#182238':'#23293b',6,i*10.5+8,5,i*10.5+8,40);
  line('#a6adb8',3,0,43,385,43);
}
function bottle(t,b,x,y,id){
  const [,color,shade]=cans[id],soda=[0,3,4,7,9].includes(id),d=soda?.124:.16,r=soda?.043:.037;
  const z=.297;
  b.as('flat').cyl(x,y+d*.46,z,r,d*.86,color,r,9);
  if(!soda){
    b.cyl(x,y+d*.886,z,r,.027,color,.022,9);
    b.cyl(x,y+d,z,.022,.019,id===2?'#2e76c8':cream,.022,8);
  }else b.cyl(x,y+d*.904,z,r,.009,'#ebf5fa',r,9);
  b.cyl(x,y+.013,z,r+.001,.012,shade,r+.001,9);
  stamp(t,b,'drink'+id,x,y+d*.49,z+r+.001,r*1.52,d*.58,label(id),565);
}
export function dispenser(t,b,x,z,ry,color){
  const finish=streetObject(t,b,x,z,1,.84,ry,1.9);
  const i=['#ff5436','#3f8fe0','#62c06a','#ffb52e'].indexOf(color);
  const [, ,shadow,c,accent]=brands[i],mk=b.mk;
  b.at(x,z,ry);
  b.as('metal').rbox(0,.968,-.055,.965,1.80,.595,.035,c);
  b.box(0,.088,0,.89,.113,.66,ink);
  for(const s of [-1,1]){
    for(const v of [-1,1])b.box(s*.392,.042,v*.27,.092,.082,.09,'#3c4352');
    b.box(s*.459,.98,.295,.052,1.745,.144,shadow);
    b.box(s*.461,1.006,.364,.032,1.703,.039,c);
    b.box(s*.438,1.268,.355,.015,.911,.033,'#edf5fa');
    stamp(t,b,'soda'+i,s*.484,1.006,-.011,.575,1.612,drinkAd(i,true),261,s*H);
  }
  b.rbox(0,1.803,.299,.958,.138,.167,.021,c);
  b.box(0,1.732,.333,.872,.029,.087,ink);
  b.as('lamp').box(0,1.711,.341,.845,.012,.062,'#faffeb');
  stamp(t,b,'brand'+i,0,1.803,.386,.9,.122,drinkAd(i),335);
  b.as('flat').box(0,1.274,.226,.908,.894,.026,'#a8cadb');
  for(let row=0;row<3;row++){
    const y=1.478-.271*row;
    b.box(0,y+.09,.245,.834,.178,.019,row===0?'#e8feff':'#ddeef6');
    b.box(0,y-.032,.303,.872,.063,.118,'#576b84');
    b.box(0,y+.001,.30,.856,.013,.124,cream);
    stamp(t,b,'rack'+i+row,0,y-.022,.367,.854,.053,rackStrip(i,row),330);
    b.box(0,y-.064,.332,.857,.035,.071,'#384760');
    for(let j=0;j<6;j++){
      const p=(j-2.5)*.142,id=plan[i][row*6+j];
      bottle(t,b,p,y+.009,id);
      b.as('metal').cyl(p,y-.063,.370,.020,.015,ink,.019,8,front);
      b.as('lamp').cyl(p,y-.063,.380,.014,.007,id===9?'#f69042':'#3edcff',.014,8,front);
    }
  }
  stamp(t,b,'soda-glass',0,1.285,.389,.851,.865,displayGlass,309);
  b.as('metal').box(0,.487,.289,.865,.734,.144,c);
  b.box(0,.827,.328,.862,.020,.102,shadow);
  b.rbox(.198,.678,.36,.43,.225,.054,.025,ink);
  stamp(t,b,'money',.198,.682,.392,.409,.19,bezel,445);
  b.cyl(.35,.532,.383,.034,.022,'#192338',.031,12,front);
  b.box(.35,.53,.402,.082,.018,.015,accent);
  stamp(t,b,'side-brand'+i,-.235,.688,.363,.373,.165,(g,W,H)=>{
    const {type,circle,line}=art(g,W,H);
    circle(cream,70,84,60);circle(accent,70,84,45);
    line(c,19,14,107,66,85,120,68);
    type(brands[i][5],cream,255,87,56,247);
    type('24h  •  FRESH',cream,212,169,39,316);
  },320);
  b.rbox(-.048,.389,.36,.694,.24,.03,.014,'#d7dde2');
  b.box(-.048,.386,.377,.658,.208,.014,ink);
  b.box(-.048,.404,.388,.619,.139,.012,'#465772');
  b.box(-.048,.471,.402,.652,.02,.016,'#a9c4d3');
  b.box(-.048,.292,.396,.663,.021,.03,'#768a9c');
  stamp(t,b,'take',-.048,.403,.405,.402,.08,(g,W,H)=>{
    const {line,type}=art(g,W,H,400,80);
    type('取物口',cream,200,36,48,212);
    for(const x of [47,351])line('#ffe17f',9,x-22,24,x,48,x+22,24);
  },280);
  b.box(.36,.414,.37,.104,.109,.026,shadow);
  b.box(.36,.42,.394,.086,.076,.026,ink);
  stamp(t,b,'intake',0,.182,.368,.80,.083,intake,226);
  b.as('flat').shade(0,0,.98,.78,1.87);
  b.end();b.mk=mk;
  finish();
  const side=Math.abs(Math.sin(ry))>.5;
  t.wall(x-(side?.42:.50),z-(side?.50:.42),x+(side?.42:.50),z+(side?.50:.42));
}
