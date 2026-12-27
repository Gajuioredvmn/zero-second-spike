// node dev/court-routes.mjs
// Deterministic route-selection checks. This drives the real onBall entry
// point with controlled timings. It does not measure in-match frequency,
// solve contacts (dev/contacts.mjs) or count complete off-ball animations.
import assert from 'node:assert/strict';
import { PLAYERS } from '../js/config.js';
import { onBall } from '../js/onball.js';
import { strikeNames } from '../js/strikeStyle.js';
import { digStyleNames } from '../js/digStyle.js';
import { netNames } from '../js/netStyle.js';

const routes = [
  ['strikeStyle', strikeNames, 36, {
    jump:{k:'serve',style:'jump'}, float:{k:'serve',style:'float'},
    wing:{k:'hit',opt:'L'}, pipe:{k:'hit',opt:'P'}, quick:{k:'hit',opt:'Q'},
    slide:{k:'hit',opt:'R',how:'slide'}
  }],
  ['digStyle', digStyleNames, 37, {
    serve:{}, drive:{}, flank:{how:'lunge'}, short:{how:'stepin'},
    high:{style:'over'}, dig:{}, dive:{style:'dive'}, slide:{style:'dive',how:'slide'},
    roll:{style:'dive',how:'roll'}, sit:{style:'sit'}, early:{whiff:true}, late:{}
  }],
  ['netStyle', netNames, 24, {
    sets:{k:'set'}, low:{k:'set',how:'bump'}, walls:{k:'blk'}, close:{k:'blk'}
  }]
];
const floorTime = {dive:1,slide:.72,roll:.95,sit:1.55};

function player(key,m={state:'set',rally:0,opt:{seed:204}}) {
  const p={key,d:PLAYERS[key],on:true,s:1,x:0,z:0,yaw:0,team:0,vz:2.1};
  // The recovery branch only needs the wrists and hips clear of the floor.
  return {m,p,c:{wp:Array(17).fill({y:.75})}};
}

// Times are relative to the incoming ball. Use the same rig for each
// attempt so the short-term history is exercised across consecutive plays.
function attempt(rig,field,names,family,plan) {
  const {p,m}=rig, dig=field==='digStyle', block=plan.k==='blk';
  const t0=3*m.rally++, tc=t0+1;
  let a=p.act={k:'recv',style:'plat',...plan,t0,start:t0+.1,run:true,fl:.3,
    rel:t0+.22,tj:tc-.32,p:{x:.24,y:.5,z:0},...(block?{bt:tc}:{tc})};
  const floor=dig && floorTime[family];
  p.down=-1; p.fell=rig.airA=rig.air0=null;
  p.vx=family==='close'?3:1;
  m.lastTouch=p;
  m.state=a.k==='serve'?'toss':dig||a.k==='set'?'pass':'set';
  m.dig=dig?{spd:family==='drive'?20:10,info:{serve:family==='serve'}}:null;
  const air=block||a.k==='hit'||a.style==='jump';
  const label=p.key+' '+field+' '+family;
  let id,pre=false,post=false,peak=0;
  for(let frame=family==='late'?0:-30; frame<=(floor?Math.ceil(30*(floor+.12)):16); frame++) {
    const t=tc+frame/30;
    // The chosen hitter gets a new assignment object with the same
    // approach token once the set is confirmed.
    if(frame===-15 && a.k==='hit')a=p.act={...a};
    if(frame===0) {
      if(a.k==='set'){
        m.state='set';
        // A new action object on release must not consume a second route.
        p.act={...a,t0:t,after:true,dir:m.rally%2?'front':'back'};
      }
      if(a.k==='hit'||a.k==='serve'){a.done=true;a.tip=m.rally%3===1}
      if(family==='late')a.none=t;
      if(floor){p.fell=a;p.down=tc+floor}
    }
    if(air && !rig.air0 && t>=a.tj){
      rig.air0={t0:a.tj,v:3.136};rig.airL=.64;rig.airA=a;
    }
    p.air=rig.air0&&t<a.tj+.64?rig.air0:null;
    const S={nofoot:!!(p.fell&&t<p.down-.10)};
    onBall(rig,S,t);
    if(Math.abs(frame)<=3 || S.nofoot){
      assert(!S.add && !S.plant && !S[field],label+' protected frame '+frame);
      continue;
    }
    const cue=S[field];
    if(!cue)continue;
    if(peak===0){
      const locked={ik:{w:1}};
      onBall(rig,locked,t);
      assert(!locked.add&&!locked.plant&&!locked[field],label+' IK ownership');
    }
    const weight=S[field+'Weight'];
    assert(weight>0&&weight<=1,label+' weight');
    assert.equal(names[cue.id],cue.name,label);
    assert(S.add?.length && S.add.every(row=>row.every(Number.isFinite)),label);
    if(S.plant)assert(S.plant.every(Number.isFinite),label);
    if(!id)id=cue.id;
    assert.equal(cue.id,id,label+' changed mid-action');
    if(frame<0)pre=true;else post=true;
    peak=Math.max(peak,weight);
  }
  assert(peak>.18,label+' did not reach a visible pose');
  if(family!=='late' && family!=='sit')assert(pre,label+' no approach');
  if(family!=='early')assert(post,label+' no recovery');
  return id;
}

for(const [field,names,count,cases] of routes){
  const expected=Object.keys(names);
  assert.equal(expected.length,count,field);
  for(const key of Object.keys(PLAYERS)){
    const rig=player(key);
    for(const [family,plan] of Object.entries(cases)){
      const pool=expected.filter(id=>id.split(/[:-]/)[1]===family);
      assert(pool.length,family);
      const used=new Set(),recent=[];
      for(let n=0;n<2*pool.length;n++){
        const id=attempt(rig,field,names,family,plan);
        assert(!recent.includes(id),key+' repeated '+id);
        recent.unshift(id);
        recent.length=Math.min(recent.length,field==='netStyle'?3:1);
        used.add(id);
      }
      assert.deepEqual(used,new Set(pool),key+' '+family);
    }
  }
  console.log(field,count,'routes for each of',Object.keys(PLAYERS).length,'controlled profiles');
}

// A previously visible dig can turn into a miss or a knockdown. Both
// reactions must stay attached to the original approach in the log.
for(const fell of [false,true]){
  const rig=player('libero'), {m,p}=rig;
  const a=p.act={k:'recv',style:'plat',t0:0,tc:1,sd:1};
  m.state='pass';
  onBall(rig,{},.3);
  const entry={},exit={};
  onBall(rig,entry,.53);
  assert(entry.digStyle);
  if(fell){
    a.style='sit';p.fell=a;p.down=2.55;
  }else a.none=1;
  onBall(rig,{},1);
  onBall(rig,exit,fell?2.33:1.25);
  assert.deepEqual(exit.digStyle,entry.digStyle);
}

// Simultaneous blockers should not copy a teammate's closing step.
const match={state:'set',rally:0,opt:{seed:42}};
const front=['ace','setter','quick'].map(k=>player(k,match));
for(let n=0;n<12;n++){
  const unique=new Set();
  match.rally++;
  for(const rig of front){
    const t=2*n;
    rig.p.act={k:'blk',t0:t,tj:t+.5,bt:t+.8};
    rig.p.vx=2;
    onBall(rig,{},t+.03);
    const S={};
    onBall(rig,S,t+.25);
    assert(S.netStyleWeight>.3);
    unique.add(S.netStyle.id);
  }
  assert.equal(unique.size,3,'repeated three-player block');
}
console.log('Approach/recovery continuity, contact windows and simultaneous blocks OK');
