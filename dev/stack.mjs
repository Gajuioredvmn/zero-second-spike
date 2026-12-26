// Run both huddle cameras with the real arm lengths, including a mirrored
// away-side celebration. Units in this test are millimetres.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from '../js/vendor/three.module.min.js';
import { loadModel, Character, segseg } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
import { Match } from '../js/sim.js';
import { TEAMS } from '../js/config.js';
import { SCENES, finishTeams, mirror } from '../js/team.js';
import { feel, mesh_ } from '../js/hand.js';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(url,done)=>done(new T.Texture());
await loadMotion();
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const V=(...a)=>new T.Vector3(...a), A=V(), B=V();
const {P,I,T:part}=mesh_();
const pad=P.map((p,i)=>i).filter(i=>part[i]===0);
function hand(a,sample) {
  const c=a.c, side=a.card.J.stack.sd, k=side>0?0:1, h=k?16:9;
  feel(c.u.uFg.value,k*5,c.bind[9],c.pts[k]);
  const px=[];
  if(sample)for(const i of pad){
    const [x,y,z]=P[i];
    px[i]=V(x,y,z).sub(c.bind[9]).multiply(V(side,1,1))
      .multiplyScalar(c.scale).applyQuaternion(c.wq[h]).add(c.wp[h]);
  }
  return {pieces:c.handPieces(k),px,w:c.wp[h]};
}

// Interpolate the skin height at vertices of the other palm, in both
// directions so that a high spot on either surface counts.
function gap(P,Q,sign) {
  let min=Infinity;
  for(let i=0;i<I.length;i+=3){
    const a=P[I[i]],b=P[I[i+1]],c=P[I[i+2]];
    if(!a||!b||!c)continue;
    const x=b.x-a.x,z=b.z-a.z,h=c.x-a.x,k=c.z-a.z,d=x*k-z*h;
    if(Math.abs(d)<1e-11)continue;
    for(const j of pad){
      const q=Q[j],s=q.x-a.x,v=q.z-a.z,u=(s*k-v*h)/d,w=(v*x-s*z)/d;
      if(u<0||w<0||u+w>1)continue;
      min=Math.min(min,sign*(q.y-a.y-(b.y-a.y)*u-(c.y-a.y)*w));
    }
  }
  return min*1000;
}

async function run(home,low,n0) {
  const m=new Match({home,seed:7});
  m.timeout(0);
  const Z=low?SCENES.stackLow:SCENES.stackTop, L=m.court(0);
  const an=new Map(),ch=new Map(),g={an,ch,m,hd:{on:low},staff:{L:[]}};
  const at=low?Z.pos:mirror(Z.pos), sg=low?1:-1, c=[];
  const X={L,c,n0,at,C:V(),sg,m:sg};
  for(const [i,p] of L.entries()){
    const look=lookOf(p.key),q=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
    const a=new Animator(q,p);
    a.seed=i*.137; a.ph=.25; an.set(p,a); ch.set(p,q); c.push(q);
    const x=sg*at[i][0],z=sg*at[i][1],yaw=Math.atan2(-x,-z);
    m.act(p,'joy',{v:.5,star:false});
    Object.assign(p,{x,z,vx:0,vz:0,yaw,tight:.5});
    p.goal={x,z,face:yaw};
    a.placeFeet();
  }
  X.s=c.reduce((v,q)=>v+q.scale,0)/6;
  const order=L.map((p,i)=>{
    const a=an.get(p);
    a.card={nm:'pile'+i,J:{...Z.J(i,X),T:Z.T},t0:0,T:Z.T+2,x:X};
    return a;
  }).sort((a,b)=>a.card.J.stack.layer-b.card.J.stack.layer);
  const dt=1/30;
  let lo=Infinity,hi=-Infinity,minFree=Infinity,count=0;
  for(let n=-9;n<=64;n++){
    const t=m.t=n*dt;
    for(const a of order)a.update(t,dt,dt,m,m.ball);
    finishTeams(g,dt);
    if(t<0)continue;
    const sample=n%4===0;
    const hands=order.map(a=>hand(a,sample));
    for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
      const x=hands[i].pieces,y=hands[j].pieces;
      for(let k=0;k<x.r.length;k++)for(let l=0;l<y.r.length;l++){
        const d=segseg(x.a[k],x.b[k],y.a[l],y.b[l],A,B)-x.r[k]-y.r[l];
        minFree=Math.min(minFree,1000*d);
      }
      if(j!==i+1 || !sample || t<order[j].card.J.stack.land || t>order[j].card.J.stack.lift)continue;
      const a=hands[i].px,b=hands[j].px;
      const d=Math.min(gap(a,b,1),gap(b,a,-1));
      lo=Math.min(lo,d); hi=Math.max(hi,d); count++;
    }
  }
  console.log(home,low?'low':'high',count,'contacts, palm gap',lo.toFixed(3),hi.toFixed(3),'mm, finger clearance',minFree.toFixed(2),'mm');
  assert(count>=20 && lo>-.5 && hi<.5 && minFree>-.5);
}

for(const [i,key] of Object.keys(TEAMS).entries()){
  await run(key,true,0);
  await run(key,false,i+1);
}
