import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from '../js/vendor/three.module.min.js';
import { Character,loadModel } from '../js/figure.js';
import { lookOf,kitOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Referee } from '../js/referee.js';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(_,done)=>done(new T.Texture());
await loadMotion();
const look=lookOf('ref'), model=await loadModel(look.style,'body_polo');
const V=(...v)=>new T.Vector3(...v);
let count=0, gap=1, wrist=0, angular=0;
for(const fps of [30,60])for(const side of [0,1]){
  const dt=1/fps, sd=side?-1:1, j=side?16:9;
  const c=new Character(model,look,kitOf('ref'),{height:1.74,wear:fps===30?'body_polo':undefined});
  const ref=new Referee(c);
  ref.a.seed=.21+side*.57;
  const pipe=c.group.children.find(o=>o.children.some(b=>b.material.uniforms?.strength));
  const lip=V(...c.face.mouth).sub(c.bind[5]).multiplyScalar(c.scale*c.headFit);
  const prev=new T.Quaternion();
  let blink=false;
  ref.a.mi.next=.2;
  for(let i=0;i<fps*6;i++){
    const t=i*dt;
    if(i===fps)ref.signal('whistle');
    if(i===fps+Math.round(.55*fps))ref.signal('point',side);
    if(i===4*fps+Math.round(.5*fps))ref.signal('serve',side);
    ref.update(t,dt,{x:1,y:.22,z:-sd*7});
    count++;
    assert(pipe.position.distanceTo(lip.clone().applyQuaternion(c.wq[5]).add(c.wp[5]))<1e-6);
    assert(c.wp.slice(0,28).every(p=>Number.isFinite(p.lengthSq())));
    const f=V(sd,0,0).applyQuaternion(c.wq[j]), arm=V().subVectors(c.wp[j],c.wp[j-1]);
    const bend=f.angleTo(arm);
    const rate=i?prev.angleTo(c.wq[j])/dt:0;
    if(process.env.TRACE && (rate>angular || bend>wrist))console.log('angles',t,side,rate,bend);
    angular=Math.max(angular,rate);
    wrist=Math.max(wrist,bend);
    prev.copy(c.wq[j]);
    // Two rails run along world X, each with a 35 mm square section.
    const hand=c.handPieces(side);
    for(let n=0;n<hand.a.length;n++)for(let k=0;k<=4;k++){
      const p=V().lerpVectors(hand.a[n],hand.b[n],k/4);
      const d=Math.hypot(Math.max(0,Math.abs(p.z*sd-.38)-.0175),Math.max(0,Math.abs(p.y-2.12)-.0175))-hand.r[n];
      if(process.env.TRACE && d<gap)console.log('rail',t,side,n,k,d);
      gap=Math.min(gap,d);
    }
    if(t<1 && c.fu.uSh.value.x>.8)blink=true;
    if(t>.80 && t<1)assert(c.fu.uLook.value.x*sd<0);
    if(t>1.16 && t<1.22)assert(c.face.live.PUFF[0]>.48 && c.fu.uSh.value.x<.45);
    if(t>2 && t<3){
      assert(f.z*sd>.90 && V(0,-1,0).applyQuaternion(c.wq[j]).x<-.8);
      assert(V(0,0,1).applyQuaternion(c.wq[5]).z*sd>.25);
    }
    if(t>5.15 && t<5.20)assert(f.x<-.6 && f.z*sd<-.22);
  }
  assert(blink);
  c.free();
}
console.log({count,gap,wrist,angular});
assert(gap>0);
assert(wrist<.35);
assert(angular<18);
