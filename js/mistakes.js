// A miss has one physical thought. Look at what went wrong, let the
// weight settle there, then breathe out and find the court again.
import { PLAYERS } from './config.js';
import { ARM } from './joy.js';
import { styleFor,cast } from './misstep-style.js';
import { faultNames } from './faults.js';

export { styleFor,cast,faultNames };
export const count=100;

// Dominant and off arm. Resting hands are anchored to the pelvis or
// thigh and ride the weight shift. No counting, pointing or wrist loops.
const loose=ARM.hang, waist=ARM.hip, knee=ARM.knee;
const low=(x,y,z,curl=.39)=>['hips',x,y,z,-.1,-.92,.38,-1,0,-.12,.62,.06,-1,curl];
const trailing=low(.246,-.047,-.103);
const tight=low(.226,-.043,.067,1.32);
const rest=low(.225,-.021,.13);
const thigh=['knee',.017,.199,.073,-.12,-.92,.25,-.16,-.22,-.94,.79,.08,-.49,.39];
const palm=['hips',.177,.143,.327,-.3,.06,.94,-.08,.93,-.24,.7,-.15,-.94,.56];
const forearm=['hips',.173,.075,.28,-.28,-.35,.88,-.84,.39,-.18,.64,-.12,-.86,.58];
const akimbo=['hips',.178,.092,.053,-.22,-.93,.34,-.9,.12,-.44,1,.06,-.57,.34];
const open=low(.365,-.016,.112,.24);
const elbow=['hips',.198,.14,.193,-.13,-.11,.98,-.9,.06,-.29,.6,-.26,-1,1.32];
const brow=['head',.094,.119,.147,-.61,.73,.07,-.49,-.48,-.91,.95,-.86,-.1,.4];
const lowRest=low(.269,-.022,.221,.32);
const shift=low(.259,-.025,-.034,.42);

// First line of sight (positive nod looks down), followed by the end
// of the preceding effort. Do not re-enact the stroke after the whistle.
//                      expression  nod  yaw  pitch  fold  knees  arms
const missed={
  timing:['oh',      -13,  8, 3,  1,.047, rest,    loose],
  swing: ['shock',     6,-18, 6,  4,.019, trailing,rest],
  late:  ['hurry',    13, 25, 7,  6,.045, forearm,trailing],
  slip:  ['oh',       19,  3, 4,  4,.025, rest,    rest],
  dive:  ['pant',      6, 12,10, 18,.068, thigh,   thigh],
  set:   ['worry',    12, -6, 0,  0,.011, forearm,rest],
  net:   ['tch',      -2, -4, 1,  2,.021, tight,   shift],
  out:   ['blank',    -6, 26,-3,  0,.008, shift,   rest],
  block: ['oh',       10,-29, 0,  0,.027, rest,    shift],
  stuffed:['ow',      12,-12, 8,  6,.055, tight,   rest],
  gap:   ['think',    12, 23, 5,  2,.024, loose,   rest],
  support:['focus',    1,-11, 0,  0,.008, shift,   loose]
};

// One attitude held through the exhale. The arms can stay still while
// the jaw, shoulders and chest continue the same movement.
//             lead  trail   pitch hinge drop   nod turn roll twist shift
const response=[
  ['沉肩握拳', tight,tight,    8, 4,.049, 15,  0,  3,  4, .021],
  ['低頭看手', palm,loose,    6, 6,.024, 21, 11, -5,  7, .031],
  ['扶膝喘氣', knee,knee,    14,27,.098,  2,  4,  0,  0, .001],
  ['側身找線', trailing,rest, 1, 4,.019,  9, 26, -4, 23, .062],
  ['叉腰仰頭', waist,waist,  -5, 0,.009,-19, -5, -3, -6,-.036],
  ['回頭望場', loose,akimbo,  1, 0,.014,  4,-24,  5,-18,-.055],
  ['垂頭歎氣', lowRest,rest,  11,10,.046, 21, -6,  4, -8,-.017],
  ['撐腿緩氣', knee,shift,   10,22,.084, -4,  9,-10, 11, .048],
  ['抹額停頓', brow,loose,    4, 1,.021,  8,  4,  4,-11,-.041],
  ['鬆肩吐氣', open,open,    -2, 0,.028, -8,  6, -3,  5, .025]
];
// Where the released weight comes to rest. These are stances, not
// another gesture. The finishing gaze can give way to a real teammate.
const resets=[
  ['放鬆站直',  loose,loose,    0, 0,.002,  1,  0,  0,  0, .002],
  ['側身站穩',  waist,loose,   -2, 0,.009, -2, 11, -5,  8, .055],
  ['抬眼看網',  waist,waist,   -3, 0,.008, -8, -2,  0,  0, .001],
  ['俯身回位',  thigh,thigh,    9,16,.072, -8,  3,  0,  0, .003],
  ['轉向後排',  loose,waist,    1, 0,.006,  4,-24,  5,-19,-.057],
  ['回看落點',  trailing,rest,  3, 4,.015, 14, 20, -3, 24, .042],
  ['收肘定神',  elbow,loose,    3, 1,.018,  0,  6, -2, -8, .003],
  ['展肩吸氣',  trailing,trailing,-5,0,.004,-6, -8,  2, -6,-.025],
  ['沉住重心',  shift,thigh,    5,14,.067, -5,-10,  8,-13,-.054],
  ['壓低備戰',  forearm,forearm,7, 8,.059, -9,  0,  0,  0, .002]
];
// Face, recovery, scale, delay, favourite response & stance.
const temper={
  hot:   ['grit','burn',1.06,-.03,0,6],
  fierce:['tch','glare',1.10,-.04,7,9],
  sunny: ['oh','easy',.99,0,9,3],
  clever:['think','focus',.90,.06,3,5],
  cool:  ['blank','cool',.85,.08,5,2],
  stoic: ['huff','calm',.80,.04,1,0],
  gentle:['sorry','warm',.87,.03,6,0],
  shy:   ['worry','shy',.89,.07,6,4],
  dreamy:['phew','calm',.91,.09,4,7],
  queen: ['bitter','bold',.97,.05,4,1],
  prank: ['pout','smirk',.99,0,9,1]
};
const reaction={
  timing:[4,2],swing:[0,6],late:[7,5],slip:[1,3],dive:[2,8],set:[1,4],
  net:[6,0],out:[3,5],block:[5,4],stuffed:[0,9],gap:[3,4],support:[5,0]
};
// Acceleration, time holding the breath, turn of the head and torso.
const rhythms={
  '斷':[.80,-.036,.83,1.05],'彈':[.93,-.075,.90,1.12],'框':[.94,.10,1.15,.84],
  '舒':[1.11,.08,.87,.98],'線':[1.04,.04,1.21,1.03],'定':[1.01,.14,.82,.78],
  '滑':[1.1,-.02,.99,1.13]
};

function weight(row,v,force,mirror,active) {
  const [,a,b,pitch,hinge,drop,nod,turn,roll,tw,shift]=row;
  const [, ,look,move]=rhythms[v.rhythm];
  const bias=active?1:.57;
  // Place the centre over the loaded leg. Never mirror the ball or move
  // the planted foot to get the angle. Lead hands follow handedness.
  const dx=shift*move+v.side*.002*bias;
  return {a,b,pitch:pitch*force,hinge:hinge*force,drop:drop*force,nod:nod*force,
    turn:mirror*turn*look,tilt:mirror*(v.side*.39*bias-roll*.38),
    roll:mirror*roll*force,tw:mirror*tw*move,shift:mirror*dx,
    bank:-mirror*dx*44,ahead:v.fore*.002*bias,lift:active?-.024:.002};
}
function incident(v,reason,side) {
  const [face,nod,turn,pitch,hinge,drop,a,b]=missed[reason]||missed.gap;
  return {face,pose:{a,b,nod,turn:turn*side,pitch,hinge,drop,
    roll:side*v.side*.28,tw:turn*.39*side,shift:side*v.side*.001,
    ahead:v.fore*.0015,bank:0,tilt:0,lift:.014}};
}
function release(p) {
  // Arms are already at rest. Breathing moves the torso only.
  const {a,b,...rest}=p;
  return rest;
}

export function dance(key,id,reason='slip',voice) {
  if(!Number.isInteger(id)||id<0||id>=count)throw RangeError('失誤動作編號');
  const v=styleFor(key,voice);
  const i=Math.floor(id/10),j=id%10;
  const [feel,finish,force,delay]=temper[v.mood];
  const [speed,wait]=rhythms[v.rhythm];
  const other=reason==='support'||reason==='gap';
  const mirror=PLAYERS[key]?.lefty?1:-1;
  const {face,pose}=incident(v,reason,mirror);
  const main=response[i],end=resets[j];
  const lean=weight(main,v,force,mirror,true);
  const stand=weight(end,v,force,mirror,false);
  // A teammate keeps her own feet and hands quiet. Someone already
  // crouching may rest on a thigh. No one copies the striker's response.
  if(other) {
    const watching=reason==='gap';
    const glance=watching?23:7+(i%4)*3,dir=mirror*(j%2?1:-1);
    const waitOn=i%4;
    const hold={...pose,nod:watching?12:2+i%5,tw:dir*glance*.63,turn:dir*glance,
      roll:dir*2,drop:waitOn===1?.029:.008,hinge:waitOn===1?5:0,
      a:waitOn===1?thigh:loose,b:waitOn===2?waist:loose,shift:dir*.028};
    return {
      k:[[0,.41,pose],[.27+delay,.66,hold],[1.61,.7,{...release(hold),turn:0,tw:0,nod:1,lift:-.012,shift:dir*.014}]],
      T:2.56,e:[[0,face],[1.39,'calm']],
      mistake:{id,key,reason,habit:v.habit,opening:watching?'回看空檔':'留意隊友',reset:'準備下一球',at:.51,back:1.69,focus:1,other}
    };
  }
  const catchAt=.205+delay+.027*((j+v.c)%5);
  const reach=(i===8?.67:i===2||i===7?.56:.47)*speed;
  const settle=catchAt+reach;
  const recover=Math.max(settle+.43,1.36+wait+(v.pace-1)*.59+.053*((i+2*j+v.c)%5));
  const rise=Math.min(2.53-recover,(i===8?.78:.66)*v.pace);
  // Averted eyes start the turn. Shoulders and hip follow; the hand
  // retains the same destination throughout the breath.
  const k=[
    [0,.29,pose],
    [catchAt,.31*speed,{turn:lean.turn,nod:lean.nod,tilt:lean.tilt}],
    [catchAt+.063,reach,lean],
    [settle+.075,.42,{lift:-.038,drop:lean.drop+.009,pitch:lean.pitch+1.8}],
    [recover-.10,.36,{nod:stand.nod,turn:stand.turn,tilt:stand.tilt}],
    [recover,rise,stand]
  ];
  return {k,T:2.56,e:[[0,face],[catchAt+.075,feel],[recover+.09,finish]],
    mistake:{id,key,reason,opening:main[0],reset:end[0],habit:v.habit,at:catchAt,back:recover,focus:2,other}};
}

// Aim the first glance before the card is evaluated. The ball keeps
// bouncing after the whistle, so capture its position just once. A
// player looking behind her turns as far as her shoulders allow.
export function watchLoss(J,p,target) {
  if(!target || !Number.isFinite(target.x+target.z+p.yaw))return;
  const dx=target.x-p.x,dz=target.z-p.z,r=Math.hypot(dx,dz);
  if(r<.11)return;
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const angle=Math.atan2(c*dx-s*dz,s*dx+c*dz)*180/Math.PI;
  const q=J.k[0][2],{reason,other}=J.mistake;
  const turn=Math.min(36,Math.max(-36,angle*.68));
  q.turn=turn;
  q.tw=turn*.42;
  if(reason!=='support' && reason!=='net') {
    const height=(p.d.h*.91-(target.y??0))/r;
    q.nod=Math.max(-14,Math.min(24,Math.atan(height)*48-q.pitch-q.hinge));
  }
  if(other) {
    const follow=J.k[J.mistake.focus][2];
    follow.turn=turn*.74;follow.tw=turn*.64;
    follow.shift=Math.sign(turn)*Math.abs(follow.shift);
  }else if(J.mistake.opening===response[3][0]){
    const aim=J.k[J.mistake.focus][2],side=Math.sign(turn)||1;
    aim.turn=J.k[1][2].turn=side*Math.abs(aim.turn);
    aim.tw=side*Math.abs(aim.tw);
    aim.shift=side*Math.abs(aim.shift);
    aim.bank=-aim.shift*44;
  }
}
// A small local history survives saving a career, changing opponents and
// replaying the same error. No consumed randomness in the match simulation.
export function drawLoss(p,reason,memo,others=new Set()){
  const key=p.key, voice=p.d?.voice, v=styleFor(key,voice);
  // Encouraging a teammate never spends the player's personal takes.
  const db=reason==='support'||reason==='gap' ? (memo.supportMoves??={}) : (memo.lossMoves??={});
  const prior=db[key];
  const ids=Array.isArray(prior)
    ? [...new Set(prior.filter(n=>Number.isInteger(n)&&n>=0&&n<count))] : [];
  const seen=new Set(ids.length===count?[]:ids);
  const prev=ids.at(-1), [pref,close]=reaction[reason]||reaction.gap;
  const [,,,,mood,reply]=temper[v.mood];
  const recent=ids.slice(-3);
  let chosen,best=-Infinity;
  for(let n=0;n<count;n++){
    if(seen.has(n))continue;
    const i=Math.floor(n/10),j=n%10;
    const previous=recent.some(k=>Math.floor(k/10)===i || k%10===j);
    const fit=(i===pref?3.1:0)+(j===close?2.5:0)+(i===v.a?2.7:0)+(j===v.b?2.1:0)
      +(i===mood?1.3:0)+(j===reply?1.1:0);
    const score=fit+Math.random()*3.3-(previous?4.1:0)-(n===prev?50:0)
      -(others.has(i)?12:0)-(others.has(j+10)?9:0);
    if(score>best){best=score;chosen=n;}
  }
  others.add(Math.floor(chosen/10));others.add(10+chosen%10);
  db[key]=[...seen,chosen];
  return dance(key,chosen,reason,voice);
}
