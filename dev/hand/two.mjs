// Two hands together: the grip for a forearm pass (one fist wrapped by the other hand, thumbs side by side on top).
// Platform frame: x = S toward the left hand, y = U up, z = D forward along the forearms. Both hands are left hands in the resting figure; the right one is mirrored in S.
import * as H from '/home/claude/volley/game/js/hand.js'; import { pose } from '/tmp/hand/pen.mjs';
export const D2=Math.PI/180, hyp=Math.hypot; const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const M=H.mesh_(), FI=H.FI, TH=H.TH, W0=[.562,1.382,.002];
// rotation: roll about D, then pitch about S (fingers down), then yaw about U (fingers toward the other hand)
export const rot=(yaw,pit,rol)=>{ const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit),cr=Math.cos(rol),sr=Math.sin(rol);
  // base vectors (S,U,D). roll: U -> -S ; pitch: D -> -U ; yaw: D -> -S
  const Rz=[[cr,-sr,0],[sr,cr,0],[0,0,1]], Rx=[[1,0,0],[0,cp,-sp],[0,sp,cp]], Ry=[[cy,0,-sy],[0,1,0],[sy,0,cy]], mm=(A,B)=>A.map(r=>[0,1,2].map(j=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j])); return mm(Ry,mm(Rx,Rz)); };
export const hand=(sg,t,yaw,pit,rol)=>{ const R=rot(yaw,pit,rol); return { to:q=>{ const v=[q[1]-W0[1],q[2]-W0[2],q[0]-W0[0]]; return [t[0]+sg*(R[0][0]*v[0]+R[0][1]*v[1]+R[0][2]*v[2]),t[1]+R[1][0]*v[0]+R[1][1]*v[1]+R[1][2]*v[2],t[2]+R[2][0]*v[0]+R[2][1]*v[1]+R[2][2]*v[2]]; },
  from:p=>{ const w=[sg*(p[0]-t[0]),p[1]-t[1],p[2]-t[2]], v=[R[0][0]*w[0]+R[1][0]*w[1]+R[2][0]*w[2],R[0][1]*w[0]+R[1][1]*w[1]+R[2][1]*w[2],R[0][2]*w[0]+R[1][2]*w[1]+R[2][2]*w[2]]; return [v[2]+W0[0],v[0]+W0[1],v[1]+W0[2]]; },
  F:[sg*R[0][2],R[1][2],R[2][2]], P:[-sg*R[0][0],-R[1][0],-R[2][0]] }; };
const chain=(i,g,r,d)=>{ const L=i<4?FI[i].L:TH.L, us=i<4?[0,L[0]*.5,L[0],(L[0]+L[1])/2,L[1],(L[1]+L[2]-.0068)/2,L[2]-.0068]:[.012,.024,.036,L[0],(L[0]+L[1])/2,L[1],(L[1]+L[2]-.008)/2,L[2]-.008]; return us.map(u=>{ const t=H.thick(i,u); return { p:H.place(i,[u,(t[1]-t[2])/2,0],i<4?g[i]:g[4],r,d), r:Math.min(t[0],(t[1]+t[2])/2), u }; }); };
const inChain=(p,C)=>{ let m=9; for(let k=0;k<C.length-1;k++){ const a=C[k].p,b=C[k+1].p, ab=sub(b,a), t=Math.max(0,Math.min(1,dot(sub(p,a),ab)/dot(ab,ab))), e=hyp(p[0]-a[0]-ab[0]*t,p[1]-a[1]-ab[1]*t,p[2]-a[2]-ab[2]*t)-(C[k].r*(1-t)+C[k+1].r*t); if(e<m) m=e; } return m; };
// a shape: g = 5 rows in radians (4 fingers [knuckle, joint, spread], thumb [m, ip]), r, d = thumb root
export const shape=h=>({ g:[...h.f.map(q=>q.map(v=>v*D2)),[h.t[2]*D2,h.t[3]*D2]], r:h.t[0]*D2, d:h.t[1]*D2 });
export const solid=s=>{ const C=[0,1,2,3,4].map(i=>chain(i,s.g,s.r,s.d)); return q=>{ let m=H.away(q), w=0; for(let j=0;j<5;j++){ const e=inChain(q,C[j]); if(e<m){ m=e; w=j+1; } } return [m,w]; }; };
// distance of a point of the resting hand to the solid, with which part
export const NAME=['palm','index','middle','ring','little','thumb','web'];
// how deep hand A's skin goes into hand B (both ways); returns worst depths by pair of parts, in mm
export function between(sa,ha,sb,hb,step=1){ const out={}; for(const [s1,h1,s2,h2,tag] of [[sa,ha,sb,hb,'L>R'],[sb,hb,sa,ha,'R>L']]){ const P=pose(s1.g,s1.r,s1.d,true), S=solid(s2); for(let i=0;i<P.length;i+=step){ if(M.T[i]===6) continue; const [e,w]=S(h2.from(h1.to(P[i]))); if(e<0){ const k=tag+' '+NAME[M.T[i]]+'>'+NAME[w]; if(!out[k]||e<out[k]) out[k]=e; } } } return Object.fromEntries(Object.entries(out).map(([k,v])=>[k,+(-v*1000).toFixed(1)])); }
