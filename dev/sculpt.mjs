// The editor, a newly loaded match figure and the atlas override must
// agree even with a damaged or quota-limited browser storage.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {lookOf,LOOKS,PLAYERS} from '../js/looks.js';
import {TEAMS} from '../js/config.js';
import '../js/streetfolk.js';
import {GROUPS,cleanEdit,saveEdit,savedEdit,headshot} from '../js/sculpt.js';
import {loadMotion} from '../js/motion.js';
import {StudioPose,SHIFT_LOOP} from '../js/studio-view.js';
import {fitVolume} from '../js/soft-volume.js';
import {clothPoint,Surface} from './cloth-surface.mjs';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(_,ok)=>ok(new THREE.Texture());
await loadMotion();
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const store=new Map([['zerospike','preserve this save']]);
const key='zerospike.appearance.v1.';
const photo='data:image/webp;base64,QUJD';
let quota=1e6;
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>store.get(k),
  setItem(k,v){if(v.length>quota)throw Error('quota');store.set(k,v);},
  removeItem:k=>store.delete(k)
}});
store.set(key+'ace','{???');
assert.deepEqual(savedEdit('ace'),{});
assert.deepEqual(cleanEdit({constructor:3,__proto__:null,size:-99999,level:NaN,tension:Infinity,w:1.3,my:'4',jaw:0,face:'',eyeTone:88}),{w:1,eyeTone:9,size:-100});
saveEdit('ace',{size:10},photo);
assert.equal(headshot('ace'),photo);
assert.equal(lookOf('ace').size,.1);
assert.equal(lookOf('ace',{}).size,undefined);
assert.deepEqual(savedEdit('setter'),{});
quota=47;
saveEdit('ace',{size:-10},photo);
assert.equal(headshot('ace'),null);
assert.equal(lookOf('ace').size,-.1);
quota=0;
assert.throws(()=>saveEdit('ace',{size:45}),/quota/);
assert.equal(lookOf('ace').size,-.1);
quota=1e6;saveEdit('ace',{});
const players=new Set(Object.values(TEAMS).flatMap(t=>[...t.six,t.libero,...t.bench||[]]));
assert.deepEqual([...players].sort(),Object.keys(PLAYERS).sort());
const fields=GROUPS.flatMap(g=>g[2].map(a=>a[0]));
const all=direction=>Object.fromEntries(fields.map(k=>[k,k.endsWith('Tone')?direction>0?6:2:100*direction]));
const stats=JSON.stringify(PLAYERS),looks=JSON.stringify(LOOKS),teams=JSON.stringify(TEAMS);
const make=(model,key)=>new Character(model,lookOf(key),kit,{height:PLAYERS[key].h});
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function equivalent(a,b,k){
  assert.deepEqual(a.face.P0,b.face.P0,k+' face');
  assert.deepEqual(a.face.J,b.face.J,k+' expression');
  assert.deepEqual(a.m.h.eye,b.m.h.eye);
  assert.deepEqual(a.m.h.mouth,b.m.h.mouth);
  assert.deepEqual(a.cut,b.cut);
  assert.equal(a.depth,b.depth);
  assert.deepEqual(a.band,b.band,k+' support profile');
  assert.equal(a.band,a.u.uBand.value);
  assert.equal(a.band,a.fu.uBand.value);
  assert.deepEqual(a.span,b.span,k+' panel grading');
  assert.equal(a.span,a.u.uPanelSpan.value);
  assert.equal(a.span,a.fu.uPanelSpan.value);
  assert.equal(a.garment.key,b.garment.key);
  for(const name of ['uFeatures','uMark','uPigment','uSkin','uBrow','uEy','uH','uI0','uI1','uI2','uRest','uSpacing']){
    assert.deepEqual(a.fu[name].value,b.fu[name].value,k+' '+name);
  }
}
function checkField(c,id){
  const f=c.u.uVolume.value;
  assert.equal(f,c.volume.field);
  for(const o of [0,12]){
    const det=new THREE.Matrix3().set(1+f[o],f[o+1],f[o+2],f[o+4],1+f[o+5],f[o+6],
      f[o+8],f[o+9],1+f[o+10]).determinant();
    assert(Math.abs(det-1)<1e-6,id+' volume ratio '+det);
  }
  assert(c.B.every(Number.isFinite),id+' bone');
  assert(c.face.pos.array.every(Number.isFinite),id+' expression');
}
// A volume-preserving displacement on either side can still fold a
// triangle at a pinned edge. Check the actual panel through a full jump.
function checkPanel(c,k){
  const surface=new Surface(c),attr=c.layers[1][1].attributes;
  const pa=[],pb=[],faces=[],idx=surface.indices;
  const ids=surface.ids.filter(j=>attr.aX.getX(j)===28 &&
    attr.position.getY(j)>1.05 && attr.position.getZ(j)>.035);
  for(const j of ids){pa[j]=V();pb[j]=V();}
  for(let j=0;j<idx.length;j+=3){
    const a=idx[j],b=idx[j+1],d=idx[j+2];
    if(pa[a] && pa[b] && pa[d])faces.push([a,b,d]);
  }
  assert(faces.length>0);
  const x=V(),y=V(),n=V(),m=V();
  const normal=(out,p,a,b,d)=>out.crossVectors(x.subVectors(p[b],p[a]),y.subVectors(p[d],p[a]));
  const sizes=[[0,0],[100,-100],[100,100]];
  for(const level of [-200,200])for(const space of [-200,200])
    for(const support of [-100,100])sizes.push([200,support,level,space]);
  for(const [size,tension,level=0,space=0] of sizes){
    c.refit(lookOf(k,{size,softness:Math.min(size,100),tension,level,space}));
    const pose=new StudioPose(c,k);
    for(const move of ['hop','turn','spike','block','run','pass','shift']){
      pose.play(move);
      const shift=move==='shift';
      const planted=[V(),V()];
      const duration=shift?SHIFT_LOOP+.25:2;
      for(let frame=0;frame<Math.ceil(duration*60);frame++){
        pose.step(1/60);
        if(shift && frame>=16){
          for(const [j,foot] of planted.entries()){
            const p=c.wp[j?26:22];
            if(frame===16)foot.copy(p);
            assert(foot.distanceTo(p)<.0005,k+' ankle drifting at '+frame);
          }
          assert(pose.a.armsClear(),k+' elbow in jersey at '+frame);
        }
        for(const j of ids)clothPoint(c,j,pb[j],attr,pa[j]);
        for(const [a,b,d] of faces){
          normal(n,pa,a,b,d);
          if(n.lengthSq()<1e-13)continue;
          normal(m,pb,a,b,d);
          if(!(n.dot(m)>0))throw Error(`${k} ${size}/${tension} L${level} S${space} ${move} frame ${frame} folded triangle ${a}/${b}/${d}`);
        }
      }
    }
  }
}
let far=0,contacts=0,i=0;
for(const k of players){
  const base=lookOf(k,{}), model=await loadModel(base.style);
  const c=make(model,k),stock=c.face.P0.slice(),cut=c.cut.clone(),outer=c.garment.key;
  assert(c.volume && c.volume.points.length>=24,k+' support');
  const normal=c.depth;
  assert(c.face.eye.every(Number.isFinite),k);
  const a=new StudioPose(c,k);
  a.expression='smile';a.step(.032);
  const neutral=c.face.live;
  for(const d of [-1,1]){
    const delta=all(d),look=lookOf(k,delta);
    c.refit(look,true);
    assert.equal(c.face.live,neutral);
    assert(c.patternDirty);
    c.finishFit();
    assert.notDeepEqual(c.face.P0,stock);
    assert(d*(cut.x-c.cut.x)>0 && d*(cut.y-c.cut.y)>0,k+' waist');
    assert(d*(c.cut.z-cut.z)>0 && d*(c.cut.w-cut.w)>0,k+' hip and thigh');
    assert(d*(c.depth-normal)>0,k+' projection');
    assert(Math.abs(c.restFit-c.fit.y)<.05);
    assert.notEqual(c.garment.key,outer);
    assert(lookOf(k,{}).eye===base.eye);
    saveEdit(k,delta,photo);
    const fresh=make(model,k);
    equivalent(c,fresh,k);
    fresh.free();
    saveEdit(k,{});
    assert.deepEqual(lookOf(k),base);
  }
  // Editing the upper support alone must never resize the lower body.
  c.refit(lookOf(k,{size:100,level:100,space:-100}));
  assert.deepEqual(c.cut,cut);
  c.refit(base);
  assert.deepEqual(c.cut,cut);
  assert.deepEqual(c.face.P0,stock);
  assert.equal(c.garment.key,outer);
  assert.equal(c.depth,normal);
  a.play(['idle2','run','block','spike'][i++%4]);
  a.expression='focus';
  const steps=process.env.FULL?180:12;
  for(let j=0;j<steps;j++){
    a.step(1/60);
    checkField(c,k);
    for(const l of c.volume.halves){
      if(l.contact>0)contacts++;
      const pos=V(c.volume.x*l.sign,c.restFit,c.volume.z+.07);
      const moved=fitVolume(c,pos.clone());
      const err=fitVolume(c,moved,true).distanceTo(pos);
      far=Math.max(far,err);
    }
  }
  if(k==='i_cannon'||process.env.PANELS==='all')checkPanel(c,k);
  c.free();
}
assert(far<.0005,'probe inverse error '+(1000*far)+' mm');
assert.equal(JSON.stringify(PLAYERS),stats);
assert.equal(JSON.stringify(TEAMS),teams);
assert.equal(JSON.stringify(LOOKS),looks);
assert.deepEqual([...store],[['zerospike','preserve this save']]);
console.log(players.size,'figures × both extremes, reset, storage fault isolation, animated preview and fresh match rigs OK.',contacts,'contact samples. Peak probe inverse error',+(1000*far).toFixed(3),'mm.');
