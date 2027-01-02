// node dev/tryout.mjs iron W
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {lookOf} from '../js/looks.js';
import {loadMotion} from '../js/motion.js';
import {fresh,join} from '../js/career.js';
import {Growth} from '../js/growth.js';
import {Pro} from '../js/pro.js';
import {recordTryout,takes} from '../js/tryout.js';
import {PLAYERS} from '../js/config.js';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(url,done)=>done(new T.Texture());
await loadMotion();
const me={...fresh(),spot:process.argv[3]||'W',team:process.argv[2]||'iron',build:1,h:Number(process.env.HEIGHT||176)};
join(me);
const save={d:{saga:{ch:0},me},put(){throw Error('must not write');}};
const g=new Growth(save),pro=new Pro(save),up=pro.up(g).me;
const before=JSON.stringify(save.d);
const same=!!process.env.SAME;
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
for(const key of process.argv[4]?.split(',')||Object.keys(takes)){
  const records=[];
  for(const by of (same?[0,0]:[0,10])){
    const look=lookOf('me'),c=new Character(await loadModel(look.style),look,kit,{height:PLAYERS.me.h});
    const iter=recordTryout(c,up,key,by,'hall',6.3);
    let res;
    do{res=iter.next();}while(!res.done);
    const {track,state,metrics,tc,at}=res.value;
    assert(track.f.length>20);
    const q={},top=Math.max(...state.map(f=>f.h));
    assert(state.every(s=>[s.h,s.z,s.sta].every(Number.isFinite)));
    for(const f of track.f){
      track.poseAt(f.t,q);
      assert(Number.isFinite(q.x+q.y+q.z+q.vx+q.vy+q.vz),key+' ball '+f.t);
      assert(!c.B.some(v=>!Number.isFinite(v)),key+' rig '+f.t);
    }
    const f=track.f.find(q=>q.t===tc);
    if(at){
      assert(f,key+' no contact frame');
      assert(f.contact,key+' no touch');
      const d=Math.hypot(f.x-at.x,f.y-at.y,f.z-at.z);
      console.log(key,by,'contact offset cm',Math.round(100*d),'height cm',Math.round(top*100),'target',at.y.toFixed(2));
    }
    if(key==='sta'){
      assert(Math.abs(state.at(-1).sta*100-metrics.left)<1e-6);
      assert.equal(state[0].z-state.find(f=>f.t===3).z,15);
      assert(state.at(-1).z<state.find(f=>f.t===5.36).z);
    }
    if(key==='rec')assert(Math.abs((state.at(-1).z-4.55)*100-metrics.push)<1e-6);
    if(key==='spd')assert(Math.abs((7-state.find(x=>x.t===.75).z)-metrics.reach)<1e-6);
    if(key==='blk')assert(Math.abs(metrics.block-top-PLAYERS.me.h*1.165)<1e-6);
    records.push(res.value);c.free();
  }
  const [a,b]=records;
  let diff=0;
  const fa=a.track.sample(a.tc-.045),fb=b.track.sample(b.tc-.045);
  for(let j=0;j<28*12;j++)diff+=Math.abs(fa[0].B[0][j]-fb[0].B[0][j]);
  console.log(key,'matrix delta',diff.toFixed(5),'frames',a.track.f.length);
  if(same){
    assert.deepEqual(a.state,b.state);
    assert.equal(a.track.f.length,b.track.f.length);
    let peak=0;
    a.track.f.forEach((f,i)=>{
      const r=b.track.f[i];
      for(let j=0;j<28*12;j++)peak=Math.max(peak,Math.abs(f.B[0][j]-r.B[0][j]));
    });
    console.log(key,'repeat difference',peak);
    assert(peak<1e-5,key+' repeated take changed');
  }else if(key==='sta'){
    const oxygen=a.track.f.some((f,i)=>f.faces[0].breath!==b.track.f[i].faces[0].breath);
    assert(oxygen,'visible effort must vary with stamina');
    assert(a.state.at(-1).sta<b.state.at(-1).sta);
  }else{
    assert(diff>0,key+' motion unchanged');
  }
}
assert.equal(before,JSON.stringify(save.d));
console.log('OK');
