// where does the fist's first finger meet its thumb? (positions along both, for a clasp solution)
import * as H from '/home/claude/volley/game/js/hand.js'; import * as T from '/tmp/hand/two.mjs'; import { unpack } from '/tmp/hand/clasp.mjs'; import { pose } from '/tmp/hand/pen.mjs'; import fs from 'fs';
const J=JSON.parse(fs.readFileSync(process.argv[2]||'/tmp/hand/clasp.json')); const { R }=unpack(J.v); const M=T.M, TH=H.TH, FI=H.FI; const P=pose(R.g,R.r,R.d,true);
const us=[]; for(let u=.012;u<=TH.L[2]-.008;u+=.004) us.push(u); const ax=us.map(u=>({ u, p:H.place(4,[u,0,0],R.g[4],R.r,R.d), r:(()=>{ const t=H.thick(4,u); return Math.min(t[0],(t[1]+t[2])/2); })() }));
const rows=[]; for(let i=0;i<P.length;i++){ if(M.T[i]!==1) continue; let best=9,bu=0; for(const a of ax){ const e=Math.hypot(P[i][0]-a.p[0],P[i][1]-a.p[1],P[i][2]-a.p[2])-a.r; if(e<best){ best=e; bu=a.u; } } if(best<-.001) rows.push([best,bu,i]); }
rows.sort((a,b)=>a[0]-b[0]); console.log('index points inside the thumb by >1mm:',rows.length,' thumb lengths L',TH.L.map(v=>v.toFixed(3)).join(' '),' index lengths',FI[0].L.map(v=>v.toFixed(3)).join(' '));
const k=FI[0].k, loc=i=>{ const q=[M.P[i][0]-k[0],M.P[i][1]-k[1],M.P[i][2]-k[2]]; return Math.cos(FI[0].a)*q[0]+Math.sin(FI[0].a)*q[2]; };
for(const r of rows.filter((_,j)=>j%Math.ceil(rows.length/12)===0)) console.log('depth',(-r[0]*1000).toFixed(1),'mm  at thumb u',r[1].toFixed(3),' index u',loc(r[2]).toFixed(3));
