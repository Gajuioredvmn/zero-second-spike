// The two sides of the shopping street. Individual painted displays behind
// reflective panes, with the merchandise nearest to the player in real 3D.
import * as T from './vendor/three.module.min.js';
import {stamp,art} from './street-print.js';
const navy='#233551', white='#fff4dd', brass='#d5a161', both=[-1,1],
  colors=['#e85943','#ffbe49','#66b69b','#476baf','#58b9d8','#ffd49c','#ef8496','#f2ecd8'];
const shopNames={
  鮮魚行:['港口直送','FISH MARKET','今日鮮魚'],
  麵包店:['出爐時間','BAKE HOUSE','手作麵包'],
  書店:['文學新刊','BOOKS','運動特輯'],
  洗衣店:['快速水洗','CLEANERS','精緻乾洗'],
  理髮店:['剪髮','HAIR SALON','洗髮造型'],
  花店:['季節花束','FLOWER SHOP','盆栽花藝'],
  豆花:['古早味','DOUHUA','手工豆花'],
  海風選物:['夏日新裝','SEA BREEZE','城市散步'],
  茶館:['山茶','TEA ROOM','冷泡好茶'],
  體育用品:['排球專區','SPORTS','球鞋專區']
};
function display(n,s){
  return (g,W,H)=>{
    const {rect,line,type,circle,grad}=art(g,W,H,400,340);
    const text=shopNames[n], hue=i=>colors[(i+8+s*2)%8];
    const cool=['鮮魚行','洗衣店','體育用品'].includes(n);
    rect(grad(cool?['#152e45','#5c98ab','#a1c4c4','#275979']:['#492b34','#9a6250','#eca265','#58423a']));
    const glow=(x,y,c,size)=>{
      let a=g.createRadialGradient(x,y,0,x,y,size);
      a.addColorStop(0,c);a.addColorStop(1,'#ffe29900');circle(a,x,y,size);
    };
    const oval=(c,x,y,a,b,r=0)=>{
      g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,Math.PI*2);g.fill();
    };
    const poly=(c,...p)=>{
      g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fillStyle=c;g.fill();
    };
    for(let i=0;i<12;i++)rect('#ffffff0c',i*36,13,31,330);
    rect('#291d2c69',0,0,400,26);line('#2a2331ab',6,10,24,390,24);
    const shelf=y=>{
      rect('#1f253867',0,y,400,23);rect(cool?'#537393':'#763c28',0,y,400,12);
      rect(cool?'#cee7e9':'#ffc475',0,y,400,4);
    };
    const tag=(x,y,d,c=navy,w=54)=>{
      rect(c,x-w/2,y-13,w,25,2);type(d,white,x,y,14,w-4);
    };
    const hanger=(x,y,col,j)=>{
      const k=13+5*(j%2);
      line('#594040',3,x,y+12,x+6,y,x,y-5,x-5,y-3);
      poly('#d6a364',x,y+5,x+27,y+22,x-27,y+22);
      poly(col,x-7,y+8,x-29,y+14,x-41,y+43,x-26,y+51,x-20,y+41,x-25,y+92+k,x+24,y+92+k,x+20,y+41,x+26,y+52,x+41,y+43,x+29,y+14,x+7,y+8);
      line('#35284570',5,x-11,y+10,x,y+20,x+11,y+10);
      if(j%2)line('#fffbe9b0',7,x-21,y+35,x+20,y+35);
      else type('0'+(j+1),navy,x,y+48,24,37);
      line('#21405e47',4,x-21,y+33,x-14,y+61,x-17,y+80);
    };
    const stem=(x,y,r,i)=>{
      const sx=x-13*Math.sin(i*43), sy=y-68+18*Math.cos(i*6.7);
      line('#426253',5,x,y,sx,sy);
      oval('#84a456',x-11,sy+30,17,7,.55);oval('#40734a',x+7,sy+19,13,6,-.47);
      for(let a=0;a<6;a++)circle(['#ffd362','#fff8e5','#eb6580','#ffa69f'][(i+4+s)%4],sx+r*Math.cos(a*1.047),sy+r*Math.sin(a*1.047),r*.8);
      circle('#dd773f',sx,sy,r*.66);
    };
    switch(n){
      case '鮮魚行':
        rect('#164b77',0,91,400,222);
        for(let j=0;j<2;j++){
          const y=190+j*105;
          for(let i=0;i<24;i++)circle('#a7ebec67',i*19,y-5*(i%4),10);
          for(let i=0;i<3;i++){
            const x=59+139*i, v=y-47+(i%2)*19;
            const c=(i+j+s>1)?'#ef8775':'#5db6c7';
            poly(c,x+25,v,x+60,v-22,x+59,v+23);oval(c,x,v,48,22);
            oval('#fffce4b3',x,v+10,40,10);
            poly(c,x-11,v-17,x+16,v-31,x+19,v-16);
            circle(white,x-28,v-4,7);circle(navy,x-30,v-4,5);
            for(let q=0;q<3;q++)line(navy+'70',3,x+q*10,v-9,x+q*10-5,v);
          }
          for(let i=0;i<14;i++)circle('#f8fdff99',i*37+12,y-80*(i%5)/5,2+i%5);
          shelf(y);
        }
        break;
      case '麵包店':
        for(let j=0;j<3;j++){
          const y=161+j*72;shelf(y);
          for(let i=0;i<5;i++){
            const x=36+82*i;
            if((i+j+s+2)%3===0){
              rect('#ad552c',x-22,y-36,48,36,7);
              for(let l=-1;l<=1;l++)oval('#f8b552',x+l*14,y-32,13,16);
              oval('#ffe497',x-7,y-38,9,4,-.45);
            }else{
              oval('#9e4325',x,y-14,38,15);
              oval('#e89948',x,y-23,34,19,-.08);
              for(const dx of [-15,0,15])oval('#ffe2a0',x+dx,y-28,4,11,.61);
            }
          }
          tag(113,y+4,['法國','奶油','吐司'][j],'#814732');tag(317,y+4,['鹽味','菠蘿','全麥'][j],'#814732');
        }
        break;
      case '書店':
        for(let j=0;j<3;j++){
          const y=148+j*79;shelf(y);
          let x=6;
          for(let i=0;i<30&&x<397;i++){
            const h=43+(i*11+j*7)%22,w=9+(i*3+j)%8;
            rect(hue(i+j*3),x,y-h,w,h);
            rect('#fff9',x+1,y-h+8,w-2,4);
            rect('#43304888',x+1,y-12,w-2,3);x+=w+2;
          }
          const p=(s>0?275:51)+(j%2)*(s>0?-193:207);
          rect(navy,p-4,y-72,63,76);rect(hue(j),p,y-74,54,74);
          circle('#ffe3aa',p+27,y-34,17);type(s>0?['排球','戰術','體能'][j]:['海風','港灣','漫遊'][j],navy,p+27,y-59,19,50);
        }
        break;
      case '洗衣店':
        for(let i=0;i<3;i++){
          const x=68+132*i;
          rect('#527491',x-62,101,124,196,7);rect('#d3e3db',x-59,104,118,183,6);
          rect(navy,x-54,110,108,31,4);circle('#87e6db',x-36,126,9);type('0'+(i+2),white,x+18,126,18,42);
          circle('#538597',x,207,53);circle('#173b70',x,207,44);
          for(let j=0;j<7;j++)oval(hue(i+j)+'bb',x+28*Math.sin(j*2),221+9*Math.cos(j),12,7,j*.3);
          oval('#f3ffff9a',x-13,186,7,21,.89);
          rect('#81a4b1',x-33,268,66,5);
        }
        shelf(301);break;
      case '理髮店':
        for(let i=0;i<2;i++){
          const x=104+i*198;
          rect('#633c39',x-62,81,124,150,41);
          rect(grad(['#bce7e2','#835e59']),x-56,87,112,135,39);
          rect('#ffdb9e',x-87,209,174,13);
          for(let q=0;q<4;q++){
            rect(hue(q),x+24+q*15,186-7*(q%2),12,23+7*(q%2),3);
            rect(white,x+26+q*15,179-7*(q%2),8,8);
          }
          rect('#accbd2',x-11,239,22,63);oval(navy,x,300,54,11);
          rect(navy,x-65,218,130,47,15);rect(s>0?'#d86850':'#43758e',x-49,174,98,78,21);
          line('#ffffff5a',4,x-37,203,x-37,193,x-25,184,x+20,184);
          for(let j=0;j<7;j++)for(const q of both)circle('#ffeab5',x+q*74,102+j*16,4);
        }break;
      case '花店':
        for(let j=0;j<2;j++){
          const y=194+j*108;shelf(y);
          for(let i=0;i<4;i++){
            const x=i*105+41;
            for(let q=0;q<6;q++)stem(x-23+q*10,y-16,8+q%3,7*i+q+j);
            poly(i%2?'#d9704c':'#f4d591',x-34,y-41,x+34,y-41,x+22,y,x-22,y);
            rect('#e79857',x-39,y-48,78,10,3);
          }
        }break;
      case '豆花':
      case '茶館': {
        const tea=n==='茶館';
        for(let i=0;i<8;i++){
          const x=11+48*i;
          rect(tea?'#246453':'#9f4941',x,67,42,103,3);
          [...(tea?['烏龍','紅茶','青茶','拿鐵','麥茶','抹茶','冷泡','蜜茶']:['珍珠','芋圓','花生','紅豆','豆花','薏仁','粉粿','綠豆'])[i]].forEach((l,j)=>type(l,white,x+21,103+j*32,26,36));
          const h=37+11*(i%3);
          rect(hue(i),x,245-h,41,h,7);rect(white,x-2,239-h,45,9,3);rect('#fcebc3',x+5,229,31,9);
        }
        shelf(246);rect('#814738',0,257,400,67);
        for(let x=21;x<400;x+=28)rect('#e8b0657f',x,260,4,61);
        break;
      }
      case '海風選物':
        line(brass,6,0,105,400,105);
        for(let i=0;i<5;i++){
          hanger(33+84*i,105,hue(i),i+2+s);
          for(let j=0;j<4;j++)rect(hue(i+j+3),i*84,287-j*13,71,13,5);
        }
        shelf(301);break;
      case '體育用品':
        if(s<0){
          line('#c2c7c2',6,0,92,400,92);
          for(let i=0;i<4;i++)hanger(51+i*98,92,i%2?'#e63537':'#fff2dc',i+3);
          for(let i=0;i<6;i++){
            const x=34+i*67;circle(white,x,265,31);
            for(let j=0;j<3;j++){
              g.save();g.translate(x,265);g.rotate(j*2.094+i);
              line(j===0?'#ed3b37':'#2b518b',11,0,0,10,-8,14,-21);g.restore();
            }
          }shelf(299);
        }else{
          for(let j=0;j<3;j++){
            const y=143+j*79;shelf(y);
            for(let i=0;i<3;i++){
              const x=i*130+16;
              poly(hue(j+i),x,y-43,x+17,y-29,x+45,y-43,x+71,y-19,x+99,y-13,x+103,y-5,x,y-4);
              line(white,8,x,y-6,x+98,y-6);
              line(navy,6,x+16,y-18,x+47,y-28,x+34,y-18,x+66,y-22);
            }
          }
        }
    }
    for(const x of [66,328]){
      const y=x<100?46+s*9:54-s*6;
      line(navy,3,x,-1,x,y);
      glow(x,y+24,'#ffdb7785',79);circle('#ffeeb1',x,y+14,11);
      poly('#3a3341',x-23,y+12,x-6,y-6,x+6,y-6,x+23,y+12);
      line(brass,4,x-20,y+13,x+20,y+13);
    }
    rect('#1c263f66',0,0,400,19);
    rect(navy,101,20,198,50,3);type(text[s>0?2:0],white,200,48,29,177);
    for(const x of [3,395])rect('#241a3a66',x-5,0,11,340);
    rect('#10193577',0,316,400,26);
    if(n!=='書店')line('#fffdf326',32,174,-25,-20,289);
    line('#e8ffff30',6,371,0,161,341);
  };
}


function fascia(t,b,n,x,y,z,w,h,bg,title,sub,px=197){
  stamp(t,b,'sign'+n,x,y,z,w,h,(g,W,H)=>{
    const {rect,line,type}=art(g,W,H,400,157);
    rect(bg);line(white,3,11,10,389,10);line(white,3,11,147,389,147);
    type(title,white,200,66,76,366);type(sub,white,200,121,27,346);
  },px);
}
export function arcade(t,b,n,w,f,a){
  const mk=b.mk;
  b.as('metal');
  for(const s of both){
    t.S.put(b.M,s*w*.29,1.48,f+.051,w*.31,1.981,display(n,s),{px:129,glass:true});
    // A welt at the bottom of each display case and triangular awning arms.
    b.box(s*w*.29,.454,f+.132,w*.326,.057,.17,'#a26b45');
    b.rod([s*w*.413,2.84,f+.101],[s*w*.413,2.399,f+1.187],.019,navy,6);
    b.rod([s*w*.413,2.16,f+.121],[s*w*.413,2.405,f+.953],.018,'#7b6352',6);
    b.box(s*w*.303,2.606,f+.094,.83,.072,.094,navy);
    b.as('lamp').box(s*w*.303,2.562,f+.127,.79,.04,.066,'#ffe29e');b.as('metal');
    b.box(s*.34,.844,f+.064,.58,.039,.031,white);
    b.box(s*.34,.774,f+.064,.58,.025,.031,a);
    b.box(s*.34,2.187,f+.098,.618,.087,.06,'#694330');
    b.box(s*.34,.165,f+.141,.61,.062,.055,'#bd9a6d');
  }
  // Don't show the fallback bookcase shader through the entrance doors.
  for(const s of both)b.pane(s*.36,1.183,f+.06,.60,2.0);
  b.box(-.354,1.563,f+.114,.446,.233,.044,'#865734');
  for(const s of both)b.rod([-.355,1.849,f+.119],[-.355+s*.193,1.618,f+.118],.006,navy,4);
  fascia(t,b,'open',-.354,1.563,f+.141,.415,.21,'#21735c','營業中','OPEN',331);
  stamp(t,b,'door'+n,.358,1.64,f+.107,.518,.378,(g,W,H)=>{
    const {type,line}=art(g,W,H,230,158);
    type(shopNames[n][1],white,115,56,39,212);line(white,2,29,88,200,88);
    type(n,white,115,116,30,157);
  },241);
  b.box(0,.068,f+.606,1.294,.018,.541,navy);
  for(let i=0;i<14;i++)b.box(-.604+i*.093,.08,f+.606,.043,.011,.485,'#695745');
  b.mk=mk;
}


function tray(b,x,y,z,w,d,wood){
  for(const s of both){
    b.box(x,y,z+s*d/2,w,.084,.027,wood);
    b.box(x+s*w/2,y,z,.028,.084,d,wood);
  }
  b.box(x,y-.054,z,w,.034,d,'#65463b');
}
const toFront=new T.Euler(Math.PI/2,0,0);
export function stall(t,b,n,f){
  const k=b.mk;
  const marker=(x,y,z,item,unit)=>{
    b.box(x,y,z,.291,.14,.024,'#50382e');
    fascia(t,b,'food'+item,x,y,z+.017,.28,.131,'#8e3226',item,unit,370);
  };
  // Keep free-standing displays solid only at shin level — never catch a
  // shoulder on the awning or close off a doorway in front of a quest.
  const block=(x,z,w,d)=>{
    const P=new T.Vector3(x-w/2,0,z-d/2).applyMatrix4(b.M);
    const Q=new T.Vector3(x+w/2,0,z+d/2).applyMatrix4(b.M);
    t.wall(P.x,P.z,Q.x,Q.z);
  };
  b.as('wood');
  switch(n){
    case '鮮魚行':{
      block(-2.2,f+.9,2.38,.87);
      b.as('metal');tray(b,-2.2,.76,f+.9,2.4,.9,'#4582ac');
      b.box(-2.2,.773,f+.9,2.35,.022,.862,'#8dd6df');
      for(let i=0;i<47;i++){
        const x=-3.321+2.234*((i*27)%47)/46,z=f+.533+((i*11)%47)/67;
        b.box(x,.794,z,.08,.041,.071,i%2?'#cff4f1':'#fff9e5',i);
      }
      for(let i=0;i<5;i++){
        const x=-3+i*.42,z=f+.9;
        for(const s of both){
          b.ball(x+s*.055,.851,z+.183,.015,navy,1.1,1,.95,null,6);
          b.ball(x+s*.048,.834,z-.283,.055,i%2?'#3a7e9f':'#c55c57',.76,.24,1.46,new T.Euler(0,-s*.49,0),6);
          for(let j=0;j<3;j++)b.rod([x+s*.068,.844,z+.064-j*.051],[x+s*.017,.868,z+.038-j*.051],.006,white,4);
        }
        b.rod([x,.862,z-.044],[x,.918,z-.116],.028,'#77969e',4,.006);
        if(i%2===0)marker(x,.944,f+.531,['鯛魚','紅甘','午仔魚'][i/2],'港口直送');
      }
      fascia(t,b,'fresh',-2.2,.448,f+1.354,1.488,.46,'#146793','本日現流','上岸直送   •   港灣漁市');
      for(const s of both)b.box(-2.2+s*1.08,.437,f+1.364,.115,.56,.028,'#4b8398');
      break;
    }
    case '麵包店':
      block(2.2,f+.8,1.6,.6);
      tray(b,2.2,.887,f+.8,1.65,.61,'#ffce84');
      for(let i=0;i<6;i++){
        const x=1.65+i%3*.5,z=f+.66+(i>2?.28:0);
        for(const j of [-1,0,1]){
          const dx=.066*j,y=j===0?1.087:1.077;
          b.ball(x+dx,y,z,.024,'#ffe299',.75,.31,2.16,new T.Euler(0,.52,0),7);
        }
        if(i<3)marker(x,.897,f+1.118,['蜂蜜','海鹽','奶油'][i],'今日出爐');
      }
      for(const y of [.146,.651])b.box(2.2,y,f+1.106,1.633,.062,.033,'#694532');
      fascia(t,b,'baker',2.2,.398,f+1.106,1.05,.366,'#a73f2b','港灣烘焙','HARBOR BAKERY');
      break;
    case '書店':
      block(-2.1,f+.8,1.84,.49);
      tray(b,-2.1,1.015,f+.8,1.84,.496,'#673e37');
      for(let i=0;i<11;i++){
        const x=-2.9+i*.16;
        b.box(x,1.167,f+.99,.106,.137,.02,white);
        stamp(t,b,'book'+i,x,1.172,f+1.003,.101,.131,(g,W,h)=>{
          const {type,rect,circle}=art(g,W,h,97,122);
          rect(white);circle(colors[i%8],50,84,34);type(['海','港','球','風'][i%4],navy,48,28,39,69);type('0'+(i%9+1),navy,51,87,36,68);
        },360);
      }
      for(const x of [-2.92,-1.28])b.box(x,.445,f+1.054,.041,.88,.029,'#663f2c');
      fascia(t,b,'paper',-2.1,.606,f+1.06,1.429,.525,'#285e55','本週新書','文學   •   旅行   •   體育');
      break;
    case '理髮店':
      b.as('metal');
      for(const y of [.559,1.948]){
        b.cyl(3,y,f+.35,.149,.09,'#7b95ad',.149,12);
        b.rod([3,y,f+.046],[3,y,f+.35],.044,navy,6);
      }
      b.as('lamp').ball(3,2.037,f+.35,.131,white,1,.87,1,null,10);
      break;
    case '花店':
      for(let i=0;i<7;i++){
        const x=-3+i*.52+(i>3?1.6:0),z=f+.85+(i%2)*.4;
        block(x,z,.31,.31);
        b.as('metal').cyl(x,.426,z,.213,.037,white,.213,10);
        b.as('flat');
        b.cyl(x,.454,z,.192,.015,'#466346',.192,10);
        for(let q=0;q<5;q++){
          const X=x+Math.cos(q*1.3)*.12,Z=z+Math.sin(q*1.3)*.12;
          b.rod([x,.395,z],[X,.591+(q%2)*.09,Z],.013,'#40774c',5);
          b.ball(X,.521,Z,.056,q%2?'#80b750':'#589d54',.8,1.4,.96,new T.Euler(.5,0,q*.68),5);
        }
        if(i===1||i===5)marker(x,.282,z+.2,i===1?'向日葵':'康乃馨','季節花束');
      }break;
    case '豆花':
      for(const x of [-2.4,2.4]){
        block(x,f+1.5,1.555,.358);
        b.box(x,.387,f+1.5,.35,.02,.231,'#9b5329');
        for(const s of both){
          b.cyl(x+s*.083,.434,f+1.5,.049,.079,white,.076,11);
          b.cyl(x+s*.083,.473,f+1.5,.063,.015,'#df9145',.061,10);
          b.rod([x+s*.092,.474,f+1.5],[x+s*.18,.551,f+1.475],.009,white,5);
          b.cyl(x+s*.62,.368,f+1.5,.178,.036,brass,.183,10);
          b.cyl(x+s*.62,.041,f+1.5,.185,.062,'#a54029',.18,10);
        }
      }break;
    case '海風選物':clothRail(t,b,f,block);break;
    case '茶館':
      block(-2.5,f+.7,.62,.12);block(2.2,f+1.3,.63,.63);
      for(const s of both)b.box(-2.5+s*.301,.544,f+.723,.052,1.1,.068,'#bf8853');
      stamp(t,b,'tea',-2.5,.619,f+.735,.538,.907,(g,W,h)=>{
        const {type,rect,line}=art(g,W,h,152,241);
        rect('#374c41');type('今日好茶','#e9c58d',76,31,32,138);line(white,2,17,58,135,58);
        ['桂花烏龍','蜜香紅茶','高山青茶','冬瓜檸檬'].forEach((a,i)=>type(a,white,77,87+39*i,23,122));
      },244);
      for(const s of both){
        b.cyl(2.2+s*.159,.758,f+1.4,.096,.013,'#59837a',.096,10);
        b.cyl(2.2+s*.159,.813,f+1.4,.047,.103,'#dffff2',.061,10);
        b.cyl(2.2+s*.159,.864,f+1.4,.055,.008,'#cc902d',.055,10);
      }break;
    case '體育用品':
      block(-2.4,f+.8,1.5,.6);
      tray(b,-2.4,1.011,f+.8,1.536,.591,navy);
      for(let i=0;i<6;i++){
        const x=-2.9+i%3*.48,z=f+.66+(i>2?.28:0);
        b.cyl(x,1.104,z,.164,.067,i%2?'#2864be':'#dc3d2d',.164,16,new T.Euler(0,0,.446+i*.76));
        b.cyl(x,1.104,z,.163,.074,i%2?white:'#23477c',.163,16,new T.Euler(1.15,.35,.326));
      }
      fascia(t,b,'sport',-2.4,.587,f+1.106,1.37,.424,'#162b56','比賽用球','VOLLEYBALL');
  }
  b.mk=k;
}


export function shopMark(t,b,n,a,w,z,bg){
  const C={
    鮮魚行:'#17699c',麵包店:'#ffedc8',書店:'#1e544e',洗衣店:'#e6fcfa',理髮店:'#84405b',
    花店:'#fff6e0',豆花:'#9f4224',海風選物:'#fff4e0',茶館:'#492f30',體育用品:'#202e53'
  }[n];
  t.S.put(b.M,0,3.42,z,w-.95,.657,(g,W,H)=>{
    const {rect,type,line,circle}=art(g,W,H,998,100);
    const dark=['麵包店','洗衣店','花店','海風選物'].includes(n),ink=dark?'#273958':white;
    const base=bg||C;
    rect(base);
    for(const s of both){
      for(const y of [7,92])rect(a,499+s*322-147,y,294,2);
      const x=497+s*299;
      if(n==='海風選物'||n==='體育用品'){
        for(const i of [-1,0,1])line(i?ink:a,9,x+44*i-11,76,x+44*i+9,25);
      }else if(n==='書店'){
        line(brass,6,x-50,69,x-8,74,x,78,x+8,74,x+50,69);
        for(const e of both){
          line(white,6,x,70,x,31,x+49*e,21,x+49*e,58,x+2*e,68);
          for(let i=0;i<3;i++)line(white,2,x+6*e,41+9*i,x+39*e,34+9*i);
        }
      }else if(n==='麵包店'){
        rect('#b66132',x-53,35,106,38,17);
        for(const i of [-1,0,1])circle('#e6a453',x+32*i,40,21);
        for(const i of [-1,0,1])line(white,5,x-9+32*i,39,x-3+32*i,31,x+5+32*i,30);
      }else if(n==='鮮魚行'){
        for(const y of [33,51,69]){
          g.beginPath();g.strokeStyle=y===33?'#9be7e8':white;g.lineWidth=6;
          g.moveTo(x-65,y);for(let i=0;i<3;i++)g.bezierCurveTo(x-40+i*44,y+30,x-40+i*44,y-30,x-21+i*44,y);g.stroke();
        }
      }else if(n==='花店'){
        for(let j=0;j<6;j++)circle(a,x+19*Math.sin(j*1.047),52+19*Math.cos(j*1.047),14);
        circle('#b6475a',x,52,10);
      }else{
        circle(a,x,50,29);circle(base,x,50,22);
        for(const j of both)line(ink,4,x+42*j,51,x+82*j,51);
        circle(ink,x,50,9);
      }
    }
    type(n.split('').join(' '),ink,500,42,64,361);
    type(shopNames[n][1],ink,500,84,18,291);
  },121);
}

export function barista(t,b){
  const k=b.mk;
  b.as('metal');
  for(const s of both){
    const x=s*.8;
    b.cyl(x,.3,.669,.239,.018,navy,.239,18,toFront);
    for(let i=0;i<9;i++)b.rod([x,.30,.681],[x+.222*Math.sin(.698*i),.30+.222*Math.cos(.698*i),.681],.012,'#bba687',5);
    b.cyl(x,.30,.688,.091,.026,'#ef993a',.091,12,toFront);
    b.cyl(x,.30,.708,.047,.022,'#fbe9cf',.047,10,toFront);
    b.box(s*1.248,.751,.6,.044,.806,.064,'#458377');
    b.box(s*1.308,.727,.004,.032,.754,.995,'#31605a');
    b.box(s*1.211,1.886,.023,.209,.073,1.051,'#8e5c43');
    for(let i=0;i<3;i++)b.box(s*1.215,1.986,-.19+.19*i,.102,.14,.114,white);
    stamp(t,b,'cartMedal',s*1.328,.748,0,.625,.626,(g,W,h)=>{
      const {type,circle,rect,line}=art(g,W,h,190,190);
      circle(brass,95,95,93);circle(navy,95,95,89);
      circle(white,135,92,24);circle(navy,135,92,17);rect(white,45,71,88,55,11);line(white,6,39,134,145,134);
      for(let i=0;i<3;i++)line('#ffc350',5,67+21*i,58,62+i*21,44,69+21*i,32);
      type('港灣咖啡',white,95,151,19,119);
    },194,Math.PI*.5*s);
  }
  // Espresso machine, handles, pressure gauge, heater and the cup shelf.
  b.box(-.603,1.673,.115,.649,.144,.169,'#be4838');
  b.box(-.602,1.428,.14,.58,.314,.043,navy);
  b.box(-.593,1.271,.223,.58,.041,.26,'#8494a3');
  b.cyl(-.603,1.671,.21,.054,.039,navy,.054,14,toFront);
  b.cyl(-.603,1.671,.233,.043,.01,white,.043,14,toFront);
  b.rod([-.604,1.66,.242],[-.587,1.697,.242],.006,'#9b3534',4);
  for(const s of both){
    const x=-.603+s*.15;
    b.cyl(x,1.563,.212,.055,.086,'#c19e69',.055,8);
    b.rod([x,1.563,.211],[x+s*.037,1.56,.424],.019,navy,6);
    b.cyl(x,1.673,.2,.023,.019,'#ffb64e',.023,7,toFront);
    b.cyl(x,1.351,.206,.047,.116,white,.063,10);
    b.cyl(x,1.412,.206,.056,.01,'#60342e',.056,10);
  }
  for(let i=0;i<6;i++){
    const x=.2+i*.18;
    b.cyl(x,1.38,.35,.061,.025,navy,.058,10);
    b.cyl(x,1.326,.35,.052,.039,i%2?'#6c9e82':'#be4b2a',.055,10);
  }
  for(let i=0;i<4;i++){
    const x=-1.05+i*.133;
    b.cyl(x,1.342,.584,.054,.2,i%2?'#965235':'#fbca80',.055,9);
    b.cyl(x,1.456,.584,.059,.031,navy,.057,9);
    b.box(x,1.365,.64,.068,.087,.011,white);
  }
  b.box(.565,1.682,-.378,1.121,.688,.078,'#e1ae65');
  stamp(t,b,'latte',.565,1.682,-.332,1.073,.645,(g,W,h)=>{
    const {rect,type,line}=art(g,W,h,332,205);
    rect('#203941');type('港灣手沖','#ffe197',166,32,31,216);
    line(white,2,24,61,308,61);
    ['冰美式','海鹽拿鐵','焦糖牛奶'].forEach((a,i)=>{
      type(a,white,88,90+41*i,24,124);line('#86cbbb',1,167,98+41*i,233,98+41*i);
      type(['55','75','60'][i],'#ffe476',266,90+41*i,24,61);
    });
  },194);
  fascia(t,b,'coffee',0,.743,.636,1.833,.538,'#9a563a','港灣咖啡','COFFEE ON THE GO');
  b.mk=k;
}

// Clothes hang from the shoulder seam with space between the two sides.
// Use shallow curved cross-sections so the sleeves, neckline and hem
// still have a silhouette when the walking camera looks along the rail.
function railTop(t,b,kind){
  const [ink,dark,edge,print,mark]=[
    ['#e88742','#a04d35','#fff2c0','#432f41','SUN'],
    ['#fff0d2','#dec59b','#cd5048','#225270','07'],
    ['#299887','#1b5359','#efd999','#f7edc4','BAY'],
    ['#205475','#142c51','#e1eee3','#ef8754','12'],
    ['#e5615b','#a83442','#ffe4c6','#fff0dd','PORT'],
    ['#f8d699','#c6996a','#365680','#b93844','09']
  ][kind];
  const jersey=(kind&1)===1,trim=jersey?edge:dark;
  const hem=[.88,.811,.91,.838,.899,.829][kind];
  const cut=[
    [hem,.185,.052],[hem+.023,.182,.053],[1.034,.159,.055],
    [1.237,.179,.063],[1.378,.19,.062],[1.417,.162,.048],[1.474,.071,.034]
  ];
  const rows=cut.map(([y,w,d],i)=>{
    const ring=[];
    for(let j=0;j<14;j++){
      const a=j*Math.PI/7, u=Math.cos(a),v=Math.sin(a);
      // Shallow ripples get deeper close to the free edge of the top.
      ring.push([w*u,y+(i<3?.01*Math.sin(u*4+kind):0),d*v+.013*Math.cos(u*6+kind)*(1-i/7)]);
    }
    return ring;
  });
  b.as('flat');
  for(let i=1;i<rows.length;i++)for(let j=0;j<14;j++){
    const k=(j+1)%14,p=rows[i-1],q=rows[i],a=(j+.5)*Math.PI/7;
    const c=i===1?trim:j===0||j===7||j===12?dark:ink;
    b.quad([p[j],q[j],q[k],p[k]],c,[Math.cos(a)*.44,i>4?.35:0,Math.sin(a)]);
  }
  // The hooks wrap round the bar. The sleeves overlap the shoulder, then
  // terminate in separate cuffs. Alternate practice tops and street tees.
  for(const s of both){
    b.rod([0,1.553,0],[s*.184,1.413,0],.011,'#9a5b3c',5);
    if(!jersey){
      b.rod([s*.144,1.359,0],[s*.206,1.248,0],.073,ink,9,.058);
      b.rod([s*.206,1.248,0],[s*.216,1.226,0],.06,trim,9,.059);
    }else{
      b.rod([s*.167,1.403,.025],[s*.16,1.281,.037],.013,trim,6);
      b.rod([s*.16,1.281,.037],[s*.17,1.252,.018],.012,trim,6);
    }
    b.rod([s*.067,1.466,.021],[0,jersey?1.379:1.422,.063],.014,trim,7);
  }
  b.rod([0,1.476,0],[0,1.55,0],.006,navy,6);
  const hook=k=>[0,1.625+.042*Math.sin(k*.83-.99),.043*Math.cos(k*.83-.99)];
  b.rod([0,1.549,0],hook(0),.006,navy,5);
  for(let j=0;j<5;j++)b.rod(hook(j),hook(j+1),.006,navy,5);
  b.cyl(0,1.471,0,.061,.009,dark,.057,10);
  stamp(t,b,'rack'+kind,0,1.254,.082,.237,.205,(g,W,h)=>{
    const {type,line,rect}=art(g,W,h,104,88);
    if(jersey){
      type('HARBOR',edge,52,12,16,91);
      type(mark,edge,52,50,62,80);
      type(mark,print,52,49,51,64);
    }else{
      line(ink,5,5,73,99,73);
      rect(edge,3,53,98,6);
      rect(print,3,63,98,4);
      type(mark,print,52,34,34,97);
    }
  },312);
  b.rod([.122,1.43,.065],[.13,1.325,.088],.0025,brass,4);
  b.box(.13,1.305,.091,.047,.066,.007,white,-.1);
  b.box(.13,1.319,.096,.035,.01,.006,dark);
}

function clothRail(t,b,f,block){
  for(const s of both){
    const x=2.21*s,z=f+.54;
    block(x,z,1.647,.438);
    b.as('metal');
    for(const d of both){
      const end=x+d*.81;
      b.box(end,.088,z,.054,.043,.584,navy);
      b.cyl(end,.85,z,.022,1.55,navy,.024,8);
      b.cyl(end,1.59,z,.032,.119,brass,.033,8);
      for(const j of both){
        b.cyl(end,.041,z+j*.226,.041,.035,navy,.041,8,toFront);
        b.cyl(end,.041,z+j*.226,.021,.04,brass,.021,8,toFront);
      }
    }
    b.rod([x-.878,1.625,z],[x+.878,1.625,z],.019,navy,8);
    for(let i=0;i<3;i++){
      b.at(x+(i-1)*.52,z,.086*(i-1)-s*.065);
      railTop(t,b,i+(s>0?3:0));
      b.end();
    }
  }
}


// The two entrances are seen side-on from the main road and the river.
// Use that return wall for the shop's own illustration and shaded windows.
const corners={
  鮮魚行:['#165b80','#50b6c7','#f4b452','本日上岸','鮮魚直送'],
  花店:['#89495f','#f78c9c','#ffdc8a','季節花束','花藝工房'],
  體育用品:['#253b62','#e34535','#ffcc57','港灣排球','球具專門'],
  理髮店:['#2e4966','#e3634d','#ffd195','港灣理髮','剪髮造型']
};
function shopPoster(n){
  return (g,w,h)=>{
    const {type,rect,circle,line}=art(g,w,h,640,196);
    const [deep,c,tint,name,sub]=corners[n];
    rect(deep);
    rect('#fffae9',5,5,630,186,5);
    rect(c,10,10,170,176,3);
    circle('#fff4da',95,98,68);
    if(n==='鮮魚行'){
      g.fillStyle=deep;g.beginPath();g.moveTo(114,98);g.lineTo(150,74);g.lineTo(149,124);g.fill();
      g.beginPath();g.ellipse(82,99,44,24,-.1,0,Math.PI*2);g.fill();
      circle(white,58,95,5);line(white,4,74,84,79,97,72,113);
      line(c,5,61,133,75,129,90,134,106,128,118,131);
    }else if(n==='花店'){
      for(let i=0;i<5;i++){
        const a=i*1.2566-.31;
        circle(c,95+30*Math.cos(a),93+30*Math.sin(a),24);
      }
      circle(deep,95,93,20);circle(tint,95,93,14);
    }else if(n==='體育用品'){
      circle(deep,95,98,54);circle(tint,95,98,49);
      for(let i=0;i<3;i++){
        g.save();g.translate(95,98);g.rotate(i*2.094);
        line(deep,5,0,0,5,-18,17,-33,36,-36);
        line(deep,4,18,9,26,-9,45,-21);
        g.restore();
      }
    }else{
      g.save();g.beginPath();g.roundRect(68,41,54,115,18);g.clip();
      for(let i=0;i<6;i++)line(i%2?deep:c,14,60,75+i*21,126,24+i*21);
      g.restore();rect(deep,61,36,68,13,6);rect(deep,61,149,68,13,6);
    }
    type(name,deep,362,81,62,288);
    type(shopNames[n][1],deep,362,143,25,271);
    rect(deep,540,9,88,178);
    [...sub].forEach((s,i)=>type(s,white,584,48+i*34,31,60));
    line(c,4,220,116,503,116);
  };
}

export function shopEnd(t,b,n,s,d){
  const [deep,accent]=corners[n], mk=b.mk;
  b.as('flat');
  for(const u of both){
    const x=u*(d*.5-.193);
    b.box(x,3.18,.016,.226,6.36,.085,white);
    b.box(x,.215,.061,.27,.43,.098,'#9a9691');
    b.box(x,3.38,.074,.258,.305,.11,deep);
  }
  const cold=n==='鮮魚行'||n==='體育用品';
  // Return shopfront. Leave the upper storey to the residents.
  b.box(0,3.03,.026,d-.44,.283,.079,deep);
  b.box(0,3.15,.071,d-.44,.04,.035,white);
  for(const x of [-2.1,0,2.1]){
    t.window(b,x,4.95,0,1.36,1.323,{cur:x?undefined:'#f4e3ba',frame:white});
    if(!x||cold){
      b.box(x,4.388,.217,1.62,.056,.036,'#506080');
      for(let i=-3;i<=3;i++)b.box(x+i*.24,4.296,.217,.024,.206,.026,'#576782');
      b.box(x,4.21,.16,1.602,.055,.198,'#949ea0');
    }
    if(x===0)continue;
    t.window(b,x,1.552,0,1.728,1.575,{sill:0,frame:deep,split:0,display:1});
    t.S.put(b.M,x,1.552,.027,1.728,1.575,display(n,x*s<0?-1:1),
      {key:'end'+n+x,px:102,glass:true});
    b.box(x,.683,.114,1.966,.078,.302,'#e6dac7');
    b.box(x,.614,.052,1.901,.057,.144,deep);
    for(const u of both){
      b.box(x+u*.52,1.556,.061,.038,1.55,.045,deep);
      b.rod([x+u*.854,2.38,.094],[x+u*.854,2.516,.546],.019,deep,6);
    }
    for(let i=0;i<7;i++){
      const l=x-.991+i*.283,r=l+.284,col=i%2?white:accent;
      b.quad([[l,2.526,.616],[r,2.526,.616],[r,2.82,.018],[l,2.82,.018]],col,[0,.90,.44]);
      b.quad([[l,2.401,.616],[r,2.401,.616],[r,2.526,.616],[l,2.526,.616]],col,[0,0,1]);
    }
    b.box(x,2.494,.319,1.957,.032,.568,deep);
  }
  b.as('wood').box(0,1.447,.03,1.94,2.176,.099,'#886153');
  for(let i=-5;i<=5;i++)b.box(i*.173,1.446,.09,.139,2.167,.036,deep);
  b.box(0,1.67,.151,1.637,.757,.13,'#352d37');
  stamp(t,b,'side'+n,0,1.67,.222,1.606,.716,shopPoster(n),179);
  b.as('metal');
  for(const a of both){
    const x=a*1.051;
    b.cyl(x,1.65,.12,.036,3.264,'#c2c3c1',.036,7);
    for(const y of [.345,1.664,2.826])b.cyl(x,y,.12,.044,.059,deep,.044,7);
  }
  b.box(0,3.413,.14,3.94,.808,.202,deep);
  stamp(t,b,'awning'+n,0,3.415,.248,3.88,.736,(g,W,H)=>{
    const {type,rect,line}=art(g,W,H,515,99);
    rect(deep);
    line(accent,3,6,7,509,7);line(accent,3,6,92,509,92);
    type(n,white,255,50,58,289);
    for(const x of [67,446])for(const u of [-1,0,1])line(accent,7,x-5+u*18,64,x+5+u*18,35);
  },114);
  for(const u of both){
    b.rod([u*1.321,3.913,.017],[u*1.321,3.978,.439],.02,navy,6);
    b.cyl(u*1.321,3.925,.439,.085,.101,navy,.069,8);
    b.as('lamp').cyl(u*1.321,3.865,.439,.066,.023,'#fff0b2',.066,7);
    b.as('metal');
  }
  b.mk=mk;
}

export function shopCrates(b,x){
  const mk=b.mk;
  b.as('flat');
  for(let i=0;i<3;i++){
    const color=['#e7a83c','#3ca19e','#ea7458'][i];
    b.at(x+i*.522,.313,i===1?.046:-.04);
    b.box(0,.168,0,.442,.308,.339,color);
    b.box(0,.033,0,.468,.058,.355,'#4c5966');
    b.box(0,.33,0,.466,.037,.37,navy);
    b.box(0,.367,0,.477,.042,.385,color);
    for(const s of both){
      b.box(s*.202,.174,.171,.025,.287,.024,white);
      b.box(s*.123,.183,.171,.022,.284,.019,color);
      for(let j=0;j<3;j++)b.box(s*.199,.123+j*.058,.178,.047,.024,.014,navy);
      b.box(s*.225,.244,0,.014,.046,.138,navy);
      b.box(s*.226,.274,0,.025,.022,.148,color);
    }
    b.box(0,.244,.174,.143,.052,.015,navy);
    b.box(0,.267,.188,.155,.018,.026,white);
    b.box(0,.133,.176,.176,.09,.017,white);
    b.box(-.009,.138,.187,.105,.016,.008,'#394454');
    for(let j=0;j<3;j++)b.box(0,.391,j*.103-.103,.395,.013,.019,color);
    b.end();
  }
  b.mk=mk;
}
