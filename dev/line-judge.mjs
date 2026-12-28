// In/out and deflections must remain different after the ball has bounced.
// Run the real two officials and their pole/cloth transforms on CPU.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from '../js/vendor/three.module.min.js';
import { Staff,flagCall } from '../js/staff.js';
import { loadMotion } from '../js/motion.js';
import { Film } from '../js/film.js';
globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
T.TextureLoader.prototype.load=(_,done)=>done(new T.Texture());
const ctx=new Proxy({}, {get:()=>()=>{}});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
await loadMotion();
assert.equal(flagCall(null),null);
assert.equal(flagCall({why:'kill',inn:true}),'flagIn');
assert.equal(flagCall({why:'ace',inn:false}),'flagTouch');
assert.equal(flagCall({why:'kill',inn:false}),'flagTouch');
const scene=new T.Scene(),staff=new Staff(scene,{});
await staff.build({id:'gale'},{id:'iron'});
const judges=staff.of('line');
const V=(...v)=>new T.Vector3(...v);
const ball={x:0,z:0,y:.105},m={ball};
let samples=0,worst=0,near=10,spin=0;
const pole=new T.Line3(),closest=V(),n=V();
for(const fps of [30,60])for(const judge of judges){
  for(const [why,expected] of [['in','flagIn'],['out','flagOut'],['tool','flagTouch']]){
    const pos={x:Math.sign(judge.x)*4.43,z:Math.sign(judge.z)*(why==='in'?8.98:9.32)};
    const ev={pos,why,win:0,inn:why==='in'};
    staff.on({type:'floor',...ev},m);
    ball.x=-pos.x;ball.z=-pos.z;
    staff.on({type:'point',...ev},m);
    assert.equal(staff.lineCall.sig,expected);
    assert.equal(staff.lineCall.judge,judge);
    const cam=new T.PerspectiveCamera();
    const fx={W:412,H:915,panels:[],panelUp(i){return this.panels[i]},
      panel(i,shape,life,fn,{tag}){this.panels[i]={tag,fn}},dropPanel(i){this.panels[i]=null}};
    const match={state:'point',score:[1,0]},ref={sig:{kind:'whistle'}};
    const arena={stands:{rw:0},g:new T.Group()};
    const g={m:match,ref,staff,fx,arena,scene,onCourt:true};
    new Film(g).reaction();
    assert.equal(fx.panels[1],undefined,'live matches show the flag on court');
    // Check the framing in the legacy inset mode independently.
    const film=new Film({...g,onCourt:false});
    film.reaction();
    const insert=fx.panels[1].fn;
    const c=judge.c,flag=judge.item.m,cloth=flag.children[0].geometry.attributes.position;
    const prev=flag.quaternion.clone();
    for(let i=0;i<fps*3;i++){
      judge.gaze.set(6.42,2.8,0);
      judge.update(1/fps,true);
      const point=y=>V(0,y*c.scale,0).applyQuaternion(flag.quaternion).add(flag.position);
      pole.set(point(-.10),point(.38));
      pole.closestPointToPoint(c.wp[5],true,closest);
      near=Math.min(near,c.wp[5].distanceTo(closest));
      spin=Math.max(spin,prev.angleTo(flag.quaternion)*fps);
      prev.copy(flag.quaternion);
      for(let j=0;j<cloth.count;j++){
        assert(Number.isFinite(n.fromBufferAttribute(cloth,j).lengthSq()));
        if(j%11===0)assert(Math.abs(n.x-.007)<1e-6);
      }
      if(i/fps>.6&&i/fps<1.9){
        assert.equal(judge.st,expected);
        if(why==='tool'){
          const palm=c.wp[9].clone().lerp(c.wp[10],.86).add(n.set(0,-.015*c.scale,0).applyQuaternion(c.wq[9]));
          worst=Math.max(worst,palm.distanceTo(pole.end));
        }else assert((pole.end.y-pole.start.y)*(why==='out'?1:-1)>.22);
      }
      if(i===fps){
        // Both sides of the court, tall and landscape panel aspect ratios.
        for(const aspect of [.82,1.04,1.37,1.74]){
          cam.aspect=aspect;
          insert(cam,.7);cam.updateProjectionMatrix();cam.updateMatrixWorld();
          for(const x of [pole.end,flag.position,c.wp[5]]){
            const clip=x.clone().project(cam);
            assert(Math.abs(clip.x)<.98 && Math.abs(clip.y)<.95,JSON.stringify({aspect,expected,clip}));
          }
        }
        // No leftover flag, no changed outline, even for an off-camera judge.
        flag.visible=c.group.visible=c.line.visible=false;
        let calls=0;
        arena.render=()=>{calls++;assert(flag.visible&&c.group.visible&&c.line.visible)};
        insert.paint({});
        assert.equal(calls,1);
        assert(!flag.visible&&!c.group.visible&&!c.line.visible);
        flag.visible=c.group.visible=c.line.visible=true;
        match.skip=true;film.reaction();assert(!fx.panels[1]);
      }
      samples++;
    }
    assert.equal(judge.st,'flag');
    staff.on({type:'newRally'},m);
    assert.equal(staff.lineCall,null);
  }
}
console.log({samples,worst,near,spin});
assert(worst<.0016,'the free hand misses the tip');
assert(near>.23,'the pole is too close to the head');
assert(spin<20,'flag snapped back on a queued ready pose');
staff.dispose();
