// Check the runtime scheduler, not just the number of strings in the script.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEAMS } from '../js/config.js';
import { CUES } from '../js/remarks.js';
import { Rotation, CourtVoice, reaction } from '../js/court-voice.js';

const rotation=new Rotation(()=>.5);
for(let i=0,last=-1;i<80;){
  const seen=new Set();
  for(let j=0;j<8;j++,i++){
    const id=rotation.next('mine',8);assert.notEqual(last,id);seen.add(id);last=id;
  }
  assert.equal(seen.size,8);
}
assert.equal(reaction({over:true,why:'ace'},true),'win');
assert.equal(reaction({why:'ace'},true),'ace');
assert.equal(reaction({rally:9},false),'rally');
assert.equal(reaction({},true),'pressure');
assert.equal(reaction({},false),'good');

let current=[],lip,heard,attempts=0,stopped=0;
const ctx={currentTime:0,createGain:()=>({gain:{},connect(){}}),
  createBufferSource(){return {connect(){},start(...args){current.push(args)},stop(){stopped++}}}};
const s={ok:()=>true,ctx,onHear(n){heard=n;},onLip(p,x){lip=x;}};
const voice=new CourtVoice(s);
const read=f=>JSON.parse(readFileSync(new URL('../assets/'+f,import.meta.url)));
const index=read('snd/index10.json');
const all=[...Object.keys(index.voice),...Object.keys(index.bench)];
assert.equal(all.length,94);
for(const key of Object.keys(CUES))assert(all.includes("pa_nm_"+key),key);
assert(all.every(n=>n.startsWith('pa_')||n.includes('coach')));
const captains=new Set(Object.values(TEAMS).map(t=>t.cap).filter(Boolean));
const takes=new Set();
for(const key in CUES){
  const {rows}=read('calls/'+key+'.json');
  assert.equal(rows.tactics?.length||0,captains.has(key)?10:0,key);
  assert.equal(rows.regret.length,3);
  for(const [text] of Object.values(rows).flat()){
    const id=text.replace(/[^\p{Script=Han}]/gu,'').replaceAll('妳','你');
    assert(!takes.has(id),'duplicate spoken clip '+text); takes.add(id);
  }
  const lookup=new Map(Object.values(rows).flat().map(r=>[r[0],r]));
  voice.voices.set(key,{buf:{},rows,delta:0,lookup});
  const p={key,team:key.includes('_')?1:0};
  const seen=new Set();
  for(const kind in CUES[key]){
    const firsts=new Set();
    for(let round=0;round<64;round++){
      ctx.currentTime+=6;current=[];
      assert(voice.call(kind,p,{pair:4})>0);
      assert.equal(current.length,2);
      assert(Math.abs(current[1][0]-ctx.currentTime-current[0][2]-.095)<.00001, 'second breath');
      assert.equal(voice.call('mine',p),0,'no overlap');
      assert(lip.length>1 && heard.startsWith(kind+'_'+key+'_'));
      firsts.add(current[0][1]);seen.add(current.map(x=>x[1]).join('/'));
    }
    assert.equal(firsts.size,8);
    ctx.currentTime+=6;current=[];
    assert(voice.call(kind,p)>0);
    assert.equal(current.length,1,'one call at game speed');
  }
  assert.equal(seen.size,1088,key);attempts+=seen.size;
  if(rows.tactics)for(const v of ['Q','L','R','P','tip','side','deep','far','weak','who']){
    ctx.currentTime+=6; assert(voice.captain(v,p)>0);
  }
  for(const k of ['rest','party','bad','lose','sub','big','sp','ready']){
    ctx.currentTime+=6; assert(voice.call(k,p)>0);
  }
  voice.cancelMatch();
  stopped=0;ctx.currentTime+=6;
  assert(voice.call('good',p,{pair:4})>0);
  assert.equal(voice.live.size,2);
  voice.cancelMatch();
  assert.equal(stopped,2);assert.equal(voice.live.size,0);
  assert(voice.call('mine',p)>0);
  s.on=false;ctx.currentTime+=6;
  assert.equal(voice.call('mine',p),0);s.on=true;
}
assert.equal(takes.size,4494);
console.log('Checked',takes.size,'individual takes and',attempts,'pairs, non-repetition, queued timing, lips, staff, role and mute routing.');
