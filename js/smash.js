// The impact insert is a second view of the court pose. Never take over the input camera.
import { displayBall } from './contact.js';
import { blockFlight, sampleFlight } from './block-flight.js';
import { touchBall } from './ink7.js';
import { projectLens } from './lens.js';
import * as THREE from './vendor/three.module.min.js';
import { shared } from './figure.js';
import { BALL_R, byTeam } from './config.js';
import { PANEL } from './camera.js';
import { LOOK, SIGNATURE } from './arts.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const UP = V(0, 1, 0);
// ground, two tones, light, dark
const INK = byTeam({ gold: ['#1a2358', '#2f4bb8', '#ffb21f', '#fff3cf', '#0e1230'], gale: ['#0f6f86', '#2aa9bd', '#7fd6dc', '#f4fdff', '#123a5c'], iron: ['#2b2620', '#5c4a2a', '#ffc53a', '#fff2cc', '#0f0d0a'], bolt: ['#2c1a63', '#6a3fe0', '#a98bf5', '#f3edff', '#160b38'], tide:['#032e41','#0b7571','#54d5c3','#eafffb','#031322'],
  beat:['#521c21','#be3623','#ffa36a','#ffffdb','#280813'],
  pine:['#18351e','#226037','#7ec584','#fff9c6','#06180b'],
  flare:['#162054','#2352dc','#84afff','#fff0f8','#090826'], crown: ['#4a1024', '#a3203f', '#ee8296', '#ffeef1', '#22060f'] });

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
          float layer=float(i), count=39.+layer*21.;
          float a=fract(angle/6.283185+.5+layer*.17)*count;
          float id=floor(a)+layer*341.+uA*19.;
          float shift=h(id*3.7);
          float start=.22+.32*h(id*2.1)+mod(time*(.7+h(id))+.21*shift,.13);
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
        col=mix(col,vec3(.88,.27,.045),impact*burst*(1.-smoothstep(.001,.006,flick))*.21);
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
  }
  dispose() { this.pm.geometry.dispose(); this.pm.material.dispose(); }
  tone(k, art) { this.u.uA.value = art || 0; (Array.isArray(k) ? k : INK[k]).forEach((c, i) => this.u.uP.value[i].set(c)); }

  // The existing comic insert is already after the contact judgement. A
  // longer presentation is safe only when there is no live return prompt.
  canOrbit(e, down) {
    const {m,demo,dr}=this.g;
    // BigHit already checks the released ball. Reserve the full lap for
    // a clean finish, never while the other side could still play it.
    if(this.g.onCourt && (!down || m.rally-(this.lastLap??-10)<6))return false;
    if(demo || dr || m.human!==0 || e.p.team || e.tip || e.kind!=='spike' ||
       m.beat && !m.beat.done || m.over || m.attackInfo?.kind==='stuff' ||
       m.rally-(this.lastLap??-10)<3 || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      return false;
    return true;
  }

  // Wind the actual court camera around the hitter. A trapezoidal speed
  // profile keeps both ends still without whipping past the blocking side.
  orbit(cam) {
    const lap=this.lap, u=clamp(this.t/this.T,0,1);
    // A wide set has farther to travel than a charged close-up.
    // Share the move between the approach and the turn, so their
    // peak speeds don't add up on the first quarter of a lap.
    const distance=Math.hypot(cam.position.x-lap.centre.x,cam.position.z-lap.centre.z);
    const wide=lap.wide??=ss(5,10,distance);
    const ramp=.135+.065*wide;
    const phase=(u<ramp ? .5*u*u/ramp : u>1-ramp ? 1-ramp-.5*(1-u)**2/ramp : u-.5*ramp)/(1-ramp);
    const ball=this.C, body=lap.centre;
    // A stretching block needs space for the hitter and the second
    // contact throughout the orbit, even during the initial compression.
    const reach=lap.reach??Math.hypot(body.x-ball.x,body.z-ball.z);
    const slim=clamp((.5-cam.aspect)/.125,0,1);
    const spread=ss(.38,.86,reach)*ss(.82,.48,cam.aspect);
    const mix=ss(0,.265-.058*spread-.029*slim,u)*(1-ss(.714,1,u));
    const x=cam.position.x-body.x,z=cam.position.z-body.z;
    const a=Math.atan2(x,z);
    if(lap.start==null)lap.start=a;
    const theta=lap.start+Math.atan2(Math.sin(a-lap.start),Math.cos(a-lap.start))*(1-mix)+lap.side*phase*Math.PI*2;
    const sx=Math.sin(theta), sz=Math.cos(theta);
    // Crest above the tape *before* crossing the net. Clear a raised
    // hand on the far side while keeping the hitter and ball in profile.
    const high=ss(.88,-.42,sz);
    const punch=ss(.16,.41,u)*(1-ss(.56,.79,u));
    const reachWide=ss(.74,1.08,reach);
    const room=(.6+.4*slim)*spread;
    const space=.40*room+(.11+.13*slim)*spread*reachWide;
    const travel=lerp(mix,ss(0,.36,u)*(1-ss(.64,1,u)),wide);
    const radius=lerp(distance,2.44+.12*slim-.46*punch+Math.max(0,reach-.48)+space,travel);
    // Keep the far shoulder below the ball on the way back from a long reach.
    const clear=ss(.52,.86,reach)*ss(.5,.68,u);
    const y=lerp(cam.position.y,ball.y-1.13+1.75*high+1.27*clear*(1-high),mix);
    const eye=lap.eye.set(body.x+sx*radius,y,body.z+sz*radius);
    // A setter may still be reaching up on a quick. Rise smoothly
    // over her fingertips before they enter the lens, leaving both
    // ends of the orbit exactly on the continuous broadcast rail.
    let lift=0;
    if(this.g?.onCourt && this.g.ch && mix>0){
      for(const [p,c] of this.g.ch){
        if(!p.on || p===this.p)continue;
        for(const i of [5,9,16]){
          const q=c.wp[i], gap=q.y+1.06-y;
          if(gap<=0)continue;
          const dx=q.x-eye.x, dz=q.z-eye.z;
          lift=Math.max(lift,gap*ss(4.3,1.4,Math.hypot(dx,dz)));
        }
      }
      eye.y+=lift*ss(0,.85,mix);
    }
    const at=lap.at.lerpVectors(body,ball,.49+(.095-(.06+.016*slim)*spread)*punch);
    // Rotate the unmodified lens by the same azimuth before blending
    // towards the close framing. Level the blend on its way in and out.
    lap.turn.setFromAxisAngle(UP,theta-a);
    cam.quaternion.premultiply(lap.turn);
    lap.look.setFromRotationMatrix(lap.mat.lookAt(eye,at,UP));
    cam.position.copy(eye);
    cam.quaternion.slerp(lap.look,mix);
    if(mix>0 && mix<1)cam.lookAt(at.set(0,0,-1).applyQuaternion(cam.quaternion).add(eye));
    const tall=clamp((1.15-cam.aspect)/.7,0,1);
    const take=ss(0,.135,u)*(1-ss(.22,.35,u));
    const lens=44+24*tall-3*punch+room*(8+5*punch)+slim*(2.8+.7*spread);
    cam.fov=lerp(cam.fov,lens,mix)+take*reachWide*room*4.5;
    cam.userData.bend=lerp(cam.userData.bend||0,.23+.17*punch-.048*room,mix);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  // Only a confirmed charged strike can buy the extra contact frames.
  // Timing already scheduled for a return, a drill or a signature orbit
  // takes priority. Never insert another stop as the orbit closes.
  strikeHold(e,base) {
    const {m,dr,demo,onCourt}=this.g;
    if(!onCourt || dr || demo || !e.charge || e.tip || e.kind==='roll' ||
       e.p.team!==m.human || (m.beat && !m.beat.done)) return base;
    const serve=e.type==='serve';
    const end=serve ? (m.attackInfo?.style==='float' ? .142 : .196) : .224;
    return lerp(base,Math.max(base,end),ss(.08,1,e.charge));
  }

  // Two contacts can land in the same simulation step. Preserve the
  // extra palm time once, then spend the usual frames crossing the
  // gap and showing the block. The sound and sparks use the same clock.
  blockHold(block){
    return (block.result==='stuff' ? .09 : block.blast ? .07 : .035) + (this.pair?.extra||0);
  }
  deflect(hit,block){
    this.pair=null;
    if(!this.g.onCourt || block?.type!=='block' || hit?.type!=='attack' || hit.time!==this.g.m.t ||
       hit.p!==block.hitter || !hit.pos || !block.pos)return 0;
    const extra=this.on ? 0 : this.strikeHold(hit,.074)-.074;
    const stop=this.on ? Math.min(.25,this.T*.48) :
      extra+(block.result==='stuff' ? .062 : block.blast ? .048 : .029);
    if(this.on)this.stopAt=stop;
    if(this.lap){
      const c=this.lap.centre;
      const reach=b=>Math.hypot(c.x-b.x,c.z-b.z);
      this.lap.reach=Math.max(reach(hit.pos),reach(block.pos));
    }
    this.pair={hit,block,stop,extra,age:0};
    return stop;
  }
  // One visual centre for the match, the recorder and slow-motion tools.
  // The physics path stays in m.ball for scoring and the next defender.
  present(ball,meet,dt){
    const {m,ch}=this.g;
    if(meet){
      const hit=displayBall(this.contact(ball,meet,dt),ch.values());
      if(hit.impact!=='block'){
        this.exit=null;
        return hit;
      }
      if(this.exit?.event!==meet){
        const arc=blockFlight(hit,ch,m.t,meet.p);
        this.exit={event:meet,path:ball.path,arc};
      }
      const {arc}=this.exit;
      return arc?{...hit,arc,progress:0}:hit;
    }
    const exit=this.exit;
    if(exit){
      const arc=exit.arc;
      if(arc && exit.path===ball.path && m.t>=arc.t && !ball.held){
        const progress=(m.t-arc.t)/arc.duration;
        if(progress>=1)this.exit=null;
        const pos=progress>=1?ball:sampleFlight(arc,progress,V());
        return displayBall({...ball,x:pos.x,y:pos.y,z:pos.z,arc,progress},ch.values());
      }
      this.exit=null;
    }
    return displayBall(ball,ch.values());
  }
  contact(ball,meet,dt){
    const pair=this.pair, ch=this.g.ch;
    const resolve=e=>touchBall(ball,ch.get(e.p),e,BALL_R);
    const pad=meet.type==='recv' && ch.get(meet.p)?.cushion;
    if(pad) {
      const b=resolve({...meet,pos:pad.pos});
      return {...b,cushion:pad};
    }
    if(!pair || pair.block!==meet || pair.hit.time!==this.g.m.t)return resolve(meet);
    const time=pair.age, hold=pair.extra+(pair.stop-pair.extra)*.34;
    pair.age+=dt;
    if(time>=pair.stop-1e-5){
      this.pair=null;
      return resolve(meet);
    }
    const first=resolve(pair.hit);
    if(time<=hold)return first;
    const last=resolve(meet), t=(time-hold)/(pair.stop-hold);
    return {...ball,x:lerp(first.x,last.x,t),y:lerp(first.y,last.y,t),z:lerp(first.z,last.z,t)};
  }

  // Only Game.bigHit can open this insert, after the attack event.
  hit(p, pos, vel, o = {}) {
    this.p = p;
    this.c = this.g.ch.get(p);
    this.on = true;
    this.mode = 'hold';
    this.t = 0;
    this.T = o.T || .70;
    this.sd = p.d.lefty ? 1 : -1;
    this.C = V().copy(pos);
    if(o.orbit) {
      this.lastLap=this.g.m.rally;
      this.g.dir.orbitAttack=this.g.m.attackInfo;
      this.lap={centre:this.c.wp[4].clone(),side:-this.sd,eye:V(),at:V(),
        turn:new THREE.Quaternion(),look:new THREE.Quaternion(),mat:new THREE.Matrix4()};
    }
    this.normal=V(vel.x,vel.y,vel.z).normalize();
    this.force=clamp(Math.hypot(vel.x,vel.y,vel.z)/29,.66,.98);
    this.g.glint.visible = false;
    const L = (o.big || o.art) && LOOK[p.key];
    this.tone(L?.ink || (o.big ? 'gold' : p.team ? this.g.away : 'gale'), o.art ? L?.page : 0);
    const fx = this.g.fx;
    // Keep the physical compression, recoil and orbit on the court.
    // The matchup screen and the isolated illustration viewer still
    // own their own layouts.
    if(this.g.onCourt){
      fx.holdImpact=true;
      this.rake=SIGNATURE[p.key]?.rake ?? .68;
      this.intensity=this.g.m.matchPoint()===p.team ? 1 : o.big || o.art ? .85 : .58;
      return;
    }
    const panel = () => {};
    panel.paint = (r,w,h) => this.render(r,w,h);
    this.panel = panel;
    this.framed=false;
    // Save the wider double exposure for a signature or match point.
    // Stagger the cuts inside the existing freeze, eyes before palm.
    const cue=SIGNATURE[p.key];
    this.rake=cue?.rake ?? .68;
    const eyes=this.eyes=PANEL.eyes(this.c,LOOK[p.key]?.c || (p.team ? '#7246db' : '#f64220'),this.rake);
    panel.strike = eyes.strike = true;
    const wide=fx.W>fx.H, last=this.g.m?.matchPoint?.()===p.team && p.team!=null;
    this.intensity=last ? 1 : o.big || o.art ? .85 : .58;
    const key=last || o.big || o.art;
    const span=wide ? Math.min(.74,1.45*fx.H/fx.W) : 1.015;
    const height=key ? (wide ? .225 : Math.min(.154,.316*fx.W/fx.H)) :
                       (wide ? .146 : Math.min(.109,.207*fx.W/fx.H));
    const left=p.d.lefty, lead=cue?.beat ?? .045;
    const split=.617+.065*(this.rake-.68), slant=.08+.106*Math.abs(this.rake);
    const xy=(x,y)=>[.5+(left?.5-x:x-.5)*span,.871-(1-y)*height+(x-.5)*this.rake*.066];
    const palm=[xy(split,1),xy(1,1),xy(1,0),xy(split-slant,0)];
    const gaze=[xy(0,1),xy(split-.009,1),xy(split-slant-.009,0),xy(0,0)];
    if (left) { palm.reverse(); gaze.reverse(); }
    // Keep the middle of the orbit open for the profile view.
    const panelLife=this.lap ? .44 : this.T;
    fx.panel(0,palm,panelLife,panel,{from:left?'left':'right',quick:.034+lead*.4,delay:Math.min(lead,this.T*.16)});
    fx.panel(1,gaze,panelLife,eyes,{from:left?'right':'left',quick:.035+lead*.7});
  }
  // where it comes down: the lens lies on the floor beside the spot, the ball goes flat, the boards answer
  land(q, side, o = {}) { this.fl = { t: 0, T: o.T || .34, x: q.x, z: q.z, a: (side < 0 ? 1 : -1) * .55, s: Math.sign(q.z) || 1 }; }
  floor(cam, dt, H, W) { // true while it lasts; moves the main camera and squashes the ball
    const F = this.fl; if (!F) return false; F.t += dt; const B = this.g.ballV, u = B.u.uDn.value; if (F.t >= F.T) { this.fl = null; u.w = 0; return false; } const t = F.t, tall = H > W, k = (1 - Math.pow(1 - clamp(t / .05, 0, 1), 3)) * (1 - ss(F.T - .06, F.T, t)) * (1 + .12 * Math.sin(t * 75) * Math.exp(-t * 12)), R = lerp(tall ? .56 : .50, tall ? .47 : .42, t / F.T), dz = -F.s; B.compress({x:0,y:1,z:0},k,true); B.m.position.set(F.x, BALL_R, F.z); B.l.position.copy(B.m.position); B.u.uHot.value = 0; B.u.uFar.value = 1; B.u.uSq.value.w = 0;
    cam.position.set(F.x + Math.sin(F.a) * R, .125 + .03 * t / F.T, F.z - dz * Math.cos(F.a) * R); cam.up.set(0, 1, 0); cam.fov = (tall ? 64 : 46) + 14 * Math.exp(-t * 22); cam.lookAt(F.x, .115, F.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return true;
  }
  end() {
    this.g.fx.holdImpact=false;
    this.stopAt=null;
    this.pair=null;
    this.lap=null;
    this.on = false;
    this.mode = '';
    if (this.panel && this.g.fx.panels[0]?.camFn === this.panel) this.g.fx.dropPanel(0,0);
    if (this.eyes && this.g.fx.panels[1]?.camFn === this.eyes) this.g.fx.dropPanel(1,0);
    this.panel = this.eyes = null;
    this.g.ballV.u.uDn.value.w = 0;
  }

  update(dt) {
    if (!this.on) return;
    this.t += dt;
    if (this.t >= this.T) return this.end();
    this.u.uT.value += dt;
    const b=this.g.display || this.g.m.ball;
    this.C.copy(b);
    // Tie compression to the hand, even on a longer comic insert.
    // Reach full load in one or two frames, then release just once.
    // Each hand loads and releases once. Do not keep squashing the
    // ball in the gap, or trigger the first strike again at the net.
    const elapsed=this.t-dt, lead=Math.min(dt,.026);
    const phase=this.stopAt!=null ?
      (elapsed+1e-5<this.stopAt ? (elapsed+lead)/Math.min(.105,this.stopAt*.52) : (elapsed+lead-this.stopAt)/.17) :
      this.t/Math.min(.22,this.T);
    const load=ss(0,.14,phase)*(1-ss(.24,.92,phase));
    const charged=b.contact && b.impact==='attack' && b.charge && this.stopAt==null;
    // The burst lives in the opening beat of a long orbit. By the time
    // the camera shows the opposite shoulder the ball has unloaded.
    const weight=charged ? ss(.08,1,b.charge) : 0;
    const dwell=ss(0,.075,phase)*(1-ss(.70,1.1,phase));
    this.g.ballV.compress(b.normal||this.normal,lerp(load*this.force,dwell,weight));
  }

  // A compact reaction on a confirmed support play. Never claim a
  // slot in front of a decision, or carry an insert into the next one.
  reply() {
    const {m,fx,ch}=this.g;
    if (!m) return;
    const p=m.lastTouch, pending=m.beat && !m.beat.done;
    const busy=this.on || pending || m.over || m.state==='point' || this.g.demo;
    if (busy && this.glance && fx.panels[1]?.camFn===this.glance) fx.dropPanel(1,0);
    if (this.touch===p) return;
    this.touch=p;
    if (!p || busy || m.human!==0 || this.g.dr || this.lastCut!=null && m.rt-this.lastCut<1.6) return;
    const cue=SIGNATURE[p.key], e=this.g.inkMeet;
    if (!cue || fx.panels.some(x=>x?.l>0)) return;
    const impact=this.g.an?.get(p)?.impact;
    if (impact?.strength>.60 && Math.abs(m.t-impact.t)<.08 && ch.get(p)?.court) {
      const side=cue.rake>0 ? 1 : -1;
      const eyes=this.glance=PANEL.flinch(ch.get(p),LOOK[p.key]?.c || '#183a74',cue.rake);
      eyes.strike=eyes.glance=true;
      const x=.5+.288*side, w=fx.W>fx.H?.105:.171;
      const point=(a,b)=>[x+a*w,.728+.018*a*side+.068*b];
      const shape=[point(-1,1),point(1,1),point(.90,-1),point(-.88,-1)];
      this.lastCut=m.rt;
      fx.panel(1,shape,.33,eyes,{from:side>0?'right':'left',quick:.041});
      return;
    }
    if (cue.play==='hit') return;
    const live=e?.p===p && Math.abs(m.t-e.time)<.08;
    const key=cue.play==='recv' ? live && e.type==='recv' && (e.dive || e.speed>=19) :
      cue.play==='set' ? live && e.type==='set' && (e.zero || e.mix || e.grade==='p' && e.T>.65) :
      cue.play==='blk' ? p.act.k==='blk' && m.offBlock && m.attackInfo?.spd>14 :
      m.attackInfo?.p===p && m.attackInfo.serve;
    const c=ch.get(p);
    if (!key || !c?.court) return;
    this.lastCut=m.rt;
    const {rake,beat}=cue, side=rake>0?1:-1;
    const eyes=this.glance=PANEL.eyes(c,LOOK[p.key]?.c || ({i:'#ad650e',b:'#6543ad',c:'#aa2745'})[p.key[0]] || '#b02c20',rake);
    eyes.strike=eyes.glance=true;
    const x=.5+.158*side, w=fx.W>fx.H?.184:.303, y=.808;
    const point=(a,b)=>[x+a*w,y+.035*a*rake+.05*b];
    const shape=[point(-1,1),point(1,1),point(.91,-1),point(-.94,-1)];
    fx.panel(1,shape,.145+beat*1.5,eyes,{from:side>0?'right':'left',quick:.031+beat*.5});
  }

  // On a low-angle shot the hitter's palm can occupy the upper strip.
  // Use the displayed ball (it may be frozen behind the simulation) to
  // choose a free corner once. Yield rather than sliding across the play.
  frameGlance(cam) {
    const {fx,m,display}=this.g, panel=fx.panels[1];
    if (!panel?.camFn.glance || panel.l<=0) return;
    if (m.beat && !m.beat.done) return fx.dropPanel(1,0);
    const pos=projectLens(V().copy(display || m.ball).project(cam),cam);
    const x=.5+.5*pos.x, y=.5+.5*pos.y;
    const margin=BALL_R/Math.max(.2,cam.position.distanceTo(display || m.ball))/
      Math.tan(cam.fov*Math.PI/360)*.65/(1-(cam.userData.bend||0));
    if (y+margin<.65 || pos.z>1) return;
    const left=Math.min(...panel.shape.map(p=>p[0])), right=Math.max(...panel.shape.map(p=>p[0]));
    if (x+margin/cam.aspect<left || x-margin/cam.aspect>right) return;
    if (panel.pinned || panel.l<panel.L-.055) return fx.dropPanel(1,0);
    const side=x<.5?1:-1;
    const span=Math.min(.4,.46/cam.aspect,.475-margin/cam.aspect);
    if (span<.195) return fx.dropPanel(1,0);
    const edge=.5+side*(.486-span/2);
    const tip=(u,v)=>[edge+u*span*.5,.759+.019*u*side+v*.046];
    panel.shape=[tip(-1,1),tip(1,1),tip(.92,-1),tip(-.92,-1)];
    panel.from=side>0?'right':'left';
    panel.pinned=true;
  }

  // Fit both halves together once, before either one slides in. Reserve
  // enough clearance for the camera recoil over the rest of the freeze.
  fitStrike(cam) {
    if (this.framed) return;
    this.framed=true;
    const [palm,gaze]=this.g.fx.panels;
    if (!this.panel || palm?.camFn!==this.panel || gaze?.camFn!==this.eyes) return;
    const centre=projectLens(this.C.clone().project(cam),cam);
    const ball=BALL_R/Math.max(.2,cam.position.distanceTo(this.C))/
      Math.tan(cam.fov*Math.PI/360)*.6/(1-(cam.userData.bend||0));
    const bottom=.5+.5*centre.y+ball+.036;
    const points=palm.shape.concat(gaze.shape);
    const low=Math.min(...points.map(v=>v[1])), high=Math.max(...points.map(v=>v[1]));
    if (bottom<=low) return;
    const scale=clamp((.898-bottom)/(high-low),.40,1);
    for (const v of points) {
      v[0]=.5+(v[0]-.5)*Math.sqrt(scale);
      v[1]=.898-(high-v[1])*scale;
    }
  }

  // Hold the live rail through impact. Only a planned orbit moves
  // here. Compression and ink provide the accent without recoil.
  frame(cam) {
    if(!this.g.onCourt){this.reply();this.frameGlance(cam);}
    if (!this.on) return;
    if(this.stopAt!=null && this.g.display)this.C.copy(this.g.display);
    if(this.lap)this.orbit(cam);
    this.fitStrike(cam);
  }

  // Off-axis camera on the seam between palm and ball. The main view
  // keeps the full wind-up and the blocker in frame throughout the pause.
  look(W,H) {
    const cam=this.cam, c=this.c, sd=this.sd, push=1-Math.exp(-9*this.t/this.T);
    const front=V(0,0,1).applyQuaternion(c.rootQ);
    const side=V().crossVectors(UP,front).normalize();
    const hand=c.wp[sd>0?9:16];
    // A same-frame block can already put the ball well beyond the
    // hitter's hand. Keep the rebound in the panel instead of framing
    // empty space midway between two players.
    const centre=this.g.ballV.m.position;
    const halfHeight=.218-.035*push;
    const margin=halfHeight-1.18*BALL_R;
    const fraction=Math.min(.32-.13*push,margin/Math.max(.001,centre.distanceTo(hand)));
    const focus=centre.clone().lerp(hand,fraction);
    cam.position.copy(focus).addScaledVector(front,.86).addScaledVector(side,-sd*(1.42-.17*push));
    cam.position.y+=.10+.17*(this.rake-.68);
    cam.up.set(-.38*this.rake*sd,1,0);
    cam.lookAt(focus);
    cam.aspect=W/H;
    cam.fov=2*Math.atan(halfHeight/cam.position.distanceTo(focus))*180/Math.PI;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    return cam;
  }

  // FX owns the render target and draws the white gutter and ink border.
  render(R, W, H) {
    const g=this.g, S=g.scene, cam=this.look(W,H), c=this.c, B=g.ballV, U=this.u;
    const phase=this.t/this.T;
    U.uAsp.value=W/H;
    U.uM.value=1-ss(.38,.92,phase);
    U.uFl.value=Math.max(0,1-Math.abs(this.t-.075)/.04);
    const hand=c.wp[this.sd>0?9:16];
    const contact=V().subVectors(hand,this.C).normalize().multiplyScalar(BALL_R).add(this.C).project(cam);
    U.uC.value.set(.5+.5*contact.x,.5+.5*contact.y);
    const joint = this.sd > 0 ? 7 : 14;
    const pivot = c.wp[joint].clone().project(cam), tip = c.wp[joint + 2].clone().project(cam);
    const x = (tip.x - pivot.x) * W/H, y = tip.y - pivot.y;
    U.uArc.value.set(.5 + pivot.x*.5, .5 + pivot.y*.5, this.sd * Math.hypot(x,y)*.5, Math.atan2(y,x));
    const keep = [], own = new Set([c.group, B.m, B.l]);
    const bg=S.background, dm=shared.uDim.value, gl=c.u.uGlow.value, fd=c.u.uFade.value;
    const sv=c.shadow.visible, mv=c.mesh.visible, px=c.px, sn=c.seen, gv=c.group.visible;
    const bv=B.m.visible, far=B.u.uFar.value, hot=B.u.uHot.value, au=R.autoClear;
    try {
      for (const o of S.children) if (!own.has(o) && o.visible) { o.visible=false; keep.push(o); }
      S.background=null;
      shared.uDim.value=c.u.uGlow.value=B.u.uHot.value=0;
      B.u.uFar.value=c.u.uFade.value=1;
      c.shadow.visible=false;
      c.view(9999,true);
      c.group.visible=c.mesh.visible=c.line.visible=B.m.visible=true;
      R.autoClear=false;
      R.render(this.page,this.pc);
      R.clearDepth();
      R.render(S,cam);
    } finally {
      R.autoClear=au;
      S.background=bg;
      shared.uDim.value=dm;
      c.u.uGlow.value=gl; c.u.uFade.value=fd; c.shadow.visible=sv;
      c.view(px,sn); c.mesh.visible=c.line.visible=mv; c.group.visible=gv;
      B.u.uFar.value=far; B.u.uHot.value=hot; B.m.visible=bv;
      for (const o of keep) o.visible=true;
    }
  }
}
