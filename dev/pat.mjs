// Run the real player rig without a GPU. Only texture loading is stubbed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SOLO } from '../js/joy.js';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();
import { Match } from '../js/sim.js';
const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
import { SCENES, finishPat } from '../js/team.js';
const scene=SCENES.pat;
for (const [scorer, partner] of [['quick','libero'],['ace','libero'],['libero','ace'],['setter','quick']]) {
  for (const side of [-1,1]) {
    const m=new Match({human:0, seed:5, away:'iron', level:'normal', target:3});
    m.state='point';
    const x={slot:[0,1],m:side,c:[]}, pair=[];
    for (const [i,key] of [scorer,partner].entries()) {
      const p=m.players.find(q=>q.key===key), look=lookOf(key);
      const c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
      const [dx,z,angle]=scene.pos[i];
      Object.assign(p,{on:true,act:{k:'joy'},x:dx*side,z:4+z,yaw:side*angle*Math.PI/180,vx:0,vz:0});
      const a=new Animator(c,p);
      a.seed=.3;
      a.placeFeet();
      x.c.push(c);
      pair.push(a);
    }
    x.L=pair.map(a=>a.p); x.sg=1;
    for(const [i,a] of pair.entries()) a.card={J:scene.J(i,x),T:scene.T,t0:0,at:i?x.c[0]:null,x};
    const [head,arm]=x.c;
    if (scorer==='quick' && side===1) {
      const model=await loadModel(lookOf(scorer).style);
      for (const geo of [model.hair,model.lowHair]) {
        const weights=geo.attributes.aFringe;
        let left=false, right=false;
        const layers=new Set();
        const ix=geo.index.array;
        for(let i=0;i<ix.length;i+=3) {
          const side=weights.getX(ix[i]);
          assert.equal(side,weights.getX(ix[i+1]));
          assert.equal(side,weights.getX(ix[i+2]));
          const lift=weights.getY(ix[i]);
          assert.equal(lift,weights.getY(ix[i+1]));
          assert.equal(lift,weights.getY(ix[i+2]));
          layers.add(lift);
          left ||= side<0;
          right ||= side>0;
        }
        assert(left && right);
        assert(layers.has(0) && layers.size>5, "rooted hair and independently lifted layers");
        // bob flight is unsigned. Fringe spread is signed. The crown
        // must stay pinned, even when a hand combs the ends apart.
        assert(Math.min(...layers)===0 && Math.max(...layers)>0);
        let still=0, free=0;
        for (const v of ix) {
          if (weights.getX(v)) assert.equal(weights.getY(v),0);
          const y=geo.attributes.position.getY(v);
          if (y>1.780) {
            assert.equal(weights.getY(v),0);
            still++;
          }
          if (y<1.57 && weights.getY(v)>0) free++;
        }
        assert(still && free,'anchored crown and moving nape');
      }
    }
    let low=1, travel=0, released=false;
    let left=Infinity, right=-Infinity, turns=0, last=0;
    let front=-Infinity, back=Infinity, lag=0;
    const j=side===1?14:7;
    for(let frame=0;frame<110;frame++) {
      m.t=frame/30;
      for (const a of pair) a.update(m.t,1/30,1/30,m,m.ball);
      const a=pair[1],pat=a.S.cp.pat;
      const length=arm.wp[j].distanceTo(arm.wp[j+1])+arm.wp[j+1].distanceTo(arm.wp[j+2]);
      finishPat(a,pat);
      if (scorer==="ace" && m.t>=2.58 && m.t<=2.88) {
        const center=(rig,sd)=>new THREE.Vector3(sd*.065*rig.scale,0,0)
          .applyQuaternion(rig.wq[sd>0?9:16]).add(rig.wp[sd>0?9:16]);
        const gap=center(arm,-side).distanceTo(center(head,side));
        assert(Math.abs(gap-.026)<.004,[side,m.t,gap]);
      }
      assert(Math.abs(arm.wp[j].distanceTo(arm.wp[j+1])+arm.wp[j+1].distanceTo(arm.wp[j+2])-length)<1e-6);
      const v=head.u.uRuffle.value;
      if(m.t>.65 && m.t<2.17) {
        low=Math.min(low,v.z);
        const palm=new THREE.Vector3(-side*.065*arm.scale,0,0)
          .applyQuaternion(arm.wq[j+2]).add(arm.wp[j+2])
          .sub(head.wp[5]).applyQuaternion(head.wq[5].clone().invert())
          .divideScalar(head.scale*head.headFit).add(head.bind[5]);
        assert(Math.abs(palm.y-head.crown)<.012 && Math.abs(palm.x)<.075 && Math.abs(palm.z)<.04);
        // Compression must follow the solved hand on either side, not a fixed
        // spot on the head. The fringe should trail each change of direction.
        const patch=head.u.uPalm.value;
        assert(Math.hypot(palm.x-patch.x,palm.y-patch.y,palm.z-patch.z)<1e-6);
        front=Math.max(front,palm.z);
        back=Math.min(back,palm.z);
        if (v.x*head.u.uTousle.value.z<0) lag++;
        left=Math.min(left,palm.x);
        right=Math.max(right,palm.x);
        if (Math.abs(v.x)>.012 && Math.sign(v.x)!==last) {
          if (last) turns++;
          last=Math.sign(v.x);
        }
        travel=Math.max(travel,Math.abs(v.x));
      }
      const fringe=head.u.uFringe.value;
      if(m.t>=1.5 && m.t<2.16) assert(fringe.x===1 && fringe.y===1);
      if(m.t>2.44 && m.t<2.60) assert(fringe.x<fringe.y);
      if(m.t>3.14) assert.equal(fringe.lengthSq(),0);
      if(m.t>3.4) released=v.z===0 && Math.hypot(v.x,v.y)<.001;
    }
    assert(turns>=9 && right-left>.084, [scorer,partner,side,turns,right-left]);
    assert(front-back>.022 && lag>6, [scorer,partner,side,front-back,lag]);
    assert(head.u.uTousle.value.x>.9);
    assert(Math.abs(head.u.uTousle.value.z)<.001);
    assert(low>.95 && travel>.018 && released, [scorer,partner,side]);
    if (side<0) continue;
    const a=pair[0];
    a.card={J:SOLO.cheeks,T:3.6,t0:4,at:null};
    for(let i=0;i<65;i++) {
      m.t=4+i/30;
      a.update(m.t,1/30,1/30,m,m.ball);
      if (i<15) continue;
      assert.equal(head.u.uRuffle.value.w,0);
      assert.equal(head.u.uTousle.value.x,0);
      for (const sd of [-1,1]) {
        const h=sd>0?9:16;
        const contact=new THREE.Vector3(sd*.076*head.scale,0,0)
          .applyQuaternion(head.wq[h]).add(head.wp[h])
          .sub(head.wp[5]).applyQuaternion(head.wq[5].clone().invert())
          .divideScalar(head.scale*head.headFit);
        assert(Math.abs(contact.x*sd-.084)<.008 && Math.abs(contact.y-.01)<.014 && Math.abs(contact.z-.085)<.008);
      }
    }
  }
}
console.log('Mirrored crown contact, arm lengths, release and cheek tracking OK');
