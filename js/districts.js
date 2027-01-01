// Static scenery is batched for making the town. A single bounding sphere
// for a 160 m block can cover every portrait view. Reorder triangles once,
// then share all five vertex buffers between short, contiguous draw ranges.
import * as THREE from './vendor/three.module.min.js';

const view = new THREE.Frustum(), clip = new THREE.Matrix4();
const cellSize = 23;
const box = new THREE.Box3(), point = new THREE.Vector3();
const from = new THREE.Vector3();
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

