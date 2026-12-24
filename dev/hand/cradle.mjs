// The setter's hands on the ball: finger pads of both hands lie on its lower back side, palms off it, thumbs toward the face, thumbs and first fingers make a window.
// Frame: x outward (to the side of this hand), y up, z ahead; the ball's middle is the origin. usage: node cradle.mjs [seed] [rounds] -> /tmp/hand/cradle.json
import * as H from '/home/claude/volley/game/js/hand.js'; import { pose } from '/tmp/hand/pen.mjs'; import * as T from '/tmp/hand/two.mjs'; import fs from 'fs';
const D=Math.PI/180, hyp=Math.hypot, FI=H.FI, TH=H.TH, W0=T.W0, M=T.M, R=.105; let sd=+(process.argv[2]||3); const rnd=()=>{ sd=(sd*1664525+1013904223)>>>0; return sd/4294967296; };
const BALL={ f:[[16,30,11],[12,33,2],[14,33,-6],[18,35,-14]], t:[-8,14,4,12] };
const NAMES=['x','y','z','yaw','pit','rol','curl','spread','tR','tD','tM','tI'], V0=[.075,-.105,-.090, 0,-30,0, 1,1, -8,14,4,12], LIM=[[.03,.12],[-.16,-.03],[-.15,-.02],[-50,50],[-70,20],[-60,60],[.35,1.7],[.5,1.5],[-30,30],[-10,40],[-6,40],[-10,40]];
const mm=(A,B)=>A.map(r=>[0,1,2].map(j=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j]));
export const setup=v=>{ const o=Object.fromEntries(NAMES.map((n,i)=>[n,v[i]])), cy=Math.cos(o.yaw*D),sy=Math.sin(o.yaw*D),cp=Math.cos(o.pit*D),sp=Math.sin(o.pit*D),cr=Math.cos(o.rol*D),sr=Math.sin(o.rol*D);
  // base: fingers up, palm ahead, thumb inward (-x). local (x,y,z) -> world columns
  const B=[[0,0,-1],[1,0,0],[0,-1,0]]; /* rows are world x,y,z; columns local x,y,z: local x->(0,1,0), local y->(0,0,-1), local z->(-1,0,0) */
  const Ry=[[cy,0,sy],[0,1,0],[-sy,0,cy]], Rx=[[1,0,0],[0,cp,-sp],[0,sp,cp]], Rz=[[cr,-sr,0],[sr,cr,0],[0,0,1]], Rm=mm(Ry,mm(Rx,mm(Rz,B)));
  const to=q=>{ const a=[q[0]-W0[0],q[1]-W0[1],q[2]-W0[2]]; return [o.x+Rm[0][0]*a[0]+Rm[0][1]*a[1]+Rm[0][2]*a[2],o.y+Rm[1][0]*a[0]+Rm[1][1]*a[1]+Rm[1][2]*a[2],o.z+Rm[2][0]*a[0]+Rm[2][1]*a[1]+Rm[2][2]*a[2]]; };
  const s={ g:[...BALL.f.map(q=>[q[0]*o.curl*D,q[1]*o.curl*D,q[2]*o.spread*D]),[o.tM*D,o.tI*D]], r:o.tR*D, d:o.tD*D }; return { o, to, s, F:[Rm[0][0],Rm[1][0],Rm[2][0]], P:[-Rm[0][1],-Rm[1][1],-Rm[2][1]] }; };
const PALM=M.P.map((p,i)=>i).filter(i=>M.T[i]===0), FORE=[-.41,.90,-.11];
export function cost(v,note){ const { o, to, s, F, P }=setup(v); let c=0; const pads=[]; for(let i=0;i<4;i++){ const f=FI[i]; pads.push(to(H.place(i,[f.L[2]-.010,-f.r[3],0],s.g[i])), to(H.place(i,[(f.L[0]+f.L[1])/2,-f.r[1],0],s.g[i]))); } const tt=to(H.place(4,[TH.L[2]-.010,-.0075,0],s.g[4],s.r,s.d)), tm=to(H.place(4,[(TH.L[0]+TH.L[1])/2,-.008,0],s.g[4],s.r,s.d)); pads.push(tt,tm);
  let worst=0; for(const p of pads){ const e=hyp(...p)-(R+.0015); c+=e*e*(e<0?5e5:1.2e5); worst=Math.max(worst,Math.abs(e)); }
  const PP=pose(s.g,s.r,s.d,false); let inb=0; for(let i=0;i<PP.length;i+=2){ if(M.T[i]===6) continue; const e=R+.0010-hyp(...to(PP[i])); if(e>0){ c+=e*e*6e5; inb=Math.max(inb,e); } }
  // where on the ball: under it and behind it
  const pc=to([W0[0]+.05,W0[1]-.012,W0[2]]), l=hyp(...pc), want=[.50,-.62,-.60], wl=hyp(...want); c+=(1-(pc[0]*want[0]+pc[1]*want[1]+pc[2]*want[2])/(l*wl))*14.0;
  // the window: thumbs 4 cm apart, first fingers 5.5 cm; the thumb points back at her face
  const it=pads[0]; c+=((2*tt[0]-.040)**2+(2*it[0]-.055)**2)*1.5e3; const tb=to(H.place(4,[TH.L[0],0,0],s.g[4],s.r,s.d)), td=[tt[0]-tb[0],tt[1]-tb[1],tt[2]-tb[2]], tl=hyp(...td); c+=(1-(-.55*td[0]-.25*td[1]-.80*td[2])/tl)*.6;
  // the wrist is laid back, not broken
  const an=Math.acos(Math.max(-1,Math.min(1,(F[0]*FORE[0]+F[1]*FORE[1]+F[2]*FORE[2])/hyp(...FORE)))); c+=Math.max(0,an-36*D)**2*8+((o.curl-1)**2)*.05+((o.spread-1)**2)*.05;
  if(note) Object.assign(note,{ padWorst:+(worst*1000).toFixed(1), inBall:+(inb*1000).toFixed(1), wristBend:+(an/D).toFixed(0), thumbGap:+(2*tt[0]*1000).toFixed(0), indexGap:+(2*it[0]*1000).toFixed(0), palmAt:pc.map(x=>+x.toFixed(3)) }); return c; }
if(process.argv[1].endsWith('cradle.mjs')){ let best=null,bc=1e9; for(let n=0;n<(+process.argv[3]||6);n++){ let v=V0.map((x,i)=>n===0?x:Math.max(LIM[i][0],Math.min(LIM[i][1],x+(rnd()-.5)*.5*(LIM[i][1]-LIM[i][0])))), c=cost(v), st=.3; while(st>.002){ let ok=false; for(let k=0;k<50;k++){ const w=v.map((x,i)=>rnd()<.3?Math.max(LIM[i][0],Math.min(LIM[i][1],x+(rnd()-.5)*st*(LIM[i][1]-LIM[i][0]))):x), e=cost(w); if(e<c-1e-10){ v=w; c=e; ok=true; } } if(!ok) st*=.7; } if(c<bc){ bc=c; best=v; } }
  const note={}, { o, s, F, P }=setup(best); cost(best,note); console.log('cost',bc.toFixed(4),JSON.stringify(note)); console.log(NAMES.map((n,i)=>n+' '+(+best[i].toFixed(i<3?4:1))).join('  ')); console.log('F',F.map(x=>+x.toFixed(3)),'P',P.map(x=>+x.toFixed(3)));
  const sh={ f:BALL.f.map(q=>[+(q[0]*o.curl).toFixed(1),+(q[1]*o.curl).toFixed(1),+(q[2]*o.spread).toFixed(1)]), t:[o.tR,o.tD,o.tM,o.tI].map(x=>+x.toFixed(1)) }; console.log(JSON.stringify(sh)); fs.writeFileSync('/tmp/hand/cradle.json',JSON.stringify({ v:best, o, F, P, sh, note })); }
