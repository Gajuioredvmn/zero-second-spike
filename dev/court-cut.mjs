// Bind-space regression for the player kit, including the edges of
// every tailoring band where a change of slope would show in the ink.
import assert from 'node:assert/strict';
import { Vector2, Vector4 } from '../js/vendor/three.module.min.js';
import { Character, courtCut, courtDepth } from '../js/figure.js';
import { PLAYERS, lookOf } from '../js/looks.js';

const cuts=new Set(), reductions=[];
for(const key of Object.keys(PLAYERS)) {
  const look=lookOf(key);
  const rig=Object.assign(Object.create(Character.prototype),{
    cut:courtCut(look), section:new Vector2(), look, court:true,
    depth:courtDepth(look), band:new Vector4(),
    fit:new Vector2(courtDepth(look),1.27), restFit:1.27, support:new Vector2()
  });
  rig.fitBand();
  cuts.add(rig.cut.toArray().join(','));
  const reduction=1-rig.cutAt(1.063).x/(1-.119);
  reductions.push(reduction);
  assert(reduction>=.04 && reduction<=.08,key);
  assert(rig.cutAt(.811).x>1 && rig.cutAt(.811).x<1.07,key);
  for(const y of [.54,1.26]) assert.deepEqual(rig.cutAt(y).toArray(),[1,1]);
  for(const [centre,radius] of [[1.063,.193],[.811,.168],[.677,.136],[.686,.104]]) {
    const eps=1e-5;
    for(const y of [centre-radius,centre,centre+radius]) {
      const mid=rig.cutAt(y).clone();
      const l=rig.cutAt(y-eps).clone().sub(mid);
      const r=rig.cutAt(y+eps).clone().sub(mid);
      assert(l.add(r).length()/eps<.001,key+' discontinuous seam');
    }
  }
  // Keep a longer slope from the collar and a rounder, shorter return
  // below the turn. Both sides must meet with a horizontal tangent.
  const at=h=>rig.jerseyFront(.076,rig.panelHeight()+h), eps=.0001;
  assert(at(.065)>at(-.065) && at(-.065)>0,key+' upper panel');
  assert(Math.abs(at(eps)-at(-eps))/eps<.002,key+' pointed profile');
  assert(rig.jerseyStretch(rig.panelHeight(),.11)<1.10,key+' stretched armhole');
  for(let i=0;i<=40;i++) {
    const x=i*.005, y=rig.restFit+.032;
    assert.equal(rig.jerseyFront(x,y),rig.jerseyFront(-x,y));
    assert(rig.jerseyFront(x,y)<=rig.jerseyDepth(y)+1e-9,key);
  }
}
assert.equal(cuts.size,Object.keys(PLAYERS).length);
console.log({cuts:cuts.size,min:Math.min(...reductions),max:Math.max(...reductions)});
