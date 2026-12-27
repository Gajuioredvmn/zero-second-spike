// node dev/match-mix.mjs — exercise Sound and CourtVoice on one audio clock.
import assert from 'node:assert/strict';
import { Sound } from '../js/audio.js';
import { MatchMix } from '../js/match-mix.js';

class Param {
  events = [];
  setTargetAtTime(value,time) { this.events.push([value,time]); }
  cancelScheduledValues(time) { this.events=this.events.filter(e=>e[1]<time); }
  target(t) { return this.events.filter(e=>e[1]<=t).at(-1)?.[0] ?? 1; }
}
function node(){
  return {gain:new Param(),frequency:{},Q:{},playbackRate:{},
    connect(to){this.to=to;return to;},start(t){this.t=t;},stop(){this.stopped=true;}};
}
const s=new Sound(), ctx=s.ctx={currentTime:0,state:'running',
  createGain:node,createBufferSource:node,createBiquadFilter:node};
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
assert.equal(mix.pa.to.to.to,master);
assert.equal(mix.bed.gain.target(.35),1);
assert(mix.bed.gain.target(.46)<.35);
assert(mix.effects.gain.target(.46)>.75);
assert.equal(mix.bed.gain.target(1.52),1);
assert.equal(s.coach('good','coach',{at:.9}),null);
assert.equal(s.speak('mine',libero,{at:.3}),0);
assert.equal(s.s('floor_0'),.4);
assert.equal(s.speak('mine',libero,{at:1.7}),.64);
assert.equal(mix.bed.gain.target(.5),.28);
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
console.log('PA routing, voice spacing, release, mute, timeout and skip OK');
