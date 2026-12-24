// The hit that counts, drawn the way a hand-drawn sports film would: the arm whips past the lens until it is only strokes, the palm sinks into the ball,
// the ball folds under it and time stands still for a moment, then everything lets go at once. Nothing here is decided: the match waits while it plays.
import * as THREE from './vendor/three.module.min.js';
import { shared } from './figure.js';
import { BALL_R } from './config.js';
import { LOOK } from './arts.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const Z = V(0, 0, 1), UP = V(0, 1, 0);
// ground, two tones, light, dark
const INK = { gold: ['#1a2358', '#2f4bb8', '#ffb21f', '#fff3cf', '#0e1230'], gale: ['#0f6f86', '#2aa9bd', '#7fd6dc', '#f4fdff', '#123a5c'], iron: ['#2b2620', '#5c4a2a', '#ffc53a', '#fff2cc', '#0f0d0a'], bolt: ['#2c1a63', '#6a3fe0', '#a98bf5', '#f3edff', '#160b38'], crown: ['#4a1024', '#a3203f', '#ee8296', '#ffeef1', '#22060f'] };

export class Smash {
  constructor(g) {
    this.g = g; this.on = false; this.mode = ''; this.cam = new THREE.PerspectiveCamera(60, 1, .02, 60); this.k = 0;
    this.u = { uP: { value: INK.gold.map(c => new THREE.Color(c)) }, uT: { value: 0 }, uAsp: { value: 1 }, uAng: { value: .5 }, uM: { value: 0 }, uC: { value: new THREE.Vector2(.5, .6) }, uK: { value: 1 }, uFl: { value: 0 }, uB: { value: 0 }, uA: { value: 0 }, uL: { value: 0 } };
    this.page = new THREE.Scene(); this.pc = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
    this.pm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 vU; uniform vec3 uP[5]; uniform float uT,uAsp,uAng,uM,uK,uFl,uB,uA,uL; uniform vec2 uC;
      float h(float n){ return fract(sin(n*91.7)*43758.5); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec3 col;
        if(uM<.5){ // painted strokes rushing by, thick ones underneath, hair-thin ones on top
          vec2 p=(vU-.5)*vec2(uAsp,1.); float c=cos(uAng),s=sin(uAng); vec2 q=vec2(c*p.x+s*p.y,-s*p.x+c*p.y); col=uP[0]; float t=floor(uT*18.)/18.;
          for(int i=0;i<4;i++){ float fi=float(i), N=i==0?4.5:i==1?12.:i==2?29.:66.; float y=q.y*N+.16*sin(q.x*2.1+fi*3.)+fi*.37, id=floor(y)+fi*57.; float x=q.x*(i==0?.62:i==1?1.05:i==2?1.5:1.9)-t*(3.+6.*h(id*1.3))+h(id)*19., g=floor(x), fx=fract(x); float on=step(i==0?.30:i==1?.46:i==2?.56:.62,h2(vec2(id,g))), fy=abs(fract(y)-.5)*2., rag=.10*sin(x*37.+id)+.07*sin(x*83.+id*2.), w=.96-.34*h(id+g*3.1)-.55*pow(abs(fx*2.-1.),5.)+rag*.6, e=fwidth(y)*2.; float a=on*smoothstep(w+e,w-e,fy); float k=h2(vec2(id*3.7,g+9.)); vec3 b=i==3?(k<.62?uP[3]:uP[4]):k<.34?uP[1]:k<.60?uP[2]:k<.80?uP[3]:uP[4]; col=mix(col,b,a); } }
        else { // a white page; pen strokes run toward the place where it happens
          vec2 p=(vU-uC)*vec2(uAsp,1.); float r=length(p), an=atan(p.y,p.x)/6.28318+.5, f=floor(uT*13.); col=mix(vec3(1.),uP[2],.10*smoothstep(.2,1.1,r)); float a=0.; vec3 pen=uP[0];
          if(uA>.5){ float tt=uL;
            if(uA<1.5){ float q=an*3.+log(r+.04)*1.25-tt*1.5, s=fract(q), e=fwidth(q)*1.2, in_=smoothstep(.10,.24,r); col=mix(vec3(1.),uP[2],.22); float b=smoothstep(0.,e,s)*smoothstep(.44+e,.44,s); col=mix(col,mix(uP[1],uP[2],clamp(r*.9,0.,1.)),b*in_); float l=smoothstep(.47,.47+e,s)*smoothstep(.53+e,.53,s); col=mix(col,uP[4],l*in_); pen=uP[4]; } // it winds itself up
            else if(uA<2.5){ vec2 w=vU*vec2(uAsp,1.); col=mix(uP[0],uP[1],smoothstep(1.1,.0,vU.y)); vec2 g=floor(w*34.), k=fract(w*34.)-.5; float sr=h2(g); col=mix(col,uP[3],step(.93,sr)*smoothstep(.30*fract(sr*57.),.0,length(k))*(.6+.4*sin(tt*9.+sr*60.))); vec2 m=(vU-uC-vec2(0.,.01))*vec2(uAsp,1.); float R=.78*min(uAsp,1.)*(1.+.06*tt), d1=length(m)-R, d2=length(m-vec2(.40,.13)*R)-R*.86, f1=fwidth(d1); col+=uP[1]*exp(-max(d1,0.)*7.)*.55; col=mix(col,mix(uP[2],uP[3],smoothstep(-.9,.6,(m.x-m.y)/-R)),smoothstep(f1,-f1,d1)*smoothstep(-f1,f1,d2)); pen=uP[2]; } // a night with a moon as sharp as a knife
            else if(uA<3.5){ float x=(vU.x-.5)*uAsp*9., id=floor(x), f_=fract(x), H=(.30+.62*h(id+3.))*min(1.,tt*6.+.25), up=smoothstep(H+.004,H-.004,vU.y); col=mix(uP[2],vec3(1.),smoothstep(.1,1.,vU.y)); vec3 c=mix(uP[1],uP[0],step(.62,f_)); c=mix(c,uP[3],step(f_,.10)+step(abs(f_-.62),.02)); c=mix(c,uP[3],step(abs(fract(vU.y*17.+h(id)*3.)-.5),.03)*.35); col=mix(col,c,up); pen=uP[3]; } // towers shoot up behind her
            else if(uA<4.5){ float fl=step(.5,fract(uT*6.5)); col=mix(uP[2],uP[4],fl); float al=0.,ou=0.; for(int i=0;i<7;i++){ float fi=float(i), th=(fi+.35*h(fi+f))/7.*6.28318+.3, c=cos(th),s=sin(th); vec2 q=vec2(c*p.x+s*p.y,-s*p.x+c*p.y); if(q.x<.05) continue; float k=q.x*8.+h(fi*3.+f)*9., z=(mix(h(floor(k)+fi*17.+f),h(floor(k)+1.+fi*17.+f),fract(k))-.5)*.16*smoothstep(.05,.3,q.x), w=.045*(1.-.55*q.x), d=abs(q.y-z); al=max(al,smoothstep(w,w-.006,d)); ou=max(ou,smoothstep(w+.016,w+.010,d)); } col=mix(col,mix(uP[4],uP[2],fl),ou); col=mix(col,uP[3],al); pen=mix(uP[4],uP[2],fl); } // lightning, black on yellow and yellow on black
            else if(uA<5.5){ vec2 b=p*vec2(6.5,12.); b.x+=.5*mod(floor(b.y),2.); vec2 id=floor(b), q=fract(b)-.5; float n=h2(id), gone=smoothstep(.0,.16,.12+tt*1.15+.22*(n-.5)-r), sz=.5-.5*gone; vec2 e=vec2(.5)-abs(q); float in2=step(.5-sz*1.02,min(e.x,e.y)+.0)*step(gone,.92); col=mix(uP[2],uP[3],smoothstep(.45,.0,r)); vec3 br=mix(uP[1],uP[0],.35+.5*n); br=mix(br,uP[4],step(min(e.x*2.,e.y),.045)); float keep=1.-smoothstep(.02,.55,gone); vec2 qs=q/max(1.-gone,.05); keep=step(max(abs(qs.x),abs(qs.y)),.5)*step(gone,.96); col=mix(col,br,keep); pen=uP[3]; } // the wall flies apart around the hand
            else if(uA<6.5){ float dg=(vU.x-.5)*uAsp+(vU.y-.5)*.62, sd=step(0.,dg), k=(vU.y*1.5-vU.x*sign(dg)*1.1)*13.+tt*sign(dg)*9., b=step(.5,fract(k)); col=mix(mix(uP[1],uP[0],b),mix(uP[3],uP[2],b),sd); col=mix(col,uP[4],smoothstep(.016,.010,abs(dg))); pen=mix(uP[3],uP[0],sd); } // two halves that say the opposite of each other
            else { float y=vU.y*15.+sin(vU.x*uAsp*5.+tt*7.)*.6, id=floor(y), b=fract(y); col=mix(uP[3],uP[2],step(.5,b)); col=mix(col,uP[1],step(.86,b)); pen=uP[0]; } } // water
          
          for(int i=0;i<2;i++){ float n=i==0?74.:170., id=floor(an*n), q=abs(fract(an*n)-.5), s=h(id+f*17.3+float(i)*31.), st=.30+.42*h(id*3.1+f*5.7+float(i)*13.); a=max(a,step(.34,s)*step(st,r)*smoothstep((r-st)*(i==0?.60:.40)+.02,(r-st)*(i==0?.60:.40)-.02,q)); } col=mix(col,pen,a*uK*(uA>.5?.62:1.));
          if(uB>.01){ float n=17., id=floor(an*n), q=abs(fract(an*n)-.5)*2., q2=abs(fract(an*n*2.+.3)-.5)*2., R=uB*(.17+(.10+.16*h(id*1.7+f*.0))*(1.-q)*(1.-q)+.035*(1.-q2)); float e=fwidth(r)*1.4; col=mix(col,uP[4],smoothstep(R+.011+e,R+.011,r)); col=mix(col,uP[2],smoothstep(R+e,R,r)); col=mix(col,uP[3],smoothstep(R*.80+e,R*.80,r)); } }
        gl_FragColor=vec4(mix(col,vec3(1.),uFl),1.); }` })); this.pm.position.set(.5, .5, 0); this.pm.frustumCulled = false; this.page.add(this.pm);
    this.q0 = Q(); this.v = Array.from({ length: 10 }, () => V());
  }
  dispose() { this.pm.geometry.dispose(); this.pm.material.dispose(); }
  tone(k, art) { this.u.uA.value = art || 0; (Array.isArray(k) ? k : INK[k]).forEach((c, i) => this.u.uP.value[i].set(c)); }

  // ---------- before the press: she is still moving, the lens hangs in front of her where the ball will be met ----------
  whip(p, C, gold) { if (this.on) return; this.p = p; this.c = this.g.ch.get(p); this.an = this.g.an.get(p); this.on = true; this.mode = 'whip'; this.t = 0; this.C = V(C.x, C.y, C.z); this.k = 0; this.bo = null; { const L = gold && LOOK[p.key]; this.tone(L?.ink || (gold ? 'gold' : p.team ? this.g.away : 'gale'), L?.page); } this.sd = p.d.lefty ? 1 : -1; }
  // ---------- the press: palm and ball ----------
  hit(p, pos, vel, o = {}) {
    const was = this.on; this.p = p; this.c = this.g.ch.get(p); this.an = this.g.an.get(p); this.on = true; this.mode = 'hold'; this.t = 0; this.T = o.T || .70; this.rel = this.T - (o.out || .17); this.view = o.view ?? 0; this.big = !!o.big; this.C = V(pos.x, pos.y, pos.z); this.d = V(vel.x, 0, vel.z).normalize(); this.dv = V(vel.x, vel.y, vel.z).normalize(); this.sd = p.d.lefty ? 1 : -1; { const L = (o.big || o.art) && LOOK[p.key]; this.tone(L?.ink || (o.big ? 'gold' : p.team ? this.g.away : 'gale'), o.art ? L?.page : 0); } this.set = false; this.said = false; if (!was) this.k = 0;
    this.n = V().copy(this.d).multiplyScalar(-.40).addScaledVector(UP, .92).normalize(); this.side = V().crossVectors(UP, this.d).normalize(); // to the left of the way the ball goes
    // whoever looks somewhere else (a setter turns her side to the net) is seen from where her face is
    { const f = V(0, 0, 1).applyQuaternion(this.c.wq[5]), k = V(0, 0, 1).applyQuaternion(this.c.wq[3]); f.add(k).setY(0).normalize(); this.cd = this.d.clone(); this.turned = f.dot(this.d) < .55; if (this.turned) this.cd.multiplyScalar(.35).addScaledVector(f, .95).normalize(); this.cs = V().crossVectors(UP, this.cd).normalize(); }
  }
  // where it comes down: the lens lies on the floor beside the spot, the ball goes flat, the boards answer
  land(q, side, o = {}) { this.fl = { t: 0, T: o.T || .34, x: q.x, z: q.z, a: (side < 0 ? 1 : -1) * .55, s: Math.sign(q.z) || 1 }; }
  floor(cam, dt, H, W) { // true while it lasts; moves the main camera and squashes the ball
    const F = this.fl; if (!F) return false; F.t += dt; const B = this.g.ballV, u = B.u.uDn.value; if (F.t >= F.T) { this.fl = null; u.w = 0; return false; } const t = F.t, tall = H > W, k = (1 - Math.pow(1 - clamp(t / .05, 0, 1), 3)) * (1 - ss(F.T - .06, F.T, t)) * (1 + .12 * Math.sin(t * 75) * Math.exp(-t * 12)), R = lerp(tall ? .56 : .50, tall ? .47 : .42, t / F.T), sh = Math.exp(-t * 10) * .016, dz = -F.s; u.set(0, -1, 0, clamp(k, 0, 1.1)); B.m.position.set(F.x, BALL_R * (1 - .50 * k), F.z); B.l.position.copy(B.m.position); B.u.uHot.value = 0; B.u.uFar.value = 1; B.u.uSq.value.w = 0;
    cam.position.set(F.x + Math.sin(F.a) * R + Math.sin(t * 190) * sh, .125 + .03 * t / F.T + Math.cos(t * 160) * sh * .6, F.z - dz * Math.cos(F.a) * R); cam.up.set(F.a > 0 ? .16 : -.16, 1, 0); cam.fov = (tall ? 64 : 46) + 14 * Math.exp(-t * 22); cam.lookAt(F.x, .115, F.z); cam.up.set(0, 1, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return true;
  }
  end() { this.on = false; this.mode = ''; if (this.c) { this.c.u.uSmP.value.w = 0; } this.g.ballV.u.uDn.value.w = 0; }

  // the arm: palm on the ball, fingers over its edge; after the release it swings on, down and across
  grip(sq, go) {
    const c = this.c, s = c.scale, sd = this.sd, u = sd > 0 ? 7 : 14, f = u + 1, h = u + 2, [a, b, n, F, P, N, w, pole] = this.v; n.copy(this.n); F.copy(UP).multiplyScalar(.40).addScaledVector(this.d, .92).addScaledVector(this.side, -sd * .22).normalize(); F.addScaledVector(n, -F.dot(n)).normalize(); P.copy(n).multiplyScalar(-1);
    const palm = BALL_R * (1 - .58 * sq) + .010, up_ = this.up_ = this.up_ || V(); if (!this.set) { // the picture is built around what her arm can reach: the ball sits where the palm is
      this.set = true; const S = c.wp[u], l = (c.wp[f].distanceTo(S) + c.wp[h].distanceTo(c.wp[f])) * .965; up_.copy(this.C).addScaledVector(n, BALL_R).sub(S).normalize(); up_.addScaledVector(this.d, -.10).normalize(); w.copy(S).addScaledVector(up_, l); this.C.copy(w).addScaledVector(F, .085 * s - .090).addScaledVector(n, -.022 - BALL_R * .46); }
    a.copy(this.C).addScaledVector(n, palm).addScaledVector(F, .090); w.copy(a).addScaledVector(F, -.085 * s).addScaledVector(n, .012); pole.copy(this.d).multiplyScalar(-.7).addScaledVector(UP, -.4).addScaledVector(this.side, sd * .8);
    this.an.bend(u, f, h, w, pole, 1); N.crossVectors(F, P); const m = this.m4 = this.m4 || new THREE.Matrix4(); m.makeBasis(b.copy(F).multiplyScalar(sd), V().copy(P).multiplyScalar(-1), N.clone().multiplyScalar(-sd)); c.wq[h].setFromRotationMatrix(m);
    for (const [j, k] of [[h + 1, .16 + .13 * sq], [h + 2, .36 + .26 * sq]]) c.q[j].setFromAxisAngle(Z, -sd * k); for (const j of [h + 1, h + 2, h + 3]) this.an.one(j);
    if (go > 0) { const S = c.wp[u], ax = V().crossVectors(this.d, UP).normalize(), q = Q().setFromAxisAngle(ax, -go); for (let j = u; j <= h + 3; j++) { c.wq[j].premultiply(q); if (j > u) c.wp[j].sub(S).applyQuaternion(q).add(S); } }
  }
  smear(k, A, sgn = 1) { const c = this.c, S = c.wp[this.sd > 0 ? 7 : 14], ax = V().crossVectors(this.d, UP).normalize(); c.u.uSmP.value.set(S.x, S.y, S.z, k); c.u.uSmA.value.set(ax.x * -A * sgn, ax.y * -A * sgn, ax.z * -A * sgn, this.sd); }

  // true while the film owns the screen
  update(dt) {
    if (!this.on) return false; this.t += dt; this.k += dt; const g = this.g, m = g.m, B = g.ballV; this.u.uT.value += dt;
    if (this.mode === 'whip') { if (this.t > 1.2) { this.end(); return false; } return true; }
    const t = this.t, r = this.rel; if (t >= this.T) { this.end(); return false; }
    // how deep the palm is in the ball: slams in, keeps sinking, springs back
    const slam = 1 - Math.pow(1 - clamp(t / .055, 0, 1), 3), sq = t < r ? slam * (.80 + .20 * ss(0, r, t)) + .10 * Math.exp(-t * 14) * Math.sin(t * 70) : Math.max(0, 1 - (t - r) / .035), go = t < r ? 0 : 1.9 * (1 - Math.pow(1 - clamp((t - r) / .15, 0, 1), 2.2)); this.sq = clamp(sq, 0, 1.12);
    this.an.update(m.t, dt * .05, dt, m, m.ball); { const i = this.an.mi; i.bl = -1; i.next = Math.max(i.next, .8); i.update(dt, 1); } this.grip(Math.min(1, this.sq), go); if (t < .10) this.smear(1 - t / .10, .85); else if (t > r) this.smear(clamp(1.15 - (t - r) / .16, 0, 1), .95); else this.c.u.uSmP.value.w = 0; this.c.upload();
    B.u.uDn.value.set(this.n.x, this.n.y, this.n.z, this.sq); return true;
  }

  // ---------- lens ----------
  look(W, H) {
    const c = this.cam, tall = H > W, C = this.C, p = this.p, h = this.c.wp[5], s = p.s, sd = this.sd; c.aspect = W / H; const L = V(); let roll = 0;
    if (this.mode === 'whip') { // right behind the ball's place: palm and ball both come straight at the lens and meet in the middle of the ring
      const u = clamp(this.t / .35, 0, 1), fx = V(0, 0, -s), D = lerp(.62, .50, u); c.fov = tall ? lerp(82, 72, u) : lerp(70, 60, u); roll = sd * lerp(.20, .08, u); c.position.copy(C).addScaledVector(fx, D).addScaledVector(UP, lerp(-.02, .05, u)); L.copy(C).addScaledVector(UP, -D * Math.tan(c.fov * .008727) * .17); }
    else {
      const t = this.t, r = this.rel, e = 1 - Math.exp(-t * 16), push = ss(.05, r, t), sh = Math.exp(-t * 11) * .020, D = lerp(tall ? .50 : .54, tall ? .41 : .43, push), sv = this.view === 1; { const q = V(h.x, h.y + .05, h.z).sub(C), k = q.dot(this.cs); L.copy(C).addScaledVector(q, tall ? .43 : .40).addScaledVector(this.cs, k * (tall ? -.24 : 0) + (tall ? 0 : sd * .16)); }
      if (sv) c.position.copy(C).addScaledVector(this.d, D * .62).addScaledVector(this.side, sd * D * .92).addScaledVector(UP, -.20); // from her side, a little below: the whole arm behind the ball
      else c.position.copy(C).addScaledVector(this.cd, D).addScaledVector(this.cs, sd * (this.turned ? -.34 : tall ? -.15 : -.10)).addScaledVector(UP, (tall ? .045 : .02) - (this.turned ? .06 : 0)); c.position.x += Math.sin(t * 190) * sh; c.position.y += Math.cos(t * 170) * sh; c.fov = (tall ? 70 : 52) + 16 * (1 - e); roll = sd * lerp(-.20, -.12, e);
      if (t > r) { const v = (t - r) / (this.T - r); c.position.addScaledVector(this.d, .10 * v); c.fov += 22 * v; this.bo = V().copy(this.dv).multiplyScalar(3.2 * v * v + .5 * v); } else this.bo = null; }
    c.up.set(roll, 1, 0); c.lookAt(L); c.updateProjectionMatrix(); c.updateMatrixWorld();
    if (this.mode !== 'whip') { const v = V(h.x, h.y + .05, h.z).project(c), lim = tall ? .46 : .62, over = Math.abs(v.x) - lim; if (over > 0) { const b = V().copy(C).project(c), room = Math.max(0, .50 - Math.sign(v.x) * -b.x), k = Math.min(over, room) * Math.sign(v.x), R_ = V(1, 0, 0).applyQuaternion(c.quaternion); L.addScaledVector(R_, k * Math.tan(c.fov * Math.PI / 360) * c.aspect * c.position.distanceTo(L)); c.lookAt(L); c.updateMatrixWorld(); } } // her face belongs into the picture, too
    return c;
  }
  render(R, W, H) {
    const g = this.g, S = g.scene, cam = this.look(W, H), c = this.c, B = g.ballV, U = this.u, t = this.t, white = this.mode === 'hold'; U.uAsp.value = W / H; U.uM.value = white && t > .085 && t < this.rel ? 1 : 0; U.uAng.value = this.sd * (white ? t < this.rel ? .9 : -.95 : .62); U.uFl.value = white ? Math.max(0, 1 - Math.abs(t - .095) / .035) : 0; { const v = V().copy(this.C).project(cam); U.uC.value.set(v.x * .5 + .5, v.y * .5 + .5); } U.uL.value = t; U.uK.value = this.big ? .9 : .75; { const q = clamp((t - .07) / .10, 0, 1); U.uB.value = white && t < this.rel ? (1 + 1.6 * (q - 1) ** 3 + .6 * (q - 1) ** 2) * (1 + .05 * Math.sin(t * 60) * Math.exp(-t * 5)) * [1, .62, 0, .56, .60, .58, .56, .56][U.uA.value | 0] : 0; }
    const keep = [], own = new Set([c.group, B.m, B.l]); for (const o of S.children) if (!own.has(o) && o.visible) { o.visible = false; keep.push(o); } const bg = S.background, dm = shared.uDim.value, gl = c.u.uGlow.value, fd = c.u.uFade.value, sv = c.shadow.visible, mv = c.mesh.visible, px = c.px, sn = c.seen, bp = B.m.position.clone(), bv = B.m.visible, far = B.u.uFar.value, hot = B.u.uHot.value, au = R.autoClear;
    S.background = null; shared.uDim.value = 0; c.u.uGlow.value = 0; c.u.uFade.value = 1; c.shadow.visible = false; c.view(9999, true); c.mesh.visible = c.line.visible = true; B.u.uFar.value = 1; B.u.uHot.value = 0; if (white) { B.m.position.copy(this.C); if (this.bo) B.m.position.add(this.bo); B.l.position.copy(B.m.position); } R.setRenderTarget(null); R.autoClear = false; R.clear(); R.render(this.page, this.pc); R.clearDepth(); R.render(S, cam); R.autoClear = au;
    S.background = bg; shared.uDim.value = dm; c.u.uGlow.value = gl; c.u.uFade.value = fd; c.shadow.visible = sv; c.view(px, sn); c.mesh.visible = c.line.visible = mv; B.u.uFar.value = far; B.u.uHot.value = hot; B.m.position.copy(bp); B.l.position.copy(bp); B.m.visible = bv; for (const o of keep) o.visible = true;
  }
}
