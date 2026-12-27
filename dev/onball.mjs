// node dev/onball.mjs — all live pickup / follow-through paths; actual
// collision checks are in dev/contacts.mjs, using the complete skinning rig.
import assert from 'node:assert/strict';
import { onBall, onBallNames } from '../js/onball.js';
import { PLAYERS } from '../js/config.js';

const used=new Set(), players=new Set();
const script=[
  {k:'serve',style:'jump',rel:.2},{k:'serve',style:'float',rel:.34},
  {k:'recv',style:'plat'},{k:'recv',style:'over'},{k:'recv',style:'dive'},
  {k:'set'}, {k:'set',how:'bump'}, {k:'set',dir:'back'},
  {k:'hit',run:true}, {k:'hit',run:true,how:'slide'}, {k:'hit',run:true,tip:true},
  {k:'blk'}, {k:'blk',bt:1.12}
];
function run(key,move) {
  // Read-only match data. Each test runs one unbroken, at-speed exchange.
  const a=Object.freeze({t0:0,start:.1,tj:.8,tc:1.12,done:true,...move});
  const p=Object.freeze({key,on:true,act:a,d:PLAYERS[key],vx:0,s:1});
  const m=Object.freeze({state:'set',lastTouch:a.k!=='blk'||a.bt ? p : null});
  const rig={p,m};
  const times=[];
  for(let i=0;i<96;i++){
    const t=i/60,S={};
    if(i===48&&a.k==='blk') {
      rig.air0={t0:a.tj,v:3.136};
      rig.airA=a;
      rig.airL=.64;
    }
    onBall(rig,S,t);
    if(Math.abs(t-a.tc)<.101 || a.k==='serve' && t<=a.rel ||
       a.style==='dive' && t>=a.tc-.29)assert.equal(S.add,undefined);
    if(S.onBall) {
      assert(onBallNames[S.onBall] && S.onBall.startsWith(a.k+':'));
      for(const [b,...rotation] of S.add){
        assert([1,2,3,4,6,7,13,14].includes(b));
        assert(rotation.every(n=>Number.isFinite(n)&&Math.abs(n)<18));
      }
      if(S.onBallWeight>.5)used.add(S.onBall);
    }
    times.push(S.add);
  }
  return times;
}
for(const key of Object.keys(PLAYERS)) {
  const pattern=script.map(a=>run(key,a));
  players.add(JSON.stringify(pattern));
  for (const frames of pattern) assert(frames.some(Boolean),key);
  // Feints and decoys do not telegraph the final choice on approach.
  const early=pattern[8].slice(0,62);
  assert.deepEqual(early,pattern[10].slice(0,62));
  assert.deepEqual(early,run(key,{k:'hit',run:true,decoy:true}).slice(0,62));
}
assert.equal(players.size,31);
assert.deepEqual(used,new Set(Object.keys(onBallNames)));
for(const flag of [{ik:{w:.1}},{hold:true},{solo:{}},{kick:{}},{exchange:{}},{cp:{}}]){
  const a={k:'set',t0:0,tc:.8},p={key:'setter',d:PLAYERS.setter,act:a,on:true};
  const rig={p,m:{state:'pass'}};
  for(let i=0;i<60;i++)onBall(rig,flag,i/60);
  assert.equal(flag.add,undefined);
}
console.log(players.size,'individual motion profiles,',used.size,'live movement phrases; contact and anticipation guards OK');
