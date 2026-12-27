// node dev/fan-pairs.mjs — paired seating, timed acknowledgment and hand contacts.
import assert from 'node:assert/strict';
import { Vector3 } from '../js/vendor/three.module.min.js';
import { casting,writeFan } from '../js/supporter.js';
import { Stands } from '../js/stands.js';

const seats=Stands.prototype.places.call({});
const traits=new Float32Array(seats.length*4);
let seed=237;
const random=()=>(seed=seed*16807%2147483647)/2147483647;
seats.forEach((seat,i)=>traits.set([random(),Stands.prototype.section.call({hostSide:1},seat),i%16,random()],4*i));
const palette=Array.from({length:3},()=>Array(8).fill(['#ff3b10','#eeeeee']));
const fans=casting(seats,traits,palette);
const u={uOrigin:{value:1},uHush:{value:0},uTime:{value:5},uBreak:{value:{y:0,z:0,w:.9}},
  uWatch:{value:{x:0,y:3,z:0}},uWave:{value:{x:0,y:1}},uBanks:{value:{x:0,y:0,z:0,w:0}},
  uCall:{value:{z:2.2}},uCheer:{value:{x:.16,y:.16}}};
const data=new Float32Array(52*4);
const point=(n,x,y,z)=>new Vector3(...[0,4,8].map(d=>{
  const i=n*12+d;
  return data[i+3]+data[i]*x+data[i+1]*y+data[i+2]*z;
}));
function sample(f){
  writeFan(f,u,data,0);
  const palm=f.pair>0?10:4;
  const heading=(f.co*data[14]-f.si*data[22])*f.pair;
  return {hand:point(palm,0,.45,.022),heading,face:data[49*4+1]};
}
let contacts=0,duets=0;
for(let i=0;i<fans.length;i++){
  const a=fans[i];if(!a.pair)continue;
  const b=fans[++i];
  assert(a.pair===-b.pair && a.duet===b.duet && a.club===b.club);
  assert(a.bank===b.bank && a.y===b.y && a.prop===0 && b.prop===0);
  const phase=6.6+2.6*a.duet;
  u.uResponse={value:{turn:0,saveAge:10}};
  u.uBreak.value.y=10;u.uBanks.value.y=1;
  // Alternate speaker and listener on successive beats.
  for(let round=2;round<=3;round++){
    u.uTime.value=(round-a.duet)*phase+.61;
    const leftLeads=a.pair===(round%2?1:-1);
    const speaker=sample(leftLeads?a:b);
    const listener=sample(leftLeads?b:a);
    assert(speaker.heading>.88 && listener.heading>.86);
    assert(speaker.face===1 || speaker.face===2);
    assert(listener.face===0 || listener.face===2);
    duets++;
  }
  u.uBanks.value.y=0;
  u.uBreak.value.z=a.club;
  const delay=.035*a.y+(a.bank===1?0:.18)+.31*a.duet;
  // The partners change with the score. Their common clock must
  // survive a delayed rise, including when a reversal triggers it.
  let joined=0;
  for(const turn of [0,1,2,3,4,5,6,7]){
    u.uResponse.value.turn=turn;
    u.uResponse.value.flip=turn%2===1;
    const meet=(a.duet+turn*.381966)%1<.71;
    if(meet)joined++;
    for(const sec of [.2,.83,.92,1.5]){
      u.uBreak.value.y=delay+sec;
      const l=sample(a),r=sample(b),gap=l.hand.distanceTo(r.hand);
      if(meet && sec>.8 && sec<1){
        assert(gap<.00001 && l.heading>.85 && r.heading>.85);
        contacts++;
      }else assert(gap>.035);
    }
  }
  assert(joined>0 && joined<8);
}
assert(duets>300 && contacts>150);
console.log(duets,'alternating exchanges and',contacts,'paired palm samples OK');
