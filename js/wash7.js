// Ink wash between the action and the bleachers. The second pass keeps the
// existing court depth, so a hand can still pass behind the live net.
import { Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from './vendor/three.module.min.js';

export function createWash(scene) {
  const u = {weight:{value:0}, elbow:{value:new Vector3()}, focus:{value:new Vector3()}, ratio:{value:1}, strike:{value:0}};
  const paper = new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({
    transparent:true, depthTest:false, depthWrite:false, uniforms:u,
    vertexShader:`

      varying vec2 st;
      void main(){
        st = uv;
        gl_Position = vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      uniform float weight,ratio,strike;
      uniform vec3 focus, elbow;
      varying vec2 st;
      float grain(vec2 p) {
        vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
        h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      void main(){
        float g = grain(floor(gl_FragCoord.xy))-.5;
        vec2 q = (st-focus.xy)*vec2(ratio,1.);
        float radius = length(q);
        float glow = 1.-smoothstep(.10,1.12,radius);
        vec3 tone=mix(vec3(.83,.906,.93),vec3(1.,.974,.895),.23+.77*glow);
        tone=mix(tone,vec3(1.,.899,.788),.40*(1.-smoothstep(.05,.5,st.y)));
        float a = atan(q.y,q.x)*21.32676;
        float id = floor(a);
        float start = grain(vec2(id,7.));
        float edge = grain(vec2(id,41.));
        float dist = abs(fract(a)-(.18+.64*edge))*radius;
        float t = smoothstep(.28+.36*start,1.,radius);
        float aa = min(.056,max(.008,.55*fwidth(dist)));
        float line = (1.-smoothstep(.0,aa+.010*t,dist)) * t * step(.44,edge);
        tone += g*.036 + line*(start>.34?-.46:.17)*(.67+.33*strike);
        // A few tapered ink arcs from the cocked elbow to the high hand.
        vec2 p=(st-elbow.xy)*vec2(ratio,1.);
        vec2 tip=(focus.xy-elbow.xy)*vec2(ratio,1.);
        float r=max(.05,length(tip));
        vec2 dir=tip/r;
        float along=dot(p,dir)/r;
        float side=(p.x*dir.y-p.y*dir.x)/r * elbow.z;
        float fade=smoothstep(-.10,.45,side)*smoothstep(-.12,.61,along);
        float ink=0.;
        for(int i=0;i<4;i++) {
          float n=float(i);
          float d=abs(length(p)-r*(.79+.066*n-.035*side*n));
          ink+=1.-smoothstep(.0,.0011+.0004*fade,d);
        }
        tone-=min(1.,ink)*fade*.43*strike;
        gl_FragColor = vec4(tone,weight*(.74+.12*glow+.046*strike));
      }`
  }));
  paper.frustumCulled=false;
  paper.renderOrder=490;
  paper.visible=false;
  scene.add(paper);

  return (renderer,cam,shot,weight,actor,ball,apex)=>{
    if (!actor || weight<=.02) return renderer.render(scene,cam);
    cam.updateMatrixWorld();
    const pos=u.focus.value.copy(shot.point).project(cam);
    pos.multiplyScalar(.5).addScalar(.5);
    const origin=u.elbow.value.copy(actor.wp[shot.p.d.lefty?7:14]).project(cam);
    origin.multiplyScalar(.5).addScalar(.5);
    origin.z=shot.angle>0?-1:1;
    u.ratio.value=cam.aspect;
    u.weight.value=weight*weight*(3-2*weight);
    u.strike.value=shot.beat.kind==='hit'?weight*apex:0;
    const previous=scene.background, mask=cam.layers.mask, auto=renderer.autoClear;
    const layer=29, active=[];
    const mark=o=>{ if(o.isMesh){ active.push([o,o.layers.mask]); o.layers.set(layer); } };
    actor.group.traverse(mark);
    mark(ball.m);
    mark(ball.l);
    try {
      paper.visible=true;
      renderer.render(scene,cam);
      paper.visible=false;
      cam.layers.set(layer);
      scene.background=null;
      renderer.autoClear=false;
      renderer.render(scene,cam);
    } finally {
      for(const [obj,old] of active) obj.layers.mask=old;
      cam.layers.mask=mask;
      scene.background=previous;
      renderer.autoClear=auto;
      paper.visible=false;
    }
  };
}
