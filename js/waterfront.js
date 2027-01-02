// Finishing details on either side of the bridge, shared with 3v3.
import * as T from './vendor/three.module.min.js';
import {art,stamp} from './street-print.js';
import {ac} from './neighborhood.js';
const H=Math.PI/2, pi=Math.PI, both=[-1,1], axial=new T.Euler(H,0,0),
  tide='#26859e', red='#f05335', deck='#915435', ink='#23415e', bright='#ffbf35',
  metal='#697e92', milk='#fff8e3', silver='#d2deea';

export function buoy(b,x,y,z,scale=1){
  const p=i=>[x+.288*scale*Math.cos(i*pi/10),y+.288*scale*Math.sin(i*pi/10),z];
  b.as('flat');
  for(let i=0;i<20;i++)b.rod(p(i),p(i+1),.080*scale,i%5<2?milk:red,8);
  b.rod(p(14),[x-.178*scale,y-.67*scale,z],.012,milk,5);
  b.rod(p(16),[x+.112*scale,y-.596*scale,z],.012,milk,5);
}
export function riverMap(t,b){
  const k=b.mk;
  b.at(-26.6,57.15).as('wood');
  for(const s of both){
    b.box(s*.552,.935,0,.089,1.87,.088,'#995530');
    b.box(s*.552,.128,0,.14,.256,.147,metal);
    b.box(s*.552,1.926,0,.13,.14,.163,deck);
  }
  b.box(0,1.352,0,1.658,1.094,.131,deck);
  b.as('metal').box(0,1.942,0,1.872,.127,.334,'#456550');
  for(const s of both){
    stamp(t,b,'bank'+s,0,1.357,s*.069,1.54,.966,(g,W,h)=>{
      const {line,circle,type,rect}=art(g,W,h,414,252);
      rect('#fbf6e5');rect('#276454',0,0,414,55);
      type('河堤運動公園',milk,151,28,32,249);type('河堤線','#ffdb77',347,27,21,88);
      rect('#a9c678',11,69,392,169,4);
      line('#75c2d5',51,-9,222,162,218,258,193,424,205);
      line('#fff3e0',11,40,71,40,110,92,110,196,131,311,130,367,181,416,179);
      line(ink,14,373,68,373,250);
      for(const [x,z] of [[27,171],[129,92],[155,176],[199,95],[320,98],[277,175],[55,146],[331,190]]){
        circle('#568359',x,z,11);circle('#78a95b',x-4,z-4,9);
      }
      rect('#cb7853',212,114,61,42);line(milk,2,217,120,269,120,269,150,217,150,217,120);line(milk,2,242,120,242,150);
      circle('#fbfff1',53,109,15);circle('#dc4038',53,109,11);
      const mark=(s,x,y,d)=>{rect('#fff7e5ef',x-d*.5,y-15,d,28,6);type(s,ink,x,y,17,d-6);};
      mark('現在位置',95,148,85);mark('河堤球場',241,90,102);
      if(s<0)mark('海邊 →',346,151,74);else mark('← 海邊',346,151,74);
      type('R I V E R',milk,177,216,15,108);
    },219,s<0?pi:0);
    for(const x of [-.752,.752])for(const y of [.912,1.794])b.cyl(x,y,s*.076,.018,.011,metal,.018,6,axial);
  }
  b.end();b.mk=k;
  t.wall(-27.423,57,-25.77,57.3);
}

export function sandShop(t,b){
  const k=b.mk;
  b.as('wood');
  for(const x of [-2.305,2.305])b.box(x,1.537,2.183,.121,1.323,.103,'#705052');
  b.box(0,2.152,2.176,4.731,.145,.108,'#7e5142');
  b.box(0,1.388,2.214,4.54,.043,.127,'#ce8962');
  b.box(0,.857,2.633,5.05,.071,.054,tide);
  for(let i=0;i<16;i++){
    const x=(i-7.5)*.309;
    b.box(x,.437,2.142,.289,.798,.083,i%2?'#afdabc':'#c2e6d0');
    if(i%3===0)b.box(x,.791,2.374,.053,.131,.501,'#99524c');
  }
  for(const s of both){
    stamp(t,b,'iceFlag'+s,s*2.75,1.8,2.636,.478,1.19,(g,W,h)=>{
      const {line,circle,type,rect}=art(g,W,h,120,285);
      rect('#fff9e7');circle(s>0?'#ff7359':'#38b6c2',58,72,54);
      type('冰',milk,59,75,74,106);
      type('夏',ink,59,160,39,61);type('日',ink,59,201,39,61);
      for(let i=0;i<4;i++)line(i%2?'#50cccf':'#197ba6',6,-5,228+i*14,18,239+i*14,45,224+i*14,84,237+i*14,125,223+i*14);
    },188);
    b.box(s*2.75,2.413,2.613,.573,.04,.061,ink);
    for(const a of [-1,1]){
      b.at(s*3.21,a*1.04,s*H);
      b.box(0,1.533,.041,1.54,1.125,.09,milk);
      b.pane(0,1.534,.091,1.38,.981);
      b.box(0,1.535,.124,.058,1.023,.077,tide);
      b.box(0,2.154,.211,1.77,.142,.55,tide);
      b.end();
    }
    t.post(66+s*2.75,-4.9,.148);
  }
  // Coloured syrups, scoops, bowls and a chalkboard behind the counter.
  b.as('flat');
  const palette=['#ef5447','#ffbf37','#71c483','#e979aa','#65b0cf','#ffaa67'];
  for(let i=0;i<6;i++){
    const x=-2.071+i*.185,c=palette[i];
    b.cyl(x,1.552,2.242,.062,.279,c,.067,9);
    b.cyl(x,1.731,2.242,.067,.079,c,.029,9);
    b.cyl(x,1.792,2.242,.034,.052,milk,.034,8);
    b.box(x,1.563,2.307,.086,.093,.013,milk);
    b.box(x,1.554,2.319,.044,.043,.011,c);
  }
  for(let i=0;i<3;i++){
    const x=1.065+i*.411;
    b.cyl(x,1.063,2.412,.059,.179,milk,.152,12);
    b.cyl(x,1.123,2.412,.144,.028,tide,.15,12);
    b.ball(x,1.173,2.412,.157,palette[i],.93,1.02,.92,null,10);
    for(let j=0;j<4;j++){
      b.ball(x+.075*Math.cos(1.6*j),1.28,2.412+.068*Math.sin(1.6*j),.047,milk,1,1,.98,null,6);
    }
    b.rod([x,1.185,2.423],[x+.156,1.466,2.385],.012,milk,5);
    b.box(x+.15,1.442,2.385,.037,.057,.022,red);
  }
  b.box(-.004,1.674,2.323,1.621,.566,.056,'#834c3d');
  stamp(t,b,'ices',-.004,1.675,2.357,1.557,.513,(g,W,h)=>{
    const {rect,type,circle,line}=art(g,W,h,444,135);
    rect('#104554');
    for(let i=0;i<3;i++){
      const x=i*142+76;
      circle(palette[i],x,37,26);line(milk,8,x-28,43,x+28,43);
      type(['草莓牛奶','芒果冰','蜜瓜冰'][i],milk,x,84,22,129);
      type([65,75,60][i],'#ffce62',x,113,18,73);
    }
  },225);
  b.box(-1.57,1.049,2.417,1.042,.139,.227,'#ffd17b');
  for(let i=0;i<4;i++){
    const x=-1.936+i*.25;
    b.cyl(x,1.175,2.417,.101,.105,['#ce6667','#ffcf8c','#ad794c','#dd9350'][i],.098,11);
    b.cyl(x,1.242,2.417,.106,.041,milk,.105,10);
  }
  for(let i=0;i<12;i++)b.cyl(.18,.983+i*.021,2.391,.071,.045,milk,.099,8);
  b.as('metal');
  for(const x of [-1.822,0,1.822]){
    b.cyl(x,2.67,2.392,.131,.137,tide,.045,12);
    b.cyl(x,2.582,2.392,.074,.052,'#ffdb84',.069,10);
    b.rod([x,2.722,2.392],[x,2.821,2.101],.018,ink,5);
  }
  b.at(0,-2.11,pi);t.door(b,0,0,tide);ac(t,b,2.5,.31,.214);b.end();
  b.mk=k;
}


export function lifeguard(t,b){
  const k=b.mk;
  b.as('metal');
  for(const s of both){
    b.box(0,2.099,s*.814,1.784,.081,.082,ink);
    b.box(s*.814,2.099,0,.081,.081,1.716,ink);
    b.box(s*.777,3.186,0,.092,.102,1.709,red);
    for(const d of both){
      b.cyl(.948*s,.074,.948*d,.136,.148,metal,.11,8);
      b.rod([.934*s,.2,.932*d],[-s*.731,1.983,.727*d],.038,silver,6);
    }
    b.rod([s*.302,0,1.522],[s*.302,2.214,.794],.041,metal,6);
    b.rod([s*.302,2.214,.794],[s*.305,2.762,.794],.036,silver,6);
    b.rod([s*.305,2.762,.794],[s*.712,2.762,.794],.036,milk,6);
    b.box(s*.318,1.784,-.776,.038,.293,.056,ink);
    b.box(s*.946,3.713,0,.104,.113,2.16,'#c8382b');
    b.box(0,3.713,s*1.02,2.103,.123,.071,bright);
    b.box(0,2.638,s*.731,1.467,.387,.044,'#fbe2c4');
    stamp(t,b,'rescue',s*.824,2.717,0,1.519,.748,(g,W,h)=>{
      const {rect,type}=art(g,W,h,360,157);
      rect('#fff6de');rect(red,0,0,360,8);rect(red,0,146,360,9);
      rect(red,33,63,79,23);rect(red,61,36,23,78);
      type('救生站',red,231,57,58,194);type('LIFEGUARD',ink,231,109,31,199);
    },205,s*H);
  }
  // Open front for ladder access
  for(let i=1;i<8;i++)b.box(0,.279*i,1.522-.092*i,.65,.066,.146,i===7?bright:milk);
  b.box(0,.68,-.839,1.354,.12,.132,red);
  b.box(0,1.793,-.838,1.4,.138,.142,red);
  buoy(b,0,2.717,-.879);
  b.as('metal');
  b.cyl(.708,4.094,-.434,.028,1.541,ink,.028,7);
  b.box(.401,4.642,-.438,.582,.312,.027,'#ffc22f');
  b.box(.401,4.789,-.438,.582,.142,.04,red);
  b.cyl(-.651,3.969,.731,.046,.412,metal,.046,8);
  b.rod([-.655,4.071,.731],[-.95,4.006,.876],.061,milk,12,.135);
  b.rod([-.946,4.008,.873],[-.965,4.003,.88],.117,ink,12);
  b.mk=k;
  t.wall(78.624,24.898,79.376,25.559);
}

export function dinghy(b){
  const k=b.mk;b.as('wood');
  const points=[
    [-1.96,.434,.538],[-1.771,.636,.567],[-1.06,.762,.591],[.39,.79,.589],[1.08,.655,.63],[1.712,.323,.692],[2.067,.023,.758]
  ];
  for(let i=1;i<points.length;i++){
    const [a,x,y]=points[i-1],[c,X,Y]=points[i];
    for(const s of both){
      const A=[x*s,y,a],B=[X*s,Y,c];
      const L=[x*s*.721,.05,a],R=[X*s*.721,.05,c];
      const stripe=A=>[A[0]*.926,A[1]*.768,A[2]];
      const qa=stripe(A),qb=stripe(B);
      for(const [p,q,r,d,col] of [[A,B,qb,qa,milk],[qa,qb,R,L,tide]]){
        b.quad(s>0?[p,q,r,d]:[d,r,q,p],col,[s*.895,-.36,.17]);
      }
      b.quad(s>0?[L,R,B,A]:[A,B,R,L],'#8fd6d5',[-s*.911,.403,-.1]);
      b.rod(A,B,.044,'#b66743',6);b.rod(qa,qb,.016,ink,5);
      if(i<points.length-1)b.rod(R,B,.024,'#c89665',5);
    }
    const p=(s,x,y,z)=>[x*s*.74,y,z];
    b.quad([p(-1,x,.076,a),p(-1,X,.076,c),p(1,X,.076,c),p(1,x,.076,a)],'#73a9ad',[0,1,0]);
  }
  b.quad([[-.433,.542,-1.968],[.433,.542,-1.968],[.311,.051,-1.968],[-.311,.051,-1.968]],'#54afbd',[0,0,-1]);
  b.box(0,.509,-1.97,.91,.067,.039,milk);
  for(let i=0;i<5;i++)b.box((i-2)*.172,.134,-.167,.15,.065,2.64,i%2?'#e5be84':'#c99367');
  for(const z of [-.908,.59])b.box(0,.516,z,1.357,.076,.312,'#eba666');
  for(const s of both){
    b.rod([s*.512,.592,-1.39],[s*.244,.598,1.215],.037,deck,6);
    b.box(s*.229,.608,1.16,.214,.084,.549,'#cd7e42',s*-.105);
  }
  b.as('flat');
  for(let i=0;i<4;i++){
    const m=new T.Matrix4().makeRotationX(H).setPosition(.08,.205+i*.047,-.149);
    const g=new T.TorusGeometry(.211,.027,5,14);
    b.add(g,m,i%2?milk:'#d8b177');g.dispose();
  }
  b.mk=k;
}

export function lounger(b,x,z,c){
  const k=b.mk;
  b.at(x,z).as('metal');
  b.cyl(0,.056,0,.262,.106,'#d8c89e',.184,11);
  b.cyl(0,2.493,0,.086,.117,milk,.054,9);
  for(let i=0;i<8;i++){
    const a=i*pi*.25,ex=Math.cos(a)*1.245,ez=Math.sin(a)*1.245;
    b.rod([0,2.441,0],[ex,1.984,ez],.015,metal,4);
    b.rod([0,1.837,0],[ex*.482,2.211,ez*.482],.012,milk,4);
    const X=Math.cos(a+.785398)*1.25,Z=Math.sin(a+.785398)*1.25;
    const q=[[ex,1.873,ez],[X,1.873,Z],[X,2.005,Z],[ex,2.005,ez]];
    b.quad(q.reverse(),i%2?milk:c,[ex,0,ez]);
    b.quad([[ex,1.997,ez],[X,1.997,Z],[0,2.481,0],[0,2.481,0]],i%2?milk:c,[-ex*.28,-.936,-ez*.28]);
  }
  b.as('wood');
  for(const s of both){
    b.box(.9+s*.329,.211,.3,.052,.077,1.84,'#bd8053');
    b.rod([.9+s*.328,.225,-.234],[.9+s*.328,.499,-.639],.03,deck,7);
  }
  b.add(new T.BoxGeometry(.615,.06,.473),new T.Matrix4().makeRotationX(.575).setPosition(.9,.362,-.434),milk);
  b.as('flat');
  for(let i=0;i<6;i++)b.box(.634+i*.103,.24,.47,.049,.011,1.28,c);
  b.rbox(.901,.491,-.551,.469,.095,.191,.045,c,new T.Euler(.505,0,0));
  b.end();b.mk=k;
}


export function rooftop(t,b){
  const k=b.mk;
  b.at(227.5,-10.7).as('metal');
  b.box(0,3.035,-2.791,6.658,.193,5.781,metal);
  b.box(0,.177,-2.794,6.466,.332,5.658,'#aca796');
  b.box(0,2.927,.408,3.45,.099,.956,'#6d8ea5');
  b.box(0,2.852,.721,3.311,.063,.114,'#8cb6c5');
  for(const s of both){
    b.rod([s*1.568,2.605,.061],[s*1.568,2.917,.688],.031,ink,6);
    b.box(s*.714,1.138,.061,.119,2.31,.109,metal);
    for(let i=0;i<5;i++)b.box(s*3.232,1.85+i*.076,-2.763,.089,.065,2.715,metal);
    b.box(s*3.223,1.69,-2.763,.059,.132,2.736,silver);
    b.cyl(s*3.253,1.417,-.477,.084,2.849,metal,.084,10);
  }
  b.box(.931,1.19,.085,.133,.348,.136,ink);
  b.cyl(.931,1.151,.168,.043,.031,bright,.043,10,axial);
  b.box(.931,1.302,.16,.099,.068,.023,red);
  b.box(0,.039,.306,1.72,.069,.619,metal);
  for(let i=0;i<5;i++)b.box(0,.076,.131+i*.09,1.579,.011,.033,silver);
  // Tank inspection ladder, ribs, hatch and return pipes.
  for(const x of [2.178,2.744]){
    b.cyl(x,1.912,.291,.035,3.812,ink,.035,8);
    b.rod([x,3.816,.294],[x,3.816,-.586],.036,ink,8);
    b.rod([x,3.816,-.584],[x,3.059,-.584],.036,ink,8);
    for(const y of [.367,1.786,2.782])b.rod([x,y,.018],[x,y,.291],.026,metal,6);
  }
  for(let i=0;i<11;i++)b.box(2.462,.283+i*.287,.293,.582,.041,.083,silver);
  t.wall(229.59,-10.669,230.31,-10.312);
  b.box(1.5,3.16,-3.3,2.68,.29,2.684,'#667c99');
  for(const y of [3.389,3.866,4.512,5.026,5.493])b.cyl(1.5,y,-3.3,1.335,.038,tide,1.335,26);
  b.cyl(1.5,5.88,-3.3,.466,.223,metal,.466,14);
  b.cyl(1.5,6.044,-3.3,.54,.136,silver,.54,16);
  b.rod([.337,3.727,-2.888],[-1.694,3.727,-2.888],.087,silver,9);
  b.rod([-1.694,3.727,-2.888],[-1.694,3.012,-2.888],.087,silver,9);
  b.box(-2.65,1.719,.101,.65,.676,.199,'#9db2bf');
  for(let i=0;i<7;i++)b.box(-2.645,1.522+i*.053,.204,.441,.029,.016,ink);
  b.end();
  for(const x of [236.5,240.1]){
    b.at(x,-16.4).as('metal');
    b.box(0,.093,0,2.497,.18,1.492,metal);
    b.box(0,1.289,0,2.479,.123,1.495,silver);
    for(const s of both){
      for(let i=0;i<10;i++)b.box(1.213*s,.346+i*.081,0,.038,.038,1.054,metal);
      b.at(.57*s,.641,0,.215);
      b.M=b.M.clone().scale(new T.Vector3(1.665,1.637,1.014));
      ac(t,b,0,0,0);b.end();
      b.cyl(.559*s,1.38,0,.443,.077,metal,.443,16);
      b.cyl(.559*s,1.423,0,.404,.014,ink,.404,16);
      for(let j=0;j<8;j++)b.box(.559*s,1.436,0,.775,.017,.024,silver,j*pi/8);
    }
    b.end();
  }
  b.as('metal');
  b.box(238.3,.147,-16.718,1.391,.27,.433,metal);
  t.wall(237.61,-16.951,238.96,-16.517);
  for(const z of [-14,-6,2,10])for(const s of both){
    b.box(255+s*.827,.566,z,.125,.135,4.644,'#794638');
    b.box(255,.569,z+s*2.268,1.649,.135,.125,'#e9b872');
    for(let i=-2;i<=2;i++)b.box(255+s*.812,.29,z+i*1.088,.075,.594,.079,'#83492e');
  }
  b.mk=k;
}

export function slide(t,b){
  const k=b.mk;
  b.at(-43.5,35.5).as('metal');
  for(const s of both){
    for(const a of both){
      b.cyl(s*.6,.137,a*.6,.105,.272,tide,.1,8);
      for(const y of [1.423,2.342])b.cyl(s*.6,y,a*.6,.083,.084,bright,.083,8);
    }
    b.box(s*.586,2.037,0,.085,.093,1.263,red);
    for(let i=0;i<5;i++)b.box(s*.59,1.773,-.439+i*.218,.051,.512,.033,i%2?red:bright);
    b.rod([s*.431,1.692,.611],[s*.431,.281,3.54],.069,'#ffbf35',9);
    b.rod([s*.431,.281,3.54],[s*.431,.219,3.871],.066,'#ffbf35',8);
    b.rod([s*.306,1.612,-.623],[s*.306,.008,-1.31],.053,metal,8);
    b.rod([s*.306,1.579,-.63],[s*.306,2.018,-.63],.041,tide,7);
    b.rod([s*.306,2.02,-.63],[s*.596,2.02,-.63],.042,tide,7);
  }
  for(let i=1;i<=6;i++)b.box(0,i*.237,-1.306+i*.102,.623,.062,.134,i%2?bright:red);
  b.box(0,.163,3.73,.85,.072,.311,'#a0dcda');
  b.cyl(0,3.081,0,.092,.13,bright,.092,10);
  b.end();
  t.wall(-43.889,34.143,-43.106,34.999);
  b.at(-39.8,29,H);
  for(const s of both){
    b.box(s*1.7,.898,0,.057,.07,.924,bright);
    for(const a of both){
      const x=s*.75+a*.22;
      b.cyl(s*1.698,.09,a*.674,.084,.156,metal,.072,7);
      b.cyl(x,.829,0,.027,.599,tide,.027,6);
      b.cyl(x,2.267,0,.046,.136,ink,.046,7);
    }
    b.box(s*.75,.454,0,.478,.058,.168,tide);
  }
  b.end();b.mk=k;
}


// Static nets are removed as a unit in street matches. No free-standing
// decals can be left behind when the match installs its animated net.
export function practiceNet(b,c,h,key){
  const pad=key==='beach'?'#227fb7':key==='park'?'#158071':key==='roof'?'#445daa':'#e95739';
  b.at(c.x,c.z);
  for(const s of both){
    const x=s*5.35;
    b.as('metal').cyl(x,1.27,0,.053,2.54,silver,.048,10);
    b.cyl(x,.044,0,.165,.088,ink,.165,10);
    b.as('flat').cyl(x,.826,0,.112,1.58,pad,.112,12);
    for(const y of [.176,.625,1.431,1.573]){
      b.cyl(x,y,0,.116,.041,milk,.116,12);
      b.box(x+s*.115,y,.004,.022,.057,.071,ink);
    }
    b.cyl(x,2.525,0,.067,.08,pad,.067,8);
    for(const y of [h-.033,h-.969]){
      b.as('metal').rod([x,y,0],[s*4.68,y,0],.012,ink,6);
      b.cyl(x,y,0,.068,.068,metal,.068,8);
      b.box(x+s*.075,y,0,.077,.14,.083,ink);
    }
    b.rod([x,h-.034,0],[x,h-.614,.086],.009,milk,5);
    b.as('flat').box(4.5*s,h-.5,0,.053,1,.024,milk);
    b.cyl(4.521*s,h-.11,.016,.013,1.807,red,.013,6);
    for(let i=0;i<4;i++)b.cyl(4.521*s,h+.042+i*.2,.016,.014,.10,milk,.014,6);
    b.box(4.75*s,h-.5,0,.023,.99,.023,ink);
  }
  // Flat two-sided warp threads. The horizontal cords carry the
  // thickness at grazing angles without six cube faces per knot.
  const cord='#2c3b55';
  for(let i=1;i<95;i++){
    const x=-4.75+i*.1,y=h-.951,u=h-.065;
    b.quad([[x-.004,y,0],[x+.004,y,0],[x+.004,u,0],[x-.004,u,0]],cord,[0,0,1]);
    b.quad([[x+.004,y,0],[x-.004,y,0],[x-.004,u,0],[x+.004,u,0]],cord,[0,0,-1]);
  }
  for(let i=1;i<10;i++)b.box(0,h-i*.1,0,9.5,.008,.009,cord);
  for(const [a,d] of [[.035,.07],[.975,.05]]){
    b.box(0,h-a,0,9.51,d,.024,milk);
    b.box(0,h-a-d*.46,0,9.518,.008,.027,'#a6b7ca');
  }
  b.end();
}
