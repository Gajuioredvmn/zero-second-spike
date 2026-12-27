// node dev/fan-rows.mjs — all tiers use the same crowd, also off the main camera.
import assert from 'node:assert/strict';
import * as T from '../js/vendor/three.module.min.js';
import { Stands,ROWS,Supporters } from '../js/stands.js';
import { casting,fanMesh,writeFan } from '../js/supporter.js';
import { profiles } from '../js/fan-art.js';

const seats=Stands.prototype.places.call({});
const section=q=>Stands.prototype.section.call({hostSide:0},q);
const palettes=Array.from({length:3},()=>Array(8).fill(['#ffffff','#172349']));
const traits=new Float32Array(seats.length*4);
let seed=43;
const next=()=>(seed=seed*16807%2147483647)/2147483647;
seats.forEach((q,i)=>traits.set([next(),next()<.13?2:section(q),i%16,next()],i*4));
const fans=casting(seats,traits,palettes);
assert.equal(fans.length,seats.length);
assert.equal(new Set(fans.map(f=>f.n)).size,profiles);
for(const filter of [f=>f.row<2,f=>f.row>=2&&f.row<ROWS,f=>f.row>=ROWS]){
  assert.equal(new Set(fans.filter(filter).map(f=>f.prop)).size,5);
}
const tris=[];
for(let l=0;l<3;l++){
  const mesh=fanMesh(l),a=mesh.attributes;
  assert(a.normal.array.every(Number.isFinite));
  assert(mesh.index.array.every(i=>i<a.position.count));
  assert.equal(a.uv.count,a.position.count);
  assert.equal(a.part.count,a.position.count);
  assert.equal(new Set(a.part.array.filter((_,i)=>i%2===0)).size,l?15:13);
  if(l===2){
    // The front neckline keeps a constant print scale even as the shirt
    // tapers. Each ring must run continuously around to the back seam.
    let prev=-1,rows=0,collar=0;
    for(let i=0;i<a.position.count;i++)if(a.part.getY(i)===4){
      const u=a.uv.getX(i),x=a.position.getX(i);
      assert(u>=0 && u<=1);
      if(u===0){assert(prev===-1 || prev===1);rows++}
      else assert(u>prev);
      prev=u;
      if(a.position.getY(i)>.44 && Math.abs(u-.5)<.055){
        assert(Math.abs(x-(u-.5)*.99)<.002);
        collar++;
      }
    }
    assert(prev===1 && rows>=12 && collar>=10);
  }
  if(l===2) for(const b of [2,8]){
    // The two elbow sections must meet on an identical ring. Skinning
    // transports those coordinates in a shared frame at the bend.
    const elbow=[[],[]], fingers=new Map();
    for(let i=0;i<a.position.count;i++){
      const bone=a.part.getX(i), y=a.position.getY(i), tag=a.uv.getX(i);
      if(tag===3 && ((bone===b && y===1)||(bone===b+1 && y===0)))
        elbow[bone-b].push([a.position.getX(i),a.position.getZ(i)]);
      if(bone!==b+2 || tag>=0)continue;
      if(!fingers.has(tag))fingers.set(tag,new Set());
      fingers.get(tag).add(a.uv.getY(i));
    }
    assert.ok(elbow[0].length>=7);
    assert.deepEqual(elbow[0],elbow[1]);
    assert.ok(fingers.has(-2) && fingers.has(-3));
    assert.equal(fingers.size,6); // palm, thumb, four distinct finger lengths
    for(const sections of fingers.values()){
      assert.ok(sections.has(0) && sections.has(1) && sections.size>=6);
    }
  }
  tris.push(mesh.index.count/3);
}
// 231/1368/5848 triangles. Close mesh includes 768 for the shaped shirt,
// 1320 for arms and cuffs, and 1474 for the fallback head.
assert(tris[0]<260 && tris[1]<1400 && tris[2]<5900);
const s=new Supporters('iron'), cam=new T.PerspectiveCamera();
const u={uResponse:{value:s.response},uCall:{value:s.call},uBreak:{value:s.reaction},uWatch:{value:s.watch},
  uTime:{value:4},uOrigin:{value:1},uWave:{value:new T.Vector2()},uCheer:{value:new T.Vector2(.16,.16)},
  uBanks:{value:new T.Vector4()},uHush:{value:0}};
const data=new Float32Array(52*4);
function at(b,dx=0,dy=0,dz=0){
  const p=b*12;
  return new T.Vector3(...[p,p+4,p+8].map(i=>data[i]*dx+data[i+1]*dy+data[i+2]*dz+data[i+3]));
}
const seen=new Set();
const counts=[];
for(const win of [0,1]){
  let up=0,down=0;
  s.event({type:'floor',pos:{x:1}});
  s.event({type:'point',win,rally:8});
  for(const sec of [0,.2,.41,.72,1.6,2.6,4.65]){
    s.age=sec;s.frame(0,{state:'point',serving:win,ball:{x:.3,y:3,z:2}},sec*2.86,cam);
    u.uTime.value=4+sec;
    for(const fan of fans){
      writeFan(fan,u,data,0);
      assert(data.every(Number.isFinite));
      if(sec===1.6 && fan.club===win){
        if(at(0).y-fan.y>.8){up++;seen.add(fan.row);}
        else if(at(0).y-fan.y<.53)down++;
      }
      if(sec===4.65 || fan.club===1-win)assert(at(0).y-fan.y<.53);
      for(const side of [0,1]){
        const b=2+side*6;
        assert(at(b,0,1).distanceTo(at(b+1))<1e-5);
        assert(at(b+1,0,1).distanceTo(at(b+2))<1e-5);
        if(fan.prop===2 || fan.prop===4){
          assert(at(14,side,0,fan.prop===4?.027:0).distanceTo(at(b+2,0,.5))<.038);
        }
      }
    }
  }
  counts.push({win,up,down});
  assert(up>down && down>.10*(up+down),JSON.stringify(counts));
}
console.log(counts);
assert.equal(seen.size,new Set(fans.map(f=>f.row)).size);
console.log(fans.length,'seat positions. Both teams, all tiers, wrist alignment and grips OK. Triangles:',tris);

// A dig interrupts the hush. A second camera can sample the exact same
// pose. No supporter should get out of a chair before the decision.
const m={score:[8,9],state:'pass',serving:0,t:0,cross:4,opt:{target:11},matchPoint:()=>-1};
const p={team:0};
s.event({type:'newRally',serving:0},m);
s.event({type:'jump',grade:'g',p},m);
s.frame(0,m,0,cam);
assert.equal(s.reaction.x,1);
u.uHush.value=.5;
const hush=new Set();
for(const fan of fans){
  writeFan(fan,u,data,0);
  hush.add(Math.round(100*fan.worry));
}
assert(hush.size>15);
u.uHush.value=0;
s.event({type:'recv',p,speed:24,q:.8,dive:true},m);
const copy=new Float32Array(data.length);
const starts=new Map();
for(let f=0;f<50;f++){
  s.frame(1/30,m,f/12,cam);
  u.uTime.value+=1/30;
  for(const fan of fans){
    // The prop matrix is unused on fans without a towel or phone.
    if(f===11){data.fill(0);copy.fill(0);}
    writeFan(fan,u,data,0);
    if(f===11){
      writeFan(fan,u,copy,0);
      assert.deepEqual(copy,data);
    }
    if(fan.worry>.1 && !starts.has(fan))starts.set(fan,f);
    if(f===49)assert.equal(fan.worry,0);
    assert(at(0).y-fan.y<.53);
  }
}
assert.equal(starts.size,fans.length);
assert(new Set(starts.values()).size>=8);
console.log('Dig onset spans',new Set(starts.values()).size,'different frames. Repeat camera samples match.');
