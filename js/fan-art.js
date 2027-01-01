// Original cel textures for the instanced audience. The seam of each
// cylindrical portrait is on the back of the head. UVs stay on the head
// as it turns, including the fringe, glasses, cheek paint and mouth.
import * as THREE from './vendor/three.module.min.js';
import { PLAYERS, was } from './config.js';

const ink='#281829',paper='#fffaf1', navy='#17274d';
export const skin=['#ffdfc7','#e9a47f','#ffccab','#bd7556','#ffe1c8','#d98b66','#efb08b','#ffcc94'];
export const hair=[
  '#49212b','#201d28','#1a223c','#26212b','#914332','#362238','#674a47','#36232b',
  '#351e28','#773831','#38263a','#231c2c','#9f6035','#282542','#787785','#3d3339',
  '#422449','#272237','#713424','#2d1c1c','#c3915a','#242032','#969298','#341f23'
];
export const locks=i=>hair[i%hair.length];
export const cheekPaint=new Set([0,1,4,7,10,11,12,16,18,20]);
export const profiles=24;

function sheet(w,h) {
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  // Keep the source in system memory so a restored WebGL context can
  // upload the portraits and kits again after a graphics reset.
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.lineJoin='round'; c.lineCap='round';
  return c;
}
function texture(c) {
  const map=new THREE.CanvasTexture(c.canvas);
  map.flipY=false;
  map.anisotropy=2;
  return map;
}
function oval(c,x,y,w,h,color) {
  c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2); c.fillStyle=color; c.fill();
}
function path(c,d,fill,stroke,w=1) {
  const p=new Path2D(d);
  if(fill){ c.fillStyle=fill; c.fill(p); }
  if(stroke){ c.strokeStyle=stroke; c.lineWidth=w; c.stroke(p); }
}

// White at half alpha is reserved for club-coloured face paint. Cut the
// alpha after painting so the underlying skin never tints a team stripe.
function clubMark(c,d){
  c.save();
  path(c,d,'#ffffff');
  c.globalCompositeOperation='destination-out';
  path(c,d,'#ffffff7f');
  c.restore();
}

// Lid shape, height on the head, half spacing, iris, glasses, celebration,
// fringe. Each row describes one spectator, retained through all moods.
export const cast=[
  ['doe',75,15,'#ca7b2f',0,'laugh',0],
  ['sharp',71,14,'#734a3b',0,'yell',1],
  ['cat',74,16,'#388898',1,'wink',2],
  ['broad',70,15,'#855438',0,'grin',3],
  ['cat',72,15,'#964d7d',0,'cry',4],
  ['doe',76,16,'#754432',0,'grin',5],
  ['fine',71,15,'#735340',2,'laugh',6],
  ['broad',72,14,'#547788',0,'cry',1],
  ['soft',73,16,'#447868',0,'smile',2],
  ['sharp',73,15,'#8e3d26',0,'laugh',3],
  ['doe',76,15,'#957253',0,'cry',5],
  ['broad',73,16,'#86442a',1,'yell',6],
  ['cat',74,15,'#695195',0,'smile',1],
  ['soft',72,14,'#417377',3,'laugh',4],
  ['fine',70,16,'#51473b',0,'grin',6],
  ['sharp',70,14,'#8b4737',2,'smile',1],
  ['doe',75,15,'#a45838',0,'wink',0],
  ['broad',72,14,'#6d473b',0,'yell',3],
  ['soft',74,15,'#408360',0,'laugh',2],
  ['sharp',70,15,'#704135',0,'grin',6],
  ['cat',73,16,'#427a9d',3,'cry',4],
  ['soft',76,16,'#9f491e',0,'wink',3],
  ['fine',71,14,'#777064',1,'smile',2],
  ['broad',73,15,'#955633',0,'laugh',6]
];
const lids={
  doe:'M-9 1Q-9 -8 -1 -8Q9 -8 9 -1Q7 7 0 7Q-7 7 -9 1',
  cat:'M-9 1Q-6 -7 10 -7Q8 5 1 6Q-7 6 -9 1',
  soft:'M-10 0Q-4 -11 9 -3Q9 6 1 6Q-8 6 -10 0',
  broad:'M-9 0L-7 -4Q-1 -6 9 -4L8 2Q1 8 -7 3Z',
  sharp:'M-9 0L-5 -2L10 -5Q6 6 -4 4Z',
  fine:'M-9 1Q-2 -5 9 -1Q1 6 -9 1'
};
const lash={
  doe:'M-9 3Q-11 -7 -3 -9Q3 -11 8 -7L12 -9L10 -5L12 -5L8 0Q4 -12 -5 -5Q-8 -4 -9 3',
  cat:'M-9 3Q-10 -7 9 -9L13 -12L11 -7L13 -8L8 -1L8 -5Q-6 -6 -9 3',
  soft:'M-10 2Q-6 -11 8 -6L12 -7L9 -4L12 -4L9 2Q4 -8 -6 -3Z',
  broad:'M-10 1Q-9 -9 9 -6L11 -2Q-5 -6 -10 1',
  sharp:'M-10 1Q-10 -3 10 -7L11 -4Q0 -4 -10 1',
  fine:'M-10 1Q-2 -7 9 -2L11 1Q2 -3 -10 1'
};
function eye(c,i,mood,side){
  const [lid,y,space,iris,lens,joy]=cast[i], shout=mood===1, alert=mood===3;
  const soft=lid==='doe'||lid==='cat'||lid==='soft', old=lid==='fine'||i===15;
  const shut=mood===2 || (shout && (joy==='laugh'||joy==='wink'&&side<0));
  c.save();c.translate(128+space*side,y);c.scale(side*1.03,soft?1.08:1);
  if(soft){
    const glow=c.createRadialGradient(4,10,1,4,10,11);
    glow.addColorStop(0,shout?'#ff5b567b':'#ff5b5652');glow.addColorStop(1,'#f7645800');
    oval(c,4,10,13,9,glow);
    if(i===8||i===13||i===16)for(const x of [3,7,11])path(c,'M'+x+' 9l-2 4',null,'#c14e48',.89);
  }
  c.save();c.scale(1,alert?1.09:shout?.92:1);
  if(shut){
    path(c,mood===2?'M-9 0Q0 7 10 -1':'M-9 3Q0 -8 10 1',null,ink,soft?3:2.5);
    if(soft)path(c,mood===2?'M6 0l7 -3 -3 4 -5 2':'M5 -3l7 -1 -3 5',ink);
  }else{
    const shape=new Path2D(lids[lid]);
    c.fillStyle=paper; c.fill(shape);
    c.save();c.clip(shape);
    const x=-.95+(i%3-1)*.76*side, rad=soft?5.74:lid==='fine'?3.5:4.25;
    oval(c,x,0,rad,rad*1.35,ink);
    const tint=c.createLinearGradient(0,-6,0,7);
    tint.addColorStop(0,'#200f22'); tint.addColorStop(.58,iris); tint.addColorStop(1,'#ffdc9e');
    oval(c,x,1,rad-.76,rad*1.2,tint);
    oval(c,x,-1,rad*.46,rad*.96,'#241727');
    path(c,'M-10 -2Q-6 -6 12 -3V-10H-10Z','#2018347d');
    if(soft)path(c,'M-4 4Q0 6 3 4Q0 9 -4 4','#fff18c94');
    oval(c,x-side*2,-2.8,soft?1.68:1.35,soft?1.92:1.6,'#fff');
    if(soft)oval(c,x+side*2,3,1.08,1.22,'#fffbe4');
    c.restore();
    path(c,lash[lid],ink);
    path(c,soft?'M-5 6Q2 8 6 5M7 4l2 -2':'M-4 4Q1 6 5 4',null,'#602b35b0',1.25);
  }
  c.restore();
  const inner=alert?-16:shout?(joy==='yell'?-6:-15):lid==='sharp'?-6:soft?-13:-10;
  const brow='M-10 '+inner+'Q'+(lid==='cat'?8:1)+' '+(shout?-21:alert?-13:soft?-17:-14)+' 11 -10Q3 '+(shout?-16:soft?-14:-10)+' -9 '+(inner+(soft?2:4))+'Z';
  path(c,brow,old?locks(i):'#36202b');
  if(old)path(c,'M6 4l7 3 M-6 7q6 3 12 0 M8 13q6 5 6 13',null,'#813f375a',1.1);
  if(lens){
    const frame=lens===3?'#862738':lens===1?navy:'#2d2532';
    c.beginPath();c.roundRect(-12,-9.3,25,19.5,lens===1?9:lens===2?4:7);
    c.fillStyle='#bfefff22';c.fill();c.strokeStyle=frame;c.lineWidth=2.1;c.stroke();
    path(c,'M-10 -6h12l-11 9Z M5 -7h3L-4 4Z','#ffffff66');
    path(c,'M13 -5l14 -2M-12 -4Q-14 -5 -'+space+' -4',null,frame,1.9);
  }
  c.restore();
}
function mouth(c,i,mood){
  const [lid,level,,,,joy]=cast[i], cheers=mood===1;
  const y=level+(lid==='fine'?25:23);
  c.save();c.translate(128,y);
  if(mood===3){
    if(i%4===0)oval(c,0,0,3.9,4.6,'#76343c');
    else if(i%4===1)path(c,'M-8 2Q-4 -4 7 -1L8 2Q0 0 -8 2',paper,ink,1.4);
    else path(c,i%2?'M-8 2Q-4 -2 3 -1L7 1':'M-6 0Q1 -3 5 0',null,'#7d3339',1.85);
  }else if(!cheers){
    if(i%6===2 || i%6===3)path(c,'M-8 -2Q0 6 9 -2Q0 10 -8 -2',paper,'#7d3339',1.3);
    else path(c,['M-7 0Q0 3 7 -1','M-8 0L-2 -1L7 0','M-7 0Q-1 4 8 -2','M-6 -1L6 0','M-7 -1Q1 5 8 -1'][i%5],null,'#863639',1.8);
  }else if(joy==='grin'||joy==='smile'){
    path(c,joy==='grin'?'M-13 -5Q-1 -1 12 -5Q7 6 1 6Q-8 6 -13 -5':'M-10 -2Q1 3 11 -3Q1 11 -10 -2',paper,ink,1.55);
    if(joy==='grin')path(c,'M-10 -1Q0 2 9 -1',null,'#a17e81',.9);
  }else{
    if(joy==='yell')c.scale(.81,1.26);
    if(joy==='wink')c.scale(.92,.79);
    path(c,'M-12 -6Q-2 -9 12 -6Q10 8 0 9Q-8 9 -12 -6Z','#6d1e36',ink,1.7);
    path(c,'M-7 3Q-2 -2 7 3Q1 12 -7 3','#ff7c71');
    path(c,'M-11 -6Q0 -9 11 -6L9 -3Q-2 -2 -9 -3Z',paper);
    path(c,'M-3 12l4 .2',null,'#b955486c',1.4);
  }
  c.restore();
}

// Different hairlines continue underneath the three-dimensional locks.
const bang=[
  'M82 24H176V64L167 54 163 71 155 51 158 62 137 57 132 44 132 58 119 57 116 46 112 57 97 61 94 52 92 74 82 65Z',
  'M82 24H176V68L161 58 160 48 151 54Q153 41 145 38Q144 54 111 61L122 52Q104 56 91 71L92 53 82 66Z',
  'M82 24H176V73L161 56 163 78Q147 57 146 45Q144 58 135 66Q140 50 134 35Q122 60 95 62L110 49 93 53 91 71 82 81Z',
  'M82 20H176V66L167 59 166 39 158 47 156 36 137 41 123 34 118 42 105 33 98 44 94 65 82 73Z',
  'M82 24H176V70L168 62 164 77Q151 63 146 41Q140 54 124 63L133 50Q120 57 111 51L107 42Q104 61 90 73L86 57Z',
  'M82 22H176V72L168 51 165 70 158 56Q137 60 124 38Q125 50 130 56L112 48 116 60Q92 52 91 74L82 71Z',
  'M82 21H176V74L164 59 160 53 158 39 143 42 145 35 127 43 129 39 106 45 111 38 98 46 93 62 82 72Z'
];
export function portraits(){
  // Crop out the nape and crown hidden under the 3D hair. Spend the
  // texels on the lids, iris and cheek paint. Matches the face UV in fanMesh.
  const c=sheet(2048,1920);
  for(let i=0;i<profiles;i++)for(let mood=0;mood<4;mood++){
    const color=locks(i), style=cast[i][6];
    c.save();c.translate((i%8)*256,(Math.floor(i/8)*4+mood)*160);
    c.beginPath();c.rect(0,0,256,160);c.clip();
    c.translate(128,0);c.scale(1.8,1.5);c.translate(-128,-21);
    c.fillStyle=skin[i%8];c.fillRect(0,0,256,128);
    path(c,'M71 19H188V128H93Q145 131 156 99L159 73 149 57 94 50Z','#b642362c');
    path(c,'M85 86Q105 116 125 125L79 128Z M158 91L174 58V128H122Q153 118 158 91','#b7433929');
    c.save();c.translate(0,4);path(c,bang[style],'#b3413645');c.restore();
    path(c,'M0 0H95L91 49 89 74 84 60 88 84 74 69V128H0Z M256 0H161L167 47 165 69 172 58 167 84 183 64V128H256Z',color);
    for(const s of [-1,1])eye(c,i,mood,s);
    if(i===6||i===15||i===23||i===19){
      const beard=i===15||i===23;
      path(c,'M87 68L100 93 109 105 122 108 128 105 137 108 153 97 168 70 180 128H80Z',color+(beard?'eb':'63'));
      if(i!==19)path(c,'M111 98Q116 87 128 89Q141 87 145 98Q138 93 128 93Q119 93 111 98',color);
    }
    const high=cast[i][1]<72;
    path(c,high?'M129 80L126 84L129 85Z':'M129 83L126 87L129 88Z','#b95345');
    path(c,'M126 84l1 -2',null,'#fff3d5ae',1.6);
    if(i===5||i===10||i===16)for(let j=-4;j<=4;j++)if(j)oval(c,128+j*4.5,86+2*Math.sin(j*7),.95,1,'#984135a0');
    mouth(c,i,mood);
    if(cheekPaint.has(i)){
      c.save();c.translate(128,0);c.scale(i%2?-1:1,1);
      path(c,'M14 87L29 84 28 90 13 94Z','#fff8ea');
      clubMark(c,'M14 84L30 81 29 86 13 89Z'); c.restore();
    }
    c.fillStyle=color;c.fillRect(0,0,256,31);
    path(c,bang[style],color,'#2a162b80',1.5);
    path(c,'M83 37L106 34 101 39 132 36 130 40 159 33 147 41 111 44 114 40 95 43Z','#fff4d52e');
    if(style===3){
      path(c,'M79 36Q128 43 177 36V50Q128 58 79 50Z',paper,ink,1.25);
      clubMark(c,'M80 39Q128 46 176 39V47Q128 54 80 47Z');
    }
    c.restore();
  }
  return texture(c);
}

const casual=['#f1d0af','#5c789f','#a98acb','#26947e','#f29e78','#395193','#3dbed1','#353a4f'];
function palette(team) {
  if(!team)return casual.map((base,i)=>[base,[navy,paper,navy,paper,'#592c4a',paper,'#103354',paper][i],'#17223f']);
  const dark=team.col.dark, main=was(team.id)==='gale'||was(team.id)==='iron'?team.col.acc:team.col.main;
  const trim=was(team.id)==='gale'?paper:was(team.id)==='iron'?dark:team.col.acc;
  const light=was(team.id)==='iron'?main:trim;
  return [[main,trim,dark],[paper,main,dark],[main,paper,dark],[dark,light,main],
    [main,trim,dark],[paper,main,dark],[main,trim,dark],[dark,light,main]];
}
function type(c,t,x,y,size,color,edge,max){
  c.textAlign='center';c.textBaseline='middle';
  c.font='italic '+size+'px "Vb",sans-serif';
  if(edge){c.lineWidth=4;c.strokeStyle=edge;c.strokeText(t,x,y,max)}
  c.fillStyle=color;c.fillText(t,x,y,max);
}

// Club embroidery. The same silhouette reads as a chest patch, a
// large sweatshirt print, a towel detail or the centre of an uchiwa.
export const marks={
  tide:'M-43 12Q-12 -25 0 -43L0 7Q-24 -5 -43 12ZM8 -31Q33 -19 41 6Q25 1 8 7ZM-47 19Q-30 8 -5 16Q20 23 47 12Q32 34 2 34Q-26 22 -47 32Z',
  beat:'M-43 -12H-31V16H-43ZM-24 -31H-11V32H-24ZM-5 -16H7V16H-5ZM14 -42H27V39H14ZM34 -21H45V20H34Z',
  pine:'M0 -44L31 -7H19L45 22L8 15V41H-8V15L-45 22L-19 -7H-31ZM0 -21L-12 -3L0 -8L12 -3Z',
  flare:'M0 -47L9 -10L43 -19L16 4L32 34L2 15L-20 45L-15 10L-48 0L-12 -9ZM0 -9L-9 0L0 9L9 0Z M28 -39L31 -30L40 -27L31 -24L28 -15L25 -24L16 -27L25 -30Z',
  gale:'M-46 6Q-26 -36 8 -34Q34 -32 48 -7Q31 -20 18 -16Q35 2 13 16Q-6 26 -18 7Q-14 24 22 30Q-24 42 -36 6L-46 6ZM-5 -9Q-21 9 1 9Q18 6 9 -7Z',
  iron:'M-39 -40H39L36 16L0 43L-36 16Z M-29 -29V10L0 30L29 10V-29Z M-21 -22H21V-11H9V7H18L0 22L-18 7H-9V-11H-21Z',
  bolt:'M-13 -39H28L0 -7H35L-24 44L-8 9H-42Z M-40 -24H-27L-35 -14H-47ZM27 12H45L33 25H12Z',
  crown:'M-46 -22L-18 -5L0 -41L18 -5L46 -22L31 16H-31Z M-28 24H28L24 34H-24Z M-7 3L0 11L7 3L0 -8Z'
};
function crest(c,t,x,y,w,color,sy=1){
  c.save();c.translate(x,y);c.scale(w/100,w*sy/100);
  c.fillStyle=color;c.fill(new Path2D(marks[was(t.id)]),'evenodd');c.restore();
}
function printNumber(c,id,x,y,fill,edge){
  const w=id>9?43:26;
  type(c,String(id),x,y,76,fill,edge,w);
}
function top(c,i,trim,edge){
  // The opening is a mask for the wearer's skin, including the small
  // patch between the raised neck and the ribbing of the shirt.
  const hood=i===3||i===7, polo=i===1||i===5;
  const v=i===0||polo;
  const opening=hood?'M107 -2Q112 14 128 24Q144 14 149 -2Z':
    v?'M109 -2Q113 10 128 32Q143 10 147 -2Z':'M109 -2C111 30 145 30 147 -2Z';
  c.save();
  c.globalCompositeOperation='destination-out';
  path(c,opening,'#fff');c.restore();
  // Shaped neck ribbing, polo, half-zip and corded hood.
  if(i===1||i===5){
    path(c,'M101 -1H109L126 32L116 53L107 35L97 30Z M155 -1H147L130 32L140 53L149 35L159 30Z',trim,edge,1.4);
    path(c,'M94 27L110 32L115 49 M162 27L146 32L141 49',null,paper,2);
    if(i===1){
      path(c,'M125 32H131V72H125Z',edge);
      for(const y of [45,60])oval(c,128,y,1.5,2.2,paper);
    }
  }else if(i===3||i===7){
    path(c,'M97 18Q111 27 129 50Q146 30 159 18L154 -2H148Q143 13 128 23Q112 12 108 -2H102Z',edge,'#151c3963',2);
    path(c,'M101 14Q113 21 131 40L151 10 M105 12L128 31',null,'#ffffff8a',2);
    for(const sign of [-1,1]){
      const x=128+sign*10;
      oval(c,x,42,2.4,3,'#25213d');path(c,'M'+x+' 42v'+(sign>0?30:36),null,paper,2.3);
    }
    path(c,'M91 228L104 182H151L165 228M103 186L96 217M152 186L160 217',null,'#121a3477',2);
  }else{
    path(c,i===0?'M104 -2Q107 9 128 47Q149 9 152 -2H147Q143 10 128 32Q113 10 109 -2Z':
      'M104 -2C106 45 150 45 152 -2H147C145 30 111 30 109 -2Z',trim,edge,1.1);
    path(c,i===0?'M108 1Q114 17 128 37L148 1':'M108 1C111 32 145 32 148 1',null,'#fff7e896',1.2);
  }
}
function kit(c,t,i,col){
  const [base,trim,edge]=col;
  const alt=was(t.id)==='iron'?'#fff6df':edge;
  const id=PLAYERS[t.six[[1,3,2,4,5,0,4,5][i]]].no;
  switch(i){
    case 0:
      path(c,'M56 0H99L111 72L89 102 108 205 87 256H50Z M200 0H157L145 72L167 102 148 205 169 256H206Z',edge);
      path(c,'M93 12L104 70L89 82L99 61Z M163 12L152 70L167 82L157 61Z M92 129L113 200L86 228L106 198Z M164 129L143 200L170 228L150 198Z',trim);
      type(c,t.short,128,77,28,trim,null,32);
      printNumber(c,id,128,133,trim,alt);
      break;
    case 1:
      c.fillStyle=trim;
      for(const y of [64,74,157,165,216])c.fillRect(0,y,256,y===216?32:4);
      path(c,'M0 86H256V147H0Z',edge);
      type(c,t.name,128,116,36,paper,null,69);
      break;
    case 2:
      path(c,'M0 170L206 2H256V16L0 230Z',edge);
      path(c,'M0 238L256 25V36L0 249Z',trim);
      path(c,'M0 173L204 2',null,trim,3);
      printNumber(c,id,128,120,trim,edge);
      crest(c,t,109,57,18,trim,1.52);
      break;
    case 3:
      c.fillStyle=edge;c.fillRect(0,14,256,6);
      crest(c,t,128,116,60,trim,1.55);
      path(c,'M106 162H150',null,trim,2);
      break;
    case 4:
      path(c,'M72 0L128 71L184 0V26L128 95L72 26Z',edge);
      path(c,'M72 8L128 80L184 8V14L128 86L72 14Z',trim);
      path(c,'M0 104H256V159H0Z',trim);
      type(c,t.short,128,132,43,base,null,53);
      break;
    case 5:
      path(c,'M40 0H96L111 49L94 38 97 133 115 254H40Z M216 0H160L145 49L162 38 159 133 141 254H216Z',trim);
      path(c,'M92 52L89 136L108 246M164 52L167 136L148 246 M128 27V256',null,edge,4);
      path(c,'M128 31V256 M98 215l14 -51 M158 215l-14 -51',null,'#4a425c',1.4);
      path(c,'M125 33H131L130 52H126Z',trim,edge,1.2);
      crest(c,t,145,77,19,trim,1.5);type(c,t.short,145,98,13,edge,null,20);
      break;
    case 6:
      path(c,'M71 0L95 63 91 154 111 256H65Z M185 0L161 63 165 154 145 256H191Z',trim);
      crest(c,t,128,104,69,trim,1.57);
      type(c,t.name,128,171,21,trim,null,59);
      break;
    case 7:
      path(c,'M0 78H256V144H0Z',edge);
      path(c,'M0 83H256M0 139H256',null,trim,3);
      type(c,t.short,128,111,42,paper,null,54);
      break;
  }
  for(const x of [0,256])printNumber(c,id,x,127,trim,alt);
}
function casualTop(c,i,trim,edge){
  switch(i){
    case 0:
      c.fillStyle=trim;
      for(let y=45;y<230;y+=23)c.fillRect(0,y,256,6);
      break;
    case 1:
      path(c,'M128 21V256M102 66H120V109L111 119L102 109Z M102 81H120',null,'#fdf5e9bb',1.8);
      for(let y=88;y<224;y+=31)oval(c,129,y,1.45,2,paper);
      break;
    case 2:
      path(c,'M128 64L135 94L151 100L139 119L142 151L128 136L114 151L117 119L105 100L121 94Z',paper,trim,2);
      break;
    case 4:
      path(c,'M86 89L101 75L132 120L155 66L174 95V181H88Z','#fbddb4');
      path(c,'M84 126L113 99L137 151L169 106V173H83Z',trim);
      break;
    case 5:
      path(c,'M123 25H133V256H123Z M91 52L111 121 91 222H78Z M165 52L145 121 165 222H178Z',edge);
      path(c,'M128 25V256',null,paper,1.9);
      break;
    case 6:
      path(c,'M91 67L128 108L165 67 M91 82L128 123L165 82',null,trim,6);
      break;
    case 7:
      path(c,'M95 88H161V135H95Z',trim);
      path(c,'M102 101H154V122H102Z',edge);
      break;
  }
  // Diagonal shoulder strap on a few non-team shirts.
  if(i===0||i===4){
    path(c,'M87 5L166 254H151L79 24Z','#242139','#131421',1.4);
    path(c,'M93 54L99 49L104 69L98 76Z',null,'#dfded7',2);
  }
}
function fold(c,i){
  const g=c.createLinearGradient(0,0,0,256);
  g.addColorStop(0,'#ffffff21');g.addColorStop(.38,'#ffffff00');
  g.addColorStop(.79,'#1b1c3508');g.addColorStop(1,'#18133738');
  c.fillStyle=g;c.fillRect(0,0,256,256);
  c.save();
  if(i%2){c.translate(256,0);c.scale(-1,1)}
  path(c,'M79 57Q98 77 108 89L78 71Z M175 74L147 97 168 86Z M82 168Q112 176 137 161Q105 185 94 186L73 211Z M165 151L133 207L155 186Z M162 206L105 229L158 217L169 235Z','#21152f35');
  path(c,'M84 48L104 65 88 42Z M85 161Q108 174 132 157Q112 165 82 146Z M161 200L126 217 162 206Z','#fff7e733');
  path(c,'M89 54L104 69L86 61Z M161 52L146 74L159 62Z M91 199Q108 190 127 190L96 197L84 215Z M143 219Q159 208 170 193L163 215Z','#12143048');
  path(c,'M86 46L101 60L88 54Z M168 160L139 196L167 170Z M88 222Q122 232 145 225Q124 238 90 229Z','#fff8eb41');
  path(c,'M93 246Q130 238 163 245 M95 240Q127 235 160 240',null,'#1d153957',1.7);
  c.restore();
}

function rally(c,t,i,pal){
  const main=pal[0][0],dark=t.col.dark,bright=was(t.id)==='iron'?paper:pal[0][1];
  const bg=[main,paper,dark,main][i],fg=[bright,dark,bright,bright][i];
  c.fillStyle=bg;c.fillRect(0,0,256,256);
  if(i===3){
    oval(c,128,128,122,122,dark);oval(c,128,128,113,113,bright);oval(c,128,128,107,107,main);
    for(let j=0;j<16;j++){
      c.save();c.translate(128,128);c.rotate(j*Math.PI/8);
      path(c,'M-5 -106L0 -60L5 -106Z','#ffffff3d');c.restore();
    }
    crest(c,t,128,90,110,fg);
    type(c,t.short,128,163,63,fg,dark,176);
    return;
  }
  path(c,'M8 0H19V256H8Z M24 0H30V256H24Z M248 0H237V256H248Z M232 0H226V256H232Z',i===1?main:fg);
  path(c,'M33 0H113L41 256H31Z M132 0H219L147 256H61Z','#ffffff20');
  if(i===2){
    crest(c,t,70,130,75,fg,2.55);
    c.scale(1,2.35);type(c,t.short,166,56,47,fg,main,103);
  }else{
    c.scale(1,2.35);
    type(c,i===0?t.name:t.short+'加油',128,56,46,fg,i===1?main:dark,190);
  }
}

// 24 shirt textures and 8 large rally designs use the existing atlas.
export function wardrobe(home,away,compact=false){
  // Each tile wraps all the way around a torso. Give the horizontal
  // lettering two samples per unit while keeping one shared atlas.
  const c=compact?sheet(2048,512):sheet(4096,1024),palettes=[palette(home),palette(away),palette(null)];
  if(compact)c.scale(1,.5);else c.scale(2,1);
  [home,away,null].forEach((team,club)=>{
    palettes[club].forEach((col,i)=>{
      const [base,trim,edge]=col;
      c.save();c.translate(256*i,club*256);
      c.beginPath();c.rect(0,0,256,256);c.clip();
      c.fillStyle=base;c.fillRect(0,0,256,256);
      if(team)kit(c,team,i,col);
      else casualTop(c,i,trim,edge);
      fold(c,i);top(c,i,trim,edge);
      c.restore();
    });
  });
  [home,away].forEach((team,club)=>{
    for(let i=0;i<4;i++){
      c.save();c.translate((club*4+i)*256,768);
      c.beginPath();c.rect(0,0,256,256);c.clip();
      rally(c,team,i,palettes[club]);c.restore();
    }
  });
  return {shirts:texture(c),palettes};
}
