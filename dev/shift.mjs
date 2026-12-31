// Exercise the final skinned shirt, with the breathing and contact passes
// enabled. Compare the normal-speed studio preview against the motion study.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Texture,TextureLoader,Vector3} from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {loadMotion} from '../js/motion.js';
import {dress,fresh} from '../js/career.js';
import {lookOf,PLAYERS} from '../js/looks.js';
import {StudioPose,SHIFT_LOOP} from '../js/studio-view.js';
import {clothPoint} from './cloth-surface.mjs';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
TextureLoader.prototype.load=(_,done)=>done(new Texture());
await loadMotion();
dress({...fresh(),no:10,style:2,build:1,h:174,sculpt:{size:100,level:100,tension:-100,softness:100}});
const look=lookOf('me'),model=await loadModel(look.style);
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const V=(...args)=>new Vector3(...args);

// One continuous 24 Hz trace of grid motion relative to the torso,
// in tenths of a pixel on the 168px guide. Only the constant offset
// is removed. No time shift or rescaling per section. Test data only.
const track=[
  [-34,-32,-32,-35,-37,-37,-30,-10,6,31,43,49,43,22,-4,-21,-38,-47,-47,-27,-6,27,49,79,
   104,113,116,99,76,31,-15,-43,-69,-87,-86,-71,-38,-14,-2,21,60,74,84,82,64,44,10,-23,
   -40,-50,-43,-14,11,37,72,86,76,39,12,-22,-35,-38,-28,-18,-7,-6,-8,-17,-28,-33,-36,-36,
   -33,-23,-17,-5,4,8,11,14,16,18,18,17,14,11,-4,-22,-37,-59,-71,-83,-86,-87,-80,-67,
   -54,-42,-30,-19,-12,-5,3,7,9,9,11,13,15,16,16,13,7,-3,-17,-39,-55,-59,-55,-38,
   -15,4,18,24,26,23,15,1,-15,-24,-29,-24,-6,17,39,66,74,76,70,62,53,43,34,19,
   -2,-25,-53,-73,-82,-82,-68,-37,-2,26,51,75,95,98,92,81,68,57,46,34,18,-4,-32,-58,
   -79,-89,-90,-81,-59,-24,8,34,58,70,75,72,63,52,43,36,29,21,7,-14,-37,-60,-75,-69,
   -45,-15,5,17,20,14,6,-2,-8,-11,-12,-12,-11,-9,-7,-4,-3,-3,-3,-3,-4,-4,-5,-6,
   -6,-6,-6,-6],
  [-20,-18,-16,-13,-13,-16,-26,-39,-46,-50,-46,-38,-16,10,33,44,49,48,32,3,-18,-47,-59,-71,
   -69,-64,-54,-34,-19,2,19,28,32,30,5,-15,-43,-58,-65,-73,-73,-65,-50,-35,-12,4,22,33,
   34,26,1,-31,-49,-61,-70,-71,-58,-39,-27,-10,-4,-3,-5,-7,-11,-15,-21,-31,-40,-41,-32,-5,
   18,47,55,48,20,-1,-21,-43,-49,-50,-37,-20,3,15,63,84,86,63,40,1,-23,-34,-60,-59,
   -41,-19,12,44,63,73,64,40,14,-15,-34,-45,-42,-27,-2,21,48,72,77,61,34,5,-24,-33,
   -30,-18,-5,3,7,8,5,-3,-12,-18,-16,-5,15,31,35,33,23,8,-9,-16,-8,9,28,46,
   58,52,34,11,-11,-33,-42,-35,-11,14,37,56,63,50,29,9,-10,-11,1,26,54,68,69,56,
   34,8,-20,-35,-40,-28,-5,20,43,52,49,39,21,1,-12,-18,-8,16,40,58,59,47,22,-2,
   -15,-21,-19,-14,-7,-2,1,4,5,4,4,3,2,1,1,1,2,2,3,3,3,3,3,3,
   3,3,3,3],
];
// [first frame, end (exclusive), axis, min frame, max frame, peak to peak].
const phases=[
  [0,62,0,33,26,20.236],
  [63,118,1,94,88,14.552],
  [119,195,0,170,157,18.893],
  [195,220,0,202,196,3.220]
];

// The guide uses the average motion of five markers near the collar,
// shoulder and waist. Fixed bones give a baseline independent of the cloth.
const marks=[[4,0,1.445,.03],[3,.13,1.383,.006],[2,0,1.354,.088],
  [1,-.044,1.096,.065],[1,.082,1.102,.047]];
function surface(c){
  const attr=c.layers[1][1].attributes,{aX,position:p}=attr,patch=[];
  for(let i=0;i<p.count;i++){
    if(aX.getX(i)===28 && p.getZ(i)>.04 && Math.abs(p.getX(i)-c.volume.x)<.013 &&
      Math.abs(p.getY(i)-c.restFit)<.013)patch.push(i);
  }
  assert(patch.length>=3);
  const v=V(),point=V();
  return ()=>{
    point.setScalar(0);
    for(const i of patch)point.add(clothPoint(c,i,v,attr));
    point.divideScalar(patch.length*c.scale);
    for(const [j,x,y,z] of marks){
      v.set(x,y,z).sub(c.bind[j]).applyQuaternion(c.wq[j]).addScaledVector(c.wp[j],1/c.scale);
      point.addScaledVector(v,-1/marks.length);
    }
    return [point.x/.0048,-point.y/.0048];
  };
}
function traceAt(hz){
  const c=new Character(model,look,kit,{height:PLAYERS.me.h}),measure=surface(c);
  const preview=new StudioPose(c,'me'),dt=1/hz;
  for(let i=0;i<Math.ceil(.4*hz);i++)preview.step(dt);
  preview.play('shift');
  const frames=[measure()];
  for(let i=0;i<Math.ceil((SHIFT_LOOP+.15)*hz);i++){
    preview.step(dt);frames.push(measure());
  }
  c.free();
  return (n,d)=>{
    const pos=hz*(.55+n/24),j=Math.floor(pos);
    return frames[j][d]+(pos-j)*(frames[j+1][d]-frames[j][d]);
  };
}
const mean=a=>a.reduce((sum,x)=>sum+x,0)/a.length;
for(const hz of [24,30,60,120]){
  const at=traceAt(hz);
  const paths=track.map((ref,axis)=>ref.map((_,n)=>at(n,axis)));
  const errors=paths.map((path,axis)=>{
    const offset=mean(path);
    const error=path.map((p,n)=>p-offset-track[axis][n]/10);
    const rms=Math.sqrt(mean(error.map(x=>x*x)));
    assert(rms<(hz===60?.35:.72),hz+' Hz axis '+axis+' path error '+rms);
    return rms.toFixed(2);
  });
  const spans=[];
  for(const [start,end,axis,low,high,span] of phases){
    const path=paths[axis].slice(start,end);
    const min=Math.min(...path),max=Math.max(...path);
    const label=hz+' Hz, frame '+start;
    // Quantisation of 24 Hz frames allows one sample of timing error.
    const tolerance=hz===60?0:1;
    assert(Math.abs(start+path.indexOf(min)-low)<=tolerance,label+' early/late trough');
    assert(Math.abs(start+path.indexOf(max)-high)<=tolerance,label+' early/late crest');
    assert(Math.abs(max-min-span)<span*(hz===60?.015:.055),label+' travel '+(max-min));
    spans.push((max-min).toFixed(2));
  }
  console.log(hz+' Hz · x/y RMS in px',...errors,'· lateral, vertical, diagonal, settling spans',...spans);
}
