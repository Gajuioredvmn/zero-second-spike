import * as T from '/tmp/hand/two.mjs'; import * as H from '/home/claude/volley/game/js/hand.js'; import { unpack } from '/tmp/hand/clasp.mjs'; import { test } from '/tmp/hand/pen.mjs'; import fs from 'fs';
const J=JSON.parse(fs.readFileSync(process.argv[2]||'/tmp/hand/clasp.json')); const { L, R }=unpack(J.v);
console.log('R fill ',JSON.stringify(test(R.g,R.r,R.d,{fill:true}))); console.log('R plain',JSON.stringify(test(R.g,R.r,R.d,{fill:false})));
console.log('L fill ',JSON.stringify(test(L.g,L.r,L.d,{fill:true}))); console.log('L plain',JSON.stringify(test(L.g,L.r,L.d,{fill:false})));
const S=await import('/home/claude/volley/game/js/signs.js'); const sh=T.shape(S.HANDS.fist); console.log('fist  fill',JSON.stringify(test(sh.g,sh.r,sh.d,{fill:true})),' plain',JSON.stringify(test(sh.g,sh.r,sh.d,{fill:false}))); console.log('fist t',JSON.stringify(S.HANDS.fist.t), 'thumb',JSON.stringify(S.HANDS.thumb?.t), JSON.stringify(S.HANDS.thumb?.f));
if(S.HANDS.thumb){ const s2=T.shape(S.HANDS.thumb); console.log('thumb fill',JSON.stringify(test(s2.g,s2.r,s2.d,{fill:true})),' plain',JSON.stringify(test(s2.g,s2.r,s2.d,{fill:false}))); }
