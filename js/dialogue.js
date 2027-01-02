// All story voices are selected by the *speaker*, never by a motion
// template. Match calls remain in CourtVoice. Unknown lines stay captioned.
import {PLAYERS} from './config.js';
import {STORIES_BY_PLAYER,REPLIES,TRYOUT,STAR_LINES} from './sidelines.js';

const indexURL='assets/lines/index.json?v=1';
const files=new Map();
let index;
export function voiceFor(k){return k==='me'?PLAYERS.me?.voice:k;}
export function recordIndex(k,line){
  const a=STORIES_BY_PLAYER[k];
  if(!a||!line)return -1;
  const i=[a[3],a[4],a[7],a[10],a[11],a[12],...REPLIES,...TRYOUT,...STAR_LINES[k]||[]].indexOf(line);
  return i;
}
const download=async url=>{
  const r=await fetch(url);
  if(!r.ok)throw Error('Missing voice');
  return r;
};
function fetchBank(k,ctx){
  if(files.has(k)){
    const f=files.get(k);files.delete(k);files.set(k,f);return f;
  }
  const result=(async()=>{
    index??=download(indexURL).then(r=>r.json()).catch(()=>{index=null;return {};});
    const group=(await index)[k];if(!group)return;
    const [v,rows]=group;
    const data=await download('assets/lines/'+k+'.mp3?v='+v);
    const audio=await ctx.decodeAudioData(await data.arrayBuffer());
    return {audio,rows};
  })().catch(()=>{files.delete(k);});
  files.set(k,result);
  if(files.size>3)files.delete(files.keys().next().value);
  return result;
}
export async function prepareLines(film,snd){
  if(!snd.on||!snd.ctx)return;
  const jobs=[];
  for(const s of film.shots){
    if(!s.line||s.who<0)continue;
    const key=voiceFor(film.keys[s.who]);
    const id=recordIndex(key,s.line);
    if(id<0)continue;
    jobs.push(fetchBank(key,snd.ctx).then(bank=>({s,bank,id})));
  }
  if(!jobs.length)return;
  let timer;
  const all=await Promise.race([Promise.all(jobs),new Promise(res=>timer=setTimeout(res,4600))]);
  clearTimeout(timer);
  for(const {s,bank,id} of all||[]){
    if(!bank?.rows[id])continue;
    const [at,len,env]=bank.rows[id];
    s.take={buffer:bank.audio,at:at/100,length:len/100,env};
  }
}
export const lead=.14;
export function vowelAt(s,t){
  if(!s.take)return .52+.17*Math.sin(12*t);
  const u=Math.floor((t-lead)*20);
  return (parseInt(s.take.env[u],16)||0)*.045;
}
export function hush(a){
  const v=a.talking;
  if(v){
    a.talking=null;
    const t=v.src.context.currentTime;
    v.bus.gain.setTargetAtTime(0,t,.007);
    try{v.src.stop(t+.041);}catch{}
  }
}
export function speak(a,s,t,snd){
  if(a.held||document.hidden||!snd.on||!snd.ok?.()||!s?.take)return;
  const offset=Math.max(0,t-lead);
  if(offset>=s.take.length)return;
  const ctx=snd.ctx,src=ctx.createBufferSource(),bus=ctx.createGain();
  src.buffer=s.take.buffer;
  src.connect(bus);bus.connect(snd.master);
  const start=ctx.currentTime+Math.max(0,lead-t);
  bus.gain.setValueAtTime(.001,start);bus.gain.linearRampToValueAtTime(1.15,start+.015);
  const playing=a.talking={src,bus};
  src.onended=()=>{
    if(a.talking===playing)a.talking=null;
    src.disconnect();bus.disconnect();
  };
  snd.duck?.(.62,s.take.length-offset,.21);
  src.start(start,s.take.at+offset,s.take.length-offset);
}
