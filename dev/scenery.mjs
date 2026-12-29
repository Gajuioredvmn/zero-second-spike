// node dev/scenery.mjs — static court meshes keep the original paint order.
import * as T from '../js/vendor/three.module.min.js';
import {Builder,spareBalls} from '../js/props.js';
import assert from 'node:assert/strict';

const b=new Builder();
for(const side of [-1,1])for(let i=0;i<60;i++)b.box(7*side,.5+i/90,i/10-3,1,.1,.4,'#fff');
const m=b.scenery({structure:true}), geo=m.geometry, all=geo.index.array.slice();
const cam=new T.PerspectiveCamera(48,412/915,.08,90);
const fr=new T.Frustum(), pv=new T.Matrix4(), box=new T.Box3(), p=new T.Vector3();
const n=all.length;
let saved=0,frames=0;
for(const ratio of [412/915,915/412]){
  cam.aspect=ratio;
  cam.updateProjectionMatrix();
  for(const sign of [1,-1]){
    m.matrixWorld.makeTranslation(sign*.35,sign*.84,sign*1.55);
    for(let i=0;i<360;i+=5){
      const theta=i*Math.PI/180;
      cam.position.set(3*Math.sin(theta),1.35+.5*Math.cos(theta*2),.8*Math.sin(theta*2));
      cam.lookAt(sign*9*Math.cos(theta),1,sign*5*Math.sin(theta));
      cam.updateMatrixWorld();
      m.onBeforeRender(null,null,cam);
      const first=geo.index.version,old=geo.index.array.slice();
      m.onBeforeRender(null,null,cam);
      assert.equal(geo.index.version,first,'static view uploaded twice');
      assert.deepEqual(old,geo.index.array);
      const count=Math.min(n,geo.drawRange.count);
      const visible=new Set();
      const key=(a,k)=>a[k]+':'+a[k+1]+':'+a[k+2];
      for(let j=0;j<count;j+=3)visible.add(key(geo.index.array,j));
      fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(m.matrixWorld));
      let v=0;
      for(let j=0;j<n;j+=3){
        box.makeEmpty();
        for(let k=0;k<3;k++)box.expandByPoint(p.fromBufferAttribute(geo.attributes.position,all[j+k]));
        if(fr.intersectsBox(box))assert(visible.has(key(all,j)));
        if(visible.has(key(all,j))){
          assert.equal(key(all,j),key(geo.index.array,v),'depth order changed');
          v+=3;
        }
      }
      assert.equal(v,count);
      saved+=n-count;
      frames++;
    }
  }
}
assert(saved>n*frames/2);

// Splitting the two carts must not change a reserve ball's painted seams.
const bins=[[[0,.105,2]],[[7,.32,0],[7.4,.32,0],[7.2,.49,0]],[[4,.105,1],[4.35,.105,1]]];
const original=spareBalls(bins.flat(),.105).children[0].geometry;
let offset=0;
for(const bin of bins){
  const group=spareBalls(bin,.105,offset);
  for(const obj of group.children){
    const g=obj.geometry;
    assert.equal(g.instanceCount,bin.length);
    for(const name of ['iP','iQ']){
      const attr=original.attributes[name], k=attr.itemSize;
      assert.deepEqual(g.attributes[name].array,attr.array.subarray(offset*k,(offset+bin.length)*k));
    }
    for(const v of bin){
      const sphere=new T.Sphere(new T.Vector3(...v),.117);
      assert(sphere.center.distanceTo(obj.boundingSphere.center)+sphere.radius<=obj.boundingSphere.radius);
    }
  }
  offset+=bin.length;
}
console.log(frames,'views, visible triangles, depth order, bounds and reserve ball orientation OK');
