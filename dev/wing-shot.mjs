// node dev/wing-shot.mjs
// Keep the setter and the drawn wing in the same shot in portrait or landscape.
// A late switch must work by steering alone, without changing the rally.
import {strict as assert} from 'node:assert';
import {PerspectiveCamera, Vector3} from '../js/vendor/three.module.min.js';
import {Director} from '../js/camera.js';
import {projectLens} from '../js/lens.js';
const V=(...v)=>new Vector3(...v);
let ticks=0,pan=0,overshoot=0,handovers=0,first=0,cut=0,off=0,footCuts=0;
for(const aspect of [.375,.4,412/915,9/16,.8,1.55,16/9,915/412,2.45])for(const fps of [20,30,60])for(const sign of [-1,1]){
  for(const [kind,start,receiver,setter,short,change,depth=6.75]of [
    ['high',4.93,1.55,1.61,0,0],['deep',4.46,-2.4,-1,1,0],['outside',3.6,-3.5,-1,0,0],
    ['high',3.68,-2.5,-.65,1,1],['switch',2.02,-.5,-.11,0,2],['pipe',.81,1,1,0,0],
    ['deep-switch',4.45,-1.35,-.84,0,2],['far',4.72,1.21,-2.22,0,0],
    ['turn',4.21,-2.2,-.3,0,1],
    ['pipe',.71,-1.56,-1.38,1,3,6.04],['pipe',.67,1,-.9,0,3,6.69],
    ['pipe',.46,-1.1,.6,0,0,5.98],['pipe',.89,-2.2,0,0,0,6.24],['pipe',1.72,-1.,1.68,1,0,7.10]
  ]){
    const cam=new PerspectiveCamera(67,aspect,.08,90);
    const dt=1/fps, time=short?1.01:1.42, base=sign<0?'L':'R';
    const lane=kind==='pipe'?'P':base;
    const deep=kind==='deep-switch', turn=kind==='turn';
    const x=sign*start, z=kind==='pipe'?depth:deep?3.99:kind==='far'?3.78:3.26;
    const hitter={x,z,d:{lefty:false},on:true,act:{k:'hit',run:false},team:0,s:1};
    const other={x:-sign*3.71,z:3.26,team:0,s:1};
    const setterP={x:setter*sign,z:deep?3.72:1.5,on:true,team:0,s:1};
    const foot=V(), p=V(x,.96,z),head=V(x,1.66,z), target=V(setter*sign,1.97,deep?3.72:1.35);
    const body=Array.from({length:8},(_,j)=>j===5?head:p);
    const alt=V(change===2? -sign*.9:other.x,.94,change===2?6.7:other.z);
    const release=V(sign*Math.max(.6,start-.79),2.92,z-1.47);
    const ball=V(receiver*sign,1.13,4.56);
    const rigs=new Map([[hitter,{wp:body}],[other,{wp:[alt]}],[setterP,{wp:[V(target.x,.9,target.z)]}]]);
    const pl={S:setterP, i:0,choice:null,suggested:change?'other':lane,ts:time,tgt:target,
      opt:{[lane]:{p:hitter,ok:true},other:{p:other,ok:true}}};
    if(deep || turn) {
      const opposite=sign<0?'R':'L';
      const quick={x:sign*.64,z:1.37,team:0,s:1};
      rigs.set(quick,{wp:[V(quick.x,.92,quick.z)]});
      alt.set(deep ? -sign*2.57 : -sign*3.71,.94,3.06);
      pl.opt[opposite]=pl.opt.other;
      pl.opt.Q={p:quick,ok:true};
      pl.suggested=deep?'Q':opposite;
    }
    if(change===3){
      // The middle runs a quick and the stick redirects to the pipe
      // at the very last instant, with the rear shoe trailing the hips.
      const middle={x:.36*sign,z:1.44,team:0,s:1};
      rigs.set(middle,{wp:[V(middle.x,.97,middle.z)]});
      pl.opt.Q={p:middle,ok:true};
      pl.suggested='Q';
    }
    const m={t:0,rt:0,human:0,rally:2,opt:{},state:'pass',ball,setPlan:pl,beat:{kind:'set',who:setterP}};
    const d=new Director(cam,m,{},rigs);
    d.sideOfPlay={rally:2,team:0}
    const f=Math.min(80,62+Math.max(0,.53-aspect)*42)
    cam.fov=f;cam.position.set(receiver*sign*.5,4.11,11.95);
    cam.lookAt(ball);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    d.track={eye:cam.position.clone(),q:cam.quaternion.clone(),f};
    d.name='set';
    const tall=Math.min(1,Math.max(0,(1.45-aspect)/.95));
    let previous=cam.quaternion.clone(), last=cam.fov, firstFrame=true;
    const label=[kind,z,fps,aspect.toFixed(3),sign,change?'switch':'stay'].join(' ');
    for(let k=0;k<=(time+.82)*fps;k++){
      const t=m.t=k*dt,u=t/time,motion=Math.min(1,Math.max(0,(t-time)/.82));
      m.rt=t;const v=Math.sin(Math.PI*u);
      if(t<time){
        if(t>time-(deep||change===3?.009:change===1?.138:.058))pl.steering=lane;
        if(t>time-(deep||change===3?.008:.04))pl.choice=lane;
        ball.set(receiver*sign*(1-u)+target.x*u,1.13+.84*u+v*2,4.56*(1-u)+target.z*u);
      }else{
        if(!m.hit){
          pl.choice=lane;m.state='set';m.hit={p:hitter,pc:release,opt:lane,th:time+1.15,tj:time+.82};
          m.blk={list:[{x:release.x,on:true},{x:release.x+.7,on:true}]};
          m.beat={kind:'jump',who:hitter,ideal:time+.81};d.name='hitter';hitter.act.run=true;
        }
        const f=(t-time)/1.15;
        ball.copy(target).lerp(release,f);ball.y+=2.05*Math.sin(f*Math.PI);
        p.set(x+motion*motion*(release.x-x),.94,z-1.29*motion*motion);
        head.copy(p);head.y+=.7;
        hitter.x=p.x; hitter.z=p.z;
      }
      d.mark=d.cueMark();
      d.broadcast(dt,tall,ball);
      cam.updateProjectionMatrix();cam.updateMatrixWorld();
      const eye=projectLens(head.clone().project(cam),cam);
      const sphere=projectLens(ball.clone().project(cam),cam);
      const dp=previous.angleTo(cam.quaternion)*fps;
      previous.copy(cam.quaternion);
      const changeF=Math.abs(cam.fov-last)*fps;last=cam.fov;
      if(t<.21)continue;
      assert(Math.abs(cam.matrixWorld.elements[1])<1e-6,'roll '+label);
      assert(dp<2.361,'pan '+label+' '+dp);
      if(changeF>37.1)overshoot++;
      if(Math.max(Math.abs(sphere.x),Math.abs(sphere.y))>.973)off++;
      pan=Math.max(pan,dp);
      ticks++;
      if(!m.hit)continue;
      // The rear heel can trail the hips by a quarter metre on the plant.
      // Track it in the same distorted frustum as the timing ring.
      foot.copy(p).setY(.06);
      foot.z+=change===3?.42:.25;
      if(projectLens(foot.project(cam),cam).y<-.954)footCuts++;
      if(firstFrame){
        firstFrame=false;
        handovers++;
        if((!change||deep||turn) && Math.abs(eye.x)>.9)first++;
      }
      if(t-time>(change ? .465 : .092) && Math.abs(eye.x)>.89)cut++;
    }
  }
}
assert.equal(handovers,756);
assert.equal(footCuts,0,'cut the plant below the frame');
assert.equal(first,0,'lost the first stride on a signalled set');
assert.equal(cut,0,'lost the run-up after the hand-off');
assert.equal(off,0,'lost the ball');
assert.equal(overshoot,0,'abrupt zoom');
console.log('Clean approaches',handovers,'frames',ticks,'maximum pan (rad/s)',pan.toFixed(3));
