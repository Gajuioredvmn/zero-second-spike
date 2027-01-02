// Use one material point on the high-detail knit in both the viewer and
// the regression tests. Measure before bone transforms, in model metres.
import {Vector3} from '../js/vendor/three.module.min.js';
import {clothPoint,Surface} from './cloth-surface.mjs';
import {StudioPose} from '../js/studio-view.js';

export const FPS=60, LAST=168;
// The studio hop has a fixed clock. Pick the measured minimum and the
// first recovery crest separately for each garment, never a fixed pose.
export function landingFrames(samples,hz=FPS){
  function peak(start,end,sign){
    let i=Math.ceil(start*hz);
    for(let j=i+1;j<end*hz;j++)if(sign*samples[j]>sign*samples[i])i=j;
    return i;
  }
  return {dip:peak(1.12,1.43,-1),rebound:peak(1.43,1.73,1)};
}
export function panelProbe(c){
  const A=c.layers[1][1].attributes,P=A.position;
  const panel=new Surface(c).ids.filter(i=>A.aX.getX(i)===28 && P.getZ(i)>.060 &&
    P.getX(i)>.035 && P.getX(i)<.125 && P.getY(i)>1.12 && P.getY(i)<1.38);
  const pre=new Vector3(),post=new Vector3();
  const read=i=>clothPoint(c,i,post,A,pre);
  function nearest(x,y){
    let best=Infinity,ref;
    for(let i=0;i<P.count;i++){
      if(A.aX.getX(i)!==28 || P.getZ(i)<=.060)continue;
      const err=(P.getY(i)-y)**2+(P.getX(i)-x)**2;
      if(err<best){best=err;ref=i}
    }
    if(ref===undefined)throw new Error('Missing jersey panel');
    return ref;
  }
  const ref=nearest(.07,1.25);
  const left=nearest(.105,1.225),right=nearest(-.105,1.225);
  return {
    point:()=>read(ref),
    // Two fixed material points. A whole-panel translation cancels out.
    width:()=>read(left).x-read(right).x,
    front:()=>panel.reduce((z,i)=>Math.max(z,read(i).z),-Infinity)
  };
}
export function settle(c,key,move='hop'){
  const actor=new StudioPose(c,key);
  for(let i=0;i<91;i++)actor.step(1/FPS);
  actor.play(move);
  return actor;
}
