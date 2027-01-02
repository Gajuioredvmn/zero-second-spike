// node dev/kit-view.mjs exercises the same motion recorder, skinned pose,
// player-specific collision lines and seek controls as dev/kit.html.
// FULL=1 also checks every individual practice clip.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character,loadModel } from '../js/figure.js';
import { lookOf,KITS } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { capture,rounds,drills,clubs,members,clubOf,ribView } from './kit-motion.js';
import { wallAngles,frameWall } from './kit-camera.js';
import { clothPoint } from './cloth-surface.mjs';
import { ShellView } from './kit-lines.js';
import { PLAYERS,BALL_R } from '../js/config.js';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(_,done)=>done(new THREE.Texture());
await loadMotion();
const camera=new THREE.PerspectiveCamera(),spin=['i_cannon','lefty','c_queen','f_dawn'];
const all=clubs.flatMap(members);
assert.deepEqual([...all].sort(),Object.keys(PLAYERS).sort());
const chosen=process.env.FULL?all:[...spin,'quick','han','i_wave','t_wake'];
let n=0,maxGap=0,profiles=0,landings=0;
function checkLanding(tape,tag){
  const {takeoff,land,cushion,dip,rebound,ready}=tape.phases;
  const frames=tape.f,block=tape.mode==='block';
  const at=t=>frames.find(f=>f.t===t);
  const low=at(cushion),peak=at(rebound);
  assert(takeoff<tape.tc && tape.tc<land && land<cushion && cushion<rebound && rebound<ready,tag+' order');
  assert(at(takeoff) && at(land) && low && peak && at(ready)===frames.at(-1),tag+' bookmark');
  assert(ready-land>=1 && frames[0].t===0,tag+' incomplete approach or landing');
  assert(low.pelvis[0].y<at(land).pelvis[0].y-(block?.12:.14) && low.pelvis[0].y<at(ready).pelvis[0].y-.03,tag+' load');
  assert(land<dip && dip<rebound && at(dip),tag+' dip bookmark');
  const depth=Math.min(...frames.filter(f=>f.t>=land && f.t<land+.32).map(f=>f.panel));
  assert.equal(at(dip).panel,depth,tag+' cloth minimum');
  assert(peak.panel>low.panel+.003,tag+' no cloth recovery');
  const floor=frames.findIndex(f=>f.t>tape.tc && f.y<=BALL_R+.0001);
  assert(floor>0 && frames[floor+1].y>BALL_R && frames.every(f=>f.y>=BALL_R-.0001),tag+' floor crossing');
  const j=tape.keys[0].d.lefty?7:14;
  let height=-Infinity,previous,velocity;
  for(const f of frames){
    if(f.t<land-.065)continue;
    if(f.t>=cushion){
      height=Math.max(height,f.pelvis[0].y);
      assert(height-f.pelvis[0].y<(block?.04:.025),tag+' second squat');
    }
    if(f.t>land+.255)continue;
    tape.show(f.t,camera);
    tape.distances();
    const w=tape.rigs[0].wp;
    if(!block)assert(w[j+2].y<w[j].y-.23,tag+' hand reaches up again');
    const pose=[8,9,15,16].map(k=>w[k].clone().sub(w[k<14?7:14]));
    if(previous){
      const speed=pose.map((v,k)=>v.clone().sub(previous[k]));
      if(block)assert(speed.every(v=>v.length()<.16),tag+' sudden reach '+f.t);
      if(velocity)assert(speed.every((v,k)=>v.distanceTo(velocity[k])<(block?.11:.050)),tag+' elbow or wrist pop at '+f.t);
      velocity=speed;
    }
    previous=pose;
  }
  landings++;
}
// Measure the skinned jersey during follow-through, including the frames
// between the three reported silhouettes. Width is the span of the last
// 10 px of the curve in a 520 px square, independent of device resolution.
function checkTurn(tape,key){
  const c=tape.ch[0],{position:p,aX}=c.layers[1][1].attributes;
  const vertices=new Map();
  const inside=i=>p.getY(i)>1.12 && p.getY(i)<1.37 && p.getZ(i)>.046 && Math.abs(p.getX(i))<.138;
  const levels=c.layers.map(([,mesh])=>{
    const sides=[[],[]],index=mesh.index.array;
    for(let j=0;j<index.length;j+=3){
      const a=index[j],b=index[j+1],d=index[j+2];
      if(aX.getX(a)!==28 || !inside(a) || !inside(b) || !inside(d))continue;
      for(const i of [a,b,d])if(!vertices.has(i))vertices.set(i,new THREE.Vector3());
      for(const [u,v] of [[a,b],[b,d],[d,a]]){
        if(p.getX(u)*p.getX(v)<0)continue;
        sides[+(p.getX(u)+p.getX(v)>0)].push([vertices.get(u),vertices.get(v)]);
      }
    }
    return sides;
  });
  const view=new THREE.PerspectiveCamera(28,1,.03,30);
  const dir=new THREE.Vector3(),aim=dir.clone(),last=new Map();
  const side=tape.keys[0].d.lefty?1:-1;
  for(let f=18;f<=22;f++){
    tape.show(tape.tc+f/60,view);
    for(const angle of [-90,90,side*68]){
      ribView(c,aim,dir,angle*Math.PI/180);
      view.position.copy(aim).addScaledVector(dir,.43*c.scale/Math.tan(view.fov*Math.PI/360));
      view.lookAt(aim);view.updateMatrixWorld();
      const tag=key+' frame '+f+' view '+angle;
      for(const [i,pt] of vertices){
        clothPoint(c,i,pt).project(view);
        pt.x*=260;pt.y=260*(1-pt.y);
      }
      // Intersect the near half with a horizontal line so even sparsely
      // sampled edges count and the opposite panel cannot hide a cusp.
      const bottoms=levels.map((sides,lod)=>{
        const edges=sides[+(angle>0)];
        let bottom=-Infinity,left=Infinity,right=-Infinity;
        for(const [u,v] of edges)bottom=Math.max(bottom,u.y,v.y);
        const slice=bottom-10;
        for(const [u,v] of edges){
          if(Math.min(u.y,v.y)>slice || Math.max(u.y,v.y)<slice || u.y===v.y)continue;
          const x=u.x+(v.x-u.x)*(slice-u.y)/(v.y-u.y);
          left=Math.min(left,x);right=Math.max(right,x);
        }
        assert(bottom>375 && bottom<450,tag+' height '+bottom);
        assert(right-left>16,tag+' narrow turn '+(right-left)+' LOD '+lod);
        const id=angle+'/'+lod;
        if(last.has(id))assert(Math.abs(bottom-last.get(id))<18,tag+' sudden change');
        if(key==='i_cannon' && angle===-90){
          const target=[412,424,431,431,427][f-18];
          assert(Math.abs(bottom-target)<8 && right-left>29,tag+' lower arc '+bottom+' '+(right-left));
        }
        last.set(id,bottom);
        profiles++;
        return bottom;
      });
      assert(Math.abs(bottoms[0]-bottoms[1])<5,tag+' LOD pop '+bottoms);
    }
  }
}
function checkWall(tape,overlay){
  const {mode,f,tc,phases}=tape,miss=mode==='miss';
  const {takeoff,strike,release,land,cushion,ready}=phases;
  assert(takeoff<strike && strike<tc && tc<release && release<land && land<cushion && cushion<ready,mode+' order');
  for(const [t,who] of [[strike,[2]],[tc,[0,1]],[release,miss?[3]:[0,1]]]){
    tape.show(t,camera);
    assert.deepEqual(tape.inspect(),who);
    const hits=tape.distances(who);
    overlay.show(hits);
    if(miss&&t===release)assert(overlay.dot.visible && Math.abs(hits[0].gap)<.002,'missing cover');
  }
  let prev;
  for(const a of f){
    if(a.t<tc)continue;
    const arms=a.limbs.slice(0,2).flatMap((set,i)=>[1,3].map(j=>set[j].clone().sub(a.p[i])));
    if(prev)assert(arms.every((v,k)=>v.distanceTo(prev[k])<.32),mode+' wrist step '+a.t);
    prev=arms;
  }
  if(!miss){
    let last;
    const points=[];
    for(let j=0;j<=80;j++){
      tape.show(tc+j/600,camera);
      const pos=tape.ball.m.position.clone();
      if(last)assert(last.distanceTo(pos)<.032,mode+' discontinuous release '+j+' '+last.distanceTo(pos));
      if(mode==='touch'||mode==='side')assert(tape.distances()[1].gap>.015,mode+' second touch');
      points.push(pos);last=pos;
    }
    for(let j=80;j>=0;j-=5){
      tape.show(tc+j/600,camera);
      assert(points[j].distanceTo(tape.ball.m.position)<1e-6,mode+' rewind');
    }
  }
  for(const [w,h,top,bottom] of [[320,234,49,87],[390,459,56,16]]){
    const cam=new THREE.PerspectiveCamera(34,w/h,.036,46);
    for(const full of [false,true])for(const a of f){
      frameWall(tape,cam,[a,a,0],...wallAngles[mode],full,1,top/h,bottom/h);
      cam.updateMatrixWorld();
      const visible=(pos,r)=>{
        const p=new THREE.Vector3().copy(pos);
        const px=r*h/(2*Math.tan(17*Math.PI/180)*-p.clone().applyMatrix4(cam.matrixWorldInverse).z);
        p.project(cam);
        assert(Math.min(w*(1-Math.abs(p.x))/2,h*(1-p.y)/2-top,h*(1+p.y)/2-bottom)>=px-.01,
          mode+' cropped at '+a.t+' '+w+' '+full);
      };
      if(a.t>=strike-.035&&a.t<=release+.11)visible(a,BALL_R);
      if(!full)continue;
      const k=Math.round((a.t-tc)*60);
      for(const i of miss&&k>40?[3]:miss&&k>3?[]:[0,1,2]){
        visible(a.head[i],.21);
        for(const j of [1,3,5,6,8,9])visible(a.limbs[i][j],j===1||j===3?.183:.093);
      }
    }
  }
}
async function check(mode,key){
  const models={};
  for(const k of rounds[mode]?.keys||[key])models[k]=await loadModel(lookOf(k).style);
  const make=p=>{
    const id=clubOf(p.key);
    const c=new Character(models[p.key],lookOf(p.key),KITS[id],{height:p.d.h});
    c.view(1500,true);
    return c;
  };
  const tape=await capture(mode,key,make);
  const overlay=new ShellView(tape);
  try{
    const mark=tape.tc, tag=mode+' '+(key||tape.keys[0].key), miss=mode==='miss';
    const attack=mode==='spike'||mode==='tip';
    assert(mark>0 && mark<tape.f.at(-1).t,tag);
    let before;
    for(const t of [0,mark,tape.f.at(-1).t,mark-.104,mark+.012,mark]){
      tape.show(t,camera);
      const xyz=tape.ball.m.position;
      assert(tape.ch.every(c=>c.B.every(Number.isFinite))&&Number.isFinite(xyz.length()),tag);
      const hits=tape.distances();
      if(t!==mark){
        if(attack&&Math.abs(t-mark)<.12)
          assert(Math.max(...overlay.show(hits))<40,tag+' hand on approach or release');
        continue;
      }
      const wrists=overlay.show(hits);
      assert(wrists.every(Number.isFinite));
      if(mode==='stand'){
        assert(wrists.every(v=>v>=4&&v<=24),tag+' knees '+wrists);
        assert.equal(tape.f.length,125,tag+' last step missing');
      }
      if(mode==='dive'){
        const c=tape.rigs[0];
        assert(c.wp[9].distanceTo(c.wp[16])<.06*c.scale,tag+' split clasp');
        assert(Math.max(...wrists)<48,tag+' wrist angles '+wrists);
      }
      if(mode==='block')assert(Math.max(...wrists)<16&&tape.centre.distanceTo(xyz)<.0001,tag+' block');
      if(rounds[mode]&&!miss)assert(Math.max(...wrists)<22,tag+' '+wrists);
      if(attack){
        const k=tape.keys[0].d.lefty?0:1;
        assert.equal(hits[0].hand,k,tag+' striking hand');
        assert(wrists[k]<20,tag+' '+wrists);
        if(mode==='tip')assert(hits[0].piece>=8&&hits[0].piece<=11,tag+' finger pad '+hits[0].piece);
      }

      for(const lines of mode==='stand'?[overlay.palms]:[overlay.shirt,overlay.arms,overlay.palms,overlay.sphere]){
        const end=lines.geom.drawRange.count;
        assert(end>0&&end<lines.p.count&&lines.p.array.subarray(0,end*3).every(Number.isFinite),tag);
      }
      const d=hits[0].gap;
      if(miss){
        assert.equal(tape.owner,-1);
        assert(tape.defense&&hits.every(h=>h.gap>.05)&&Math.abs(xyz.z)<.002&&!overlay.dot.visible,tag);
      }else{
        assert.equal(tape.owner,0);
        assert(Math.abs(d)<.004&&(mode==='stand'||overlay.dot.visible),tag+' '+d);
        maxGap=Math.max(maxGap,Math.abs(d));
        if(rounds[mode]){
          assert.equal(tape.kind,rounds[mode].result||mode);
          assert(hits[1].gap>.01&&tape.meet.eventPos.distanceTo(xyz)<.005,tag);
        }
      }
      if(before){
        assert(before.pos.distanceTo(xyz)<1e-6&&Math.abs(before.gap-d)<1e-6,tag+' changed on rewind');
        assert(before.q.angleTo(tape.ball.q)<.0001,tag+' ball panels changed on rewind');
      }
      before={pos:xyz.clone(),gap:d,q:tape.ball.q.clone()};
    }
    if(attack||mode==='block')checkLanding(tape,tag);
    if(rounds[mode])checkWall(tape,overlay);
    if(mode==='spike')checkTurn(tape,key);
    if(mode==='spike' && key==='i_cannon'){
      // A fresh visit should land on the same moving surface, including
      // the animator's initial breathing phase. Faces can still vary.
      const again=await capture(mode,key,make);
      try{
        const sample=clip=>{
          clip.show(clip.tc+20/60,camera);
          const c=clip.ch[0];
          return [c.u.uBreath.value,...c.B,...c.u.uVolume.value];
        };
        assert.deepEqual(sample(again),sample(tape),tag+' changed after reloading');
      }finally{again.dispose();}
    }
    if(mode==='serve'){
      const fast=tape.f.filter(f=>Math.abs(f.whirl.w)>.01);
      assert.equal(fast.length>0,spin.includes(key),tag);
    }
    n++;
  }finally{overlay.dispose();tape.dispose();}
}
for(const mode of Object.keys(rounds))await check(mode);
for(const key of chosen)for(const mode of Object.keys(drills))await check(mode,key);
console.log('Contact viewer OK',n,'sequences,',landings,'landings,',profiles,'jersey profiles, maximum gap',(maxGap*1000).toFixed(2),'mm');
