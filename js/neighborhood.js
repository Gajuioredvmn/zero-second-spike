// Harbor district. Furniture in real metres, printed artwork in Signs' shared atlas.
import {streetObject} from './districts.js';
import * as T from './vendor/three.module.min.js';
import {art,stamp} from './street-print.js';
const H=Math.PI*.5, facing=new T.Euler(H,0,0), iron='#35455e', steel='#70889c',
  silver='#d3e1e7', paper='#fff8e4', coral='#f7503c', jade='#0e9295', both=[-1,1];

function transit(g,W,h){
  const {type,rect,circle,line}=art(g,W,h,558,276);
  rect('#fff9eb');rect('#184467',0,0,558,57);
  rect('#02bdb3',13,12,73,34,7); type('07','#fff',50,28,32,65);
  type('海風住宅  →  沙灘球場','#fff',270,30,30,314);
  type('東 行',paper,499,30,20,83);
  const stops=['坡道球場','聯合大樓','商店街','市民球館','海風住宅','沙灘球場'];
  line('#95bdc9',7,49,99,509,99);line(jade,7,417,99,509,99);
  stops.forEach((s,i)=>{
    const x=49+i*92,c=i===4?coral:i===5?jade:steel;
    circle(c,x,99,i===4?16:11);circle('#fff',x,99,6);
    type(s,c,x,137,19,86);
  });
  line('#ebd9bd',2,18,160,540,160);
  for(let i=0;i<3;i++){
    let y=184+i*32;
    if(i!==1)rect('#e3ecea',17,y-14,525,28);
    type(['平日','假日','末班'][i],iron,59,y,18,78);
    type(['06:20     07:10     07:40     08:10     08:40','07:00     07:45     08:30     09:00     09:30','20:00     20:30     21:00     21:35     22:10'][i],iron,320,y,18,411,550);
  }
}
function poster(g,W,h){
  const {type,rect,circle,line,grad}=art(g,W,h,220,276);
  rect(grad(['#056ca5','#31d9e3','#feeab4']));
  for(let i=0;i<18;i++)line('#fff4ac80',4,149,145,149+210*Math.sin(i*.349),145+210*Math.cos(i*.349));
  circle('#ffcf50',172,109,59);
  for(let i=0;i<10;i++){
    const y=184+i*1.6;
    line(i%2?'#3977aa':'#53c1cd',8,0,y,75,y-8,170,y+4,220,y-11);
  }
  for(let i=0;i<18;i++)line('#0c4577',1,14*i,140-1.3*i,14*i,180-1.3*i);
  for(let i=1;i<5;i++)line('#0c4577',1,0,140+i*9,220,119+i*9);
  line('#fff',6,-1,140,221,119);
  circle('#223f72',76,131,46);circle('#fffdf3',76,131,43);
  g.save();g.beginPath();g.arc(76,131,43,0,2*Math.PI);g.clip();
  for(const col of ['#ed483e','#1d66af','#e74039']){
    g.strokeStyle=col;g.lineWidth=15;g.beginPath();g.moveTo(76,131);g.bezierCurveTo(60,136,38,138,20,112);g.stroke();
    g.translate(76,131);g.rotate(2*Math.PI/3);g.translate(-76,-131);
  }
  g.restore();
  type('港灣盃',iron,110,42,52,190);type('港灣盃',paper,108,38,52,190);
  type('夏 季 沙 灘 排 球',paper,109,77,17,196);
  rect('#165184',0,206,220,70);type('三對三 挑戰賽',paper,110,229,26,204);
  type('沙灘球場  ▸  終點站下車','#ffc83c',109,258,15,194);
}
function busLogo(g,W,h){
  const {rect,circle,line}=art(g,W,h,120,120);
  circle('#ff503e',60,60,60);circle(paper,60,60,55);circle('#ff503e',60,60,51);
  rect(paper,27,22,66,67,13);
  for(const x of [35,75]){
    rect(paper,x,82,10,15,3);circle('#ff503e',x+5,76,5);
  }
  rect('#ec4a35',33,37,54,26,4);line('#ec4a35',4,48,30,72,30);
}
export function busStop(t,b){
  const mk=b.mk;
  const shelter=streetObject(t,b,45,-6.2,3.66,1.53,0,2.62);
  b.at(45,-6.2).as('metal');
  for(const s of both){
    const x=s*1.5;
    b.box(x,1.26,-.5,.102,2.52,.102,iron);
    b.box(x,.095,-.5,.195,.19,.198,steel);
    b.box(x,.265,-.5,.115,.089,.115,jade);
    b.box(x,2.46,-.05,.078,.126,1.44,iron);
    b.rod([x,1.94,-.5],[x,2.47,.43],.037,steel,6);
    b.box(x*.664,.211,-.21,.082,.435,.37,iron);
    b.box(x*.664,.025,-.21,.166,.048,.441,steel);
    b.box(x*.664,.4,-.21,.102,.052,.48,steel);
    b.box(0,1.48+s*.78,-.55,3.04,.07,.09,steel);
  }
  b.box(0,2.575,-.05,3.6,.135,1.51,'#46c3c7');
  b.box(0,2.545,.699,3.64,.125,.037,'#15697b');
  b.box(0,2.652,-.05,3.65,.041,1.54,'#9aefdc');
  b.box(0,2.481,.31,1.08,.054,.12,silver);
  b.as('lamp').box(0,2.442,.31,.98,.023,.085,paper);
  b.as('wood');
  for(let i=0;i<4;i++)b.box(0,.442,-.36+i*.108,2.51,.051,.101,i%2?'#c67f50':'#edb570');
  for(const x of [-1,1])for(const z of [-.36,-.036])b.cyl(x,.47,z,.014,.011,steel,.014,6);
  b.as('metal').box(0,1.477,-.55,2.915,1.52,.046,'#ecfffd');
  for(const s of both){
    b.at(0,-.55,s>0?0:Math.PI);
    // Each face has a route and a tournament flyer, also legible from the pavement.
    b.box(-.514,1.485,.039,1.76,.915,.038,iron);
    stamp(t,b,'sea07',-.514,1.485,.064,1.715,.863,transit,261);
    b.box(.93,1.485,.04,.819,1.034,.041,jade);
    stamp(t,b,'sand3',.93,1.485,.066,.774,.988,poster,216);
    for(const y of [.822,2.148])b.box(0,y,.027,2.88,.051,.013,jade);
    b.end();
  }
  b.as('flat').box(0,2.409,.683,3.54,.236,.057,iron);
  stamp(t,b,'busTop',0,2.409,.714,3.53,.233,(g,W,h)=>{
    const {type,rect}=art(g,W,h,636,42);
    rect('#125177');rect('#ffd452',0,0,75,42);type('07',iron,37,22,36,65);
    type('海 風 住 宅',paper,199,21,31,203);type('SEABREEZE',paper,372,23,20,118);
    type('往  沙灘球場','#97ffe7',542,22,24,155);
  },177);
  b.shade(0,-.05,3.6,1.5,2.5);
  b.end();
  t.wall(43.4,-6.9,46.6,-6);
  shelter();
  const sign=streetObject(t,b,47.4,-5.2,.66,.29,0,2.81);
  b.at(47.4,-5.2).as('metal');
  b.cyl(0,.09,0,.207,.18,steel,.177,12);
  b.cyl(0,1.2,0,.041,2.4,iron,.041,8);
  b.cyl(0,2.45,0,.31,.067,coral,.31,24,facing);
  b.box(0,1.782,0,.434,.737,.12,silver);
  for(const s of both){
    const ry=s>0?0:Math.PI;
    stamp(t,b,'busLogo',0,2.45,s*.038,.604,.604,busLogo,202,ry);
    stamp(t,b,'busPole',0,1.782,s*.063,.409,.708,(g,W,h)=>{
      const {type,rect,line}=art(g,W,h,120,204);
      rect(paper);rect(jade,0,0,120,62);type('07','#fff',60,32,53,114);
      type('海風住宅',iron,60,88,25,112);
      type('往沙灘球場',coral,60,123,18,109);
      for(let y=146;y<202;y+=12)line(steel,3,9,y,111,y);
    },239,ry);
  }
  b.end();b.mk=mk;t.post(47.4,-5.2,.205);sign();
}


export function crossing(t,b,x,z,ry){
  const finish=streetObject(t,b,x,z,.41,.48,ry,3.2);
  b.at(x,z,ry).as('metal');
  b.cyl(0,1.6,0,.064,3.2,'#bccad6',.054,9);
  b.cyl(0,.132,0,.121,.264,steel,.094,8);
  b.box(0,2.757,.138,.371,.793,.215,iron);
  b.box(0,2.755,.253,.337,.759,.025,'#172234');
  for(const s of both){
    const y=2.77+s*.174;
    b.cyl(0,y,.274,.144,.026,'#465464',.142,16,facing);
    b.box(0,y+.144,.341,.322,.022,.195,iron);
    for(const n of both)b.box(n*.151,y+.07,.333,.016,.142,.145,iron);
    stamp(t,b,'crossing'+s,0,y,.29,.268,.268,(g,W,h)=>{
      const {circle,line}=art(g,W,h,96,96);
      const c=s>0?'#9f4044':'#61ffc8';
      circle('#15293d',48,48,48);circle(c,s>0?48:58,21,8);
      if(s>0){
        for(const i of both){line(c,7,48+i*14,54,48+i*13,35,48,32);line(c,9,48+i*6,76,48+i*5,54,48,33);}
      }else{
        line(c,8,24,44,36,33,52,34,62,46,73,40);
        line(c,11,51,36,42,52);line(c,9,20,70,32,68,42,52,55,60,63,78);
      }
    },330);
  }
  b.box(0,1.139,.086,.157,.287,.094,'#f5c337');
  b.box(0,1.177,.138,.133,.138,.015,iron);
  b.cyl(0,1.072,.154,.047,.035,paper,.047,10,facing);
  b.cyl(0,1.072,.174,.034,.016,coral,.034,10,facing);
  stamp(t,b,'walkArrow',0,1.177,.15,.124,.122,(g,W,h)=>{
    const {line}=art(g,W,h,52,52);
    line(paper,6,6,26,47,26,30,10);line(paper,6,47,26,30,42);
  },293);
  b.end().as('flat');t.post(x,z,.134);finish();
}

export function lightTrim(b,x,z){
  const k=b.mk;
  b.as('metal');
  for(const [y,r] of [[.042,.139],[.31,.102],[.39,.07],[3.41,.063],[3.85,.08]])
    b.cyl(x,y,z,r,.045,steel,r,8);
  for(const s of both){
    b.rod([x,3.54,z],[x+.23*s,3.899,z],.022,iron,5);
    b.cyl(x+s*.28,3.936,z,.14,.075,iron,.04,8);
    b.cyl(x+s*.28,3.578,z,.054,.053,iron,.1,8);
  }
  b.mk=k;
}

export function utility(t,b,x,z){
  const k=b.mk;
  b.at(x,z).as('metal');
  b.cyl(0,.132,0,.179,.237,'#9b9fa9',.169,10);
  b.cyl(0,1,0,.153,1.527,'#ffbe2c',.15,10);
  // The stripe follows the post so it can be seen from either approach.
  for(let i=0;i<10;i++){
    const a=i*.2*Math.PI, c=a+.2*Math.PI, f=[.155*Math.sin(a),.155*Math.cos(a)], d=[.155*Math.sin(c),.155*Math.cos(c)];
    for(let y=.268;y<1.64;y+=.359){
      const sy=y+(i%5)*.0718;
      b.quad([[f[0],sy,f[1]],[d[0],sy+.072,d[1]],[d[0],sy+.238,d[1]],[f[0],sy+.166,f[1]]],iron,[Math.sin((a+c)/2),0,Math.cos((a+c)/2)]);
    }
  }
  for(const y of [.26,1.76,1.99])b.cyl(0,y,0,.161,.044,steel,.161,10);
  b.box(0,1.87,.141,.161,.197,.034,iron);
  stamp(t,b,'service',0,1.87,.162,.15,.191,(g,W,h)=>{
    const {rect,type}=art(g,W,h,90,112);rect('#174892');type('港灣','#fff',45,26,33,80);type('06',paper,45,77,58,82);
  },296);
  b.box(-.159,3.94,.01,.195,.449,.242,'#a6b8c4');
  b.rod([-.167,3.73,.04],[-.167,2.3,.04],.025,iron,5);
  b.rod([-.167,2.31,.04],[-.06,2.19,.04],.025,iron,5);
  for(const y of [5.393,5.879,6.003])b.cyl(.32,y,0,.214,.034,steel,.214,9);
  b.rod([0,5.389,0],[.47,5.389,0],.04,steel,6);
  b.rod([.299,6.1,0],[.25,6.989,0],.015,iron,4);
  b.end();b.mk=k;
}

export function seat(t,b){
  const k=b.mk;
  b.as('metal');
  for(const s of both){
    const x=s*.628;
    b.box(x,.031,0,.161,.056,.467,iron);
    b.box(x,.211,0,.084,.337,.248,iron);
    b.box(x,.396,0,.087,.056,.451,steel);
    b.box(x,.616,-.222,.057,.457,.045,iron);
    b.rod([x,.449,.128],[x,.619,.067],.025,iron,7);
    b.rod([x,.619,.067],[x,.619,-.222],.025,iron,7);
    b.as('wood').box(x,.634,-.036,.074,.053,.295,'#975034');b.as('metal');
    for(const y of [.709,.81])b.cyl(x,y,-.166,.012,.017,silver,.012,6,facing);
  }
  b.as('wood');
  for(let i=0;i<4;i++)b.box(0,.438,-.155+i*.111,1.6,.048,.101,i%2?'#ba7441':'#c58650');
  for(let i=0;i<3;i++)b.box(0,.608+i*.101,-.196,1.595,.093,.044,i%2?'#ce8143':'#d19557');
  b.as('metal').box(0,.81,-.166,.261,.069,.017,iron);
  stamp(t,b,'seat',0,.81,-.155,.248,.066,(g,W,h)=>{
    const {type}=art(g,W,h);type('港 灣 市',paper,200,106,153,349);
  },284);
  b.shade(0,0,1.6,.45,.5);b.mk=k;
}


function convex(g,W,h){
  const {rect,grad,line,circle}=art(g,W,h,260,260);
  g.beginPath();g.arc(130,130,129,0,Math.PI*2);g.clip();
  rect(grad(['#67b2dd','#f1f7f1','#abcdcb','#5f7993']));
  // A stylised view down the block bent around the rim.
  for(let i=0;i<11;i++){
    const x=24*i,y=42+i%4*7;
    rect(i%2?'#dbe6e9':'#a2bed6',x,y,24,124);rect('#6f9ac2',x+4,y+6,9,17);
  }
  rect('#fff1c6',-5,61,67,80);rect('#e9593c',-5,57,70,14);
  rect('#b1c7df',194,68,72,92);rect('#467890',213,78,42,40);
  for(let i=0;i<9;i++)circle(i%2?'#87c98b':'#629f80',i<5?i*16:104+i*17,121-i%3*9,18);
  line('#e8f0db',14,1,194,48,165,111,142,161,146,273,190);
  g.fillStyle='#7690ad';g.beginPath();g.moveTo(108,134);g.quadraticCurveTo(80,166,-16,202);g.lineTo(0,275);g.lineTo(262,275);g.lineTo(261,176);g.quadraticCurveTo(194,173,149,134);g.fill();
  line('#fffbd9',5,125,145,123,152);line('#fffbd9',9,116,164,93,194);line('#fffbd9',14,65,221,45,266);
  for(let i=0;i<3;i++){
    g.beginPath();g.strokeStyle=i===1?'#ffffff99':'#ffffff65';g.lineWidth=i===2?18:5;
    g.arc(130,130,121-i*14,Math.PI*.97,Math.PI*1.52);g.stroke();
  }
  g.fillStyle='#e5f7ff30';g.fillRect(0,0,260,260);
}
export function mailAndMirror(t,b){
  const k=b.mk;
  const mirror=streetObject(t,b,42.9,5,.34,.27,0,3.34);
  b.at(42.9,5).as('metal');
  b.cyl(0,1.5,0,.053,3,'#ff8a3c',.05,8);
  b.cyl(0,.113,0,.113,.226,steel,.1,8);
  for(const y of [.72,1.12,2,2.34])b.cyl(0,y,0,.057,.122,paper,.057,8);
  for(const y of [2.58,3.18])b.box(0,y,.034,.128,.07,.117,iron);
  b.cyl(0,2.9,.12,.426,.126,'#f4792c',.426,24,new T.Euler(H-.15,0,0));
  b.cyl(0,2.911,.191,.386,.022,iron,.386,24,new T.Euler(H-.15,0,0));
  stamp(t,b,'mirror',0,2.913,.206,.737,.737,convex,231,0,-.15);
  for(let i=-3;i<3;i++){
    const P=(k,z)=>[.43*Math.sin(k*.34),2.9+.43*Math.cos(k*.34),z-.063*Math.cos(k*.34)];
    b.quad([P(i,.16),P(i,.325),P(i+1,.325),P(i+1,.16)],'#ff8526',[Math.sin(.34*i+.17),Math.cos(.34*i+.17),.13]);
  }
  b.box(0,1.71,.064,.193,.441,.049,'#ff802c');
  stamp(t,b,'caution',0,1.71,.093,.172,.424,(g,W,h)=>{
    const {type,rect}=art(g,W,h,72,168);rect('#ffef93');type('慢','#a22a26',36,47,58,69);type('行','#a22a26',36,120,58,69);
  },242);
  b.end();t.post(42.9,5,.116);
  mirror();
  const postbox=streetObject(t,b,30.2,5.2,.54,.46,0,1.39);
  b.at(30.2,5.2);
  b.block(0,0,0,.542,.144,.48,'#606877');
  b.box(0,.679,0,.493,1.114,.447,'#d83727');
  b.cyl(0,1.234,0,.246,.447,coral,.246,16,facing);
  b.box(0,1.212,0,.515,.046,.477,'#b1231b');
  b.box(0,.243,0,.516,.098,.454,'#982434');
  b.box(0,1.062,.235,.386,.113,.039,iron);
  b.box(0,1.139,.269,.422,.032,.124,'#fa6755');
  b.box(0,.622,.227,.427,.606,.019,'#aa2220');
  b.box(0,.622,.24,.404,.58,.012,'#ed3b25');
  b.cyl(.154,.442,.25,.023,.02,silver,.023,9,facing);
  for(const y of [.45,.78])b.box(-.202,y,.248,.026,.084,.029,silver);
  stamp(t,b,'post',0,1.306,.227,.282,.134,(g,W,h)=>{
    const {type}=art(g,W,h);type('郵 政',paper,200,106,130,368);
  },300);
  stamp(t,b,'mail',0,.712,.251,.312,.327,(g,W,h)=>{
    const {type,rect,line}=art(g,W,h,140,153);
    type('信 件',paper,70,19,28,104);type('POST',paper,70,45,20,95);
    rect('#fff7dc',6,65,128,83,4);type('收信時間',iron,70,81,19,121);
    line('#ed3b25',2,23,97,117,97);
    type('10:00  15:30',iron,70,120,22,125);
  },372);
  for(const s of both)stamp(t,b,'mailSide',s*.249,.873,0,.281,.205,(g,W,h)=>{
    const {line,rect}=art(g,W,h);rect('#fff5df',23,10,351,180,17);line('#e54034',12,30,23,200,118,369,23);
  },199,s*H);
  b.end();b.mk=k;t.wall(29.9,4.95,30.5,5.509);postbox();
}


// The road ends at a narrow residential lane. The guard rails use the
// same line as the playable boundary. The lane beyond stays in perspective.
export function westLane(t,b){
  const k=b.mk,ground=t.gr;
  ground.rect('tile','#e2d8c5',-88.4,-44,-81.7,90);
  ground.rect('asphalt','#8792a3',-87.32,-44,-83.36,90);
  for(const edge of [-87.19,-83.5])ground.rect('line','#eee9dd',edge-.054,-44,edge+.054,90);
  ground.rect('line','#e7dfc6',-80.51,-3.02,-80.31,3.02);
  for(let i=0;i<7;i++){
    const z=i*.86-2.84;
    ground.rect('line','#f8f4eb',-81.92,z,-80.81,z+.49);
  }
  // Adjoining pavement and drainage strip, with access for the row of homes.
  ground.rect('plain','#b1afb0',-82.17,-44,-82.01,90);
  for(const [x,z] of [[37.9,-9.36],[42.4,-9.36]]){
    ground.rect('tile','#e9ddca',x-.745,z-1.23,x+.745,-6.985);
  }
  for(let i=0;i<4;i++){
    const z=11.6+i*10.4, front=z+(i%2?-1:1)*2.34;
    const lane=z-2.82;
    ground.rect('tile','#e6d9c8',43.44,lane-.736,44.72,lane+.736);
    ground.rect('tile','#e6d9c8',43.89,Math.min(lane,front)-.51,44.78,Math.max(front,lane)+.51);
  }
  b.at(-81.855,0,H).as('metal');
  for(const centre of [-3.2,0,3.2]){
    for(const s of both){
      const x=centre+s*1.49;
      b.cyl(x,.449,0,.061,.88,'#f8f3e2',.061,8);
      b.cyl(x,.079,0,.104,.136,steel,.104,8);
      b.cyl(x,.883,0,.075,.048,'#f6aa53',.075,8);
    }
    b.box(centre,.704,.059,3.104,.203,.073,'#cedae2');
    for(const y of [.608,.795])b.box(centre,y,.09,3.104,.052,.05,paper);
    for(const s of both){
      const x=centre+s*1.135;
      b.box(x,.702,.102,.19,.117,.031,steel);
      b.box(x,.702,.122,.142,.069,.016,'#ff8b31');
    }
  }
  b.cyl(-3.93,1.578,0,.056,3.14,steel,.056,8);
  b.box(-3.93,2.833,.068,1.626,.673,.099,iron);
  stamp(t,b,'parkexit',-3.93,2.833,.125,1.58,.625,(g,W,h)=>{
    const {type,line,rect}=art(g,W,h,384,152);
    rect('#f8f5ec');rect('#197567',5,5,374,142,8);
    type('晨光公園',paper,169,42,52,221);
    type('坡道球場',paper,222,110,52,221);
    line(paper,9,300,40,354,40);line(paper,9,335,22,354,40,335,58);
    line(paper,9,31,108,83,108);line(paper,9,49,90,31,108,49,126);
  },202);
  b.end();
  // Brick garden walls with openings to the side street.
  for(const z of [-16,-4,8,20,32,44,56]){
    for(const d of both){
      b.as('tile').box(-87.99,.459,z+d*3.18,.185,.918,4.37,'#d8c8ab');
      b.as('stone').box(-87.99,.932,z+d*3.18,.231,.073,4.47,'#f6f3e5');
      b.box(-87.99,.54,z+d*1.17,.273,1.08,.284,'#b8b4ad');
      b.box(-87.99,1.108,z+d*1.17,.303,.062,.322,paper);
    }
  }
  b.mk=k;
}

export function porch(t,b,x,z,dx,w,f,roof){
  const k=b.mk,door=dx*w*.3, box=door-dx*1.055;
  b.as('metal').box(box,1.25,f+.094,.412,.311,.167,roof);
  b.box(box,1.418,f+.094,.453,.045,.218,iron);
  b.box(box,1.326,f+.186,.338,.033,.024,iron);
  b.box(box,1.27,f+.19,.19,.046,.013,paper);
  b.box(door-.675,1.372,f+.059,.122,.202,.071,iron);
  b.cyl(door-.675,1.345,f+.099,.031,.017,silver,.031,8,facing);
  b.box(door,2.323,f+.079,.36,.093,.104,iron);
  b.as('lamp').box(door,2.29,f+.103,.316,.066,.082,'#ffedb6');
  const no=Math.round(Math.abs(z*1.7+x*2)+10);
  stamp(t,b,'house'+no,box,1.695,f+.017,.382,.212,(g,W,h)=>{
    const {type,rect}=art(g,W,h);rect(iron);rect('#1b7190',9,9,382,182);
    type('海風里',paper,115,100,67,187);type(''+no,paper,299,108,121,167);
  },210);
  for(const s of both)b.box(door+s*.798,.208,f+1,.096,.152,.097,steel);
  b.as('flat').box(door,.151,f+.596,.81,.017,.445,iron);
  for(let i=0;i<5;i++)b.box(door,.162,f+.441+i*.074,.762,.012,.043,'#c39a76');
  b.as('metal').box(door,2.48,f+1.092,1.836,.085,.078,steel);
  b.box(-dx*w*.18,.671,f+.202,2.42,.075,.123,roof);
  // A rain leader and clips along the exposed corner of each house.
  const c=dx*(w/2-.141);
  b.cyl(c,1.416,f+.074,.046,2.792,'#e2dfce',.046,6);
  for(const y of [.288,2.51])b.cyl(c,y,f+.074,.056,.043,steel,.056,6);
  b.rod([c,2.82,f+.074],[c,3.15,f-.478],.046,'#e2dfce',6);
  b.mk=k;
}
// The exposed end of a pitched house, in a frame facing the road.
// Upper-storey windows are set into the narrower return on detached homes.
export function sideHouse(t,b,h,c,variant,d,returnOnly=false){
  const k=b.mk, edge=d*.5, sd=variant%2?1:-1;
  const trim=variant%3===0?'#656a79':'#f7f2e6';
  const cloth=variant%3===0?'#ddd9ce':variant%2?'#f7cb9f':'#abd6df';
  b.as('flat');
  // A recessed attic vent with horizontal louvres under the ridge.
  b.box(0,h+.475,-.011,.742,.438,.098,trim);
  b.box(0,h+.475,.042,.65,.36,.022,iron);
  for(let j=0;j<4;j++)b.box(0,h+.356+j*.082,.068,.66,.031,.052,silver);
  b.box(0,h-.052,.043,d+.084,.112,.116,trim);
  const upper=h>7?[4.26,6.72]:[4.28];
  for(const y of upper){
    const offset=Math.min(1.76,edge*.49);
    for(const side of both){
      const x=side*offset;
      const w=side===sd?1.59:1.016;
      t.window(b,x,y,0,w,side===sd?1.22:1.05,{frame:trim,cur:side===sd?cloth:undefined});
      b.as('metal').box(x,y+.741,.131,w+.332,.085,.385,c);
      if(side===sd){
        b.box(x,y-.458,.212,w+.17,.044,.049,steel);
        for(const s of both)b.box(x+s*(w/2+.054),y-.565,.172,.041,.246,.131,steel);
      }
    }
  }
  if(!returnOnly){
    const x=1.81*sd;
    b.as('stone').box(0,.148,.036,d,.296,.084,'#bbb8b1');
    b.as('wood').box(x,1.069,.039,1.183,2.138,.088,iron);
    b.box(x,1.074,.101,1.041,2.024,.067,variant%2?'#735044':'#2e687a');
    b.pane(x-.287*sd,1.4,.15,.264,.915);
    b.as('metal').box(x+.401*sd,1.042,.181,.049,.406,.116,silver);
    b.box(x,2.27,.31,2.116,.128,.831,c);
    b.as('stone').box(x,.056,.247,1.635,.112,.61,'#d0c9be');
    t.window(b,-sd*.97,1.58,0,2.48,1.323,{frame:trim,cur:cloth});
    b.as('flat').box(-sd*.97,2.45,.134,2.875,.162,.391,c);
    b.box(x-.926*sd,1.446,.089,.281,.338,.125,iron);
    b.box(x-.926*sd,1.495,.157,.243,.072,.024,paper);
    b.box(-sd*.97,.876,.161,2.477,.122,.345,steel);
    for(let i=0;i<5;i++){
      b.box(-sd*.97-.912+i*.45,1.006,.224,.447,.195,.214,i%2?'#578648':'#659c52');
    }
    const at=-sd*(edge-.186);
    b.as('metal').box(at,(h-.25)/2,.075,.092,h-.25,.117,silver);
    b.rod([at,h-.25,.076],[at-sd*.598,h-.114,.076],.063,silver,6);
    for(const y of [.52,2.53,4.85])b.box(at,y,.085,.14,.058,.151,steel);
  }
  b.mk=k;
}
export function laundry(b,x,y,z,i,c){
  const k=b.mk;
  b.at(x,z,0,y).as('flat');
  if(i===3){
    b.box(0,-.018,0,.41,.087,.024,c);
    for(const s of both)b.box(s*.108,-.2,0,.203,.367,.022,c);
  }else if(i===1){
    b.box(0,-.328,0,.417,.709,.021,c);
    for(const y of [-.573,-.631])b.box(0,y,0,.421,.023,.032,'#77b4c7');
  }else{
    b.box(0,-.32,0,.372,.58,.026,c);
    b.box(0,-.047,.004,.136,.044,.034,'#536384');
    for(const s of both){
      b.add(new T.BoxGeometry(.121,.165,.033),new T.Matrix4().makeRotationZ(s*.429).setPosition(s*.216,-.126,0),c);
      b.add(new T.BoxGeometry(.123,.019,.037),new T.Matrix4().makeRotationZ(s*.429).setPosition(s*.24,-.177,0),paper);
    }
    b.box(.102,-.179,.016,.073,.062,.016,paper);
  }
  for(const s of both)b.box(s*.137,0,0,.034,.108,.055,i%2?coral:jade);
  b.end();b.mk=k;
}
function grille(g,W,h){
  const {rect,line,circle}=art(g,W,h,160,160);
  rect('#dce5e4');circle('#536682',80,80,79);circle('#26344b',80,80,72);
  g.translate(80,80);
  for(let i=0;i<5;i++){
    g.rotate(Math.PI*.4);g.fillStyle='#8697a2';g.beginPath();
    g.moveTo(0,0);g.quadraticCurveTo(-41,-56,0,-71);g.quadraticCurveTo(50,-50,0,0);g.fill();
  }
  for(let r=12;r<80;r+=10){
    g.beginPath();g.strokeStyle='#eef2ec';g.lineWidth=2;g.arc(0,0,r,0,Math.PI*2);g.stroke();
  }
  for(let i=0;i<5;i++){g.rotate(Math.PI*.2);line(silver,2,-71,0,71,0);}
  circle('#b0c1cd',0,0,16);circle(iron,0,0,6);
}
export function ac(t,b,x,y,z,ry=0){
  const k=b.mk;
  b.at(x,z,ry,y).as('metal');
  b.box(0,.333,0,.78,.553,.3,'#e8ebe5');
  stamp(t,b,'fan',-.115,.335,.154,.486,.486,grille,219);
  b.box(.171,.333,.151,.017,.542,.018,silver);
  b.box(.286,.487,.154,.14,.042,.017,'#2d739f');
  for(const s of both)b.box(s*.286,.041,0,.069,.082,.321,steel);
  b.box(.403,.208,-.02,.067,.149,.158,'#d0d9d6');
  b.rod([.421,.206,-.02],[.421,.435,-.353],.025,'#afc4cc',5);
  b.end();b.mk=k;
}


export function foyer(t,b,x,z,hall){
  const k=b.mk;
  b.at(x,z).as('metal');
  const nx=hall?4:2,space=hall?1.7:2.4,w=hall?1.4:2.1,h=hall?2.63:2.83,y=hall?1.43:1.53;
  for(let i=0;i<nx;i++){
    const u=(i-(nx-1)*.5)*space,flip=i%2?-1:1;
    // A continuous reception lobby: veneer panelling, front desk, signs
    // and recessed downlights. The glass highlight moves with the viewer.
    t.S.put(b.M,u,y,.106,w,h,(g,W,H)=>{
      const {line,type,rect,circle,grad}=art(g,W,H,258,372);
      rect(grad(['#1d283c','#57677e','#8d9bab','#465672']));
      for(let j=0;j<9;j++)rect('#ffffff10',j*31,109,28,149);
      for(let j=0;j<3;j++){
        const X=33+87*j;
        line('#262b3a',5,X,3,X,44);
        circle('#fff2bc',X,51,7);
        rect('#283f55',X-31,77,62,11);
      }
      rect('#adafa6',0,253,258,149);
      for(const a of [271,305,362])line('#767e86',2,0,a,258,a);
      for(let j=-3;j<=3;j++)line('#767e86',2,129+59*j,254,129+134*j,372);
      if(i%2){
        rect('#243556',17,118,227,56,2);
        type(hall?'主 場 館':'接 待 處',paper,131,145,30,192);
        rect('#724f46',25,211,209,57);rect('#d6a070',17,206,223,11);
        rect(iron,48,184,49,23);rect('#84d5ce',54,188,39,13);
        for(let j=0;j<11;j++)rect('#98724c',31+j*19,218,6,49);
      }else{
        rect('#3e4c61',15,96,122,171);
        for(const i of [0,1]){rect('#adb3b5',22+i*55,103,52,161);rect('#7f979d',29+i*55,110,3,134);}
        rect('#ffe19a',66,86,18,9);
        rect('#e4e7db',171,219,45,57,7);
        for(let j=0;j<13;j++){
          const X=193+25*Math.sin(j*2.62),Y=188+22*Math.cos(j*.54);
          line('#385846',3,193,222,X,Y);circle(j%2?'#497a62':'#96b97c',X,Y,14);
        }
      }
      for(let j=0;j<5;j++)line('#fff6d928',7,23+j*54,261,-14+j*61,343);
    },114,{glass:true});
    for(const v of [-1,1])b.box(u+v*w*.504,y,.12,.055,h+.011,.041,iron);
    b.box(u,.169,.133,w,.087,.043,steel);
    b.box(u,1.009,.133,w,.059,.029,hall?'#45bcb9':'#e46955');
    b.box(u,.939,.134,w,.024,.027,paper);
    if(!hall)b.box(u+flip*.923,1.244,.181,.055,.72,.061,silver);
    stamp(t,b,'entrance'+hall,u,1.831,.118,.852,.276,(g,W,H)=>{
      const {rect,line,type}=art(g,W,H);
      rect(hall?'#13476d':'#7d362b');type(hall?'球員入口':'聯合大樓',paper,200,89,69,361);
      line('#ffdb91',6,53,164,347,164);
    },206);
  }
  for(const s of both){
    const X=s*(hall?4.3:3.9),Z=hall?3:2.2;
    for(const [Y,hh,col] of [[.24,.28,steel],[.493,.058,iron],[1.307,.104,hall?jade:coral],[1.439,.028,steel],[hall?4.003:3.39,.139,steel]])
      b.cyl(X,Y,Z,hall?.239:.134,hh,col,hall?.239:.134,12);
    b.box(s*3.35,hall?4.084:3.45,1.234,.09,.126,hall?3.71:2.61,iron);
    b.as('lamp').box(s*2.234,hall?4.112:3.459,1.095,1.495,.1,.172,'#ffe4ae');b.as('metal');
    if(hall){
      stamp(t,b,'hallPoster',s*4.289,1.786,.143,1.214,1.672,poster,182);
      b.box(s*4.289,1.786,.08,1.332,1.792,.103,iron);
    }
  }
  b.box(0,hall?3.371:3.276,.094,hall?6.799:4.978,.202,.128,iron);
  for(let i=0;i<7;i++)b.box(0,hall?.106:.089,.237+i*.127,hall?6:4.508,.011,.09,steel);
  if(!hall){
    b.box(-3.11,1.742,.136,.878,1.618,.206,steel);
    stamp(t,b,'directory',-3.11,1.742,.243,.813,1.543,(g,W,h)=>{
      const {rect,type}=art(g,W,h,192,360);rect(iron);type('樓層索引',paper,96,36,33,170);
      ['天台球場','球隊辦公室','訓練中心','大廳'].forEach((l,i)=>{
        const y=86+i*74;rect(i%2?'#526582':'#657990',6,y-28,180,56);
        type(['R','8F','3F','1F'][i],'#ffe187',31,y,27,47);
        type(l,'#faf2df',119,y,22,117);
      });
    },222);
    b.box(3.031,1.309,.134,.287,.513,.186,steel);
    b.box(3.031,1.398,.241,.194,.133,.028,iron);
    for(let i=0;i<3;i++)b.box(3.031,1.256-i*.041,.24,.194,.019,.019,silver);
  }
  b.end();b.mk=k;
}
export function leagueFlag(t,b,x,z,c,i){
  stamp(t,b,'hallFlag'+i,x,4.4,z+.019,.921,2.769,(g,W,h)=>{
    const {line,rect,type,circle}=art(g,W,h,128,371);
    rect(c);line(paper,4,6,6,121,6,121,365,6,365,6,6);
    circle(paper,64,66,42);
    for(let i=0;i<3;i++){
      g.save();g.translate(64,66);g.rotate(i*2.094);
      line(c,7,0,0,18,1,36,-12);line(c,2,4,11,23,10,40,-3);g.restore();
    }
    Array.from(['港灣市','企業盃','排球季','球迷席'][i]).forEach((ch,j)=>type(ch,paper,64,157+j*67,55,109));
    type('VOLLEY',paper,64,338,18,99);
  },146);
}
export function planter(b,x,z,w,d){
  const k=b.mk;
  b.as('stone');
  for(const s of both){
    b.box(x,.431,z+s*(d/2-.028),w+.07,.087,.127,'#fff3cf');
    b.box(x+s*(w/2-.028),.429,z,.127,.085,d+.074,'#fff3cf');
  }
  b.box(x,.055,z,w+.039,.103,d+.039,'#847e7a');
  for(let i=0;i<6;i++){
    const v=(i-2.5)/6;
    for(const s of both)b.box(x+(w>d?v*w:s*w*.5),.225,z+(w>d?s*d*.5:v*d),.021,.246,.021,'#aa9788');
  }
  b.mk=k;
}
export function cafeSet(b,x,z){
  const k=b.mk;
  b.at(x,z).as('metal');
  b.cyl(0,2.626,0,.082,.119,iron,.061,10);
  b.cyl(0,1.789,0,.072,.087,iron,.059,8);
  for(let j=0;j<10;j++){
    const ex=1.333*Math.cos(j*pi5),ez=1.333*Math.sin(j*pi5);
    b.rod([0,2.602,0],[ex,2.089,ez],.014,silver,5);
    b.rod([0,1.789,0],[ex*.5,2.328,ez*.5],.012,silver,5);
  }
  b.as('flat').cyl(.15,.77,-.1,.086,.009,paper,.091,10);
  b.cyl(.15,.857,-.1,.039,.007,'#5c3231',.038,10);
  b.box(-.164,.775,.16,.31,.014,.163,'#305d6d',-.34);
  b.box(-.161,.789,.163,.277,.013,.142,paper,-.34);
  b.box(-.163,.801,.162,.008,.012,.141,'#ddc177',-.34);
  b.end();b.mk=k;
}
const pi5=Math.PI/5;
export function sortBins(t,b){
  const k=b.mk;
  for(const s of both){
    const x=24.9+.5*s,z=9.4,c=s>0?'#1c8377':'#446e9c';
    b.at(x,z).as('metal');
    b.cyl(0,.462,0,.241,.912,steel,.241,16);
    b.cyl(0,.532,0,.249,.586,c,.249,16);
    b.cyl(0,.948,0,.27,.112,iron,.219,16);
    b.cyl(0,1.007,0,.159,.021,'#121c34',.159,12);
    for(const y of [.07,.195,.79])b.cyl(0,y,0,.259,.047,iron,.259,16);
    for(let j=0;j<4;j++){
      b.at(0,0,j*H);
      stamp(t,b,'sort'+s,0,.521,.251,.286,.333,(g,W,h)=>{
        const {type,line,rect,circle}=art(g,W,h,136,160);
        rect(c);circle(paper,68,51,44);rect(c,43,38,50,38,6);
        if(s<0)line(c,7,42,29,94,29);
        else line(c,11,50,53,68,22,86,53);
        type(s>0?'資源':'一般',paper,69,124,44,123);
      },251);
      b.end();
    }
    b.end();t.post(x,z,.289);
  }
  b.mk=k;
}
