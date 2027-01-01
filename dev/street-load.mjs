// node dev/street-load.mjs — exercise loading and leaving the street without a renderer.
import {strict as assert} from 'node:assert';
import {World} from '../js/walk.js';
import {Group} from '../js/vendor/three.module.min.js';

const frames=[],built=[],freed=[],locations=[];
globalThis.requestAnimationFrame=fn=>frames.push(fn);
let failure;
const W=Object.assign(Object.create(World.prototype),{
  cast:new Map(),icons:new Map(),an:new Map(),m:{players:[]},scene:new Group(),
  hero:{p:{x:0,z:0}},us:[],t:0,on:true,mode:'walk',
  io:{$:()=>({classList:{add(){}}})},
  async make(k,team,staged){
    assert.equal(staged,true);
    built.push(k);
    if(k===failure)throw Error('Missing model');
    return {k,p:{},a:{},c:{group:new Group(),free:()=>freed.push(k)}};
  },
  place(g){locations.push(g.id);}
});
const tick=()=>new Promise(r=>setImmediate(r));
async function advance(){
  assert.equal(frames.length,1);
  frames.shift()();
  await tick();
}
function check(size){
  assert.equal(W.m.players.length,size);
  assert.equal(W.an.size,size);
  assert.equal(W.scene.children.length,size);
}
const make=(id,at,keys)=>({id,at:[at,0],keys,kind:'talk',L:null});
const far=make('shop',17,['one']),near=make('street',7,['two','three','four']);
for(const g of [far,near])W.cast.set(g.id,g);
W.others(1/60);
await tick();
assert.deepEqual(built,['two']);
assert(W.streetBusy());
check(0);
const waiting=W.wake(near);
assert.equal(waiting,W.waking);
W.others(1/60);
assert.deepEqual(built,['two']);
await advance();
assert.deepEqual(built,['two','three']);
check(0);
await advance();
await waiting;
assert(!W.streetBusy());
check(3);
assert.deepEqual(locations,['street']);
assert.deepEqual(near.L.map(w=>w.k),near.keys);
W.send(near);
check(0);

// Removing a group while its second kit is pending must not resurrect it.
const change=make('street',3,['five','six']);
W.cast.set(change.id,change);
W.others(1/60);
await tick();
W.send(change);
await advance();
assert.equal(change.L,null);
assert.deepEqual(freed,['two','three','four','five']);
check(0);
const bad=make('error',4,['seven','eight']);
failure='eight';
await assert.rejects(W.wake(bad),/Missing model/);
assert.equal(bad.busy,null);
assert.equal(bad.L,null);
assert.equal(freed.at(-1),'seven');
check(0);
failure=null;
await W.wake(bad);
check(2);
W.send(bad);
const away=make('exit',5,['nine','ten']);
W.cast.set(away.id,away);
W.others(1/60);
await tick();
W.leave();
await advance();
assert(!W.streetBusy());
assert.equal(W.cast.size,0);
check(0);
assert.deepEqual(freed,['two','three','four','five','seven','seven','eight','nine']);
assert.deepEqual(locations,['street','error']);
console.log('Street loading: near group first, shared entry, removal, retry and exit passed');
