// A reaction uses the same bones and timing as Film.mourn, without
// touching the player's save, history or simulation RNG.
import * as THREE from '../js/vendor/three.module.min.js';
import {Match, Player} from '../js/sim.js';
import {Replay} from '../js/replay.js';
import {animator} from './kit-motion.js';
import {dance} from '../js/mistakes.js';

class Take extends Replay {
  orbitView(){}
  show(t,cam) {
    this.t=THREE.MathUtils.clamp(t,0,this.f.at(-1).t);
    this.update(0,cam,this.output);
    return this.sample(this.t);
  }
  dispose(){
    for(const c of this.ch){this.scene.remove(c.group);c.free();}
    this.clear();
  }
}
export async function recital(key,id,reason,make,tick=()=>{}){
  const m=new Match({away:'iron',seed:7,human:0,target:11});
  const p=new Player(key,0,'OH'), c=make(p);
  const take=new Take(new Map([[p,c]]),3);
  take.scene=new THREE.Group();
  take.scene.add(c.group);
  take.mode='loss';take.end=Infinity;take.rt=0;take.tc=0;take.output={};
  try{
    Object.assign(m,{t:2,stT:2,rt:0,state:'point',lastWin:1,players:[p],loss:{p,reason},pairs:null});
    m.teams[0].rot[0]=p;
    Object.assign(m.ball,{held:null,free:true,x:3,y:.105,z:6});
    Object.assign(p,{x:0,z:4.5,yaw:Math.PI,on:true,err_:true,look:null,
      act:{k:'sad',t0:2,err:true},goal:{x:0,z:4.5,spd:1}});
    const a=animator(c,p), J=dance(key,id,reason,p.d.voice);
    a.near=1;a.card={nm:'sad:'+key+':'+id,J,t0:2,T:99,at:null};
    c.signs=false;
    take.info=J.mistake;
    take.phases=[0,take.info.at,(take.info.at+take.info.back)*.5+.13,take.info.back];
    for(let i=0;i<=77;i++){
      m.rt=i/30;m.t=2+m.rt;
      a.update(m.t,1/30,1/30,m,m.ball);
      take.record(m.rt,m.ball);
      const f=take.f.at(-1);
      f.head=[c.wp[5].clone()];
      f.wrists=[c.wp[9].clone(),c.wp[16].clone()];
      if(i%12===0)await tick(i/78);
    }
    return take;
  }catch(error){take.dispose();throw error;}
}
