// Harbour traffic. Metres, wheels on y=0, nose towards -Z. Use the same
// sun, occlusion and cel colours as the people walking past the windows.
import {streetObject} from './districts.js';
import * as THREE from './vendor/three.module.min.js';
import {badge,delivery,glass,headlamp,license,serviceStripes} from './motor-art.js';

const PI=Math.PI, H=PI/2, axle=new THREE.Euler(0,0,H);
const sides=[-1,1], rubber='#232938', trim='#343e51', chrome='#cddce3', ink='#1c273d', silver='#93a6b9';
const tint=(a,b,t)=>new THREE.Color(a).lerp(new THREE.Color(b),t);
export const FLEET={
  hatch:{w:1.72,len:3.96,h:1.49,ax:1.26,r:.30},
  wagon:{w:1.78,len:4.18,h:1.58,ax:1.31,r:.32},
  van:{w:1.76,len:4.12,h:1.93,ax:1.32,r:.315},
  scooter:{w:.72,len:1.82,h:1.30,ax:.60,r:.235},
  bike:{w:.58,len:1.76,h:1.06,ax:.54,r:.335}
};

// Eight-sided coachwork with bevels. Each row is [height, half width,
// front, rear, corner]. The windscreen and roofline are part of the body.
function shell(b,rows,colors) {
  let prev;
  for(let i=0;i<rows.length;i++){
    const [y,w,f,r,d]=rows[i], p=[[-w+d,y,f],[w-d,y,f],[w,y,f+d],[w,y,r-d],[w-d,y,r],[-w+d,y,r],[-w,y,r-d],[-w,y,f+d]];
    if(prev)for(let j=0;j<8;j++){
      const n=(j+1)%8,q=[prev[j],p[j],p[n],prev[n]], v=q.map(a=>new THREE.Vector3(...a));
      const a=v[1].sub(v[0]).cross(v[3].sub(v[0])).normalize();
      b.quad(q,colors[i-1],a.toArray());
    }
    prev=p;
  }
  for(const [a,c,d,e] of [[0,7,6,5],[0,5,4,1],[1,4,3,2]]) b.quad([prev[a],prev[c],prev[d],prev[e]],colors.at(-1),[0,1,0]);
}
const stripe=(b,p,r,c,n=4)=>{for(let i=1;i<p.length;i++)b.rod(p[i-1],p[i],r,c,n);};
function wheel(b,x,z,s,r,van=false){
  const disc=(o,a,w,c,n=16)=>b.cyl(x+s*o,r,z,a,w,c,a,n,axle);
  disc(-.07,r,.184,rubber,22);disc(.019,r*.91,.025,ink,20);
  disc(.036,r*.70,.018,chrome,20);disc(.046,r*.609,.01,trim,18);
  for(let i=0;i<(van?6:5);i++){
    const a=i*2*PI/(van?6:5),P=(q,k)=>[x+s*.056,r+Math.cos(a+k)*r*q,z+Math.sin(a+k)*r*q];
    const v=[P(.135,-.6),P(.64,-.11),P(.64,.16),P(.135,.56)];
    b.quad(s>0?v:v.reverse(),chrome,[s,0,0]);
  }
  disc(.06,r*.22,.022,silver,12);disc(.075,.038,.012,trim,10);
}
function reflection(b,p,n,alt=false) {
  const [a,d,c,e]=p;
  const along=(v,w,t)=>v.map((x,i)=>x*(1-t)+w[i]*t);
  const q=(x,y,k=.002)=>along(along(a,d,x),along(e,c,x),y).map((v,i)=>v+k*n[i]);
  const pane=(v,col)=>{b.quad(v,col,n);};
  pane(p,['#24324d','#344760','#6792b4','#8db4d0']);
  pane([q(0,.17),q(1,.39),q(1,.5),q(0,.235)],'#517897');
  pane([q(.08,.61),q(.6,.78),q(.68,.96),q(.24,.96)],'#94bcd2');
  if(!alt)pane([q(.48,.02,.005),q(.58,.02,.005),q(.93,.99,.005),q(.83,.99,.005)],'#a7c9d9');
  stripe(b,[...p,p[0]],.024,ink,5);
}

export function motor(t,b,x,z,ry,c,kind) {
  const {w,len,h,ax,r}=FLEET[kind], W=w/2,F=len/2,van=kind==='van',wagon=kind==='wagon';
  const finish=streetObject(t,b,x,z,w+.14,len+.14,ry,h+.04);
  const courier=van && c==='#f0b429';
  const hi=tint(c,'#fffaff',.30), low=tint(c,'#2f263e',.30), dark=tint(c,ink,.56);
  const y=van?1.035:.936, rise=h-.105, f0=van?-F+.34:-F+.90, f1=f0+(van?.48:.69), r0=F-.14, r1=r0-(van?.06:wagon?.22:.39);
  b.at(x,z,ry).as('flat');
  shell(b,[[.17,W-.12,-F+.15,F-.16,.11],[.225,W-.03,-F+.045,F-.065,.18],[.32,W,-F,F,.16],[.48,W,-F,F,.16],[.66,W,-F+.02,F-.01,.14],[.74,W-.01,-F+.085,F-.045,.165],[y,W-.047,f0,r0,.109]], [rubber,trim,low,c,hi,c]);
  // A separate belt and pillars around the greenhouse, not glass pasted onto a box.
  shell(b,[[y-.009,W-.046,f0,r0,.11],[rise,W-.148,f1,r1,.113],[h-.046,W-.183,f1+.059,r1-.058,.112],[h,W-.262,f1+.14,r1-.139,.09]],[dark,c,hi]);
  for(const s of sides) {
    const carSide=(p,q,d=.008)=>[s*(W-.046-.102*q+d),y+(rise-y)*q,p];
    const jamb=van?-.35:.14;
    for(const [a,d,e,f] of [[f0+.14,jamb-.04,f1+.105,jamb-.04],[jamb+.04,r0-.185,jamb+.04,r1-.17]]){
      const p=[carSide(a,.05),carSide(d,.05),carSide(f,.958),carSide(e,.958)];
      if(s>0) p.splice(0,4,p[1],p[0],p[3],p[2]);
      if(van&&d>0){
        const panel=p.map(v=>[v[0],v[1],v[2]]);
        b.quad(panel,hi,[s,.11,0]);stripe(b,[...p,p[0]],.014,low);
        delivery(t,b,s,W,y,rise,jamb,r0,r1,courier);
      } else {
        reflection(b,p,[s,.13,0],d>0);
        stripe(b,[carSide(a,.051,.023),carSide(d,.051,.023)],.010,chrome);
        if(d>0)stripe(b,[carSide(d-.265,.064,.020),carSide(f-.25,.945,.020)],.019,rubber);
      }
    }
    const S=s*(W+.006);
    // Rocker panels, doors, handles, arch trim, wing mirrors.
    b.box(S,.321,0,.016,.046,len-.42,dark);
    b.box(s*(W+.013),.283,0,.039,.063,ax*2-2*r,trim);
    b.box(s*(W+.025),.316,0,.018,.012,ax*2-2*r,silver);
    if(van){
      serviceStripes(t,b,S+s*.007,.218,courier?1:0);
      b.box(S,.747,.967,.022,.022,1.362,dark);
      b.box(S,.768,.967,.025,.016,1.368,silver);
    }else if(s>0){
      b.cyl(S,.814,ax,.094,.015,dark,.094,14,axle);
      b.cyl(S+s*.009,.814,ax,.085,.012,c,.085,14,axle);
    }
    b.box(S,.657,0,.018,.019,len-.38,hi);
    for(const p of [f0+.17,jamb,r0-.32]){
      const v=s*(W-.039);
      stripe(b,[[v,y,p],[S,.714,p-.028],[S,.35,p]],.009,dark);
    }
    for(const p of [jamb-.19,van?jamb+.23:.85]) {
      b.box(S,.794,p,.032,.033,.157,dark);
      b.box(S+s*.009,.812,p,.04,.024,.15,chrome);
    }
    b.rod(carSide(f0+.31,.11),[s*(W+.083),y+.097,f0+.244],.031,trim,6);
    b.ball(s*(W+.096),y+.116,f0+.247,.095,c,1.02,.69,.84,null,9);
    b.ball(s*(W+.096),y+.116,f0+.291,.081,ink,1.12,.7,.51,null,9);
    b.ball(s*(W+.096),y+.116,f0+.313,.073,'#97bad2',1.1,.62,.34,null,9);
    for(const p of [-ax,ax]) {
      const rad=r+.058;
      b.cyl(S,r,p,rad,.022,ink,rad,20,axle);
      const arch=Array.from({length:13},(_,i)=>[S+s*.021,r+rad*Math.sin(i*PI/12),p+rad*Math.cos(i*PI/12)]);
      stripe(b,arch,.022,wagon?trim:low);
      wheel(b,S+s*.02,p,s,r,van);
    }
    if(wagon||van){
      const rail=s*(W-.31);
      b.rod([rail,h+.042,f1+.21],[rail,h+.042,r1-.24],.023,trim,7);
      for(const u of [f1+.27,r1-.29])
        b.box(rail,h+.018,u,.064,.056,.153,trim);
    }
  }
  const pane=(s,a,d)=>{
    const point=(u,i)=>[s*u*(W-.19-.102*i),y+(rise-y)*i,a+(d-a)*i+s*.012];
    const edges=[point(-1,.045),point(1,.045),point(1,.96),point(-1,.96)];
    if(s<0)edges.reverse();
    reflection(b,edges,[0,.55,s]);
    glass(t,b,s,y,rise,a,d,W,van);
    for(const j of s<0?[-.48,.44]:[0]){
      const pt=(o,k)=>{const q=point(o,k);q[2]+=s*.017;return q;};
      stripe(b,[pt(j-.31,.035),pt(j-.13,.133),pt(j+.145,.169)],.012,ink);
      b.rod(pt(j-.4,.122),pt(j+.34,.19),.014,ink,6);
    }
  };
  pane(-1,f0,f1);pane(1,r0,r1);
  b.as('flat');
  // Scribed hood seams on both sides follow the shoulder of the stamped body.
  for(const s of sides){
    const line=[[s*.597,y+.004,f0-.009],[s*.631,.743,-F+.077],[s*.622,.669,-F+.009]];
    stripe(b,line,.007,dark);
    stripe(b,line.map(a=>[a[0]+s*.021,a[1]+.003,a[2]]),.009,hi);
    stripe(b,[[s*.557,y,r0+.011],[s*.546,.743,F-.034],[s*.528,.662,F-.003],
      [s*.521,.468,F+.007],[s*.474,.458,F+.007],[0,.458,F+.007]],.007,dark);
    const signal=(y0,z0,side)=>b.rod([s*.722,y0,z0],[s*(W-.013),y0,z0+.17*side],.04,'#ff8c39',5);
    signal(.588,-F+.013,1);signal(.589,F-.012,-1);
    b.box(s*.616,.32,F+.017,.198,.029,.024,'#c62e3c');
    b.box(s*.604,.331,F+.03,.143,.009,.009,'#fc836d');
    b.box(s*.619,.354,-F-.008,.216,.088,.026,dark);
    b.box(s*.62,.359,-F-.021,.179,.057,.026,rubber);
    b.box(s*.615,.361,-F-.037,.091,.021,.013,'#fff5cb');
  }
  if(van){
    // Shallow pressed ribs stop inside the roof gutters. A pair of
    // crossbars fastens to the existing rails on the delivery van.
    const z=.5*(f1+r1),d=r1-f1-.68;
    for(const k of [-2,-1,0,1,2]){
      b.box(k*.184,h+.006,z,.058,.017,d,hi);
      b.box(k*.184+.030,h+.006,z,.012,.009,d-.025,low);
    }
    if(courier)for(const at of [f1+.56,r1-.59]){
      b.box(0,h+.069,at,1.21,.036,.061,trim);
      b.box(0,h+.086,at,1.135,.009,.027,silver);
      for(const s of sides)b.box(s*(W-.31),h+.057,at,.086,.064,.108,rubber);
    }
  }
  else b.rod([0,h+.009,r1-.43],[0,h+.171,r1-.27],.015,trim,6,.006);
  b.box(0,rise+.044,r1-.005,W*1.37,.054,.094,low);
  b.box(0,rise+.04,r1+.045,.365,.028,.016,'#cf3546');
  b.box(0,.552,-F-.009,.83,.217,.03,ink);
  b.box(0,.304,-F+.012,.93,.088,.074,rubber);
  b.box(0,.284,-F-.029,.898,.014,.025,silver);
  b.box(0,.458,-F-.025,.835,.014,.023,chrome);
  for(let i=0;i<3;i++)b.box(0,.511+i*.052,-F-.026,.795,.012,.01,silver);
  b.box(0,.65,F+.005,1.4,.064,.02,dark);
  for(const s of sides) {
    const head=(dx,v,a,l,d,m)=>b.box(s*dx,v,a,l,d,.046,m);
    head(.564,.61,-F,.324,.174,trim);head(.564,.619,-F-.022,.299,.151,silver);
    headlamp(t,b,s,F,.282,kind);
    head(.638,.607,F,.154,.216,'#7f2540');head(.64,.636,F+.018,.146,.117,'#ff503b');
    head(.64,.591,F+.029,.135,.042,'#ffd48d');head(.624,.666,F+.027,.097,.015,'#fff');
    b.box(0,.407,s*(F+.03),.423,.147,.019,ink);b.box(0,.407,s*(F+.043),.394,.119,.011,'#f2f2e9');
    license(t,b,x,z,F,s);
    for(const i of [-1,1])b.box(s*.635+i*.049,.66,F+.041,.009,.078,.012,'#dc403e');
  }
  b.cyl(0,.605,-F-.046,.049,.032,chrome,.049,12,new THREE.Euler(H,0,0));
  b.box(0,.744,F-.039,.289,.044,.052,trim);
  b.box(0,.751,F-.009,.268,.017,.02,chrome);
  badge(t,b,-F-.068,.579,false);badge(t,b,F+.021,.619,true);
  b.shade(0,0,w,len,h);b.end();
  const q=Math.abs(Math.cos(ry))>.5,dx=q?W+.07:F+.053,dz=q?F+.053:W+.07;
  t.wall(x-dx,z-dz,x+dx,z+dz);
  finish();
}

function rim(b,y,z,R,tube,c,n=20){
  const g=new THREE.TorusGeometry(R,tube,5,n);
  b.add(g,new THREE.Matrix4().makeRotationY(H).setPosition(0,y,z),c);
  g.dispose();
}
function stand(t,x,z,ry,r,ax){
  for(const k of [-ax,0,ax])t.post(x+Math.sin(ry)*k,z+Math.cos(ry)*k,r);
}
export function moped(t,b,x,z,ry,c){
  const finish=streetObject(t,b,x,z,.76,1.88,ry,1.37);
  const {r,ax}=FLEET.scooter,hi=tint(c,'#fff8eb',.42),deep=tint(c,ink,.34);
  b.at(x,z,ry).as('flat');
  for(const p of [-ax,ax]){
    rim(b,r,p,r-.055,.055,rubber,18);
    b.cyl(0,r,p,.155,.085,silver,.155,16,axle);
    b.cyl(0,r,p,.115,.094,trim,.115,14,axle);
    b.cyl(0,r,p,.056,.145,chrome,.056,11,axle);
    for(const s of sides)b.rod([s*.076,r,p],[s*.112,.526,p+.103],.021,trim,7);
  }
  // Curved leg shield, step and rear fairing.
  shell(b,[[.265,.14,-.388,.10,.054],[.317,.163,-.447,.12,.085],[.73,.25,-.619,-.425,.068],[.858,.182,-.611,-.46,.054]],[deep,c,hi]);
  b.rbox(0,.272,.013,.351,.097,.69,.042,trim);
  shell(b,[[.296,.136,.062,.442,.052],[.443,.22,.025,.84,.109],[.655,.243,.033,.89,.112],[.692,.186,.051,.808,.085]],[deep,c,hi]);
  b.rbox(0,.737,.381,.417,.137,.785,.066,'#503742',new THREE.Euler(-.052,0,0));
  b.rbox(0,.778,.421,.413,.088,.707,.042,'#765751',new THREE.Euler(-.052,0,0));
  b.rbox(0,.518,.883,.315,.128,.054,.024,'#f23838');
  b.box(0,.372,.846,.213,.113,.031,'#fff6e8');license(t,b,x,z,.846,1,true);
  b.box(0,.544,.916,.221,.016,.014,'#ffa193');
  b.rod([-.195,.762,.828],[.195,.762,.828],.014,silver,6);
  b.rod([.16,.245,.14],[.166,.324,.836],.052,trim,8);
  b.rod([.202,.27,.24],[.21,.335,.78],.03,chrome,6);
  b.rod([0,.558,-.504],[0,1.046,-.46],.08,c,9);
  b.ball(0,.469,-.636,.12,c,.884,.69,2.11,null,10);
  b.rod([-.31,1.049,-.455],[.31,1.049,-.455],.031,c,9);
  b.ball(0,1.036,-.512,.147,c,1.21,.925,1,null,12);
  const rot=new THREE.Euler(H,0,0);
  for(const [z_,a,k] of [[-.639,.113,chrome],[-.659,.091,'#fff6d4'],[-.673,.074,'#fffce8']])b.cyl(0,1.044,z_,a,.029,k,a,14,rot);
  for(const s of sides){
    b.rod([s*.216,1.049,-.455],[s*.36,1.055,-.403],.03,rubber,7);
    stripe(b,[[s*.207,1.049,-.45],[s*.206,1.05,-.516],[s*.348,1.045,-.489]],.008,silver,5);
    b.rod([s*.17,.542,.829],[s*.206,.52,.88],.033,'#ff9932',7);
    b.rod([s*.175,1.052,-.496],[s*.299,1.226,-.517],.012,chrome,5);
    b.ball(s*.30,1.245,-.515,.078,trim,1.17,.766,.312,null,9);
    b.ball(s*.30,1.245,-.505,.067,'#d7ebff',1.17,.766,.312,null,9);
    b.rod([s*.14,.834,.535],[s*.195,.762,.828],.014,silver,6);
    b.rod([s*.08,.254,.175],[s*.153,.011,.225],.014,trim,5);
    b.ball(s*.152,.75,-.571,.044,'#ffe392',1,1.67,.85,null,8);
    b.rod([s*.251,.59,.218],[s*.239,.634,.716],.009,hi);
    b.rod([s*.245,.555,.252],[s*.236,.606,.576],.011,deep);
  }
  b.end();stand(t,x,z,ry,.28,.58);finish();
}

export function bicycle(t,b,x,z,ry,c){
  const finish=streetObject(t,b,x,z,.59,1.78,ry,1.12);
  const {r,ax}=FLEET.bike;
  b.at(x,z,ry).as('flat');
  for(const p of [-ax,ax]){
    rim(b,r,p,r-.024,.024,rubber);rim(b,r,p,r-.049,.011,silver);
    for(let i=0;i<6;i++) {
      const a=i*PI/6,v=Math.cos(a)*.282,u=Math.sin(a)*.282;
      b.rod([0,r+u,p+v],[0,r-u,p-v],.004,chrome,3);
    }
    b.cyl(0,r,p,.033,.13,silver,.033,8,axle);
  }
  const A=[0,r,-ax],B=[0,.292,.041],C=[0,.827,-.173],D=[0,.838,.344],E=[0,r,ax];
  for(const [p,q] of [[A,B],[A,C],[B,C],[B,D],[C,D],[D,E]])b.rod(p,q,.021,c,6);
  b.rod(C,[0,.89,-.199],.023,silver);b.ball(0,.89,-.20,.094,trim,1,.414,1.52,null,9);
  b.rod([-.29,1.028,.32],[.29,1.028,.32],.017,chrome,6);
  b.rod(D,[0,1.028,.32],.019,silver,7);
  for(const s of sides){
    b.rod([s*.185,1.028,.32],[s*.29,1.026,.244],.024,trim,6);
    b.rod([s*.06,r,-ax],[s*.06,.737,-ax],.012,chrome,5);
    b.rod([s*.151,.657,.50],[s*.151,.657,.767],.009,silver,5);
    for(const d of [.50,.767])b.rod([s*.151,.657,d],[s*.178,.904,d],.009,trim,4);
    b.box(s*.16,.79,.631,.015,.054,.288,trim);
    b.box(0,.79,.631+s*.134,.334,.054,.012,trim);
    b.box(s*.11,.292+s*.125,.041,.096,.022,.057,trim);
    b.rod([s*.068,.292,.041],[s*.078,.292+s*.125,.041],.011,silver,4);
  }
  for(let i=0;i<5;i++){
    for(const s of sides){
      b.rod([s*.152,.663,.529+i*.049],[s*.171,.902,.529+i*.049],.004,silver,4);
      b.rod([i*.066-.132,.663,.626+s*.134],[i*.066-.132,.902,.626+s*.134],.004,silver,4);
    }
  }
  for(const s of sides){
    b.rod([s*.174,.9,.49],[s*.174,.9,.781],.009,trim,5);
    b.rod([-.174,.9,.635+s*.145],[.174,.9,.635+s*.145],.009,trim,5);
    b.rod([s*.178,1.05,.324],[s*.254,1.035,.337],.01,silver,5);
    b.rod([s*.068,r,-ax],[s*.072,.723,-ax-.147],.009,trim,4);
    b.rod([s*.065,r,-ax],[s*.072,.723,-ax+.151],.009,trim,4);
    b.rod([.072,.292+.08*s,.041],[.072,r+.034*s,-ax],.01,trim,5);
  }
  b.box(0,.729,-ax-.198,.094,.041,.018,'#fa5043');
  b.rod([0,.503,.835],[0,.503,.892],.047,ink,8);
  b.rod([0,.503,.89],[0,.503,.896],.037,'#fffade',8);
  b.box(0,.657,.631,.307,.022,.27,silver);b.box(0,.737,-ax,.186,.022,.386,trim);
  b.cyl(0,.292,.041,.092,.065,silver,.092,16,axle);
  b.rod([-.045,r,-ax],[-.046,.292,.041],.029,trim,5);
  b.rod([-.02,.288,-.09],[-.172,.011,-.25],.014,trim,5);
  b.end();stand(t,x,z,ry,.19,.566);finish();
}
