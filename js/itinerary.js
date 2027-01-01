// Both manual movement and the street guide use the town's real footprint.
// Bake half-metre cells only when someone asks for directions. Reuse them until a gate opens.
const CACHE = new WeakMap();
const STEP=.5, PAD=.45;
function field(town,roof) {
  const key=(roof?'r':'s')+(town.shut||[]).join('/');
  let map=CACHE.get(town);
  if(map?.key===key)return map;
  const x0=roof?222:-82,z0=roof?-19:-46, w=roof?73:333,h=roof?77:273;
  const n=w*h, closed=new Uint8Array(n);
  const paint=(a,b,c,d,f)=>{
    const left=Math.max(0,Math.ceil((a-x0)/STEP)),right=Math.min(w-1,Math.floor((c-x0)/STEP));
    const top=Math.max(0,Math.ceil((b-z0)/STEP)),bottom=Math.min(h-1,Math.floor((d-z0)/STEP));
    for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++)
      if(!f||f(x0+i*STEP,z0+j*STEP))closed[j*w+i]=1;
  };
  for(const [a,b,c,d] of [...town.rects,...(town.shut||[])])paint(a-PAD,b-PAD,c+PAD,d+PAD);
  for(const [x,z,r] of town.rounds){
    const s=r+PAD;paint(x-s,z-s,x+s,z+s,(a,b)=>(a-x)**2+(b-z)**2<s*s);
  }
  map={key,w,h,n,closed,x0,z0,boxes:[...town.rects,...(town.shut||[])]};
  CACHE.set(town,map);return map;
}

export function routeTo(town,x,z,end,r=1) {
  if(!end||!Number.isFinite(x+z+end[0]+end[1])||(x>150)!==(end[0]>150))return null;
  const [ex,ez]=end, map=field(town,x>150), {w,h,n,closed,x0,z0,boxes}=map;
  const X=i=>x0+i%w*STEP,Z=i=>z0+Math.floor(i/w)*STEP;
  // Sweep the same capsule we use to walk. Avoid rechecking the whole
  // town for each point on a line, especially on a phone.

  const line=(ax,az,bx,bz,rad=.395)=>{
    const dx=bx-ax,dz=bz-az,lo=Math.min(ax,bx)-rad,hi=Math.max(ax,bx)+rad,
      top=Math.min(az,bz)-rad,bottom=Math.max(az,bz)+rad,ll=dx*dx+dz*dz;
    for(let i=0;i<boxes.length;i++){
      const B=boxes[i];
      if(B[0]>hi||B[2]<lo||B[1]>bottom||B[3]<top)continue;
      if(!dx||!dz)return false;
      const a=(B[0]-rad-ax)/dx,b=(B[2]+rad-ax)/dx,
        c=(B[1]-rad-az)/dz,d=(B[3]+rad-az)/dz;
      if(Math.max(Math.min(a,b),Math.min(c,d))<=Math.min(Math.max(a,b),Math.max(c,d)))return false;
    }
    for(let i=0;i<town.rounds.length;i++){
      const B=town.rounds[i],r=B[2];
      if(B[0]>hi+r||B[0]<lo-r||B[1]>bottom+r||B[1]<top-r)continue;
      const x=B[0]-ax,z=B[1]-az,t=ll?Math.max(0,Math.min(1,(x*dx+z*dz)/ll)):0;
      if((x-dx*t)**2+(z-dz*t)**2<(r+rad)**2)return false;
    }
    return true;
  };
  if(Math.hypot(ex-x,ez-z)<r)return [];
  const cx=Math.round((x-x0)/STEP),cz=Math.round((z-z0)/STEP);
  // A player resting against a wall must still be able to step away from it.
  let start=-1, best=3;
  for(let j=Math.max(0,cz-3);j<=Math.min(h-1,cz+3);j++)for(let i=Math.max(0,cx-3);i<=Math.min(w-1,cx+3);i++){
    const k=j*w+i, d=Math.hypot(X(k)-x,Z(k)-z);
    if(!closed[k]&&d<best&&(line(x,z,X(k),Z(k),.328)||(d<=.84&&town.free((x+X(k))*.5,(z+Z(k))*.5,.327)))){best=d;start=k;}
  }
  if(start===-1)return null;
  // Synchronous searches for the guide and any separated companion
  // can share one scratch buffer without collecting in the next frame.
  const {came,seen,cost}=map.work??={came:new Int32Array(n),seen:new Uint8Array(n),cost:new Float32Array(n)};
  seen.fill(0);cost.fill(0);
  const heap=[], score=k=>cost[k]+Math.hypot(ex-X(k),ez-Z(k))/STEP;
  function add(k) {
    const item={k,f:score(k)};let j=heap.length;
    while(j>0){const i=(j-1)>>1;if(heap[i].f<=item.f)break;heap[j]=heap[i];j=i;}
    heap[j]=item;
  }
  function pop(){
    const top=heap[0],last=heap.pop();let i=0;
    if(heap.length){
      while(i*2+1<heap.length){
        let j=i*2+1;
        if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;
        if(heap[j].f>=last.f)break;
        heap[i]=heap[j];i=j;
      }
      heap[i]=last;
    }
    return top.k;
  }
  add(start);came[start]=-1;
  let dest=-1;
  while(heap.length){
    const i=pop();if(seen[i])continue;seen[i]=1;
    if(Math.hypot(X(i)-ex,Z(i)-ez)<r){dest=i;break;}
    const a=i%w;
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
      const m=i+j*w+k;
      if(a+k<0||a+k>=w||m<0||m>=n||seen[m]||closed[m])continue;
      if(k&&j&&(closed[i+k]||closed[i+j*w]))continue;
      const u=cost[i]+(j&&k?1.414214:1);
      if(cost[m]&&u>=cost[m])continue;
      came[m]=i;cost[m]=u;add(m);
    }
  }
  if(dest<0)return null;
  const path=[];for(let k=dest;k!==-1;k=came[k])path.push([X(k),Z(k)]);
  // Keep the sharp turns around posts, but walk straight across open areas.
  const out=[];let a=path.pop();if(Math.hypot(a[0]-x,a[1]-z)>.36)out.push(a);
  else a=[x,z];
  while(path.length){
    let i=path.length-1;
    while(i>0&&line(...a,...path[i-1]))i--;
    a=path[i];out.push(a);path.length=i;
  }
  return out;
}
export function reachOf(g){
  return g.kind==='door'?g.r||2:g.kind==='item'?1.3:g.row?2.6:2;
}
export function bearing(yaw,dx,dz){
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  return Math.atan2(-sn*dx-cs*dz,-cs*dx+sn*dz);
}
export function distanceLeft(h,path){
  let x=h.x,z=h.z,d=0;
  for(const point of path){d+=Math.hypot(x-point[0],z-point[1]);[x,z]=point;}
  return d;
}
