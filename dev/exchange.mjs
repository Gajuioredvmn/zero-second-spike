// node dev/exchange.mjs — exercise the real rosters and match clock.
import assert from 'node:assert/strict';
import { PLAYERS } from '../js/config.js';
import { Match } from '../js/sim.js';
import { MINE, cardOf } from '../js/own.js';
import { ENCORE } from '../js/encore.js';
import { exchangeAt } from '../js/exchange.js';
import { pointSmile } from '../js/mimic.js';

const keys=Object.keys(PLAYERS);
const unique=(items)=>new Set(items.map(item=>JSON.stringify(item))).size;
assert.equal(keys.length,59);
let total=0;
for(const [index,key] of keys.entries()) {
  const cards=MINE[key].map(cardOf);
  assert(cards.length>100 && cards.every(Boolean) && unique(cards)===cards.length,key);
  total+=cards.length;
  assert.equal(unique(Array.from({length:100},(_,n)=>pointSmile(key,n))),100,key);
  checkPair(key,keys[(index+1)%keys.length]);
}

function checkPair(key,partner){
  // Isolate the same pair to traverse its entire bank through the
  // scheduler. No variation should depend on a random pick or a blink.
  const member=(key,x)=>({key,x,y:0,z:2,yaw:0,vx:0,vz:0,team:0,on:true,act:{k:'ready'}});
  const a=member(key,-1.5), b=member(partner,1.5);
  const m={players:[a,b],score:[0,0],state:'preServe',serving:1};
  const used=[], faces=[], gestures=[];
  for(let i=0;i<100;i++) {
    m.score[0]=i;
    m.t=i*3;
    exchangeAt(m,a,m.t);
    m.t+=.04;
    const lead=exchangeAt(m,a,m.t)||exchangeAt(m,b,m.t);
    assert(lead && !lead.reply);
    assert(!exchangeAt(m,lead.mate,m.t));
    m.t+=.71;
    const p=exchangeAt(m,a,m.t), q=exchangeAt(m,b,m.t);
    assert(p.mate===b && q.mate===a && p.reply!==q.reply);
    assert(p.glance>.9 && q.glance>.9 && p.side===-q.side);
    assert(!p.opening.EYE_Extra && !p.finish.EYE_Extra);
    for(const e of [p,q]) for(const frame of [e.first,e.last]){
      assert.equal(frame.b[13],'soft',key);
      assert(['read','soft','open'].includes(frame.a[13]),key);
      assert(frame.a[0]==='chest' && frame.a[2]<0,key);
    }
    const reply=p.reply?p:q;
    assert(!('JAW' in reply.opening) && !('MTH_A' in reply.opening),key);
    assert(reply.last.a[2]<-.10 && reply.first.a[2]<reply.last.a[2],key);
    if(i<60) faces.push(p.opening,p.finish);
    used.push(p.card);
    gestures.push(p.reply?[p.last,p.first]:[p.first,p.last]);
  }
  assert.deepEqual(new Set(used),new Set(ENCORE[key]));
  assert.equal(unique(gestures),100,key);
  assert.equal(unique(faces),120,key);
}
console.log({players:keys.length,total,paths:100,pointSmiles:100,exchangeFaces:120});

// Real 0-0 formation, both sides. The target never includes the server.
// preServe -> serveWait must keep the same pair until the first toss.
for(const seed of [1,79]) {
  const m=new Match({human:0,seed,level:'normal',away:'iron',target:3});
  const pairs=[new Set(),new Set()];
  for(let frame=0;frame<240;frame++) {
    if(m.state==='serveWait' && m.serving===0){m.down(0,'d');m.up();}
    m.update(1/60);
    for(const p of m.players) {
      const e=exchangeAt(m,p,m.t);
      if(m.state==='toss') assert(!e);
      if(!e) continue;
      assert(p!==m.server && e.mate!==m.server && p.team===e.mate.team);
      pairs[p.team].add(p.key);
    }
    if(m.state==='toss') break;
  }
  assert.equal(m.state,'toss');
  assert(pairs.every(team=>team.size===2));
  console.log(seed,pairs.map(team=>[...team]));
}

// Keep the scorer and players making physical contact out of a glance.
const m=new Match({human:0,seed:1,away:'iron',target:3});
m.state='point';
m.lastWin=0;
m.stT=0;
const players=m.players.filter(p=>p.on);
for(const p of players) p.act={k:p.team?'sad':'joy'};
const [star,partner]=players.filter(p=>!p.team);
star.act.star=true;
m.pairs=[[star,partner]];
const reactions=new Set();
for(const t of [1.37,1.65,2.23]) {
  m.t=t;
  for(const p of players) {
    const e=exchangeAt(m,p,t);
    if(!e) continue;
    assert(!m.pairs[0].includes(p) && !m.pairs[0].includes(e.mate));
    reactions.add(e.kind);
  }
}
assert.deepEqual(reactions,new Set(['joy','sad']));

// Those aliases are added after the exchange module has loaded. Check
// the real scheduler right through the wrap, including the first beat.
await import('../js/streetfolk.js');
const street=Object.keys(PLAYERS).filter(k=>!keys.includes(k));
for(const key of street)checkPair(key,'setter');
const {fresh,dress,NATURES}=await import('../js/career.js');
for(const [nature,[voice]] of NATURES.entries()){
  dress({...fresh(),nature});
  assert.equal(ENCORE.me,ENCORE[voice]);
  checkPair('me','setter');
}
console.log({street:street.length,personalities:NATURES.length});
