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

// Keep the four names still under the player's fingers. After a floor
// save the projection of the next touch can start above the scoreboard.
// Keep its ring in the free strip until the camera catches the setter.
export function setFrame(w,h,sx,sy,side,r) {
  const short=h<=420, tiny=w<390;
  const tall=h>w && h>=545;
  const columns=!tall && w<(short ? 535 : 560);
  const mid=w*.5, clamp=THREE.MathUtils.clamp;
  const edge=tall ? (tiny ? 54 : 66) : columns ? 54 : clamp(.10*w,66,144);
  const top=tall ? Math.max(.148*h,109) : Math.max(32,.058*h);
  const wing=tall ? Math.max(top+(tiny ? 42 : 54),h*.266) : Math.max(111,h*.285);
  const back=tall ? h-clamp(h*.29,169,218) : h*.89;
  // Leave a clear lane for high passes. The pipe sits between the two
  // thumbs on a wide phone. If the gap closes, reserve the sides for the wing passes.
  const quick=tall ? mid : Math.min(w-135,mid+Math.min(211,h*.53));
  const pipe=tall ? mid : Math.min(mid,w-(short ? 316 : 341));
  const flags=columns ? {Q:[w-113,45],P:[w-edge,165],L:[edge,108],R:[w-edge,108]} :
    {L:[edge,wing],R:[w-edge,wing],Q:[quick,top],P:[pipe,back]};
  // Keep the label on the outer side chosen when the pass left the arms.
  const dx=tall ? Math.max(46,1.7*r) : Math.max(66,2.08*r);
  const pad=tall || columns ? 26 : edge+86;
  const limit=Math.min(mid,columns ? edge+52+r : pad+r+21);
  const x=tall ? sx*w : clamp(sx*w,limit,w-limit);
  const cx=clamp(x+side*dx,pad,w-pad);
  // Near a sideline the badge cannot move any farther out. Leave it
  // room below the ring while keeping the pipe clear of both.
  const drop=Math.sqrt(Math.max(0,(r+20)**2-(x-cx)**2));
  const bottom=tall ? Math.min(back-28-r,back-48-drop) : Math.min(back-28,h-(short ? 115 : 132))-r;
  const y=clamp((1-sy)*h,(tall ? wing : columns ? 45 : top)+28+r,bottom);
  const cy=tall ? Math.min(y+Math.max(47,1.7*r),back-48) :
    Math.min(Math.max(columns ? 214 : 0,y+.95*r),back-48,h-(short ? (columns ? 158 : 152) : 182));
  return {flags,sx:x/w,sy:1-y/h,cx,cy};
}

// Only the jump label moves. Preserve the projected ring, its radius
// and its clock. At the sideline, fold the offset up around the ring.
export function jumpBadge(w,h,sx,sy,side,r) {
  const x=sx*w, y=(1-sy)*h, clamp=THREE.MathUtils.clamp;
  const cx=clamp(x+side*1.7*r,26,w-26);
  const up=Math.sqrt(Math.max(0,5.78*r*r-(cx-x)**2));
  const cy=Math.max(26,y-up);
  return {cx,cy};
}

// The landscape momentum strip is centred over high sets. Give it the
// length of its fade before contact and some extra room on the way back.
// 1 starts the fade, 2 clears even a fast ball on a dropped frame.
export function stripCover(w,h,[x,y,z],clearing) {
  if (w<=h || z>1 || z< -1) return 0;
  const dx=Math.abs(x-.5)*w, top=(1-y)*h;
  if (dx<119 && top<88) return 2;
  const pad=clearing ? 26 : 0;
  return dx<150+pad && top<116+pad ? 1 : 0;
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

// Count completed game-frame intervals before the simulation's dt cap.
// Use elapsed time, not an assumed refresh rate or a count of physics ticks.
export class FramePace {
  constructor() {
    this.samples=new Float64Array(768);
    this.tier=0;
    this.reset(null);
  }
  reset(view) {
    this.view=view;
    this.n=this.end=this.elapsed=this.long=this.report=0;
    this.pending=this.strain=this.stable=0;
    this.window();
  }
  window() {
    this.frames=this.total=this.late=0;
  }
  get fps() {
    return this.elapsed>=500 && this.n>=2 ? Math.round(this.n*1000/this.elapsed) : 0;
  }
  sample(ms,view,safe,between) {
    if(!view || view!==this.view || !(ms>0 && Number.isFinite(ms))) {
      this.reset(view);
      return false;
    }
    const ring=this.samples, cap=ring.length;
    while(this.n && (this.n===cap || this.elapsed+ms>3000.01)) {
      const drop=ring[(this.end-this.n+cap)%cap];
      this.elapsed-=drop;
      this.long-=+(drop>25);
      this.n--;
    }
    ring[this.end]=ms;
    this.end=(this.end+1)%cap;
    this.n++;
    this.long+=+(ms>25);
    this.elapsed+=ms;
    this.report+=ms;

    // A one-off loader/GC stall belongs in the readout, but must not
    // trigger a reduction on its own. Allow 60/90/120 Hz displays.
    this.frames++;
    this.total+=Math.min(ms,67);
    this.late+=+(ms>22);
    if(this.frames>=24 || (this.frames>=12 && this.total>=520)) {
      const avg=this.total/this.frames, fraction=this.late/this.frames;
      const slow=avg>18.1 || fraction>.18;
      this.strain=slow ? this.strain+(fraction>.45?2:1) : 0;
      this.stable=avg<17.1 && fraction<.045 ? this.stable+this.total : 0;
      if(this.strain>=2 && this.tier<3)this.pending=1;
      if(this.stable>1400 && this.pending>0)this.pending=0;
      if(this.stable>=9000 && this.tier>0)this.pending=-1;
      if(slow && this.pending<0)this.pending=0;
      this.window();
    }
    // Wait for the next gap between cues. Restore detail only between
    // rallies. A resolution change must precede, never erase, a draw.
    if(!this.pending || !safe || (this.pending<0 && !between))return false;
    this.tier+=this.pending;
    this.pending=this.strain=this.stable=0;
    this.window();
    return true;
  }
  resolution(top) {
    return Math.min(top,[top,top,1.72,1.32][this.tier]);
  }
}
