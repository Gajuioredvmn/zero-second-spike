// A complete television season, its consequences and archived shots.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fresh,join} from '../js/career.js';
import {PLAYERS,TEAMS} from '../js/config.js';
import {tasks} from '../js/people.js';
import {closing} from '../js/closings.js';
import {weeks} from '../js/miniseries.js';
import {issue,broadcast,finishFilm,endingNames} from '../js/teleplay.js';
import * as R from '../js/road.js';
import {queueOpening,queueFinal} from '../js/roadhub.js';
const club=process.argv[2]||'gale',spot=process.argv[3]||'M';
join({...fresh(),name:'林齊',team:club,no:7,spot});
const db=JSON.parse(readFileSync('assets/lines/index.json'));
const items=readFileSync('js/keepsakes.js','utf8').split('const kinds=(')[1].split(').split')[0];
const words=new Set(),storyKeys=new Set(),paths=new Set(),shots=new Set(),stills=new Set();
const S={ch:0,st:1},t={S,io:{save:{put(){}}}};
let count=0,frames=0,chars=0;
const check=o=>{
  const f=closing(JSON.parse(JSON.stringify(o)));
  assert(f&&f.shots.length>=3,JSON.stringify(o));
  assert(f.title&&f.crest&&f.court);
  assert.equal(f.keys.length,2);
  assert.notEqual(f.keys[0],f.keys[1]);
  for(let i=0;i<2;i++){
    assert(PLAYERS[f.keys[i]],f.keys[i]);assert(TEAMS[f.teams[i]],f.teams[i]);
  }
  assert.equal(f.shots.some(s=>s.options?.length),['decision','pick'].includes(o.part));
  for(const a of f.shots){
    assert.equal(typeof a.line,'string');
    assert(a.line.length<52,a.line);
    assert([-1,0,1].includes(a.who));
    frames++;shots.add(a.shot);
    if(a.shot==='object'){assert(a.item&&items.includes(a.item),a.item);stills.add(a.item);}
    if(a.options)assert(a.options.length>=2);
    if(a.line&&!words.has(a.line)){chars+=a.line.length;words.add(a.line);}
  }
  count++;return f;
};
R.enroll(S);
R.settleTrial(S,true,[7,4]);
check(broadcast(S,'trial'));
for(const won of [true,false])check(broadcast(S,'seat',{won,score:won?[7,4]:[4,7]}));
check(broadcast(S,'spot'));
const names=new Set();
const chapters=+process.env.WEEKS||7;
assert.equal(weeks.length,chapters);
for(let ch=0;ch<chapters;ch++){
  S.ch=ch;S.st=3;
  queueOpening(t);queueOpening(t);
  assert.equal(S.road.queue.length,3);
  S.road.queue.splice(0).forEach(check);
  const p=R.current(S);
  assert.equal(weeks[ch].length,20);
  for(let n=0;n<20;n++){
    const e=issue(ch,n);
    assert(!names.has(e.title),e.title);names.add(e.title);
    const o=broadcast(S,'pick');
    const f=check(o);
    assert(e.hook);assert(e.reply.every(r=>r));
    assert(!storyKeys.has(f.code));storyKeys.add(f.code);
    const seen=new Set();
    for(const [i,opt] of e.options.entries()){
      assert(opt.label&&opt.task&&tasks[opt.task]&&R.routes[opt.role],e.title);
      assert(!seen.has(opt.task));seen.add(opt.task);
      check(broadcast(S,'answer',{pick:i}));
      for(const won of [true,false])for(const met of [true,false]){
        check(broadcast(S,'result',{won,met,pick:i}));
        check(broadcast(S,'payoff',{won,met,pick:i}));
      }
      paths.add(opt.task);
    }
    const c=e.options[n%2];R.choice(S,c.value,c.task,c.role);
    p.sec+=3600;
    p.days.push({won:n%3>0,grade:'A',met:true});R.payoff(S);
  }
  assert(R.ready(S));check(broadcast(S,'curtain'));
  const g={m:{score:[2,0]},away:'bolt'};queueFinal(t,g,false);assert.equal(S.road.queue.length,0);
  queueFinal(t,g,true);assert.equal(S.road.queue.length,ch===6?4:3);
  S.road.queue.splice(0).forEach(check);
}
check(broadcast(S,'decision'));
const book=new Set();
for(const [id,choice,top,wins,met,sides] of [[0,0,2,90,8,7],[1,1,2,87,2,1],[2,2,1,95,20,11],[3,0,0,91,20,0],[4,2,1,100,35,15]]){
  const X=structuredClone(S),D=X.road;D.identity[top]=999;D.finalChoice=choice;
  D.years[0].won=wins;D.years[0].met=met;
  X.people=Object.fromEntries(Object.keys(db.players||db).slice(0,sides).map(k=>[k,{done:1}]));
  if(id===4){
    const {people}=await import('../js/people.js');
    X.people=Object.fromEntries(people.slice(0,sides).map(k=>[k,{done:1}]));
  }
  assert.equal(R.ending(X),id);
  const f=check(finishFilm(X));book.add(f.title);
  assert.equal(f.title,endingNames[id]);assert(!storyKeys.has(f.code));
}
assert.equal(book.size,5);
console.log({club,spot,episodes:names.size,scenes:count,shots:frames,angles:shots.size,
  props:stills.size,tasks:paths.size,dialogue:words.size,characters:chars,endings:book.size});
