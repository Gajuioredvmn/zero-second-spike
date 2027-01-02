// Run the real player rig without a GPU. Only texture loading is stubbed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
import { Match } from '../js/sim.js';
import { displayBall } from '../js/contact.js';
globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();

// Include the largest low-support edit on the real match skeleton.
const fit=process.argv.includes('--extended')?{size:200,tension:-100}:undefined;
const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
// Reproduce #9's reaching-side ankle and hand crossing at a low dig.
for (const key of ['lefty','quick','libero']) {
  const look = lookOf(key,fit), model = await loadModel(look.style);
  for (const sd of [1,-1]) for (const fps of [30,60,120]) {
    const m = new Match({human:0, away:'iron', seed:4, level:'normal', target:3});
    const p = m.players.find(q=>q.key===key);
    const target = new THREE.Vector3(.62*sd, .165, .63);
    Object.assign(p, {x:0,z:0,y:0,vx:0,vz:0,yaw:0,act:{k:'recv',style:'dive',how:'slide',p:target,tc:1,t0:0,sd}});
    const c = new Character(model,look,kit,{height:p.d.h}), a = new Animator(c,p);
    a.placeFeet();
    let knee=1, foot=2, palm=1, reach=0, gap=1;
    for (let i=0; i<=1.35*fps; i++) {
      m.t=i/fps;
      a.update(m.t,1/fps,1/fps,m,target);
      if (m.t<.8) continue;
      for (const j of [21,25]) knee=Math.min(knee,c.wp[j].y);
      for (const j of [22,23,26,27]) foot=Math.min(foot,c.wp[j].distanceTo(target));
      const hand=c.handPieces(sd>0?0:1);
      for (let n=0;n<hand.a.length;n++) palm=Math.min(palm,Math.min(hand.a[n].y,hand.b[n].y)-hand.r[n]);
      if (i===fps) {
        const h=sd>0?9:16;
        reach=c.wp[h].distanceTo(c.wp[h-2])/(a.Lua+a.Lfa);
        const ball=displayBall(target,[c]);
        for (let n=0;n<hand.a.length;n++) {
          const segment=new THREE.Line3(hand.a[n],hand.b[n]);
          const closest=segment.distanceSq() < 1e-12 ? segment.start : segment.closestPointToPoint(ball,true,new THREE.Vector3());
          gap=Math.min(gap,closest.distanceTo(ball)-hand.r[n]-.105);
        }
        assert(c.wp[h].distanceTo(target)<.21);
      }
    }
    assert(gap>=0 && gap<.005, key);
    assert(foot>.80 && knee>.05 && palm>=0 && reach>.94, key);
    console.log(key,sd,fps,...[foot,knee,palm,reach,gap].map(x=>x.toFixed(3)));
  }
}

// Follow the player past the instant of contact. The arms keep travelling
// while a dig turns into a roll, a slide or a seated landing.
for(const [key,how] of [['quick','dive'],['lefty','slide'],['libero','roll'],['libero','sit']]){
  const look=lookOf(key,fit), model=await loadModel(look.style);
  for(const fps of [20,30,60,120])for(const sd of [1,-1]){
    const m=new Match({human:0,away:'iron',seed:4,level:'normal',target:3});
    const p=m.players.find(q=>q.key===key), sit=how==='sit';
    const target=new THREE.Vector3((sit?.12:.59)*sd,how==='slide'?.165:.40,3.37);
    const act={k:'recv',t0:.55,tc:1,p:target,style:sit?'plat':'dive',how:sit?'pass':how,sd,gx:0,gz:4};
    Object.assign(p,{on:true,x:0,y:0,z:4,vx:0,vz:0,yaw:Math.PI,down:0,fell:null,act});
    Object.assign(m,{state:'set',beat:null,hold:false,ev:[],dig:null});
    const c=new Character(model,look,kit,{height:p.d.h}), a=new Animator(c,p);
    a.seed=.31;a.ph=0;a.placeFeet();
    assert(a.court);
    let lo=Infinity,knee=Infinity,elbow=Infinity,cap=Infinity,stretch=0;
    for(let i=-Math.floor(.45*fps);i<=1.6*fps;i++){
      m.t=1+i/fps;
      if(!i){
        if(sit)m.floored(p);else m.fall(p);
        m.lastTouch=p;m.state='pass';
      }
      const ball=i<=0?target:target.clone().add(new THREE.Vector3(0,6*i/fps,-3*i/fps));
      a.update(m.t,1/fps,1/fps,m,ball);
      if(i<0)continue;
      const w=c.wp;
      for(const k of [0,1]){
        const h=k?16:9,palm=c.handPieces(k);
        const y=Math.min(...palm.a.map((v,n)=>Math.min(v.y,palm.b[n].y)-palm.r[n]));
        lo=Math.min(lo,y);
        knee=Math.min(knee,w[k?25:21].y/c.scale);
        elbow=Math.min(elbow,w[h-1].y/c.scale);
      }
      // Corrections must not alter bone lengths or the simulation pose.
      const ref=c.matchPose;
      if(ref)for(const j of [7,8,14,15,20,21,24,25]){
        stretch=Math.max(stretch,Math.abs(ref[j].distanceTo(ref[j+1])-w[j].distanceTo(w[j+1])));
      }
      const center=new THREE.Vector3(0,.122*c.headFit,-.002).applyQuaternion(c.wq[5]);
      cap=Math.min(cap,w[5].y/c.scale+center.y-.116,w[3].y/c.scale-.101);
    }
    const label=[key,how,sd,fps].join(' ');
    assert(lo>=0 && lo<.015,label+' hand support '+lo);
    assert(knee>.069 && elbow>.036 && cap>=-1e-6,label+' floor clearance');
    assert(stretch<1e-5,label+' bone length '+stretch);
  }
}
console.log('Landings on both sides, including slide, roll and seated recoveries, OK');
