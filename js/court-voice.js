// All player voices use one local sprite per athlete. The public address
// announcer and the coaches keep their own, separate recordings.
import { CUES, remarksFor } from './remarks.js';

const route = {
  ready:'pressure', setto:'set', co:'cover', sp:'hit', big:'hit', ln:'good',
  ok:'pressure', hold:'pressure', more:'remind', bo:'good', sub:'remind',
  bad:'regret', bitter:'regret', lose:'regret'
};
const reads = ['Q','L','R','P','tip','side','deep','far','weak','who'];
export const reaction = (e, tight) => e.over ? 'win' : e.ace || e.why === 'ace' ? 'ace'
  : e.rally > 6 ? 'rally' : tight ? 'pressure' : 'good';

// A shuffled round of eight different opening calls. Rotate the response
// independently for each opening so every combination gets a turn.
export class Rotation {
  constructor(random=Math.random) { this.random=random; this.bags=new Map(); }
  next(id,count) {
    let bag=this.bags.get(id);
    if(!bag)this.bags.set(id,bag={prev:-1,list:[]});
    if(!bag.list.length){
      const a=bag.list;
      for(let i=0;i<count;i++){
        const j=Math.floor(this.random()*(i+1));
        a.push(i); [a[i],a[j]]=[a[j],a[i]];
      }
      if(count>1 && a[count-1]===bag.prev)[a[0],a[count-1]]=[a[count-1],a[0]];
    }
    return bag.prev=bag.list.pop();
  }
}
export class CourtVoice {
  constructor(snd) {
    this.s=snd; this.voices=new Map(); this.bags=new Rotation();
    this.want=new Set(); this.tail=0; this.live=new Set();
  }
  // Keep only the two squads in memory. Decoding the complete league at
  // the output sample rate could exhaust a phone's audio memory.
  cast(players){
    this.stopPreview();
    this.cancelMatch();
    this.want=new Set(players.map(p=>p.key));
    for(const key of this.voices.keys())if(!this.want.has(key))this.voices.delete(key);
    this.tail=0;
    return Promise.all([...this.want].map(k=>this.load(k)));
  }
  async load(key) {
    if(!Object.hasOwn(CUES,key))return;
    const old=this.voices.get(key);
    if(old)return old.pending;
    // Browsing the album must not retain 31 decoded recordings.
    if(!this.want.has(key)){
      for(const k of this.voices.keys())if(!this.want.has(k))this.voices.delete(k);
    }
    const slot={};
    this.voices.set(key,slot);
    slot.pending=(async()=>{
      const url='assets/calls/'+key;
      const f=await fetch(url+'.json',{cache:'no-cache'});
      if(!f.ok)throw Error('Missing calls '+key);
      const {file,rows}=await f.json();
      const audio=await fetch('assets/calls/'+file);
      if(!audio.ok)throw Error('Missing voice '+key);
      const data=await audio.arrayBuffer();
      if(this.voices.get(key)!==slot)return;
      let c=this.s.ctx;
      try{
        this.decoder??=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,8000);
        c=this.decoder;
      }catch{}
      if(!c)throw Error('Audio context unavailable');
      const buf=await c.decodeAudioData(data);
      if(this.voices.get(key)!==slot)return;
      // Align offsets to the pilot even in browsers that keep MP3 padding.
      const x=buf.getChannelData(0);
      let i=0; while(i<buf.sampleRate*.25 && Math.abs(x[i])<.31)i++;
      const delta=i<buf.sampleRate*.25?i/buf.sampleRate-.05:0;
      const lookup=new Map(Object.values(rows).flat().map(row=>[row[0],row]));
      for(const [event,lines] of Object.entries(CUES[key])){
        if(lines.some((text,i)=>rows[event]?.[i]?.[0]!==text))throw Error('Stale calls '+key);
      }
      Object.assign(slot,{rows,buf,delta,lookup});
    })().catch(err=>{
      if(this.voices.get(key)===slot)this.voices.delete(key);
      console.warn('Court voice',key,err.message);
    });
    return slot.pending;
  }
  // A fast-forward can leave the reply scheduled in Web Audio.
  cancelMatch() {
    for(const src of this.live)src.stop();
    this.live.clear(); this.tail=0;
  }
  stopPreview() {
    if(!this.preview)return;
    for(const src of this.preview)src.stop();
    this.preview=null; this.tail=0;
  }
  audition(key,group) {
    this.stopPreview();
    this.preview=[];
    return this.call(group,{key},{album:true,pair:4}) ? this.last.lip : null;
  }
  captain(v,p) {
    const index=reads.indexOf(v);
    return index<0 ? 0 : this.call('tactics',p,{index,must:1,at:.05});
  }
  call(kind,p,o={}) {
    const s=this.s, key=p?.key, group=route[kind]||kind;
    if(!s.ok() || !CUES[key] || s.on===false || (o.p!=null && Math.random()>=o.p))return 0;
    const slot=this.voices.get(key);
    if(!slot?.buf){ if(!slot)this.load(key); return 0; }
    const {rows,buf,delta}=slot, list=rows[group];
    if(!list?.length)return 0;
    const ctx=s.ctx, now=ctx.currentTime, at=Math.max(0,o.at||0);
    // Never queue a tactical shout after the ball has gone by. For the
    // scorer only, a small breath after a team-mate's response is fine.
    const wait=o.album?0:Math.max(0,this.tail-now-at);
    if(wait>(o.pair ? .54 : o.must ? .13 : .025))return 0;
    const id=(o.album?'preview/':'')+key+'/'+group, pick=o.index??this.bags.next(id,list.length);
    const first=list[pick];
    if(!first)return 0;
    const clips=[first];
    if(o.pair && CUES[key][group]){
      const choices=remarksFor(key,group).filter(line=>line.length===2 && line[0]===first[0]);
      if(choices.length){
        const [,reply]=choices[this.bags.next(id+'/'+pick,choices.length)];
        const second=slot.lookup.get(reply);
        if(second && first[2]+second[2]+.095<=o.pair)clips.push(second);
      }
    }
    const lip=[], start=now+at+wait, pan=o.pan||0;
    const gain=ctx.createGain();
    gain.gain.value=(o.v||1)*(p.team ? .76 : .97);
    if(pan && ctx.createStereoPanner){
      const stereo=ctx.createStereoPanner(); stereo.pan.value=Math.max(-.75,Math.min(.75,pan*.6));
      gain.connect(stereo); stereo.connect(s.vox);
    }else gain.connect(s.vox);
    let duration=0;
    for(const [,offset,len,track] of clips){
      const src=ctx.createBufferSource(); src.buffer=buf; src.connect(gain);
      if(o.album)this.preview.push(src);
      else{
        this.live.add(src);
        src.onended=()=>this.live.delete(src);
      }
      src.start(start+duration,offset+delta,len);
      while(lip.length<Math.round(duration/.06))lip.push(['a',0]);
      for(let j=0;j<track.length;j+=2)lip.push([track[j],Number(track[j+1])/9]);
      duration+=len+.095;
    }
    duration-=.095;
    this.tail=start+duration+.035;
    this.last={key,group,pick,parts:clips.length,duration,lip};
    if(!o.album){
      s.onLip?.(p,lip,at+wait);
      s.onHear?.(group+'_'+key+'_'+pick);
    }
    return duration;
  }
}
