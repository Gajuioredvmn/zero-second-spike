// writes the two hands of a clasp solution as triangles in the platform frame: node dump2.mjs [clasp.json] [out.json] [pitchDeg]
import * as T from '/tmp/hand/two.mjs'; import { unpack } from '/tmp/hand/clasp2.mjs'; import { pose } from '/tmp/hand/pen.mjs'; import fs from 'fs';
const J=JSON.parse(fs.readFileSync(process.argv[2]||'/tmp/hand/clasp.json')), { L, R, hl, hr }=unpack(J.v), M=T.M;
const PL=pose(L.g,L.r,L.d,true).map(p=>hl.to(p)), PR=pose(R.g,R.r,R.d,true).map(p=>hr.to(p));
fs.writeFileSync(process.argv[3]||'/tmp/hand/two.json',JSON.stringify({ L:PL, R:PR, I:Array.from(M.I), X:Array.from(M.X) })); console.log('ok',PL.length);
