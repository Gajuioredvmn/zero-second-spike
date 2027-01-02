import assert from 'node:assert/strict';
import {fresh,join} from '../js/career.js';
import {PLAYERS} from '../js/config.js';
import '../js/streetfolk.js';
import {STORIES_BY_PLAYER as names} from '../js/sidelines.js';
import {activeSide,claim,completePromise,invite,people,routeCount,seePromise,sideData,startPromise,tasks,teamFor} from '../js/people.js';
import {closing} from '../js/closings.js';
import {readFileSync} from 'node:fs';
import {recordIndex} from '../js/dialogue.js';

const me={...fresh(),name:'顧勤',no:3,spot:'O',team:'tide'};
join(me);
const banks=JSON.parse(readFileSync('assets/lines/index.json'));
const used=new Set(),goals=new Set(),S={};
let xp=0,bond=0,stories=0,spoken=0,lines=0;
const t={S,pro:{d:{trust:0,fans:0}},io:{save:{put(){}},growth:{d:{money:0},give({me}){xp+=me;}},bond:{add(k,n){bond+=n;}}}};
assert.equal(people.length,77);
for(const k of people){
  assert(PLAYERS[k].name);
  const [title]=names[k];
  assert(!used.has(title));used.add(title);
  for(const i of [0,1]){
    const done=sideData(S,k).done;
    for(const step of [0,1,2]){
      const o={kind:'people',step,option:step?i:undefined,mate:k,done};
      const a=closing(o);
      assert.equal(a.title,title);assert.equal(a.teams[1],teamFor(k));
      assert.equal(a.keys[1],k);
      if(!step)assert(a.shots.at(-1).options.some(q=>q.value===i));
      for(const shot of a.shots)if(shot.line&&shot.who===1){
        const j=recordIndex(k,shot.line);assert(j>=0);lines++;if(banks[k]?.[1][j])spoken++;
      }
      stories++;
    }
    assert(invite(S,k,i));
    const q=startPromise(S),v=activeSide(S),g={promise:q,logbook:{played:true},o:{}};
    assert(tasks[v.task]);goals.add(v.task);
    assert.equal(claim(t,k),false);
    const a={key:'me',team:0},b={key:'abc',team:0},c={key:'q',team:1};
    const send=(type,data={})=>seePromise(q,{type,...data},{opt:{target:25}});
    for(let n=0;n<8;n++){
      send('newRally',{serving:0});
      send('serve',{p:a});
      send('attack',{p:c,tip:n%2});
      send('recv',{q:.9,p:b});
      send('judge',{grade:'p'});
      send('set',{p:a,to:b});
      send('attack',{p:b,pos:{x:4},target:{x:4},tip:n%2,opt:n%2?'D':'Q'});
      send('block',{p:b});
      send('rotate',{team:0});
      send('point',{win:n%2,why:n%2?'kill':'tool',score:[24,24],by:b,rally:6});
    }
    assert(completePromise(S,g,true)?.ready,k+' '+i+' '+v.task);
    assert(!completePromise(S,g,true));
    assert(claim(t,k));assert(!claim(t,k));
    assert(!invite(S,k,i));
    assert(!activeSide(S));
  }
}
assert.equal(routeCount(S),154);
assert.equal(goals.size,Object.keys(tasks).length);
assert.equal(xp,154*70);assert.equal(bond,154*15);assert.equal(t.io.growth.d.money,154*12);
console.log('character routes OK',{stories,routes:routeCount(S),goals:goals.size,spoken,lines,xp,bond});
