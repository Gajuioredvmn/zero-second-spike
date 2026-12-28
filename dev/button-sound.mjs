// node dev/button-sound.mjs — use the shipped PCM and the real Sound.play path.
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {Sound} from '../js/audio.js';
const file=n=>readFileSync(new URL('../assets/snd/'+n,import.meta.url));
const wav=file('palm1.wav'), ix=JSON.parse(file('index10.json'));
assert.equal(wav.toString('ascii',0,4),'RIFF');
assert.equal(wav.readUInt16LE(20),1);
assert.equal(wav.readUInt16LE(22),1);
assert.equal(wav.readUInt32LE(24),24000);
assert.equal(wav.readUInt16LE(34),16);
const count=2688;
const five=file('five1.wav');
assert.equal(five.readUInt32LE(24),24000);
assert.equal(five.length,44+4*count*2);
assert.equal(wav.length,44+6*count*2);
const pcm=new Int16Array(wav.buffer,wav.byteOffset+44,6*count);
for(let i=0;i<6;i++) {
  const samples=pcm.slice(i*count,(i+1)*count);
  assert(Math.max(...samples.map(Math.abs))<22000);
  const attack=samples.findIndex(x=>Math.abs(x)>1500);
  assert(attack>=0 && attack<216);
  assert(Math.abs(samples.at(-1))<20);
}
for (const hz of [24000,32000,44100,48000]) {
  const s=new Sound(), log=[];
  s.sfx={};s.ix=ix;s.off.sfx=0;s.buf.sfx={};s.buf.palm1={};
  s.ctx={state:'running',currentTime:0,sampleRate:hz,
    createGain(){return {gain:{}, connect(){}};},
    createBufferSource(){
      return {playbackRate:{},connect(out){this.g=out.gain;},start(t,offset,len){
        log.push({buf:this.buffer,gain:this.g.value,t,offset,len,rate:this.playbackRate.value});
        if(this.buffer===s.buf.palm1) {
          assert.equal(this.playbackRate.value,1);
          assert.equal(len,.112);
          assert(Math.round((offset+len)*hz)<=Math.ceil(.672*hz));
        }
      }};
    }
  };
  s.duck=()=>{};
  let previous=0;
  for (const grade of ['o','g','p']){
    for(const beat of ['jump','block']) {
      s.ctx.currentTime+=.25;
      const before=log.length;
      s.tick(grade,beat);
      s.ctx.currentTime+=.052;
      s.chain(3);
      assert.equal(log.length,before+1);
      const v=log.at(-1);
      assert.equal(v.buf,s.buf.palm1);assert(v.gain<=.25);
      if(beat==='jump')assert(v.gain>previous);
      previous=v.gain;
    }
  }
  assert.equal(new Set(log.map(x=>x.offset)).size,6);
  for(const [beat,contact,newTake] of [
    ['hit',()=>s.spike(.86,1),false],
    ['recv',()=>s.bump(.8,0,'p'),false],
    ['recv',()=>s.bump(.5,0,'g'),true],
    ['set',()=>s.setT(0,'p'),true]
  ]) {
    for (const dt of [0,1/30,4/30]) {
      s.ctx.currentTime+=.25;
      const before=log.length;
      s.tick('p',beat);
      assert.equal(log.length,before);
      s.ctx.currentTime+=dt;
      contact();
      assert.equal(log.length,before+1);
      assert.equal(log.at(-1).buf,newTake?s.buf.palm1:s.buf.sfx);
      assert.equal(log.at(-1).t,s.ctx.currentTime);
    }
  }
  const noClap=log.length;
  s.clap();
  assert.equal(log.length,noClap);
  s.buf.five1={};
  for(let i=0;i<12;i++){
    s.clap();
    const q=log.at(-1);
    assert.equal(q.buf,s.buf.five1);
    assert.equal(q.len,.112);
    assert(q.offset>=0 && Math.round(q.offset*24000)<=3*count);
    if(i)assert.notEqual(q.offset,log.at(-2).offset);
  }
  const before=log.length;
  s.big=()=>{throw Error('heat meter doubled a palm hit')};
  s.stamp(2);
  assert.equal(log.length,before);
  const beats=[];
  const ctrl=()=>({start:0,setValueAtTime(v){this.start=v;},
    linearRampToValueAtTime(v){assert(v<=.17);},
    exponentialRampToValueAtTime(){}});
  s.ctx.createGain=()=>({gain:ctrl(),connect(){}});
  s.ctx.createOscillator=()=>({frequency:ctrl(),connect(g){return g;},
    start(t){this.t=t;},stop(t){beats.push([this.type,this.frequency.start,this.t,t]);}});
  s.tok(2,.03,.6);s.tok(1,.36,.8);
  assert.equal(beats.length,2);
  assert(beats.every(([type,f,t,end])=>type==='sine' && f<=440 && end-t<.062));
  assert.equal(beats[0][2],s.ctx.currentTime+.03);
  assert.equal(beats[1][2],s.ctx.currentTime+.36);
  assert(beats[0][1]<beats[1][1]);
  s.setT();s.bump(.5);
  assert(log.slice(-2).every(x=>x.buf===s.buf.sfx));
  s.tick('b','hit');
  assert.equal(log.at(-1).offset,ix.sfx.bad[0]);
  // The effects budget must not swallow feedback in a noisy long rally.
  s.live=42;
  const full=log.length;
  s.s('tap');
  assert.equal(full,log.length);
  s.tick('p','block');s.bump(.81);s.bump(.5,0,'g');s.setT(0,'p');s.block(.7);
  assert.equal(full+5,log.length);
  s.heart(.9);s.heart();
  s.ctx.currentTime+=.03;s.heart();
  assert.equal(full+6,log.length);
  s.ctx.currentTime+=.26;s.heart();
  assert.equal(full+7,log.length);
  // A feint is announced before the press. It cannot consume the next
  // successful input or leave the menu chime ringing over it.
  s.rate=.45;
  s.shiftCue(.75);
  const change=log.at(-1);
  assert.equal(change.offset,ix.sfx.swish_0[0]);
  assert.equal(change.rate,1.25);
  assert(change.gain<=.4);
  s.ctx.currentTime+=.1;
  s.tick('p','block');
  assert.equal(full+9,log.length);
  assert.equal(log.at(-1).buf,s.buf.palm1);
  delete s.buf.palm1;
  for (const k of ['o','g','p']) {
    const n=log.length;
    s.tick(k,'jump');
    assert.equal(log.length,n+1);
    assert.equal(log.at(-1).buf,s.buf.sfx);
  }
  // A block can be detected during the attack step. Only the second
  // pair of palms uses the small interval reserved by the renderer.
  s.live=0;
  s.rate=1;
  s.ctx.createGain=()=>({gain:{cancelScheduledValues(){},setTargetAtTime(){}},connect(){}});
  for(const wait of [0,.029,.048,.062,.25]){
    s.ctx.currentTime+=1;
    const count=log.length;
    s.tick('p','hit');
    s.s('spike2_1',1);
    s.block(1,0,wait);
    assert.equal(log.length,count+2);
    assert.equal(log.at(-2).t,s.ctx.currentTime);
    assert.equal(log.at(-1).offset,ix.sfx.stuff[0]);
    assert.equal(log.at(-1).t,s.ctx.currentTime+wait);
    assert.equal(s.palm.end,s.ctx.currentTime+wait);
    s.block(.7,0,wait);
    assert.equal(log.at(-1).t,s.ctx.currentTime+wait);
  }
  s.ctx.state='suspended';
  const n=log.length;
  s.tick('p');
  assert.equal(log.length,n);
  console.log(hz,'Hz, 6 palm samples, 12 single impacts, miss and fallback OK');
}
