// Rally reactions are sport gestures. Only a stopped ball runs this score.
// The opening answers the failed play. The next two decisions change both
// arms and the centre of mass. The player's own habit and reset finish it.
import { sign } from './signs.js';
import { styleFor,cast } from './misstep-style.js';
import { faultNames } from './faults.js';

export { styleFor,cast,faultNames };
export const count=100;
const start={
  timing:'bf.u.five:12,0,53 bf.u.five:12,0,53 n-9 d.052 p6 @oh',
  swing:'dn.n.soft lo.f.fist w-19 r8 n9 @shock',
  late:'fr.p.open hang f.052 h8 d.043 w12 @hurry',
  slip:'fl.D.open fl.D.open h7 n17 p6 @oh',
  dive:'knee knee h16 d.083 p10 u17 @pant',
  set:'bf.i.cup:5,0,63 bf.i.cup:5,0,63 n12 t5 @worry',
  net:'ch.i.fist:46,0,65 hang d.052 w12 n7 @tch',
  out:'hip dn.Y.soft u27 n-8 r-6 @blank',
  block:'fh.u.five fl.D.five n6 u-24 t6 @oh',
  stuffed:'fl.f.fist rb.i.fist h9 w-13 d.067 @ow',
  gap:'hang hip u-24 t-7 n9 @think',
  support:'hang hang u14 n4 @worry'
};
const catches=[
 ['沉肩握拳','lo.f.fist lo.f.fist p12 d.068 n9 s.028'],
 ['托起手心','fl.D.open hip w-12 n14 t6'],
 ['雙手扶膝','knee knee d.073 h19 p9 n-6'],
 ['轉頭看線','hang dn.n.one u31 w14 r-6 d.032'],
 ['叉腰仰頭','hip hip n-15 p-5 l.026 t-6'],
 ['縮手吸氣','cu.i.fist:55,0,0 cu.i.fist:55,0,0 n6 d.058 r6'],
 ['扶頸側身','nape hang w-15 t8 s.042 p6'],
 ['斜步伸臂','fr.u.flat lo.f.fist w13 f.068 d.043 p6'],
 ['按住額角','tp.i.flat:17,0,15 hip r9 p6 u-17'],
 ['攤手卸力','dn.Y.flat dn.Y.flat r-7 l.035 n8 t6']
];
const answer=[
 ['壓掌穩住','fl.d.flat fl.d.flat +pumpB.024x2.1 p7 h6 d.058'],
 ['舉掌認領','bf.u.five:57,0,54 hang w10 u23 n9'],
 ['側指落點','dn.n.one hip n15 w-19 r-6 f.05'],
 ['甩鬆雙手','lo.d.five lo.d.five +shakeM.035x2.1 w13 p5 l.023'],
 ['回身聽聲','back er.i.cup w-16 t-6 u-21 r8'],
 ['攏指默數','fc.D.three:40,0,0 lo.i.fist ~roll.8x2.1 n14 d.031'],
 ['托肘收拳','cn.a.fist hip u19 t8 p-4'],
 ['後展肩線','dn.n.soft back n-9 p-7 w17 l.028'],
 ['攥拳前壓','fr.f.fist:32,0,0 rb.i.fist p12 h8 d.064 f.078'],
 ['掌心向上','fl.D.cup:50,0,0 dn.Y.open s.068 w-13 r-6']
];
const settle=[
 ['直起身看網','hang hang n-6 p-4'],
 ['握拳回位','lo.f.fist hip w11 p4 n-5'],
 ['點頭接應','fl.d.soft hang n9 u15'],
 ['雙手收腰','hip hip n4 w-9 r6'],
 ['轉向後排','back hang u-22 w-15'],
 ['抬指再來','fc.u.one:48,0,0 hip r-6 n-4'],
 ['拍掌提醒','bf.u.flat:0,0,42 dn.n.soft u19 p4'],
 ['鬆開肩頸','dn.Y.soft dn.Y.soft p-6 l.021'],
 ['俯身備戰','lo.d.soft lo.d.soft d.065 p9 n-5'],
 ['抬頭確認','hip rb.i.fist u14 n-9 t6']
];
// Preferred reaction, calmer recovery, torso and face intensity, rhythm.
// These act on the biomechanics of the score, independently of handedness.
const temper={
  hot:   ['grit','burn',1.14,.94,0,8],
  fierce:['tch','glare',1.19,.91,5,8],
  sunny: ['oh','easy',.99,.96,9,3],
  clever:['think','focus',.90,1.02,3,5],
  cool:  ['blank','cool',.82,1.04,4,2],
  stoic: ['huff','calm',.77,1.09,1,0],
  gentle:['sorry','warm',.84,1.06,6,1],
  shy:   ['worry','shy',.85,1.05,8,4],
  dreamy:['phew','calm',.90,1.10,4,9],
  queen: ['bitter','bold',1.03,.99,8,7],
  prank: ['pout','smirk',1.04,.95,9,5]
};
const reaction={
  timing:[4,2],swing:[0,3],late:[7,1],slip:[1,5],dive:[2,0],set:[5,4],
  net:[8,8],out:[3,2],block:[1,3],stuffed:[6,7],gap:[3,4],support:[9,0]
};
const reset='p0 n0 r0 w0 t0 u0 d0 s0 f0 l0 h0';
export function dance(key,id,reason='slip',voice) {
  if(!Number.isInteger(id)||id<0||id>=count)throw RangeError('失誤動作編號');
  const v=styleFor(key,voice);
  const [look,finish,force,tempo]=temper[v.mood];
  const i=Math.floor(id/10), j=id%10;
  // A pair covers all 100 choices even for a player who always drops
  // the same receive. Each slot has a different recovery and finish.
  const [a,arm]=catches[i], [b,reply]=answer[j];
  const [z,end]=settle[(i*3+j*7+v.c)%10];
  const fault=start[reason]||start.gap;
  const help=reason==='support'||reason==='gap';
  const quiet=help && ['sorry','tch','bitter','pout','grit'].includes(look);
  const glance=quiet?'think':look;
  const eyes=help && ['burn','glare','smirk'].includes(finish)?'focus':finish;
  // Four distinct ways to regroup: finish the familiar ritual, lean
  // on a favourite pastime, or switch between them mid-thought.
  // Preserve order within each pair. Let the player orient herself
  // before, between or after the two beats, depending on the slot.
  const manner=(i+3*j+v.b)%4;
  const first=manner&1?v.first:v.one;
  const last=manner===1||manner===2?v.last:v.two;
  const beat=(Math.floor(id/4)+v.a)%4;
  const cue={
    a:arm+' @'+glance,
    b:reply+' @'+(j%3===0?'phew':eyes),
    c:first+' @'+(help?'worry':glance),
    d:last+' @'+(help?'warm':eyes)
  };
  const order=['acdb','cabd','acbd','abcd'][beat];
  const parts=[
    [0,.18,fault],
    [.21,.235,cue[order[0]]],
    [.55,.26,cue[order[1]]],
    [.94,.26,cue[order[2]]],
    [1.32,.26,cue[order[3]]],
    [1.73,.29,end+' @'+(j%3===2?'calm':'focus')]
  ];
  const J=sign(parts.map(([t,d,c])=>[(t*tempo).toFixed(3),reset,c,'/'+d].join(' ')).join('|')+' =2.56');
  const weight=help ? .79 : 1;
  for(const [, ,pose] of J.k)for(const k of ['pitch','tw','tilt','roll','side','fore','drop','lift','hinge']){
    if(pose[k])pose[k]*=force*weight;
  }
  J.mistake={id,key,reason,opening:a,answer:b,reset:z,habit:v.habit,
    detail:manner?v.echo:v.habit,order,manner};
  return J;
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
