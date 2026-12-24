// Solves the grip for a forearm pass: the right hand is a fist, the left hand is wrapped round it, both thumbs lie side by side on top and point ahead.
// usage: node clasp.mjs [seed] [rounds]  -> prints the solution and what still touches; writes /tmp/hand/clasp.json
import * as T from '/tmp/hand/two.mjs'; import * as H from '/home/claude/volley/game/js/hand.js'; import { pose } from '/tmp/hand/pen.mjs'; import fs from 'fs';
const D=T.D2, hyp=Math.hypot, FI=H.FI, TH=H.TH, W0=T.W0, M=T.M; let sd=+(process.argv[2]||7); const rnd=()=>{ sd=(sd*1664525+1013904223)>>>0; return sd/4294967296; };
const A_=[87,113,-1], B_=[84,113,0], C_=[82,112,1], D_=[83,111,4];
// variables
const NAMES=['sL','uL','dL','yawL','pitL','rolL','yawR','rolR','pitR','k1','j1','k2','j2','k3','j3','k4','j4','LtR','LtD','LtM','LtI','RtR','RtD','RtM','RtI'];
const V0=[ .052, -.004, .004, -26, 0, 6, 4, 0, 12, 80,62, 82,64, 82,64, 80,62, 22,8,6,4, 22,8,6,4 ];
const LIM=[[.036,.075],[-.02,.02],[-.02,.03],[-45,5],[-12,12],[-25,30],[-10,20],[-25,25],[-6,34],[55,95],[35,100],[55,95],[35,100],[55,95],[35,100],[55,95],[35,100],[-10,46],[-10,50],[-6,40],[-10,40],[-10,46],[-10,50],[-6,40],[-10,40]];
export const unpack=v=>{ const o=Object.fromEntries(NAMES.map((n,i)=>[n,v[i]]));
  const L={ g:[[o.k1,o.j1,0],[o.k2,o.j2,0],[o.k3,o.j3,0],[o.k4,o.j4,0]].map(q=>q.map(x=>x*D)).concat([[o.LtM*D,o.LtI*D]]), r:o.LtR*D, d:o.LtD*D }, R={ g:[A_,B_,C_,D_].map(q=>q.map(x=>x*D)).concat([[o.RtM*D,o.RtI*D]]), r:o.RtR*D, d:o.RtD*D };
  const hl=T.hand(1,[o.sL/2,o.uL/2,o.dL/2],o.yawL*D,o.pitL*D,o.rolL*D), hr=T.hand(-1,[-o.sL/2,-o.uL/2,-o.dL/2],o.yawR*D,o.pitR*D,o.rolR*D); return { o, L, R, hl, hr }; };
// sample points of the skin: every point of fingers and thumb, a third of the palm
const IDX=M.P.map((_,i)=>i).filter(i=>M.T[i]!==6&&(M.T[i]!==0||i%3===0));
const PALM=M.P.map((p,i)=>i).filter(i=>M.T[i]===0&&M.P[i][1]<W0[1]-.007&&Math.abs(M.P[i][0]-(W0[0]+.046))<.016&&Math.abs(M.P[i][2]-.002)<.016);
const HEEL=[W0[0]+.014,W0[1]-.011,W0[2]];
const tipPad=(s,i)=>H.place(i,[FI[i].L[2]-.011,-FI[i].r[3]*.9,0],s.g[i]), midPad=(s,i)=>H.place(i,[(FI[i].L[0]+FI[i].L[1])/2,-FI[i].r[1]*.9,0],s.g[i]);
const th=(s,u)=>H.place(4,[u,0,0],s.g[4],s.r,s.d);
export function cost(v,note){ const { o, L, R, hl, hr }=unpack(v), SL=T.solid(L), SR=T.solid(R); let c=0, deep=0; const PL=pose(L.g,L.r,L.d,true), PR=pose(R.g,R.r,R.d,true);
  const WL=PL.map(p=>hl.to(p)), WR=PR.map(p=>hr.to(p));
  for(const i of IDX){ let e=SR(hr.from(WL[i]))[0]; if(e<-.0003){ c+=(e+.0003)**2*3e6; if(-e>deep) deep=-e; } e=SL(hl.from(WR[i]))[0]; if(e<-.0003){ c+=(e+.0003)**2*3e6; if(-e>deep) deep=-e; } }
  // the left palm lies on the fist, the left finger pads on its far side
  let pc=0; for(const i of PALM){ const e=SR(hr.from(WL[i]))[0]; pc+=Math.max(0,e-.0015)**2; } c+=pc/PALM.length*8e5;
  let tc=0; for(let i=0;i<4;i++){ const e=SR(hr.from(hl.to(tipPad(L,i))))[0], m=SR(hr.from(hl.to(midPad(L,i))))[0]; tc+=Math.max(0,e-.0015)**2+.5*Math.max(0,m-.003)**2; } c+=tc*2.5e5;
  // thumbs: side by side, pointing ahead, ends level
  const a0=hl.to(th(L,TH.L[0])), a1=hl.to(th(L,TH.L[1])), a2=hl.to(th(L,TH.L[2]-.008)), b0=hr.to(th(R,TH.L[0])), b1=hr.to(th(R,TH.L[1])), b2=hr.to(th(R,TH.L[2]-.008));
  const dist=(p,q)=>hyp(p[0]-q[0],p[1]-q[1],p[2]-q[2]), dir=(p,q)=>{ const l=dist(p,q); return [(q[0]-p[0])/l,(q[1]-p[1])/l,(q[2]-p[2])/l]; };
  c+=((dist(a2,b2)-.0165)**2+(dist(a1,b1)-.0180)**2)*6e4+(dist(a0,b0)-.0215)**2*1.5e4; const da=dir(a0,a2), db=dir(b0,b2); c+=(1-(da[0]*db[0]+da[1]*db[1]+da[2]*db[2]))*14+(da[0]**2+db[0]**2)*2.5+Math.max(0,.82-da[2])**2*6+Math.max(0,.82-db[2])**2*6+((a2[2]-b2[2])**2+(a2[1]-b2[1])**2)*3e4+((a2[0]+b2[0])**2)*2e4;
  // the heels of the hands meet, the wrists are level
  const hd=dist(hl.to(HEEL),hr.to(HEEL)); c+=Math.max(0,hd-.012)**2*1.2e5+(o.uL**2+o.dL**2)*250;
  // nothing strained
  c+=((o.yawL+22)/30)**2*.02+(o.pitL/10)**2*.02+(o.rolL/20)**2*.02+(o.yawR/12)**2*.02+(o.rolR/20)**2*.02+((o.pitR-o.pitL-8)/25)**2*.02+((o.LtM-6)/20)**2*.01+((o.LtI-4)/20)**2*.01+((o.RtM-6)/20)**2*.01+((o.RtI-4)/20)**2*.01; for(const k of ['k1','k2','k3','k4']) c+=((o[k]-80)/25)**2*.004; c+=((o.j1-o.j2)**2+(o.j2-o.j3)**2+(o.j3-o.j4)**2+(o.k1-o.k2)**2+(o.k2-o.k3)**2+(o.k3-o.k4)**2)*4e-5;
  if(note) Object.assign(note,{ deep:+(deep*1000).toFixed(2), palmGap:+(Math.sqrt(pc/PALM.length)*1000).toFixed(1), tips:[0,1,2,3].map(i=>+(SR(hr.from(hl.to(tipPad(L,i))))[0]*1000).toFixed(1)), thumbTips:+(dist(a2,b2)*1000).toFixed(1), thumbMid:+(dist(a1,b1)*1000).toFixed(1), heels:+(hd*1000).toFixed(1), dirL:da.map(x=>+x.toFixed(2)), dirR:db.map(x=>+x.toFixed(2)) });
  return c; }
if(process.argv[1].endsWith('clasp.mjs')){ const rounds=+(process.argv[3]||3); let best=null,bc=1e9; for(let n=0;n<rounds;n++){ let warm=process.argv[4]==='warm'?JSON.parse(fs.readFileSync('/tmp/hand/clasp.json')).v:null; if(warm&&warm.length===NAMES.length-1) warm=[...warm.slice(0,8),0,...warm.slice(8)]; let v=(warm||V0).map((x,i)=>n===0?x:Math.max(LIM[i][0],Math.min(LIM[i][1],x+(rnd()-.5)*.12*(LIM[i][1]-LIM[i][0])))), c=cost(v), st=warm?.10:.25; const t0=Date.now();
    while(st>.004){ let ok=false; for(let k=0;k<40;k++){ const w=v.map((x,i)=>rnd()<.22?Math.max(LIM[i][0],Math.min(LIM[i][1],x+(rnd()-.5)*st*(LIM[i][1]-LIM[i][0]))):x), e=cost(w); if(e<c-1e-9){ v=w; c=e; ok=true; } } if(!ok) st*=.72; }
    console.log('round',n,'cost',c.toFixed(3),((Date.now()-t0)/1000).toFixed(0)+'s'); if(c<bc){ bc=c; best=v; } }
  const note={}; cost(best,note); const { o, L, R, hl, hr }=unpack(best); console.log(JSON.stringify(note)); console.log(NAMES.map((n,i)=>n+' '+(+best[i].toFixed(i<3?4:1))).join('  '));
  console.log('full mesh:',JSON.stringify(T.between(L,hl,R,hr,1)));
  fs.writeFileSync('/tmp/hand/clasp.json',JSON.stringify({ v:best, o, FL:hl.F, PL:hl.P, FR:hr.F, PR:hr.P, note })); }
