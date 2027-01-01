import { PRINTS } from './fashion.js';

// One reusable sheet. R and G select the two thread colours, black is the
// cloth underneath. The picker draws these same paths with the chosen dyes.
export function motif(ctx,id,palette){
  const [base,ink,rib]=palette;
  const c=ctx,rad=Math.PI/180;
  c.save();
  c.beginPath();c.rect(0,0,100,100);c.clip();
  c.lineCap='round';c.lineJoin='round';
  function rect(x,y,w,h,k=ink){c.fillStyle=k;c.fillRect(x,y,w,h)}
  function path(d,k=ink,w=0){
    const p=new Path2D(d);
    if(w){c.lineWidth=w;c.strokeStyle=k;c.stroke(p)}else{c.fillStyle=k;c.fill(p)}
  }
  function arc(x,y,r,k=ink,w=0,a=0,b=360){
    c.beginPath();c.arc(x,y,r,a*rad,b*rad);if(w){c.lineWidth=w;c.strokeStyle=k;c.stroke()}else{c.fillStyle=k;c.fill()}
  }
  function local(x,y,r,fn){c.save();c.translate(x,y);c.rotate(r*rad);fn();c.restore()}
  function star(x,y,r,n=5,k=ink){
    let d='';
    for(let i=0;i<n*2;i++){
      const a=i*Math.PI/n,s=i%2?r*(n===4?.27:.46):r;
      d+=(i?'L':'M')+(x+s*Math.sin(a))+' '+(y-s*Math.cos(a));
    }
    path(d+'Z',k)
  }
  function grid(dx,dy,fn,ox=0,oy=0){
    for(let j=-1;j<=100/dy+1;j++)for(let i=-1;i<=100/dx+1;i++)fn(i*dx+ox,j*dy+oy,i,j);
  }
  function stripe(x,y,w,h,k){rect(x,y,w,h,k)}
  rect(0,0,100,100,base);
  switch(id){
    case 0: break;
    case 1: rect(61,0,8,100);rect(72,0,3,100,rib);break;
    case 2: rect(0,36,100,20);rect(0,59,100,4,rib);break;
    case 3: path('M0 67L100 8V29L0 88Z');path('M0 93L100 34V40L0 99Z',rib);break;
    case 4:
      path('M-4 89Q65 75 87 -5H105V13Q86 72 -4 105Z');
      path('M-4 81Q48 74 76 -5',rib,4);break;
    case 5:
      path('M-2 12L50 41L102 12V28L50 57L-2 28Z');
      path('M-2 35L50 64L102 35',rib,4);break;
    case 6:
      path('M-2 77Q24 43 70 32Q31 46 12 72L-2 97Z');
      path('M5 91Q32 58 68 41Q30 66 22 87Z',rib);star(70,32,13,4);star(49,23,5,4,rib);break;
    case 7:
      path('M27 25H51L49 34L31 72H18L42 35H26Z M64 25H78L80 29L76 46L70 49L74 53L70 68L64 72H51L47 68L50 53L56 49L52 46L56 29Z');
      path('M64 34H70L68 44H61Z M60 54H66L64 63H57Z',base);
      rect(28,19,51,3,rib);rect(19,77,48,3,rib);break;
    case 8:
      c.globalAlpha=.68;
      for(let i=5;i<100;i+=18){stripe(i,0,1.4,100);stripe(0,i,100,1.4)}
      break;
    case 9:
      for(let i=0;i<100;i+=25){
        c.globalAlpha=.54;rect(i,0,10,100);rect(0,i,100,10);
        c.globalAlpha=.96;rect(0,i+16,100,1.5,rib);rect(i+16,0,1.5,100,rib);
        rect(i+3,0,2,100);rect(0,i+3,100,2);
      }break;
    case 10:
      grid(16,16,(x,y)=>local(x,y,0,()=>path('M0 0H8V4L16 12H12L8 8V12L0 4L-4 8V4L0 0Z')));break;
    case 11:
      grid(16.66,16.66,(x,y,i,j)=>{if((i+j)%2===0)rect(x,y,16.72,16.72)});break;
    case 12:for(let i=0;i<4;i++){rect(0,i*28,100,12);rect(0,i*28+15,100,3,rib)}break;
    case 13:for(let i=0;i<10;i++)rect(0,9*i+3,100,3);star(69,30,10,5,rib);break;
    case 14:
      grid(26,32,(x,y,i,j)=>local(x,y,0,()=>{
        path('M0 -16L13 0L0 16L-13 0Z',(i+j)%2?ink:rib);
        path('M-13 -16L13 16M-13 16L13 -16',base,1.2)
      }));break;
    case 15:
      grid(19,16,(x,y,i,j)=>arc(x+(j%2)*9,y,4,(i+j*3)%5?ink:rib),5,4);break;
    case 16:
      for(let j=0;j<5;j++)local(0,21+j*19,0,()=>{
        for(let x=-20;x<110;x+=36)local(x,0,0,()=>{
          path('M0 0Q7 -16 18 -17Q31 -17 24 -8Q16 -4 20 -11Q13 -11 15 -3Q23 6 36 0V18H0Z',j%2?base:ink);
          path('M0 4Q7 3 9 -4',rib,1.5)
        })
      });break;
    case 17:
      arc(50,40,22,rib);path('M4 47L37 21L53 38L65 29L96 47Z');
      for(let i=0;i<6;i++)rect(12+i*4,51+i*5,76-i*8,3,i%2?ink:rib);break;
    case 18:
      path('M0 61L17 38L29 49L55 12L67 32L75 26L100 57V78L65 87L0 72Z');
      path('M32 51L55 12L66 34L57 29L52 39L48 34Z',rib);
      path('M0 76L17 58L24 65L69 43L90 68L100 57V96L43 74L0 90Z',rib);break;
    case 19:
      arc(38,40,24,rib);path('M51 78Q53 45 64 29Q57 51 58 80Z');
      for(const a of [-110,-70,-30,20,79,126])local(63,30,a,()=>path('M0 0Q4 -22 29 -16L21 -13L26 -12Q11 -11 0 0Z'));
      path('M4 81H96M14 87H75',ink,2);break;
    case 20:
      grid(36,32,(x,y,i,j)=>local(x+(j%2)*17,y,(i*27+j*39)%120,()=>{
        path('M0 5Q-18 0 -12 -8Q-8 -14 -1 -11L0 -4L3 -12Q11 -14 14 -6Q13 1 0 5Z',(i+j)%3?ink:rib);
        path('M0 10Q2 7 -2 0M0 4L6 -4',base,1.4);
      }),12,12);break;
    case 21:
      grid(30,28,(x,y,i,j)=>local(x+14*(j%2),y,i*9,()=>{
        for(let a=0;a<5;a++)local(0,0,a*72,()=>path('M0 0Q-10 -9 -2 -13L0 -11L2 -13Q10 -9 0 0Z',(i+j)%4?ink:rib));
        arc(0,0,2.6,base)
      }),6,8);break;
    case 22:
      for(let i=0;i<3;i++)local(14+i*34,i%2?23:41,i*10-14,()=>{
        path('M0 62Q6 38 -2 15Q-6 -8 7 0',ink,2.2);
        path('M7 -1Q17 -2 19 11L20 14L15 11L12 16L8 13L5 17L0 16Q6 11 1 6Z',rib);
        path('M3 50Q-17 36 -12 27Q0 28 3 50M2 39Q3 13 19 21Z')
      });break;
    case 23:
      grid(34,34,(x,y,i,j)=>local(x+(j%2)*17,y,i*19,()=>{
        arc(0,0,11,rib);arc(0,0,9,ink,1.2);
        for(let a=0;a<6;a++)local(0,0,a*60,()=>path('M0 0V-8',base,1.3));
        path('M4 -9Q5 -18 14 -14Q13 -7 4 -9Z');arc(-13,8,2.4);arc(-11,14,1.5,rib)
      }),10,10);break;
    case 24:path('M57 3L26 52H45L32 97L78 35H57L71 3Z');path('M11 53L37 14H43L19 53Z M53 84L81 46L73 63Z',rib);break;
    case 25:arc(50,48,27,ink,2);star(50,48,40,4);star(50,48,19,4,rib);star(50,48,6,4,base);break;
    case 26:
      grid(30,38,(x,y,i,j)=>local(x+14*(j%2),y,0,()=>{
        path('M-2 0L22 -19L2 2Z');star(0,0,7,4);star(12,11,3,4,rib)
      }),4,18);break;
    case 27:
      arc(44,46,29);arc(56,38,27,base);star(60,43,13,4,rib);star(44,27,4,4,rib);arc(48,43,40,rib,1.6,15,138);break;
    case 28:
      for(let i=0;i<5;i++)arc(27,64,24+10*i,i%2?rib:ink,5,185,375);break;
    case 29:
      path('M13 21L43 38L82 10L65 44L93 55L68 58L37 83L43 51Z');
      path('M13 21L43 51L37 83L54 49L82 10L43 38Z',rib);path('M93 55L54 49L68 58Z',base);break;
    case 30:
      path('M9 68L52 14L90 68L9 68Z',ink,3);
      path('M0 48L32 42L61 44L100 30V63L61 48L32 46L0 51Z',rib);
      path('M61 44L100 44V52L61 48Z');break;
    case 31:
      grid(9,9,(x,y,i,j)=>{const n=(i*13+j*j*17+i*j)%9;if(n<3)rect(x,y,9.1,9.1,n===1?rib:ink)});break;
    case 32:
      for(let i=0;i<11;i++)local(10+i*9,50,20,()=>rect(-3,-65,i%4===0?6:3,130,i%4?ink:rib));break;
    case 33:
      for(let i=0;i<8;i++)local(-3,i*16-4,0,()=>path('M0 0L18 10L36 0L54 10L72 0L90 10L108 0',i%2?rib:ink,i%2?2.5:6));break;
    case 34:
      for(let i=0;i<14;i++)local(i%2?100:0,i*8,i%2?180:0,()=>path('M-3 -8Q23 -14 42 -1L68 2Q29 7 15 -1L-3 6Z',i%5?ink:rib));break;
    case 35:
      path('M18 41C17 -5 84 15 54 37S2 58 34 68S94 26 72 23S90 91 61 67S43 27 22 81',ink,6);
      path('M8 71L85 43M18 77L69 59',rib,3);star(73,76,8,4,rib);break;
    case 36:
      arc(50,49,25,ink,3);
      for(let i=0;i<3;i++)local(50,49,120*i,()=>path('M0 0Q-5 -18 -23 -9M-7 10Q-10 -4 -25 1',ink,2.8));
      star(25,21,12,4,rib);star(75,68,8,4,rib);star(76,23,4,4);break;
    case 37:
      for(let i=0;i<14;i++)local(48,54,14+i*24,()=>path('M-5 51L0 '+(9+6*(i%4))+'L4 60Z',i%3?ink:rib));break;
    case 38:
      for(let i of [-1,1])local(50,45,0,()=>{
        c.scale(i,1);path('M0 21L11 -6L49 -20L36 -5L21 0L40 -3L31 5L17 9L31 8L22 15Z')
      });star(50,49,13,5,rib);break;
    case 39:
      arc(48,47,20);arc(53,39,12,rib);
      local(50,48,-23,()=>{c.scale(1,.28);arc(0,0,39,base,8,0,180);arc(0,0,39,rib,5)});star(24,24,6,4,rib);break;
    case 40:
      local(50,47,-15,()=>{rect(-70,-20,140,40);for(let i=-60;i<60;i+=30)rect(i,-13,26,26,base);
        for(let i=-60;i<60;i+=7)for(const j of [-18,15])rect(i,j,4,3,rib);star(13,0,10,5,rib)
      });break;
    case 41:
      rect(18,26,64,44);rect(23,30,54,27,rib);rect(27,36,46,16,base);
      arc(36,44,6);arc(64,44,6);arc(36,44,2,rib);arc(64,44,2,rib);path('M29 70L34 61H66L71 70Z',base);break;
    case 42:
      arc(49,47,30);arc(49,47,12,rib);arc(49,47,3,base);
      for(let i=0;i<3;i++)for(const a of [20,200])arc(49,47,16+i*5,base,1.4,a,a+54);break;
    case 43:
      local(50,49,-16,()=>{rect(-37,-20,74,40);rect(-34,-17,68,34,rib);arc(-37,0,5,base);arc(37,0,5,base);
        for(let i=0;i<6;i++)rect(13,-18+i*6,1.8,3,base);
        star(-10,0,13,5);for(let i=0;i<6;i++)rect(17,-13+i*5,i%2?10:14,1.8)
      });break;
    case 44:
      path('M0 3L22 28H42L76 62V101M22 101V39L49 11H103M-2 74H28L56 47H110',ink,4);
      path('M-2 47H38L63 22H102M48 -2V73L80 105',rib,3);
      for(const [x,y] of [[22,47],[48,55],[61,47],[38,28],[48,11],[76,62]]){arc(x,y,4);arc(x,y,2,base)}break;
    case 45:
      for(let i=0;i<5;i++)local(50,50,90*i,()=>{
        path('M-50 -15H-32L-18 -29H-2V-10M-52 -23H-36L-21 -38H-2',ink,1.7);
        arc(-2,-10,3.5,rib);arc(-2,-38,3)
      });break;
    case 46:for(let i=0;i<5;i++)arc(14,86,24+i*12,i===3?rib:ink,6,260,370);break;
    case 47:
      for(const [x,y,r] of [[41,47,31],[79,69,16],[76,16,14],[15,82,12]])local(x,y,0,()=>{
        for(let i=0;i<13;i++)local(0,0,360*i/13,()=>{path(`M0 ${r*.29}L2 ${r*.81}`,i%3?ink:rib,r*.085);arc(3,r,r*.056,rib)});
      });break;
  }
  c.restore()
}

export function printSheet(size=192){
  const canvas=document.createElement('canvas');
  canvas.width=8*size;canvas.height=Math.ceil(PRINTS.length/8)*size;
  const g=canvas.getContext('2d',{alpha:false});
  for(let i=0;i<PRINTS.length;i++){
    g.save();g.translate(i%8*size,Math.floor(i/8)*size);g.scale(size/100,size/100);
    motif(g,i,['#000','#f00','#0f0']);g.restore()
  }
  return canvas;
}

