import { test, shape } from '/tmp/hand/pen.mjs'; const F4=[[-6,8,8],[-5,7,2],[-5,8,-5],[-8,10,-12]], C=[82,112,1],D=[83,111,4];
for(const t of [[46,16,44,26],[46,15,46,28],[46,14,44,26],[46,16,50,34]]){ const {g,r,d}=shape({f:F4,t}); console.log('four',JSON.stringify(t),JSON.stringify(test(g,r,d))); }
for(const f of [[[14,2,-8],[-16,38,7],C,D],[[12,2,-8],[-14,38,7],C,D],[[12,2,-9],[-15,36,8],C,D],[[10,2,-8],[-14,34,7],C,D]]){ const {g,r,d}=shape({f,t:[40,52,49,34]}); console.log('cross',JSON.stringify(f.slice(0,2)),JSON.stringify(test(g,r,d))); }
