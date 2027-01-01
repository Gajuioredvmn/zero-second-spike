// Catalogue thumbnails use the same colourways and prints as the 3D cloth.
import { CUTS, DYES,part } from './fashion.js';
import { motif } from './textile.js';

export function hanger(k,id,dye){
  const canvas=document.createElement('canvas');
  canvas.height=144;canvas.width=170;
  const c=canvas.getContext('2d'),[,a,b,d]=DYES[dye];
  const {cut:n,print:p}=part(k,id), row=CUTS[k]?.[n];
  c.scale(1.5,1.5);c.translate(6,0);
  c.lineJoin='round';c.lineCap='round';
  const ink='#1d2c4b';
  function draw(path,x=a,w=1.7,stroke=ink){
    const q=new Path2D(path);if(x){c.fillStyle=x;c.fill(q)}
    if(w){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(q)}
  }
  function oval(x,y,rx,ry,col,line=ink,w=1.6){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(col){c.fillStyle=col;c.fill()}
    if(w){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
  }
  function print(path,x,y,w,h){
    c.save();c.clip(new Path2D(path));c.translate(x,y);c.scale(w/100,h/100);
    motif(c,p,[a,b,d]);c.restore();draw(path,null);
  }
  if(k==='top'){
    const sl=row[5],t=sl?Math.min(80,22+(sl-.15)*143):17;
    const end=84-(row[4]-.87)*132, wide=72+row[6]*245;
    const cleave=Math.round(23+(1.365-row[3])*110),type=row[2];
    const left=sl&&n!==31?`L17 20L3 ${t}L15 ${t+4}L25 36`:'L24 18Q27 36 30 37';
    const right=sl&&n!==15?`L83 20L97 ${t}L85 ${t+4}L75 36`:'L76 18Q73 36 70 37';
    const open=type===2||type===5?`L50 ${cleave}L61 12`:type===3?`V${cleave}H61V12`:type===6?'L72 31':type===7?'L69 22':`Q50 ${cleave+10} 61 12`;
    const outer=`M39 12${left}L${100-wide} ${end}Q50 ${end+6} ${wide} ${end}L${sl&&n!==15?'75 36L85 '+(t+4)+'L97 '+t+'L83 20':'70 37Q73 36 76 18'}L61 12Z`;
    draw(outer);print(outer,23,16,55,end-15);
    if([1,6,23,29].includes(n))draw(`M39 12${left}L39 12M61 12${right}Z`,b);
    if([20,23,29,5,7].includes(n))draw(`M50 21V${[5,7].includes(n)?36:end}`,null,3.6,b);
    if(n===4)draw('M35 15Q37 -3 50 6Q66 -4 66 17Q50 34 35 15',b);
    draw('M39 12'+open+'L62 9L38 9Z','#e9f0f2',2.5,b);
    draw(`M${101-wide} ${end-4}Q50 ${end} ${wide-1} ${end-4}`,null,1.9,d);
    if([13,15,17].includes(n))draw('M25 15L74 38',null,2.8,b);
    if(n===28)draw('M75 58L90 64L78 65L84 74L73 68Z',b);
    if([8,10,18,30,24].includes(n))draw('M30 37V51M70 37V51',null,2.5,b);
  }else if(k==='pants'){
    const e=91-(row[2]-.096)*78, f=Math.min(89,e+5),r=25+row[4]*240;
    const s=row[7],l=s===5?81:e,t=s===2?4:s===4?-6:0;
    const start=11+(1.02-row[3])*71;
    const path=`M30 ${start}H70Q${50+r} 29 ${51+r-t} ${e}L${56+t} ${e}L50 32L${44-t} ${l}L${49-r+t} ${l}Q${50-r} 29 30 ${start}Z`;
    draw(path);
    for(const x of [19,50])print(path,x,start,31,e-start);
    draw(`M30 ${start}H70V${start+5}H30Z`,b);
    if(s===3)draw(`M23 ${e}H44V${f}H23ZM56 ${e}H77V${f}H56Z`,d);
    if([13,14,15,19,20,8].includes(n))draw(`M30 ${start+6}L${52-r+t} ${e-2}M70 ${start+6}L${48+r-t} ${e-2}`,null,2.8,d);
    if([1,16,17].includes(n))draw(`M${50-r} ${e-3}H43M57 ${e-3}H${50+r}`,null,4,b);
    if([6,7,11].includes(n))draw('M24 30H36V44H24Z M64 30H76V44H64Z',b);
  }else if(k==='hat'&&n){
    const wide=n===3||n===4||n===9||n===10||n===12;
    const hat=wide?'M21 53L28 24Q48 15 72 24L79 53Z':'M20 54Q18 14 51 15Q83 14 80 54Z';
    if(n!==7)draw(hat);
    if(n===5||n===6||n===8||n===12)draw('M18 46Q53 39 82 46V61Q48 56 18 61Z',b);
    else draw('M21 48Q51 42 79 48V55H21Z',b);
    if(wide)oval(50,57,n===10?46:38,n===3?8:11,a);
    else if(n===6)oval(50,13,8,8,d);
    else if(n!==5&&n!==8)draw(n===2?'M5 55L21 51H76L42 62Q9 68 5 55Z':'M21 50Q49 42 78 50L94 63Q67 70 21 57Z',a);
    if([1,2,11].includes(n))oval(53,32,7,7,d,b);
  }else if(k==='glass'&&n){
    const shade=n>6&&n<12?'#3a3758':'#f0fafc';
    draw('M12 45L24 28H48M88 45L76 28H52M42 46H58',null,4,a);
    for(const side of [1,-1]){
      c.save();c.translate(50,0);c.scale(side,1);
      if([2,3,6,8,11,12].includes(n))draw('M5 39Q20 34 41 38L39 54Q18 68 6 54Z',shade,4,a);
      else if(n===4||n===10||n===13)draw('M4 45Q26 35 44 32Q42 62 22 60Q7 60 4 45Z',shade,4,a);
      else oval(23,49,17,n===9?16:14,shade,a,4);
      draw('M17 49L22 42',null,2,b);c.restore();
    }
  }else if(k==='ear'&&n){
    for(const x of [31,69]){
      oval(x,28,7,7,a);
      if(n===2||n===7)oval(x,48,14,15,null,a,4);
      else if(n===3||n===6)for(let i=0;i<5;i++)oval(x+10*Math.cos(i*1.257),28+10*Math.sin(i*1.257),4.6,4.6,b);
      else if(n!==1){draw(`M${x} 33V60`,null,2,b);for(let j=0;j<(n===8?4:1);j++)oval(x,58-j*8,n===8?4:8,n===5?12:6,j%2?b:a)}
      oval(x-2,26,2,2,'white',null,0);
    }
  }else if(k==='shoe'){
    draw(`M11 56L15 ${n===3?18:34}Q24 46 38 25L64 46Q90 46 91 61L87 71H15Z`);
    draw('M11 56Q35 64 91 61Q94 71 84 73H17Q9 73 11 56Z',b);
    for(let i=0;i<n%4+1;i++)draw(`M${35+i*7} ${35+i*3}l-10 15`,null,3.5,d);
    if(n>5)draw('M57 54Q83 51 87 61H49Z',d);
  }else if((k==='band'||k==='sock')&&n){
    const y=k==='sock'?25+Math.cos(n*.45)*16:n>=4&&n<7?14:35;
    c.save();c.translate(49,46);c.rotate(.24);c.translate(-49,-46);
    draw(`M30 ${y}H65V58${k==='sock'?'L80 66Q82 82 68 81H41Q30 80 30 61':'Q48 65 30 58'}Z`);
    draw(`M31 ${y+5}H63`,null,4,b);draw(`M31 ${y+11}H63`,null,2,d);c.restore();
  }else if(k==='sock')draw('M20 45Q31 54 68 51L86 60Q84 71 55 69H29Q15 67 20 45Z',a);
  else{oval(50,46,21,21,null,'#8399b0',3);draw('M34 61L66 30',null,3,'#8399b0')}
  return canvas;
}

