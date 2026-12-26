// Original cel textures for the instanced audience. The seam of each
// cylindrical portrait is on the back of the head. UVs stay on the head
// as it turns, including the fringe, glasses, cheek paint and mouth.
import * as THREE from './vendor/three.module.min.js';
import { PLAYERS } from './config.js';

const ink='#302337',paper='#fffaf1', navy='#192949';
export const skin=['#ffddbe','#efb391','#fed0af','#c8896a','#ffe1c8','#f8c5a1','#edb291','#fbccac'];
export const hair=['#302333','#563328','#22243e','#452a2e','#874530','#20212a','#66515b','#231f29'];
export const locks=i=>i===14?'#777484':i===20?'#c99a62':hair[(3*i+5*Math.floor(i/8))%8];
export const profiles=24;

function sheet(w,h) {
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const c=canvas.getContext('2d');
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

export function portraits() {
  const c=sheet(2048,1536);
  for(let i=0;i<profiles;i++)for(let mood=0;mood<4;mood++){
    const color=locks(i),cheer=mood===1,blink=mood===2,worry=mood===3;
    const wide=[0,2,4,5].includes(i%8), glasses=i%6===2 || i===15;
    const iris=['#9c5937','#4f7294','#683e4b','#437776','#7c526b'][i%5];
    c.save();c.translate((i%8)*256,(Math.floor(i/8)*4+mood)*128);
    c.fillStyle=skin[i%8];c.fillRect(0,0,256,128);
    path(c,'M70 20H188V127H86Q126 125 153 110L163 61Q128 49 77 62Z','#9e38363e');
    c.fillStyle=color;c.fillRect(0,0,86,128);c.fillRect(170,0,86,128);
    for(const s of [-1,1]){
      c.save(); c.translate(128+s*15,75+(i%3)-1); c.scale(s,wide?1:.79);
      oval(c,5,11,10,5,cheer?'#f453596a':'#f0595244');
      if(i%4===0) for(const x of [4,8,12])path(c,'M'+x+' 9l-2 4',null,'#bf4e46',1.1);
      if(blink || (cheer && i%5===1))path(c,'M-8 3Q-1 -7 8 1',null,ink,2.8);
      else {
        oval(c,0,.4,8,6.7,paper);
        oval(c,-1,0,5.1,6.7,ink); oval(c,-1,2.4,4,3.7,iris);
        oval(c,-1,-.4,2.6,4.3,'#2a1723');
        oval(c,-1.5-s*1.7,-3.1,1.7,1.85,'#ffffff');
        oval(c,.5+s*1.6,3.3,.88,.95,'#ffddbb');
        path(c,'M-9 -1Q-5 -10 8 -6L10 -8L9 -3L8 1Q3 -8 -9 -1',ink);
        if(wide)path(c,'M5 -5l6 -2 -4 4',ink);
      }
      const inner=worry?-18:cheer?-14:i%3===1?-9:-12;
      path(c,'M-8 '+inner+'Q2 '+(cheer?-21:-15)+' 9 -11',null,color,wide?1.8:2.9);
      if(glasses){
        c.strokeStyle=navy;c.lineWidth=1.8;
        c.beginPath();c.roundRect(-11,-8.4,23,18,i%2===0?7:4);c.stroke();
        path(c,'M-10 -7h15l-12 10Z','#ffffff5c');
        path(c,'M12 -5l14 -2M-11 -4h-5',null,navy,1.7);
      }
      c.restore();
    }
    if(i===6 || i===15 || i===23){
      path(c,'M88 68Q96 109 128 106Q162 108 168 68L179 128H79Z',color+'bb');
      if(i!==15)path(c,'M110 97Q114 88 128 88Q142 88 146 97Q129 91 110 97',color);
    }
    path(c,'M128 81l-2 5 3 1','#bd685e');
    if(worry && i%4===0) {
      oval(c,128,98,4,4.8,'#8a454b');
    }else if(cheer && i%4===0) {
      path(c,'M116 93Q128 99 140 92Q127 111 116 93',paper,ink,1.4);
    }else if(cheer && i%4===3) {
      oval(c,128,98,6,7,ink); oval(c,128,100,4.7,4.1,'#df6063');
    }else if(cheer || (worry && i%2===0)){
      c.save();c.translate(128,98);c.scale(worry?.58:1,(i%3)*.16+.76);
      path(c,'M-10 -7Q-1 -10 10 -7Q7 10 0 10Q-8 10 -10 -7Z','#852839',ink,1.5);
      path(c,'M-6 4Q-1 -1 6 4Q0 14 -6 4','#ff8477');
      path(c,'M-9 -7Q0 -10 9 -7L7 -4H-7Z',paper);
      c.restore();
    }else path(c,worry?'M120 100Q126 93 136 99':i%5?'M120 95Q127 101 137 94':'M120 96Q128 101 136 95Q126 107 120 96',null,'#964c4c',1.65);
    c.fillStyle=color;c.fillRect(0,0,256,37);
    for(let j=0;j<13;j++){
      const x=79+j*7.7, h=(i%4===2?36:43)+Math.abs(j-6)*2+6*Math.sin(j*17+i);
      const k=i%3===0?(j<6?-9:8):i%3===1?9:-6;
      const d='M-5 0H8Q12 12 '+k+' '+(h-26)+'Q-6 13 -5 0';
      c.save();c.translate(x,29);path(c,d,'#a6413c40');c.translate(0,-4);path(c,d,color);
      path(c,'M-4 10l5 3 2 -3 3 1 -4 4Z','#ffffff29');c.restore();
    }
    if(i%6===3){
      c.fillStyle=paper;c.fillRect(0,35,256,12);c.fillStyle='#e73528';c.fillRect(0,39,256,3);
    }
    c.restore();
  }
  return texture(c);
}

const casual=['#eae3d8','#5486ac','#997bc6','#258776','#ea7b64','#345387','#62bacc','#39465b'];
function palette(team) {
  if(!team)return casual.map((base,i)=>[base,i===0?navy:paper,navy]);
  const dark=team.col.dark, main=team.id==='gale'||team.id==='iron'?team.col.acc:team.col.main;
  const trim=team.id==='iron'?navy:team.id==='gale'?paper:team.col.acc;
  return [[main,trim,dark],[paper,main,dark],[main,paper,dark],[dark,main,paper],
    [main,trim,dark],[paper,main,dark],[main,dark,trim],[dark,trim,main]];
}
function type(c,t,x,y,size,color,edge,max){
  c.textAlign='center';c.textBaseline='middle';
  c.font='italic '+size+'px "Vb",sans-serif';
  if(edge){c.lineWidth=4;c.strokeStyle=edge;c.strokeText(t,x,y,max)}
  c.fillStyle=color;c.fillText(t,x,y,max);
}

// 24 shirts + 8 rally designs. One texture lookup also supplies the
// fabric folds, collar, seam lines and the player's number.
export function wardrobe(home,away) {
  const c=sheet(2048,1024), palettes=[palette(home),palette(away),palette(null)];
  [home,away,null].forEach((team,club)=>{
    palettes[club].forEach(([base,trim,edge],i)=>{
      c.save();c.translate(256*i,club*256);
      c.fillStyle=base;c.fillRect(0,0,256,256);
      if(i===1 || i===5) {
        c.fillStyle=trim;
        for(const y of [72,80,174,185])c.fillRect(0,y,256,y<100?3:6);
        path(c,'M68 0L96 0 82 106 85 256H55Z M188 0L160 0 174 106 171 256H201Z',trim);
      }else if(i===2 || i===7) {
        path(c,'M0 155L211 11H256V31L0 212Z',trim);
        path(c,'M0 217L256 37V47L0 227Z',edge);
      }else{
        path(c,'M0 0H256V23L178 24 163 42 128 19 96 42 76 24 0 23Z',trim);
        path(c,'M63 0L84 24 98 71 83 42 70 175 88 256H53Z M193 0L172 24 158 71 173 42 186 175 168 256H203Z',edge);
        if(i===4)path(c,'M0 107H256V138H0Z',trim);
      }
      path(c,'M96 0L128 64 160 0Z','#38234057');
      path(c,'M98 0Q128 19 158 0L128 41Z',edge,trim,4);
      path(c,'M87 68L112 99 90 86Z M176 77L143 95 176 62Z M177 146L101 183 172 164Z M78 166L124 195 88 187Z M81 226L168 212 168 207Z','#27163738');
      path(c,'M78 38L128 65 169 44 124 84Z M80 154L141 138 97 142Z','#ffffff24');
      if(i===5 || (!team && i===3)){
        // Jacket zipper, inset collar and pockets.
        path(c,'M84 0L128 50L172 0L156 15 166 21 128 58 91 21 101 15Z',edge,trim,2);
        path(c,'M128 53V256M86 207l18 -36M170 207l-18 -36',null,edge,3);
        path(c,'M128 54V256',null,paper,1.5);
      }
      if(team){
        const id=PLAYERS[team.six[(i+1)%6]].no, title=i%2?team.short:String(id);
        if(i===5)type(c,title,144,91,20,trim,edge,23);
        else type(c,title,128,112,i%2?35:63,trim,edge,68);
        type(c,String(id),8,121,67,trim,edge,50);
        type(c,String(id),264,121,67,trim,edge,50);
      }else if(i%2===0)path(c,'M128 84L134 96 147 98 137 108 140 121 128 115 116 121 118 108 109 99 122 96Z',trim,navy,1.5);
      path(c,'M0 242H256 M0 247H256',null,'#19263965',1.8);
      c.restore();
    });
  });
  for(const [club,team] of [home,away].entries())for(let i=0;i<4;i++){
    const [base,trim,dark]=palettes[club][[0,1,3,0][i]];
    c.save();c.translate((club*4+i)*256,768);
    c.fillStyle=base;c.fillRect(0,0,256,256);
    if(i===3) {
      oval(c,128,128,122,122,trim);oval(c,128,128,108,108,base);
      type(c,team.short,128,130,80,trim,dark,192);
    } else {
      path(c,'M8 0H19V256H8Z M24 0H30V256H24Z M248 0H237V256H248Z M232 0H226V256H232Z',trim);
      path(c,'M33 0H113L41 256H31Z M132 0H219L147 256H61Z','#ffffff18');
      c.scale(1,2.35);
      type(c,[team.name,team.short+'加油',team.short][i],128,56,i===2?69:46,trim,dark,190);
    }
    c.restore();
  }
  return {shirts:texture(c),palettes};
}
