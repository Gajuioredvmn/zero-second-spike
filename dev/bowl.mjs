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
  for(let i=0;i<=150;i++){
    d.t=start*(1-i/150);
    assert.equal(d.arrival(),i<150);
    const prev=camera.position.clone();
    camera.position.copy(end);
    camera.fov=36;
    d.arrivalFrame(camera);
    if(i)assert(prev.distanceTo(camera.position)<.16);
  }
  assert(camera.position.distanceTo(end)<1e-5);
  assert(camera.quaternion.angleTo(d.q)<1e-5);
  assert.equal(camera.fov,36);
}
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
