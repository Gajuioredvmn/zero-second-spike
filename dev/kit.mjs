// node dev/kit.mjs — real mesh data, no GPU.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { BN, Character, courtDepth, loadModel } from '../js/figure.js';
import { PLAYERS, lookOf } from '../js/looks.js';
import { displayBall } from '../js/contact.js';
import { Animator } from '../js/anim.js';
import { HANDS, rollFist } from '../js/signs.js';
import { LAST, root } from '../js/hand.js';
import { CONTOURS } from '../js/sculpt.js';
import { Replay } from '../js/replay.js';

globalThis.fetch = async path => ({
  json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))),
});
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
const look = lookOf('ace'), model = await loadModel(look.style);
const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
const c = new Character(model, look, kit);
for (const px of [1000, 110, 900]) {
  c.view(px, true);
  const [body, shirt] = [c.body.geometry, c.uniform.geometry];
  const original = c.hi ? model.geo : model.low;
  const hair=c.hair.geometry;
  if(c.farBody){
    assert.equal(c.farBody.material,c.uniform.material);
    assert.equal(c.farBody.visible,!c.hi);
    assert.equal(c.body.visible,c.hi);
    assert.equal(c.uniform.visible,c.hi);
    if(!c.hi){
      const a=c.farBody.geometry.index.array;
      assert.deepEqual(a.subarray(0,body.index.count),body.index.array);
      assert.deepEqual(a.subarray(body.index.count),shirt.index.array);
    }
  }
  assert(c.hair.visible && c.lineHair.visible);
  const ink = c.over.geometry, { start, count } = ink.drawRange;
  assert.equal(ink.attributes.position, c.skin.geometry.attributes.position);
  const parts = new Set();
  for (const i of ink.index.array.subarray(start,start+count)) parts.add(ink.attributes.aX.getX(i));
  assert.deepEqual(parts, new Set([7,8,9]));
  assert.equal(body.index.count + shirt.index.count + hair.index.count, original.index.count);
  for (const g of [body,shirt,hair,c.lineB.geometry,c.lineHair.geometry]) {
    const hairPass=g===hair || g===c.lineHair.geometry;
    for (const v of g.index.array) {
      const part=g.attributes.aX.getX(v);
      assert.equal(part===7 || part===8,hairPass);
      if (g===c.lineB.geometry) assert(g.attributes.aX.getY(v)>0);
      if (g===c.lineHair.geometry && part===7) assert(g.attributes.aX.getW(v)>0);
    }
  }
  assert.equal(body.attributes.position, shirt.attributes.position);
  const { aX, aDrape } = shirt.attributes;
  const zones = new Set(), neckline = new Set();
  const tags=new Set(), hems=new Set();
  for (const g of [body, shirt]) {
    for (let i = 0; i < g.index.count; i += 3) {
      const v = g.index.getX(i);
      const tag=aX.getX(v);
      assert.equal([1,2,10,11,21,22,23,24,25,26,27,28,29,30,31,32,33].includes(tag),g===shirt);
      if(g===shirt)tags.add(tag);
      if(tag===30 && g.attributes.position.getY(v)>1.30)neckline.add(tag);
      if(tag>=28 && tag<=30 && aDrape.getY(v)>.001)hems.add(tag);
      if (g === shirt) zones.add(aDrape.getW(v));
      if (aDrape.getY(v) < -.023 && aDrape.getZ(v) > .017 && aDrape.getW(v) === 3) {
        neckline.add(aX.getX(v));
      }
    }
  }
  if(c.court){
    // Changing LOD, hiding the shadow or seeking a replay must keep the
    // contact patches in sync with the same live pose and visibility.
    const patches=c.contactShade;
    assert.equal(patches.parent,c.shadow);
    assert.equal(patches.geometry.index.count,8*6);
    for(const key of ['uFit','uBand','uRest'])assert.equal(patches.material.uniforms[key],c.u[key]);
    assert.equal(patches.material.uniforms.uB,c.u.uB);
    assert.equal(patches.material.uniforms.uFade,c.u.uFade);
    assert.equal(patches.material.depthWrite,false);
    // Turning the head must never pull the jersey up over the chin.
    // A triangle spanning arm and chest used to tear on overhead strokes.
    const {aJ,aW,position}=shirt.attributes;
    let caps=0;
    for (const g of [body,shirt]) for(let i=0;i<g.index.count;i+=3){
      let arm=false, chest=false;
      for(let k=0;k<3;k++){
        const v=g.index.getX(i+k), tag=aX.getX(v);
        if(position.getY(v)<1.23) continue;
        for(let j=0;j<4;j++){
          if(!aW.array[4*v+j]) continue;
          const bone=aJ.array[4*v+j];
          if(tag>=28&&tag<=30) {
            const x=position.getX(v);
            const shelf=Math.abs(x)>.066 && (bone===(x>0?40:41));
            assert(bone<=3||shelf,'binding must follow ribs or same-side shoulder shelf');
          }
          if(tag!==20)continue;
          if(bone===7||bone===14)arm=true;
          if(bone<=5)chest=true;
        }
      }
      assert(!(arm&&chest),'triangle stretched across shoulder');
      if(arm)caps++;
    }
    assert(caps>0);
    assert(neckline.has(30) && hems.has(30),'separate neckline and flexible hem');
    for(const part of [21,25,28,30,31,32])assert(tags.has(part),'kit panel '+part);
  }else{
  assert.deepEqual(neckline, new Set([0, 1, 10]), "V neck, facing and neck bridge");
  assert.deepEqual(zones, new Set([0, 1, 2, 3]));
  }
  c.view(px, false);
  assert(!c.body.visible && !c.uniform.visible && !c.farBody?.visible);
}
c.hip.copy(c.bind[0]).multiplyScalar(c.scale);
c.fk();
c.sway(1 / 60);
c.upload();
// An abrupt take-off and landing must use the supported range without
// changing fitted depth, drifting, or ringing while the player is at rest.
if(c.court){
  const depth=c.fit.x, rest=c.restFit, y=c.wp[2].y;
  assert.equal(depth,courtDepth(look));
  const larger=new Set(['ace','han','i_cannon','b_cannon','b_wall','c_queen','c_spark','p_ridge','p_peak']);
  const lineup=Object.keys(PLAYERS).sort((a,b)=>lookOf(a).chestDepth-lookOf(b).chestDepth);
  let prev=0;
  for (const key of lineup) {
    const player=lookOf(key), d=courtDepth(player), base=.051+.365*player.chestDepth;
    if (larger.delete(key)) assert(d>=base+.019 && d<=base+.032001,key);
    else assert.equal(d,base,key);
    assert(d>=.051 && d<.101 && d>=prev);
    prev=d;
  }
  assert.equal(larger.size,0);
  assert.equal(courtDepth({}),0);
  assert.equal(c.jerseyDepth(c.panelHeight()),depth*c.band.x);
  assert(c.jerseyDepth(rest)<c.jerseyDepth(c.panelHeight()));
  assert(c.band.x<.90 && c.band.x>.83,'neutral support must compress the standing jersey');
  assert.equal(c.jerseyDepth(1.43),0);
  assert.equal(c.jerseyDepth(1.03),0);
  let high=0, low=0;
  for(let i=0;i<140;i++){
    c.wp[2].y=y+c.scale*(i<12 ? i*.07 : i<24 ? (24-i)*.07 : 0);
    c.updateFit(1/60);
    const delta=c.fit.y-rest;
    assert.equal(c.fit.x,depth);
    assert(Math.abs(delta)<=.028401);
    high=Math.max(high,delta);
    low=Math.min(low,delta);
  }
  assert(high>.027 && low<-.027, JSON.stringify({high,low}));
  assert(Math.abs(c.fit.y-rest)<.00001);
}
// Check the finished mesh. The knit spans the print across the two
// supports and falls away at the sides, including on the low LOD.
function frontSection(rig, px) {
  rig.view(px, true);
  const {index, attributes:{position, aX}} = rig.uniform.geometry;
  const y=rig.panelHeight()+.014, ray=new THREE.Ray(), hit=new THREE.Vector3();
  ray.direction.set(0,0,-1);
  const tri=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
  const xs=[-.115,-.07,0,.07,.115], z=xs.map(()=>-Infinity);
  for(let i=0;i<index.count;i+=3){
    const tag=aX.getX(index.getX(i));
    if(tag<28 || tag>30) continue;
    for(let j=0;j<3;j++) tri[j].fromBufferAttribute(position,index.getX(i+j));
    if(tri.every(v=>v.y>y)||tri.every(v=>v.y<y)||tri.every(v=>v.z<=0)) continue;
    for(const v of tri) {
      const {x,y,z}=v;
      v.z+=rig.jerseyFront(x,y)*THREE.MathUtils.smoothstep(z,.015,.065);
      v.x*=rig.jerseyStretch(y,z);
    }
    xs.forEach((x,j)=>{
      ray.origin.set(x,y,1);
      if(ray.intersectTriangle(...tri,false,hit)) z[j]=Math.max(z[j],hit.z);
    });
  }
  assert(z.every(Number.isFinite));
  for(const side of [-1,1]) {
    assert(raisedSection(rig,side)>.039,rig.look.style+' front collapsed in overhead pose at '+px+'px');
  }
  const seam=Math.max(Math.abs(z[1]-z[2]),Math.abs(z[3]-z[2]));
  assert(seam<.006,rig.look.style+' front print folded at '+px+'px: '+seam);
  return Math.min(z[1]-z[0],z[3]-z[4]);
}
// In the arms-up pose the upper spine bends about 14 degrees relative
// to the chest. Sample two rows of the actual graded front panel. A tight
// weight transition used to squeeze 62 mm of jersey into about 25 mm.
function raisedSection(rig,side) {
  const {index,attributes:{position:p,aX,aJ,aW}}=rig.uniform.geometry;
  const rows=[1.246,1.308], best=[Infinity,Infinity], height=[];
  for(const i of index.array) {
    if(aX.getX(i)<28 || aX.getX(i)>30 || p.getZ(i)<.09) continue;
    const x=p.getX(i), y=p.getY(i);
    const row=y<1.277 ? 0 : 1;
    const delta=(x-side*.06)**2+(y-rows[row])**2;
    if(delta>=best[row]) continue;
    best[row]=delta;
    const z=p.getZ(i)+rig.jerseyFront(x,y);
    let w=0,total=0;
    for(let j=4*i;j<4*i+4;j++) {
      if(aJ.array[j]===BN.upper) w+=aW.array[j]/255;
      total+=aW.array[j];
    }
    assert.equal(total,255);
    height[row]=y+w*((y-1.30)*(Math.cos(.25)-1)-z*Math.sin(.25));
  }
  assert(best.every(d=>d<.02**2));
  return height[1]-height[0];
}
// Part 21 also includes the two kneepad shells. Compare those vertices
// with the unaltered packed kit, including the player's shape delta.
const source=JSON.parse(await readFile(new URL('../assets/court-kit.json',import.meta.url)));
const packed=Buffer.from(source.d,'base64');
function checkShorts(rig,key) {
  const {index,attributes:{position:p,aX,aDrape}}=rig.uniform.geometry;
  const delta=Buffer.from(source.h.shapes[rig.look.style],'base64');
  const tops=[new THREE.Vector3(),new THREE.Vector3()], lips=[Infinity,Infinity];
  const sideHem=[Infinity,Infinity], waistTop=[0,0];
  const bindings=[{front:Infinity,pit:Infinity},{front:Infinity,pit:Infinity}];
  let ease=0;
  let pads=0, neck=Infinity;
  for(let i=0;i<source.h.nv;i++){
    const tag=aX.getX(i), x=p.getX(i), y=p.getY(i);
    if(tag===21 && y<.60) {
      for(let k=0;k<3;k++) {
        const expected=source.h.lo[k]+packed.readUInt16LE(8*i+2*k)*source.h.s+
          (delta.length?delta.readInt8(3*i+k)*.00025:0);
        assert(Math.abs(p.array[3*i+k]-expected)<1e-6,key+' moved kneepad');
      }
      pads++;
    }
    const side=+(x>0), top=tops[side];
    if(tag===30 && Math.abs(x)>.095 && y>1.25) {
      const seam=bindings[side], z=p.getZ(i);
      if(Math.abs(z-.008)<.015) seam.pit=Math.min(seam.pit,y);
      if(z>.071) seam.front=Math.min(seam.front,y);
    }
    if(tag===28 && y>1.02 && y<1.11 && Math.abs(x)<.08)
      ease=Math.max(ease,aDrape.getZ(i));
    if(tag===30 && Math.abs(x)<.015 && y>1.27 && p.getZ(i)>.075) neck=Math.min(neck,y);
    if(tag===30 && Math.abs(x)>.135 && y<1.02) sideHem[side]=Math.min(sideHem[side],y);
    if(tag===21 && Math.abs(x)>.094) waistTop[side]=Math.max(waistTop[side],y);
    if(tag===20 && Math.abs(x)>.12 && y<.90 && y>top.y) top.fromBufferAttribute(p,i);
    if(tag===21 && Math.abs(x)>.145 && y>.60) lips[side]=Math.min(lips[side],y);
  }
  assert.equal(pads,724,key+' kneepad shells');
  assert(neck>1.305 && neck<1.35,key+' V binding: '+neck);
  assert(ease>.006 && ease<.019,key+' jersey must stand off the waist');
  for(const side of [0,1]){
    const {front,pit}=bindings[side];
    assert(front-pit>.020 && front-pit<.045,key+' curved armhole '+side);
    // Maximum airborne lift, including arm tension and residual drape.
    const rise=.064-.024+.28*.69*(.009+.039)+.003;
    assert(waistTop[side]>sideHem[side]+rise+.01,key+' exposed seam '+side);
  }
  const tri=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()], hit=new THREE.Vector3();
  for(const side of [-1,1]){
    const top=tops[+(side>0)];
    const ray=new THREE.Ray(new THREE.Vector3(),new THREE.Vector3(side,0,0));
    let belt=0, shirt=0, cuff=0;
    for(let i=0;i<index.count;i+=3) {
      const tag=aX.getX(index.array[i]);
      if(tag!==21 && (tag<28 || tag>30)) continue;
      for(let j=0;j<3;j++) {
        const v=index.array[i+j], q=tri[j].fromBufferAttribute(p,v), cut=rig.cutAt(q.y);
        q.x=q.x*cut.x+aDrape.getX(v);
        q.y+=aDrape.getY(v);
        q.z=q.z*cut.y+aDrape.getZ(v);
      }
      ray.origin.set(0,.95,0);
      if(ray.intersectTriangle(...tri,false,hit)){
        if(tag===21) belt=Math.max(belt,side*hit.x);
        else shirt=Math.max(shirt,side*hit.x);
      }
      ray.origin.set(0,top.y,top.z);
      if(tag===21 && ray.intersectTriangle(...tri,false,hit)) cuff=Math.max(cuff,side*hit.x);
    }
    assert(belt>0 && shirt>belt,key+' waist '+side+' gap '+(shirt-belt));
    // The thigh must extend into the cuff as well as fit inside it.
    assert(top.y-lips[+(side>0)]>.025,key+' short overlap at cuff '+side);
    assert(cuff>Math.abs(top.x)*rig.cutAt(top.y).x,key+' cuff '+side+' at '+top.y);
  }
}
// Replay and live shadows must follow the current pose even at the
// edge of the screen. Check every used vertex against the actual
// projected world sphere, including hair, fingertips and toes.
function checkProjection(rig,key) {
  const {geometry:g,boundingSphere:bound}=rig.shadow;
  assert(rig.shadow.frustumCulled && rig.contactShade.frustumCulled);
  assert.equal(rig.contactShade.boundingSphere,bound);
  assert(g.index.count<rig.gL.index.count);
  const p=g.attributes.position;
  assert.equal(p,rig.gL.attributes.position);
  const verts=new Set(g.index.array);
  const sun=rig.shadow.material.uniforms.uSun.value;
  const q=new THREE.Vector3(), B=rig.B, axis=new THREE.Vector3(0,1,0);
  for(const angle of [0,1.9,-2.7]){
    rig.hip.copy(rig.bind[0]).multiplyScalar(rig.scale);
    rig.root.set(3.7-2*angle,angle>0?.78:0,angle-5);
    rig.rootQ.setFromAxisAngle(axis,angle);
    rig.q[7].setFromAxisAngle(q.set(0,0,1),angle>0?1.38:-.87);
    rig.q[14].setFromAxisAngle(q,angle<0? -1.47:.96);
    rig.q[2].setFromAxisAngle(q.set(1,0,0),angle>0?-.21:.87);
    rig.fk();
    rig.sway(1/60);
    rig.upload();
    const attrs=rig.skin.geometry.attributes, face=rig.skin.boundingSphere;
    assert.equal(face,rig.lineF.boundingSphere);
    assert.equal(face,rig.over.boundingSphere);
    function skin(attrs,i) {
      const {x,y,z}=q.fromBufferAttribute(attrs.position,i);
      q.set(0,0,0);
      for(let k=4*i;k<4*i+4;k++){
        const w=attrs.aW.array[k]/255,b=attrs.aJ.array[k]*12;
        if(!w)continue;
        q.x+=w*(x*B[b]+y*B[b+1]+z*B[b+2]+B[b+3]);
        q.y+=w*(x*B[b+4]+y*B[b+5]+z*B[b+6]+B[b+7]);
        q.z+=w*(x*B[b+8]+y*B[b+9]+z*B[b+10]+B[b+11]);
      }
    }
    for(let i=0;i<attrs.position.count;i++){
      skin(attrs,i);
      if(!face.containsPoint(q))assert.fail(key+' face '+i+' outside '+face.center.toArray());
    }
    for(const v of verts) {
      assert(v<p.count);
      skin(g.attributes,v);
      q.addScaledVector(sun,-Math.max(0,q.y)/sun.y);
      q.y=.006;
      if(!bound.containsPoint(q))assert.fail(key+' shadow '+v+' at '+q.toArray()+' outside '+bound.center.toArray());
    }
  }
}
// Keep the print continuous when the front is raised at full depth.
for(const space of [-100,0,100]){
  const edit=lookOf('ace',{size:100,level:100,space,tension:-100,softness:100});
  const rig=new Character(model,edit,kit);
  for(const px of [110,1000])assert(frontSection(rig,px)>.012);
  rig.free();
}
for(const key of Object.keys(PLAYERS)){
  const player=lookOf(key);
  const rig=new Character(await loadModel(player.style),player,kit);
  const near=frontSection(rig,1000), far=frontSection(rig,110);
  checkShorts(rig,key);
  for(const side of [-1,1]){
    rig.hemFit.set(0,0,0,0);
    const low=rig.hemPoint(side,new THREE.Vector3());
    rig.hemFit.set(1,0,0,1);
    const high=rig.hemPoint(side,new THREE.Vector3());
    assert(high.y-low.y>.06 && low.x*side>0,key+' hem anchor');
  }
  rig.hemFit.set(0,0,0,0);
  assert(rig.layers[1][1].index.count > rig.layers[0][1].index.count,
    key+' missing close-up refinement');
  const rest=rig.restFit;
  const turn=rig.panelHeight();
  // The strap is still calibrated at the ribs. A larger graded cut
  // now settles progressively below that support, even while at rest.
  const grade=THREE.MathUtils.smoothstep(rig.depth,.040,.111);
  const shift=CONTOURS[player.contour||0][4]*(1-.27*.5);
  assert(Math.abs(rig.contourDrop-shift)<1e-8,key+' cut-specific turn');
  assert(rest-turn-shift>=.036+.015*grade-1e-8 && rest-turn-shift<=.036+.018*grade+1e-8,
    key+' support to front turn');
  const peak=rig.jerseyFront(.076,turn);
  // Run the same landing through every kit size. An unchanged cut
  // retains the old excursion. Large sizes must also settle completely.
  const base=.051+.365*player.chestDepth;
  const limit=.020+.014*(rig.depth-base)/.032;
  const rise=rest-(1.282-.18*base);
  assert(rise>.003 && rise<=.0085,key+' default band height');
  assert(Math.abs(rest+rig.band.z-(1.418-.18*base))<1e-8,key+' neckline moved');
  const y0=rig.wp[2].y;
  for(const fps of [20,60,120]){
    rig.updateFit(.25);
    let travel=0;
    for(let i=0;i<fps*2;i++){
      rig.wp[2].y=y0+rig.scale*Math.max(0,.72-3.6*i/fps);
      rig.updateFit(1/fps);
      travel=Math.max(travel,Math.abs(rig.fit.y-rest));
    }
    assert(travel>limit*.94 && travel<=limit+1e-8,key+' landing at '+fps);
    assert(rig.support.length()<.00001,key+' return at '+fps);
  }
  for (const x of [0,.022,.050,.076,.095,.134,.16]) {
    for (const y of [turn-.166,turn-.150,turn-.110,turn-.055,turn,rest,rest+.065,rest+.135]) {
      const d=rig.jerseyFront(x,y);
      assert(d>=0 && d<=rig.jerseyDepth(y)+1e-9);
      assert.equal(d,rig.jerseyFront(-x,y));
    }
  }
  // The knit returns more gradually beneath the print. Catch both a
  // hard cutoff at the old hem and inconsistent reach for the hands.
  const length=.166*(1+(CONTOURS[player.contour||0][3]-1)*(1-.27*.5));
  assert(Math.abs(rig.span.y-length)<1e-8,key+' lower seam length');
  for(const x of [.024,.076,.108]){
    let prev=rig.jerseyFront(x,turn);
    for(let mm=1;mm<=Math.ceil(length*1000);mm++){
      const y=turn-mm*.001, z=rig.jerseyFront(x,y);
      assert(z>=0 && z<=prev+1e-9 && z<=rig.jerseyDepth(y)+1e-9,key+' discontinuous front panel');
      assert(prev-z<.002,key+' sharp fold');
      prev=z;
    }
    assert(prev<1e-9,key+' panel detached at waist');
  }
  assert(rig.jerseyFront(.076,turn-.146)>0,key+' short fabric return');
  // A moving support must translate the cap once, without moving the
  // print across its surface or changing the bind-space profile.
  rig.support.set(.018,-.002);
  rig.fit.y=rest+.008;
  assert.equal(rig.jerseyFront(.076,turn),peak);
  assert(rig.jerseyDepth(turn+.018)>=peak);
  assert.equal(rig.jerseyFront(.076,1.41),0);
  // The squared outer radius follows the same curve as the shader.
  assert(rig.panelDepth(.04)>.97*rig.fit.x);
  assert(rig.panelDepth(.5)>.48*rig.fit.x);
  assert(rig.panelDepth(.5,.5)<rig.panelDepth(.5));
  assert.equal(rig.panelDepth(1),0);
  assert(Math.min(near,far)>.012, key+' front panel lost its outer curve');
  assert(Math.abs(near-far)<.002, key+' front panel popped across LOD');
  if(rig.court)checkProjection(rig,key);
  rig.free();
}
// A single-shoulder load should separate the panels without displacing
// the collar or leaving an offset when the player goes still.
const axis=new THREE.Vector3(0,0,1), q0=c.wq[2].clone();
for (const fps of [20,30,60,120]) {
  const dt=1/fps;
  let maxSplit=0;
  for (let i=0;i<fps*2;i++){
    c.wq[2].setFromAxisAngle(axis,Math.min(1,i*dt/.15)*.67);
    c.updateFit(dt);
    const {x,y}=c.support;
    assert(Math.max(Math.abs(x),Math.abs(y))<=.028401);
    assert(Math.abs(x+y)<.0001);
    maxSplit=Math.max(maxSplit,Math.abs(x-y));
  }
  assert(maxSplit>.005 && maxSplit<.025);
  assert(c.support.length()<.00001);
  c.wq[2].copy(q0);
  c.updateFit(.25);
  assert.equal(c.support.length(),0);
}
// A quick lateral step, a stop, a turn, and a camera cut.
const x0=c.wp[2].x, yaw=new THREE.Vector3(0,1,0);
for(const fps of [20,30,60,120]){
  let lag=0, follow=0, turn=0;
  const dt=1/fps;
  for(let i=1;i<=fps*2;i++){
    c.wp[2].x=x0+Math.min(i*dt,.25)*1.4*c.scale;
    c.updateFit(dt);
    const shift=c.u.uDrift.value;
    assert(Math.abs(shift)<=.013401);
    if(i*dt<.20)lag=Math.min(lag,shift);
    if(i*dt>.25)follow=Math.max(follow,shift);
  }
  assert(lag<-.002 && follow>.002);
  assert(Math.abs(c.u.uDrift.value)<1e-6);
  for(let i=0;i<fps;i++){
    c.wq[2].setFromAxisAngle(yaw,.68*Math.min(i*dt/.14,1));
    c.updateFit(dt);
    turn=Math.max(turn,Math.abs(c.u.uDrift.value));
  }
  assert(turn>.001);
  c.wp[2].x=x0+2*c.scale;
  c.updateFit(dt);
  assert.equal(c.u.uDrift.value,0);
  c.wp[2].x=x0;
  c.wq[2].copy(q0);
  c.updateFit(.25);
}
const rep = new Replay(new Map([[{ s: 1 }, c]]));
const clothX = c.cloth.x;
c.tug.set(.7, 0);
c.seat.set(.012,-.010,.005,.001);
c.hemFit.set(.49,-1,0,0);
const finger = c.u.uFg.value[0];
finger.x = .2;
const far = { x: 8, y: 2, z: 1 };
c.support.set(.012,-.008);
c.u.uDrift.value=.008;
c.u.uDraft.value.set(.2,-.9,.6,.4);
c.u.uBangs.value.set(.01,-.01,.02,0);
c.u.uHairLift.value=.2;
c.u.uSw.value[2].set(.011,.02,-.04);
c.face.live={MTH_A:[.2,.1]}; c.fu.uMO.value=.2; c.fu.uLook.value.set(.1,.18);
c.u.uSweat.value.set(.7,.4,1); c.u.uBreath.value=.8;
c.volume.field[3]=.012;
c.volume.field[23]=-.008;
rep.record(0, { ...far, contact: true, normal:{x:0,y:1,z:0}, impact:'set' });
c.volume.field[3]=-.004;
c.volume.field[23]=.002;
c.u.uSweat.value.set(.9,.6,3); c.u.uBreath.value=-.4;
c.u.uDraft.value.set(-.3,.2,.3,.5);
c.u.uBangs.value.set(-.01,.02,0,.01);
c.u.uHairLift.value=.8;
c.u.uSw.value[2].set(-.011,0,.02);
c.support.set(-.006,.004);
c.u.uDrift.value=-.002;
finger.x = .8;
c.tug.set(0, -.9);
c.seat.set(-.008,.012,.007,-.005);
c.hemFit.set(0,-1,1,0);
c.cloth.set(.7, 1.2, 1.1);
c.face.live={MTH_A:[.8,.7]}; c.fu.uMO.value=.8; c.fu.uLook.value.set(.2,.02);
rep.record(.1, far);
assert.equal(rep.f[0].tug[0].x, .7);
assert.equal(rep.f[1].tug[0].y, -.9);
assert.equal(rep.f[0].cloth[0].x, clothX);
assert.deepEqual(rep.f[1].cloth[0], c.cloth);
for (let i = 2; i < 12; i++) rep.record(i / 10, {});
assert(rep.start(rep.keys[0], .4, 'stuff', 1));
rep.t = .05;
const ball = {};
assert(rep.update(0, new THREE.PerspectiveCamera(), ball));
assert.equal(finger.x, .5);
assert(c.u.uSeat.value.clone().sub(new THREE.Vector4(.002,.001,.006,-.002)).length()<1e-7);
assert.deepEqual(c.u.uHem.value.toArray(),[.245,-1,.5,0]);
assert.equal(c.fu.uMO.value,.5);
assert(Math.abs(c.fu.uLook.value.y-.1)<1e-6);
assert.equal(c.face.live.MTH_A[0],.8);
assert(c.u.uSw.value[2].distanceTo(new THREE.Vector3(0,.01,-.01))<1e-7);
assert(Math.abs(c.u.uBangs.value.z-.01)<1e-7);
assert(c.u.uDraft.value.clone().sub(new THREE.Vector4(-.05,-.35,.45,.45)).length()<1e-7);
assert(Math.abs(c.u.uHairLift.value-.5)<1e-7);
assert(c.support.distanceTo(new THREE.Vector2(.003,-.002))<1e-7);
assert(Math.abs(c.volume.field[3]-.004)<1e-7);
assert(Math.abs(c.volume.field[23]+.003)<1e-7);
assert(Math.abs(c.u.uDrift.value-.003)<1e-7);
assert(ball.contact);
assert.equal(ball.impact,'set');
assert.equal(ball.normal.y,1);
assert(c.u.uSweat.value.distanceTo(new THREE.Vector3(.8,.5,2))<1e-7);
assert(Math.abs(c.u.uBreath.value-.2)<1e-7);
assert.equal(ball.x, far.x);
// A running stride loads opposite sides. A jump loads both sides
// together. A replay pause or a reset must never inject an impulse.
for (const fps of [20,30,60,120]) {
  const rig=new Character(model,look,kit), dt=1/fps;
  const b=rig.u.uSeat.value;
  let split=0, stop=0, drop=0, returnUp=0;
  for(let i=0;i<=fps*3;i++) {
    const t=i*dt, u=t-1;
    rig.wp[0].set(2*Math.min(t,.5),1+Math.max(0,5*u*(.8-u)),0);
    rig.wp[21].y=t<.55?.10*Math.sin(36*t):0;
    rig.wp[25].y=-rig.wp[21].y;
    rig.seatSway(dt);
    assert(Math.max(Math.abs(b.x),Math.abs(b.y))<=.01901);
    assert(Math.abs(b.z)<=.00901 && Math.abs(b.w)<=.00701);
    if(t<.5) split=Math.max(split,Math.abs(b.x-b.y));
    if(t>.5 && t<.75) stop=Math.max(stop,b.z);
    if(t>1.8 && t<2) drop=Math.max(drop,-b.x);
    if(t>1.94 && t<2.25) returnUp=Math.max(returnUp,b.x);
    if(i===fps*2) {
      const held=b.clone();
      rig.seatSway(0);
      assert(b.equals(held));
    }
  }
  assert(split>.001 && stop>.004 && drop>.008 && returnUp>.003);
  assert(b.length()<.00001);
  rig.wp[0].x+=2;
  rig.seatSway(dt);
  assert.equal(b.lengthSq(),0);
  rig.free();
}
// Brake, turn the head, then jump and land. Long bangs lag behind
// the short ones and both return to rest, even across a camera reset.
for (const fps of [20,30,60,120]) {
  const rig=new Character(model,look,kit);
  const b=rig.u.uBangs.value;
  const maxima=[0,0,0,0];
  for(let i=0;i<=3*fps;i++) {
    const t=i/fps, jump=Math.max(0,t-1);
    rig.wp[5].set(3*Math.min(t,.35),1.5+Math.max(0,5*jump*(.8-jump)),0);
    rig.wq[5].setFromAxisAngle(new THREE.Vector3(0,1,0),Math.min(1,Math.max(0,(t-.65)*6)));
    rig.fringeSway(1/fps);
    assert(Math.hypot(b.x,b.y)<=.018001 && Math.hypot(b.z,b.w)<=.029001);
    const phase=t<.65?0:t<1?1:t<1.8?2:3;
    if (t>.35) maxima[phase]=Math.max(maxima[phase],Math.hypot(b.x-b.z,b.y-b.w));
  }
  assert(maxima.every(m=>m>.001),[fps,...maxima]);
  assert(b.length()<.00001);
  // Simulate a tiny alternating IK correction before a frozen contact.
  // Numerical motion should not cause visible tip flutter.
  for(let i=0;i<fps;i++) {
    rig.wp[5].x+=(i%2 ? -1 : 1)*.001;
    rig.fringeSway(1/fps);
    assert(b.length()<.0006);
  }
  const held=b.clone();
  rig.fringeSway(0);
  assert(b.equals(held));
  rig.wp[5].x+=2;
  rig.fringeSway(1/fps);
  assert.equal(b.lengthSq(),0);
}
// Sample both wrists at game and high-refresh rates. Closed fists stay
// still when idle animation, mirrored signs and clip curls are present.
for (const start of ['five', 'open']) for (const fps of [20, 30, 60, 120]) {
  const dt=1/fps, player={key:'ace',d:PLAYERS.ace,act:{k:'joy'},s:1};
  const rig=new Character(model,look,kit);
  rig.hip.copy(rig.bind[0]).multiplyScalar(rig.scale);
  const anim=new Animator(rig,player);
  anim.S={};
  const replay=new Replay(new Map([[player,rig]])), joints=rig.u.uFg.value;
  const expected=Array.from({length:5},()=>new THREE.Vector4());
  const thumb=[0,0];
  const check=(side, phase, from)=>{
    rollFist(from,phase,expected,0,thumb);
    for(let i=0;i<5;i++) {
      const joint=expected[i];
      if(i<4)joint.w=LAST(joint.y);
      assert(joints[side*5+i].clone().sub(joint).length()<1e-5);
    }
    const rot=new THREE.Vector4(...root(thumb[0],thumb[1],expected[4].z),0);
    assert(joints[10+side].clone().sub(rot).length()<1e-5);
  };
  for(let frame=0;frame<=fps;frame++) {
    const t=frame*dt;
    rig.fk();
    const closed=t>=.25 && t<.65;
    for(const side of [1,-1]) {
      const sign=closed?(side===1?'fist':1.35):t<.25?start:'flat';
      anim.setHand(side,new THREE.Vector3(side,0,0),new THREE.Vector3(0,-1,0),1,sign);
    }
    anim.fingers(dt,t);
    rig.upload();
    if (t>(start==='five' ? .43 : .56) && t<.64) for(const side of [0,1])check(side,1,HANDS[start]);
    replay.record(t,far);
  }
  assert(replay.start(player,.5,'stuff',1));
  for(const t of [.315,.719]) {
    const [a,b,u]=replay.sample(t);
    const phase=THREE.MathUtils.lerp(a.fists[0][0].phase,b.fists[0][0].phase,u);
    assert(phase>0 && phase<1);
    replay.t=t;
    assert(replay.update(0,new THREE.PerspectiveCamera(),{}));
    for(const side of [0,1])check(side,phase,t<.5?HANDS[start]:HANDS.flat);
  }
  rig.free();
}
// Interpolating two clear samples can put a ball inside a forearm.
const middle = c.wp[8].clone().lerp(c.wp[9], .5);
Object.assign(rep.f[0], middle);
Object.assign(rep.f[1], middle);
rep.f[0].z -= .3;
rep.f[1].z += .3;
assert(rep.update(0, new THREE.PerspectiveCamera(), ball));
assert(middle.distanceTo(ball) >= .105 + .034 * c.scale);
assert(rep.rigs[0].wp[9].distanceTo(c.wp[9]) < .00001);
// Opposing blockers can hold the ball between two nearly parallel arms.
const arm = x => {
  const wp = Array.from({ length: 28 }, () => new THREE.Vector3(x, 1, -1));
  wp[8].z = -.2;
  wp[9].z = .2;
  return { wp, scale: 1, handPieces: () => ({ a: [] }) };
};
const trapped = Object.freeze({ x: 0, y: 1, z: 0 });
const out = displayBall(trapped, [arm(-.09), arm(.09)]);
for (const x of [-.09, .09]) assert(Math.hypot(out.x - x, out.y - 1) >= .139);
assert(out.contact);
console.log('Jersey triangles, both cuffs, waist, LOD, visibility and replay OK');
