import { beginService, rememberPoint, servicePause } from './serve-routines.js';
import { Charge } from './charge.js';
import { finishPat, finishTeams } from './team.js';
import { displayBall } from './contact.js';
// Ties everything together: loading, screens, input, and turning match events into film.
import * as THREE from './vendor/three.module.min.js';
import { TEAMS, RIVALS, PLAYERS, OPTION_NAME, SP_COL, NET, G, BALL_R } from './config.js';
import { Match, BEAT } from './sim.js';
import { Smash } from './smash.js';
import { Focus } from './focus.js';
import { loadModel, Character, shared, detail } from './figure.js';
import { lookOf, kitOf, styleOf, isLibero, dropPrints } from './looks.js';
import { Animator } from './anim.js';
import { loadMotion } from './motion.js';
import { Arena, BallView } from './arena.js';
import { loadCrowd } from './stands.js';
import { clearScene } from './props.js';
import { Staff, loadStaff, shared_ as staffView } from './staff.js';
import { FX } from './fx.js';
import { receiveCue, setFrame, jumpBadge, stripCover, FramePace } from './lens.js';
import { Director, PANEL } from './camera.js';
import { Sound } from './audio.js';
import { Replay } from './replay.js';
import { RushInk } from './rush.js';
import { Ghosts, Streaks, Brush } from './drama.js';
import { Skids } from './skid.js';
import { Film } from './film.js';
import { cardOf } from './own.js';
import { Title } from './title.js';
import { Referee } from './referee.js';
import { Arts, LOOK } from './arts.js';
import { Bond, GIFT, GIFT_L, HEART } from './bond.js';
import { Squad, Board, card } from './squad.js';
import { Huddle } from './huddle.js';
import { face } from './faces.js';
import { Comic } from './comic.js';
import { League, LeaguePage, INK } from './league.js';
import { Drill, DRILLS, medalOf } from './drill.js';
import { Album, Book, Booth, photos, crew } from './album.js';
import { snap, strike, lens } from './snap.js';

const $ = id => document.getElementById(id), stage = $('stage'), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = new URLSearchParams(location.search), DEV = Q.has('dev');
const save = (() => { let d = { won: {}, lv: 'easy', tut: {}, snd: 1, mus: 1 }; try { d = { ...d, ...JSON.parse(localStorage.getItem('zerospike') || '{}') }; } catch (e) {} return { d, put() { try { localStorage.setItem('zerospike', JSON.stringify(d)); } catch (e) {} } }; })();

const bond = new Bond(save), squad = new Squad(save), book = new Book(save); let V_ = null; // V_: whoever is standing in the album
const renderer = (() => { const o = { canvas: $('gl'), antialias: true, stencil: true, powerPreference: 'high-performance', preserveDrawingBuffer: DEV }; let bad; for (const q of [{}, { powerPreference: 'default' }, { powerPreference: 'default', antialias: false }]) try { return new THREE.WebGLRenderer({ ...o, ...q }); } catch (e) { bad = e; } throw bad; })(); /* some phones refuse the finer settings */ renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false;
const cam = new THREE.PerspectiveCamera(44, 1.7, .08, 90), snd = new Sound(); let T_ = null, W = 1, H = 1, rot = false, wantLand = false, pr = Math.min(devicePixelRatio || 1, 2.25), G_ = null, paused = false, screen = 'load';

function resize() {
  const iw = innerWidth, ih = innerHeight; rot = wantLand && ih > iw; W = rot ? ih : iw; H = rot ? iw : ih; Object.assign(stage.style, { width: W + 'px', height: H + 'px', transform: rot ? `translateX(${iw}px) rotate(90deg)` : 'none' }); renderer.setPixelRatio(pr); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); shared.uRes.value.set(W * pr, H * pr); shared.uDpr.value = pr; if (G_) G_.fx.resize(W, H); if (T_?.ready && !G_) T_.resize(W, H); $('turn').classList.toggle('hide', !(ih > iw) || !('ontouchstart' in window || DEV)); $('turn').textContent = rot ? '直著玩' : '橫著玩'; stage.classList.toggle('rot', rot);
}
addEventListener('resize', resize);
const toStage = e => rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
// turned sideways by us, the browser no longer knows which way is down: long pages are moved by hand then
{ let D = null, mute = 0; const L = { capture: true, passive: false }; addEventListener('pointerdown', e => { if (!rot) return; const s = e.target.closest?.('.pg,#kSheet,.dim'); if (s && s.scrollHeight > s.clientHeight + 2) D = { id: e.pointerId, s, y: toStage(e)[1], v: 0, n: 0, t: performance.now() }; }, L); addEventListener('pointermove', e => { if (D?.id !== e.pointerId) return; const y = toStage(e)[1], d = D.y - y, t = performance.now(); D.y = y; D.n += Math.abs(d); if (D.n > 7) { D.s.scrollTop += d; D.v = D.v * .7 + .3 * d / Math.max(4, t - D.t); } D.t = t; }, L); const up = e => { if (D?.id !== e.pointerId) return; const q = D; D = null; if (q.n < 8) return; mute = performance.now() + 60; let v = q.v * 16; const run = () => { if (Math.abs(v) < .3 || D) return; q.s.scrollTop += v; v *= .95; requestAnimationFrame(run); }; run(); }; addEventListener('pointerup', up, L); addEventListener('pointercancel', up, L); addEventListener('click', e => { if (performance.now() < mute) { e.stopPropagation(); e.preventDefault(); } }, L); }
const show = id => { if (id) charge.cancel(); for (const s of ['title', 'pick', 'lg', 'prac', 'dres', 'album', 'card', 'six', 'huddle', 'comic', 'how', 'pause', 'res', 'load', 'vs']) $(s).classList.toggle('hide', s !== id); screen = id || 'play'; $('hud').classList.toggle('hide', !!id && id !== 'vs'); if (id && id !== 'pause' && id !== 'how') { $('hud').classList.remove('drill'); $('dr').classList.add('hide'); } };

// ---------------- loading ----------------
const figure = async (key, team) => new Character(await loadModel(styleOf(key)), lookOf(key), kitOf(team, PLAYERS[key], isLibero(team, key)), { height: PLAYERS[key].h });
async function preload(ids, onP) { const jobs = [loadMotion(), loadCrowd()]; if (ids.length > 1) jobs.push(loadModel('ref', 'body_polo'), loadStaff(ids[1], squad.off())); for (const id of ids) for (const k of [...new Set([...TEAMS[id].six, TEAMS[id].libero, ...(ids.length > 1 && TEAMS[id].bench || [])])]) jobs.push(loadModel(styleOf(k))); let n = 0; await Promise.all(jobs.map(j => j.then(() => onP && onP(++n / jobs.length)))); }

// the living title picture
async function titleOn() { if (T_) return; const q = T_ = new Title(renderer, cam, figure); await q.build(); if (T_ === q && !G_) q.resize(W, H); }
function titleOff() { if (T_) { T_.dispose(); T_ = null; } cam.clearViewOffset(); }
const TINT = { gale: ['#ff5436', '#fff'], iron: ['#f0ab00', '#fff'], bolt: ['#7447e8', '#fff'], tide:['#087881','#fff'], beat:['#df4524','#fff'], pine:['#226037','#fff'], flare:['#2352dc','#fff'], crown: ['#c22843', '#fff'] };

// ---------------- one match on screen ----------------
const PM_ = new THREE.Matrix4(), FR_ = new THREE.Frustum(), SP_ = new THREE.Sphere();
class Game {
  constructor(away, o = {}) {
    this.blockPoints = 0;
    this.away = away; this.demo = !!o.demo; this.onCourt=!this.demo; this.o = o; this.book = this.demo || o.drill ? null : book; this.pics = []; this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#dff1f8'); this.m = new Match({ away, human: this.demo ? null : 0, level: o.level || save.d.lv, know: o.know, target: o.target || 11, seed: o.seed, cal: save.d.cal ?? .04, bond: bond.levels, ...(this.demo ? {} : { six: squad.six, turn: squad.turn, form: squad.form }) }); this.m.bodies = q => { const c=this.ch.get(q); return c?.matchPose ?? c?.wp; }; if (o.drill) this.dr = new Drill(this.m, o.drill); if (!this.demo) this.m.grid = () => snd.toBeat(); if (this.demo) this.m.pauseLen = 2.2;
    this.arena = new Arena(this.scene, TEAMS.gale, TEAMS[away], Arena.hostFor(away, o, league.d, league.plan)); this.ballV = new BallView(this.scene); this.fx = new FX(this.scene, renderer); this.fx.onCourt=this.onCourt; this.fx.resize(W, H); this.ch = new Map(); this.fx.figs = this.ch; this.an = new Map(); this.lastT = 0; this.ctl = null; this.uiHit = ''; this.tutQ = null; this.slowSnd = 0; this.lips = []; this.tm = []; this.hb = 0; this.acc = 0;
    const mk = this.mark = new THREE.Group(); const rm = (r0, r1, c, seg = 40) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, seg), new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m; };
    this.mFoot = rm(.34, .43, 0xffd36b); this.mAim = new THREE.Group(); this.aimO = rm(.40, .52, 0xffffff); this.aimI = rm(0, .10, 0xffffff, 16); this.aimC = [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.09, .26), this.aimO.material); m.rotation.x = -Math.PI / 2; m.rotation.z = i * Math.PI / 2; const a = i * Math.PI / 2; m.position.set(Math.sin(a) * .60, 0, Math.cos(a) * .60); return m; }); this.mAim.add(this.aimO, this.aimI, ...this.aimC); this.mLand = rm(.20, .28, 0xff3b1f); this.mLandIn = rm(0, .07, 0xff3b1f, 12); mk.add(this.mFoot, this.mAim, this.mLand, this.mLandIn); this.film = new Film(this, snd, save.d); this.scene.add(mk); this.swingInk = new RushInk(this.scene); this.ghosts = new Ghosts(this.scene); this.speed = new Streaks(this.scene); this.skids = new Skids(this.scene); { const c = q => { const k = new THREE.Color(q); return [k.r, k.g, k.b]; }, W_ = c('#ffffff'); this.pal = [[W_, W_, W_, c('#ffd23e'), c('#ff5436'), c('#1b2547')], [W_, W_, c(TEAMS[away].col.acc), c(TEAMS[away].col.acc), c(TEAMS[away].col.dark)]]; } this.arts = new Arts(this); for (const x of [this.mFoot, this.mAim, this.mLand, this.mLandIn]) x.visible = false;
    const dl = new THREE.BufferGeometry(); dl.setAttribute('position', new THREE.BufferAttribute(new Float32Array(22 * 18), 3)); this.path = new THREE.Mesh(dl, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide })); this.path.frustumCulled = false; this.path.visible = false; this.path.renderOrder = 6; this.scene.add(this.path);
    // closing timing ring, drawn on the screen layer
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { uR: { value: 2 }, uC: { value: new THREE.Color('#fff') }, uT: shared.uTime, uA: { value: 1 }, uN: { value: 0 }, uP: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU=(uv-.5)*7.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 vU; uniform float uR,uT,uA,uN,uP; uniform vec3 uC; void main(){ float r=length(vU), a=atan(vU.y,vU.x), f=fwidth(r)*1.2;
      // white target ring with a soft navy halo, and a coloured ring closing in on it; it swells on every knock of the count
      float t=smoothstep(.065+f,.065,abs(r-1.)), th=exp(-pow(abs(r-1.)/.22,2.))*.40; float w=mix(.056,.085,smoothstep(3.,1.,uR))*(1.+.7*uP); float o=smoothstep(w+f,w,abs(r-uR)), ow=smoothstep(w+.055+f,w+.055,abs(r-uR)); float oh=exp(-pow((r-uR)/(w*2.1),2.))*.34;
      float core=smoothstep(.92+f,.86,r)*uN*.14; vec3 c=vec3(.10,.17,.36); float al=max(th,oh); c=mix(c,mix(uC,vec3(1.),.30),core); al=max(al,core); c=mix(c,vec3(1.),t); al=max(al,t); c=mix(c,vec3(1.),ow); al=max(al,ow); c=mix(c,uC,o); al=max(al,o); c=mix(c,vec3(1.,.97,.80),uN*max(t,o)*.45); if(al<.015) discard; gl_FragColor=vec4(c,al*uA); }` })); this.ring.renderOrder = 40; this.ring.visible = false; this.fx.o.add(this.ring);
  }
  later(sec, fn, afterReplay = false) { this.tm.push({ t: sec, fn, afterReplay }); }
  // a photograph for the album: one of every kind is kept (k), and three of them are pasted in when the match is over
  shoot(k, c) { if (this.demo || this.dr || this.repB || this.pics.some(p => p.k === k) && Math.random() < .55) return; this.ph = { k, c }; }
  develop() { const P = this.ph; this.ph = null; const w = W < H ? 380 : 640, h = Math.round(w * H / W), k = document.createElement('canvas'); k.width = w; k.height = h; k.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h); k.toBlob(b => { if (!b) return; const r = new FileReader(); r.onload = () => { P.u = r.result; this.pics = this.pics.filter(q => q.k !== P.k); this.pics.push(P); }; r.readAsDataURL(b); }, 'image/jpeg', .74); }
  keepPics() { const d = new Date().toLocaleDateString('zh-TW'), s = `對${TEAMS[this.away].name}　${this.m.score[0]}：${this.m.score[1]}`; const w = { end: 9, soul: 3 }, L = this.pics.map(p => [(w[p.k] || 0) + Math.random() * 2, p]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(q => q[1]); for (const p of L.reverse()) photos.add({ u: p.u, c: p.c, d: `${d}　${s}` }); }
  quiet() { $('say').classList.add('hide'); this.sayT = 0; }
  pan(p) { const v = V(p.x, p.y || 1, p.z).project(cam); return Math.abs(v.z) > 1 ? 0 : clamp(v.x * .8, -1, 1); }
  // a player and her figure belong together from here on
  join(p, c) { c.group.visible = true; this.scene.add(c.group); const a = new Animator(c, p); a.onBall = (q,power) => { if (!this.demo) snd.bounce(.29+.53*power, this.pan(q)); };
    a.onPush = (q,power) => { if (!this.demo) snd.s('bump_1',.12+.48*power,{pan:this.pan(q)*.6,rate:1.22-.19*power}); }; a.onStep = (sp, pos) => {
      if (!this.demo && a.runup && !p.air && p===this.m.server && p.act.k==='serve') {
        snd.approach(a.runup.u,this.pan(pos));
        return;
      }
      if (sp > 1.7 && !this.demo) { const q = this.pan(pos); snd.stepS(clamp(.18 + sp * .10, .2, .75), q); if (Math.random() < (sp > 3 ? .22 : .07)) snd.squeak(.8, q); }
      if (sp > 4.6) this.fx.bits.dust(pos.x, pos.z, 1, .35);
    };
    this.ch.set(p, c); this.an.set(p, a); this.all_ = null; if (this.rep) this.rep = new Replay(this.ch); return a; }
  async build() { if (!this.demo) snd.calls.cast(this.m.players); for (const tm of this.m.teams) for (const p of tm.all) this.join(p, await figure(p.key, tm.id)); { const c = new Character(await loadModel('ref', 'body_polo'), lookOf('ref'), kitOf('ref'), { height: 1.74 }); this.scene.add(c.group); this.ref = new Referee(c); this.arena.posts[2].also = c.group; } this.staff = await new Staff(this.scene, this.arena).build({ ...TEAMS.gale, off: this.demo ? null : squad.off() }, TEAMS[this.away]); this.hd = new Huddle(this, { $, show, snd, squad, figure, at: toStage }); if (!this.demo) { this.staff.snd = snd; snd.onLip = (p, lip, at) => { if (!lip || this.gone) return; const q = typeof p === 'string' ? this.m.players.find(a => a.key === p) : p, a = q && this.an.get(q); if (!a) return; if (at > .02) this.lips.push({ a, t: at, lip }); else a.mi.talk(lip); }; } this.smash = new Smash(this); this.focus = new Focus(this); this.rep = new Replay(this.ch); this.dir = new Director(cam, this.m, this.fx, this.ch); this.dir.cutNow = true; const hid = []; this.fx.o.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true; } }); this.scene.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true; } }); // Finish GPU linking before a quick exit can dispose an undrawn program.
    try {
      await Promise.all([
        renderer.compileAsync(this.scene, cam), renderer.compileAsync(this.fx.o, this.fx.cam),
        renderer.compileAsync(this.smash.page, this.smash.pc), renderer.compileAsync(this.focus.page, this.focus.pc)
      ]);
    } finally { for (const o of hid) o.visible = false; }
    if (this.demo) this.dir.shot('orbit', {}, true); if (this.dr) this.hall(); else snd.empty = false; return this; }
  dispose() { this.gone = true; if (!this.demo) { snd.turnBall(null); snd.calls.cast([]); snd.onLip = null; } clearScene(this.scene); this.fx.free(); for (const c of [...this.ch.values(), this.ref.c]) c.free(); for (const k in this.hd.made) this.hd.made[k].then(c => c.free()); this.staff.dispose(); this.smash.dispose(); this.focus.dispose(); dropPrints(this.away); }

  // red and blue button: what each would do right now, and which one is asked for ('r', 'b', 'y' = red turned to gold, '*' = free choice, '' = nothing)
  setAct(red, blue, want) {
    const k = red + '|' + blue + '|' + want; if (this.uiHit === k) return; this.uiHit = k; const h = $('hit'), t = $('tip'); h.querySelector('span').textContent = red; t.querySelector('span').textContent = blue; h.style.fontSize = red.length > 1 ? '33px' : ''; h.classList.toggle('gold', want[0] === 'y'); h.classList.toggle('rest', want === 'b' || !want); t.classList.toggle('rest', want !== 'b' && want !== '*' && want !== 'y*' && want !== 'ry' && want !== 'rb'); t.classList.toggle('none', !blue); t.classList.toggle('gold', want === 'ry');
    $('hud').classList.toggle('tossReady', red === '發' && blue === '飄' && want === '*');
  }
  // the four characters fill up like ink rising in a glass
  beatUI() { const m = this.m, B = $('beats').children, q = Math.round(m.heat * 100); if (this.hs === q) return; this.hs = q; for (let i = 0; i < 4; i++) { const v = clamp(m.heat * 4 - i, 0, 1); B[i].style.setProperty('--v', Math.round(v * 100) + '%'); B[i].className = v >= .999 ? 'on' : ''; } $('beats').classList.toggle('hot', m.heat >= .999); }
  // their captain has noticed something; the balloon hangs over her head on the far side of the net
  shout(p, t, d = 2.6, more = '') { const e = $('foe'), T = TEAMS[this.away], n = document.createElement('small'); n.textContent = T.short + '　' + p.d.name; e.replaceChildren(n, document.createTextNode(t)); if (more) { const q = document.createElement('small'); q.className = 'd'; q.textContent = more; e.append(q); } e.style.setProperty('--fc', this.away === 'bolt' ? '#6a35e8' : T.col.main); e.classList.remove('hide', 'in'); void e.offsetWidth; e.classList.add('in'); this.foe = { p, l: d }; this.foeAt(0); snd.shiftCue(this.pan(p)); }
  foeAt(dt) { const f = this.foe, e = $('foe'); if (!f) return; if ((f.l -= dt) <= 0) { this.foe = null; e.classList.add('hide'); return; } const q = this.ch.get(f.p).wp[5], [x, y, z] = this.proj(q.x, q.y + .30, q.z), w = f.w = f.w || e.offsetWidth, h = f.h = f.h || e.offsetHeight, X = clamp(x * W, w / 2 + 12, W - w / 2 - 12), Y = clamp((1 - y) * H - 16, h + 118, H * .7); e.style.visibility = z > 1 ? 'hidden' : ''; e.style.translate = `${X.toFixed(1)}px ${Y.toFixed(1)}px`; e.style.setProperty('--tx', clamp(50 + (x * W - X) / w * 100, 14, 86).toFixed(1) + '%'); }
  say(t, d = 2.2, at) { const e = $('say'); e.textContent = t; e.style.left = at ? at[0] * 100 + '%' : ''; e.style.top = at ? at[1] * 100 + '%' : ''; e.classList.remove('hide'); this.sayT = d; }
  caption(h, p, d = 2.4) { const e = $('cap'); e.replaceChildren(); const a = document.createElement('h3'); a.textContent = h; e.append(a); if (p) { const q = document.createElement('p'); q.innerHTML = p; e.append(q); } e.classList.remove('hide', 'in'); void e.offsetWidth; e.classList.add('in'); this.capT = d; }

  // ---------------- the practice court ----------------
  hall() { // nobody is watching: no crowd, no officials, only our own people
    this.arena.stands.ppl.visible = false; this.staff.few = true; this.ref.c.group.visible = false; this.ref.away = true; snd.empty = true; $('hud').classList.add('drill'); $('dr').classList.remove('hide'); if (this.dr.kind !== 'serve') return; const g = this.tgt = new THREE.Group(), ring = (a, b, c, o, y) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 56), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 2; return m; };
    g.add(ring(0, .34, 0xff3b1f, .96, .016), ring(.34, .68, 0xffffff, .94, .015), ring(.68, 1, 0xffc832, .92, .014), ring(1, 1.05, 0x1b2a5c, .9, .013), ring(.33, .35, 0x1b2a5c, .6, .017), ring(.67, .69, 0x1b2a5c, .5, .017)); const k = this.pin = new THREE.Mesh(new THREE.ConeGeometry(.30, .62, 4), new THREE.MeshBasicMaterial({ color: 0xffc832 })); k.rotation.x = Math.PI; const e = new THREE.Mesh(new THREE.ConeGeometry(.38, .80, 4), new THREE.MeshBasicMaterial({ color: 0x1b2a5c, side: THREE.BackSide })); k.add(e); e.position.y = .02; g.add(k); this.scene.add(g);
  }
  drFrame() { const D = this.dr; D.tick(); const A = D.at; if (A && this.tgt) { this.tgt.position.set(A.x, 0, A.z); const u = Math.min(1, this.m.rt - (this.tgT || 0)), s = A.r * (u < .3 ? 1.25 * Math.sin(u / .3 * 1.9) : 1); this.tgt.scale.set(s, 1, s); this.pin.scale.set(1 / A.r, 1, 1 / A.r); this.pin.position.y = 1.55 + .14 * Math.sin(this.m.rt * 5); this.pin.rotation.y = this.m.rt * 1.7; this.pin.visible = !A.hit; } this.ref.c.group.visible = false; }
  // the camera of the serving practice: high enough to see the target over the tape, then after the ball
  drCam(P, L, d) { const D = this.dr, m = this.m, A = D.at, s = m.server, b = m.ball, tall = W < H ? 1 : 0, gone = D.fly; if (!gone) { P.set(s.x * .45 + .5, 4.7 + tall * .8, s.goal.z + 4.6); L.set(A.x * .30, .9, -3.2); d.wf = 40; d.k = 2.6; d.wy = .10 * tall; } else { P.set(A.x * .55, 3.9 + tall * .8, 3.4 + tall * 1.4); L.set(A.x * .92, .2, A.z); d.wf = 40; d.k = 3.2; } }
  drill(e) {
    const D = this.dr, d = this.dir, fx = this.fx, K = D.kind, C = DRILLS[K], word = (t, at, c = '#ff5436', h = .20) => fx.word(t, at, { c, h, life: 1.1 }); if (e.k === 'ball') { if (K === 'serve') { this.tgT = this.m.rt; D.fly = 0; d.only = ''; d.shot('free', { force: true, fn: (P, L, q) => this.drCam(P, L, q) }); d.only = 'free'; } else if (K === 'set') { if (d.only !== 'set') { d.shot('set', { force: true }); d.only = 'set'; } } else if (d.name !== 'theirs') d.shot('theirs', { force: true }); if (e.n === 1 && !this.drS) { this.drS = 1; snd.word('prac_coach_' + C.say, .9); this.say(C.how.split('\n').join(' '), 4.2); } if (K === 'dig' && e.score > 0 && e.score % 8 === 0 && this.drU !== e.score) { this.drU = e.score; snd.word('prac_coach_2', .85); } if (K !== 'dig' && e.n === 11) snd.word('prac_coach_2', .85); }
    if (e.k === 'land') { const at = V(e.pos.x, .9, e.pos.z); if (e.s) { word(e.bull ? '正中紅心！' : '打中了！', V(at.x, 2.1, at.z), e.bull ? '#ffb800' : '#ff5436', e.bull ? .24 : .19); word('+' + e.s, { sx: .5, sy: W < H ? .30 : .26 }, '#fffaf0', .26); if (e.bull) { fx.flash = Math.max(fx.flash, .4); fx.ring(e.pos.x, .03, e.pos.z, 3.0, .5, '#ffe08a'); navigator.vibrate?.([30, 30, 60]); if (Math.random() < .6) snd.coach('good', 'coach', { at: .3, v: .8 }); } } else { word(e.net ? '掛網！' : e.inn ? '差一點！' : '出界！', V(at.x, 1.7, at.z), '#8fa3b8', .17); snd.tick('b'); } this.drPop = 1; }
    if (e.k === 'dug') { this.drPop = 1; if (e.combo > 0 && e.combo % 5 === 0) { word(e.combo + ' 連接！', { sx: .5, sy: W < H ? .68 : .72 }, '#ff5436', .22); } } if (e.k === 'drop') { snd.tick('b'); this.drPop = 1; if (Math.random() < .6) snd.coach('bad', 'coach', { at: .25, v: .75 }); } if (e.k === 'set') { this.drPop = 1; if (e.s) { if (e.combo >= 5 && e.combo % 5 === 0) { word(e.combo + ' 連續！', { sx: .5, sy: W < H ? .70 : .74 }, '#ff5436', .22); } } else { word(e.got !== e.want ? '是' + OPTION_NAME[e.want] + '！' : '沒跟上！', { sx: .5, sy: W < H ? .70 : .74 }, '#8fa3b8', .17); } }
    if (e.k === 'end') endDrill(this); const n = $('drV'); if (n.textContent !== String(e.score)) { n.textContent = e.score; n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); } $('drN').textContent = K === 'dig' ? '接到幾球' : `第 ${Math.min(e.n, D.max)} 球，共 ${D.max} 球`; $('drL').replaceChildren(...(K === 'dig' ? [0, 1, 2].map(i => { const q = document.createElement('i'); if (i < e.lost) q.className = 'x'; return q; }) : [document.createTextNode(e.combo > 1 ? `連中 ${e.combo}` : '')]));
  }
  // whatever the last point has left behind: pages, words, slow motion, glowing hands
  tidy() { if (!this.demo) { snd.calls.cancelMatch(); this.lips.length = 0; } const fx = this.fx, d = this.dir; this.letGo(); this.skids.clear(); this.smash?.end(); this.focus?.clear(); this.riseT = 0; this.speed.clear(); $('hud').classList.remove('film', 'whip'); this.rep.clear(); this.endRep(); this.mk = this.mkB = null; this.grades = [0, 0, 0, 0]; for (const c of this.ch.values()) { c.u.uLit.value = 0; c.u.uGlow.value = 0; } $('score').style.opacity = ''; d.queue = []; d.hold = 0; this.film.clear(); fx.clearPanels(1); this.film.shut(0); Brush.uncount(1); fx.dimWant = 0; fx.nightWant = 0; fx.lines.want = 0; this.tm = this.tm.filter(q => q.keep); $('cap').classList.add('hide'); }

  // ---------------- match events -> film, effects, sound ----------------
  on(e) {
    // Two contacts can share a tick. Keep the server, scorer and
    // input logic on the live path while the shot shows both hands.
    const strike=this.inkMeet;
    if(this.ch.get(e.p)?.court && ['recv','set','attack','serve','block'].includes(e.type))
      this.inkMeet={...e,time:this.m.t};
    const m = this.m, fx = this.fx, d = this.dir, us = p => p && p.team === 0, demo = this.demo, A = this.arena; const cinema = (n, o = {}, c) => { if (!demo) d.shot(n, { force: true, ...o }, c || d.name === 'stuff'); };
    if (e.type === 'point' && !demo && !e.over) snd.announcePoint(e, this.away);
    const active=this.an.get(e.p);
    if(active && e.type==='miss') active.missedDig=e.p.fell && m.t<e.p.down+.12 ? e.p.fell : e.p.act;
    active?.effort?.contact(e,active.left);
    // Only the nearby hitter is audible. Do not layer everyone on court
    // or repeat the intake when she presses during her first breath.
    if(!demo && us(e.p)){
      if(e.type==='serveReady' || (e.type==='toss' && m.t-m.stT>1.8))
        snd.inhale(.78,true);
      if(e.type==='serve' || (e.type==='attack' && !e.tip && e.charge>.25))
        snd.exhale(.56+.44*(e.charge||0),active?.effort?.duration);
    }
    if(!demo && !this.dr){
      if(e.type==='judge' && e.grade==='p' && !e.off && e.who?.team===0)
        d.followPerfect(e.who,e.beat);
      if(e.type==='point') rememberPoint(m,e);
      if(e.type==='newRally') beginService(m);
    }
    this.staff.on(e, m); A.stands.react(e, m);
    if (!demo && (e.type==='recv' || e.type==='set' || e.type==='newRally')) this.film.trackTouch(e);
    switch (e.type) {
      case 'newRally': this.tidy(); cinema(e.serving === 0 ? 'serveUs' : 'serveThem', { p: e.server }); if (e.point >= 0) { $('mp').textContent = (e.point ? '對手' : '我方') + (m.opt.target ? '賽末點' : ''); $('mp').classList.remove('hide'); if (!demo) this.say(e.point ? '對手賽末點，守住！' : '賽末點，拿下它！', 1.8); } else $('mp').classList.add('hide'); break; // the camera glides back and the next server walks into the picture
      case 'timeout': this.tidy(); this.hd.start(e); break;
      case 'drill': this.drill(e); break;
      case 'serveReady': if (!demo) { snd.whistle(); this.ref.signal('serve', e.p.team); if (us(e.p)) snd.speak('serve', e.p, { p: .62, at: .21 }); else snd.speak('ready', this.mate(), { p: .55, at: .35 }); if (d.name !== 'serveUs' && d.name !== 'serveThem') cinema(us(e.p) ? 'serveUs' : 'serveThem', { p: e.p }); this.tut('rule5', '咚、咚、按！', '每一球都跟著音樂的拍子：先聽到「咚、咚」兩聲，<b>第三拍就是你按</b>。那一刻圈圈剛好縮到跟白圈重疊，畫面上和按鈕上都看得到。<br>圈圈什麼顏色，就按什麼顏色的鈕。' + (us(e.p) ? '<br>現在輪到你發球：<i class="r">紅鈕</i>強力跳發，<i class="b">藍鈕</i>安全飄球。' : '')); } break;
      case 'call': if (!demo) this.later(.9, () => { if (this.gone || m.state !== 'preServe' && m.state !== 'serveWait') return; const team = m.teams[e.p.team], captain = team.all.find(p => p.key === team.T.cap) || e.p; this.an.get(captain)?.mi.set?.('grit', 1.4, 3); snd.captain(e.v, captain); this.tut('foe', '對手看出來了！', '一直打同一招，對手就會記住，還會互相提醒。<br>聽到她們喊什麼，<b>下一球就換別招</b>，她們就會撲空。'); }); break;
      // the hitter over there does not look for a gap: she has picked one of us
      case 'lock': if (!demo) { const c = this.ch.get(e.p), q = this.ch.get(e.at); d.only = ''; this.fling('square', { q: e.at, p: e.p }); d.only = 'square'; this.aimed = { p: e.p, q: e.at }; c.u.uGlow.value = .75; c.u.uGlowCol.value.set(TEAMS[this.away].col.acc); fx.mark(q, 'bang', Math.min(1.2, e.T + .3), { s: .30 }); this.an.get(e.at).mi.set?.('grit', 1.2, 3); snd.charge(); this.later(.10, () => snd.heart(.9)); fx.nightWant = .38; this.tut('sq', '重砲直擊！', '對手衝著她來了！這球不用跑，會直直打過來。<br><b>站穩，跟著拍子按</b>：按得越準，頂得越穩；按晚了，人會被打飛。'); } break;
      case 'unlock': if (!demo && this.aimed) { this.letGo(); if (m.state !== 'point') this.fling('theirs', {}); } break;
      case 'photo': break;
      case 'shove': if (!demo) { const c = this.ch.get(e.p), S = this.skids.start(e.p, c, { T: e.T, x: e.p.shv.x, z: e.p.shv.z, d: e.d }); if (S && (us(e.p) || e.d > .35)) { snd.squeak(1, this.pan(e.p)); if (e.d > .4) this.later(e.T * .45, () => { snd.sq = 0; snd.squeak(.9, this.pan(e.p)); }); } fx.bits.dust(e.p.x, e.p.z, 6 + e.d * 10 | 0, .8 + e.d); if (us(e.p) && e.d > .45) { fx.word('頂住!!', V(e.p.x, 2.05, e.p.z), { c: '#ff3b1f', h: .16, life: .9 }); d.kick = -5; fx.shake = Math.max(fx.shake, .5 + e.d * .3); navigator.vibrate?.(e.sq ? [30, 40, 50] : 35); } } break;
      case 'charge': if (!demo && e.p.team) { const L = LOOK[e.p.key]; this.ch.get(e.p).u.uGlow.value = .12; this.ch.get(e.p).u.uGlowCol.value.set(L.c); snd.charge(); snd.breath(.8); fx.nightWant = .10; this.later(.75, () => { fx.nightWant = 0; }); } break;
      case 'giant': if (!demo) { const c = this.ch.get(e.p); this.riseT = m.rt + 1.0; this.film.close(e.p, { mood: 'burn', quick: .10 }); this.film.shutIn(1.1); this.touch('leap', { grade: 'p', p: e.p }, { pos: { x: e.p.x, y: .12, z: e.p.z }, who: [...m.blk.list, m.hit?.p].filter(Boolean) }); c.u.uGlow.value = .12; c.u.uGlowCol.value.set('#ffffff'); snd.wall?.(1); snd.speak('block', e.p, { must: 1 }); fx.shake = Math.max(fx.shake, .5); this.big = m.rally; } break;
      case 'swallow': if (!demo) { this.swT = m.rt + 1.2; snd.zero(); snd.speak('reach', e.p, { must: 1 }); } break;
      case 'guess': this.eye = { k: e.k, r: m.rally }; break;
      case 'toss': if (this.foe) this.foe.l = Math.min(this.foe.l, .5); if (!demo) { d.queue = []; if (d.name !== (us(e.p) ? 'serveUs' : 'serveThem')) cinema(us(e.p) ? 'serveUs' : 'serveThem', { p: e.p }); d.o.go = 1; } if (e.style === 'jump' && !demo) { snd.riser(.45); if (!us(e.p)) snd.gasp(.35); } break;
      case 'jump': { const p = e.p; snd.jump(this.pan(p)); if (!demo && e.opt !== 'SV') { snd.speak('hit', p, {p: us(p) ? .7 : .44,pan:this.pan(p)}); snd.breath(us(p) ? clamp(.62 + m.cross * .05 + (m.matchPoint() >= 0 ? .15 : 0), 0, .95) : clamp(.34 + m.cross * .05, 0, .7)); if (us(p)) snd.inhale(); } else if (!demo && us(p)) { snd.breath(.55); } if(e.opt==='SV') fx.bits.dust(p.x,p.z,3,.65); else fx.bits.takeoff(p); if (us(p) && !demo) { this.grades[2] = e.grade === 'p' ? 2 : 1; if (e.opt === 'SV') { if (d.name !== 'serveUs') cinema('serveUs', { p }); } else { const full = m.ready(); if (full) this.soulUp(p); else { if (d.name !== 'hitter') cinema('hitter', { p }); this.an.get(p).mi.set('grit', 1.6, 8); this.touch('jump', e, { pos: { x: p.x, y: .10, z: p.z }, who: [p] }); } if (e.grade === 'p' && !full) snd.slow(); fx.dimWant = full ? .08 : .0; this.ch.get(p).u.uLit.value = 1; } } else if (!demo && !us(p) && e.opt !== 'SV') { if (d.name !== 'theirs') cinema('theirs', {}); d.o.up = d.t; } break; }
      case 'fake': fx.bits.dust(e.p.x, e.p.z, 5, .8); if (!demo) snd.jump(this.pan(e.p)); break;
      case 'leap': snd.jump(this.pan(e.p)); fx.bits.dust(e.p.x, e.p.z, 5, .8); if (!demo && us(e.p)) { if (d.name === 'theirs') d.o.go ??= d.t; if (!(this.riseT > m.rt)) { this.riseT = m.rt + .85; this.film.close(e.p, { mood: 'burn', quick: .12 }); this.film.shutIn(.95); this.touch('leap', e, { pos: { x: e.p.x, y: .12, z: e.p.z }, who: [...m.blk.list, m.hit?.p].filter(Boolean) }); } } break;
      case 'wall': if (!demo) this.wallUp(e); break;
      case 'sit': if (d.name === 'theirs') d.o.back = d.t; if (!demo) { if (e.right && e.p) { const p = e.p; this.film.close(p, { mood: 'glare', quick: .10 }); this.film.shutIn(1.0); this.touch('read', e, { pos: { x: p.x, y: .95, z: p.z }, who: [p] }); snd.zero(); fx.bits.dust(p.x,p.z,3,.58); } else { for (const p of e.who) fx.mark(this.ch.get(p), 'bang', .8, { s: .22 }); this.say('她真的要扣，要跳起來攔！', 1.1); } } break;
      case 'fooled': if (!demo) { fx.mark(this.ch.get(e.p), 'what', 1.0, { s: .24 }); this.say('上當了！她只是輕輕一吊', 1.2); } break;
      case 'wrong': if (!demo) { this.say(e.want === 'b' ? '藍圈要按藍色鈕！' : '紅圈要按紅色鈕！', 1.1); } break;
      case 'soul': if (!demo) { Brush.earn(e.n); if (e.n === 4) this.later(.7, () => { if (!this.gone) this.tut('soul', '一球入魂！', '按得準就會蓋上字，四個字集滿了。<br>下一次扣球圈圈會變<i class="y">金色</i>：一、球、入，數到<b>魂</b>就按下去！'); }); } break;
      case 'five': { const q = e.pos; snd.clap(this.pan(q)); fx.ring(q.x, q.y, q.z, .55, .24, '#ffffff', { n: V(cam.position.x - q.x, cam.position.y - q.y, cam.position.z - q.z) }); fx.bits.sparks(q.x, q.y, q.z, 9, .55, '#ffd23e'); if (d.name === 'five') {  fx.word('啪！', V(q.x, q.y + .16, q.z), { h: .17, c: '#ffd23e', c2: '#ff8a1f', life: .7, dx: .16, dy: .02 }); } break; }
      case 'serve': case 'attack':
        if (e.charge) {
          this.ring.visible=false;
          if (!demo) snd.s('boom', .56*e.charge, {fix:1, rate:1.14});
          const q=e.pos, n=V(cam.position.x-q.x,cam.position.y-q.y,cam.position.z-q.z);
          fx.ring(q.x,q.y,q.z,.38+.36*e.charge,.18,'#fff5d2',{n});
          fx.ring(q.x,q.y,q.z,.26+.23*e.charge,.125,'#ffbe4a',{n});
        }
        if (!demo && e.type === 'attack' && this.bigHit(e)) break; this.strike(e); if (!demo && e.sq) this.cannon(e); else if (this.aimed) this.letGo(); if (!demo && !us(e.p) && e.type === 'attack' && !e.tip) { this.riseT = 0; const w = m.dig?.b, T = this.touch('foehit', { p: e.p, grade: e.grade }, { pos: e.pos, who: [e.p, ...(m.blk?.list || []).filter(q => q.air)] }); const hit_ = m.hands(0); this.later(T, () => { if (!hit_ && !this.aimed && m.state !== 'point' && d.name === 'theirs') { const D = m.dig, q = D && D.def === 0 && D.b ? D.b : w; if (q) this.fling(q.p.act.style === 'dive' ? 'digLow' : 'dig', { p: q.p }, q.P); } }); } if (!demo && !us(e.p) && e.tip) fx.mark(this.ch.get(m.dig?.b?.p || m.teams[0].rot[4]), 'bang', .8, { s: .26 }); if (!demo && !us(e.p) && e.tip) snd.speak('tip', m.teams[0].all.find(p => p.on && p.key === 'libero') || m.teams[0].rot.find(p => p.on && p.key === 'setter') || this.mate(), { any: 1, must: 1, at: .05 }); break;
      case 'set': { if (e.mix && !demo) { fx.mark(this.ch.get(e.to), 'heart', 1.2, { s: .24 }); if (e.mix !== e.to) { fx.mark(this.ch.get(e.mix), 'heart', 1.0, { s: .20, late: .1 }); { const r = Math.random(); snd.speak('co', r < .55 ? e.mix : r < .8 ? e.p : e.to, { must: 1, at: .02 }); } } this.tut('mix', '合擊！', '她先跳起來騙對手，真正的主角從她背後竄出來打。<br>兩個人越有默契，這一招越準。'); } if (e.k !== 'D') snd.setT(this.pan(e.pos), !demo && us(e.p) ? e.grade : undefined); if (!demo && !e.zero && !e.mix) snd.speak('set', e.p, {p:.40,pan:this.pan(e.pos)}); { const q = { p: .75, g: .5 }[e.grade] ?? .28, u = us(e.p); fx.trail.set(demo ? 0 : u ? q : .3, 1, u ? .055 : .045, .20, u ? (e.grade === 'p' ? '#ffc21e' : '#ffffff') : TEAMS[this.away].col.acc); } if (!demo) { fx.bits.sparks(e.pos.x, e.pos.y, e.pos.z, us(e.p) ? 10 : 4, us(e.p) ? .5 : .35, '#fffaf0'); if (us(e.p) && e.to) { const T = this.touch('set', e, { pos: e.pos, who: [e.p], to: m.hit?.pc }), go = () => { if (this.gone || m.hit?.p !== e.to || d.name === 'soul') return; cinema('hitter', { p: e.to, zero: e.zero }); this.an.get(e.to).mi.set('grit',1.5,8); if (e.zero) this.zero(e); }; this.later(T, go); if (e.grade === 'p' && e.k === 'Q') this.grades[2] = 2; } else if (!us(e.p)) { const b_ = m.blk?.def === 0 && m.blk.list[0]; if (b_ && !e.zero) this.fling('theirs', { p: b_ }, { x: b_.act.tgt ?? b_.x, z: .4 }); else cinema('theirs', {}); if (e.zero) this.zero(e); } } break; }
      case 'recv': { if (e.brace) this.ring.visible=false; this.an.get(e.p).absorb(e, m.t, demo || this.dr ? null : strike, m); const p = e.p, hard = e.speed > 13, stood = this.aimed && us(p); if (this.aimed) { this.dir.o.stay = 1; const A_ = this.aimed; this.later(stood ? .46 : .05, () => { if (this.aimed !== A_) return; this.letGo(); if (m.state === 'pass' && m.setPlan?.i === 0) this.fling('set', { p: m.setPlan.S }, m.setPlan.tgt); }); } if (stood && !demo) { fx.ring(p.x, .02, p.z, 2.6, .5, '#fffaf0', { jag: 1 }); fx.ring(e.pos.x, e.pos.y, e.pos.z, 1.5, .34, TEAMS[this.away].col.acc, { n: V(0, .25, 1), jag: 1 }); fx.bits.sparks(e.pos.x, e.pos.y, e.pos.z, 16, 1, '#ffd23e'); snd.boom(.55); } if (us(p) && p.role === 'L' && (e.sw || e.dive && e.grade === 'p')) this.savedBy = m.rally; snd.bump(clamp(e.speed / 20, .3, 1), this.pan(e.pos), !demo && us(p) ? e.grade : undefined); if (e.dive) snd.dive(this.pan(p)); if (!demo && (e.dive || hard)) { if (us(p) && m.cross >= 6 && Math.random() < .5) snd.speak('hold', this.mate(p), { any: 1, at: .30, must: 1 }); else snd.speak('saved', p, { p: e.dive ? 1 : .55, pan: this.pan(p), at: .28, must: e.dive }); if (e.dive || hard && !m.attackInfo?.serve) snd.ooh(Math.min(.62, .26 + .07 * m.cross)); } if (e.sw) this.later(.10, () => { if (!this.gone) snd.roar(1.1, { v: .8 }); }); if (!demo && us(p) && e.grade !== 'b' && !(e.dive || hard)) { const H_ = m.teams[0].rot.filter(q => q.on && q !== p && q.act.k === 'hit' && q.role !== 'S'); if (H_.length) snd.speak('ask', H_[Math.random() * H_.length | 0], { p: .7, at: .34 }); } if (us(p)) { fx.dropPanel(1, .06); if (!demo && fx.panelUp(2)) { this.punch(e.dive ? .4 : 1.2); this.film.shutIn(e.dive ? .34 : .26); } this.grades = [e.grade === 'p' ? 2 : 1, 0, 0, 0]; if (!demo) { const T = this.touch(e.dive ? 'dive' : 'recv', e, { pos: e.pos, who: [p], hard }); if (e.dive) { this.saved(e); this.later(.10, () => this.shoot('save', `${p.d.name}捨身救球`)); } this.later(T + (e.dive ? .16 : 0), () => { if (m.state === 'pass' && m.setPlan?.i === 0) this.fling('set', { p: m.setPlan.S }, m.setPlan.tgt); }); } } else if (!demo) { const T = this.touch(e.dive ? 'foedive' : 'foe', e, { pos: e.pos, who: [p], hard }); this.later(T, () => { if (m.state === 'pass' && !this.gone) cinema('rally', {}); }); snd.speak('saved', p, { p: .4, pan: this.pan(p) }); } if (e.dive) fx.ring(e.pos.x, .02, e.pos.z, 1.3, .42, '#fffaf0'); else fx.ring(e.pos.x, e.pos.y, e.pos.z, hard ? .9 : .6, .28, '#fffaf0', { n: V(0, .4, p.s * -1), jag: hard }); if (hard || e.dive) { fx.bits.sparks(e.pos.x, e.pos.y, e.pos.z, e.dive ? 5 : 8, .6, '#fffaf0'); if (!e.dive) fx.bits.dust(p.x, p.z, 6, 1); fx.shake = Math.max(fx.shake, .3); if (!us(p)) fx.word(e.dive ? '撈起來!!' : '接住!', V(e.pos.x, e.pos.y + .5, e.pos.z), { c: TEAMS[this.away].col.acc, h: .13, life: .8 }); A.cheer[us(p) ? 0 : 1] = .75; if (e.dive || !m.attackInfo?.serve) snd.roar(m.cross > 5 ? .8 : .5, { v: Math.min(.85, .22 + .11 * m.cross) }); } this.ballV.hit(0, 1, 0, .34); fx.trail.set(0); fx.lines.want = 0; fx.dimWant = 0; fx.nightWant = 0; break; }
      case 'block': { const p = e.p, st = e.result === 'stuff'; if (this.aimed) this.letGo(); if (!st && !demo && !us(p)) { d.queue = []; d.hold = 0; if (!e.blast) d.shot(e.result === 'side' ? 'pan' : 'rally', {}); } if (st) this.mkB = { p, t: m.t, x: e.pos.x };
        const wait=this.smash.deflect(strike,this.inkMeet);
        snd.block(st || e.blast ? 1 : .7, this.pan(e.pos), wait); if (!demo) snd.speak('block', p, { p: st ? 1 : .4, pan: this.pan(e.pos), at: wait+(st ? .06 : .02), must: st, any: 1 }); if (!this.smash.on) m.freeze = this.smash.blockHold(e); fx.shake = st || e.blast ? .9 : .4; fx.ring(e.pos.x, e.pos.y, e.pos.z, st || e.blast ? 2.3 : 1.2, .32, '#fffaf0', { n: V(0, .1, 1), jag: 1, wait }); fx.bits.sparks(e.pos.x, e.pos.y, e.pos.z, st || e.blast ? 18 : 8, 1, '#ffd23e', wait); if(e.pos.y<NET+.25) A.pushNet(e.pos.x, NET-.055, p.s*(st?2.8:1.65)); fx.word(st ? '碰!!' : e.blast ? '打穿!!' : e.result === 'side' ? '打手!' : '觸球!', V(e.pos.x, e.pos.y + .25, e.pos.z), { c: st ? (us(p) ? '#ff3b1f' : TEAMS[this.away].col.acc) : e.blast ? '#ff3b1f' : '#fffaf0', h: st || e.blast ? .20 : .13, life: wait+(st ? 1.0 : .7), late: wait }); fx.trail.set(st || e.blast ? 1 : .6, e.blast ? 3 : 1); if (!demo && us(p)) { this.riseT = 0; const T = this.touch(st ? 'stuff' : 'block', e, { pos: e.pos, who: [...(m.blk?.list || [p]), e.hitter].filter(Boolean) }); if (!st) this.later(T + .10, () => { const D = m.dig; if (m.state !== 'point' && D && D.def === 0 && D.b) this.fling(D.b.p.act.style === 'dive' ? 'digLow' : 'dig', { p: D.b.p }, D.b.P); else if (m.state !== 'point' && d.name === 'theirs') d.shot('pan', { force: true }); }); } if (st && !demo) { if (us(p)) { this.later(.12, () => this.shoot('wall', `${p.d.name}封死對手`)); snd.wall?.(1); this.film.close(p, { mood: 'roar' }); this.film.shutIn(.9); } d.shot('stuff', {}); this.shut = { p, vic: e.hitter && e.hitter.team !== p.team ? e.hitter : null, r: m.rally }; } this.ballV.hit(0, 0, 1, .45); fx.lines.want = 0; fx.dimWant = 0; fx.nightWant = 0; A.cheer[us(p) ? 0 : 1] = 1; break; }
      case 'net': snd.net(this.pan(e.pos)); A.pushNet(e.pos.x, Math.min(e.pos.y, NET - .035), Math.sign(e.vz || m.ball.vz || 1) * clamp(e.speed * .7, 3, 11)); fx.word('觸網!', V(e.pos.x, NET + .2, 0), { h: .15, c: '#fffaf0' }); break;
      case 'miss': if (this.aimed) this.letGo(); snd.breath(0); if (!demo) { fx.bits.dust(e.p.x, e.p.z, 8, 1.2); if (us(e.p)) snd.gasp(.4); if (e.p.act?.dive) snd.dive(this.pan(e.p)); } break;
      case 'shank': this.an.get(e.p).absorb(e, m.t); if (this.aimed) { const A_ = this.aimed; this.dir.o.stay = 1; this.later(.5, () => { if (this.aimed === A_) this.letGo(); }); if (!demo && us(e.p)) { snd.boom(.7); fx.shake = Math.max(fx.shake, .9); fx.ring(e.p.x, .02, e.p.z, 2.8, .5, '#fffaf0', { jag: 1 }); fx.bits.dust(e.p.x, e.p.z, 14, 1.8); } } if (!e.slip) this.wild = m.rally; if (d.name === 'fly') { d.queue = []; d.shot('pan', {}); } snd.bump(.8, this.pan(e.pos)); if (!e.slip) fx.word(us(e.p) ? '噴掉了!' : '噴掉!', V(e.pos.x, e.pos.y + .5, e.pos.z), { h: .13, c: '#fffaf0' }); break;
      case 'bite': if (!demo) fx.mark(this.ch.get(e.p), 'what', 1.0, { s: .24 }); break;
      case 'read': if (!demo) this.say('讀到了！隊友提早補位', 1.1); break;
      case 'choice': if (!demo) this.grades[1] = e.grade === 'p' ? 2 : 1; break;
      case 'judge': { if (e.beat === 'block' && d.name === 'theirs' && (e.grade === 'o' || e.grade === 'b' || e.off)) d.o.back = d.t; if (e.off) break; if (e.beat === 'hit') this.grades[3] = e.grade === 'p' ? 2 : 1; break; }
      case 'early':
      case 'late': snd.breath(0); if (!demo) Brush.uncount(200); if (this.smash.on) this.smash.end(); $('hud').classList.remove('whip'); if (e.beat === 'block' && d.name === 'theirs') d.o.back = d.t; if (e.type === 'early') break; if (!demo && e.beat !== 'block' && !e.out && !e.cover) { this.tut('idle', '不按，她就不會動', '接球、托球、起跳、扣球，<br>每一下都要你按。<br>白圈亮起再點按，<br>搶按會揮空。'); fx.word('沒按到!', { sx: clamp(this.rx ?? .5, .22, .78), sy: clamp(this.ry ?? .5, .2, .72) }, { h: .15, c: '#ffd23a', life: .95, dy: .10, dx: 0, rot: -.05 }); if (e.who) this.an.get(e.who)?.mi?.set('shock', 1.4, 8); } break;
      case 'noopt': if (!demo) this.say('一傳太差，那一點托不到', 1.2); break;
      case 'floor': {
        if (!demo && !e.win && e.why === 'kill' && this.rep.ballCam)
          this.rep.record(e.t, { ...m.ball, ...e.pos, y: BALL_R, contact: true });
        snd.breath(0); const q = e.pos, big = e.speed > 14, tier = e.tier; snd.floor(clamp(e.speed / 22, .3, 1), this.pan(q)); if (big) { const ours = !this.mk || this.mk.p.team === 0; fx.shake = .18 + tier * .055; if (!demo) {
        const T=.075+tier*.028;
        this.focus.hit({ T, pos:q, floor:true, sq:clamp(e.speed/33,.42,.88), n:V(0,1,0), big:0 });
        if(tier>0) snd.boom(.34+.16*tier);
        navigator.vibrate?.(ours ? [60+tier*20,40,30] : 45);
        this.dir.kick=-(1+tier*.42);
      }
      fx.trail.pts.length=0;
      fx.lines.want=fx.lines.k=0;
      this.speed.clear();
      m.freeze = demo ? .04 : .075 + tier * .028;
    } this.ballV.hit(0, 1, 0, .4); fx.trail.set(0); break; }
      case 'bounce': this.ballV.hit(0, 1, 0, clamp(e.speed*.052,.10,.32)); snd.bounce(clamp(e.speed / 6, .1, 1), this.pan(e.pos || m.ball)); break;
      case 'point': if (this.aimed) this.letGo(); if (!demo) { this.film.shutIn(.12); Brush.uncount(); save.put(); } this.pointFilm(e); break;
    }
  }
  inHands(m, b) {
    const p = b.held || (m.state === 'toss' ? m.server : null);
    const a = p && this.an.get(p), q = a?.serveBall;
    if (q) return { ...b, x:q.x, y:q.y, z:q.z, serveContact:a.serveContact };
  }
  slowmo(v, sec) { this.sm = { v, l: sec }; }
  // ---------------- signature moments ----------------
  soulUp(p) { // all four characters are there: the hall goes quiet, only she and the ball are left
    const c = this.ch.get(p), fx = this.fx; snd.charge(); snd.hush(1); { const mi = this.an.get(p).mi; mi.set('grit', 1.6, 8); mi.bl = -1; mi.dbl = false; mi.next = 2.4; } $('say').classList.add('hide'); this.sayT = 0; { const L = LOOK[p.key]; c.u.uGlow.value = .12; c.u.uGlowCol.value.set(L?.c || '#ffb21f'); } fx.nightWant = .10; this.dir.shot('soul', { p, T: Math.max(.6, this.m.realLeft() || .9), force: true });
    this.film.shut(0);
  }
  wallUp(e) { // what stands in front of our spiker
    if (e.kind !== 'closed' && e.kind !== 'seam') return; const d = this.dir; if (d.name === 'hitter' || d.name === 'soul') { d.o.press = 1; d.o.pt = d.t + .12; } this.fx.nightWant = .12; snd.wall?.(e.kind === 'closed' ? 1 : .8);
    if (e.kind === 'closed') this.tut('blue', '鐵壁封死了！', '硬扣會被攔下來。圈圈變成<i class="b">藍色</i>，就按<i class="b">藍色鈕</i>：輕輕一吊，讓球越過她們的手掉下去。'); else this.tut('gap', '牆有縫！', '看對方攔網手之間的空隙。圈圈是<i class="r">紅色</i>，按<i class="r">紅鈕</i>從那裡轟過去。');
  }
  zero(e) { // the ball travels in a straight line and she is already there
    snd.zero(); this.fx.lines.want = .13; this.later(.5, () => { this.fx.lines.want = 0; }); this.fx.trail.set(.65, 1, .048, .082, e.p.team ? TEAMS[this.away].col.acc : '#ffd23e');
  }
  saved(e) { // thrown away and not lost: the ball comes up from just above the floor
    const m = this.m, fx = this.fx, h = Math.max(1, Math.round((e.pos.y - .105) * 100)); fx.shake = .45; fx.lines.want = .35; this.later(.28, () => { fx.lines.want = 0; }); snd.roar(.8, { v: .8 }); const sw = this.swT > m.rt; if (h < 16 && !sw) fx.word(`離地${h}公分！`, innerHeight > innerWidth ? { sx: .31, sy: .655 } : V(e.pos.x, e.pos.y + .30, e.pos.z), { h: innerHeight > innerWidth ? .125 : .088, c: '#ffd23e', life: 1.05, dx: 0, dy: innerHeight > innerWidth ? 0 : .05, rot: -.04 }); fx.bits.dust(e.p.x, e.p.z, 12, 1.7);
  }
  // which hits get a comic panel: the soul spike, a chain without a single flaw, a match point struck cleanly, and the other side's own finisher
  bigHit(e) {
    const m = this.m, us = e.p.team === 0, last = m.matchPoint() === e.p.team && (e.grade === 'p' || !us && e.tier > 0); const flawless = us && e.tier > 1 && this.grades.every(q => q > 1), down = m.fate() === 'kill'; if (e.tip || e.kind === 'roll' || this.paged === m.rally || !(e.special || (us ? down && (flawless || last) : last))) { this.smash.end(); return false; }
    const big = e.special && us, orbit = this.smash.canOrbit(e, down), T = BEAT * (orbit ? 9 : big ? 2 : 1), v = m.ball.path.v0, dir = V(v.x, v.y, v.z).normalize(), i = this.an.get(e.p).mi; this.fx.clearPanels(1); this.film.shut(0); this.quiet(); this.focus.clear(); this.smash.hit(e.p, e.pos, v, { T, orbit, out: big ? .17 : .12, big, art: !!e.art }); i.set('grit', T, 9); this.later(T - .14, () => i.set('roar', .9, 9)); this.dir.kick = 0;
    m.freeze = T; if (m.beat) { m.realLeft(); m.beat.T1 += T; m.lastT1 = m.beat.T1; } $('hud').classList.remove('whip'); if (snd.quietT) snd.hush(0); snd.spike(1, 2, 0); snd.boom(big ? 1 : .8); snd.duck(.75, T, .3); this.ballV.hit(dir.x, dir.y, dir.z, 0); this.fx.dimWant = this.fx.nightWant = 0; this.fx.night = 0; this.fx.dim = 0;
    // A block can arrive in the same update as the spike. Keep the panel
    // clock and never replay an expired strike over a rebound or a point.
    const path = m.ball.path, rally = m.rally;
    this.later(T - .015, () => {
      if (this.gone || m.rally !== rally) return;
      this.smash.end(); $('hud').classList.remove('film');
      if (!path || m.ball.path !== path || m.state === 'point' || m.over) return;
      this.dir.cutNow = true; this.paged = rally; this.strike(e, true);
    }); return true;
  }
  // A dump emits set and attack at one contact. A cinematic strike also
  // returns here when the freeze ends. Put one sound on the first impact.
  strike(e, sounded = false) {
    const m = this.m, fx = this.fx, p = e.p, us = p.team === 0, demo = this.demo, c = this.ch.get(p), pw = clamp((e.speed - 10) / 16, .15, 1.15), t = e.tier, A_ = e.special ? LOOK[p.key] : null, sc = A_ ? A_.c : e.special ? '#ffb21f' : null, soft = e.tip || e.kind === 'roll', dir = V(m.ball.path.v0.x, m.ball.path.v0.y, m.ball.path.v0.z).normalize(); c.u.uGlow.value = 0; c.u.uLit.value = 0; $('score').style.opacity = ''; if (this.smash.on) this.smash.end(); fx.dropPanel(0); fx.dropPanel(1); if (us && !demo) { this.punch(1.2); this.film.shutIn(e.special ? .7 : .42); } fx.dimWant = 0; fx.nightWant = 0; fx.lines.want = 0; this.lastSpd = e.speed; if (snd.quietT) snd.hush(0); if (!demo) snd.breath(0);
    if (soft) { if (!sounded) snd.setT(this.pan(e.pos), !demo && us ? e.grade : undefined); fx.word(e.tip ? '吊!' : '輕推', V(e.pos.x, e.pos.y + .15, e.pos.z), { h: .11, c: '#fffaf0' }); fx.trail.set(.35, 0, .05); if (us && !demo) this.dir.shot('smash', { p }); else if (!demo) this.dir.shot('dig', { p: m.dig?.b?.p || m.players[0] }); return; }
    if (!sounded) snd.spike(pw, e.special ? 2 : t, this.pan(e.pos)); this.ballV.hit(dir.x, dir.y, dir.z, .5); fx.trail.set(1, e.special ? 3 : t, .060 + t * .008, .055 + t * .012 + .030*(e.charge||0), sc); if (e.art) { const [w_, l_] = { break: [.24, .34], flash: [.12, .30], curve: [.075, .36], moon: [.10, .36], high: [.17, .30], trick: [.10, .30] }[e.art] || [.16, .3]; fx.trail.set(1, 3, Math.min(.085,w_), Math.min(.095,l_), sc); } this.mk = { p, t: m.t, x: e.pos.x }; fx.arm.set(0); const stop=.045 + pw * .03 + t * .018; m.freeze = demo ? 0 : sounded ? stop : this.smash.strikeHold(e,stop); fx.shake = .075 + pw * .055 + t * .022;
    if (demo) return;
    const L = fx.lines; this.dir.kick = .85 + t * .36; L.want = e.special ? .23 : .14; L.w = 0; L.r = .54; this.later(.20 + t * .05, () => { L.want = 0; L.w = 0; });
    if (us) { if (e.art) { const T_ = m.ball.path.tDown(BALL_R) - m.t; m.film(.34, T_ * .82 / .34); this.dir.cutNow = true; this.dir.shot('free', { p, fn: this.arts.view(e), force: true }, true); } else this.dir.shot(e.type === 'serve' ? 'rally' : 'fly', { p }); if (e.special) { snd.hush(0); snd.soul(e.art, this.pan(e.pos)); } if (e.zero) for (const q of m.teams[1].rot) if (q.on && q.act.k === 'blk') fx.mark(this.ch.get(q), 'what', 1.1, { late: .25, s: .24 }); }
    else if (e.type === 'serve') this.dir.shot(m.beat?.kind === 'recv' && m.beat.col === 'b' ? 'digLow' : 'dig', { p: m.dig?.b?.p || m.players[0] });
  }
  // small signs that show what somebody feels
  moods(e, by) {
    const m=this.m, run=m.streak[e.win], pivot=e.brokenRun>=2;
    const tight=Math.abs(e.score[0]-e.score[1])<=1 && Math.max(...e.score)>=m.opt.target-3;
    const effort=e.rally>=5 || e.why==='stuff';
    const link=this.film.link, rally=m.rally;
    const hero=[by,link?.passer,link?.setter].find(p=>p?.team===e.win);
    // Follow the actual chain. The setter and cover react first, the
    // back row pick it up later. Never pose before the point is decided.
    for(const p of m.players)if(p.on) {
      const own=p.team===e.win, lead=p===hero, culprit=p.err_ || p===e.by && !own;
      const near=hero ? Math.min(7,Math.hypot(hero.x-p.x,hero.z-p.z)) : 3;
      const t=.065+.047*near+.038*((p.d.no+m.rally)%4);
      const a=this.an.get(p), calm=['setter','i_goggle','b_shadow','c_shadow'].includes(p.key);
      const reply=p===this.film.link?.setter || p===this.film.link?.passer;
      const face=own ? pivot || effort ? (lead?'open':calm?'warm':'smile') :
        run>=3 || tight ? (lead?'burn':calm?'focus':'grin') :
        lead?'grin':reply?'smile':'warm' :
        culprit ? (tight || effort ? 'shock':'bitter') :
        run>=2 ? (calm?'focus':'worry') : 'think';
      this.later(t,()=>{
        if(m.state!=='point'||m.rally!==rally||!p.on)return;
        a.mi.set(face,lead || culprit ? .75 : .48,7);
      });
    }
  }
  mate(not) { const L = this.m.teams[0].all.filter(p => p.on && p !== not); return L[Math.random() * L.length | 0]; }
  // joy, relief, regret, comfort: who says what once the ball is down
  cheerUp(e, us, by) {
    const m = this.m, F = this.film, at = (s, f) => F.when(s, f), foe = m.teams[1].all.filter(p => p.on), f = foe[Math.random() * foe.length | 0]; if (e.over) { at(.55, () => snd.speak(us ? 'win' : 'lose', this.mate(), { any: 1, must: 1 })); if (us) at(3.3, () => snd.speak('party', by || this.mate(), { must: 1 })); else at(1.9, () => snd.speak('ok', this.mate(), { any: 1, must: 1 })); return; }
    if (us) { at(.34, () => snd.speak('good', this.mate(by), { must: 1 })); at(.85, () => snd.speak('bad', f, { p: .5 })); at(3.0, () => snd.speak('good', this.mate(by), { p: .7 })); at(5.3, () => snd.speak(Math.random() < .55 ? 'more' : 'good', this.mate(by), { p: .8, any: 1 })); }
    else { const err = m.players.find(p => p.team === 0 && p.err_) || this.mate(); at(.30, () => snd.speak('good', foe.find(p => p !== by) || f, { must: 1 })); at(.75, () => snd.speak('bitter', err, { must: 1 })); at(by ? 3.4 : 2.1, () => snd.speak('ok', this.mate(err), { must: 1, any: 1 })); }
  }
  pointFilm(e) {
    // The coach tracks blocks in play. The result only credits a rally won at the net.
    if (e.win === 0 && e.why === 'stuff') this.blockPoints++;
    const m = this.m, us = e.win === 0, demo = this.demo, by = e.by, d = this.dir, fx = this.fx, A = this.arena, info = e.info || {}; A.setScore(e.score, m.pendingRot ?? (e.win !== m.serving ? e.win : m.serving)); if (demo) { m.slap(1.1, .2); return; } this.setScore(e.score, e.win); if (e.over) $('mp').classList.add('hide'); this.streak = us ? Math.max(1, (this.streak || 0) + 1) : Math.min(-1, (this.streak || 0) - 1); snd.whistle(e.over); this.ref.signal('whistle'); this.later(.55, () => this.ref.signal('point', e.win)); snd.point(us); snd.pointCrowd(A.stands.support); this.cheerUp(e, us, by); this.moods(e, by); if (e.over) this.later(1.4, () => snd.whistleEnd()); fx.lines.want = 0; fx.dimWant = 0; this.grades = this.grades || [0, 0, 0, 0];
    const kmh = Math.round((this.lastSpd || 0) * 3.6 * 1.15), n = by ? by.d.name : '', w = { kill: info.opt === 'Q' ? '快攻得分' : info.opt === 'P' ? '後排攻擊' : info.kind === 'tip' ? '吊球得分' : info.zero ? '快攻得分' : '扣球得分', ace: '發球直接得分', stuff: '攔網封殺', tool: '打手出界', out: us ? '對手出界' : '打出界了', net: us ? '對手觸網' : '掛網了', in: '落地得分' }[e.why] || '得分'; const h = info.kind === 'drop' ? '沒按到，球掉了' : n && (e.why === 'kill' || e.why === 'ace' || e.why === 'stuff' || e.why === 'tool') ? w + '！' : w; const sub = n ? `${n}${(e.why === 'kill' || e.why === 'ace') && info.kind !== 'tip' && info.kind !== 'roll' ? `　時速 <b>${kmh}</b> 公里` : ''}${e.rally >= 4 ? `　來回 <b>${e.rally}</b> 次` : ''}` : e.rally >= 4 ? `來回 <b>${e.rally}</b> 次的拉鋸戰` : ''; this.later((380) / 1000, () => { if (G_ === this && m.state === 'point') this.caption(h, sub, 5.2); });
    // the film after a point. Ours: the camera lets the ball bounce, flies back over the net and finds the scorer, then opens up to the whole team; one move, no cut.
    // Theirs: one soft change to whoever has a face worth seeing, and that is all.
    if (us) this.closer(e, by, info);
    const q = m.ball, F = this.film, big = info.spd > 15 && e.why !== 'net' && e.why !== 'stuff' && Math.abs(q.z) < 11, slow = e.special || e.over; d.hold = 0; d.queue = []; let at = .75; if (this.wild === m.rally && !us) { /* the ball is somewhere under the seats: stay with the one who could not hold it */ } else if (big || info.kind === 'tip') d.shot('impact', { q: { x: big ? q.x : clamp(q.x, -5, 5), z:q.z }, driven:big }); else if (e.why === 'stuff') { at = 1.45; const h_ = this.shut; if (us && h_ && h_.r === m.rally && h_.p.team === 0) this.later(.04, () => { if (!this.gone) this.film.stuff(h_.p, h_.vic); }); } /* the big page only when the ball is really down */ if (slow) { this.slowmo(.35, .5); at += .25; }
    const mk = e.why === 'stuff' ? this.mkB : this.mk, chase = this.rep.ballCam && us && e.why === 'kill' && mk && mk.p === by, want = (e.over || chase) && mk && info.kind !== 'tip' && info.kind !== 'roll';
    F.mourn(1 - e.win);
    if (want) {
      m.pauseLen = 9;
      F.when(at + .05, () => {
        fx.clearPanels(1);
        if (this.startRep(mk, chase ? 'chase' : e.why === 'stuff' ? 'stuff' : 'hit') === false) this.repDone();
      });
      this.repDone = () => {
        this.repDone = null;
        if (m.state !== 'point' || this.gone) return;
        const duration = F.celebrate(e, .04);
        m.pauseLen = m.rt - m.stR + duration;
        if (e.over) this.later(duration, () => { if (G_ === this) endMatch(this); });
      };
    } else {
      m.pauseLen = at + F.celebrate(e, at);
      if (e.over) this.later(m.pauseLen + .4, () => { if (G_ === this) endMatch(this); });
    }
    if (e.over) m.hold = true;
  }
  // the setter and whoever scored know each other a little better now
  closer(e, by, info) {
    const m = this.m, S = m.teams[0].rot[0], hit = by && by !== S && ['L', 'Q', 'R', 'P'].includes(info.opt) && (e.why === 'kill' || e.why === 'tool'), D = this.savedBy === m.rally ? m.teams[0].lib : null, L = []; if (hit) L.push([by, 3 + (info.mix ? 2 : 0) + (info.zero ? 1 : 0) + (info.tier > 1 ? 1 : 0)]); else if (by && by !== S && e.why === 'stuff') L.push([by, 2]); if (D) L.push([D, 3]); if (!L.length) return; const C = p => this.ch.get(p); let late = 1.15; for (const [p, n] of L) { const up = bond.add(p.key, n); m.bond = bond.levels; this.later(late, () => { if (this.gone) return; this.fx.mark(C(p), 'heart', 1.5, { s: .20, sd: -1 }); this.fx.mark(C(S), 'heart', 1.5, { s: .20, late: .12 }); this.near_(S, p, n, up); }, true); late += up ? 3.4 : 1.6; }
  }
  near_(a, b, n, up) { const e = $('bond'), l = bond.lv(b.key); e.className = up ? 'up' : ''; e.innerHTML = `<p>${a.d.name}<span>${HEART(l)}</span>${b.d.name}</p>` + (up ? `<h4>默契 ${l} 級！</h4><small>${(b.role === 'L' ? GIFT_L : GIFT)[l]}</small>` : `<div><i style="width:${Math.round(bond.part(b.key) * 100)}%"></i></div><small>默契 +${n}</small>`); void e.offsetWidth; e.classList.add('in'); if (up) { snd.speak('bo', b, { must: 1, at: .25 }) || snd.speak('good', b, { must: 1, at: .25 }); } this.bondT = up ? 3.2 : 1.5; }
  // Both teams line up facing the net, including the two liberos.
  // Only the camera changes sides for the introductions.
  lineUp() {
    const m=this.m, L=m.teams[0].all, n=L.length, dx=1.2, z=5.4;
    const x0=-(n-1)*dx/2;
    this.lu={ L,n,i:-1,T:n*.82,t:0,z };
    show('vs');
    $('hud').classList.add('hide');
    $('vs').replaceChildren();
    for(const {all} of m.teams) all.forEach((p,i)=>{
      p.on=true;
      p.x=p.goal.x=(i-(all.length-1)/2)*dx;
      p.z=p.goal.z=p.team ? -z : z;
      p.vx=p.vz=0;
      p.yaw=p.goal.face=p.team ? 0 : Math.PI;
      p.act={ k:'pose',t0:m.t,v:i };
      this.an.get(p).placeFeet();
    });
    m.hold=true;
    m.state='intro';
    this.dir.hold=0;
    this.dir.shot('line',{ n,T:this.lu.T,x0,dx,z });
  }
  lineTick(dt) {
    const u = this.lu;
    if (!u.skip && this.dir.arrival()) return;
    u.t += dt;
    const i = Math.min(u.n - 1, Math.floor(u.t / u.T * u.n));
    if (i !== u.i) {
      u.i = i;
      const p = u.L[i], name = document.createElement('h3');
      name.className = 'who';
      name.textContent = p.d.name;
      $('vs').replaceChildren(name);
      p.act = { k: 'pose', t0: this.m.t, v: i, on: true };
    }
    if (u.t > u.T + .1 || u.skip) this.lineEnd();
  }
  lineEnd() {
    // Capture the line before placeForServe changes everyone's positions.
    if (!this.lu.skip) this.softCut();
    this.lu = null; snd.pa('start', .1); snd.roar(1, { v: .8 }); const m = this.m; $('vs').replaceChildren(); show(''); m.placeForServe(true); m.server.act.opening = true; m.hold = false; for (const p of m.players) { p.yaw = p.team ? 0 : Math.PI; this.an.get(p).placeFeet(); for (const h of this.ch.get(p).chains) h.init = false; } this.dir.cutNow = true; if (m.serving === 0) this.dir.shot('serveUs', { p: m.server }, true); else this.dir.shot('rally', {}, true); }
  startRep(mk, kind) { if (this.demo || !this.rep.start(mk.p, mk.t, kind, mk.x > 0 ? -1 : 1)) return false; this.repB = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: this.m.ball.spin, tier: 2 }; $('rep').classList.remove('hide'); $('hud').classList.toggle('ballCam', !!this.rep.chase); $('beats').classList.add('hide'); if (!this.rep.chase) snd.whoosh(.6, true); this.softCut(); this.fx.trail.pts.length = 0; this.fx.trail.set(0); this.fx.words.forEach(w => w.l = Math.min(w.l, .05)); $('cap').classList.add('hide'); }
  endRep() { if (!this.repB) return; this.repB = null; this.rep.on = false; $('hud').classList.remove('ballCam'); $('rep').classList.add('hide'); $('beats').classList.remove('hide'); this.fx.trail.set(0); this.fx.lines.want = 0; this.softCut(); this.dir.cutNow = true; for (const c of this.ch.values()) for (const h of c.chains) h.init = false; this.repDone?.(); }
  softCut() { const d = this.dir.old; if (!d.ok) return; const p = cam.position.clone(), q = cam.quaternion.clone(), f = cam.fov; cam.position.copy(d.p); cam.quaternion.copy(d.q); cam.fov = d.f; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.fx.keepPicture(this.scene, cam); cam.position.copy(p); cam.quaternion.copy(q); cam.fov = f; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } // the old picture stays for a moment and melts into the new one
  setScore(s, win) { for (const [i, k] of [[0, 'sA'], [1, 'sB']]) { const e = $(k), b = e.querySelector('b'); if (b.textContent !== String(s[i])) { b.textContent = s[i]; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } e.classList.toggle('sv', (this.m.pendingRot ?? this.m.serving) === i); } }
  tut(k, h, t) { if (save.d.tut[k] || this.demo) return false; save.d.tut[k] = 1; save.put(); const e = $('tut'); e.firstElementChild.innerHTML = ''; const b = document.createElement('b'), p = document.createElement('p'), s = document.createElement('small'); b.textContent = h; p.innerHTML = t; s.textContent = '點一下繼續'; e.firstElementChild.append(b, p, s); e.classList.remove('hide'); this.stop = true; this.tutT = 2.5; this.tutAt = performance.now(); this.fx.ink = 0; shared.uInk.value = 0; this.fx.flash = 0; this.fx.lines.k = 0; this.fx.lu.uK.value = 0; this.fx.lu.uFl.value = 0; return true; }

  // ---------------- every frame ----------------
  frame(dt) {
    const m = this.m, fx = this.fx, demo = this.demo; if (this.stop) { this.draw(0, 0); return; } for (let i = this.lips.length - 1; i >= 0; i--) if ((this.lips[i].t -= dt) <= 0) { const q = this.lips.splice(i, 1)[0]; q.a.mi.talk(q.lip); } if (m.over && !this.ended && !demo && m.state === 'point' && (m.skip && m.rt - m.stR > 1 || m.rt - m.stR > 13)) endMatch(this); for (let i = this.tm.length - 1; i >= 0; i--) if (!(this.tm[i].afterReplay && this.repB && this.rep.chase) && (this.tm[i].t -= dt) <= 0) { const q = this.tm.splice(i, 1)[0]; q.fn(); } if (this.sm) { this.sm.l -= dt; m.tsWant = this.sm.v; if (m.state === 'point') m.ts = Math.min(m.ts, lerp(m.ts, this.sm.v, .5)); if (this.sm.l <= 0) { this.sm = null; m.tsWant = 1; } }
    if (this.dr) this.drFrame(); if (this.hd.on) this.hd.tick(dt); this.film.tick(dt); m.stick.x = input.x; m.stick.y = input.y; if (this.lu) { this.lineTick(dt); m.t += dt; m.rt += dt; } else if (screen !== 'vs') { if (this === G_) charge.tick(activeMatch(), dt); if(!servicePause(m,dt)) m.update(dt); } else { m.t += dt; m.rt += dt; } for (const e of m.ev.splice(0)) this.on(e); const sdt = m.serviceBeat ? dt : Math.max(0, m.t - this.lastT); this.lastT = m.t; const b = m.ball; if (this.repB) { const R_ = this.rep; if (m.skip || !R_.update(dt, cam, this.repB)) { if (R_.chase && !m.skip) snd.replayImpact('land'); this.endRep(); } else { if (!R_.chase && R_.t > R_.tc - .02) fx.trail.set(1, 2, .15, .5, SP_COL[R_.sp.key]); if (R_.justHit) { snd.replayImpact(R_.chase ? 'chase' : 'hit'); if (!R_.chase) { snd.roar(.6, { v: .5, at: .1 }); fx.shake = .5; fx.lines.want = .6; const q = this.repB; fx.ring(q.x, q.y, q.z, 2.2, .5, '#fffaf0', { n: V(0, 0, 1), jag: 1 }); } this.ballV.hit(0, .3, -R_.sp.s, .6); } if (R_.t > R_.tc + .10) fx.lines.want = 0; } }
    if (!this.repB) for (const p of m.players) { const q = this.an.get(p), k = fx.panels.find(o => o && o.l > .1 && o.camFn.only === q.c && o.camFn.look); q.camP = k ? k.cam.position : cam.position; const far = cam.position.distanceTo(q.c.wp[5]) * Math.tan(cam.fov * .008727); q.near = k || far < 1.7 ? 1 : far < 3.4 ? .6 : .3; } if (!this.repB) { this.beside(); for (const p of m.players) this.an.get(p).update(m.t, sdt, dt, m, b);
      for (const a of this.an.values()) if (a.S?.cp?.pat) finishPat(a, a.S.cp.pat);
      finishTeams(this,sdt);
    } if (!this.repB) this.ref.update(m.t, sdt, b); if (!this.repB) this.display = this.inHands(m,b) || displayBall(this.inkMeet?.time===m.t ? this.smash.contact(b,this.inkMeet,dt) : b, this.ch.values());
    if (m.state !== 'point' && !demo && !m.serviceBeat) this.rep.record(m.t, this.display || b, b); this.arena.update(sdt || dt * .3); if (this.sayT > 0 && (this.sayT -= dt) <= 0) $('say').classList.add('hide'); if (this.capT > 0 && (this.capT -= dt) <= 0) $('cap').classList.add('hide'); if (this.bondT > 0 && ((this.bondT -= dt) <= 0 || m.state !== 'point')) { this.bondT = 0; $('bond').className = 'hide'; }
    const sections=demo || this.dr ? null : this.arena.stands.support.frame(dt,m,snd.chantBeat(),cam);
    this.draw(dt, sdt); if (!demo) this.hud(dt);
    const bt = m.beat, slow = m.ts < .55 && m.state !== 'point'; if (!demo) this.listen(m, bt);
    snd.update(dt, { sections, scene: demo ? 'title' : this.dr ? (m.state === 'done' ? 'over' : 'drill') : m.over || screen === 'res' ? 'over' : this.lu || screen === 'vs' ? 'intro' : m.state === 'timeout' ? 'wait' : m.state === 'point' ? 'point' : m.state === 'preServe' || m.state === 'serveWait' ? 'wait' : m.state === 'toss' ? 'toss' : 'rally', heat: this.dr ? clamp(this.dr.combo * .07, 0, 1) : clamp((m.cross || 0) * .15 + (m.heat || 0) * .22, 0, 1), slow: (slow || !!this.repB && this.rep.slow) && !demo, drag: !demo && (!!this.repB && this.rep.slow || m.state === 'point' && m.ts < .55), streak: this.streak || (m.serving === 0 ? 1 : -1), last: !$('mp').classList.contains('hide') });
  }
  listen(m, bt) { // calls and noises that come from watching the players rather than from match events
    for (const p of m.players) { const up = !!p.air; if (p._up && !up) { const q = this.pan(p); snd.land(clamp(.45 + Math.random() * .3, 0, 1), q); if (Math.random() < .35) snd.squeak(.7, q); } p._up = up; }
    if (bt && bt !== this.btL) { this.btL = bt; if (bt.kind === 'recv' && !bt.cover && bt.who) { const far = bt.who.act?.style === 'dive' || bt.who.act?.how === 'lunge', left = m.realLeft(bt); snd.speak(bt.out ? 'out' : far ? 'reach' : 'mine', bt.who, { p: far ? .85 : .75, pan: this.pan(bt.who), at: clamp(left - (far ? .60 : .72), 0, .8) }); } if (bt.kind === 'recv' && !this.demo) { const n = bt.col === 'b' ? 'digLow' : 'dig', D = this.dir; if ((D.name !== n || D.o.p !== bt.who) && D.name !== 'theirs' && !this.focus.sw) D.shot(n, { p: bt.who, force: true }); if (!bt.cover && (bt.hard || bt.col === 'b')) this.an.get(bt.who).mi.set(bt.col === 'b' ? 'hurry' : 'grit',1.3,8); } this.pre = false; }
    if (!this.repB && !this.lu && m.freeze<=0) snd.beforeStrike(m.hit,m.t,m.ts);
    if (bt && bt.kind === 'hit' && !bt.done && !this.pre && m.realLeft(bt) < .40) { this.pre = true; snd.slowEnd(); }
  }
  draw(dt, sdt) {
    if(!this.demo){
      const spin=dt && !this.repB && this.display?.serveContact?.turn;
      snd.turnBall(spin,spin ? this.pan(this.display)*.4 : 0);
    }
    const m = this.m, fx = this.fx, b = this.repB || this.display || m.ball; if (dt && !this.repB) { this.dir.free = false; this.dir.update(dt, sdt, b); this.smash.frame(cam); const cut = this.dir.fade || this.fx.cut; if (this.dir.fade) { this.dir.fade = false; this.softCut(); } if (this.smash.fl) this.landT = 1;  this.dir.unblock(dt, cam, this.dir.name === 'line' ? this.lu && this.lu.L[this.lu.i] : this.dir.name === 'team' ? null : this.dir.o.p, this.arena.posts, cut); } else if (dt) { this.dir.free = true; cam.userData.approach=null; if (this.rep.chase) {
      // The scorer is behind this camera. A line of sight back to her
      // would fade out receivers as we fly past the block.
      this.dir.seeT = b; this.dir.seeC = true;
      for (const c of this.rep.ch) { c.gone = false; c.fade(1, 9); }
    } else this.dir.unblock(dt, cam, this.rep.sp, this.arena.posts, this.rep.rt < .05); } staffView.y = H * renderer.getPixelRatio(); this.staff.update(sdt || dt * .3, dt, b, cam, this.dir.seeT, this.dir.seeC); this.ballV.m.visible = this.ballV.l.visible = this.ballV.sh.visible = !this.lu && screen !== 'vs'; this.ballV.update(b, this.repB ? dt * .3 : sdt, cam.position.distanceTo(V(b.x, b.y, b.z)), dt); this.ballV.u.uHot.value = lerp(this.ballV.u.uHot.value, b.tier > 1 ? .9 : 0, .3); const h = m.hit; if (h && h.jumped && !this.demo) { const a = this.an.get(h.p), hp = a.hand(!h.p.d.lefty), sw = !h.p.act.tip && h.p.act.swing && m.t > h.p.act.swing - .055; fx.arm.set(sw ? 1 : 0, 0, .106, .094); fx.arm.push(hp.x, hp.y, hp.z, m.t); } else fx.arm.set(0);
    if (dt) {
      this.swingInk.clear();
      this.ghosts.clear();
      if (!this.demo && !this.repB) for (const p of m.players) {
        if (!p.on) continue;
        const c=this.ch.get(p), a=this.an.get(p), sw=a.sw;
        this.ghosts.swing(c,sw?.skipInk ? sw : null,sdt);
        const run=cam.userData.approach;
        if(a.S?.stroke && p===m.server) this.swingInk.dribble(c,a.S,a.left?-1:1,sdt,cam);
        else if(run && p===m.server && (!sw || sw.d<-.18)) this.swingInk.approach(c,run.z,sdt,cam);
        else if(p.air && p.act.k==='blk' && this.dir.netClose>.1 && !sw)
          this.swingInk.block(c,m.t-p.air.t0,this.dir.netClose,sdt,cam);
        else this.swingInk.swing(c,sw,sdt,cam);
        this.speed.swing(c,sw,sdt,cam);
      }
      const live = !this.repB && !['point', 'preServe', 'serveWait'].includes(m.state); if (live && sdt > 0) for (const p of m.players) { if (!p.on) continue; const v = Math.hypot(p.vx, p.vz), a = p.act, dive = a.k === 'recv' && a.style === 'dive' && (p.down > m.t || m.t > (a.tc ?? 9e9) - .30), go = a.k === 'hit' && a.run || a.k === 'recv' || a.k === 'set' || a.k === 'blk'; if (v > (go ? 2.9 : 3.9)) this.speed.emit(p, p.vx, p.vz, sdt, { rate: (go ? 13 : 7) * (p === m.hit?.p || dive ? 1.9 : 1), low: dive, wide: dive || p === m.hit?.p ? 1.35 : 1, pal: this.pal[p.team] }); }
      this.rush(live && !this.demo); this.speed.update(sdt,dt); this.skids.update(sdt, fx.bits); this.shell(); }
    fx.pressure(this.demo || this.repB || this.stop ? null : m, cam, b, this.smash.pair?.hit || this.inkMeet, dt, this.ch);
    if (dt) fx.update(dt, this.repB ? dt * .4 : sdt, cam, b, this.repB ? this.rep.rt : m.t); if (this.arena.floorM) { } renderer.info.reset(); if (this.smash.on) this.smash.update(dt); const low = !this.repB && this.smash.floor(cam, dt, H, W); if (this.landT && !low) { this.landT = 0; this.dir.cutNow = true; } if (low) for (const p of m.players) { const c = this.ch.get(p); c.fade(cam.position.distanceTo(c.wp[0]) < 1.6 ? 0 : 1, 9); } if (dt && !this.repB) this.focus.update(dt, this.lens(dt)); fx.renderPanels(); renderer.setRenderTarget(null); this.seeAll(); if (fx.covered()) { renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.setClearColor(0, 1); } else { if (this.focus.full) renderer.clear(); else this.arena.render(renderer, this.scene, cam); if (!this.repB && !low) this.focus.render(renderer, cam); } fx.drawOverlay(); if (this.ph && dt) this.develop(); if (dt) this.dir.keep();
  }
  // ---------- the touch: what every press looks like ----------
  // Everything stops for a blink, the page bursts behind her hands, the ball gives way; the better the timing, the longer and the bigger. Returns how long it holds.
  touch(k, e, o = {}) {
    const m = this.m, fx = this.fx, g = e.grade || 'g', q = { p: 1, g: .72, o: .42, b: .34, a: .34 }[g] ?? .5, K = { recv: [.10, .46, .85, 'recv'], dive: [.15, .55, 1.0, 'dive'], set: [.12, .30, .90, 'set'], jump: [.05, 0, .75, 'jump'], leap: [.05, 0, .80, 'block'], read: [.10, 0, .9, 'read'], block: [.13, .55, 1.0, 'block'], stuff: [.26, .62, 1.5, 'block'], foehit: [.06, .5, .85, this.away], foe: [.05, .42, .7, this.away], foedive: [.08, .5, .85, this.away] }[k], T = Math.max(K[0] * (.35 + .65 * q) * (o.hard ? 1.15 : 1), e.type==='recv' ? this.an.get(e.p)?.impact?.hold || 0 : 0), p = e.p, n = this.tn_ = this.tn_ || V();
    if (k === 'set' && o.to) n.set(o.to.x - o.pos.x, o.to.y - o.pos.y + 1.0, o.to.z - o.pos.z); else if (k === 'block' || k === 'stuff') n.set(0, .12, 1); else if (k === 'foehit') n.set(0, .35, -1); else n.set(0, .85, -.45 * p.s);
    if (k !== 'jump' && k !== 'leap' && k !== 'read') { m.ball.x = o.pos.x; m.ball.y = o.pos.y; m.ball.z = o.pos.z; if (k === 'foe' || k === 'foedive') fx.trail.pts.length = 0; } // the picture stands still at the very place of the touch
    m.freeze = Math.max(m.freeze, T); this.focus.hit({ T, pos: { ...o.pos }, n, sq: K[1] * (.6 + .4 * q), tone: K[3], who: o.who, soft: k === 'set' ? 1 : 0, big: 0 }); this.dir.kick = -(k === 'stuff' ? 2.2 : 1.2) * q; fx.shake = Math.max(fx.shake, (k === 'set' ? .10 : k === 'jump' || k === 'leap' ? .22 : .4) * q); return T;
  }
  // straight at one of us: the air in front of the ball is squeezed into rings, the floor under it smokes, and the picture waits behind her
  cannon(e) {
    const m = this.m, fx = this.fx, P = m.ball.path; this.dir.o.hit = this.dir.t; fx.nightWant = 0; snd.boom(.8); snd.whoosh(1); fx.shake = Math.max(fx.shake, .55); if (!P) return; const D = m.dig, T = Math.max(.12, (D?.b?.tc ?? m.t + .3) - m.t), t0 = m.t, col = TEAMS[this.away].col.acc;
    this.shells = [.22, .42, .60, .76].map((u, i) => ({ t: t0 + T * u, i })); this.shellP = P; this.shellC = col;
  }
  // called every frame while that ball is in the air
  shell() { const m = this.m, L = this.shells; if (!L) return; if (m.ball.path !== this.shellP) { this.shells = null; return; } while (L.length && m.t >= L[0].t) { const q = L.shift(), b = this.shellP.at(m.t), v = this.shellP.vel(m.t), n = V(v.x, v.y, v.z).normalize(); this.fx.ring(b.x, b.y, b.z, .75 + q.i * .30, .34, q.i & 1 ? this.shellC : '#ffffff', { n }); this.fx.bits.dust(b.x, b.z, 5, 1.1); } if (!L.length) this.shells = null; }
  letGo() { this.dir.only = ''; this.aimed = null; this.shells = null; this.fx.nightWant = 0; }
  fling(name, o = {}) { if (!this.gone && !this.demo) this.dir.shot(name, { ...o, force: true }); }
  // where the next touch happens
  spot(bt) { const m = this.m; return (bt.kind === 'recv' ? bt.who.act.p : bt.kind === 'set' ? m.setPlan?.tgt : bt.kind === 'jump' ? { x: bt.who.x, y: 1.22, z: bt.who.z } : bt.kind === 'hit' ? m.hit?.pc : m.blk?.o?.pc) || m.ball; }
  // what is left of the world right now: nearly everything, or only her and the ball
  lens(dt) {
    const m = this.m, bt = m.beat, st = m.state, d = this.dir, fl = this.flow(dt); if (this.demo || st === 'point' || st === 'preServe' || st === 'serveWait' || this.smash.on || this.smash.fl) return null; const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    return null;
  }
  // how fast the picture sweeps along, in screen heights a second, and which way
  flow(dt) {
    const F = this.fl_ = this.fl_ || { p: V(), q: new THREE.Quaternion(), v: 0, a: 0, w: V() }; if (!dt || this.dir.cuts !== F.c) { F.c = this.dir.cuts; F.p.copy(cam.position); F.q.copy(cam.quaternion); F.v = 0; return F; } const w = F.w.set(0, 0, -6).applyQuaternion(F.q).add(F.p); cam.updateMatrixWorld(); w.project(cam); const x = w.x * .5 * cam.aspect, y = w.y * .5, v = w.z > 1 ? 3 : Math.hypot(x, y) / dt; F.v += (Math.min(v, 4) - F.v) * (1 - Math.exp(-dt * 26)); if (v > .3) F.a = Math.atan2(y, x); F.p.copy(cam.position); F.q.copy(cam.quaternion); return F;
  }
  keep_() { const f = this.fx, L = this.kp_ = this.kp_ || [f.trail.m, f.arm.m, f.bits.m, ...f.rings.map(q => q.m), ...this.ghosts.L.map(q => q.m), this.speed.m, this.swingInk.m]; return L; }
  // the air streams past whoever we are running with
  rush(live) {
    const m = this.m, fx = this.fx, h = m.hit, D = m.dig, b = m.beat; let p = null, k = 0; if (live && !this.smash.on && !this.smash.fl) { if (h && h.p.team === 0 && h.p.act.k === 'hit' && h.opt !== 'SV' && !h.swung && (h.p.act.run || h.zero)) { p = h.p; k = p.air ? (h.zero ? .8 : .22) : .85; } else if (D && D.def === 0 && D.b && D.b.p.act.k === 'recv' && b && b.kind === 'recv') { p = D.b.p; k = b.col === 'b' ? .9 : .55; } }
    const v = p ? Math.hypot(p.vx, p.vz) : 0; if (!p || !p.air && v < 2.6 && !(D && D.b && D.b.p === p && b?.col === 'b')) { fx.rushW = 0; return; } fx.rushW = k * (p.air ? 1 : clamp((v - 2.0) / 2.4, .35, 1));
    const c = V(p.x, p.y + .95, p.z).project(cam), T = Math.tan(cam.fov * .008727), F = fx.tu.uF.value, d = V(p.vx, p.air ? p.air.v * .4 : 0, p.vz); if (d.lengthSq() < .05) d.set(0, 0, -p.s); d.normalize().transformDirection(cam.matrixWorldInverse); const s = d.z < 0 ? 1 : -1, z = Math.max(.10, Math.abs(d.z)); F.set(c.x * .5 * cam.aspect, c.y * .5); fx.tu.uV.value.set(clamp(s * d.x / z / T * .5, -5, 5), clamp(s * d.y / z / T * .5, -5, 5)); fx.tu.uD.value = s;
  }
  // who is in the picture, and how big
  // who stands within arm's reach of whom
  beside() { const L = this.m.players; for (const p of L) { const c = this.ch.get(p); (c.near = c.near || []).length = 0; } for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i], q = L[j]; if (Math.abs(p.x - q.x) > 1.3 || Math.abs(p.z - q.z) > 1.3) continue; const a = this.ch.get(p), b = this.ch.get(q); a.near.push(b); b.near.push(a); } }
  seeAll() { cam.updateMatrixWorld(); PM_.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR_.setFromProjectionMatrix(PM_); const k = 1.75 / (2 * Math.tan(cam.fov * .008727)) * H * renderer.getPixelRatio(); for (const c of this.all_ || (this.all_ = [...this.ch.values(), this.ref.c])) { const pos = this.repB && this.rep.chase?.centres.get(c); SP_.center.copy(pos || c.wp[1]); SP_.radius = pos ? 1.65 : 1.35; c.view(k / Math.max(.4, cam.position.distanceTo(pos || c.wp[3])), FR_.intersectsSphere(SP_)); } if (this.dr) for (const p of this.m.teams[1].all) if (p.x > 50) this.ch.get(p).group.visible = false; }
  proj(x, y, z) { const v = this.fx.project(V(x, y, z).project(cam),cam); return [v.x * .5 + .5, v.y * .5 + .5, v.z]; }
  hud(dt) {
    if (this.tutT > 0) this.tutT -= dt; // right after an explanation the button itself shows the ring too
    const m=this.m, bt=m.beat, R=this.ring;
    // End the visual cue at the actual last valid instant. Preserve the
    // simulation's follow-through and its normal late-input handling.
    const expired=bt?.flutter>0 && m.realLeft(bt)<-m.windowFor(bt);
    const us=bt && !bt.done && !expired && this.smash.mode!=='hold';
    const col=us ? m.colour(bt) : '';
    $('hit').classList.toggle('floating',!!us && bt.flutter>0 && col==='r' && m.dig?.spd<16 && !m.dig.special);
    this.beatUI();
    const shown=this.repB || this.display || m.ball;
    this.stripCover=W>H ? stripCover(W,H,this.proj(shown.x,shown.y,shown.z),this.stripCover) : 0;
    $('beats').classList.toggle('off', m.state==='point' || !!this.stripCover);
    $('beats').style.visibility=this.smash.on || this.stripCover===2 ? 'hidden' : '';
    // one rule: the ring has the colour of the button
    const sv = bt?.kind === 'hit' && m.hit?.opt === 'SV', mine = m.state === 'serveWait' && m.serving === 0, mix = us && bt.kind === 'set' && m.setPlan && this.way() && m.canMix(m.setPlan, this.way()); if (us) this.setAct(col === 'y' ? '魂' : sv ? '發' : { recv: '接', set: '托', jump: '跳', hit: '扣', block: '攔' }[bt.kind], sv ? (m.hit.float ? '飄' : '') : bt.kind === 'set' ? (mix ? '合' : bt.alt ? '襲' : bt.dump ? '騙' : '') : { recv: '撲', hit: '吊', block: '退' }[bt.kind] || '', bt.kind === 'set' ? (mix ? 'rb' : bt.alt ? 'ry' : col) : bt.both ? 'y*' : col); else if (mine) this.setAct('發', '飄', '*'); else if (this === G_ && charge.waiting(activeMatch())) this.setAct('扣', '', 'r'); else if (m.state === 'point' || m.serviceBeat) this.setAct('快轉', '', ''); else this.setAct('', '', '');
    if (us) { if (bt.kind === 'recv' && col === 'y') ; else if (bt.kind === 'recv' && col === 'b' && !bt.cover) this.tut('dive', '球太遠，飛撲！', '圈圈是<i class="b">藍色</i>，按<i class="b">藍色鈕</i>整個人撲出去救球。按鈕亮起時按對就能救起，搖桿往球的方向推，一傳更穩。'); else if (bt.kind === 'recv' && !bt.cover) this.tut('recv2', '接球', '圈圈是<i class="r">紅色</i>就按<i class="r">紅色鈕</i>。等外圈碰到白圈、按鈕亮起再按。飄球可能晚一點才收圈，太早點會揮空。'); if (bt.kind === 'set' && bt.alt) this.tut('ydump', '二次強襲！', '四個字都亮著，而且舉球員就在網前：<br>按<i class="y">金色的左鈕</i>，她會假裝托球，自己直接扣過去。<br>要托給別人，就照常按<i class="r">紅色鈕</i>，換她用必殺球。'); if (bt.kind === 'set') this.tut('set2', '托給誰？', '<b>紅旗</b>標出舉球員選的攻手。<br>放開搖桿，對圈按紅鈕就托給她。<br>左右選兩翼、上快攻、下後排，也能對圈點旗子換人。'); if (bt.kind === 'jump' && m.hit?.opt !== 'SV') this.tut('jump2', '起跳，然後扣下去！', '看見「跳」或「扣」，按住紅鈕到擊球。滿格鎖方向，轉藍圈就改點「吊」。想拚完美就對圈放開，或分開點跳、點扣。'); if (bt.both && bt.kind === 'recv') this.tut('ysave', '貼地飛燕！', '球已經沒人接得到了，但四個字都亮著：<br>按<i class="y">金色鈕</i>，丁鈴一定救得到。想把必殺留著，就按<i class="b">藍色鈕</i>救起，但一傳沒那麼準。'); else if (bt.both && bt.kind === 'block') this.tut('ywall', '銀色高牆！', '高凝就在網前，四個字都亮著：<br>按<i class="y">金色鈕</i>，她會把球整個封死。想把必殺留著，就按<i class="b">藍色鈕</i>退後。'); else if (bt.kind === 'block') this.tut(col === 'b' ? 'fake2' : 'block2', col === 'b' ? '她在騙你！' : '攔網', col === 'b' ? '圈圈是<i class="b">藍色</i>，對手只是要輕輕吊球。按<i class="b">藍色鈕</i>，她會看穿對手，搶先衝到球要掉下來的地方。' : '圈圈縮到最小時按<i class="r">紅色鈕</i>跳起來，把她的扣球攔下來。'); }
    if (this === G_) charge.show(!this.repB && !expired && this.smash.mode !== 'hold' ? activeMatch() : null);
    // the ring sits on the spot where the ball will be met
    if (us && col !== this.colL) { this.colL = col; R.material.uniforms.uC.value.set({ r: '#ff4a2b', b: '#1f6dff', y: '#ffb800' }[col]); $('cue').className = col; if (bt.kind === 'hit' && col !== 'y' && m.hit?.wall && bt.sw && m.t >= bt.sw.t) snd.shiftCue(); if (bt.kind === 'block' && bt.sw && m.t >= bt.sw.t) { snd.shiftCue(bt.sw.p ? this.pan(bt.sw.p) : 0); navigator.vibrate?.(18); if (bt.sw.p) fx_mark(this, bt.sw.p); } } if (!us) this.colL = '';
    // Ease the set overlay in as the ball leaves the platform. Urgent
    // sets get the full cue immediately, including during hit stop.
    // Track the drawn approach. Keep the ring above her head without
    // changing the input clock, the size of its target or the flight.
    const run = us && bt.kind==='jump' && m.hit?.opt!=='SV' && this.an.get(bt.who)?.attackRun;
    const center = run && this.ch.get(bt.who).wp[0];
    const setting = us && bt.kind === 'set';
    let setUI;
    const reveal = setting ? Math.max(THREE.MathUtils.smoothstep(m.t-bt.t0,0,.18),
      1-THREE.MathUtils.smoothstep(m.realLeft(bt),.62,.80)) : 1;
    $('beats').classList.toggle('low', !!setting || this.fx.panels[2]?.l > 0);
    const wait = setting && !!this.fx.panelUp(2) && m.realLeft(bt) > .62; R.visible = !!us && !wait; $('cue').classList.toggle('hide', !us || wait); if (us) {
      let q; if (bt.kind === 'recv') q = bt.who.act.p; else if (bt.kind === 'set') q = m.setPlan?.tgt; else if (bt.kind === 'jump') q = this.dir.jumpTarget(bt.who); else if (bt.kind === 'hit') q = m.hit?.pc; else q = m.blk?.o?.pc; q = q || m.ball;
      if(center) q=V(center.x,1.75*run.scale,center.z);
      let [sx, sy] = bt.kind==='recv' ? receiveCue(q,cam,W,H) : this.proj(q.x, q.y, q.z);
      // The outer ring opens at three times the target radius.
      // Leave space for the hair and the white outline above the runner.
      if(center) sy+=Math.min(W,H)*(3*(col==='y' ? .112 : .088)+.032)/H;
      // A live serve is seen from the far half first. The receiver
      // is still behind the lens. Keep the ring below the flight until
      // the landing area comes into view, then attach it to the arms.
      if(bt.kind==='recv' && this.dir.inbound?.launched && m.attackInfo?.serve){
        const visible=THREE.MathUtils.smoothstep(cam.position.z-q.z,.35,3.5);
        sx=lerp(.50,sx,visible);
        sy=lerp(.39,sy,visible);
      }
      if (this.smash.on) { this.gx = lerp(this.gx, .5, 1 - Math.exp(-dt * 22)); this.gy = lerp(this.gy, .585, 1 - Math.exp(-dt * 22)); sx = this.gx; sy = this.gy; } else { this.gx = sx; this.gy = sy; } sx = clamp(sx, .14, .86);
      sy = clamp(sy, .18, .86);
      if (setting) {
        // Read the incoming side only once. The ball can cross the ring.
        if (this.setBeat !== bt) {
          this.setBeat = bt;
          const incoming = this.proj(m.ball.x, m.ball.y, m.ball.z)[0];
          this.setSide = sx < incoming ? -1 : 1;
        }
        setUI = setFrame(W,H,sx,sy,this.setSide,Math.min(W,H)*(col==='y' ? .112 : .088));
        sx = setUI.sx; sy = setUI.sy;
      } else if(center) {
        // Hold the same side through the jump. The label must not
        // cross the ball when the setter feeds the left pin.
        if(this.jumpBeat!==bt) {
          this.jumpBeat=bt;
          this.jumpSide=sx<this.proj(m.ball.x,m.ball.y,m.ball.z)[0] ? -1 : 1;
        }
        setUI=jumpBadge(W,H,sx,sy,this.jumpSide,Math.min(W,H)*(col==='y' ? .112 : .088));
      }
      this.rx = sx; this.ry = sy; this.fx.lu.uNc.value.set(sx, sy);
      // the cue runs on the input clock, including the player’s calibration
      const lv_ = m.opt.level, real = m.realLeft(bt), left = real - (bt.kind === 'recv' ? 0 : m.cal), gold = col === 'y', lead = BEAT * (gold ? 3.6 : lv_ === 'easy' ? 3 : lv_ === 'hard' ? 1.75 : 2.5), px = Math.min(W, H) * (gold ? .112 : .088), un = R.material.uniforms, on_ = real <= m.ringStart(bt) && (bt.kind === 'recv' ? real >= -m.windowFor(bt) : left > -m.win.g);
      // The coloured band touches the white target at radius 1.20.
      // Keep the same lead and centre, including on a tight defensive read.
      const edge = m.ringStart(bt) - (real - left);
      const closing=Math.min(1,Math.max(0,(left-edge)/(lead-edge)));
      // On a float serve the outer ring hangs briefly and then closes
      // faster. Its last tenth and the entire active band stay linear.
      const u = left <= edge ? Math.max(-.4, left * (left > 0 ? .10 / edge : 1 / lead))
        : .10+.90*closing*(1+(bt.flutter||0)*1.6*(1-closing));
      // Holding the serve button already schedules the jump. Keep
      // its cue readable without masking the backswing and the plant.
      const gathered=bt.kind==='jump' && m.hit?.opt==='SV' ? m.hit.gather || 0 : 0;
      R.position.set(sx * W, sy * H, 3); const dial=px*7*(1-.23*gathered);
      R.scale.set(dial,dial,1);
      un.uR.value = u > 0 ? 1 + u * 2 : 1 + u * .8; un.uA.value = (bt.load && on_ ? .58 : left > lead ? .7 : 1)*(1-.45*gathered)*reveal; un.uN.value = on_ ? 1 : 0; un.uP.value *= Math.exp(-dt * 11); const cue = $('cue'), B = $(col === 'b' ? 'tip' : 'hit'), ch = B.querySelector('span').textContent; if (cue.textContent !== ch) cue.textContent = ch; cue.style.opacity = reveal; cue.style.transform = `translate(${setUI?.cx ?? Math.min(W - 26, sx * W + px * 1.7)}px,${setUI?.cy ?? (1 - sy) * H - px * 1.7}px) translate(-50%,-50%)`;
      if (!meter.hidden) {
        const edge = sx * W + px * 1.7;
        // The tossed ball comes down through the top of the serve ring.
        const beside = sv || bt.kind === 'recv';
        const leftEdge = sx * W - px * 1.7;
        const spike = bt.kind==='hit' && !sv;
        // Dock the power meter next to the held control throughout
        // the draw. A meter over the timing ring covers the palm.
        const x = spike ? W-(W<H ? 17 : 29) : !beside ? clamp(edge - 18, 108, W - 48) :
          (sv && leftEdge >= 119 || edge + 126 >= W) ? Math.max(108, leftEdge - 10) : edge + 119;
        meter.style.transform = `translate(${x}px,${spike ? H-(H<=420 ? 181 : 197) : Math.max(19, (1 - sy) * H - px * 1.7 + 3)}px)`;
      }
      // the same ring around the button, for whoever looks at her thumb
      const on = $(col === 'b' ? 'ringT' : 'ringB'), off = $(col === 'b' ? 'ringB' : 'ringT'), r_ = String(clamp(57 + u * 52, 34, 112).toFixed(1)); for (const c of on.children) c.setAttribute('r', r_); on.style.opacity = u < 1 && (lv_ !== 'hard' || this.tutT > 0) ? 1 : 0; off.style.opacity = 0; if (this.nowB !== (on_ ? B : null)) { this.nowB?.classList.remove('now'); this.nowB = on_ ? B : null; this.nowB?.classList.add('now'); }
      if (dt) this.count(bt, real, gold, B);
    } else { $('ringB').style.opacity = $('ringT').style.opacity = 0; if (this.nowB) { this.nowB.classList.remove('now'); this.nowB = null; } R.material.uniforms.uN.value = 0; }
    // who you are steering
    const who = us ? center || bt.who : null; this.mFoot.visible = !!who; if (who) { this.mFoot.position.set(who.x, .02, who.z); this.mFoot.scale.setScalar(1 + Math.sin(m.rt * 9) * .05); }
    // where the ball will land on our side
    const D = m.dig; const dl = D && D.def === 0 && D.b; this.mLand.visible = this.mLandIn.visible = !!dl && !this.aimed; /* a ball that will hit her has no landing spot */ if (dl) { const q = D.path.at(D.tl); this.mLand.position.set(q.x, .021, q.z); this.mLandIn.position.copy(this.mLand.position); this.mLand.scale.setScalar(1 + (m.rt * 2.2 % 1) * .6); const c = D.out ? 0xffd36b : 0xff3b1f; this.mLand.material.color.set(c); this.mLandIn.material.color.set(c); if (D.out && !this.outSaid) { this.say('這球會出界，別碰！', 1.0); this.outSaid = true; } } else this.outSaid = false;
    // aim marker and dotted path while attacking or serving
    const pv = bt && (bt.kind === 'hit' || (bt.kind === 'jump')) ? m.preview() : null; this.mAim.visible = !!pv; this.path.visible = !!pv && bt.kind === 'hit' && m.hit?.opt !== 'SV'; if (pv) { const k = charge.hold?.locked ? 1 : 1 - Math.exp(-dt * 24); this.ax = lerp(this.ax ?? pv.x, pv.x, k); this.az = lerp(this.az ?? pv.z, pv.z, k); this.mAim.position.set(this.ax, .022, this.az); const bad = pv.block > .8, mid = pv.block > .3, c = bad ? 0xff4730 : mid ? 0xffd36b : 0xffffff; this.aimO.material.color.set(c); this.aimI.material.color.set(c); this.mAim.rotation.y = m.rt * 1.6; this.mAim.scale.setScalar(1.05 + Math.sin(m.rt * 10) * .06); if (this.path.visible) this.dash(m.hit.pc, this.ax, this.az, c); } else this.ax = this.az = undefined;
    this.tags(setting && !wait ? m.setPlan : null, reveal, setUI?.flags); if (this.foe) this.foeAt(dt);
    { const n = m.dead && !this.repB && m.wantT === undefined ? m.tmo[0] : 0; if (n !== this.toN) { this.toN = n; const b = $('toB'); b.classList.toggle('off', !n); b.dataset.n = m.tmo[0]; } if (n && m.streak[1] >= 3 && m.state !== 'point') this.tut('tmo', '對手連得三分！', '按右上角的<b>喊暫停</b>，把大家叫到場邊。<br>教練會說對手在等什麼，她們記住的習慣會忘掉一半，也可以<b>換人上場</b>。<br>每場可以喊兩次。'); }
  }
  way() { return this.m.setDirection(); }
  // knock, knock, and the third is hers: every touch is counted in on the beat of the music
  count(bt, left, gold, B) {
    if (bt.zero || bt.cover) return; const L = bt.cn = bt.cn || {}, lat = snd.lag(); for (const n of gold ? [3, 2, 1] : [2, 1]) { if (L[n]) continue; const at = left - .03 - n * BEAT; if (at < -.06) { L[n] = 1; continue; } if (at - lat > .02) continue; L[n] = 1; this.ring.material.uniforms.uP.value = 1; B.classList.remove('kn'); void B.offsetWidth; B.classList.add('kn');
      if (gold) { Brush.count(4 - n, { right: this.rx < .5 }); snd.heart(); snd.tok(1, 0, .8); navigator.vibrate?.(16); this.punch(1); } else { const hot = bt.kind === 'hit' || this.m.cross >= 4 || this.m.matchPoint() >= 0; snd.tok(n, Math.max(0, at - lat), m_soft(bt) * (hot ? .7 : 1)); if (hot) this.throb(bt.kind === 'hit' ? 1 : .55); this.punch(.45); } }
  }
  // her heart, and yours: two knocks in the ear, a shadow that closes in from the edges and lets go, a tap in the palm
  throb(k) { snd.heart(k); const q = $('pulse'); this.thr?.cancel(); this.thr = q.animate([{ opacity: 0 }, { opacity: .85 * k, offset: .10 }, { opacity: .34 * k, offset: .32 }, { opacity: .62 * k, offset: .44 }, { opacity: 0 }], { duration: 440 }); navigator.vibrate?.(k > .7 ? [14, 60, 9] : 9); }
  punch(k) { this.pz = (this.pz || 0) + k; } // the face in the corner jumps a step closer with every knock
  // What the thumb feels: the button answers in the very moment it is touched, whatever the ball is doing.
  feel(e, b) {
    const B = $(b === 'tip' ? 'tip' : 'hit'), early = e.type === 'early', gold = !early && !e.off && e.beat === 'hit' && e.col === 'y', k = early ? 'er' : e.off ? 'bd' : gold ? 'gp' : { p: 'pf', g: 'gd', o: 'ok', b: 'bd' }[e.grade], w = early ? (e.beat === 'hit' ? '揮空' : e.beat === 'recv' ? '撲空' : '太早') : e.off ? '按錯顏色' : gold ? '魂!!' : { p: '完美!', g: '好!', o: e.beat === 'recv' ? '救起!' : e.err < 0 ? '早了一點' : '晚了一點', b: e.err < 0 ? '太早' : '太晚' }[e.grade], L = $('gr');
    if (!early && !gold) Brush.uncount(120); for (const q of ['pf', 'gd', 'ok', 'bd', 'er', 'gp', 'kn']) B.classList.remove(q); void B.offsetWidth; B.classList.add(k); L.textContent = w; L.className = k; void L.offsetWidth; L.classList.add('in'); if (early) { snd.whiff(); navigator.vibrate?.(5); return; }
    snd.tick(e.off ? 'b' : e.grade, e.beat); navigator.vibrate?.(gold ? [90, 30, 160] : e.off || e.grade === 'b' ? 8 : { p: 36, g: 24, o: 14 }[e.grade]); if (gold) { Brush.uncount(); this.fx.lu.uFc.value.set('#ffe9a8'); this.fx.flash = 1; } save.d.cal = +this.m.cal.toFixed(3);
  }
  dash(a, x, z, c) { const P = this.path.geometry.attributes.position, n = 22; let k = 0; for (let i = 0; i < n; i++) { const u0 = (i + .15 + (this.m.rt * 3 % 1) * .0) / n, u1 = (i + .62) / n; const pt = u => [lerp(a.x, x, u), lerp(a.y, .03, u) + Math.sin(u * Math.PI) * .22, lerp(a.z, z, u)]; const p = pt(u0), q = pt(u1), w = .022 + u0 * .026; for (const v of [[p, -w], [p, w], [q, -w], [q, -w], [p, w], [q, w]]) P.setXYZ(k++, v[0][0] + v[1], v[0][1], v[0][2]); } P.needsUpdate = true; this.path.material.color.set(c); }
  tags(pl, reveal, at) {
    if (pl) $('opts').style.opacity = .22 + .78 * reveal;
    const box = $('opts'); if (!pl) { if (box.childElementCount) box.replaceChildren(); this.tg = null; return; } const ar = { L: 'M11 3 4 9l7 6V3', R: 'M7 3l7 6-7 6V3', Q: 'M3 12l6-8 6 8H3', P: 'M3 6l6 8 6-8H3' }; const full = this.m.ready(), who = p => p.d.name + ' ' + HEART(bond.lv(p.key)); if (this.tg !== pl) { this.tg = pl; box.replaceChildren(...['L', 'Q', 'R', 'P'].filter(k => pl.opt[k]).map(k => { const b = document.createElement('button'); b.className = 'opt' + (this.dr && k === 'Q' ? ' q' : '') + (full ? ' full' : ''); b.dataset.k = k; b.innerHTML = `<svg viewBox="0 0 18 18"><path d="${ar[k]}z" fill="currentColor"/></svg><span>${OPTION_NAME[k]}<small>${who(pl.opt[k].p)}</small></span><svg class="eye" viewBox="0 0 40 29"><path d="M2 15C9 2 31 2 38 15 31 28 9 28 2 15Z" fill="#fff" stroke="#1b2a5c" stroke-width="3"/><circle cx="20" cy="15" r="8.5" fill="${TEAMS[this.away].col.acc}"/><circle cx="20" cy="15" r="4.2" fill="#1b2a5c"/><circle cx="23" cy="11.6" r="1.8" fill="#fff"/></svg>`; const E = this.eye; if (E && E.k === k && this.m.guess?.k === k && this.m.opt.level !== 'hard') { b.classList.add('seen'); this.later(.05, () => this.tut('eye', '她被看穿了！', '旗子上有<b>眼睛</b>的人，對手已經料到球會托給她，攔網的人正往那邊靠。<br>托給<b>別人</b>，攔網就會慢半拍；硬要托給她，就得打得更準。')); } return b; })); }
    // The coral flag and the next ordinary set follow the same call.
    // Centring the stick restores the setter’s original read.
    const sel = this.m.setRoute(pl, this.way()); for (const e of [...box.children]) { const k = e.dataset.k, o = pl.opt[k], [px, py] = at[k]; e.style.transform = `translate(${px}px,${py}px) translate(-50%,-50%)`; e.classList.toggle('sel', sel === k && o.ok); e.classList.toggle('no', !o.ok); if (this.dr) { e.classList.toggle('want', k === pl.want); e.classList.toggle('dimm', k !== pl.want); } }
  }
}

const fx_mark = (g, p) => { g.fx.mark(g.ch.get(p), 'bang', .9, { s: .26 }); g.say(g.m.beat?.sw?.col === 'b' ? '她變招了，是吊球！' : '她變招了，要扣！', .8); };

// ---------------- input: stick on the left, two buttons on the right ----------------
const input = { x: 0, y: 0, id: null, ox: 0, oy: 0, keys: {} };
const pad = $('pad'), knob = $('knob'), stickE = $('stick');
const m_soft = bt => bt.kind === 'set' || bt.kind === 'jump' ? .60 : .85;
const subFrame = () => G_?.tF ? clamp((performance.now() - G_.tF) / 1000, 0, .034) : 0;
const activeMatch = () => G_ && !G_.demo && !G_.stop && !paused && screen === 'play' ? G_.m : null;
const gauge = $('chargeBadge'), cueText = gauge.querySelector('b'), meter = $('pressMeter');
gauge.remove();
gauge.hidden = false;
const charge = new Charge(press, (b, kind, k, pressed = false) => {
  const button = b && $(b), prev = gauge.parentNode;
  if (prev && prev !== button) prev.classList.remove('pressing');
  if (!b) {
    if (prev) gauge.remove();
    if (!meter.hidden) {
      meter.hidden = true;
      snd.windUp(0);
    }
    return;
  }
  const brace = kind === 'brace', launch = kind === 'launch', locked = !brace && k === 1;
  const state = locked ? 'locked' : kind;
  const spike = G_?.m.state === 'set';
  const cue = kind === 'tip' ? '點按吊球' : kind === 'approach' ? '按住助跑' : launch ? (spike ? '按住重扣' : '按住跳發') :
    spike && kind === 'power' ? (locked || charge.hold?.committed ? '已鎖定' : pressed ? '按住到底' : '按住重扣') :
    brace ? (pressed ? '繼續按住' : '長按穩接') : (locked ? '已鎖定' : pressed ? '對圈放開' : '長按加速');
  if (prev !== button) button.append(gauge);
  if (gauge.dataset.state !== state) gauge.dataset.state = state;
  if (cueText.textContent !== cue) cueText.textContent = cue;
  button.classList.toggle('pressing', pressed);
  gauge.classList.toggle('pressed', pressed);
  gauge.classList.toggle('held', k > 0);
  meter.hidden = !pressed || kind === 'approach';
  if (pressed) {
    gauge.style.setProperty('--fill', Math.floor(360*k)+'deg');
    meter.style.setProperty('--pct', Math.floor(100*k)+'%');
    meter.classList.toggle('guard', brace);
    meter.classList.toggle('full', k === 1);
    snd.windUp(k, brace);
    const h = charge.hold;
    if (k === 1 && h && !h.clicked) {
      h.clicked = true;
      // The wind-up and vibration mark the lock. Save the impact for contact.
      navigator.vibrate?.(brace ? 12 : 22);
    }
  }
});
function beginPress(id, b) {
  const m = activeMatch();
  if (!m) return press(b);
  snd.start();
  if(m.serviceBeat && m.state==='preServe'){m.serviceBeat.skip=true;return true;}
  const held = charge.down(m, id, b, subFrame(), input);
  if (held && (charge.run || charge.hold?.spike || charge.hold?.serve)) {
    // A linked jump already got its palm sound and haptic in feel().
    if (!charge.hold?.link && typeof id === 'number') navigator.vibrate?.(8);
  }
  return held;
}
addEventListener('blur', () => charge.cancel());
function press(b, sub = subFrame(), power = 0, aim = input, assisted = false) { snd.start(); if (!G_ || G_.demo || paused || screen !== 'play') return; if (G_.stop) return; const e = $(b === 'tip' ? 'tip' : 'hit'); e.classList.add('dn'); setTimeout(() => e.classList.remove('dn'), 90); G_.m.stick.x = aim.x; G_.m.stick.y = aim.y; const n = G_.m.ev.length; G_.m.press(b, sub, power, assisted); for (const q of G_.m.ev.slice(n)) if (q.type === 'judge' || q.type === 'early') G_.feel(q, b); }
const ballK = knob.firstElementChild; const setKnob = () => { knob.style.transform = `translate(${input.x * 38}px,${-input.y * 38}px)`; ballK.style.transform = `rotate(${input.x * 115}deg)`; };
pad.addEventListener('pointerdown', e => {
  snd.start();
  if (screen !== 'play') return;
  if (G_ && !G_.demo && G_.m.state === 'point') { press('hit'); return; }
  // The blue circle can straddle the left thumb zone on narrow phones.
  // Resolve both visible targets before assigning a touch to the stick.
  const [x,y]=toStage(e);
  const distance=el=>{
    const r=el.getBoundingClientRect();
    return Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)/Math.max(1,r.width,r.height);
  };
  const blue=distance($('tip')), red=distance($('hit'));
  if (x < W*.46 && e.pointerType!=='mouse' && Math.min(blue,red)>.55) {
    if(input.id!==null)return;
    input.id=e.pointerId; input.ox=x; input.oy=y;
    pad.setPointerCapture?.(e.pointerId);
    stickE.classList.add('dragging');
    stickE.style.left=clamp(x-64,4,W*.5)+'px';
    stickE.style.bottom=clamp(H-y-64,4,H)+'px';
  }else{
    const tip=e.button===2 || (blue<.62 && blue<red);
    if(beginPress(e.pointerId,tip?'tip':'hit'))pad.setPointerCapture?.(e.pointerId);
  }
});
pad.addEventListener('pointermove', e => { if (e.pointerId !== input.id) { if (e.pointerType === 'mouse' && G_ && !G_.demo) { const [x, y] = toStage(e); const nx = (x / W - .5) * 2.6, ny = -(y / H - .46) * 2.8, l = Math.hypot(nx, ny); input.mx = l > 1 ? nx / l : nx; input.my = l > 1 ? ny / l : ny; } return; } const [x, y] = toStage(e); let dx = (x - input.ox) / 46, dy = -(y - input.oy) / 46; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; if (l > 1.5) { input.ox = x - dx * 46 * 1.5; input.oy = y + dy * 46 * 1.5; } } input.x = dx; input.y = dy; setKnob(); });
const up = e => { charge.up(activeMatch(), e.pointerId, subFrame(), e.type !== 'pointerup'); if (e.pointerId === input.id) { input.id = null; input.x = input.y = 0; setKnob(); stickE.classList.remove('dragging'); stickE.style.left = stickE.style.bottom = ''; } }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up); pad.addEventListener('lostpointercapture', up); addEventListener('contextmenu', e => e.preventDefault());
$('opts').addEventListener('pointerdown', e => { const b = e.target.closest('.opt'); if (b && G_) { e.stopPropagation(); snd.start();
    const m = G_.m, n = m.ev.length;
    m.pick(b.dataset.k, subFrame());
    const cue = m.ev.slice(n).find(q => q.type === 'early' || q.type === 'judge');
    if (cue?.type === 'early') G_.feel(cue, b.dataset.k === 'D' ? 'tip' : 'hit');
    else if (cue) snd.tick(cue.off ? 'b' : cue.grade, cue.beat); } });
const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' }; const keyStick = () => { const k = input.keys; let x = (k.r ? 1 : 0) - (k.l ? 1 : 0), y = (k.u ? 1 : 0) - (k.d ? 1 : 0); const l = Math.hypot(x, y) || 1; input.x = x / l; input.y = y / l; setKnob(); };
addEventListener('keydown', e => { if (KEY[e.code]) { input.keys[KEY[e.code]] = 1; keyStick(); e.preventDefault(); return; } if (e.repeat) return; if (['Space', 'KeyJ', 'Enter'].includes(e.code)) { if (!$('tut').classList.contains('hide')) return closeTut(); beginPress(e.code, 'hit'); if (screen === 'vs' && G_?.lu) G_.lu.skip = true; if (screen === 'play') e.preventDefault(); } if (['ShiftLeft', 'ShiftRight', 'KeyK'].includes(e.code)) beginPress(e.code, 'tip'); if (e.code === 'KeyT') $('toB').click(); if (e.code === 'Escape' || e.code === 'KeyP') togglePause(); }); addEventListener('keyup', e => { charge.up(activeMatch(), e.code, subFrame()); if (KEY[e.code]) { input.keys[KEY[e.code]] = 0; keyStick(); } });
function closeTut() { if (!G_ || performance.now() - (G_.tutAt || 0) < 450) return; $('tut').classList.add('hide'); G_.stop = false; } $('vs').addEventListener('pointerdown', () => { snd.start(); if (G_?.lu && G_.lu.t > .3) G_.lu.skip = true; }); $('tut').addEventListener('pointerdown', () => { snd.start(); closeTut(); });

for (const k of ['pointerup', 'click', 'touchend']) addEventListener(k, () => { if (!snd.ctx || snd.ctx.state !== 'running') snd.start(); }, { capture: true, passive: true });

// ---------------- screens ----------------
let rival = RIVALS.find(r => !save.d.won[r]) || 'crown', busy = false;
const portraits = {}, STAR = { iron: 'i_wall', bolt: 'b_spark', crown: 'c_queen' };
// Match the live rig at full detail. On the phone, reuse the stills so
// browsing seven cards doesn't compile seven line and hair materials.
async function portrait(id) {
  if (!portraits[id] && !(DEV && Q.has('bakeCards'))) {
    const image=new Image();
    image.decoding='async';
    image.src='assets/star_'+id+'.webp';
    try {
      await image.decode();
      if (image.naturalWidth===560 && image.naturalHeight===760) portraits[id]=image;
    } catch { /* intermittent network or older browser: draw the same pose */ }
  }
  if (!portraits[id]) {
    const star = STAR[id] || TEAMS[id].cap, c = await figure(star, id), scene = new THREE.Scene();
    scene.add(c.group);
    const cam = lens(0, 1.50, 3.5, 0, 1.36, 0, 24);
    const a = strike(c, star, { entry:true, t:.91, yaw:-8, cam:cam.position });
    a.wristCap(18, 16);
    c.upload();
    portraits[id] = snap(renderer, scene, cam, 560, 760);
    c.free();
  }
  const o = portraits[id], cv = document.createElement('canvas'); cv.width = o.width; cv.height = o.height; cv.getContext('2d').drawImage(o, 0, 0); return cv;
}
async function openPick() {
  squad.src=''; show('pick'); six_();
  const L=$('lanes');
  const mark=()=>{
    for(const b of L.children){
      const active=b.dataset.id===rival;
      b.classList.toggle('sel',active);
      b.setAttribute('aria-pressed',active);
    }
    for(const e of $('lv').children)e.classList.toggle('on',e.dataset.l===save.d.lv);
    $('lvT').textContent={easy:'圈圈收得慢，對手也學得慢。',normal:'對手會記住你愛打什麼，偶爾還會臨時變招。',hard:'圈圈只在畫面上。對手反應更快，變招變到最後一刻。'}[save.d.lv]||'';
  };
  L.replaceChildren(...RIVALS.map(id=>{
    const T=TEAMS[id], b=document.createElement('button');
    b.className='lane'; b.dataset.id=id;
    b.style.backgroundColor=INK[id];
    const d=document.createElement('div'), h=document.createElement('h2'), s=document.createElement('small');
    h.textContent=T.name;
    s.textContent=T.tag;
    const hint=document.createElement('span');
    hint.className='rivalPlan'; hint.textContent=T.hint.replace(/。?$/, '。');
    d.append(h,s,hint); b.append(d);
    if(save.d.won[id]){
      const w=document.createElement('span');
      w.className='won'; w.textContent='已擊敗'; b.append(w);
    }
    b.onclick=()=>{rival=id;mark();snd.tap();};
    return b;
  }));
  openPick.mark=mark; mark();
  const cards=Array.from(L.children).sort((a,b)=>Number(b.dataset.id===rival)-Number(a.dataset.id===rival));
  await Promise.all(cards.map(async e=>{
    try {
      const c=await portrait(e.dataset.id);
      if(e.isConnected) e.prepend(c);
    } catch(err) { console.warn('portrait',e.dataset.id,err); }
  }));
}
const comic = new Comic({ $, show, snd, renderer, figure, size: () => [W, H] });
// ---- who starts: magnets on the coach's board ----
let board = null, sixFrom = 'pick'; function openSix(from) {
  if (from) sixFrom = from; show('six'); const info = k => { const e = $('sCard'); e.replaceChildren(card(k || 'ace', squad.form)); }; board = new Board({ six: squad.six, slots: squad.six.map((_, i) => (i + 6 - squad.turn) % 6 + 1), off: squad.off(), form: squad.form, free: true, at: toStage, tick: () => snd.tap(), snd: () => snd.card(.7), pick: k => { if (k) { info(k); snd.tap(); } }, change: () => squad.set(board.six, (6 - (board.slots[0] - 1)) % 6) }); $('sBoard').replaceChildren(board.el); info(board.six[board.slots.indexOf(1)]);
}
$('bSix').onclick = () => { snd.start(); snd.tap(); openSix('pick'); }; $('sBack').onclick = $('sOk').onclick = () => { snd.go(); if (sixFrom === 'lg') lgp.show(); else { show('pick'); six_(); } }; $('sTurn').onclick = () => { board?.turn(); const k = board.six[board.slots.indexOf(1)]; $('sCard').replaceChildren(card(k, squad.form)); }; $('sReset').onclick = () => { squad.set(TEAMS.gale.six, 0); snd.tap(); openSix(); };
// ---- the scrapbook ----
snd.onHear = n => { if (G_ && !G_.demo) book.hear(n); };
const album = new Album({ $, show, snd, save, book, bond, at: toStage, disc: n => disc(n), arena: () => T_?.arena, home: () => { show('title'); T_?.frameUp(); }, booth: () => new Booth(renderer, cam, figure, () => [W, H]), live: b => { V_ = b; }, load: t => Promise.all([loadMotion(), ...crew(t).map(k => loadModel(styleOf(k)))]), read: k => comic.play(k) });
$('bAl').onclick = () => { snd.start(); snd.go(); snd.more(); album.show('gale'); };
// ---- the practice court ----
async function startDrill(kind) { const id = kind === 'dig' ? RIVALS[Math.random() * RIVALS.length | 0] : 'iron'; await startMatch(id, { drill: kind, quick: 1, target: 999, level: kind === 'dig' ? 'easy' : 'normal' }); show(''); }
const CUPS = ['', '銅牌', '銀牌', '金牌'], disc = n => `<svg viewBox="0 0 44 56"><path d="M10 0h9l6 20-9 4zM34 0h-9l-6 20 9 4z" fill="${n ? '#ff5436' : '#c9d6de'}"/><circle cx="22" cy="36" r="18" fill="${['#dfe8ee', '#d08a4e', '#b9c6d2', '#ffc832'][n]}"/><circle cx="22" cy="36" r="13" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="2.5"/><path d="m22 27 2.700 5.600 6.100.8-4.500 4.300 1.100 6.100-5.400-2.900-5.400 2.900 1.100-6.100-4.500-4.300 6.100-.8z" fill="${n ? '#fff' : '#c9d6de'}"/></svg>`;
function endDrill(g) {
  if (g.ended) return; g.ended = true; const D = g.dr, K = D.kind, S = save.d.prac = save.d.prac || {}, old = S[K] || 0, neu = D.score > old, m = medalOf(K, D.score), R = $('dres'); if (neu) { S[K] = D.score; save.put(); } $('dr').classList.add('hide'); show('dres'); const M = DRILLS[K].medal, nx = M[m]; R.replaceChildren(); const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; R.append(e); return e; }; const q = el('div', 'md' + (m ? ' on' : '')); q.innerHTML = disc(m); el('h1', '', m ? CUPS[m] + '！' : '時間到'); el('p', 'big', `${D.score} ${DRILLS[K].unit}`); el('p', 'nt', neu && old ? `新紀錄，比上次多 ${D.score - old} ${DRILLS[K].unit}` : `最佳 ${Math.max(old, D.score)} ${DRILLS[K].unit}`); if (nx) el('p', 'nt', `再 ${nx - D.score} ${DRILLS[K].unit}就有${CUPS[m + 1]}`); const r = document.createElement('div'); r.className = 'row'; const bt = (t, f, alt) => { const b = document.createElement('button'); b.className = 'go' + (alt ? ' alt' : ''); b.textContent = t; b.onclick = () => { snd.go(); f(); }; r.append(b); }; bt('再一次', () => startDrill(K)); bt('換項目', () => { toTitle(); openPrac(); }, 1); R.append(r); snd.whistle(1); snd.word(neu && old ? 'prac_coach_4' : 'prac_coach_3', .95, .5); if (m) { snd.fanfare(true); }
}
const poster = {}; async function drillPic(k) { // what each exercise looks like, drawn from the players
  if (poster[k]) return poster[k]; await preload(['gale']); const P = { serve: { k: 'xia', yaw: 24, s: '0 up.t.five up.u.five n-14 p-6', f: 'focus', at: [.3, 2.7, .3], fr: [.05, 1.62, 1.35] }, dig: { k: 'libero', yaw: -22, s: '0 lo.a.fist lo.a.fist h26 p14 n-12 d.16', f: 'grit', at: [-.4, 1.7, 1.4], fr: [0, 1.13, 1.20] }, set: { k: 'setter', yaw: 16, s: '0 fh.T.claw fh.T.claw n-14 p-4', f: 'oh', at: [.2, 2.4, .5], fr: [0, 1.58, 1.20] } }[k]; return poster[k] = await comic.one(P, 260, 210);
}
function openPrac() { show('prac'); const B = $('pList'), S = save.d.prac || {}; B.replaceChildren(...Object.keys(DRILLS).map(k => { const C = DRILLS[k], b = document.createElement('button'), t = document.createElement('div'), h = document.createElement('h3'), p = document.createElement('p'), s = document.createElement('span'); b.className = 'dc ' + k; b.style.setProperty('--c', C.c); h.textContent = C.n; p.textContent = C.how; s.className = 'bst'; s.innerHTML = disc(S[k] ? medalOf(k, S[k]) : 0); s.append(S[k] ? `最佳 ${S[k]} ${C.unit}` : '還沒練過'); t.append(h, p, s); b.append(t); b.onclick = () => { snd.start(); snd.go(); startDrill(k); }; drillPic(k).then(c => { if (b.isConnected && !b.querySelector('canvas')) { const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; q.getContext('2d').drawImage(c, 0, 0); b.prepend(q); } }).catch(() => {}); return b; })); }
$('bPr').onclick = () => { snd.start(); snd.go(); openPrac(); }; $('rBack').onclick = () => { snd.tap(); show('title'); };
// ---- the season ----
const league = new League(save), story = async id => { const seen = save.d.seen = save.d.seen || {}; if (!id || seen[id]) return; await preload(['gale']); await comic.play(id); seen[id] = 1; save.put(); };
const lgp = new LeaguePage({ $, show, snd, squad, league, portrait, story, photo: async (w, h) => { await preload(['gale']); return comic.photo(w, h); }, at: () => screen, home: () => show('title'), six: () => openSix('lg'), play: (id, o) => startMatch(id, o), keep: (c, d) => { if (d.kept) return; d.kept = 1; save.put(); photos.add({ u: c.toDataURL('image/jpeg', .82), c: `第 ${d.n} 季總冠軍`, d: `${new Date().toLocaleDateString('zh-TW')}　企業聯賽` }); } });
// the six who start, small, beside the button
const six_ = () => { $('sixF').replaceChildren(...squad.six.map(k => face(k))); };
$('lv').onclick = e => { const l = e.target.dataset.l; if (l) { save.d.lv = l; save.put(); openPick.mark(); snd.tap(); } };
$('bGo').onclick = () => { snd.start(); snd.go(); openPick(); }; $('bLg').onclick = () => { snd.start(); snd.go(); lgp.pickLv = false; lgp.show(); }; $('pBack').onclick = () => { snd.tap(); show('title'); }; $('bHow').onclick = () => { snd.start(); snd.tap(); howFrom = 'title'; show('how'); }; let howFrom = 'title'; $('hOk').onclick = () => { snd.tap(); show(howFrom); }; $('bStart').onclick = () => { snd.start(); snd.go(); startMatch(rival); }; $('turn').onclick = () => { wantLand = !wantLand; resize(); };
$('menuB').onclick = () => { snd.tap(); togglePause(); }; const askTime = () => { if (!G_ || G_.demo || paused || G_.stop || screen !== 'play') return; snd.start(); if (G_.m.askTimeout(0)) snd.go(); }; $('toB').onclick = askTime; $('huddle').addEventListener('pointerdown', e => { if (e.target.closest('.sheet')) return; G_?.hd.tap(); }); $('uGo').onclick = () => { snd.tap(); togglePause(); }; $('uHow').onclick = () => { howFrom = 'pause'; show('how'); }; $('uEnd').onclick = () => { const D = G_?.dr, L = G_?.o.league; paused = false; toTitle(); if (D) openPrac(); else if (L) lgp.show(); }; $('uSnd').onclick = () => { save.d.snd ^= 1; snd.setOn(!!save.d.snd); lbl(); save.put(); }; $('uMus').onclick = () => { save.d.mus ^= 1; snd.setMusic(!!save.d.mus); lbl(); save.put(); }; const lbl = () => { $('uSnd').textContent = '聲音：' + (save.d.snd ? '開' : '關'); $('uMus').textContent = '音樂：' + (save.d.mus ? '開' : '關'); }; snd.on = !!save.d.snd; snd.music = !!save.d.mus; lbl();
function announcerButton() {
  snd.arenaVoice = save.d.paVoice !== 'male';
  $('uPA').textContent = snd.arenaVoice ? '播報：女聲' : '播報：男聲';
}
announcerButton();
$('uPA').onclick = () => {
  save.d.paVoice = snd.arenaVoice ? 'male' : 'female';
  announcerButton();
  save.put();
  if (snd.arenaVoice) snd.calls.preparePA();
  snd.tap();
};
function cameraButton() {
  const btn = $('uCam');
  btn.classList.toggle('hide', !!G_?.dr);
  const enabled = !!G_?.rep.ballCam;
  btn.disabled = Replay.reduced;
  btn.setAttribute('aria-pressed', String(enabled));
  btn.textContent = Replay.reduced ? '殺球跟拍（減少動態）' : enabled ? '殺球跟拍：開' : '殺球跟拍：關';
  if (!enabled && G_?.repB && G_.rep.chase) G_.endRep();
}
$('uCam').onclick = () => {
  if (!G_ || Replay.reduced) return;
  Replay.choice = !G_.rep.ballCam;
  cameraButton();
};
window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', cameraButton);
function togglePause() { charge.cancel(); if (!G_ || G_.demo || (screen !== 'play' && screen !== 'pause')) return; paused = !paused; if (paused) { snd.turnBall(null); cameraButton(); reportPace(); } pace.reset(null); show(paused ? 'pause' : ''); } document.addEventListener('visibilitychange', () => { if (document.hidden && G_ && !G_.demo && screen === 'play' && !paused) togglePause(); });
const bar = $('load').querySelector('.bar i');
async function startMatch(id, o = {}) {
  if (busy) return; busy = true; snd.more();
  if (snd.arenaVoice && snd.ctx) snd.calls.preparePA();
  show('load'); bar.style.width = '4%'; await preload(['gale', id], p => bar.style.width = 4 + p * 92 + '%'); if (G_) { G_.dispose(); G_ = null; } titleOff(); const g = await new Game(id, o).build(); G_ = g; resize(); paused = false; $('tut').classList.add('hide'); const T = TEAMS[id]; for (const [k, t] of [['sA', 'gale'], ['sB', id]]) { $(k).style.setProperty('--c', TINT[t][0]); $(k).lastElementChild.textContent = TEAMS[t].short; } g.setScore([0, 0]); $('mp').classList.add('hide'); $('cap').classList.add('hide'); $('say').classList.add('hide'); g.grades = [0, 0, 0, 0]; busy = false;
  if (o.quick) { show(''); return g; } // opening face-off: both aces in slanted panels
  show('vs'); $('hud').classList.add('hide'); const v = $('vs'); v.replaceChildren(); for (const t of [TEAMS.gale.name, T.name]) { const h = document.createElement('h2'); h.textContent = t; v.append(h); } const b = document.createElement('b'); b.textContent = 'VS'; v.append(b); const A = g.m.teams[0].rot[1], star = g.m.teams[1].rot.find(p => p.d.star && p.role !== 'S') || g.m.teams[1].rot[1], L = W > H; g.vs = [A, star]; for (const [p, y] of [[A, Math.PI], [star, 0]]) { p.act = { k: 'pose', t0: g.m.t + (p === A ? .42 : .60), v: 0, on: true, still: true }; p.goal.face = y; p.yaw = y; g.an.get(p).placeFeet(); } g.m.hold = true; g.vsT = 2.3; g.fx.panel(0, L ? [[0, 1], [.60, 1], [.40, 0], [0, 0]] : [[0, .47], [1, .56], [1, 0], [0, 0]], 2.4, PANEL.body(g.ch.get(A), Math.PI + .35, 1.7, '#ff6a4d', true), { from: L ? 'left' : 'bottom' }); g.fx.panel(1, L ? [[.62, 1], [1, 1], [1, 0], [.42, 0]] : [[0, 1], [1, 1], [1, .58], [0, .49]], 2.4, PANEL.body(g.ch.get(star), .35, 1.7, T.col.main, true), { from: L ? 'right' : 'top' }); snd.start(); snd.more(); snd.away = id; snd.whoosh(1, true); if (o.final) snd.pa('final', .3); snd.pa('vs_' + id, o.final ? 1.6 : .35); g.later(.17, () => { snd.floor(1); g.fx.shake = 1; }); g.later(2.3, () => g.lineUp()); return g;
}
function endMatch(g) {
  if (g.ended) return; g.ended = true; g.repDone = null; g.fx.clearPanels(1); g.endRep();
  const m = g.m, win = m.score[0] > m.score[1], s = m.stats, k = {}; if (win) { save.d.won[g.away] = 1; save.put(); } let after = null; if (g.o.league) { after = league.done(m.score, m.teams[0].rot.map(p => p.key), m.brain[1].share()); } else squad.newDay(); const stk = book.earn(g.away, win); book.dirty = 1; book.put(); g.keepPics(); snd.fanfare(win); const announced = snd.pa((g.o.final ? 'champ_' : 'win_') + (win ? 'gale' : g.away), 1.0);
  if (after && !after.fin) g.later(Math.max(2.4, announced + .18), () => snd.word(win ? 'lg_coach_0' : 'lg_coach_1', .8));
  show('res'); $('hud').classList.add('hide'); const best = m.teams[win ? 0 : 1].rot.slice().sort((a, b) => (b.kills || 0) - (a.kills || 0))[0]; { const s = best.team ? -1 : 1, T = m.teams[best.team].all.filter(p => p !== best && p.on), cx = clamp(best.x, -2.2, 2.2), cz = s * 4.4, A = [-2.35, -1.62, 3.02, 1.70, 2.42, .0]; best.x = cx; best.z = cz; m.cancel?.('react'); for (const [i, p] of [[-1, best], ...T.map((p, i) => [i, p])]) { if (i >= 0) { const a = A[i % 6], r = 1.12 + (i % 2) * .24; p.x = cx + Math.sin(a) * r; p.z = cz + s * Math.cos(a) * r; } p.y = 0; p.air = null; p.vx = p.vz = 0; p.down = -9; p.goal.x = p.x; p.goal.z = p.z; p.goal.face = 'cam'; p.yaw = s > 0 ? 0 : Math.PI; p.act = { k: 'joy', t0: m.t - .25 - Math.random() * .4, v: i < 0 ? .9 : (i * .37 + .2) % 1, star: i < 0 }; g.an.get(p).placeFeet(); } m.heroAt = { x: cx, z: cz };
    const F = g.film.results();
    const next = (p, big) => {
      if (G_ !== g || !g.ended) return;
      const k = big ? F.card(p) : F.half(p);
      F.play(p, k, cardOf(k), .02, { T: 99, at: big || Math.random() < .5 ? 'cam' : g.ch.get(best) });
      g.later((big ? 4.3 : 4.6) + Math.random() * .5, () => next(p, big));
    };
    next(best, true);
    T.forEach((p, i) => g.later(.15 + i * .22, () => next(p, false)));
  }
  g.dir.hold = 0; g.dir.queue = []; g.dir.shot('win', { p: best, w: win }, true); m.hold = true; const R = $('res'), nx = RIVALS[RIVALS.indexOf(g.away) + 1]; R.replaceChildren(); const el = (t, x, c) => { const e = document.createElement(t); if (x !== undefined) e.textContent = x; if (c) e.className = c; R.append(e); return e; }; el('h1', win ? '勝利！' : '惜敗'); el('div', `${m.score[0]} : ${m.score[1]}`, 'big'); const tb = el('table'); for (const [a, b] of [['扣球得分', s.kills[0]], ['攔網得分', g.blockPoints], ['發球得分', s.aces[0]], ['完美出手', s.perfect], ['最長來回', s.longest]]) { const tr = tb.insertRow(); tr.insertCell().textContent = a; const c = tr.insertCell(), bb = document.createElement('b'); bb.textContent = b; c.append(bb); } if (!win) el('p', TEAMS[g.away].hint + '。'); if (stk.length) { const q = el('div', undefined, 'gift'); q.append(...stk.map(k => face(k))); const t = document.createElement('span'); t.textContent = `拿到貼紙：${stk.map(k => PLAYERS[k].name).join('、')}`; q.append(t); } const r = document.createElement('div'); r.className = 'row'; const bt = (t, f, alt) => { const b = document.createElement('button'); b.className = 'go' + (alt ? ' alt' : ''); b.textContent = t; b.onclick = f; r.append(b); }; const nm = document.createElement('p'); nm.innerHTML = ''; nm.textContent = `${win ? '最佳球員' : '對手王牌'}　${best.d.name}　${best.d.pos}　${best.kills || 0} 分`; nm.style.cssText = 'font:400 17px/1.2 var(--b)'; R.insertBefore(nm, tb); if (after) bt('回聯賽', async () => { const id = lgp.comic(); if (G_) { G_.dispose(); G_ = null; } titleOn(); await story(id); lgp.show(after); }); else if (win && nx) bt('下一隊', () => { rival = nx; startMatch(nx); }); else bt(win ? '再打一次' : '再挑戰', () => startMatch(g.away)); if (!after) bt('換對手', () => { toTitle(); openPick(); }, 1); R.append(r);
}
async function toTitle() { show('title'); $('hud').classList.add('hide'); if (G_) { G_.dispose(); G_ = null; } await titleOn(); }

// ---------------- main loop ----------------
const TOP=pr, pace=new FramePace(), live=Q.get('fps')==='1';
let last=performance.now();
function reportPace() {
  const fps=pace.view==='play' && pace.fps;
  $('uPace').textContent=fps ? `近 ${(pace.elapsed/1000).toFixed(1)} 秒　${fps} FPS｜超過 25 ms　${pace.long} 格` : '幀率取樣中';
}
function adapt(ms,view) {
  if(document.hidden || G_?.stop || (view!=='title' && view!=='play' && view!=='vs'))view=null;
  const m=G_?.m, between=view!=='play' || !m || m.dead || m.state==='preServe';
  const safe=between || !m.beat || m.beat.done;
  const changed=pace.sample(ms,view,safe,between);
  if(live && (pace.report>=400 || !pace.n)) {
    pace.report=0;
    const text=view==='play' && pace.fps ? String(pace.fps) : '';
    if($('rate').textContent!==text)$('rate').textContent=text;
  }
  if(!changed)return;
  const tier=cam.userData.frameTier=pace.tier;
  detail.hi=[355,410,460,510][tier];
  detail.lo=[310,350,395,440][tier];
  const next=pace.resolution(TOP);
  if(pr===next)return;
  pr=next;
  renderer.setDrawingBufferSize(W,H,pr);
  shared.uRes.value.set(W*pr,H*pr);
  shared.uDpr.value=pr;
}
function loop(now) {
  requestAnimationFrame(loop); if (DEV && window.__hold) return; const ms = now - last, dt = Math.min(.05, ms / 1000); last = now; if (!G_ || paused || (screen !== 'play' && screen !== 'vs' && screen !== 'res' && screen !== 'huddle' && screen !== 'dres')) { snd.update(dt, { scene: G_ && !G_.demo && (paused || screen === 'how') ? 'toss' : screen === 'load' ? 'intro' : 'title' }); if (V_ && screen === 'card') V_.frame(dt, W, H); else if (T_?.ready && !G_ && (screen === 'title' || screen === 'how')) { adapt(ms,'title'); T_.frame(dt); } else if(pace.view)pace.reset(null); return; }
  if (input.id === null && input.mx !== undefined && !input.keys.l && !input.keys.r && !input.keys.u && !input.keys.d) { input.x = input.mx; input.y = input.my; setKnob(); } adapt(ms,screen); G_.tF = performance.now(); G_.frame(dt);
}
async function boot() {
  resize(); try { await Promise.all([document.fonts.load('40px Vb', '零秒扣殺'), document.fonts.load('40px Vn', '0123'), document.fonts.load('40px Vk', '一球入魂')]); } catch (e) {} BOOT.set(.38); await preload(['gale'], p => BOOT.set(.38 + p * .57)); snd.load(); await titleOn(); show('title'); BOOT.done(); requestAnimationFrame(loop); if (DEV) { window.dev = { album, book, photos, startDrill, openPrac, league, lgp, startMatch, comic, squad, figure, get g() { return G_; }, get title() { return T_; }, snd, input, press, renderer, cam, shared, THREE, save, resize, show, step(dt) { G_.frame(dt); } }; }
}
boot().catch(e => { console.error(e); BOOT.fail('遊戲沒有載入完成，請按「再來一次」。', String(e?.message || e)); });
