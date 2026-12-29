// node dev/match-mix.mjs — exercise Sound and CourtVoice on one audio clock.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Sound } from '../js/audio.js';
import { indexOriginals } from '../js/court-voice.js';
import { MatchMix } from '../js/match-mix.js';

class Param {
  events = [];
  setTargetAtTime(value,time) { this.events.push([value,time]); }
  cancelScheduledValues(time) { this.events=this.events.filter(e=>e[1]<time); }
  target(t) { return this.events.filter(e=>e[1]<=t).sort((a,b)=>a[1]-b[1]).at(-1)?.[0] ?? 1; }
}
function node(){
  return {gain:new Param(),frequency:{},Q:{},playbackRate:{},
    connect(to){this.to=to;return to;},start(t,offset){this.t=t;this.offset=offset;},stop(){this.stopped=true;}};
}
const s=new Sound(), ctx=s.ctx={currentTime:0,state:'running',
  createGain:node,createBufferSource:node,createBiquadFilter:node,
  createDynamicsCompressor:()=>({...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}})};
const master=s.master=node(), gain=(value,to)=>{
  const a=node();a.gain.value=value;a.connect(to);return a;
};
s.vox=gain(.78,master);
const mix=s.mix=new MatchMix(ctx,gain,master);
s.buf={voice:{},bench:{},sfx:{}};
s.off={voice:0,bench:0,sfx:0};
s.ix={voice:{pa_ace:[1,1.05],pa_start:[3,1.3],coachgood_coach_0:[5,.9]},
  bench:{pa_to_gale:[1,2.07],time_coach_0:[4,1.03]},sfx:{floor_0:[0,.4]}};
s.calls.castList=new Map([['libero',{mine:[{name:'mine_libero_0',bank:'voice',offset:0,len:.64,track:'a3'}]}]]);
s.calls.banks.set('voice',{buf:{},delta:0});
const libero={key:'libero'};
assert.equal(s.pa('missing'),0);
assert.equal(mix.lines.length,0);
const end=s.pa('ace',.46);
assert.equal(end,1.51);
const first=mix.lines[0];
assert.equal(first.src.to.to,mix.pa);
const level=mix.pa.to.to.to;
assert(level.threshold.value < -10 && level.ratio.value > 1);
assert.equal(level.to,master);
assert.equal(mix.bed.gain.target(.35),1);
assert(mix.bed.gain.target(.46)<.35);
assert(mix.effects.gain.target(.46)>.75);
assert.equal(mix.bed.gain.target(1.52),1);
assert.equal(s.coach('good','coach',{at:.9}),null);
assert.equal(s.speak('mine',libero,{at:.3}),0);
assert.equal(s.s('floor_0'),.4);
assert.equal(s.speak('mine',libero,{at:1.7}),.64);
assert(mix.bed.gain.target(.5)<=.16);
assert.equal(mix.bed.gain.target(1.8),.54);
assert.equal(mix.bed.gain.target(2.5),1);
s.setOn(false);
assert.equal(master.gain.target(0),0);
s.setOn(true);
ctx.currentTime=.89;
s.calls.cancelMatch();
assert(first.src.stopped);
assert.equal(mix.lines.length,0);
assert.equal(mix.bed.gain.target(1.8),1);
assert.equal(mix.effects.gain.target(1.8),1);

// Announcements may queue behind a real call. Don't interrupt the serve
// announcement on first placement, or carry it into a different match.
assert(s.speak('mine',libero));
assert(s.pa('start',.1)>1.9);
const intro=mix.lines[1];
assert(intro.start>=mix.lines[0].end+.09);
s.calls.cancelMatch();
assert(!intro.src.stopped);
await s.calls.cast([]);
assert(intro.src.stopped);
const coachAt=s.pa('to_gale',.18)+.15;
assert.equal(mix.lines[0].src.buffer,s.buf.bench);
assert.equal(s.word('time_coach_0',.95,.35),null);
assert(s.word('time_coach_0',.95,coachAt));
assert.equal(mix.bed.gain.target(10),1);
// Replays can overlap speech. Match sounds must keep their level.
const impacts=[];
s.any=(_f,key,_n,level)=>impacts.push([key,level]);
s.duck=()=>{};
s.replayImpact('chase');
s.replayImpact('land');
s.floor(.56);
assert(impacts[0][1]<.16 && impacts[1][1]<.16 && impacts[2][1]>.75);
ctx.currentTime=10;
s.replayImpact('land');
assert.deepEqual(impacts[2],impacts[3]);

// The opening point against Crown must always have a score call, with
// the whistle ahead of it and no player reaction over the official.
const index=n=>JSON.parse(readFileSync(new URL(`../assets/snd/index${n}.json`,import.meta.url)));
s.ix=index(10);
s.calls.castList=indexOriginals(index(8));
const shadow={team:1,key:'c_shadow'};
const point=(expected,win,score,by,why='kill')=>{
  ctx.currentTime+=5;
  const end=s.announcePoint({why,win,by,score},'crown');
  const span=s.ix.voice['pa_'+expected] || s.ix.bench['pa_'+expected];
  assert(end && span && Math.abs(end-span[1]-.4)<.001, expected);
  assert.equal(mix.lines.length,1);
  const line=mix.lines[0];
  assert.equal(line.kind,'pa');
  assert.equal(line.src.offset,span[0]);
  assert.equal(line.src.to.to,mix.pa);
  assert.equal(s.speak('good',shadow,{at:.30,must:1}),0);
  assert.equal(s.coach('good','coach',{at:.90}),null);
};
const queen={team:1,key:'c_queen'};
point('pt_crown',1,[0,1],{team:1,key:'c_giant'});
assert(s.speak('good',shadow,{at:2.15,must:1}));
assert.equal(s.calls.last.name,'ln_c_shadow_0');
point('nm_c_queen',1,[0,2],queen);
point('pt_crown',1,[0,3],queen);
point('pt_crown',1,[0,4],{team:0,key:'ace'},'out');
point('pt_gale',0,[1,4],{team:0,key:'quick'});
point('ace',0,[2,4],{team:0,key:'quick'},'ace');
point('stuff',1,[2,5],queen,'stuff');
point('pt_gale',0,[3,5],null,'net');
point('nm_xia',0,[4,5],{team:0,key:'xia'});
point('pt_gale',0,[5,5],{team:0,key:'xia'});
delete s.buf.bench;
point('pt_gale',0,[6,5],{team:0,key:'xia'});
point('pt_gale',0,[1,0],{team:0,key:'ace'});
// The alternative announcer must stay in her own bank. A missing
// libero name falls back to her team call, never to the male line.
s.arenaVoice=true;
s.calls.original=JSON.parse(readFileSync(new URL('../assets/snd/index8.json',import.meta.url)));
const female=s.calls.banks.get('voice');
female.delta=.015;
for(const score of [[0,1],[0,2]]){
  ctx.currentTime+=5;
  const end=s.announcePoint({why:'kill',win:1,score,by:{key:'c_libero',team:1}},'crown');
  const [start,len]=s.calls.original.voice.pa_pt_crown;
  assert(Math.abs(end-len-.4)<1e-5);
  assert.equal(mix.lines[0].src.buffer,female.buf);
  assert.equal(mix.lines[0].src.offset,start+.015);
}
console.log('PA routing, score calls, voice spacing, release, mute, timeout and skip OK');

// A charged kill can request charge bass, tier-2 bass and a special hit
// at once. The next block needs its own clear, distinctly audible attack.
{
  const a = new Sound(), starts=[];
  a.ctx={...ctx,currentTime:3,createBufferSource(){
    const src=node();
    starts.push(src);
    return src;
  }};
  a.buf={sfx:{},drama:{}};
  a.ix=index(10);
  a.off={sfx:0,drama:0};
  a.sfx=node();
  a.hall=node();
  a.bedG=node();
  a.shoes=node();
  a.beforeStrike({th:1,opt:'L'},.85,1);
  assert(a.shoes.gain.target(3.1) < .5);
  assert.equal(a.shoes.gain.target(3.21),1,'missed swing must release shoe dip');
  a.stepS();
  assert.equal(starts[0].to.to,a.shoes);
  a.ctx.currentTime=3.15;
  a.s('boom',.56,{fix:1,rate:1.14});
  a.spike(1,2);
  a.boom();
  const bass=()=>starts.filter(src=>src.offset===a.ix.sfx.boom[0]);
  assert.equal(bass().length,1);
  assert(a.thump.gain.target(3.16) <= .7);
  assert.equal(a.thump.gain.target(3.26),0);
  a.ctx.currentTime=3.2;
  a.block();
  assert.equal(a.palm.gain.target(3.2),0);
  assert.equal(a.thump.gain.target(3.2),0);
  assert.equal(starts.at(-1).offset,a.ix.sfx.stuff[0]);
  a.wall();
  assert(starts.at(-1).t>3.24,'wall should follow the block');
  assert.equal(a.bedG.gain.target(3.4),1,'restore the room after the block');
  assert.equal(starts.at(-1).offset,a.ix.drama.wall_0[0]);
  assert.equal(starts.at(-1).to.gain.target(3.45),0);
  // There is already a spike and a block in the shot. The camera
  // returning to live play cannot introduce a third impact.
  a.ctx.currentTime+=2.06;
  for(const art of ['break','high','line','flash','curve','moon','trick',undefined]){
    const next=starts.length;
    a.soul(art);
    assert.equal(starts.length,next+1);
    const flight=art==='line'||art==='flash'?'swish_1':'whoosh_1';
    assert.equal(starts.at(-1).offset,a.ix.sfx[flight][0]);
    assert(starts.at(-1).to.gain.value<.4);
  }
  a.wall(.8);
  const warning=starts.at(-1);
  assert.equal(warning.offset,a.ix.drama.wall_1[0]);
  assert.equal(warning.to.gain.target(warning.t+.2),0);
  delete a.buf.drama;
  a.wall();
  assert.equal(starts.at(-1).offset,a.ix.sfx.whoosh_1[0]);
  a.soul();
  assert.equal(bass().length,1,'impact replayed on release');
  a.ctx.currentTime+=.31;
  a.boom(.54);
  assert.equal(bass().length,2,'distinct floor impact missing');
}
console.log('Shoe dip, single low tail, block separation and room return OK');

// Either event can be queued first. An accent that starts on a charge
// or on the end of a freeze must duck without muting the timing ring.
{
  const a=new Sound(), starts=[];
  a.ctx={...ctx,currentTime:6,createBufferSource(){
    const src=node();
    starts.push(src);
    return src;
  }};
  a.ix=index(10);
  a.buf={sfx:{},drama:{},palm1:{}};
  a.off={sfx:0,drama:0};
  a.sfx=node();a.accents=node();a.bedG=node();
  const routed=()=>starts.at(-1).to.to;
  a.heart();
  assert.equal(routed(),a.accents);
  a.tick('g','jump');
  assert.equal(routed(),a.sfx);
  assert.equal(a.accents.gain.target(6.04),.09);
  assert.equal(a.accents.gain.target(6.10),.70);
  a.ctx.currentTime=7;
  a.tick('p','set');
  a.ctx.currentTime+=.11;
  a.slowEnd();
  assert.equal(routed(),a.accents);
  a.setT(0,'p');
  assert.equal(routed(),a.sfx);
  assert.equal(a.accents.gain.target(7.08),.70);
  assert.equal(a.accents.gain.target(7.15),.09);
  for(const fx of ['slow','charge','dive','zero','wall']){
    a[fx]();
    assert.equal(routed(),a.accents,fx);
  }
  a.ctx.currentTime=7.8;
  const before=starts.length;
  a.zero();
  assert.equal(starts.at(-1).offset,a.ix.sfx.swish_1[0]);
  assert.equal(routed(),a.accents);
  assert(starts.at(-1).to.gain.value<.25);
  a.whiff();
  assert.equal(starts.at(-1).offset,a.ix.sfx.whoosh_1[0]);
  assert(starts.at(-1).to.gain.value<.25);
  assert.equal(starts.length,before+2);
  a.ctx.currentTime=8;
  a.spike(.9,1);
  a.block(1,0,.25);
  a.shiftCue();
  assert.equal(routed(),a.sfx);
  for(const t of [8.01,8.26])assert.equal(a.accents.gain.target(t),.09);
  for(const t of [8.15,8.40])assert.equal(a.accents.gain.target(t),.70);
}
console.log('Heartbeat, slow motion, wall and dive accents leave both palm contacts clear');
