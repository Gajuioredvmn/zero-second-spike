// Morning practice and a place to catch one's breath beside the pond.
// Coordinates are in metres. Keep the whole walk from the north gate step-free.
import * as THREE from './vendor/three.module.min.js';
import { Solid } from './ground.js';
import { emblem } from './courtpaint.js';
import { shared } from './figure.js';

const R=Math.PI, posts='#854b37', oak='#b96d48', cap='#315e60', gold='#ffc05c', cream='#fff2d2',pink='#f2a6bd';
const both=[-1,1];

function arch(t,b,S){
  b.at(-50,6.1);
  for(const d of both){
    b.as('wood').box(d*2.2,2.45,0,.34,1.8,.34,posts);
    b.box(d*2.2,2.93,0,.64,.16,.69,oak);b.box(d*2.2,3.18,0,.72,.24,.93,posts);
    b.rod([d*2.2,2.38,0],[d*1.42,3.21,0],.09,oak,6);
    for(const h of [1.75,2.91])b.as('metal').box(d*2.2,h,0,.38,.08,.38,gold);
    b.cyl(2.7*d,2.85,0,.025,.76,cap,.025,6);
    b.ball(2.7*d,2.56,0,.18,'#ff7961',1,1.31,1,null,10);
    for(const h of [2.36,2.76])b.cyl(2.7*d,h,0,.113,.07,cap,.113,8);
  }
  b.as('wood').box(0,3.29,0,6.08,.22,.23,posts);
  b.box(0,3.46,0,6.23,.14,1.04,oak);
  b.as('flat').box(0,3.54,0,6.39,.09,1.20,cap);
  for(const d of both){
    b.quad((d>0?[[-3.2,3.57,.62],[3.2,3.57,.62],[3.10,3.96,0],[-3.10,3.96,0]]:[[3.2,3.57,-.62],[-3.2,3.57,-.62],[-3.10,3.96,0],[3.10,3.96,0]]),
      '#3b897d',[0,.62,d*.39]);
    for(let i=-14;i<=14;i++)b.rod([i*.22,3.96,0],[i*.226,3.57,d*.64],.031,'#326d68',5);
  }
  b.rod([-3.25,3.96,0],[3.25,3.96,0],.089,cap,8);
  b.box(0,3.05,0,2.73,.82,.33,cream);
  for(const d of both)S.put(b.M,0,3.05,d*.17,2.59,.72,(g,w,h)=>{
    g.fillStyle=cap;g.fillRect(0,0,w,h);
    emblem(g,'park',h*.56,h*.51,h*.41,'#fff6e8','#ff9eb3');
    g.fillStyle=cream;g.textAlign='center';g.textBaseline='middle';
    g.font='900 '+Math.floor(h*.55)+'px sans-serif';
    g.fillText('晨光公園',w*.633,h*.53,w*.68);
  },{ry:d<0?R:0,px:112});
  b.shade(0,0,6.3,1.3,3.8);b.end();
  for(const d of both){
    t.tub(b,-50+4.0*d,5.24,2.3,.54,d<0?['#ff9db0','#ffffff']:['#ffca6f','#fff3c5']);
    t.tree(b,-50+3.98*d,7.68,1.32,pink);
  }
}

function shelter(t,b,S){
  const x=-47.49,z=25.47;
  t.gr.round('tile','#e7d4b7',x-2.08,z-1.43,x+2.08,z+1.45,.37);
  b.at(x,z);
  for(const i of both)for(const j of both){
    b.as('stone').box(i*1.74,.16,j*1.15,.32,.32,.32,'#c8bcb3');
    b.as('wood').box(i*1.74,1.43,j*1.15,.16,2.4,.16,posts);
    b.rod([i*1.74,2,j*1.15],[i*1.13,2.57,j*1.15],.065,oak,6);
    b.box(i*1.74,2.5,j*1.15,.37,.17,.43,oak);
    t.post(x+i*1.74,z+j*1.15,.19);
  }
  for(const i of both)b.box(0,2.59,i*1.15,4.28,.16,.16,posts);
  for(let i=-5;i<=5;i++)b.box(i*.39,2.73,0,.12,.19,3.31,oak);
  b.as('flat').box(0,2.89,0,4.41,.16,3.41,cap);
  b.box(0,2.98,0,4.22,.11,3.28,'#518d7b');
  b.prism([[-2.14,2.95],[2.14,2.95],[1.55,3.35],[-1.55,3.35]],-1.4,1.4,'#4b947f');
  b.box(0,3.36,0,3.22,.085,2.86,cap);b.shade(0,0,4.4,3.45,3.1);
  b.box(0,2.44,1.19,1.51,.43,.13,cream);
  S.board(b.M,0,2.44,1.262,1.44,.366,'湖畔涼亭',{bg:cap,c:cream,k:.74,px:135});
  b.end();
  // Wisteria hanging off the rafters. Keep clear of the bench and path.
  for(let i=0;i<28;i++){
    const a=i*2.399,xx=x+Math.cos(a)*2,zz=z+Math.sin(a)*1.5;
    t.puff(xx,2.95+.11*Math.cos(a*3),zz,.52,.22,.47,'#457f52','#a9d25c',11,.18);
    if(i%3===0 || (zz>z && Math.abs(xx-x)<.88))continue;
    for(let j=0;j<2;j++)b.ball(xx+j*.14,2.72-.08*j,zz,.09,j?'#e1b6ef':'#a28bd4',1,2.3+Math.sin(a*4+j),1,null,5);
  }
  t.gr.round('dirt','#ecd6ab',-51.7,24.99,-49.21,26.31,.45);
}

// A small practice board, with the same six positions as the match.
function drill(t,b,S){
  b.at(-59.35,14.64,R);
  for(const s of both){
    b.box(.79*s,.91,0,.09,1.82,.1,posts);
    b.box(.79*s,.11,0,.21,.22,.23,'#9e9381');
  }
  b.box(0,1.33,0,1.84,1.17,.14,oak);
  b.box(0,1.94,0,2.02,.08,.35,cap);
  S.put(b.M,0,1.33,.083,1.72,1.05,(g,w,h)=>{
    g.scale(w/172,h/105);g.fillStyle='#244e46';g.fillRect(0,0,172,105);
    g.strokeStyle='#f5edcf';g.lineWidth=1.6;g.strokeRect(9,30,109,66);g.strokeRect(40,30,42,66);
    g.fillStyle=cream;g.font='bold 15px sans-serif';g.fillText('晨練 • 雙人配合',8,21);
    for(const d of both)for(let j=0;j<3;j++){
      g.fillStyle=d>0?'#ff9377':'#7fe4e6';g.beginPath();g.arc(61+d*(j===1?12:39),45+j*18,5,0,R*2);g.fill();
    }
    g.strokeStyle=gold;g.beginPath();g.moveTo(23,81);g.quadraticCurveTo(20,63,39,61);g.lineTo(35,57);g.moveTo(39,61);g.lineTo(36,67);g.stroke();
    emblem(g,'park',144,51,21,cream,'#ffafb2');
    g.fillStyle=gold;g.font='bold 15px sans-serif';g.fillText('3 × 3',125,89);
  },{px:120});
  b.end();t.wall(-60.29,14.53,-58.41,14.75);
  t.gr.round('dirt','#e8d4ac',-60.7,11.8,-57.52,15.35,.66);
}


function pond(t,b){
  // Horizontal water, ring ripples where the spray lands, and a soft painted reflection.
  const geo=new THREE.CircleGeometry(4.76,64);
  geo.rotateX(-R*.5);
  const pool=new THREE.Mesh(geo,new THREE.ShaderMaterial({
    uniforms:{uTime:shared.uTime},
    vertexShader:`varying vec2 v; void main(){v=position.xz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v; uniform float uTime;
      void main(){
        float t=uTime,r=length(v);
        float a=sin(v.x*4.1+sin(v.y*11.+t))*.5+sin(v.y*12.-t*1.3)*.37+sin(v.x*7.1+v.y*29.+t)*.32;
        vec3 c=mix(vec3(.18,.65,.72),vec3(.54,.87,.83),smoothstep(.3,4.5,r+a*.35));
        float edge=smoothstep(3.78,4.87,r+.12*a);
        c=mix(c,vec3(.24,.58,.63),edge);
        c+=.052*smoothstep(.15,.20,a);
        float h=abs(fract(r*1.65-t*.65+a*.055)-.5);
        float band=(1.-smoothstep(.025,.06+fwidth(r),h))*smoothstep(1.,1.32,r)*(1.-smoothstep(1.58,3.74,r));
        c=mix(c,vec3(.98,1.,1.),max(smoothstep(.824,.912,a)*.82,band*.73));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  pool.position.set(-43,.024,19);t.g.add(pool);
  b.at(-43,19);b.as('stone');
  b.cyl(0,.14,0,.8,.23,'#558797',.72,24);
  b.cyl(0,.49,0,.38,.73,'#88b6bf',.24,12);
  b.cyl(0,.89,0,.25,.24,'#9ccacf',.68,18);
  b.cyl(0,1.02,0,.69,.08,'#f7efcf',.69,18);
  b.as('flat');b.cyl(0,1.07,0,.632,.04,'#64dee5',.632,18);
  b.cyl(0,1.21,0,.18,.36,'#558797',.1,12);
  // Six arcing jets. Screen-facing highlights are painted into the lit tubes.
  for(let i=0;i<6;i++){
    b.at(0,0,i*R/3);
    let p=[0,1.36,0];
    for(let j=1;j<=12;j++){
      const a=j/12,q=[0,1.36+a*(3.1-4.42*a),a*1.36];
      b.rod(p,q,.031-.009*a,j<5?'#dcfdff':'#9ae7fb',5);
      p=q;
    }
    for(let j=0;j<4;j++){
      const a=j*1.57;b.ball(.12*Math.cos(a),.07,1.36+.093*Math.sin(a),.078,'#f2feff',1,.85,1,null,5);
    }
    b.end();
  }
  b.ball(0,1.35,0,.15,'#defaff',1,1.26,1,null,8);
  // Reeds, lily pads, the occasional blossom.
  for(let j=0;j<28;j++){
    const a=j*2.4,r=3.5+.87*Math.sin(j*5.6);
    b.at(0,0,a);
    b.cyl(0,.033+.002*(j%4),r,.19+.06*Math.sin(j),.009,j%3?'#52ae6d':'#91cb56',.21,9);
    if(j%5===0){
      for(let i=0;i<5;i++){
        const v=i*1.2566;
        b.ball(.06*Math.sin(v),.08,r+.06*Math.cos(v),.066,i%2?'#ff9cbc':'#ffd2e4',.88,.95,1,null,5);
      }
      b.ball(0,.12,r,.046,'#ffd870',1,.87,1,null,5);
    }
    if(Math.cos(a)<.7 && j%2===0)for(let i=-2;i<=2;i++){
      const h=.53+.13*Math.sin(i+3*j);
      b.rod([.1*i,.02,4.67],[.16*i,h,4.69+i*.08],.034,i%2?'#76af46':'#aade66',4,.003);
      if(i===1){
        b.rod([0,.02,4.68],[.048,h+.1,4.68],.015,'#659a4e',5);
        b.cyl(.048,h+.12,4.68,.032,.18,'#aa6e40',.032,6);
      }
    }
    b.end();
  }
  b.end();
  const ducks=[];
  for(let i=0;i<3;i++){
    const q=new Solid(),f=i?.60:1,c=i?'#ffdb65':'#fff4ce';
    q.ball(0,0,0,.2,c,.85,.69,1.32,null,10);
    q.ball(0,.2,.14,.132,c,1,1,1,null,10);
    q.ball(0,.03,-.19,.072,c,.78,1,2,new THREE.Euler(.4,0,0),7);
    q.ball(0,.17,.262,.084,'#ff8c38',1,.44,1.03,null,8);
    for(const d of both){
      q.ball(.091*d,.222,.22,.022,'#292639',1,1,1,null,6);
      q.ball(.144*d,.03,-.005,.088,i?'#ffc25b':'#ffe4ad',.53,.79,1.64,null,8);
      q.rod([d*.17,-.05,-.1],[d*.35,-.048,-.68],.011,'#dafffa',4,.004);
    }
    const duck=q.done();duck.scale.setScalar(f);t.g.add(duck);ducks.push(duck);
  }
  return ducks;
}

function play(t,b){
  // The slide follows the actual slope, with a ladder on the opposite end.
  t.gr.round('dirt','#eed9ac',-45.6,33.5,-41.4,39.7,1.38);
  t.gr.round('dirt','#ebd1a6',-41.7,26.3,-37.8,31.89,1.54);
  b.at(-43.5,35.5);
  for(const d of both){
    b.rod([.42*d,1.66,.59],[.42*d,.23,3.59],.071,'#ffc04b',7);
    b.rod([.42*d,.23,3.59],[.42*d,.22,3.88],.071,'#ffc04b',7);
    b.rod([.48*d,.02,-1.52],[.48*d,1.6,-.61],.053,'#ff9550',8);
    b.rod([.48*d,1.6,-.61],[.48*d,2.01,-.61],.053,'#ff9550',8);
    b.rod([.48*d,2.01,-.61],[.6*d,2.01,.6],.053,'#ff9550',8);
    for(let i=-1;i<=1;i++)b.cyl(.6*d,1.78,.24*i,.032,.43,'#f4804b',.032,6);
  }
  for(let i=1;i<6;i++)b.box(0,i*.248,-1.54+.15*i,.91,.051,.17,'#fec443');
  b.box(0,.115,3.7,.87,.065,.36,'#5fc3cf');
  b.end();
  t.wall(-44.17,33.98,-42.83,34.82);
  t.wall(-44,39.15,-43,39.39);
  // A connecting trail, trees behind the play area shield the long back of the shops.
  t.gr.round('dirt','#ecd6ab',-47.5,26.3,-46,40.3,.65);
  t.gr.round('dirt','#ecd6ab',-46.9,31.67,-39.7,33.09,.69);
  for(const [x,z,s] of [[-38.01,32.26,.98],[-38.42,36.43,1.25],[-38.12,13.1,1],[-39.22,8.01,.86],[-74.47,31.5,1.29],[-74.11,37.4,1.31],[-60.71,46.6,1.18],[-69,46.87,1.35],[-45.46,45.18,1.15]]){
    t.tree(b,x,z,s,s>1.28?pink:'#4fa868');
  }
}

function blossom(t){
  // Few drifting petals only in the grove, far from the ball's flight.
  const P=[],A=[];
  for(const [x,z] of [[-55,8],[-46,9],[-39,10],[-73,10],[-74,35],[-68,46]]){
    for(let i=0;i<20;i++){
      P.push(x+2.36*Math.sin(i*19.36+z),.3+i%8*.47,z+2.6*Math.cos(i*54.02+x));A.push(i*2.631+x);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('seed',new THREE.Float32BufferAttribute(A,1));
  const m=new THREE.Points(geo,new THREE.ShaderMaterial({
    uniforms:{uTime:shared.uTime},transparent:true,depthWrite:false,
    vertexShader:`attribute float seed;uniform float uTime; varying float a;
      void main(){
        float t=uTime*.83+seed;
        vec3 v=position+vec3(1.08*sin(t*.64),0.,.69*cos(t*.55));
        v.y=mod(v.y-t*(.43+.13*sin(seed)),4.);
        vec4 p=modelViewMatrix*vec4(v,1.);
        gl_Position=projectionMatrix*p;gl_PointSize=clamp(28./max(1.,-p.z),.65,7.5);
        a=t*1.7;
      }`,
    fragmentShader:`varying float a;
      void main(){
        vec2 p=gl_PointCoord-.5;
        p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
        float r=length(p*vec2(2.,3.25+.61*cos(2.*a)));
        gl_FragColor=vec4(1.,.76,.84,.83*(1.-smoothstep(.6,1.,r)));
      }`
  }));t.g.add(m);return m;
}

export class Garden {
  constructor(t,S){
    t.part(b=>{
      arch(t,b,S);shelter(t,b,S);drill(t,b,S);play(t,b);
      this.family=pond(t,b);
    });
    this.petals=blossom(t);
  }
  grass(x,z){
    if(z<6 || z>49 || x> -36 || x< -61)return true;
    const on=(l,u,r,v)=>x>=l-.22&&x<=r+.22&&z>=u-.22&&z<=v+.22;
    return !(on(-49.6,24,-45.4,27)||on(-51.7,24.99,-49.21,26.31)||on(-45.6,33.5,-41.4,39.7)
      ||on(-41.7,26.3,-37.8,31.89)||on(-47.5,26.3,-46,40.3)||on(-46.9,31.67,-39.7,33.09)
      ||on(-60.7,11.8,-57.52,15.35));
  }
  update(time,x,z){
    const near=Math.hypot(x+43,z-19)<39;
    this.petals.visible=x<-20&&z>-22&&z<69;
    for(let i=0;i<3;i++){
      const q=this.family[i];q.visible=near;if(!near)continue;
      const a=time*.134-.33*i,r=2.83+.1*Math.sin(time*.8+1.93*i);
      q.position.set(-43+r*Math.sin(a),.078+.012*Math.sin(time*3+i),19+r*Math.cos(a));q.rotation.y=a+R/2+.16*Math.sin(time*2+i);q.rotation.z=.044*Math.sin(time*3+i);
    }
  }
}

