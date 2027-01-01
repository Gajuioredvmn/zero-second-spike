// Static scenery is batched for making the town. A single bounding sphere
// for a 160 m block can cover every portrait view. Reorder triangles once,
// then share all five vertex buffers between short, contiguous draw ranges.
import * as THREE from './vendor/three.module.min.js';

const view = new THREE.Frustum(), clip = new THREE.Matrix4();
const cellSize = 23;
const box = new THREE.Box3(), point = new THREE.Vector3();
const from = new THREE.Vector3();

// Cull a walker only if the whole silhouette, including a low sun shadow,
// fits behind one continuous wall. At one depth along the sight line
// all rays to a disc of radius R occupy a disc of radius t*R. Requiring
// that disc to lie INSIDE the same opaque block keeps corners and alleys
// visible. Stay beyond the proximity cutout used by the scenery shader.
export function behindFacade(walls,eye,p,radius=2.4){
  if(!walls || eye.y>2.84 || eye.y<=0)return false;
  const dx=p.x-eye.x,dz=p.z-eye.z,dist2=dx*dx+dz*dz;
  if(dist2<100)return false;
  for(const b of walls){
    const x=b.x-eye.x,z=b.z-eye.z;
    const t=(x*dx+z*dz)/dist2;
    if(t<=0 || t>=1 || t*t*dist2<36)continue;
    const reach=.22+radius*t;
    if(Math.abs(t*dx-x)+reach<b.w && Math.abs(t*dz-z)+reach<b.d)return true;
  }
  return false;
}

// An obstruction belongs to the whole object. Its paint, lettering and
// solid parts live in different batches, but share one visibility bit.
// Negative k.w values are reserved for this in the two vertex buffers.
export function streetObject(t,b,x,z,width,depth,yaw,height){
  const signs=t.labels,first=b.k.length,label=signs.k.length;
  return ()=>{
    const list=t.sight??=[];
    if(list.length>=128)throw new RangeError('Street visibility mask is full');
    const id=-1-list.length;
    list.push({x,z,w:width*.5,d:depth*.5,c:Math.cos(yaw),s:Math.sin(yaw),height});
    for(let i=first+3;i<b.k.length;i+=4)b.k[i]=id;
    for(let i=label+3;i<signs.k.length;i+=4)signs.k[i]=id;
  };
}

// Clip a segment to an oriented footprint, including the height at which
// the view ray would cross it. A lamp behind someone or a low bench seen
// over her shoulder must stay visible. Use a slightly wider release bound
// so a step along a kerb can't toggle the prop every frame.
function covers(o,eye,x,z,target,pad){
  const a=eye.x-o.x,b=eye.z-o.z;
  const dx=x-eye.x,dz=z-eye.z;
  const u=a*o.c-b*o.s,v=a*o.s+b*o.c;
  const du=dx*o.c-dz*o.s,dv=dx*o.s+dz*o.c;
  const w=o.w+pad,d=o.d+pad;
  let lo=0,hi=1;
  if(Math.abs(du)<1e-6){if(Math.abs(u)>w)return false;}
  else{
    const t=-u/du,r=w/Math.abs(du);
    lo=Math.max(lo,t-r);hi=Math.min(hi,t+r);
    if(hi<lo)return false;
  }
  if(Math.abs(dv)<1e-6){if(Math.abs(v)>d)return false;}
  else{
    const t=-v/dv,r=d/Math.abs(dv);
    lo=Math.max(lo,t-r);hi=Math.min(hi,t+r);
    if(hi<lo)return false;
  }
  return eye.y+(target-eye.y)*(eye.y>target?hi:lo)<o.height+.075;
}

export function streetSight(items,mask,eye,party,reset){
  if(reset || !items)mask.fill(0);
  if(!items)return;
  for(let i=0;i<items.length;i++){
    const o=items[i],j=i>>>5,bit=1<<(i&31);
    const ux=o.x-eye.x,uz=o.z-eye.z;
    const pad=(mask[j]&bit) ? .29 : .17;
    let hide=false;
    if(ux*ux+uz*uz<144){
      for(let h=0;h<party.length;h++){
        const p=party[h].p;
        if(covers(o,eye,p.x,p.z,.58,pad)){hide=true;break;}
      }
    }
    if(hide)mask[j]|=bit;
    else mask[j]&=~bit;
  }
}
function chunk(town,mesh,box,kind,deck){
  const g=mesh.geometry;
  g.boundingBox=box.clone().expandByScalar(kind===2?.13:.025);
  g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());
  mesh.matrixAutoUpdate=false;
  town.g.add(mesh);
  if(kind)town.cast.set(mesh,kind);
  town.blocks.push({mesh,deck,leaves:kind===2});
}

export function addDistrict(town,builder,kind,material,deck=null) {
  if(!builder.i.length)return;
  const solid=builder.done(material),g=solid.geometry;
  g.computeBoundingBox();
  const bounds=g.boundingBox,src=g.index.array;
  // The rooftop is a separate set, east of the bay. It must never be
  // projected over the sea or cast a shadow on the mainland.
  const high=deck??(bounds.min.x>120);
  if(src.length<16500 || (bounds.max.x-bounds.min.x<27&&bounds.max.z-bounds.min.z<27)){
    chunk(town,solid,bounds,kind,high);return;
  }
  const positions=g.attributes.position.array, n=src.length, table=new Map();
  const cells=new Uint16Array(n/3),bins=[];
  for(let i=0;i<n;i+=3){
    const a=3*src[i],b=3*src[i+1],c=3*src[i+2];
    const x=Math.floor((positions[a]+positions[b]+positions[c])/(cellSize*3)+.5);
    const z=Math.floor((positions[a+2]+positions[b+2]+positions[c+2])/(cellSize*3)+.5);
    const id=x*512+z;
    let cell=table.get(id);
    if(!cell){cell={id:bins.length,box:new THREE.Box3(),count:0};bins.push(cell);table.set(id,cell);}
    cell.count+=3;cells[i/3]=cell.id;
    cell.box.expandByPoint(point.fromArray(positions,a));
    cell.box.expandByPoint(point.fromArray(positions,b));
    cell.box.expandByPoint(point.fromArray(positions,c));
  }
  let start=0;
  for(const bin of bins){
    const range=new THREE.BufferGeometry();
    for(const name in g.attributes)range.setAttribute(name,g.attributes[name]);
    range.setIndex(g.index);
    range.setDrawRange(start,bin.count);
    bin.offset=start;start+=bin.count;
    chunk(town,new THREE.Mesh(range,solid.material),bin.box,kind,high);
  }
  const copy=src.slice();
  for(let i=0;i<n;i+=3){
    const bin=bins[cells[i/3]];
    src[bin.offset++]=copy[i];src[bin.offset++]=copy[i+1];src[bin.offset++]=copy[i+2];
  }
}

// A tower or a grass strip has a poor bounding sphere. Cull against its
// actual local box. Use town.g's translation both on a walk and in 3v3.
export function cullTown(town,cam,roof,shadow=false){
  clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  town.g.updateMatrix();
  clip.multiply(town.g.matrix);
  view.setFromProjectionMatrix(clip);
  from.copy(cam.position).sub(town.g.position);
  for(const {mesh,deck,leaves} of town.blocks){
    if(deck!==roof||(shadow&&!town.cast.has(mesh))){mesh.visible=false;continue;}
    box.copy(mesh.geometry.boundingBox);
    mesh.visible=view.intersectsBox(box)&&(!leaves||shadow||box.distanceToPoint(from)<88);
  }
  if(!shadow)for(const set of town.horizons)set.mesh.visible=set.deck===roof;
}
