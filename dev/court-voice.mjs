// Check the runtime scheduler, not just the number of strings in the script.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {cast as people} from '../js/misstep-style.js';
import { TEAMS, PLAYERS } from '../js/config.js';
import { Rotation, CourtVoice, reaction, indexOriginals, playerBanks } from '../js/court-voice.js';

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

const read=file=>JSON.parse(readFileSync(new URL('../assets/snd/'+file,import.meta.url)));
const index=read('index8.json'), staff=read('index10.json');
const roster=Object.keys(PLAYERS).map(key=>({key,team:key.includes('_')?1:0}));
const recordedClubs=['gale','iron','bolt','crown'].map(id=>TEAMS[id]);
const announced=new Set(recordedClubs.flatMap(t=>[...t.six,t.libero,...(t.bench||[])]));
assert.equal(announced.size,31);
assert.equal(roster.length,59);
const all=[...Object.keys(staff.voice),...Object.keys(staff.bench)];
assert.equal(all.length,94);
for(const {key} of roster)assert.equal(all.includes('pa_nm_'+key),announced.has(key),key);
assert(all.every(n=>n.startsWith('pa_')||n.includes('coach')));

const original=indexOriginals(index), more=read('roster1.json'), extra=playerBanks(more);
assert.deepEqual(new Set(original.keys()),new Set([
  'ace','setter','quick','lefty','elegant','tower','libero','xia','han','tang',
  'i_cannon','b_wave','b_violet','c_shadow','c_queen','b_spark','i_wall','c_giant'
]));
const takes=new Set();
for(const [key,rows] of original)for(const take of Object.values(rows).flat()){
  const {name,bank,offset,len,track}=take;
  assert.match(name,new RegExp('^[a-zA-Z]+_'+key+'_\\d+$'));
  assert.doesNotMatch(name,/^(big|sp|pa|coach|rmine|rhit|rgood|rbad|rblock)_/);
  assert.deepEqual(index[bank][name],[offset,len]);
  assert(offset>=0 && len>0 && Number.isFinite(offset+len));
  assert.equal(track,index.lip[name]);
  assert.match(track,/^([aeioun_]\d)+$/);
  assert(Math.abs(track.length/2-len/.06)<=1,name);
  assert(!takes.has(name),name); takes.add(name);
}
assert.equal(takes.size,202);
const cast=new Map([...original,...extra]);
const lineup=people.filter(k=>k!=='me').map(key=>({key,team:key.includes('_')?1:0}));
assert.deepEqual(new Set(cast.keys()),new Set(lineup.map(p=>p.key)));
assert.equal(cast.size,77);
const intervals=new Map();
for(const [key,rows] of extra){
  assert(!original.has(key));
  assert(rows.bitter||rows.ok);
  for(const {bank,name,offset,len,track} of Object.values(rows).flat()){
    assert(more.banks[bank] && name.includes('_'+key+'_'));
    assert(offset>=.25 && len>.2 && len<=1.5);
    assert.match(track,/^([aeioun_]\d)+$/);
    assert(Math.abs(track.length/2-len/.06)<=1.01,name);
    assert(track.match(/[aeiou][2-9]/));
    if(!intervals.has(bank))intervals.set(bank,[]);
    intervals.get(bank).push([offset,offset+len]);
    assert(!takes.has(name));takes.add(name);
  }
}
for(const times of intervals.values()){
  times.sort(([x],[y])=>x-y);
  times.forEach(([a],i)=>assert(i===0 || a>times[i-1][1]+.11));
}
assert.equal(takes.size,751);
const ext='assets/snd/roster1.json';
for(const name of ['hit_quick_1','hit_lefty_1','hit_tang_0','mine_xia_0','block_xia_0',
  'bo_quick_0','good_tang_1','ln_ace_0'])assert(!takes.has(name),name);
assert.deepEqual(cast.get('setter').set.map(t=>t.name),['setto_setter_5','setto_setter_6']);

// Exercise the real catalog and bank loader, substituting only HTTP and Web Audio.
const files={'assets/snd/voice6.mp3':'voice','assets/snd/bench2.mp3':'bench'};
for(const [bank,file] of Object.entries(more.banks))files['assets/snd/'+file+'.mp3']=bank;
const fetched=[],starts=[],heard=[],lips=[];
let missing;
const originalFetch=globalThis.fetch;
globalThis.fetch=async path=>{
  fetched.push(path);
  if(path===missing)return {ok:false};
  if(path===ext)return {ok:true,json:async()=>more};
  if(path==='assets/snd/index8.json')return {ok:true,json:async()=>index};
  return {ok:!!files[path],arrayBuffer:async()=>files[path]};
};
const ctx={currentTime:0,createGain:()=>({gain:{},connect(){}}),
  decodeAudioData:async bank=>({bank,sampleRate:24000,getChannelData(){
    const samples=new Float32Array(7200); samples[1440]=1; return samples;
  }}),
  createBufferSource:()=>({connect(){},stop(){this.stopped=true;},
    start(...args){starts.push([this.buffer.bank,...args]);}})};
const s={ok:()=>true,ctx,onHear:n=>heard.push(n),onLip:(...args)=>lips.push(args)};
const voice=new CourtVoice(s);
assert.equal(voice.call('mine',{key:'ace'}),0,'no loading-time substitute');
await Promise.all([voice.cast(lineup),voice.preparePA()]);
assert.deepEqual(voice.announcement('pa_pt_gale').span,index.voice.pa_pt_gale);
assert.equal(voice.announcement('pa_sub').buf.bank,'bench');
assert.equal(voice.announcement('pa_nm_b_libero'),undefined);
assert.equal(voice.announcement('mine_ace_0'),undefined);
assert.deepEqual(fetched.sort(),[ext,'assets/snd/index8.json',...Object.keys(files)].sort());
assert.deepEqual(voice.castList,cast);
const unavailable=new CourtVoice(s);
const warn=console.warn, warnings=[];
try{
  console.warn=(...msg)=>warnings.push(msg);
  missing='assets/snd/index8.json';
  assert.deepEqual(await unavailable.catalog(),extra);
  assert.equal(unavailable.index,null);
  missing='assets/snd/voice6.mp3';
  await unavailable.cast([{key:'ace'}]);
  assert.equal(unavailable.call('mine',{key:'ace'}),0);
  assert.equal(unavailable.audition('ace','mine'),null);
  await unavailable.loadBank('voice');
  assert(!unavailable.banks.has('voice'));
  assert.equal(starts.length,0);
  assert(warnings.length>=2);
  missing=null;
  await unavailable.load('ace');
  assert(unavailable.banks.get('voice').buf);
}finally{
  globalThis.fetch=originalFetch; console.warn=warn;
}
const matches=(take,at=0)=>{
  assert.deepEqual(starts.at(-1),[take.bank,ctx.currentTime+at,take.offset+.01,take.len]);
  assert.equal(voice.last.name,take.name);
  assert.deepEqual(voice.last.lip,take.track.match(/../g).map(q=>[q[0],+q[1]/9]));
};

// Every preview belongs to the selected player and never counts as a match call.
for(const [key,rows] of cast)for(const [group,list] of Object.entries(rows)){
  const unseen=new Map(list.map(t=>[t.name,t]));
  for(let i=0;i<list.length;i++){
    const old=voice.preview, lip=voice.audition(key,group);
    if(old){assert(old.stopped);old.onended();assert(voice.preview);}
    assert(lip && lip===voice.last.lip);
    const take=unseen.get(voice.last.name);
    assert(take,key+' '+group); matches(take); unseen.delete(take.name);
  }
}
const old=voice.preview;
assert.equal(voice.audition('i_wall','good'),null);
assert(old.stopped && !voice.preview);
assert.equal(starts.length,takes.size);
assert.equal(heard.length+lips.length+voice.live.size+voice.tail,0);

const captains=new Set(recordedClubs.map(t=>t.cap).filter(Boolean));
for(const p of lineup){
  const rows=cast.get(p.key)||{};
  if(!announced.has(p.key)){
    assert.equal(original.has(p.key),false,p.key+' borrowed cast');
    assert.equal(voice.announcement('pa_nm_'+p.key),undefined,p.key+' borrowed name');
  }
  voice.cancelMatch();
  const before=starts.length;
  for(const group of ['big','sp','rest','party','out','serve','rmine','rhit','coachgo','pa_nm',
    'mine','reach','saved','hit','good','set','ask','block','ok','tip','win','lose','ready','sub']){
    if(!rows[group] && !({win:rows.good,lose:rows.bitter,serve:rows.ready}[group]))assert.equal(voice.call(group,p,{must:1,any:1}),0,p.key+' '+group);
  }
  assert.equal(starts.length,before);
  assert.equal(rows.tactics?.length||0,captains.has(p.key)?10:0,p.key);
  for(const read of ['Q','L','R','P','tip','side','deep','far','weak','who']){
    ctx.currentTime+=8;
    if(!rows.tactics){assert.equal(voice.captain(read,p),0);continue;}
    assert(voice.captain(read,p)>0);
    const name='cap'+read+'_'+p.key+'_0';
    assert.equal(heard.at(-1),name);matches(rows.tactics.find(t=>t.name===name),.05);
  }
  for(const [group,list] of Object.entries(rows)){
    if(group==='tactics')continue;
    ctx.currentTime+=8;
    const count=starts.length;
    assert(voice.call(group,p,{pair:4})>0);
    assert.equal(starts.length,count+1,'one shout per event');
    const take=list.find(t=>t.name===heard.at(-1));
    assert(take,p.key+' '+group);matches(take);
    assert.deepEqual(lips.at(-1),[p,voice.last.lip,0]);
    assert.equal(voice.call(group,p),0,'no overlap');
  }
}
voice.cancelMatch();
assert.equal(heard.length,lips.length);
assert.equal(starts.length,takes.size+heard.length);

const ace={key:'ace'},libero={key:'libero'};
const duration=voice.call('mine',libero);
assert.equal(voice.last.name,'mine_libero_2','use the short take at game speed');
ctx.currentTime+=duration+.8;
assert.equal(voice.call('saved',libero),0);
assert.equal(voice.call('mine',libero),0);
assert(voice.call('ace',ace)>0);
assert.equal(voice.last.group,'good');
ctx.currentTime+=voice.last.duration+.8;
assert.equal(voice.call('pressure',libero),0);
const live=[...voice.live];
assert.equal(live.length,2);
await voice.cast([]);
assert(live.every(src=>src.stopped));
assert.equal(voice.live.size,0);
assert(voice.call('bad',ace)>0);
assert.equal(voice.last.group,'bitter');
voice.cancelMatch();
s.on=false;
assert.equal(voice.call('mine',ace),0);
assert.equal(voice.audition('ace','mine'),null);
s.on=true;
assert.equal(voice.call('mine',ace,{p:0}),0);
voice.cancelMatch();
const click={key:'r_click',team:1};
assert.equal(voice.call('bitter',click,{reason:'gap'}),0);
assert.equal(voice.call('bitter',{key:'r_click',ghost:true}),0);
assert(voice.call('bitter',click,{reason:'dive',at:.32,settle:1.26})>0);
assert.equal(voice.last.key,click.key);
assert.equal(voice.last.group,'bitter');
assert.equal(starts.at(-1)[1],ctx.currentTime+.32);
const src=[...voice.live][0];
voice.cancelMatch();
assert(src.stopped);
ctx.currentTime+=4;
assert(voice.call('bitter',click,{reason:'slip'})>0);
assert.equal(voice.last.group,'ok','a new gesture should not repeat the exact previous line');
voice.cancelMatch();
for(const key of ['r_bass','s_dan']){
  assert(voice.call('bitter',{key},{reason:'slip'})>0);
  assert.equal(voice.last.group,'ok');
  assert.equal(voice.last.key,key);
  voice.cancelMatch();
}
assert.equal(voice.call('bitter',{key:'b_spark'},{reason:'out'}),0);
assert.equal(voice.call('bitter',{key:'b_cannon'},{reason:'dive'})>0,true);
assert.equal(voice.last.group,'ok');
voice.cancelMatch();
PLAYERS.me={voice:'quick'};
assert(voice.audition('me','bitter'));
assert.equal(voice.last.name,'bitter_quick_0');
delete PLAYERS.me;
voice.stopPreview();

console.log('Checked',takes.size,'takes for',cast.size,'players, preview, call timing, lips, captain reads, mute and cancellation.');
