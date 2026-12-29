// Run the real player rig without a GPU. Only texture loading is stubbed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
import { observe } from '../js/rally-response.js';
globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();
import { Match } from '../js/sim.js';
import { G } from '../js/config.js';

// A celebration may raise both arms without an actual volleyball jump.
const idle={k:'ready'}, h=new THREE.Vector4(0,0,0,0);
const track=Object.assign(Object.create(Animator.prototype),{
  court:true, seed:.23, c:{hemFit:h}, p:{act:idle,air:null,landT:-9}
});
for(const a of [idle,{k:'joy'},{k:'serve'},{k:'set'},{k:'recv'},{k:'hit',decoy:true},
    {k:'hit',tip:true},{k:'hit',opt:'D'},{k:'hit',none:1}]){
  track.p.act=a;
  track.p.air={t0:0,v:G*.38};
  track.setHem(.38,{});
  assert.deepEqual(h.toArray(),[0,0,0,0],JSON.stringify(a));
  track.p.air=null;
  track.setHem(1.08,{});
  assert.equal(track.hemReach,0);
}
for(const k of ['hit','blk']){
  track.p.act={k};
  track.p.air={t0:0,v:G*.38};
  track.setHem(.38,{});
  assert.equal(h.w,1);
  track.p.air=null;
  track.p.landT=.76;
  track.p.act=idle;
  track.setHem(1.15,{});
  assert.equal(h.w,0);
  assert.equal(track.hemReach,1);
  track.p.act={k:'recv'};
  track.setHem(1.16,{});
  assert.equal(track.hemReach,0);
  assert.deepEqual(h.toArray(),[0,0,0,0]);
}

// A new assignment can arrive while the previous hem reach is still
// active, before the approach needs its own IK target. A second landing
// without another eligible jump must never reactivate the old reach.
for(const act of [{k:'hit',tc:1.52},{k:'blk',tc:1.56},idle]){
  track.p.act={k:'blk'};
  track.p.air={t0:0,v:G*.38};
  track.setHem(.38,{});
  track.p.air=null;
  track.p.landT=.76;
  track.p.act={k:'ready'};
  track.setHem(.99,{});
  assert(track.hemReach>0);
  track.p.act=act;
  if(act===idle)track.p.landT+=1;
  track.setHem(track.p.landT+.29,{});
  assert.equal(track.hemReach,0);
  assert.equal(track.kitJump,null);
  assert.deepEqual(h.toArray(),[0,0,0,0]);
}

// Play the first rally, keep the real pose, hand, and mesh for both jumpers.
const dt=1/60, m=new Match({human:0,away:'iron',seed:1464,level:'normal',target:3});
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const rigs=[];
for(const key of ['ace','i_wall']){
  const p=m.players.find(p=>p.key===key), look=lookOf(key);
  const c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
  const a=new Animator(c,p);
  a.seed=.3; a.ph=0; a.placeFeet();
  rigs.push({a,c,p,top:0,grasp:[]});
}
for(let i=0;i<700 && m.t<9.33;i++) {
  const b=m.beat,t=m.t;
  if(m.state==='serveWait'&&!m.serving&&m.t-m.stT>.68)m.press('hit');
  if(b&&!b.done&&m.t>=b.ideal-.008)m.press(m.colour(b)==='b'?'tip':'hit');
  m.update(dt);
  for(const e of m.ev)observe(e,m);
  if(m.t<6.9)continue;
  for(const rig of rigs) {
    const {a,c,p}=rig;
    a.update(m.t,m.t-t,dt,m,m.ball);
    const hem=c.hemFit;
    if(!p.air)assert.equal(hem.w,0);
    rig.top=Math.max(rig.top,hem.w);
    if(Math.abs(hem.y)<.999)continue;
    const sd=Math.sign(hem.y), tips=c.handPieces(sd>0?0:1).b;
    const grip=tips[8].clone().lerp(tips[14],.5);
    const binding=c.hemPoint(sd,new THREE.Vector3());
    assert(grip.distanceTo(binding)<.005,p.key+' finger contact');
    const local=grip.sub(c.wp[0]).applyQuaternion(c.wq[0].clone().invert());
    rig.grasp.push(local.y);
  }
}
for(const {c,p,grasp,top} of rigs){
  assert(top>.99,p.key+' jump');
  assert(grasp.length>5 && grasp[0]-grasp.at(-1)>.05,p.key+' pull');
  assert.deepEqual(c.hemFit.toArray(),[0,0,0,0],p.key+' release');
}
console.log('Ground cover, jump eligibility, interrupt, attack and block hand-to-hem contact OK');
