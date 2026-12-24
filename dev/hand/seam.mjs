import * as H from '/home/claude/volley/game/js/hand.js'; import { load } from './load.mjs'; const m=load('body'); m.t=new Int8Array(m.h.nv*4); const r=H.graft(m), P=r.p, nh=(r.h.nv); // cut vertices sit exactly on x=.54 and have uv 0
const cut=[],row=[]; for(let i=0;i<r.h.nv;i++){ if(P[i*3]<.5399||P[i*3]>.5401) continue; (r.uv[i*2+1]>1000?row:cut).push(i); } console.log('cut',cut.length,'row',row.length);
const f=i=>[Math.atan2(P[i*3+1]-1.383,P[i*3+2]+.0008)*57.3,Math.hypot(P[i*3+1]-1.383,P[i*3+2]+.0008)*1000,...[0,1,2].map(k=>r.n[i*4+k]),...[0,1].map(k=>r.j[i*4+k]+':'+r.w[i*4+k]),...[0,1].map(k=>r.j2[i*4+k]+':'+r.w2[i*4+k])];
for(const L of [cut,row]){ console.log('---'); for(const q of L.map(f).sort((a,b)=>a[0]-b[0]).filter((_,i)=>i%3===0)) console.log(q.map(v=>typeof v==='number'?v.toFixed(1):v).join('  ')); }
// forearm just before the cut
console.log('--- .52-.535'); let c=0; for(let i=0;i<r.h.nv&&c<14;i++) if(P[i*3]>.515&&P[i*3]<.538&&r.uv[i*2+1]<1000&&r.x[i*4]===0){ c++; console.log(P[i*3].toFixed(4),f(i).map(v=>typeof v==='number'?v.toFixed(1):v).join('  ')); }
