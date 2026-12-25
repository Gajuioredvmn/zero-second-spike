// Does anything of the hand go into anything else of it? Every point of the real mesh is bent the way the shader bends it and tested against every other part.
import * as H from '../../js/hand.js'; import fs from 'fs';
const D=Math.PI/180, hyp=Math.hypot, ss=(a,b,x)=>{ x=Math.max(0,Math.min(1,(x-a)/(b-a))); return x*x*(3-2*x); }, sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const M=H.mesh_(), FI=H.FI, TH=H.TH, FILL=H.FILL_();
const FRf=FI.map(({k,a})=>({o:k,x:[Math.cos(a),0,Math.sin(a)],y:[0,1,0],z:[-Math.sin(a),0,Math.cos(a)]})), FRt={o:TH.c,x:TH.d,y:TH.n,z:TH.b}, inF=(f,p)=>{ const q=sub(p,f.o); return [dot(q,f.x),dot(q,f.y),dot(q,f.z)]; };
const LOC=M.P.map((p,i)=>{ const t=M.T[i]; return t>=1&&t<=4?inF(FRf[t-1],p):t===5?inF(FRt,p):null; });
const spin=(p,c,r)=>{ const a=hyp(...r); if(a<1e-6) return p; const u=r.map(v=>v/a), q=sub(p,c), s=Math.sin(a), k=Math.cos(a), x=[u[1]*q[2]-u[2]*q[1],u[2]*q[0]-u[0]*q[2],u[0]*q[1]-u[1]*q[0]], t=dot(u,q)*(1-k); return [0,1,2].map(i=>c[i]+q[i]*k+x[i]*s+u[i]*t); };
// Mirror upper-palm skinning (tag 7 in hand.js) when testing fingertips
// against the moving surface, including its extended edge in open signs.
function palm([x,y,z],g) {
  const i=Math.max(0,Math.min(3,(.0233-z)/.0155));
  const j=Math.min(2,Math.floor(i)), t=i-j;
  const a=g[j][0], b=g[j+1][0], flex=a+(b-a)*t;
  const pad=(1-ss(.18,.71,Math.abs(flex)+Math.abs(a-b)*t*(1-t)))*ss(.576,.625,x);
  const lip=pad*ss(.610,.638,x)*(1-ss(.021,.032,Math.abs(z)));
  return [x+.010*lip,y-.016*flex*lip,z*(1+.092*pad)];
}
// g: 5 rows in radians [knuckle, joint, spread] and thumb [m, ip]; r, d: thumb root. fill: with the fist's inner filling
export function pose(g,r,d,fill=true){ const R=H.root(r,d); return M.P.map((p,i)=>{ const t=M.T[i]; if(t>=1&&t<=4){ let q=LOC[i].slice(); const f=FI[t-1], G=g[t-1]; if(fill){ const cl=ss(1.30,1.85,G[1])*ss(.75,1.25,G[0]), x=q[0]; if(cl>0&&q[1]<0) q[1]-=cl*(ss(.12,.45,x/f.L[0])*ss(1.02,.80,x/f.L[0])*FILL+ss(f.L[0]*1.06,f.L[0]*1.22,x)*ss(f.L[1]*1.02,f.L[1]*.94,x)*.0075)*ss(0,.0045,-q[1]); } return H.place(t-1,q,G); } if(t===5) return H.place(4,LOC[i],g[4],r,d); if(t===6) return spin(p,TH.c,R.map(v=>v*M.U[i][0])); return p[0]>.566?palm(p,g):p; }); }
// solids: a finger is a chain of round segments
const chain=(i,g,r,d)=>{ const L=i<4?FI[i].L:TH.L, us=i<4?[0,L[0]*.5,L[0],(L[0]+L[1])/2,L[1],(L[1]+L[2]-.0068)/2,L[2]-.0068]:[.012,.024,.036,L[0],(L[0]+L[1])/2,L[1],(L[1]+L[2]-.008)/2,L[2]-.008]; return us.map(u=>{ const t=H.thick(i,u); return { p:H.place(i,[u,(t[1]-t[2])/2,0],i<4?g[i]:g[4],r,d), r:Math.min(t[0],(t[1]+t[2])/2), u }; }); };
const inChain=(p,C)=>{ let m=9; for(let k=0;k<C.length-1;k++){ const a=C[k].p,b=C[k+1].p, ab=sub(b,a), t=Math.max(0,Math.min(1,dot(sub(p,a),ab)/dot(ab,ab))), e=hyp(p[0]-a[0]-ab[0]*t,p[1]-a[1]-ab[1]*t,p[2]-a[2]-ab[2]*t)-(C[k].r*(1-t)+C[k+1].r*t); if(e<m) m=e; } return m; };
const NAME=['palm','index','middle','ring','little','thumb','web'];
export function test(g,r,d,o={}){ const P=pose(g,r,d,o.fill??false), C=[0,1,2,3,4].map(i=>chain(i,g,r,d)), out={}; const note=(a,b,e,i)=>{ const k=NAME[a]+'>'+NAME[b]; if(!out[k]||e<out[k][0]) out[k]=[e,i]; };
  for(let i=0;i<P.length;i++){ const t=M.T[i], p=P[i], nail=M.X[i]===12; if(t===6) continue; const loc=LOC[i];
    for(let j=0;j<5;j++){ if(j+1===t) continue; if(t===0&&j===4) continue; const e=inChain(p,t===0?C[j].slice(2):C[j]); /* the palm around a knuckle belongs to that finger: only what lies beyond the first joint can go into the palm */ if(e<-(o.tol??.0005)) note(t,j+1,e,i); }
    if(t>=1&&t<=4){ if(loc[0]<FI[t-1].r[0]*1.6) continue; const e=H.away(p); if(e<-(o.tol??.0005)) note(t,0,e,i); } else if(t===5){ if(loc[0]<.046) continue; const e=H.away(p); if(e<-(o.tol??.0005)) note(t,0,e,i); } }
  return Object.fromEntries(Object.entries(out).map(([k,v])=>[k,+(-v[0]*1000).toFixed(1)])); }
export const shape=h=>({ g:[...h.f.map(q=>q.map(v=>v*D)),[h.t[2]*D,h.t[3]*D]], r:h.t[0]*D, d:h.t[1]*D });
if(process.argv[1].endsWith('pen.mjs')){ const S=await import('../../js/signs.js'); let bad=0; for(const k in S.HANDS){ const {g,r,d}=shape(S.HANDS[k]), o=test(g,r,d), w=Object.entries(o).filter(([,v])=>v>=(+process.argv[2]||1.0)); if(w.length){ bad++; console.log(k.padEnd(7),w.map(([a,v])=>a+' '+v).join('  ')); } } console.log('shapes with something deeper than',(+process.argv[2]||1.0),'mm:',bad,'of',Object.keys(S.HANDS).length); }
// the same, quick, for a search: only the listed parts are bent and tested (1..4 fingers, 5 thumb); returns [sum of squares beyond what skin gives way, deepest in metres]
const BY=[0,1,2,3,4,5].map(t=>M.P.map((_,i)=>i).filter(i=>M.T[i]===t&&M.X[i]!==99));
export function pen(g,r,d,parts,o={}){ const C=[0,1,2,3,4].map(i=>chain(i,g,r,d)), give=o.give??.0003; let s=0, mx=0; for(const t of parts){ for(const i of BY[t]){ const p=t===5?H.place(4,LOC[i],g[4],r,d):H.place(t-1,LOC[i],g[t-1]); for(let j=0;j<5;j++){ if(j+1===t) continue; if(t<5&&j<4&&!parts.includes(5)&&!o.all&&Math.abs(j+1-t)>1) continue; const e=-inChain(p,C[j]); if(e>give){ s+=(e-give)**2; if(e>mx) mx=e; } } if(o.palm&&(t===5?LOC[i][0]>.046:LOC[i][0]>FI[t-1].r[0]*1.6)){ const e=-H.away(p); if(e>give){ s+=(e-give)**2; if(e>mx) mx=e; } } } } return [s,mx]; }
