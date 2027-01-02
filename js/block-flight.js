// A deflection starts a new match path on the far side of the blocker.
// Join the two paths in render space. Interpolating through the palm and
// separating each sample independently can flip the exit to a second hand.
import { Vector3 } from './vendor/three.module.min.js';
import { BALL_R, NET, G } from './config.js';

const V=()=>new Vector3();
const N=16, mid=V(), axis=V(), offset=V(), delta=V(), last=V();
const path=Array.from({length:N+1},V);
const routes=[[0,1],[1,0],[-1,0],[.65,.76],[-.65,.76]];

// Take a snapshot only at impact, after displayBall has read the final
// curls. Keep the result as positions, never retain hand/rig references.
export function blockFlight(ball,players,t,owner){
  const flight=ball.path;
  if(!flight || !flight.v0 || ball.impact!=='block')return null;
  const v=flight.v0, side=Math.sign(v.z);
  if(side*ball.z>=0)return null; // A rejection returns to the hitter.
  const duration=Math.min(.066,.81/Math.max(1,Math.hypot(v.x,v.y,v.z)));
  const end=flight.at(t+duration);
  const pieces=[];
  for(const [player,c] of players)for(const k of [0,1]){
    const wrist=c.wp[k?16:9];
    if(wrist.distanceToSquared(ball)>.55**2 && wrist.distanceToSquared(end)>.46**2)continue;
    const hand=c.handPieces(k),partner=player!==owner;
    const vy=player.air?player.air.v-G*(t-player.air.t0):0;
    const travel=V().set(player.vx,vy,player.vz).multiplyScalar(duration*(partner?.88:.28));
    const margin=partner?.070:.056;
    function add(a,b,radius){
      const r=BALL_R+radius;
      const d=V().subVectors(b,a);
      pieces.push({a,d,inv:1/(d.lengthSq()||1),r,travel,margin});
    }
    add(c.wp[k?15:8],wrist,.034*c.scale);
    for(let j=0;j<hand.a.length;j++)add(hand.a[j],hand.b[j],hand.r[j]);
  }
  if(!pieces.length)return null;

  // Keep both ends fixed and relax the interior toward equal spacing.
  // Clearance grows as the ball releases, so it cannot skim the other
  // blocker on the way out. Try both sides of a crowded seam.
  function separate(i,move){
    const p=path[i],u=i/N;
    const release=Math.min(1,5*u,5*(1-u));
    let worst=0;
    for(const {a,d,inv,r,travel,margin} of pieces){
      offset.subVectors(p,a).addScaledVector(travel,-u);
      offset.addScaledVector(d,-Math.min(1,Math.max(0,offset.dot(d)*inv)));
      const length2=offset.lengthSq(),limit=r+.0005+margin*release;
      if(length2>=limit*limit)continue;
      const length=Math.sqrt(length2),depth=limit-length;
      worst=Math.max(worst,depth);
      if(move)p.addScaledVector(offset,depth/(length||1));
    }
    if(Math.abs(p.z)<BALL_R && p.y<NET+BALL_R){
      worst=Math.max(worst,NET+BALL_R-p.y);
      if(move)p.y=NET+BALL_R;
    }
    return worst;
  }
  path[0].copy(ball);
  path[N].copy(end);
  let best=Infinity,points;
  for(const [x,y] of routes){
    for(let i=1;i<N;i++){
      const u=i/N,h=4*u*(1-u),p=path[i].lerpVectors(ball,end,u);
      p.x+=x*.19*h;
      p.y+=y*.19*h;
      p.z+=side*h*(.20*u-.15);
    }
    for(let n=0;n<18;n++)for(let j=1;j<N;j++){
      const i=n%2?N-j:j;
      mid.lerpVectors(path[i-1],path[i+1],.5);
      path[i].lerp(mid,n<13?1.42:1);
      separate(i,true);
    }
    let cost=0,peak=0;
    for(let i=1;i<=N;i++){
      delta.subVectors(path[i],path[i-1]);
      const step=delta.lengthSq();
      peak=Math.max(peak,step);
      cost+=step+(i>1?.3*last.distanceToSquared(delta):0);
      if(i<N)cost+=separate(i,false);
      last.copy(delta);
    }
    cost+=3*peak+.12*Math.max(0,ball.y+.14-path[N/2].y);
    if(cost<best){
      best=cost;
      points??=path.map(V);
      for(let i=0;i<=N;i++)points[i].copy(path[i]);
    }
  }
  return {points,t,duration};
}

// Cubic interpolation through the relaxed knots. The replay stores the
// same guide, so subframes and reverse seeks take the same way around.
export function sampleFlight(arc,u,out){
  const f=Math.min(1,Math.max(0,u))*N,i=Math.min(N-1,Math.floor(f));
  const p=arc.points,a=p[i],b=p[i+1],s=f-i,k=1-s;
  out.lerpVectors(a,b,s);
  if(i)out.addScaledVector(axis.subVectors(a,p[i-1]).add(a).sub(b),.5*k*k*s);
  if(i+2<=N)out.addScaledVector(axis.subVectors(b,p[i+2]).add(b).sub(a),.5*k*s*s);
  return out;
}
