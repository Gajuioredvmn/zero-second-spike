// Exercise both sides of a real point event, including the short lead-in
// when a replay returns control to the celebration director.
import assert from 'node:assert/strict';
import { RIVALS } from '../js/config.js';
import { Match } from '../js/sim.js';
import { Film } from '../js/film.js';
import { SCENES } from '../js/team.js';

const soloScenes = new Set(['five','carousel','pat','winner','applause','arch','present','chase']);
let errors = 0, scores = 0;
for (const away of RIVALS) for (const win of [0,1]) {
  const m = new Match({away, seed:4});
  const players = m.players.filter(p => p.team === win && p.on);
  const setter = m.teams[win].rot[0];
  const scorer = players.find(p=>p.role === 'OH');
  const snaps = [], unlocked = [], shots = [], timers = [];
  const g = {
    away,m,onCourt:true,fx:{W:390,H:844,bits:{dust(){}}},dir:{shot:(name,options)=>shots.push({name,...options})},
    an:new Map(m.players.map(p=>[p,{c:{}}])),ch:new Map(m.players.map(p=>[p,{scale:1}])),
    book:{saw:(...args)=>unlocked.push(args)}, shoot:(...args)=>snaps.push(args),
    later:(delay,fn)=>timers.push({delay,fn}),pan:()=>0,slowmo(){}
  };
  const memo = {}, snd = {land(){},whoosh(){}}, f = new Film(g,snd,memo);
  m.cross=6;
  for (let n=0; n<14; n++) {
    m.score[win] = n===13 ? 10 : 0;
    m.point(win,['out','net','in'][n%3],{p:m.teams[1-win].rot[1]});
    const e = m.ev.at(-1);
    assert.equal(e.type,'point');
    assert.equal(e.by,null);
    const at = n===13 ? .04 : .75;
    const duration = f.celebrate(e,at);
    const logged=f.log.at(-1);
    assert.equal(logged.lead,setter.key);
    assert.equal(logged.p,null);
    assert(!soloScenes.has(logged.team));
    assert(duration>=SCENES[logged.team].T);
    for (const {fn} of timers.sort((a,b)=>a.delay-b.delay)) fn();
    const shot = shots.at(-1);
    assert.equal(shot.name,'grp');
    assert.equal(shot.p,setter);
    for(const p of players) {
      const card=g.an.get(p).card;
      assert(card.nm.startsWith(logged.team));
      assert.equal(card.x.L[0],setter);
      assert.equal(card.x.L.length,6);
      assert(card.x.L.includes(p));
    }
    f.clear();
    timers.length=0;
    errors++;
  }
  assert.equal(unlocked.length,0);
  assert.equal(memo.encores,undefined);
  assert.equal(f.log.length,14);
  assert.equal(new Set(f.log.slice(0,9).map(l=>l.team)).size,9);
  for (const [,caption] of snaps) assert(!players.some(p=>caption.includes(p.d.name)));
  m.cross=1;
  for (const why of ['kill','tool','ace','stuff']) {
    m.score[win]=0;
    m.wallP=scorer;
    m.point(win,why,{p:why==='stuff'?m.teams[1-win].rot[1]:scorer});
    const e = m.ev.at(-1);
    assert.equal(e.by,scorer);
    assert(f.celebrate(e,.75)>0);
    const [key,id]=unlocked.at(-1);
    assert.equal(key,scorer.key);
    assert(id.startsWith(key+':'));
    assert.equal(f.log.at(-1).p,scorer.key);
    const mate=m.pairs[0][1], leader=g.an.get(scorer).card, reply=g.an.get(mate).card;
    assert.equal(f.log.at(-1).reply,mate.key);
    assert.equal(leader.at,g.ch.get(mate));
    assert.equal(reply.at,g.ch.get(scorer));
    assert(leader.t0<reply.t0 && leader.J.ack!==reply.J.ack);
    const listeners=players.map(q=>g.an.get(q).card).filter(c=>c.nm==='listen');
    assert.equal(listeners.length,4);
    assert.equal(new Set(listeners.map(({J})=>J.listen)).size,4);
    for(const {J} of listeners) assert(!J.e || J.e.length>0);
    for (const {fn} of timers.sort((a,b)=>a.delay-b.delay)) fn();
    assert.equal(scorer.goal.mate,mate);
    assert.equal(shots.at(-1).name,'grp');
    assert.equal(shots.at(-1).p,scorer);
    timers.length=0;
    f.clear();
    scores++;
  }
  assert.equal(new Set(unlocked.map(([k,id])=>id)).size,4);
  m.point(win,'net',{p:m.teams[1-win].rot[1]});
  assert(f.celebrate(m.ev.at(-1),.75)<3);
  assert.equal(f.log.at(-1).p,null);
  assert.equal(unlocked.length,4);
  timers.length=0;
  m.point(win,'kill',{p:scorer,special:true});
  assert(f.celebrate(m.ev.at(-1),.75)>3);
  assert.equal(f.log.at(-1).team!==undefined,win===0);
  assert.equal(unlocked.length,5);
  const saved = JSON.stringify(memo);
  const results = f.results();
  assert(!memo.encores[scorer.key].includes(results.card(scorer)));
  for(let i=1;i<120;i++)results.card(scorer);
  assert.equal(JSON.stringify(memo),saved);
}
const first=new Film({onCourt:true});
assert.equal(first.card({key:'quick'},true,true),'quick:encore13');
assert.notEqual(first.card({key:'quick'},true,true),'quick:encore13');
console.log(errors,'team points,',scores,'credited points, results draws isolated');
