// Small neighbourhood of colliders shared by all walkers. Static furniture
// and open/closed gates are indexed separately. Physics ticks allocate nothing.
const cells = new WeakMap(), size=5, apron=1.65;
const key=(x,z)=>Math.floor(x/size)*1024+Math.floor(z/size);
const empty={boxes:[],posts:[]};
function local(t,x,z){
  let a=cells.get(t);
  if(!a || a.count!==t.rects.length+t.rounds.length){
    a={map:new Map(),count:t.rects.length+t.rounds.length};
    const push=(r,x0,z0,x1,z1,k)=>{
      for(let i=Math.floor((x0-apron)/size);i<=Math.floor((x1+apron)/size);i++)
        for(let j=Math.floor((z0-apron)/size);j<=Math.floor((z1+apron)/size);j++){
          const id=i*1024+j;
          let c=a.map.get(id);
          if(!c){c={boxes:[],posts:[]};a.map.set(id,c);}
          c[k].push(r);
        }
    };
    for(const r of t.rects)push(r,r[0],r[1],r[2],r[3],'boxes');
    for(const r of t.rounds)push(r,r[0]-r[2],r[1]-r[2],r[0]+r[2],r[1]+r[2],'posts');
    cells.set(t,a);
  }
  return a.map.get(key(x,z))||empty;
}
function boxes(p,r,rects){
  let hit=false;
  for(let i=0;i<rects.length;i++){
    const R=rects[i],a=R[0],b=R[1],c=R[2],d=R[3];
    if(p.x<a-r||p.x>c+r||p.z<b-r||p.z>d+r)continue;
    const x=Math.max(a,Math.min(c,p.x)),z=Math.max(b,Math.min(d,p.z));
    const dx=p.x-x,dz=p.z-z,dd=dx*dx+dz*dz;
    if(dd>r*r)continue;
    hit=true;
    if(dd>1e-8){
      const s=r/Math.sqrt(dd);
      p.x=x+dx*s;p.z=z+dz*s;
    }else{
      const m=Math.min(p.x-a,c-p.x,p.z-b,d-p.z);
      if(m===p.x-a)p.x=a-r;
      else if(m===c-p.x)p.x=c+r;
      else if(m===p.z-b)p.z=b-r;
      else p.z=d+r;
    }
  }
  return hit;
}
export function clearStreet(t,p,r){
  const near=r<=.75?local(t,p.x,p.z):null;
  const x0=p.x,z0=p.z;
  let hit=boxes(p,r,near?near.boxes:t.rects);
  if(t.shut&&boxes(p,r,t.shut))hit=true;
  const far=near&&(Math.abs(p.x-x0)>.87||Math.abs(p.z-z0)>.87);
  if(far)boxes(p,r,t.rects);
  const posts=near&&!far?near.posts:t.rounds;
  for(let i=0;i<posts.length;i++){
    const R=posts[i],dx=p.x-R[0],dz=p.z-R[1],d=dx*dx+dz*dz,h=r+R[2];
    if(d>=h*h)continue;
    hit=true;
    if(d<1e-8)p.x+=h;
    else{const s=h/Math.sqrt(d);p.x=R[0]+dx*s;p.z=R[1]+dz*s;}
  }
  return hit;
}
// Sample the same rounded footprint as movement. Use a smaller radius
// for the first few centimetres so a foot next to a kerb can move away.
const check={x:0,z:0};
export function passage(t,x,z,X,Z,pad=.371){
  const dx=X-x,dz=Z-z;
  const steps=Math.ceil(Math.hypot(dx,dz)/.195);
  for(let j=1;j<=steps;j++){
    const u=j/steps;
    check.x=x+dx*u;check.z=z+dz*u;
    if(clearStreet(t,check,j===1?Math.min(pad,.334):pad))return false;
  }
  return true;
}


// Aim through a turn instead of stopping at every waypoint. When someone
// approaches, stay on the chosen side until the two shoulders have passed.
export function strollPast(t,q,party,people,dt){
  const p=q.w.p;
  let target=q.p[q.i],dx=target[0]-p.x,dz=target[1]-p.z,d=Math.hypot(dx,dz);
  const end=q.i+q.d<0||q.i+q.d>=q.p.length;
  if(d<(end?.23:.62)){
    if(end)q.d*=-1;
    q.i+=q.d;
    target=q.p[q.i];
    dx=target[0]-p.x;dz=target[1]-p.z;d=Math.hypot(dx,dz);
  }
  const pace=q.pace??=1.11+q.u*.31;
  const ux=dx/Math.max(.01,d),uz=dz/Math.max(.01,d);
  let nearest=3.2,side=0,slow=1, obstacle;
  for(let i=0;i<party.length+people.length;i++){
    const w=i<party.length?party[i]:people[i-party.length].w;
    if(!w||q.w===w)continue;
    const rx=w.p.x-p.x, rz=w.p.z-p.z;
    const gap=rx*ux+rz*uz;
    if(gap<-.23||gap>nearest||gap>d+.69)continue;
    const cross=ux*rz-uz*rx;
    if(Math.abs(cross)>.98)continue;
    const closing=pace-(w.p.vx*ux+w.p.vz*uz);
    if(closing<.08&&gap>1.25)continue;
    const sign=q.passing===w ? q.side : Math.abs(cross)<.095 ? 1 : cross>0?-1:1;
    const weight=Math.min(1,Math.max(0,(2.86-gap)/1.45))*(1-Math.min(1,Math.abs(cross)/.98)**2);
    nearest=gap;
    obstacle=w;
    side=sign*weight;
    if(gap<1.2 && Math.abs(cross)<.62)slow=Math.min(slow,.59+.41*Math.max(0,gap));
  }
  if(obstacle){
    if(q.passing!==obstacle){
      const free=k=>passage(t,p.x,p.z,p.x+ux*1.38-uz*k,p.z+uz*1.38+ux*k,.41);
      if(!free(Math.sign(side))&&free(-Math.sign(side)))side=-side;
    }
    q.passing=obstacle;q.side=side<0?-1:1;
  }else q.passing=null;
  q.veer=(q.veer||0)+(side-(q.veer||0))*(1-Math.exp(-dt*6.7));
  const look=Math.min(1.63,d),x=p.x+ux*look,z=p.z+uz*look;
  let gx=x-uz*q.veer,gz=z+ux*q.veer;
  if(!passage(t,p.x,p.z,gx,gz,.353)){
    if(!passage(t,p.x,p.z,x,z,.341)){
      // Recover the walking line smoothly after sidestepping a group.
      const last=q.p[q.i-q.d];
      if(last){
        const a=target[0]-last[0],b=target[1]-last[1];
        const k=Math.min(1,Math.max(0,((p.x-last[0])*a+(p.z-last[1])*b)/(a*a+b*b)));
        gx=last[0]+a*k;gz=last[1]+b*k;
      }
    }else {gx=x;gz=z;}
    if(nearest<1.05)slow*=Math.min(1,Math.max(0,(nearest-.65)*2.5));
  }
  if(p.stuck>.67){
    p.stuck=0;q.veer=0;q.passing=null;
    q.d*=-1;q.i=Math.max(0,Math.min(q.p.length-1,q.i+q.d));
  }
  p.goal.x=gx;p.goal.z=gz;
  p.goal.spd=pace*slow;
  p.goal.face=Math.atan2(ux,uz);
}
