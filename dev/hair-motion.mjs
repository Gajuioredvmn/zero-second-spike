// node dev/hair-motion.mjs — actual athlete rigs, no renderer.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { G, PLAYERS } from '../js/config.js';

globalThis.fetch = async path => ({
  json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url)))
});
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
const kit = { k:Array(8).fill('#ffffff'), s:Array(3).fill('#ffffff') };
const axis = new THREE.Vector3(0,0,1), hem = new THREE.Vector3();
const roster = Object.entries(PLAYERS);
let links=0, frames=0, firstCel;

// Isolate the step and swing inputs. With no external wind and a static
// head, a constant-speed approach should still move the tips each stride.
function approach(c, key, fps) {
  const dt=1/fps, lift=c.u.uHairLift, fringe=c.u.uBangs.value;
  c.liftHair(.12,0,0);
  c.fringeSway(.12);
  let lo=0, hi=0;
  for(let i=0;i<fps;i++) {
    c.liftHair(dt,0,0,1,Math.sin(i*dt*Math.PI*4));
    c.fringeSway(dt);
    lo=Math.min(lo,fringe.z);
    hi=Math.max(hi,fringe.z);
  }
  assert(lift.value>.3 && hi-lo>.05,key+' stride response');
  for(const sign of [-1,1]) {
    c.liftHair(.12,.68,0);
    c.fringeSway(.12);
    for(let i=0;i<Math.round(.14*fps);i++) {
      c.liftHair(dt,.68,0,0,0,sign);
      c.fringeSway(dt);
    }
    assert(fringe.z*sign>.035 && lift.value<.7,key+' swing response');
    const held=fringe.clone();
    c.liftHair(0,0,0);
    c.fringeSway(0);
    assert(fringe.equals(held),key+' frozen swing');
    for(let i=0;i<fps;i++) {
      c.liftHair(dt,0,0);
      c.fringeSway(dt);
    }
    assert(fringe.length()<.0001 && lift.value<.001,key+' swing recovery');
  }
}

// Observe the solved tips, not just the wind uniforms. A tight bend
// limit can hide a swing even when the root is responding correctly.
function checkTails(c,key,fps) {
  if(!c.chains.length)return;
  const dt=1/fps;
  const tips=()=>c.chains.map(chain=>chain.p.at(-1).clone());
  const gap=(a,b)=>Math.max(...a.map((p,i)=>p.distanceTo(b[i])));
  c.liftHair(.12,0,0);
  c.sway(.12);
  for(let i=0;i<fps;i++){ c.liftHair(dt,0,0); c.sway(dt); }
  const rest=tips();
  // Loose side locks should fall below the ear after the swing dies
  // away. Check the actual joint positions, not the collision radii.
  for (const chain of c.chains) {
    const base=c.wp[chain.b[0]], end=chain.p.at(-1);
    if (!chain.lim || chain.front || Math.abs(c.bind[chain.b[0]].x)<.08) continue;
    const length=chain.L.reduce((a,b)=>a+b,0);
    assert(base.y-end.y>.82*length,key+' side hair fanned out at rest');
  }
  let run=0;
  for(let i=0;i<fps;i++){
    c.liftHair(dt,0,0,1,Math.sin(4*Math.PI*i*dt));
    c.sway(dt);
    run=Math.max(run,gap(tips(),rest));
  }
  const sweep=sign=>{
    for(let i=0;i<Math.round(.2*fps);i++){
      c.liftHair(dt,.65,0,0,0,sign);
      c.sway(dt);
    }
    return tips();
  };
  const swing=gap(sweep(-1),sweep(1));
  const loose=c.chains.some(ch=>ch.lim && !ch.front);
  assert(run>(loose?.10:.015) && swing>(loose?.20:.010),key+' tail response');
  for(let i=0;i<2*fps;i++){ c.liftHair(dt,0,0); c.sway(dt); }
  const settled=tips();
  c.liftHair(dt,0,0);
  c.sway(dt);
  assert(gap(tips(),settled)<.002 && gap(tips(),rest)<.03,key+' tail recovery');
}

// Cross-court, fore-aft and braking should react in the head frame.
// At rest or while scrubbing a replay there must be no residual wind.
function pursuit(c,key,fps) {
  const dt=1/fps, d=c.u.uDraft.value;
  const forward=new THREE.Vector3(0,0,1).applyQuaternion(c.wq[5]);
  forward.y=0; forward.normalize().multiplyScalar(5.6);
  assert.equal(d.lengthSq(),0,key+' wind before the first step');
  let split=0,brake=0;
  for(let i=0;i<fps;i++){
    c.runWind(dt,forward.x,forward.z,Math.sin(i*dt*4*Math.PI));
    split=Math.max(split,Math.abs(d.z-d.w));
    assert(d.toArray().every(x=>Number.isFinite(x)&&Math.abs(x)<1.65),key+' unstable hair');
  }
  assert(d.y<-.84 && split>.23,key+' headwind and layered ends');
  const stop=d.clone();
  c.runWind(0,0,0,0);
  assert(d.equals(stop),key+' pause');
  for(let i=0;i<fps*2;i++){
    c.runWind(dt,0,0,0);
    brake=Math.max(brake,d.y);
  }
  assert(brake>.14 && d.lengthSq()<1e-8,key+' brake and settle');
  for(const dir of [-1,1]){
    for(let i=0;i<fps;i++)c.runWind(dt,dir*forward.z,-dir*forward.x,0);
    assert(dir*d.x<-.8,key+' sideways chase');
    c.runWind(dt,0,0,0,true);
    assert.equal(d.lengthSq(),0,key+' new formation');
  }
}
function jump(c, key, fps, speed) {
  // Check the shared, seam-wrapped drawing on every cut and timestep.
  const cel=c.hair.material.uniforms.uHairCel.value;
  assert.equal(cel.wrapS,THREE.RepeatWrapping,key);
  assert.equal(cel.flipY,false,key);
  firstCel??=cel;
  assert.equal(cel,firstCel,key);
  assert(c.hair.material.uniforms.uParting.value.toArray().every(Number.isFinite),key);
  const dt=1/fps, apex=speed/G, land=2*apex;
  const label=key+' at '+fps+' Hz';
  const {uHairLift:lift, uBangs:bangs, uSw:tips}=c.u;
  c.hip.copy(c.bind[0]).multiplyScalar(c.scale);
  c.fk();
  pursuit(c,key,fps);
  checkTails(c,key,fps);
  approach(c,key,fps);
  c.liftHair(.12,0,0);
  c.sway(.12);
  const restCloth=c.cloth.clone();
  let peak=0, descending=0, atLanding=-1, flutter=0, bangPeak=0;
  const restHem=new THREE.Vector3();
  for(let i=0;i<=Math.ceil((land+1)*fps);i++) {
    ++frames;
    const t=i*dt, height=Math.max(0,t*(speed-.5*G*t));
    const raise=Math.sin(Math.PI*Math.min(t/land,1));
    c.root.y=height;
    c.q[7].setFromAxisAngle(axis,1.35*raise);
    c.q[14].setFromAxisAngle(axis,-.48*raise);
    c.fk();
    c.liftHair(dt,height,t<land?speed-G*t:0);
    c.sway(dt);
    assert(lift.value>=0 && lift.value<=1.081,label+' invalid lift');
    assert(Number.isFinite(c.cloth.lengthSq()+c.clothRate+c.liftRate),label+' cloth');
    assert(tips.value.every(v=>Number.isFinite(v.lengthSq())),label+' hair tip');
    for (const chain of c.chains) {
      let anchor=c.wp[chain.b[0]];
      for (let j=0;j<chain.p.length;j++) {
        ++links;
        // Loose front braids can compress or extend to clear the shoulders.
        const ratio=chain.p[j].distanceTo(anchor)/chain.L[j];
        assert(chain.front ? ratio>=.81999 && ratio<=1.25001 : Math.abs(ratio-1)<1e-5,
          label+' segment '+chain.b[j]+' length');
        assert(Number.isFinite(chain.v[j].lengthSq()),label+' chain velocity');
        anchor=chain.p[j];
      }
    }
    c.hemOffset(.124,.941,.072,hem);
    if(i===0) restHem.copy(hem);
    flutter=Math.max(flutter,hem.distanceTo(restHem));
    bangPeak=Math.max(bangPeak,bangs.value.length());
    peak=Math.max(peak,lift.value);
    if(t>apex && t<land) descending=Math.max(descending,lift.value);
    if(t>=land && atLanding<0) atLanding=lift.value;
    if(i===Math.round(apex*fps)) {
      const held=lift.value, cloth=c.cloth.clone();
      c.liftHair(0,0,0);
      c.sway(0);
      assert.equal(lift.value,held,label+' lift during hit-stop');
      assert(c.cloth.equals(cloth),label+' cloth during hit-stop');
    }
  }
  assert(descending>.7 && atLanding>.01,label+' no airborne follow-through');
  assert(lift.value<.001 && Math.abs(c.liftRate)<.01,label+' lift recovery');
  assert(bangPeak>.001 && bangs.value.length()<.001,label+' fringe response');
  assert(flutter>.001 && hem.distanceTo(restHem)<.0001,label+' hem response');
  assert(c.cloth.distanceTo(restCloth)<.001 && Math.abs(c.clothRate)<.01,label+' cloth recovery');
  c.free();
  return peak;
}

for(const [key,d] of roster) {
  const look=lookOf(key), model=await loadModel(look.style);
  for(const mesh of [model.hair,model.lowHair]) {
    const {aFringe,uv}=mesh.attributes;
    assert(mesh.index.array.some(i=>aFringe.getX(i)!==0 && uv.getY(i)>.8),
      key+' missing animated bangs at one detail level');
  }
  const speed=Math.sqrt(2*G*(.70+.29*d.jump));
  const [a,b]=[30,60].map(fps=>jump(new Character(model,look,kit,{height:d.h}),key,fps,speed));
  assert(Math.abs(a-b)<.04,key+' lift depends on frame rate');
}
assert.equal(roster.length,31);
assert(links>0);
console.log(roster.length,'players, 30/60 Hz,',frames,'jump frames,',links,'hair segments, chase, braking, stride, swing, lift and hem recovery OK');
