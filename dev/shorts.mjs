// node dev/shorts.mjs
// Check both the material input and the animated panel, not a baked clip.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../js/vendor/three.module.min.js';
import {loadModel,Character} from '../js/figure.js';
import {PLAYERS,lookOf} from '../js/looks.js';
import '../js/streetfolk.js';
import {dress,fresh,STYLES} from '../js/career.js';
import {StudioPose} from '../js/studio-view.js';
import {loadMotion} from '../js/motion.js';
import {seatDrop,panelShift,rearOffset} from '../js/shorts.js';
import {clothPoint} from './cloth-surface.mjs';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(_,fn)=>fn(new T.Texture());
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const sample=new T.Vector3();
const rig=async key=>{
  const look=lookOf(key);
  return new Character(await loadModel(look.style),look,kit,{height:PLAYERS[key].h});
};
await loadMotion();

const peak=list=>Math.max(...list.map(Math.abs));
const mm=n=>+(n*1000).toFixed(2);
const reset=c=>{if(c.seatMotion)c.seatMotion.ready=false;};
function measure(c,key,move,hz=60,origin=null){
  reset(c);
  const a=new StudioPose(c,key);
  const dt=1/hz;
  for(let i=0;i<Math.ceil(.55*hz);i++)a.step(dt,origin);
  a.play(move);
  const count=Math.floor((move==='hop'?2.1:1.62)*hz);
  const track=[];
  for(let i=0;i<count;i++){
    a.step(dt,origin);
    const {x,y,z,w}=c.seat;
    track.push([x,y,x-y,z,w]);
    assert(c.seat===c.u.uSeat.value&&peak(track.at(-1).slice(0,2))<.025);
    assert(Math.abs(w)<.010&&Math.abs(z)<.012);
  }
  const v=track.map(row=>row[0]),d=track.map(row=>row[2]);
  return {up:Math.max(...v),down:Math.min(...v),split:peak(d),range:Math.min(Math.max(...d),-Math.min(...d)),end:peak(track.at(-1)),track};
}

// Cut a horizontal section through the visible back edge of each cuff.
// The leg extends into the rolled hem. Only measure the first exposed
// shell, not the hidden return behind the thigh or centre gusset.
function hemDepth(c,lod){
  // Track the same section on the lowered cuff, not a fixed plane
  // that cuts into the widest part of a large seat.
  const start=765-Math.round(1000*seatDrop(c,.085,.765,-.105));
  const depth=[new Float32Array(30),new Float32Array(30)];
  for(let li=0;li<2;li++){
    const layer=c.layers[lod][li],{position:p,aX,aN}=layer.attributes;
    const ids=layer.index.array, back=depth[li];
    const worldY=i=>1000*(p.getY(i)-seatDrop(c,p.getX(i),p.getY(i),p.getZ(i)));
    const rearZ=i=>{
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      return -1000*(z*c.cutAt(y).y+aX.getW(i)*.0118*c.u.uBuild.value*aN.getZ(i)/(255*127)-rearOffset(c,x,y,z));
    };
    for(let i=0;i<ids.length;i+=3){
      if(aX.getX(ids[i])!==20+li)continue;
      for(let j=0;j<3;j++){
        const a=ids[i+j],b=ids[i+(j+1)%3];
        const ay=worldY(a),by=worldY(b);
        if(ay>start+29||by<start||ay>=by||p.getX(a)<0||p.getZ(a)>-.025)continue;
        const az=rearZ(a),bz=rearZ(b);
        for(let n=Math.max(0,Math.ceil(ay-start));n<30&&n+start<=by;n++){
          const u=(n+start-ay)/(by-ay);
          back[n]=Math.max(back[n],az+(bz-az)*u);
        }
      }
    }
  }
  const k=depth[1].findIndex((d,i)=>d>=depth[0][i]+2&&depth[0][i]>0);
  if(k<0)return NaN;
  const end=Math.min(29,k+4);
  return depth[1][end]-depth[0][end];
}
const cuffs=[];
const list=Object.keys(PLAYERS);
async function shape(key){
  const c=await rig(key),before=JSON.stringify(PLAYERS[key]);
  const base=c.cut.toArray(),initial=c.projection;
  assert(c.court&&initial>0,key);
  let prev=-Infinity,old;
  const p=c.layers[1][1].attributes,{position,aX}=p;
  let probe,best=Infinity;
  for(let i=0;i<position.count;i++){
    if(aX.getX(i)!==21)continue;
    const score=Math.hypot(.076-position.getX(i),.843-position.getY(i),-.135-position.getZ(i));
    if(score<best){probe=i;best=score;}
  }
  assert(best<.03);
  const sectionHeights=[.70,.75,.81,.87,.91];
  let last;
  for(const projection of [-100,0,100]){
    c.refit(lookOf(key,{projection}));
    assert.deepEqual(c.cut.toArray(),base);
    // Keep the frame sliders independent. Check that the garment grows
    // in both dimensions across the upper thigh, seat and belt.
    const section=sectionHeights.map(y=>c.cutAt(y).clone());
    if(last)for(let i=0;i<section.length;i++){
      assert(section[i].x>last[i].x+.025&&section[i].y>last[i].y+.014,key+' growth at '+sectionHeights[i]);
    }
    last=section;
    assert.equal(c.u.uSeatSize.value,projection/100);
    const drop=(x,y)=>seatDrop(c,x,y,-.12);
    assert.equal(drop(.08,.97),0);
    assert.equal(drop(.08,.68),0);
    if(projection>0){
      assert(drop(.08,.82)>.026&&drop(.08,.82)>1.5*drop(0,.82));
      assert(drop(.08,.82)===drop(-.08,.82));
    }else assert.equal(drop(.08,.82),0);
    assert(c.projection>prev&&c.projection===c.u.uProjection.value);
    assert(c.garment.key!==old);
    prev=c.projection;old=c.garment.key;
    for(const y of [.69,.734,.982,1.02]){
      assert.equal(rearOffset(c,.08,y,-.13),0);
      assert.equal(panelShift(c,.08,y,-.13,sample).length(),0);
    }
    assert.equal(panelShift(c,.08,.95,-.13,sample).length(),0);
    const belt=rearOffset(c,.08,.95,-.13);
    assert(belt>0&&belt<.2*prev);
    assert.equal(rearOffset(c,.08,.84,.01),0);
    for(const lod of [0,1]){
      const hem=hemDepth(c,lod);
      assert(hem>0&&hem<19,key+' hem '+hem+' mm, detail '+lod);
      cuffs.push(hem);
    }
    const left=rearOffset(c,.076,.842,-.159);
    assert(left>.99*prev&&left===rearOffset(c,-.076,.842,-.159));
  }
  // Fixed skeleton, same three-dimensional fabric point at the centre
  // of the left panel, changed by a single 10 mm load.
  const a=new StudioPose(c,key);
  a.step(1/60);
  c.seat.set(0,0,0,0);
  const rest=clothPoint(c,probe,new T.Vector3());
  c.seat.set(.01,0,0,0);
  const moved=clothPoint(c,probe,sample).distanceTo(rest)/c.scale;
  const target=panelShift(c,position.getX(probe),position.getY(probe),position.getZ(probe),sample).length();
  assert(moved>.008&&Math.abs(moved-target)<.00035,key+' surface '+mm(moved)+' target '+mm(target));
  c.refit(lookOf(key,{}));
  assert.equal(c.projection,initial);
  assert.equal(JSON.stringify(PLAYERS[key]),before);
  c.free();
}
for(const key of list)await shape(key);
for(let style=0;style<STYLES.length;style++){
  dress({...fresh(),style});
  await shape('me');
}
console.log('Rear cuff sections',cuffs.length,'minimum and maximum return at +4 mm',Math.min(...cuffs).toFixed(1),Math.max(...cuffs).toFixed(1));
console.log(list.length,'roster and',STYLES.length,'created shapes. Seam anchors, material, motion, shell and reset OK');

const key='setter',c=await rig(key);
const take=(move,amount,hz=60,anchor=null)=>{
  c.refit(lookOf(key,{rebound:amount}));
  return measure(c,key,move,hz,anchor);
};
assert(peak(take('idle2',0).track.flat())<.0006);
const low=take('run',-100),normal=take('run',0),high=take('run',100);
console.log('stride L/R differential (mm)',[low,normal,high].map(r=>mm(r.split)));
assert(low.split<normal.split&&normal.split<high.split&&normal.range>.005);
const rotated=take('run',0,60,{x:22,z:11,yaw:-2.4});
for(let i=0;i<normal.track.length;i++)for(let j=0;j<5;j++)
  assert(Math.abs(rotated.track[i][j]-normal.track[i][j])<.0001,'preview heading altered inertia');
for(const hz of [20,30,60,120]){
  const {up,down,end,split}=take('hop',0,hz);
  console.log(hz+' Hz jump: up, down, end, L/R (mm)',[up,down,end,split].map(mm));
  assert(down<-.009&&up>.006&&end<.0015&&split<.006);
}
for(const move of ['pass','shift','turn','block','spike'])take(move,100);
const held=c.seat.clone();
c.seatSway(0);assert.deepEqual(c.seat,held);
c.wp[0].x+=4;c.seatSway(1/60);assert.equal(c.seat.length(),0);
c.seatSway(.2);assert.equal(c.seat.length(),0);
c.free();
