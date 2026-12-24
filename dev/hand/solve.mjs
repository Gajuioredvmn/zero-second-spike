import * as H from '/home/claude/volley/game/js/hand.js'; import fs from 'fs';
const D=Math.PI/180, hyp=Math.hypot, sub=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a=>hyp(...a), nor=a=>{ const l=len(a)||1; return a.map(v=>v/l); };
const G=f=>f.map(q=>q.map(v=>v*D));
// centre line and thickness of a finger
const line=(i,g,r,d,us)=>us.map(u=>({p:H.place(i,[u,0,0],g,r,d),t:H.thick(i,u),u}));
const seg=(p,a,b)=>{ const ab=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),ab)/dot(ab,ab))); return [hyp(p[0]-a[0]-ab[0]*t,p[1]-a[1]-ab[1]*t,p[2]-a[2]-ab[2]*t),t]; };
const UF=i=>{ const L=H.FI[i].L; return [L[0]*.35,L[0]*.7,L[0],(L[0]+L[1])/2,L[1],(L[1]+L[2]-.006)/2,L[2]-.006]; }, UT=[.030,.038,.0466,.055,.063,.072,.0802,.088,.0950,.1005];
export function cost(f,t,spec,verbose){ // f: fingers in degrees, t: thumb [r,d,m,ip] in degrees
  const g=G(f), [r,d,m,ip]=t.map(v=>v*D), T=[m,ip], Th=line(4,T,r,d,UT); let c=0, note={};
  let hit=0; for(let i=0;i<4;i++){ const L=line(i,g[i],0,0,UF(i)); for(const q of Th) for(let k=0;k<L.length-1;k++){ const [e,w]=seg(q.p,L[k].p,L[k+1].p), rf=(L[k].t[0]*(1-w)+L[k+1].t[0]*w), rt=(q.t[0]+q.t[1]+q.t[2])/3, o=(rf+rt)*(spec.soft??.96)-e; if(o>0) hit=Math.max(hit,o); if(o>0) c+=o*o*3e5; } }
  note.hit=hit*1000; let inp=0; for(const q of Th) if(q.u>.045){ const rt=(q.t[0]+q.t[2])/2, o=rt*.88-H.away(q.p); if(o>0){ c+=o*o*(q.u>.06?3e5:.6e5); inp=Math.max(inp,o); } } note.palm=inp*1000;
  const pad=(u=.0955,k=1)=>{ const h=H.thick(4,u)[2]; return H.place(4,[u,-h*k,0],T,r,d); }, C=(i,u,up)=>{ const h=H.thick(i,u); return H.place(i,[u,up>0?h[1]*up:h[2]*up,0],g[i]); };
  if(spec.over){ for(const [i,v,w=1,uu=.0955] of spec.over){ const L=H.FI[i].L,u=L[0]+(L[1]-L[0])*v, a=C(i,u,1), b=pad(uu); const e=len(sub(a,b)); c+=e*e*4e4*w; note['over'+i]=e*1000; } }
  if(spec.tip!==undefined){ for(const [i,w=1,uu=.0970,uf=.007] of spec.tip){ const L=H.FI[i].L, a=C(i,L[2]-uf,-1), b=pad(uu), e=len(sub(a,b)); c+=e*e*9e4*w; const n1=nor(sub(H.place(4,[uu,-1,0],T,r,d),H.place(4,[uu,0,0],T,r,d))), n2=nor(sub(H.place(i,[L[2]-uf,-1,0],g[i]),H.place(i,[L[2]-uf,0,0],g[i]))); c+=(1+dot(n1,n2))*(spec.face??1.5); note['tip'+i]=e*1000; } }
  if(spec.at){ const [x,z,w=1]=spec.at, b=H.place(4,[.0955,0,0],T,r,d); c+=((b[0]-x)**2+(b[2]-z)**2)*4e4*w; const o=H.away(b)-H.thick(4,.0955)[2]; c+=o*o*4e4; note.gap=o*1000; }
  if(spec.want) spec.want.forEach((v,i)=>{ if(v!==null) c+=((t[i]-v)/ (spec.tol?.[i]??14))**2*.10; });
  // joints like to stay in the middle of what they can do
  c+=.02*((t[0]-14)/30)**2+.02*((t[1]-32)/30)**2+.03*((t[2]-18)/28)**2+.03*((t[3]-22)/34)**2; return verbose?[c,note]:c; }
const LIM=[[-32,46],[-12,80],[-12,58],[-22,82]];
export function solve(f,spec,seed=1){ let s=seed; const rnd=()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; const free=spec.free||[]; // free: [finger, joint, lo, hi]
  const lim=[...LIM,...free.map(q=>[q[2],q[3]])], unpack=v=>{ const F=f.map(q=>q.slice()); free.forEach((q,i)=>{ F[q[0]][q[1]]=v[4+i]; }); return F; }, fn=v=>cost(unpack(v),v.slice(0,4),spec)+(spec.pen?spec.pen(unpack(v),v):0); let best=null,bc=1e9;
  for(let n=0;n<(spec.n||26);n++){ let v=lim.map(([a,b])=>a+(b-a)*rnd()), c=fn(v), st=18; while(st>.25){ let ok=false; for(let i=0;i<v.length;i++) for(const q of [1,-1]){ const w=v.slice(); w[i]=Math.max(lim[i][0],Math.min(lim[i][1],w[i]+q*st)); const e=fn(w); if(e<c-1e-9){ v=w; c=e; ok=true; } } for(let k=0;k<6;k++){ const w=v.map((x,i)=>Math.max(lim[i][0],Math.min(lim[i][1],x+(rnd()-.5)*st*2))); const e=fn(w); if(e<c-1e-9){ v=w; c=e; ok=true; } } if(!ok) st*=.55; } if(c<bc){ bc=c; best=v; } } const F=unpack(best); return { f:F.map(q=>q.map(x=>Math.round(x))), t:best.slice(0,4).map(x=>Math.round(x)), c:bc, note:cost(F,best.slice(0,4),spec,true)[1] }; }
// how deep fingertips go into the palm, and how close neighbours come
export function check(f){ const g=G(f), o=[]; for(let i=0;i<4;i++){ let m=9; for(const u of [H.FI[i].L[1],(H.FI[i].L[1]+H.FI[i].L[2])/2,H.FI[i].L[2]-.006]) m=Math.min(m,H.away(H.place(i,[u,0,0],g[i]))-H.thick(i,u)[2]); let nb=9; if(i<3) for(const u of UF(i)) for(const w of UF(i+1)){ const a=H.place(i,[u,0,0],g[i]),b=H.place(i+1,[w,0,0],g[i+1]); nb=Math.min(nb,len(sub(a,b))-H.thick(i,u)[0]-H.thick(i+1,w)[0]); } o.push((m*1000).toFixed(1)+(i<3?'/'+(nb*1000).toFixed(1):'')); } return o.join('  '); }
