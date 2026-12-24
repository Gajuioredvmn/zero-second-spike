import * as H from '/home/claude/volley/game/js/hand.js'; import { test, shape } from '/tmp/hand/pen.mjs';
const C=[82,112,1],D=[83,111,4]; const mx=o=>Math.max(0,...Object.values(o));
// crossed fingers: the smallest change from the old shape that no longer goes through
let best=[]; for(let a=2;a<=16;a+=2) for(let b=-8;b>=-18;b-=2) for(const ja of [10,16,22]) for(const jb of [8,4]) for(const sp of [[-8,7],[-10,9],[-12,10]]){ const s={f:[[a,ja,sp[0]],[b,jb,sp[1]],C,D],t:[40,52,49,34]}; const {g,r,d}=shape(s); const o=test(g,r,d); const m=mx(o); if(m<=1.0) best.push({a,b,ja,jb,sp,m,ch:Math.abs(a-2)+Math.abs(b+8)+Math.abs(ja-10)*.3+Math.abs(jb-8)*.3+Math.abs(sp[0]+8)}); }
best.sort((p,q)=>p.ch-q.ch); console.log('cross',best.length); for(const o of best.slice(0,6)) console.log(JSON.stringify(o));
// four: thumb folded over the palm with as little hook as possible
const F4=[[-6,8,8],[-5,7,2],[-5,8,-5],[-8,10,-12]]; let b4=[]; for(let r=30;r<=46;r+=4) for(let d=4;d<=40;d+=4) for(let m=20;m<=58;m+=6) for(let ip=10;ip<=60;ip+=10){ const {g,r:rr,d:dd}=shape({f:F4,t:[r,d,m,ip]}); const o=test(g,rr,dd); const m_=mx(o); if(m_>1.0) continue; const tip=H.place(4,[.0955,0,0],g[4],rr,dd), gap=H.away(H.place(4,[.0955,-H.thick(4,.0955)[2],0],g[4],rr,dd)); b4.push({t:[r,d,m,ip],m:m_,gap:+(gap*1000).toFixed(1),tip:tip.map(v=>+v.toFixed(3)),ch:Math.abs(r-46)*.5+Math.abs(d-8)+Math.abs(m-44)*.5+Math.abs(ip-26)*.5}); }
b4.sort((p,q)=>(p.gap+p.ch*.15)-(q.gap+q.ch*.15)); console.log('four',b4.length); for(const o of b4.slice(0,8)) console.log(JSON.stringify(o));
