import * as THREE from './vendor/three.module.min.js';

// Invert the radial sampling curve for timing rings and screen-space art.
// k < 1 keeps the derivative positive everywhere, including the centre.
export function projectLens(v,cam) {
  const k=cam.userData?.bend || 0;
  if (!k || Math.max(Math.abs(v.x),Math.abs(v.y))>1) return v;
  const a=cam.aspect**2, b=k*(a*v.x*v.x+v.y*v.y)/(1+a);
  let r=1/(1-k);
  for (let i=0;i<4;i++) r-=(r*(1-k+b*r*r)-1)/(1-k+3*b*r*r);
  v.x*=r;
  v.y*=r;
  return v;
}

// While a quick turns into a deep save the public contact can still
// be behind the camera. A negative projection divisor puts the cue
// above the scoreboard, on the wrong side. Project onto a moving
// near plane until the normal rally view catches up to the receiver.
export function receiveCue(point,cam,w,h) {
  const v=new THREE.Vector3().copy(point).applyMatrix4(cam.matrixWorldInverse);
  v.z=Math.min(v.z,-1.3);
  projectLens(v.applyMatrix4(cam.projectionMatrix),cam);
  // The left stick ends at 148 px. Only the right side needs to
  // clear the charge badge. Keep the centre on a visible deep pass.
  const sx=THREE.MathUtils.clamp(v.x*.5+.5,.14,.86);
  const badge=THREE.MathUtils.smoothstep(sx*w,w-245,w-135);
  const low=h>w ? THREE.MathUtils.clamp((148+.09*w+badge*(32+.07*w))/h,.18,.44) : .18;
  const high=Math.max(low,Math.min(.86,1-(100+.15*Math.min(w,h))/h));
  return [sx,THREE.MathUtils.clamp(v.y*.5+.5,low,high)];
}

// The resolved court and its depth effects share a lens. Panels and controls
// are drawn afterwards in their own coordinate systems.
export class CourtLens {
  constructor() {
    this.size=new THREE.Vector2();
    this.u={img:{value:null},weights:{value:new THREE.Vector2()},bend:{value:0}};
    this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      uniforms:this.u,depthWrite:false,depthTest:false,toneMapped:false,
      vertexShader:`varying vec2 coord;
        void main(){ coord=position.xy; gl_Position=vec4(coord,0.,1.); }`,
      fragmentShader:`varying vec2 coord;
        uniform sampler2D img;
        uniform vec2 weights;
        uniform float bend;
        void main(){
          float r2=dot(coord*coord,weights);
          gl_FragColor=texture2D(img,.5+.5*coord*(1.-bend*(1.-r2)));
        }`
    }));
    this.quad.frustumCulled=false;
  }
  draw(renderer,cam,k) {
    const {x:w,y:h}=renderer.getDrawingBufferSize(this.size);
    const {img,weights,bend}=this.u;
    if (!w || !h) return;
    if (img.value?.image.width!==w || img.value.image.height!==h) {
      img.value?.dispose();
      img.value=new THREE.FramebufferTexture(w,h);
      img.value.minFilter=img.value.magFilter=THREE.LinearFilter;
      weights.value.set(w*w,h*h).divideScalar(w*w+h*h);
    }
    bend.value=k;
    renderer.copyFramebufferToTexture(img.value);
    renderer.render(this.quad,cam);
  }
  dispose() {
    this.u.img.value?.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
  }
}
