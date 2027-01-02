// node dev/mistakes.mjs — no rendering, no forced RNG. See loss-motion
// for comparisons at the wrists after blending, IK and pose limits.
import assert from 'node:assert/strict';
import {cast,count,dance,drawLoss,watchLoss,styleFor,faultNames} from '../js/mistakes.js';
import {noteFault,lossAt} from '../js/faults.js';
import {Film} from '../js/film.js';
import {MOODS} from '../js/mimic.js';
import {PLAYERS,RIVALS} from '../js/config.js';
import {Street} from '../js/street.js';
import {STREET} from '../js/streetfolk.js';
import {fresh,dress,NATURES} from '../js/career.js';
import {Match} from '../js/sim.js';

dress({...fresh(),name:'何恩',nature:0,no:3});
assert.deepEqual([...cast].sort(),Object.keys(PLAYERS).sort());
assert.equal(count,100);
assert.throws(()=>dance('ace',100),RangeError);
assert.throws(()=>dance('ace',-1),RangeError);
// Measure the complete physical poses. Ignore face, timing, labels and identity.
const fingerprint=J=>JSON.stringify(J.k.map(([,,o])=>o));
const faults=Object.keys(faultNames).filter(k=>k!=='gap' && k!=='support');
let size=0;
const all=new Map(), groups=new Set();
for(const key of cast) {
 const style=styleFor(key);
 assert(style.hobby && style.temper && style.habit && style.rhythm,key);
 const openings=new Set(),replies=new Set();
 for(let id=0;id<count;id++){
   const J=dance(key,id);
   assert(J.k.at(-1)[0]+J.k.at(-1)[1]<=J.T);
   for(const [t,e] of J.e)assert(MOODS[e],key+' '+e);
   for(const [t,d,o] of J.k){
     assert(t>=0 && d>0);
     for(const h of [o.a,o.b])if(h){
       assert(h.slice(1,13).every(Number.isFinite),key+' '+id);
       assert(Number.isFinite(h[13]),'one simple resting curl, no hand signs');
     }
   }
   assert(!J.sign && !J.f && !J.h,'no finger loops or jumping');
   const arms=J.k.filter(([,,p])=>p.a||p.b);
   assert.equal(arms.length,3,'initial, one physical response, released stance');
   assert(arms[2][0]-arms[1][0]-arms[1][1]>=.35,'let the response register');
   assert(arms[1][1]>.35 && arms[2][1]>.52);
   assert(arms.every(([,,o])=>o.b[0]!=='head'));
   assert(arms.filter(([,,o])=>o.a[0]==='head').length<=1);
   for(const reason of ['gap','support']){
     const watch=dance(key,id,reason);
     assert(watch.k.filter(([,,p])=>p.a||p.b).length<=2);
     assert(!watch.k.some(([,,o])=>[o.a,o.b].some(q=>q && q[0]==='head')));
   }
   const fp=fingerprint(J);
   assert(!all.has(fp),[key,id,all.get(fp)].join(' '));
   all.set(fp,[key,id]);
   const r=J.mistake;
   openings.add(r.opening);replies.add(r.reset);
   size++;
 }
 assert.deepEqual([openings.size,replies.size],[10,10]);
 // The cause is a separate layer. It cannot make two IDs different.
 assert.equal(new Set(faults.map(f=>JSON.stringify(dance(key,13,f).k[0][2]))).size,faults.length,key);
 const p={key,d:PLAYERS[key]};
 let memo={}, last;
 for(let pass=0;pass<3;pass++){
   const seen=new Set();
   for(let n=0;n<count;n++) {
     if(n%17===0)memo=JSON.parse(JSON.stringify(memo));
     const k=drawLoss(p,faults[n%faults.length],memo).mistake.id;
     assert.notEqual(k,last);assert(!seen.has(k),key+' '+k);
     last=k;seen.add(k);
     const before=JSON.stringify(memo.lossMoves);
     if(n%7===0)drawLoss(p,n%2?'support':'gap',memo);
     assert.equal(JSON.stringify(memo.lossMoves),before);
   }
   assert.equal(seen.size,count);
 }
}
for(const [voice] of NATURES){
 const ids=new Set();
 for(let n=0;n<count;n++){
   const fingerprintOfMe=fingerprint(dance('me',n,'slip',voice));
   assert(!ids.has(fingerprintOfMe));
   assert(!all.has(fingerprintOfMe)||all.get(fingerprintOfMe)[0]==='me',voice+' '+n);
   ids.add(fingerprintOfMe);
 }
 groups.add([...ids].join(' '));
}
assert.equal(groups.size,NATURES.length);
console.log(size,'different physical reactions,',cast.length,'players,',groups.size,'career natures, three rounds through each bag');
for(const yaw of [0,Math.PI/2,Math.PI]){
  const p={x:0,z:0,yaw,d:PLAYERS.ace};
  for(const sign of [-1,1])for(const reason of ['slip','gap','support']){
    const J=dance('ace',33,reason);
    watchLoss(J,p,{x:sign*Math.cos(yaw),z:-sign*Math.sin(yaw),y:.1});
    assert(J.k[0][2].turn*sign>0);
    if(reason!=='slip')assert(J.k[1][2].turn*sign>0);
  }
}
const touched=new Set();
let roles=0;
for(const away of [...RIVALS,...STREET]){
 for(const win of [0,1]){
  const m=new Match({away,seed:1});
  if(STREET.includes(away))new Street(m);
  const side=m.players.filter(p=>p.team!==win && p.on);
  const [p,b]=side, hitter=m.players.find(q=>q.on&&q.team===win);
  const g={m,an:new Map(m.players.map(q=>[q,{c:{}}]))}, memo={}, film=new Film(g,{},memo);
  const loss=(reason,why='in',who=p,info={p:hitter})=>{
    const a=lossAt(m,win,why,info);
    assert.equal(a.reason,reason,away+' '+why+' '+a.reason);
    if(who)assert.equal(a.p,who);
  };
  m.lastTouch=p;
  loss('net','net');loss('out','out');loss('block','tool');
  loss('stuffed','stuff',p,{p});
  m.emit('early',{who:p,whiff:true,takeoff:true,beat:'hit'});loss('timing');
  noteFault(m,'drop',{p,swung:true});loss('timing');
  m.emit('early',{who:p,whiff:true,beat:'hit'});loss('swing');
  m.emit('late',{who:p,beat:'recv'});loss('late');
  m.emit('shank',{p,slip:true});loss('set');
  m.emit('shank',{p});loss('slip');
  m.emit('block',{p:b,result:'stuff',hitter:p});loss('stuffed');
  m.emit('block',{p:b,result:'side',hitter});loss('block','tool',b);
  p.act.style='dive';m.emit('miss',{p});loss('dive');
  m.lastTouch=b;m.offBlock=hitter;loss('block','tool',b);
  m.offBlock=null;m.emit('recv',{p:b});m.lastTouch=hitter;
  loss('gap','kill',null);
  m.emit('newRally');assert.equal(m.incident,null);assert.equal(m.loss,null);
  for(const q of side){
    m.emit('shank',{p:q});
    m.point(win,'in',{p:hitter});
    const e=m.ev.at(-1);assert.equal(e.type,'point');assert.equal(e.loss.p,q);assert(q.err_);
    film.mourn(1-win);
    const a=JSON.stringify(memo);
    film.mourn(1-win);
    assert.equal(JSON.stringify(memo),a,'A replay must not spend another take');
    for(const u of side){
      const card=g.an.get(u).card;
      const {reason,key}=card.J.mistake;
      assert.equal(key,u.key);assert.equal(reason,u===q?'slip':'support');
      assert.equal(u.err_,u===q);
      touched.add(key);roles++;
    }
    assert(!side.some(u=>u.ghost));
    film.clear();m.emit('newRally');
    assert(side.every(u=>!u.err_ && !u.recovery));
  }
 }
}
console.log(roles,'court roles checked, both sides of league and street matches');
