// A local sample of each part, using the same bind-space transform as Face.
// The isolated line drawing uses a neutral palette so skin/eye colour isn't
// mistaken for another selectable shape. All coordinates in draw() are mm.
import { reshape, PT } from './face.js';
import { features } from './career.js';
import { sculpt } from './sculpt.js';
import { noses } from './designs.js';

function draw(g,id,i){
  const q=features({face:i}),s={};
  const spans={face:['jaw','w','chin','cheek'],eyes:['eye','eyeH','tilt','arc','lid','eyeY','iris','gap'],
    brows:['arch','brow','tail','peak','stroke'],mouth:['mw','my','lip','crook']};
  if(id==='nose'){
    const {source,bridge,noseY,noseW}=noses[i];
    Object.assign(s,sculpt({shape:{nose:features({face:source}).nose}},{bridge,noseY,noseW}).shape);
  }else for(const k of spans[id])s[k]=q[k];
  const D=reshape(s),p=[],ink='#27344e',shade='#d88475',skin='#ffe0cc',light='#fff0df';
  const to=(x,y,z=90)=>{
    D(x*.001,y*.001,z*.001,p,id==='brows'?PT.brow:PT.skin);
    const [cx,cy,mag]=({face:[0,1596,.353],eyes:[50,1574,.995],brows:[50,1610,.98],mouth:[0,1510,1.69],nose:[108,1547,1.29]})[id];
    return [50+((id==='nose'?p[2]:p[0])*1000-cx)*mag,50-(p[1]*1000-cy)*mag];
  };
  g.lineJoin='round';g.lineCap='round';
  const gradient=(y,Y,...colors)=>{
    const r=g.createLinearGradient(0,y,0,Y);
    colors.forEach((c,k)=>r.addColorStop(k/(colors.length-1),c));return r;
  };
  const paint=(fill,line,w)=>{
    if(fill){g.fillStyle=fill;g.fill();}
    if(line){g.strokeStyle=line;g.lineWidth=w;g.stroke();}
  };
  function path(data,fill,line,w=2){
    g.beginPath();
    for(const [j,pts] of data.entries()){
      const a=pts.flatMap(v=>to(...v));
      if(!j)g.moveTo(...a);
      else if(a.length===2)g.lineTo(...a);
      else if(a.length===4)g.quadraticCurveTo(...a);
      else g.bezierCurveTo(...a);
    }
    paint(fill,line,w);
  }
  function oval(x,y,w,h,fill,line){
    g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);paint(fill,line,1.4);
  }
  if(id==='face'){
    const pts=[[[0,1722]],[[97,1722],[105,1653],[103,1601]],[[102,1556],[90,1530],[72,1512]],[[47,1487],[21,1470],[0,1470]]];
    const reverse=pts.slice(1).reverse().map((a,k)=>[...a.slice(0,-1).reverse(),pts[2-k].at(-1)].map(([x,y])=>[-x,y]));
    path([...pts,...reverse],gradient(15,97,light,skin,'#ecaa96'),ink,2.5);
    g.clip();g.fillStyle='#fff4e596';g.fillRect(50,0,50,100);
    g.setLineDash([3,4]);g.strokeStyle='#9b676569';g.lineWidth=1.2;
    g.beginPath();g.moveTo(50,6);g.lineTo(50,94);g.moveTo(9,57);g.lineTo(91,57);g.stroke();
  }else if(id==='eyes'){
    const opening=[[[20,1566]],[[24,1590],[49,1599],[74,1584]],[[70,1553],[44,1547],[20,1566]]];
    path(opening,gradient(30,68,'#b6c8df','white','white'),ink,1.2);
    g.save();g.clip();
    const [x,y]=to(47,1574),r=15*s.iris;
    oval(x,y,r,r*1.18,gradient(y-r,y+r,'#142447','#425982','#30b2bb','#a1ffe5'),ink);
    oval(x,y-2,r*.48,r*.78,'#192949');oval(x-6,y-8,4,4,'#fff');oval(x+6,y+6,1.9,1.9,'#fff');
    g.restore();
    path([[[18,1562]],[[25,1598],[49,1601],[73,1588]],[[78,1586],[83,1587],[85,1590]],[[81,1582],[77,1582]],[[80,1581],[84,1582]],[[79,1576],[73,1574],[71,1572]],[[76,1585],[37,1601],[18,1562]]],ink);
    path([[[32,1594]],[[47,1603],[64,1596]]],null,'#b57265',1.4);
    path([[[56,1556]],[[66,1558],[71,1565]]],null,ink,1.7);
  }else if(id==='brows'){
    const a=[];
    for(let x=16;x<=84;x+=2){
      const t=(x-16)/68,y=1608+7*Math.sin(t*Math.PI)-5*t;
      const d=(4.5+s.stroke*13)*Math.max(0,1-t**2)*Math.min(1,t*10);
      a.push([[x,y+d],[x,y-d]]);
    }
    path([...a.map(p=>[p[0]]),...a.reverse().map(p=>[p[1]])],gradient(39,61,'#303956','#624b55'));
    path([[[23,1594]],[[47,1600],[69,1593]]],null,'#ab706662');
  }else if(id==='mouth'){
    path([[[-21,1510]],[[-13,1512],[-4,1517],[0,1514]],[[4,1517],[12,1512],[21,1510]],[[6,1497],[-11,1500],[-21,1510]]],gradient(38,64,'#e98c85','#f7898c','#ffccb7'));
    path([[[-21,1510]],[[-13,1509],[-5,1512],[0,1510]],[[5,1512],[13,1509],[21,1510]]],null,'#73384a',2.4);
    path([[[-6,1506]],[[0,1504],[4,1506]]],null,'#fff1e8',1.8);
    path([[[-6,1501]],[[1,1500],[8,1502]]],null,shade,1.4);
  }else{
    const a=[[[0,1577,99]],[[0,1569,101],[0,1561,104],[0,1556,108]],[[0,1548,114],[0,1546,121],[0,1542,121]],[[0,1538,121],[0,1536,113],[0,1534,106]],[[0,1529,104],[0,1526,107]]];
    path([...a,[[0,1529,77]],[[0,1577,77]]],gradient(10,80,'#ffedd600',light,skin,'#ffdfc900'));
    path([[[0,1545,94]],[[0,1542,113],[0,1545,115],[0,1542,121]],[[0,1536,114],[0,1533,99],[0,1545,94]]],'#efaf98');
    path(a,null,'#8e5150',2.3);
    const [cx,cy]=to(0,1540,98),w=9*(1+(s.noseW||0));
    g.beginPath();g.moveTo(cx+w*.4,cy+4);g.quadraticCurveTo(cx-w,cy+6,cx-w,cy-2);paint(null,shade,2.4);
    oval(cx+1,cy+3,w*.48,1.55,'#9f5751');
    const [x,y]=to(0,1546,116);oval(x-1,y,2.6,1.5,'#fff');
  }
}
const tiles=new Map();
export function partIcon(id,i){
  if(id==='hair'){
    const tile=document.createElement('span');
    tile.className='partIcon acHair';
    tile.style.backgroundPosition=`${i%8*100/7}% ${Math.floor(i/8)*100/7}%`;
    tile.setAttribute('aria-hidden','true');
    return tile;
  }
  const key=id+i,px=168;
  const el=document.createElement('canvas');el.width=el.height=px;
  el.className='partIcon';el.setAttribute('aria-hidden','true');
  const g=el.getContext('2d');
  if(tiles.has(key))g.drawImage(tiles.get(key),0,0);
  else{
    g.scale(px/100,px/100);draw(g,id,i);
    if(tiles.size>119)tiles.delete(tiles.keys().next().value);
    tiles.set(key,el);
  }
  return el;
}
