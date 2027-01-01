// Use one material point on the high-detail knit in both the viewer and
// the regression tests. Measure before bone transforms, in model metres.
import {Vector3} from '../js/vendor/three.module.min.js';
import {clothPoint,Surface} from './cloth-surface.mjs';
import {StudioPose} from '../js/studio-view.js';

export const FPS=60, LAST=168;
export function panelProbe(c){
  const A=c.layers[1][1].attributes,P=A.position;
  const panel=new Surface(c).ids.filter(i=>A.aX.getX(i)===28 && P.getZ(i)>.060 &&
    P.getX(i)>.035 && P.getX(i)<.125 && P.getY(i)>1.12 && P.getY(i)<1.38);
  const pre=new Vector3(),post=new Vector3();
  const read=i=>clothPoint(c,i,post,A,pre);
  let best=Infinity,ref;
  for(const i of panel){
    const err=(P.getY(i)-1.25)**2+(P.getX(i)-.07)**2;
    if(err<best){best=err;ref=i}
  }
  if(ref===undefined)throw new Error('Missing jersey panel');
  return {
    point:()=>read(ref),
    front:()=>panel.reduce((z,i)=>Math.max(z,read(i).z),-Infinity)
  };
}
export function settle(c,key){
  const actor=new StudioPose(c,key);
  for(let i=0;i<91;i++)actor.step(1/FPS);
  actor.play('hop');
  return actor;
}
