// Manga effects: ink trails, dust, shock rings, focus lines, hand-lettered sound words, and live comic panels.
import { CourtLens, projectLens } from './lens.js';
import * as THREE from './vendor/three.module.min.js';
import { shared } from './figure.js';
import { BALL_R } from './config.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TIER = ['#ffb08a', '#ffc62e', '#ff8a1f', '#ff4326'];

// A ribbon that follows a moving point and always faces the camera
export class Trail {
  constructor(scene, n = 34) {
    this.n = n; this.pts = []; const g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 6); this.u = new Float32Array(n * 4); const ix = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(this.u, 2)); g.setIndex(ix); this.g = g;
    this.un = { ...shared, uC: { value: new THREE.Color('#fff') }, uK: { value: 0 }, uBrush: { value: n === 18 ? 1 : 0 }, uSeed: { value: Math.random() * 9 }, uDark: { value: 0 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.un, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 vU; uniform vec3 uC; uniform float uBrush,uK,uSeed,uInk,uTime,uDark; float h(float n){return fract(sin(n*127.1+uSeed)*43758.5);} void main(){ float y=abs(vU.y-.5)*2.; float row=floor(vU.y*13.); float len=.35+.65*h(row+floor(uTime*18.)*.37); float a=step(vU.x,len)*step(y,1.-vU.x*.55); float core=step(y,.42*(1.-vU.x)); vec3 c=mix(uC,vec3(1.),core*.75); if(uDark>.5) c=mix(vec3(1.),uC,step(.35,h(row*3.1))); if(uBrush>.5){
      float t=vU.x, lane=vU.y*10.+.32*t*t;
      float end=.48+.50*h(floor(lane));
      float ink=1.-smoothstep(.026,.086,abs(fract(lane)-.5)/(1.05-t));
      a=ink*(1.-smoothstep(end-.12,end,t))*smoothstep(.015,.13,t);
      c=mix(vec3(1.,.43,.06),vec3(1.,.98,.78),step(.4,h(floor(lane)*2.)));
    }
    c=mix(c,vec3(core),uInk); a*=uK*(1.-smoothstep(.75,1.,vU.x)); if(a<.03) discard; gl_FragColor=vec4(c,a); }` })); this.m.frustumCulled = false; this.m.renderOrder = 7; scene.add(this.m); this.k = 0; this.want = 0; this.w = .1; this.life = .16;
  }
  set(k, tier, w, life, col) { this.want = k; if (tier !== undefined) { this.un.uC.value.set(col || TIER[tier]); this.un.uDark.value = tier === 3 ? 1 : 0; } if (w) this.w = w; if (life) this.life = life; }
  push(x, y, z, t) { const l = this.pts[0]; if (l && Math.hypot(l.x - x, l.y - y, l.z - z) > 3) this.pts.length = 0; this.pts.unshift({ x, y, z, t }); if (this.pts.length > this.n) this.pts.length = this.n; }
  update(cam, t, dt) { this.k += (this.want - this.k) * Math.min(1, dt * 14); this.un.uK.value = this.k; this.m.visible = this.k > .02 && this.pts.length > 2; if (!this.m.visible) return; while (this.pts.length > 2 && t - this.pts[this.pts.length - 1].t > this.life) this.pts.pop(); const P = this.pts, n = this.n, c = cam.position; for (let i = 0; i < n; i++) { const a = P[Math.min(i, P.length - 1)], b = P[Math.min(i + 1, P.length - 1)], q = i < P.length - 1 ? b : P[Math.max(0, P.length - 2)]; let dx = a.x - q.x, dy = a.y - q.y, dz = a.z - q.z; const s = i < P.length - 1 ? 1 : -1; const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z; let nx = dy * vz - dz * vy, ny = dz * vx - dx * vz, nz = dx * vy - dy * vx; const l = Math.hypot(nx, ny, nz) || 1, u = clamp((t - a.t) / this.life, 0, 1), dc = clamp((Math.hypot(vx, vy, vz) - .9) / 3.2, 0, 1), w = this.w * dc * (1 - u * .8) / l * s; nx *= w; ny *= w; nz *= w; const o = i * 6; this.p[o] = a.x + nx; this.p[o + 1] = a.y + ny; this.p[o + 2] = a.z + nz; this.p[o + 3] = a.x - nx; this.p[o + 4] = a.y - ny; this.p[o + 5] = a.z - nz; const k = i * 4; this.u[k] = this.u[k + 2] = u; this.u[k + 1] = 0; this.u[k + 3] = 1; } this.g.attributes.position.needsUpdate = true; this.g.attributes.uv.needsUpdate = true; }
}

// Give the ball a clear centre during a held strike. The sparks face the
// camera and the ring faces the net, so a hole in texture space would
// not follow the ball when the camera moves around the two contacts.
const impactEdge=`
  varying highp vec3 eyePoint;
  uniform highp vec4 contact;
  float strokeMask(){
    if(contact.z>=-.01) return 1.;
    highp vec2 gap=eyePoint.xy*(contact.z/min(-.01,eyePoint.z))-contact.xy;
    return smoothstep(contact.w,contact.w*1.48,length(gap));
  }`;

// Little cartoon particles: dust puffs, ink splats, sparks
class Bits {
  constructor(scene, contact, n = 170) {
    this.n = n; this.i = 0; const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.c = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); for (const x of [this.a, this.b, this.c]) x.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); g.setAttribute('iC', this.c); this.s = Array.from({ length: n }, () => ({ l: 0 }));
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...shared, contact }, transparent: true, depthWrite: false, vertexShader: `varying highp vec3 eyePoint; attribute vec4 iA,iB,iC; varying vec2 vU; varying vec4 vC; varying float vK; void main(){ vU=uv; vC=vec4(iC.rgb,iB.y); vK=iC.a; float s=iA.w; vec4 v=viewMatrix*vec4(iA.xyz,1.); float c=cos(iB.x),n=sin(iB.x); vec2 p=position.xy*vec2(s*iB.z,s*iB.w); v.xy+=vec2(p.x*c-p.y*n,p.x*n+p.y*c); eyePoint=v.xyz; gl_Position=projectionMatrix*v; if(iB.y<=0.) gl_Position=vec4(2.); }`,
      fragmentShader: `precision mediump float; varying vec2 vU; varying vec4 vC; varying float vK; uniform float uInk;
      ${impactEdge}
      void main(){ vec2 p=vU-.5; float a; vec3 c=vC.rgb; if(vK<.5){ float k=min(1.,vC.a*1.7), f=length(p)-.17*k; for(int i=0;i<4;i++){ float g=float(i)*1.7+.6; f=min(f,length(p-vec2(cos(g),sin(g)*.72)*(.15+.05*(1.-k)))-(.13+.025*sin(g*3.))*k); } a=smoothstep(.012,-.02,f)*min(1.,vC.a*2.2)*.92; c=mix(vec3(.80,.90,.96),vec3(1.),smoothstep(-.10,.04,p.y+f*.5)); } else if(vK<1.5){ a=smoothstep(1.02,.94,abs(p.y)*2.+abs(p.x)*2.)*strokeMask(); } else { float d=length(p)*2.; a=smoothstep(.97,.93,d)*smoothstep(.93-.30*vC.a,.97-.30*vC.a,d); } if(a<.02) discard; c=mix(c,vec3(vK<.5?1.:0.),uInk); gl_FragColor=vec4(c,a); }` })); this.m.frustumCulled = false; this.m.renderOrder = 7; scene.add(this.m); this.col = new THREE.Color();
  }
  add(k, x, y, z, vx, vy, vz, size, life, c, o = {}) { const s = this.s[this.i = (this.i + 1) % this.n]; Object.assign(s, { k, x, y, z, vx, vy, vz, size, l: life, L: life, wait:o.wait||0, r: o.r ?? Math.random() * 6.28, g: o.g ?? 0, d: o.d ?? 3, gr: o.gr ?? 0, sx: o.sx ?? 1, sy: o.sy ?? 1, rs: o.rs ?? 0 }); this.col.set(c); s.c = [this.col.r, this.col.g, this.col.b]; }
  // Fine floor dust behind the sliding knee. Use the actual line of
  // travel so a cross-court save and a head-on save read differently.
  skid(root,spot) {
    const x=root.x-spot.x, z=root.z-spot.z, d=Math.max(.15,Math.hypot(x,z));
    for (let i=0;i<5;i++) {
      const k=i/4, a=(i%2?1:-1)*.12;
      this.add(0,root.x+a*z/d,.032,root.z-a*x/d,x*(1+k)/d,.18+.25*k,z*(1+k)/d,
        .105-.038*k,.24-.07*k,'#fffdf6',{d:4,gr:1.3,sx:1.8,sy:.57,r:.06*k});
    }
  }
  takeoff(p) {
    // A thin puff behind the plant, drawn along the approach.
    const len=Math.hypot(p.vx,p.vz), dx=len>.1?-p.vx/len:0, dz=len>.1?-p.vz/len:p.s;
    for(let i=0;i<3;i++){
      const k=i/2;
      this.add(0,p.x+.10*dx,.04,p.z+.10*dz,dx*(1+2*k),.48-.23*k,dz*(1+2*k),
        .158-.052*k,.19-.045*k,'#fffdf7',{d:4,gr:1.8,sx:1.7,sy:.55,r:.18*k});
    }
  }
  dust(x, z, n = 6, p = 1, c = '#fff6e6') { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (.6 + Math.random() * 1.4) * p; this.add(0, x + Math.cos(a) * .08, .05, z + Math.sin(a) * .08, Math.cos(a) * v, .25 + Math.random() * .6 * p, Math.sin(a) * v, .13 + Math.random() * .14 * p, .32 + Math.random() * .22, c, { d: 4, gr: .9 }); } }
  sparks(x, y, z, n, p, c, wait = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, b = Math.random() * 2 - .4, v = (3 + Math.random() * 6) * p; this.add(1, x, y, z, Math.cos(a) * v, b * v * .7, Math.sin(a) * v, .5 + Math.random() * .6 * p, .16 + Math.random() * .16, c, { wait, d: 5, sx: 1, sy: .10, r: Math.random() * 6.28 }); } }
  // Let a contact flash clear the palm during the hold. Foot dust
  // stays attached to court time, even when play is frozen.
  update(sdt, flashDt = sdt, clock = flashDt) { const A = this.a.array, B = this.b.array, C = this.c.array; this.s.forEach((s, i) => { const o = i * 4; if (s.l <= 0) { B[o + 1] = 0; return; } if(s.wait>1e-5){ s.wait-=clock; B[o+1]=0; return; } const dt=s.k===1 ? flashDt : sdt; s.l -= dt; const k = Math.exp(-s.d * dt); s.vx *= k; s.vy = s.vy * k - s.g * dt; s.vz *= k; s.x += s.vx * dt; s.y = Math.max(.03, s.y + s.vy * dt); s.z += s.vz * dt; s.size += s.gr * dt * s.size; s.r += s.rs * dt; const u = Math.max(0, s.l / s.L); A[o] = s.x; A[o + 1] = s.y; A[o + 2] = s.z; A[o + 3] = s.size * (s.k === 1 ? u : 1); B[o] = s.r; B[o + 1] = u; B[o + 2] = s.sx; B[o + 3] = s.sy; C[o] = s.c[0]; C[o + 1] = s.c[1]; C[o + 2] = s.c[2]; C[o + 3] = s.k; }); this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true; }
}

// Only ink is drawn in this pass. No previous frames or scene samples:
// the palm, ball, net and all the other players retain their own edges.
function pressureInk() {
  const mat = new THREE.ShaderMaterial({
    depthWrite:false, depthTest:false, transparent:true,
    uniforms:{focus:{value:new THREE.Vector2()}, body:{value:new THREE.Vector2()}, extent:{value:new THREE.Vector2()},
      amount:{value:0}, age:{value:0}, impact:{value:0}, guard:{value:0}, load:{value:0}, leave:{value:0}},
    vertexShader:`varying vec2 coord;
      void main(){ coord=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader:`precision highp float;
      varying vec2 coord;
      uniform vec2 focus,extent,body;
      uniform float amount,age,impact,guard,load,leave;
      float randInk(float i){ return fract(sin(97.37*i+3.14)*4375.513); }
      void main(){
        vec2 d=(coord-focus)*extent;
        float r=length(d);
        if(r<.118) discard;
        float border=2.*max(abs(coord.x-.5),abs(coord.y-.5));
        float aperture=smoothstep(.135,.31,r);
        // Keep a clear path from the contact down the swinging arm.
        vec2 arm=(body-focus)*extent;
        float along=clamp(dot(d,arm)/max(dot(arm,arm),.0001),0.,1.);
        // Reserve room for the cocked elbow and the head behind the
        // guide arm. Scale that pocket as the continuous camera moves.
        float width=clamp(length(arm)*.46,.095,.32);
        float clearArm=smoothstep(.55*width,1.44*width,length(d-arm*along));
        vec2 torso=d-arm;
        torso.y*=.73;
        clearArm=min(clearArm,smoothstep(.76*width,1.58*width,length(torso)));
        float a=atan(d.y,d.x)/6.283185+.5;
        float f=1.-age;
        vec3 navy=vec3(.060,.084,.201), paper=vec3(1.,.985,.925);
        vec3 accent=mix(vec3(1.,.754,.108),vec3(.22,1.,.94),guard);
        // Uneven, stationary pen nibs converge while the player draws back.
        // On impact the strokes move out as a single pressure wave.
        float vignette=smoothstep(.28,1.04,border)*aperture;
        float dots=step(.74,fract(gl_FragCoord.x/5.+floor(gl_FragCoord.y/5.)*.5))
                  *step(.62,fract(gl_FragCoord.y/5.));
        float alpha=(.40+.15*dots)*vignette*mix(1.,f*f,impact);
        // Hand-drawn dark and light wedges stay planted through the
        // first contact. The second stroke exits with the released ball.
        float thrust=max(load,leave);
        alpha=mix(alpha,(.61+.16*dots)*vignette,load);
        alpha=max(alpha,.27*leave*vignette);
        vec3 color=navy;
        for(int layer=0;layer<2;layer++){
          float n=layer==0 ? 84. : 178.;
          float id=floor(a*n)+float(layer)*181.;
          float j=randInk(id), s=randInk(id+177.);
          float angle=abs(fract(a*n)-.5);
          float inner=.20+.35*s+.28*(1.-amount);
          float start=mix(inner,.124+.058*s+age*(.61+.32*j),impact);
          start=mix(start,.149+.097*s,load);
          float stab=leave*step(.63,j);
          start=mix(start,.14+.16*s+.29*(1.-leave),stab);
          float lengthInk=mix(.36+.85*j,.09+s*.51,impact);
          float u=clamp((r-start)/lengthInk,0.,1.);
          float pen=mix(.38,.17,float(layer))*pow(4.*u*(1.-u),.85);
          pen*=1.+thrust*mix(.62,.22,float(layer));
          // Keep the charge cue at the perimeter. On the clear side of
          // the frame the dry brush on the figure carries the direction.
          float coverage=mix(.41,.22,guard);
          float ink=(1.-smoothstep(pen,pen+.045,angle))*step(coverage,j)*step(.002,u)*step(u,.999);
          ink*=max(mix(.32+.54*vignette,.98*f,impact),.94*max(load,stab));
          ink*=mix(.22+.54*smoothstep(.36,.94,border),1.,guard);
          vec3 col=j<.43 ? navy : j<.81 ? paper : accent;
          if(j<.56 && thrust>.0)col=mix(col,navy,thrust);
          color=mix(color,col,ink/max(.001,ink+alpha*(1.-ink)));
          alpha+=ink*(1.-alpha);
        }
        if(impact>.5){
          float tip=.147+.29*age+.008*sin(a*62.83);
          float stripe=(1.-smoothstep(.003,.010,abs(r-tip)))*smoothstep(.24,.55,randInk(floor(a*31.)));
          color=mix(color,paper,stripe);
          alpha=max(alpha,stripe*f*f*.91);
        }
        gl_FragColor=vec4(color,alpha*amount*mix(1.,.64,guard)*mix(mix(.055,.16,impact),1.,clearArm));
      }`
  });
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  mesh.frustumCulled=false;
  mesh.renderOrder=1.1;
  mesh.visible=false;
  return mesh;
}

export class FX {
  constructor(scene, renderer) {
    this.scene = scene; this.r = renderer; this.trail = new Trail(scene); this.arm = new Trail(scene, 18); this.arm.life = .14;
    this.contact={value:new THREE.Vector4(0,0,0,BALL_R)};
    this.bits = new Bits(scene, this.contact); this.rings = []; this.words = []; this.panels = []; this.t = 0; this.ink = 0; this.shake = 0; this.dim = 0; this.dimWant = 0; this.night = 0; this.nightWant = 0; this.lines = { k: 0, want: 0, x: .5, y: .5, r: .35, c: new THREE.Color('#0d0a14'), w: 0 }; this.flash = 0;
    const rg = new THREE.PlaneGeometry(2, 2); for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(rg, new THREE.ShaderMaterial({ uniforms: { ...shared, contact:this.contact, uP: { value: 0 }, uC: { value: new THREE.Color('#fff') }, uS: { value: i }, uJag: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `
      varying vec2 vU;
      varying highp vec3 eyePoint;
      void main(){
        vU=position.xy;
        vec4 view=modelViewMatrix*vec4(position,1.);
        eyePoint=view.xyz;
        gl_Position=projectionMatrix*view;
      }`, fragmentShader: `precision highp float;
      ${impactEdge}
      varying vec2 vU; uniform float uP,uS,uInk,uJag; uniform vec3 uC; float h(float n){return fract(sin(n*91.7+uS*7.)*43758.5);} void main(){ float r=length(vU), a=atan(vU.y,vU.x)/6.2832+.5;
        // Draw broken brush arcs around an airborne collision.
        // Keep the same plane, centre and release clock as the net.
        if(uJag>1.5){
          float ink=0., lip=0.;
          float press=1.-uP;
          for(int i=0;i<2;i++){
            float fine=float(i);
            float lane=a*mix(9.,14.,fine)+.12+.31*fine;
            float id=floor(lane)+19.*fine;
            float seed=h(id), grain=h(id+64.);
            float t=fract(lane);
            float x=(t-.08-.11*grain)/(.43+.335*seed);
            float taper=smoothstep(0.,.34,x)*(1.-smoothstep(.39,1.,x));
            float arc=(.80+.175*grain-.139*fine+.045*x)*uP;
            float width=(.004+.042*press)*(.53+.62*seed)*(1.-.53*fine)*taper;
            float dist=abs(r-arc);
            float line=1.-smoothstep(width,width+.006,dist);
            ink=max(ink,line*taper*(1.-.28*fine));
            lip=max(lip,(1.-smoothstep(width+.002,width+.008,dist))*taper);
          }
          float k=lip*(1.-smoothstep(.56,.995,uP))*strokeMask();
          if(k<.02)discard;
          vec3 paper=mix(vec3(.09,.07,.19),uC,smoothstep(.04,.88,ink/max(.01,lip)));
          gl_FragColor=vec4(mix(paper,vec3(1.),uInk),k*.91);
          return;
        }
        float sp=h(floor(a*36.)); float o=mix(.95,.55+.45*sp,uJag); float R=uP*o, w=(1.-uP)*(.20+.25*uJag*sp)+.012; float k=smoothstep(R+.012,R,r)*smoothstep(R-w-.012,R-w,r)*strokeMask(); if(k<.02||uP>=1.) discard; vec3 c=mix(vec3(1.),uC,smoothstep(.1,.9,uJag)*.65+.35); if(uInk>.5){ if(uJag<.5) discard; float q=max(R-r,abs(fract(a*36.)-.5)>.40?0.:.03); c=vec3(q<.030?0.:1.); } gl_FragColor=vec4(c,k*(1.-uP*uP*.6)); }` })); m.visible = false; m.renderOrder = 2; scene.add(m); this.rings.push({ m, l: 0, L: 1, s: 1 }); }
    // screen-space layer
    this.o = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10); this.lu = { ...shared, uC: { value: this.lines.c }, uCen: { value: new THREE.Vector2(.5, .5) }, uK: { value: 0 }, uR: { value: .35 }, uAsp: { value: 1.7 }, uW: { value: 0 }, uFl: { value: 0 }, uHit: { value: new THREE.Vector2(-4,-4) }, uFc: { value: new THREE.Color('#fff') }, uVg: { value: 0 }, uWh: { value: 0 }, uWd: { value: 1 }, uNg: { value: 0 }, uNc: { value: new THREE.Vector2(.5, .55) } };
    this.pressInk=pressureInk(); this.o.add(this.pressInk);
    this.fl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: this.lu, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 vU; uniform vec3 uC,uFc; uniform vec2 uCen,uHit; uniform float uK,uR,uAsp,uTime,uW,uFl,uInk,uVg,uWh,uWd,uNg; uniform vec2 uNc; float h(float n){return fract(sin(n*127.1)*43758.5453);} void main(){ vec2 p=(vU-uCen)*vec2(uAsp,1.); float r=length(p), a=atan(p.y,p.x)/6.28318+.5; float f=floor(uTime*10.); float al=0.; for(int i=0;i<2;i++){ float n=i==0?96.:210.; float id=floor(a*n); float fr=fract(a*n)-.5; float s=h(id+f*17.3+float(i)*91.); float st=uR*(1.05+.9*h(id*3.1+f*5.7+float(i)*13.)); float w=(r-st)*(i==0?.62:.42)*step(.45,s); al=max(al,step(abs(fr),w)*step(st,r)); } float k=al*uK; vec3 c=mix(vec3(1.),uC,.0); k*=.86; if(uInk>.5) c=vec3(0.); float vg=uVg*smoothstep(.45,1.05,length((vU-.5)*vec2(1.,.9))*1.35); vec4 o=vec4(c,k); o=mix(o,vec4(1.,1.,1.,1.),vg*(1.-k)); if(uWh>.01){ float y=vU.y*64., id=floor(y), q=h(id*1.7+floor(uTime*40.)), ln=smoothstep(.0,.35,.5-abs(fract(y)-.5)), sw=fract(vU.x*(.35+.5*q)-uWd*uTime*(5.+6.*q)+q*9.), a=uWh*mix(.55,1.,ln)*mix(.50,1.,smoothstep(.15,.6,sw)*smoothstep(1.,.7,sw)); vec3 wc=mix(vec3(.80,.93,.98),vec3(1.),step(.4,q)); o=vec4(mix(o.rgb*o.a,wc,a),max(o.a,a)); if(o.a>.001&&uK<.02&&uFl<.01) o.rgb=wc; } if(uNg>.004){ float nr=length((vU-uNc)*vec2(uAsp,1.)); float na=uNg*mix(.10,.74,smoothstep(.10,.62,nr))*mix(1.12,.80,smoothstep(.95,.05,vU.y)); vec3 nc=vec3(.045,.050,.115); o=vec4(mix(nc,o.rgb,o.a),1.-(1.-o.a)*(1.-min(na,.9))); } // A gold press can arrive several frames before the hit stop.
        // Light the perimeter while keeping the swing and the ball legible.
        if(uFl>.0){
          float distanceToHit=length((vU-uHit)*vec2(uAsp,1.))/min(uAsp,1.);
          float flare=mix(.045,.67,smoothstep(.19,.64,distanceToHit));
          o=mix(o,vec4(uFc,1.),uFl*(uHit.x< -3. ? 1. : flare));
        } if(o.a<.01) discard; gl_FragColor=o; }` })); this.fl.renderOrder = 1; this.o.add(this.fl);
    // speed: strokes that stream past along the way somebody runs (they all come out of the point she is heading for); she herself stays clear
    this.tu = { uReduce: { value: +!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches }, uT: { value: 0 }, uA: { value: 0 }, uAsp: { value: 1 }, uV: { value: new THREE.Vector2() }, uF: { value: new THREE.Vector2() }, uD: { value: 1 }, uP: { value: ['#ffffff', '#ffd23e', '#ff5436', '#1b2547'].map(c => new THREE.Color(c)) } }; this.tun = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: this.tu, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 vU; uniform vec2 uV,uF; uniform float uT,uA,uAsp,uD,uReduce; uniform vec3 uP[4]; float h(float n){ return fract(sin(n*91.7)*43758.5); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec2 p=(vU-.5)*vec2(uAsp,1.), q=p-uV; float R=max(length(uF-uV),.22), r=length(q), a=atan(q.y,q.x), t=floor(uT*24.)/24.; float m=smoothstep(.13,.40,length((p-uF)*vec2(1.25,.80))); vec4 o=vec4(0.);
        for(int i=0;i<2;i++){ float fi=float(i), N=(i==0?20.:52.)*R*6.28318; N=max(floor(N),i==0?46.:120.); float y=a/6.28318*N, id=mod(floor(y),N)+fi*311., x=r*(i==0?1.25:1.9)-t*uD*(i==0?5.5:8.)+h(id)*13., g=floor(x), fx=fract(x), on=step(i==0?.66:.70,h2(vec2(id,g))), fy=abs(fract(y)-.5)*2., w=(i==0?.62:.55)*(1.-pow(abs(fx*2.-1.),2.5)), e=fwidth(y)*2.+.02, k=h2(vec2(id*3.7,g+9.)); float al=on*smoothstep(w+e,w-e,fy); vec3 c=k<.62?uP[0]:k<.76?uP[1]:k<.88?uP[2]:uP[3]; o=mix(o,vec4(c,1.),al); }
        // Keep the direction of the run at the edges. Leave the play
        // and the timing ring clear of the fast full-screen strokes.
        float border=smoothstep(.26,.52,max(abs(vU.x-.5),abs(vU.y-.5)));
        float al=o.a*m*uA*mix(mix(.07,.82,border),mix(.025,.38,border),uReduce); if(al<.01) discard; gl_FragColor=vec4(o.rgb,al); }` })); this.tun.renderOrder = .8; this.tun.visible = false; this.rushW = 0; this.o.add(this.tun);
    this.cam01 = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1); this.pgS = new THREE.Scene(); this.pg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uC: { value: new THREE.Color('#8fd8e6') }, uA: { value: 1 }, uM: { value: 0 }, uTime: shared.uTime }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 vU; uniform vec3 uC; uniform float uA,uM,uTime; float h(float n){return fract(sin(n*91.7)*43758.5);} void main(){ vec3 c=mix(uC,vec3(1.),.30); float f=floor(uTime*14.);
      if(uM<.5){ float y=vU.y*46., id=floor(y), s=h(id+f*3.1), w=.5-abs(fract(y)-.5), a=smoothstep(.02,.10,w*step(.45,s))*smoothstep(.0,.25,abs(vU.x-.5+(h(id*2.3+f)-.5)*.3)-.12*h(id)); c=mix(c,vec3(1.),a*.85); c=mix(c,uC,step(.93,h(id*5.7+f))*.8); }
      else { vec2 p=(vU-vec2(.5,.42))*vec2(uA,1.); float r=length(p), a=atan(p.y,p.x)/6.28318+.5, n=70., id=floor(a*n), s=h(id+f*7.7), w=.5-abs(fract(a*n)-.5); float k=step(.42,s)*step(.28+.30*h(id*3.3+f),r)*smoothstep(.02,.12,w); c=mix(mix(uC,vec3(1.),.12),vec3(1.),k*.75); }
      gl_FragColor=vec4(c,1.); }` })); this.pg.position.set(.5, .5, 0); this.pgS.add(this.pg); this.num = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthTest: false, depthWrite: false })); this.num.visible = false; this.num.renderOrder = 2; this.pgS.add(this.num);
    this.snap = { a: 0, rt: null, m: new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false })) }; this.snap.m.renderOrder = .5; this.snap.m.visible = false; this.o.add(this.snap.m);
    this.wordCache = {}; this.rts = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(16, 16, { samples: 4, stencilBuffer: true })); this.quads = this.rts.map((rt, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(8), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uMap: { value: rt.texture }, uA: { value: 1 } }, transparent: true, depthTest: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*vec4(position,1.); }', fragmentShader: 'precision mediump float; varying vec2 vU; uniform sampler2D uMap; void main(){ gl_FragColor=vec4(texture2D(uMap,vU).rgb,1.); }' })); m.frustumCulled = false; m.renderOrder = 21 + i * 2; const e = new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, side: THREE.DoubleSide, transparent: true })); e.frustumCulled = false; e.renderOrder = 20 + i * 2; const k = new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial({ color: 0x1b2547, depthTest: false, side: THREE.DoubleSide, transparent: true })); k.frustumCulled = false; k.renderOrder = 19.5 + i * 2; m.visible = e.visible = k.visible = false; this.o.add(m, e, k); return { m, e, k }; });
  }
  // hands back everything that was drawn for this match alone
  free() { this.lens?.dispose(); for (const k in this.wordCache) this.wordCache[k].t.dispose(); this.wordCache = {}; this.rts.forEach(r => r.dispose()); this.snap.rt?.dispose(); this.mg?.dispose(); for (const s of [this.o, this.pgS]) s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose?.(); } }); }
  resize(W, H) { this.W = W; this.H = H; this.cam.right = W; this.cam.top = H; this.cam.updateProjectionMatrix(); this.fl.scale.set(W, H, 1); this.fl.position.set(W / 2, H / 2, 0); this.tun.scale.set(W, H, 1); this.tun.position.set(W / 2, H / 2, 0); this.tu.uAsp.value = W / H; this.lu.uAsp.value = W / H; }

  // Leave room for the fingertips on either side of the seam. Short,
  // offset strokes carry the impact outwards, without hiding the ball
  // under a star at the origin (including the first held frame).
  wallBurst({x,y,z}, hard, wait=0) {
    this.ring(x,y,z,hard?1.8:1.05,hard?.27:.20,'#fff7dc',{n:V(0,.1,1),jag:1,wait});
    const n=hard?11:6;
    for(let i=0;i<n;i++){
      const a=.19+(i+.21*Math.random())*Math.PI*2/n;
      const dx=Math.cos(a), dy=Math.sin(a), v=(hard?3.6:2.5)*(.75+.5*Math.random());
      const r=.183+.061*Math.random(), l=(hard?.24:.17)*(.68+.49*Math.random());
      this.bits.add(1,x+r*dx,y+r*dy,z,dx*v,dy*v,(Math.random()-.5)*v*.45,l,
        hard?.163:.119,i%3===0?'#fffbe8':'#ffc73e',{wait,d:5,sy:.065,r:a});
    }
  }
  ring(x, y, z, size, life, c = '#fff', o = {}) { const r = this.rings.find(r => r.l <= 0) || this.rings[0]; r.l = r.L = life; r.wait=o.wait||0; r.s = size; r.m.position.set(x, y, z); if (o.n) r.m.lookAt(x + o.n.x, y + o.n.y, z + o.n.z); else r.m.rotation.set(-Math.PI / 2, 0, 0); r.m.material.uniforms.uC.value.set(c); r.m.material.uniforms.uJag.value = o.jag ? (this.onCourt && o.n ? 2 : 1) : 0; r.m.visible = !r.wait; }

  // a sound word drawn like brush lettering: skewed, fat ink outline, coloured fill
  wordTex(txt, c, c2) {
    const k = txt + c + (c2 || ''); if (this.wordCache[k]) return this.wordCache[k]; const S = 196, ch = [...txt], adv = ch.map(q => /[!！]/.test(q) ? 92 : /\d/.test(q) ? 136 : q === ' ' ? 50 : S), w = adv.reduce((a, b) => a + b, 0), cv = document.createElement('canvas'); cv.width = w + 90; cv.height = 300; const g = cv.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; let x = 45; const at = ch.map((q, i) => { const c = x + adv[i] / 2; x += adv[i]; return c; });
    for (const pass of [0, 1, 2]) ch.forEach((q, i) => { const ex = /[!！]/.test(q), sc = ex ? 1.02 : Math.max(.94, 1.10 - i * .05); g.save(); g.translate(at[i], 150 + (i % 2 ? 10 : -9)); g.rotate(ex ? .10 : i % 2 ? .06 : -.07); g.scale(sc, sc); g.font = '200px "Vb",sans-serif'; const t = q === '！' ? '!' : q; if (pass === 0) { g.strokeStyle = '#1b2547'; g.lineWidth = 36; g.strokeText(t, 3, 5); } else if (pass === 1) { g.strokeStyle = '#ffffff'; g.lineWidth = 24; g.strokeText(t, 0, 0); } else { const paper = c === '#fffaf0'; const gr = g.createLinearGradient(0, -100, 0, 100); if (paper) c = c2 = '#22407f'; gr.addColorStop(0, c); gr.addColorStop(.55, c); gr.addColorStop(.56, c2 || c); gr.addColorStop(1, c2 || c); g.fillStyle = gr; g.fillText(t, 0, 0); } g.restore(); });
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; return this.wordCache[k] = { t, a: cv.width / cv.height };
  }
  word(txt, pos, o = {}) { // pos: world position, or {sx, sy} in 0..1 screen space
    const { t, a } = this.wordTex(txt, o.c || '#ff3b1f', o.c2); const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false })); m.renderOrder = 12; this.o.add(m); if (pos.sx === undefined) for (const q of this.words) if (q.pos.sx === undefined || q.wd) q.l = Math.min(q.l, .07); const w = { wd: pos.sx === undefined, m, a, pos, l: o.life || .75, L: o.life || .75, late: o.late || 0, h: o.h || .16, rot: o.rot ?? (Math.random() - .5) * .35, dx: o.dx ?? (Math.random() - .5) * .1, dy: o.dy ?? .08, v: V() }; this.words.push(w); if (this.words.length > 11) { const q = this.words.shift(); this.o.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); } return w;
  }
  hitFrame(k, col) { this.ink = Math.max(this.ink, k); if (col) shared.uInkCol.value.set(col); }

  // live comic panels: other cameras on the same moment
  panel(i, shape, life, camFn, o = {}) { this.panels[i] = { shape, l: life, L: life, camFn, cam: new THREE.PerspectiveCamera(30, 1, .05, 60), from: o.from || 'left', delay: o.delay || 0, drift: o.drift || null, no: o.no, full: !!o.full, cover: !!(o.cover || o.full), line: o.line !== false, tag: o.tag || '', quick: o.quick || .16, still: o.still, frame: o.frame, ws: [] }; if (o.words) for (const w of o.words) { const q = this.word(w[0], { sx: w[1], sy: w[2] }, { dx: 0, dy: 0, rot: -.06, ...w[3], life: life + (o.delay || 0) - .02, late: (o.delay || 0) + .07 + (w[3]?.late || 0) }); q.m.renderOrder = 30; this.panels[i].ws.push(q); } }
  panelUp(i) { const p = this.panels[i]; return p && p.l > .12 ? p : null; }
  dropPanel(i, sec = .10) { const p = this.panels[i]; if (!p) return; p.l = Math.min(p.l, p.delay > 0 ? 0 : sec); for (const w of p.ws) w.l = w.late > 0 ? 0 : Math.min(w.l, sec); }
  clearPanels(fast) { if (fast) for (let i = 0; i < this.panels.length; i++) this.dropPanel(i); }
  renderPanels() { // rendered before the main view; each covers only its own bounding box
    const r = this.r; this.panels.forEach((p, i) => { const q = this.quads[i]; if (!p || p.l <= 0 || p.delay > 0) { q.m.visible = q.e.visible = q.k.visible = false; return; } const xs = p.shape.map(a => a[0]), ys = p.shape.map(a => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), W = this.W, H = this.H; const q0 = Math.min(1, 1500 / (Math.max((x1 - x0) * W, (y1 - y0) * H) * shared.uDpr.value)), sc0 = shared.uDpr.value * q0, pw = Math.max(32, Math.round((x1 - x0) * W * sc0)), ph = Math.max(32, Math.round((y1 - y0) * H * sc0)); if (p.still !== undefined && p.shot && p.L - p.l > p.still) { this.place(p, i, x0, x1, y0, y1); return; } p.shot = true; const rt = this.rts[i]; if (rt.width !== pw || rt.height !== ph) rt.setSize(pw, ph); p.cam.aspect = (W * (x1 - x0)) / (H * (y1 - y0)); p.camFn(p.cam, 1 - p.l / p.L, p.L - p.l); p.cam.updateProjectionMatrix(); const res = shared.uRes.value.clone(), dpr = shared.uDpr.value; shared.uRes.value.set(pw, ph); shared.uDpr.value = sc0; const old = r.getRenderTarget(), only = p.camFn.only; r.setRenderTarget(rt); r.clear();
      if (p.camFn.paint) p.camFn.paint(r, pw, ph);
      else if (only) { // just the player, on a flat page with speed lines
        const S = this.scene, hid = [], bg = S.background, dm = shared.uDim.value, ink = shared.uInk.value, gl = only.u.uGlow.value, fd = only.u.uFade.value, au = r.autoClear; for (const o of S.children) if (o !== only.group && o.visible) { o.visible = false; hid.push(o); } const sv = only.shadow.visible, mv = only.mesh.visible; only.shadow.visible = false; const vp = only.px, vs = only.seen; only.view(9999, true); only.mesh.visible = only.line.visible = true; const mk = (this.marks || []).filter(q => q.c === only && q.late <= 0); for (const q of mk) this.placeMark(q, p.cam); only.u.uGlow.value = 0; only.u.uFade.value = 1; shared.uDim.value = 0; shared.uInk.value = 0; S.background = null; const B = this.pg.material.uniforms; B.uC.value.set(p.camFn.col || '#8fd8e6'); B.uA.value = p.cam.aspect; B.uM.value = p.camFn.mode || 0; this.num.visible = p.no !== undefined; if (this.num.visible) { const t = this.numTex(String(p.no)), h = 1.02, w = h * t.a / p.cam.aspect, k = 1 - p.l / p.L; const tl = p.cam.aspect < .8, f = tl ? .56 : 1; this.num.material.map = t.t; this.num.material.color.set(p.camFn.col || '#8fd8e6').multiplyScalar(.80); this.num.scale.set(w * f, h * f, 1); this.num.position.set((tl ? .34 : .28) + k * .06, tl ? .74 : .50, .1); } r.render(this.pgS, this.cam01); r.autoClear = false; r.render(S, p.cam); r.autoClear = au; S.background = bg; shared.uDim.value = dm; shared.uInk.value = ink; only.u.uGlow.value = gl; only.u.uFade.value = fd; only.shadow.visible = sv; only.view(vp, vs); only.mesh.visible = only.line.visible = mv; for (const o of hid) o.visible = true;
      } else { if (this.figs) for (const c of this.figs.values()) c.view(900, true); r.render(this.scene, p.cam); } r.setRenderTarget(old); shared.uRes.value.copy(res); shared.uDpr.value = dpr;
      this.place(p, i, x0, x1, y0, y1); });
  }
  // slides (or pops) a finished picture to its place on the screen
  place(p, i, x0, x1, y0, y1) {
      const q = this.quads[i], W = this.W, H = this.H, u = clamp((p.L - p.l) / p.quick, 0, 1), v = clamp(p.l / .10, 0, 1), e = 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2, sl = p.camFn.strike ? .70*((1-u)**3 + (1-v)**3) : (1 - e) * 1.10 + (1 - v) * (1 - v) * 1.1, dr = p.drift || [0, 0], dt_ = p.L - p.l, off = { left: [-sl, 0], right: [sl, 0], top: [0, sl], bottom: [0, -sl], in: [0, 0] }[p.from].map((q, k) => q + dr[k] * dt_); p.done = u >= 1 && v >= 1; const zs = p.from === 'in' ? .55 + .45 * e : 1; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; const put = (m, grow, sc) => { const a = m.geometry.attributes.position, b = m.geometry.attributes.uv; p.shape.forEach((s, k) => { const gx = Math.sign(s[0] - cx) * grow / W, gy = Math.sign(s[1] - cy) * grow / H; a.setXYZ(k, (cx + (s[0] - cx) * sc + gx + off[0]) * W, (cy + (s[1] - cy) * sc + gy + off[1]) * H, 0); b.setXY(k, (s[0] - x0) / (x1 - x0), (s[1] - y0) / (y1 - y0)); }); a.needsUpdate = b.needsUpdate = true; m.visible = true; }; const sc = p.from === 'in' ? zs * (v < 1 ? .5 + .5 * v : 1) : 1, d = p.full ? 0 : Math.min(W, H) * (p.camFn.strike ? .005 : p.frame ? .026 : .013); put(q.m, 0, sc); put(q.e, d * (p.line ? 1 : 1.5), sc); if (p.line) put(q.k, p.frame ? d + Math.min(W, H) * .007 : d * 1.75, sc); else q.k.visible = false;
  }
  covered() { return this.panels.some(p => p && p.cover && p.l > .12 && p.done && p.delay <= 0); }
  numTex(n) { const k = '#' + n; if (this.wordCache[k]) return this.wordCache[k]; const cv = document.createElement('canvas'); cv.width = 150 + n.length * 260; cv.height = 560; const g = cv.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.setTransform(1, 0, -.14, 1, 40, 0); g.font = '560px "Vn",sans-serif'; g.fillStyle = '#fff'; g.fillText(n, cv.width / 2, 300); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; return this.wordCache[k] = { t, a: cv.width / cv.height }; }
  // little comic signs beside a head: a drop of sweat, a note, sparkles, a sudden "!"
  markTex(k) {
    const id = '%' + k; if (this.wordCache[id]) return this.wordCache[id].t; const cv = document.createElement('canvas'); cv.width = cv.height = 160; const g = cv.getContext('2d'); g.lineJoin = g.lineCap = 'round'; const ink = '#1b2547', path = f => { g.beginPath(); f(); }, both = (fill, w = 9) => { g.strokeStyle = '#fff'; g.lineWidth = w + 12; g.stroke(); g.strokeStyle = ink; g.lineWidth = w; g.stroke(); g.fillStyle = fill; g.fill(); };
    if (k === 'sweat') { path(() => { g.moveTo(80, 18); g.bezierCurveTo(92, 52, 124, 74, 124, 104); g.arc(80, 104, 44, 0, Math.PI); g.bezierCurveTo(36, 74, 68, 52, 80, 18); }); both('#7fd3f2'); path(() => g.ellipse(62, 104, 9, 17, .3, 0, 7)); g.fillStyle = '#fff'; g.fill(); }
    else if (k === 'note') { path(() => { g.ellipse(52, 118, 24, 18, -.35, 0, 7); g.moveTo(74, 112); g.lineTo(74, 34); g.lineTo(128, 20); g.lineTo(128, 52); g.lineTo(88, 62); g.lineTo(88, 112); }); both('#ff5436'); }
    else if (k === 'heart') { path(() => { g.moveTo(80, 134); g.bezierCurveTo(10, 88, 22, 26, 58, 28); g.bezierCurveTo(74, 29, 80, 44, 80, 50); g.bezierCurveTo(80, 44, 86, 29, 102, 28); g.bezierCurveTo(138, 26, 150, 88, 80, 134); }); both('#ff5f7e'); path(() => g.ellipse(56, 58, 9, 14, .6, 0, 7)); g.fillStyle = '#fff'; g.fill(); }
    else if (k === 'spark') { path(() => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 20 : 62; g[i ? 'lineTo' : 'moveTo'](80 + Math.sin(a) * r, 80 - Math.cos(a) * r); } g.closePath(); }); both('#ffd23e', 8); }
    else if (k === 'anger') { g.translate(80, 80); path(() => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .2, c = Math.cos(a), s = Math.sin(a), p = (x, y) => [x * c - y * s, x * s + y * c]; g.moveTo(...p(16, 52)); g.quadraticCurveTo(...p(16, 16), ...p(52, 16)); } }); g.strokeStyle = '#fff'; g.lineWidth = 30; g.stroke(); g.strokeStyle = '#e23a1e'; g.lineWidth = 15; g.stroke(); }
    else { const two = k === 'what'; g.font = '132px "Vb",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(80, 84); g.rotate(.10); for (const [w, c] of [[30, ink], [18, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.strokeText(two ? '？' : '！', 0, 0); } g.fillStyle = two ? '#2fc0cf' : '#ff5436'; g.fillText(two ? '？' : '！', 0, 0); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; this.wordCache[id] = { t, a: 1 }; return t;
  }
  mark(c, k, life = 1.1, o = {}) { if (!c) return; this.marks = this.marks || []; if (this.marks.length > 12) this.dropMark(0); const m = new THREE.Mesh(this.mg = this.mg || new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.markTex(k), transparent: true, depthWrite: false })); m.renderOrder = 9; m.visible = false; m.frustumCulled = false; c.group.add(m); this.marks.push({ c, m, k, l: life, L: life, late: o.late || 0, sd: o.sd || 1, s: o.s || .17, up: o.up ?? .20, side: o.side ?? .17 }); }
  dropMark(i) { const q = this.marks.splice(i, 1)[0]; q.c.group.remove(q.m); q.m.material.dispose(); }
  placeMark(q, cam) { const h = q.c.wp[5], u = 1 - q.l / q.L, z = Math.min(1, u * q.L / .13), pop = z < 1 ? 1 + 2.2 * (z - 1) ** 3 + 1.2 * (z - 1) ** 2 : 1, out = Math.min(1, q.l / .12); let up = q.up, side = q.side, s = q.s * pop * out, rot = 0; if (q.k === 'sweat') up -= u * .13; else if (q.k === 'note') { up += u * .16; rot = Math.sin(u * 11) * .22; } else if (q.k === 'spark') { s *= .72 + .28 * Math.sin(u * 26); rot = u * 1.4; } else if (q.k === 'anger') s *= 1 + .10 * Math.sin(u * 40); const R = this.v1 = this.v1 || V(), U = this.v2 = this.v2 || V(); R.set(1, 0, 0).applyQuaternion(cam.quaternion); U.set(0, 1, 0).applyQuaternion(cam.quaternion); q.m.position.copy(h).addScaledVector(U, .08 + up).addScaledVector(R, side * q.sd); q.m.quaternion.copy(cam.quaternion); if (rot) q.m.rotateZ(rot); q.m.scale.setScalar(Math.max(.001, s)); q.m.visible = q.late <= 0; }
  // a very fast pan: streaks race across the screen while the picture behind them changes
  whip(dir = 1) { this.wh = { t: 0, d: dir }; }
  pressure(m, cam, b, meet, dt, players) {
    const mesh=this.pressInk, u=mesh.material.uniforms;
    mesh.visible=false;
    if (!m || (this.holdImpact && !meet?.charge)) { this.burst=null; this.blockClear=0; return; }
    const dig=meet?.type==='recv' && b.cushion?.k;
    if (meet && meet!==this.lastMeet && meet.time===m.t && (meet.charge || meet.brace || dig)) {
      this.lastMeet=meet;
      const power=!meet.brace && !this.tu.uReduce.value && !meet.tip &&
        (meet.type==='attack' || meet.type==='serve') ? THREE.MathUtils.smoothstep(meet.charge||0,.20,1) : 0;
      this.burst={elapsed:0,p:meet.p,k:meet.charge || meet.brace || dig,guard:!!(meet.brace||dig),
        power,time:meet.time,stop:power ? Math.min(.224,Math.max(0,m.freeze||0)) : 0,at:V().copy(b)};
    }
    const burst=this.burst, beat=m.beat, guard=burst ? burst.guard : !!beat?.bracing;
    const k=burst ? burst.k : beat?.load || beat?.bracing || m.hit?.charge;
    if (!k) return;
    u.load.value=u.leave.value=0;
    if (burst) {
      // Pin the ink to the hand throughout compression. Leave it at
      // that point when the ball flies, even on a same-tick block.
      const age=burst.elapsed, stop=burst.stop, power=burst.power;
      if(burst.time===m.t && meet===this.lastMeet && b.contact)burst.at.copy(b);
      // The freeze can outlive the ink, especially on an orbit.
      // Trigger the second stroke on separation, never on a timer.
      const wait=power>0 && stop>.06 && !m.offBlock && !m.over && m.state!=='point';
      if(wait && burst.release==null && m.t>burst.time)burst.release=age;
      const span=.225+power*Math.max(0,stop-.095);
      u.age.value=Math.min(1,age/span);
      u.load.value=power*(1-THREE.MathUtils.smoothstep(age,.049,.142));
      if(wait && burst.release!=null)
        u.leave.value=power*(1-THREE.MathUtils.smoothstep(age-burst.release,.017,.126));
      burst.elapsed+=dt;
      if(burst.elapsed>=span && (!wait || (burst.release!=null && u.leave.value===0)))this.burst=null;
      if(age>=span && !u.leave.value)return;
    } else u.age.value=0;
    const pt=burst?.at || (guard ? beat.who.act.p : m.hit?.pc) || b;
    const v=projectLens((this.pressPoint??=V()).copy(pt).project(cam),cam);
    if (Math.abs(v.z)>1 || Math.abs(v.x)>1.5 || Math.abs(v.y)>1.5) return;
    u.focus.value.set(.5+.5*v.x,.5+.5*v.y);
    const spine=players.get(burst?.p || beat?.who || m.hit?.p)?.wp[2];
    const body=spine ? projectLens(this.pressPoint.copy(spine).project(cam),cam) : v;
    u.body.value.set(.5+.5*body.x,.5+.5*body.y);
    const size=Math.min(this.W,this.H);
    u.extent.value.set(this.W/size,this.H/size);
    u.amount.value=Math.sqrt(k);
    u.impact.value=burst ? 1 : 0;
    u.guard.value=guard ? 1 : 0;
    mesh.visible=true;
  }
  update(dt, sdt, cam, ball, simT) {
    this.bend=cam.userData.bend;
    const contact=this.contact.value;
    contact.z=0;
    // Keep the second contact readable when the wall takes the ball.
    // The first burst has no charge on the block, and may already be over.
    const block=this.onCourt && ball.contact && ball.impact==='block';
    const held=this.holdImpact || block || ball.cushion || (ball.contact && this.burst?.power && ball.charge);
    // A deflection can leave the fingers inside the previous sparks.
    // Track the moving ball for a few frames without holding its trail.
    this.blockClear=block ? .128 : ball.held || ball.contact ? 0 : Math.max(0,(this.blockClear||0)-dt);
    if(held || this.blockClear){
      contact.set(ball.x,ball.y,ball.z,1).applyMatrix4(cam.matrixWorldInverse);
      contact.w=block ? BALL_R*1.54 : this.blockClear ? BALL_R*1.22 : BALL_R;
    }
    if(held){
      // A frozen rally still has a moving camera. Old segments should
      // expire with the swipe, even at low FPS and during a block.
      const age=Math.max(0,dt-sdt);
      for(const p of this.trail.pts)p.t-=age;
    }
    if(this.flash>0) {
      const centre=this.lu.uHit.value;
      if(this.onCourt) {
        const q=projectLens((this.flashPoint??=V()).copy(ball).project(cam),cam);
        centre.set(.5+.5*q.x,.5+.5*q.y);
      } else centre.set(-4,-4);
    }
    this.t += dt; shared.uTime.value = this.t; this.ink = Math.max(0, this.ink - dt); shared.uInk.value = this.ink > 0 ? 1 : 0; this.shake *= Math.exp(-dt * 9); this.dim += (this.dimWant - this.dim) * Math.min(1, dt * 7); shared.uDim.value = this.dim; this.flash = Math.max(0, this.flash - dt * 7); { const T = this.tu, k = T.uA.value + (this.rushW - T.uA.value) * (1 - Math.exp(-dt * (this.rushW > T.uA.value ? 13 : 9))); T.uA.value = k; T.uT.value += dt; this.tun.visible = k > .015; } const L = this.lines; L.k += (L.want - L.k) * Math.min(1, dt * 16); this.lu.uK.value = L.k; this.lu.uCen.value.set(L.x, L.y); this.lu.uR.value = L.r; this.lu.uW.value = L.w; this.lu.uFl.value = this.holdImpact ? .36*this.flash : this.flash; if (this.flash <= 0) this.lu.uFc.value.set('#fff'); this.lu.uVg.value = this.dim * .55; this.night += (this.nightWant - this.night) * (1 - Math.exp(-dt * (this.nightWant > this.night ? 4.5 : 9))); this.lu.uNg.value = this.night; let wk = 0; if (this.wh) { this.wh.t += dt; const q = this.wh.t / .20; wk = q >= 1 ? 0 : Math.sin(Math.PI * q); this.lu.uWd.value = this.wh.d; if (q >= 1) this.wh = null; } this.lu.uWh.value = wk; this.fl.visible = L.k > .02 || this.flash > .01 || this.dim > .02 || wk > .01 || this.night > .01; if (this.snap.a > 0) { this.snap.a = Math.max(0, this.snap.a - dt / this.snap.duration); const u = this.snap.a; this.snap.m.material.opacity = u * u * (3 - 2 * u); this.snap.m.visible = u > 0; }
    this.trail.push(ball.x, ball.y, ball.z, simT); this.trail.update(cam, simT, dt); this.arm.update(cam, simT, dt); this.bits.update(sdt, held ? Math.max(dt, sdt) : sdt,dt); for (const r of this.rings) if (r.l > 0) { if(r.wait>1e-5){r.wait-=dt;continue;} r.m.visible=true; r.l -= dt; const u = 1 - Math.max(0, r.l) / r.L; r.m.material.uniforms.uP.value = 1 - (1 - u) ** 2.4; r.m.scale.setScalar(r.s); if (r.l <= 0) r.m.visible = false; }
    const W = this.W, H = this.H; for (let i = this.words.length - 1; i >= 0; i--) { const w = this.words[i]; if (w.late > 0 && w.l > .11) { w.late -= dt; w.l -= dt; w.L = w.l; w.m.visible = false; continue; } w.l -= dt; if (w.l <= 0) { this.o.remove(w.m); w.m.geometry.dispose(); w.m.material.dispose(); this.words.splice(i, 1); continue; } let sx, sy; if (w.pos.sx !== undefined) { sx = w.pos.sx; sy = w.pos.sy; } else if (this.cut && w.sx !== undefined) { w.pos = { sx: w.sx, sy: w.sy }; sx = w.sx; sy = w.sy; if (w.L - w.l > .22) w.l = Math.min(w.l, .09); } else { projectLens(w.v.copy(w.pos).project(cam),cam); sx = w.v.x * .5 + .5; sy = w.v.y * .5 + .5; if (w.v.z > 1) { w.m.visible = false; continue; } } w.m.visible = true; const u = 1 - w.l / w.L, pop = u < .12 ? .4 + 5.4 * u : 1.05 - .05 * Math.min(1, (u - .12) * 6), jx = 0, jy = 0; const base = Math.min(H, W * .72), h = base * w.h * pop; w.sx = sx; w.sy = sy; const hw = Math.min(W * .5, base * w.h * w.a * .56 + 10), hh = base * w.h * .62 + 6; const px = clamp((sx + w.dx + jx) * W, hw, W - hw), py = clamp((sy + w.dy + jy) * H, hh, H - hh - 44); w.m.position.set(px, py, 2); w.m.scale.set(h * w.a, h, 1); w.m.rotation.z = w.rot; w.m.material.opacity = w.l < .12 ? w.l / .12 : 1; }
    if (this.marks) for (let i = this.marks.length - 1; i >= 0; i--) { const q = this.marks[i]; if (q.late > 0) { q.late -= dt; continue; } q.l -= dt; if (q.l <= 0) this.dropMark(i); else this.placeMark(q, cam); }
    this.cut = false; for (const p of this.panels) if (p) { if (p.delay > 0) p.delay -= dt; else p.l -= dt; }
  }
  keepPicture(scene, cam, duration=.42) { // what the old camera saw, kept for the fade
    this.snap.duration=duration;
    const S = this.snap, r = this.r, k = Math.min(1, 900 / Math.max(this.W, this.H)) , w = Math.max(16, Math.round(this.W * k)), h = Math.max(16, Math.round(this.H * k)); if (!S.rt) S.rt = new THREE.WebGLRenderTarget(w, h, { samples: 2, stencilBuffer: true }); else if (S.rt.width !== w || S.rt.height !== h) S.rt.setSize(w, h); const res = shared.uRes.value.clone(), dpr = shared.uDpr.value; shared.uRes.value.set(w, h); shared.uDpr.value = w / this.W; const t = r.getRenderTarget(); r.setRenderTarget(S.rt); r.clear(); r.render(scene, cam); r.setRenderTarget(t); shared.uRes.value.copy(res); shared.uDpr.value = dpr;
    S.m.material.map = S.rt.texture; S.m.material.needsUpdate = !S.on; S.on = true; S.m.scale.set(this.W, this.H, 1); S.m.position.set(this.W / 2, this.H / 2, .5); S.m.material.opacity = 1; S.m.visible = true; S.a = 1; }
  project(v,cam) { return projectLens(v,cam); }
  drawOverlay() {
    const r = this.r, a = r.autoClear; r.autoClear = false;
    if (this.bend) (this.lens ??= new CourtLens()).draw(r,this.cam,this.bend);
    r.clearDepth(); r.render(this.o, this.cam); r.autoClear = a;
  }
}
export { TIER };
