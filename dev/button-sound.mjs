// node dev/button-sound.mjs — capture exactly what the Web Audio source plays.
import {strict as assert} from 'node:assert';
import {Sound} from '../js/audio.js';
for(const rate of [24000,32000,44100,48000]){
  const s=new Sound(), played=[], samples=[];
  s.sfx={};
  s.ctx={state:'running',currentTime:0,sampleRate:rate,
    createBuffer(ch,n,hz){
      assert(ch===1 && hz===rate);
      const signal=new Float32Array(n);
      return {getChannelData:k=>{assert.equal(k,0);return signal;}};
    },
    createBufferSource(){
      return {connect(out){assert.equal(out,s.sfx);},start(t){
        assert.equal(t,s.ctx.currentTime);
        played.push(this.buffer);
      }};
    }
  };
  s.s=(key)=>samples.push(key);
  for(const grade of ['o','g','p','p']){
    s.ctx.currentTime+=.20;
    s.tick(grade);
    if(grade==='p'){s.ctx.currentTime+=.046;s.chain(2);}
  }
  assert.equal(played.length,4);
  assert.deepEqual(samples,[]);
  assert.equal(played[2],played[3]);
  let previous=0, max=0;
  for(const b of played.slice(0,3)){
    const data=b.getChannelData(0);
    assert(data.length<=rate*.095);
    const peak=Math.max(...data.map(Math.abs));
    const rms=Math.sqrt(data.reduce((sum,v)=>sum+v*v,0)/data.length);
    assert(rms>previous && peak<.165);
    max=Math.max(max,peak);
    assert(data[0]===0 && Math.abs(data.at(-1))<.0001);
    previous=rms;
  }
  s.tick('b');
  assert.deepEqual(samples,['bad']);
  s.ctx.state='suspended';
  s.tick('p');
  assert.equal(played.length,4);
  console.log(rate,'Hz, peak',max.toFixed(3),'longest tap',played[2].getChannelData(0).length/rate);
}
