// the same quantities from a solved grip: left wrist and left hand's directions seen from the right hand
import { unpack } from '/tmp/hand/clasp2.mjs'; import fs from 'fs'; let v=JSON.parse(fs.readFileSync(process.argv[2])).v; if(v.length===25) v=[...v,87,113,84,113,82,112,83,111]; const { o, hl, hr }=unpack(v);
// right hand's frame in platform coords: its bone x axis is -F (mirror), -y is the palm, z = x cross y
const FR=hr.F, PR=hr.P, x=FR.map(v=>-v), y=PR.map(v=>-v), z=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]; const to=p=>[p[0]*x[0]+p[1]*x[1]+p[2]*x[2],p[0]*y[0]+p[1]*y[1]+p[2]*y[2],p[0]*z[0]+p[1]*z[1]+p[2]*z[2]];
console.log(JSON.stringify({ d:to([o.sL,o.uL,o.dL]).map(v=>+v.toFixed(4)), FL:to(hl.F).map(v=>+v.toFixed(3)), PL:to(hl.P).map(v=>+v.toFixed(3)) }));
