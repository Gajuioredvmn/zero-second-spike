// A small, self-contained set for the after-hours shots. The lens can
// travel between the painted skyline, the rail, the court and the net.
// No live town meshes or arena textures are borrowed or disposed here.
import * as T from './vendor/three.module.min.js';
import {NET} from './config.js';

const PI=Math.PI;
const colour=(c,extra={})=>new T.MeshBasicMaterial({color:c,...extra});
function painted(w,h,draw){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  draw(cv.getContext('2d'),w,h);
  const t=new T.CanvasTexture(cv);
  t.colorSpace=T.SRGBColorSpace;
  return t;
}
function brushes(g){
  let s=200712;
  const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  function sky(y,end,...cols){
    const grad=g.createLinearGradient(0,y,0,end);
    cols.forEach((c,i)=>grad.addColorStop(i/(cols.length-1),c));
    return grad;
  }
  function box(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function sun(x,y,r,c){
    const o=g.createRadialGradient(x,y,0,x,y,r);
    o.addColorStop(0,c);o.addColorStop(1,c.slice(0,7)+'00');
    box(o,x-r,y-r,2*r,2*r);
  }
  function oval(c,x,y,w,h,angle=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,angle,0,2*PI);g.fill();
  }
  function line(c,l,x,y,u,v){g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();}
  return {random,sky,box,sun,oval,line};
}
function scenery(k,cold){
  const inside=k==='hall',coast=k==='beach'||k==='river',high=k==='hill'||k==='park';
  return painted(1536,1024,(g,w,h)=>{
    const {random:r,sky,box,sun,oval,line}=brushes(g);
    const sx=k==='beach'?610:k==='river'?850:938;
    box(cold?sky(0,716,'#192944','#344779','#7f76a6','#f69e88'):
      sky(0,750,'#22437c','#6185b7','#ffc6a7','#fff1b2'),0,0,w,h);
    for(let i=0;i<65;i++){
      const x=r()*w,y=240+r()*400,b=18+r()*145;
      for(let j=0;j<9;j++)oval(j===0?'#ffe5aa45':'#fee2de20',x+b*(r()-.5),y-r()*14,b*r(),3+10*r(),-.05);
      line('#ffeeb862',1,x-b,y+5,x+b,y-1);
    }
    sun(sx,628,310,cold?'#ff987e83':'#ffbc6eeb');
    sun(sx,628,108,'#fff59ac7');oval('#fffde1',sx,628,34,34);
    for(let j=0;j<3;j++){
      g.fillStyle=['#9e88a692','#756e94b8','#465781'][j];g.beginPath();g.moveTo(0,h);
      for(let x=0;x<=w;x+=8){
        const up=Math.cos(x*.012+j*.9)*35+Math.sin(x*.004+j*3)*45;
        g.lineTo(x,686+28*j-(high?55:0)+up*(high?1.7:.54)+r()*7);
      }
      g.lineTo(w,h);g.fill();
    }
    if(!high){
      for(let i=0;i<73;i++){
        const x=r()*w,ht=15+r()*134;
        if(k==='beach'&&x>366&&x<1180)continue;
        const top=755-ht,width=17+38*r(),col=top<651?'#42537c':'#3a496e';
        box(col,x,top,width,ht+100);box('#ed9883',x,top,2,ht*.97);
        box(col,x+7,top-7,12,8);
        if(r()<.28){box(col,x+11,top-30,2,28);oval('#ffe4a4',x+12,top-32,2,2);}
        for(let j=0;j<ht;j+=10)for(let u=4;u<width-3;u+=7)if(r()<.32)box(r()<.6?'#ffe9c8a9':'#79bbdcc9',x+u,top+j+3,4,4);
      }
    }else{
      for(let i=0;i<120;i++){
        const x=r()*w,y=640+80*r();
        box('#344c5f',x,y,6,177);
        for(let j=0;j<9;j++)oval(j===0?'#e4a57d':r()<.6?'#38596a':'#466b71',x+r()*45,y+r()*46,31,31);
        for(let j=0;j<20;j++)oval('#ffd8913b',x+r()*75-20,y+r()*22,3,1.8);
      }
    }
    if(coast){
      box(sky(729,881,'#7197b2','#355c86'),0,730,w,300);
      for(let i=0;i<750;i++){
        const x=r()*w,y=731+r()*130;
        box(Math.abs(x-sx)<(y-670)*r()?'#fff3c3c2':'#d3e0f07b',x,y,4+r()*53,r()*2.8);
      }
      for(let x of [448,876,1103]){
        g.fillStyle='#ffeacf';g.beginPath();g.moveTo(x,751);g.lineTo(x+18,724);g.lineTo(x+17,751);g.fill();
        box('#405079',x,752,26,3);
      }
    }
    if(k==='river'){
      for(const x of [393,1050]){
        box('#293e66',x,520,13,245);
        for(let j=-5;j<=5;j++)line('#344876',2,x+6,525+7*Math.abs(j),x+j*50,662);
      }
      box('#24365c',0,660,w,12);box('#ffb886',0,660,w,2);
    }
    if(!inside){
      for(let i=0;i<9;i++){
        const x=463+i*62,y=475+60*r();line('#263558',2,x,y,x-6,y-5);line('#263558',2,x,y,x+8,y-3);
      }
      box('#253c61',0,848,w,h-848);
      if(k!=='beach')for(let x=0;x<w;x+=100){box('#24375a',x,746,5,141);box('#ffc697',x,746,1,137);}
      if(k!=='beach')for(let i=0;i<3;i++)box('#2c4060',0,747+i*35,w,4);
    }else{
      // Upper windows, steel trusses and four rows of folded seats.
      box('#192740',0,0,w,384);box('#203657',0,711,w,330);
      for(let x=0;x<=w;x+=132){
        box('#253858',x,298,11,421);box('#ffbd883d',x+9,402,3,311);
        box('#1d2b47',x,369,36,362*(x%528===0));
        line('#2e4364',8,x,418,x+132,350);line('#374d6d',7,x,350,x+132,418);
        box('#fffae8',x+20,398,72,6);sun(x+56,402,57,'#ffe5aaa0');
      }
      for(const y of [380,418,506,635,709,749])box('#223451',0,y,w,y===709?13:6);
      for(let j=0;j<5;j++)for(let x=0;x<w;x+=38){
        const y=746+j*28;
        box((x/38|0)%9?'#39568a':'#c98068',x+2,y,32,27);box('#f5ac876a',x+3,y,30,3);box('#192e50',x,y+23,39,6);
      }
      box('#1b3252',0,851,w,190);box('#f9b489',0,849,w,3);
      for(let x=54;x<w;x+=333){
        g.save();g.translate(x,853);g.transform(1,0,-.22,1,0,0);
        for(let j=0;j<3;j++)box('#ea674e',j*14,19,8,29);
        g.fillStyle='#ffe8ca';g.font='900 27px sans-serif';g.fillText('ZERO SECOND',51,45);g.restore();
      }
    }
    sun(sx,605,351,cold?'#ff916324':'#ffc58265');
    box(sky(705,1024,'#18274400','#1b284abd'),0,700,w,324);
  });
}
function court(k,cold){
  return painted(1024,1024,(g,w,h)=>{
    const {box,line,sky,random,sun}=brushes(g);
    const sand=k==='beach',hall=k==='hall';
    box(sand?'#c88e6c':cold?'#354f73':'#397a88',0,0,w,h);
    box(sand?'#efc593':hall?cold?'#a97666':'#de9861':k==='park'?'#6eaa87':'#689daa',320,128,384,768);
    if(hall)for(let x=0;x<1024;x+=9){
      for(let y=-80*random();y<1024;y+=80){
        box(random()<.5?'#42253d12':'#fff5b216',x,y,8,79);
      }
    }
    if(sand)for(let i=0;i<12200;i++)box(random()<.5?'#fff8d755':'#7b594539',random()*1024,random()*1024,2,1);
    for(const y of [128,384,512,640,896])line('#fffae3',3,319,y,705,y);
    for(const x of [320,704])line('#fffae3',3,x,128,x,896);
    if(!sand)for(let x=80;x<1024;x+=156){
      box(sky(0,980,'#fff0be00','#ffdfac31','#ffedbb00'),x,0,135,1024);
      line('#feeaaa38',2,x,0,x,910);
    }
    sun(594,553,317,'#fff0c248');
    box(sky(410,848,'#1e355204','#20204747'),0,410,1024,614);
  });
}
export function makeStage(scene,k,cold=false){
  const far=scenery(k,cold),floor=court(k,cold);
  scene.background=far;
  floor.anisotropy=4;
  const deck=new T.Mesh(new T.PlaneGeometry(24,24),colour(0xffffff,{map:floor}));
  deck.rotation.x=-PI/2;deck.position.y=-.002;scene.add(deck);
  const net=new T.Group();scene.add(net);
  function board(x,y,z,w,h,d,c){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),colour(c));m.position.set(x,y,z);net.add(m);
  }
  for(const x of [-4.95,4.95]){
    board(x,1.24,0,.072,2.48,.072,'#263963');board(x,.85,0,.22,1.7,.22,'#194675');
    board(x,1.68,0,.23,.075,.23,'#ef664c');
  }
  const tex=painted(28,28,(g,w,h)=>{
    g.fillStyle='#1c2748cf';g.fillRect(0,0,w,2);g.fillRect(0,0,2,h);
  });
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(90,10);
  const mesh=new T.Mesh(new T.PlaneGeometry(9.45,.98),colour('#ffffff',{side:T.DoubleSide,map:tex,transparent:true,depthWrite:false}));
  mesh.position.set(0,NET-.50,0);net.add(mesh);
  for(const y of [NET,NET-1.00])board(0,y,0,9.45,y===NET?.073:.027,.032,'#fcfaf3');
  const flecks=new Float32Array(135*3);
  for(let i=0;i<flecks.length;i+=3){
    flecks[i]=Math.sin(i*138.45)*6;flecks[i+1]=2.25+Math.sin(i*54.57)*2.53;flecks[i+2]=Math.cos(i*453.02)*6;
  }
  const dust=new T.BufferGeometry();dust.setAttribute('position',new T.BufferAttribute(flecks,3));
  const motes=new T.Points(dust,new T.PointsMaterial({size:.014,color:'#fffce6',transparent:true,opacity:.52,depthWrite:false}));
  scene.add(motes);
  return {
    net,deck,far,
    frame(cam,t,aspect){
      const {x,y,z}=cam.position;
      const dir=new T.Vector3();cam.getWorldDirection(dir);
      const az=Math.atan2(-dir.x,-dir.z);
      // Pan the distant image much more slowly than the near tape.
      const w=Math.min(.92,.58*aspect),u=.50+.113*Math.sin(az)-.008*x+.004*z;
      far.repeat.set(w,.62);far.offset.set(Math.min(1-w,Math.max(0,u-w*.5)),
        Math.max(0,Math.min(.38,.104+.40*dir.y+.010*y)));
      motes.position.set(.28*Math.cos(.55*t),.11*t,.25*Math.sin(.71*t));
    },
    dispose(){
      far.dispose();floor.dispose();tex.dispose();
      for(const x of [deck,net,motes])x.traverse(m=>{m.geometry?.dispose();m.material?.dispose();});
    }
  };
}
