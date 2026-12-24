// Hit close-up. The match waits while the camera follows the palm and release.
import { displayBall } from './contact.js';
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
    this.u = { uP: { value: INK.gold.map(c => new THREE.Color(c)) }, uT: { value: 0 }, uAsp: { value: 1 }, uArc: { value: new THREE.Vector4() }, uM: { value: 0 }, uC: { value: new THREE.Vector2(.5, .6) }, uFl: { value: 0 }, uA: { value: 0 } };
    this.page = new THREE.Scene(); this.pc = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
    this.pm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 vU; uniform vec3 uP[5]; uniform float uT,uAsp,uM,uFl,uA; uniform vec2 uC; uniform vec4 uArc;
      float h(float n){ return fract(sin(n*91.7)*43758.5); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec3 col;
        // Fine perspective strokes, with a quiet area around the impact.
        vec2 ray=(vU-uC)*vec2(uAsp,1.);
        float dist=length(ray), angle=atan(ray.y,ray.x);
        float impact=uM, time=floor(uT*24.)/24.;
        vec3 paper=mix(vec3(.97,.94,.84),vec3(1.,.985,.925),impact);
        vec3 wash=mix(vec3(.035,.076,.15),uP[1],.28);
        float fall=smoothstep(.07,.78,dist+.045*sin(angle*3.));
        col=mix(paper,wash,fall*(.93-.22*impact));
        col+=.018*(h2(floor(gl_FragCoord.xy))-.5);
        float ink=0.,light=0.;
        for(int i=0;i<3;i++){
          float layer=float(i), count=105.+layer*64.;
          float a=fract(angle/6.283185+.5+layer*.17)*count;
          float id=floor(a)+layer*341.+uA*19.;
          float shift=h(id*3.7);
          float start=.105+.32*h(id*2.1)+mod(time*(.7+h(id))+.21*shift,.13);
          float end=start+.09+.65*h(id*4.1);
          float along=clamp((dist-start)/(end-start),0.,1.);
          float taper=smoothstep(0.,.30,along)*(1.-smoothstep(.72,1.,along));
          float side=abs(fract(a)-.15-.70*shift)*6.283185*dist/count;
          float width=(.00032+.00105*h(id*2.4))*taper;
          float stroke=(1.-smoothstep(width,width+.00072,side))*taper;
          if(i==0) ink=max(ink,stroke); else light=max(light,stroke);
        }
        col=mix(col,vec3(.04,.035,.10),ink*.83);
        col=mix(col,vec3(1.,.99,.91),light*.94);
        // Short splinters at impact, with open space around the hand.
        float spoke=(angle+3.141593)*5.73, idS=floor(spoke);
        float flick=abs(fract(spoke)-.5)*dist;
        float burst=smoothstep(.05,.09,dist)*(1.-smoothstep(.10,.11+.15*h(idS),dist));
        col=mix(col,vec3(.88,.27,.045),impact*burst*(1.-smoothstep(.001,.006,flick))*.7);
        // Curved, tapering ink strokes centred on the projected shoulder.
        // Draw behind the silhouette to keep the fingers readable.
        vec2 d=(vU-uArc.xy)*vec2(uAsp,1.);
        float r=length(d), armRadius=abs(uArc.z);
        float theta=atan(d.y,d.x)-uArc.w;
        float arc=mod(sign(uArc.z)*theta+6.283185,6.283185);
        float band=(r-armRadius)*125.;
        float pen=0.;
        for(int k=0;k<9;k++){
          float j=float(k), tail=.42+1.1*h(j+3.);
          float f=clamp(arc/tail,0.,1.);
          float edge=abs(band-(j-4.)*(.55+h(j)*.9)+f*f*(3.+j*.24));
          float width=(.035+.074*h(j+7.))*(1.-f);
          pen=max(pen,(1.-smoothstep(width,width+.08,edge))*(1.-f)*smoothstep(.025,.16,arc));
        }
        col=mix(col,vec3(.08,.065,.14),pen*.54);
        gl_FragColor=vec4(mix(col,vec3(1.),uFl*.23),1.); }` })); this.pm.position.set(.5, .5, 0); this.pm.frustumCulled = false; this.page.add(this.pm);
    this.q0 = Q(); this.v = Array.from({ length: 10 }, () => V());
  }
  dispose() { this.pm.geometry.dispose(); this.pm.material.dispose(); }
  tone(k, art) { this.u.uA.value = art || 0; (Array.isArray(k) ? k : INK[k]).forEach((c, i) => this.u.uP.value[i].set(c)); }

  // ---------- before the press: she is still moving, the lens hangs in front of her where the ball will be met ----------
  whip(p, C, gold) { if (this.on) return; this.p = p; this.c = this.g.ch.get(p); this.an = this.g.an.get(p); this.on = true; this.mode = 'whip'; this.t = 0; this.C = V(C.x, C.y, C.z); this.k = 0; this.bo = null; { const L = gold && LOOK[p.key]; this.tone(L?.ink || (gold ? 'gold' : p.team ? this.g.away : 'gale'), L?.page); } this.sd = p.d.lefty ? 1 : -1; }
  // ---------- the press: palm and ball ----------
  hit(p, pos, vel, o = {}) {
    const was = this.on; this.p = p; this.c = this.g.ch.get(p); this.an = this.g.an.get(p); this.on = true; this.mode = 'hold'; this.t = 0; this.T = o.T || .70; this.rel = this.T - (o.out || .17); this.view = o.view ?? 0; this.big = !!o.big; this.C = V(pos.x, pos.y, pos.z); this.d = V(vel.x, 0, vel.z).normalize(); this.dv = V(vel.x, vel.y, vel.z).normalize(); this.sd = p.d.lefty ? 1 : -1; { const L = (o.big || o.art) && LOOK[p.key]; this.tone(L?.ink || (o.big ? 'gold' : p.team ? this.g.away : 'gale'), o.art ? L?.page : 0); } this.set = false; this.said = false; if (!was) this.k = 0;
    this.n = V().copy(this.d).multiplyScalar(-.75).addScaledVector(UP, .66).normalize(); this.side = V().crossVectors(UP, this.d).normalize(); // to the left of the way the ball goes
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
    const c = this.c, s = c.scale, sd = this.sd, u = sd > 0 ? 7 : 14, f = u + 1, h = u + 2, [a, b, n, F, P, N, w, pole] = this.v; n.copy(this.n); F.copy(UP).multiplyScalar(.84).addScaledVector(this.d, .54).addScaledVector(this.side, -sd * .12).normalize(); F.addScaledVector(n, -F.dot(n)).normalize(); P.copy(n).multiplyScalar(-1);
    const palm = BALL_R + .010, up_ = this.up_ = this.up_ || V(); if (!this.set) { // the picture is built around what her arm can reach: the ball sits where the palm is
      this.set = true; const S = c.wp[u], l = (c.wp[f].distanceTo(S) + c.wp[h].distanceTo(c.wp[f])) * .996; up_.copy(this.C).addScaledVector(n, BALL_R).sub(S).normalize(); up_.copy(UP).addScaledVector(this.d, .63).addScaledVector(this.side, sd * .22).normalize(); w.copy(S).addScaledVector(up_, l); this.C.copy(w).addScaledVector(F, .072 * s).addScaledVector(n, -.022 - BALL_R); }
    a.copy(this.C).addScaledVector(n, palm); w.copy(a).addScaledVector(F, -.072 * s).addScaledVector(n, .012); pole.copy(this.d).multiplyScalar(-.7).addScaledVector(UP, -.4).addScaledVector(this.side, sd * .8);
    // Uncoil into contact. Move the wrist back and flex the elbow before extension.
    const wind = this.wind, power = this.an.power;
    // The guide arm reaches first, then the elbow drives down past the ribs.
    const off = sd > 0 ? 14 : 7, out = this.side.clone().multiplyScalar(-sd);
    const target = c.wp[off].clone().addScaledVector(out, s * (.04 + .06 * (1-wind)))
      .addScaledVector(this.d, s * (.27 + .065 * wind)).addScaledVector(UP, s * (-.13 + .45 * wind));
    const poleOff = out.clone().addScaledVector(UP, -.67).addScaledVector(this.d, -.9);
    this.an.bend(off, off+1, off+2, target, poleOff, 1, { dir: poleOff });
    for (let j = off+2; j <= off+5; j++) this.an.one(j);
    w.lerp(c.wp[u].clone().addScaledVector(this.d, -(.15+.12*power)*s).addScaledVector(this.side, sd*.12*s).addScaledVector(UP, (.29-.10*power)*s), wind);
    this.an.bend(u, f, h, w, pole, 1, { dir: pole }); N.crossVectors(F, P); const m = this.m4 = this.m4 || new THREE.Matrix4(); m.makeBasis(b.copy(F).multiplyScalar(sd), V().copy(P).multiplyScalar(-1), N.clone().multiplyScalar(-sd)); c.wq[h].setFromRotationMatrix(m);
    c.wq[h].premultiply(Q().setFromAxisAngle(this.side, -wind*.93));
    for (const [j, k] of [[h + 1, .012 + .035 * sq], [h + 2, .018 + .055 * sq]]) c.q[j].setFromAxisAngle(Z, -sd * k); for (const j of [h + 1, h + 2, h + 3]) this.an.one(j);
    this.an.wristCap(20, 15);
    if (go > 0) { const S = c.wp[u], ax = V().crossVectors(this.d, UP).normalize(), q = Q().setFromAxisAngle(ax, -go); for (let j = u; j <= h + 3; j++) { c.wq[j].premultiply(q); if (j > u) c.wp[j].sub(S).applyQuaternion(q).add(S); } }
  }
  // true while the film owns the screen
  update(dt) {
    if (!this.on) return false; this.t += dt; this.k += dt; const g = this.g, m = g.m, B = g.ballV; this.u.uT.value += dt;
    if (this.mode === 'whip') { if (this.t > 1.2) { this.end(); return false; } return true; }
    const t = this.t, r = this.rel; if (t >= this.T) { this.end(); return false; }
    // Finger flex through impact and release.
    this.wind = 1 - ss(.02 + .15 * this.an.quickness, .78, t / r);
    const slam = ss(.73, .86, t / r), sq = t < r ? slam * (.80 + .20 * ss(0, r, t)) : Math.max(0, 1 - (t - r) / .035), go = t < r ? 0 : 1.9 * (1 - Math.pow(1 - clamp((t - r) / .15, 0, 1), 2.2)); this.sq = clamp(sq, 0, 1.12);
    this.an.update(m.t, dt * .05, dt, m, m.ball); { const i = this.an.mi; i.set('roar', .13, 9); i.bl = -1; i.next = Math.max(i.next, .8); i.update(dt, 1); } this.grip(Math.min(1, this.sq), go); this.c.clearChest(); this.c.u.uSmP.value.w = 0; this.c.upload();
    B.u.uDn.value.w = B.u.uSq.value.w = 0; return true;
  }

  // ---------- lens ----------
  look(W, H) {
    const c = this.cam, tall = H > W, C = this.C, p = this.p, h = this.c.wp[5], s = p.s, sd = this.sd; c.aspect = W / H; const L = V(); let roll = 0;
    if (this.mode === 'whip') { // right behind the ball's place: palm and ball both come straight at the lens and meet in the middle of the ring
      const u = clamp(this.t / .35, 0, 1), fx = V(0, 0, -s), D = lerp(.62, .50, u); c.fov = tall ? lerp(82, 72, u) : lerp(70, 60, u); roll = sd * lerp(.20, .08, u); c.position.copy(C).addScaledVector(fx, D).addScaledVector(UP, lerp(-.02, .05, u)); L.copy(C).addScaledVector(UP, -D * Math.tan(c.fov * .008727) * .17); }
    else {
      const t = this.t, r = this.rel, e = 1 - Math.exp(-t * 16), push = ss(0, .85*r, t), D = lerp(tall ? 1.12 : 1.56, tall ? .60 : .72, push), sv = this.view === 1; { const q = V(h.x, h.y + .05, h.z).sub(C), k = q.dot(this.cs); L.copy(C).addScaledVector(q, (tall ? .45 : .40) + .36 * (1 - push)).addScaledVector(this.cs, k * (tall ? -.24 : 0) + (tall ? 0 : sd * .16)); }
      if (sv) c.position.copy(C).addScaledVector(this.d, D * .30).addScaledVector(this.side, sd * D * 1.07).addScaledVector(UP, -.20); // from her side, a little below: the whole arm behind the ball
      else c.position.copy(C).addScaledVector(this.cd, D).addScaledVector(this.cs, sd * (this.turned ? -.78 : tall ? -.90 : -.86)).addScaledVector(UP, (tall ? -.19 : -.16) - (this.turned ? .06 : 0)); if (this.wind > 0) {
        const sideView = V().copy(C).addScaledVector(this.side, sd * (tall ? 1.66 : 2.12)).addScaledVector(this.d, .34).addScaledVector(UP, -.95);
        c.position.lerp(sideView, this.wind);
        L.addScaledVector(UP, -.35 * this.wind);
      }
      c.fov = (tall ? 70 : 52) + 16 * (1 - e); roll = sd * lerp(-.12, -.40, push);
      if (t > r) { const v = (t - r) / (this.T - r); c.position.addScaledVector(this.d, .10 * v); c.fov += 22 * v; this.bo = V().copy(this.dv).multiplyScalar(3.2 * v * v + .5 * v); } else this.bo = null; }
    // Dolly back and compensate with focal length. Near hands no longer
    // balloon as they cross the face, while the framing stays the same.
    if (this.mode === 'hold') {
      c.position.sub(L).multiplyScalar(1.32).add(L);
      c.fov = Math.atan(Math.tan(c.fov * Math.PI / 360) / 1.32) * 360 / Math.PI;
    }
    c.up.set(roll, 1, 0); c.lookAt(L); c.updateProjectionMatrix(); c.updateMatrixWorld();
    if (this.mode !== 'whip') { const v = V(h.x, h.y + .05, h.z).project(c), lim = tall ? .46 : .62, over = Math.abs(v.x) - lim; if (over > 0) { const b = V().copy(C).project(c), room = Math.max(0, .50 - Math.sign(v.x) * -b.x), k = Math.min(over, room) * Math.sign(v.x), R_ = V(1, 0, 0).applyQuaternion(c.quaternion); L.addScaledVector(R_, k * Math.tan(c.fov * Math.PI / 360) * c.aspect * c.position.distanceTo(L)); c.lookAt(L); c.updateMatrixWorld(); } } // her face belongs into the picture, too
    return c;
  }
  render(R, W, H) {
    const g = this.g, S = g.scene, cam = this.look(W, H), c = this.c, B = g.ballV, U = this.u, t = this.t, white = this.mode === 'hold'; U.uAsp.value = W / H; U.uM.value = white && t < this.rel ? this.sq : 0; U.uFl.value = white ? Math.max(0, 1 - Math.abs(t - .82*this.rel) / .035) : 0; { const v = V().copy(this.C).project(cam); U.uC.value.set(v.x * .5 + .5, v.y * .5 + .5); }
    const joint = this.sd > 0 ? 7 : 14;
    const pivot = c.wp[joint].clone().project(cam), tip = c.wp[joint + 2].clone().project(cam);
    const x = (tip.x - pivot.x) * W/H, y = tip.y - pivot.y;
    U.uArc.value.set(.5 + pivot.x*.5, .5 + pivot.y*.5, this.sd * Math.hypot(x,y)*.5, Math.atan2(y,x));
    const keep = [], own = new Set([c.group, B.m, B.l]); for (const o of S.children) if (!own.has(o) && o.visible) { o.visible = false; keep.push(o); } const bg = S.background, dm = shared.uDim.value, gl = c.u.uGlow.value, fd = c.u.uFade.value, sv = c.shadow.visible, mv = c.mesh.visible, px = c.px, sn = c.seen, bp = B.m.position.clone(), bv = B.m.visible, far = B.u.uFar.value, hot = B.u.uHot.value, au = R.autoClear;
    S.background = null; shared.uDim.value = 0; c.u.uGlow.value = 0; c.u.uFade.value = 1; c.shadow.visible = false; c.view(9999, true); c.mesh.visible = c.line.visible = true; B.u.uFar.value = 1; B.u.uHot.value = 0; if (white) { B.m.position.copy(this.C); if (this.bo) B.m.position.add(this.bo); // The close-up overrides the match pose and ball centre. Resolve again after both overrides.
      this.visibleBall = displayBall(B.m.position.clone(), [c]);
      const contact = V().copy(this.visibleBall).addScaledVector(this.n, BALL_R).project(cam);
      U.uC.value.set(.5 + .5 * contact.x, .5 + .5 * contact.y);
      B.m.position.copy(this.visibleBall);
      B.l.position.copy(B.m.position); } R.setRenderTarget(null); R.autoClear = false; R.clear(); R.render(this.page, this.pc); R.clearDepth(); R.render(S, cam); R.autoClear = au;
    S.background = bg; shared.uDim.value = dm; c.u.uGlow.value = gl; c.u.uFade.value = fd; c.shadow.visible = sv; c.view(px, sn); c.mesh.visible = c.line.visible = mv; B.u.uFar.value = far; B.u.uHot.value = hot; B.m.position.copy(bp); B.l.position.copy(bp); B.m.visible = bv; for (const o of keep) o.visible = true;
  }
}
