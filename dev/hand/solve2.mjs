// Hand shapes in which something touches something: the joints are searched so that it touches and nothing of the real mesh goes into anything else.
import * as H from '/home/claude/volley/game/js/hand.js'; import { pen, test, shape } from './pen.mjs'; import fs from 'fs';
const D=Math.PI/180, hyp=Math.hypot, sub=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], nor=a=>{ const l=hyp(...a)||1; return a.map(v=>v/l); };
const A=[87,113,-1],B=[84,113,0],C=[82,112,1],E=[83,111,4];
// free: [finger (4 = thumb joints, 5 = thumb root), which value, lowest, highest]; over: thumb pad on the back of a finger [finger, where along its middle part 0..1, weight, where on the thumb]; tip: thumb tip meets finger tip
const TH4=[[5,0,-32,46],[5,1,-12,80],[4,0,-12,58],[4,1,-22,82]], F2=(i,a0,a1,b0,b1)=>[[i,0,a0,a1],[i,1,b0,b1]];
export const SPEC={
 fist:{ f:[A,B,C,E], t:[12,38,54,34], free:TH4, over:[[1,.25,.7,.1000],[0,.45,.7,.082]] },
 pinky:{ f:[A,B,C,[-7,9,-4]], t:[11,37,55,33], free:TH4, over:[[1,.25,.7,.1000],[0,.45,.7,.082]] },
 rock:{ f:[[-7,8,5],B,C,[-9,9,-9]], t:[46,58,29,65], free:TH4, over:[[1,.45,1,.090],[2,.30,.35,.1010]] },
 ok:{ f:[[34,68,1],[10,14,3],[1,8,-5],[-4,6,-13]], t:[35,40,17,-17], free:[...TH4,...F2(0,30,66,40,80)], tip:[[0,1.4]] },
 pinch:{ f:[[55,47,1],[53,62,0],[60,54,-2],[66,62,-4]], t:[46,67,39,-22], free:[...TH4,...F2(0,36,70,30,70),...F2(1,40,72,34,74)], tip:[[0,.7],[1,1]] },
 fox:{ f:[[-9,8,5],[50,61,0],[50,63,0],[-11,9,-9]], t:[46,63,44,-22], free:[...TH4,...F2(1,40,78,40,80),...F2(2,40,80,40,82)], tip:[[1,1],[2,.7]] },
 snap:{ f:[[34,40,3],[50,64,0],[74,92,0],[80,96,2]], t:[46,64,39,-22], free:[...TH4,...F2(1,40,74,40,76)], tip:[[1,1]] },
 sev:{ f:[[66,42,1],[64,54,-1],C,E], t:[39,80,54,-22], free:[...TH4,...F2(0,40,74,24,62),...F2(1,40,76,24,62)], tip:[[0,.9],[1,.9]] },
 four:{ f:[[-6,8,8],[-5,7,2],[-5,8,-5],[-8,10,-12]], t:[46,8,44,26], free:TH4, at:[.608,-.004], palm:1 },
 cross:{ f:[[6,10,-8],[-9,8,7],C,E], t:[40,52,49,34], free:[[0,0,-4,22],[0,1,2,30],[0,2,-13,-3],[1,0,-16,8],[1,1,2,26],[1,2,2,12]], cross:1 },
};
const P=(i,u,y,g,r,d)=>H.place(i,[u,y,0],i<4?g[i]:g[4],r,d);
export function solve(k,seed=3){ const S=SPEC[k]; let sd=seed*7919+1; const rnd=()=>{ sd=(sd*1664525+1013904223)>>>0; return sd/4294967296; };
  const unpack=v=>{ const f=S.f.map(q=>q.slice()), t=S.t.slice(); S.free.forEach((q,i)=>{ if(q[0]<4) f[q[0]][q[1]]=v[i]; else if(q[0]===4) t[2+q[1]]=v[i]; else t[q[1]]=v[i]; }); return {f,t}; }, v0=S.free.map(q=>q[0]<4?S.f[q[0]][q[1]]:q[0]===4?S.t[2+q[1]]:S.t[q[1]]);
  const parts=[...new Set([5,...S.free.filter(q=>q[0]<4).map(q=>q[0]+1),...(S.over||[]).map(q=>q[0]+1),...(S.tip||[]).map(q=>q[0]+1)])].filter(t=>!S.cross||t<5), note={};
  const cost=(v,say)=>{ const {f,t}=unpack(v), {g,r,d}=shape({f,t}); let c=0; const [s,mx]=pen(g,r,d,S.cross?[1,2,3]:parts,{palm:S.palm,all:S.cross}); c+=s*6e6; if(say) note.deep=(mx*1000).toFixed(2);
    for(const [i,w_,w=1,ut=.0955] of S.over||[]){ const L=H.FI[i].L, u=L[0]+(L[1]-L[0])*w_, a=P(i,u,H.thick(i,u)[1],g), b=P(4,ut,-H.thick(4,ut)[2],g,r,d), e=hyp(...sub(a,b)); c+=e*e*3e4*w; const n1=nor(sub(P(4,ut,-1,g,r,d),P(4,ut,0,g,r,d))), n2=nor(sub(P(i,u,1,g),P(i,u,0,g))); c+=(1+dot(n1,n2))*.25*w; if(say) note['over'+i]=(e*1000).toFixed(1); }
    for(const [i,w=1,ut=.0985,uf=.0068] of S.tip||[]){ const L=H.FI[i].L, u=L[2]-uf, a=P(i,u,-H.thick(i,u)[2],g), b=P(4,ut,-H.thick(4,ut)[2],g,r,d), e=hyp(...sub(a,b)); c+=e*e*8e4*w; const n1=nor(sub(P(4,ut,-1,g,r,d),P(4,ut,0,g,r,d))), n2=nor(sub(P(i,u,-1,g),P(i,u,0,g))); c+=(1+dot(n1,n2))*.5*w; if(say) note['tip'+i]=(e*1000).toFixed(1); }
    if(S.at){ const b=P(4,.0955,0,g,r,d), o=H.away(P(4,.0955,-H.thick(4,.0955)[2],g,r,d)); c+=((b[0]-S.at[0])**2+(b[2]-S.at[1])**2)*2e4+o*o*6e4; if(say) note.gap=(o*1000).toFixed(1); }
    if(S.cross){ const a=P(0,H.FI[0].L[2]-.01,0,g), b=P(1,H.FI[1].L[2]-.01,0,g), m0=P(0,H.FI[0].L[1],0,g), m1=P(1,H.FI[1].L[1],0,g); c+=Math.max(0,(a[2]-b[2])+.004)**2*2e5; c+=Math.max(0,.0135-hyp(...sub(m0,m1)))**2*1e5; c+=(Math.max(0,a[1]-b[1]+.006))**2*1e5; if(say){ note.tipz=((a[2]-b[2])*1000).toFixed(1); note.tipy=((a[1]-b[1])*1000).toFixed(1); } }
    v.forEach((x,i)=>{ c+=((x-v0[i])/40)**2*.02; }); return c; };
  let best=v0.slice(), bc=cost(best); for(let n=0;n<(S.n||7);n++){ let v=n?v0.map((x,i)=>Math.max(S.free[i][2],Math.min(S.free[i][3],x+(rnd()-.5)*24))):v0.slice(), c=cost(v), st=10; while(st>.3){ let ok=false; for(let i=0;i<v.length;i++) for(const q of [1,-1]){ const w=v.slice(); w[i]=Math.max(S.free[i][2],Math.min(S.free[i][3],w[i]+q*st)); const e=cost(w); if(e<c-1e-9){ v=w; c=e; ok=true; } } for(let k_=0;k_<5;k_++){ const w=v.map((x,i)=>Math.max(S.free[i][2],Math.min(S.free[i][3],x+(rnd()-.5)*st*1.6))), e=cost(w); if(e<c-1e-9){ v=w; c=e; ok=true; } } if(!ok) st*=.55; } if(c<bc){ bc=c; best=v; } }
  cost(best,true); const {f,t}=unpack(best.map(x=>Math.round(x))); const {g,r,d}=shape({f,t}); return { f, t, c:bc, note, all:test(g,r,d) }; }
if(process.argv[1].endsWith('solve2.mjs')){ const only=process.argv[2]?process.argv[2].split(','):Object.keys(SPEC), out=fs.existsSync('/tmp/hand/solved2.json')?JSON.parse(fs.readFileSync('/tmp/hand/solved2.json','utf8')):{}; for(const k of only){ const t0=Date.now(), s=solve(k); out[k]={f:s.f,t:s.t}; console.log(k.padEnd(6),'t',JSON.stringify(s.t),'f',JSON.stringify(s.f.filter((q,i)=>SPEC[k].free.some(z=>z[0]===i))),'cost',s.c.toFixed(2),JSON.stringify(s.note),'| mesh:',JSON.stringify(s.all),((Date.now()-t0)/1000).toFixed(0)+'s'); fs.writeFileSync('/tmp/hand/solved2.json',JSON.stringify(out)); } }
