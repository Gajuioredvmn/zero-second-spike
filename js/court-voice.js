
import { PLAYERS } from './config.js';
// the player's own player borrows the voice of the one whose nature she has
const voiceOf = k => PLAYERS[k]?.voice || k;// Use the approved player recordings in both the gym and the album.
// The announcer, coaches and crowd have independent buses and indices.
const reads=['Q','L','R','P','tip','side','deep','far','weak','who'];
const bankFiles={voice:'voice6',bench:'bench2'};
const groups=new Set(['mine','reach','saved','ask','hit','block','good','tip','ok',
  'ready','win','lose','hold','more','bitter','sub','co','bo']);
const route={bad:'bitter',ace:'good',rally:'good',pressure:'good'};
// Only ordinary shouts. No names of special attacks, generic stand-ins,
// taunts, or the five setter recordings that call a specific team-mate.
const excluded=new Set(['hit_quick_1','hit_lefty_1','hit_tang_0','mine_xia_0',
  'block_xia_0','bo_quick_0','good_tang_1','ln_ace_0']);
const pointLines=new Set(['ln_ace_1','ln_setter_0','ln_lefty_1','ln_elegant_1',
  'ln_c_shadow_0','ln_c_queen_0','ln_b_violet_0']);
export function indexOriginals(index){
  const cast=new Map();
  for(const bank in bankFiles)for(const [name,[offset,len]] of Object.entries(index[bank])){
    const [,kind,key,n]=name.match(/^([a-zA-Z]+)_(.+)_(\d+)$/)||[];
    if(!key || excluded.has(name) || !index.lip[name])continue;
    let group=kind;
    if(pointLines.has(name))group='good';
    else if(kind==='setto' && +n>=5)group='set';
    else if(kind.startsWith('cap') && reads.includes(kind.slice(3)))group='tactics';
    else if(!groups.has(kind))continue;
    let rows=cast.get(key);
    if(!rows)cast.set(key,rows={});
    (rows[group]??=[]).push({bank,name,offset,len,track:index.lip[name]});
  }
  return cast;
}

export const reaction = (e, tight) => e.over ? 'win' : e.ace || e.why === 'ace' ? 'ace'
  : e.rally > 6 ? 'rally' : tight ? 'pressure' : 'good';

// Deal without replacement, including across rounds when there is a choice.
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
    this.s=snd;
    this.bags=new Rotation();
    this.banks=new Map();
    this.live=new Set();
    this.tail=0;
  }
  async catalog(){
    if(!this.index)this.index=fetch('assets/snd/index8.json').then(r=>{
      if(!r.ok)throw Error('Missing original recording index');
      return r.json();
    }).then(index=>{
      this.original=index;
      this.castList=indexOriginals(index);
      return this.castList;
    }).catch(e=>{
      this.index=null;
      console.warn('Court voice',e.message);
    });
    return this.index;
  }
  // The original arena announcements and player shouts share two banks.
  // Reuse the decoded samples, but never put a PA take in the player pool.
  async preparePA(){
    await Promise.all([this.catalog(),this.loadBank('voice'),this.loadBank('bench')]);
  }
  announcement(name){
    if(!name.startsWith('pa_'))return;
    for(const bank of Object.keys(bankFiles)){
      const span=this.original?.[bank]?.[name], slot=this.banks.get(bank);
      if(span && slot?.buf)return {span,buf:slot.buf,delta:slot.delta};
    }
  }
  async cast(players){
    this.stopPreview();
    this.cancelMatch(true);
    if(!players.length)return;
    return Promise.all(players.map(p=>this.load(p.key)));
  }
  async load(key){
    const rows=(await this.catalog())?.get(voiceOf(key));
    if(!rows)return;
    const required=new Set(Object.values(rows).flat().map(r=>r.bank));
    await Promise.all([...required].map(bank=>this.loadBank(bank)));
  }
  loadBank(bank){
    const existing=this.banks.get(bank);
    if(existing)return existing.pending;
    const slot={};
    this.banks.set(bank,slot);
    slot.pending=(async()=>{
      const audio=await fetch('assets/snd/'+bankFiles[bank]+'.mp3');
      if(!audio.ok)throw Error('Missing original player bank '+bank);
      let ctx=this.s.ctx;
      try{
        this.decoder??=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,24000);
        ctx=this.decoder;
      }catch{}
      const buf=await ctx.decodeAudioData(await audio.arrayBuffer());
      const x=buf.getChannelData(0);
      let i=0;
      while(i<buf.sampleRate*.3 && Math.abs(x[i])<.35)i++;
      slot.delta=i<buf.sampleRate*.3?i/buf.sampleRate-.05:0;
      slot.buf=buf;
    })().catch(e=>{
      this.banks.delete(bank);
      console.warn('Court voice',bank,e.message);
    });
    return slot.pending;
  }
  cancelMatch(all=false){
    this.s.mix?.clear(all);
    if(this.s.busy)this.s.busy.c=0;
    for(const src of this.live)src.stop();
    this.live.clear();
    this.tail=0;
    this.previous=null;
  }
  stopPreview(){
    this.preview?.stop();
    this.preview=null;
  }
  audition(key,group){
    this.stopPreview();
    return this.call(group,{key},{album:true})?this.last.lip:null;
  }
  captain(v,p){
    if(!reads.includes(v))return 0;
    return this.call('tactics',p,{read:'cap'+v+'_',at:.05});
  }
  call(kind,p,o={}){
    const s=this.s,key=p?.key,group=route[kind]||kind;
    if(!s.ok()||s.on===false||(o.p!=null && Math.random()>=o.p))return 0;
    const rows=this.castList?.get(voiceOf(key));
    if(!rows){if(!this.castList)this.load(key);return 0;}
    let list=rows[group];
    if(!list?.length)return 0;
    if(o.read)list=list.filter(r=>r.name.startsWith(o.read));
    const ctx=s.ctx,at=Math.max(0,o.at||0),start=ctx.currentTime+at;
    if(!o.album){
      // Only shout while the information is useful. Never queue a late
      // answer or let the receiver narrate her own pass immediately after.
      if(start<this.tail)return 0;
      const prev=this.previous;
      if(prev){
        if(prev.key===key && start<prev.end+.65)return 0;
        if(prev.key===key && group==='saved' && start<prev.end+1.4)return 0;
        if(prev.group==='good' && group==='good' && start<prev.end+1.55)return 0;
      }
      if(['mine','reach','hit','ask','set','tip','block'].includes(group)){
        const quick=list.filter(r=>r.len<=1.06);
        if(quick.length)list=quick;
      }
    }
    if(!list.length)return 0;
    const id=(o.album?'preview/':'')+key+'/'+group+'/'+(o.read||'');
    const take=list[this.bags.next(id,list.length)],slot=this.banks.get(take.bank);
    if(!slot?.buf){this.loadBank(take.bank);return 0;}
    if(!o.album && this.previous?.name===take.name && start<this.previous.end+4)return 0;
    const {offset,len,track,name}=take;
    if(!o.album && s.mix && s.mix.next(start,len)>start)return 0;
    const lip=track.match(/../g).map(q=>[q[0],+q[1]/9]);
    const gain=ctx.createGain(),src=ctx.createBufferSource();
    gain.gain.value=(o.v||1)*(p.team?.82:1);
    if(o.pan && ctx.createStereoPanner){
      const stereo=ctx.createStereoPanner();
      stereo.pan.value=Math.max(-.75,Math.min(.75,o.pan*.6));
      gain.connect(stereo); stereo.connect(s.vox);
    }else gain.connect(s.vox);
    src.buffer=slot.buf;
    src.connect(gain);
    src.start(start,Math.max(0,offset+slot.delta),len);
    this.last={key,group,name,duration:len,lip};
    if(o.album){
      this.preview=src;
      src.onended=()=>{if(this.preview===src)this.preview=null;};
    }else{
      s.mix?.add('player',src,start,len);
      this.live.add(src);
      src.onended=()=>this.live.delete(src);
      this.previous={key,group,name,end:start+len};
      this.tail=start+len+.19;
      s.onLip?.(p,lip,at);
      s.onHear?.(name);
    }
    return len;
  }
}
