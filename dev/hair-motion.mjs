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
let links=0, frames=0;

function jump(c, key, fps, speed) {
  const dt=1/fps, apex=speed/G, land=2*apex;
  const label=key+' at '+fps+' Hz';
  const {uHairLift:lift, uBangs:bangs, uSw:tips}=c.u;
  c.hip.copy(c.bind[0]).multiplyScalar(c.scale);
  c.fk();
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
  const speed=Math.sqrt(2*G*(.70+.29*d.jump));
  const [a,b]=[30,60].map(fps=>jump(new Character(model,look,kit,{height:d.h}),key,fps,speed));
  assert(Math.abs(a-b)<.04,key+' lift depends on frame rate');
}
assert.equal(roster.length,31);
assert(links>0);
console.log(roster.length,'players, 30/60 Hz,',frames,'frames,',links,'hair segments, lift and hem recovery OK');
