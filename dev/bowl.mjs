// node dev/bowl.mjs — foreground geometry, upper bowl, entry and dead-ball insets.
import assert from 'node:assert/strict';
import * as THREE from '../js/vendor/three.module.min.js';
import { Arena } from '../js/arena.js';
import { NET } from '../js/config.js';
import { Stands, ROWS, rowY, deckHeight } from '../js/stands.js';
import { Director } from '../js/camera.js';
import { Film } from '../js/film.js';

const arena=Object.assign(Object.create(Arena.prototype),{
  g:new THREE.Group(), t:0, pulse:{value:2}, cheer:[0,0], stands:{update(){}}
});
arena.net();
assert.equal(arena.netM.children.length,2);
assert(Math.abs(arena.np.getY(arena.nx/2)-NET)<1e-6);
for(const {base} of arena.binding)assert(Math.min(...base)<0 && Math.max(...base)>0);
const cords=arena.netM.children[1];
const cam=new THREE.PerspectiveCamera();
for(const z of [9,-1,1,-9]){
  cam.position.set(0,2,z);
  cords.onBeforeRender(null,null,cam);
  assert.equal(cords.geometry.drawRange.count>0,Math.abs(z)<2);
}
// Tape travel is independent of frame rate, including on low-end phones.
let reference;
for(const fps of [20,30,60,120]){
  arena.pushNet(.34,NET-.15,6);
  for(let i=0;i<fps/10;i++) arena.netStep(1/fps);
  reference ??= arena.nz.slice();
  assert(arena.nz.every((d,i)=>Math.abs(d-reference[i])<.0001));
  arena.nz.fill(0); arena.nv.fill(0);
}
arena.pushNet(.34,NET-.15,6);
arena.pushNet(4.44,NET-.2,5);
for(let i=0;i<360;i++){
  arena.update(1/60);
  if(i===4){
    assert(Math.max(...arena.nz)>.1);
    for(const {attr,source,base} of arena.binding){
      for(let j=0;j<source.length;j++)
        assert(Math.abs(attr.getZ(j)-base[j]-arena.np.getZ(source[j]))<1e-6);
    }
  }
  for(let j=0;j<arena.nz.length;j+=arena.nx+1){
    assert.equal(arena.nz[j],0);
    assert.equal(arena.nz[j+arena.nx],0);
  }
}
assert(Math.max(...arena.nz.map(Math.abs))<.002);
// The inset and main lens must not resize one another. A failed foreground
// draw must still hand the original render target back to the next camera.
arena.bowl=new THREE.Group();
const scene=new THREE.Scene(),sky=new THREE.Color(0xdff1f8);
scene.background=sky;
const inset={width:380,height:300},calls=[];
let active=null;
const r={autoClear:true,getRenderTarget:()=>active,setRenderTarget:rt=>{active=rt},
  getDrawingBufferSize:v=>v.set(412,915),render(obj){
    calls.push(obj);
    if(obj===scene){
      assert.equal(this.autoClear,false);
      assert(!arena.bowl.visible);
      assert.equal(scene.background,null);
    }
  }};
cam.userData.aperture=.48;
arena.render(r,scene,cam);
assert.deepEqual(calls,[arena.bowl,arena.optics.screen,scene]);
assert.equal(active,null);
const w=arena.optics.rt.width;
active=inset;
r.render=obj=>{if(obj===scene)throw Error('cancel draw');};
assert.throws(()=>arena.render(r,scene,cam),/cancel draw/);
assert.equal(arena.optics.rt.width,w);
assert.notEqual(arena.optics.rt,arena.insertLens.rt);
assert.equal(scene.background,sky);
assert.equal(active,inset);
assert(arena.bowl.visible && r.autoClear);
arena.optics.dispose();
arena.insertLens.dispose();

const stands=Object.create(Stands.prototype), seats=stands.places();
assert(deckHeight(0)-.72-rowY(ROWS-1)>2.1);
const upper=seats.filter(s=>s[4]>=ROWS);
assert(upper.length>300);
for(const [,y,,,r] of upper)assert.equal(y,deckHeight(r-ROWS));

for(const aspect of [.45,.56,1,2.2]){
  const camera=new THREE.PerspectiveCamera(36,aspect,.08,90);
  const d=new Director(camera,{},{},new Map());
  d.shot('line');
  assert(d.arrival());
  const start=d.t;
  d.l.set(-3.6,1.4,5.4);
  const end=new THREE.Vector3(-4,1.42,7.8);
  camera.position.copy(end);
  camera.lookAt(d.l);
  d.q.copy(camera.quaternion);
  const steps=Math.ceil(-start*60);
  let atNet=false;
  for(let i=0;i<=steps;i++){
    d.t=start*(1-i/steps);
    assert.equal(d.arrival(),i<steps);
    const prev=camera.position.clone();
    camera.position.copy(end);
    camera.fov=36;
    d.arrivalFrame(camera);
    if(i)assert(prev.distanceTo(camera.position)*60<13);
    if(!i)assert(camera.position.y>deckHeight(0)+.8);
    if(camera.position.z<1 && camera.position.y<NET){
      atNet=true;
      assert(camera.position.z>.5 && camera.userData.aperture>1);
    }
  }
  assert(atNet);
  assert(camera.position.distanceTo(end)<1e-5);
  assert(camera.quaternion.angleTo(d.q)<1e-5);
  assert.equal(camera.fov,36);
}
// Normal whistle and the earliest button skip should have the same exit.
for(const early of [true,false]){
  const m={state:'preServe',serving:1,human:0,t:3,stT:3,rally:1};
  const c=new THREE.PerspectiveCamera(38,.45,.08,90), d=new Director(c,m,{},new Map());
  const base=new THREE.Vector3(0,4.6,12),prev=base.clone();
  d.shot('serveThem');
  for(let i=0;i<90;i++){
    m.t=3+i/60;
    if(i===54){m.state='serveWait';m.stT=m.t;}
    if(early && i===72){m.state='toss';m.stT=m.t;}
    c.position.copy(base); c.quaternion.identity(); c.fov=38; c.userData.aperture=.48;
    d.netView(c);
    if(!i)assert(c.position.z<1 && c.position.y<NET);
    else assert(c.position.distanceTo(prev)<.26);
    prev.copy(c.position);
    if(i>=84)assert(c.position.equals(base) && c.fov===38);
  }
}
const untracked=new THREE.PerspectiveCamera();
for(const guard of [{human:null},{serving:0},{hasty:true},{opt:{drill:true}}]){
  const d=new Director(untracked,{human:0,serving:1,state:'preServe',stT:2,t:2,...guard},{},new Map());
  d.netView(untracked);
  assert.equal(untracked.position.length(),0);
}
globalThis.matchMedia=()=>({matches:true});
const reduced=new Director(untracked,{human:0,serving:1,state:'preServe',stT:2,t:2},{},new Map());
reduced.shot('line');
assert(!reduced.arrival());
reduced.shot('serveThem');
reduced.netView(untracked);
assert.equal(untracked.position.length(),0);
delete globalThis.matchMedia;
const fx={W:412,H:915,panels:[],panelUp(i){return this.panels[i]},
  panel(i,shape,life,fn,{tag}){this.panels[i]={tag,fn}},dropPanel(i){this.panels[i]=null}};
const m={state:'point',score:[1,0]};
const ref={sig:{kind:'whistle'},c:{wp:{5:new THREE.Vector3(6.4,2.74,0)}}};
const film=Object.assign(Object.create(Film.prototype),{g:{fx,m,ref,arena}});
fx.panels[0]={tag:'player'};
film.reaction();
assert(!fx.panels[1]);
fx.panels[0]=null;
film.reaction();
assert.equal(fx.panels[1].tag,'arena');
fx.panels[1].fn(cam,.25);
assert(cam.position.x<6);
m.skip=true;
film.reaction();
assert(!fx.panels[1]);
m.skip=false;
film.reaction();
assert(!fx.panels[1]);
ref.sig={kind:'whistle'};
arena.stands.rw=1;
m.score[1]++;
film.reaction();
fx.panels[1].fn(cam,.5);
assert(cam.position.x>7 && cam.position.z<0);
m.state='serveWait';
film.reaction();
assert(!fx.panels[1]);
console.log('Net, seating, line-up and point inserts OK.',upper.length,'additional seats.');
