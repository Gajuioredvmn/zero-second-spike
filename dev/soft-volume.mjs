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
import {loadMotion} from '../js/motion.js';
import {settle,panelProbe} from './landing-sample.js';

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
// Fixed physical time, including at refresh rates that don't land on
// the peak. Measure a point on the shirt, not the solver's spring.
function response(c,fps){
  const {volume:v}=c, dt=1/fps;
  const sample=v.points.filter(p=>Math.abs(p.y-c.restFit)<.01)
    .reduce((a,b)=>Math.abs(a.x-v.x)<Math.abs(b.x-v.x)?a:b);
  const outer=V(sample.x,sample.y,sample.z);
  function offset(){
    const p=outer.clone();
    p.x+=c.u.uDrift.value;p.y+=c.support.x;
    return fitVolume(c,p).sub(outer);
  }
  neutral(c);press(c,true,1);press(c,true,-1);
  hold(c,fps,dt);
  const loaded=offset();
  c.fk();
  let peak=0, delay=0;
  for(let j=1;j<=fps;j++){
    hold(c,1,dt);
    const x=offset().x;
    if(x>peak){peak=x;delay=j*dt;}
  }
  const ratio=-peak/loaded.x;
  assert(loaded.x<-.01 && loaded.z>.006,'bilateral squeeze '+loaded.toArray());
  assert(delay>=.24 && delay<=.28 && Math.abs(ratio-.21)<.01,'release '+fps+' '+delay+' '+ratio);
  assert(offset().length()<.0002,'residual after release');
  // Drive three cycles at 1.5 Hz. Last input crest is at 1.5 s.
  const spans=[];
  for(const axis of ['x','y']){
    neutral(c);
    let high=-Infinity,low=Infinity,at;
    for(let j=1;j<=fps*2;j++){
      c.hip.copy(c.bind[0]).multiplyScalar(c.scale);
      c.hip[axis]+=.022*c.scale*Math.sin(3*Math.PI*j*dt);
      c.fk();hold(c,1,dt);
      if(j*dt<=4/3)continue;
      const n=offset()[axis];
      if(n>high){high=n;at=j*dt;}
      low=Math.min(low,n);
    }
    assert(at>1.59 && at<1.66,'reversal delay '+axis+' '+fps+' '+(at-1.5));
    assert(high-low>.025,'missing travel '+axis);
    spans.push(high-low);
  }
  return spans;
}
dress({...player,no:10,style:2,build:1,h:174,sculpt:{size:100,level:100,tension:-100,softness:100}});
const fit=lookOf('me'), probe=new Character(await loadModel(fit.style),fit,kit,{height:PLAYERS.me.h});
const base=response(probe,120);
for(const hz of [24,30,60]){
  const span=response(probe,hz);
  span.forEach((n,i)=>assert(Math.abs(n/base[i]-1)<.04,'travel varies with frame rate '+hz+' '+i));
}
probe.free();

// Check the cloth, including redistribution away from the contact.
// Use actual motion clips for the ground and both forearms.
async function pressureAndRecovery(c){
  const probe=panelProbe(c);
  const cut=(size,tension)=>{
    c.refit(lookOf('me',{size,tension}));
    neutral(c);
    return {height:c.panelHeight(),top:c.restFit+c.band.z};
  };
  const pin=[];
  for(const t of [-100,0,100]){
    const previous=cut(100,t), current=cut(200,t);
    assert(previous.height-current.height>.017,'larger cut must settle lower');
    if(pin.length)assert(current.height>pin.at(-1).height+.015,'band failed to lift');
    pin.push(current);
  }
  assert(Math.max(...pin.map(p=>p.top))-Math.min(...pin.map(p=>p.top))<1e-6,'moving collar');
  const M=new T.Matrix3();
  for(const size of [0,100,200])for(const tension of [-100,0,100]){
    cut(size,tension);
    const v=c.volume, field=v.field;
    for(const side of [false,true]){
      neutral(c);
      const width=probe.width(), front=probe.front();
      press(c,side,1);press(c,side,-1);
      hold(c);
      const change=probe.width()-width;
      assert(side?change<-.017:change>.003,'lost transverse relief '+[size,tension,side,change]);
      const difference=probe.front()-front;
      assert(side?difference>.003:difference<-.010,'lost transverse depth '+[size,tension,side,difference]);
      for(const i of [0,12]){
        M.set(1+field[i],field[i+1],field[i+2],
          field[i+4],1+field[i+5],field[i+6],
          field[i+8],field[i+9],1+field[i+10]);
        assert(Math.abs(M.determinant()-1)<.00001,'volume lost under contact');
      }
      c.fk();hold(c,120);
      assert(Math.abs(probe.width()-width)<.0002,'pressure did not release');
    }
  }
  cut(200,-100);
  for(const move of ['pass','dive','hop','run']){
    c.fitY=null;
    const actor=settle(c,'me',move);
    const ref=probe.point().clone(),w=probe.width(),f=c.volume.field;
    let ink=0;
    for(let i=1;i<=162;i++){
      actor.step(1/60);
      assert(f.every(Number.isFinite));
      const touch=c.volume.halves.map(l=>l.contact);
      if(move==='pass'&&i===48){
        assert(Math.max(...touch)>.5);
        assert(probe.width()<w-.018,'forearms should bring the sides closer');
      }
      if(move==='dive'&&i===66){
        assert(Math.min(...touch)>.95,'no floor contact');
        assert(probe.width()>w+.025 && probe.point().z<ref.z-.015,'front must yield and spread');
      }
      if(move==='hop')assert.equal(Math.max(...touch),0,'unloaded jump');
      ink=Math.max(ink,Math.abs(f[56]));
    }
    if(move==='hop'||move==='run')assert(ink>.7,'fast motion never registered');
    if(move!=='run')assert(Math.abs(probe.width()-w)<.006,'residual load '+move);
  }
  c.volume.reduceMotion={matches:true};
  const actor=settle(c,'me','run');
  for(let i=0;i<78;i++){
    actor.step(1/60);
    assert(c.volume.field[56]===0 && c.volume.field[57]===0,'reduced motion ink');
  }
}
dress({...player,no:11});
const look=lookOf('me');
await loadMotion();
const testPlayer=new Character(await loadModel(look.style),look,kit,{height:1.74});
await pressureAndRecovery(testPlayer);
testPlayer.free();
for(const [k,list] of metrics){
  const mm=x=>(1000*x).toFixed(3);
  console.log(k,mm(Math.min(...list)),mm(Math.max(...list)),'mm');
}
console.log(list.length,'roster rigs and',STYLES.length,'created players. Gravity, mirrored contact, pause, recovery, turns and frame independence OK.');
