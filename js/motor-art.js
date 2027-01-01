// Hand-painted glazing, signs and enamel badges on the car bodies.
// A narrow pen line and two tones stay legible at walking distance.
import {art,stamp} from './street-print.js';
const ink='#172942',cream='#fff6d9',white='#fcfcf1',teal='#008f99';
const H=Math.PI/2;

function printedPlate(number){
  return(g,w,h)=>{
    const {rect,line,type,circle}=art(g,w,h,400,120);
    rect('#e5e9df');rect('#ffffff',4,4,392,112,11);
    line('#97adae',5,5,108,394,108);
    for(const x of [19,381])circle('#677079',x,17,6);
    type(number,'#172641',200,62,86,376);
  };
}
export function license(t,b,x,z,F,s,small=false){
  const id=small?'S'+(Math.abs(x*21|0)+300)+'-P':x===-37?'SUN-218':x===-72?'BAY-707':x===-5.5?'WAV-019':x===22.4?'HBR-414':'MIL-406';
  stamp(t,b,'reg-'+id,0,small?.372:.41,s*(F+(small?.018:.052)),small?.202:.396,small?.084:.121,printedPlate(id),340,s>0?0:Math.PI);
}
function cabin(rear,van){
  return(g,W,D)=>{
    const {rect,circle,line,grad}=art(g,W,D,660,300);
    g.beginPath();g.moveTo(0,300);g.lineTo(50,0);g.lineTo(610,0);g.lineTo(660,300);g.closePath();g.clip();
    rect(grad(['#2f4863','#7ca6bc','#45617f','#163052']));
    // The view through the side windows is lit. The head rests and
    // rear-view mirror interrupt the highlights on both windows.
    rect('#a2c6d6',25,105,620,104,45);rect('#87aaba',30,140,610,98,45);
    for(const s of [-1,1]){
      const a=330+s*157;
      line('#2b4765',28,330+278*s,31,330+234*s,227);
      line('#45607d',15,330+s*255,72,330+s*219,208);
      rect('#273b59',a-68,177,136,127,32);rect('#425b78',a-54,181,108,91,21);
      rect('#263f61',a-9,149,18,43);rect('#2b4161',a-48,111,96,55,17);
      rect('#4b6784',a-40,118,80,35,14);
    }
    rect('#234263',315,14,14,73);rect('#152c4d',271,51,116,31,11);
    rect('#426380',280,59,97,11,8);
    if(!rear){
      circle(ink,476,250,78);circle('#3e5d7a',476,250,61);
      rect('#192e4c',0,234,660,96);line('#466587',4,13,233,308,223,640,233);
      rect('#fdcd6d',87,229,65,26,4);rect('#ffffff',91,232,57,14);
    }else{
      for(let i=0;i<7;i++)line('#3f3c534d',2,6,78+24*i,650,78+24*i);
      rect('#243956',0,245,660,70);
    }
    rect(grad(['#16366982','#5480a82b','#04244a58']));
    // Hard silhouettes and broken clouds reflected in smoked glass.
    g.beginPath();g.moveTo(0,155);g.lineTo(660,40);g.lineTo(660,0);g.lineTo(0,0);
    g.fillStyle='#8ad1ff5c';g.fill();
    for(const [x,y,r] of [[110,62,9],[128,55,14],[149,60,9],[280,54,6],[293,50,8],[323,48,7],[544,63,6]])circle('#d4ecf635',x,y,r);
    line('#dbf8ff60',43,318,325,526,-32);line('#bcefff50',9,365,305,551,-12);
    line('#cbeeff34',23,-24,253,132,7);
    rect('#172c4566',0,0,660,36);
    line('#c9e4f7',4,45,8,612,8);
    if(van&&rear)rect('#d6e8fb',493,217,105,48,3);
  };
}
export function glass(t,b,s,y,rise,low,top,W,van){
  const height=rise-y, dz=top-low;
  stamp(t,b,'cabin'+(s>0)+(van?'V':'C'),0,y+height*.502,(low+top)*.5+s*.023,2*(W-.197),
    Math.hypot(height,dz)*.898,cabin(s>0,van),249,s<0?Math.PI:0,Math.atan(dz*s/height));
}
function livery(sun){
  return(g,W,D)=>{
    const {rect,circle,line,type,grad}=art(g,W,D,630,274);
    rect(grad(sun?['#ffbd2b','#ffdd74','#ffb328']:['#ffffff','#fff9e7','#b9d9ef']));
    for(let j=0;j<5;j++)line(sun?'#fff6':'#19aabb22',20,j*155-125,265,j*155+65,4);
    const c=sun?'#f24924':'#1185bf',k=sun?'#154661':'#1c435c';
    circle(white,135,131,100);circle(c,135,131,91);circle('#ffde70',133,119,60);
    // Lines of a ball rising over the harbour.
    for(const i of [-1,0,1]){
      g.beginPath();g.moveTo(53,122+i*24);g.bezierCurveTo(102,93+i*24,151,221+i*24,222,123+i*24);
      g.strokeStyle=[white,teal,k][1+i];g.lineWidth=23;g.stroke();
    }
    type(sun?'晴海快遞':'牧港鮮乳',k,418,105,86,338);
    rect(k,265,166,308,53,22);type(sun?'SUN BAY EXPRESS':'MILK & CO.',white,418,193,35,268);
    line(c,7,46,254,568,254,603,222);
  };
}
export function delivery(t,b,s,W,y,rise,jamb,r0,r1,isSun){
  const w=Math.min(r0,r1)-jamb-.32,h=rise-y;
  stamp(t,b,'delivery'+isSun,s*(W-.077),y+.51*h,jamb+w/2+.089,w,Math.hypot(.102,h)*.86,
    livery(isSun),184,s*H,-Math.atan(.102/h));
}
export function headlamp(t,b,s,F,w,kind){
  const dx=kind==='van'?.554:.55,d=kind==='van'?.146:.132;
  stamp(t,b,'lens'+s,s*dx,.616,-F-.056,w,d,(g,W,Q)=>{
    const {rect,circle,grad,line}=art(g,W,Q,200,75);
    if(s<0){g.translate(200,0);g.scale(-1,1);}
    rect('#35465b');rect(grad(['#f0f4e5','#9eaeb9','#ffedd5']),4,4,192,67,10);
    for(const x of [84,151]){
      circle('#74879a',x,38,30);circle('#dae5e8',x,36,26);
      circle('#fff6d5',x,38,18);circle('#fffffe',x+4,34,12);
    }
    rect('#f98119',8,9,31,56,5);
    line('#ffdb66',8,14,16,31,16);line('#fff',7,50,14,180,14);
  },336,Math.PI);
}
export function badge(t,b,z,y,back){
  stamp(t,b,'bay-motors',0,y,z,.123,.084,(g,W,D)=>{
    const {circle,line}=art(g,W,D,120,96);
    circle('#f2f1e9',60,48,47);circle(ink,60,48,39);
    line('#c8f5ff',9,28,49,45,33,61,61,75,40,94,49);
  },504,back?0:Math.PI);
}
export function serviceStripes(t,b,S,z,n){
  stamp(t,b,'swift'+n,S,.494,z,.903,.168,(g,W,D)=>{
    const {line,type}=art(g,W,D,520,90);
    for(let j=0;j<3;j++)line(j===2?'#ff5a27':white,21,30+j*49,82,74+j*49,6);
    type('HARBOR  •  02',ink,343,48,53,305);
  },172,Math.sign(S)*H);
}
