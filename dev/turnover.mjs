// node dev/turnover.mjs — the previous point must still be visible
// as the next server steps in. Never fade over a toss or a live ball.
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from '../js/vendor/three.module.min.js';
import {Director} from '../js/camera.js';
import {Match} from '../js/sim.js';

for(const side of [0,1])for(const last of ['point','timeout','intro','set']){
  const m=new Match({human:0,seed:123});
  const c=new PerspectiveCamera(55,.45,.03,110);
  const old=new Vector3(-3,1.4,5);
  let n=0;
  const fx={onCourt:true,scene:{},panels:[],keepPicture(scene,cam,duration){
    n++;
    assert.equal(scene,fx.scene);
    assert.equal(cam,c);
    assert(c.position.equals(old));
    assert(duration>0 && duration<.31);
  }};
  const d=new Director(c,m,fx,new Map());
  const next=side?'serveThem':'serveUs';
  m.state=last;
  c.position.copy(old);
  d.keep();
  m.state='preServe';m.rally++;
  const go=()=>d.shot(next,{p:m.server});
  go();go();
  const expected=Number(last==='point'||last==='timeout');
  assert.equal(n,expected,'wrong transition from '+last);
  m.state='toss';d.keep();go();
  d.shot('rally');
  assert.equal(n,expected,'fade during the serve');
  m.state='point';d.keep();
  m.rally++;m.state='preServe';m.opt.drill='serve';go();
  assert.equal(n,expected,'practice changed');
}
console.log('Both sides retained the last end-of-point / timeout image exactly once');
