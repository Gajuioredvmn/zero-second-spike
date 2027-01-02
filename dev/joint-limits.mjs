// Test the final drawing after hit/hold/floor corrections. Run directly,
// or via JOINTS=1 ALL=1 N=7 CHARGE=auto FPS=30 node dev/contacts.mjs.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {realpathSync} from 'node:fs';
import * as T from '../js/vendor/three.module.min.js';
import {actionArc,ROM,ACTION_ARC,minReach} from '../js/joint-limits.js';
const D=Math.PI/180,deg=v=>(v/D).toFixed(1);
const between=(a,b,u)=>a+(b-a)*u;
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ');
const v=V(),d=V(),axis=V(),rest=V(),q=Q(),base=Q(),delta=Q();
const clip=x=>Math.max(-1,Math.min(1,x));
function roll(frame,to,n){
  delta.copy(frame).invert().multiply(to);
  const m=delta.x*n.x+delta.y*n.y+delta.z*n.z;
  return 2*Math.atan2(delta.w<0?-m:m,Math.abs(delta.w));
}
const stats={},arcs={},players=new Set();
let n=0,tally=0;
const bad=new Map();
export function verifyJoints(anim,m){
  const c=anim.c, p=c.wp,w=c.wq, R=c.arcs||ROM;
  const k=anim.S.ik?.k||anim.p.act.k;
  const who=anim.p.key;
  n++;players.add(who);
  const phase=anim.sw?.charge>.8 ? 'power' : k;
  const seen=arcs[phase]??={count:0,max:0,back:0,twist:0};
  seen.count++;seen.max=Math.max(seen.max,c.arcWeight||0);
  function measure(id,value,j,limit=R[id]){
    const out=stats[id]??={n:0,bottom:Infinity,top:-Infinity};
    out.n++;tally++;
    out.top=Math.max(out.top,value);out.bottom=Math.min(out.bottom,value);
    const gap=Math.max(0,limit[0]-value,value-limit[1]);
    if(!Number.isFinite(value)||gap>.0002){
      const fail=bad.get(id)??{n:0,max:-1};
      fail.n++;
      if(!Number.isFinite(value)||gap>fail.max){
        fail.max=gap;fail.msg=[who,j,k,m.t.toFixed(4),deg(value),'outside',...limit.map(deg)].join(' ');
      }
      bad.set(id,fail);
    }
  }
  for(const [j,h,key] of [[0,3,'spine'],[3,5,'neck']]){
    E.setFromQuaternion(q.copy(w[j]).invert().multiply(w[h]),'YXZ');
    measure(key,E.x,j);measure(key+'Turn',E.y,j);measure(key+'Side',E.z,j);
    if(!j){
      seen.back=Math.max(seen.back,-E.x);
      seen.twist=Math.max(seen.twist,Math.abs(E.y));
    }
  }
  for(let i=0;i<2;i++){
    const sd=i?-1:1;
    for(const j of [i?14:7,i?24:20]){
      const arm=j<20, parent=arm?3:0;
      v.subVectors(p[j+1],p[j]).normalize();
      d.subVectors(p[j+2],p[j+1]).normalize();
      measure(arm?'elbow':'knee',d.angleTo(v),j);
      rest.copy(c.off[j+1]).normalize();
      base.setFromUnitVectors(axis.copy(rest).applyQuaternion(w[parent]),v).multiply(w[parent]);
      measure(arm?'shoulderTurn':'hipTurn',roll(base,w[j],rest)*(arm?sd:-sd),j);
      if(arm){
        // The extra bone carries 76 percent of the roll to the wrist.
        axis.copy(c.off[j+2]).normalize();
        measure('forearm',roll(w[j+1],w[48+i],axis)*sd/.76,j);
      }
      v.applyQuaternion(q.copy(w[parent]).invert());
      d.applyQuaternion(q.copy(w[j+2]).invert());
      if(arm){
        measure('shoulder',Math.asin(clip(v.z)),j);
        measure('shoulderSide',Math.asin(clip(v.x*sd)),j);
        measure('wristCone',Math.acos(clip(sd*d.x)),j);
        measure('wrist',Math.atan2(d.y,d.x*sd),j);
        measure('deviation',-Math.asin(clip(d.z)),j);
      }else{
        measure('hip',Math.atan2(v.z,-v.y),j);
        measure('hipSide',Math.asin(clip(sd*v.x)),j);
        d.negate();
        const u=Math.max(0,Math.min(1,(.27-p[j+2].y/c.scale)/.11));
        const mx=between(R.ankle[1],R.loaded[1],u*u*(3-2*u));
        measure('ankle',Math.atan2(d.z,d.y),j,[R.ankle[0],mx]);
        measure('roll',Math.asin(clip(sd*d.x)),j);
        q.multiply(w[j+3]);
        measure('toe',2*Math.atan2(q.x*Math.sign(q.w||1),Math.abs(q.w)),j);
      }
    }
  }
  for(let i=0;i<10;i++){
    const h=c.u.uFg.value[i],thumb=i%5===4;
    measure(thumb?'thumb':'knuckle',h.x,i);
    measure(thumb?'thumbTip':'middle',h.y,i);
    if(!thumb){measure('spread',h.z,i);measure('tip',h.w,i);}
  }
}
export function summary(){
  console.log(n,'poses for',players.size,'players,',tally,'joint checks');
  for(const [id,m] of Object.entries(stats))
    console.log(id,deg(m.bottom),deg(m.top));
  for(const [key,{count,max,back,twist}] of Object.entries(arcs))
    console.log('dynamics',key,count,max.toFixed(2),deg(back),deg(twist));
  for(const [k,b] of bad)console.log('violation',k,b.n,b.msg);
  assert.equal(bad.size,0,'out of arc');
  assert(n);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
  const {readFile}=await import('node:fs/promises');
  const {Character,loadModel}=await import('../js/figure.js');
  const {lookOf}=await import('../js/looks.js');
  const {PLAYERS}=await import('../js/config.js');
  const {loadMotion}=await import('../js/motion.js');
  const {driveSwing}=await import('../js/ink7.js');
  globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
  T.TextureLoader.prototype.load=(_,done)=>done(new T.Texture());
  await loadMotion();
  const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
  const check=(c,k)=>verifyJoints({c,p:{key:c.key,act:{k}},S:{}},{t:0});
  for(const [j,key] of [[7,'elbow'],[14,'elbow'],[20,'knee'],[24,'knee']]){
    const a=.29,b=.24,x=minReach(j,a,b);
    assert(Math.abs(Math.acos((x*x-a*a-b*b)/(2*a*b))-ROM[key][1])<1e-8);
  }
  const arc={};
  const tc=.55, act={k:'hit',tc},gather={d:-.17},heavy={d:-.17,charge:1};
  actionArc(arc,0,{k:'serveIdle'});
  assert.equal(arc.arcs,ROM);
  actionArc(arc,.38,act,gather);
  const light=arc.arcs.spineTurn[1];
  actionArc(arc,.38,act,heavy);
  assert(ROM.spineTurn[1]<light && light<arc.arcs.spineTurn[1]);
  for(const k of Object.keys(ACTION_ARC))assert.deepEqual(arc.arcs[k],ACTION_ARC[k]);
  for(const k of ['wrist','deviation','elbow','knee','forearm','knuckle','thumb','toe'])assert.equal(arc.arcs[k],ROM[k]);
  actionArc(arc,.56,{k:'ready'},null,null,null,0,0,0);
  assert.equal(arc.arcWeight,1);
  for(let i=0;i<10;i++)actionArc(arc,.57+i/60,{k:'ready'},null,null,null,0,0,1/60);
  assert.equal(arc.arcs,ROM);
  for(const [key,player] of Object.entries(PLAYERS)){
    const look=lookOf(key), c=new Character(await loadModel(look.style),look,kit,{height:player.h});
    c.key=key;c.hip.copy(c.bind[0]).multiplyScalar(c.scale);
    for(const k of ['hit','serve','ready']){
      for(const scale of [0,1]){
        for(const q of c.q)q.identity();
        const act={k,style:'jump',tc},side=player.lefty?1:-1;
        const sw={sd:side,d:-.17,charge:scale};
        const moving=k!=='ready';
        c.arcWeight=undefined;
        actionArc(c,.38,act,moving?sw:null,null,null,moving?scale:0);
        c.fk();
        if(moving)driveSwing({sw,c,p:{key,act,air:true},airA:act,m:{t:tc+sw.d},air0:{t0:0},airL:.81});
        c.upload();
        check(c,k);
      }
    }
    // Malformed poses, independent of handedness and court orientation.
    for(const sd of [-1,1]){
      c.rootQ.setFromAxisAngle(new T.Vector3(0,1,0),sd*Math.PI*.82);
      for(const r of c.q)r.identity();
      for(const j of [1,2,3])c.q[j].setFromEuler(E.set(-.34,sd*.63,sd*.23,'YXZ'));
      c.q[5].setFromEuler(E.set(1.0,sd*1.75,sd*.88,'YXZ'));
      for(const j of [7,14]){
        c.q[j+1].setFromAxisAngle(new T.Vector3(0,0,1),sd*2.96);
        c.q[j+2].setFromAxisAngle(new T.Vector3(0,1,0),sd*2.1);
      }
      for(const j of [20,24]){
        c.q[j+1].setFromAxisAngle(new T.Vector3(1,0,0),sd*3.06);
        c.q[j+2].setFromAxisAngle(new T.Vector3(1,0,0),sd*1.47);
      }
      c.fk();
      c.upload();check(c,'stress');
    }
    c.free();
  }
  assert.equal(players.size,59);
  summary();
}
