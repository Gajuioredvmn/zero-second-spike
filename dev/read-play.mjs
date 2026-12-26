// node dev/read-play.mjs — no renderer needed.
import assert from 'node:assert/strict';
import { Animator } from '../js/anim.js';
import { Match } from '../js/sim.js';

const p={s:1,x:0,z:.45,vx:4,vz:-1,team:0};
const b={...p,on:true,x:2,y:0,act:{k:'blk'}};
const m={players:[p,b]};
function read(a,t,extra={},left=false) {
  p.act=a;
  Animator.prototype.readPlay.call({p,left},t,extra,m);
  return extra.add||[];
}

const serve={k:'serve',style:'jump',rel:.2,tj:1,tc:1.32};
assert.deepEqual(read(serve,.23),[]);
const jump=read(serve,.58);
assert.ok(jump.length>0);
assert.notDeepEqual(jump,read({...serve,style:'float'},.58));
assert.deepEqual(read(serve,.95),[]);
assert.deepEqual(read(serve,1.32),[]);
const run={k:'hit',t0:0,tj:.8,tc:1.15,run:true,start:.15};
const wind=read(run,.58);
assert.ok(wind.length>0);
assert.deepEqual(wind,read({...run,decoy:true,tip:true,dirYaw:2},.58));
assert.deepEqual(wind,read({...run,opt:'Q',tgt:3},.58));
assert.deepEqual(read(run,.58,{ik:{k:'hit',w:.01}}),[]);
assert.deepEqual(read(run,.8),[]);
assert.deepEqual(read(run,1.15),[]);
assert.equal(read(run,.58,{},true)[1][0],6);
assert.equal(wind[1][0],13);
const block={k:'blk',t0:0,tgt:3};
const chase=read(block,.4);
assert.ok(chase.length>0);
assert.deepEqual(read({...block,tgt:-4},.4),chase);
assert.deepEqual(read({...block,wait:true},.4),[]);
b.x=.76;
const seal=read(block,.4);
assert.ok(seal[0][2]===0);
assert.ok(seal[1][2]>0 && seal[1][2]===-seal[2][2]);
// Ease into a close even if a teammate plants between two frames.
const actor={p};
function roll(t) {
  const S={};
  Animator.prototype.readPlay.call(actor,t,S,m);
  return S.add;
}
b.x=2;
const far=roll(.4);
b.x=.76;
const mid=roll(.416);
assert.ok(Math.abs(mid[0][2])<Math.abs(far[0][2]) && Math.abs(mid[0][2])>2);
assert.deepEqual(mid,roll(.416));
assert.ok(Math.abs(roll(.64)[0][2])<.05);
b.team=1;
assert.deepEqual(read(block,.4),chase);
p.vx=-4;
assert.equal(read(block,.4)[0][2],-chase[0][2]);
p.air={t0:.42};
assert.deepEqual(read(block,.55),[]);

// The load only softens after the animation's actual tip commitment.
// Test with identical clip time to isolate the shoulder rotation.
function turn(d,tip) {
  const actor={p,court:true,power:1,left:false,air0:{t0:.6},airL:.8};
  const S={};
  Animator.prototype.flair.call(actor,S,{k:'hit',tc:1,tip},{tk:0,arm:.3,hit:.6,ld:.9},.36,1+d);
  return Math.abs(S.add[1][3]);
}
assert.equal(turn(-.12,true),turn(-.12,false));
assert.ok(turn(-.09,true)>0 && turn(-.09,true)<turn(-.09,false));
assert.equal(turn(-.05,true),0);

// Trace real matches, counting movements rather than simulation states.
const samples={hit:0,blk:0,serve:0};
for(const [i,away] of ['iron','bolt','crown'].entries()){
  const match=new Match({human:null,away,seed:i+101,target:3});
  match.pauseLen=.05;
  const rigs=new Map(match.players.map(p=>[p,{p,left:p.d.lefty}]));
  for(let n=0;!match.over && n<6000;n++){
    match.update(1/30);
    for(const p of match.players) {
      const a=p.act;
      if(!p.on || !Object.hasOwn(samples,a.k)) continue;
      const S={};
      Animator.prototype.readPlay.call(rigs.get(p),match.t,S,match);
      if(!S.add) continue;
      assert.ok(S.add.flat().every(Number.isFinite));
      assert.ok(!(Math.abs(a.tc-match.t)<.05));
      samples[a.k]++;
    }
    match.ev.length=0;
  }
  assert.ok(match.over);
}
assert.ok(Object.values(samples).every(n=>n>0));
console.log('Live preparation frames',samples);
