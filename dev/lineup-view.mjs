import assert from 'node:assert/strict';
import {Director} from '../js/camera.js';
import {Match} from '../js/sim.js';
import {NET} from '../js/config.js';
import {PerspectiveCamera,Vector3} from '../js/vendor/three.module.min.js';
// The two rows keep looking across the tape. Follow the full crane turn,
// then check the head of the announced player during each hold.
for(const fps of [20,30,60,120]) for(const aspect of [.45,.5625,1.78]){
  const c=new PerspectiveCamera(50,aspect,.08,150);
  const m=new Match({seed:915,human:0,away:'iron'});
  m.state='intro';
  const d=new Director(c,m,{shake:0},new Map());
  const n=7,T=n*.82,z=5.4;
  d.shot('line',{n,T,x0:-3.6,dx:1.2,z});
  const found=new Set();
  let seenAway=false;
  for(let i=0;i<fps*12;i++){
    d.arrival();
    m.t=m.rt=i/fps;
    const q=c.quaternion.clone();
    d.update(1/fps,1/fps,m.ball);
    if(i) assert(q.angleTo(c.quaternion)*fps<3.1,'abrupt turn');
    if(d.t<0){
      if(c.position.z<1.4 && c.getWorldDirection(new Vector3()).z<-.7) seenAway=true;
      continue;
    }
    if(d.t>T)break;
    assert(c.position.z>0 && c.position.z<z && c.position.y<NET);
    const u=d.t*n/T,j=Math.min(n-1,Math.floor(u)),f=u-j;
    if(f>.15 && f<.79){
      const head=new Vector3(-3.6+j*1.2,1.68,z).project(c);
      assert(Math.abs(head.x)<.66 && Math.abs(head.y)<.81 && head.z<1);
      found.add(j);
    }
  }
  assert(seenAway && found.size===n);
}
console.log('Opening turn and 7 introductions in frame, portrait and landscape, 20–120 Hz');
