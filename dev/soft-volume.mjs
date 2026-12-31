// Real bind, kit, arm radii and uniforms. Isolate the soft response
// from the IK so that every athlete experiences the same load.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {lookOf,PLAYERS} from '../js/looks.js';
import '../js/streetfolk.js';
import {dress,fresh,STYLES,FACES} from '../js/career.js';
import {readDraft} from '../js/creator.js';
import {fitVolume} from '../js/soft-volume.js';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(_,fn)=>fn(new T.Texture());
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const V=(...args)=>new T.Vector3(...args), X=V(1,0,0), Y=V(0,1,0);
const player=fresh(), list=Object.keys(PLAYERS);
const saved={...player,style:STYLES.length-1,face:FACES.length-1,sculpt:{level:24,size:53,eye:-81}};
assert.deepEqual(readDraft(fresh(),JSON.parse(JSON.stringify(saved))),saved);
const bad=readDraft(player,{build:88,skin:23,h:-50,spot:'__proto__',name:'',sculpt:{w:400,name:'abc'}});
assert.deepEqual(bad,{...player,sculpt:{w:100}});
const metrics=new Map();
function add(id,n){
  const list=metrics.get(id)||[];
  list.push(n);metrics.set(id,list);
}
function neutral(c,pitch=0){
  c.q.forEach(q=>q.identity());
  c.hip.copy(c.bind[0]).multiplyScalar(c.scale);
  c.q[2].setFromAxisAngle(X,pitch);
  c.fk();c.updateFit(.24);
}
function displacement(c,s=1){
  const p=V(s*c.volume.x,c.restFit,c.volume.z+.067);
  const moved=fitVolume(c,p.clone());
  const back=fitVolume(c,moved.clone(),true);
  add('inverse error',p.distanceTo(back));
  return moved.sub(p);
}
function press(c,side,s){
  const {volume:v,restFit:y}=c;
  const peak=v.points.filter(p=>Math.abs(p.y-y)<.01);
  const f=peak.reduce((a,p)=>Math.abs(p.x-v.x)<Math.abs(a.x-v.x)?p:a);
  const put=(j,x,h,z)=>c.wp[j+(s<0?7:0)].set(x*s,h,z).multiplyScalar(c.scale);
  if(side){
    const p=peak.reduce((a,p)=>p.x>a.x?p:a);
    put(7,.22,1.36,p.z);put(8,p.x+.006,y+.063,p.z);
    put(9,p.x+.006,y-.068,p.z);put(10,.18,y-.12,p.z);
  }else{
    put(7,.23,1.37,f.z+.06);put(8,f.x+.069,y,f.z+.007);
    put(9,Math.max(.043,f.x-.027),y,f.z+.007);put(10,.047,y-.074,f.z+.043);
  }
}
function hold(c,steps=30,dt=1/60){
  for(let i=0;i<steps;i++)c.updateFit(dt);
}
function checks(c,key){
  neutral(c);
  const level=displacement(c);
  assert(level.length()<.0001,key+' neutral '+level.toArray());
  neutral(c,1.47);const fwd=displacement(c).z;
  neutral(c,-1.47);const back=displacement(c).z;
  assert(fwd>.004 && back<-.004,key+' gravity '+fwd+' '+back);
  add('forward',fwd);add('reclining',back);
  for(const side of [false,true]){
    const values=[];
    for(const s of [1,-1]){
      neutral(c);press(c,side,s);hold(c);
      const d=displacement(c,s),self=s>0?0:1,v=c.volume;
      const depth=side?-d.x*s:-d.z;
      values.push(depth);
      const id=key+' '+s+' '+(side?'side':'front');
      assert(v.halves[self].contact>.35 && depth>.001,id+' pressure '+d.toArray());
      assert.equal(v.halves[1-self].contact,0,id+' cross pressure');
      const before=v.field.slice();hold(c,20,0);
      assert.deepEqual(v.field,before,id+' paused');
      add(side?'inward':'compression',depth);
      c.fk();hold(c,1);
      assert(displacement(c,s).length()>.0007,id+' no release lag');
      let peak=0,frame=0,returning=false;
      for(let j=2;j<=36;j++){
        hold(c,1);
        const recoil=displacement(c,s);
        const d=side?recoil.x*s:recoil.z;
        if(d>peak){peak=d;frame=j;}
        if(peak>0&&d<0)returning=true;
      }
      assert(peak>depth*.08&&peak<depth*.52 && returning,id+' rebound '+peak/depth+' @ '+frame);
      assert(frame>=9 && frame<=25,id+' impulse peak '+frame);
      add('peak recoil',peak);
      hold(c,84);
      assert(displacement(c,s).length()<.00005,id+' residual motion');
      neutral(c);c.armPad=.045;press(c,side,s);hold(c);
      const loose=displacement(c,s);
      assert(d.distanceTo(loose)<1e-6,id+' street sleeve clearance');
      c.armPad=0;
    }
    assert(Math.abs(values[0]-values[1])<.004,key+' mirror '+values);
  }
  neutral(c);
  c.q[2].setFromAxisAngle(Y,.45);c.fk();hold(c,2);
  const diff=Math.abs(displacement(c,1).z-displacement(c,-1).z);
  assert(diff>.0005,key+' twist has no independent inertia');
  add('twist separation',diff);
  neutral(c);
  c.hip.x+=8;c.fk();c.updateFit(1/60);
  assert(displacement(c).length()<.0001,key+' teleport');
  let prev;
  for(const fps of [30,60,120]){
    neutral(c);press(c,false,1);hold(c,fps/30*2,1/fps);
    const d=displacement(c);
    if(prev){
      add('pressure delta',prev.distanceTo(d));
      assert(prev.distanceTo(d)<.001,key+' frame dependent pressure');
    }
    prev=d;
    assert(c.volume.field.every(Number.isFinite),key+' NaN');
  }
}
async function run(key,edit){
  const l=lookOf(key,edit);
  const c=new Character(await loadModel(l.style),l,kit,{height:PLAYERS[key].h});
  checks(c,key+JSON.stringify(edit||l.sculpt||{}));
  c.free();
}
for(const key of list)await run(key);
for(const [i] of STYLES.entries()){
  const dir=i%2?1:-1;
  const sculpt={tension:100*dir,size:100*(i%3-1),level:-100*dir,space:100*dir,softness:100*(Math.floor(i/2)%2?1:-1)};
  dress({...player,style:i,face:i%FACES.length,build:i%3,h:175+dir*17,sculpt});
  assert.equal(lookOf('me').tension,dir);
  assert.equal(lookOf('me',{}).tension,undefined);
  await run('me');
}
for(const [k,list] of metrics){
  const mm=x=>(1000*x).toFixed(3);
  console.log(k,mm(Math.min(...list)),mm(Math.max(...list)),'mm');
}
console.log(list.length,'roster rigs and',STYLES.length,'created players. Gravity, mirrored contact, pause, recovery, turns and frame independence OK.');
