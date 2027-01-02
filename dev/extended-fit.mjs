// Isolate range from support, then combine the extremes. All displacements
// are measured on the same cloth vertex in the moving torso frame (mm).
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from '../js/vendor/three.module.min.js';
import {clothPoint} from './cloth-surface.mjs';
import {Character,loadModel} from '../js/figure.js';
import {cleanEdit,dialLimits,CONTOURS} from '../js/sculpt.js';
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
// Check the actual moving outline on both sides, including the frame
// when a swinging arm clears the front. A good static cut alone did
// not prevent a spike during the first few frames of deceleration.
function profile(c,key){
  const A=c.layers[1][1].attributes,P=A.position;
  const post=new T.Vector3(),before=post.clone();
  const sections=[-1,1].map(side=>{
    const ids=[];
    for(let i=0;i<P.count;i++){
      const x=P.getX(i)*side,y=P.getY(i);
      if(A.aX.getX(i)===28 && x>.024 && x<.126 && P.getZ(i)>.045 && y>1.07 && y<1.42)ids.push(i);
    }
    return {ids,curve:new Float32Array(ids.length*2)};
  });
  let frames=0,narrowest=Infinity,most=0;
  const options=process.argv.includes('--contours')?CONTOURS.map((_,i)=>i):[0];
  for(const contour of options)for(const size of [100,150,200])for(const tension of [-100,0,100])for(const move of ['run','hop','spike']){
    c.refit(lookOf(key,{size,tension,contour}));c.fitY=null;
    const pose=settle(c,key);
    pose.play(move);
    for(let frame=0;frame<144;frame++){
      if(frame)pose.step(1/60);
      if(move==='hop'&&frame!==0&&(frame<28||frame>104))continue;
      for(const slice of sections){
        const {ids,curve}=slice;
        let z=0,i=0;
        for(const id of ids){
          clothPoint(c,id,post,A,before);
          z=Math.max(z,post.z);
          curve[i++]=post.z;curve[i++]=post.y;
        }
        if(!frame)slice.rest=z;
        let lo=Infinity,hi=-Infinity;
        // Height within the frontmost 12 mm of the cloth surface.
        for(let j=0;j<curve.length;j+=2)if(curve[j]>=z-.012){
          lo=Math.min(lo,curve[j+1]);hi=Math.max(hi,curve[j+1]);
        }
        const tag=[contour,size,tension,move,frame];
        narrowest=Math.min(narrowest,hi-lo);
        assert(hi-lo>.046,'narrow tip '+tag+' '+mm(hi-lo));
        if(move==='run'){
          most=Math.max(most,z-slice.rest);
          assert(z-slice.rest<.013,'forward stretch '+tag+' '+mm(z-slice.rest));
        }
        frames++;
      }
    }
  }
  console.log(frames,'panel sections, minimum height, max run extension (mm)',mm(narrowest),mm(most));
}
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
  assert(full[0].down>full[2].down*1.6 && full[0].nadir>full[2].nadir+20,key+' landing delay');
  // A deliberate shallower pattern scales the entire size dial.
  // Preserve the original minimum travel in pattern space.
  const projection=1+.865*(CONTOURS[c.look.contour||0][1]-1);
  assert(old.front-base.front>50*projection && mid.front-old.front>47*projection,'grading at '+key);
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
      for(let j=1;j<=Math.ceil(Math.max(c.span.y,c.span.z)*1000)+1;j++){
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
  if(key==='me')profile(c,key);
  c.free();
  console.log(key, 'front min / previous / new',base.front,old.front,mid.front,
    'excursion low / mid / high',...full.map(r=>r.vertical));
}
assert.deepEqual(cleanEdit({contour:880}),{contour:5});
assert.deepEqual(cleanEdit({contour:0}),{});
assert.deepEqual(cleanEdit({contour:'water'}),{});
assert.deepEqual(dialLimits('size'),[-100,200]);
assert.deepEqual(cleanEdit({size:999,level:-999,space:999,tension:999,softness:-999}),
  {size:200,level:-200,space:200,tension:100,softness:-100});
for(const key of ['me','ace','i_cannon','s_dan'])await check(key);
