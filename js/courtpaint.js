// Paint the six court aprons, local badges, and outdoor signs with the same brushes.
// Colours are unconverted sRGB like the player shader. Never advance a game's RNG.
import * as THREE from './vendor/three.module.min.js';
import { STOPS, CIRCUIT } from './pro.js';

export const GROUND_COLORS={
  // rubber / attack zone / outside / trim / landmark
  plaza:['#37bbc2','#52c9c8','#257398','#ff774c','海港廣場'],
  park:['#76bd71','#86c97e','#378572','#ffdb77','晨光公園'],
  river:['#e9a066','#ffb572','#217691','#7ff2df','河岸運動公園'],
  roof:['#598cd4','#779ee2','#424082','#54e9e0','港灣天台'],
  hill:['#e57855','#ed8f66','#9e4648','#ffe079','山城運動場'],
  beach:['#f8dfac','#f6dfab','#efd39c','#e75a3c','南灣沙灘']
};
const NAME=['HARBOR','GARDEN','RIVERSIDE','SKYLINE','SUMMIT','SUNSET'];
const FONT='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
const TAU=Math.PI*2;
export const indexOfCourt=k=>CIRCUIT.indexOf(k);
function path(g,d,c,stroke=0){
  const p=new Path2D(d);
  if(stroke){g.lineWidth=stroke;g.strokeStyle=c;g.stroke(p);}
  else {g.fillStyle=c;g.fill(p);}
}
function ellipse(g,x,y,a,b,c,angle=0){
  g.beginPath();g.ellipse(x,y,a,b,angle,0,TAU);g.fillStyle=c;g.fill();
}
function text(g,x,y,s,sz,c,width,italic=false){
  g.fillStyle=c;g.font=`${italic?'italic ':''}900 ${sz}px ${FONT}`;
  g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,width);
}
export function emblem(g,k,x,y,r,fg='#fffff8',accent=STOPS[k].warm){
  g.save();g.translate(x,y);g.scale(r/100,r/100);g.lineJoin='round';g.lineCap='round';
  const fill=(d,c=fg)=>path(g,d,c),stroke=(d,n,c=fg)=>path(g,d,c,n);
  switch(k){
    case 'plaza': // Diving gull
      ellipse(g,50,-46,26,26,accent);
      fill('M-100 -62 Q-35 -56 2 -13 Q43 -37 97 -24 Q33 -13 3 32 Q-23 -13 -100 -62');
      fill('M-82 -23 Q-50 -14 -27 4 L-62 -8Z');
      fill('M-90 43 Q-42 17 -2 40 Q40 66 92 34 Q58 82 -8 57 Q-51 35 -90 43',accent);
      fill('M-70 65 Q-40 52 -10 69 L19 78 Q-21 74 -70 65');
      break;
    case 'park': // Cherry blossom and two leaves
      for(let i=0;i<5;i++){
        g.rotate(TAU/5);fill('M0 -7 C-38 -29 -37 -73 -12 -90 L0 -78 L12 -90 C37 -73 38 -29 0 -7');
      }
      ellipse(g,0,0,20,20,accent);
      for(let i=0;i<5;i++){g.rotate(TAU/5);stroke('M0 -8 L0 -30',3,accent);ellipse(g,0,-30,4.2,4.2,accent);}
      fill('M48 42 Q61 68 48 93 Q80 76 72 38Z',accent);break;
    case 'river': // A breaking wave
      fill('M-96 43 Q-66 54 -33 -11 C6 -98 91 -79 94 -6 C68 -40 28 -31 31 6 Q33 31 63 23 Q28 64 -5 40 Q-31 72 -96 43');
      fill('M-77 69 Q-47 89 -5 65 C28 90 72 71 85 44 Q35 73 -5 48 Q-26 68 -77 69',accent);
      ellipse(g,-45,-48,15,15,accent);ellipse(g,-15,-72,8,8,fg);ellipse(g,68,0,8,8,accent);break;
    case 'roof': // Paper airplane
      fill('M-98 -10 L95 -82 L38 71 L-2 26 L59 -53 L-28 9Z');
      fill('M-21 19 L20 -16 L-25 61Z',accent);
      stroke('M-42 32 L-76 68 M-59 20 L-80 42',7);break;
    case 'hill': // Mountain
      fill('M-96 64 L-20 -78 L15 -9 L38 -48 L99 64 L63 64 L40 13 L21 48 L-5 -2 L-20 12 L-33 -3 L-65 64Z');
      fill('M-41 64 L-21 29 L-2 64Z',accent);ellipse(g,37,-69,14,14,accent);break;
    case 'beach': // Sun and surf
      fill('M-58 10 A58 58 0 0 1 58 10 Q20 -2 -10 12 Q-31 19 -58 10',accent);
      for(let i=-3;i<=3;i++){g.save();g.rotate(i*.48);stroke('M0 -72V-86',8,accent);g.restore();}
      for(const y of [6,34]){g.save();g.translate(0,y);stroke('M-80 23 Q-46 39 -8 22 T80 22',13);g.restore();}
      break;
  }
  g.restore();
}

// Drawn once per World. The UV gutters around the six images prevent tinting
// from neighbouring grounds on the far side of the city.
export function courtAtlas(){
  const canvas=document.createElement('canvas'),tile=512,h=896;
  canvas.width=tile*3;canvas.height=h*2;
  const g=canvas.getContext('2d',{alpha:false});
  for(let i=0;i<6;i++){
    const k=CIRCUIT[i],x=i%3*tile,y=Math.floor(i/3)*h;
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,tile,h);g.clip();
    g.translate(tile/2,h/2);g.scale((tile-8)/15.2,(h-8)/26.8);drawSurface(g,k,i);g.restore();
  }
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;
  // vK.z grows with world z, thus also top-to-bottom on the source canvas.
  t.flipY=false;return t;
}
function drawSurface(g,k,i){
  const [rubber,front,edge,hot]=GROUND_COLORS[k],q=STOPS[k],ocean=k==='beach';
  let seed=31709+i*888;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  const box=(x,z,w,h,c)=>{g.fillStyle=c;g.fillRect(x,z,w,h);};
  box(-8,-14,16,28,edge);
  g.save();
  if(!ocean){
    for(let s=0;s<2;s++){
      g.rotate(Math.PI);
      path(g,'M-8 4 L-4 1 L-4 9 L8 9 L8 14 L-8 14 Z',q.ink);
      for(let j=0;j<5;j++){
        g.save();g.translate(0,-j*.51);
        path(g,'M-7.8 10 L-7.8 10.26 L-5.1 8.52 L-5.1 8.26 Z',j<2?hot:'#ffffff35');g.restore();
      }
      path(g,'M-8 -12 L-5.1 -12 L-5.1 2 L-7.8 5 Z',q.ink);
      box(-7.58,-13.38,.20,26.76,hot);box(-7.58,13.13,15.16,.25,hot);
      box(-5.05,-9.53,10.1,.14,hot);box(-5.05,-9.53,.14,18.94,hot);
      box(-5.05,-3.04,.55,.08,'#fff6da');
      g.save();g.translate(-6.22,-3.9);g.rotate(Math.PI/2);
      text(g,0,0,NAME[i],1.18,'#ffffffc4',7.2,true);
      g.restore();
      emblem(g,k,-6.22,4.43,.92,'#ffffffca',hot);
      text(g,0,12.18,GROUND_COLORS[k][4],.79,'#fefbde',8);
      for(const sign of [-1,1]){
        box(sign*3.89-.77,12.15,1.54,.053,'#ffffffad');
        box(sign*3.89-.52,12.32,1.04,.036,'#ffffffad');
        box(sign*4.5-.025,9.19,.05,.26,'#ffffff');
      }
      text(g,5.93,11.57,'0'+(i+1),1.74,hot,2,true);
    }
    box(-4.5,-9,9,18,rubber);box(-4.5,-3,9,6,front);
    // Central insignia is part of the playing surface, not a HUD decal.
    g.globalAlpha=.15;ellipse(g,0,0,2.55,2.55,q.ink);
    g.globalAlpha=.40;emblem(g,k,0,0,2.04,'#ffffed','#ffffed');
    g.globalAlpha=.24;
    for(const sign of [-1,1]){
      g.save();g.scale(sign,sign);g.translate(3.5,8.12);
      g.beginPath();g.moveTo(-1.3,0);g.lineTo(-.5,-.3);g.lineTo(0,-.3);g.lineTo(-.8,0);
      g.fillStyle='#fff';g.fill();g.restore();
    }
    g.globalAlpha=1;
    // Rolled-out seams and pale drag marks worn into the finish.
    for(let a=-4.48;a<4.48;a+=1.5)box(a,-9,.02,18,'#16213a19');
    for(let n=0;n<180;n++){
      g.save();g.translate(rnd()*13-6.5,rnd()*24-12);g.rotate(rnd()*TAU);g.globalAlpha=.02+rnd()*.08;
      g.beginPath();g.arc(0,0,.14+rnd()*.44,0,.4+rnd()*.7);
      g.strokeStyle=n%2?'#162328':'#fff0c9';g.lineWidth=.024+rnd()*.027;g.stroke();g.restore();
    }
  }else{
    for(let j=0;j<260;j++){
      const x=rnd()*15-7.5,z=rnd()*26.8-13.4;
      ellipse(g,x,z,.10+rnd()*.25,.025,'#ce9a521e',-rnd()*.55);
    }
    for(let n=0;n<14;n++){
      g.save();g.translate(rnd()*14-7,rnd()*24-12);g.rotate(rnd()*TAU);
      for(let j=0;j<9;j++){
        const a=j%2?.12:-.12,z=j*.49;
        ellipse(g,a,z,.065,.106,'#d29e554f');ellipse(g,a,z-.105,.045,.056,'#cf96503d');
        ellipse(g,a,z+.07,.05,.028,'#fffad553');
      }
      g.restore();
    }
    for(let j=0;j<2;j++){g.rotate(Math.PI);
      g.globalAlpha=.78;emblem(g,k,-5.97,6.7,.84,q.ink,hot);
      text(g,0,11.85,'S U N S E T',1.3,'#bd8758',8,true);
    }
  }
  g.restore();
  for(let j=0;j<6100;j++){
    g.globalAlpha=rnd()*.20;box(rnd()*15.2-7.6,rnd()*26.8-13.4,rnd()*.055,.027,rnd()>.5?'#fffff1':'#574434');
  }
  g.globalAlpha=1;
}

export function stripes(g,w,h,c){
  for(let i=-1;i<w/h*3+2;i++){
    g.fillStyle=c;g.beginPath();g.moveTo(i*h*.33,0);g.lineTo(i*h*.33+.14*h,0);
    g.lineTo(i*h*.33-.34*h,h);g.lineTo(i*h*.33-.48*h,h);g.fill();
  }
}
export function pennant(k,i,tall=false){
  return (g,w,h)=>{
    const q=STOPS[k],hot=GROUND_COLORS[k][3];
    g.fillStyle=q.ink;g.fillRect(0,0,w,h);stripes(g,w,h,'#ffffff0a');
    const bar=h*.038;
    g.fillStyle=hot;g.fillRect(0,0,w,bar);g.fillRect(0,h-bar,w,bar);
    if(tall){
      emblem(g,k,w*.5,h*.236,w*.37,'#fffbf2',hot);
      [...q.tag].forEach((ch,j)=>text(g,w*.5,h*(.47+.19*j),ch,w*.56,'#fff',w*.74));
      text(g,w*.5,h*.855,'0'+(i+1),w*.42,hot,w*.72,true);
    }else{
      emblem(g,k,h*.7,h*.5,h*.41,'#fff',hot);
      text(g,w*.61,h*.41,q.n,h*.44,'#fff',w*.62);
      text(g,w*.61,h*.76,NAME[i],h*.185,hot,w*.6,true);
    }
  };
}

