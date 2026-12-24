// Solves the grip for a forearm pass: the right hand is a fist, the left hand is wrapped round it, both thumbs lie side by side on top and point ahead.
// usage: node clasp.mjs [seed] [rounds]  -> prints the solution and what still touches; writes /tmp/hand/clasp.json
import * as T from './two.mjs'; import * as H from '../../js/hand.js'; import { pose, pen } from './pen.mjs'; import fs from 'fs';
const D=T.D2, hyp=Math.hypot, FI=H.FI, TH=H.TH, W0=T.W0, M=T.M; let sd=+(process.argv[2]||7); const rnd=()=>{ sd=(sd*1664525+1013904223)>>>0; return sd/4294967296; };
const A_=[87,113,-1], B_=[84,113,0], C_=[82,112,1], D_=[83,111,4];
// variables
const NAMES=['sL','uL','dL','yawL','pitL','rolL','yawR','rolR','pitR','k1','j1','k2','j2','k3','j3','k4','j4','LtR','LtD','LtM','LtI','RtR','RtD','RtM','RtI','p1','q1','p2','q2','p3','q3','p4','q4'];
const V0=[ .052, -.004, .004, -26, 0, 6, 4, 0, 12, 80,62, 82,64, 82,64, 80,62, 22,8,6,4, 22,8,6,4, 87,113, 84,113, 82,112, 83,111 ];
const LIM=[[.036,.075],[-.02,.02],[-.02,.03],[-45,5],[-12,12],[-25,30],[-10,20],[-25,25],[-6,34],[55,95],[35,100],[55,95],[35,100],[55,95],[35,100],[55,95],[35,100],[-10,46],[-10,50],[-6,40],[-10,40],[-10,46],[-10,50],[-6,40],[-10,40],[62,92],[70,115],[62,92],[70,115],[62,92],[70,115],[62,92],[70,115]];
export const unpack=v=>{ const o=Object.fromEntries(NAMES.map((n,i)=>[n,v[i]]));
  const L={ g:[[o.k1,o.j1,0],[o.k2,o.j2,0],[o.k3,o.j3,0],[o.k4,o.j4,0]].map(q=>q.map(x=>x*D)).concat([[o.LtM*D,o.LtI*D]]), r:o.LtR*D, d:o.LtD*D }, R={ g:[[o.p1,o.q1,A_[2]],[o.p2,o.q2,B_[2]],[o.p3,o.q3,C_[2]],[o.p4,o.q4,D_[2]]].map(q=>q.map(x=>x*D)).concat([[o.RtM*D,o.RtI*D]]), r:o.RtR*D, d:o.RtD*D };
  const hl=T.hand(1,[o.sL/2,o.uL/2,o.dL/2],o.yawL*D,o.pitL*D,o.rolL*D), hr=T.hand(-1,[-o.sL/2,-o.uL/2,-o.dL/2],o.yawR*D,o.pitR*D,o.rolR*D); return { o, L, R, hl, hr }; };
// sample points of the skin: every point of fingers and thumb, a third of the palm
const IDX=M.P.map((_,i)=>i).filter(i=>M.T[i]!==6&&(M.T[i]!==0||i%3===0));
const PALM=M.P.map((p,i)=>i).filter(i=>M.T[i]===0&&M.P[i][1]<W0[1]-.007&&Math.abs(M.P[i][0]-(W0[0]+.046))<.016&&Math.abs(M.P[i][2]-.002)<.016);
const HEEL=[W0[0]+.014,W0[1]-.011,W0[2]];
const tipPad=(s,i)=>H.place(i,[FI[i].L[2]-.011,-FI[i].r[3]*.9,0],s.g[i]), midPad=(s,i)=>H.place(i,[(FI[i].L[0]+FI[i].L[1])/2,-FI[i].r[1]*.9,0],s.g[i]);
const th=(s,u)=>H.place(4,[u,0,0],s.g[4],s.r,s.d);
// See-through holes: both hands drawn into a small grid from three sides; empty cells that the outside cannot reach are holes (a ring of finger and thumb with nothing in it).
const TRI=M.I, NT=TRI.length/3, CELL=.0025, GW=72, GH=72; const grid=new Uint8Array(GW*GH), stack=new Int32Array(GW*GH);
function holes(WL,WR,ax,ay){ grid.fill(0); let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; const px=p=>p[0]*ax[0]+p[1]*ax[1]+p[2]*ax[2], py=p=>p[0]*ay[0]+p[1]*ay[1]+p[2]*ay[2];
  const XY=[WL,WR].map(W=>{ const a=new Float32Array(W.length*2); for(let i=0;i<W.length;i++){ const x=px(W[i]), y=py(W[i]); a[2*i]=x; a[2*i+1]=y; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; } return a; });
  const ox=(x0+x1)/2-GW*CELL/2, oy=(y0+y1)/2-GH*CELL/2;
  for(const A of XY) for(let t=0;t<NT;t++){ const i=TRI[3*t]*2,j=TRI[3*t+1]*2,k=TRI[3*t+2]*2, ax_=(A[i]-ox)/CELL, ay_=(A[i+1]-oy)/CELL, bx=(A[j]-ox)/CELL, by=(A[j+1]-oy)/CELL, cx=(A[k]-ox)/CELL, cy=(A[k+1]-oy)/CELL;
    const mx0=Math.max(0,Math.floor(Math.min(ax_,bx,cx)-.5)), mx1=Math.min(GW-1,Math.ceil(Math.max(ax_,bx,cx)-.5)), my0=Math.max(0,Math.floor(Math.min(ay_,by,cy)-.5)), my1=Math.min(GH-1,Math.ceil(Math.max(ay_,by,cy)-.5)); const d=(bx-ax_)*(cy-ay_)-(by-ay_)*(cx-ax_); if(Math.abs(d)<1e-9) continue;
    for(let y=my0;y<=my1;y++) for(let x=mx0;x<=mx1;x++){ const qx=x+.5,qy=y+.5, w0=((bx-qx)*(cy-qy)-(by-qy)*(cx-qx))/d, w1=((cx-qx)*(ay_-qy)-(cy-qy)*(ax_-qx))/d, w2=1-w0-w1; if(w0>=-.12&&w1>=-.12&&w2>=-.12) grid[y*GW+x]=1; } }
  // flood the outside
  let n=0; const push=i=>{ if(grid[i]===0){ grid[i]=2; stack[n++]=i; } }; for(let x=0;x<GW;x++){ push(x); push((GH-1)*GW+x); } for(let y=0;y<GH;y++){ push(y*GW); push(y*GW+GW-1); }
  while(n){ const i=stack[--n], x=i%GW, y=(i/GW)|0; if(x>0) push(i-1); if(x<GW-1) push(i+1); if(y>0) push(i-GW); if(y<GH-1) push(i+GW); }
  let h=0; for(let i=0;i<GW*GH;i++) if(grid[i]===0) h++; return h; }
const R2=Math.SQRT1_2;
export function cost(v,note){ const { o, L, R, hl, hr }=unpack(v), SL=T.solid(L), SR=T.solid(R); let c=0, deep=0; const PL=pose(L.g,L.r,L.d,true), PR=pose(R.g,R.r,R.d,true);
  // Keep the curled index finger clear of the base of its own thumb.
  const [self, depth] = pen(R.g, R.r, R.d, [1,5], {palm:true});
  c += self * 3e6 + depth ** 2 * 4e6;
  const WL=PL.map(p=>hl.to(p)), WR=PR.map(p=>hr.to(p));
  for(const i of IDX){ let e=SR(hr.from(WL[i]))[0]; if(e<-.0003){ c+=(e+.0003)**2*3e6; if(-e>deep) deep=-e; } e=SL(hl.from(WR[i]))[0]; if(e<-.0003){ c+=(e+.0003)**2*3e6; if(-e>deep) deep=-e; } }
  // the left palm lies on the fist, the left finger pads on its far side
  let pc=0; for(const i of PALM){ const e=SR(hr.from(WL[i]))[0]; pc+=Math.max(0,e-.0015)**2; } c+=pc/PALM.length*8e5;
  let tc=0; for(let i=0;i<4;i++){ const e=SR(hr.from(hl.to(tipPad(L,i))))[0], m=SR(hr.from(hl.to(midPad(L,i))))[0]; tc+=Math.max(0,e-.0015)**2+.5*Math.max(0,m-.003)**2; } c+=tc*2.5e5;
  // thumbs: side by side, pointing ahead, ends level
  const a0=hl.to(th(L,TH.L[0])), a1=hl.to(th(L,TH.L[1])), a2=hl.to(th(L,TH.L[2]-.008)), b0=hr.to(th(R,TH.L[0])), b1=hr.to(th(R,TH.L[1])), b2=hr.to(th(R,TH.L[2]-.008));
  const dist=(p,q)=>hyp(p[0]-q[0],p[1]-q[1],p[2]-q[2]), dir=(p,q)=>{ const l=dist(p,q); return [(q[0]-p[0])/l,(q[1]-p[1])/l,(q[2]-p[2])/l]; };
  c+=((dist(a2,b2)-.0165)**2+(dist(a1,b1)-.0180)**2)*6e4+(dist(a0,b0)-.0215)**2*1.5e4; const da=dir(a0,a2), db=dir(b0,b2); c+=(1-(da[0]*db[0]+da[1]*db[1]+da[2]*db[2]))*70+(da[0]**2+db[0]**2)*2.5+Math.max(0,.82-da[2])**2*6+Math.max(0,.82-db[2])**2*6+((a2[2]-b2[2])**2+(a2[1]-b2[1])**2)*3e4+((a2[0]+b2[0])**2)*2e4;
  // no see-through ring anywhere: from above, from the front, from above-front and from above-behind
  const hT=holes(WL,WR,[1,0,0],[0,0,1]), hF=holes(WL,WR,[1,0,0],[0,1,0]), hD=holes(WL,WR,[1,0,0],[0,R2,-R2]), hB=holes(WL,WR,[1,0,0],[0,R2,R2]); c+=(hT+hD)*.9+(hF+hB)*.6;
  // the thumbs do not reach past the front of the fist, and the fist keeps its fingers folded alike
  let front=-9; for(let i=0;i<WL.length;i+=2){ if(M.T[i]!==5&&M.T[i]!==6){ if(WL[i][2]>front) front=WL[i][2]; if(WR[i][2]>front) front=WR[i][2]; } } const over=Math.max(0,Math.max(a2[2],b2[2])+.008-front); c+=over*over*4e4;
  c+=((o.p1-o.p2)**2+(o.p2-o.p3)**2+(o.p3-o.p4)**2+(o.q1-o.q2)**2+(o.q2-o.q3)**2+(o.q3-o.q4)**2)*2e-4+((o.p1-86)**2+(o.q1-110)**2)*3e-5;
  // the wrists: each forearm comes in from its own shoulder (20 degrees inward) and the whole grip is pressed down 26 degrees; no hand may stand more than about 36 degrees off its forearm
  const AP=26*D, CV=20*D, faL=[-Math.sin(CV)*Math.cos(AP),Math.sin(AP),Math.cos(CV)*Math.cos(AP)], faR=[Math.sin(CV)*Math.cos(AP),Math.sin(AP),Math.cos(CV)*Math.cos(AP)], ang=(u,w)=>Math.acos(Math.max(-1,Math.min(1,u[0]*w[0]+u[1]*w[1]+u[2]*w[2])))/D, bL=ang(hl.F,faL), bR=ang(hr.F,faR); c+=(Math.max(0,bL-36)**2+Math.max(0,bR-36)**2)*.12;
  // the heels of the hands meet, the wrists are level
  const hd=dist(hl.to(HEEL),hr.to(HEEL)); c+=Math.max(0,hd-.030)**2*1.2e5+(o.uL**2+o.dL**2)*250;
  // nothing strained
  c+=((o.yawL+22)/30)**2*.02+(o.pitL/10)**2*.02+(o.rolL/20)**2*.02+(o.yawR/12)**2*.02+(o.rolR/20)**2*.02+((o.pitR-o.pitL-8)/25)**2*.02+((o.LtM-6)/20)**2*.01+((o.LtI-4)/20)**2*.01+((o.RtM-6)/20)**2*.01+((o.RtI-4)/20)**2*.01; for(const k of ['k1','k2','k3','k4']) c+=((o[k]-80)/25)**2*.004; c+=((o.j1-o.j2)**2+(o.j2-o.j3)**2+(o.j3-o.j4)**2+(o.k1-o.k2)**2+(o.k2-o.k3)**2+(o.k3-o.k4)**2)*4e-5;
  if(note) Object.assign(note,{ deep:+(deep*1000).toFixed(2), palmGap:+(Math.sqrt(pc/PALM.length)*1000).toFixed(1), tips:[0,1,2,3].map(i=>+(SR(hr.from(hl.to(tipPad(L,i))))[0]*1000).toFixed(1)), holes:[hT,hF,hD,hB], bend:[+bL.toFixed(1),+bR.toFixed(1)], over:+(over*1000).toFixed(1), thumbTips:+(dist(a2,b2)*1000).toFixed(1), thumbMid:+(dist(a1,b1)*1000).toFixed(1), heels:+(hd*1000).toFixed(1), dirL:da.map(x=>+x.toFixed(2)), dirR:db.map(x=>+x.toFixed(2)) });
  return c; }
if(process.argv[1].endsWith('clasp2.mjs')){ const rounds=+(process.argv[3]||3); let best=null,bc=1e9; for(let n=0;n<rounds;n++){ let warm=process.argv[4]==='warm'?JSON.parse(fs.readFileSync(process.env.WARM||'/tmp/hand/clasp.json')).v:null; if(warm&&warm.length===24) warm=[...warm.slice(0,8),0,...warm.slice(8)]; if(warm&&warm.length===25) warm=[...warm,87,113,84,113,82,112,83,111]; let v=(warm||V0).map((x,i)=>n===0?x:Math.max(LIM[i][0],Math.min(LIM[i][1],x+(rnd()-.5)*.12*(LIM[i][1]-LIM[i][0])))), c=cost(v), st=warm?.10:.25; const t0=Date.now();
    while(st>.004){ let ok=false; for(let k=0;k<40;k++){ const w=v.map((x,i)=>rnd()<.22?Math.max(LIM[i][0],Math.min(LIM[i][1],x+(rnd()-.5)*st*(LIM[i][1]-LIM[i][0]))):x), e=cost(w); if(e<c-1e-9){ v=w; c=e; ok=true; } } if(!ok) st*=.72; }
    console.log('round',n,'cost',c.toFixed(3),((Date.now()-t0)/1000).toFixed(0)+'s'); if(c<bc){ bc=c; best=v; } }
  const note={}; cost(best,note); const { o, L, R, hl, hr }=unpack(best); console.log(JSON.stringify(note)); console.log(NAMES.map((n,i)=>n+' '+(+best[i].toFixed(i<3?4:1))).join('  '));
  console.log('full mesh:',JSON.stringify(T.between(L,hl,R,hr,1)));
  fs.writeFileSync(process.env.OUTJ||'/tmp/hand/clasp2.json',JSON.stringify({ v:best, o, FL:hl.F, PL:hl.P, FR:hr.F, PR:hr.P, note })); }
