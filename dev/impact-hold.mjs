// node dev/impact-hold.mjs
import {strict as assert} from 'node:assert';
import {Scene, PerspectiveCamera, Vector3} from '../js/vendor/three.module.min.js';
import {FX} from '../js/fx.js';
import {Smash} from '../js/smash.js';

const fx=new FX(new Scene(), {}), cam=new PerspectiveCamera();
const ball=new Vector3(0,2,0), p={team:0,key:'ace',d:{}};
const smash=new Smash({fx, onCourt:true, ch:new Map([[p,{wp:{4:ball}}]]),
  glint:{visible:true}, m:{matchPoint:()=>-1}, dir:{}, ballV:{u:{uDn:{value:{}}}}});
for(const rate of [20,30,60,120]){
  const step=()=>fx.update(1/rate,0,cam,ball,0);
  const count=k=>fx.bits.s.filter(s=>s.k===k&&s.l>0).length;
  fx.bits.sparks(0,2,0,16,1,'#ffb105');
  fx.bits.dust(0,0,3);
  step();
  assert.equal(count(1),16);
  smash.hit(p,ball,new Vector3(0,-6,-19),{T:2.09,orbit:true});
  step();
  assert.equal(count(1),16);
  for(let i=1;i<.35*rate;i++)step();
  assert.equal(count(1),0);
  assert.equal(count(0),3);
  smash.end();
  fx.bits.sparks(0,2,0,1,1,'#ffb105');
  for(let i=0;i<.4*rate;i++)step();
  assert.equal(count(1),1);
  fx.bits.update(1);
}
console.log('Contact clears in the hold, dust stays on court time at 20/30/60/120 fps.');

// A blocked spike may emit both events in one simulation update. Two
// small contact surfaces let us verify the tangent, phase and order.
const hand=z=>{
  const r=new Vector3(0,2,z);
  return {scale:1,wp:Array.from({length:28},()=>new Vector3(8,0,0)),
    handPieces:()=>({a:[r],b:[r],r:[.03]})};
};
const net={act:{}};
p.act={};
smash.g.ch.set(p,hand(.96));
smash.g.ch.set(net,hand(-.04));
smash.g.m.t=7;
const hit={p,type:'attack',time:7,pos:new Vector3(0,2,.80)};
const block={type:'block',p:net,hitter:p,result:'stuff',time:7,pos:new Vector3(0,2,.12)};
const real=new Vector3(0,2,.12);
const same=real.clone();
const V=smash.g.ballV;
V.compress=(n,k)=>{V.load=k;};
for(const rate of [20,30,60,120]){
  smash.hit(p,hit.pos,new Vector3(0,-6,-19),{T:2.09});
  assert.equal(smash.deflect({...hit,time:6.99},block),0);
  assert.equal(smash.deflect(hit,{...block,hitter:net}),0);
  const at=smash.deflect(hit,block), dt=1/rate;
  assert.equal(at,.25);
  fx.ring(0,2,0,1,.3,'#fff',{wait:at});
  fx.bits.sparks(0,2,0,4,1,'#ffc000',at);
  const ring=fx.rings.find(r=>r.l>0);
  let z=1,free=0,contact=0,press=0,netPress=0;
  for(let i=0;i*dt<.72;i++){
    const t=i*dt;
    const b=smash.g.display=smash.contact(real,block,dt);
    fx.update(dt,0,cam,b,7);
    smash.update(dt);
    assert(real.equals(same),'match path mutated');
    assert(b.z<=z+.00001,'backwards travel towards hitter');
    z=b.z;
    if(i===0)assert.equal(b.impact,'attack');
    if(t+1e-6<at){
      assert(!ring.m.visible,'early ring');
      if(t>.10)free++;
      if(b.impact==='attack')press=Math.max(press,V.load);
    }else{
      if(!contact){
        assert(ring.m.visible,'missing ring');
        assert.equal(fx.bits.s.filter(s=>s.k===1&&s.l>0&&s.wait<=1e-5).length,4);
      }
      contact++;
      assert.equal(b.impact,'block');
      assert(Math.abs(b.z-.0955)<.001);
      netPress=Math.max(netPress,V.load);
    }
  }
  assert(free>0 && press>.5 && netPress>.5);
  assert(!ring.m.visible && !smash.pair);
  smash.end();
}
console.log('One path, two ordered contacts and two distinct loads at 20/30/60/120 fps.');

// The first palm, the short flight and the second palm use wall time.
// Let the tail age while the player and the ground are held still.
for(const rate of [20,30,60,120]){
  const ink=new FX(new Scene(),{});
  const c=new PerspectiveCamera(64,412/915,.03,80);
  const end=new Vector3(.75,2.41,-.20);
  const dt=1/rate, pts=ink.trail.pts;
  ink.holdImpact=true;
  ink.trail.set(1,3,.08,.14);
  ink.trail.push(-.4,3,0,4-.03);
  ink.trail.push(-.2,2.5,0,4-.01);
  ink.flash=1;
  for(let i=0;i<rate*.6;i++){
    const t=i*dt;
    const b=ball.clone().lerp(end,Math.min(1,t/.25));
    c.position.set(2*Math.sin(t*3),1.62,2*Math.cos(t*3));
    c.lookAt(ball);
    c.updateMatrixWorld();
    ink.update(dt,0,c,b,4);
    const expected=b.clone().applyMatrix4(c.matrixWorldInverse);
    const {value:mask}=ink.contact;
    assert(expected.distanceTo(mask)<1e-6,'stroke mask off the displayed ball');
    assert(mask.w>.1 && mask.w<.12);
    assert(ink.lu.uFl.value<.37,'flash hides first contact');
    if(t>.46)assert(pts.every(o=>Math.hypot(o.x-end.x,o.y-end.y,o.z-end.z)<1e-6),'trail stuck in hold');
  }
  assert.equal(ink.bits.m.material.uniforms.contact,ink.contact);
  assert(ink.rings.every(r=>r.m.material.uniforms.contact===ink.contact));
  ink.holdImpact=false;
  ink.update(dt,dt,c,ball,4+dt);
  assert.equal(ink.contact.value.z,0);
}
console.log('Held collision ink follows the ball, then clears at all four rates.');
