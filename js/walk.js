// The captain explores alone. The other two join her for dialogue and challenges.
// The same bodies as in a match, on the same legs; the lens looks down over her shoulder from the south and comes close when somebody speaks.
import * as THREE from './vendor/three.module.min.js';
import { PLAYERS, TEAMS, SP_COL } from './config.js';
import { Match, Player } from './sim.js';
import { Animator, NATURE } from './anim.js';
import { CityGait } from './city-gait.js';
import { Pepper } from './pepper.js';
import { TeamPrint } from './teamprint.js';
import { Town, COURTS, areaOf } from './town.js';
import { streetSight, behindFacade } from './districts.js';
import { strollPast } from './footway.js';
import { routeTo, reachOf, distanceLeft, bearing } from './itinerary.js';
import { TW, paintTown } from './ground.js';
import { sign } from './signs.js';
import { shared } from './figure.js';
import { ACTIONS, WAITS } from './stories.js';
import { face as mug } from './faces.js';
import { FOLK, WAYS, folk } from './folk.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = Math.hypot, D = Math.PI / 180, turnTo = (a, b) => { let d = (b - a) % 6.283185; if (d > Math.PI) d -= 6.283185; if (d < -Math.PI) d += 6.283185; return d; };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
// Reserve the inner ring for strolling. The same curve runs through
// the walk / jog transition, including when the stick is released.
export function stickSpeed(length) {
  const u=clamp((length-.14)/.86,0,1);
  return RUN*u*(.79+.21*u);
}
const RUN = 5.3, WAKE = 30, FAR = 27, PM = new THREE.Matrix4(), FR = new THREE.Frustum(), SP = new THREE.Sphere();
export const ICON = { pk:'PK', rest:'＋', train:'練', talk: '…', main: '！', foe: '戰', chase: '追', door: '▼', info: '？', gift: '★' };

const manner={
  hot:['own','promise','offer'],fierce:['line','own','short'],sunny:['grin','ask','high'],
  clever:['ask','line','close'],cool:['nod','line','short'],gentle:['offer','close','nod'],
  stoic:['nod','own','short'],dreamy:['shy','grin','ask'],queen:['own','high','offer'],
  prank:['two','grin','ask'],shy:['shy','nod','offer']
};
function smallTalk(k,topic,reply,n){
  const style=NATURE[k], moves=manner[style]||manner.gentle;
  const quiet=['shy','stoic','cool','gentle','dreamy'].includes(style);
  let move=moves[(n+Number(reply)+(Number(PLAYERS[k].no)||0))%3], mood=quiet?'warm':'smile';
  if(topic==='loss'){move=reply?'nod':quiet?'offer':'promise';mood=reply?'relief':quiet?'warm':'focus';}
  if(topic==='win'){move=reply?'grin':quiet?'offer':'high';mood=quiet?'smile':'grin';}
  if(topic==='near'){move=reply?'nod':'line';mood=reply?'smile':'think';}
  if(topic==='tired'){move=reply?'offer':'shy';mood=reply?'warm':'worry';}
  return [ACTIONS[move],mood,(reply?.78:1.18)+(quiet?.32:0)];
}


export class World {
  // io: { $, snd, renderer, cam, size, figure, at, act(target), touch }
  constructor(io) {
    this.io = io; const { $ } = io; this.stick = { x: 0, y: 0, id: null }; this.look = { id: null, x: 0, y: 0, far: 0 }; this.turn = Math.PI; this.tilt = .10; this.free = 0; this.cast = new Map(); this.icons = new Map(); this.t = 0; this.mode = 'walk'; const P = $('tPad');
    // left thumb walks, right thumb looks around; on a phone held upright both halves reach the edge of the picture
    P.addEventListener('pointerdown', e => { io.snd.start(); if (this.mode === 'talk') { this.next?.(); return; } if (this.mode !== 'walk') return; const [x, y] = io.at(e), [W, H] = io.size(), t = performance.now(), k = { id: e.pointerId, x0: x, y0: y, x: 0, y: 0, far: 0, t }; if (this.stick.id === null && (x < W * .56 || this.look.id !== null)) Object.assign(this.stick, k); else if (this.look.id === null) Object.assign(this.look, k); else return; P.setPointerCapture?.(e.pointerId); });
    P.addEventListener('pointermove', e => { const [x, y] = io.at(e), l_ = this.look; if (l_.id === e.pointerId) { const dx = x - l_.x0, dy = y - l_.y0; l_.far += hyp(dx, dy); l_.x0 = x; l_.y0 = y; if (l_.far > 7) { this.turn -= dx * .0078; this.tilt = clamp(this.tilt + dy * .0042, -.22, .50); this.free = 1.5; } return; } const s = this.stick; if (s.id !== e.pointerId) return; let dx = x - s.x0, dy = y - s.y0; const l = hyp(dx, dy), R = 58; s.far = Math.max(s.far, l); if (l > R) { s.x0 += dx * (1 - R / l); s.y0 += dy * (1 - R / l); dx *= R / l; dy *= R / l; } if (s.far > 9) { s.x = dx / R; s.y = dy / R; } this.knob(); });
    const up = e => { for (const s of [this.stick, this.look]) { if (s.id !== e.pointerId) continue; const tap = s.far < 10 && performance.now() - s.t < 420; s.id = null; s.x = s.y = 0; this.knob(); if (tap && e.type==='pointerup') this.tap(...io.at(e)); } }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) P.addEventListener(k, up);
    const K = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], KeyQ: [0, 0, 1], KeyE: [0, 0, -1] }; this.keys = {}; addEventListener('keydown', e => { if (!this.on || this.view || !['walk','talk'].includes(this.mode)) return; if (K[e.code]) this.keys[e.code] = K[e.code]; if (['Space', 'Enter'].includes(e.code)) { e.preventDefault(); if (this.mode === 'talk') this.next?.(); else if (this.near) io.act(this.near); } }); addEventListener('keyup', e => { delete this.keys[e.code]; }); addEventListener('blur', () => { this.keys = {}; });
    $('tGuide').onclick=()=>{io.snd.tap();this.stopGuide();};
    $('tAct').onclick = () => { io.snd.start(); if (this.near && this.mode === 'walk') io.act(this.near); };
  }
  knob() { const s = this.stick, K = this.io.$('tStick'); K.classList.toggle('on', s.id !== null && s.far > 9); if (s.id === null) return; K.style.transform = `translate(${s.x0.toFixed(1)}px,${s.y0.toFixed(1)}px)`; K.firstChild.style.transform = `translate(${(s.x * 40).toFixed(1)}px,${(s.y * 40).toFixed(1)}px)`; }
  // a finger on somebody in the picture: speak to her if she is near, else walk there
  tap(x,y) {
    if(this.mode!=='walk')return;
    const [W,H]=this.io.size();let best=null,bd=42;
    for(const g of this.cast.values()) {
      const q=this.where(g);if(!q||g.shut||g.d>24)continue;
      const y0=g.kind==='door'?g.y??2.9:g.kind==='item'?1.1:2.16;
      for(const up of [1,y0]){
        const v=V(q.x,up,q.z).project(this.io.cam);if(v.z>1||v.z< -1)continue;
        const d=hyp((v.x*.5+.5)*W-x,(.5-v.y*.5)*H-y);
        if(d<bd){bd=d;best=g;}
      }
    }
    if(best===this.near&&best)return this.io.act(best);
    if(best)this.guide(best);
  }
  stopGuide() {
    this.route=null;this.arrived=null;
    this.io.$('tGuide').classList.add('hide');
  }
  guide(g,quiet=false) {
    this.stopGuide();
    if(!g||this.mode!=='walk')return false;
    const h=this.hero.p, q=this.where(g), end=q?[q.x,q.z]:g.at;
    const path=routeTo(this.town,h.x,h.z,end,Math.max(.6,reachOf(g)-.42));
    if(path===null){if(!quiet)this.io.warn?.('這條路目前不通');return false;}
    const e=this.io.$('tGuide');
    e.querySelector('b').textContent=g.name||'前往目標';
    e.classList.remove('hide');
    this.route={g,path,stuck:0,best:Infinity,tries:0,el:e.querySelector('small')};
    this.calm=.8;return true;
  }
  follow(dt) {
    const h=this.hero.p,n=this.route,{path,g}=n,q=this.where(g),[ex,ez]=q?[q.x,q.z]:g.at;
    if(g.gone||g.shut){this.stopGuide();return;}
    const d=hyp(h.x-ex,h.z-ez);
    if(d<reachOf(g)-.31 || (path.length<=1&&d<reachOf(g)-.115) || g.L?.some(w=>hyp(w.p.x-h.x,w.p.z-h.z)<reachOf(g)-.29)){
      this.stopGuide();
      h.goal.face=Math.atan2(ex-h.x,ez-h.z);h.dir=null;
      h.goal.spd=0;h.goal.x=h.x;h.goal.z=h.z;
      this.arrived=g;this.calm=1.8;
      return;
    }
    // Keep the final waypoint until interaction is possible, including
    // very small timesteps when a player can straddle the arrival radius.
    while(path.length&&hyp(path[0][0]-h.x,path[0][1]-h.z)<(path.length>1?.21:.042)){
      path.shift();n.stuck=0;n.best=Infinity;
    }
    if(!path.length||n.stuck>1){
      if(!path.length&&!q&&d<reachOf(g)){n.el.textContent='快到了';h.dir={x:0,z:0};return;}
      if(n.tries<3&&this.guide(g,true)){this.route.tries=n.tries+1;return;}
      this.stopGuide();this.io.warn?.('前方有人，請手動靠近');return;
    }
    const [x,z]=path[0], dx=x-h.x,dz=z-h.z,l=hyp(dx,dz);
    if(l+.05<n.best){n.best=l;n.stuck=0;}else n.stuck+=dt;
    const room=Math.max(.013,d-reachOf(g)+(path.length<=1?.115:.305));
    const sp=Math.min(RUN*.91,Math.sqrt(l*21),.30+Math.sqrt(room*22));
    h.dir={x:dx/l*sp,z:dz/l*sp};h.goal.x=x;h.goal.z=z;h.goal.spd=sp;
    const left=Math.ceil(distanceLeft(h,path));
    if(left!==n.left){n.left=left;n.el.textContent=left+' 公尺';}
    if(this.look.id===null&&!this.free){
      const f=Math.atan2(dx,dz),y=turnTo(this.turn,f);
      this.turn+=clamp(y*(1-Math.exp(-dt*3)),-dt*1.95,dt*1.95);
    }
  }

  // ---------- setting up ----------
  async enter(o) { // o: { trio: [keys], at: [x, z], yaw }
    if (!this.town) { this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#dff1f8'); this.town = new Town(this.scene); const m = this.m = new Match({ away: 'iron', human: null, seed: 11 }); m.players = []; m.state = 'point'; m.hold = true; m.stR = 0; m.pauseLen = 1e9; m.sched.length = 0; m.movePlayer = (p, dt) => this.step(p, dt); const B = m.ball; B.held = null; B.path = null; B.free = false; B.x = 0; B.y = -9; B.z = 0; this.body = new Map(); this.an = new Map(); }
    else if (this.town.g.parent !== this.scene) this.scene.add(this.town.g); this.on = true; this.mode = 'walk'; await this.trio(o.trio, o.at, o.yaw); this.cut = true; try { await this.io.renderer.compileAsync(this.scene, this.io.cam); } catch (e) {}
  }
  // Keep the selected street lineup ready for dialogue and 3-on-3.
  // Only actors actually present belong to the scene and motion solver.
  async trio(keys, at, yaw=0) {
    const old=this.us||[],next=[];
    try{
      for(const k of keys)next.push(old.find(w=>w.k===k)||await this.make(k,'gale',true));
    }catch(e){
      for(const w of next)if(!old.includes(w))this.drop(w);
      throw e;
    }
    const pos=at||[old[0]?.p.x??10,old[0]?.p.z??-2];
    for(const w of old)if(!next.includes(w))this.drop(w);
    this.us=next;this.hero=next[0];
    this.exchange=null;this.banterAt=0;this.quiet=0;this.banterNo=-1;
    for(const w of next){
      w.lead=w===this.hero;
      if(at||!old.includes(w)){
        const q={x:pos[0],z:pos[1]};
        this.town.clear(q);
        w.p.x=q.x;w.p.z=q.z;
        if(w.lead||this.view)this.rest(w,yaw);
      }
    }
    this.present=null;
    this.syncParty();
    this.cut=!!at||this.cut;
  }
  // Position incoming teammates beside the speaker. Probe locally for
  // free ground at narrow corners rather than walking through a wall.
  join(w,i,placed){
    const h=this.hero.p,p=w.p,talk=this.mode==='talk';
    const y=h.yaw,side=i===1?-1:1;
    const x=talk?p.goal.x:h.x+side*Math.cos(y)-Math.sin(y)*.46;
    const z=talk?p.goal.z:h.z-side*Math.sin(y)-Math.cos(y)*.46;
    let best=-1,point;
    for(let j=0;j<18;j++){
      const u=2.4*j,r=.32*Math.sqrt(j);
      const q={x:x+r*Math.cos(u),z:z+r*Math.sin(u)};
      this.town.clear(q,.35);
      let gap=hyp(q.x-h.x,q.z-h.z);
      for(const a of placed)gap=Math.min(gap,hyp(q.x-a.p.x,q.z-a.p.z));
      for(const a of this.meeting||[])gap=Math.min(gap,hyp(q.x-a.p.x,q.z-a.p.z));
      if(gap>best){point=q;best=gap;}
      if(gap>=.78)break;
    }
    p.x=point.x;p.z=point.z;p.dir=null;
    this.rest(w,talk?p.goal.face:y-.22*side);
  }
  syncParty(){
    if(!this.us||!this.on)return;
    const group=!!this.view||this.mode==='talk'||this.mode==='foe';
    if(this.present&&group===this.grouped)return;
    const visible=[];
    this.grouped=group;
    for(const [i,w] of this.us.entries()){
      const active=this.an.has(w.p);
      if(!i||group){
        if(!active){
          if(i&&!this.view){
            this.join(w,i,visible);
            // A close-up in the previous conversation may have hidden
            // the mesh independently of its parent group.
            w.c.fade?.(1,1);
          }
          this.attach(w);
          w.c.group.visible=true;
        }
        visible.push(w);
      }else{
        if(active)this.drop(w,true);
        w.c.group.visible=false;
        w.a.card=w.a.townListen=null;
        w.p.dir=null;w.p.vx=w.p.vz=w.p.fx=w.p.fz=0;
      }
    }
    this.present=visible;
    if(!group)this.meeting=null;
  }
  async make(k, team, staged=false) {
    const c=await this.io.figure(k,team),p=new Player(k,0,'OH');
    Object.assign(p,{on:true,s:1,act:{k:'talk',t0:this.m.t,v:.3},tight:.55});
    const w={k,team,p,c,a:null};
    try{
      this.anim(w,staged);
      if(!this.view||this.view==='title')this.io.outfit?.(w);
      c.group.visible=false;
      return w;
    }catch(e){this.drop(w);throw e;}
  }
  anim(w, staged=false) {
    const {snd}=this.io;
    w.c.armPad=.007;
    const a=w.a=new Animator(w.c,w.p);
    a.m=this.m;a.inTown=true;
    if(!w.ball)a.cityGait=new CityGait(a,NATURE[w.k]);
    a.camP=this.io.cam.position;
    for(const h of w.c.chains)h.init=false;
    a.placeFeet();
    a.onStep=(sp,pos)=>{
      const d=this.hero?hyp(pos.x-this.hero.p.x,pos.z-this.hero.p.z):9;
      if(d<6&&sp>.6)snd.stepS(clamp((.10+sp*.05)*(1-d/7),.02,.34),0);
    };
    w.c.group.visible=true;w.c.fd=1;w.c.fade?.(1,9);
    if(!staged)this.attach(w);
  }
  attach(w){
    this.m.players.push(w.p);this.an.set(w.p,w.a);
    this.scene.add(w.c.group);
  }
  rest(w, face) { const p = w.p; p.stuck=p.vx=p.vz=p.fx=p.fz=0; p.goal.x = p.x; p.goal.z = p.z; p.goal.spd = 0; if (face !== undefined) p.goal.face = p.yaw = face; w.a.placeFeet(); for (const h of w.c.chains) h.init = false; w.a.update(this.m.t, 1 / 60, 1 / 60, this.m, this.m.ball); /* so that the lens knows at once where her face is */ }
  // the same person in a new body (the page where she is made): she stays where she is
  async remake(w, team, accept=()=>true) { const c = await this.io.figure(w.k, team); if (!accept() || !this.us?.includes(w)) return c.free(); const old = w.c; this.m.players = this.m.players.filter(p => p !== w.p); this.an.delete(w.p); old.group.removeFromParent(); const p = new Player(w.k, 0, 'OH'); Object.assign(p, { on: true, s: 1, x: w.p.x, z: w.p.z, yaw: w.p.yaw, act: { k: 'talk', t0: this.m.t, v: .3 }, tight: .55 }); w.p = p; w.c = c; this.anim(w); this.rest(w, p.yaw); old.free(); }
  drop(w, keep) { this.m.players = this.m.players.filter(p => p !== w.p); this.an.delete(w.p); w.c.group.removeFromParent(); if (!keep) w.c.free(); }
  // everybody who is out today: [{ id, kind, team, keys, at: [x, z], yaw, chase, icon, name }]
  people(L) { const ids = new Set(L.map(g => g.id)); for (const g of [...this.cast.values()]) if (!ids.has(g.id)) this.send(g); for (const q of L) { const g = this.cast.get(q.id); if (g && g.team === q.team && g.keys?.join() === q.keys?.join()) { const moved = q.at && (g.at[0] !== q.at[0] || g.at[1] !== q.at[1]); Object.assign(g, q); if (moved && g.L) this.place(g); } else { if (g) this.send(g); this.cast.set(q.id, { ...q, L: null, st: 'home' }); } } this.dirty = true; }
  send(g) { for (const w of g.L || []) this.drop(w); g.gone = true; this.cast.delete(g.id); this.icons.get(g.id)?.remove(); this.icons.delete(g.id); if (this.near === g) this.near = null; }
  // A story interaction may request a group while it is streaming in.
  // Share that promise. Partial groups stay out of physics and rendering.
  wake(g, background=false){
    if(g.busy)return g.busy;
    if(g.L||g.gone||!g.keys?.length)return;
    return g.busy=this.loadGroup(g,background).finally(()=>{g.busy=null;});
  }
  async loadGroup(g,background){
    const group=[];
    try{
      for(const k of g.keys){
        // Even cached avatars require fitting a kit and building an animator.
        if(background&&group.length)await new Promise(requestAnimationFrame);
        if(g.gone||!this.on)return;
        group.push(await this.make(k,g.team||'gale',true));
      }
      if(g.gone||!this.on)return;
      g.L=group;
      this.place(g);
      for(const w of group)this.attach(w);
    }catch(e){
      g.L=null;
      throw e;
    }finally{
      if(g.L!==group)for(const w of group)this.drop(w);
    }
  }
  streetBusy(){return this.waking||this.busyF||this.pepper?.loading;}
  place(g) { const y = (g.yaw ?? 0) * D; g.L.forEach((w, i) => { const [x, z, f] = this.spot(g, i, g.at[0], g.at[1], y); w.p.x = x; w.p.z = z; const q = { x, z }; this.town.clear(q); w.p.x = q.x; w.p.z = q.z; this.rest(w, f); }); g.st = 'home'; g.chatter=null; }
  // how a group of three stands: the captain in front, the other two beside and behind her, a little turned to each other
  spot(g, i, x, z, y) { if (g.row) { const o = (i === 0 ? 0 : i === 1 ? -1 : 1) * 1.35; return [x + Math.cos(y) * o, z - Math.sin(y) * o, y]; } if (!i) return [x, z, y]; const s = i === 1 ? -1 : 1, a = 1.0, b = .62; return [x + Math.cos(y) * s * a - Math.sin(y) * b, z - Math.sin(y) * s * a - Math.cos(y) * b, y - s * .30]; }
  where(g) { if (g.kind === 'door' || g.kind === 'item') return { x: g.at[0], z: g.at[1] }; const w = g.L?.[0]; return w ? w.p : null; }

  // ---------- how somebody moves ----------
  step(p, dt) {
    const g=p.goal;
    const dx=g.x-p.x,dz=g.z-p.z,d=hyp(dx,dz);
    const sp=d<.04?0:Math.min(g.spd,Math.sqrt(10.24*d),d*9);
    let tx=p.dir?p.dir.x:d>.002?dx/d*sp:0, tz=p.dir?p.dir.z:d>.002?dz/d*sp:0;
    p.bvx=tx;p.bvz=tz;
    // A stopped player must not be steered by arriving team-mates.
    // Slow down predictive swerves at a standstill; hard separation still
    // prevents bodies from occupying the same space.
    const steer=clamp(hyp(tx,tz)*.98,0,1);
    tx+=(p.fx||0)*steer;tz+=(p.fz||0)*steer;
    const top=(p===this.hero.p?RUN:RUN*1.18),cap=Math.min(1,top/Math.max(.01,hyp(tx,tz)));
    tx*=cap;tz*=cap;
    const ax=tx-p.vx,az=tz-p.vz,l=hyp(ax,az),mx=17*dt;
    if(l>mx){p.vx+=ax/l*mx;p.vz+=az/l*mx;}
    else {p.vx=tx;p.vz=tz;}
    const x0=p.x,z0=p.z;
    p.x+=p.vx*dt;p.z+=p.vz*dt;
    if(this.town.clear(p,p.wide||.34)&&dt>0){
      const vx=(p.x-x0)/dt,vz=(p.z-z0)/dt,v=hyp(vx,vz),m=hyp(p.vx,p.vz);
      if(v<m+.5){p.vx=lerp(p.vx,vx,.6);p.vz=lerp(p.vz,vz,.6);}
      p.stuck=(p.stuck||0)+dt;
    }else p.stuck=0;
    const v=hyp(p.vx,p.vz),want=v>.45&&!p.shuffle?Math.atan2(p.vx,p.vz):typeof g.face==='number'?g.face:p.yaw;
    p.yaw+=turnTo(p.yaw,want)*(1-Math.exp(-dt*(v>.45?11:6)));
  }
  drive(dt) {
    const h = this.hero.p, s = this.stick; let x = s.x, y = s.y; for (const k in this.keys) { const q = this.keys[k]; x += q[0]; y += q[1]; if (q[2]) { this.turn += q[2] * dt * 2.2; this.free = 1; } } const l = hyp(x, y); this.pull = null;
    if ((this.route||this.arrived)&&(l>=.14||this.mode!=='walk'))this.stopGuide();
    if(this.route){this.calm=.9;this.follow(dt);}
    else if (this.mode !== 'walk' || l < .14) { h.dir = this.mode === 'walk' ? { x: 0, z: 0 } : null; if (this.mode === 'walk') { h.goal.x = h.x; h.goal.z = h.z; h.goal.face = h.yaw; } } else { const u = Math.min(1, l), sp = stickSpeed(u); const cs = Math.cos(this.turn), sn = Math.sin(this.turn), X = x / l, Y = -y / l; /* the way she is pulled is seen from the lens */ h.dir = { x: (sn * Y - cs * X) * sp, z: (cs * Y + sn * X) * sp }; this.pull = [X, Y, u]; h.goal.x = h.x + h.dir.x * .5; h.goal.z = h.z + h.dir.z * .5; h.goal.spd = sp; }
    if(!this.grouped)return;
    const party=this.present;
    for(let i=1;i<party.length;i++)for(let j=0;j<i;j++){
      const a=party[i].p,b=party[j].p,dx=a.x-b.x,dz=a.z-b.z,d=hyp(dx,dz);
      if(d>=.74)continue;
      const k=(.74-d)*Math.min(1,dt*12);
      a.x+=(d>.01?dx/d:i===1?-1:1)*k;a.z+=(d>.01?dz/d:0)*k;
      this.town.clear(a);
    }
  }
  // passers-by: only the ones round the corner exist, at most three at a time
  stroll(dt) {
    if (this.view) return;
    const h=this.hero.p,people=this.folks??=WAYS.map((q,i)=>({
      ...q,i:1,d:1,u:(i*.37)%1,w:null
    }));
    // Load at most one new model. Do not cut any other person's step
    // short on the frame we call for a new passer-by.
    let count=0,next=null,near=30;
    for(const q of people){
      if(q.w){
        const p=q.w.p;
        q.x=p.x;q.z=p.z;
        if(this.mode!=='walk'){
          p.goal.x=p.x;p.goal.z=p.z;p.goal.spd=0;
        }else if(hyp(p.x-h.x,p.z-h.z)>38){
          this.drop(q.w);q.w=null;q.passing=null;
          continue;
        }else strollPast(this.town,q,this.present,people,dt);
        count++;
        continue;
      }
      if(this.busyF || this.mode!=='walk')continue;
      if(q.x===undefined){
        const [a,b]=q.p;
        q.x=lerp(a[0],b[0],q.u);q.z=lerp(a[1],b[1],q.u);
      }
      const d=hyp(q.x-h.x,q.z-h.z);
      if(d>near || d<9 || people.some(o=>o.k===q.k && o.w))continue;
      near=d;next=q;
    }
    if(next && count<3 && !this.streetBusy())this.addWalker(next);
  }
  async addWalker(q){
    const job=this.busyF={q};
    try{
      const c=await folk(q.k);
      if(this.busyF!==job || !this.on || this.view || this.mode!=='walk' ||
          hyp(this.hero.p.x-q.x,this.hero.p.z-q.z)>38) return c.free();
      const p=new Player(q.k,0,'OH');
      Object.assign(p,{on:true,s:1,act:{k:'talk',t0:this.m.t,v:.3},tight:.55,x:q.x,z:q.z});
      const w=q.w={k:q.k,team:'',p,c,a:null};
      this.anim(w);
      const [x,z]=q.p[q.i];
      q.veer=0;q.passing=null;
      this.rest(w,Math.atan2(x-q.x,z-q.z));
    }catch(e){
      console.warn(e);
    }finally{
      if(this.busyF===job)this.busyF=null;
    }
  }
  unfolk(){
    this.pepper?.stop(this);
    this.busyF=null;
    for(const q of this.folks||[])if(q.w){
      this.drop(q.w);q.w=null;q.passing=null;
    }
  }
  // people who stand and wait, and the few who come after you
  others(dt) {
    const h=this.hero.p;
    this.close=null;
    let bd=9,next=null,best=Infinity;
    const stream=this.mode==='walk'&&!this.streetBusy();
    for(const g of this.cast.values()){
      const q=this.where(g),far=hyp(g.at[0]-h.x,g.at[1]-h.z);
      if(!q){
        if(stream&&far<WAKE&&!g.busy&&!g.gone&&g.keys?.length&&!(g.retryAt>this.t)){
          const priority=(g===this.arrived||g===this.route?.g)?-1:far;
          if(priority<best){next=g;best=priority;}
        }
        continue;
      }
      if(g.L&&far>WAKE+16&&this.m.players.length>22){
        for(const w of g.L)this.drop(w);
        g.L=null;
        continue;
      }
      const d=g.L?Math.min(...g.L.map(w=>hyp(w.p.x-h.x,w.p.z-h.z))):hyp(q.x-h.x,q.z-h.z);
      g.d=d;
      if (this.mode === 'walk' && !g.shut) { const reach=reachOf(g); if (d < reach && (g===this.arrived||d<bd)) { bd = g===this.arrived?-1:d; this.close = g; } }
      if (!g.L) continue; const lead = g.L[0].p;
      if (g.kind === 'foe' && this.mode === 'walk' && !g.shut) {
        const home = hyp(lead.x - g.at[0], lead.z - g.at[1]); if (g.chase && this.calm <= 0) { if (g.st === 'home' && d < 8.5 && home < 3) { g.st = 'see'; g.t = .62; this.io.saw?.(g); } else if (g.st === 'see') { if ((g.t -= dt) <= 0) g.st = 'run'; } else if (g.st === 'run' && (home > 15 || d > 13)) g.st = 'back'; else if (g.st === 'back' && home < .6) g.st = 'home'; else if (g.st === 'back' && d < 5 && home < 9) g.st = 'run'; } else if (g.st === 'run' || g.st === 'see') g.st = 'back';
        if ((!this.route||this.route.g===g)&&d < (g.st === 'run' ? 1.05 : .95) && this.calm <= 0) { this.io.act(g, true); return; }
      }
      const run = g.st === 'run', back = g.st === 'back'; g.L.forEach((w, i) => { const p = w.p; if (run) { const [x, z] = i ? this.spot(g, i, lead.x, lead.z, lead.yaw) : [h.x + h.vx * .25, h.z + h.vz * .25]; p.goal.x = x; p.goal.z = z; p.goal.spd = i ? 5.2 : 4.35; } else if (back) { const [x, z, f] = this.spot(g, i, g.at[0], g.at[1], (g.yaw ?? 0) * D); p.goal.x = x; p.goal.z = z; p.goal.face = f; p.goal.spd = 2.6; } else if (this.mode === 'walk') { const [x, z, f] = this.spot(g, i, g.at[0], g.at[1], (g.yaw ?? 0) * D); if (hyp(p.x - x, p.z - z) > .5) { p.goal.x = x; p.goal.z = z; p.goal.spd = 1.5; } const look=d<(g.st==='see'?12:i===0?4.2:i===1?2.75:2.08);
        p.goal.face=look?Math.atan2(h.x-p.x,h.z-p.z):f; } });
      this.chatNearby(g,d);
    }
    if(next&&this.mode==='walk'&&!next.gone){
      const job=this.waking=this.wake(next,true);
      job.catch(e=>{
        next.retryAt=this.t+3;
        console.warn('Street group',next.id,e);
      }).finally(()=>{if(this.waking===job)this.waking=null;});
    }
  }
  // Leave space between gestures. Only one neighbour at a time takes
  // the floor. Others turn towards her and take their own turn later.
  chatNearby(g,d){
    const L=g.L, t=this.m.t;
    if(!L.length)return;
    if(this.mode!=='walk' || g.st!=='home' || d>18){
      if(g.chatter){
        for(const w of L){
          if(w.a.card?.ambient)w.a.card=null;
          w.a.townListen=null;
        }
        g.chatter=null;
      }
      return;
    }
    if(!g.chatter){
      const salt=Math.abs(Math.round(7*g.at[0]+13*g.at[1]));
      g.chatter={turn:salt%L.length,n:salt,next:t+.42+(salt%13)*.123};
    }
    const chat=g.chatter;
    if(t<chat.next || L.some(w=>hyp(w.p.vx,w.p.vz)>.32))return;
    const i=chat.turn, w=L[i], next=(i+1)%L.length;
    const other=L.length>1?L[next]:null;
    const [seq,face,dur]=smallTalk(w.k,d<4.2&&!other?'near':'idle',chat.n%2===1,chat.n);
    if(!w.a.card || t>=w.a.card.t0+w.a.card.T) {
      this.gesture(w,seq,dur,face,.07,other);
      w.a.card.ambient=true;
      if(other){
        const start=t+.26+.075*i;
        other.a.townListen={start,end:start+dur+.58,at:w.c};
      }
    }
    chat.turn=next;
    chat.n+=1+(L.length===3&&next===0?1:0);
    chat.next=t+dur+1.84+(next===0?1.24:0)+(chat.n*.37%1.8);
  }
  // arms and head for something she says: three poses, like in the films
  gesture(w, seq, dur, f, d0 = .1, at) { const K = [`0 @${f}`], pose = (time, data, dt) => { const [arm, other, ...body] = data.split(' '), rest = ['n0', 't0', 'w0', 'p1'].filter(v => !body.some(q => q[0] === v[0])); K.push(`${time} - - ${[...rest, ...body].join(' ')} /${dt}`, `${time + .065} ${arm} - /${dt}`, `${time + .14} - ${other} /${dt}`); }; pose(0, seq[0], .34); pose(d0 + .1, seq[1], .42); pose(d0 + dur, seq[2], .5); w.a.card = { nm: 'film', J: sign(K.join(' | ') + ' =99'), t0: this.m.t, T: dur + d0 + 1.6, at: at ? at.c : null }; }

  // ---------- speaking ----------
  // lines: [who, words, gesture, her face, the other one's face]; who: a key, or 'me' for the one who is steered
  async say(lines, g, o = {}) {
    const { $, snd } = this.io, B = $('tBox'); if (this.mode !== 'talk') this.gather = this.t; this.mode = 'talk'; this.stick.id = null; this.stick.x = this.stick.y = 0; this.knob(); const all = [...this.us, ...(g?.L || [])], find = k => k === 'me' ? this.hero : all.find(w => w.k === k); this.meet(g); this.syncParty(); for (const w of this.us) if (hyp(w.p.x - w.p.goal.x, w.p.z - w.p.goal.z) > 5) { w.p.x = w.p.goal.x; w.p.z = w.p.goal.z; this.rest(w, w.p.goal.face); } this.ui(); let n = 0;
    for (const [k, t, move = 'ask', f = 'calm', lf = 'calm'] of lines) { const w = find(k), P = PLAYERS[w?.k || k]; this.sp = w || this.sp; this.li = w && g?.L?.includes(w) ? this.hero : g?.L?.[0] || this.us[1]; if (this.li === this.sp) this.li = this.us.find(q => q !== this.sp) || this.sp; this.shotN = (this.shotN || 0) + (n ? 1 : 0); B.classList.remove('hide', 'ask'); const nm = el('b', '', P?.name || k), tx = el('p', '', t), who = el('small', '', w && g?.L?.includes(w) ? TEAMS[w.team]?.short || '' : ''); { const c = new THREE.Color(SP_COL[w?.k] || (g?.L?.includes(w) && TEAMS[w.team]?.col.main) || '#1b2a5c'); while (c.r * .3 + c.g * .59 + c.b * .11 > .56) c.multiplyScalar(.9); nm.style.setProperty('--c', c.getStyle()); } if (who.textContent) nm.append(who); B.replaceChildren(nm, tx, el('i', 'tN')); B.classList.remove('in'); void B.offsetWidth; B.classList.add('in'); snd.card(.35);
      const dur = Math.max(1.6, .9 + .10 * t.length); if (w) { this.gesture(w, ACTIONS[move] || ACTIONS.ask, dur, f, .1, this.li); w.a.mi.talk(Array.from(t, (c, i) => /[，。！？、…「」\s]/.test(c) ? ['_', 0] : ['aienou'[(i * 5 + c.charCodeAt(0)) % 6], .40 + .16 * (i % 3)]), .105); } if (this.li && this.li !== w) { const L = this.li; this.gesture(L, [WAITS[n % 4], WAITS[(n + 1) % 4] + ' n5 p3', WAITS[(n + 1) % 4] + ' n-1 p1'], dur, lf, .7, w); L.a.mi.hush(); }
      n++; const t0 = performance.now(); await new Promise(r => { let timer;
        const skip=this.next=()=>{
          if(this.next!==skip||performance.now()-t0<260)return;
          clearTimeout(timer);this.next=null;r();
        };
        const advance=()=>{
          if(this.next!==skip)return;
          if(document.hidden){timer=setTimeout(advance,700);return;}
          skip();
        };
        if(o.auto??this.autoplay)timer=setTimeout(advance,dur*1000+900); }); snd.tap(); }
    if (!o.stay) this.hush();
  }
  // a question with two or three answers
  async ask(q, L, g) { const { $, snd } = this.io, B = $('tBox'); if (this.mode !== 'talk') { this.mode = 'talk'; this.meet(g); this.ui(); } B.classList.remove('hide'); B.classList.add('ask'); this.next = null; return new Promise(r => { B.replaceChildren(el('p', 'tQ', q), ...L.map((a, i) => { const b = el('button', 'fQ'); b.append(el('b', '', a.t), ...(a.w ? [el('small', '', a.w)] : [])); b.onclick = () => { snd.go(); B.classList.remove('ask'); r(i); }; return b; })); B.classList.remove('in'); void B.offsetWidth; B.classList.add('in'); snd.card(.6); }); }
  hush() { this.io.$('tBox').classList.add('hide'); this.mode = 'walk'; this.calm = 1.2; this.sp = this.li = null; this.next = null; for (const w of [...this.us]) w.a.card = null; this.ui(); }
  // both sides find a place to stand, face to face
  meet(g) {
    this.meeting=g?.L;
    const h = this.hero.p; h.dir = null; this.town_ = null; if (!g || !g.L) { this.us.forEach((w, i) => { const p = w.p; if (i) { const q = i === 1 ? { x: h.x - 1.2, z: h.z + .05 } : { x: h.x - .45, z: h.z - 1.0 }; this.town.clear(q, .3); p.goal.x = q.x; p.goal.z = q.z; p.goal.spd = 2.8; p.goal.face = Math.atan2(h.x - q.x, h.z - q.z); } else { p.goal.x = p.x; p.goal.z = p.z; p.goal.face = -Math.PI / 2 + .25; } }); this.axis = V(0, 0, 1); return; }
    const c = g.L[0].p, dx = h.x - c.x, dz = h.z - c.z, d = hyp(dx, dz) || 1, ux = d > .3 ? dx / d : 0, uz = d > .3 ? dz / d : 1, R = 1.35; const q = { x: c.x + ux * R, z: c.z + uz * R }; this.town.clear(q, .36); h.goal.x = q.x; h.goal.z = q.z; h.goal.spd = 2.2; h.goal.face = Math.atan2(c.x - q.x, c.z - q.z); const y = Math.atan2(q.x - c.x, q.z - c.z);
    g.L.forEach((w, i) => { const p = w.p; if (!i) { p.goal.x = c.x; p.goal.z = c.z; p.goal.face = y; return; } const s = i === 1 ? -1 : 1; p.goal.x = c.x + Math.cos(y) * s * .95 - Math.sin(y) * .5; p.goal.z = c.z - Math.sin(y) * s * .95 - Math.cos(y) * .5; p.goal.spd = 2; p.goal.face = y + s * -.12; });
    // the friends stand on the side away from the lens
    const sd = -ux >= 0 ? 1 : -1, nx = uz * sd, nz = -ux * sd; this.us.forEach((w, i) => { if (!i) return; const p = w.p, k = i === 1 ? .95 : 1.75, b = i === 1 ? .25 : -.05, z = { x: q.x - nx * k + ux * b, z: q.z - nz * k + uz * b }; this.town.clear(z, .34); p.goal.x = z.x; p.goal.z = z.z; p.goal.spd = 2.8; p.goal.face = Math.atan2(c.x - z.x, c.z - z.z); }); this.axis = V(ux, 0, uz);
  }

  // ---------- the lens ----------
  lens(dt) {
    const { cam } = this.io, [W, H] = this.io.size(), tall = W < H, h = this.hero.p, P = this.P = this.P || V(), L = this.L = this.L || V(); let f, k = 5.5, roll = 0;
    // while they are still finding their places the picture stays up in the air; then it cuts to whoever speaks
    const off = this.mode === 'talk' && this.sp && this.t - (this.gather || 0) < 1.15 && [this.sp, this.li].some(w => w && hyp(w.p.x - w.p.goal.x, w.p.z - w.p.goal.z) > .28); if (off) this.wait_ = true; else if (this.wait_) { this.wait_ = false; this.cut = true; }
    if (this.view) { // the first pages: she stands in front of the hall and looks at us
      const v = this.view, y = h.yaw+(v==='face'||v==='frame'?this.fitYaw||0:0), s = Math.sin(y), c = Math.cos(y), z = this.hero.c.wp[5].y || h.y + 1.6, hh = PLAYERS[this.hero.k].h || 1.74, up = V(0, 1, 0), T_ = { frame:[4.44,1.12,.52,0,44,0,0], title: [3.27,.68,hh-.44,0,47,0,0], face: tall ? [1.75, hh - .12, hh - .42, 0, 34, 0, 0] : [1.7, hh - .1, hh - .22, .52, 32, 0, 0], make: tall ? [4.3, 1.1, .42, 0, 44, 0, 0] : [3.8, 1.1, .92, .95, 40, 0, 0], team: tall ? [4.0, .95, .30, 0, 44, 0, 0] : [3.6, .95, .92, .9, 40, 0, 0] }[v]; void up; void z;
      if(v==='frame'){
        const zoom=this.fitZoom||1;
        if(this.mode==='make'&&this.fittingAction){
          // Leave room above the reach and below the shoes. The fitting
          // controls occupy the lower half of a portrait screen.
          const up=this.fittingAction.reach;
          T_[0]=(hh+up+.10)/(2*Math.tan(22*D)*.352*zoom);
          T_[1]=(hh+up)*.5+.13;
          T_[2]=(hh+up)*.5;
        }else{
          T_[0]*=hh/1.74/zoom;T_[2]=hh*(.62-.374/zoom);
        }
      }
      if(v==='face'){
        const zoom=this.fitZoom||1;
        T_[0]/=zoom;T_[2]=hh-.135-.285/zoom;
      }
      const [d, py, ly, sd, fv] = T_, w = this.mode==='make'?0:Math.sin(this.t * .32) * .10; P.set(h.x + s * d + c * (sd * .4 + w), py, h.z + c * d - s * (sd * .4 + w)); L.set(h.x + c * sd, ly, h.z - s * sd); f = fv; k = v==='face'?15:4.5; TW.uHero.value.set(h.x, 1, h.z); TW.uCutR.value.set(.5, 1); this.lastSp = null;
    } else if(this.mode==='wardrobe') {
      const y=h.yaw+(this.dressTurn||0), zoom=this.dressZoom||1, hh=PLAYERS.me.h;
      const jump=this.dressAction?.move==='hop', lift=jump?.205*hh/1.76:0;
      const d=(hh+.20+2.1*lift)/(2*Math.tan(15*D)*(H<710?.42:.466)*zoom), target=(this.dressFocus??hh*.515)+lift;
      P.set(h.x+Math.sin(y)*d,target+.095,h.z+Math.cos(y)*d);
      L.set(h.x,target,h.z);
      f=30;k=14;TW.uHero.value.set(h.x,1,h.z);TW.uCutR.value.set(1.,2.);
    } else if(this.mode==='career') {
      const y=h.yaw+(this.portraitTurn||0)+Math.sin(this.t*.37)*.055, s=Math.sin(y),c=Math.cos(y);
      if(this.kitFocus){
        // Frame the selected item in the top 38% while the sheet stays open.
        const slot=this.kitFocus, scale=PLAYERS.me.h/1.76;
        const height={shoe:.115,knee:.531,wrist:.92}[slot]*scale;
        const dist=(slot==='shoe'?1.98:slot==='wrist'?2.65:2.3)*scale;
        f=34;k=10;
        const offset=.52*dist*Math.tan(f*D/2);
        P.set(h.x+s*dist,height+.15,h.z+c*dist);
        L.set(h.x,height-offset,h.z);
        TW.uHero.value.set(h.x,height,h.z);TW.uCutR.value.set(.97,1.6);
      }else{
      const hh=PLAYERS.me.h,sd=tall?0:Math.min(1.22,W/H*.484),d=tall?3.02:2.78;
      P.set(h.x+s*d+c*sd,hh-.24,h.z+c*d-s*sd);
      L.set(h.x+c*sd,tall?hh-.80:hh-.71,h.z-s*sd);
      f=tall?34:39;k=8;TW.uHero.value.set(h.x,1.12,h.z);TW.uCutR.value.set(.96,1.6);
      }
    } else if (this.mode === 'talk' && this.sp && !off) {
      const s = this.sp.c.wp[5], l = (this.li || this.hero).c.wp[5], n = (this.shotN || 0) % 3, mid = V().addVectors(s, l).multiplyScalar(.5), ax = V(s.x - l.x, 0, s.z - l.z); const far = Math.min(1.45, Math.max(.9, ax.length())); if (ax.lengthSq() < .05) ax.copy(this.axis); ax.normalize(); let sd = V(-ax.z, 0, ax.x); if (sd.z < 0) sd.multiplyScalar(-1);
      if (n === 0) { P.copy(s).addScaledVector(ax, -far - 1.30).addScaledVector(sd, .98); P.y = l.y + .16; L.copy(s).addScaledVector(ax, -.12).addScaledVector(sd, .10); L.y -= tall ? .27 : .14; f = tall ? 36 : 32; } else if (n === 1) { P.copy(s).addScaledVector(ax, -1.62).addScaledVector(sd, .62); P.y = s.y + .02; L.copy(s); L.y -= tall ? .20 : .07; f = tall ? 40 : 29; } else { P.copy(s).addScaledVector(ax, -1.10).addScaledVector(sd, 1.12); P.y = s.y - .26; L.copy(s); L.y -= tall ? .13 : .05; f = tall ? 38 : 28; roll = .035; }
      k = 7; TW.uHero.value.copy(L); TW.uCutR.value.set(1.6, 2.4); if (this.lastSp !== this.sp || this.lastN !== n) { this.lastSp = this.sp; this.lastN = n; this.cut = n !== 0 || this.cut; }
    } else {
      // behind her shoulder. It swings round after her by itself when she turns, unless a finger is holding it
      const foe = this.mode === 'foe'; this.free = Math.max(0, this.free - dt); if (this.pull && this.look.id === null && !this.free) { const [x, y, u] = this.pull; this.turn -= x * u * dt * (y > -.5 ? 1.55 : .55); this.tilt += (.10 - this.tilt) * (1 - Math.exp(-dt * 1.2)); }
      if (this.cut) { this.turn = h.yaw; this.tilt = .10; this.dist = 0; } const run = clamp(hyp(h.vx, h.vz) / RUN, 0, 1), sn = Math.sin(this.turn), cs = Math.cos(this.turn), ct = Math.cos(this.tilt), st = Math.sin(this.tilt), want = foe ? 2.6 : lerp(4.10,4.45,run), side = foe ? .30 : .06, A = this.aim = this.aim || V(h.x, 0, h.z); if (this.cut) A.set(h.x, 0, h.z); else A.lerp(V(h.x, 0, h.z), 1 - Math.exp(-dt * 13));
      const ex = A.x - cs * side, ez = A.z + sn * side; let d = this.town.reach(A.x, A.z, ex - sn * want * ct, ez - cs * want * ct, .28) * want; d = Math.max(.75, d); this.dist = this.dist && !this.cut ? (d < this.dist ? d : this.dist + (d - this.dist) * (1 - Math.exp(-dt * 3))) : d; const q = this.dist, s_ = side * clamp(q / 2, .3, 1);
      P.set(A.x - cs * s_ - sn * q * ct, Math.max(.35, 1.52 + st * q), A.z + sn * s_ - cs * q * ct); L.set(A.x - cs * s_ + sn * 4, 1.52 - st * 4 + (tall ? -.18 : -.10), A.z + sn * s_ + cs * 4); f = 58 + run * 3; k = 24; TW.uHero.value.set(h.x, 1.15, h.z); TW.uCutR.value.set(.42, .85); this.lastSp = null; }
    if (this.cut) { cam.position.copy(P); this.l_ = L.clone(); this.f_ = f; this.r_ = roll; this.cut = false; } else { const u = 1 - Math.exp(-dt * k); cam.position.lerp(P, u); this.l_.lerp(L, u); this.f_ += (f - this.f_) * u; this.r_ += (roll - this.r_) * u; } cam.clearViewOffset(); cam.up.set(Math.sin(this.r_), Math.cos(this.r_), 0); cam.fov = this.f_; cam.aspect = W / H; cam.near = .1; cam.far = 260; cam.lookAt(this.l_); if(this.mode==='make'&&this.view==='frame'&&this.fittingAction)cam.setViewOffset(W,H,0,H*.241,W,H);else if(this.mode==='wardrobe')cam.setViewOffset(W,H,0,H*(H<710?.212:this.dressOffset??.216),W,H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); TW.uCut.value = this.mode === 'talk'||this.mode==='career' ? 1.12 : 1; /* in the talks nothing at all may stay in front of a face */
  }

  // she does not just stand there while one looks at her
  pose(dt) { this.pz = (this.pz ?? .8) - dt; if (this.pz > 0) return; this.pz = 4.2 + Math.random() * 2; const L = [['fl.P.soft hang.soft p3', 'fh.i.read hang.soft n-5 w4', 'fc.P.soft hang.soft n1 w2'], ['fl.P.soft hang.soft p5', 'ct.i.fist hang.soft n-3 p2', 'rb.i.fist hang.soft n2'], ['lo.n.soft hang.soft t-4', 'cu.i.soft hang.soft p5 t4', 'fl.P.soft hang.soft p3 t-1']], i = this.pi = ((this.pi ?? -1) + 1) % 3; this.gesture(this.hero, L[i], 2.4, ['grin', 'bold', 'smile'][i], .1); }
  // Teammates encourage one another at the challenge card. This must
  // never speak through an absent friend during free exploration.
  around(dt){
    if(this.mode!=='foe'||this.view||this.route||this.us.length<2||
        this.us.some(({p})=>hyp(p.vx,p.vz)>.32||hyp(p.goal.x-p.x,p.goal.z-p.z)>.36)){
      if(this.exchange){
        for(const w of this.us)if(w.a.card?.townChat)w.a.card=null;
        this.exchange=null;
      }
      this.quiet=0;
      return;
    }
    const elapsed=this.quiet=(this.quiet||0)+dt;
    let q=this.exchange;
    if(!q){
      if(elapsed<.88 || this.t<(this.banterAt||0))return;
      const n=this.banterNo=(this.banterNo??-1)+1;
      const a=this.us[1+n%(this.us.length-1)];
      const b=n%3===0&&this.us.length>2?this.us[2]:this.hero;
      const partner=b===a?this.hero:b;
      const buddy=this.recent?.buddy;
      const speaker=n===0&&buddy?this.us.find(w=>w.k===buddy)||a:a;
      const reply=partner===speaker?this.hero:partner;
      const last=this.recent;
      const tired=this.fatigue?.[speaker.k]<.38;
      const topic=tired?'tired':n===0&&last?last.won?'win':'loss':this.close?'near':'idle';
      const [seq,f,dur]=smallTalk(speaker.k,topic,false,n);
      this.gesture(speaker,seq,dur,f,.06,reply);
      speaker.a.card.townChat=true;
      q=this.exchange={speaker,reply,topic,n,t:this.t,delay:dur*.61+.39,until:this.t+dur+2.55};
      this.banterAt=q.until+2.65+((n*1.71)%3.2);
    }
    if(this.t>q.until){this.exchange=null;return;}
    if(!q.answered && this.t>=q.t+q.delay){
      const [seq,f,dur]=smallTalk(q.reply.k,q.topic,true,q.n);
      this.gesture(q.reply,seq,dur,f,.12,q.speaker);
      q.reply.a.card.townChat=true;
      q.answered=true;
    }
    for(const w of this.us)if(w!==this.hero){
      const p=w.p, to=(w===q.speaker?q.reply:q.speaker).p;
      const rel=turnTo(this.hero.p.yaw,Math.atan2(to.x-p.x,to.z-p.z));
      p.goal.face=(this.hero.p.yaw)+clamp(rel,-1.49,1.49);
    }
  }

  // ---------- once per frame ----------
  frame(dt) {
    if (!this.on || !this.hero || this.mapOpen || this.tryout) return;
    this.syncParty();
    if (this.view && this.mode!=='make' || this.mode==='career') this.pose(dt); const m = this.m, { renderer: r, cam, $ } = this.io, [W, H] = this.io.size(); this.t += dt; shared.uTime.value = this.t; this.calm = Math.max(0, (this.calm || 0) - dt); if(!this.view&&this.mode!=='career'&&this.mode!=='wardrobe'){ this.drive(dt); this.others(dt); this.stroll(dt); } if (!this.on) return;
    const pepper=this.pepper??=new Pepper();
    pepper.prepare(this);this.around(dt);
    m.update(dt); m.ev.length=0;
    const h=this.hero.p;
    const profile=this.mode==='career'||this.mode==='wardrobe', print=profile||this.view==='face'||this.view==='frame';
    if(!print){this.town.garden.update(this.t,h.x,h.z);this.town.harbor.update(this.t);}
    const resetView=this.cut;
    this.lens(dt);PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    FR.setFromProjectionMatrix(PM);
    const portrait=this.mode==='make'||profile;
    const lens=1.75*H/(2*Math.tan(cam.fov*Math.PI/360));
    const px=lens*r.getPixelRatio(), crowd=lens*Math.min(1.10,r.getPixelRatio());
    const walkers=this.walkers??=[];
    walkers.length=0;
    if(portrait)walkers.push(this.hero);
    else {
      walkers.push(...this.present);
      pepper.before(this,dt,FR,walkers);
      for(const g of this.cast.values())if(g.L)walkers.push(...g.L);
      for(const q of this.folks||[])if(q.w)walkers.push(q.w);
    }
    if(portrait&&!this.inPortrait){
      for(const a of this.an.values())a.c.group.visible=false;
    }
    this.inPortrait=portrait;
    const facades=!this.view&&this.mode==='walk'?this.town.facades:null;
    const sun=TW.uBearing.value;
    const radius=facades?Math.max(2.4,.87+2.18*hyp(sun.x,sun.z)/Math.max(.04,sun.y)):0;
    for(const w of walkers){
      const {p,c,a}=w, speaking=this.mode==='talk'&&(w===this.sp||w===this.li);
      SP.center.set(p.x,1,p.z);SP.radius=1.31;
      const seen=w.lead||speaking||(
        (p.x-h.x)**2+(p.z-h.z)**2<(FAR+8)**2&&FR.intersectsSphere(SP)
        &&(w.ball||this.present.includes(w)||!behindFacade(facades,cam.position,p,radius))
      );
      c.group.visible=!!seen;
      if(!seen){w.off=true;continue;}
      if(w.off){w.off=false;a.placeFeet();for(const q of c.chains)q.init=false;}
      const dc=cam.position.distanceTo(c.wp[5]);
      a.near=dc<4?.8:.3;
      c.shadow.material.uniforms.uSun.value.copy(TW.uBearing.value);
      if(this.mode==='make'&&this.fittingAction&&w===this.hero){
        this.fittingAction.step(dt,w,m);
      }else if(this.mode==='wardrobe'&&this.dressAction&&w===this.hero){
        if(!this.dressAction.paused)this.dressAction.step(dt,p);
      }else{
        a.update(m.t,dt,dt,m,w.ball||m.ball);
      }
      // A dense phone display does not make a distant teammate a close-up.
      // Keep the hero, speakers and close-ups at native pixel density.
      const projected=w.lead||speaking||dc<3.4?px:crowd;
      c.view(projected/Math.max(.4,dc),true);
      c.fade(w.ball?pepper.opacity:this.mode==='talk'&&dc<.5||this.mode==='walk'&&!w.lead&&dc<2.3?0:1,dt);
    }
    pepper.after(cam,dt);
    if(!print){
      this.town.sun.look(r,this.town,h.x,h.z,this.turn,this.sunS!==this.town.g.position.x);
      this.sunS=this.town.g.position.x;this.town.cull(cam,h.x);
      this.town.sideline.frame(this.town,cam,TEAMS.gale,TEAMS.iron,!this.view);
    }
    r.info.reset();r.setRenderTarget(null);r.autoClear=true;
    if(print){
      const studio=this.teamPrint??=new TeamPrint();
      const paper=studio.background(TEAMS.gale,PLAYERS.me.no,profile,W,H);
      const bg=this.scene.background, shown=this.town.g.visible;
      this.scene.background=paper;this.town.g.visible=false;
      try{r.render(this.scene,cam);}
      finally{this.scene.background=bg;this.town.g.visible=shown;}
    }else if(!this.view && this.mode==='walk'){
      const mask=TW.uHiddenProps.value;
      streetSight(this.town.sight,mask,cam.position,this.present,resetView||!this.wasWalking);
      TW.uStreetView.value=1;
      try{paintTown(r,this.scene,cam);}
      finally{TW.uStreetView.value=0;}
    }else paintTown(r,this.scene,cam,portrait);
    this.wasWalking=!this.view && this.mode==='walk';
    this.labels(W,H);
    const A = areaOf(h.x, h.z); if (A && A.id !== this.area && this.mode === 'walk') { this.area = A.id; const e = $('tPlace'); e.textContent = A.n; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); this.io.enter?.(A.id); }
    if (this.close !== this.near) { this.near = this.close; this.ui(); }
  }
  // the marks above their heads, and the arrow to where the story goes on
  labels(W, H) {
    if (this.view) return;
    const box = this.io.$('tIcons'), cam = this.io.cam, talk = this.mode !== 'walk'; box.classList.toggle('off', talk); if (talk) return; const v = V();
    for (const g of this.cast.values()) { let e = this.icons.get(g.id); const want = g.icon && (g.L || g.kind === 'door' || g.kind === 'item') && g.d < 22; if (!want) { if (e) e.style.display = 'none'; continue; } if (!e) { e = el('div', 'tI'); this.icons.set(g.id, e); box.append(e); } const ic = g.st === 'run' || g.st === 'see' ? 'saw' : g.icon; if (e.dataset.i !== ic || e.dataset.n !== (g.name || '')) { e.dataset.i = ic; e.dataset.n = g.name || ''; e.className = 'tI ' + ic; e.replaceChildren(el('b', '', ic === 'saw' ? '！' : ICON[ic]), ...(g.name ? [el('small', '', g.name)] : [])); } const q = this.where(g); v.set(q.x, g.kind === 'door' ? g.y ?? 2.9 : g.kind === 'item' ? 1.1 : 2.16, q.z).project(cam); e.style.display = v.z > 1 ? 'none' : ''; e.style.transform = `translate(${((v.x * .5 + .5) * W).toFixed(1)}px,${((.5 - v.y * .5) * H).toFixed(1)}px)`; e.classList.toggle('near', this.near === g); }
    const a = this.io.$('tWay'), G = this.route?.path[0]||this.goal; if (!G) { a.classList.add('hide'); return; } v.set(G[0], 1, G[1]).project(cam); const sx = v.x * .5 + .5, sy = .5 - v.y * .5, h = this.hero.p, d = hyp(G[0] - h.x, G[1] - h.z), out = v.z > 1 || sx < .06 || sx > .94 || sy < .14 || sy > .86; a.classList.toggle('hide', !out); if (out) { const w = bearing(this.turn,G[0]-h.x,G[1]-h.z), cx = W / 2, cy = H * .5, R = Math.min(W * .42 / Math.max(.02, Math.abs(Math.cos(w))), H * .30 / Math.max(.02, Math.abs(Math.sin(w)))); a.style.transform = `translate(${(cx + Math.cos(w) * R).toFixed(1)}px,${(cy + Math.sin(w) * R).toFixed(1)}px)`; a.firstChild.style.transform = `rotate(${w}rad)`; const metres=Math.round(this.route?distanceLeft(h,this.route.path):d);
        if(a.dataset.metres!==String(metres)){
          a.lastChild.textContent=metres+' 公尺';a.dataset.metres=metres;
        } }
  }
  ui() { this.syncParty(); const { $ } = this.io, g = this.near, b = $('tAct'), W = this.mode === 'walk'; $('town').dataset.mode = this.mode; b.classList.toggle('hide', !W || !g); if (g && W) { const t = g.verb || { foe: '挑戰', talk: '說話', door: '進去', item: '看看' }[g.kind]; b.replaceChildren(el('b', '', t), ...(g.name ? [el('small', '', g.name)] : [])); b.className = 'tA ' + g.kind; } }

  // ---------- into a match and back ----------
  // hands over everybody who is going to play; the town goes with them
  lend(L) {
    this.unfolk();
    const M=new Map();
    for(const w of L){
      this.drop(w,true);
      w.c.group.visible=true;
      w.c.fade?.(1,1);
      w.c.armPad=0;
      this.io.outfit?.(w,true);
      M.set(w.k,w.c);
    }
    this.present=null;
    this.on=false;
    return M;
  }
  back(L) { this.present=null; this.scene.add(this.town.g); for (const w of L) { w.p.act = { k: 'talk', t0: this.m.t, v: .3 }; w.p.down = -9; w.p.air = null; w.p.y = 0; this.anim(w); this.io.outfit?.(w); this.rest(w, w.p.goal.face ?? w.p.yaw); } this.on = true; this.cut = true; }
  leave() { this.mapOpen=false;this.inPortrait=false; for(const g of this.cast.values())g.gone=true;this.stopGuide(); this.on = false; this.unfolk(); for (const g of [...this.cast.values()]) { for (const w of g.L || []) this.drop(w); g.L = null; } for (const e of this.icons.values()) e.remove(); this.icons.clear(); this.cast.clear(); for (const w of this.us || []) this.drop(w); this.us = this.present = this.meeting = null; this.hero = null; this.near = null; }
}
export { COURTS, mug };
