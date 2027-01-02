// Slow-motion replay: every frame of a rally is remembered (bone matrices and the ball),
// so the winning hit can be shown again from cameras that were never there.
import { planFinish } from './finish-plan.js';
import { sampleFlight } from './block-flight.js';
import { displayBall } from './contact.js';
import { feel, LAST, root } from './hand.js';
import { rollFist } from './signs.js';
import * as THREE from './vendor/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// During replay only the shader matrices advance. Reconstruct the collision
// points from those same interpolated matrices without changing the live rig.
const matrix = new THREE.Matrix4();
export function sampleRig(c, rig) {
  if (!rig) {
    rig = {
      scale: c.scale, handPieces: c.handPieces, wp: c.wp.map(() => V()),
      wq: { 9: new THREE.Quaternion(), 16: new THREE.Quaternion() },
      pts: c.pts.map(hand => hand.map(point => point.slice()))
    };
  }
  const B = c.B;
  for (let j = 0; j < 28; j++) {
    const i = j * 12;
    matrix.set(B[i], B[i+1], B[i+2], B[i+3], B[i+4], B[i+5], B[i+6], B[i+7],
      B[i+8], B[i+9], B[i+10], B[i+11], 0, 0, 0, 1);
    rig.wp[j].copy(c.bind[j]).applyMatrix4(matrix);
    if (rig.wq[j]) rig.wq[j].setFromRotationMatrix(matrix.extractRotation(matrix)).normalize();
  }
  for (const k of [0, 1]) feel(c.u.uFg.value, k * 5, c.bind[9], rig.pts[k]);
  return rig;
}

// The facial weights are produced by Mimic on the live clock. Re-use them
// without evaluating the blink timer or talk queue during slow motion.
const features=['uFx','uEP','uLook','uSh','uSweat'];
function readFace(c,frame) {
  frame.w=c.face.live;
  for (const k of features) (frame[k] ??= c.fu[k].value.clone()).copy(c.fu[k].value);
  frame.breath=c.u.uBreath.value;
  frame.mo=c.fu.uMO.value;
  frame.xe=c.fu.uXe.value;
}
function showFace(c,a,b,t) {
  if (!a.w || !b.w) return;
  const w={};
  for (const n of new Set([...Object.keys(a.w),...Object.keys(b.w)])) {
    const l=a.w[n],r=b.w[n];
    w[n]=[lerp(l?.[0]||0,r?.[0]||0,t),lerp(l?.[1]||0,r?.[1]||0,t)];
  }
  for (const k of features) c.fu[k].value.lerpVectors(a[k],b[k],t);
  c.u.uBreath.value=lerp(a.breath,b.breath,t);
  c.fu.uMO.value=lerp(a.mo,b.mo,t);
  c.fu.uXe.value=t<.5 ? a.xe : b.xe;
  const look=c.fu.uLook.value;
  c.face.apply(w,look.x*.0062/.33,look.y*.0042/.33);
}

const STEP = 1 / 75, SPAN = 2.2;

function playbackRate(after) {
  const near=Math.abs(after);
  return after<0 ? lerp(.16,.55,ss(.02,.30,near)) : lerp(.16,.85,ss(.02,.16,near));
}

export class Replay {
  constructor(chars, span = SPAN) { this.span = span; this.ch = [...chars.values()]; this.keys = [...chars.keys()]; this.rigs = []; this.f = []; this.pool = []; this.last = -1; this.on = false; this.marks = {}; }
  record(t, ball, path = ball) {
    if (this.on || t < this.last) return;
    if (t === this.last) {
      // One simulation tick may contain the strike and a block. The
      // impact pause shows them in sequence. Preserve both poses while
      // keeping the block at the original event time.
      const hit=this.f.at(-1);
      if(ball.impact!=='block' || !(hit?.impact==='attack' || hit?.impact==='tip'))return;
      const gap=t-(this.f.at(-2)?.t ?? t-STEP*2);
      if(gap<.00004)return;
      hit.t-=Math.min(STEP,gap*.5);
    }
    // At high refresh rates the return to the match path can land
    // between recording ticks. Retain that endpoint for slow motion.
    if(!ball.contact && !(ball.arc && ball.progress>=1) && t-this.last<STEP)return;
    this.last = t;
    const o = this.pool.pop() || {
      faces: this.ch.map(()=>({})),
      fists: this.ch.map(() => [{}, {}]),
      fingers: this.ch.map(c => c.u.uFg.value.map(v => v.clone())),
      support: this.ch.map(c => c.support.clone()),
      volume: this.ch.map(c => c.volume && new Float32Array(c.volume.field.length)),
      hair: this.ch.map(c=>new Float32Array(9+3*c.u.uSw.value.length)),
      drift: new Float32Array(this.ch.length),
      hem: this.ch.map(c => c.hemFit.clone()),
      seat: this.ch.map(c => c.seat.clone()),
      tug: this.ch.map(c => c.tug.clone()), cloth: this.ch.map(c => c.cloth.clone()), fit: this.ch.map(c => c.fit.clone()),
      B: this.ch.map(c => new Float32Array(c.B.length)), p: this.ch.map(() => V())
    };
    // Retain the simulation centre as well. A failed dig can push the
    // displayed ball up to the forearms for one frame before it lands.
    (o.path ??= V()).copy(path);
    o.arc=ball.arc;
    o.progress=ball.progress;
    o.normal = ball.normal && { ...ball.normal };
    o.impact = ball.impact;
    o.charge = ball.charge;
    o.serveContact = ball.serveContact && { ...ball.serveContact };
    o.contact = !!ball.contact; o.t = t; o.x = ball.x; o.y = ball.y; o.z = ball.z; o.vx = ball.vx; o.vy = ball.vy; o.vz = ball.vz;
    this.ch.forEach((c, i) => {
      readFace(c,o.faces[i]);
      c.u.uFg.value.forEach((v, j) => o.fingers[i][j].copy(v));
      for (let k=0; k<2; k++) {
        const f = c.fists?.[k];
        o.fists[i][k].phase = f?.phase || 0;
        o.fists[i][k].from = f?.from;
      }
      o.hair[i][4]=c.u.uHairLift.value;
      c.u.uBangs.value.toArray(o.hair[i]);
      c.u.uDraft.value.toArray(o.hair[i],5);
      c.u.uSw.value.forEach((v,j)=>v.toArray(o.hair[i],9+3*j));
      o.support[i].copy(c.support);
      if(c.volume)o.volume[i].set(c.volume.field);
      o.drift[i] = c.u.uDrift.value;
      o.hem[i].copy(c.hemFit);
      o.seat[i].copy(c.seat);
      o.tug[i].copy(c.tug); o.cloth[i].copy(c.cloth); o.fit[i].copy(c.fit);
      o.B[i].set(c.B); o.p[i].copy(c.wp[3]);
    });
    this.f.push(o);
    while (this.f.length && t - this.f[0].t > this.span) this.pool.push(this.f.shift());
  }
  clear() { this.pool.push(...this.f.splice(0)); this.last = -1; this.on = false; this.chase = this.finish = null; }
  // Trial setting lasts for this page only. Never override the OS preference.
  static get reduced() {
    return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }
  get ballCam() {
    const requested = Replay.choice ?? (new URLSearchParams(globalThis.location?.search).get('ballcam') === '1');
    return requested && !Replay.reduced;
  }
  get tracking() { return this.chase || this.finish; }
  finishPlan(star,tc) {
    return Replay.reduced || this.f.length<12 ? null : planFinish(this,star,tc);
  }
  // star: the player to follow, tc: moment of contact
  start(star, tc, kind, dir, plan) {
    if (this.f.length < 12 || tc - this.f[0].t < .12) return false;
    this.on = true; this.star = this.keys.indexOf(star); this.sp = star; this.tc = tc; this.kind = kind;
    this.rt = 0; this.dir = dir || 1; this.hit = false; this.shot = kind === 'stuff' ? 2 : 0; this.cut = true;
    this.chase = kind === 'chase' && this.ballCam ? this.flight() : null;
    this.t = Math.max(this.f[0].t + .01, tc - (this.chase ? .05 : .40));
    this.end = Math.min(this.f[this.f.length - 1].t, tc + (this.chase ? .65 : kind === 'stuff' ? .42 : .46));
    // Start partway around the shoulder if the buffer only contains
    // the end of the approach. Do not speed up a shortened replay.
    this.steady = Replay.reduced;
    this.finish = kind==='finish' && !this.steady ? plan || this.finishPlan(star,tc) : null;
    if(this.finish) {
      this.t=this.finish.start;
      this.end=this.finish.end;
      return true;
    }
    this.lead = 0;
    if (!this.chase && kind !== 'stuff') {
      const start=this.t-tc;
      for (let a=-.40; a<start-1e-6; a+=.01)
        this.lead+=Math.min(.01,start-a)/playbackRate(a+.005);
    }
    return true;
  }
  // Keep the strike aligned with the hitting hand. After release only
  // real deflections should steer the lens or trigger a replay fallback.
  flightPoint(frame) {
    return frame.t > this.tc && frame.contact ? frame.path : frame;
  }
  flight() {
    const {tc} = this, end = this.f[this.f.length - 1];
    if (end.t - tc < .1 || end.t - tc > .65 || end.z > -1) return null;
    if(this.f.some(f=>f.t>=tc && (f.impact==='block'||f.arc)))return null;
    const at = t => {
      const [a,b,u] = this.sample(t);
      return V().lerpVectors(this.flightPoint(a),this.flightPoint(b),u);
    };
    const start = at(tc), delta = V().subVectors(end,start), length = delta.length();
    const arc = at((tc+end.t)/2).sub(start).addScaledVector(delta,-.5);
    const forward = V(delta.x,0,delta.z).normalize();
    if (forward.z >= 0 || arc.length() > .95) return null;
    let space = 0;
    for (const b of this.f) {
      if (b.t < tc) continue;
      const u = (b.t-tc)/(end.t-tc);
      const error = V().subVectors(this.flightPoint(b),start).addScaledVector(delta,-u).addScaledVector(arc,-4*u*(1-u));
      if (error.length() > .32) return null;
      // Pick the clearance once, before replay. A last-second dive must
      // neither put a forearm through the lens nor kick the camera back.
      if (u > .62) for (let i=0; i<b.p.length; i++) {
        if (this.keys[i].team !== 1) continue;
        const p=b.p[i], d=Math.hypot(p.x-b.x,p.z-b.z);
        space = Math.max(space, ss(1.75,.95,d));
      }
    }
    return {start,delta,arc,forward,space,centres:new Map(this.ch.map(c=>[c,V()])),duration:clamp(length/5,1.15,1.85)};
  }
  chaseView(cam) {
    const {start,delta,arc,forward,space} = this.chase;
    const u = Math.max(0,(this.t-this.tc)/(this.end-this.tc));
    const shoulder = 1-ss(0,.78,this.rt);
    // Close in only after launch, when the ball clears the hands. Anchor
    // its upper edge in the same place for tall and wide phone screens.
    const near = ss(.10,.84,u), portrait = ss(1.2,.45,cam.aspect);
    const tilt = .345 + (62+18*portrait)*Math.PI/360;
    // Ease in over the hitting shoulder. Keep the ball below centre, the
    // lens level and the same view of the opposite end line all the way down.
    const eye = cam.position.copy(start).addScaledVector(delta,u).addScaledVector(arc,4*u*(1-u));
    eye.addScaledVector(forward,-lerp(1.12+.68*shoulder,.56*Math.cos(tilt)+.54*space,near));
    const side = (this.sp.d?.lefty ? -1 : 1)*.32*shoulder;
    eye.x -= forward.z*side;
    eye.z += forward.x*side;
    eye.y += lerp(.72+.20*shoulder,.56*Math.sin(tilt)+.25*space,near);
    cam.up.set(0,1,0);
    cam.lookAt(eye.x+forward.x,eye.y-.36,eye.z+forward.z);
    cam.fov = lerp(62,80,portrait);
    cam.userData.bend = 0;
  }
  // No control axis to protect on replay. Scout all 360 degrees using
  // the recorded positions at contact. Prefer a clear view of the face
  // and the hitting shoulder, then arc towards the actual flight.
  scout() {
    const [a,b]=this.sample(this.tc), p=a.p[this.star], s=this.sp.s;
    const end=this.sample(this.tc+.11)[1];
    const exit=Math.atan2(b.x-end.x,s*(b.z-end.z));
    const hand=this.sp.d?.lefty ? -1 : 1;
    let best=Infinity;
    for (let i=-18;i<18;i++) {
      const theta=i*Math.PI/18,x=Math.sin(theta),z=s*Math.cos(theta);
      const ex=p.x+2.88*x, ez=p.z+2.88*z;
      if (Math.abs(ex)>8 || Math.abs(ez)>14) continue;
      const arc=Math.atan2(Math.sin(exit-theta),Math.cos(exit-theta));
      let cost=2.4*Math.abs(Math.cos(theta)+.82)+.16*hand*x-.09*this.dir*x+.54*Math.abs(arc);
      for (const q of a.p) {
        if (q===p) continue;
        const dx=q.x-p.x,dz=q.z-p.z,along=dx*x+dz*z;
        if (along>0 && along<3) cost+=ss(.68,.14,Math.abs(dx*z-dz*x))*ss(p.y-.8,p.y,q.y);
      }
      if (cost<best) {
        best=cost;
        this.entry=theta;
        // Finish beside the actual lane. Flying down the centre of the
        // ball path could carry the camera through the attacker's head.
        this.arc=clamp(arc-Math.sign(arc)*.39,-2.36,2.36);
      }
    }
  }
  sample(t) { const F = this.f; let i = 0; while (i < F.length - 2 && F[i + 1].t < t) i++; const a = F[i], b = F[i + 1] || a, u = clamp((t - a.t) / Math.max(1e-5, b.t - a.t), 0, 1); return [a, b, u]; }
  update(dt, cam, ballOut) { // returns false when finished
    this.rt += dt;
    if(this.finish){
      if(this.rt>=this.finish.duration){this.on=false;return false;}
      this.t=this.finish.sample(this.rt);
    } else if (this.chase) {
      const u = (this.rt-.30)/this.chase.duration;
      this.t = u < 0 ? this.tc-.05*ss(.30,0,this.rt) : lerp(this.tc,this.end,ss(0,1,u));
    } else {
      this.t += dt * playbackRate(this.t-this.tc);
    }
    if (!this.finish && this.t >= this.end) { this.on = false; return false; }
    const [a,b,u]=this.poseAt(this.t,ballOut);
    if (this.finish) this.finish.view(cam,ballOut);
    else if (this.chase) this.chaseView(cam);
    else this.orbitView(dt,cam,ballOut,a,b,u);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.justHit = !this.hit && this.t >= this.tc;
    if (this.justHit) this.hit = true;
    return true;
  }
  // A paired training replay supplies its own shared clock and fixed lens.
  poseAt(t,ballOut) {
    const [a,b,u]=this.sample(t);
    this.ch.forEach((c, i) => {
      // The live skeleton is already celebrating. Cull and select detail
      // from the recorded torso without touching its live world positions.
      if (this.tracking) this.tracking.centres.get(c).lerpVectors(a.p[i],b.p[i],u);
      showFace(c,a.faces[i],b.faces[i],u);
      c.u.uFg.value.forEach((v, j) => v.lerpVectors(a.fingers[i][j], b.fingers[i][j], u));
      for (let k=0; k<2; k++) {
        const p = a.fists[i][k], q = b.fists[i][k];
        if (u === 0 || u === 1 || (!p.phase && !q.phase)) continue;
        const o = k * 5, fingers = c.u.uFg.value, thumb = this.thumb ??= [0,0];
        // The partially closed sample identifies the open pose on its
        // side of a fully closed fist (the next gesture can be different).
        const from = q.phase && (!p.phase || q.phase < p.phase) ? q.from : p.from;
        rollFist(from, lerp(p.phase, q.phase, u), fingers, o, thumb);
        for (let j=o; j<o+4; j++) fingers[j].w = LAST(fingers[j].y);
        fingers[10+k].set(...root(thumb[0], thumb[1], fingers[o+4].z), 0);
      }
      c.hemFit.lerpVectors(a.hem[i], b.hem[i], u);
      c.seat.lerpVectors(a.seat[i], b.seat[i], u);
      c.tug.lerpVectors(a.tug[i], b.tug[i], u); c.cloth.lerpVectors(a.cloth[i], b.cloth[i], u);
      const ha=a.hair[i], hb=b.hair[i], bangs=c.u.uBangs.value;
      c.u.uHairLift.value=lerp(ha[4],hb[4],u);
      for(let k=0;k<4;k++) {
        bangs.setComponent(k,lerp(ha[k],hb[k],u));
        c.u.uDraft.value.setComponent(k,lerp(ha[5+k],hb[5+k],u));
      }
      c.u.uSw.value.forEach((v,j)=>{
        const k=9+3*j;
        v.set(lerp(ha[k],hb[k],u),lerp(ha[k+1],hb[k+1],u),lerp(ha[k+2],hb[k+2],u));
      });
      c.support.lerpVectors(a.support[i], b.support[i], u);
      if(c.volume){
        const field=c.volume.field, l=a.volume[i], r=b.volume[i];
        for(let j=0;j<field.length;j++)field[j]=lerp(l[j],r[j],u);
      }
      c.u.uDrift.value = lerp(a.drift[i], b.drift[i], u);
      c.fit.lerpVectors(a.fit[i], b.fit[i], u);
      const A = a.B[i], B = b.B[i], o = c.B;
      for (let k = 0; k < o.length; k++) o[k] = A[k] + (B[k] - A[k]) * u;
      if (c.court) c.floorBounds();
    });
    const touch = a.contact && u<1 ? a : b;
    ballOut.normal = touch.normal;
    ballOut.impact = touch.impact;
    ballOut.charge = touch.charge;
    ballOut.serveContact = (u < .5 ? a : b).serveContact;
    ballOut.contact = a.contact || b.contact;
    const A = this.tracking ? this.flightPoint(a) : a, B = this.tracking ? this.flightPoint(b) : b;
    ballOut.x = lerp(A.x, B.x, u); ballOut.y = lerp(A.y, B.y, u); ballOut.z = lerp(A.z, B.z, u);
    ballOut.vx = b.vx; ballOut.vy = b.vy; ballOut.vz = b.vz;
    // Held frames can share the first point of the arc. A final sample
    // can fall beyond it. Keep the recorded centres at both boundaries.
    const arc=a.arc && a.arc===b.arc ? a.arc : null;
    if(arc && u>0 && u<1){
      const progress=lerp(a.progress,b.progress,u);
      const point=sampleFlight(arc,progress,V()), end=V();
      if(progress>1){
        point.lerp(b,(progress-1)/(b.progress-1));
      }else{
        const left=sampleFlight(arc,a.progress,end);
        const fade=b.progress<=1 ? 1-u : (1-progress)/(1-a.progress);
        point.addScaledVector(left.sub(a),-fade);
        if(b.progress<=1)point.addScaledVector(sampleFlight(arc,b.progress,end).sub(b),-u);
      }
      ballOut.x=point.x;ballOut.y=point.y;ballOut.z=point.z;
    }
    if (this.finish && t>this.tc+.045)ballOut.contact=false;
    if (ballOut.contact || arc) {
      this.ch.forEach((c, i) => { this.rigs[i] = sampleRig(c, this.rigs[i]); });
      const point = displayBall(ballOut, this.rigs);
      ballOut.x = point.x; ballOut.y = point.y; ballOut.z = point.z;
    }
    return [a,b,u];
  }
  stillView(cam) {
    this.steadyAspect=cam.aspect;
    this.cut=false;
    const [a]=this.sample(this.tc);
    const hit=V().copy(a), end=V().copy(this.sample(this.end)[1]);
    const d=V().subVectors(end,hit);
    d.y=0;
    if(d.lengthSq()<1) d.set(0,0,-this.sp.s);
    d.normalize();
    const tall=ss(1.1,.50,cam.aspect);
    const skew=lerp(1.29,.38,tall)*this.dir;
    d.applyAxisAngle(V(0,1,0),skew);
    const target=hit.clone().lerp(end,.43);
    target.y=1.72;
    const eye=cam.position.copy(target).addScaledVector(d,-7);
    eye.y+=3;
    cam.up.set(0,1,0);
    cam.lookAt(target);
    cam.fov=lerp(49,72,tall);
    cam.userData.bend=0;
    const inv=cam.quaternion.clone().invert();
    const half=Math.tan(cam.fov*Math.PI/360);
    let extra=0;
    const margin=(point,size)=>{
      const p=V().subVectors(point,eye).applyQuaternion(inv);
      extra=Math.max(extra,p.z+Math.max((Math.abs(p.x)+size)/cam.aspect,
        Math.abs(p.y)+size)/(half*.84));
    };
    for(const f of this.f) {
      if(f.t<this.t-.08 || f.t>this.end+.05)continue;
      margin(f,.15);
      if(f.t<=this.tc+.055)margin(f.p[this.star],.61);
    }
    eye.addScaledVector(cam.getWorldDirection(V()),-extra);
  }
  orbitView(dt,cam,ballOut,a,b,u) {
    const p = V().lerpVectors(a.p[this.star], b.p[this.star], u), s = this.sp.s, D = this.dir; let P = V(), L = V(), fov = 40; const after = this.t - this.tc;
    cam.userData.bend=0;
    if (this.steady) {
      // Hold a single court angle through the entire replay. Include
      // the hands, the run-up and all recorded deflections in the fit.
      if (this.cut || this.steadyAspect!==cam.aspect) this.stillView(cam);
      return;
    }
    if (this.kind === 'stuff') { const q = this.rt; P.set(p.x + D * 3.0, 2.95 - q * .12, -s * 1.5); L.set(p.x, 2.35, 0); fov = 38; }
    else {
      // Carry the orbit through impact and pick up the outgoing ball
      // without switching cameras. Stay above the tape on the far side.
      if (this.cut) this.scout();
      // Move around the shoulder in viewing time. The ball slows to 0.16x
      // at the palm, then accelerates fivefold. Driving the orbit and zoom
      // from that clock made the camera whip across a diagonal kill.
      const clock=this.rt+this.lead;
      const turn=ss(0,1.7,clock), chase=ss(1.01,1.73,clock);
      const angle=this.entry+this.arc*turn;
      const ball=V().copy(ballOut), toss=1-ss(-.38,-.075,after);
      const distance=2.81+1.55*toss+.85*chase;
      L.copy(p); L.y+=.19;
      L.lerp(ball,.405+.095*toss+.595*chase);
      // Clear the tape and open the frame above the landing zone.
      const high=L.y+.37+.47*ss(1.13,1.82,clock);
      const height=(high+2.90+Math.hypot(high-2.90,.50))*.5;
      P.set(L.x+distance*Math.sin(angle),height,L.z+s*distance*Math.cos(angle));
      fov=46+11*toss+14*chase;
      cam.userData.bend=.32*ss(-.28,-.045,after)*(1-ss(0,.16,after));
    }
    if (this.cut) { this.P = P.clone(); this.L = L.clone(); this.cut = false; } else { const k = 1 - Math.exp(-dt * 13); this.P.lerp(P, k); this.L.lerp(L, k); } cam.position.copy(this.P); cam.up.set(0,1,0); cam.lookAt(this.L); cam.fov = cam.aspect < 1 ? fov * 1.35 : fov;
  }
}
