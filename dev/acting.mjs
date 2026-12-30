// One frame per situation. No point, album, random blink, pupil position,
// eye glint, colour, transition frame or face-camera distance in the count.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Face,loadFace,PT} from '../js/face.js';
import {Mimic} from '../js/mimic.js';
import {PLAYERS} from '../js/config.js';
import {lookOf} from '../js/looks.js';
import {SIGNATURE} from '../js/arts.js';
import {playsBySituation} from '../js/offball.js';
import {Exertion,rallyFeeling,courtExpression} from '../js/exertion.js';

globalThis.fetch=path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
const src=await loadFace();
const parts=[PT.line,PT.brow,PT.mouth];
const landmarks=parts.flatMap(k=>Array.from(src.part.keys()).filter(i=>src.part[i]===k)
  .filter((_,i,list)=>i%Math.max(1,Math.floor(list.length/54))===0));
const axes=landmarks.flatMap(i=>[i*3,i*3+1]); // projected front view
const states={
  normal:{},defend:{score:[8,10]},finish:{score:[10,8]},level:{score:[10,10]},
  winded:{heat:.79},endurance:{cross:6},reset:{streak:[0,4]},confidence:{streak:[3,0]}
};
const common=[
  ['set',{T:.72,grade:'g'}],['set',{T:.36}],['set',{how:'bump',T:.56}],
  ['recv',{style:'plat',speed:10}],['recv',{style:'over',speed:12}],
  ['recv',{style:'dive',speed:21,dive:true}],['recv',{style:'dive',dive:true,sw:true,speed:13}],
  ['recv',{style:'plat',speed:25}],['shank',{speed:24}]
];
const front=[
  ['attack',{kind:'spike',speed:25,charge:1}],['attack',{tip:true}],
  ['attack',{kind:'roll',speed:11}],['serve',{style:'jump',speed:22,charge:.75}],
  ['serve',{style:'float',speed:14}],['block',{result:'stuff'}],
  ['block',{result:'touch'}],['block',{result:'side'}],['block',{result:'touch',blast:true}]
];
const fu=Object.fromEntries(['uFx','uEP','uLook','uMO','uSh','uXe'].map(n=>[n,{value:{set(){}}}]));
function rigFor(key,context,team){
  const {score=[3,3],cross=2,heat=.25,streak=[0,0]}=context;
  const p={key,on:true,team,x:0,z:0,yaw:0,act:{k:'ready'}};
  const side=ar=>team?[ar[1],ar[0]]:ar;
  const m={state:'pass',score:side(score),cross,streak:side(streak),opt:{target:11}};
  const effort=new Exertion(.4);
  effort.heat=heat;
  return {p,m,effort,S:{}};
}
function draw(rig,face,distinct){
  const cue=SIGNATURE[rig.p.key];
  const target=courtExpression(rig,1,cue);
  assert(target);
  const model={fu,face:{apply(){}}};
  const mi=new Mimic(model);
  mi.next=1;
  mi.jt=1;
  for(let i=0;i<6;i++)mi.update(1/30,1,'calm',null,0,0,target);
  const w=model.face.live;
  for(const [k,v] of Object.entries(w)){
    assert(src.M[k]||k==='TEETH',k+' missing facial shape');
    assert(v.every(Number.isFinite));
  }
  face.apply(w);
  const xy=Float32Array.from(axes,i=>face.pos.array[i]*1000);
  // Reject near-identical drawings. At least five vertices on the brows,
  // lips or lid lines must move 0.4 mm in projection (without head turn).
  for(const other of distinct){
    let count=0;
    for(let i=0;i<xy.length;i+=2){
      if((xy[i]-other[i])**2+(xy[i+1]-other[i+1])**2>.16 && ++count===5)break;
    }
    if(count<5)return;
  }
  distinct.push(xy);
}
let min=Infinity,most=0,fewest,players=0;
for(const [key,player] of Object.entries(PLAYERS)){
  if(process.env.ONLY&&!process.env.ONLY.split(',').includes(key))continue;
  const face=new Face(src,lookOf(key).shape);
  const distinct=[],libero=player.pos==='自由球員';
  for(const [mood,context] of Object.entries(states)){
    const team=players%2;
    const rig=rigFor(key,context,team);
    assert.equal(rallyFeeling(rig.m,rig.p,rig.effort),mood);
    for(const k of Object.keys(playsBySituation)){
      if(libero && ['shade','close','offer'].includes(k))continue;
      if((mood==='endurance') && ['send','take'].includes(k))continue;
      rig.coverBeat={key:k};
      rig.S={cp:{},offBall:{side:1,u:.5,w:1}};
      draw(rig,face,distinct);
    }
    for(const [type,info] of libero?common:common.concat(front)){
      if(mood==='endurance'&&type==='serve')continue;
      const rig=rigFor(key,context,team);
      rig.p.act={...info,k:'ready'};
      rig.effort.contact({p:rig.p,type,...info},false);
      rig.effort.heat=context.heat??.25;
      rig.effort.clock+=.085;
      draw(rig,face,distinct);
    }
    rig.m.state='point';
    assert.equal(courtExpression(rig,1,SIGNATURE[key]),undefined);
  }
  if(process.env.TRACE)console.log(key,distinct.length);
  if(min>distinct.length){min=distinct.length;fewest=key;}
  most=Math.max(most,distinct.length);
  players++;
}
console.log(players,'players, live expression samples after geometric deduplication',min,'to',most,'minimum',fewest);
assert(min>100 && players>0);
