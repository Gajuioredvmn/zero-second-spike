// Isolate range from support, then combine the extremes. All displacements
// are measured on the same cloth vertex in the moving torso frame (mm).
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {cleanEdit,dialLimits} from '../js/sculpt.js';
import {lookOf,PLAYERS} from '../js/looks.js';
import '../js/streetfolk.js';
import {fresh,dress} from '../js/career.js';
import {loadMotion} from '../js/motion.js';
import {landingFrames,panelProbe,settle} from './landing-sample.js';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(_,ok)=>ok(new T.Texture());
await loadMotion();
dress({...fresh(),no:11});
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const mm=x=>Math.round(x*10000)/10;
const span=xs=>Math.max(...xs)-Math.min(...xs);
async function check(key){
  const model=await loadModel(lookOf(key).style);
  const c=new Character(model,lookOf(key),kit,{height:PLAYERS[key].h});
  const probe=panelProbe(c);
  function jump(size,tension,softness=0,fps=60,level=0,space=0){
    c.refit(lookOf(key,{size,tension,softness,level,space}));
    const a=settle(c,key), front=probe.front();
    const base=probe.point().clone(),vertical=[0],horizontal=[0];
    for(let j=1;j<=Math.floor(2.8*fps);j++){
      a.step(1/fps);
      const post=probe.point(),dy=post.y-base.y;
      vertical.push(dy);horizontal.push(post.x-base.x);
    }
    const {dip,rebound}=landingFrames(vertical,fps);
    assert.equal(vertical[dip],Math.min(...vertical.slice(Math.floor(1.12*fps)+1)));
    const secondary=vertical.slice(Math.ceil(1.73*fps),Math.floor(2*fps));
    const tail=vertical.slice(Math.ceil(2.4*fps));
    return {size,tension,front:mm(front),top:mm(c.restFit+c.band.z),
      vertical:mm(span(vertical)),lateral:mm(span(horizontal)),down:mm(-vertical[dip]),
      rebound:mm(vertical[rebound]),nadir:Math.round(1000*dip/fps),
      peak:Math.round(1000*rebound/fps),second:mm(-Math.min(...secondary)),
      tail:mm(Math.max(...tail.map(Math.abs)))};
  }


  const old=jump(100,0);
  const base=jump(-100,0);
  const full=[-100,0,100].map(t=>jump(200,t));
  const mid=full[1];
  assert(old.front-base.front>50 && mid.front-old.front>47,'grading at '+key);
  for(const prop of ['front','vertical','down','rebound','lateral']){
    assert(full[0][prop]>mid[prop] && mid[prop]>full[2][prop],key+' support '+prop);
  }
  assert(mid.vertical>old.vertical && mid.rebound>old.rebound && mid.peak>old.peak);
  assert.deepEqual(old,jump(100,0),'changing the cut moved the saved +100');
  for(const h of [-200,0,200])for(const w of [-200,0,200]){
    c.refit(lookOf(key,{size:200,level:h,space:w}));
    const y=c.panelHeight(), x=c.volume.x;
    assert(Math.abs(c.volume.x-.069-w*.000098)<1e-7);
    assert(Math.abs(c.rise-h*.000125)<1e-7);
    // Approved profile. Test both sides of the turnover, not just depth.
    const at=d=>c.jerseyFront(x,y+d);
    assert(at(-.04)>.91*at(0) && at(.04)>.89*at(0),'sharp front at '+[key,h,w]);
    assert(at(-.07)>.71*at(0),'short lower curve');
    for(const sign of [-1,1]){
      let last=at(0);
      for(let j=1;j<=205;j++){
        const d=sign*j*.001;
        const v=at(d);
        assert(v>=0 && v<=last+1e-8 && last-v<.003,'fold at '+[key,h,w,d,last,v]);
        assert(Math.abs(v-c.jerseyFront(-x,y+d))<1e-9);
        last=v;
      }
      assert(last<1e-9);
    }
  }
  if(key==='me')for(const h of [-200,200])for(const w of [-200,200])for(const t of [-100,100]){
    const ref=jump(200,t,100,60,h,w);
    for(const fps of [30,120]){
      const v=jump(200,t,100,fps,h,w);
      assert(v.rebound>v.down*.28 && v.second>0 && v.second<v.rebound*.55);
      assert(v.tail<3.5 && v.peak-v.nadir>280 && v.peak-v.nadir<390);
      assert(Math.abs(ref.vertical-v.vertical)<4 && Math.abs(ref.peak-v.peak)<25);
    }
  }
  c.free();
  console.log(key, 'front min / previous / new',base.front,old.front,mid.front,
    'excursion low / mid / high',...full.map(r=>r.vertical));
}
assert.deepEqual(dialLimits('size'),[-100,200]);
assert.deepEqual(cleanEdit({size:999,level:-999,space:999,tension:999,softness:-999}),
  {size:200,level:-200,space:200,tension:100,softness:-100});
for(const key of ['me','ace','i_cannon','s_dan'])await check(key);
