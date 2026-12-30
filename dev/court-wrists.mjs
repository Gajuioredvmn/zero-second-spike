// Track the angular change of the hand relative to its moving forearm.
// The screenspace projection foreshortens a raised palm. A stationary
// wrist position can also conceal a 180-degree roll on the next frame.
// Run alongside real inputs via WRISTS=1 JOINTS=1 node dev/contacts.mjs.
import assert from 'node:assert/strict';
import * as T from '../js/vendor/three.module.min.js';
const toDeg=180/Math.PI;
const state=new WeakMap();
const axis=new T.Vector3(),finger=new T.Vector3(),inv=new T.Quaternion(),q=new T.Quaternion();
const frame=new T.Vector3();
const stats=Object.create(null);
const failures=new Map();
function check(key,value,max,id){
  const row=stats[key]??={count:0,max:-1};
  row.count++;
  row.max=Math.max(row.max,value);
  if(Number.isFinite(value)&&value<=max+.05)return;
  if((failures.get(key)?.value??-1)<value || !Number.isFinite(value))
    failures.set(key,{value,max,id});
}
export function inspectWrists(a,m,seed,n) {
  const {c,p,sw,airA}=a;
  const k=a.S.ik;
  const clasp=k?.h==='LR' && (k.k==='dive'||k.k==='plat') && c.joined>.75 &&
    c.wp[9].distanceTo(c.wp[16])<.08*c.scale && Math.min(c.wp[9].y,c.wp[16].y)>.105*c.scale;
  const live=p.air&&airA?.k==='blk';
  const strike=sw&&!sw.skipInk;
  const d=live?m.t-(airA.bt??airA.lane?.tn??(a.air0.t0+.5*a.airL)):sw?.d;
  const tag=live?'block':p.act.k==='serve'||p.air&&airA?.k==='serve'?'serve':'attack';
  const notice=m.ev.find(e=>e.p===p&&['attack','block','serve'].includes(e.type));
  const window=!!(live||strike)&&Math.abs(d)<.30;
  for(const j of [7,14]){
    const sd=j===7?1:-1, h=j+2, palm=c.wq[h],w=c.wp;
    const old=state.get(w[h]);
    if(!window&&!notice&&!clasp){if(old)old.active=false;continue;}
    const id=[p.key,h===9?'L':'R',seed,n,Math.round(d*1000)].join('/');
    const contact=notice&&(live||sw?.sd===sd);
    const hit=sw?.sd===sd;
    const delta=axis.subVectors(w[h],w[h-1]).normalize();
    finger.set(sd,0,0).applyQuaternion(palm);
    const degrees=delta.angleTo(finger)*toDeg;
    frame.copy(delta).applyQuaternion(inv.copy(palm).invert());
    const dev=Math.abs(Math.asin(T.MathUtils.clamp(frame.z,-1,1))*toDeg);
    if(clasp){
      const pass=[p.key,h===9?'L':'R',seed,n,Math.round(k.w*100)].join('/');
      check(k.k+' clasp',degrees,48,pass);
      check(k.k+' side',dev,33,pass);
    }
    if(contact){
      check(tag+' bend',degrees,live?18:20,id);
      check(tag+' side',dev,12,id);
    }
    if(window){
      check(tag+' swing',degrees,live?37:hit?35:39,id);
      // Transport the previous palm by the shortest rotation of the arm,
      // so hitting faster does not count as forearm pronation.
      if(old?.active && old.n+1===n && old.tag===tag && c.dtc>=0 && c.dtc<.11){
        q.setFromUnitVectors(old.axis,delta).multiply(old.palm);
        const residual=q.angleTo(palm)*toDeg;
        check(tag+' turn',residual,Math.max(8,c.dtc*toDeg*18),id);
      }
    }
    const next=old||{axis:new T.Vector3(),palm:new T.Quaternion()};
    next.axis.copy(delta);next.palm.copy(palm);
    next.active=window;next.n=n;next.tag=tag;
    state.set(w[h],next);
  }
}
export function wristReport(){
  for(const [key,r] of Object.entries(stats))
    console.log(key,r.count,'max',r.max.toFixed(2),'deg');
  assert(stats['attack bend']?.count&&stats['attack turn']?.count);
  for(const [key,f] of failures)
    console.error(key,f.value.toFixed(3),'>',f.max.toFixed(3),f.id);
  assert.equal(failures.size,0,'active wrist exceeded its playing range');
}
