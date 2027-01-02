// Post-point ball dynamics in metres and seconds. Adjudicate the first
// contact separately. Floor compliance, speed and spin only change the
// dead ball. All courts finish with less energy than they started with.
import {BALL_R,G} from './config.js';
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
const FLOOR={
  hall:[.78,.84],plaza:[.76,.83],park:[.51,.65],river:[.73,.78],
  roof:[.74,.79],hill:[.70,.77],beach:[.27,.40]
};
export const kmh=v=>Number.isFinite(v)&&v>0?Math.round(v*3.6):0;

// A tip may score as well. A ball redirected by a block, net exchange
// or receiver must not be credited to the original hitter as a rebound.
export function pointSpeeds({by,why,info,rebound}){
  if(!by||info?.p!==by||!['kill','ace'].includes(why)||
     !['tip','spike','serve','roll'].includes(info.kind)||!kmh(info.spd))return;
  return {launch:kmh(info.spd),bounce:kmh(rebound?.speed)};
}
export function rebound(v,spin,surface){
  const [cor,glide]=Object.hasOwn(FLOOR,surface)?FLOOR[surface]:FLOOR.hall;
  const normal=Math.max(0,-v.y),flat=Math.hypot(v.x,v.z);
  // Short, steep balls transfer more impulse into the floor than a
  // glancing blow with the same speed. Shell loss rises with compression.
  const vy=normal*cor/(1+.024*normal);
  const grip=glide*(1-.32*normal/(2+normal+flat));
  const slip=flat>1e-5?clamp(((spin?.x||0)*v.z-(spin?.z||0)*v.x)*BALL_R/flat,-10,10):0;
  const roll=clamp(grip+.006*slip,.16,.93);
  const vx=v.x*roll,vz=v.z*roll,speed=Math.hypot(vx,vy,vz);
  const impulse=Math.hypot(normal+vy,flat*(1-roll));
  return {vx,vy,vz,speed,height:vy*vy/(2*G),force:1-Math.exp(-impulse/13),
    slide:flat/(flat+normal+.01),surface};
}
// Shared dimensions for the live point and the seekable contact view.
export function floorMark(r){
  const a=r.force,flat=r.slide,soft=r.surface==='beach'||r.surface==='park';
  const size=(.14+.78*a*a)*(1+.54*flat);
  return {a,flat,soft,size,c:soft?'#ffe5ac':'#e5faff',life:.11+.13*a,
    flatten:1-.46*flat,yaw:Math.atan2(r.vz,r.vx)};
}
export function ground(m,v){
  const b=m.ball;
  const r=rebound(v,b.spin,m.opt.surface);
  b.vx=r.vx;b.vy=r.vy;b.vz=r.vz;
  if(b.spin){
    b.spin.x=.63*b.spin.x+.37*b.vz/BALL_R;
    b.spin.z=.63*b.spin.z-.37*b.vx/BALL_R;
    b.spin.y*=.78;
  }
  return r;
}
export function strikeForce(e){
  if(e.tip||e.kind==='roll')return .08;
  return clamp((e.speed-9)/22+.09*(e.charge||0),.12,1);
}
