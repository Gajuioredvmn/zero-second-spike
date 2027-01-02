// Verify the actual chapter state machine without rendering or waiting
// for input. Model poses and the real DOM are covered in extra/afterfilm.js.
import assert from 'node:assert/strict';
import {fresh,join} from '../js/career.js';
import {HOME,PARTNER} from '../js/growth.js';
import {EVENTS,STORIES} from '../js/stories.js';
import {TEAMS,PLAYERS} from '../js/config.js';
import {CHAPTERS,WORK,FRIENDS} from '../js/saga.js';
import {closing,epilogueSeason,filmId} from '../js/closings.js';
import {Encore} from '../js/afterfilm.js';
import {Tale} from '../js/tale.js';
import {lookOf,kitOf,isLibero} from '../js/looks.js';
import {createRequire} from 'node:module';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement(name){assert.equal(name,'canvas');return createCanvas(4,4);}};
const team=process.argv[2]||'gale';
const me={...fresh(),team,spot:process.argv[3]||'W',build:1,h:175};
join(me);
const save={d:{saga:{},me},puts:0,put(){this.puts++;return true;}};
const role=['start','win','loss','gate','foe','friend','work','league','event','again','buddy','defend','season','rest'];
const shots=['wall','between','still','promise','save','receive','set','hit','dash','turn','grin','think','laugh','look','breath','hurt','win','quiet'];
const unique=new Set();
const check=o=>{
  const a=closing(o);
  assert(a?.shots.length>=2,JSON.stringify(o));
  assert(a.title&&a.crest&&role.includes(o.kind));
  assert(a.keys.length===2&&a.keys[0]!==a.keys[1],JSON.stringify(a.keys));
  a.keys.forEach((k,i)=>{
    assert(Object.hasOwn(PLAYERS,k)&&lookOf(k)?.style,k);
    const away=a.teams[i];assert(TEAMS[away],away);
    assert(kitOf(away,PLAYERS[k],isLibero(away,k)).k);
  });
  for(const s of a.shots){
    assert(shots.includes(s.shot),s.shot);
    assert(typeof s.line==='string'&&s.line.length<=72,JSON.stringify(s));
    assert([-1,0,1].includes(s.who));
  }
  unique.add(a.code);
  return a;
};
const library=new Encore({save});
for(const [ch,c] of CHAPTERS.entries()){
  for(const won of [true,false]){
    if(c.gate)check({kind:'gate',ch,won});
    check({kind:'foe',ch,won});
    for(const retried of [true,false])check({kind:won?'win':'loss',ch,won,retried});
  }
  check({kind:'start',ch});
  for(const option of [0,1]){
    for(const [idx,f] of FRIENDS[ch].entries())check({kind:'friend',ch,option,mate:f.k,slot:f.slot??idx});
    check({kind:'work',ch,option,mate:WORK[ch].k});
  }
}
for(const o of Object.values(STORIES))check(filmId(o));
for(const o of Object.values(EVENTS))for(const option of [0,1])check({...filmId(o),option});
for(const won of [true,false]){
  const team=CHAPTERS[0].rival;
  check({kind:'again',team,won,mate:TEAMS[team].cap});
  for(const kind of ['rest','buddy','defend'])check({kind,won,mate:PARTNER.me});
  for(const bench of [true,false])for(const stage of ['watch','round','final'])for(const reply of ['trust','fans','bond']){
    const s={team:'a',finished:stage!=='round',d:{year:1,last:{won,played:!bench,day:15},cup:{a:stage==='watch'?'c':'a',b:'b',winner:won?'a':'b'}}};
    const o=epilogueSeason(s,{[reply]:1,text:'下一球交給我。',line:'約好明天提早半小時。'});
    assert.equal(closing(o).shots.at(-1).line,'約好明天提早半小時。');
    assert.equal(o.stage,stage);assert.equal(o.bench,bench);check(o);
  }
}
const events=[],recorded=[];
const w={on:true,mode:'walk',view:null,cast:new Map(),us:[],say:async(lines)=>{
  assert(Array.isArray(lines)&&lines.length,JSON.stringify(lines));w.mode='walk';},
  ui(){},send(g){this.cast.delete(g.id);},wake:async g=>{g.L=[1];},rest(){},back(){},lend(){},hero:{p:{x:10,z:0}}};
let won=false;
const io={$:()=>({}),save,world:w,snd:{},show(){},
  encore:{remember:(o,c)=>library.remember(o,c),play:async o=>{events.push(o.kind);check(o);library.remember(o);}},
  film:async(id,options)=>{recorded.push([id,options?.chapter]);},
  league:async(away,o)=>{
    const g={away,o,m:{over:true},breath:()=>({})};
    t.settleOfficial(g,won);t.settleOfficial(g,won);
    assert.equal(library.entries()[0].source.kind,won?'win':'loss');
    return {won};
  }};
const t=new Tale(io);w.us=t.S.trio.map(k=>({k,p:{}}));
assert(HOME.includes(t.S.partner));
t.refresh=t.news=t.spend=()=>{};
const timer=globalThis.setTimeout;globalThis.setTimeout=fn=>queueMicrotask(fn);
try{
  await t.begin();assert.deepEqual(events,['start']);
  for(const [ch,c] of CHAPTERS.entries()){
    assert.equal(t.S.ch,ch);
    assert.equal(t.S.st,c.gate?1:2);
    t.S.st=3;
    const before=t.S.partner;
    for(const value of [false,false,true]){
      won=value;events.length=0;
      await t.official();
      assert.equal(t.S.partner,before);
      assert.deepEqual(events,!won?['loss']:ch===6?['win']:['win','start']);
      if(won)assert.equal(t.S.ch,ch+1);
      else{assert.equal(t.S.ch,ch);assert.equal(t.S.st,3);}
    }
  }
  assert(t.done&&t.S.st===9);
  assert.equal(recorded.length,8);assert.equal(recorded[0][0],'open');
  assert(recorded.slice(1).every(([id,s])=>s&&id!==undefined));
}finally{globalThis.setTimeout=timer;}
const archive=library.entries();
const copy=save.d.saga.reels;save.d.saga.reels={};assert.deepEqual(library.entries(),[]);save.d.saga.reels=copy;
assert.equal(archive.length,28);
assert.equal(archive.filter(m=>m.source.kind==='win').length,7);
const frozen=JSON.stringify(save.d);
for(const f of library.entries())check(f.source);
assert.equal(frozen,JSON.stringify(save.d));
assert.deepEqual(library.entries().map(m=>m.code),JSON.parse(frozen).saga.reels.map(e=>e.code));
for(let year=1;year<63;year++)library.remember({kind:'season',stage:'final',year,day:15,won:true});
assert.equal(library.entries().length,archive.length+28);
console.log(team,me.spot,unique.size,'scenes, 7 chapters, 14 defeats and no duplicate post-credit rewards');
